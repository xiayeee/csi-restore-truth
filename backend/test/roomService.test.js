const test = require('node:test');
const assert = require('node:assert/strict');
const { RoomService } = require('../src/rooms/roomService');

function createStartedRoom(count = 6) {
  const service = new RoomService();
  const created = service.createRoom('房主');
  for (let i = 2; i <= count; i += 1) service.joinRoom(created.room.code, `玩家${i}`);
  service.startGame(created.room.code, created.player.id);
  return { service, room: created.room };
}

test('4–5人没有帮凶，6–10人有一个帮凶', () => {
  const five = createStartedRoom(5).room.players.map((player) => player.role);
  const six = createStartedRoom(6).room.players.map((player) => player.role);
  assert.equal(five.filter((role) => role === 'accomplice').length, 0);
  assert.equal(six.filter((role) => role === 'accomplice').length, 1);
  assert.equal(six.filter((role) => role === 'witness').length, 1);
  assert.equal(six.filter((role) => role === 'killer').length, 1);
});

test('答案只对目击者和帮凶可见', () => {
  const { service, room } = createStartedRoom(6);
  const killer = room.players.find((player) => player.role === 'killer');
  service.selectAnswer(room.code, killer.id, killer.hand.methods[0].id, killer.hand.clues[0].id);
  for (const player of room.players) {
    const view = service.publicView(room, player.id);
    assert.equal(Boolean(view.answer), ['witness', 'accomplice'].includes(player.role));
  }
});

test('翻牌不可逆且其他玩家只能看到已翻开的卡', () => {
  const { service, room } = createStartedRoom(4);
  const owner = room.players.find((player) => player.role !== 'witness');
  const viewer = room.players.find((player) => player.id !== owner.id);
  const card = owner.hand.methods[0];
  assert.equal(service.publicView(room, viewer.id).players.find((player) => player.id === owner.id).hand.methods[0].name, undefined);
  service.revealCard(room.code, owner.id, card.id);
  assert.equal(service.publicView(room, viewer.id).players.find((player) => player.id === owner.id).hand.methods[0].name, card.name);
  service.revealCard(room.code, owner.id, card.id);
  assert.equal(card.revealed, true);
});

test('每张证据最多一个标志物，替换后自动收回', () => {
  const { service, room } = createStartedRoom(4);
  const witness = room.players.find((player) => player.role === 'witness');
  const scene = room.publicEvidence.find((card) => card.type === 'scene');
  service.placeMarker(room.code, witness.id, 1, scene.id, 0.2, 0.8);
  assert.throws(() => service.placeMarker(room.code, witness.id, 2, scene.id, 0.4, 0.5), /最多放置一个/);
  service.replaceEvidence(room.code, witness.id, 'scene', scene.id);
  assert.equal(room.markers[1], null);
});

test('事件随机抽取后不放回并可缩小', () => {
  const { service, room } = createStartedRoom(4);
  const witness = room.players.find((player) => player.role === 'witness');
  const count = room.eventDeck.length;
  service.drawEvent(room.code, witness.id);
  assert.equal(room.eventDeck.length, count - 1);
  assert.equal(room.drawnEvents.length, 1);
  service.toggleEvent(room.code, witness.id, room.drawnEvents[0].id, true);
  assert.equal(room.drawnEvents[0].collapsed, true);
});

