import type { JoinResult } from '../model/room/RoomService.js';
import { renderRoom, type RoomResource } from './RoomView.js';

export interface PlayerSeatResource {
  readonly player: { readonly id: string; readonly name: string };
  readonly token: string;
  readonly room: RoomResource;
}

/** Solo se entrega al propio jugador, en la respuesta a su incorporación. */
export function renderPlayerSeat({ player, room }: JoinResult): PlayerSeatResource {
  return { player: { id: player.id, name: player.name.value }, token: player.token, room: renderRoom(room) };
}
