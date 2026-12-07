import { trueLoyalty, type GameDefinition, type Lineup, type Sight } from '../GameDefinition.js';
import { roleById } from '../Role.js';
import { STANDARD_TEAMS } from './standardTeams.js';

const lineup = (cards: Lineup['cards']): Lineup => ({
  cards,
  setAsideGood: 0,
  fixedRoles: [],
  optionalRoles: ['merlin', 'percival', 'assassin', 'morgana', 'mordred', 'oberon'],
  defaultOptionalRoles: ['merlin', 'assassin'],
  choices: [],
});

const sight: Sight = (viewer, target) => {
  const targetIsEvil = roleById(target).side === 'evil';
  switch (viewer) {
    case 'merlin':
      return targetIsEvil && target !== 'mordred' ? 'Del bando del mal' : null;
    case 'percival':
      return target === 'merlin' || target === 'morgana' ? 'Merlín o Morgana' : null;
    case 'oberon':
      return null;
    default:
      return roleById(viewer).side === 'evil' && targetIsEvil && target !== 'oberon' ? 'Esbirro de Mordred' : null;
  }
};

export const AVALON: GameDefinition = {
  id: 'avalon',
  name: 'Avalon',
  summary: 'Los leales de Arturo contra los esbirros de Mordred. Tú eliges qué personajes especiales participan.',
  lineups: new Map([...STANDARD_TEAMS].map(([count, teams]) => [count, lineup(teams)])),
  baseRoles: { good: 'loyal-servant', evil: 'minion' },
  roleRequirements: new Map([
    ['percival', 'merlin'],
    ['assassin', 'merlin'],
    ['morgana', 'percival'],
  ]),
  sight,
  tableActions: { loyaltyChecksFrom: null, shownLoyalty: trueLoyalty, lastChance: false },
};
