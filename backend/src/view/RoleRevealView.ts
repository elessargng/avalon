import type { Side } from '../model/game/Side.js';
import type { RoleReveal } from '../model/room/Room.js';
import { renderRole, type RoleResource } from './GameCatalogView.js';

export interface RoleRevealResource {
  readonly role: RoleResource;
  readonly knownPlayers: readonly { readonly name: string; readonly hint: string }[];
  /** Lealtades que otros jugadores te han mostrado. */
  readonly loyaltiesShown: readonly { readonly name: string; readonly loyalty: Side }[];
}

export function renderRoleReveal(reveal: RoleReveal): RoleRevealResource {
  return {
    role: renderRole(reveal.role.id),
    knownPlayers: reveal.knownPlayers,
    loyaltiesShown: reveal.loyaltiesShown.map(({ player, loyalty }) => ({ name: player.name.value, loyalty })),
  };
}
