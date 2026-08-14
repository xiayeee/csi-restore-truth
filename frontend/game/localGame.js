const deathCause = {
  id: 'cause-fixed', type: 'cause', name: '死亡原因',
  options: ['窒息', '重伤', '失血', '病发', '中毒', '意外'],
};

export const locationPool = [
  ['location-1', '案发场景', ['酒吧', '书店', '餐厅', '酒店', '医院', '工地']],
  ['location-2', '案发场景', ['公司', '网吧', '桑拿', '赌场', '邮局', '衣柜']],
  ['location-3', '案发场景', ['河边', '荒山', '营地', '丛林', '闹市', '屠场']],
  ['location-4', '案发场景', ['操场', '教室', '宿舍', '食堂', '电梯', '厕所']],
  ['location-5', '案发场景', ['木屋', '花园', '地铁', '公路', '冷巷', '吊桥']],
  ['location-6', '案发场景', ['废墟', '墓地', '监狱', '剧院', '商场', '楼顶']],
  ['location-7', '案发场景', ['别墅', '公园', '超市', '学校', '广场', '银行']],
  ['location-8', '案发场景', ['客厅', '房间', '书房', '浴室', '厨房', '露台']],
].map(([id, name, options]) => ({ id, type: 'location', name, options }));

export const scenePool = [
  ['scene-1', '社会关系', ['亲戚', '朋友', '同事', '师徒', '情侣', '陌生']],
  ['scene-2', '尸体情况', ['余温', '僵硬', '腐烂', '残缺', '完整', '扭曲']],
  ['scene-3', '作案疑点', ['头部', '胸部', '手部', '腰部', '局部', '全身']],
  ['scene-4', '突发事件', ['断电', '起火', '访客', '失窃', '械斗', '叫喊']],
  ['scene-5', '死者身份', ['儿童', '青年', '中年', '老人', '男人', '女人']],
  ['scene-6', '凶手职业', ['老板', '职员', '工人', '学生', '特殊', '无业']],
  ['scene-7', '作案时长', ['瞬间', '短暂', '间断', '漫长', '数日', '恒久']],
  ['scene-8', '作案动机', ['仇杀', '谋杀', '暗杀', '情杀', '误杀', '自杀']],
  ['scene-9', '现场痕迹', ['指纹', '脚印', '淤青', '血迹', '体液', '伤痕']],
  ['scene-10', '案发过程', ['娱乐', '寻衅', '争执', '交易', '斗殴', '算计']],
  ['scene-11', '案件性质', ['一般', '严重', '猎奇', '残忍', '恐怖', '悬疑']],
  ['scene-12', '天气情况', ['晴朗', '雷雨', '干燥', '潮湿', '寒冷', '炎热']],
  ['scene-13', '面部表情', ['安详', '挣扎', '恐惧', '痛苦', '蒙面', '异常']],
  ['scene-14', '死者特征', ['御宅', '玩咖', '白领', '难民', '时尚', '土鳖']],
  ['scene-15', '嫌疑体格', ['性感', '肥胖', '瘦弱', '高大', '矮小', '畸形']],
  ['scene-16', '现场状况', ['碎屑', '裂口', '灰烬', '水迹', '杂乱', '整齐']],
  ['scene-17', '凶手表现', ['高端', '乱来', '群嘲', '沉默', '离线', '影帝']],
  ['scene-18', '死者衣着', ['整齐', '杂乱', '华丽', '破烂', '奇特', '裸体']],
  ['scene-19', '遗留迹象', ['文字', '字母', '数字', '符号', '光源', '图形']],
  ['scene-20', '信息来源', ['声音', '动作', '味道', '影像', '触觉', '温度']],
  ['scene-21', '凶手性格', ['傲慢', '卑鄙', '暴怒', '贪婪', '淫邪', '变态']],
].map(([id, name, options]) => ({ id, type: 'scene', name, options }));

export const eventPool = [
  ['真实现场', '目击者检视场景牌牌库中的所有“案发地点”牌，从中选择一张替换现有的“案发地点”。'],
  ['倒数计时', '所有玩家闭眼，凶手和帮凶可以选择杀害任意名玩家，但至少保留两位拥有破案权的玩家；每杀害一名玩家，目击者随机抽一张场景牌，与场上死亡原因以外的场景牌进行替换，本回合结束则游戏结束。'],
  ['连环杀手', '如果抽到此卡时，帮凶并未重选过线索牌，在接下来每一次更换场景牌时，帮凶及凶手能选择任意一位玩家进行杀害，被杀害的玩家失去破案权。如果帮凶已经重选过线索牌，那么帮凶及凶手只能在这一次更换场景牌时选择另一位玩家进行杀害。'],
  ['狗急跳墙', '本局游戏中，如果凶手曾在发言阶段被其他玩家猜测为破案对象，则可以在所有玩家闭眼并更换场景牌时，选择一位曾经猜测自己为凶手的玩家杀害。'],
  ['有据可寻', '目击者随机抽5张场景牌，并从中挑选1张与场上除死亡原因以外的场景牌替换，其他牌不得公开并舍弃。'],
  ['目击口供', '目击者讲一个关于犯案过程的故事，故事中不能提及正确的手段牌和线索牌，否则判输。'],
  ['强行破案', '当全部侦探使用完破案权却仍未成功破案时，目击者可以选择一名玩家重新获得一次破案权。已被杀害的玩家无法重获破案权。'],
  ['错误信息', '目击者必须重置场上一枚选项物。'],
  ['排除嫌疑', '目击者可以选择一名未破案的侦探直接失去破案权。'],
  ['广场行凶', '如果翻开此牌时凶手依然没失去破案权，则可在本局游戏中除闭眼之外的任意时间内，由凶手或帮凶向目击者暗示要杀害的对象，目击者得知后需立刻向大家公开该玩家的死讯。'],
].map(([name, description], index) => ({ id: `event-${index + 1}`, name, description }));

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
    answerDraft: { methodId: null, clueId: null },
    witness: me.role === 'witness' ? {
      evidence,
      revealedEvidenceIds: [],
      markers: Object.fromEntries([1, 2, 3, 4, 5, 6].map((number) => [number, null])),
      selectedMarker: null,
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
  if (!local.answerDraft) local.answerDraft = { methodId: null, clueId: null };
  if (local.witness && !Array.isArray(local.witness.revealedEvidenceIds)) local.witness.revealedEvidenceIds = [];
  if (local.witness && !('selectedMarker' in local.witness)) local.witness.selectedMarker = null;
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
