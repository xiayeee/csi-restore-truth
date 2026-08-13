import './config.js';
import { createNetwork } from './network/client.js';
import { createActions } from './game/actions.js';
import { getState, subscribe, update, clearSession } from './game/store.js';
import { clearRoomLocal, loadLocalGame } from './game/localGame.js';
import { createRenderer } from './ui/render.js';

const network = createNetwork(
  (room) => {
    if (room.status === 'lobby') clearRoomLocal(room.code);
    const screen = getState().screen === 'waiting' && room.status === 'playing' ? 'waiting' : 'room';
    update({ room, localGame: loadLocalGame(room, getState().session.playerId), screen, error: '', roleVisible: false, uiModal: null });
  },
  (connection, error = '') => update({ connection, error }),
  ({ message }) => {
    if (getState().session?.roomCode) clearRoomLocal(getState().session.roomCode);
    clearSession();
    update({ error: message });
  },
);
const actions = createActions(network);
const render = createRenderer(document.querySelector('#app'), actions);
subscribe(render);
render(getState());
if (getState().previewMode) {
  document.body.classList.add('preview-mode');
  actions.previewView('cover');
} else if (getState().session) actions.reconnect();
