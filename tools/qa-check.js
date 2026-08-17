/**
 * CODE QUEST — professional QA gate
 * Run before every build/finish: node tools/qa-check.js
 * Exit 1 if any check fails.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const results = [];
let failed = 0;

function rel(p) {
  return path.join(root, p);
}
function read(p) {
  return fs.readFileSync(rel(p), 'utf8');
}
function exists(p) {
  return fs.existsSync(rel(p));
}
function check(id, name, ok, detail) {
  results.push({ id, name, ok: !!ok, detail: detail || '' });
  if (!ok) failed += 1;
  const mark = ok ? 'PASS' : 'FAIL';
  console.log(`[${mark}] ${id}  ${name}${detail ? ' — ' + detail : ''}`);
}

const jsFiles = [
  'js/config.js', 'js/storage.js', 'js/router.js',
  'js/demo-data.js', 'js/api.js', 'js/auth.js', 'js/login.js',
  'js/levels.js', 'js/level-art.js', 'js/game.js', 'js/result.js',
  'js/dashboard.js', 'js/spa.js'
];

jsFiles.forEach((file) => {
  const r = spawnSync(process.execPath, ['--check', rel(file)], { encoding: 'utf8' });
  check('SYN-' + file.replace(/[\\/]/g, '_'), 'syntax ' + file, r.status === 0,
    r.status === 0 ? '' : (r.stderr || r.stdout || '').trim().slice(0, 180));
});

function loadScript(file, exportStmt) {
  const ctx = Object.create(null);
  vm.createContext(ctx);
  vm.runInContext(read(file) + '\n' + (exportStmt || ''), ctx, { filename: file });
  return ctx;
}

const levelsCtx = loadScript('js/levels.js', 'this.LEVELS = LEVELS;');
const still = loadScript('js/level-art.js', 'this.getLevelArt = getLevelArt;');
const cfg = loadScript('js/config.js', 'this.CONFIG = CONFIG; this.getRouteForStatus = getRouteForStatus;');

const levels = levelsCtx.LEVELS || [];

check('FLOW-START', 'ล็อกอินแล้วเข้าเกม ไม่เข้า Pre-test', cfg.getRouteForStatus('NOT_STARTED') === 'game');
check('FLOW-DONE', 'ผ่านครบ 10 ด่านไปหน้าผลสรุป ไม่เข้า Post-test', cfg.getRouteForStatus('GAME_COMPLETED') === 'result');

check('L-10', 'มี 10 ด่าน', levels.length === 10, 'พบ ' + levels.length);
levels.forEach((lv) => {
  const steps = (lv.puzzle && lv.puzzle.steps) || [];
  const correct = (lv.puzzle && lv.puzzle.correct) || [];
  const stepIds = steps.map((s) => s.id);
  const unique = new Set(stepIds).size === stepIds.length;
  check('L' + lv.id + '-P', 'ด่าน ' + lv.id + ' puzzle ids ตรงกับ correct',
    unique && correct.length === steps.length && correct.every((id) => stepIds.includes(id)));
  const leak = steps.some((s) => /^\s*\d+\)/.test(s.text || ''));
  check('L' + lv.id + '-LEAK', 'ด่าน ' + lv.id + ' ข้อความขั้นไม่บอกลำดับถูก', !leak);
});

let stillOk = true;
const stillMissing = [];
for (let i = 1; i <= 10; i++) {
  const svg = still.getLevelArt(i);
  if (!svg || !String(svg).includes('<svg')) {
    stillOk = false;
    stillMissing.push(i);
  }
}
check('STILL-10', 'ภาพนิ่ง SVG ครบ 10 ด่าน', stillOk, stillMissing.length ? 'ขาดด่าน ' + stillMissing.join(',') : '');

const appHtml = read('app.html');
const gameHtml = read('game.html');
check('UI-STILL', 'app.html ใช้ภาพนิ่ง ไม่ใช้ canvas เดิน', appHtml.includes('id="levelStill"') && !appHtml.includes('id="gameCanvas"'));
check('UI-STILL-G', 'game.html ใช้ภาพนิ่ง', gameHtml.includes('id="levelStill"') && !gameHtml.includes('id="gameCanvas"'));
check('NO-PRE', 'หน้าแรกไม่ชวนทำ Pre-test', !appHtml.includes('แบบทดสอบก่อนเรียน'));
check('NO-POST', 'Hub ไม่ส่งไป Post-test', !appHtml.includes('ไปทำ Post-test') && !gameHtml.includes('posttest.html'));
check('NO-TEST-JS', 'โปรแกรมหลักไม่โหลด test.js', !appHtml.includes('js/test.js'));
check('PRE-REDIR', 'pretest.html ส่งกลับโปรแกรม', read('pretest.html').includes('CODE-QUEST.html'));
check('POST-REDIR', 'posttest.html ส่งกลับโปรแกรม', read('posttest.html').includes('CODE-QUEST.html'));

const htmlNeedRouter = ['game.html', 'result.html', 'dashboard.html', 'login.html', 'app.html'];
htmlNeedRouter.forEach((file) => {
  const html = read(file);
  check('RTR-' + file, file + ' โหลด router.js', html.includes('js/router.js'));
});

check('NAV', 'หน้าเกมโหลด level-art.js', gameHtml.includes('js/level-art.js') && appHtml.includes('js/level-art.js'));

const summary = {
  passed: results.filter((r) => r.ok && !r.warn).length,
  warned: results.filter((r) => r.warn).length,
  failed: results.filter((r) => !r.ok).length,
  total: results.length,
  failures: results.filter((r) => !r.ok),
  warnings: results.filter((r) => r.warn)
};
fs.writeFileSync(rel('tools/qa-last-report.json'), JSON.stringify({ when: new Date().toISOString(), ...summary, results }, null, 2));
console.log('');
console.log('QA ' + summary.passed + '/' + summary.total + ' passed, ' + summary.warned + ' warned, ' + summary.failed + ' failed');
if (failed) {
  process.exit(1);
}
