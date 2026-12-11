import { useEffect, useState } from 'react';
import type { GameInfo, RoomInfo } from '../api/types';
import { NarrationControl } from '../narration/NarrationControl';
import { useServices } from '../services/ServicesContext';

/**
 * Los personajes elegidos al preparar la partida: los de la sala que se podían elegir.
 * Quedan fuera los fijos del juego y los genéricos (leales, esbirros…).
 */
function chosenSpecialRoles(room: RoomInfo, games: readonly GameInfo[]): string[] | null {
  const lineup = games
    .find((game) => game.id === room.game.id)
    ?.lineups.find((entry) => entry.playerCount === room.playerCount);
  if (!lineup) return null;
  const selectable = new Set(
    [...lineup.optionalRoles, ...lineup.choices.flatMap((choice) => choice.roles)].map((role) => role.id),
  );
  return room.roles.filter((role) => selectable.has(role.id)).map((role) => role.id);
}

/** La narración de la fase de ojos cerrados con la configuración de esta sala, en audio y en texto. */
export function RoomNarration({ room }: { readonly room: RoomInfo }) {
  const { api } = useServices();
  const [games, setGames] = useState<readonly GameInfo[] | null>(null);

  useEffect(() => {
    let current = true;
    api.listGames().then(
      (list) => {
        if (current) setGames(list);
      },
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [api]);

  const specialRoles = games ? chosenSpecialRoles(room, games) : null;
  if (!specialRoles) return null;
  return (
    <NarrationControl
      input={{ gameId: room.game.id, playerCount: room.playerCount, specialRoles }}
      hint="Reproduce en este dispositivo la fase de ojos cerrados de esta partida. Basta con un dispositivo en la mesa."
    />
  );
}
