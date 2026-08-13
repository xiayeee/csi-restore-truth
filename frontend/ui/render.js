const roleNames = { witness: '目击者', killer: '凶手', accomplice: '帮凶', detective: '侦探' };
const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
}[character]));

function cardMarkup(card, category, own, actions) {
  const hidden = !card.name;
  return `<button class="card block-${category}" ${hidden || !own || card.revealed ? 'disabled' : ''} data-reveal="${card.id}">
    <b>${hidden ? '未公开' : escapeHtml(card.name)}</b><span>${card.revealed ? '已公开' : category === 'method' ? '手段' : '线索'}</span>
  </button>`;
}

function home() {
  return `<main class="home-layout">
    <section class="block block-blue"><h1>犯罪现场 CSI：还原真相</h1><p>Plan 2 纯色色块功能预览</p></section>
    <form id="create-form" class="block block-green"><h2>创建房间</h2><label>昵称<input name="nickname" maxlength="20" required></label><button>创建</button></form>
    <form id="join-form" class="block block-orange"><h2>加入房间</h2><label>昵称<input name="nickname" maxlength="20" required></label><label>房间号<input name="roomCode" inputmode="numeric" required></label><button>加入</button></form>
  </main>`;
}

function lobby(room, me) {
  return `<section class="block block-blue"><h2>玩家大厅 · 房间 ${room.code}</h2><p>${room.players.length}/10 人</p></section>
    <section class="player-list">${room.players.map((player) => `<div class="block block-gray"><b>${escapeHtml(player.nickname)}</b> ${player.isHost ? '（房主）' : ''}<span>${player.online ? '在线' : '离线'}</span></div>`).join('')}</section>
    <section class="block block-green">${me.isHost ? `<button id="start-game" ${room.players.length < 4 ? 'disabled' : ''}>开始对局</button>` : '<p>等待房主开始</p>'}</section>`;
}

function handPanel(room, me) {
  if (me.role === 'witness') return '';
  const own = me.hand;
  const answerSelector = me.role === 'killer' && !room.answerSelected ? `<form id="answer-form" class="block block-purple"><h3>秘密选择案件答案</h3>
    <label>正确手段<select name="methodId">${own.methods.map((card) => `<option value="${card.id}">${card.name}</option>`).join('')}</select></label>
    <label>正确线索<select name="clueId">${own.clues.map((card) => `<option value="${card.id}">${card.name}</option>`).join('')}</select></label><button>确认后不可修改</button></form>` : '';
  return `${answerSelector}<section class="block block-red"><h3>我的手段卡</h3><div class="cards">${own.methods.map((card) => cardMarkup(card, 'method', true)).join('')}</div></section>
  <section class="block block-yellow"><h3>我的线索卡</h3><div class="cards">${own.clues.map((card) => cardMarkup(card, 'clue', true)).join('')}</div></section>`;
}

function evidencePanel(room, me) {
  const witness = me.role === 'witness';
  return `<section class="block block-black"><h3>公共证据</h3><div class="evidence-grid">${room.publicEvidence.map((card) => {
    const marker = Object.entries(room.markers).find(([, position]) => position?.evidenceId === card.id);
    return `<div class="evidence" data-evidence="${card.id}"><b>${escapeHtml(card.name)}</b><span>${card.type}</span>${marker ? `<i class="marker-on-card" style="left:${marker[1].x * 100}%;top:${marker[1].y * 100}%">${marker[0]}</i>` : ''}
    ${witness && card.type !== 'cause' ? `<button data-replace="${card.id}" data-type="${card.type}">随机替换</button>` : ''}</div>`;
  }).join('')}</div></section>
  ${witness ? `<section class="block block-red"><h3>标志物</h3><div class="markers">${[1,2,3,4,5,6].map((number) => `<button draggable="true" data-marker="${number}">${number}</button>`).join('')}</div><button id="recall-markers">收回全部</button></section>
  <section class="block block-purple"><h3>事件牌库（剩余 ${room.eventDeckCount}）</h3><button id="draw-event" ${room.eventDeckCount === 0 ? 'disabled' : ''}>随机抽取事件牌</button></section>` : ''}
  <section class="events">${room.drawnEvents.map((event) => `<article class="block block-orange"><button data-event="${event.id}" data-collapsed="${event.collapsed}">${event.collapsed ? `展开：${escapeHtml(event.name)}` : `缩小：${escapeHtml(event.name)}`}</button>${event.collapsed ? '' : `<p>${escapeHtml(event.description)}</p>`}</article>`).join('')}</section>`;
}

