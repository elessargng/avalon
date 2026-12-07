import type { CreateRoomInput, GameInfo, JoinResult, RoleReveal, RoomInfo } from './types';

export interface RoomWatchHandlers {
  readonly onRoom: (room: RoomInfo) => void;
  readonly onNotFound: () => void;
  readonly onError: () => void;
}

export interface AvalonApi {
  listGames(): Promise<readonly GameInfo[]>;
  createRoom(input: CreateRoomInput): Promise<RoomInfo>;
  joinRoom(roomId: string, name: string): Promise<JoinResult>;
  revealRole(roomId: string, token: string): Promise<RoleReveal>;
  /** Sigue la sala en directo. Devuelve la función que deja de seguirla. */
  watchRoom(roomId: string, handlers: RoomWatchHandlers): () => void;
}

/** Error de la API con un mensaje listo para mostrarse al usuario. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function userMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Algo ha fallado. Inténtalo de nuevo.';
}
