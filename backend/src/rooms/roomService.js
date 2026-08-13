const crypto = require('node:crypto');
const { cardPool } = require('../cards/cardPool');

const clone = (value) => structuredClone(value);
const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

class RoomError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

class RoomService {
  constructor() {
    this.rooms = new Map();
  }

  createRoom(nickname) {
    this.validateNickname(nickname);
    let roomCode;
    do roomCode = String(crypto.randomInt(100000, 1000000)); while (this.rooms.has(roomCode));
    const player = this.createPlayer(nickname, true);
    const room = {
      code: roomCode,
      status: 'lobby',
      hostId: player.id,
      players: [player],
      publicEvidence: [],
      eventDeck: [],
      drawnEvents: [],
      markers: Object.fromEntries([1, 2, 3, 4, 5, 6].map((number) => [number, null])),
      answer: null,
      createdAt: Date.now(),
    };
    this.rooms.set(roomCode, room);
    return { room, player };
  }

  joinRoom(roomCode, nickname, token) {
    const room = this.requireRoom(roomCode);
    if (token) {
      const returning = room.players.find((player) => player.token === token);
      if (returning) {
        returning.online = true;
        return { room, player: returning };
      }
    }
    this.validateNickname(nickname);
    if (room.status !== 'lobby') throw new RoomError('GAME_STARTED', '对局已开始，无法加入新席位');
    if (room.players.length >= 10) throw new RoomError('ROOM_FULL', '房间已满');
    if (room.players.some((player) => player.nickname.toLowerCase() === nickname.trim().toLowerCase())) {
      throw new RoomError('NICKNAME_TAKEN', '该昵称已被使用');
    }
    const player = this.createPlayer(nickname, false);
    room.players.push(player);
    return { room, player };
  }

  createPlayer(nickname, isHost) {
    return {
      id: crypto.randomUUID(),
      token: crypto.randomBytes(24).toString('hex'),
      nickname: nickname.trim(),
      isHost,
      online: true,
      role: null,
      roleViewed: false,
      hand: { methods: [], clues: [] },
    };
  }

  validateNickname(nickname) {
    if (typeof nickname !== 'string' || nickname.trim().length < 1 || nickname.trim().length > 20) {
      throw new RoomError('INVALID_NICKNAME', '昵称长度应为 1–20 个字符');
    }
  }

  requireRoom(roomCode) {
    const room = this.rooms.get(String(roomCode));
    if (!room) throw new RoomError('ROOM_NOT_FOUND', '房间不存在或已失效');
    return room;
  }

  requirePlayer(room, playerId) {
    const player = room.players.find((item) => item.id === playerId);
    if (!player) throw new RoomError('PLAYER_NOT_FOUND', '玩家席位不存在');
    return player;
  }

  startGame(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    if (room.hostId !== playerId) throw new RoomError('HOST_ONLY', '只有房主可以开始对局');
    if (room.status !== 'lobby') throw new RoomError('INVALID_PHASE', '对局已经开始');
    if (room.players.length < 4 || room.players.length > 10) throw new RoomError('INVALID_PLAYER_COUNT', '需要 4–10 名玩家');

    const roles = ['witness', 'killer'];
    if (room.players.length >= 6) roles.push('accomplice');
    while (roles.length < room.players.length) roles.push('detective');
    const shuffledRoles = shuffle(roles);
    const suspects = room.players.filter((_, index) => shuffledRoles[index] !== 'witness');
    if (cardPool.methods.length < suspects.length * 4 || cardPool.clues.length < suspects.length * 4) {
      throw new RoomError('CARD_POOL_EXHAUSTED', '个人卡牌数量不足');
    }
    const methods = shuffle(cardPool.methods);
    const clues = shuffle(cardPool.clues);
    let handIndex = 0;
    room.players.forEach((player, index) => {
      player.role = shuffledRoles[index];
      player.roleViewed = false;
      if (player.role !== 'witness') {
        player.hand.methods = methods.slice(handIndex * 4, handIndex * 4 + 4).map((card) => ({ ...clone(card), revealed: false }));
        player.hand.clues = clues.slice(handIndex * 4, handIndex * 4 + 4).map((card) => ({ ...clone(card), revealed: false }));
        handIndex += 1;
      }
    });
    room.publicEvidence = [
      { ...clone(shuffle(cardPool.causes)[0]), type: 'cause' },
      { ...clone(shuffle(cardPool.locations)[0]), type: 'location' },
      ...shuffle(cardPool.scenes).slice(0, 4).map((card) => ({ ...clone(card), type: 'scene' })),
    ];
    room.eventDeck = shuffle(cardPool.events).map((card) => clone(card));
    room.status = 'playing';
    return room;
  }

