import type { RoleId } from '../model/game/Role.js';
import type { Room, RoomStatus } from '../model/room/Room.js';
import { renderRole, type RoleResource } from './GameCatalogView.js';

interface PlayerResource {
  readonly id: string;
  readonly name: string;
}

export interface RoomResource {
  readonly id: string;
  readonly game: { readonly id: string; readonly name: string };
  readonly playerCount: number;
  readonly status: RoomStatus;
  /** Jugadores de cada bando. */
  readonly teams: { readonly good: number; readonly evil: number };
  /** Cartas en juego: información pública, todos saben qué personajes participan. */
  readonly roles: readonly (RoleResource & { readonly count: number })[];
  /** Cartas del bien apartadas boca abajo. */
  readonly setAside: number;
  readonly players: readonly PlayerResource[];
  readonly firstLeader: PlayerResource | null;
}

export function renderRoom(room: Room): RoomResource {
  const { setup, firstLeader } = room;
  return {
    id: room.id,
    game: { id: setup.game.id, name: setup.game.name },
    playerCount: setup.playerCount,
    status: room.status,
    teams: setup.teams,
    roles: countRoles(setup.roleDeck()),
    setAside: setup.lineup.setAsideGood,
    players: room.players.map((player) => ({ id: player.id, name: player.name.value })),
    firstLeader: firstLeader ? { id: firstLeader.id, name: firstLeader.name.value } : null,
  };
}

function countRoles(deck: readonly RoleId[]): (RoleResource & { readonly count: number })[] {
  const counts = new Map<RoleId, number>();
  deck.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts].map(([id, count]) => ({ ...renderRole(id), count }));
}
