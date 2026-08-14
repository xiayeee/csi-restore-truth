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
      gameId: 0,
      hostId: player.id,
      players: [player],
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
      identityViewed: false,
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
      player.identityViewed = false;
      if (player.role !== 'witness') {
        player.hand.methods = methods.slice(handIndex * 4, handIndex * 4 + 4).map(clone);
        player.hand.clues = clues.slice(handIndex * 4, handIndex * 4 + 4).map(clone);
        handIndex += 1;
      }
    });
    room.gameId += 1;
    room.status = 'playing';
    return room;
  }

  endGame(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    if (room.hostId !== playerId) throw new RoomError('HOST_ONLY', '只有房主可以结束本局');
    room.status = 'lobby';
    room.players.forEach((player) => {
      player.role = null;
      player.identityViewed = false;
      player.hand = { methods: [], clues: [] };
    });
  }

  markIdentityViewed(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);
    if (room.status !== 'playing' || !player.role) throw new RoomError('INVALID_PHASE', '当前没有可查看的身份');
    player.identityViewed = true;
    return room;
  }

  leaveRoom(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);
    if (player.id === room.hostId) throw new RoomError('HOST_CANNOT_LEAVE', '房主请使用解散房间功能');
    room.players = room.players.filter((item) => item.id !== playerId);
    return room;
  }

  dissolveRoom(roomCode, playerId) {
    const room = this.requireRoom(roomCode);
    if (room.hostId !== playerId) throw new RoomError('HOST_ONLY', '只有房主可以解散房间');
    this.rooms.delete(room.code);
    return room;
  }

  publicView(room, viewerId) {
    const viewer = room.players.find((player) => player.id === viewerId);
    const knownKillerId = viewer?.role === 'accomplice'
      ? room.players.find((player) => player.role === 'killer')?.id
      : undefined;
    return {
      code: room.code,
      status: room.status,
      gameId: room.gameId,
      hostId: room.hostId,
      knownKillerId,
      players: room.players.map((player) => ({
        id: player.id,
        nickname: player.nickname,
        isHost: player.id === room.hostId,
        online: player.online,
        identityAssigned: Boolean(player.role),
        identityViewed: Boolean(player.identityViewed),
        role: player.id === viewerId ? player.role : undefined,
        hand: player.id === viewerId ? clone(player.hand) : undefined,
      })),
    };
  }
}

module.exports = { RoomService, RoomError };
