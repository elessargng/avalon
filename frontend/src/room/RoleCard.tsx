import { useRef, useState } from 'react';
import { useFocusOnMount } from '../a11y/useFocusOnMount';
import { SIDE_NAMES } from '../game/roleText';
import type { RevealState } from './useRoleReveal';

interface RoleCardProps {
  readonly state: RevealState;
  readonly focusOnMount: boolean;
}

/** El rol queda oculto tras un botón: nadie de la mesa lo ve por accidente en la pantalla. */
export function RoleCard({ state, focusOnMount }: RoleCardProps) {
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useFocusOnMount(toggle, focusOnMount);

  const side = state.status === 'ready' ? state.reveal.role.side : null;

  return (
    <section className={side ? `panel role-card role-card--${side}` : 'panel role-card'} aria-labelledby="rol-titulo">
      <h2 className="panel__title" id="rol-titulo">
        Tu rol secreto
      </h2>
      <p className="hint">Mantenlo en secreto. Ocúltalo cuando termines de consultarlo.</p>
      <button
        ref={toggle}
        type="button"
        className="button"
        aria-expanded={open}
        aria-controls="rol-detalle"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? 'Ocultar mi rol' : 'Ver mi rol'}
      </button>
      <div id="rol-detalle" className="role-card__detail" hidden={!open}>
        {state.status === 'loading' && <p>Cargando tu rol…</p>}
        {state.status === 'error' && <p className="form-error">{state.message}</p>}
        {state.status === 'ready' && (
          <>
            <p className="role-card__name">{state.reveal.role.name}</p>
            <p className="role-card__side">{SIDE_NAMES[state.reveal.role.side]}</p>
            <p>{state.reveal.role.description}</p>
            <h3 className="role-card__subtitle">Lo que sabes</h3>
            {state.reveal.knownPlayers.length === 0 ? (
              <p>No conoces la identidad de nadie.</p>
            ) : (
              <ul className="known-players">
                {state.reveal.knownPlayers.map((known) => (
                  <li key={known.name}>
                    <strong>{known.name}</strong>: {known.hint}
                  </li>
                ))}
              </ul>
            )}
            {state.reveal.loyaltiesShown.length > 0 && (
              <>
                <h3 className="role-card__subtitle">Lealtades que te han mostrado</h3>
                <ul className="known-players">
                  {state.reveal.loyaltiesShown.map((shown, index) => (
                    <li key={`${shown.name}-${index}`}>
                      <strong>{shown.name}</strong>: {SIDE_NAMES[shown.loyalty]}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
