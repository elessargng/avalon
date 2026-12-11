const BASE = `${import.meta.env.BASE_URL}ilustraciones/`;
const WIDTHS = [1280, 1920, 2560];

/**
 * Camelot de noche: el castillo, la Dama del Lago alzando Excalibur y una hechicera
 * que acecha. Es ambientación pura: `alt=""` la deja fuera del lector de pantalla.
 */
export function HeroImage() {
  return (
    <img
      className="camelot"
      src={`${BASE}cabecera-1920.webp`}
      srcSet={WIDTHS.map((width) => `${BASE}cabecera-${width}.webp ${width}w`).join(', ')}
      sizes="100vw"
      width={2560}
      height={1097}
      alt=""
      fetchPriority="high"
      decoding="async"
    />
  );
}
