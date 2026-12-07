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
        <>
          <fieldset className="fieldset">
            <legend className="field-label">Idioma de la narración</legend>
            <div className="option-list">
              {NARRATION_LANGUAGES.map((option) => (
                <label key={option.id} className="option">
                  <input
                    type="radio"
                    className="option__input"
                    name="idioma-narracion"
                    value={option.id}
                    checked={language === option.id}
                    onChange={() => chooseLanguage(option.id)}
                  />
                  {option.name}
                </label>
              ))}
            </div>
          </fieldset>
          <button
            ref={startButton}
            type="button"
            className="button button--large button--secondary"
            aria-describedby="narracion-ayuda"
            onClick={() => start(input, language)}
          >
            Narración
          </button>
        </>
      )}
      {state.status === 'error' && (
        <p className="form-error form-error--spaced" role="alert">
          {state.message}
        </p>
      )}
    </section>
  );
}
