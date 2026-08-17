/**
 * CODE QUEST — Google Apps Script Backend
 * Deploy as Web App: Execute as Me, Who has access: Anyone
 *
 * Spreadsheet must contain sheets:
 * Students, PreTest, GameProgress, PostTest, Summary, Settings, Events
 */

/** ถ้ามี config.gs อยู่แล้ว ค่านี้จะถูกใช้เมื่อ config ว่าง/ผิด */
var APP_CONFIG = {
  gameName: 'CODE QUEST: ภารกิจนักคิด',
  version: '1.0.0',
  testVersion: 'CT-P5-v1',
  teacherPassword: 'teacher2026',
  researchMode: true,
  spreadsheetId: '1mwDY5Tvi8vkdvI_CYrNfYPCKJJzYWX2gX7ubRI225UM'
};

var ANSWER_KEY_SERVER = {
  1: 'B', 2: 'C', 3: 'B', 4: 'C', 5: 'B',
  6: 'B', 7: 'B', 8: 'B', 9: 'B', 10: 'A',
  11: 'B', 12: 'B', 13: 'C', 14: 'B', 15: 'B',
  16: 'B', 17: 'B', 18: 'B', 19: 'B', 20: 'B',
  21: 'B', 22: 'B', 23: 'B', 24: 'B', 25: 'A',
  26: 'A', 27: 'B', 28: 'A', 29: 'B', 30: 'A'
};

function doGet(e) {
  // ?api=1 → JSON health check
  if (e && e.parameter && String(e.parameter.api) === '1') {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        app: APP_CONFIG.gameName,
        version: APP_CONFIG.version,
        spreadsheetId: resolveSpreadsheetId_(),
        message: 'CODE QUEST API ready. Use POST with action payload.'
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // เปิดลิงก์ Web App → หน้าโปรแกรมเดียวสำหรับนักเรียน/ครู
  return HtmlService
    .createHtmlOutputFromFile('App')
    .setTitle('CODE QUEST: ภารกิจนักคิด')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const action = body.action;
    const payload = body.payload || {};
    const eventId = body.eventId || payload.eventId || Utilities.getUuid();

    if (isDuplicateEvent_(eventId)) {
      return json_({ ok: true, duplicate: true });
    }

    let result;
    switch (action) {
      case 'getStudent':
        result = getStudent(payload.studentId, payload.className, payload.number);
        break;
      case 'savePretest':
        result = savePretest(payload);
        break;
      case 'saveGameProgress':
        result = saveGameProgress(payload);
        break;
      case 'savePosttest':
        result = savePosttest(payload);
        break;
      case 'getStudentResult':
        result = getStudentSummary(payload.studentId);
        break;
      case 'getDashboard':
        result = getDashboard();
        break;
      case 'getStudentList':
        result = getStudentList();
        break;
      case 'getStudentDetail':
        result = getStudentDetail(payload.studentId);
        break;
      case 'exportData':
        result = exportData(payload.format);
        break;
      default:
        result = { ok: false, message: 'Unknown action: ' + action };
    }
    return json_(result);
  } catch (err) {
    return json_({ ok: false, message: String(err) });
  }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSpreadsheet_() {
  var id = resolveSpreadsheetId_();
  return SpreadsheetApp.openById(id);
}

/** แปลง/แก้ไข spreadsheetId กรณีใส่ URL ผิดช่อง */
function resolveSpreadsheetId_() {
  var raw = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.spreadsheetId)
    ? String(APP_CONFIG.spreadsheetId).trim()
    : '';

  // ถ้าเป็นลิงก์ Google Sheet ให้ดึง ID ออกมา
  var fromSheetsUrl = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (fromSheetsUrl) raw = fromSheetsUrl[1];

  // ถ้ายังเป็น Web App URL / ค่าว่าง / placeholder → ใช้ ID ที่ถูกต้อง
  if (!raw ||
      raw.indexOf('PASTE_') === 0 ||
      raw.indexOf('script.google.com') !== -1 ||
      raw.indexOf('/macros/s/') !== -1) {
    raw = '1mwDY5Tvi8vkdvI_CYrNfYPCKJJzYWX2gX7ubRI225UM';
  }

  return raw;
}

function sheet_(name) {
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(name);
  if (!sh) throw new Error('ไม่พบชีต: ' + name + ' (ตรวจว่าได้รัน setupSheets แล้ว)');
  return sh;
}

