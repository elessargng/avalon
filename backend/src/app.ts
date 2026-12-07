import express, { type Express } from 'express';
import { fileURLToPath } from 'node:url';
import { ErrorController } from './controller/ErrorController.js';
import { GameCatalogController } from './controller/GameCatalogController.js';
import { HealthController } from './controller/HealthController.js';
import { LastChanceController } from './controller/LastChanceController.js';
import { LoyaltyController } from './controller/LoyaltyController.js';
import { NarrationController } from './controller/NarrationController.js';
import { RoomController } from './controller/RoomController.js';
import { RoomEventsController } from './controller/RoomEventsController.js';
import { GameCatalog } from './model/game/GameCatalog.js';
import { NARRATION_LANGUAGES, type NarrationLanguage } from './model/narration/NarrationLanguage.js';
import { NarrationService } from './model/narration/NarrationService.js';
import { PhraseBook } from './model/narration/PhraseBook.js';
import { InMemoryRoomRepository } from './model/room/InMemoryRoomRepository.js';
import { RoomEventBus } from './model/room/RoomEventBus.js';
import { RoomService } from './model/room/RoomService.js';
import { CryptoIdGenerator } from './model/shared/CryptoIdGenerator.js';
import { CryptoRandomSource } from './model/shared/CryptoRandomSource.js';
import type { IdGenerator } from './model/shared/IdGenerator.js';
import type { RandomSource } from './model/shared/RandomSource.js';
import { registerRoutes } from './routes.js';

export interface AppOptions {
  readonly ids: IdGenerator;
  readonly random: RandomSource;
}

const defaultOptions: AppOptions = { ids: new CryptoIdGenerator(), random: new CryptoRandomSource() };

/** Las frases de la narración viven en la raíz del repositorio; src/ y dist/ están a la misma altura. */
export const phrasesFile = (language: NarrationLanguage) =>
  fileURLToPath(new URL(`../../narracion/${language}/frases.json`, import.meta.url));

/** Monta la aplicación: crea los modelos, los entrega a sus controladores y registra las rutas. */
export function createApp({ ids, random }: AppOptions = defaultOptions): Express {
  const roomService = new RoomService(new InMemoryRoomRepository(), new RoomEventBus(), ids, random);
  const narrationService = new NarrationService(
    new Map(NARRATION_LANGUAGES.map((language) => [language, PhraseBook.fromFile(phrasesFile(language))])),
  );

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  registerRoutes(app, {
    health: new HealthController(),
    catalog: new GameCatalogController(new GameCatalog()),
    rooms: new RoomController(roomService),
    roomEvents: new RoomEventsController(roomService),
    loyalty: new LoyaltyController(roomService),
    lastChance: new LastChanceController(roomService),
    narration: new NarrationController(narrationService),
    errors: new ErrorController(),
  });
  return app;
}
