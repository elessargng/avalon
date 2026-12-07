import type { GameDefinition } from './GameDefinition.js';
import { GAMES } from './catalog/games.js';

/** Juegos disponibles y sus reglas de configuración. */
export class GameCatalog {
  list(): readonly GameDefinition[] {
    return GAMES;
  }
}
