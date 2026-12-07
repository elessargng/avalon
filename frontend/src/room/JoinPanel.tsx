import { useState, type FormEvent } from 'react';
import { userMessage } from '../api/AvalonApi';
import type { JoinResult } from '../api/types';
import { useServices } from '../services/ServicesContext';

interface JoinPanelProps {
  readonly roomId: string;
  readonly onJoined: (result: JoinResult) => void;
}

export function JoinPanel({ roomId, onJoined }: JoinPanelProps) {
  const { api } = useServices();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (name.trim() === '') {
      setError('Escribe tu nombre para entrar en la sala.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      onJoined(await api.joinRoom(roomId, name));
    } catch (failure) {
      setError(userMessage(failure));
      setSubmitting(false);
    }
  }

  return (
    <section className="panel panel--highlight" aria-labelledby="unirse-titulo">
      <h2 className="panel__title" id="unirse-titulo">
        Únete a la partida
      </h2>
      <form className="join-form" onSubmit={submit} noValidate>
        <label className="field-label" htmlFor="nombre-jugador">
          Tu nombre
        </label>
        <div className="join-form__row">
          <input
            id="nombre-jugador"
            className="text-input"
            name="nombre"
            autoComplete="nickname"
            maxLength={24}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={error !== null}
            aria-describedby={error ? 'unirse-error' : undefined}
          />
          <button type="submit" className="button" aria-disabled={submitting}>
            Listo
          </button>
        </div>
        {error && (
          <p className="form-error" id="unirse-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
