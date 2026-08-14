import { locationPool, scenePool } from '../game/localGame.js';

const roleNames = { witness: '目击者', killer: '凶手', accomplice: '帮凶', detective: '侦探' };
const roleCopy = {
  witness: '你掌握案件的关键线索。请使用公共证据与数字放置物给出隐晦提示，禁止直接说出答案。',
  killer: '从自己的手段牌和线索牌中各选一张作为作案组合，确认后线下向目击者展示。',
  accomplice: '你知道凶手是谁，但不知道作案组合。请隐藏阵营信息并协助凶手。',
  detective: '根据目击者的提示和玩家发言，推理凶手及其作案组合。',
};
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));

const icon = (name) => {
  const paths = {
    rules: '<path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H12v17H7.5A3.5 3.5 0 0 0 4 22V5.5Zm16 0A3.5 3.5 0 0 0 16.5 2H12v17h4.5A3.5 3.5 0 0 1 20 22V5.5Z"/>',
    identity: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 9a7 7 0 0 0-14 0"/><path d="M16 14.5 18 16l3-3"/>',
    back: '<path d="m15 18-6-6 6-6"/><path d="M9 12h11"/>',
    copy: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    rotate: '<path d="M4 7h11a4 4 0 0 1 4 4v1"/><path d="m16 9 3 3 3-3"/><rect x="5" y="10" width="10" height="8" rx="1"/>',
  };
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.eye}</svg>`;
};

function objectArt(name) {
  const first = esc(name.replace(/备用|未知|其他/g, '').slice(0, 1) || '证');
  return `<span class="object-art" aria-hidden="true"><span class="object-ring"></span><span class="object-glyph">${first}</span><span class="object-rule"></span></span>`;
}

function cover() {
  return `<main class="portrait-shell cover-screen">
    <div class="case-stack" aria-hidden="true"><i></i><i></i></div>
    <section class="case-folder">
      <div class="case-seal">CSI</div>
      <p class="case-number">CASE FILE · 001</p>
      <h1>犯罪现场 <span>CSI</span><small>还原真相</small></h1>
      <p class="cover-copy">线下推理桌游辅助工具</p>
      <button class="btn btn-primary btn-wide" id="open-entry">开启案件</button>
      <button class="text-button" id="rules">查看游戏规则</button>
    </section>
  </main>`;
}

function home() {
  return `<main class="portrait-shell entry-screen">
    <button class="icon-only back-float" id="back-cover" aria-label="返回封面">${icon('back')}</button>
    <section class="entry-heading"><p>CASE CONNECTION</p><h1>进入案件房间</h1><span>每位玩家使用自己的设备进入同一房间</span></section>
    <div class="entry-tabs" role="tablist"><button class="active" data-entry-tab="create">创建房间</button><button data-entry-tab="join">加入房间</button></div>
    <form id="create-form" class="paper-form entry-panel active" data-entry-panel="create">
      <label><span>玩家昵称</span><input name="nickname" maxlength="20" autocomplete="nickname" placeholder="请输入你的昵称" required></label>
      <button class="btn btn-primary btn-wide">创建房间</button>
    </form>
    <form id="join-form" class="paper-form entry-panel" data-entry-panel="join">
      <label><span>玩家昵称</span><input name="nickname" maxlength="20" autocomplete="nickname" placeholder="请输入你的昵称" required></label>
      <label><span>六位房间码</span><input name="roomCode" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" placeholder="000000" required></label>
      <button class="btn btn-primary btn-wide">加入房间</button>
    </form>
    <button class="text-button" id="rules">查看游戏规则</button>
  </main>`;
}

function appHeader(room, state, showIdentity = false) {
  return `<header class="app-header">
    <div class="brand"><strong>犯罪现场 <span>CSI</span></strong><small>还原真相</small></div>
    ${room ? `<div class="room-chip"><span>房间</span><b>${room.code}</b><button class="icon-only" data-copy-room="${room.code}" aria-label="复制房间号">${icon('copy')}</button></div>` : ''}
    <div class="header-actions"><span class="connection ${state.connection}">${state.connection === 'connected' ? '已连接' : '连接中'}</span><button class="utility-btn" id="rules">${icon('rules')}<span>规则</span></button>${showIdentity ? `<button class="utility-btn" id="show-role">${icon('identity')}<span>身份</span></button>` : ''}</div>
  </header>`;
}

function hostControls(room, me, compact = false) {
  if (!me.isHost) return `<div class="host-controls ${compact ? 'compact' : ''}"><button class="btn btn-secondary" id="leave-room">离开房间</button></div>`;
  return `<div class="host-controls ${compact ? 'compact' : ''}">
    ${room.status === 'playing' ? '<button class="btn btn-danger" id="end-game">结束本局</button>' : ''}
    <button class="btn btn-ghost-danger" id="dissolve-room">解散房间</button>
  </div>`;
}

function lobby(room, me, state) {
  return `${appHeader(room, state)}<main class="portrait-shell lobby-screen">
    <section class="lobby-title"><p>CASE LOBBY</p><h1>玩家等待房</h1><span>在线玩家 ${room.players.filter((p) => p.online).length}/${room.players.length} · 最多 10 人</span></section>
    <section class="player-dossier"><div class="dossier-head"><b>参案人员</b><span>${room.players.length}/10</span></div>
      <ol>${room.players.map((player, index) => `<li><span class="player-index">${String(index + 1).padStart(2, '0')}</span><span class="player-avatar">${esc(player.nickname.slice(0, 1))}</span><b>${esc(player.nickname)}</b>${player.isHost ? '<em>房主</em>' : ''}${room.status === 'playing' ? `<small class="identity-progress">${player.identityViewed ? '已查看' : player.identityAssigned ? '待查看' : '未分配'}</small>` : ''}<i class="online-dot ${player.online ? 'on' : ''}" title="在线状态"></i></li>`).join('')}</ol>
    </section>
    <section class="lobby-action">${me.isHost ? `<button class="btn btn-primary btn-wide" id="start-game" ${room.players.length < 4 ? 'disabled' : ''}>开始游戏</button><p>${room.players.length < 4 ? `还需 ${4 - room.players.length} 名玩家` : '人数已满足，可以开始分配身份'}</p>` : '<div class="waiting-pulse"><i></i><i></i><i></i></div><p>等待房主开始游戏</p>'}</section>
    <button class="btn btn-secondary refresh-room" id="refresh-room">刷新房间成员</button>${hostControls(room, me)}
  </main>`;
}

function lockedIdentity() {
  return `<main class="identity-stage"><section class="identity-intro"><p>CONFIDENTIAL</p><h1>你的身份档案</h1><span>确认周围没有其他玩家后再查看</span></section>
    <div class="identity-card is-back"><div class="identity-card-inner"><div class="identity-back"><span>机密文件</span><b>CSI</b><small>点击下方按钮查看身份</small></div></div></div>
    <button class="btn btn-primary" id="show-role">查看身份</button>
  </main>`;
}

function roleModal(me, room, local) {
  const killerName = me.role === 'accomplice' ? room.players.find((player) => player.id === room.knownKillerId)?.nickname : '';
  return `<div class="modal identity-modal role-modal-${me.role}" role="dialog" aria-modal="true" aria-label="私密身份">
    <div class="identity-card is-front"><div class="identity-card-inner"><div class="identity-front role-${me.role}"><span>身份档案</span><h2>${roleNames[me.role] || '等待分配'}</h2><p>${roleCopy[me.role] || ''}</p>${killerName ? `<div class="secret-line">凶手是：<b>${esc(killerName)}</b></div>` : ''}${killerIdentityAnswer(me, local)}</div></div></div>
    <p class="privacy-warning">${icon('eye')} 请勿让其他玩家看到</p>
    <button class="btn btn-primary" id="hide-role">隐藏身份并进入对局</button>
  </div>`;
}

function killerIdentityAnswer(me, local) {
  if (me.role !== 'killer') return '';
  const answer = local.selectedAnswer;
  if (answer) {
    const method = me.hand.methods.find((card) => card.id === answer.methodId)?.name;
    const clue = me.hand.clues.find((card) => card.id === answer.clueId)?.name;
    return `<section class="identity-answer locked"><span>已锁定作案组合</span><b>${esc(method)} ＋ ${esc(clue)}</b><small>仅在私密身份卡内显示</small></section>`;
  }
  return `<section class="identity-answer pending"><span>作案组合尚未锁定</span><small>请隐藏身份并进入手牌桌面；翻开全部 8 张手牌后，直接点选 1 张手段牌和 1 张线索牌。</small></section>`;
}

function handCard(item, type, revealed, selection = {}) {
  const label = type === 'method' ? '手段牌' : '线索牌';
  const selectable = revealed && selection.enabled && !selection.locked;
  const selected = selection.selectedId === item.id;
  const action = !revealed ? `data-reveal="${item.id}"` : selectable ? `data-select-answer="${item.id}" data-card-type="${type}"` : `data-detail-card="${item.id}"`;
  const hint = !revealed ? `${label}，点击翻开` : selectable ? `${item.name}，点击${selected ? '取消' : '选择'}为作案${type === 'method' ? '手段' : '线索'}` : `${item.name}，点击查看大图`;
  return `<button class="hand-card ${type} ${revealed ? 'revealed' : ''} ${selected ? 'answer-selected' : ''}" ${action} aria-label="${hint}">
    <span class="hand-card-inner"><span class="hand-back"><small>${label}</small><b>CSI</b><i>点击翻开</i></span><span class="hand-front">${objectArt(item.name)}<b>${esc(item.name)}</b><small>${label}</small></span></span>
  </button>`;
}

function handPanel(me, local) {
  const revealed = new Set(local.revealedIds);
  const allRevealed = [...me.hand.clues, ...me.hand.methods].every((card) => revealed.has(card.id));
  const draft = local.answerDraft || {};
  const choosing = me.role === 'killer' && !local.selectedAnswer;
  const selection = { enabled: choosing && allRevealed, locked: Boolean(local.selectedAnswer) };
  const answerChooser = choosing ? `<section class="answer-chooser ${allRevealed ? 'ready' : ''}"><span>${allRevealed ? '请选择作案组合' : `翻开全部手牌后可选择作案组合（${revealed.size}/8）`}</span>${allRevealed ? `<small>点选 1 张线索牌和 1 张手段牌，确认后不可修改</small><button class="btn btn-primary" id="confirm-answer" ${draft.methodId && draft.clueId ? '' : 'disabled'}>确认并锁定组合</button>` : ''}</section>` : '';
  return `<main class="game-board suspect-board">
    <section class="board-title"><div><p>PRIVATE EVIDENCE</p><h1>我的手牌</h1></div><span>${icon('eye')} 仅当前设备可见</span></section>
    ${answerChooser}
    <section class="hand-section clue-hand"><header><h2>线索牌</h2><span>4 张</span></header><div class="hand-grid">${me.hand.clues.map((item) => handCard(item, 'clue', revealed.has(item.id), { ...selection, selectedId: draft.clueId })).join('')}</div></section>
    <section class="hand-section method-hand"><header><h2>手段牌</h2><span>4 张</span></header><div class="hand-grid">${me.hand.methods.map((item) => handCard(item, 'method', revealed.has(item.id), { ...selection, selectedId: draft.methodId })).join('')}</div></section>
  </main>`;
}

function markerForSlot(markers, evidenceId, optionIndex) {
  return Object.entries(markers).find(([, position]) => position?.evidenceId === evidenceId && position.optionIndex === optionIndex);
}

function evidenceCard(card, witness) {
  const revealed = witness.revealedEvidenceIds.includes(card.id);
  const typeName = card.type === 'cause' ? '死亡原因' : card.type === 'location' ? '案发地点' : '场景牌';
  const options = card.options.map((option, index) => {
    const placed = markerForSlot(witness.markers, card.id, index);
    return `<li class="evidence-option ${witness.selectedMarker ? 'placement-ready' : ''}" data-place-evidence="${card.id}" data-place-option="${index}"><span>${index + 1}. ${esc(option)}</span><span class="drop-slot ${placed ? 'occupied' : ''}" data-evidence="${card.id}" data-option="${index}">${placed ? `<button class="marker-token mini ${witness.selectedMarker === placed[0] ? 'selected' : ''}" draggable="true" data-placed-marker="${placed[0]}">${placed[0]}</button>` : ''}</span></li>`;
  }).join('');
  return `<article class="evidence-card type-${card.type} ${revealed ? 'revealed' : ''}">
    <div class="evidence-card-inner"><button class="evidence-back" data-reveal-evidence="${card.id}"><span>${typeName}</span><b>${card.type === 'scene' ? '场景牌' : typeName}</b><small>点击翻开</small></button>
    <div class="evidence-front"><header><span>${typeName}</span><h2>${esc(card.name)}</h2>${card.type !== 'cause' ? `<button class="replace-btn" data-open-replace="${card.id}" data-type="${card.type}">${card.type === 'location' ? '替换' : '随机替换'}</button>` : ''}</header><ol>${options}</ol></div></div>
  </article>`;
}

function eventPanel(witness) {
  return `<section class="event-panel"><header><h2>效果牌</h2><span>剩余 ${witness.eventDeck.length}</span></header>
    <button class="event-deck" id="draw-event" ${witness.eventDeck.length === 0 ? 'disabled' : ''}><b>效果牌</b><span>${witness.eventDeck.length ? '点击抽取' : '牌库已空'}</span></button>
    <div class="event-history">${witness.drawnEvents.map((event, index) => `<button class="event-label" data-open-event="${event.id}"><b>效果${index + 1}</b><span>${esc(event.name)}</span></button>`).join('')}</div>
  </section>`;
}

function eventDetailModal(state) {
  const event = state.localGame?.witness?.drawnEvents.find((item) => item.id === state.uiModal.eventId);
  if (!event) return '';
  return `<div class="modal event-detail-modal" data-close-event role="dialog" aria-modal="true" aria-label="效果牌内容"><article class="event-detail-card"><button class="icon-only" data-close-modal aria-label="关闭">${icon('close')}</button><span>效果牌</span><h2>${esc(event.name)}</h2><p>${esc(event.description)}</p><small>点击遮罩或关闭按钮返回工作台</small></article></div>`;
}

function witnessPanel(local) {
  const witness = local.witness;
  return `<main class="game-board witness-board">
    <section class="board-title"><div><p>WITNESS WORKBENCH</p><h1>目击者工作台</h1></div><span>${icon('eye')} 本机操作，请直接展示屏幕</span></section>
    <section class="evidence-grid">${witness.evidence.map((card) => evidenceCard(card, witness)).join('')}</section>
    <aside class="witness-rail">${eventPanel(witness)}<section class="marker-tray" id="unused-zone"><header><h2>未使用放置物</h2><button id="recall-markers">全部收回</button></header><div class="markers">${Object.entries(witness.markers).filter(([, position]) => !position).map(([number]) => `<button class="marker-token ${witness.selectedMarker === number ? 'selected' : ''}" draggable="true" data-marker="${number}">${number}</button>`).join('')}</div><p>${witness.revealedEvidenceIds.length ? '先选择数字，再点击卡牌上的圆形放置区' : '翻开卡牌后可放置'}</p></section></aside>
  </main>`;
}

function game(room, me, state) {
  if (!state.localGame?.roleHidden) return `${appHeader(room, state)}${lockedIdentity()}`;
  return `<div class="landscape-stage">${appHeader(room, state, true)}${me.role === 'witness' ? witnessPanel(state.localGame) : handPanel(me, state.localGame)}<footer class="game-footer"><span>${esc(me.nickname)} · 第 ${room.gameId} 局</span><div class="game-footer-actions"><button class="btn btn-secondary" id="return-waiting">${icon('back')} 返回等待房</button>${hostControls(room, me, true)}</div></footer></div>`;
}

function gameWaiting(room, me, state) {
  return `${appHeader(room, state, true)}<main class="portrait-shell lobby-screen in-game-waiting">
    <section class="lobby-title"><p>CASE IN PROGRESS</p><h1>对局等待页</h1><span>你仍在房间中，当前本机桌面状态已经保存</span></section>
    <section class="player-dossier"><div class="dossier-head"><b>参案人员与身份确认进度</b><span>${room.players.length}/10</span></div><ol>${room.players.map((player, index) => `<li><span class="player-index">${String(index + 1).padStart(2, '0')}</span><span class="player-avatar">${esc(player.nickname.slice(0, 1))}</span><b>${esc(player.nickname)}</b>${player.isHost ? '<em>房主</em>' : ''}<small class="identity-progress">${player.identityViewed ? '已查看' : player.identityAssigned ? '待查看' : '未分配'}</small><i class="online-dot ${player.online ? 'on' : ''}"></i></li>`).join('')}</ol></section>
    <button class="btn btn-secondary btn-wide" id="refresh-room">手动刷新成员与确认进度</button><button class="btn btn-primary btn-wide" id="resume-game">返回对局桌面</button>${hostControls(room, me)}
  </main>`;
}

function rulesModal() {
  return `<div class="modal rules-modal" role="dialog" aria-modal="true" aria-label="游戏规则"><article class="rules-book"><header><div><span>CASE ARCHIVE</span><h2>游戏规则</h2></div><button class="icon-only" id="close-rules" aria-label="关闭规则">${icon('close')}</button></header><div class="rules-content">
    <section><h3>游戏简介</h3><p>《犯罪现场 CSI 还原真相》是一款 4–10 人线下推理桌游。本网页负责房间、身份、卡牌查阅与物证摆放，推理发言和胜负结算全部线下完成。</p></section>
    <section><h3>角色分配</h3><p>4–5 人：目击者 1 人、凶手 1 人，其余为侦探。6–10 人：额外加入帮凶 1 人。</p></section>
    <section><h3>对局流程</h3><ol><li>全员进入房间，房主开始游戏。</li><li>查看并隐藏个人身份，进入对应桌面。</li><li>凶手从手牌各选一张构成作案组合，线下向目击者展示。</li><li>目击者翻开公共证据并放置数字圆片。</li><li>全员轮流发言，线下推理并人工结算。</li></ol></section>
    <section><h3>系统边界</h3><p>系统不接收猜测、不投票、不校验答案、不判定胜负。个人翻牌、答案、公共证据、效果牌及圆片只保存在当前设备。</p></section>
    <section><h3>禁止事项</h3><p>目击者不得直接口述答案；玩家不得向其他玩家展示私密手牌；凶手不得公开作案组合。</p></section>
  </div></article></div>`;
}

function replacementModal(state) {
  const modal = state.uiModal;
  const witness = state.localGame.witness;
  const pool = modal.cardType === 'location' ? locationPool : witness.drawnScenes;
  const activeIds = new Set(witness.evidence.map((card) => card.id));
  const available = pool.filter((card) => !activeIds.has(card.id));
  const sceneDraw = modal.cardType === 'scene' ? `<section class="scene-draw-zone"><div class="scene-deck-back"><b>场景牌</b><span>盲抽牌库 · 剩余 ${witness.sceneDeck.length}</span></div><button class="btn btn-primary" id="draw-scene" ${witness.sceneDeck.length ? '' : 'disabled'}>盲抽 1 张</button><p>可连续抽取多张；抽出后再从下方选择一张替换当前场景牌。</p></section>` : '';
  return `<div class="modal" role="dialog" aria-modal="true" aria-label="替换证据卡"><section class="replace-modal"><header><div><span>${modal.cardType === 'location' ? '案发场景卡库' : '场景牌卡库'}</span><h2>${modal.cardType === 'location' ? '选择案发场景' : '先盲抽，再选择替换'}</h2></div><button class="icon-only" data-close-modal aria-label="关闭">${icon('close')}</button></header>${sceneDraw}<div class="replace-list">${available.map((card) => `<article class="replacement-preview type-${card.type}"><h3>${esc(card.name)}</h3><ol>${card.options.map((option) => `<li>${esc(option)}</li>`).join('')}</ol><button class="btn btn-primary" data-confirm-replace="${card.id}" data-type="${modal.cardType}" data-current="${modal.currentId}">用此牌替换</button></article>`).join('') || `<p>${modal.cardType === 'scene' ? '尚未抽出新场景牌，请先点击“盲抽 1 张”。' : '当前没有可替换的卡牌。'}</p>`}</div><p class="replace-note">替换后新卡以背面显示；原卡上的数字放置物自动回到未使用区，选项可重新放置。</p></section></div>`;
}

function cardDetailModal(me, state) {
  const all = [...(me.hand?.methods || []), ...(me.hand?.clues || [])];
  const card = all.find((item) => item.id === state.uiModal.cardId);
  const type = me.hand.methods.some((item) => item.id === card?.id) ? 'method' : 'clue';
  return `<div class="modal" role="dialog" aria-modal="true" aria-label="卡牌详情"><button class="detail-close icon-only" data-close-modal>${icon('close')}</button><article class="detail-card ${type}">${objectArt(card?.name || '')}<h2>${esc(card?.name)}</h2><span>${type === 'method' ? '手段牌' : '线索牌'}</span><p>双指或滚轮可缩放查看</p></article></div>`;
}

function roomView(state) {
  const { room } = state;
  if (!room) {
    const failed = state.connection === 'error';
    return `<main class="loading-screen"><div class="case-loader ${failed ? 'is-still' : ''}">CSI</div><div class="loading-copy"><h1>${failed ? '暂时无法连接案件服务' : '正在同步案件房间…'}</h1><p>${failed ? esc(state.error || '请确认本地预览服务已经启动。') : '正在恢复你的玩家席位，请稍候。'}</p></div>${failed ? '<button class="btn btn-primary" id="reset-session">清除旧房间并返回首页</button>' : ''}</main>`;
  }
  const me = room.players.find((player) => player.id === state.session.playerId);
  if (!me) return '<main class="loading-screen"><p>当前玩家席位不存在</p></main>';
  return `${room.status === 'lobby' ? lobby(room, me, state) : state.screen === 'waiting' ? gameWaiting(room, me, state) : game(room, me, state)}${state.roleVisible ? roleModal(me, room, state.localGame) : ''}${state.uiModal?.type === 'replacement' ? replacementModal(state) : ''}${state.uiModal?.type === 'card-detail' ? cardDetailModal(me, state) : ''}${state.uiModal?.type === 'event-detail' ? eventDetailModal(state) : ''}`;
}

function previewSwitcher(state) {
  if (!state.previewMode) return '';
  const views = [['cover', '封面'], ['entry', '创建/加入'], ['lobby', '等待房'], ['identity', '身份翻牌'], ['suspect', '嫌疑人手牌'], ['witness', '目击者工作台']];
  return `<nav class="preview-switcher" aria-label="验收页面切换"><strong>验收预览</strong><span>不影响真实房间</span><div>${views.map(([view, label]) => `<button class="${state.previewView === view ? 'active' : ''}" data-preview-view="${view}">${label}</button>`).join('')}</div></nav>`;
}

async function requestLandscape() {
  if (screen.orientation?.lock) try { await screen.orientation.lock('landscape'); } catch { /* User gesture / platform support varies. */ }
}

function releaseOrientation() {
  try { screen.orientation?.unlock?.(); } catch { /* Optional platform feature. */ }
}

function bind(root, actions, state) {
  root.querySelector('#open-entry')?.addEventListener('click', actions.openEntry);
  root.querySelector('#reset-session')?.addEventListener('click', actions.leaveLocal);
  root.querySelector('#refresh-room')?.addEventListener('click', actions.refreshRoom);
  root.querySelectorAll('[data-preview-view]').forEach((element) => element.addEventListener('click', () => actions.previewView(element.dataset.previewView)));
  root.querySelector('#back-cover')?.addEventListener('click', actions.backToCover);
  root.querySelectorAll('[data-entry-tab]').forEach((button) => button.addEventListener('click', () => {
    root.querySelectorAll('[data-entry-tab]').forEach((item) => item.classList.toggle('active', item === button));
    root.querySelectorAll('[data-entry-panel]').forEach((panel) => panel.classList.toggle('active', panel.dataset.entryPanel === button.dataset.entryTab));
  }));
  root.querySelector('#create-form')?.addEventListener('submit', (event) => { event.preventDefault(); actions.createRoom(new FormData(event.currentTarget).get('nickname')); });
  root.querySelector('#join-form')?.addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); actions.joinRoom(data.get('roomCode'), data.get('nickname')); });
  root.querySelector('[data-copy-room]')?.addEventListener('click', (event) => navigator.clipboard?.writeText(event.currentTarget.dataset.copyRoom));
  root.querySelector('#start-game')?.addEventListener('click', async () => { await requestLandscape(); actions.start(); });
  root.querySelectorAll('#show-role').forEach((element) => element.addEventListener('click', actions.showRole));
  root.querySelector('#hide-role')?.addEventListener('click', async () => { await requestLandscape(); actions.hideRole(); });
  root.querySelector('#end-game')?.addEventListener('click', () => confirm('结束后所有玩家返回等待房，本局本地状态将清除。继续吗？') && (releaseOrientation(), actions.endGame()));
  root.querySelector('#dissolve-room')?.addEventListener('click', () => confirm('解散后房间号立即失效。继续吗？') && (releaseOrientation(), actions.dissolveRoom()));
  root.querySelector('#leave-room')?.addEventListener('click', () => confirm('离开后将清除本机在此房间的记录，并返回加入页面。确定吗？') && (releaseOrientation(), actions.leaveRoom()));
  root.querySelector('#return-waiting')?.addEventListener('click', () => confirm('返回等待页后本机对局状态会保留，确定吗？') && (releaseOrientation(), actions.returnToWaiting()));
  root.querySelector('#resume-game')?.addEventListener('click', async () => { await requestLandscape(); actions.resumeGame(); });
  root.querySelectorAll('[data-select-answer]').forEach((element) => element.addEventListener('click', () => actions.selectAnswerCard(element.dataset.cardType, element.dataset.selectAnswer)));
  root.querySelector('#confirm-answer')?.addEventListener('click', () => confirm('作案组合确认后不可修改，确定吗？') && actions.confirmAnswer());
  root.querySelectorAll('[data-reveal]').forEach((element) => element.addEventListener('click', () => actions.revealCard(element.dataset.reveal)));
  root.querySelectorAll('[data-detail-card]').forEach((element) => element.addEventListener('click', () => actions.openCardDetail(element.dataset.detailCard)));
  root.querySelectorAll('[data-reveal-evidence]').forEach((element) => element.addEventListener('click', () => actions.revealEvidence(element.dataset.revealEvidence)));
  root.querySelectorAll('[data-open-replace]').forEach((element) => element.addEventListener('click', () => actions.openReplacement(element.dataset.type, element.dataset.openReplace)));
  root.querySelectorAll('[data-confirm-replace]').forEach((element) => element.addEventListener('click', () => actions.replaceEvidence(element.dataset.type, element.dataset.current, element.dataset.confirmReplace)));
  root.querySelector('#draw-scene')?.addEventListener('click', actions.drawScene);
  root.querySelector('#draw-event')?.addEventListener('click', actions.drawEvent);
  root.querySelectorAll('[data-open-event]').forEach((element) => element.addEventListener('click', () => actions.openEvent(element.dataset.openEvent)));
  root.querySelector('[data-close-event]')?.addEventListener('click', (event) => { if (event.target === event.currentTarget) actions.closeModal(); });
  root.querySelector('#recall-markers')?.addEventListener('click', actions.recallMarkers);
  root.querySelectorAll('[data-marker],[data-placed-marker]').forEach((element) => {
    element.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/marker', element.dataset.marker || element.dataset.placedMarker));
    element.addEventListener('click', (event) => { event.stopPropagation(); actions.selectMarker(element.dataset.marker || element.dataset.placedMarker); });
    element.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      const marker = element.dataset.marker || element.dataset.placedMarker;
      const ghost = element.cloneNode(true);
      ghost.classList.add('drag-ghost');
      ghost.style.left = `${event.clientX}px`; ghost.style.top = `${event.clientY}px`;
      document.body.appendChild(ghost);
      const move = (moveEvent) => { ghost.style.left = `${moveEvent.clientX}px`; ghost.style.top = `${moveEvent.clientY}px`; };
      const finish = (upEvent) => {
        ghost.remove(); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', finish);
        const target = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
        const slot = target?.closest('.drop-slot');
        if (slot) actions.placeMarker(marker, slot.dataset.evidence, slot.dataset.option);
        else if (target?.closest('#unused-zone')) actions.recallMarker(marker);
      };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', finish, { once: true });
    });
  });
  root.querySelectorAll('.drop-slot').forEach((element) => {
    element.addEventListener('dragover', (event) => event.preventDefault());
    element.addEventListener('drop', (event) => { event.preventDefault(); actions.placeMarker(event.dataTransfer.getData('text/marker'), element.dataset.evidence, element.dataset.option); });
  });
  root.querySelectorAll('[data-place-evidence]').forEach((element) => element.addEventListener('click', () => {
    const marker = state.localGame?.witness?.selectedMarker;
    if (marker) actions.placeMarker(marker, element.dataset.placeEvidence, element.dataset.placeOption);
  }));
  root.querySelector('#unused-zone')?.addEventListener('dragover', (event) => event.preventDefault());
  root.querySelector('#unused-zone')?.addEventListener('drop', (event) => { event.preventDefault(); actions.recallMarker(event.dataTransfer.getData('text/marker')); });
  root.querySelectorAll('[data-close-modal]').forEach((element) => element.addEventListener('click', actions.closeModal));
  const detail = root.querySelector('.detail-card');
  if (detail) {
    let scale = 1; let pinchStart = 0; let pinchScale = 1;
    const setScale = (value) => { scale = Math.min(2.4, Math.max(.8, value)); detail.style.transform = `scale(${scale})`; };
    detail.addEventListener('wheel', (event) => { event.preventDefault(); setScale(scale + (event.deltaY < 0 ? .12 : -.12)); }, { passive: false });
    detail.addEventListener('touchstart', (event) => { if (event.touches.length === 2) { pinchStart = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY); pinchScale = scale; } }, { passive: true });
    detail.addEventListener('touchmove', (event) => { if (event.touches.length === 2 && pinchStart) { event.preventDefault(); const distance = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY); setScale(pinchScale * distance / pinchStart); } }, { passive: false });
  }
  if (state.room?.status === 'playing' && state.localGame?.roleHidden) requestLandscape();
}

export function createRenderer(root, actions) {
  return (state) => {
    root.innerHTML = `${state.error ? `<div class="error-toast">${esc(state.error)}</div>` : ''}${state.screen === 'cover' ? cover() : state.screen === 'home' ? home() : roomView(state)}${state.rulesVisible ? rulesModal() : ''}${previewSwitcher(state)}`;
    root.querySelectorAll('#rules').forEach((element) => element.addEventListener('click', actions.toggleRules));
    root.querySelector('#close-rules')?.addEventListener('click', actions.toggleRules);
    bind(root, actions, state);
  };
}
