const config = window.CSI_CONFIG || { apiBaseUrl: window.location.origin };

async function request(path, options = {}) {
  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || '请求失败');
  return data;
}

export function createNetwork(onSnapshot, onConnection, onClosed) {
  let socket;
  return {
    createRoom: (nickname) => request('/api/rooms', { method: 'POST', body: JSON.stringify({ nickname }) }),
    joinRoom: (roomCode, nickname, token) => request(`/api/rooms/${roomCode}/join`, { method: 'POST', body: JSON.stringify({ nickname, token }) }),
    connect(session) {
      socket?.disconnect();
      socket = window.io(config.apiBaseUrl);
      socket.on('connect', () => {
        onConnection('connected');
        socket.emit('room:subscribe', session, (reply) => {
          if (!reply.ok) {
            const fatalCodes = new Set(['ROOM_NOT_FOUND', 'PLAYER_NOT_FOUND', 'INVALID_TOKEN']);
            if (fatalCodes.has(reply.error.code)) onClosed(reply.error);
            else onConnection('error', reply.error.message);
          }
        });
      });
      socket.on('disconnect', () => onConnection('disconnected'));
      socket.on('connect_error', (error) => onConnection('error', error.message));
      socket.on('room:snapshot', onSnapshot);
      socket.on('room:closed', onClosed);
    },
    emit(event, payload = {}) {
      return new Promise((resolve, reject) => {
        if (!socket?.connected) return reject(new Error('尚未连接房间'));
        socket.emit(event, payload, (reply) => reply.ok ? resolve(reply.result) : reject(new Error(reply.error.message)));
      });
    },
    disconnect() {
      socket?.disconnect();
      socket = undefined;
    },
  };
}