function isDuplicateEvent_(eventId) {
  if (!eventId) return false;
  const sh = sheet_('Events');
  const values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(eventId)) return true;
  }
  sh.appendRow([eventId, new Date().toISOString()]);
  return false;
}

function rowsToObjects_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  const out = [];
  for (var i = 1; i < values.length; i++) {
    const row = {};
    headers.forEach(function (h, idx) {
      row[h] = values[i][idx];
    });
    out.push(row);
  }
  return out;
}

function findStudent_(studentId) {
  const students = rowsToObjects_(sheet_('Students'));
  const id = String(studentId || '').toUpperCase();
  for (var i = 0; i < students.length; i++) {
    if (String(students[i].student_id).toUpperCase() === id) return students[i];
  }
  return null;
}

function updateStudentStatus_(studentId, status) {
  const sh = sheet_('Students');
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const idCol = headers.indexOf('student_id');
  const statusCol = headers.indexOf('status');
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idCol]) === String(studentId)) {
      sh.getRange(i + 1, statusCol + 1).setValue(status);
      return;
    }
  }
}

function gradeAnswers_(answers) {
  var score = 0;
  for (var i = 1; i <= 30; i++) {
    if (answers[i] && answers[i] === ANSWER_KEY_SERVER[i]) score++;
  }
  return score;
}

function getStudent(studentId, className, number) {
  const student = findStudent_(studentId);
  if (!student) {
    return { ok: false, message: 'ไม่พบข้อมูลนักเรียน กรุณาตรวจสอบรหัสอีกครั้ง' };
  }
  const typedClass = className ? String(className).trim() : '';
  student.number = String(student.number == null ? '' : student.number);

  if (typedClass && !classesMatch_(student.class, typedClass)) {
    return { ok: false, message: 'ชั้นเรียนไม่ตรงกับข้อมูล กรุณาตรวจสอบอีกครั้ง' };
  }
  if (number && String(student.number) !== String(number).trim()) {
    return { ok: false, message: 'เลขที่ไม่ตรงกับข้อมูล กรุณาตรวจสอบอีกครั้ง' };
  }

  // Sheets มักคำนวณ 5/1 = 5 — ถ้าตรงกับที่นักเรียนพิมพ์ ให้เขียนกลับเป็นข้อความ
  if (typedClass) {
    if (normalizeClass_(student.class) !== typedClass) {
      repairStudentClass_(studentId, typedClass);
    }
    student.class = typedClass;
  } else {
    student.class = normalizeClass_(student.class);
  }

  const progress = getCompletedAndUnlocked_(studentId);
  return {
    ok: true,
    student: student,
    unlockedLevel: progress.unlocked,
    summary: findSummary_(studentId)
  };
}

/**
 * Sheets มักแปลง "5/1" เป็น Date หรือคำนวณเป็น 5 — แปลงกลับเป็นข้อความชั้น
 */
function normalizeClass_(value) {
  if (value instanceof Date) {
    return value.getDate() + '/' + (value.getMonth() + 1);
  }
  if (typeof value === 'number' && isFinite(value)) {
    return recoverGrade5Class_(value);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    var d = new Date(value);
    if (!isNaN(d.getTime())) {
      return d.getDate() + '/' + (d.getMonth() + 1);
    }
  }
  if (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim())) {
    return recoverGrade5Class_(Number(value));
  }
  return String(value == null ? '' : value).trim();
}

/** ป.5: ชีตคำนวณ 5/1=5, 5/2=2.5 — คืนรูปแบบห้องเรียน */
function recoverGrade5Class_(n) {
  var pairs = [['5/1', 5], ['5/2', 2.5], ['5/3', 5 / 3], ['5/4', 1.25], ['5/5', 1], ['5/6', 5 / 6]];
  for (var i = 0; i < pairs.length; i++) {
    if (Math.abs(n - pairs[i][1]) < 1e-6) return pairs[i][0];
  }
  return String(n);
}

/** เปรียบเทียบชั้น: "5/1" เท่ากับตัวเลข 5 เพราะชีตคำนวณ 5÷1 */
function classRatio_(value) {
  var s = normalizeClass_(value);
  if (/^\d+\/\d+$/.test(s)) {
    var p = s.split('/');
    var n = Number(p[0]) / Number(p[1]);
    return isFinite(n) ? n : null;
  }
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  return null;
}

