import { useEffect, useRef, useState } from 'react';
import { useFocusOnMount } from '../a11y/useFocusOnMount';
import { userMessage } from '../api/AvalonApi';
import type { RoleReveal } from '../api/types';
import { SIDE_NAMES } from '../game/roleText';
import { useServices } from '../services/ServicesContext';

type RevealState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly reveal: RoleReveal }
  | { readonly status: 'error'; readonly message: string };

interface RoleCardProps {
  readonly roomId: string;
  readonly token: string;
  readonly focusOnMount: boolean;
}

/** El rol queda oculto tras un botón: nadie de la mesa lo ve por accidente en la pantalla. */
export function RoleCard({ roomId, token, focusOnMount }: RoleCardProps) {
  const { api } = useServices();
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<RevealState>({ status: 'loading' });
  useFocusOnMount(toggle, focusOnMount);

  useEffect(() => {
    let active = true;
    api
      .revealRole(roomId, token)
      .then((reveal) => active && setState({ status: 'ready', reveal }))
      .catch((failure: unknown) => active && setState({ status: 'error', message: userMessage(failure) }));
    return () => {
      active = false;
    };
  }, [api, roomId, token]);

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
          </>
        )}
      </div>
    </section>
  );
}
