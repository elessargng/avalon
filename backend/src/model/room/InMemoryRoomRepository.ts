import type { Room } from './Room.js';
import type { RoomRepository } from './RoomRepository.js';

export class InMemoryRoomRepository implements RoomRepository {
  private readonly rooms = new Map<string, Room>();

  async save(room: Room): Promise<void> {
    this.rooms.set(room.id, room);
  }

  async findById(id: string): Promise<Room | undefined> {
    return this.rooms.get(id);
  }
}
