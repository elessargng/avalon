import { useEffect, useState } from 'react';
import type { CreateRoomInput } from '../api/types';
import { useServices } from '../services/ServicesContext';
import { scriptFrom, type NarrationScript } from './useNarration';

export type NarrationScriptState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly script: NarrationScript }
  | { readonly status: 'error' };

interface Answer {
  /** La configuración y el idioma a los que responde. */
  readonly key: string;
  readonly state: NarrationScriptState;
}

/** El texto de la narración para la configuración y el idioma elegidos; se rehace al cambiarlos. */
export function useNarrationScript(input: CreateRoomInput, language: string): NarrationScriptState {
  const { api } = useServices();
  const { gameId, playerCount } = input;
  const roles = input.specialRoles.join(',');
  const key = `${gameId}|${playerCount}|${roles}|${language}`;
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    let current = true;
    const specialRoles = roles ? roles.split(',') : [];
    api.getNarration({ gameId, playerCount, specialRoles }, language).then(
      (narration) => {
        if (current) setAnswer({ key, state: { status: 'ready', script: scriptFrom(narration) } });
      },
      () => {
        if (current) setAnswer({ key, state: { status: 'error' } });
      },
    );
    return () => {
      current = false;
    };
  }, [api, key, gameId, playerCount, roles, language]);

  // Mientras llega la respuesta a la configuración actual, está cargando.
  return answer?.key === key ? answer.state : { status: 'loading' };
}
