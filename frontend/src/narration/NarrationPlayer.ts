/** Reproduce los audios de la narración. */
export interface NarrationPlayer {
  /** Se llama dentro del clic: los móviles solo dejan sonar el audio que empieza el usuario. */
  unlock(): void;
  /** Resuelve al terminar el audio (ruta dentro de public/narracion); falla si no se puede o si se cancela. */
  play(file: string, signal: AbortSignal): Promise<void>;
  /** Espera en silencio; falla si se cancela. */
  wait(ms: number, signal: AbortSignal): Promise<void>;
}

/** Los audios generados con la herramienta narrador, servidos desde public/narracion. */
export const audioUrl = (file: string) => `${import.meta.env.BASE_URL}narracion/${file}.mp3`;

// Medio segundo de silencio: basta para que el navegador dé por autorizado el reproductor.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

export function htmlNarrationPlayer(): NarrationPlayer {
  const audio = new Audio();

  return {
    unlock() {
      audio.src = SILENCE;
      audio.play().catch(() => {});
    },

    play(file, signal) {
      return new Promise<void>((resolve, reject) => {
        const finish = (outcome: () => void) => {
          audio.removeEventListener('ended', onEnded);
          audio.removeEventListener('error', onError);
          signal.removeEventListener('abort', onAbort);
          outcome();
        };
        const onEnded = () => finish(resolve);
        const onError = () => finish(() => reject(new Error(`No se pudo reproducir ${file}.`)));
        const onAbort = () => {
          audio.pause();
          finish(() => reject(signal.reason));
        };
        audio.addEventListener('ended', onEnded);
        audio.addEventListener('error', onError);
        signal.addEventListener('abort', onAbort);
        audio.src = audioUrl(file);
        audio.play().catch(onError);
      });
    },

    wait(ms, signal) {
      return new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          signal.removeEventListener('abort', onAbort);
          resolve();
        }, ms);
        const onAbort = () => {
          window.clearTimeout(timer);
          reject(signal.reason);
        };
        signal.addEventListener('abort', onAbort);
      });
    },
  };
}
