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
}

/**
 * Opción en forma de tarjeta: toda la tarjeta es clicable, pero para el lector
 * es un control nativo con su nombre corto y la descripción asociada.
 */
export function ChoiceCard({ type, id, name, value, checked, onChange, label, description, tone }: ChoiceCardProps) {
  const descriptionId = `${id}-descripcion`;
  return (
    <div className={tone ? `choice choice--${tone}` : 'choice'}>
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
