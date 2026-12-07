import type { Request, Response } from 'express';
import type { RoomService } from '../model/room/RoomService.js';
import { renderRoom } from '../view/RoomView.js';
import { readBearerToken, readHand, readOptionalString, readStringList } from './requestReaders.js';

type RoomRequest = Request<{ roomId: string }>;

/** La Última Oportunidad del Bien: señalar, y los poderes del Duque y del Archiduque. */
export class LastChanceController {
  constructor(private readonly rooms: RoomService) {}

  start = async (request: RoomRequest, response: Response): Promise<void> => {
    const room = await this.rooms.startLastChance(request.params.roomId, readBearerToken(request));
    response.status(201).json(renderRoom(room));
  };

  accuse = async (request: RoomRequest, response: Response): Promise<void> => {
    const room = await this.rooms.accuse(
      request.params.roomId,
      readBearerToken(request),
      readStringList(request.body, 'targetIds'),
    );
    response.json(renderRoom(room));
  };

  duke = async (request: RoomRequest, response: Response): Promise<void> => {
    const room = await this.rooms.lowerHand(
      request.params.roomId,
      readBearerToken(request),
      readHand(request.body, 'hand'),
    );
    response.json(renderRoom(room));
  };

  archduke = async (request: RoomRequest, response: Response): Promise<void> => {
    const room = await this.rooms.redirectHand(
      request.params.roomId,
      readBearerToken(request),
      readHand(request.body, 'hand'),
      readOptionalString(request.body, 'newTargetId'),
    );
    response.json(renderRoom(room));
  };
}
