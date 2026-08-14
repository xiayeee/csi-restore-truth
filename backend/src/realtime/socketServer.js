function registerSocketServer(io, roomService) {
  const broadcast = (roomCode) => {
    const room = roomService.requireRoom(roomCode);
    room.players.forEach((player) => io.to(`${roomCode}:${player.id}`).emit('room:snapshot', roomService.publicView(room, player.id)));
  };
  const guarded = (socket, handler) => async (payload = {}, reply = () => {}) => {
    try {
      const result = await handler(payload);
      reply({ ok: true, result });
    } catch (error) {
      reply({ ok: false, error: { code: error.code || 'BAD_REQUEST', message: error.message || '操作失败' } });
    }
  };

  io.on('connection', (socket) => {
    socket.on('room:subscribe', guarded(socket, ({ roomCode, playerId, token }) => {
      const room = roomService.requireRoom(roomCode);
      const player = roomService.requirePlayer(room, playerId);
      if (player.token !== token) throw Object.assign(new Error('玩家凭证无效'), { code: 'INVALID_TOKEN' });
      socket.data.roomCode = roomCode;
      socket.data.playerId = playerId;
      socket.join(String(roomCode));
      socket.join(`${roomCode}:${playerId}`);
      player.online = true;
      broadcast(roomCode);
      return roomService.publicView(room, playerId);
    }));

    const action = (eventName, method) => socket.on(eventName, guarded(socket, (payload) => {
      const roomCode = socket.data.roomCode;
      const playerId = socket.data.playerId;
      if (!roomCode || !playerId) throw Object.assign(new Error('尚未订阅房间'), { code: 'NOT_SUBSCRIBED' });
      method(roomCode, playerId, payload || {});
      broadcast(roomCode);
    }));

    action('game:start', (roomCode, playerId) => roomService.startGame(roomCode, playerId));
    action('game:end', (roomCode, playerId) => roomService.endGame(roomCode, playerId));
    action('identity:viewed', (roomCode, playerId) => roomService.markIdentityViewed(roomCode, playerId));
    action('room:leave', (roomCode, playerId) => roomService.leaveRoom(roomCode, playerId));
    socket.on('room:refresh', guarded(socket, () => {
      const roomCode = socket.data.roomCode;
      const playerId = socket.data.playerId;
      if (!roomCode || !playerId) throw Object.assign(new Error('尚未订阅房间'), { code: 'NOT_SUBSCRIBED' });
      const room = roomService.requireRoom(roomCode);
      socket.emit('room:snapshot', roomService.publicView(room, playerId));
      return roomService.publicView(room, playerId);
    }));
    socket.on('room:dissolve', guarded(socket, () => {
      const roomCode = socket.data.roomCode;
      const playerId = socket.data.playerId;
      roomService.dissolveRoom(roomCode, playerId);
      io.to(String(roomCode)).emit('room:closed', { message: '房主已解散房间' });
      io.in(String(roomCode)).socketsLeave(String(roomCode));
    }));

    socket.on('disconnect', () => {
      if (!socket.data.roomCode || !socket.data.playerId) return;
      try {
        const room = roomService.requireRoom(socket.data.roomCode);
        const player = roomService.requirePlayer(room, socket.data.playerId);
        player.online = false;
        broadcast(room.code);
      } catch { /* Room may already be gone. */ }
    });
  });
  return { broadcast };
}

module.exports = { registerSocketServer };
