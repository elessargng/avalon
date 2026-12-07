import { useState, type FormEvent } from 'react';
import type { RoomInfo } from '../api/types';
import type { Seat } from '../services/SeatStorage';
import { useServices } from '../services/ServicesContext';
import { useRoomAction } from './useRoomAction';

interface LoyaltyPanelProps {
  readonly room: RoomInfo;
  readonly seat: Seat;
  readonly onRoomChange: (room: RoomInfo) => void;
}

/**
 * Sustituye a entregar la carta de lealtad cuando un amuleto investiga al jugador:
 * quien la recibe solo sabe si es del bien o del mal, no qué personaje es.
 */
export function LoyaltyPanel({ room, seat, onRoomChange }: LoyaltyPanelProps) {
  const { api } = useServices();
  const { run, error, setError, busy } = useRoomAction(onRoomChange);
  const [toPlayerId, setToPlayerId] = useState('');
  const others = room.players.filter((player) => player.id !== seat.playerId);
  const chosen = others.find((player) => player.id === toPlayerId);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!chosen) {
      setError('Elige a quién le muestras tu lealtad.');
      return;
    }
    if (await run(() => api.showLoyalty(room.id, seat.token, chosen.id))) setToPlayerId('');
  }

  return (
    <section className="panel" aria-labelledby="lealtad-titulo">
      <h2 className="panel__title" id="lealtad-titulo">
        Mostrar tu lealtad
      </h2>
      <p className="hint">
        Cuando un amuleto te investigue, muestra tu lealtad a quien lo tiene. Solo sabrá si eres del bando del bien o
        del mal, no qué personaje eres. Si eres el Alborotador, la app muestra que eres del mal.
      </p>
      <form onSubmit={submit} noValidate>
        <label className="field-label" htmlFor="lealtad-destino">
          ¿A quién se la muestras?
        </label>
        <select
          id="lealtad-destino"
          className="select"
          value={toPlayerId}
          onChange={(event) => setToPlayerId(event.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error ? 'lealtad-error' : undefined}
        >
          <option value="">Elige un jugador</option>
          {others.map((player) => (
            <option key={player.id} value={player.id}>
              {player.name}
            </option>
          ))}
        </select>
        <div>
          <button type="submit" className="button" aria-disabled={busy}>
            {chosen ? `Mostrar mi lealtad a ${chosen.name}` : 'Mostrar mi lealtad'}
          </button>
        </div>
        {error && (
          <p className="form-error form-error--spaced" id="lealtad-error" role="alert">
            {error}
          </p>
        )}
      </form>
      {room.loyaltyReveals.length > 0 && (
        <>
          <h3 className="panel__subtitle">Lealtades ya mostradas</h3>
          <ul className="plain-list">
            {room.loyaltyReveals.map(({ from, to }, index) => (
              <li key={index}>
                {from.name} a {to.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
