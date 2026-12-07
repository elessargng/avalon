import type { LastChanceInfo } from '../../api/types';
import { goodHandsText, names, phaseText } from './lastChanceText';

/** Lo que oye la mesa en cada paso de la Última Oportunidad del Bien. */
export function describeLastChanceChange(
  previous: LastChanceInfo | null,
  next: LastChanceInfo | null,
  myPlayerId: string | null,
  playerCount: number,
): string | null {
  if (!next) return null;
  if (!previous) {
    return 'Empieza la Última Oportunidad del Bien. Señala a dos jugadores.';
  }
  if (previous.phase === 'accusing' && next.phase === 'accusing') {
    return describeNewAccusers(previous, next, myPlayerId, playerCount);
  }
  if (previous.phase === 'accusing') {
    const hands = goodHandsText(next).map(({ accuser, text }) => `${accuser.name} ${text}`);
    return [
      `Han señalado todos. Bajan las manos los Esbirros de Mordred: ${names(next.minions)}.`,
      ...hands,
      phaseText(next),
    ].join(' ');
  }
  if (previous.phase === 'duke' && next.phase !== 'duke') {
    const lowered = next.hands.find((hand) => hand.loweredBy === 'duke');
    const action = lowered
      ? `El Duque baja la mano de ${lowered.accuser.name} que señalaba a ${lowered.target.name}.`
      : 'El Duque no baja ninguna mano.';
    return `${action} ${phaseText(next)}`;
  }
  if (previous.phase === 'archduke' && next.phase !== 'archduke') {
    const changed = next.hands.find((hand) => hand.redirectedFrom);
    const action = changed
      ? `El Archiduque cambia la mano de ${changed.accuser.name}: ahora señala a ${changed.target.name} en vez de a ${changed.redirectedFrom?.name ?? ''}.`
      : 'El Archiduque no cambia ninguna mano.';
    return `${action} ${phaseText(next)}`;
  }
  return null;
}

function describeNewAccusers(
  previous: LastChanceInfo,
  next: LastChanceInfo,
  myPlayerId: string | null,
  playerCount: number,
): string | null {
  const newcomers = next.accusers.filter((player) => !previous.accusers.some((known) => known.id === player.id));
  if (newcomers.length === 0) return null;
  const missing = playerCount - next.accusers.length;
  const who = newcomers.map((player) => (player.id === myPlayerId ? 'Has señalado.' : `${player.name} ha señalado.`));
  return `${who.join(' ')} ${missing === 1 ? 'Falta 1.' : `Faltan ${missing}.`}`;
}
