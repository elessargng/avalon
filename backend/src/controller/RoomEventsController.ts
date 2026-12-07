import type { Request, Response } from 'express';
import type { Room } from '../model/room/Room.js';
import type { RoomService } from '../model/room/RoomService.js';
import { renderRoom } from '../view/RoomView.js';

const HEARTBEAT_MS = 25_000;

/** Emite el estado público de la sala por Server-Sent Events cada vez que cambia. */
export class RoomEventsController {
  constructor(private readonly rooms: RoomService) {}

  stream = async (request: Request<{ roomId: string }>, response: Response): Promise<void> => {
    const send = (room: Room) => {
      if (!response.headersSent) {
        response.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
      }
      response.write(`event: room\ndata: ${JSON.stringify(renderRoom(room))}\n\n`);
    };
    const unsubscribe = await this.rooms.watch(request.params.roomId, send);
    const heartbeat = setInterval(() => response.write(': latido\n\n'), HEARTBEAT_MS);
    request.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  };
}
