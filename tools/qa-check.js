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
  'js/levels.js', 'js/level-art.js', 'js/platformer.js', 'js/game.js',
  'js/result.js', 'js/dashboard.js', 'js/spa.js'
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
const cfg = loadScript('js/config.js', 'this.CONFIG = CONFIG; this.getRouteForStatus = getRouteForStatus;');
const platSrc = read('js/platformer.js');
const levels = levelsCtx.LEVELS || [];

check('FLOW-START', 'ล็อกอินแล้วเข้าเกม ไม่เข้า Pre-test', cfg.getRouteForStatus('NOT_STARTED') === 'game');
check('FLOW-DONE', 'ผ่านครบ 10 ด่านไปหน้าผลสรุป ไม่เข้า Post-test', cfg.getRouteForStatus('GAME_COMPLETED') === 'result');
check('PHYS-SLOW', 'เดินช้า max 1.55', /max = 1\.55/.test(platSrc));
check('PHYS-JUMP', 'กระโดดมาริโอ้ กดค้างแรงโน้มถ่วงต่ำ', /grav = jump \? 0\.28 : 0\.72/.test(platSrc) && /p\.vy = -7\.6/.test(platSrc));
check('PHYS-PNG', 'โหลดแอสเซ็ตจาก assets/fg', platSrc.includes('assets/fg/ground.png') && platSrc.includes('assets/fg/door.png'));

check('L-10', 'มี 10 ด่าน', levels.length === 10, 'พบ ' + levels.length);
check('NO-REQ-COIN', 'ด่านไม่บังคับเก็บเหรียญ', levels.every((lv) => !lv.requireCoins));

const fgNeed = ['ground.png', 'brick.png', 'spike.png', 'star.png', 'door.png', 'bg.png', 'tree.png'];
fgNeed.forEach((name) => {
  check('FG-' + name.replace('.', '_'), 'มีแอสเซ็ต ' + name, exists('assets/fg/' + name));
});

levels.forEach((lv) => {
  const steps = (lv.puzzle && lv.puzzle.steps) || [];
  const correct = (lv.puzzle && lv.puzzle.correct) || [];
  const stepIds = steps.map((s) => s.id);
  const unique = new Set(stepIds).size === stepIds.length;
  check('L' + lv.id + '-P', 'ด่าน ' + lv.id + ' puzzle ids ตรงกับ correct',
    unique && correct.length === steps.length && correct.every((id) => stepIds.includes(id)));
  const leak = steps.some((s) => /^\s*\d+\)/.test(s.text || ''));
  check('L' + lv.id + '-LEAK', 'ด่าน ' + lv.id + ' ข้อความขั้นไม่บอกลำดับถูก', !leak);

  const world = lv.world || [];
  const widths = world.map((r) => r.length);
  const sameW = widths.length && widths.every((w) => w === widths[0]);
  check('L' + lv.id + '-W', 'ด่าน ' + lv.id + ' แถวยาวเท่ากัน', sameW, sameW ? widths[0] + ' ช่อง' : widths.join(','));
  const map = world.join('\n');
  check('L' + lv.id + '-SD', 'ด่าน ' + lv.id + ' มี S และ D', map.includes('S') && map.includes('D'));

  const ground = world[world.length - 1] || '';
  let maxGap = 0, gap = 0;
  for (let i = 0; i < ground.length; i++) {
    if (ground[i] !== '#') { gap += 1; maxGap = Math.max(maxGap, gap); }
    else gap = 0;
  }
  check('L' + lv.id + '-GAP', 'ด่าน ' + lv.id + ' หลุมพื้นไม่เกิน 2 ช่อง', maxGap <= 2, 'กว้างสุด ' + maxGap);

  const cols = widths[0] || 0;
  const rows = world.length;
  let coinOk = true;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (world[y][x] !== 'C') continue;
      let reach = false;
      for (let dy = 1; dy <= 2; dy++) {
        const yy = y + dy;
        if (yy < rows && (world[yy][x] === '#' || world[yy][x] === '=' || world[yy][x] === '?')) reach = true;
      }
      if (!reach) coinOk = false;
    }
  }
  check('L' + lv.id + '-COIN', 'ด่าน ' + lv.id + ' เหรียญอยู่เหนือพื้น/แท่นไม่เกิน 2 ช่อง', coinOk);
});

const appHtml = read('app.html');
const gameHtml = read('game.html');
check('UI-CANVAS', 'app.html มี canvas เดิน', appHtml.includes('id="gameCanvas"'));
check('UI-CANVAS-G', 'game.html มี canvas เดิน', gameHtml.includes('id="gameCanvas"'));
check('UI-PAD', 'มีปุ่มซ้าย ขวา กระโดด', appHtml.includes('id="padLeft"') && appHtml.includes('id="padJump"') && appHtml.includes('id="padRight"'));
check('UI-PAD-G', 'game.html มีปุ่มสัมผัส', gameHtml.includes('id="padJump"'));
check('JS-ORDER', 'app.html โหลด platformer.js ก่อน game.js',
  appHtml.indexOf('js/platformer.js') >= 0 && appHtml.indexOf('js/platformer.js') < appHtml.indexOf('js/game.js'));
check('JS-ORDER-G', 'game.html โหลด platformer.js ก่อน game.js',
  gameHtml.indexOf('js/platformer.js') >= 0 && gameHtml.indexOf('js/platformer.js') < gameHtml.indexOf('js/game.js'));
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
