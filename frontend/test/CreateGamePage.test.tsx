import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/AvalonApi';
import { expectNoAxeViolations } from './support/axe';
import type { GameInfo } from '../src/api/types';
import { avalonRoom, GAMES } from './support/fixtures';
import { fakeApi, renderApp } from './support/renderApp';

/** Pasa al paso indicado con su botón de la fila de pasos. */
async function goToStep(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(within(screen.getByRole('list', { name: 'Pasos' })).getByRole('button', { name }));
}

/** Recorre todos los pasos con «Siguiente», como haría quien prepara la partida. */
async function walkAllSteps(user: ReturnType<typeof userEvent.setup>) {
  let next = screen.queryByRole('button', { name: /^Siguiente/ });
  while (next) {
    await user.click(next);
    next = screen.queryByRole('button', { name: /^Siguiente/ });
  }
}

describe('Página de nueva partida', () => {
  it('va paso a paso: juego, jugadores y resumen', async () => {
    const user = userEvent.setup();
    renderApp('/', fakeApi().api);

    expect(screen.getByRole('heading', { level: 1, name: 'Nueva partida' })).toBeInTheDocument();
    const games = await screen.findByRole('group', { name: 'Juego' });
    expect(within(games).getByRole('radio', { name: 'La Resistencia' })).toBeChecked();
    expect(within(games).getByRole('radio', { name: 'Avalon' })).toHaveAccessibleDescription(
      'Elige los personajes especiales.',
    );
    const steps = screen.getByRole('list', { name: 'Pasos' });
    expect(within(steps).getByRole('button', { name: 'Juego' })).toHaveAttribute('aria-current', 'step');
    // La Resistencia no tiene personajes especiales: se salta ese paso.
    expect(
      within(steps)
        .getAllByRole('button')
        .map((step) => step.textContent),
    ).toEqual(['IJuego', 'IIJugadores', 'IIIResumen']);

    await user.click(screen.getByRole('button', { name: 'Siguiente: Jugadores' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Número de jugadores' })).toHaveFocus();
    expect(within(steps).getByRole('button', { name: 'Jugadores' })).toHaveAttribute('aria-current', 'step');
    expect(within(steps).getByRole('button', { name: 'Juego' })).not.toHaveAttribute('aria-current');
    const seats = screen.getByRole('group', { name: 'Número de jugadores' });
    expect(seats).toHaveAccessibleDescription('3 del bando del bien y 2 del bando del mal.');
    expect(within(seats).getByRole('radio', { name: '5 jugadores' })).toBeChecked();
    expect(screen.queryByRole('group', { name: 'Juego' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Siguiente: Resumen' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Resumen' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Número de jugadores' })).toHaveFocus();
  });

  it('al cargar no mueve el foco al paso: solo al navegar', async () => {
    renderApp('/', fakeApi().api);
    const title = await screen.findByRole('heading', { level: 2, name: 'Juego' });
    expect(title).not.toHaveFocus();
  });

  it('la barra resume la partida en todos los pasos', async () => {
    const user = userEvent.setup();
    renderApp('/', fakeApi().api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    expect(screen.getByText('Avalon · 5 jugadores · 3 del bien y 2 del mal')).toBeInTheDocument();
    await goToStep(user, 'Jugadores');
    await user.click(screen.getByRole('radio', { name: '7 jugadores' }));
    expect(screen.getByText('Avalon · 7 jugadores · 4 del bien y 3 del mal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preparación de partida' })).toBeInTheDocument();
  });

  it('en Avalon permite elegir personajes, agrupados por bando, y resume la partida', async () => {
    const user = userEvent.setup();
    renderApp('/', fakeApi().api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    await goToStep(user, 'Personajes');
    expect(screen.getByRole('heading', { level: 2, name: 'Personajes' })).toHaveFocus();
    const good = screen.getByRole('group', { name: 'Bando del bien' });
    expect(within(good).getByRole('checkbox', { name: 'Merlín' })).toBeChecked();
    expect(within(good).getByRole('checkbox', { name: 'Percival' })).toHaveAccessibleDescription(
      'Descripción de Percival. Requiere a Merlín.',
    );
    expect(
      within(screen.getByRole('group', { name: 'Bando del mal' })).getByRole('checkbox', { name: 'Asesino' }),
    ).toBeChecked();

    await user.click(within(good).getByRole('checkbox', { name: 'Percival' }));
    await goToStep(user, 'Jugadores');
    await user.click(screen.getByRole('radio', { name: '7 jugadores' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente: Personajes' }));
    await user.click(screen.getByRole('button', { name: 'Siguiente: Resumen' }));

    const summary = screen.getByRole('region', { name: 'Resumen' });
    expect(summary).toHaveTextContent(
      'Bando del bien (4 jugadores): Merlín, Percival y 2 Leales servidores de Arturo.',
    );
    expect(summary).toHaveTextContent('Bando del mal (3 jugadores): Asesino y 2 Esbirros de Mordred.');
  });

  it('en Quest muestra los personajes incluidos, la carta apartada y la elección entre Mozo y Alborotador', async () => {
    const user = userEvent.setup();
    const { api } = fakeApi({ createRoom: vi.fn(async () => avalonRoom()) });
    renderApp('/', api);

    await user.click(await screen.findByRole('radio', { name: 'Quest' }));
    await goToStep(user, 'Personajes');
    const included = screen.getByRole('region', { name: 'Personajes incluidos' });
    expect(
      within(included)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('strong')?.textContent),
    ).toEqual(['Clérigo', 'Morgana', 'Cazadora Tuerta', 'Mozo']);
    expect(screen.queryByRole('group', { name: /Elige/ })).not.toBeInTheDocument();
    await goToStep(user, 'Resumen');
    expect(screen.getByRole('region', { name: 'Resumen' })).toHaveTextContent(
      'Bando del bien (2 jugadores): Clérigo, Mozo y Leal servidor de Arturo. Una de estas cartas se aparta boca abajo sin que nadie la vea.',
    );

    await goToStep(user, 'Jugadores');
    expect(screen.getByRole('radio', { name: '5 jugadores' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: '6 jugadores' }));
    await goToStep(user, 'Personajes');
    const choice = screen.getByRole('group', { name: 'Elige: Mozo o Alborotador' });
    expect(within(choice).getByRole('radio', { name: 'Mozo' })).toBeChecked();
    await user.click(within(choice).getByRole('radio', { name: 'Alborotador' }));
    await user.click(screen.getByRole('button', { name: 'Preparación de partida' }));

    expect(api.createRoom).toHaveBeenCalledWith({ gameId: 'quest', playerCount: 6, specialRoles: ['troublemaker'] });
  });

  it('deja las ilustraciones y la Mesa Redonda fuera del árbol de accesibilidad', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/', fakeApi().api);
    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));

    const decorationIsHidden = () => {
      for (const drawing of container.querySelectorAll('svg')) expect(drawing).toHaveAttribute('aria-hidden', 'true');
      for (const picture of container.querySelectorAll('img')) expect(picture).toHaveAttribute('alt', '');
      expect(screen.queryAllByRole('img')).toHaveLength(0);
    };
    // Cabecera, adorno y estandartes.
    expect(container.querySelectorAll('img').length).toBeGreaterThanOrEqual(5);
    decorationIsHidden();
    // La Mesa Redonda con sus sillas.
    await goToStep(user, 'Jugadores');
    expect(container.querySelectorAll('img').length).toBeGreaterThan(5);
    decorationIsHidden();
    // Los retratos de los personajes y los del resumen.
    await goToStep(user, 'Personajes');
    decorationIsHidden();
    await goToStep(user, 'Resumen');
    decorationIsHidden();
    // El antetítulo «Capítulo IV» tampoco se lee: el título es solo «Resumen».
    expect(screen.getByRole('heading', { level: 2, name: 'Resumen' })).toBeInTheDocument();
  });

  it('no deja preparar la partida hasta tener todos los datos', async () => {
    const user = userEvent.setup();
    const { api } = fakeApi({ createRoom: vi.fn(async () => avalonRoom()) });
    renderApp('/', api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    const prepare = screen.getByRole('button', { name: 'Preparación de partida' });
    expect(prepare).toHaveAttribute('aria-disabled', 'true');
    expect(prepare).toHaveAccessibleDescription('Repasa todos los pasos hasta el resumen para preparar la partida.');
    await user.click(prepare);
    expect(api.createRoom).not.toHaveBeenCalled();

    // Llegar al resumen saltándose los personajes no basta.
    await goToStep(user, 'Resumen');
    expect(prepare).toHaveAttribute('aria-disabled', 'true');
    await goToStep(user, 'Personajes');
    expect(prepare).toHaveAttribute('aria-disabled', 'true');
    await goToStep(user, 'Jugadores');
    expect(prepare).toHaveAttribute('aria-disabled', 'false');
    expect(prepare).not.toHaveAccessibleDescription();
  });

  it('tampoco deja prepararla si sobran personajes en un bando', async () => {
    const user = userEvent.setup();
    // Un Avalon de prueba en el que el mal tiene una sola carta: Asesino y Morgana no caben.
    const avalon = GAMES.find((game) => game.id === 'avalon') as GameInfo;
    const games = [
      {
        ...avalon,
        lineups: avalon.lineups.map((entry) => ({ ...entry, teams: { ...entry.teams, evil: 1 } })),
      },
    ];
    renderApp('/', fakeApi({ listGames: vi.fn(async () => games) }).api);

    await screen.findByRole('radio', { name: 'Avalon' });
    await walkAllSteps(user);
    const prepare = screen.getByRole('button', { name: 'Preparación de partida' });
    expect(prepare).toHaveAttribute('aria-disabled', 'false');

    await goToStep(user, 'Personajes');
    await user.click(screen.getByRole('checkbox', { name: 'Morgana' }));
    expect(prepare).toHaveAttribute('aria-disabled', 'true');
    expect(prepare).toHaveAccessibleDescription('Sobran personajes en un bando: revisa los personajes.');
  });

  it('crea la partida y lleva a la sala', async () => {
    const user = userEvent.setup();
    const room = avalonRoom();
    const { api, watchers } = fakeApi({ createRoom: vi.fn(async () => room) });
    renderApp('/', api);

    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    await walkAllSteps(user);
    await user.click(screen.getByRole('button', { name: 'Preparación de partida' }));

    expect(api.createRoom).toHaveBeenCalledWith({
      gameId: 'avalon',
      playerCount: 5,
      specialRoles: ['merlin', 'assassin'],
    });
    await waitFor(() => expect(watchers).toHaveLength(1));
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
    await walkAllSteps(user);
    await user.click(screen.getByRole('button', { name: 'Preparación de partida' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Percival necesita que Merlín también esté en juego.');
  });

  it('no tiene violaciones de accesibilidad en ningún paso', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/', fakeApi().api);
    await user.click(await screen.findByRole('radio', { name: 'Avalon' }));
    await expectNoAxeViolations(container);
    for (const step of ['Jugadores', 'Personajes', 'Resumen']) {
      await goToStep(user, step);
      await expectNoAxeViolations(container);
    }
    await goToStep(user, 'Juego');
    await user.click(screen.getByRole('radio', { name: 'Quest' }));
    await goToStep(user, 'Jugadores');
    await user.click(screen.getByRole('radio', { name: '6 jugadores' }));
    await goToStep(user, 'Personajes');
    await expectNoAxeViolations(container);
  });
});
