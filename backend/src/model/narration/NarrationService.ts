import { GameSetup, type GameSetupInput } from '../game/GameSetup.js';
import type { Pause } from './NarrationScript.js';
import type { PhraseBook, PhraseVariant } from './PhraseBook.js';

export interface NarrationStep {
  readonly phraseId: string;
  /** Formas de decir la frase: quien la reproduce elige una al azar. */
  readonly variants: readonly PhraseVariant[];
  readonly pauseAfterMs: number;
}

export interface Narration {
  readonly setup: GameSetup;
  readonly steps: readonly NarrationStep[];
}

const PAUSE_MS: Readonly<Record<Pause, number>> = { short: 2000, long: 6000 };

/** Compone la narración de la fase de ojos cerrados para una configuración de partida. */
export class NarrationService {
  constructor(private readonly phrases: PhraseBook) {}

  compose(input: GameSetupInput): Narration {
    const setup = GameSetup.create(input);
    const script = setup.game.narration({ roles: new Set(setup.roleDeck()), playerCount: setup.playerCount });
    return {
      setup,
      steps: script.map(({ phraseId, pause }) => ({
        phraseId,
        variants: this.phrases.variantsFor(phraseId, setup.game.id),
        pauseAfterMs: PAUSE_MS[pause],
      })),
    };
  }
}
