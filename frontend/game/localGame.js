const deathCause = {
  id: 'cause-fixed', type: 'cause', name: '死亡原因',
  options: ['窒息', '重伤', '失血', '病发', '中毒', '意外'],
};

export const locationPool = [
  ['location-home', '案发场景', ['客厅', '卧室', '厨房', '浴室', '阳台', '地下室']],
  ['location-office', '案发场景', ['会议室', '工位区', '茶水间', '档案室', '楼梯间', '停车场']],
  ['location-outdoor', '案发场景', ['公园', '码头', '街道', '小巷', '树林', '河岸']],
].map(([id, name, options]) => ({ id, type: 'location', name, options }));

export const scenePool = [
  ['scene-weather', '天气情况', ['暴雨', '晴天', '浓雾', '暴雪', '大风', '闷热']],
  ['scene-personality', '凶手性格', ['孤僻', '自大', '变态', '懦弱', '偏执', '冲动']],
  ['scene-time', '作案时段', ['凌晨', '清晨', '中午', '傍晚', '深夜', '午后']],
  ['scene-environment', '现场环境', ['密闭房间', '露天街道', '偏僻小巷', '住户家中', '商铺店内', '野外空地']],
  ['scene-trace', '现场痕迹', ['泥土', '血迹', '水渍', '灰尘', '划痕', '纤维']],
  ['scene-motive', '动机方向', ['金钱', '复仇', '嫉妒', '灭口', '冲突', '意外']],
].map(([id, name, options]) => ({ id, type: 'scene', name, options }));

export const eventPool = ['新的证词', '现场复查', '证物污染', '时间修正', '匿名线报', '监控片段', '鉴定更新', '突发发现']
  .map((name, index) => ({ id: `event-${index + 1}`, name, description: `效果牌占位内容：${name}` }));

const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);
const keyFor = (room, playerId) => `csi-local:${room.code}:${room.gameId}:${playerId}`;

function freshLocal(room, me) {
  const evidence = me.role === 'witness' ? [deathCause, shuffle(locationPool)[0], ...shuffle(scenePool).slice(0, 4)] : null;
  return {
    gameId: room.gameId,
    roleViewed: false,
    roleHidden: false,
    revealedIds: [],
    selectedAnswer: null,
    witness: me.role === 'witness' ? {
      evidence,
      revealedEvidenceIds: [],
      markers: Object.fromEntries([1, 2, 3, 4, 5, 6].map((number) => [number, null])),
      eventDeck: shuffle(eventPool),
      drawnEvents: [],
      sceneDeck: shuffle(scenePool.filter((card) => !evidence.some((active) => active.id === card.id))),
      drawnScenes: [],
    } : null,
  };
}

export function loadLocalGame(room, playerId) {
  const me = room.players.find((player) => player.id === playerId);
  if (!me || room.status !== 'playing') return null;
  const key = keyFor(room, playerId);
  const saved = JSON.parse(localStorage.getItem(key) || 'null');
  const local = saved?.gameId === room.gameId ? saved : freshLocal(room, me);
  if (local.witness && !Array.isArray(local.witness.revealedEvidenceIds)) local.witness.revealedEvidenceIds = [];
  if (local.witness) local.witness.drawnEvents = local.witness.drawnEvents.map((event) => ({ revealed: true, collapsed: false, ...event }));
  if (local.witness && !Array.isArray(local.witness.drawnScenes)) local.witness.drawnScenes = [];
  if (local.witness && !Array.isArray(local.witness.sceneDeck)) {
    const activeIds = new Set(local.witness.evidence.map((card) => card.id));
    local.witness.sceneDeck = shuffle(scenePool.filter((card) => !activeIds.has(card.id)));
  }
  localStorage.setItem(key, JSON.stringify(local));
  return local;
}

export function saveLocalGame(room, playerId, local) {
  localStorage.setItem(keyFor(room, playerId), JSON.stringify(local));
}

export function clearRoomLocal(roomCode) {
  Object.keys(localStorage).filter((key) => key.startsWith(`csi-local:${roomCode}:`)).forEach((key) => localStorage.removeItem(key));
}

export function replaceWitnessEvidence(local, type, currentId, replacementId) {
  const pool = type === 'location' ? locationPool : local.witness.drawnScenes;
  const available = pool.filter((card) => !local.witness.evidence.some((active) => active.id === card.id));
  if (!available.length) return;
  const replacement = available.find((card) => card.id === replacementId) || shuffle(available)[0];
  const index = local.witness.evidence.findIndex((card) => card.id === currentId);
  Object.keys(local.witness.markers).forEach((number) => {
    if (local.witness.markers[number]?.evidenceId === currentId) local.witness.markers[number] = null;
  });
  local.witness.evidence[index] = replacement;
  local.witness.revealedEvidenceIds = local.witness.revealedEvidenceIds.filter((id) => id !== currentId);
  if (type === 'scene') {
    local.witness.drawnScenes = local.witness.drawnScenes.filter((card) => card.id !== replacement.id);
    local.witness.sceneDeck.push(scenePool.find((card) => card.id === currentId));
  }
}
