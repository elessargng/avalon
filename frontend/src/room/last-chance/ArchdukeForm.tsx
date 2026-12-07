import { useState, type FormEvent } from 'react';
import type { LastChanceInfo } from '../../api/types';
import { useServices } from '../../services/ServicesContext';
import { useRoomAction } from '../useRoomAction';
import { HandChoice, parseHandKey } from './HandChoice';
import type { LastChanceActionProps } from './LastChancePanel';
import { raisedHands } from './lastChanceText';

/** El Archiduque puede cambiar a quién señala una mano, o no cambiar ninguna. */
export function ArchdukeForm({
  room,
  seat,
  onRoomChange,
  lastChance,
}: LastChanceActionProps & { lastChance: LastChanceInfo }) {
  const { api } = useServices();
  const { run, error, setError, busy } = useRoomAction(onRoomChange);
  const [hand, setHand] = useState('');
  const [newTargetId, setNewTargetId] = useState('');
  const ref = parseHandKey(hand);
  const candidates = room.players.filter((player) => ref && player.id !== ref.accuserId && player.id !== ref.targetId);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!ref || !newTargetId) {
      setError('Elige una mano y a quién pasa a señalar, o pulsa «No cambiar ninguna».');
      return;
    }
    void run(() => api.redirectHand(room.id, seat.token, ref, newTargetId));
  }

  return (
    <form onSubmit={submit} noValidate>
      <HandChoice
        legend="Eres el Archiduque: ¿qué mano cambias?"
        hands={raisedHands(lastChance)}
        value={hand}
        onChange={(value) => {
          setHand(value);
          setNewTargetId('');
        }}
        errorId={error ? 'archiduque-error' : undefined}
      />
      {ref && (
        <>
          <label className="field-label" htmlFor="archiduque-destino">
            ¿A quién pasa a señalar?
          </label>
          <select
            id="archiduque-destino"
            className="select"
            value={newTargetId}
            onChange={(event) => setNewTargetId(event.target.value)}
          >
            <option value="">Elige un jugador</option>
            {candidates.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </select>
        </>
      )}
      <div className="button-row">
        <button type="submit" className="button" aria-disabled={busy}>
          Cambiar la mano elegida
        </button>
        <button
          type="button"
          className="button button--secondary"
          aria-disabled={busy}
          onClick={() => void run(() => api.redirectHand(room.id, seat.token, null, null))}
        >
          No cambiar ninguna
        </button>
      </div>
      {error && (
        <p className="form-error form-error--spaced" id="archiduque-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
