import type { Side } from '../api/types';

const BASE = `${import.meta.env.BASE_URL}ilustraciones/`;

const PORTRAITS: Readonly<Record<string, string>> = {
  merlin: 'rol-merlin',
  percival: 'rol-percival',
  'loyal-servant': 'rol-leal',
  assassin: 'rol-asesino',
  morgana: 'rol-morgana',
  'morgan-le-fay': 'rol-morgana',
  mordred: 'rol-mordred',
  oberon: 'rol-oberon',
  minion: 'rol-esbirro',
  cleric: 'rol-clerigo',
  youth: 'rol-mozo',
  troublemaker: 'rol-alborotador',
  duke: 'rol-duque',
  archduke: 'rol-archiduque',
  'blind-hunter': 'rol-cazadora',
  'resistance-member': 'rol-resistencia',
  spy: 'rol-espia',
};

/** Si aparece un personaje nuevo sin retrato, se usa el genérico de su bando. */
const BY_SIDE: Readonly<Record<Side, string>> = { good: 'rol-leal', evil: 'rol-esbirro' };

interface RolePortraitProps {
  readonly roleId: string;
  readonly side: Side;
  readonly className?: string;
}

/**
 * Retrato de un personaje dentro de su arco. Es decoración (`alt=""`): el nombre
 * y el bando ya están en el texto de al lado.
 */
export function RolePortrait({ roleId, side, className }: RolePortraitProps) {
  const file = PORTRAITS[roleId] ?? BY_SIDE[side];
  const classes = ['portrait', `portrait--${side}`, className ?? ''].filter(Boolean).join(' ');
  return (
    <img
      className={classes}
      src={`${BASE}${file}-300.webp`}
      srcSet={`${BASE}${file}-300.webp 300w, ${BASE}${file}-600.webp 600w`}
      sizes="(min-width: 40rem) 10rem, 40vw"
      width={300}
      height={400}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
