import { useEffect, useState } from 'react';
import { PageHeading } from '../a11y/PageHeading';
import type { GameInfo } from '../api/types';
import { useServices } from '../services/ServicesContext';
import { Ornament } from '../ui/Ornament';
import { GameSetupForm } from './GameSetupForm';

type CatalogState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly games: readonly GameInfo[] }
  | { readonly status: 'error' };

export function CreateGamePage() {
  const { api } = useServices();
  const [catalog, setCatalog] = useState<CatalogState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    api
      .listGames()
      .then((games) => active && setCatalog({ status: 'ready', games }))
      .catch(() => active && setCatalog({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <>
      <PageHeading title="Nueva partida" />
      <p className="lead">
        Elige el juego y cuántos vais a jugar. Después compartirás el enlace de la sala con el resto de jugadores.
      </p>
      <Ornament />
      {catalog.status === 'loading' && <p role="status">Cargando juegos…</p>}
      {catalog.status === 'error' && (
        <p className="form-error" role="alert">
          No se pudieron cargar los juegos. Recarga la página para intentarlo de nuevo.
        </p>
      )}
      {catalog.status === 'ready' && <GameSetupForm games={catalog.games} />}
    </>
  );
}
