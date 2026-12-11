import { useCallback, useEffect, useRef, useState } from 'react';
import { userMessage } from '../api/AvalonApi';
import type { CreateRoomInput, NarrationInfo, NarrationStepInfo } from '../api/types';
import { useServices } from '../services/ServicesContext';
import { audioUrl } from './NarrationPlayer';

export type NarrationState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'playing'; readonly step: number; readonly total: number; readonly text: string }
  | { readonly status: 'finished' }
  | { readonly status: 'error'; readonly message: string };

/** Una frase ya decidida: la variante que se lee y se escucha. */
export interface NarrationLine {
  readonly file: string;
  readonly text: string;
  readonly pauseAfterMs: number;
}

/** La narración de una configuración, con una variante elegida por frase. */
export interface NarrationScript {
  readonly language: string;
  readonly lines: readonly NarrationLine[];
}

/** Una variante al azar, para que la narración no suene siempre igual. */
function pickVariant(step: NarrationStepInfo) {
  return step.variants[Math.floor(Math.random() * step.variants.length)] ?? step.variants[0];
}

/** Elige la variante de cada frase una sola vez: el texto que se lee es el que luego suena. */
export function scriptFrom(narration: NarrationInfo): NarrationScript {
  const lines = narration.steps.flatMap((step) => {
    const variant = pickVariant(step);
    return variant ? [{ file: variant.file, text: variant.text, pauseAfterMs: step.pauseAfterMs }] : [];
  });
  return { language: narration.language, lines };
}

/** Pide la narración de la configuración y la reproduce frase a frase, con sus pausas. */
export function useNarration() {
  const { api, narrator } = useServices();
  const [state, setState] = useState<NarrationState>({ status: 'idle' });
  const running = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    running.current?.abort();
    running.current = null;
    setState({ status: 'idle' });
  }, []);

  useEffect(() => () => running.current?.abort(), []);

  /**
   * Debe llamarse desde el clic del usuario, para que el móvil permita el audio.
   * Si ya se tiene el texto de la narración, suena ese mismo; si no, se pide.
   */
  function start(input: CreateRoomInput, language: string, script?: NarrationScript) {
    narrator.unlock();
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setState({ status: 'loading' });
    void play(input, language, controller.signal, script);
  }

  async function play(input: CreateRoomInput, language: string, signal: AbortSignal, ready?: NarrationScript) {
    let current = '';
    try {
      const script = ready ?? scriptFrom(await api.getNarration(input, language));
      const { lines } = script;
      for (const [index, line] of lines.entries()) {
        if (signal.aborted) return;
        current = `${script.language}/${line.file}`;
        setState({ status: 'playing', step: index + 1, total: lines.length, text: line.text });
        await narrator.play(current, signal);
        if (index < lines.length - 1) await narrator.wait(line.pauseAfterMs, signal);
      }
      setState({ status: 'finished' });
    } catch (failure) {
      if (signal.aborted) return;
      const message = current
        ? `No se pudo reproducir el audio ${audioUrl(current)}. Comprueba que los audios de la narración están generados.`
        : userMessage(failure);
      setState({ status: 'error', message });
    } finally {
      if (running.current?.signal === signal) running.current = null;
    }
  }

  return { state, start, stop };
}
