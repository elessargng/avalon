import { describe, expect, it } from 'vitest';
import type { RoleId } from '../../src/model/game/Role.js';
import { ActionNotAvailableError, InvalidActionError } from '../../src/model/room/errors.js';
import { LastChance, type SeatedRole } from '../../src/model/room/LastChance.js';
import type { Player } from '../../src/model/room/Player.js';
import { PlayerName } from '../../src/model/room/PlayerName.js';

const player = (name: string): Player => ({ id: name, name: PlayerName.create(name), token: `token-${name}` });

/** Bien: Ana, Bea, Carlos (y el Duque o el Archiduque si se piden). Mal: Dani, Eva. */
function table(...extra: RoleId[]): { lastChance: LastChance; seats: Record<string, Player> } {
  const roles: [string, RoleId][] = [
    ['Ana', 'cleric'],
    ['Bea', 'loyal-servant'],
    ['Carlos', extra[0] ?? 'loyal-servant'],
    ['Dani', 'morgan-le-fay'],
    ['Eva', 'blind-hunter'],
  ];
  if (extra[1]) roles.push(['Fede', extra[1]]);
  const seated: SeatedRole[] = roles.map(([name, role]) => ({ player: player(name), role }));
  return {
    lastChance: new LastChance(seated),
    seats: Object.fromEntries(seated.map(({ player: p }) => [p.id, p])),
  };
}

function accuseAll(lastChance: LastChance, seats: Record<string, Player>, accusations: Record<string, [string, string]>) {
  Object.entries(accusations).forEach(([accuser, targets]) => lastChance.accuse(seats[accuser] as Player, targets));
}

const perfectAccusations: Record<string, [string, string]> = {
  Ana: ['Dani', 'Eva'],
  Bea: ['Dani', 'Eva'],
  Carlos: ['Eva', 'Dani'],
  Dani: ['Ana', 'Bea'],
  Eva: ['Ana', 'Carlos'],
};

describe('Última Oportunidad del Bien', () => {
  it('mantiene en secreto a quién se señala hasta que señalan todos', () => {
    const { lastChance, seats } = table();
    lastChance.accuse(seats.Ana as Player, ['Dani', 'Eva']);
    expect(lastChance.phase).toBe('accusing');
    expect(lastChance.accusers.map((p) => p.id)).toEqual(['Ana']);
    expect(lastChance.hands).toEqual([]);
    expect(lastChance.minions).toEqual([]);
    expect(lastChance.revealedRoles).toEqual([]);
  });

  it('gana el bien si sus manos señalan a todos los esbirros y solo a ellos', () => {
    const { lastChance, seats } = table();
    accuseAll(lastChance, seats, perfectAccusations);

    expect(lastChance.phase).toBe('finished');
    expect(lastChance.minions.map((p) => p.id)).toEqual(['Dani', 'Eva']);
    expect(lastChance.hands.filter((h) => h.loweredBy === 'evil').map((h) => h.accuser.id)).toEqual([
      'Dani',
      'Dani',
      'Eva',
      'Eva',
    ]);
    expect(lastChance.winner).toBe('good');
    expect(lastChance.revealedRoles).toHaveLength(5);
  });

  it('gana el mal si una mano del bien señala a un leal', () => {
    const { lastChance, seats } = table();
    accuseAll(lastChance, seats, { ...perfectAccusations, Bea: ['Dani', 'Ana'] });
    expect(lastChance.winner).toBe('evil');
  });

  it('gana el mal si ninguna mano del bien señala a algún esbirro', () => {
    const { lastChance, seats } = table();
    accuseAll(lastChance, seats, {
      ...perfectAccusations,
      Ana: ['Dani', 'Bea'],
      Bea: ['Dani', 'Carlos'],
      Carlos: ['Dani', 'Ana'],
    });
    expect(lastChance.winner).toBe('evil');
  });

  it('el Duque baja una mano equivocada y salva al bien', () => {
    const { lastChance, seats } = table('duke');
    accuseAll(lastChance, seats, { ...perfectAccusations, Bea: ['Dani', 'Ana'] });
    expect(lastChance.phase).toBe('duke');
    expect(lastChance.winner).toBeNull();

    lastChance.lowerHand(seats.Carlos as Player, { accuserId: 'Bea', targetId: 'Ana' });

    expect(lastChance.hands.find((h) => h.accuser.id === 'Bea' && h.target.id === 'Ana')?.loweredBy).toBe('duke');
    expect(lastChance.winner).toBe('good');
  });

  it('el Archiduque cambia a quién señala una mano', () => {
    const { lastChance, seats } = table('archduke');
    accuseAll(lastChance, seats, {
      ...perfectAccusations,
      Ana: ['Dani', 'Bea'],
      Bea: ['Dani', 'Ana'],
      Carlos: ['Dani', 'Bea'],
    });
    expect(lastChance.phase).toBe('archduke');

    lastChance.redirectHand(seats.Carlos as Player, { accuserId: 'Carlos', targetId: 'Bea' }, 'Eva');
    expect(lastChance.winner).toBe('evil');
  });

  it('con Duque y Archiduque actúan por turnos, y pueden pasar', () => {
    const { lastChance, seats } = table('duke', 'archduke');
    accuseAll(lastChance, seats, { ...perfectAccusations, Fede: ['Dani', 'Eva'] });
    expect(lastChance.phase).toBe('duke');
    expect(() => lastChance.redirectHand(seats.Fede as Player, null, null)).toThrow(ActionNotAvailableError);

    lastChance.lowerHand(seats.Carlos as Player, null);
    expect(lastChance.phase).toBe('archduke');
    lastChance.redirectHand(seats.Fede as Player, null, null);
    expect(lastChance.winner).toBe('good');
  });

  it('solo el Duque usa su poder, y solo sobre manos levantadas', () => {
    const { lastChance, seats } = table('duke');
    accuseAll(lastChance, seats, perfectAccusations);
    expect(() => lastChance.lowerHand(seats.Ana as Player, null)).toThrow(ActionNotAvailableError);
    expect(() => lastChance.lowerHand(seats.Carlos as Player, { accuserId: 'Dani', targetId: 'Ana' })).toThrow(
      InvalidActionError,
    );
  });

  it.each([
    [['Dani'], 'Tienes que señalar a dos jugadores distintos.'],
    [['Dani', 'Dani'], 'Tienes que señalar a dos jugadores distintos.'],
    [['Ana', 'Dani'], 'No puedes señalarte a ti mismo.'],
    [['Dani', 'Nadie'], 'Ese jugador no está en la sala.'],
  ])('rechaza señalar a %j', (targets, message) => {
    const { lastChance, seats } = table();
    expect(() => lastChance.accuse(seats.Ana as Player, targets)).toThrow(message);
  });

  it('permite cambiar de opinión mientras no hayan señalado todos', () => {
    const { lastChance, seats } = table();
    lastChance.accuse(seats.Ana as Player, ['Bea', 'Carlos']);
    accuseAll(lastChance, seats, perfectAccusations);
    expect(lastChance.winner).toBe('good');
    expect(() => lastChance.accuse(seats.Ana as Player, ['Bea', 'Carlos'])).toThrow(ActionNotAvailableError);
  });
});
