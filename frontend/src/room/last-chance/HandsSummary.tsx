import type { LastChanceInfo } from '../../api/types';
import { goodHandsText, names } from './lastChanceText';

/** Lo que vería la mesa: quién ha bajado las manos y a quién señalan las que siguen arriba. */
export function HandsSummary({ lastChance }: { lastChance: LastChanceInfo }) {
  return (
    <>
      <h3 className="panel__subtitle">Han bajado las manos</h3>
      <p>
        Esbirros de Mordred: <strong>{names(lastChance.minions)}</strong>.
      </p>
      <h3 className="panel__subtitle">Manos del bien</h3>
      <ul className="hands">
        {goodHandsText(lastChance).map(({ accuser, text }) => (
          <li key={accuser.id} className="hands__item">
            <strong>{accuser.name}</strong> {text}
          </li>
        ))}
      </ul>
    </>
  );
}
