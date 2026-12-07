import type { RoomInfo } from '../api/types';
import { playersText } from '../game/roleText';

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

/** Lo que conviene anunciar por voz cuando la sala cambia, o null si no hay nada relevante. */
export function describeRoomChange(previous: RoomInfo, next: RoomInfo, myPlayerId: string | null): string | null {
  if (previous.status === 'waiting-for-players' && next.status === 'roles-assigned') {
    const leader = next.firstLeader ? ` Primer líder: ${next.firstLeader.name}.` : '';
    return `Todos están listos. Se han repartido los roles.${leader}`;
  }
  const newcomers = next.players.filter(
    (player) => player.id !== myPlayerId && !previous.players.some((known) => known.id === player.id),
  );
  if (newcomers.length === 0) return null;

  const names = listFormat.format(newcomers.map((player) => player.name));
  const joined = newcomers.length === 1 ? 'se ha unido' : 'se han unido';
  return `${names} ${joined}. ${missingText(next.playerCount - next.players.length)}`;
}

export function missingText(missing: number): string {
  return missing === 1 ? 'Falta 1 jugador.' : `Faltan ${playersText(missing)}.`;
}
