import { ApplicationError } from '../shared/ApplicationError.js';

export class InvalidGameSetupError extends ApplicationError {
  readonly code = 'INVALID_GAME_SETUP';
}
