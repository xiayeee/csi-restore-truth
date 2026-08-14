import { clearSession, getState, saveSession, update } from './store.js';
import { clearRoomLocal, replaceWitnessEvidence, saveLocalGame } from './localGame.js';
import { createPreviewPatch } from '../ui/preview.js';

export function createActions(network) {
  const previewView = (view) => update(createPreviewPatch(view));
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
    openEntry: () => getState().previewMode ? previewView('entry') : update({ screen: 'home' }),
    backToCover: () => getState().previewMode ? previewView('cover') : update({ screen: 'cover', uiModal: null }),
    createRoom: (nickname) => getState().previewMode ? previewView('lobby') : attempt(async () => connect(await network.createRoom(nickname))),
    joinRoom: (roomCode, nickname) => getState().previewMode ? previewView('lobby') : attempt(async () => connect(await network.joinRoom(roomCode.trim(), nickname))),
    reconnect: () => { const { session } = getState(); if (session) connect(session); },
    start: () => getState().previewMode ? previewView('identity') : attempt(() => network.emit('game:start')),
    endGame: () => getState().previewMode ? previewView('lobby') : attempt(() => network.emit('game:end')),
    dissolveRoom: () => getState().previewMode ? previewView('cover') : attempt(() => network.emit('room:dissolve')),
    leaveRoom: () => getState().previewMode ? previewView('entry') : attempt(async () => {
      const code = getState().room?.code;
      await network.emit('room:leave');
      network.disconnect();
      if (code) clearRoomLocal(code);
      clearSession();
      update({ screen: 'home', connection: 'idle', error: '' });
    }),
    showRole: () => {
      updateLocal((local) => { local.roleViewed = true; });
      update({ roleVisible: true });
    },
    refreshRoom: () => getState().previewMode ? update({ error: '' }) : attempt(() => network.emit('room:refresh')),
    hideRole: () => {
      updateLocal((local) => { local.roleHidden = true; });
      update({ roleVisible: false, ...(getState().previewMode ? { previewView: 'suspect' } : {}) });
      if (!getState().previewMode) attempt(() => network.emit('identity:viewed'));
    },
    revealCard: (cardId) => updateLocal((local) => { if (!local.revealedIds.includes(cardId)) local.revealedIds.push(cardId); }),
    revealEvidence: (cardId) => updateLocal((local) => { if (!local.witness.revealedEvidenceIds.includes(cardId)) local.witness.revealedEvidenceIds.push(cardId); }),
    selectAnswerCard: (type, cardId) => updateLocal((local) => {
      if (local.selectedAnswer) return;
      if (!local.answerDraft) local.answerDraft = { methodId: null, clueId: null };
      const key = type === 'method' ? 'methodId' : 'clueId';
      local.answerDraft[key] = local.answerDraft[key] === cardId ? null : cardId;
    }),
    confirmAnswer: () => updateLocal((local) => {
      if (local.selectedAnswer || !local.answerDraft?.methodId || !local.answerDraft?.clueId) return;
      local.selectedAnswer = { ...local.answerDraft };
      local.answerDraft = { methodId: null, clueId: null };
    }),
    placeMarker: (marker, evidenceId, optionIndex) => updateLocal((local) => {
      const markers = local.witness.markers;
      Object.keys(markers).forEach((number) => {
        if (markers[number]?.evidenceId === evidenceId) markers[number] = null;
      });
      markers[marker] = { evidenceId, optionIndex: Number(optionIndex) };
      local.witness.selectedMarker = null;
    }),
    selectMarker: (marker) => updateLocal((local) => { local.witness.selectedMarker = local.witness.selectedMarker === marker ? null : marker; }),
    recallMarker: (marker) => updateLocal((local) => { local.witness.markers[marker] = null; if (local.witness.selectedMarker === marker) local.witness.selectedMarker = null; }),
    recallMarkers: () => updateLocal((local) => { Object.keys(local.witness.markers).forEach((key) => { local.witness.markers[key] = null; }); local.witness.selectedMarker = null; }),
    openReplacement: (type, currentId) => update({ uiModal: { type: 'replacement', cardType: type, currentId } }),
    drawScene: () => updateLocal((local) => {
      const card = local.witness.sceneDeck.shift();
      if (card) local.witness.drawnScenes.push(card);
    }),
    replaceEvidence: (type, currentId, replacementId) => {
      updateLocal((local) => replaceWitnessEvidence(local, type, currentId, replacementId));
      update({ uiModal: null });
    },
    drawEvent: () => {
      let drawnId = null;
      updateLocal((local) => {
      const card = local.witness.eventDeck.shift();
        if (card) { drawnId = card.id; local.witness.drawnEvents.push({ ...card, revealed: true, collapsed: true }); }
      });
      if (drawnId) update({ uiModal: { type: 'event-detail', eventId: drawnId } });
    },
    openEvent: (eventId) => update({ uiModal: { type: 'event-detail', eventId } }),
    openCardDetail: (cardId) => update({ uiModal: { type: 'card-detail', cardId } }),
    closeModal: () => update({ uiModal: null }),
    returnToWaiting: () => update({ screen: 'waiting', uiModal: null }),
    resumeGame: () => update({ screen: 'room' }),
    leaveLocal: () => { if (getState().previewMode) return previewView('cover'); const code = getState().room?.code; if (code) clearRoomLocal(code); clearSession(); },
    previewView,
    toggleRules: () => update({ rulesVisible: !getState().rulesVisible }),
  };
}
