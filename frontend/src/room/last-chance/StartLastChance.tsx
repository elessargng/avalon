import { useRef, useState } from 'react';
import { useServices } from '../../services/ServicesContext';
import { useRoomAction } from '../useRoomAction';
import type { LastChanceActionProps } from './LastChancePanel';

/** Empezar afecta a toda la mesa, así que se pide confirmación. */
export function StartLastChance({ room, seat, onRoomChange }: LastChanceActionProps) {
  const { api } = useServices();
  const { run, error, busy } = useRoomAction(onRoomChange);
  const [confirming, setConfirming] = useState(false);
  const startButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);

  function ask() {
    setConfirming(true);
    // Tras pintar la confirmación, el foco va a la respuesta afirmativa.
    requestAnimationFrame(() => confirmButton.current?.focus());
  }

  function cancel() {
    setConfirming(false);
    requestAnimationFrame(() => startButton.current?.focus());
  }

  return (
    <>
      <p className="hint">
        Empiézala cuando hayan fallado tres gestas (dos con 4 jugadores), tras la discusión y si la Cazadora Tuerta no
        ha cazado. Cada jugador señalará a dos jugadores desde su móvil.
      </p>
      {confirming ? (
        <div className="confirm" role="group" aria-labelledby="ultima-confirmar">
          <p id="ultima-confirmar" className="confirm__question">
            ¿Empezar ahora? Todos los jugadores pasarán a señalar.
          </p>
          <div className="button-row">
            <button
              ref={confirmButton}
              type="button"
              className="button"
              aria-disabled={busy}
              onClick={() => void run(() => api.startLastChance(room.id, seat.token))}
            >
              Sí, empezar
            </button>
            <button type="button" className="button button--secondary" onClick={cancel}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button ref={startButton} type="button" className="button" onClick={ask}>
          Empezar la Última Oportunidad del Bien
        </button>
      )}
      {error && (
        <p className="form-error form-error--spaced" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
