import { useRef } from 'react';
import { useFocusOnMount } from '../a11y/useFocusOnMount';
import { missingText } from './roomAnnouncements';

interface WaitingPanelProps {
  readonly playerName: string;
  readonly missing: number;
  readonly focusOnMount: boolean;
}

export function WaitingPanel({ playerName, missing, focusOnMount }: WaitingPanelProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useFocusOnMount(heading, focusOnMount);

  return (
    <section className="panel panel--highlight" aria-labelledby="espera-titulo">
      <h2 className="panel__title" id="espera-titulo" ref={heading} tabIndex={-1}>
        Estás en la sala, {playerName}
      </h2>
      <p>
        Los roles se repartirán en cuanto estén todos listos. {missingText(missing)}
      </p>
    </section>
  );
}
