import type { IdGenerator } from '../../src/model/shared/IdGenerator.js';
import type { RandomSource } from '../../src/model/shared/RandomSource.js';

/** "Baraja" sin alterar el orden: el reparto es predecible en los tests. */
export const noShuffle: RandomSource = { shuffle: (items) => [...items] };

export const reverseShuffle: RandomSource = { shuffle: (items) => [...items].reverse() };

export function sequentialIds(prefix = 'id'): IdGenerator {
  let n = 0;
  return { next: () => `${prefix}-${++n}` };
}
