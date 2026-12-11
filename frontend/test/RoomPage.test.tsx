import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RoleReveal } from '../src/api/types';
import { expectNoAxeViolations } from './support/axe';
import { avalonRoom, players, ROLES } from './support/fixtures';
import { fakeApi, memorySeats, renderApp } from './support/renderApp';

const merlinReveal: RoleReveal = {
  role: ROLES.merlin,
  knownPlayers: [
    { name: 'Dani', hint: 'Del bando del mal' },
    { name: 'Eva', hint: 'Del bando del mal' },
  ],
  loyaltiesShown: [],
};

function openRoom(seats = memorySeats(), overrides = {}) {
  const fake = fakeApi(overrides);
  const view = renderApp('/sala/sala-1', fake.api, seats);
  const push = (room: ReturnType<typeof avalonRoom>) => act(() => fake.watchers.forEach((w) => w.onRoom(room)));
  return { ...fake, ...view, push };
}

/** Lo que no llega al lector: la carta decorativa, además de lo que ignora Testing Library. */
const SOLO_VISUAL = 'script, style, [aria-hidden="true"] *';

describe('Sala virtual', () => {
  it('pide el nombre y, al pulsar Listo, ocupa la plaza', async () => {
    const user = userEvent.setup();
    const seats = memorySeats();
    const joinRoom = vi.fn(async () => ({
      player: { id: 'id-Ana', name: 'Ana' },
      token: 'secreto',
      room: avalonRoom({ players: players('Ana') }),
    }));
    const { push } = openRoom(seats, { joinRoom });
    push(avalonRoom());

    await user.type(screen.getByRole('textbox', { name: 'Tu nombre' }), 'Ana');
    await user.click(screen.getByRole('button', { name: 'Listo' }));

    expect(joinRoom).toHaveBeenCalledWith('sala-1', 'Ana');
    expect(seats.load('sala-1')).toEqual({ playerId: 'id-Ana', name: 'Ana', token: 'secreto' });
    expect(screen.getByRole('heading', { name: 'Estás en la sala, Ana' })).toHaveFocus();
    expect(screen.getByText(/Faltan 4 jugadores/)).toBeInTheDocument();
    expect(within(screen.getByRole('list')).getByText('Ana')).toBeInTheDocument();
  });

  it('avisa si falta el nombre', async () => {
    const user = userEvent.setup();
    const { push, api } = openRoom();
    push(avalonRoom());

    await user.click(screen.getByRole('button', { name: 'Listo' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Escribe tu nombre para entrar en la sala.');
    expect(screen.getByRole('textbox', { name: 'Tu nombre' })).toHaveAttribute('aria-invalid', 'true');
    expect(api.joinRoom).not.toHaveBeenCalled();
  });

  it('anuncia por voz a quien se une', async () => {
    const { push } = openRoom();
    push(avalonRoom({ players: players('Ana') }));
    push(avalonRoom({ players: players('Ana', 'Bea') }));

    expect(await screen.findByText('Bea se ha unido. Faltan 3 jugadores.')).toBeInTheDocument();
  });

  it('copia el enlace de la sala y lo anuncia', async () => {
    const user = userEvent.setup();
    const { push } = openRoom();
    push(avalonRoom());

    await user.click(screen.getByRole('button', { name: 'Copiar enlace' }));

    expect(await navigator.clipboard.readText()).toBe('http://localhost:3000/sala/sala-1');
    expect(await screen.findByText('Enlace copiado. Pégalo donde quieras compartirlo.')).toBeInTheDocument();
  });

  it('cuando todos están listos, lleva el foco al rol y lo muestra al pedirlo', async () => {
    const user = userEvent.setup();
    const seats = memorySeats({ 'sala-1': { playerId: 'id-Ana', name: 'Ana', token: 'secreto' } });
    const revealRole = vi.fn(async () => merlinReveal);
    const { push } = openRoom(seats, { revealRole });
    push(avalonRoom({ players: players('Ana', 'Bea', 'Carlos', 'Dani') }));
    push(
      avalonRoom({
        status: 'roles-assigned',
        players: players('Ana', 'Bea', 'Carlos', 'Dani', 'Eva'),
        firstLeader: { id: 'id-Carlos', name: 'Carlos' },
      }),
    );

    const toggle = screen.getByRole('button', { name: 'Ver mi rol' });
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(
      await screen.findByText('Todos están listos. Se han repartido los roles. Primer líder: Carlos.'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: /Jugadores listos/ }))
        .getByText('Carlos')
        .closest('li'),
    ).toHaveTextContent('Carlos, primer líder');
    expect(revealRole).toHaveBeenCalledWith('sala-1', 'secreto');

    await user.click(toggle);
    const role = screen.getByRole('region', { name: 'Tu rol secreto' });
    // La carta que gira es decorativa: el lector solo encuentra el rol en el detalle de texto.
    expect(within(role).getByText('Merlín', { ignore: SOLO_VISUAL })).toBeVisible();
    expect(within(role).getByText('Merlín', { selector: '[aria-hidden="true"] *' })).toBeInTheDocument();
    expect(within(role).getByRole('list')).toHaveTextContent('Dani: Del bando del malEva: Del bando del mal');
  });

  it('ofrece la narración de esta partida, en audio y en texto', async () => {
    const getNarration = vi.fn(async () => ({
      game: { id: 'avalon', name: 'Avalon' },
      language: 'es-ES',
      steps: [
        { phraseId: 'todos-cerrad-ojos', variants: [{ file: 'a', text: 'Todos, cerrad los ojos.' }], pauseAfterMs: 0 },
      ],
    }));
    const { push } = openRoom(memorySeats(), { getNarration });
    push(avalonRoom());

    const narration = await screen.findByRole('region', { name: 'Narración' });
    expect(within(narration).getByRole('button', { name: 'Narrar introducción' })).toHaveAccessibleDescription(
      'Reproduce en este dispositivo la fase de ojos cerrados de esta partida. Basta con un dispositivo en la mesa.',
    );
    // Solo los personajes elegidos al prepararla: ni los leales ni los esbirros genéricos.
    expect(getNarration).toHaveBeenCalledWith(
      { gameId: 'avalon', playerCount: 5, specialRoles: ['merlin', 'assassin'] },
      'es-ES',
    );
    const text = within(narration).getByRole('region', { name: 'Texto de la narración' });
    expect(await within(text).findByRole('listitem')).toHaveTextContent('Todos, cerrad los ojos.');
  });

  it('informa si la sala no existe', async () => {
    const { watchers } = openRoom();
    act(() => watchers[0]?.onNotFound());
    expect(screen.getByRole('heading', { level: 1, name: 'Sala no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Crear una partida nueva' })).toHaveAttribute('href', '/');
  });

  it('no tiene violaciones de accesibilidad, ni esperando ni con el rol abierto', async () => {
    const user = userEvent.setup();
    const seats = memorySeats({ 'sala-1': { playerId: 'id-Ana', name: 'Ana', token: 'secreto' } });
    const { container, push } = openRoom(seats, { revealRole: vi.fn(async () => merlinReveal) });

    push(avalonRoom({ players: players('Bea') }));
    await expectNoAxeViolations(container);

    push(avalonRoom({ status: 'roles-assigned', players: players('Ana', 'Bea', 'Carlos', 'Dani', 'Eva') }));
    await user.click(screen.getByRole('button', { name: 'Ver mi rol' }));
    await screen.findByText('Merlín', { ignore: SOLO_VISUAL });
    await expectNoAxeViolations(container);
  });
});
