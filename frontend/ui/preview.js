import { eventPool, locationPool, scenePool } from '../game/localGame.js';

const methods = ['酒瓶', '大麻', '铁铲', '放血'].map((name, index) => ({ id: `preview-method-${index + 1}`, name }));
const clues = ['漫画', '配方', '票据', '制服'].map((name, index) => ({ id: `preview-clue-${index + 1}`, name }));

function players(role = null) {
  return [
    { id: 'preview-player', nickname: '测试玩家', isHost: true, online: true, identityAssigned: Boolean(role), identityViewed: false, role, hand: role === 'witness' ? { methods: [], clues: [] } : { methods, clues } },
    { id: 'preview-2', nickname: '林探员', isHost: false, online: true, identityAssigned: Boolean(role), identityViewed: true },
    { id: 'preview-3', nickname: '周法医', isHost: false, online: true, identityAssigned: Boolean(role), identityViewed: true },
    { id: 'preview-4', nickname: '陈记者', isHost: false, online: true, identityAssigned: Boolean(role), identityViewed: false },
  ];
}

function witnessLocal(roleHidden) {
  return {
    gameId: 1, roleViewed: roleHidden, roleHidden, revealedIds: [], selectedAnswer: null,
    witness: {
      evidence: [
        { id: 'cause-fixed', type: 'cause', name: '死亡原因', options: ['窒息', '重伤', '失血', '病发', '中毒', '意外'] },
        structuredClone(locationPool[0]),
        ...scenePool.slice(0, 4).map((card) => structuredClone(card)),
      ],
      revealedEvidenceIds: [],
      markers: Object.fromEntries([1, 2, 3, 4, 5, 6].map((number) => [number, null])),
      eventDeck: eventPool.map((card) => structuredClone(card)), drawnEvents: [],
      sceneDeck: scenePool.slice(4).map((card) => structuredClone(card)), drawnScenes: [],
    },
  };
}

function suspectLocal(roleHidden) {
  return { gameId: 1, roleViewed: roleHidden, roleHidden, revealedIds: [], selectedAnswer: null, witness: null };
}

export function createPreviewPatch(view) {
  const session = { roomCode: '888888', playerId: 'preview-player', token: 'preview-only' };
  const common = { previewMode: true, previewView: view, connection: 'connected', error: '', roleVisible: false, rulesVisible: false, uiModal: null };
  if (view === 'cover') return { ...common, screen: 'cover', session: null, room: null, localGame: null };
  if (view === 'entry') return { ...common, screen: 'home', session: null, room: null, localGame: null };
  if (view === 'lobby') return { ...common, screen: 'room', session, room: { code: '888888', status: 'lobby', gameId: 0, players: players() }, localGame: null };
  const role = view === 'witness' ? 'witness' : view === 'killer' ? 'killer' : 'detective';
  const roleHidden = view !== 'identity';
  return { ...common, screen: 'room', session, room: { code: '888888', status: 'playing', gameId: 1, players: players(role) }, localGame: role === 'witness' ? witnessLocal(roleHidden) : suspectLocal(roleHidden) };
}
