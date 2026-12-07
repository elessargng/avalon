import type { Express } from 'express';
import type { ErrorController } from './controller/ErrorController.js';
import type { GameCatalogController } from './controller/GameCatalogController.js';
import type { HealthController } from './controller/HealthController.js';
import type { LastChanceController } from './controller/LastChanceController.js';
import type { LoyaltyController } from './controller/LoyaltyController.js';
import type { NarrationController } from './controller/NarrationController.js';
import type { RoomController } from './controller/RoomController.js';
import type { RoomEventsController } from './controller/RoomEventsController.js';

export interface Controllers {
  readonly health: HealthController;
  readonly catalog: GameCatalogController;
  readonly rooms: RoomController;
  readonly roomEvents: RoomEventsController;
  readonly loyalty: LoyaltyController;
  readonly lastChance: LastChanceController;
  readonly narration: NarrationController;
  readonly errors: ErrorController;
}

export function registerRoutes(app: Express, controllers: Controllers): void {
  app.get('/api/health', controllers.health.show);
  app.get('/api/games', controllers.catalog.index);
  app.get('/api/narration', controllers.narration.show);
  app.post('/api/rooms', controllers.rooms.create);
  app.get('/api/rooms/:roomId', controllers.rooms.show);
  app.post('/api/rooms/:roomId/players', controllers.rooms.join);
  app.get('/api/rooms/:roomId/role', controllers.rooms.role);
  app.get('/api/rooms/:roomId/events', controllers.roomEvents.stream);
  app.post('/api/rooms/:roomId/loyalty-reveals', controllers.loyalty.reveal);
  app.post('/api/rooms/:roomId/last-chance', controllers.lastChance.start);
  app.post('/api/rooms/:roomId/last-chance/accusations', controllers.lastChance.accuse);
  app.post('/api/rooms/:roomId/last-chance/duke', controllers.lastChance.duke);
  app.post('/api/rooms/:roomId/last-chance/archduke', controllers.lastChance.archduke);

  app.use(controllers.errors.notFound);
  app.use(controllers.errors.handle);
}
