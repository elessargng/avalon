import type { Request, Response } from 'express';
import type { GameCatalog } from '../model/game/GameCatalog.js';
import { renderGameCatalog } from '../view/GameCatalogView.js';

export class GameCatalogController {
  constructor(private readonly catalog: GameCatalog) {}

  index = (_request: Request, response: Response): void => {
    response.json(renderGameCatalog(this.catalog.list()));
  };
}
