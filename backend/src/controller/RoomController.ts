import type { Request, Response } from 'express';
import type { RoomService } from '../model/room/RoomService.js';
import { renderPlayerSeat } from '../view/PlayerSeatView.js';
import { renderRoleReveal } from '../view/RoleRevealView.js';
import { renderRoom } from '../view/RoomView.js';
import { readBearerToken, readNumber, readString, readStringList } from './requestReaders.js';

type RoomRequest = Request<{ roomId: string }>;

export class RoomController {
  constructor(private readonly rooms: RoomService) {}

  create = async (request: Request, response: Response): Promise<void> => {
    const room = await this.rooms.create({
      gameId: readString(request.body, 'gameId'),
      playerCount: readNumber(request.body, 'playerCount'),
      specialRoles: readStringList(request.body, 'specialRoles'),
    });
    response.status(201).location(`/api/rooms/${room.id}`).json(renderRoom(room));
  };

  show = async (request: RoomRequest, response: Response): Promise<void> => {
    response.json(renderRoom(await this.rooms.find(request.params.roomId)));
  };

  join = async (request: RoomRequest, response: Response): Promise<void> => {
    const joined = await this.rooms.join(request.params.roomId, readString(request.body, 'name'));
    response.status(201).json(renderPlayerSeat(joined));
  };

  role = async (request: RoomRequest, response: Response): Promise<void> => {
    const reveal = await this.rooms.revealRole(request.params.roomId, readBearerToken(request));
    response.set('Cache-Control', 'no-store').json(renderRoleReveal(reveal));
  };
}
