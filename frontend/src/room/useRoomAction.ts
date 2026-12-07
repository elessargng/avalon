import { useState } from 'react';
import { userMessage } from '../api/AvalonApi';
import type { RoomInfo } from '../api/types';

/** Envía una acción del jugador y aplica la sala resultante; guarda el error para mostrarlo. */
export function useRoomAction(onRoomChange: (room: RoomInfo) => void) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<RoomInfo>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      onRoomChange(await action());
      return true;
    } catch (failure) {
      setError(userMessage(failure));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, error, setError, busy };
}
