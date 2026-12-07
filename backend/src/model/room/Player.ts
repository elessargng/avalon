import type { PlayerName } from './PlayerName.js';

export interface Player {
  readonly id: string;
  readonly name: PlayerName;
  /** Secreto que solo conoce el propio jugador: le permite consultar su rol. */
  readonly token: string;
}
