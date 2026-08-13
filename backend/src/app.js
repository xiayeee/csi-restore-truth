const path = require('node:path');
const express = require('express');
const cors = require('cors');

function createApp({ roomService, serveFrontend = false, onRoomChanged = () => {} }) {
  const app = express();
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((item) => item.trim()).filter(Boolean);
  app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/health', (_request, response) => response.json({ ok: true, rooms: roomService.rooms.size }));
  app.post('/api/rooms', (request, response, next) => {
    try {
      const { room, player } = roomService.createRoom(request.body.nickname);
      onRoomChanged(room.code);
      response.status(201).json({ roomCode: room.code, playerId: player.id, token: player.token });
    } catch (error) { next(error); }
  });
  app.post('/api/rooms/:roomCode/join', (request, response, next) => {
    try {
      const { room, player } = roomService.joinRoom(request.params.roomCode, request.body.nickname, request.body.token);
      onRoomChanged(room.code);
      response.json({ roomCode: room.code, playerId: player.id, token: player.token });
    } catch (error) { next(error); }
  });
  if (serveFrontend) {
    const frontend = path.resolve(__dirname, '../../frontend');
    app.use(express.static(frontend));
    app.use((_request, response) => response.sendFile(path.join(frontend, 'index.html')));
  }
  app.use((error, _request, response, _next) => {
    response.status(400).json({ code: error.code || 'BAD_REQUEST', message: error.message || '请求失败' });
  });
  return app;
}

module.exports = { createApp };
