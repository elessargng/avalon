import { trueLoyalty, type GameDefinition, type Lineup, type Sight } from '../GameDefinition.js';
import { roleById } from '../Role.js';
import { line, type NarrationScript, type ScriptLine } from '../../narration/NarrationScript.js';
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

/** El guion clásico de Avalon: los esbirros se reconocen, Merlín los ve y Percival ve a Merlín (y a Morgana). */
const narration: NarrationScript = ({ roles }) => {
  const merlin: ScriptLine[] = roles.has('merlin')
    ? [
        line(roles.has('mordred') ? 'esbirros-pulgar-para-merlin-sin-mordred' : 'esbirros-pulgar-para-merlin'),
        line('merlin-abre-ojos', 'long'),
        line('merlin-cierra-ojos'),
        line('esbirros-bajad-pulgar'),
      ]
    : [];
  const morgana = roles.has('morgana');
  const percival: ScriptLine[] = roles.has('percival')
    ? [
        line(morgana ? 'merlin-morgana-pulgar-para-percival' : 'merlin-pulgar-para-percival'),
        line(morgana ? 'percival-abre-ojos-merlin-morgana' : 'percival-abre-ojos-merlin', 'long'),
        line('percival-cierra-ojos'),
        line(morgana ? 'merlin-morgana-bajad-pulgar' : 'merlin-baja-pulgar'),
      ]
    : [];
  return [
    line('todos-cerrad-ojos'),
    line(roles.has('oberon') ? 'esbirros-abrid-ojos-sin-oberon' : 'esbirros-abrid-ojos', 'long'),
    line('esbirros-cerrad-ojos'),
    ...merlin,
    ...percival,
    line('todos-abrid-ojos'),
  ];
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
  narration,
};
