const test = require('node:test');
const assert = require('node:assert/strict');
const { RoomService } = require('../src/rooms/roomService');

function createStartedRoom(count = 6) {
  const service = new RoomService();
  const created = service.createRoom('房主');
  for (let i = 2; i <= count; i += 1) service.joinRoom(created.room.code, `玩家${i}`);
  service.startGame(created.room.code, created.player.id);
  return { service, room: created.room, host: created.player };
}

test('4–5人没有帮凶，6–10人有一个帮凶', () => {
  const five = createStartedRoom(5).room.players.map((player) => player.role);
  const six = createStartedRoom(6).room.players.map((player) => player.role);
  assert.equal(five.filter((role) => role === 'accomplice').length, 0);
  assert.equal(six.filter((role) => role === 'accomplice').length, 1);
  assert.equal(six.filter((role) => role === 'witness').length, 1);
  assert.equal(six.filter((role) => role === 'killer').length, 1);
});

test('每个玩家只收到自己的身份与手牌', () => {
  const { service, room } = createStartedRoom(6);
  for (const viewer of room.players) {
    const view = service.publicView(room, viewer.id);
    const self = view.players.find((player) => player.id === viewer.id);
    assert.equal(self.role, viewer.role);
    for (const other of view.players.filter((player) => player.id !== viewer.id)) {
      assert.equal(other.role, undefined);
      assert.equal(other.hand, undefined);
    }
    if (viewer.role === 'witness') assert.deepEqual(self.hand, { methods: [], clues: [] });
    else {
      assert.equal(self.hand.methods.length, 4);
      assert.equal(self.hand.clues.length, 4);
    }
  }
});

test('身份池唯一且查看进度不泄露身份内容', () => {
  const { service, room } = createStartedRoom(6);
  const witness = room.players.find((player) => player.role === 'witness');
  service.markIdentityViewed(room.code, witness.id);
  const hostView = service.publicView(room, room.hostId);
  assert.equal(room.players.filter((player) => player.role === 'witness').length, 1);
  assert.equal(room.players.filter((player) => player.role === 'killer').length, 1);
  assert.equal(hostView.players.find((player) => player.id === witness.id).identityViewed, true);
  if (witness.id !== room.hostId) assert.equal(hostView.players.find((player) => player.id === witness.id).role, undefined);
});

test('帮凶只知道真凶身份，不收到案件组合', () => {
  const { service, room } = createStartedRoom(6);
  const accomplice = room.players.find((player) => player.role === 'accomplice');
  const killer = room.players.find((player) => player.role === 'killer');
  const view = service.publicView(room, accomplice.id);
  assert.equal(view.knownKillerId, killer.id);
  assert.equal('answer' in view, false);
});

test('服务器不保存本机翻牌、答案、证据、效果牌或标志物状态', () => {
  const { service, room } = createStartedRoom(4);
  const view = service.publicView(room, room.players[0].id);
  for (const key of ['answer', 'answerSelected', 'publicEvidence', 'eventDeckCount', 'drawnEvents', 'markers']) {
    assert.equal(key in view, false);
    assert.equal(key in room, false);
  }
});

test('只有房主能结束本局，结束后保留房间与玩家并清空身份手牌', () => {
  const { service, room, host } = createStartedRoom(4);
  const other = room.players.find((player) => player.id !== host.id);
  assert.throws(() => service.endGame(room.code, other.id), /只有房主/);
  service.endGame(room.code, host.id);
  assert.equal(room.status, 'lobby');
  assert.equal(room.players.length, 4);
  room.players.forEach((player) => {
    assert.equal(player.role, null);
    assert.deepEqual(player.hand, { methods: [], clues: [] });
  });
});

test('只有房主能解散房间', () => {
  const { service, room, host } = createStartedRoom(4);
  const other = room.players.find((player) => player.id !== host.id);
  assert.throws(() => service.dissolveRoom(room.code, other.id), /只有房主/);
  service.dissolveRoom(room.code, host.id);
  assert.equal(service.rooms.has(room.code), false);
});

test('普通玩家可以离开房间并加入其他房间，房主不能直接离开', () => {
  const service = new RoomService();
  const first = service.createRoom('房主一');
  const guest = service.joinRoom(first.room.code, '玩家').player;
  assert.throws(() => service.leaveRoom(first.room.code, first.player.id), /房主请使用解散房间/);
  service.leaveRoom(first.room.code, guest.id);
  assert.equal(first.room.players.some((player) => player.id === guest.id), false);
  const second = service.createRoom('房主二');
  const rejoined = service.joinRoom(second.room.code, '玩家');
  assert.equal(rejoined.room.code, second.room.code);
  assert.equal(rejoined.player.nickname, '玩家');
});
