import './config.js';
import { createNetwork } from './network/client.js';
import { createActions } from './game/actions.js';
import { getState, subscribe, update } from './game/store.js';
import { createRenderer } from './ui/render.js';

const network = createNetwork(
  (room) => update({ room, screen: 'room', error: '' }),
  (connection, error = '') => update({ connection, error }),
);
const actions = createActions(network);
const render = createRenderer(document.querySelector('#app'), actions);
subscribe(render);
render(getState());
if (getState().session) actions.reconnect();

