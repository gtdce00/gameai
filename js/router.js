/**
 * SPA Router — รวมทุกหน้าเป็นโปรแกรมเดียว
 */
const Router = {
  current: null,
  _hooks: {},
  _hashListening: false,

  init() {
    if (this._hashListening) return;
    this._hashListening = true;
    window.addEventListener('hashchange', () => this._fromHash());
  },

  on(view, fn) {
    this._hooks[view] = fn;
  },

  go(view) {
    if (!view) view = 'home';
    view = this.normalize(view);
    if (view === 'pretest' || view === 'posttest') view = 'game';
    this.init();
    // แสดงหน้าทันที แล้วค่อย sync hash (กัน hash เก่าพาไปข้อสอบ)
    this._show(view);
    const nextHash = '#' + view;
    if (location.hash !== nextHash) {
      history.replaceState(null, '', this._urlWithHash(view));
    }
  },

  normalize(route) {
    if (!route) return 'home';
    const map = {
      'index.html': 'home',
      'login.html': 'login',
      'pretest.html': 'pretest',
      'game.html': 'game',
      'posttest.html': 'posttest',
      'result.html': 'result',
      'dashboard.html': 'dashboard'
    };
    if (map[route]) return map[route];
    return String(route).replace(/\.html$/, '').replace(/^#/, '');
  },

  _urlWithHash(view) {
    const base = String(location.href).replace(/#.*$/, '');
    return base + '#' + view;
  },

  _fromHash() {
    const view = this.normalize((location.hash || '#home').slice(1) || 'home');
    this._show(view);
  },

  _show(view) {
    if (view === 'pretest' || view === 'posttest') view = 'game';
    const mapped = view;
    document.querySelectorAll('[data-view]').forEach((el) => {
      el.classList.toggle('hidden', el.getAttribute('data-view') !== mapped);
    });
    this.current = view;
    window.scrollTo(0, 0);
    if (this._hooks[view]) {
      try {
        this._hooks[view]();
      } catch (err) {
        console.error(err);
      }
    }
  },

  /**
   * เริ่มโปรแกรม — ใช้ defaultView เสมอ ไม่ตาม hash เก่า
   */
  start(defaultView) {
    this.init();
    this.go(defaultView || 'home');
  }
};

/** navigate helper — SPA ใช้ Router, หน้าแยกไฟล์ใช้ location */
function navigateTo(route) {
  if (typeof Router !== 'undefined' && document.querySelector('[data-view]')) {
    Router.go(route);
    return;
  }
  const view = (typeof Router !== 'undefined')
    ? Router.normalize(route)
    : String(route).replace(/\.html$/, '');
  const files = (typeof CONFIG !== 'undefined' && CONFIG.pageFiles) ? CONFIG.pageFiles : {};
  const file = files[view] || (view + '.html');
  window.location.href = file;
}
