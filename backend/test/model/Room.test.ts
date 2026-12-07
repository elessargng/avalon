import { describe, expect, it } from 'vitest';
import { GameSetup } from '../../src/model/game/GameSetup.js';
import {
  DuplicatePlayerNameError,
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

describe('PlayerName', () => {
  it('normaliza espacios', () => {
    expect(PlayerName.create('  Ana   María ').value).toBe('Ana María');
  });

  it.each(['', '   ', 'x'.repeat(25)])('rechaza «%s»', (raw) => {
    expect(() => PlayerName.create(raw)).toThrow(InvalidPlayerNameError);
  });
});
