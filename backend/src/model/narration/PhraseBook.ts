import { readFileSync } from 'node:fs';
import type { GameId } from '../game/GameDefinition.js';

export interface PhraseVariant {
  /** Nombre del audio sin extensión: el id de la frase y la posición de la variante. */
  readonly file: string;
  readonly text: string;
}

interface Variant {
  readonly text: string;
  /** null: vale para todos los juegos de la frase. */
  readonly games: readonly string[] | null;
}

interface Phrase {
  readonly games: readonly string[];
  readonly variants: readonly Variant[];
}

export class InvalidPhraseBookError extends Error {}

/**
 * Las frases de la narración (narracion/frases.json): cada una con sus variantes,
 * para que la narración no suene siempre igual.
 */
export class PhraseBook {
  private constructor(private readonly phrases: ReadonlyMap<string, Phrase>) {}

  static fromFile(path: string): PhraseBook {
    return PhraseBook.parse(JSON.parse(readFileSync(path, 'utf8')) as unknown);
  }

  static parse(json: unknown): PhraseBook {
    const list = (json as { frases?: unknown } | null)?.frases;
    if (!Array.isArray(list)) throw new InvalidPhraseBookError('Falta la lista «frases».');
    return new PhraseBook(new Map(list.map((entry: unknown) => parsePhrase(entry))));
  }

  has(phraseId: string): boolean {
    return this.phrases.has(phraseId);
  }

  /** Las variantes que valen para ese juego. */
  variantsFor(phraseId: string, gameId: GameId): PhraseVariant[] {
    const phrase = this.phrases.get(phraseId);
    if (!phrase?.games.includes(gameId)) {
      throw new InvalidPhraseBookError(`La frase «${phraseId}» no existe para ${gameId}.`);
    }
    const variants = phrase.variants
      .map((variant, index) => ({ variant, file: `${phraseId}-${index + 1}` }))
      .filter(({ variant }) => !variant.games || variant.games.includes(gameId))
      .map(({ variant, file }) => ({ file, text: variant.text }));
    if (variants.length === 0) {
      throw new InvalidPhraseBookError(`La frase «${phraseId}» no tiene variantes para ${gameId}.`);
    }
    return variants;
  }
}

function parsePhrase(entry: unknown): [string, Phrase] {
  const { id, juegos, variantes } = (entry ?? {}) as { id?: unknown; juegos?: unknown; variantes?: unknown };
  if (typeof id !== 'string' || !isStringList(juegos) || !Array.isArray(variantes)) {
    throw new InvalidPhraseBookError(`Frase mal formada: ${JSON.stringify(entry)}`);
  }
  return [id, { games: juegos, variants: variantes.map((variant: unknown) => parseVariant(id, variant)) }];
}

function parseVariant(phraseId: string, variant: unknown): Variant {
  if (typeof variant === 'string') return { text: variant, games: null };
  const { texto, juegos } = (variant ?? {}) as { texto?: unknown; juegos?: unknown };
  if (typeof texto !== 'string' || !isStringList(juegos)) {
    throw new InvalidPhraseBookError(`Variante mal formada en «${phraseId}»: ${JSON.stringify(variant)}`);
  }
  return { text: texto, games: juegos };
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');
