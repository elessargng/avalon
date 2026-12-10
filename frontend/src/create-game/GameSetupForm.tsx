import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { userMessage } from '../api/AvalonApi';
import type { GameInfo, Side } from '../api/types';
import { formatRoleCounts, playersText, SIDE_NAMES } from '../game/roleText';
import { useServices } from '../services/ServicesContext';
import { NarrationControl } from '../narration/NarrationControl';
import { ChoiceCard } from '../ui/ChoiceCard';
import {
  adaptToLineup,
  choiceKey,
  chosenRoleIds,
  defaultSelection,
  pickFor,
  type RoleSelection,
} from './roleSelection';
import { lineupFor, sideComposition } from './teamComposition';

const SIDES: readonly Side[] = ['good', 'evil'];
const disjunction = new Intl.ListFormat('es', { type: 'disjunction' });

function closestPlayerCount(game: GameInfo, wanted: number): number {
  const counts = game.lineups.map((lineup) => lineup.playerCount);
  return counts.includes(wanted) ? wanted : (counts.find((count) => count > wanted) ?? (counts.at(-1) as number));
}

export function GameSetupForm({ games }: { games: readonly GameInfo[] }) {
  const { api } = useServices();
  const navigate = useNavigate();
  const [game, setGame] = useState(games[0] as GameInfo);
  const [playerCount, setPlayerCount] = useState(game.lineups[0]?.playerCount ?? 0);
  const [selection, setSelection] = useState<RoleSelection>(() => defaultSelection(lineupFor(game, playerCount)));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const lineup = lineupFor(game, playerCount);
  const chosen = chosenRoleIds(selection, lineup);

  function chooseGame(next: GameInfo) {
    const count = closestPlayerCount(next, playerCount);
    setGame(next);
    setPlayerCount(count);
    setSelection(defaultSelection(lineupFor(next, count)));
    setError(null);
  }

  function choosePlayerCount(count: number) {
    setPlayerCount(count);
    setSelection((current) => adaptToLineup(current, lineupFor(game, count)));
    setError(null);
  }

  function toggleOptional(roleId: string, selected: boolean) {
    setSelection((current) => ({
      ...current,
      customized: true,
      optional: selected ? [...current.optional, roleId] : current.optional.filter((id) => id !== roleId),
    }));
    setError(null);
  }

  function pick(key: string, roleId: string) {
    setSelection((current) => ({ ...current, customized: true, picks: { ...current.picks, [key]: roleId } }));
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const room = await api.createRoom({ gameId: game.id, playerCount, specialRoles: chosen });
      navigate(`/sala/${room.id}`);
    } catch (failure) {
      setError(userMessage(failure));
      setSubmitting(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <fieldset className="panel">
        <legend className="panel__title">Juego</legend>
        <div className="choices">
          {games.map((option) => (
            <ChoiceCard
              key={option.id}
              type="radio"
              id={`juego-${option.id}`}
              name="juego"
              value={option.id}
              checked={option.id === game.id}
              onChange={() => chooseGame(option)}
              label={option.name}
              description={option.summary}
            />
          ))}
        </div>
      </fieldset>

      <div className="panel">
        <label className="panel__title" htmlFor="numero-jugadores">
          Número de jugadores
        </label>
        <select
          id="numero-jugadores"
          className="select"
          value={playerCount}
          onChange={(event) => choosePlayerCount(Number(event.target.value))}
          aria-describedby="reparto-bandos"
        >
          {game.lineups.map(({ playerCount: count }) => (
            <option key={count} value={count}>
              {playersText(count)}
            </option>
          ))}
        </select>
        <p className="hint" id="reparto-bandos">
          {lineup.teams.good} del bando del bien y {lineup.teams.evil} del bando del mal.
        </p>
      </div>

      {lineup.fixedRoles.length > 0 && (
        <section className="panel" aria-labelledby="incluidos-titulo">
          <h2 className="panel__title" id="incluidos-titulo">
            Personajes incluidos
          </h2>
          <ul className="role-list">
            {lineup.fixedRoles.map((role) => (
              <li key={role.id} className={`role-list__item role-list__item--${role.side}`}>
                <strong>{role.name}</strong> <span className="role-list__side">({SIDE_NAMES[role.side].toLowerCase()})</span>
                <span className="role-list__description">{role.description}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lineup.choices.map((choice) => {
        const key = choiceKey(choice);
        return (
          <fieldset key={key} className="panel">
            <legend className="panel__title">Elige: {disjunction.format(choice.roles.map((role) => role.name))}</legend>
            <div className="choices">
              {choice.roles.map((role) => (
                <ChoiceCard
                  key={role.id}
                  type="radio"
                  id={`eleccion-${role.id}`}
                  name={`eleccion-${key}`}
                  value={role.id}
                  checked={pickFor(selection, choice) === role.id}
                  onChange={() => pick(key, role.id)}
                  label={role.name}
                  description={role.description}
                  tone={role.side}
                />
              ))}
            </div>
          </fieldset>
        );
      })}

      {lineup.optionalRoles.length > 0 && (
        <fieldset className="panel">
          <legend className="panel__title">Personajes especiales</legend>
          <p className="hint">
            El resto de jugadores serán {game.baseRoles.good.pluralName} o {game.baseRoles.evil.pluralName}.
          </p>
          {SIDES.map((side) => (
            <fieldset key={side} className="role-group">
              <legend className="role-group__title">{SIDE_NAMES[side]}</legend>
              <div className="choices">
                {lineup.optionalRoles
                  .filter((role) => role.side === side)
                  .map((role) => {
                    const required = lineup.optionalRoles.find((candidate) => candidate.id === role.requires);
                    return (
                      <ChoiceCard
                        key={role.id}
                        type="checkbox"
                        id={`personaje-${role.id}`}
                        name="personajes"
                        value={role.id}
                        checked={selection.optional.includes(role.id)}
                        onChange={(selected) => toggleOptional(role.id, selected)}
                        label={role.name}
                        description={required ? `${role.description} Requiere a ${required.name}.` : role.description}
                        tone={side}
                      />
                    );
                  })}
              </div>
            </fieldset>
          ))}
        </fieldset>
      )}

      <section className="panel summary" aria-labelledby="resumen-titulo">
        <h2 className="panel__title" id="resumen-titulo">
          Resumen
        </h2>
        <ul className="summary__list">
          {SIDES.map((side) => {
            const composition = sideComposition(game, lineup, chosen, side);
            return (
              <li key={side} className={`summary__item summary__item--${side}`}>
                <strong>
                  {SIDE_NAMES[side]} ({playersText(composition.players)}):
                </strong>{' '}
                {formatRoleCounts(composition.roles)}.
                {side === 'good' && lineup.setAside > 0 && ' Una de estas cartas se aparta boca abajo sin que nadie la vea.'}
                {composition.excess > 0 && (
                  <span className="summary__warning">
                    {' '}
                    Sobran {composition.excess} personajes: este bando solo tiene {composition.cards} cartas.
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="button button--large" aria-disabled={submitting}>
        {submitting ? 'Preparando partida…' : 'Preparación de partida'}
      </button>

      <NarrationControl input={{ gameId: game.id, playerCount, specialRoles: chosen }} />
    </form>
  );
}
