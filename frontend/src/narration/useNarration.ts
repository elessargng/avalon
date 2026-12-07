import { useCallback, useEffect, useRef, useState } from 'react';
import { userMessage } from '../api/AvalonApi';
import type { CreateRoomInput, NarrationStepInfo } from '../api/types';
import { useServices } from '../services/ServicesContext';
import { audioUrl } from './NarrationPlayer';

export type NarrationState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'playing'; readonly step: number; readonly total: number; readonly text: string }
  | { readonly status: 'finished' }
  | { readonly status: 'error'; readonly message: string };

/** Una variante al azar, para que la narración no suene siempre igual. */
function pickVariant(step: NarrationStepInfo) {
  return step.variants[Math.floor(Math.random() * step.variants.length)] ?? step.variants[0];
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

  /** Debe llamarse desde el clic del usuario, para que el móvil permita el audio. */
  function start(input: CreateRoomInput, language: string) {
    narrator.unlock();
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setState({ status: 'loading' });
    void play(input, language, controller.signal);
  }

  async function play(input: CreateRoomInput, language: string, signal: AbortSignal) {
    let current = '';
    try {
      const narration = await api.getNarration(input, language);
      const { steps } = narration;
      for (const [index, step] of steps.entries()) {
        const variant = pickVariant(step);
        if (!variant || signal.aborted) return;
        current = `${narration.language}/${variant.file}`;
        setState({ status: 'playing', step: index + 1, total: steps.length, text: variant.text });
        await narrator.play(current, signal);
        if (index < steps.length - 1) await narrator.wait(step.pauseAfterMs, signal);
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
