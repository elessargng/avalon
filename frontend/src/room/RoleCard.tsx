import { useRef, useState } from 'react';
import { useFocusOnMount } from '../a11y/useFocusOnMount';
import { SIDE_NAMES } from '../game/roleText';
import { RolePortrait } from '../ui/RolePortrait';
import type { RevealState } from './useRoleReveal';

const CARD_BACK = `${import.meta.env.BASE_URL}ilustraciones/carta-reverso`;

interface RoleCardProps {
  readonly state: RevealState;
  readonly focusOnMount: boolean;
}

/** El rol queda oculto tras un botón: nadie de la mesa lo ve por accidente en la pantalla. */
export function RoleCard({ state, focusOnMount }: RoleCardProps) {
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useFocusOnMount(toggle, focusOnMount);

  const role = state.status === 'ready' ? state.reveal.role : null;
  // El color del bando solo se ve con la carta abierta: cerrada no debe delatar nada.
  const side = open && role ? role.side : null;

  return (
    <section className={side ? `panel role-card role-card--${side}` : 'panel role-card'} aria-labelledby="rol-titulo">
      <h2 className="panel__title" id="rol-titulo">
        Tu rol secreto
      </h2>
      <p className="hint">Mantenlo en secreto. Ocúltalo cuando termines de consultarlo.</p>
      {/* La carta que se da la vuelta es solo para la vista: el lector lee el detalle en texto. */}
      <div className={open ? 'role-flip role-flip--abierta' : 'role-flip'} aria-hidden="true">
        <div className="role-flip__carta">
          <img
            className="role-flip__cara role-flip__reverso"
            src={`${CARD_BACK}-400.webp`}
            srcSet={`${CARD_BACK}-400.webp 400w, ${CARD_BACK}-800.webp 800w`}
            sizes="14rem"
            width={400}
            height={533}
            alt=""
            decoding="async"
          />
          <div className="role-flip__cara role-flip__anverso">
            {open && role && (
              <>
                <RolePortrait roleId={role.id} side={role.side} className="role-flip__retrato" />
                <p className="role-flip__nombre">{role.name}</p>
                <p className={`role-flip__bando role-flip__bando--${role.side}`}>{SIDE_NAMES[role.side]}</p>
              </>
            )}
          </div>
        </div>
      </div>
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
            <div className="role-card__head visually-hidden">
              <p className="role-card__name">{state.reveal.role.name}</p>
              <p className="role-card__side">{SIDE_NAMES[state.reveal.role.side]}</p>
            </div>
            <p className="role-card__description">{state.reveal.role.description}</p>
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
