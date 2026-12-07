import type { GameInfo, LineupInfo, RoleInfo, Side } from '../api/types';
import type { RoleCount } from '../game/roleText';

export interface SideComposition {
  readonly side: Side;
  /** Jugadores del bando. */
  readonly players: number;
  /** Cartas del bando que se barajan, incluidas las que se apartan. */
  readonly cards: number;
  readonly roles: readonly RoleCount[];
  /** Personajes elegidos de más para el número de cartas del bando. */
  readonly excess: number;
}

export function lineupFor(game: GameInfo, playerCount: number): LineupInfo {
  const lineup = game.lineups.find((entry) => entry.playerCount === playerCount);
  if (!lineup) throw new Error(`${game.name} no admite ${playerCount} jugadores`);
  return lineup;
}

function rolesById(lineup: LineupInfo): Map<string, RoleInfo> {
  return new Map(
    [...lineup.fixedRoles, ...lineup.optionalRoles, ...lineup.choices.flatMap((choice) => choice.roles)].map((role) => [
      role.id,
      role,
    ]),
  );
}

export function sideComposition(game: GameInfo, lineup: LineupInfo, chosenRoleIds: readonly string[], side: Side): SideComposition {
  const known = rolesById(lineup);
  const named = [...lineup.fixedRoles, ...chosenRoleIds.flatMap((id) => known.get(id) ?? [])].filter(
    (role) => role.side === side,
  );
  const players = lineup.teams[side];
  const cards = players + (side === 'good' ? lineup.setAside : 0);
  const fill = cards - named.length;
  return {
    side,
    players,
    cards,
    roles: [...named.map((role) => ({ role, count: 1 })), { role: game.baseRoles[side], count: Math.max(fill, 0) }],
    excess: Math.max(-fill, 0),
  };
}
