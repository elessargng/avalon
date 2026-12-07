import type { RoleReveal } from '../model/room/Room.js';
import { renderRole, type RoleResource } from './GameCatalogView.js';

export interface RoleRevealResource {
  readonly role: RoleResource;
  readonly knownPlayers: readonly { readonly name: string; readonly hint: string }[];
}

export function renderRoleReveal(reveal: RoleReveal): RoleRevealResource {
  return { role: renderRole(reveal.role.id), knownPlayers: reveal.knownPlayers };
}
