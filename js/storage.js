/**
 * LocalStorage helpers + offline sync queue
 */
const AppUI = {
  showLoading(show) {
    const el = document.getElementById('loading');
    if (el) el.classList.toggle('hidden', !show);
  },
  showAlert(id, message, type = 'error') {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = message;
    el.className = 'alert alert-' + type;
    el.classList.remove('hidden');
  },
  hideAlert(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }
};

const Storage = {
  key(name) {
    return CONFIG.storagePrefix + name;
  },

  get(name, fallback = null) {
    try {
      const raw = localStorage.getItem(this.key(name));
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  set(name, value) {
    localStorage.setItem(this.key(name), JSON.stringify(value));
  },

  remove(name) {
    localStorage.removeItem(this.key(name));
  },

  getSession() {
    return this.get('session', null);
  },

  setSession(session) {
    this.set('session', session);
  },

  clearSession() {
    this.remove('session');
  },

  getTeacherSession() {
    return this.get('teacher_session', null);
  },

  setTeacherSession(data) {
    this.set('teacher_session', data);
  },

  clearTeacherSession() {
    this.remove('teacher_session');
  },

  /** Offline queue for GAS sync */
  enqueue(event) {
    const q = this.get('sync_queue', []);
    q.push({ ...event, queuedAt: Date.now() });
    this.set('sync_queue', q);
  },

  getQueue() {
    return this.get('sync_queue', []);
  },

  setQueue(q) {
    this.set('sync_queue', q);
  }
};
