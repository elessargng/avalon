import type { NextFunction, Request, Response } from 'express';
import { ApplicationError } from '../model/shared/ApplicationError.js';
import { renderError } from '../view/ErrorView.js';

const STATUS_BY_ERROR_CODE: Readonly<Record<string, number>> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  NOT_A_PLAYER: 403,
  ROOM_NOT_FOUND: 404,
  ROOM_FULL: 409,
  DUPLICATE_PLAYER_NAME: 409,
  ROLES_NOT_ASSIGNED: 409,
  ACTION_NOT_AVAILABLE: 409,
  INVALID_GAME_SETUP: 422,
  INVALID_PLAYER_NAME: 422,
  INVALID_ACTION: 422,
  INVALID_NARRATION_LANGUAGE: 422,
};

/** Traduce rutas desconocidas y errores en respuestas HTTP coherentes. */
export class ErrorController {
  notFound = (_request: Request, response: Response): void => {
    response.status(404).json(renderError('NOT_FOUND', 'Recurso no encontrado.'));
  };

  handle = (error: unknown, _request: Request, response: Response, _next: NextFunction): void => {
    if (error instanceof ApplicationError) {
      response.status(STATUS_BY_ERROR_CODE[error.code] ?? 500).json(renderError(error.code, error.message));
      return;
    }
    if (isMalformedBody(error)) {
      response.status(400).json(renderError('BAD_REQUEST', 'El cuerpo de la petición no es JSON válido.'));
      return;
    }
    console.error(error);
    response.status(500).json(renderError('INTERNAL_ERROR', 'Error interno del servidor.'));
  };
}

function isMalformedBody(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.parse.failed';
}
