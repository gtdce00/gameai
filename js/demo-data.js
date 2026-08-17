/**
 * Demo Mode — simulated students & in-memory DB via LocalStorage
 */
const DemoDB = {
  ensure() {
    if (!Storage.get('db_students')) {
      Storage.set('db_students', [
        { student_id: 'P001', name: 'เด็กชายตัวอย่าง หนึ่ง', class: '5/1', number: '1', status: 'NOT_STARTED' },
        { student_id: 'P002', name: 'เด็กหญิงตัวอย่าง สอง', class: '5/1', number: '2', status: 'NOT_STARTED' },
        { student_id: 'P003', name: 'เด็กชายตัวอย่าง สาม', class: '5/2', number: '1', status: 'NOT_STARTED' }
      ]);
    }
    if (!Storage.get('db_pretest')) Storage.set('db_pretest', []);
    if (!Storage.get('db_posttest')) Storage.set('db_posttest', []);
    if (!Storage.get('db_game')) Storage.set('db_game', []);
    if (!Storage.get('db_summary')) Storage.set('db_summary', {});
    if (!Storage.get('db_events')) Storage.set('db_events', {});
  },

  isDuplicate(eventId) {
    const events = Storage.get('db_events', {});
    if (events[eventId]) return true;
    events[eventId] = Date.now();
    Storage.set('db_events', events);
    return false;
  },

  getStudent(studentId) {
    this.ensure();
    return Storage.get('db_students', []).find(
      (s) => s.student_id.toUpperCase() === String(studentId).toUpperCase()
    ) || null;
  },

  updateStudent(studentId, patch) {
    const list = Storage.get('db_students', []);
    const i = list.findIndex((s) => s.student_id === studentId);
    if (i >= 0) {
      list[i] = { ...list[i], ...patch };
      Storage.set('db_students', list);
    }
    return list[i] || null;
  },

  getUnlockedLevel(studentId) {
    const games = Storage.get('db_game', []).filter(
      (g) => g.studentId === studentId && g.success
    );
    const maxPassed = games.reduce((m, g) => Math.max(m, g.level), 0);
    if (maxPassed >= 10) return 10;
    return maxPassed + 1;
  },

  getCompletedLevels(studentId) {
    const games = Storage.get('db_game', []).filter(
      (g) => g.studentId === studentId && g.success
    );
    const passed = new Set(games.map((g) => g.level));
    return passed.size;
  },

  upsertSummary(studentId, patch) {
    const all = Storage.get('db_summary', {});
    const student = this.getStudent(studentId);
    all[studentId] = {
      student_id: studentId,
      name: student?.name || '',
      class: student?.class || '',
      pre_score: null,
      post_score: null,
      difference: null,
      pre_percent: null,
      post_percent: null,
      completed_levels: 0,
      ...(all[studentId] || {}),
      ...patch
    };
    Storage.set('db_summary', all);
    return all[studentId];
  }
};

