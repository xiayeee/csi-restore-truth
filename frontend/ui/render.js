const roleNames = { witness: '目击者', killer: '凶手', accomplice: '帮凶', detective: '普通嫌疑人' };
const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));

function home() {
  return `<main class="home-layout">
    <section class="block block-blue"><h1>犯罪现场 CSI：还原真相</h1><p>Plan 2 纯色色块功能预览</p></section>
    <form id="create-form" class="block block-green"><h2>创建房间</h2><label>昵称<input name="nickname" maxlength="20" required></label><button>创建</button></form>
    <form id="join-form" class="block block-orange"><h2>加入房间</h2><label>昵称<input name="nickname" maxlength="20" required></label><label>房间号<input name="roomCode" inputmode="numeric" required></label><button>加入</button></form>
  </main>`;
}

function hostControls(room, me) {
  if (!me.isHost) return '';
  return `<section class="block block-red"><h3>房主控制</h3>
    ${room.status === 'playing' ? '<button id="end-game">结束本局并返回等待房</button>' : ''}
    <button id="dissolve-room">解散房间</button></section>`;
}

function lobby(room, me) {
  return `<section class="block block-blue"><h2>玩家大厅 · 房间 ${room.code}</h2><p>${room.players.length}/10 人</p></section>
    <section class="player-list">${room.players.map((player) => `<div class="block block-gray"><b>${escapeHtml(player.nickname)}</b> ${player.isHost ? '（房主）' : ''}<span>${player.online ? '在线' : '离线'}</span></div>`).join('')}</section>
    <section class="block block-green">${me.isHost ? `<button id="start-game" ${room.players.length < 4 ? 'disabled' : ''}>开始游戏</button>` : '<p>等待房主开始</p>'}</section>${hostControls(room, me)}`;
}

function lockedIdentity() {
  return `<section class="identity-gate block block-purple"><h2>身份卡背</h2><p>查看身份并隐藏后，才会解锁角色桌面。</p><button id="show-role">查看身份</button></section>`;
}

function handPanel(me, local) {
  const revealed = new Set(local.revealedIds);
  const answer = local.selectedAnswer;
  const answerSelector = me.role === 'killer' && !answer ? `<form id="answer-form" class="block block-purple"><h3>本机秘密选择案件组合</h3>
    <label>正确手段<select name="methodId">${me.hand.methods.map((card) => `<option value="${card.id}">${escapeHtml(card.name)}</option>`).join('')}</select></label>
    <label>正确线索<select name="clueId">${me.hand.clues.map((card) => `<option value="${card.id}">${escapeHtml(card.name)}</option>`).join('')}</select></label><button>确认后不可修改</button><p>仅保存在本机，请线下展示给目击者。</p></form>` : '';
  const card = (item, type) => `<button class="card block-${type}" data-reveal="${item.id}" ${revealed.has(item.id) ? 'disabled' : ''}><b>${revealed.has(item.id) ? escapeHtml(item.name) : '卡背'}</b><span>${revealed.has(item.id) ? '已翻开（本机）' : '点击翻开'}</span></button>`;
  return `${answerSelector}<section class="block block-red"><h3>4 张手段卡</h3><div class="cards">${me.hand.methods.map((item) => card(item, 'method')).join('')}</div></section>
  <section class="block block-yellow"><h3>4 张线索卡</h3><div class="cards">${me.hand.clues.map((item) => card(item, 'clue')).join('')}</div></section>`;
}

function markerForSlot(markers, evidenceId, optionIndex) {
  return Object.entries(markers).find(([, position]) => position?.evidenceId === evidenceId && position.optionIndex === optionIndex);
}

function witnessPanel(local) {
  const witness = local.witness;
  return `<section class="block block-black"><h3>目击者本机工作台</h3><p>本区域不会同步到其他设备，请直接展示此屏幕。</p><div class="evidence-grid">${witness.evidence.map((card) => `<article class="evidence"><b>${escapeHtml(card.name)}</b><span>${card.type}</span><ol>${card.options.map((option, index) => {
    const placed = markerForSlot(witness.markers, card.id, index);
    return `<li>${escapeHtml(option)} <span class="drop-slot" data-evidence="${card.id}" data-option="${index}">${placed ? `<button draggable="true" data-placed-marker="${placed[0]}">${placed[0]}</button>` : '虚线点位'}</span></li>`;
  }).join('')}</ol>${card.type !== 'cause' ? `<button data-replace="${card.id}" data-type="${card.type}">${card.type === 'location' ? '替换地点' : '随机抽取替换'}</button>` : ''}</article>`).join('')}</div></section>
  <section class="block block-red unused-zone" id="unused-zone"><h3>未使用放置物区</h3><div class="markers">${Object.entries(witness.markers).filter(([, position]) => !position).map(([number]) => `<button draggable="true" data-marker="${number}">${number}</button>`).join('')}</div><button id="recall-markers">收回全部</button></section>
  <section class="block block-purple"><h3>效果牌（剩余 ${witness.eventDeck.length}）</h3><button id="draw-event" ${witness.eventDeck.length === 0 ? 'disabled' : ''}>随机抽取效果牌</button></section>
  <section>${witness.drawnEvents.map((event) => `<article class="block block-orange"><button data-event="${event.id}" data-collapsed="${event.collapsed}">${event.collapsed ? `展开：${escapeHtml(event.name)}` : `缩小：${escapeHtml(event.name)}`}</button>${event.collapsed ? '' : `<p>${escapeHtml(event.description)}</p>`}</article>`).join('')}</section>`;
}

