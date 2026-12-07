import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { noShuffle, sequentialIds } from '../support/fakes.js';

const newApp = () => createApp({ ids: sequentialIds(), random: noShuffle });

async function createResistanceRoom(app: ReturnType<typeof newApp>) {
  const response = await request(app)
    .post('/api/rooms')
    .send({ gameId: 'resistance', playerCount: 5, specialRoles: [] });
  return response.body.id as string;
}

describe('API de salas', () => {
  it('GET /api/games describe los juegos y sus reglas', async () => {
    const response = await request(newApp()).get('/api/games');
    const games = response.body.games;
    expect(games.map((game: { id: string }) => game.id)).toEqual(['resistance', 'avalon', 'quest']);

    const avalonForTen = games[1].lineups.find((lineup: { playerCount: number }) => lineup.playerCount === 10);
    expect(avalonForTen.teams).toEqual({ good: 6, evil: 4 });
    expect(avalonForTen.optionalRoles).toContainEqual(expect.objectContaining({ id: 'percival', requires: 'merlin' }));
    expect(avalonForTen.defaultOptionalRoles).toEqual(['merlin', 'assassin']);

    const [questForFour, , questForSix] = games[2].lineups;
    expect(questForFour).toMatchObject({ playerCount: 4, setAside: 1, choices: [] });
    expect(questForSix.choices).toEqual([
      { roles: [expect.objectContaining({ id: 'youth' }), expect.objectContaining({ id: 'troublemaker' })], defaultRole: 'youth' },
    ]);
  });

  it('crea una sala y la devuelve con su configuración pública', async () => {
    const response = await request(newApp())
      .post('/api/rooms')
      .send({ gameId: 'avalon', playerCount: 5, specialRoles: ['merlin', 'assassin'] });

    expect(response.status).toBe(201);
    expect(response.headers.location).toBe('/api/rooms/id-1');
    expect(response.body).toMatchObject({
      id: 'id-1',
      game: { id: 'avalon', name: 'Avalon' },
      status: 'waiting-for-players',
      teams: { good: 3, evil: 2 },
      players: [],
    });
    expect(response.body.roles).toContainEqual(expect.objectContaining({ id: 'loyal-servant', count: 2 }));
  });

  it('rechaza una configuración inválida con un mensaje legible', async () => {
    const response = await request(newApp())
      .post('/api/rooms')
      .send({ gameId: 'avalon', playerCount: 5, specialRoles: ['percival'] });
    expect(response.status).toBe(422);
    expect(response.body.error).toEqual({
      code: 'INVALID_GAME_SETUP',
      message: 'Percival necesita que Merlín también esté en juego.',
    });
  });

  it('rechaza cuerpos mal formados', async () => {
    const app = newApp();
    expect((await request(app).post('/api/rooms').send({ gameId: 'avalon' })).status).toBe(400);
    expect(
      (await request(app).post('/api/rooms').set('Content-Type', 'application/json').send('{no json')).status,
    ).toBe(400);
  });

  it('los jugadores se sientan, se reparten roles y cada uno ve solo el suyo', async () => {
    const app = newApp();
    const roomId = await createResistanceRoom(app);
    const seats = [];
    for (const name of ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']) {
      const response = await request(app).post(`/api/rooms/${roomId}/players`).send({ name });
      expect(response.status).toBe(201);
      expect(response.body.room.players.at(-1).name).toBe(name);
      seats.push(response.body);
    }

    const room = await request(app).get(`/api/rooms/${roomId}`);
    expect(room.body.status).toBe('roles-assigned');
    expect(room.body.firstLeader).toEqual({ id: seats[0].player.id, name: 'Ana' });
    expect(room.body.players.map((p: { name: string }) => p.name)).toEqual(['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
    expect(JSON.stringify(room.body)).not.toContain(seats[0].token);

    const spy = await request(app).get(`/api/rooms/${roomId}/role`).set('Authorization', `Bearer ${seats[3].token}`);
    expect(spy.status).toBe(200);
    expect(spy.headers['cache-control']).toBe('no-store');
    expect(spy.body).toMatchObject({ role: { id: 'spy', side: 'evil' }, knownPlayers: [{ name: 'Eva', hint: 'Espía' }] });
  });

  it('protege los roles', async () => {
    const app = newApp();
    const roomId = await createResistanceRoom(app);
    await request(app).post(`/api/rooms/${roomId}/players`).send({ name: 'Ana' });

    expect((await request(app).get(`/api/rooms/${roomId}/role`)).status).toBe(401);
    expect((await request(app).get(`/api/rooms/${roomId}/role`).set('Authorization', 'Bearer falso')).status).toBe(403);
  });

  it('informa de los errores al unirse', async () => {
    const app = newApp();
    const roomId = await createResistanceRoom(app);
    await request(app).post(`/api/rooms/${roomId}/players`).send({ name: 'Ana' });

    const duplicate = await request(app).post(`/api/rooms/${roomId}/players`).send({ name: 'ana' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.message).toBe('Ya hay alguien llamado ana en la sala. Elige otro nombre.');
    expect((await request(app).post(`/api/rooms/${roomId}/players`).send({ name: ' ' })).status).toBe(422);
    expect((await request(app).post('/api/rooms/nope/players').send({ name: 'Bea' })).status).toBe(404);
  });

  it('emite el estado de la sala en directo por Server-Sent Events', async () => {
    const app = newApp();
    const roomId = await createResistanceRoom(app);
    const server = app.listen(0);
    const { port } = server.address() as AddressInfo;
    const controller = new AbortController();

    try {
      const response = await fetch(`http://localhost:${port}/api/rooms/${roomId}/events`, { signal: controller.signal });
      expect(response.headers.get('content-type')).toBe('text/event-stream');
      if (!response.body) throw new Error('La respuesta no tiene cuerpo');
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();

      expect((await reader.read()).value).toContain('"players":[]');
      await request(app).post(`/api/rooms/${roomId}/players`).send({ name: 'Ana' });
      expect((await reader.read()).value).toContain('"name":"Ana"');
    } finally {
      controller.abort();
      server.close();
    }
  });
});
