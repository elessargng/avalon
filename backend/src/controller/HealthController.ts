import type { Request, Response } from 'express';
import { renderHealth } from '../view/HealthView.js';

export class HealthController {
  show = (_request: Request, response: Response): void => {
    response.json(renderHealth());
  };
}
