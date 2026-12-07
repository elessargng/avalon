import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * Título principal de cada página. Actualiza el título del documento y, al navegar dentro
 * de la aplicación, recibe el foco para que el lector anuncie la página nueva.
 */
export function PageHeading({ title }: { title: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { key } = useLocation();

  useEffect(() => {
    document.title = `${title} · Avalon`;
  }, [title]);

  useEffect(() => {
    if (key !== 'default') ref.current?.focus();
  }, [key]);

  return (
    <h1 ref={ref} tabIndex={-1} className="page-title">
      {title}
    </h1>
  );
}
