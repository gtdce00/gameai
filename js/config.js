/**
 * CODE QUEST: ภารกิจนักคิด — Central Configuration
 * ตั้งค่าจุดเดียวสำหรับทั้งระบบ
 */
const CONFIG = {
  gameName: 'CODE QUEST: ภารกิจนักคิด',
  version: '1.1.1',
  testVersion: 'CT-P5-v1',
  grade: 'ป.5',

  /** true = บังคับลำดับด่าน 1→10 ไม่แสดงเฉลยระหว่างเล่น */
  RESEARCH_MODE: true,

  /** true = ใช้ LocalStorage + นักเรียนจำลอง ไม่ส่ง Google Sheets */
  DEMO_MODE: false,

  /** ใส่ URL ของ Google Apps Script Web App หลัง Deploy */
  GAS_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbyqV47UajqwSEtQYodQPhnK2sGKXpS09jUItUCF_cQ9by_k4VwVME4PcUDI1vR7Bff4BA/exec',

  teacherPassword: 'teacher2026',

  storagePrefix: 'codequest_',
  sessionKey: 'codequest_session',
  queueKey: 'codequest_sync_queue',

  statuses: {
    NOT_STARTED: 'NOT_STARTED',
    PRETEST_COMPLETED: 'PRETEST_COMPLETED',
    PLAYING: 'PLAYING',
    GAME_COMPLETED: 'GAME_COMPLETED',
    POSTTEST_COMPLETED: 'POSTTEST_COMPLETED'
  },

  pages: {
    home: 'home',
    login: 'login',
    pretest: 'pretest',
    game: 'game',
    posttest: 'posttest',
    result: 'result',
    dashboard: 'dashboard',
    index: 'home'
  },

  /** ไฟล์แยก (โหมดเก่า) — SPA ใช้ hash แทน */
  pageFiles: {
    home: 'index.html',
    login: 'login.html',
    pretest: 'pretest.html',
    game: 'game.html',
    posttest: 'posttest.html',
    result: 'result.html',
    dashboard: 'dashboard.html'
  },

  ctSkills: {
    CT1: { id: 'CT1', name: 'Decomposition', nameTh: 'การแยกส่วนประกอบ' },
    CT2: { id: 'CT2', name: 'Pattern Recognition', nameTh: 'การหารูปแบบ' },
    CT3: { id: 'CT3', name: 'Abstraction', nameTh: 'การคิดเชิงนามธรรม' },
    CT4: { id: 'CT4', name: 'Algorithmic Thinking', nameTh: 'การคิดเชิงอัลกอริทึม' },
    CT5: { id: 'CT5', name: 'Debugging', nameTh: 'การแก้จุดบกพร่อง' }
  },

  scoring: {
    testTotal: 30,
    levelMaxScore: 100
  }
};

/** สถานะนักเรียน → หน้า/view ที่ต้องไปต่อ */
function getRouteForStatus(status) {
  const S = CONFIG.statuses;
  switch (status) {
    case S.GAME_COMPLETED:
    case S.POSTTEST_COMPLETED:
      return 'result';
    case S.NOT_STARTED:
    case S.PRETEST_COMPLETED:
    case S.PLAYING:
    default:
      return 'game';
  }
}

function generateEventId() {
  return 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
}

function generateSessionId() {
  return 'ses_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
}
