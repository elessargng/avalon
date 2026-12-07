import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AvalonApi } from '../src/api/AvalonApi';
import type { LastChanceInfo, RoleReveal, RoomInfo } from '../src/api/types';
import { expectNoAxeViolations } from './support/axe';
import { avalonRoom, players, questRoom, ROLES } from './support/fixtures';
import { fakeApi, memorySeats, renderApp } from './support/renderApp';

const player = (name: string) => ({ id: `id-${name}`, name });
const [ana, bea, carlos, dani, eva, fede] = ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva', 'Fede'].map(player) as [
  ReturnType<typeof player>,
  ReturnType<typeof player>,
  ReturnType<typeof player>,
  ReturnType<typeof player>,
  ReturnType<typeof player>,
  ReturnType<typeof player>,
];

const reveal = (role = ROLES.cleric, loyaltiesShown: RoleReveal['loyaltiesShown'] = []): RoleReveal => ({
  role,
  knownPlayers: [],
  loyaltiesShown,
});

function openQuest(overrides: Partial<AvalonApi> = {}) {
  const seats = memorySeats({ 'sala-1': { playerId: ana.id, name: 'Ana', token: 'secreto' } });
  const fake = fakeApi({ revealRole: vi.fn(async () => reveal()), ...overrides });
  const view = renderApp('/sala/sala-1', fake.api, seats);
  const push = (room: RoomInfo) => act(() => fake.watchers.forEach((watcher) => watcher.onRoom(room)));
  return { ...fake, ...view, push };
}

const accusing = (accusers = [bea]): LastChanceInfo => ({
  phase: 'accusing',
  accusers,
  hands: [],
  minions: [],
  winner: null,
  revealedRoles: [],
});

/** Esbirros: Dani, Eva y Fede. Ana, Bea y Carlos (el Duque) son del bien; Bea señaló a un leal. */
const dukeTurn: LastChanceInfo = {
  phase: 'duke',
  accusers: [ana, bea, carlos, dani, eva, fede],
  hands: [
    { accuser: ana, target: dani, loweredBy: null, redirectedFrom: null },
    { accuser: ana, target: eva, loweredBy: null, redirectedFrom: null },
    { accuser: bea, target: fede, loweredBy: null, redirectedFrom: null },
    { accuser: bea, target: carlos, loweredBy: null, redirectedFrom: null },
    { accuser: carlos, target: dani, loweredBy: null, redirectedFrom: null },
    { accuser: carlos, target: fede, loweredBy: null, redirectedFrom: null },
    { accuser: dani, target: ana, loweredBy: 'evil', redirectedFrom: null },
    { accuser: dani, target: bea, loweredBy: 'evil', redirectedFrom: null },
  ],
  minions: [dani, eva, fede],
  winner: null,
  revealedRoles: [],
};

