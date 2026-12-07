import type { Room } from './Room.js';

export type RoomListener = (room: Room) => void;

/** Observador de salas: avisa a los suscriptores cada vez que una sala cambia. */
export class RoomEventBus {
  private readonly listeners = new Map<string, Set<RoomListener>>();

  publish(room: Room): void {
    this.listeners.get(room.id)?.forEach((listener) => listener(room));
  }

  /** Devuelve la función que cancela la suscripción. */
  subscribe(roomId: string, listener: RoomListener): () => void {
    const roomListeners = this.listeners.get(roomId) ?? new Set<RoomListener>();
    roomListeners.add(listener);
    this.listeners.set(roomId, roomListeners);
    return () => {
      roomListeners.delete(listener);
      if (roomListeners.size === 0) this.listeners.delete(roomId);
    };
  }
}
