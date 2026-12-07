import type { RoleId } from '../model/game/Role.js';
import type { Room, RoomStatus } from '../model/room/Room.js';
import { renderRole, type RoleResource } from './GameCatalogView.js';
import { renderLastChance, type LastChanceResource } from './LastChanceView.js';
import { renderPlayer, type PlayerResource } from './PlayerView.js';

export interface RoomResource {
  readonly id: string;
  /** Crece con cada cambio de la sala. */
  readonly revision: number;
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
  /** Acciones de mesa que la app sustituye en esta partida. */
  readonly tableActions: { readonly loyaltyChecks: boolean; readonly lastChance: boolean };
  readonly loyaltyReveals: readonly { readonly from: PlayerResource; readonly to: PlayerResource }[];
  readonly lastChance: LastChanceResource | null;
}

export function renderRoom(room: Room): RoomResource {
  const { setup, firstLeader } = room;
  return {
    id: room.id,
    revision: room.revision,
    game: { id: setup.game.id, name: setup.game.name },
    playerCount: setup.playerCount,
    status: room.status,
    teams: setup.teams,
    roles: countRoles(setup.roleDeck()),
    setAside: setup.lineup.setAsideGood,
    players: room.players.map(renderPlayer),
    firstLeader: firstLeader ? renderPlayer(firstLeader) : null,
    tableActions: { loyaltyChecks: room.hasLoyaltyChecks, lastChance: room.hasLastChance },
    loyaltyReveals: room.loyaltyRevealLog.map(({ from, to }) => ({ from: renderPlayer(from), to: renderPlayer(to) })),
    lastChance: room.lastChance ? renderLastChance(room.lastChance) : null,
  };
}

function countRoles(deck: readonly RoleId[]): (RoleResource & { readonly count: number })[] {
  const counts = new Map<RoleId, number>();
  deck.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts].map(([id, count]) => ({ ...renderRole(id), count }));
}
