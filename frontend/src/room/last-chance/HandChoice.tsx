import type { HandInfo, HandRef } from '../../api/types';
import { handLabel } from './lastChanceText';

export const handKey = (hand: HandInfo) => `${hand.accuser.id}|${hand.target.id}`;

export function parseHandKey(key: string): HandRef | null {
  const [accuserId, targetId] = key.split('|');
  return accuserId && targetId ? { accuserId, targetId } : null;
}

interface HandChoiceProps {
  readonly legend: string;
  readonly hands: readonly HandInfo[];
  readonly value: string;
  readonly onChange: (key: string) => void;
  readonly errorId: string | undefined;
}

/** Grupo de botones de opción con las manos levantadas. */
export function HandChoice({ legend, hands, value, onChange, errorId }: HandChoiceProps) {
  return (
    <fieldset className="fieldset" aria-describedby={errorId}>
      <legend className="field-label">{legend}</legend>
      <div className="option-list">
        {hands.map((hand) => (
          <label key={handKey(hand)} className="option">
            <input
              type="radio"
              className="option__input"
              name="mano"
              value={handKey(hand)}
              checked={value === handKey(hand)}
              onChange={() => onChange(handKey(hand))}
            />
            {handLabel(hand)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
