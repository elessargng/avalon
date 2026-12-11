export interface StepInfo {
  readonly id: string;
  /** Nombre corto, el que se ve en el progreso y en «Siguiente: …». */
  readonly short: string;
  /** Título del paso. */
  readonly title: string;
}

export const NUMERALS = ['I', 'II', 'III', 'IV'];

interface StepNavProps {
  readonly steps: readonly StepInfo[];
  readonly current: string;
  readonly onSelect: (id: string) => void;
}

/** El progreso de la preparación. Todos los pasos tienen valores válidos: se puede saltar a cualquiera. */
export function StepNav({ steps, current, onSelect }: StepNavProps) {
  return (
    <ol className="pasos" aria-label="Pasos">
      {steps.map((step, index) => (
        <li key={step.id} className="pasos__item">
          <button
            type="button"
            className="pasos__boton"
            aria-current={step.id === current ? 'step' : undefined}
            onClick={() => onSelect(step.id)}
          >
            <span className="pasos__numero" aria-hidden="true">
              {NUMERALS[index]}
            </span>
            <span className="pasos__nombre">{step.short}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
