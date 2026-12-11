const BASE = `${import.meta.env.BASE_URL}ilustraciones/`;

/** Separador entre capítulos: una espada y una daga cruzadas. Lealtad y traición. Decorativo. */
export function Ornament() {
  return (
    <img
      className="ornament"
      src={`${BASE}adorno-traicion-640.webp`}
      srcSet={`${BASE}adorno-traicion-640.webp 640w, ${BASE}adorno-traicion-1280.webp 1280w`}
      sizes="22rem"
      width={640}
      height={137}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
