import type { Hand, LastChance, LastChancePhase } from '../model/room/LastChance.js';
import type { Side } from '../model/game/Side.js';
import { renderRole, type RoleResource } from './GameCatalogView.js';
import { renderPlayer, type PlayerResource } from './PlayerView.js';

interface HandResource {
  readonly accuser: PlayerResource;
  readonly target: PlayerResource;
  readonly loweredBy: Hand['loweredBy'];
  readonly redirectedFrom: PlayerResource | null;
}

export interface LastChanceResource {
  readonly phase: LastChancePhase;
  /** Quién ha señalado ya; a quién, no se sabe hasta que señalan todos. */
  readonly accusers: readonly PlayerResource[];
  readonly hands: readonly HandResource[];
  readonly minions: readonly PlayerResource[];
  readonly winner: Side | null;
  /** Todas las cartas boca arriba, al terminar. */
  readonly revealedRoles: readonly { readonly player: PlayerResource; readonly role: RoleResource }[];
}

export function renderLastChance(lastChance: LastChance): LastChanceResource {
  return {
    phase: lastChance.phase,
    accusers: lastChance.accusers.map(renderPlayer),
    hands: lastChance.hands.map((hand) => ({
      accuser: renderPlayer(hand.accuser),
      target: renderPlayer(hand.target),
      loweredBy: hand.loweredBy,
      redirectedFrom: hand.redirectedFrom ? renderPlayer(hand.redirectedFrom) : null,
    })),
    minions: lastChance.minions.map(renderPlayer),
    winner: lastChance.winner,
    revealedRoles: lastChance.revealedRoles.map(({ player, role }) => ({
      player: renderPlayer(player),
      role: renderRole(role),
    })),
  };
}