const DemoAPI = {
  handle(action, payload) {
    DemoDB.ensure();
    switch (action) {
      case 'getStudent':
        return this.getStudent(payload);
      case 'savePretest':
        return this.savePretest(payload);
      case 'saveGameProgress':
        return this.saveGameProgress(payload);
      case 'savePosttest':
        return this.savePosttest(payload);
      case 'getStudentResult':
        return this.getStudentResult(payload);
      case 'getDashboard':
        return this.getDashboard();
      case 'getStudentList':
        return this.getStudentList();
      case 'getStudentDetail':
        return this.getStudentDetail(payload);
      case 'exportData':
        return this.exportData(payload);
      default:
        return { ok: false, message: 'Unknown action: ' + action };
    }
  },

  getStudent({ studentId, className, number }) {
    const student = DemoDB.getStudent(studentId);
    if (!student) {
      return { ok: false, message: 'ไม่พบข้อมูลนักเรียน กรุณาตรวจสอบรหัสอีกครั้ง' };
    }
    if (className && student.class !== className) {
      return { ok: false, message: 'ชั้นเรียนไม่ตรงกับข้อมูล กรุณาตรวจสอบอีกครั้ง' };
    }
    if (number && String(student.number) !== String(number)) {
      return { ok: false, message: 'เลขที่ไม่ตรงกับข้อมูล กรุณาตรวจสอบอีกครั้ง' };
    }
    const unlocked = DemoDB.getUnlockedLevel(student.student_id);
    const summary = Storage.get('db_summary', {})[student.student_id] || null;
    return {
      ok: true,
      student: { ...student },
      unlockedLevel: unlocked,
      summary
    };
  },

  savePretest(data) {
    if (data.eventId && DemoDB.isDuplicate(data.eventId)) {
      return { ok: true, duplicate: true, score: data.score };
    }
    const student = DemoDB.getStudent(data.studentId);
    if (!student) return { ok: false, message: 'ไม่พบนักเรียน' };
    if (student.status !== 'NOT_STARTED' && CONFIG.RESEARCH_MODE) {
      return { ok: false, message: 'ส่ง Pre-test ไปแล้ว ไม่สามารถส่งซ้ำได้' };
    }

    const score = gradeAnswers(data.answers);
    const row = {
      timestamp: new Date().toISOString(),
      student_id: data.studentId,
      ...Object.fromEntries(
        Array.from({ length: 30 }, (_, i) => ['q' + (i + 1), data.answers[i + 1] || ''])
      ),
      score,
      duration: data.duration || 0,
      event_id: data.eventId
    };
    const list = Storage.get('db_pretest', []);
    list.push(row);
    Storage.set('db_pretest', list);

    DemoDB.updateStudent(data.studentId, { status: 'PRETEST_COMPLETED' });
    DemoDB.upsertSummary(data.studentId, {
      pre_score: score,
      pre_percent: Math.round((score / 30) * 100)
    });

    return { ok: true, score, status: 'PRETEST_COMPLETED' };
  },

  saveGameProgress(data) {
    if (data.eventId && DemoDB.isDuplicate(data.eventId)) {
      return { ok: true, duplicate: true };
    }
    const list = Storage.get('db_game', []);
    list.push({
      timestamp: new Date().toISOString(),
      studentId: data.studentId,
      level: data.level,
      attempt: data.attempt,
      duration: data.duration,
      commandsUsed: data.commandsUsed,
      success: data.success,
      score: data.score,
      stars: data.stars,
      errors: data.errors,
      commands: data.commands || '',
      event_id: data.eventId
    });
    Storage.set('db_game', list);

    const unlocked = DemoDB.getUnlockedLevel(data.studentId);
    const completed = DemoDB.getCompletedLevels(data.studentId);
    let status = 'PLAYING';
    if (completed >= 10) status = 'GAME_COMPLETED';
    else if (completed > 0 || data.success) status = 'PLAYING';

    DemoDB.updateStudent(data.studentId, { status });
    DemoDB.upsertSummary(data.studentId, { completed_levels: completed });

    return {
      ok: true,
      unlockedLevel: unlocked,
      status,
      completedLevels: completed
    };
  },

  savePosttest(data) {
    if (data.eventId && DemoDB.isDuplicate(data.eventId)) {
      return { ok: true, duplicate: true, score: data.score };
    }
    const student = DemoDB.getStudent(data.studentId);
    if (!student) return { ok: false, message: 'ไม่พบนักเรียน' };
    if (student.status === 'POSTTEST_COMPLETED' && CONFIG.RESEARCH_MODE) {
      return { ok: false, message: 'ส่ง Post-test ไปแล้ว ไม่สามารถส่งซ้ำได้' };
    }
    if (CONFIG.RESEARCH_MODE && student.status !== 'GAME_COMPLETED') {
      return { ok: false, message: 'ต้องผ่านเกมครบ 10 ด่านก่อนทำ Post-test' };
    }

    const score = gradeAnswers(data.answers);
    const row = {
      timestamp: new Date().toISOString(),
      student_id: data.studentId,
      ...Object.fromEntries(
        Array.from({ length: 30 }, (_, i) => ['q' + (i + 1), data.answers[i + 1] || ''])
      ),
      score,
      duration: data.duration || 0,
      event_id: data.eventId
    };
    const list = Storage.get('db_posttest', []);
    list.push(row);
    Storage.set('db_posttest', list);

    const summary = Storage.get('db_summary', {})[data.studentId] || {};
    const pre = summary.pre_score ?? 0;
    const diff = score - pre;

    DemoDB.updateStudent(data.studentId, { status: 'POSTTEST_COMPLETED' });
    DemoDB.upsertSummary(data.studentId, {
      post_score: score,
      post_percent: Math.round((score / 30) * 100),
      difference: diff,
      completed_levels: 10
    });

    return { ok: true, score, status: 'POSTTEST_COMPLETED', difference: diff };
  },

  getStudentResult({ studentId }) {
    const student = DemoDB.getStudent(studentId);
    const summary = Storage.get('db_summary', {})[studentId] || null;
    const games = Storage.get('db_game', []).filter((g) => g.studentId === studentId);
    return { ok: true, student, summary, games };
  },

  getDashboard() {
    const students = Storage.get('db_students', []);
    const pretest = Storage.get('db_pretest', []);
    const posttest = Storage.get('db_posttest', []);
    const games = Storage.get('db_game', []);
    const summary = Storage.get('db_summary', {});

    const preDone = students.filter((s) =>
      ['PRETEST_COMPLETED', 'PLAYING', 'GAME_COMPLETED', 'POSTTEST_COMPLETED'].includes(s.status)
    ).length;
    const playing = students.filter((s) =>
      ['PLAYING', 'GAME_COMPLETED', 'POSTTEST_COMPLETED'].includes(s.status)
    ).length;
    const gameDone = students.filter((s) =>
      ['GAME_COMPLETED', 'POSTTEST_COMPLETED'].includes(s.status)
    ).length;
    const postDone = students.filter((s) => s.status === 'POSTTEST_COMPLETED').length;

    const preScores = Object.values(summary).map((s) => s.pre_score).filter((n) => n != null);
    const postScores = Object.values(summary).map((s) => s.post_score).filter((n) => n != null);
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

    const levelStats = {};
    for (let L = 1; L <= 10; L++) {
      const rows = games.filter((g) => g.level === L && g.success);
      levelStats[L] = {
        clearCount: new Set(rows.map((r) => r.studentId)).size,
        avgScore: avg(rows.map((r) => r.score)),
        avgAttempts: avg(
          students.map((s) => games.filter((g) => g.studentId === s.student_id && g.level === L).length)
            .filter((n) => n > 0)
        )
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
        avgPre: Math.round(avg(preScores) * 10) / 10,
        avgPost: Math.round(avg(postScores) * 10) / 10,
        avgDiff: Math.round((avg(postScores) - avg(preScores)) * 10) / 10
      },
      students: students.map((s) => ({
        ...s,
        ...(summary[s.student_id] || {})
      })),
      levelStats,
      pretest,
      posttest,
      games
    };
  },

  getStudentList() {
    return this.getDashboard();
  },

  getStudentDetail({ studentId }) {
    const student = DemoDB.getStudent(studentId);
    const summary = Storage.get('db_summary', {})[studentId] || {};
    const games = Storage.get('db_game', []).filter((g) => g.studentId === studentId);
    const levelBest = {};
    for (let L = 1; L <= 10; L++) {
      const attempts = games.filter((g) => g.level === L);
      const best = attempts.filter((g) => g.success).sort((a, b) => b.score - a.score)[0];
      levelBest[L] = {
        attempts: attempts.length,
        best: best || null,
        status: best ? 'passed' : attempts.length ? 'tried' : 'locked'
      };
    }
    return { ok: true, student, summary, games, levelBest };
  },

  exportData({ format }) {
    const dash = this.getDashboard();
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
};

/** Grade using AnswerKey (demo / local only) */
function gradeAnswers(answersMap) {
  if (typeof ANSWER_KEY === 'undefined') return 0;
  let score = 0;
  for (let i = 1; i <= 30; i++) {
    if (answersMap[i] && answersMap[i] === ANSWER_KEY[i]) score++;
  }
  return score;
}
