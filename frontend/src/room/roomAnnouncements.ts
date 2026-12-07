import type { RoomInfo } from '../api/types';
import { playersText } from '../game/roleText';
import { describeLastChanceChange } from './last-chance/lastChanceAnnouncements';

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

/** Lo que conviene anunciar por voz cuando la sala cambia, o null si no hay nada relevante. */
export function describeRoomChange(previous: RoomInfo, next: RoomInfo, myPlayerId: string | null): string | null {
  if (previous.status === 'waiting-for-players' && next.status === 'roles-assigned') {
    const leader = next.firstLeader ? ` Primer líder: ${next.firstLeader.name}.` : '';
    return `Todos están listos. Se han repartido los roles.${leader}`;
  }
  const messages = [
    describeNewcomers(previous, next, myPlayerId),
    describeLoyaltyReveals(previous, next, myPlayerId),
    describeLastChanceChange(previous.lastChance, next.lastChance, myPlayerId, next.playerCount),
  ].filter((message): message is string => Boolean(message));
  return messages.length > 0 ? messages.join(' ') : null;
}

function describeNewcomers(previous: RoomInfo, next: RoomInfo, myPlayerId: string | null): string | null {
  const newcomers = next.players.filter(
    (player) => player.id !== myPlayerId && !previous.players.some((known) => known.id === player.id),
  );
  if (newcomers.length === 0) return null;

  const names = listFormat.format(newcomers.map((player) => player.name));
  const joined = newcomers.length === 1 ? 'se ha unido' : 'se han unido';
  return `${names} ${joined}. ${missingText(next.playerCount - next.players.length)}`;
}

/** La lealtad mostrada es secreta: solo se anuncia quién la mostró a quién. */
function describeLoyaltyReveals(previous: RoomInfo, next: RoomInfo, myPlayerId: string | null): string | null {
  const reveals = next.loyaltyReveals.slice(previous.loyaltyReveals.length);
  if (reveals.length === 0) return null;
  return reveals
    .map(({ from, to }) => {
      if (from.id === myPlayerId) return `Has mostrado tu lealtad a ${to.name}.`;
      if (to.id === myPlayerId) return `${from.name} te ha mostrado su lealtad. La tienes en tu rol secreto.`;
      return `${from.name} ha mostrado su lealtad a ${to.name}.`;
    })
    .join(' ');
}

export function missingText(missing: number): string {
  return missing === 1 ? 'Falta 1 jugador.' : `Faltan ${playersText(missing)}.`;
}
