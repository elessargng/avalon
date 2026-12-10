import { useEffect, useRef, useState } from 'react';
import { useAnnounce } from '../a11y/Announcer';
import type { CreateRoomInput } from '../api/types';
import { loadNarrationLanguage, NARRATION_LANGUAGES, saveNarrationLanguage } from './narrationLanguage';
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
  const [language, setLanguage] = useState(loadNarrationLanguage);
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

  function chooseLanguage(next: string) {
    setLanguage(next);
    saveNarrationLanguage(next);
  }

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
        Reproduce en este dispositivo la fase de ojos cerrados para la configuración elegida. No hace falta preparar
        la partida.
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
        <div className="narration__controls">
          <button
            ref={startButton}
            type="button"
            className="button button--secondary narration__start"
            aria-describedby="narracion-ayuda"
            onClick={() => start(input, language)}
          >
            Narrar introducción
          </button>
          <div className="narration__language">
            <label className="field-label" htmlFor="idioma-narracion">
              Idioma
            </label>
            <select
              id="idioma-narracion"
              className="select"
              value={language}
              onChange={(event) => chooseLanguage(event.target.value)}
            >
              {NARRATION_LANGUAGES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {state.status === 'error' && (
        <p className="form-error form-error--spaced" role="alert">
          {state.message}
        </p>
      )}
    </section>
  );
}
