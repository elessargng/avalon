export interface IdGenerator {
  /** Identificador único e impredecible: sirve también como secreto. */
  next(): string;
}
