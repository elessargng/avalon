import type { JoinResult } from '../model/room/RoomService.js';
import { renderPlayer, type PlayerResource } from './PlayerView.js';
import { renderRoom, type RoomResource } from './RoomView.js';

export interface PlayerSeatResource {
  readonly player: PlayerResource;
  readonly token: string;
  readonly room: RoomResource;
}

/** Solo se entrega al propio jugador, en la respuesta a su incorporación. */
export function renderPlayerSeat({ player, room }: JoinResult): PlayerSeatResource {
  return { player: renderPlayer(player), token: player.token, room: renderRoom(room) };
}
