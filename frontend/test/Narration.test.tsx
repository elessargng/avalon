import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { NarrationInfo } from '../src/api/types';
import { expectNoAxeViolations } from './support/axe';
import { fakeApi, fakeNarrator, renderApp } from './support/renderApp';

const narration: NarrationInfo = {
  game: { id: 'resistance', name: 'La Resistencia' },
  language: 'es-ES',
  steps: [
    { phraseId: 'todos-cerrad-ojos', variants: [{ file: 'todos-cerrad-ojos-1', text: 'Todos, cerrad los ojos.' }], pauseAfterMs: 2000 },
    { phraseId: 'todos-abrid-ojos', variants: [{ file: 'todos-abrid-ojos-2', text: 'Todos, abrid los ojos.' }], pauseAfterMs: 2000 },
  ],
};

function openHome(narrator = fakeNarrator()) {
  const { api } = fakeApi({ getNarration: vi.fn(async () => narration) });
  const view = renderApp('/', api, undefined, narrator);
  return { api, narrator, ...view };
}

describe('Narración', () => {
  it('reproduce la narración de la configuración elegida, frase a frase, sin crear sala', async () => {
    const user = userEvent.setup();
    const { api, narrator } = openHome();

    const start = await screen.findByRole('button', { name: 'Narración' });
    expect(start).toHaveAccessibleDescription(
      'Reproduce en este dispositivo la fase de ojos cerrados para la configuración elegida. No hace falta crear sala.',
    );
    await user.click(start);

    expect(narrator.unlock).toHaveBeenCalled();
    expect(api.getNarration).toHaveBeenCalledWith({ gameId: 'resistance', playerCount: 5, specialRoles: [] }, 'es-ES');
    expect(await screen.findByText('Narración terminada.')).toBeInTheDocument();
    expect(vi.mocked(narrator.play).mock.calls.map(([file]) => file)).toEqual([
      'es-ES/todos-cerrad-ojos-1',
      'es-ES/todos-abrid-ojos-2',
    ]);
    expect(narrator.wait).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Narración' })).toHaveFocus();
    expect(api.createRoom).not.toHaveBeenCalled();
  });

  it('narra en el idioma elegido y lo recuerda', async () => {
    const user = userEvent.setup();
    const { api } = openHome();

    const languages = await screen.findByRole('group', { name: 'Idioma de la narración' });
    expect(within(languages).getByRole('radio', { name: 'Español de España' })).toBeChecked();
    await user.click(within(languages).getByRole('radio', { name: 'Español latinoamericano' }));
    await user.click(screen.getByRole('button', { name: 'Narración' }));

    expect(api.getNarration).toHaveBeenCalledWith(expect.anything(), 'es-419');
    expect(localStorage.getItem('avalon:idioma-narracion')).toBe('es-419');
  });

  it('muestra la frase que suena y se puede detener', async () => {
    const user = userEvent.setup();
    const play = vi.fn((_file: string, signal: AbortSignal) => new Promise<void>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))));
    const { container } = openHome(fakeNarrator({ play }));

    await user.click(await screen.findByRole('button', { name: 'Narración' }));
    expect(await screen.findByText('Frase 1 de 2')).toBeInTheDocument();
    expect(screen.getByText('Todos, cerrad los ojos.')).toBeInTheDocument();
    const stop = screen.getByRole('button', { name: 'Detener narración' });
    expect(stop).toHaveFocus();
    await expectNoAxeViolations(container);

    await user.click(stop);
    expect(play.mock.calls[0]?.[1].aborted).toBe(true);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Narración' })).toHaveFocus());
    expect(screen.queryByText('Frase 1 de 2')).not.toBeInTheDocument();
  });

  it('avisa si falta un audio', async () => {
    const user = userEvent.setup();
    openHome(fakeNarrator({ play: vi.fn(async () => Promise.reject(new Error('404'))) }));

    await user.click(await screen.findByRole('button', { name: 'Narración' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo reproducir el audio /narracion/es-ES/todos-cerrad-ojos-1.mp3. Comprueba que los audios de la narración están generados.',
    );
    expect(screen.getByRole('button', { name: 'Narración' })).toHaveFocus();
  });
});
