import type { RoleId } from '../game/Role.js';

/** Pausa tras una frase: breve entre órdenes, larga cuando alguien tiene que mirar. */
export type Pause = 'short' | 'long';

export interface ScriptLine {
  readonly phraseId: string;
  readonly pause: Pause;
}

export interface ScriptContext {
  /** Todos los personajes de la partida, también la carta apartada: el guion se lee completo. */
  readonly roles: ReadonlySet<RoleId>;
  readonly playerCount: number;
}

/** El guion de la fase de ojos cerrados de un juego, según los personajes en juego. */
export type NarrationScript = (context: ScriptContext) => readonly ScriptLine[];

export const line = (phraseId: string, pause: Pause = 'short'): ScriptLine => ({ phraseId, pause });
