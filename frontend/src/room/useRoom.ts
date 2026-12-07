import { useCallback, useEffect, useState } from 'react';
import type { AvalonApi } from '../api/AvalonApi';
import type { RoomInfo } from '../api/types';

export type RoomState =
  | { readonly status: 'loading' }
  | { readonly status: 'not-found' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly room: RoomInfo; readonly previous: RoomInfo | null };

/** Estado de la sala en directo, junto con el estado anterior para poder anunciar los cambios. */
export function useRoom(api: AvalonApi, roomId: string) {
  const [state, setState] = useState<RoomState>({ status: 'loading' });

  const applyRoom = useCallback((room: RoomInfo) => {
    setState((current) => {
      if (current.status !== 'ready') return { status: 'ready', room, previous: null };
      // Las plazas solo crecen: un evento rezagado nunca debe deshacer un estado más reciente.
      if (room.players.length < current.room.players.length) return current;
      return { status: 'ready', room, previous: current.room };
    });
  }, []);

  useEffect(
    () =>
      api.watchRoom(roomId, {
        onRoom: applyRoom,
        onNotFound: () => setState({ status: 'not-found' }),
        onError: () => setState((current) => (current.status === 'ready' ? current : { status: 'error' })),
      }),
    [api, roomId, applyRoom],
  );

  return { state, applyRoom };
}
