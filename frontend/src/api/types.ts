export type Side = 'good' | 'evil';

export interface RoleInfo {
  readonly id: string;
  readonly name: string;
  readonly pluralName: string;
  readonly side: Side;
  readonly description: string;
}

export interface SpecialRoleInfo extends RoleInfo {
  readonly requires: string | null;
}

export interface TeamsInfo {
  readonly good: number;
  readonly evil: number;
}

export interface RoleChoiceInfo {
  readonly roles: readonly RoleInfo[];
  readonly defaultRole: string;
}

/** Personajes con los que se juega para un número concreto de jugadores. */
export interface LineupInfo {
  readonly playerCount: number;
  /** Jugadores de cada bando. */
  readonly teams: TeamsInfo;
  /** Cartas del bien que se apartan boca abajo. */
  readonly setAside: number;
  readonly fixedRoles: readonly RoleInfo[];
  readonly optionalRoles: readonly SpecialRoleInfo[];
  readonly defaultOptionalRoles: readonly string[];
  readonly choices: readonly RoleChoiceInfo[];
}

export interface GameInfo {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly baseRoles: Readonly<Record<Side, RoleInfo>>;
  readonly lineups: readonly LineupInfo[];
}

export type RoomStatus = 'waiting-for-players' | 'roles-assigned';

export interface PlayerInfo {
  readonly id: string;
  readonly name: string;
}

export interface RoomInfo {
  readonly id: string;
  readonly game: { readonly id: string; readonly name: string };
  readonly playerCount: number;
  readonly status: RoomStatus;
  readonly teams: TeamsInfo;
  readonly roles: readonly (RoleInfo & { readonly count: number })[];
  readonly setAside: number;
  readonly players: readonly PlayerInfo[];
  readonly firstLeader: PlayerInfo | null;
}

export interface CreateRoomInput {
  readonly gameId: string;
  readonly playerCount: number;
  readonly specialRoles: readonly string[];
}

export interface JoinResult {
  readonly player: PlayerInfo;
  readonly token: string;
  readonly room: RoomInfo;
}

export interface RoleReveal {
  readonly role: RoleInfo;
  readonly knownPlayers: readonly { readonly name: string; readonly hint: string }[];
}