function roomView(state, actions) {
  const { room } = state;
  if (!room) return '<main><p>正在同步房间…</p></main>';
  const me = room.players.find((player) => player.id === state.session.playerId);
  if (!me) return '<main><p>席位不存在</p></main>';
  const roleModal = state.roleVisible ? `<div class="modal"><div class="block block-purple"><h2>${roleNames[me.role] || '等待分配'}</h2><p>这是你的私密身份。</p><button id="hide-role">一键隐藏身份</button></div></div>` : '';
  return `<header class="block block-blue"><b>房间 ${room.code}</b><span>连接：${state.connection}</span><button id="show-role">查看身份</button><button id="rules">规则</button></header>
  <main>${room.status === 'lobby' ? lobby(room, me) : `<section class="block block-gray"><h2>${escapeHtml(me.nickname)}</h2><p>身份状态：${me.roleViewed ? '已查看' : '未查看'} · 答案：${room.answerSelected ? '已确认' : '待凶手确认'}</p>${room.answer ? `<p>案件答案：${escapeHtml(room.answer.method.name)} + ${escapeHtml(room.answer.clue.name)}</p>` : ''}</section>${handPanel(room, me)}${evidencePanel(room, me)}`}</main>${roleModal}`;
}

function bind(root, state, actions) {
  root.querySelector('#create-form')?.addEventListener('submit', (event) => { event.preventDefault(); actions.createRoom(new FormData(event.currentTarget).get('nickname')); });
  root.querySelector('#join-form')?.addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); actions.joinRoom(data.get('roomCode'), data.get('nickname')); });
  root.querySelector('#start-game')?.addEventListener('click', actions.start);
  root.querySelector('#show-role')?.addEventListener('click', actions.showRole);
  root.querySelector('#hide-role')?.addEventListener('click', actions.hideRole);
  root.querySelector('#rules')?.addEventListener('click', actions.toggleRules);
  root.querySelector('#answer-form')?.addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); if (confirm('答案确认后不能修改，是否继续？')) actions.selectAnswer(data.get('methodId'), data.get('clueId')); });
  root.querySelectorAll('[data-reveal]').forEach((element) => element.addEventListener('click', () => { if (confirm('卡牌翻开后不能恢复，是否继续？')) actions.revealCard(element.dataset.reveal); }));
  root.querySelector('#recall-markers')?.addEventListener('click', actions.recallMarkers);
  root.querySelector('#draw-event')?.addEventListener('click', actions.drawEvent);
  root.querySelectorAll('[data-replace]').forEach((element) => element.addEventListener('click', () => actions.replaceEvidence(element.dataset.type, element.dataset.replace)));
  root.querySelectorAll('[data-event]').forEach((element) => element.addEventListener('click', () => actions.toggleEvent(element.dataset.event, element.dataset.collapsed !== 'true')));
  root.querySelectorAll('[data-marker]').forEach((element) => element.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/marker', element.dataset.marker)));
  root.querySelectorAll('[data-evidence]').forEach((element) => {
    element.addEventListener('dragover', (event) => event.preventDefault());
    element.addEventListener('drop', (event) => {
      event.preventDefault(); const rect = element.getBoundingClientRect();
      actions.placeMarker(event.dataTransfer.getData('text/marker'), element.dataset.evidence, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
    });
  });
}

export function createRenderer(root, actions) {
  return (state) => {
    root.innerHTML = `${state.error ? `<div class="error">${escapeHtml(state.error)}</div>` : ''}${state.screen === 'home' ? home() : roomView(state, actions)}${state.rulesVisible ? '<div class="modal"><div class="block block-white"><h2>规则占位</h2><p>完整规则来自 docs/gdd.md；Plan 3 替换正式档案弹窗。</p><button id="close-rules">关闭</button></div></div>' : ''}`;
    root.querySelector('#close-rules')?.addEventListener('click', actions.toggleRules);
    bind(root, state, actions);
  };
}
