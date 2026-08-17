/**
 * Auth & flow guard
 */
const Auth = {
  getSession() {
    return Storage.getSession();
  },

  requireStudent() {
    const session = this.getSession();
    if (!session || session.role !== 'student') {
      navigateTo('login');
      return null;
    }
    return session;
  },

  requireTeacher() {
    const session = Storage.getTeacherSession();
    if (!session || session.role !== 'teacher') {
      navigateTo('login');
      return null;
    }
    return session;
  },

  async loginStudent(studentId, className, number) {
    const res = await API.getStudent(studentId.trim(), className.trim(), number.trim());
    if (!res.ok) return res;

    const session = {
      role: 'student',
      studentId: res.student.student_id,
      name: res.student.name,
      class: className.trim() || res.student.class,
      number: res.student.number,
      status: res.student.status,
      unlockedLevel: res.unlockedLevel || 1,
      sessionId: generateSessionId(),
      loginAt: new Date().toISOString()
    };
    Storage.setSession(session);
    return { ok: true, session, route: getRouteForStatus(session.status) };
  },

  loginTeacher(password) {
    if (password !== CONFIG.teacherPassword) {
      return { ok: false, message: 'รหัสผ่านครูไม่ถูกต้อง' };
    }
    const session = {
      role: 'teacher',
      loginAt: new Date().toISOString(),
      sessionId: generateSessionId()
    };
    Storage.setTeacherSession(session);
    return { ok: true, session };
  },

  logout() {
    Storage.clearSession();
  },

  logoutTeacher() {
    Storage.clearTeacherSession();
  },

  updateSession(patch) {
    const s = this.getSession();
    if (!s) return null;
    const next = { ...s, ...patch };
    Storage.setSession(next);
    return next;
  },

  /**
   * Enforce research flow
   * page: 'game' | 'result'  (ไม่มี Pre-test / Post-test)
   */
  guardPage(page) {
    const session = this.requireStudent();
    if (!session) return false;
    if (page === 'pretest' || page === 'posttest') {
      navigateTo(getRouteForStatus(session.status));
      return false;
    }
    if (!CONFIG.RESEARCH_MODE) return true;

    const S = CONFIG.statuses;
    const status = session.status;
    const allowed = {
      game: [S.NOT_STARTED, S.PRETEST_COMPLETED, S.PLAYING, S.GAME_COMPLETED, S.POSTTEST_COMPLETED],
      result: [S.GAME_COMPLETED, S.POSTTEST_COMPLETED]
    };

    if (!allowed[page] || !allowed[page].includes(status)) {
      navigateTo(getRouteForStatus(status));
      return false;
    }
    return true;
  }
};
