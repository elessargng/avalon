import { describe, expect, it } from 'vitest';
import { GameSetup } from '../../src/model/game/GameSetup.js';
import {
  ActionNotAvailableError,
  DuplicatePlayerNameError,
  InvalidActionError,
  InvalidPlayerNameError,
  NotAPlayerError,
  RolesNotAssignedError,
  RoomFullError,
} from '../../src/model/room/errors.js';
import type { Player } from '../../src/model/room/Player.js';
import { PlayerName } from '../../src/model/room/PlayerName.js';
import { Room } from '../../src/model/room/Room.js';
import { noShuffle, reverseShuffle } from '../support/fakes.js';

const player = (name: string): Player => ({ id: `id-${name}`, name: PlayerName.create(name), token: `token-${name}` });

function avalonRoom(): Room {
  const setup = GameSetup.create({
    gameId: 'avalon',
    playerCount: 5,
    specialRoles: ['merlin', 'percival', 'assassin', 'morgana'],
  });
  return new Room('sala', setup);
}

function fill(room: Room, names: readonly string[]): void {
  names.forEach((name) => room.seat(player(name), noShuffle));
}

describe('Room', () => {
  it('espera a que todos estén listos antes de repartir', () => {
    const room = avalonRoom();
    fill(room, ['Ana', 'Bea']);
    expect(room.status).toBe('waiting-for-players');
    expect(() => room.revealFor('token-Ana')).toThrow(RolesNotAssignedError);
  });

  it('reparte los roles al sentarse el último jugador', () => {
    const room = avalonRoom();
    fill(room, ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
    expect(room.status).toBe('roles-assigned');
    // Mazo sin barajar: Merlín, Percival, Leal | Asesino, Morgana
    expect(room.revealFor('token-Ana')).toMatchObject({
      role: { id: 'merlin' },
      knownPlayers: [
        { name: 'Dani', hint: 'Del bando del mal' },
        { name: 'Eva', hint: 'Del bando del mal' },
      ],
    });
    expect(room.revealFor('token-Bea').knownPlayers).toEqual([
      { name: 'Ana', hint: 'Merlín o Morgana' },
      { name: 'Eva', hint: 'Merlín o Morgana' },
    ]);
    expect(room.revealFor('token-Carlos').knownPlayers).toEqual([]);
  });

  it('sortea el primer líder al repartir', () => {
    const room = avalonRoom();
    fill(room, ['Ana', 'Bea', 'Carlos', 'Dani']);
    expect(room.firstLeader).toBeNull();
    fill(room, ['Eva']);
    expect(room.firstLeader?.name.value).toBe('Ana');
  });

  it('en Quest el Clérigo conoce la lealtad del primer líder, y el Alborotador aparenta ser del mal', () => {
    const room = new Room('sala', GameSetup.create({ gameId: 'quest', playerCount: 6, specialRoles: ['troublemaker'] }));
    const names = ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva', 'Fede'];
    names.forEach((name) => room.seat(player(name), reverseShuffle));
    // Reparto invertido: Esbirro, Cazadora, Morgana, Clérigo, Duque, Alborotador. Primer líder: Fede.
    expect(room.firstLeader?.name.value).toBe('Fede');
    expect(room.revealFor('token-Dani')).toMatchObject({
      role: { id: 'cleric' },
      knownPlayers: [{ name: 'Fede', hint: 'Primer líder: del bando del mal' }],
    });
    expect(room.revealFor('token-Ana').knownPlayers).toEqual([{ name: 'Carlos', hint: 'Esbirro de Mordred' }]);
    expect(room.revealFor('token-Bea').knownPlayers).toEqual([]);
  });

  it('no admite más jugadores de la cuenta', () => {
    const room = avalonRoom();
    fill(room, ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
    expect(() => room.seat(player('Fede'), noShuffle)).toThrow(RoomFullError);
  });

  it('no admite dos nombres iguales, sin distinguir mayúsculas ni tildes', () => {
    const room = avalonRoom();
    fill(room, ['Inés']);
    expect(() => room.seat(player('ines'), noShuffle)).toThrow(DuplicatePlayerNameError);
  });

  it('no revela nada a quien no está sentado', () => {
    const room = avalonRoom();
    fill(room, ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
    expect(() => room.revealFor('token-falso')).toThrow(NotAPlayerError);
  });
});

function questRoom(playerCount: number): Room {
  const room = new Room('sala', GameSetup.create({ gameId: 'quest', playerCount, specialRoles: ['troublemaker'] }));
  ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva', 'Fede', 'Gema'].slice(0, playerCount).forEach((name) => room.seat(player(name), reverseShuffle));
  return room;
}

describe('Acciones de mesa', () => {
  it('un jugador muestra su lealtad a otro y solo el receptor la conoce', () => {
    // Reparto invertido con 6: Esbirro, Cazadora, Morgana, Clérigo, Duque, Alborotador.
    const room = questRoom(6);
    room.showLoyalty('token-Ana', 'id-Dani');

    expect(room.loyaltyRevealLog.map(({ from, to }) => [from.name.value, to.name.value])).toEqual([['Ana', 'Dani']]);
    expect(room.revealFor('token-Dani').loyaltiesShown).toEqual([
      { player: expect.objectContaining({ id: 'id-Ana' }), loyalty: 'evil' },
    ]);
    expect(room.revealFor('token-Bea').loyaltiesShown).toEqual([]);
  });

  it('el Alborotador muestra la lealtad del mal', () => {
    const room = questRoom(6);
    room.showLoyalty('token-Fede', 'id-Eva');
    expect(room.revealFor('token-Eva').loyaltiesShown[0]?.loyalty).toBe('evil');
  });

  it('solo hay comprobaciones de lealtad cuando el juego reparte amuletos', () => {
    expect(questRoom(6).hasLoyaltyChecks).toBe(true);
    const quest5 = new Room('sala', GameSetup.create({ gameId: 'quest', playerCount: 5, specialRoles: [] }));
    ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva'].forEach((name) => quest5.seat(player(name), noShuffle));
    expect(quest5.hasLoyaltyChecks).toBe(false);
    expect(() => quest5.showLoyalty('token-Ana', 'id-Bea')).toThrow(ActionNotAvailableError);

    const avalon = avalonRoom();
    fill(avalon, ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
    expect(() => avalon.showLoyalty('token-Ana', 'id-Bea')).toThrow(ActionNotAvailableError);
  });

  it('no se muestra la lealtad a uno mismo ni a quien no está', () => {
    const room = questRoom(6);
    expect(() => room.showLoyalty('token-Ana', 'id-Ana')).toThrow(InvalidActionError);
    expect(() => room.showLoyalty('token-Ana', 'id-Nadie')).toThrow(InvalidActionError);
    expect(() => room.showLoyalty('token-falso', 'id-Bea')).toThrow(NotAPlayerError);
  });

  it('la Última Oportunidad del Bien solo existe en Quest, empieza una vez y se juega con los roles repartidos', () => {
    const room = questRoom(6);
    room.startLastChance('token-Ana');
    expect(room.lastChance?.phase).toBe('accusing');
    expect(() => room.startLastChance('token-Bea')).toThrow(ActionNotAvailableError);

    const avalon = avalonRoom();
    fill(avalon, ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
    expect(() => avalon.startLastChance('token-Ana')).toThrow(ActionNotAvailableError);

    const waiting = avalonRoom();
    fill(waiting, ['Ana']);
    expect(() => waiting.startLastChance('token-Ana')).toThrow(RolesNotAssignedError);
  });

  it('juega la Última Oportunidad completa: el Duque corrige una mano', () => {
    const room = questRoom(6);
    room.startLastChance('token-Ana');
    const accusations: Record<string, string[]> = {
      Ana: ['id-Bea', 'id-Carlos'],
      Bea: ['id-Ana', 'id-Carlos'],
      Carlos: ['id-Ana', 'id-Bea'],
      Dani: ['id-Ana', 'id-Bea'],
      Eva: ['id-Carlos', 'id-Fede'],
      Fede: ['id-Ana', 'id-Bea'],
    };
    Object.entries(accusations).forEach(([name, targets]) => room.accuse(`token-${name}`, targets));
    // Esbirros: Ana, Bea y Carlos. Eva, el Duque, señaló por error a Fede y baja esa mano.
    expect(room.lastChance?.phase).toBe('duke');
    expect(room.lastChance?.minions.map((p) => p.name.value)).toEqual(['Ana', 'Bea', 'Carlos']);
    room.lowerHand('token-Eva', { accuserId: 'id-Eva', targetId: 'id-Fede' });
    expect(room.lastChance?.winner).toBe('good');
  });
});

describe('PlayerName', () => {
  it('normaliza espacios', () => {
    expect(PlayerName.create('  Ana   María ').value).toBe('Ana María');
  });

  it.each(['', '   ', 'x'.repeat(25)])('rechaza «%s»', (raw) => {
    expect(() => PlayerName.create(raw)).toThrow(InvalidPlayerNameError);
  });
});
