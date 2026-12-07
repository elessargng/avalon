import { trueLoyalty, type GameDefinition, type Lineup } from '../GameDefinition.js';
import { line } from '../../narration/NarrationScript.js';
import { STANDARD_TEAMS } from './standardTeams.js';

const lineup = (cards: Lineup['cards']): Lineup => ({
  cards,
  setAsideGood: 0,
  fixedRoles: [],
  optionalRoles: [],
  defaultOptionalRoles: [],
  choices: [],
});

export const RESISTANCE: GameDefinition = {
  id: 'resistance',
  name: 'La Resistencia',
  summary: 'La partida clásica: la Resistencia contra los espías. No tiene personajes especiales.',
  lineups: new Map([...STANDARD_TEAMS].map(([count, teams]) => [count, lineup(teams)])),
  baseRoles: { good: 'resistance-member', evil: 'spy' },
  roleRequirements: new Map(),
  sight: (viewer, target) => (viewer === 'spy' && target === 'spy' ? 'Espía' : null),
  tableActions: { loyaltyChecksFrom: null, shownLoyalty: trueLoyalty, lastChance: false },
  narration: () => [
    line('todos-cerrad-ojos'),
    line('espias-abrid-ojos', 'long'),
    line('espias-cerrad-ojos'),
    line('todos-abrid-ojos'),
  ],
};
