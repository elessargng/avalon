import type { Player } from '../model/room/Player.js';

/** Lo público de un jugador: nunca su token. */
export interface PlayerResource {
  readonly id: string;
  readonly name: string;
}

export function renderPlayer(player: Player): PlayerResource {
  return { id: player.id, name: player.name.value };
}
