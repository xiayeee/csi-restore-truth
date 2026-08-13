const http = require('node:http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const { RoomService } = require('./rooms/roomService');
const { registerSocketServer } = require('./realtime/socketServer');

function createServer(options = {}) {
  const roomService = options.roomService || new RoomService();
  let broadcast = () => {};
  const app = createApp({
    roomService,
    serveFrontend: options.serveFrontend ?? process.env.SERVE_FRONTEND === 'true',
    onRoomChanged: (roomCode) => broadcast(roomCode),
  });
  const server = http.createServer(app);
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((item) => item.trim()).filter(Boolean);
  const io = new Server(server, { cors: { origin: allowedOrigins.length ? allowedOrigins : true } });
  ({ broadcast } = registerSocketServer(io, roomService));
  return { app, server, io, roomService };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const instance = createServer();
  instance.server.listen(port, '0.0.0.0', () => console.log(`CSI service: http://localhost:${port}`));
  const shutdown = () => instance.server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { createServer };
