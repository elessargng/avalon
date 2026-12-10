import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/AvalonApi';
import { expectNoAxeViolations } from './support/axe';
import { avalonRoom } from './support/fixtures';
import { fakeApi, renderApp } from './support/renderApp';

describe('Página de nueva partida', () => {
  it('pregunta el juego y el número de jugadores', async () => {
    renderApp('/', fakeApi().api);

    expect(screen.getByRole('heading', { level: 1, name: 'Nueva partida' })).toBeInTheDocument();
    const games = await screen.findByRole('group', { name: 'Juego' });
    expect(within(games).getByRole('radio', { name: 'La Resistencia' })).toBeChecked();
    expect(within(games).getByRole('radio', { name: 'Avalon' })).toHaveAccessibleDescription('Elige los personajes especiales.');
    expect(screen.getByRole('combobox', { name: 'Número de jugadores' })).toHaveAccessibleDescription(
      '3 del bando del bien y 2 del bando del mal.',
    );
    expect(screen.queryByRole('group', { name: 'Personajes especiales' })).not.toBeInTheDocument();
  });

  it('en Avalon permite elegir personajes, agrupados por bando, y resume la partida', async () => {
    const user = userEvent.setup();
    renderApp('/', fakeApi().api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    const good = screen.getByRole('group', { name: 'Bando del bien' });
    expect(within(good).getByRole('checkbox', { name: 'Merlín' })).toBeChecked();
    expect(within(good).getByRole('checkbox', { name: 'Percival' })).toHaveAccessibleDescription(
      'Descripción de Percival. Requiere a Merlín.',
    );
    expect(within(screen.getByRole('group', { name: 'Bando del mal' })).getByRole('checkbox', { name: 'Asesino' })).toBeChecked();

    await user.click(within(good).getByRole('checkbox', { name: 'Percival' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Número de jugadores' }), '7 jugadores');

    const summary = screen.getByRole('region', { name: 'Resumen' });
    expect(summary).toHaveTextContent('Bando del bien (4 jugadores): Merlín, Percival y 2 Leales servidores de Arturo.');
    expect(summary).toHaveTextContent('Bando del mal (3 jugadores): Asesino y 2 Esbirros de Mordred.');
  });

  it('en Quest muestra los personajes incluidos, la carta apartada y la elección entre Mozo y Alborotador', async () => {
    const user = userEvent.setup();
    const { api } = fakeApi({ createRoom: vi.fn(async () => avalonRoom()) });
    renderApp('/', api);

    await user.click(await screen.findByRole('radio', { name: 'Quest' }));
    expect(screen.getByRole('combobox', { name: 'Número de jugadores' })).toHaveValue('5');
    const included = screen.getByRole('region', { name: 'Personajes incluidos' });
    expect(within(included).getAllByRole('listitem').map((item) => item.querySelector('strong')?.textContent)).toEqual([
      'Clérigo',
      'Morgana',
      'Cazadora Tuerta',
      'Mozo',
    ]);
    expect(screen.getByRole('region', { name: 'Resumen' })).toHaveTextContent(
      'Bando del bien (2 jugadores): Clérigo, Mozo y Leal servidor de Arturo. Una de estas cartas se aparta boca abajo sin que nadie la vea.',
    );
    expect(screen.queryByRole('group', { name: /Elige/ })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Número de jugadores' }), '6 jugadores');
    const choice = screen.getByRole('group', { name: 'Elige: Mozo o Alborotador' });
    expect(within(choice).getByRole('radio', { name: 'Mozo' })).toBeChecked();
    await user.click(within(choice).getByRole('radio', { name: 'Alborotador' }));
    await user.click(screen.getByRole('button', { name: 'Preparación de partida' }));

    expect(api.createRoom).toHaveBeenCalledWith({ gameId: 'quest', playerCount: 6, specialRoles: ['troublemaker'] });
  });

  it('crea la partida y lleva a la sala', async () => {
    const user = userEvent.setup();
    const room = avalonRoom();
    const { api, watchers } = fakeApi({ createRoom: vi.fn(async () => room) });
    renderApp('/', api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    await user.click(screen.getByRole('button', { name: 'Preparación de partida' }));

    expect(api.createRoom).toHaveBeenCalledWith({ gameId: 'avalon', playerCount: 5, specialRoles: ['merlin', 'assassin'] });
    act(() => watchers[0]?.onRoom(room));
    const heading = await screen.findByRole('heading', { level: 1, name: 'Sala de Avalon' });
    expect(heading).toHaveFocus();
  });

  it('muestra el motivo si el servidor rechaza la configuración', async () => {
    const user = userEvent.setup();
    const createRoom = vi.fn(async () => {
      throw new ApiError(422, 'INVALID_GAME_SETUP', 'Percival necesita que Merlín también esté en juego.');
    });
    renderApp('/', fakeApi({ createRoom }).api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    await user.click(screen.getByRole('button', { name: 'Preparación de partida' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Percival necesita que Merlín también esté en juego.');
  });

  it('no tiene violaciones de accesibilidad', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/', fakeApi().api);
    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole('radio', { name: 'Quest' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Número de jugadores' }), '6 jugadores');
    await expectNoAxeViolations(container);
  });
});
