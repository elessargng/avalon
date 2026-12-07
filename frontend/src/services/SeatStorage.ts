export interface Seat {
  readonly playerId: string;
  readonly name: string;
  readonly token: string;
}

/** Recuerda la plaza del jugador en cada sala para poder recargar la página sin perderla. */
export interface SeatStorage {
  load(roomId: string): Seat | null;
  save(roomId: string, seat: Seat): void;
}

const key = (roomId: string) => `avalon:sala:${roomId}`;

/** Por pestaña: así varias personas pueden probar desde el mismo navegador. */
export const sessionSeatStorage: SeatStorage = {
  load(roomId) {
    const raw = sessionStorage.getItem(key(roomId));
    return raw ? (JSON.parse(raw) as Seat) : null;
  },
  save(roomId, seat) {
    sessionStorage.setItem(key(roomId), JSON.stringify(seat));
  },
};
