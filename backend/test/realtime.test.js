const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { io: createClient } = require('socket.io-client');
const { createServer } = require('../src/server');

function onceSnapshot(client, predicate, timeout = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待房间快照超时')), timeout);
    const handler = (snapshot) => {
      if (!predicate(snapshot)) return;
      clearTimeout(timer);
      client.off('room:snapshot', handler);
      resolve(snapshot);
    };
    client.on('room:snapshot', handler);
  });
}

test('HTTP加入玩家会实时广播给已连接房主', async (context) => {
  const instance = createServer();
  await new Promise((resolve) => instance.server.listen(0, '127.0.0.1', resolve));
  context.after(() => new Promise((resolve) => instance.io.close(() => instance.server.close(resolve))));
  const baseUrl = `http://127.0.0.1:${instance.server.address().port}`;
  const created = await request(instance.app).post('/api/rooms').send({ nickname: '房主' }).expect(201);
  const client = createClient(baseUrl, { transports: ['websocket'] });
  context.after(() => client.close());
  await new Promise((resolve, reject) => {
    client.on('connect', resolve);
    client.on('connect_error', reject);
  });
  await new Promise((resolve, reject) => client.emit('room:subscribe', {
    roomCode: created.body.roomCode,
    playerId: created.body.playerId,
    token: created.body.token,
  }, (reply) => reply.ok ? resolve() : reject(new Error(reply.error.message))));
  const update = onceSnapshot(client, (snapshot) => snapshot.players.length === 2);
  await request(instance.app).post(`/api/rooms/${created.body.roomCode}/join`).send({ nickname: '玩家二' }).expect(200);
  const snapshot = await update;
  assert.equal(snapshot.players[1].nickname, '玩家二');
});

