import type { GameDefinition, Lineup } from '../model/game/GameDefinition.js';
import { roleById, type RoleId } from '../model/game/Role.js';
import type { Side } from '../model/game/Side.js';
import type { Teams } from '../model/game/Teams.js';

export interface RoleResource {
  readonly id: RoleId;
  readonly name: string;
  readonly pluralName: string;
  readonly side: Side;
  readonly description: string;
}

export interface LineupResource {
  readonly playerCount: number;
  /** Jugadores de cada bando. */
  readonly teams: Teams;
  /** Cartas del bien que se apartan boca abajo. */
  readonly setAside: number;
  readonly fixedRoles: readonly RoleResource[];
  readonly optionalRoles: readonly (RoleResource & { readonly requires: RoleId | null })[];
  readonly defaultOptionalRoles: readonly RoleId[];
  readonly choices: readonly { readonly roles: readonly RoleResource[]; readonly defaultRole: RoleId }[];
}

export interface GameResource {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly baseRoles: Readonly<Record<Side, RoleResource>>;
  readonly lineups: readonly LineupResource[];
}

export function renderRole(id: RoleId): RoleResource {
  const { name, pluralName, side, description } = roleById(id);
  return { id, name, pluralName, side, description };
}

export function renderGameCatalog(games: readonly GameDefinition[]): { readonly games: readonly GameResource[] } {
  return { games: games.map(renderGame) };
}

function renderGame(game: GameDefinition): GameResource {
  return {
    id: game.id,
    name: game.name,
    summary: game.summary,
    baseRoles: { good: renderRole(game.baseRoles.good), evil: renderRole(game.baseRoles.evil) },
    lineups: [...game.lineups]
      .sort(([a], [b]) => a - b)
      .map(([playerCount, lineup]) => renderLineup(game, playerCount, lineup)),
  };
}

function renderLineup(game: GameDefinition, playerCount: number, lineup: Lineup): LineupResource {
  return {
    playerCount,
    teams: { good: lineup.cards.good - lineup.setAsideGood, evil: lineup.cards.evil },
    setAside: lineup.setAsideGood,
    fixedRoles: lineup.fixedRoles.map(renderRole),
    optionalRoles: lineup.optionalRoles.map((id) => ({
      ...renderRole(id),
      requires: game.roleRequirements.get(id) ?? null,
    })),
    defaultOptionalRoles: lineup.defaultOptionalRoles,
    choices: lineup.choices.map((choice) => ({ roles: choice.roles.map(renderRole), defaultRole: choice.defaultRole })),
  };
}
