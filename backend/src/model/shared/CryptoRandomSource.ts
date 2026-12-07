import { randomInt } from 'node:crypto';
import type { RandomSource } from './RandomSource.js';

/** Fisher-Yates con un generador criptográfico: nadie puede predecir el reparto. */
export class CryptoRandomSource implements RandomSource {
  shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [result[i], result[j]] = [result[j] as T, result[i] as T];
    }
    return result;
  }
}
