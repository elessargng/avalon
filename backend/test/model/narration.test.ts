import { describe, expect, it } from 'vitest';
import { PHRASES_FILE } from '../../src/app.js';
import { NarrationService } from '../../src/model/narration/NarrationService.js';
import { InvalidPhraseBookError, PhraseBook } from '../../src/model/narration/PhraseBook.js';

const ALL_PHRASES = PhraseBook.fromFile(PHRASES_FILE);
const narrations = new NarrationService(ALL_PHRASES);
const phraseIds = (gameId: string, playerCount: number, specialRoles: string[] = []) =>
  narrations.compose({ gameId, playerCount, specialRoles }).steps.map((step) => step.phraseId);

describe('Libro de frases', () => {
  const book = PhraseBook.parse({
    frases: [
      {
        id: 'todos-cerrad-ojos',
        juegos: ['avalon', 'resistance'],
        variantes: ['Cerrad los ojos.', { texto: 'Camelot duerme.', juegos: ['avalon'] }, 'Dormid.'],
      },
    ],
  });

  it('da las variantes que valen para cada juego, con su audio numerado por posición', () => {
    expect(book.variantsFor('todos-cerrad-ojos', 'avalon')).toEqual([
      { file: 'todos-cerrad-ojos-1', text: 'Cerrad los ojos.' },
      { file: 'todos-cerrad-ojos-2', text: 'Camelot duerme.' },
      { file: 'todos-cerrad-ojos-3', text: 'Dormid.' },
    ]);
    expect(book.variantsFor('todos-cerrad-ojos', 'resistance').map((variant) => variant.file)).toEqual([
      'todos-cerrad-ojos-1',
      'todos-cerrad-ojos-3',
    ]);
  });

  it('falla si la frase no existe para el juego o el archivo está mal formado', () => {
    expect(() => book.variantsFor('todos-cerrad-ojos', 'quest')).toThrow(InvalidPhraseBookError);
    expect(() => book.variantsFor('nada', 'avalon')).toThrow(InvalidPhraseBookError);
    expect(() => PhraseBook.parse({})).toThrow(InvalidPhraseBookError);
    expect(() => PhraseBook.parse({ frases: [{ id: 'x', juegos: ['avalon'], variantes: [{ texto: 1 }] }] })).toThrow(
      InvalidPhraseBookError,
    );
  });

  it('narracion/frases.json tiene todas las frases de todos los guiones', () => {
    const configs: [string, number, string[]][] = [
      ['resistance', 5, []],
      ['avalon', 5, []],
      ['avalon', 5, ['merlin', 'assassin']],
      ['avalon', 7, ['merlin', 'percival', 'assassin']],
      ['avalon', 10, ['merlin', 'percival', 'assassin', 'morgana']],
      ['avalon', 10, ['merlin', 'percival', 'morgana', 'mordred', 'oberon']],
      ['quest', 4, []],
      ['quest', 5, []],
      ['quest', 6, ['youth']],
      ['quest', 10, ['troublemaker']],
    ];
    const used = new Set<string>();
    for (const [gameId, playerCount, roles] of configs) {
      phraseIds(gameId, playerCount, roles).forEach((id) => used.add(id));
    }
    // Cada frase del archivo la usa algún guion: no sobra ni falta ninguna.
    expect(used.size).toBe(27);
  });
});

describe('Guiones de la narración', () => {
  it('La Resistencia: los espías se reconocen', () => {
    expect(phraseIds('resistance', 5)).toEqual([
      'todos-cerrad-ojos',
      'espias-abrid-ojos',
      'espias-cerrad-ojos',
      'todos-abrid-ojos',
    ]);
  });

  it('Avalon con todos los personajes: Oberón no abre los ojos, Mordred no levanta el pulgar y Percival ve a Morgana', () => {
    expect(phraseIds('avalon', 10, ['merlin', 'percival', 'assassin', 'morgana', 'mordred', 'oberon'])).toEqual([
      'todos-cerrad-ojos',
      'esbirros-abrid-ojos-sin-oberon',
      'esbirros-cerrad-ojos',
      'esbirros-pulgar-para-merlin-sin-mordred',
      'merlin-abre-ojos',
      'merlin-cierra-ojos',
      'esbirros-bajad-pulgar',
      'merlin-morgana-pulgar-para-percival',
      'percival-abre-ojos-merlin-morgana',
      'percival-cierra-ojos',
      'merlin-morgana-bajad-pulgar',
      'todos-abrid-ojos',
    ]);
  });

  it('Avalon sin Merlín: solo se reconocen los esbirros', () => {
    expect(phraseIds('avalon', 5)).toEqual(['todos-cerrad-ojos', 'esbirros-abrid-ojos', 'esbirros-cerrad-ojos', 'todos-abrid-ojos']);
  });

  it('Avalon con Percival sin Morgana: Percival solo ve a Merlín', () => {
    expect(phraseIds('avalon', 7, ['merlin', 'percival', 'assassin'])).toContain('percival-abre-ojos-merlin');
  });

  it('Quest con 5 jugadores: la Cazadora Tuerta se da a conocer', () => {
    expect(phraseIds('quest', 5)).toEqual([
      'todos-cerrad-ojos',
      'cazadora-pulgar',
      'esbirros-abrid-ojos-sin-cazadora',
      'esbirros-cerrad-ojos',
      'cazadora-baja-pulgar',
      'lider-pulgar-si-mal',
      'clerigo-abre-ojos',
      'clerigo-cierra-ojos',
      'lider-baja-pulgar',
      'todos-abrid-ojos',
    ]);
  });

  it('Quest con 6 y el Alborotador: sin pasos de la Cazadora, y el líder Alborotador también levanta el pulgar', () => {
    const ids = phraseIds('quest', 6, ['troublemaker']);
    expect(ids).not.toContain('cazadora-pulgar');
    expect(ids).toContain('lider-pulgar-si-mal-o-alborotador');
  });

  it('pausa más larga cuando alguien tiene que mirar', () => {
    const steps = narrations.compose({ gameId: 'resistance', playerCount: 5, specialRoles: [] }).steps;
    expect(steps.map((step) => step.pauseAfterMs)).toEqual([2000, 6000, 2000, 2000]);
  });
});
