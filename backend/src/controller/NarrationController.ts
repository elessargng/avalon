import type { Request, Response } from 'express';
import type { NarrationService } from '../model/narration/NarrationService.js';
import { renderNarration } from '../view/NarrationView.js';
import { readIntegerParam, readListParam, readString } from './requestReaders.js';

/** La narración de la fase de ojos cerrados para una configuración, sin necesidad de sala. */
export class NarrationController {
  constructor(private readonly narrations: NarrationService) {}

  show = (request: Request, response: Response): void => {
    const narration = this.narrations.compose({
      gameId: readString(request.query, 'gameId'),
      playerCount: readIntegerParam(request.query, 'playerCount'),
      specialRoles: readListParam(request.query, 'specialRoles'),
    });
    response.json(renderNarration(narration));
  };
}
