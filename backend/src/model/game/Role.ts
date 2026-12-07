import type { Side } from './Side.js';

export const ROLE_IDS = [
  'resistance-member',
  'spy',
  'merlin',
  'percival',
  'loyal-servant',
  'assassin',
  'morgana',
  'mordred',
  'oberon',
  'minion',
  'cleric',
  'youth',
  'troublemaker',
  'duke',
  'archduke',
  'morgan-le-fay',
  'blind-hunter',
] as const;

export type RoleId = (typeof ROLE_IDS)[number];

export interface Role {
  readonly id: RoleId;
  readonly name: string;
  readonly pluralName: string;
  readonly side: Side;
  readonly description: string;
}

const ROLES: Readonly<Record<RoleId, Role>> = {
  'resistance-member': {
    id: 'resistance-member',
    name: 'Miembro de la Resistencia',
    pluralName: 'Miembros de la Resistencia',
    side: 'good',
    description: 'Lucha para que las misiones triunfen. No sabes quién es espía: descúbrelo por los votos y las misiones.',
  },
  spy: {
    id: 'spy',
    name: 'Espía',
    pluralName: 'Espías',
    side: 'evil',
    description: 'Sabotea las misiones sin que te descubran. Conoces a los demás espías.',
  },
  merlin: {
    id: 'merlin',
    name: 'Merlín',
    pluralName: 'Merlín',
    side: 'good',
    description:
      'Conoces a los secuaces de Mordred, salvo al propio Mordred. Guía al bien con discreción: si el Asesino te descubre, el mal gana.',
  },
  percival: {
    id: 'percival',
    name: 'Percival',
    pluralName: 'Percival',
    side: 'good',
    description: 'Ves a Merlín y a Morgana, pero no sabes quién es quién. Protege a Merlín.',
  },
  'loyal-servant': {
    id: 'loyal-servant',
    name: 'Leal servidor de Arturo',
    pluralName: 'Leales servidores de Arturo',
    side: 'good',
    description: 'No conoces a nadie. Descubre al mal a través de los votos y las misiones.',
  },
  assassin: {
    id: 'assassin',
    name: 'Asesino',
    pluralName: 'Asesino',
    side: 'evil',
    description:
      'Conoces a tus aliados. Si el bien completa tres misiones, tendrás una última oportunidad: si señalas a Merlín, el mal gana.',
  },
  morgana: {
    id: 'morgana',
    name: 'Morgana',
    pluralName: 'Morgana',
    side: 'evil',
    description: 'Conoces a tus aliados. Percival te ve igual que a Merlín: aprovéchalo para confundirle.',
  },
  mordred: {
    id: 'mordred',
    name: 'Mordred',
    pluralName: 'Mordred',
    side: 'evil',
    description: 'Conoces a tus aliados y Merlín no sabe que eres del mal.',
  },
  oberon: {
    id: 'oberon',
    name: 'Oberón',
    pluralName: 'Oberón',
    side: 'evil',
    description: 'Eres del mal, pero no conoces a tus aliados ni ellos a ti. Merlín sí sabe que eres del mal.',
  },
  minion: {
    id: 'minion',
    name: 'Esbirro de Mordred',
    pluralName: 'Esbirros de Mordred',
    side: 'evil',
    description: 'Conoces a tus aliados. Sabotea las misiones sin que te descubran.',
  },
  cleric: {
    id: 'cleric',
    name: 'Clérigo',
    pluralName: 'Clérigo',
    side: 'good',
    description: 'Al empezar sabes si el primer líder es del bando del bien o del mal.',
  },
  youth: {
    id: 'youth',
    name: 'Mozo',
    pluralName: 'Mozo',
    side: 'good',
    description: 'Si te asignan la ficha de magia, debes jugar una carta de fracaso en esa gesta.',
  },
  troublemaker: {
    id: 'troublemaker',
    name: 'Alborotador',
    pluralName: 'Alborotador',
    side: 'good',
    description:
      'Si alguien investiga tu lealtad, como el Clérigo o un amuleto, debes mentir y decir que eres del bando del mal.',
  },
  duke: {
    id: 'duke',
    name: 'Duque',
    pluralName: 'Duque',
    side: 'good',
    description:
      'En la Última Oportunidad del Bien, una vez revelados los roles, puedes bajar la mano de cualquier jugador.',
  },
  archduke: {
    id: 'archduke',
    name: 'Archiduque',
    pluralName: 'Archiduque',
    side: 'good',
    description:
      'En la Última Oportunidad del Bien, después de que los esbirros bajen las manos, puedes cambiar la mano de cualquier jugador.',
  },
  'morgan-le-fay': {
    id: 'morgan-le-fay',
    name: 'Morgana',
    pluralName: 'Morgana',
    side: 'evil',
    description:
      'Conoces a tus aliados. Puedes ignorar en secreto la ficha de magia y jugar éxito o fracaso, como prefieras.',
  },
  'blind-hunter': {
    id: 'blind-hunter',
    name: 'Cazadora Tuerta',
    pluralName: 'Cazadora Tuerta',
    side: 'evil',
    description:
      'No conoces a los demás esbirros. En la Gesta Final puedes iniciar la caza: si identificas a dos personajes del bien, uno de ellos el Clérigo, el mal gana.',
  },
};

export function roleById(id: RoleId): Role {
  return ROLES[id];
}

export function isRoleId(value: string): value is RoleId {
  return (ROLE_IDS as readonly string[]).includes(value);
}