function game(room, me, state) {
  const local = state.localGame;
  if (!local?.roleHidden) return lockedIdentity();
  return `<section class="block block-gray"><h2>${escapeHtml(me.nickname)}</h2><p>身份：${roleNames[me.role]} · 本局编号 ${room.gameId}</p></section>
    ${me.role === 'witness' ? witnessPanel(local) : handPanel(me, local)}${hostControls(room, me)}`;
}

function roomView(state) {
  const { room } = state;
  if (!room) return '<main><p>正在同步房间…</p></main>';
  const me = room.players.find((player) => player.id === state.session.playerId);
  if (!me) return '<main><p>席位不存在</p></main>';
  const roleModal = state.roleVisible ? `<div class="modal"><div class="block block-purple"><h2>${roleNames[me.role] || '等待分配'}</h2><p>这是你的私密身份。</p>${me.role === 'accomplice' ? `<p>真凶是：${escapeHtml(room.players.find((player) => player.id === room.knownKillerId)?.nickname || '等待身份信息')}</p>` : ''}<button id="hide-role">隐藏身份并进入桌面</button></div></div>` : '';
  return `<header class="block block-blue"><b>房间 ${room.code}</b><span>连接：${state.connection}</span>${room.status === 'playing' && state.localGame?.roleHidden ? '<button id="show-role">查看身份</button>' : ''}<button id="rules">规则</button></header>
  <main>${room.status === 'lobby' ? lobby(room, me) : game(room, me, state)}</main>${roleModal}`;
}

function bind(root, actions) {
  root.querySelector('#create-form')?.addEventListener('submit', (event) => { event.preventDefault(); actions.createRoom(new FormData(event.currentTarget).get('nickname')); });
  root.querySelector('#join-form')?.addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); actions.joinRoom(data.get('roomCode'), data.get('nickname')); });
  root.querySelector('#start-game')?.addEventListener('click', actions.start);
  root.querySelector('#end-game')?.addEventListener('click', () => confirm('结束后所有玩家返回等待房，本局本地状态将清除。继续吗？') && actions.endGame());
  root.querySelector('#dissolve-room')?.addEventListener('click', () => confirm('解散后房间号立即失效。继续吗？') && actions.dissolveRoom());
  root.querySelectorAll('#show-role').forEach((element) => element.addEventListener('click', actions.showRole));
  root.querySelector('#hide-role')?.addEventListener('click', actions.hideRole);
  root.querySelector('#answer-form')?.addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); if (confirm('仅保存本机且不可修改，继续吗？')) actions.selectAnswer(data.get('methodId'), data.get('clueId')); });
  root.querySelectorAll('[data-reveal]').forEach((element) => element.addEventListener('click', () => confirm('翻开后本局不可恢复，继续吗？') && actions.revealCard(element.dataset.reveal)));
  root.querySelector('#recall-markers')?.addEventListener('click', actions.recallMarkers);
  root.querySelector('#draw-event')?.addEventListener('click', actions.drawEvent);
  root.querySelectorAll('[data-replace]').forEach((element) => element.addEventListener('click', () => actions.replaceEvidence(element.dataset.type, element.dataset.replace)));
  root.querySelectorAll('[data-event]').forEach((element) => element.addEventListener('click', () => actions.toggleEvent(element.dataset.event, element.dataset.collapsed !== 'true')));
  root.querySelectorAll('[data-marker],[data-placed-marker]').forEach((element) => element.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/marker', element.dataset.marker || element.dataset.placedMarker)));
  root.querySelectorAll('.drop-slot').forEach((element) => { element.addEventListener('dragover', (event) => event.preventDefault()); element.addEventListener('drop', (event) => { event.preventDefault(); actions.placeMarker(event.dataTransfer.getData('text/marker'), element.dataset.evidence, element.dataset.option); }); });
  root.querySelector('#unused-zone')?.addEventListener('dragover', (event) => event.preventDefault());
  root.querySelector('#unused-zone')?.addEventListener('drop', (event) => { event.preventDefault(); actions.recallMarker(event.dataTransfer.getData('text/marker')); });
}

export function createRenderer(root, actions) {
  return (state) => {
    root.innerHTML = `${state.error ? `<div class="error">${escapeHtml(state.error)}</div>` : ''}${state.screen === 'home' ? home() : roomView(state)}${state.rulesVisible ? '<div class="modal"><div class="block block-white"><h2>游戏规则</h2><p>身份与手牌由服务器私密分配；选牌、翻牌、证据、效果牌和圆片仅保存在当前设备。</p><button id="close-rules">关闭</button></div></div>' : ''}`;
    root.querySelector('#rules')?.addEventListener('click', actions.toggleRules);
    root.querySelector('#close-rules')?.addEventListener('click', actions.toggleRules);
    bind(root, actions);
  };
}
