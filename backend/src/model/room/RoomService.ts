import { GameSetup, type GameSetupInput } from '../game/GameSetup.js';
import type { IdGenerator } from '../shared/IdGenerator.js';
import type { RandomSource } from '../shared/RandomSource.js';
import { RoomNotFoundError } from './errors.js';
import type { Player } from './Player.js';
import { PlayerName } from './PlayerName.js';
import { Room, type RoleReveal } from './Room.js';
import type { RoomEventBus, RoomListener } from './RoomEventBus.js';
import type { RoomRepository } from './RoomRepository.js';

export interface JoinResult {
  readonly player: Player;
  readonly room: Room;
}

/** Operaciones del modelo sobre las salas de juego. */
export class RoomService {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly events: RoomEventBus,
    private readonly ids: IdGenerator,
    private readonly random: RandomSource,
  ) {}

  async create(input: GameSetupInput): Promise<Room> {
    const room = new Room(this.ids.next(), GameSetup.create(input));
    await this.rooms.save(room);
    return room;
  }

  async find(roomId: string): Promise<Room> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new RoomNotFoundError();
    }
    return room;
  }

  /** Un jugador da su nombre y se declara listo; si es el último, se reparten los roles. */
  async join(roomId: string, playerName: string): Promise<JoinResult> {
    const room = await this.find(roomId);
    const player: Player = { id: this.ids.next(), name: PlayerName.create(playerName), token: this.ids.next() };
    room.seat(player, this.random);
    await this.rooms.save(room);
    this.events.publish(room);
    return { player, room };
  }

  async revealRole(roomId: string, playerToken: string): Promise<RoleReveal> {
    return (await this.find(roomId)).revealFor(playerToken);
  }

  /** Comprueba que la sala existe y la sigue en directo. */
  async watch(roomId: string, listener: RoomListener): Promise<() => void> {
    const room = await this.find(roomId);
    listener(room);
    return this.events.subscribe(room.id, listener);
  }
}
