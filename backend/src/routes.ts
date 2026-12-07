import type { Express } from 'express';
import type { ErrorController } from './controller/ErrorController.js';
import type { GameCatalogController } from './controller/GameCatalogController.js';
import type { HealthController } from './controller/HealthController.js';
import type { RoomController } from './controller/RoomController.js';
import type { RoomEventsController } from './controller/RoomEventsController.js';

export interface Controllers {
  readonly health: HealthController;
  readonly catalog: GameCatalogController;
  readonly rooms: RoomController;
  readonly roomEvents: RoomEventsController;
  readonly errors: ErrorController;
}

export function registerRoutes(app: Express, controllers: Controllers): void {
  app.get('/api/health', controllers.health.show);
  app.get('/api/games', controllers.catalog.index);
  app.post('/api/rooms', controllers.rooms.create);
  app.get('/api/rooms/:roomId', controllers.rooms.show);
  app.post('/api/rooms/:roomId/players', controllers.rooms.join);
  app.get('/api/rooms/:roomId/role', controllers.rooms.role);
  app.get('/api/rooms/:roomId/events', controllers.roomEvents.stream);

  app.use(controllers.errors.notFound);
  app.use(controllers.errors.handle);
}
