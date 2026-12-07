import type { Narration } from '../model/narration/NarrationService.js';

export interface NarrationResource {
  readonly game: { readonly id: string; readonly name: string };
  /** Los audios están en la carpeta de este idioma. */
  readonly language: string;
  readonly steps: readonly {
    readonly phraseId: string;
    /** `file` es el nombre del audio sin extensión. */
    readonly variants: readonly { readonly file: string; readonly text: string }[];
    readonly pauseAfterMs: number;
  }[];
}

export function renderNarration({ setup, language, steps }: Narration): NarrationResource {
  return {
    game: { id: setup.game.id, name: setup.game.name },
    language,
    steps: steps.map(({ phraseId, variants, pauseAfterMs }) => ({ phraseId, variants, pauseAfterMs })),
  };
}
