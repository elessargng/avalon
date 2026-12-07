export interface RandomSource {
  /** Devuelve una copia barajada de los elementos, sin modificar el original. */
  shuffle<T>(items: readonly T[]): T[];
}
