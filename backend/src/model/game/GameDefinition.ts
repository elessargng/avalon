import type { NarrationScript } from '../narration/NarrationScript.js';
import { roleById, type RoleId } from './Role.js';
import type { Side } from './Side.js';
import type { Teams } from './Teams.js';

export type GameId = 'resistance' | 'avalon' | 'quest';

/** Grupo de personajes del que hay que elegir exactamente uno. */
export interface RoleChoice {
  readonly roles: readonly RoleId[];
  readonly defaultRole: RoleId;
}

/** Cartas de personaje con las que se juega para un número concreto de jugadores. */
export interface Lineup {
  /** Cartas de cada bando que se barajan, incluidas las que se apartan. */
  readonly cards: Teams;
  /** Cartas del bien que se apartan boca abajo sin que nadie las vea. */
  readonly setAsideGood: number;
  /** Personajes que siempre están en juego. */
  readonly fixedRoles: readonly RoleId[];
  /** Personajes que el anfitrión puede añadir libremente. */
  readonly optionalRoles: readonly RoleId[];
  readonly defaultOptionalRoles: readonly RoleId[];
  readonly choices: readonly RoleChoice[];
}

export interface SightContext {
  readonly playerCount: number;
  readonly targetIsFirstLeader: boolean;
}

/**
 * Qué descubre un jugador sobre otro durante la fase de ojos cerrados:
 * la pista que recibe, o null si no sabe nada de él.
 */
export type Sight = (viewer: RoleId, target: RoleId, context: SightContext) => string | null;

/** Acciones de mesa en las que una carta pasa de mano o todos señalan a la vez: la app las sustituye. */
export interface TableActions {
  /**
   * Desde cuántos jugadores se comprueba la lealtad de otro (los amuletos de Quest),
   * o null si el juego no lo hace.
   */
  readonly loyaltyChecksFrom: number | null;
  /** La lealtad que muestra cada personaje cuando la comprueban, aunque no sea la suya. */
  readonly shownLoyalty: (role: RoleId) => Side;
  /** Si al fallar las gestas se juega la Última Oportunidad del Bien. */
  readonly lastChance: boolean;
}

/** Cada personaje muestra su lealtad verdadera. */
export const trueLoyalty = (role: RoleId): Side => roleById(role).side;

export interface GameDefinition {
  readonly id: GameId;
  readonly name: string;
  readonly summary: string;
  readonly lineups: ReadonlyMap<number, Lineup>;
  /** Rol con el que se completa cada bando tras colocar los personajes. */
  readonly baseRoles: Readonly<Record<Side, RoleId>>;
  /** Personaje → personaje que debe estar también en juego para que tenga sentido. */
  readonly roleRequirements: ReadonlyMap<RoleId, RoleId>;
  readonly sight: Sight;
  readonly tableActions: TableActions;
  /** Guion de la narración de la fase de ojos cerrados. */
  readonly narration: NarrationScript;
}

export function playerCountsOf(game: GameDefinition): number[] {
  return [...game.lineups.keys()].sort((a, b) => a - b);
}
