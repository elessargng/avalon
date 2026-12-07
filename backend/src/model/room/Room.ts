import type { GameSetup } from '../game/GameSetup.js';
import { roleById, type Role, type RoleId } from '../game/Role.js';
import type { Side } from '../game/Side.js';
import type { RandomSource } from '../shared/RandomSource.js';
import {
  ActionNotAvailableError,
  DuplicatePlayerNameError,
  InvalidActionError,
  NotAPlayerError,
  RolesNotAssignedError,
  RoomFullError,
} from './errors.js';
import { LastChance, type HandRef } from './LastChance.js';
import type { Player } from './Player.js';

export type RoomStatus = 'waiting-for-players' | 'roles-assigned';

export interface KnownPlayer {
  readonly name: string;
  readonly hint: string;
}

/** Un jugador muestra su lealtad a otro, como al entregarle una carta de lealtad. */
export interface LoyaltyReveal {
  readonly from: Player;
  readonly to: Player;
  readonly loyalty: Side;
}

export interface RoleReveal {
  readonly player: Player;
  readonly role: Role;
  readonly knownPlayers: readonly KnownPlayer[];
  /** Lealtades que otros jugadores le han mostrado. */
  readonly loyaltiesShown: readonly { readonly player: Player; readonly loyalty: Side }[];
}

/**
 * Sala virtual de una partida. Los jugadores ocupan plaza al declararse listos;
 * cuando se llena, se reparten los roles.
 */
export class Room {
  private readonly seated: Player[] = [];
  private roles: ReadonlyMap<string, RoleId> = new Map();
  private firstLeaderId: string | null = null;
  private readonly loyaltyReveals: LoyaltyReveal[] = [];
  private finalChance: LastChance | null = null;
  private changes = 0;

  constructor(
    readonly id: string,
    readonly setup: GameSetup,
  ) {}

  /** Crece con cada cambio: permite descartar estados atrasados. */
  get revision(): number {
    return this.changes;
  }

  get players(): readonly Player[] {
    return [...this.seated];
  }

  /** El primer líder se sortea al repartir los roles. */
  get firstLeader(): Player | null {
    return this.seated.find((player) => player.id === this.firstLeaderId) ?? null;
  }

  get status(): RoomStatus {
    return this.roles.size > 0 ? 'roles-assigned' : 'waiting-for-players';
  }

  /** Quién ha mostrado su lealtad a quién: es público, la lealtad mostrada no. */
  get loyaltyRevealLog(): readonly Omit<LoyaltyReveal, 'loyalty'>[] {
    return this.loyaltyReveals.map(({ from, to }) => ({ from, to }));
  }

  /** Si en esta partida se comprueban lealtades (los amuletos de Quest). */
  get hasLoyaltyChecks(): boolean {
    const from = this.setup.game.tableActions.loyaltyChecksFrom;
    return from !== null && this.setup.playerCount >= from;
  }

  get hasLastChance(): boolean {
    return this.setup.game.tableActions.lastChance;
  }

  get lastChance(): LastChance | null {
    return this.finalChance;
  }

  seat(player: Player, random: RandomSource): void {
    if (this.isFull()) {
      throw new RoomFullError();
    }
    if (this.seated.some((other) => other.name.equals(player.name))) {
      throw new DuplicatePlayerNameError(player.name.value);
    }
    this.seated.push(player);
    this.changes++;
    if (this.isFull()) {
      this.assignRoles(random);
    }
  }

  revealFor(token: string): RoleReveal {
    const player = this.playerWithToken(token);
    const role = this.roleOf(player);
    const knownPlayers = this.seated
      .filter((other) => other.id !== player.id)
      .flatMap((other) => {
        const hint = this.setup.game.sight(role, this.roleOf(other), {
          playerCount: this.setup.playerCount,
          targetIsFirstLeader: other.id === this.firstLeaderId,
        });
        return hint ? [{ name: other.name.value, hint }] : [];
      });
    const loyaltiesShown = this.loyaltyReveals
      .filter(({ to }) => to.id === player.id)
      .map(({ from, loyalty }) => ({ player: from, loyalty }));
    return { player, role: roleById(role), knownPlayers, loyaltiesShown };
  }

  /** El jugador muestra su lealtad a otro; el Alborotador, por ejemplo, muestra la del mal. */
  showLoyalty(token: string, toPlayerId: string): LoyaltyReveal {
    const from = this.playerWithToken(token);
    if (!this.hasLoyaltyChecks) {
      throw new ActionNotAvailableError('En esta partida no se comprueba la lealtad de nadie.');
    }
    const to = this.seated.find((player) => player.id === toPlayerId);
    if (!to) throw new InvalidActionError('Ese jugador no está en la sala.');
    if (to.id === from.id) throw new InvalidActionError('Tienes que mostrar tu lealtad a otro jugador.');
    const reveal = { from, to, loyalty: this.setup.game.tableActions.shownLoyalty(this.roleOf(from)) };
    this.loyaltyReveals.push(reveal);
    this.changes++;
    return reveal;
  }

  startLastChance(token: string): void {
    this.playerWithToken(token);
    if (!this.hasLastChance) {
      throw new ActionNotAvailableError('Este juego no tiene Última Oportunidad del Bien.');
    }
    if (this.finalChance) {
      throw new ActionNotAvailableError('La Última Oportunidad del Bien ya ha empezado.');
    }
    this.finalChance = new LastChance(this.seated.map((player) => ({ player, role: this.roleOf(player) })));
    this.changes++;
  }

  accuse(token: string, targetIds: readonly string[]): void {
    this.startedLastChance().accuse(this.playerWithToken(token), targetIds);
    this.changes++;
  }

  lowerHand(token: string, hand: HandRef | null): void {
    this.startedLastChance().lowerHand(this.playerWithToken(token), hand);
    this.changes++;
  }

  redirectHand(token: string, hand: HandRef | null, newTargetId: string | null): void {
    this.startedLastChance().redirectHand(this.playerWithToken(token), hand, newTargetId);
    this.changes++;
  }

  private startedLastChance(): LastChance {
    if (!this.finalChance) {
      throw new ActionNotAvailableError('La Última Oportunidad del Bien no ha empezado.');
    }
    return this.finalChance;
  }

  /** El jugador dueño del token, con los roles ya repartidos. */
  private playerWithToken(token: string): Player {
    const player = this.seated.find((candidate) => candidate.token === token);
    if (!player) throw new NotAPlayerError();
    this.roleOf(player);
    return player;
  }

  private isFull(): boolean {
    return this.seated.length === this.setup.playerCount;
  }

  private assignRoles(random: RandomSource): void {
    const { hands } = this.setup.deal(random);
    this.roles = new Map(this.seated.map((player, seat) => [player.id, hands[seat] as RoleId]));
    this.firstLeaderId = random.shuffle(this.seated)[0]?.id ?? null;
  }

  private roleOf(player: Player): RoleId {
    const role = this.roles.get(player.id);
    if (!role) {
      throw new RolesNotAssignedError();
    }
    return role;
  }
}
