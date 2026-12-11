const BASE = `${import.meta.env.BASE_URL}ilustraciones/`;

const FILES: Readonly<Record<string, string>> = {
  avalon: 'juego-avalon',
  quest: 'juego-quest',
  resistance: 'juego-resistencia',
};

/** Ilustración del estandarte de cada juego. Decorativa: `alt=""`. */
export function GameArt({ gameId }: { readonly gameId: string }) {
  const file = FILES[gameId] ?? 'juego-avalon';
  return (
    <img
      className="game-art"
      src={`${BASE}${file}-400.webp`}
      srcSet={`${BASE}${file}-400.webp 400w, ${BASE}${file}-800.webp 800w`}
      sizes="(min-width: 40rem) 16rem, 100vw"
      width={400}
      height={292}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
