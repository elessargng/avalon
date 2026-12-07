import { ApplicationError } from '../shared/ApplicationError.js';

export class RoomNotFoundError extends ApplicationError {
  readonly code = 'ROOM_NOT_FOUND';

  constructor() {
    super('No existe ninguna sala con ese enlace.');
  }
}

export class RoomFullError extends ApplicationError {
  readonly code = 'ROOM_FULL';

  constructor() {
    super('La sala ya está completa.');
  }
}

export class InvalidPlayerNameError extends ApplicationError {
  readonly code = 'INVALID_PLAYER_NAME';
}

export class DuplicatePlayerNameError extends ApplicationError {
  readonly code = 'DUPLICATE_PLAYER_NAME';

  constructor(name: string) {
    super(`Ya hay alguien llamado ${name} en la sala. Elige otro nombre.`);
  }
}

export class NotAPlayerError extends ApplicationError {
  readonly code = 'NOT_A_PLAYER';

  constructor() {
    super('No formas parte de esta sala.');
  }
}

export class RolesNotAssignedError extends ApplicationError {
  readonly code = 'ROLES_NOT_ASSIGNED';

  constructor() {
    super('Los roles se repartirán cuando todos los jugadores estén listos.');
  }
}

/** La acción existe, pero no en este juego o no en este momento de la partida. */
export class ActionNotAvailableError extends ApplicationError {
  readonly code = 'ACTION_NOT_AVAILABLE';
}

/** La acción está disponible, pero sus datos no son válidos (p. ej. señalarse a uno mismo). */
export class InvalidActionError extends ApplicationError {
  readonly code = 'INVALID_ACTION';
}
