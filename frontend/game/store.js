const listeners = new Set();
const state = {
  screen: 'home',
  session: JSON.parse(localStorage.getItem('csi-session') || 'null'),
  room: null,
  connection: 'idle',
  error: '',
  roleVisible: false,
  rulesVisible: false,
  localGame: null,
};

export function getState() { return state; }
export function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function update(patch) { Object.assign(state, patch); listeners.forEach((listener) => listener(state)); }
export function saveSession(session) {
  localStorage.setItem('csi-session', JSON.stringify(session));
  update({ session });
}
export function clearSession() {
  localStorage.removeItem('csi-session');
  update({ session: null, room: null, localGame: null, screen: 'home', roleVisible: false });
}
export function clearError() { update({ error: '' }); }
