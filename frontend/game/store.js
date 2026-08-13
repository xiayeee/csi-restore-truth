const listeners = new Set();
const previewMode = new URLSearchParams(window.location.search).get('preview') === '1';
const state = {
  screen: previewMode ? 'cover' : JSON.parse(localStorage.getItem('csi-session') || 'null') ? 'room' : 'cover',
  session: previewMode ? null : JSON.parse(localStorage.getItem('csi-session') || 'null'),
  room: null,
  connection: 'idle',
  error: '',
  roleVisible: false,
  rulesVisible: false,
  uiModal: null,
  localGame: null,
  previewMode,
  previewView: previewMode ? 'cover' : null,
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
  update({ session: null, room: null, localGame: null, screen: 'cover', roleVisible: false, rulesVisible: false, uiModal: null });
}
export function clearError() { update({ error: '' }); }
