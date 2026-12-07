import type { LineupInfo, RoleChoiceInfo } from '../api/types';

/** Lo que el anfitrión ha elegido: personajes opcionales y un personaje por cada grupo de elección. */
export interface RoleSelection {
  readonly optional: readonly string[];
  readonly picks: Readonly<Record<string, string>>;
  /** Si el anfitrión tocó algo, se respeta al cambiar el número de jugadores. */
  readonly customized: boolean;
}

export function choiceKey(choice: RoleChoiceInfo): string {
  return choice.roles.map((role) => role.id).join('|');
}

export function defaultSelection(lineup: LineupInfo): RoleSelection {
  return { optional: lineup.defaultOptionalRoles, picks: {}, customized: false };
}

export function pickFor(selection: RoleSelection, choice: RoleChoiceInfo): string {
  const pick = selection.picks[choiceKey(choice)];
  return pick && choice.roles.some((role) => role.id === pick) ? pick : choice.defaultRole;
}

/** Ajusta la selección a otro número de jugadores. */
export function adaptToLineup(selection: RoleSelection, lineup: LineupInfo): RoleSelection {
  if (!selection.customized) return { ...defaultSelection(lineup), picks: selection.picks };
  const available = new Set(lineup.optionalRoles.map((role) => role.id));
  return { ...selection, optional: selection.optional.filter((id) => available.has(id)) };
}

/** Identificadores que se envían al crear la partida. */
export function chosenRoleIds(selection: RoleSelection, lineup: LineupInfo): string[] {
  const available = new Set(lineup.optionalRoles.map((role) => role.id));
  return [
    ...selection.optional.filter((id) => available.has(id)),
    ...lineup.choices.map((choice) => pickFor(selection, choice)),
  ];
}
