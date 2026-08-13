import { getState, saveSession, update } from './store.js';

export function createActions(network) {
  const attempt = async (work) => {
    try { update({ error: '' }); await work(); }
    catch (error) { update({ error: error.message }); }
  };
  const connect = (credentials) => {
    saveSession(credentials);
    update({ screen: 'room' });
    network.connect(credentials);
  };
  return {
    createRoom: (nickname) => attempt(async () => connect(await network.createRoom(nickname))),
    joinRoom: (roomCode, nickname) => attempt(async () => connect(await network.joinRoom(roomCode.trim(), nickname))),
    reconnect: () => { const { session } = getState(); if (session) connect(session); },
    start: () => attempt(() => network.emit('game:start')),
    showRole: () => attempt(async () => { update({ roleVisible: true }); await network.emit('role:viewed', { viewed: true }); }),
    hideRole: () => update({ roleVisible: false }),
    revealCard: (cardId) => attempt(() => network.emit('card:reveal', { cardId })),
    selectAnswer: (methodId, clueId) => attempt(() => network.emit('answer:select', { methodId, clueId })),
    placeMarker: (marker, evidenceId, x = 0.5, y = 0.5) => attempt(() => network.emit('marker:place', { marker, evidenceId, x, y })),
    recallMarkers: () => attempt(() => network.emit('marker:recall')),
    replaceEvidence: (type, currentId, replacementId) => attempt(() => network.emit('evidence:replace', { type, currentId, replacementId })),
    drawEvent: () => attempt(() => network.emit('event:draw')),
    toggleEvent: (eventId, collapsed) => attempt(() => network.emit('event:toggle', { eventId, collapsed })),
    toggleRules: () => update({ rulesVisible: !getState().rulesVisible }),
  };
}

