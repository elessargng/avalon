import type { CreateRoomInput, GameInfo, HandRef, JoinResult, NarrationInfo, RoleReveal, RoomInfo } from './types';

export interface RoomWatchHandlers {
  readonly onRoom: (room: RoomInfo) => void;
  readonly onNotFound: () => void;
  readonly onError: () => void;
}

export interface AvalonApi {
  listGames(): Promise<readonly GameInfo[]>;
  createRoom(input: CreateRoomInput): Promise<RoomInfo>;
  /** La narración de la fase de ojos cerrados para una configuración, sin crear sala. */
  getNarration(input: CreateRoomInput, language: string): Promise<NarrationInfo>;
  joinRoom(roomId: string, name: string): Promise<JoinResult>;
  revealRole(roomId: string, token: string): Promise<RoleReveal>;
  /** Muestra tu lealtad a otro jugador, como al entregarle la carta de lealtad. */
  showLoyalty(roomId: string, token: string, toPlayerId: string): Promise<RoomInfo>;
  startLastChance(roomId: string, token: string): Promise<RoomInfo>;
  accuse(roomId: string, token: string, targetIds: readonly string[]): Promise<RoomInfo>;
  /** El Duque baja una mano; null para no bajar ninguna. */
  lowerHand(roomId: string, token: string, hand: HandRef | null): Promise<RoomInfo>;
  /** El Archiduque cambia a quién señala una mano; null para no cambiar ninguna. */
  redirectHand(roomId: string, token: string, hand: HandRef | null, newTargetId: string | null): Promise<RoomInfo>;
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
