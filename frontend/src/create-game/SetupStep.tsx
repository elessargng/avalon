import { useRef, type ReactNode } from 'react';
import { useFocusOnMount } from '../a11y/useFocusOnMount';

interface SetupStepProps {
  readonly id: string;
  readonly chapter: string;
  readonly title: string;
  /** Al llegar a este paso desde otro, el foco va a su título para que el lector lo anuncie. */
  readonly focusOnShow: boolean;
  readonly children: ReactNode;
}

/** Un paso de la preparación: un capítulo con su título y su contenido. */
export function SetupStep({ id, chapter, title, focusOnShow, children }: SetupStepProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useFocusOnMount(heading, focusOnShow);
  return (
    <section className="panel paso" aria-labelledby={`${id}-titulo`}>
      <p className="paso__capitulo" aria-hidden="true">
        Capítulo {chapter}
      </p>
      <h2 ref={heading} id={`${id}-titulo`} tabIndex={-1} className="paso__titulo">
        {title}
      </h2>
      {children}
    </section>
  );
}
