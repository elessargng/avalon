import type { Room } from './Room.js';

export interface RoomRepository {
  save(room: Room): Promise<void>;
  findById(id: string): Promise<Room | undefined>;
}
