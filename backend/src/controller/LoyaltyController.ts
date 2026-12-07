import type { Request, Response } from 'express';
import type { RoomService } from '../model/room/RoomService.js';
import { renderRoom } from '../view/RoomView.js';
import { readBearerToken, readString } from './requestReaders.js';

type RoomRequest = Request<{ roomId: string }>;

/** Sustituye a entregar la carta de lealtad cuando un amuleto investiga a un jugador. */
export class LoyaltyController {
  constructor(private readonly rooms: RoomService) {}

  reveal = async (request: RoomRequest, response: Response): Promise<void> => {
    const room = await this.rooms.showLoyalty(
      request.params.roomId,
      readBearerToken(request),
      readString(request.body, 'toPlayerId'),
    );
    response.status(201).json(renderRoom(room));
  };
}