function classesMatch_(stored, input) {
  if (!input) return true;
  var a = normalizeClass_(stored);
  var b = String(input).trim();
  if (a === b) return true;
  var ra = classRatio_(a);
  var rb = classRatio_(b);
  return ra !== null && rb !== null && ra === rb;
}

function repairStudentClass_(studentId, classText) {
  const sh = sheet_('Students');
  sh.getRange('C:C').setNumberFormat('@');
  const values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim() === String(studentId).trim()) {
      sh.getRange(i + 1, 3).setNumberFormat('@');
      sh.getRange(i + 1, 3).setValue(String(classText));
      break;
    }
  }
}

function savePretest(data) {
  const student = findStudent_(data.studentId);
  if (!student) return { ok: false, message: 'ไม่พบนักเรียน' };
  if (APP_CONFIG.researchMode && student.status !== 'NOT_STARTED') {
    return { ok: false, message: 'ส่ง Pre-test ไปแล้ว ไม่สามารถส่งซ้ำได้' };
  }

  const score = gradeAnswers_(data.answers || {});
  const sh = sheet_('PreTest');
  const row = [new Date().toISOString(), data.studentId];
  for (var i = 1; i <= 30; i++) row.push((data.answers && data.answers[i]) || '');
  row.push(score, data.duration || 0, data.eventId || '');
  sh.appendRow(row);

  updateStudentStatus_(data.studentId, 'PRETEST_COMPLETED');
  upsertSummary_(data.studentId, {
    pre_score: score,
    pre_percent: Math.round((score / 30) * 100)
  });

  return { ok: true, score: score, status: 'PRETEST_COMPLETED' };
}

function saveGameProgress(data) {
  const sh = sheet_('GameProgress');
  sh.appendRow([
    new Date().toISOString(),
    data.studentId,
    data.level,
    data.attempt,
    data.duration,
    data.commandsUsed,
    data.success,
    data.errors,
    data.score,
    data.stars,
    data.commands || '',
    data.eventId || ''
  ]);

  const progress = getCompletedAndUnlocked_(data.studentId);
  var status = progress.completed >= 10 ? 'GAME_COMPLETED' : 'PLAYING';
  updateStudentStatus_(data.studentId, status);
  upsertSummary_(data.studentId, { completed_levels: progress.completed });

  return {
    ok: true,
    unlockedLevel: progress.unlocked,
    status: status,
    completedLevels: progress.completed
  };
}

function savePosttest(data) {
  const student = findStudent_(data.studentId);
  if (!student) return { ok: false, message: 'ไม่พบนักเรียน' };
  if (APP_CONFIG.researchMode && student.status === 'POSTTEST_COMPLETED') {
    return { ok: false, message: 'ส่ง Post-test ไปแล้ว ไม่สามารถส่งซ้ำได้' };
  }
  if (APP_CONFIG.researchMode && student.status !== 'GAME_COMPLETED') {
    return { ok: false, message: 'ต้องผ่านเกมครบ 10 ด่านก่อนทำ Post-test' };
  }

  const score = gradeAnswers_(data.answers || {});
  const sh = sheet_('PostTest');
  const row = [new Date().toISOString(), data.studentId];
  for (var i = 1; i <= 30; i++) row.push((data.answers && data.answers[i]) || '');
  row.push(score, data.duration || 0, data.eventId || '');
  sh.appendRow(row);

  const summary = findSummary_(data.studentId) || {};
  const pre = Number(summary.pre_score || 0);
  const diff = score - pre;

  updateStudentStatus_(data.studentId, 'POSTTEST_COMPLETED');
  upsertSummary_(data.studentId, {
    post_score: score,
    post_percent: Math.round((score / 30) * 100),
    difference: diff,
    completed_levels: 10
  });

  return { ok: true, score: score, status: 'POSTTEST_COMPLETED', difference: diff };
}

function getCompletedAndUnlocked_(studentId) {
  const games = rowsToObjects_(sheet_('GameProgress')).filter(function (g) {
    return String(g.student_id || g.studentId) === String(studentId) &&
      (g.success === true || g.success === 'TRUE' || g.success === 'true');
  });
  const passed = {};
  games.forEach(function (g) {
    passed[Number(g.level)] = true;
  });
  var completed = 0;
  var maxPassed = 0;
  for (var L = 1; L <= 10; L++) {
    if (passed[L]) {
      completed++;
      maxPassed = L;
    }
  }
  var unlocked = maxPassed >= 10 ? 10 : maxPassed + 1;
  if (completed === 0) unlocked = 1;
  return { completed: completed, unlocked: unlocked, maxPassed: maxPassed };
}

