import type { HandInfo, LastChanceInfo, PlayerInfo, Side } from '../../api/types';

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

export const names = (players: readonly PlayerInfo[]) => listFormat.format(players.map((player) => player.name));

/** «Bea y a Carlos»: los objetivos de un jugador, con lo que les pasó a sus manos. */
function targetsText(hands: readonly HandInfo[]): string {
  return hands
    .map((hand) => {
      if (hand.loweredBy === 'duke') return `${hand.target.name} (mano bajada por el Duque)`;
      if (hand.redirectedFrom) return `${hand.target.name} (antes ${hand.redirectedFrom.name}; la cambió el Archiduque)`;
      return hand.target.name;
    })
    .join(' y a ');
}

/** Una frase por jugador del bien con sus manos: «Ana señala a Bea y a Carlos.» */
export function goodHandsText(lastChance: LastChanceInfo): { readonly accuser: PlayerInfo; readonly text: string }[] {
  const minionIds = new Set(lastChance.minions.map((minion) => minion.id));
  const accusers = new Map<string, { accuser: PlayerInfo; hands: HandInfo[] }>();
  lastChance.hands
    .filter((hand) => !minionIds.has(hand.accuser.id))
    .forEach((hand) => {
      const entry = accusers.get(hand.accuser.id) ?? { accuser: hand.accuser, hands: [] };
      entry.hands.push(hand);
      accusers.set(hand.accuser.id, entry);
    });
  return [...accusers.values()].map(({ accuser, hands }) => ({
    accuser,
    text: `señala a ${targetsText(hands)}.`,
  }));
}

export const raisedHands = (lastChance: LastChanceInfo) => lastChance.hands.filter((hand) => !hand.loweredBy);

export const handLabel = (hand: HandInfo) => `Mano de ${hand.accuser.name} que señala a ${hand.target.name}`;

export const WINNER_TEXT: Readonly<Record<Side, string>> = { good: 'Gana el Bien', evil: 'Gana el Mal' };

export function phaseText(lastChance: LastChanceInfo): string {
  switch (lastChance.phase) {
    case 'accusing':
      return '';
    case 'duke':
      return 'Turno del Duque: puede bajar una mano.';
    case 'archduke':
      return 'Turno del Archiduque: puede cambiar a quién señala una mano.';
    case 'finished':
      return lastChance.winner ? `${WINNER_TEXT[lastChance.winner]}.` : '';
  }
}
