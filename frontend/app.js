import './config.js';
import { createNetwork } from './network/client.js';
import { createActions } from './game/actions.js';
import { getState, subscribe, update, clearSession } from './game/store.js';
import { clearRoomLocal, loadLocalGame } from './game/localGame.js';
import { createRenderer } from './ui/render.js';

const network = createNetwork(
  (room) => {
    if (room.status === 'lobby') clearRoomLocal(room.code);
    update({ room, localGame: loadLocalGame(room, getState().session.playerId), screen: 'room', error: '', roleVisible: false });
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
if (getState().session) actions.reconnect();
