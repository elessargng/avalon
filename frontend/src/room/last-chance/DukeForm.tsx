import { useState, type FormEvent } from 'react';
import type { LastChanceInfo } from '../../api/types';
import { useServices } from '../../services/ServicesContext';
import { useRoomAction } from '../useRoomAction';
import { HandChoice, parseHandKey } from './HandChoice';
import type { LastChanceActionProps } from './LastChancePanel';
import { raisedHands } from './lastChanceText';

/** El Duque puede bajar una mano de cualquier jugador, o no bajar ninguna. */
export function DukeForm({ room, seat, onRoomChange, lastChance }: LastChanceActionProps & { lastChance: LastChanceInfo }) {
  const { api } = useServices();
  const { run, error, setError, busy } = useRoomAction(onRoomChange);
  const [hand, setHand] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const ref = parseHandKey(hand);
    if (!ref) {
      setError('Elige qué mano bajas, o pulsa «No bajar ninguna».');
      return;
    }
    void run(() => api.lowerHand(room.id, seat.token, ref));
  }

  return (
    <form onSubmit={submit} noValidate>
      <HandChoice
        legend="Eres el Duque: ¿qué mano bajas?"
        hands={raisedHands(lastChance)}
        value={hand}
        onChange={setHand}
        errorId={error ? 'duque-error' : undefined}
      />
      <div className="button-row">
        <button type="submit" className="button" aria-disabled={busy}>
          Bajar la mano elegida
        </button>
        <button
          type="button"
          className="button button--secondary"
          aria-disabled={busy}
          onClick={() => void run(() => api.lowerHand(room.id, seat.token, null))}
        >
          No bajar ninguna
        </button>
      </div>
      {error && (
        <p className="form-error form-error--spaced" id="duque-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
