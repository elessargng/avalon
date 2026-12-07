import type { Request, Response } from 'express';
import { DEFAULT_NARRATION_LANGUAGE } from '../model/narration/NarrationLanguage.js';
import type { NarrationService } from '../model/narration/NarrationService.js';
import { renderNarration } from '../view/NarrationView.js';
import { readIntegerParam, readListParam, readOptionalString, readString } from './requestReaders.js';

/** La narración de la fase de ojos cerrados para una configuración, sin necesidad de sala. */
export class NarrationController {
  constructor(private readonly narrations: NarrationService) {}

  show = (request: Request, response: Response): void => {
    const narration = this.narrations.compose(
      {
        gameId: readString(request.query, 'gameId'),
        playerCount: readIntegerParam(request.query, 'playerCount'),
        specialRoles: readListParam(request.query, 'specialRoles'),
      },
      readOptionalString(request.query, 'language') ?? DEFAULT_NARRATION_LANGUAGE,
    );
    response.json(renderNarration(narration));
  };
}
