import { roleById, type RoleId } from '../game/Role.js';
import type { Side } from '../game/Side.js';
import { ActionNotAvailableError, InvalidActionError } from './errors.js';
import type { Player } from './Player.js';

export interface SeatedRole {
  readonly player: Player;
  readonly role: RoleId;
}

/**
 * - accusing: todos señalan a dos jugadores.
 * - duke / archduke: los esbirros ya han bajado las manos y actúan esos personajes.
 * - finished: hay ganador.
 */
export type LastChancePhase = 'accusing' | 'duke' | 'archduke' | 'finished';

/** Una mano que señala a un jugador. */
export interface Hand {
  readonly accuser: Player;
  readonly target: Player;
  /** Quién la bajó: los esbirros bajan las suyas; el Duque puede bajar otra. */
  readonly loweredBy: 'evil' | 'duke' | null;
  /** A quién señalaba antes de que el Archiduque la cambiara. */
  readonly redirectedFrom: Player | null;
}

/** Identifica una mano: quién señala y a quién. */
export interface HandRef {
  readonly accuserId: string;
  readonly targetId: string;
}

const POWER_PHASES: readonly { readonly phase: LastChancePhase; readonly role: RoleId }[] = [
  { phase: 'duke', role: 'duke' },
  { phase: 'archduke', role: 'archduke' },
];

/**
 * Última Oportunidad del Bien (Quest): a la cuenta de tres todos señalan a dos jugadores y
 * los esbirros bajan las manos. El bien gana si sus manos señalan a todos los esbirros
 * y solo a ellos.
 */
export class LastChance {
  private readonly accusations = new Map<string, readonly Player[]>();
  private currentHands: Hand[] = [];
  private currentPhase: LastChancePhase = 'accusing';

  constructor(private readonly seats: readonly SeatedRole[]) {}

  get phase(): LastChancePhase {
    return this.currentPhase;
  }

  /** Quién ha señalado ya. Mientras se señala, a quién se señala es secreto. */
  get accusers(): readonly Player[] {
    return this.seats.map(({ player }) => player).filter((player) => this.accusations.has(player.id));
  }

  /** Las manos, visibles para todos una vez que han señalado todos. */
  get hands(): readonly Hand[] {
    return [...this.currentHands];
  }

  /** Los esbirros quedan a la vista al bajar las manos. */
  get minions(): readonly Player[] {
    return this.currentPhase === 'accusing' ? [] : this.evilPlayers();
  }

  get winner(): Side | null {
    if (this.currentPhase !== 'finished') return null;
    const pointed = new Set(this.currentHands.filter((hand) => !hand.loweredBy).map((hand) => hand.target.id));
    const evil = this.evilPlayers();
    const exact = pointed.size === evil.length && evil.every((player) => pointed.has(player.id));
    return exact ? 'good' : 'evil';
  }

  /** Al terminar se descubren todas las cartas. */
  get revealedRoles(): readonly SeatedRole[] {
    return this.currentPhase === 'finished' ? this.seats : [];
  }

  accuse(accuser: Player, targetIds: readonly string[]): void {
    this.expectPhase('accusing', 'Ya no se puede señalar: todas las manos están a la vista.');
    const targets = this.accusedPlayers(accuser, targetIds);
    this.accusations.set(accuser.id, targets);
    if (this.accusations.size === this.seats.length) {
      this.raiseHands();
    }
  }

  /** El Duque baja una mano levantada, o pasa si no indica ninguna. */
  lowerHand(actor: Player, ref: HandRef | null): void {
    this.expectPower(actor, 'duke');
    if (ref) {
      const index = this.raisedHandIndex(ref);
      this.currentHands[index] = { ...this.handAt(index), loweredBy: 'duke' };
    }
    this.advance();
  }

  /** El Archiduque cambia a quién señala una mano levantada, o pasa si no indica ninguna. */
  redirectHand(actor: Player, ref: HandRef | null, newTargetId: string | null): void {
    this.expectPower(actor, 'archduke');
    if (ref) {
      const index = this.raisedHandIndex(ref);
      const hand = this.handAt(index);
      if (!newTargetId) throw new InvalidActionError('Indica a quién pasa a señalar la mano.');
      const newTarget = this.playerById(newTargetId);
      if (newTarget.id === hand.accuser.id || newTarget.id === hand.target.id) {
        throw new InvalidActionError('La mano tiene que pasar a señalar a otro jugador.');
      }
      this.currentHands[index] = { ...hand, target: newTarget, redirectedFrom: hand.target };
    }
    this.advance();
  }

  private accusedPlayers(accuser: Player, targetIds: readonly string[]): Player[] {
    if (targetIds.length !== 2 || targetIds[0] === targetIds[1]) {
      throw new InvalidActionError('Tienes que señalar a dos jugadores distintos.');
    }
    if (targetIds.includes(accuser.id)) {
      throw new InvalidActionError('No puedes señalarte a ti mismo.');
    }
    return targetIds.map((id) => this.playerById(id));
  }

  private raiseHands(): void {
    this.currentHands = this.seats.flatMap(({ player, role }) =>
      (this.accusations.get(player.id) ?? []).map((target) => ({
        accuser: player,
        target,
        loweredBy: roleById(role).side === 'evil' ? ('evil' as const) : null,
        redirectedFrom: null,
      })),
    );
    this.advance();
  }

  /** Pasa a la siguiente fase con un personaje en juego que pueda actuar, o termina. */
  private advance(): void {
    const order: readonly LastChancePhase[] = ['accusing', 'duke', 'archduke', 'finished'];
    const pending = POWER_PHASES.filter(
      ({ phase, role }) =>
        order.indexOf(phase) > order.indexOf(this.currentPhase) && this.seats.some((seat) => seat.role === role),
    );
    this.currentPhase = pending[0]?.phase ?? 'finished';
  }

  private expectPhase(phase: LastChancePhase, message: string): void {
    if (this.currentPhase !== phase) throw new ActionNotAvailableError(message);
  }

  private expectPower(actor: Player, role: RoleId): void {
    const name = roleById(role).name;
    this.expectPhase(role === 'duke' ? 'duke' : 'archduke', `Ahora no es el turno del ${name}.`);
    if (!this.seats.some((seat) => seat.player.id === actor.id && seat.role === role)) {
      throw new ActionNotAvailableError(`Solo el ${name} puede hacer esto.`);
    }
  }

  private raisedHandIndex({ accuserId, targetId }: HandRef): number {
    const index = this.currentHands.findIndex(
      (hand) => hand.accuser.id === accuserId && hand.target.id === targetId && !hand.loweredBy,
    );
    if (index < 0) throw new InvalidActionError('Esa mano no está levantada.');
    return index;
  }

  private handAt(index: number): Hand {
    const hand = this.currentHands[index];
    if (!hand) throw new InvalidActionError('Esa mano no está levantada.');
    return hand;
  }

  private playerById(id: string): Player {
    const seat = this.seats.find(({ player }) => player.id === id);
    if (!seat) throw new InvalidActionError('Ese jugador no está en la sala.');
    return seat.player;
  }

  private evilPlayers(): Player[] {
    return this.seats.filter(({ role }) => roleById(role).side === 'evil').map(({ player }) => player);
  }
}
