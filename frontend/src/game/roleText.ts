import type { RoleInfo, Side } from '../api/types';

export const SIDE_NAMES: Readonly<Record<Side, string>> = { good: 'Bando del bien', evil: 'Bando del mal' };

export interface RoleCount {
  readonly role: RoleInfo;
  readonly count: number;
}

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

/** «Merlín, Percival y 2 Leales servidores de Arturo» */
export function formatRoleCounts(entries: readonly RoleCount[]): string {
  return listFormat.format(
    entries
      .filter(({ count }) => count > 0)
      .map(({ role, count }) => (count === 1 ? role.name : `${count} ${role.pluralName}`)),
  );
}

export function playersText(count: number): string {
  return count === 1 ? '1 jugador' : `${count} jugadores`;
}
