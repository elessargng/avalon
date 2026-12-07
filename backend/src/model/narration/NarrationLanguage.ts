import { ApplicationError } from '../shared/ApplicationError.js';

/** Variantes del español en que se narra: cada una con sus frases y sus audios. */
export const NARRATION_LANGUAGES = ['es-ES', 'es-419'] as const;

export type NarrationLanguage = (typeof NARRATION_LANGUAGES)[number];

export const DEFAULT_NARRATION_LANGUAGE: NarrationLanguage = 'es-ES';

export class InvalidNarrationLanguageError extends ApplicationError {
  readonly code = 'INVALID_NARRATION_LANGUAGE';

  constructor() {
    super('La narración solo está disponible en español de España o latinoamericano.');
  }
}

export function narrationLanguage(value: string): NarrationLanguage {
  const language = NARRATION_LANGUAGES.find((candidate) => candidate === value);
  if (!language) throw new InvalidNarrationLanguageError();
  return language;
}
