import type { GameDefinition } from '../GameDefinition.js';
import { AVALON } from './avalon.js';
import { QUEST } from './quest.js';
import { RESISTANCE } from './resistance.js';

export const GAMES: readonly GameDefinition[] = [RESISTANCE, AVALON, QUEST];

export function findGame(id: string): GameDefinition | undefined {
  return GAMES.find((game) => game.id === id);
}
