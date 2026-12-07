import { useEffect, useState } from 'react';
import { userMessage, type AvalonApi } from '../api/AvalonApi';
import type { RoleReveal } from '../api/types';

export type RevealState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly reveal: RoleReveal }
  | { readonly status: 'error'; readonly message: string };

/**
 * Lo que sabe el jugador en secreto. Se vuelve a pedir cuando cambia `refreshKey`,
 * por ejemplo al recibir una lealtad; mientras, se conserva lo que ya se sabía.
 */
export function useRoleReveal(api: AvalonApi, roomId: string, token: string, refreshKey: number): RevealState {
  const [state, setState] = useState<RevealState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    api
      .revealRole(roomId, token)
      .then((reveal) => active && setState({ status: 'ready', reveal }))
      .catch((failure: unknown) => active && setState({ status: 'error', message: userMessage(failure) }));
    return () => {
      active = false;
    };
  }, [api, roomId, token, refreshKey]);

  return state;
}
