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
    action('role:viewed', (roomCode, playerId, payload) => roomService.markRoleViewed(roomCode, playerId, payload.viewed));
    action('answer:select', (roomCode, playerId, payload) => roomService.selectAnswer(roomCode, playerId, payload.methodId, payload.clueId));
    action('card:reveal', (roomCode, playerId, payload) => roomService.revealCard(roomCode, playerId, payload.cardId));
    action('marker:place', (roomCode, playerId, payload) => roomService.placeMarker(roomCode, playerId, payload.marker, payload.evidenceId, payload.x, payload.y));
    action('marker:recall', (roomCode, playerId) => roomService.recallMarkers(roomCode, playerId));
    action('evidence:replace', (roomCode, playerId, payload) => roomService.replaceEvidence(roomCode, playerId, payload.type, payload.currentId, payload.replacementId));
    action('event:draw', (roomCode, playerId) => roomService.drawEvent(roomCode, playerId));
    action('event:toggle', (roomCode, playerId, payload) => roomService.toggleEvent(roomCode, playerId, payload.eventId, payload.collapsed));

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
