import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { userMessage } from '../api/AvalonApi';
import type { GameInfo, Side } from '../api/types';
import { formatRoleCounts, playersText, SIDE_NAMES } from '../game/roleText';
import { useServices } from '../services/ServicesContext';
import { NarrationControl } from '../narration/NarrationControl';
import { ChoiceCard } from '../ui/ChoiceCard';
import { GameArt } from '../ui/GameArt';
import { RolePortrait } from '../ui/RolePortrait';
import {
  adaptToLineup,
  choiceKey,
  chosenRoleIds,
  defaultSelection,
  pickFor,
  type RoleSelection,
} from './roleSelection';
import { PartyBar } from './PartyBar';
import { RoundTable } from './RoundTable';
import { SetupStep } from './SetupStep';
import { NUMERALS, StepNav, type StepInfo } from './StepNav';
import { lineupFor, sideComposition } from './teamComposition';

const SIDES: readonly Side[] = ['good', 'evil'];
const disjunction = new Intl.ListFormat('es', { type: 'disjunction' });
const STEPS: readonly StepInfo[] = [
  { id: 'juego', short: 'Juego', title: 'Juego' },
  { id: 'jugadores', short: 'Jugadores', title: 'Número de jugadores' },
  { id: 'personajes', short: 'Personajes', title: 'Personajes' },
  { id: 'resumen', short: 'Resumen', title: 'Resumen' },
];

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
  const [stepId, setStepId] = useState('juego');
  const [navigated, setNavigated] = useState(false);
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set(['juego']));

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
    setSelection((current) => ({
      ...current,
      customized: true,
      picks: { ...current.picks, [key]: roleId },
    }));
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting || pending) return;
    setSubmitting(true);
    setError(null);
    try {
      const room = await api.createRoom({
        gameId: game.id,
        playerCount,
        specialRoles: chosen,
      });
      navigate(`/sala/${room.id}`);
    } catch (failure) {
      setError(userMessage(failure));
      setSubmitting(false);
    }
  }

  const hasCharacters = lineup.fixedRoles.length > 0 || lineup.choices.length > 0 || lineup.optionalRoles.length > 0;
  // La Resistencia no tiene personajes que elegir: se salta ese paso.
  const steps = STEPS.filter((step) => step.id !== 'personajes' || hasCharacters);
  const index = Math.max(
    0,
    steps.findIndex((step) => step.id === stepId),
  );
  const step = steps[index] as StepInfo;
  const previous = steps[index - 1];
  const next = steps[index + 1];
  const chosenRoles = [
    ...lineup.fixedRoles,
    ...lineup.choices.flatMap((choice) => choice.roles),
    ...lineup.optionalRoles,
  ].filter(
    (role, position, all) => chosen.includes(role.id) && all.findIndex((other) => other.id === role.id) === position,
  );

  function goTo(id: string) {
    setStepId(id);
    setNavigated(true);
    setVisited((current) => new Set(current).add(id));
  }

  // La partida se prepara solo con todos los datos: cada paso visto y un reparto que cuadre.
  const unseen = steps.some((candidate) => !visited.has(candidate.id));
  const overflowing = SIDES.some((side) => sideComposition(game, lineup, chosen, side).excess > 0);
  const pending = unseen
    ? 'Repasa todos los pasos hasta el resumen para preparar la partida.'
    : overflowing
      ? 'Sobran personajes en un bando: revisa los personajes.'
      : null;

  function stepContent() {
    switch (step.id) {
      case 'juego':
        return (
          <fieldset className="grupo" aria-labelledby="juego-titulo">
            <div className="choices choices--estandartes">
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
                  variant="estandarte"
                  art={<GameArt gameId={option.id} />}
                />
              ))}
            </div>
          </fieldset>
        );
      case 'jugadores':
        return (
          <fieldset className="grupo" aria-labelledby="jugadores-titulo" aria-describedby="reparto-bandos">
            <div className="mesa">
              <RoundTable good={lineup.teams.good} evil={lineup.teams.evil} />
              <div className="mesa__opciones">
                <div className="asientos">
                  {game.lineups.map(({ playerCount: count }) => (
                    <label key={count} className="asiento">
                      <input
                        className="asiento__input"
                        type="radio"
                        name="numero-jugadores"
                        value={count}
                        checked={count === playerCount}
                        onChange={() => choosePlayerCount(count)}
                        aria-label={playersText(count)}
                      />
                      <span className="asiento__numero" aria-hidden="true">
                        {count}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="hint mesa__reparto" id="reparto-bandos">
                  <span className="bando bando--good">{lineup.teams.good} del bando del bien</span> y{' '}
                  <span className="bando bando--evil">{lineup.teams.evil} del bando del mal</span>.
                </p>
              </div>
            </div>
          </fieldset>
        );
      case 'personajes':
        return (
          <>
            {lineup.fixedRoles.length > 0 && (
              <section className="personajes" aria-labelledby="incluidos-titulo">
                <h3 className="personajes__titulo" id="incluidos-titulo">
                  Personajes incluidos
                </h3>
                <ul className="role-list">
                  {lineup.fixedRoles.map((role) => (
                    <li key={role.id} className={`role-list__item role-list__item--${role.side}`}>
                      <RolePortrait roleId={role.id} side={role.side} />
                      <span>
                        <strong>{role.name}</strong>{' '}
                        <span className="role-list__side">({SIDE_NAMES[role.side].toLowerCase()})</span>
                        <span className="role-list__description">{role.description}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {lineup.choices.map((choice) => {
              const key = choiceKey(choice);
              return (
                <fieldset key={key} className="personajes">
                  <legend className="personajes__titulo">
                    Elige: {disjunction.format(choice.roles.map((role) => role.name))}
                  </legend>
                  <div className="choices choices--cartas">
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
                        variant="carta"
                        art={<RolePortrait roleId={role.id} side={role.side} />}
                      />
                    ))}
                  </div>
                </fieldset>
              );
            })}

            {lineup.optionalRoles.length > 0 && (
              <fieldset className="personajes">
                <legend className="personajes__titulo">Personajes especiales</legend>
                <p className="hint">
                  El resto de jugadores serán {game.baseRoles.good.pluralName} o {game.baseRoles.evil.pluralName}.
                </p>
                {SIDES.map((side) => (
                  <fieldset key={side} className={`role-group role-group--${side}`}>
                    <legend className="role-group__title">{SIDE_NAMES[side]}</legend>
                    <div className="choices choices--cartas">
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
                              description={
                                required ? `${role.description} Requiere a ${required.name}.` : role.description
                              }
                              tone={side}
                              variant="carta"
                              art={<RolePortrait roleId={role.id} side={side} />}
                            />
                          );
                        })}
                    </div>
                  </fieldset>
                ))}
              </fieldset>
            )}
          </>
        );
      default:
        return (
          <>
            <ul className="summary__list">
              {SIDES.map((side) => {
                const composition = sideComposition(game, lineup, chosen, side);
                return (
                  <li key={side} className={`summary__item summary__item--${side}`}>
                    <strong>
                      {SIDE_NAMES[side]} ({playersText(composition.players)}):
                    </strong>{' '}
                    {formatRoleCounts(composition.roles)}.
                    {side === 'good' &&
                      lineup.setAside > 0 &&
                      ' Una de estas cartas se aparta boca abajo sin que nadie la vea.'}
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
            {chosenRoles.length > 0 && (
              <div className="resumen__retratos" aria-hidden="true">
                {chosenRoles.map((role) => (
                  <RolePortrait key={role.id} roleId={role.id} side={role.side} />
                ))}
              </div>
            )}
            <NarrationControl input={{ gameId: game.id, playerCount, specialRoles: chosen }} />
          </>
        );
    }
  }

  const partySummary = `${game.name} · ${playersText(playerCount)} · ${lineup.teams.good} del bien y ${lineup.teams.evil} del mal`;

  return (
    <form className="preparacion" onSubmit={submit} noValidate>
      <StepNav steps={steps} current={step.id} onSelect={goTo} />

      <SetupStep
        key={step.id}
        id={step.id}
        chapter={NUMERALS[index] as string}
        title={step.title}
        focusOnShow={navigated}
      >
        {stepContent()}
        <div className="paso__pie">
          {previous && (
            <button type="button" className="button button--secondary" onClick={() => goTo(previous.id)}>
              Anterior
            </button>
          )}
          {next && (
            <button type="button" className="button paso__siguiente" onClick={() => goTo(next.id)}>
              Siguiente: {next.short}
            </button>
          )}
        </div>
      </SetupStep>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <PartyBar summary={partySummary} submitting={submitting} pending={pending} />
    </form>
  );
}
