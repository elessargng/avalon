import { useState, type FormEvent } from 'react';
import { useAnnounce } from '../../a11y/Announcer';
import type { LastChanceInfo } from '../../api/types';
import { useServices } from '../../services/ServicesContext';
import { useRoomAction } from '../useRoomAction';
import type { LastChanceActionProps } from './LastChancePanel';
import { names } from './lastChanceText';

const REQUIRED = 2;

/** Sustituye a señalar con las manos: cada jugador elige a dos, en secreto hasta que eligen todos. */
export function AccusationForm({ room, seat, onRoomChange, lastChance }: LastChanceActionProps & { lastChance: LastChanceInfo }) {
  const { api } = useServices();
  const announce = useAnnounce();
  const { run, error, setError, busy } = useRoomAction(onRoomChange);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [sent, setSent] = useState<readonly string[] | null>(null);
  const others = room.players.filter((player) => player.id !== seat.playerId);
  const alreadyAccused = lastChance.accusers.some((player) => player.id === seat.playerId);
  const missing = room.playerCount - lastChance.accusers.length;

  function toggle(playerId: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, playerId] : current.filter((id) => id !== playerId)));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (selected.length !== REQUIRED) {
      setError(`Elige exactamente a dos jugadores. Ahora tienes ${selected.length}.`);
      return;
    }
    const chosen = others.filter((player) => selected.includes(player.id));
    const changing = alreadyAccused;
    if (await run(() => api.accuse(room.id, seat.token, selected))) {
      setSent(selected);
      // La primera vez lo anuncia el cambio de la sala; al cambiar de opinión, la sala no cambia a la vista.
      if (changing) announce(`Has cambiado tu elección: señalas a ${names(chosen)}.`);
    }
  }

  const sentNames = sent ? names(others.filter((player) => sent.includes(player.id))) : null;

  return (
    <>
      <p className="status-line">
        Han señalado {lastChance.accusers.length} de {room.playerCount}
        {missing > 0 ? `. Faltan ${missing}.` : '.'}
      </p>
      {alreadyAccused && (
        <p className="hint">
          {sentNames ? `Señalas a ${sentNames}. ` : 'Ya has señalado. '}
          Puedes cambiarlo hasta que señalen todos.
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <fieldset className="fieldset" aria-describedby={error ? 'acusar-error' : 'acusar-ayuda'}>
          <legend className="field-label">Señala a dos jugadores</legend>
          <p className="hint" id="acusar-ayuda">
            Nadie verá a quién señalas hasta que hayan señalado todos. Elegidos: {selected.length} de {REQUIRED}.
          </p>
          <div className="option-list">
            {others.map((player) => (
              <label key={player.id} className="option">
                <input
                  type="checkbox"
                  className="option__input"
                  checked={selected.includes(player.id)}
                  onChange={(event) => toggle(player.id, event.target.checked)}
                />
                {player.name}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="button" aria-disabled={busy}>
          {alreadyAccused ? 'Cambiar a quién señalo' : 'Señalar'}
        </button>
        {error && (
          <p className="form-error form-error--spaced" id="acusar-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </>
  );
}
