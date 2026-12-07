import type { RandomSource } from '../shared/RandomSource.js';
import { findGame } from './catalog/games.js';
import { playerCountsOf, type GameDefinition, type Lineup } from './GameDefinition.js';
import { InvalidGameSetupError } from './InvalidGameSetupError.js';
import { isRoleId, roleById, type RoleId } from './Role.js';
import { SIDES, type Side } from './Side.js';
import type { Teams } from './Teams.js';

export interface GameSetupInput {
  readonly gameId: string;
  readonly playerCount: number;
  /** Personajes elegidos: los opcionales y uno de cada grupo de elección. */
  readonly specialRoles: readonly string[];
}

export interface Deal {
  /** Un rol por jugador, en el orden en que están sentados. */
  readonly hands: readonly RoleId[];
  /** Cartas apartadas boca abajo que nadie ve. */
  readonly setAside: readonly RoleId[];
}

const SIDE_NAMES: Readonly<Record<Side, string>> = { good: 'del bien', evil: 'del mal' };
const disjunction = new Intl.ListFormat('es', { type: 'disjunction' });

/** Configuración validada de una partida: juego, número de jugadores y personajes elegidos. */
export class GameSetup {
  private constructor(
    readonly game: GameDefinition,
    readonly playerCount: number,
    readonly lineup: Lineup,
    readonly chosenRoles: readonly RoleId[],
  ) {}

  static create(input: GameSetupInput): GameSetup {
    const game = findGame(input.gameId);
    if (!game) {
      throw new InvalidGameSetupError('Ese juego no existe.');
    }
    const lineup = lineupFor(game, input.playerCount);
    const chosenRoles = validChosenRoles(game, lineup, input.specialRoles);
    const setup = new GameSetup(game, input.playerCount, lineup, chosenRoles);
    setup.assertRequirementsMet();
    setup.assertRolesFitTeams();
    return setup;
  }

  /** Jugadores de cada bando: las cartas apartadas no las recibe nadie. */
  get teams(): Teams {
    return { good: this.lineup.cards.good - this.lineup.setAsideGood, evil: this.lineup.cards.evil };
  }

  /** Todas las cartas de personaje de la partida, sin barajar. */
  roleDeck(): RoleId[] {
    return SIDES.flatMap((side) => {
      const named = this.namedRolesOf(side);
      const fill = Array.from({ length: this.lineup.cards[side] - named.length }, () => this.game.baseRoles[side]);
      return [...named, ...fill];
    });
  }

  deal(random: RandomSource): Deal {
    const deck = this.roleDeck();
    const good = random.shuffle(deck.filter((id) => roleById(id).side === 'good'));
    const evil = deck.filter((id) => roleById(id).side === 'evil');
    const setAside = good.slice(0, this.lineup.setAsideGood);
    return { hands: random.shuffle([...good.slice(setAside.length), ...evil]), setAside };
  }

  private namedRolesOf(side: Side): RoleId[] {
    return [...this.lineup.fixedRoles, ...this.chosenRoles].filter((id) => roleById(id).side === side);
  }

  private assertRequirementsMet(): void {
    for (const role of this.chosenRoles) {
      const required = this.game.roleRequirements.get(role);
      if (required && !this.chosenRoles.includes(required)) {
        throw new InvalidGameSetupError(
          `${roleById(role).name} necesita que ${roleById(required).name} también esté en juego.`,
        );
      }
    }
  }

  private assertRolesFitTeams(): void {
    for (const side of SIDES) {
      const count = this.namedRolesOf(side).length;
      if (count > this.lineup.cards[side]) {
        throw new InvalidGameSetupError(
          `Has elegido ${count} personajes ${SIDE_NAMES[side]}, pero con este número de jugadores ese bando solo tiene ${this.lineup.cards[side]} plazas.`,
        );
      }
    }
  }
}

function lineupFor(game: GameDefinition, playerCount: number): Lineup {
  const lineup = game.lineups.get(playerCount);
  if (!lineup) {
    const counts = playerCountsOf(game);
    throw new InvalidGameSetupError(`${game.name} se juega con entre ${counts[0]} y ${counts.at(-1)} jugadores.`);
  }
  return lineup;
}

function validChosenRoles(game: GameDefinition, lineup: Lineup, requested: readonly string[]): RoleId[] {
  if (new Set(requested).size !== requested.length) {
    throw new InvalidGameSetupError('Cada personaje especial solo puede elegirse una vez.');
  }
  const selectable = [...lineup.optionalRoles, ...lineup.choices.flatMap((choice) => choice.roles)];
  const chosen = requested.map((id) => {
    if (!isRoleId(id) || !selectable.includes(id)) {
      throw new InvalidGameSetupError(`${game.name} no admite el personaje «${id}» con este número de jugadores.`);
    }
    return id;
  });
  for (const choice of lineup.choices) {
    if (choice.roles.filter((id) => chosen.includes(id)).length !== 1) {
      const names = disjunction.format(choice.roles.map((id) => roleById(id).name));
      throw new InvalidGameSetupError(`Tienes que elegir uno de estos personajes: ${names}.`);
    }
  }
  return chosen;
}
