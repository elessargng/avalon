import { useEffect, useRef, useState } from 'react';
import { useAnnounce } from '../a11y/Announcer';
import type { CreateRoomInput } from '../api/types';
import { loadNarrationLanguage, NARRATION_LANGUAGES, saveNarrationLanguage } from './narrationLanguage';
import { useNarration } from './useNarration';
import { useNarrationScript } from './useNarrationScript';

interface NarrationControlProps {
  /** La configuración elegida en el formulario. */
  readonly input: CreateRoomInput;
  /** Para qué sirve aquí: no es lo mismo antes de preparar la partida que dentro de la sala. */
  readonly hint?: string;
}

const DEFAULT_HINT =
  'Reproduce en este dispositivo la fase de ojos cerrados para la configuración elegida. No hace falta preparar la partida.';

/**
 * Reproduce en este dispositivo la narración de la fase de ojos cerrados,
 * sin crear sala: basta con que una persona tenga el móvil en la mesa.
 */
export function NarrationControl({ input, hint = DEFAULT_HINT }: NarrationControlProps) {
  const { state, start, stop } = useNarration();
  const [language, setLanguage] = useState(loadNarrationLanguage);
  const announce = useAnnounce();
  const startButton = useRef<HTMLButtonElement>(null);
  const stopButton = useRef<HTMLButtonElement>(null);
  const active = state.status === 'loading' || state.status === 'playing';
  const script = useNarrationScript(input, language);
  const ready = script.status === 'ready' ? script.script : undefined;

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
        {hint}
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
            onClick={() => start(input, language, ready)}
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
      <section className="guion" aria-labelledby="guion-titulo">
        <h3 className="guion__titulo" id="guion-titulo">
          Texto de la narración
        </h3>
        {script.status === 'loading' && <p className="hint">Cargando el texto…</p>}
        {script.status === 'error' && <p className="hint">No se pudo cargar el texto de la narración.</p>}
        {ready && ready.lines.length > 0 && (
          <ol className="guion__lista">
            {ready.lines.map((line, index) => (
              <li
                key={`${index}-${line.file}`}
                className={
                  state.status === 'playing' && state.step === index + 1
                    ? 'guion__frase guion__frase--actual'
                    : 'guion__frase'
                }
              >
                {line.text}
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}
