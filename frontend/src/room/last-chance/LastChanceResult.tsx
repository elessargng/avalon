import type { LastChanceInfo } from '../../api/types';
import { SIDE_NAMES } from '../../game/roleText';
import { WINNER_TEXT } from './lastChanceText';

/** El resultado y, como al final de la partida física, todas las cartas boca arriba. */
export function LastChanceResult({ lastChance }: { lastChance: LastChanceInfo }) {
  if (!lastChance.winner) return null;
  return (
    <>
      <p className={`result result--${lastChance.winner}`}>{WINNER_TEXT[lastChance.winner]}</p>
      <p>
        {lastChance.winner === 'good'
          ? 'Las manos del bien señalan a todos los Esbirros de Mordred y solo a ellos.'
          : 'Las manos del bien no señalan exactamente a los Esbirros de Mordred.'}
      </p>
      {lastChance.winner === 'evil' && (
        <p className="hint">Excepción del reglamento: si todos los líderes de las gestas fueron del mal, gana el Bien.</p>
      )}
      <h3 className="panel__subtitle">Personajes</h3>
      <ul className="role-list">
        {lastChance.revealedRoles.map(({ player, role }) => (
          <li key={player.id} className={`role-list__item role-list__item--${role.side}`}>
            <strong>{player.name}</strong>: {role.name} <span className="role-list__side">({SIDE_NAMES[role.side]})</span>
          </li>
        ))}
      </ul>
    </>
  );
}
