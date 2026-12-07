import { useEffect, useRef } from 'react';
import { useAnnounce } from '../a11y/Announcer';
import type { CreateRoomInput } from '../api/types';
import { useNarration } from './useNarration';

interface NarrationControlProps {
  /** La configuración elegida en el formulario. */
  readonly input: CreateRoomInput;
}

/**
 * Reproduce en este dispositivo la narración de la fase de ojos cerrados,
 * sin crear sala: basta con que una persona tenga el móvil en la mesa.
 */
export function NarrationControl({ input }: NarrationControlProps) {
  const { state, start, stop } = useNarration();
  const announce = useAnnounce();
  const startButton = useRef<HTMLButtonElement>(null);
  const stopButton = useRef<HTMLButtonElement>(null);
  const active = state.status === 'loading' || state.status === 'playing';

  useEffect(() => {
    if (active) stopButton.current?.focus();
  }, [active]);

  // Al terminar o fallar desaparece el botón de detener: el foco vuelve al de empezar.
  useEffect(() => {
    if (state.status === 'finished') announce('Narración terminada.');
    if (state.status === 'finished' || state.status === 'error') startButton.current?.focus();
  }, [state.status, announce]);

  function handleStop() {
    stop();
    requestAnimationFrame(() => startButton.current?.focus());
  }

  return (
    <section className="panel narration" aria-labelledby="narracion-titulo">
      <h2 className="panel__title" id="narracion-titulo">
        Narración
      </h2>
      <p className="hint" id="narracion-ayuda">
        Reproduce en este dispositivo la fase de ojos cerrados para la configuración elegida. No hace falta crear sala.
      </p>
      {active ? (
        <>
          <p className="status-line">
            {state.status === 'playing' ? `Frase ${state.step} de ${state.total}` : 'Preparando la narración…'}
          </p>
          {state.status === 'playing' && <p className="narration__text">{state.text}</p>}
          <button ref={stopButton} type="button" className="button button--secondary" onClick={handleStop}>
            Detener narración
          </button>
        </>
      ) : (
        <button
          ref={startButton}
          type="button"
          className="button button--large button--secondary"
          aria-describedby="narracion-ayuda"
          onClick={() => start(input)}
        >
          Narración
        </button>
      )}
      {state.status === 'error' && (
        <p className="form-error form-error--spaced" role="alert">
          {state.message}
        </p>
      )}
    </section>
  );
}
