import type { CSSProperties } from 'react';

const BASE = `${import.meta.env.BASE_URL}ilustraciones/`;

/** Distancia del centro de cada silla al centro de la mesa, en % del lado. */
const SEAT_RADIUS = 40;

/**
 * La Mesa Redonda vista desde arriba, con una silla por jugador: tapizado azul
 * los del bien, rojo los del mal. Es una ilustración: el reparto ya lo dice el
 * texto que la acompaña, así que las imágenes llevan `alt=""`.
 */
export function RoundTable({ good, evil }: { readonly good: number; readonly evil: number }) {
  const total = good + evil;
  return (
    <div className="round-table">
      <img
        className="round-table__mesa"
        src={`${BASE}mesa-redonda-400.webp`}
        srcSet={`${BASE}mesa-redonda-400.webp 400w, ${BASE}mesa-redonda-800.webp 800w`}
        sizes="10rem"
        width={400}
        height={400}
        alt=""
        decoding="async"
      />
      {Array.from({ length: total }, (_, index) => {
        const side = index < good ? 'bien' : 'mal';
        const degrees = -90 + (index * 360) / total;
        const radians = (degrees * Math.PI) / 180;
        const style = {
          left: `${50 + SEAT_RADIUS * Math.cos(radians)}%`,
          top: `${50 + SEAT_RADIUS * Math.sin(radians)}%`,
          // El respaldo hacia fuera y el asiento mirando a la mesa.
          '--giro': `${degrees + 90}deg`,
          animationDelay: `${index * 45}ms`,
        } as CSSProperties;
        return (
          <img
            key={`${total}-${index}`}
            className={`round-table__silla round-table__silla--${side}`}
            src={`${BASE}silla-${side}-120.webp`}
            srcSet={`${BASE}silla-${side}-120.webp 120w, ${BASE}silla-${side}-240.webp 240w`}
            sizes="3rem"
            width={120}
            height={132}
            alt=""
            decoding="async"
            style={style}
          />
        );
      })}
    </div>
  );
}
