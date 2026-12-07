import { describe, expect, it } from 'vitest';
import { GameSetup } from '../../src/model/game/GameSetup.js';
import { InvalidGameSetupError } from '../../src/model/game/InvalidGameSetupError.js';
import { noShuffle } from '../support/fakes.js';

const sorted = (roles: readonly string[]) => [...roles].sort();

describe('GameSetup', () => {
  it('La Resistencia con 7 jugadores: 4 de la Resistencia y 3 espías', () => {
    const setup = GameSetup.create({ gameId: 'resistance', playerCount: 7, specialRoles: [] });
    expect(setup.teams).toEqual({ good: 4, evil: 3 });
    expect(sorted(setup.roleDeck())).toEqual(sorted([...Array(4).fill('resistance-member'), ...Array(3).fill('spy')]));
  });

  it('Avalon completa cada bando con leales y esbirros', () => {
    const setup = GameSetup.create({ gameId: 'avalon', playerCount: 6, specialRoles: ['merlin', 'assassin'] });
    expect(setup.roleDeck()).toEqual(['merlin', 'loyal-servant', 'loyal-servant', 'loyal-servant', 'assassin', 'minion']);
  });

  it.each([
    [4, ['youth'], ['cleric', 'youth', 'loyal-servant', 'morgan-le-fay', 'blind-hunter'], { good: 2, evil: 2 }],
    [5, [], ['cleric', 'youth', 'loyal-servant', 'morgan-le-fay', 'blind-hunter', 'minion'], { good: 2, evil: 3 }],
    [6, ['troublemaker'], ['cleric', 'duke', 'troublemaker', 'morgan-le-fay', 'blind-hunter', 'minion'], { good: 3, evil: 3 }],
    [7, ['youth'], ['cleric', 'duke', 'youth', 'morgan-le-fay', 'blind-hunter', 'minion', 'minion'], { good: 3, evil: 4 }],
    [
      9,
      ['youth'],
      ['cleric', 'archduke', 'youth', 'loyal-servant', 'morgan-le-fay', 'blind-hunter', 'minion', 'minion', 'minion'],
      { good: 4, evil: 5 },
    ],
    [
      10,
      ['youth'],
      ['cleric', 'duke', 'archduke', 'youth', 'loyal-servant', 'morgan-le-fay', 'blind-hunter', 'minion', 'minion', 'minion'],
      { good: 5, evil: 5 },
    ],
  ])('Quest con %i jugadores sigue la tabla del Director’s Cut', (playerCount, chosen, deck, teams) => {
    const specialRoles = playerCount <= 5 ? [] : chosen;
    const setup = GameSetup.create({ gameId: 'quest', playerCount, specialRoles });
    expect(sorted(setup.roleDeck())).toEqual(sorted(deck));
    expect(setup.teams).toEqual(teams);
  });

  it('Quest con 4 o 5 jugadores aparta una carta del bien y reparte el resto', () => {
    const setup = GameSetup.create({ gameId: 'quest', playerCount: 5, specialRoles: [] });
    const { hands, setAside } = setup.deal(noShuffle);
    expect(setAside).toEqual(['cleric']);
    expect(hands).toEqual(['youth', 'loyal-servant', 'morgan-le-fay', 'blind-hunter', 'minion']);
  });

  it.each([
    [{ gameId: 'monopoly', playerCount: 5, specialRoles: [] }, 'Ese juego no existe.'],
    [{ gameId: 'avalon', playerCount: 4, specialRoles: [] }, 'Avalon se juega con entre 5 y 10 jugadores.'],
    [{ gameId: 'quest', playerCount: 11, specialRoles: [] }, 'Quest se juega con entre 4 y 10 jugadores.'],
    [{ gameId: 'avalon', playerCount: 5.5, specialRoles: [] }, 'Avalon se juega con entre 5 y 10 jugadores.'],
    [
      { gameId: 'resistance', playerCount: 5, specialRoles: ['merlin'] },
      'La Resistencia no admite el personaje «merlin» con este número de jugadores.',
    ],
    [
      { gameId: 'quest', playerCount: 5, specialRoles: ['troublemaker'] },
      'Quest no admite el personaje «troublemaker» con este número de jugadores.',
    ],
    [
      { gameId: 'quest', playerCount: 6, specialRoles: [] },
      'Tienes que elegir uno de estos personajes: Mozo o Alborotador.',
    ],
    [
      { gameId: 'quest', playerCount: 6, specialRoles: ['youth', 'troublemaker'] },
      'Tienes que elegir uno de estos personajes: Mozo o Alborotador.',
    ],
    [{ gameId: 'avalon', playerCount: 5, specialRoles: ['merlin', 'merlin'] }, 'Cada personaje especial solo puede elegirse una vez.'],
    [{ gameId: 'avalon', playerCount: 5, specialRoles: ['percival'] }, 'Percival necesita que Merlín también esté en juego.'],
    [{ gameId: 'avalon', playerCount: 5, specialRoles: ['assassin'] }, 'Asesino necesita que Merlín también esté en juego.'],
    [
      { gameId: 'avalon', playerCount: 5, specialRoles: ['merlin', 'morgana'] },
      'Morgana necesita que Percival también esté en juego.',
    ],
    [
      { gameId: 'avalon', playerCount: 5, specialRoles: ['merlin', 'assassin', 'mordred', 'oberon'] },
      'Has elegido 3 personajes del mal, pero con este número de jugadores ese bando solo tiene 2 plazas.',
    ],
  ])('rechaza %j', (input, message) => {
    expect(() => GameSetup.create(input)).toThrow(new InvalidGameSetupError(message));
  });
});
