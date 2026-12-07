import type { GameSetup } from '../game/GameSetup.js';
import { roleById, type Role, type RoleId } from '../game/Role.js';
import type { RandomSource } from '../shared/RandomSource.js';
import { DuplicatePlayerNameError, NotAPlayerError, RolesNotAssignedError, RoomFullError } from './errors.js';
import type { Player } from './Player.js';

export type RoomStatus = 'waiting-for-players' | 'roles-assigned';

export interface KnownPlayer {
  readonly name: string;
  readonly hint: string;
}

export interface RoleReveal {
  readonly player: Player;
  readonly role: Role;
  readonly knownPlayers: readonly KnownPlayer[];
}

/**
 * Sala virtual de una partida. Los jugadores ocupan plaza al declararse listos;
 * cuando se llena, se reparten los roles.
 */
export class Room {
  private readonly seated: Player[] = [];
  private roles: ReadonlyMap<string, RoleId> = new Map();
  private firstLeaderId: string | null = null;

  constructor(
    readonly id: string,
    readonly setup: GameSetup,
  ) {}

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

  seat(player: Player, random: RandomSource): void {
    if (this.isFull()) {
      throw new RoomFullError();
    }
    if (this.seated.some((other) => other.name.equals(player.name))) {
      throw new DuplicatePlayerNameError(player.name.value);
    }
    this.seated.push(player);
    if (this.isFull()) {
      this.assignRoles(random);
    }
  }

  revealFor(token: string): RoleReveal {
    const player = this.seated.find((candidate) => candidate.token === token);
    if (!player) {
      throw new NotAPlayerError();
    }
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
    return { player, role: roleById(role), knownPlayers };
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
