import type { GameInfo, LineupInfo, RoleInfo, RoomInfo } from '../../src/api/types';

const role = (id: string, name: string, pluralName: string, side: 'good' | 'evil'): RoleInfo => ({
  id,
  name,
  pluralName,
  side,
  description: `Descripción de ${name}.`,
});

export const ROLES = {
  member: role('resistance-member', 'Miembro de la Resistencia', 'Miembros de la Resistencia', 'good'),
  spy: role('spy', 'Espía', 'Espías', 'evil'),
  merlin: role('merlin', 'Merlín', 'Merlín', 'good'),
  percival: role('percival', 'Percival', 'Percival', 'good'),
  servant: role('loyal-servant', 'Leal servidor de Arturo', 'Leales servidores de Arturo', 'good'),
  assassin: role('assassin', 'Asesino', 'Asesino', 'evil'),
  morgana: role('morgana', 'Morgana', 'Morgana', 'evil'),
  minion: role('minion', 'Esbirro de Mordred', 'Esbirros de Mordred', 'evil'),
  cleric: role('cleric', 'Clérigo', 'Clérigo', 'good'),
  youth: role('youth', 'Mozo', 'Mozo', 'good'),
  troublemaker: role('troublemaker', 'Alborotador', 'Alborotador', 'good'),
  duke: role('duke', 'Duque', 'Duque', 'good'),
  morganLeFay: role('morgan-le-fay', 'Morgana', 'Morgana', 'evil'),
  hunter: role('blind-hunter', 'Cazadora Tuerta', 'Cazadora Tuerta', 'evil'),
};

const STANDARD_TEAMS: readonly [number, number, number][] = [
  [5, 3, 2],
  [6, 4, 2],
  [7, 4, 3],
  [8, 5, 3],
  [9, 6, 3],
  [10, 6, 4],
];

function lineup(playerCount: number, good: number, evil: number, overrides: Partial<LineupInfo> = {}): LineupInfo {
  return {
    playerCount,
    teams: { good, evil },
    setAside: 0,
    fixedRoles: [],
    optionalRoles: [],
    defaultOptionalRoles: [],
    choices: [],
    ...overrides,
  };
}

const AVALON_OPTIONAL = [
  { ...ROLES.merlin, requires: null },
  { ...ROLES.percival, requires: 'merlin' },
  { ...ROLES.assassin, requires: 'merlin' },
  { ...ROLES.morgana, requires: 'percival' },
];

const QUEST_ALWAYS = [ROLES.cleric, ROLES.morganLeFay, ROLES.hunter];
const YOUTH_OR_TROUBLEMAKER = { roles: [ROLES.youth, ROLES.troublemaker], defaultRole: 'youth' };

export const GAMES: readonly GameInfo[] = [
  {
    id: 'resistance',
    name: 'La Resistencia',
    summary: 'La partida clásica.',
    baseRoles: { good: ROLES.member, evil: ROLES.spy },
    lineups: STANDARD_TEAMS.map(([count, good, evil]) => lineup(count, good, evil)),
  },
  {
    id: 'avalon',
    name: 'Avalon',
    summary: 'Elige los personajes especiales.',
    baseRoles: { good: ROLES.servant, evil: ROLES.minion },
    lineups: STANDARD_TEAMS.map(([count, good, evil]) =>
      lineup(count, good, evil, { optionalRoles: AVALON_OPTIONAL, defaultOptionalRoles: ['merlin', 'assassin'] }),
    ),
  },
  {
    id: 'quest',
    name: 'Quest',
    summary: 'Director’s Cut.',
    baseRoles: { good: ROLES.servant, evil: ROLES.minion },
    lineups: [
      lineup(5, 2, 3, { setAside: 1, fixedRoles: [...QUEST_ALWAYS, ROLES.youth] }),
      lineup(6, 3, 3, { fixedRoles: [...QUEST_ALWAYS, ROLES.duke], choices: [YOUTH_OR_TROUBLEMAKER] }),
    ],
  },
];

let revision = 0;

/** Cada sala creada es más reciente que la anterior, como las que emite el servidor. */
export function avalonRoom(overrides: Partial<RoomInfo> = {}): RoomInfo {
  return {
    id: 'sala-1',
    revision: ++revision,
    game: { id: 'avalon', name: 'Avalon' },
    playerCount: 5,
    status: 'waiting-for-players',
    teams: { good: 3, evil: 2 },
    roles: [
      { ...ROLES.merlin, count: 1 },
      { ...ROLES.servant, count: 2 },
      { ...ROLES.assassin, count: 1 },
      { ...ROLES.minion, count: 1 },
    ],
    setAside: 0,
    players: [],
    firstLeader: null,
    tableActions: { loyaltyChecks: false, lastChance: false },
    loyaltyReveals: [],
    lastChance: null,
    ...overrides,
  };
}

/** Quest con 6 jugadores y los roles ya repartidos. */
export function questRoom(overrides: Partial<RoomInfo> = {}): RoomInfo {
  return avalonRoom({
    game: { id: 'quest', name: 'Quest' },
    playerCount: 6,
    status: 'roles-assigned',
    teams: { good: 3, evil: 3 },
    roles: [
      { ...ROLES.cleric, count: 1 },
      { ...ROLES.youth, count: 1 },
      { ...ROLES.duke, count: 1 },
      { ...ROLES.morganLeFay, count: 1 },
      { ...ROLES.hunter, count: 1 },
      { ...ROLES.minion, count: 1 },
    ],
    players: players('Ana', 'Bea', 'Carlos', 'Dani', 'Eva', 'Fede'),
    firstLeader: { id: 'id-Carlos', name: 'Carlos' },
    tableActions: { loyaltyChecks: true, lastChance: true },
    ...overrides,
  });
}

export const players = (...names: string[]) => names.map((name) => ({ id: `id-${name}`, name }));
