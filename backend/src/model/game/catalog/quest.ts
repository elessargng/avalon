import type { GameDefinition, Lineup, Sight } from '../GameDefinition.js';
import { roleById, type RoleId } from '../Role.js';
import type { Side } from '../Side.js';

/*
 * Reglamento no oficial «Quest – Director's Cut». Se juega con las 11 cartas de la caja:
 * el Clérigo, Morgana y la Cazadora Tuerta están siempre; con 4 o 5 jugadores se aparta
 * boca abajo una carta del bien, y con 6 o más se elige entre el Mozo y el Alborotador.
 */
const ALWAYS: readonly RoleId[] = ['cleric', 'morgan-le-fay', 'blind-hunter'];
const YOUTH_OR_TROUBLEMAKER = { roles: ['youth', 'troublemaker'], defaultRole: 'youth' } as const;

function lineup(good: number, evil: number, extra: readonly RoleId[], setAsideGood = 0): Lineup {
  return {
    cards: { good, evil },
    setAsideGood,
    fixedRoles: [...ALWAYS, ...extra],
    optionalRoles: [],
    defaultOptionalRoles: [],
    choices: setAsideGood > 0 ? [] : [YOUTH_OR_TROUBLEMAKER],
  };
}

const LINEUPS: ReadonlyMap<number, Lineup> = new Map([
  [4, lineup(3, 2, ['youth'], 1)],
  [5, lineup(3, 3, ['youth'], 1)],
  [6, lineup(3, 3, ['duke'])],
  [7, lineup(3, 4, ['duke'])],
  [8, lineup(4, 4, ['duke'])],
  [9, lineup(4, 5, ['archduke'])],
  [10, lineup(5, 5, ['duke', 'archduke'])],
]);

/** El Alborotador miente cuando investigan su lealtad, sea el Clérigo o un amuleto. */
const shownLoyalty = (role: RoleId): Side => (role === 'troublemaker' ? 'evil' : roleById(role).side);
const appearsEvil = (role: RoleId) => shownLoyalty(role) === 'evil';

const sight: Sight = (viewer, target, { playerCount, targetIsFirstLeader }) => {
  if (viewer === 'cleric' && targetIsFirstLeader) {
    return appearsEvil(target) ? 'Primer líder: del bando del mal' : 'Primer líder: del bando del bien';
  }
  const viewerIsKnownMinion = roleById(viewer).side === 'evil' && viewer !== 'blind-hunter';
  if (!viewerIsKnownMinion || roleById(target).side !== 'evil') return null;
  if (target === 'blind-hunter') return playerCount <= 5 ? 'Cazadora Tuerta' : null;
  return 'Esbirro de Mordred';
};

export const QUEST: GameDefinition = {
  id: 'quest',
  name: 'Quest',
  summary:
    "Versión Director's Cut: sin votaciones, con amuletos, el Clérigo y la caza de la Cazadora Tuerta.",
  lineups: LINEUPS,
  baseRoles: { good: 'loyal-servant', evil: 'minion' },
  roleRequirements: new Map(),
  sight,
  // La preparación reparte amuletos a partir de 6 jugadores: 1 con 6, 2 con 7 y 3 con 8 o más.
  tableActions: { loyaltyChecksFrom: 6, shownLoyalty, lastChance: true },
};
