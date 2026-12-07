import { ApiError, type AvalonApi } from './AvalonApi';
import type { GameInfo, JoinResult, NarrationInfo, RoleReveal, RoomInfo } from './types';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...init.headers } });
  } catch {
    throw new ApiError(0, 'NETWORK', 'No hay conexión con el servidor. Comprueba tu conexión e inténtalo de nuevo.');
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(response.status, error?.code ?? 'UNKNOWN', error?.message ?? 'Algo ha fallado. Inténtalo de nuevo.');
  }
  return body as T;
}

const roomPath = (roomId: string) => `/api/rooms/${encodeURIComponent(roomId)}`;

/** Acción de un jugador en su sala: la autoriza su token. */
function act(roomId: string, path: string, token: string, body: object = {}): Promise<RoomInfo> {
  return request<RoomInfo>(`${roomPath(roomId)}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export const httpAvalonApi: AvalonApi = {
  async listGames() {
    return (await request<{ games: GameInfo[] }>('/api/games')).games;
  },

  createRoom(input) {
    return request<RoomInfo>('/api/rooms', { method: 'POST', body: JSON.stringify(input) });
  },

  getNarration({ gameId, playerCount, specialRoles }, language) {
    const query = new URLSearchParams({
      gameId,
      playerCount: String(playerCount),
      specialRoles: specialRoles.join(','),
      language,
    });
    return request<NarrationInfo>(`/api/narration?${query}`);
  },

  joinRoom(roomId, name) {
    return request<JoinResult>(`${roomPath(roomId)}/players`, { method: 'POST', body: JSON.stringify({ name }) });
  },

  revealRole(roomId, token) {
    return request<RoleReveal>(`${roomPath(roomId)}/role`, { headers: { Authorization: `Bearer ${token}` } });
  },

  showLoyalty(roomId, token, toPlayerId) {
    return act(roomId, 'loyalty-reveals', token, { toPlayerId });
  },

  startLastChance(roomId, token) {
    return act(roomId, 'last-chance', token);
  },

  accuse(roomId, token, targetIds) {
    return act(roomId, 'last-chance/accusations', token, { targetIds });
  },

  lowerHand(roomId, token, hand) {
    return act(roomId, 'last-chance/duke', token, { hand });
  },

  redirectHand(roomId, token, hand, newTargetId) {
    return act(roomId, 'last-chance/archduke', token, { hand, newTargetId });
  },

  watchRoom(roomId, { onRoom, onNotFound, onError }) {
    let source: EventSource | null = null;
    let stopped = false;

    request<RoomInfo>(roomPath(roomId))
      .then((room) => {
        if (stopped) return;
        onRoom(room);
        source = new EventSource(`${roomPath(roomId)}/events`);
        source.addEventListener('room', (event) => onRoom(JSON.parse(event.data) as RoomInfo));
      })
      .catch((error: unknown) => {
        if (stopped) return;
        if (error instanceof ApiError && error.status === 404) onNotFound();
        else onError();
      });

    return () => {
      stopped = true;
      source?.close();
    };
  },
};