  selectAnswer(roomCode, playerId, methodId, clueId) {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);
    if (player.role !== 'killer') throw new RoomError('KILLER_ONLY', '只有凶手可以选择案件答案');
    if (room.answer) throw new RoomError('ANSWER_LOCKED', '案件答案已经确认');
    const method = player.hand.methods.find((card) => card.id === methodId);
    const clue = player.hand.clues.find((card) => card.id === clueId);
    if (!method || !clue) throw new RoomError('INVALID_ANSWER', '只能选择自己的手段卡和线索卡');
    room.answer = { method: clone(method), clue: clone(clue) };
  }

  markRoleViewed(roomCode, playerId, viewed) {
    const room = this.requireRoom(roomCode);
    this.requirePlayer(room, playerId).roleViewed = Boolean(viewed);
  }

  revealCard(roomCode, playerId, cardId) {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);
    const card = [...player.hand.methods, ...player.hand.clues].find((item) => item.id === cardId);
    if (!card) throw new RoomError('CARD_NOT_OWNED', '只能公开自己的卡牌');
    card.revealed = true;
  }

  placeMarker(roomCode, playerId, marker, evidenceId, x, y) {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);
    if (player.role !== 'witness') throw new RoomError('WITNESS_ONLY', '只有目击者可以操作标志物');
    const number = Number(marker);
    if (!Number.isInteger(number) || number < 1 || number > 6) throw new RoomError('INVALID_MARKER', '标志物编号无效');
    if (!room.publicEvidence.some((card) => card.id === evidenceId)) throw new RoomError('INVALID_EVIDENCE', '目标证据不在场');
    if (Object.entries(room.markers).some(([key, value]) => Number(key) !== number && value?.evidenceId === evidenceId)) {
      throw new RoomError('EVIDENCE_OCCUPIED', '每张证据卡最多放置一个标志物');
    }
    room.markers[number] = { evidenceId, x: Math.min(1, Math.max(0, Number(x))), y: Math.min(1, Math.max(0, Number(y))) };
  }

  recallMarkers(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    if (this.requirePlayer(room, playerId).role !== 'witness') throw new RoomError('WITNESS_ONLY', '只有目击者可以收回标志物');
    Object.keys(room.markers).forEach((key) => { room.markers[key] = null; });
  }

  replaceEvidence(roomCode, playerId, type, currentId, replacementId) {
    const room = this.requireRoom(roomCode);
    if (this.requirePlayer(room, playerId).role !== 'witness') throw new RoomError('WITNESS_ONLY', '只有目击者可以替换证据');
    if (!['location', 'scene'].includes(type)) throw new RoomError('INVALID_EVIDENCE_TYPE', '不能替换该类证据');
    const index = room.publicEvidence.findIndex((card) => card.id === currentId && card.type === type);
    if (index < 0) throw new RoomError('INVALID_EVIDENCE', '被替换证据不在场');
    const pool = type === 'location' ? cardPool.locations : cardPool.scenes;
    const available = pool.filter((card) => !room.publicEvidence.some((active) => active.id === card.id));
    const replacement = replacementId ? available.find((card) => card.id === replacementId) : shuffle(available)[0];
    if (!replacement) throw new RoomError('CARD_POOL_EXHAUSTED', '没有可用替换卡');
    Object.keys(room.markers).forEach((key) => {
      if (room.markers[key]?.evidenceId === currentId) room.markers[key] = null;
    });
    room.publicEvidence[index] = { ...clone(replacement), type };
  }

  drawEvent(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    if (this.requirePlayer(room, playerId).role !== 'witness') throw new RoomError('WITNESS_ONLY', '只有目击者可以抽事件牌');
    const card = room.eventDeck.shift();
    if (!card) throw new RoomError('EVENT_DECK_EMPTY', '事件牌已经抽完');
    room.drawnEvents.push({ ...card, collapsed: false });
  }

  toggleEvent(roomCode, playerId, eventId, collapsed) {
    const room = this.requireRoom(roomCode);
    if (this.requirePlayer(room, playerId).role !== 'witness') throw new RoomError('WITNESS_ONLY', '只有目击者可以管理事件牌');
    const event = room.drawnEvents.find((item) => item.id === eventId);
    if (!event) throw new RoomError('EVENT_NOT_FOUND', '事件牌不存在');
    event.collapsed = Boolean(collapsed);
  }

  publicView(room, viewerId) {
    const viewer = room.players.find((player) => player.id === viewerId);
    const canSeeAnswer = viewer && ['witness', 'accomplice'].includes(viewer.role);
    return {
      code: room.code,
      status: room.status,
      hostId: room.hostId,
      players: room.players.map((player) => ({
        id: player.id,
        nickname: player.nickname,
        isHost: player.id === room.hostId,
        online: player.online,
        roleViewed: player.roleViewed,
        role: player.id === viewerId ? player.role : undefined,
        hand: player.id === viewerId
          ? clone(player.hand)
          : {
              methods: player.hand.methods.map((card) => card.revealed ? clone(card) : { id: card.id, revealed: false }),
              clues: player.hand.clues.map((card) => card.revealed ? clone(card) : { id: card.id, revealed: false }),
            },
      })),
      publicEvidence: clone(room.publicEvidence),
      eventDeckCount: viewer?.role === 'witness' ? room.eventDeck.length : undefined,
      drawnEvents: clone(room.drawnEvents),
      markers: clone(room.markers),
      answer: canSeeAnswer ? clone(room.answer) : undefined,
      answerSelected: Boolean(room.answer),
    };
  }
}

module.exports = { RoomService, RoomError };

