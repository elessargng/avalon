import { InvalidPlayerNameError } from './errors.js';

const MAX_LENGTH = 24;

export class PlayerName {
  private constructor(readonly value: string) {}

  static create(raw: string): PlayerName {
    const value = raw.trim().replace(/\s+/g, ' ');
    if (value.length === 0) {
      throw new InvalidPlayerNameError('Escribe tu nombre para entrar en la sala.');
    }
    if (value.length > MAX_LENGTH) {
      throw new InvalidPlayerNameError(`El nombre no puede tener más de ${MAX_LENGTH} caracteres.`);
    }
    return new PlayerName(value);
  }

  equals(other: PlayerName): boolean {
    return this.value.localeCompare(other.value, 'es', { sensitivity: 'base' }) === 0;
  }
}