function findSummary_(studentId) {
  const rows = rowsToObjects_(sheet_('Summary'));
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].student_id) === String(studentId)) return rows[i];
  }
  return null;
}

function upsertSummary_(studentId, patch) {
  const sh = sheet_('Summary');
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const student = findStudent_(studentId);
  var rowIndex = -1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][headers.indexOf('student_id')]) === String(studentId)) {
      rowIndex = i;
      break;
    }
  }

  var data = {
    student_id: studentId,
    name: student ? student.name : '',
    class: student ? student.class : '',
    pre_score: '',
    post_score: '',
    difference: '',
    pre_percent: '',
    post_percent: '',
    completed_levels: 0
  };

  if (rowIndex > 0) {
    headers.forEach(function (h, idx) {
      data[h] = values[rowIndex][idx];
    });
  }
  Object.keys(patch).forEach(function (k) {
    data[k] = patch[k];
  });

  const line = headers.map(function (h) { return data[h] != null ? data[h] : ''; });
  if (rowIndex > 0) {
    sh.getRange(rowIndex + 1, 1, 1, headers.length).setValues([line]);
  } else {
    sh.appendRow(line);
  }
}

function getStudentSummary(studentId) {
  return {
    ok: true,
    student: findStudent_(studentId),
    summary: findSummary_(studentId),
    games: rowsToObjects_(sheet_('GameProgress')).filter(function (g) {
      return String(g.student_id || g.studentId) === String(studentId);
    }).map(normalizeGameRow_)
  };
}

function normalizeGameRow_(g) {
  return {
    timestamp: g.timestamp,
    studentId: g.student_id || g.studentId,
    level: Number(g.level),
    attempt: Number(g.attempt),
    duration: Number(g.duration),
    commandsUsed: Number(g.commands || g.commandsUsed || 0),
    success: g.success === true || g.success === 'TRUE' || g.success === 'true',
    score: Number(g.score || 0),
    stars: Number(g.stars || 0),
    errors: Number(g.errors || 0)
  };
}

function getDashboard() {
  const students = rowsToObjects_(sheet_('Students'));
  const summaryRows = rowsToObjects_(sheet_('Summary'));
  const summaryMap = {};
  summaryRows.forEach(function (s) { summaryMap[s.student_id] = s; });
  const games = rowsToObjects_(sheet_('GameProgress')).map(normalizeGameRow_);

  function hasStatus(list, statuses) {
    return list.filter(function (s) { return statuses.indexOf(s.status) >= 0; }).length;
  }

  const preDone = hasStatus(students, ['PRETEST_COMPLETED', 'PLAYING', 'GAME_COMPLETED', 'POSTTEST_COMPLETED']);
  const playing = hasStatus(students, ['PLAYING', 'GAME_COMPLETED', 'POSTTEST_COMPLETED']);
  const gameDone = hasStatus(students, ['GAME_COMPLETED', 'POSTTEST_COMPLETED']);
  const postDone = hasStatus(students, ['POSTTEST_COMPLETED']);

  const preScores = summaryRows.map(function (s) { return Number(s.pre_score); }).filter(function (n) { return !isNaN(n) && sTruthy_(n); });
  // fix filter
  const preList = [];
  const postList = [];
  summaryRows.forEach(function (s) {
    if (s.pre_score !== '' && s.pre_score != null) preList.push(Number(s.pre_score));
    if (s.post_score !== '' && s.post_score != null) postList.push(Number(s.post_score));
  });

  function avg(arr) {
    if (!arr.length) return 0;
    var t = 0;
    arr.forEach(function (n) { t += n; });
    return Math.round((t / arr.length) * 10) / 10;
  }

  const levelStats = {};
  for (var L = 1; L <= 10; L++) {
    const rows = games.filter(function (g) { return g.level === L && g.success; });
    const ids = {};
    rows.forEach(function (r) { ids[r.studentId] = true; });
    levelStats[L] = {
      clearCount: Object.keys(ids).length,
      avgScore: avg(rows.map(function (r) { return r.score; }))
    };
  }

  return {
    ok: true,
    overview: {
      totalStudents: students.length,
      pretestCount: preDone,
      playingCount: playing,
      gameCompletedCount: gameDone,
      posttestCount: postDone,
      avgPre: avg(preList),
      avgPost: avg(postList),
      avgDiff: Math.round((avg(postList) - avg(preList)) * 10) / 10
    },
    students: students.map(function (s) {
      return Object.assign({}, s, summaryMap[s.student_id] || {});
    }),
    levelStats: levelStats,
    pretest: rowsToObjects_(sheet_('PreTest')),
    posttest: rowsToObjects_(sheet_('PostTest')),
    games: games
  };
}

