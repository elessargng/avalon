import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import type { AvalonApi, RoomWatchHandlers } from '../../src/api/AvalonApi';
import type { NarrationPlayer } from '../../src/narration/NarrationPlayer';
import { App } from '../../src/App';
import type { Seat, SeatStorage } from '../../src/services/SeatStorage';
import { ServicesProvider } from '../../src/services/ServicesContext';
import { GAMES } from './fixtures';

export function memorySeats(initial: Record<string, Seat> = {}): SeatStorage {
  const seats = new Map(Object.entries(initial));
  return { load: (roomId) => seats.get(roomId) ?? null, save: (roomId, seat) => void seats.set(roomId, seat) };
}

/** API falsa: la sala se controla desde el test con `watchers`. */
export function fakeApi(overrides: Partial<AvalonApi> = {}) {
  const watchers: RoomWatchHandlers[] = [];
  const api: AvalonApi = {
    listGames: vi.fn(async () => GAMES),
    createRoom: vi.fn(),
    getNarration: vi.fn(async () => ({
      game: { id: 'resistance', name: 'La Resistencia' },
      language: 'es-ES',
      steps: [],
    })),
    joinRoom: vi.fn(),
    revealRole: vi.fn(),
    showLoyalty: vi.fn(),
    startLastChance: vi.fn(),
    accuse: vi.fn(),
    lowerHand: vi.fn(),
    redirectHand: vi.fn(),
    watchRoom: vi.fn((_roomId: string, handlers: RoomWatchHandlers) => {
      watchers.push(handlers);
      return () => watchers.splice(watchers.indexOf(handlers), 1);
    }),
    ...overrides,
  };
  return { api, watchers };
}

/** Reproductor falso: cada audio termina al instante y las pausas no esperan. */
export function fakeNarrator(overrides: Partial<NarrationPlayer> = {}) {
  const narrator: NarrationPlayer = {
    unlock: vi.fn(),
    play: vi.fn(async () => {}),
    wait: vi.fn(async () => {}),
    ...overrides,
  };
  return narrator;
}

export function renderApp(
  path: string,
  api: AvalonApi,
  seats: SeatStorage = memorySeats(),
  narrator: NarrationPlayer = fakeNarrator(),
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ServicesProvider services={{ api, seats, narrator }}>
        <App />
      </ServicesProvider>
    </MemoryRouter>,
  );
}