describe('Mostrar la lealtad', () => {
  it('muestra la lealtad al jugador elegido y lo anuncia', async () => {
    const user = userEvent.setup();
    const showLoyalty = vi.fn(async () => questRoom({ loyaltyReveals: [{ from: ana, to: bea }] }));
    const { push } = openQuest({ showLoyalty });
    push(questRoom());

    const panel = screen.getByRole('region', { name: 'Mostrar tu lealtad' });
    await user.click(within(panel).getByRole('button', { name: 'Mostrar mi lealtad' }));
    expect(within(panel).getByRole('alert')).toHaveTextContent('Elige a quién le muestras tu lealtad.');
    expect(showLoyalty).not.toHaveBeenCalled();

    await user.selectOptions(within(panel).getByRole('combobox', { name: '¿A quién se la muestras?' }), 'Bea');
    await user.click(within(panel).getByRole('button', { name: 'Mostrar mi lealtad a Bea' }));

    expect(showLoyalty).toHaveBeenCalledWith('sala-1', 'secreto', bea.id);
    expect(await screen.findByText('Has mostrado tu lealtad a Bea.')).toBeInTheDocument();
    expect(within(panel).getByRole('list')).toHaveTextContent('Ana a Bea');
  });

  it('al recibir una lealtad, la anuncia sin decirla y la guarda en el rol secreto', async () => {
    const user = userEvent.setup();
    const revealRole = vi
      .fn()
      .mockResolvedValueOnce(reveal())
      .mockResolvedValue(reveal(ROLES.cleric, [{ name: 'Bea', loyalty: 'evil' }]));
    const { push } = openQuest({ revealRole });
    push(questRoom());
    push(questRoom({ loyaltyReveals: [{ from: bea, to: ana }] }));

    expect(await screen.findByText('Bea te ha mostrado su lealtad. La tienes en tu rol secreto.')).toBeInTheDocument();
    expect(revealRole).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole('button', { name: 'Ver mi rol' }));
    const role = screen.getByRole('region', { name: 'Tu rol secreto' });
    expect(await within(role).findByText('Lealtades que te han mostrado')).toBeVisible();
    expect(within(role).getByText('Bea').closest('li')).toHaveTextContent('Bea: Bando del mal');
  });

  it('no aparece en los juegos sin amuletos', () => {
    const { push } = openQuest();
    push(avalonRoom({ status: 'roles-assigned', players: players('Ana', 'Bea', 'Carlos', 'Dani', 'Eva') }));
    expect(screen.queryByRole('region', { name: 'Mostrar tu lealtad' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Última Oportunidad del Bien' })).not.toBeInTheDocument();
  });
});

describe('Última Oportunidad del Bien', () => {
  it('pide confirmación antes de empezar', async () => {
    const user = userEvent.setup();
    const startLastChance = vi.fn(async () => questRoom({ lastChance: accusing([]) }));
    const { push } = openQuest({ startLastChance });
    push(questRoom());

    await user.click(screen.getByRole('button', { name: 'Empezar la Última Oportunidad del Bien' }));
    const confirm = screen.getByRole('button', { name: 'Sí, empezar' });
    await vi.waitFor(() => expect(confirm).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(startLastChance).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Empezar la Última Oportunidad del Bien' }));
    await user.click(screen.getByRole('button', { name: 'Sí, empezar' }));
    expect(startLastChance).toHaveBeenCalledWith('sala-1', 'secreto');
    expect(await screen.findByText('Empieza la Última Oportunidad del Bien. Señala a dos jugadores.')).toBeInTheDocument();
  });

  it('cada jugador señala exactamente a dos', async () => {
    const user = userEvent.setup();
    const accuse = vi.fn(async () => questRoom({ lastChance: accusing([ana, bea]) }));
    const { push } = openQuest({ accuse });
    push(questRoom({ lastChance: accusing() }));

    expect(screen.getByText('Han señalado 1 de 6. Faltan 5.')).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Señala a dos jugadores' });
    expect(within(group).queryByRole('checkbox', { name: 'Ana' })).not.toBeInTheDocument();

    await user.click(within(group).getByRole('checkbox', { name: 'Dani' }));
    await user.click(screen.getByRole('button', { name: 'Señalar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Elige exactamente a dos jugadores. Ahora tienes 1.');

    await user.click(within(group).getByRole('checkbox', { name: 'Eva' }));
    await user.click(screen.getByRole('button', { name: 'Señalar' }));
    expect(accuse).toHaveBeenCalledWith('sala-1', 'secreto', [dani.id, eva.id]);
    expect(await screen.findByText('Has señalado. Faltan 4.')).toBeInTheDocument();
    expect(screen.getByText(/Señalas a Dani y Eva/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cambiar a quién señalo' })).toBeInTheDocument();
  });

  it('al señalar todos, anuncia las manos; el Duque elige cuál bajar', async () => {
    const user = userEvent.setup();
    const lowerHand = vi.fn(async () => questRoom({ lastChance: { ...dukeTurn, phase: 'finished' } }));
    const { push } = openQuest({ revealRole: vi.fn(async () => reveal(ROLES.duke)), lowerHand });
    push(questRoom({ lastChance: accusing([ana, bea, carlos, dani, eva]) }));
    push(questRoom({ lastChance: dukeTurn }));

    expect(
      await screen.findByText(
        'Han señalado todos. Bajan las manos los Esbirros de Mordred: Dani, Eva y Fede. ' +
          'Ana señala a Dani y a Eva. Bea señala a Fede y a Carlos. Carlos señala a Dani y a Fede. ' +
          'Turno del Duque: puede bajar una mano.',
      ),
    ).toBeInTheDocument();
    const panel = screen.getByRole('region', { name: 'Última Oportunidad del Bien' });
    expect(within(panel).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Ana señala a Dani y a Eva.',
      'Bea señala a Fede y a Carlos.',
      'Carlos señala a Dani y a Fede.',
    ]);

    const group = await screen.findByRole('group', { name: 'Eres el Duque: ¿qué mano bajas?' });
    await user.click(screen.getByRole('button', { name: 'Bajar la mano elegida' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Elige qué mano bajas, o pulsa «No bajar ninguna».');

    await user.click(within(group).getByRole('radio', { name: 'Mano de Bea que señala a Carlos' }));
    await user.click(screen.getByRole('button', { name: 'Bajar la mano elegida' }));
    expect(lowerHand).toHaveBeenCalledWith('sala-1', 'secreto', { accuserId: bea.id, targetId: carlos.id });
  });

  it('quien no es el Duque espera su turno', async () => {
    const { push } = openQuest();
    push(questRoom({ lastChance: dukeTurn }));
    expect(await screen.findByText('Esperando al Duque: puede bajar una mano.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Eres el Duque/ })).not.toBeInTheDocument();
  });

  it('al terminar, anuncia el resultado y descubre los personajes', async () => {
    const { push } = openQuest();
    push(questRoom({ lastChance: dukeTurn }));
    const finished: LastChanceInfo = {
      ...dukeTurn,
      phase: 'finished',
      hands: dukeTurn.hands.map((hand) =>
        hand.accuser.id === bea.id && hand.target.id === carlos.id ? { ...hand, loweredBy: 'duke' } : hand,
      ),
      winner: 'good',
      revealedRoles: [
        { player: ana, role: ROLES.cleric },
        { player: dani, role: ROLES.hunter },
      ],
    };
    push(questRoom({ lastChance: finished }));

    expect(
      await screen.findByText('El Duque baja la mano de Bea que señalaba a Carlos. Gana el Bien.'),
    ).toBeInTheDocument();
    const panel = screen.getByRole('region', { name: 'Última Oportunidad del Bien' });
    expect(within(panel).getAllByRole('listitem')[1]).toHaveTextContent(
      'Bea señala a Fede y a Carlos (mano bajada por el Duque).',
    );
    expect(screen.getByText('Gana el Bien')).toBeInTheDocument();
    expect(screen.getByText('Dani', { selector: '.role-list__item strong' }).closest('li')).toHaveTextContent(
      'Dani: Cazadora Tuerta (Bando del mal)',
    );
  });

  it('no tiene violaciones de accesibilidad en ninguna fase', async () => {
    const { container, push } = openQuest({ revealRole: vi.fn(async () => reveal(ROLES.duke)) });
    push(questRoom({ loyaltyReveals: [{ from: bea, to: carlos }] }));
    await expectNoAxeViolations(container);

    push(questRoom({ lastChance: accusing() }));
    await expectNoAxeViolations(container);

    push(questRoom({ lastChance: dukeTurn }));
    await screen.findByRole('group', { name: /Eres el Duque/ });
    await expectNoAxeViolations(container);

    push(questRoom({ lastChance: { ...dukeTurn, phase: 'finished', winner: 'evil', revealedRoles: [{ player: ana, role: ROLES.cleric }] } }));
    await expectNoAxeViolations(container);
  });
});