function sTruthy_(n) { return true; }

function getStudentList() {
  return getDashboard();
}

function getStudentDetail(studentId) {
  const result = getStudentSummary(studentId);
  const games = result.games || [];
  const levelBest = {};
  for (var L = 1; L <= 10; L++) {
    const attempts = games.filter(function (g) { return g.level === L; });
    const best = attempts.filter(function (g) { return g.success; })
      .sort(function (a, b) { return b.score - a.score; })[0];
    levelBest[L] = {
      attempts: attempts.length,
      best: best || null,
      status: best ? 'passed' : (attempts.length ? 'tried' : 'locked')
    };
  }
  return {
    ok: true,
    student: result.student,
    summary: result.summary,
    games: games,
    levelBest: levelBest
  };
}

function exportData(format) {
  const dash = getDashboard();
  return {
    ok: true,
    format: format || 'json',
    data: {
      exportedAt: new Date().toISOString(),
      students: dash.students,
      pretest: dash.pretest,
      posttest: dash.posttest,
      games: dash.games,
      overview: dash.overview
    }
  };
}

/** สร้างหัวตารางเริ่มต้น (รันครั้งเดียวจาก editor) */
function setupSheets() {
  const ss = getSpreadsheet_();
  ensureSheet_(ss, 'Students', ['student_id', 'name', 'class', 'number', 'status']);
  ensureSheet_(ss, 'PreTest',
    ['timestamp', 'student_id'].concat(qHeaders_()).concat(['score', 'duration', 'event_id']));
  ensureSheet_(ss, 'PostTest',
    ['timestamp', 'student_id'].concat(qHeaders_()).concat(['score', 'duration', 'event_id']));
  ensureSheet_(ss, 'GameProgress', [
    'timestamp', 'student_id', 'level', 'attempt', 'duration', 'commands',
    'success', 'errors', 'score', 'stars', 'command_list', 'event_id'
  ]);
  ensureSheet_(ss, 'Summary', [
    'student_id', 'name', 'class', 'pre_score', 'post_score', 'difference',
    'pre_percent', 'post_percent', 'completed_levels'
  ]);
  ensureSheet_(ss, 'Settings', ['key', 'value']);
  ensureSheet_(ss, 'Events', ['event_id', 'timestamp']);

  const settings = ss.getSheetByName('Settings');
  if (settings.getLastRow() < 2) {
    settings.appendRow(['game_name', APP_CONFIG.gameName]);
    settings.appendRow(['version', APP_CONFIG.version]);
    settings.appendRow(['test_version', APP_CONFIG.testVersion]);
    settings.appendRow(['teacher_password', APP_CONFIG.teacherPassword]);
  }

  const students = ss.getSheetByName('Students');
  students.getRange('C:C').setNumberFormat('@'); // Plain text — กัน 5/1 กลายเป็นวันที่
  if (students.getLastRow() < 2) {
    students.appendRow(['P001', 'เด็กชายตัวอย่าง หนึ่ง', '5/1', '1', 'NOT_STARTED']);
    students.appendRow(['P002', 'เด็กหญิงตัวอย่าง สอง', '5/1', '2', 'NOT_STARTED']);
    students.appendRow(['P003', 'เด็กชายตัวอย่าง สาม', '5/2', '1', 'NOT_STARTED']);
  }
}

/** รันเมื่อชั้นในชีตถูก Sheets แปลงเป็นวันที่ */
function fixStudentClasses() {
  const sh = sheet_('Students');
  sh.getRange('C:C').setNumberFormat('@');
  const values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    var fixed = normalizeClass_(values[i][2]);
    sh.getRange(i + 1, 3).setValue(fixed);
  }
}

function qHeaders_() {
  const arr = [];
  for (var i = 1; i <= 30; i++) arr.push('q' + i);
  return arr;
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
}
