import type { ReactNode } from 'react';
import type { Side } from '../api/types';

interface ChoiceCardProps {
  readonly type: 'radio' | 'checkbox';
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly label: string;
  readonly description: string;
  readonly tone?: Side;
  /** Ilustración decorativa (un emblema o un escudo): queda fuera del árbol de accesibilidad. */
  readonly art?: ReactNode;
  /** «estandarte» para elegir juego, «carta» para los personajes. */
  readonly variant?: 'estandarte' | 'carta';
}

/**
 * Opción en forma de tarjeta: toda la tarjeta es clicable, pero para el lector
 * es un control nativo con su nombre corto y la descripción asociada.
 */
export function ChoiceCard({ type, id, name, value, checked, onChange, label, description, tone, art, variant }: ChoiceCardProps) {
  const descriptionId = `${id}-descripcion`;
  const classes = ['choice', tone ? `choice--${tone}` : '', variant ? `choice--${variant}` : ''].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      {art && <div className="choice__art">{art}</div>}
      <input
        className="choice__input"
        type={type}
        id={id}
        name={name}
        value={value}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-describedby={descriptionId}
      />
      <label className="choice__label" htmlFor={id}>
        {label}
      </label>
      <p className="choice__description" id={descriptionId}>
        {description}
      </p>
    </div>
  );
}
