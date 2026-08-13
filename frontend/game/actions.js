import { clearSession, getState, saveSession, update } from './store.js';
import { clearRoomLocal, replaceWitnessEvidence, saveLocalGame } from './localGame.js';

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
  const updateLocal = (mutate) => {
    const { room, session, localGame } = getState();
    if (!localGame) return;
    const next = structuredClone(localGame);
    mutate(next);
    saveLocalGame(room, session.playerId, next);
    update({ localGame: next });
  };
  return {
    createRoom: (nickname) => attempt(async () => connect(await network.createRoom(nickname))),
    joinRoom: (roomCode, nickname) => attempt(async () => connect(await network.joinRoom(roomCode.trim(), nickname))),
    reconnect: () => { const { session } = getState(); if (session) connect(session); },
    start: () => attempt(() => network.emit('game:start')),
    endGame: () => attempt(() => network.emit('game:end')),
    dissolveRoom: () => attempt(() => network.emit('room:dissolve')),
    showRole: () => { updateLocal((local) => { local.roleViewed = true; }); update({ roleVisible: true }); },
    hideRole: () => { updateLocal((local) => { local.roleHidden = true; }); update({ roleVisible: false }); },
    revealCard: (cardId) => updateLocal((local) => { if (!local.revealedIds.includes(cardId)) local.revealedIds.push(cardId); }),
    selectAnswer: (methodId, clueId) => updateLocal((local) => { if (!local.selectedAnswer) local.selectedAnswer = { methodId, clueId }; }),
    placeMarker: (marker, evidenceId, optionIndex) => updateLocal((local) => {
      const markers = local.witness.markers;
      Object.keys(markers).forEach((number) => {
        if (markers[number]?.evidenceId === evidenceId && markers[number]?.optionIndex === optionIndex) markers[number] = null;
      });
      markers[marker] = { evidenceId, optionIndex: Number(optionIndex) };
    }),
    recallMarker: (marker) => updateLocal((local) => { local.witness.markers[marker] = null; }),
    recallMarkers: () => updateLocal((local) => { Object.keys(local.witness.markers).forEach((key) => { local.witness.markers[key] = null; }); }),
    replaceEvidence: (type, currentId) => updateLocal((local) => replaceWitnessEvidence(local, type, currentId)),
    drawEvent: () => updateLocal((local) => {
      const card = local.witness.eventDeck.shift();
      if (card) local.witness.drawnEvents.push({ ...card, collapsed: false });
    }),
    toggleEvent: (eventId, collapsed) => updateLocal((local) => { const event = local.witness.drawnEvents.find((item) => item.id === eventId); if (event) event.collapsed = collapsed; }),
    leaveLocal: () => { const code = getState().room?.code; if (code) clearRoomLocal(code); clearSession(); },
    toggleRules: () => update({ rulesVisible: !getState().rulesVisible }),
  };
}
