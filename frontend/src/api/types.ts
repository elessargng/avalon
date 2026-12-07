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

export type LastChancePhase = 'accusing' | 'duke' | 'archduke' | 'finished';

/** Una mano de la Última Oportunidad del Bien: quién señala y a quién. */
export interface HandInfo {
  readonly accuser: PlayerInfo;
  readonly target: PlayerInfo;
  readonly loweredBy: 'evil' | 'duke' | null;
  readonly redirectedFrom: PlayerInfo | null;
}

export interface HandRef {
  readonly accuserId: string;
  readonly targetId: string;
}

export interface LastChanceInfo {
  readonly phase: LastChancePhase;
  /** Quién ha señalado ya (no a quién). */
  readonly accusers: readonly PlayerInfo[];
  readonly hands: readonly HandInfo[];
  readonly minions: readonly PlayerInfo[];
  readonly winner: Side | null;
  readonly revealedRoles: readonly { readonly player: PlayerInfo; readonly role: RoleInfo }[];
}

export interface RoomInfo {
  readonly id: string;
  /** Crece con cada cambio de la sala. */
  readonly revision: number;
  readonly game: { readonly id: string; readonly name: string };
  readonly playerCount: number;
  readonly status: RoomStatus;
  readonly teams: TeamsInfo;
  readonly roles: readonly (RoleInfo & { readonly count: number })[];
  readonly setAside: number;
  readonly players: readonly PlayerInfo[];
  readonly firstLeader: PlayerInfo | null;
  /** Acciones de mesa que la app sustituye en esta partida. */
  readonly tableActions: { readonly loyaltyChecks: boolean; readonly lastChance: boolean };
  readonly loyaltyReveals: readonly { readonly from: PlayerInfo; readonly to: PlayerInfo }[];
  readonly lastChance: LastChanceInfo | null;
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
  /** Lealtades que otros jugadores te han mostrado. */
  readonly loyaltiesShown: readonly { readonly name: string; readonly loyalty: Side }[];
}

/** Narración de la fase de ojos cerrados: frases en orden, cada una con sus variantes. */
export interface NarrationInfo {
  readonly game: { readonly id: string; readonly name: string };
  /** Los audios están en la carpeta de este idioma. */
  readonly language: string;
  readonly steps: readonly NarrationStepInfo[];
}

export interface NarrationStepInfo {
  readonly phraseId: string;
  /** `file` es el nombre del audio sin extensión. */
  readonly variants: readonly { readonly file: string; readonly text: string }[];
  readonly pauseAfterMs: number;
}
