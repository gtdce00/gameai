/**
 * Game Hub — เดิน/กระโดดไปประตู แล้วเรียงลำดับขั้นตอน
 */
const GameApp = {
  session: null,
  unlocked: 1,
  levelBest: {},
  currentLevel: null,
  program: [],
  attempt: 0,
  startTime: 0,
  dragIndex: null,
  puzzleOpen: false,

  async init() {
    if (!Auth.guardPage('game')) return;
    this.session = Auth.getSession();
    document.getElementById('hubStudent').textContent =
      `${this.session.name} (${this.session.studentId})`;

    if (!this._bound) {
      this._bound = true;
      document.getElementById('btnLogout').onclick = () => {
        Auth.logout();
        navigateTo('login');
      };
      document.getElementById('btnSound').onclick = () => {
        GameEngine.soundOn = !GameEngine.soundOn;
        const btn = document.getElementById('btnSound');
        btn.textContent = GameEngine.soundOn ? 'เสียง: เปิด' : 'เสียง: ปิด';
        btn.setAttribute('aria-pressed', String(GameEngine.soundOn));
      };
      document.getElementById('btnBackHub').onclick = () => this.showHub();
      const runBtn = document.getElementById('btnRun');
      if (runBtn) runBtn.onclick = () => this.submitPuzzle();
      const resetBtn = document.getElementById('btnReset');
      if (resetBtn) resetBtn.onclick = () => this.resetBoard();
      const clearBtn = document.getElementById('btnClear');
      if (clearBtn) clearBtn.style.display = 'none';

      document.getElementById('modalRetry').onclick = () => {
        document.getElementById('resultModal').classList.add('hidden');
        this.resetBoard();
      };
      document.getElementById('modalNext').onclick = () => {
        document.getElementById('resultModal').classList.add('hidden');
        const next = this.currentLevel.id + 1;
        if (next <= 10 && next <= this.unlocked) this.openLevel(next);
        else this.showHub();
      };
      document.getElementById('modalHub').onclick = () => {
        document.getElementById('resultModal').classList.add('hidden');
        this.showHub();
      };
    }

    await this.refreshProgress();
    this.showHub();
  },

  async refreshProgress() {
    const res = await API.getStudentResult(this.session.studentId);
    const games = res.games || [];
    let maxPassed = 0;
    this.levelBest = {};
    for (let L = 1; L <= 10; L++) {
      const attempts = games.filter((g) => g.level === L);
      const best = attempts.filter((g) => g.success).sort((a, b) => b.score - a.score)[0];
      this.levelBest[L] = { attempts: attempts.length, best, passed: !!best };
      if (best) maxPassed = Math.max(maxPassed, L);
    }
    this.unlocked = Math.min(maxPassed + 1, 10);
    if (this.session.status === 'GAME_COMPLETED' || this.session.status === 'POSTTEST_COMPLETED') {
      this.unlocked = 10;
    }
    Auth.updateSession({ unlockedLevel: this.unlocked });
  },

  bindPad() {
    if (this._padBound) return;
    this._padBound = true;
    const bind = (id, code) => {
      const el = document.getElementById(id);
      if (!el) return;
      const down = (e) => { e.preventDefault(); Platformer.setTouch(code, true); };
      const up = (e) => { e.preventDefault(); Platformer.setTouch(code, false); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
      el.addEventListener('pointercancel', up);
    };
    bind('padLeft', 'ArrowLeft');
    bind('padRight', 'ArrowRight');
    bind('padJump', 'Space');
  },

  showHub() {
    this.currentLevel = null;
    this.puzzleOpen = false;
    if (typeof Platformer !== 'undefined') Platformer.stop();
    document.getElementById('hubView').classList.remove('hidden');
    document.getElementById('playView').classList.add('hidden');

    const passed = Object.values(this.levelBest).filter((x) => x.passed).length;
    document.getElementById('hubProgress').style.width = `${(passed / 10) * 100}%`;
    document.getElementById('hubProgressText').textContent = `${passed} / 10 ด่าน`;

    const done = passed >= 10 || this.session.status === 'GAME_COMPLETED' ||
      this.session.status === 'POSTTEST_COMPLETED';
    const badge = document.getElementById('postReadyBadge');
    const goResult = document.getElementById('btnGoPost');
    if (badge) {
      badge.textContent = 'ผ่านครบ 10 ด่านแล้ว';
      badge.classList.toggle('hidden', !done);
    }
    if (goResult) {
      goResult.textContent = 'ดูผลสรุป';
      goResult.classList.toggle('hidden', !done);
      if (!goResult.dataset.bound) {
        goResult.dataset.bound = '1';
        goResult.addEventListener('click', (e) => {
          e.preventDefault();
          navigateTo('result');
        });
      }
    }
    if (done && (this.session.status === 'PLAYING' || this.session.status === 'NOT_STARTED' ||
      this.session.status === 'PRETEST_COMPLETED')) {
      Auth.updateSession({ status: 'GAME_COMPLETED' });
      this.session.status = 'GAME_COMPLETED';
    }

    const grid = document.getElementById('levelGrid');
    grid.innerHTML = '';
    LEVELS.forEach((lv) => {
      const info = this.levelBest[lv.id] || { attempts: 0, passed: false };
      const open = lv.id <= this.unlocked || info.passed;
      const card = document.createElement('article');
      card.className = 'level-card ' + (open ? 'open' : 'locked') + (info.passed ? ' passed' : '');
      const stars = info.best ? '⭐'.repeat(info.best.stars) + '☆'.repeat(3 - info.best.stars) : '☆☆☆';
      card.innerHTML = `
        <div class="row">
          <span class="badge">ด่าน ${lv.id}</span>
          <span class="badge ${open ? 'badge-ok' : 'badge-lock'}">${open ? (info.passed ? 'ผ่านแล้ว' : 'พร้อมเล่น') : 'ล็อก'}</span>
        </div>
        <h3>${lv.name}</h3>
        <p class="muted" style="margin:0; font-size:0.92rem;">${lv.objective}</p>
        <div class="badge">${lv.skills.join(' + ')}</div>
        <div class="stars">${stars}</div>
        <div class="muted" style="font-size:0.85rem;">คะแนน: ${info.best ? info.best.score : '-'} · ทดลอง: ${info.attempts} ครั้ง</div>
      `;
      if (open) {
        card.style.cursor = 'pointer';
        card.tabIndex = 0;
        card.onclick = () => this.openLevel(lv.id);
        card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') this.openLevel(lv.id); };
      }
      grid.appendChild(card);
    });
  },

  openLevel(id) {
    if (CONFIG.RESEARCH_MODE && id > this.unlocked) return;
    const level = getLevel(id);
    this.currentLevel = level;
    this.attempt = (this.levelBest[id]?.attempts || 0);
    this.startTime = Date.now();
    this.shufflePuzzle(level);

    document.getElementById('hubView').classList.add('hidden');
    document.getElementById('playView').classList.remove('hidden');
    document.getElementById('playLevelBadge').textContent = `ด่าน ${level.id}`;
    document.getElementById('playSkillBadge').textContent = level.skills.join(' + ');
    document.getElementById('playTitle').textContent = level.name;
    document.getElementById('playObjective').textContent = level.objective;
    const lessonEl = document.getElementById('levelLesson');
    if (lessonEl) {
      lessonEl.textContent = 'บทเรียน: ' + (level.lesson || level.puzzle.hint);
      lessonEl.classList.remove('hidden');
    }

    const panel = document.getElementById('puzzlePanel');
    if (panel) panel.classList.add('hidden');
    this.puzzleOpen = false;
    document.getElementById('feedbackBox').textContent =
      'เดินช้า ๆ ด้วย ← → กดกระโดดค้างเพื่อกระโดดสูง ปล่อยแล้วจะตกเร็ว — ไปที่โลงหินแล้วเรียงขั้นตอน (เก็บดาวได้แต่ไม่บังคับ)';

    const canvas = document.getElementById('gameCanvas');
    this.bindPad();
    const startPlay = () => {
      Platformer.onDoor = () => this.showPuzzle();
      Platformer.onDie = () => {
        const fb = document.getElementById('feedbackBox');
        if (fb) fb.textContent = 'ตกหรือโดนหนาม — จะเกิดใหม่ที่จุดเริ่ม อีกสักครู่';
      };
      Platformer.load(level);
    };
    if (canvas) {
      if (!Platformer.ready) {
        Platformer.init(canvas).then(startPlay);
      } else {
        Platformer.resize();
        startPlay();
      }
    }
  },

  shufflePuzzle(level) {
    const steps = level.puzzle.steps.map((s) => ({ ...s }));
    if (level.buggyOrder) {
      this.program = steps;
      return;
    }
    if (level.id <= 3 && steps.length > 1) {
      const i = Math.floor(Math.random() * (steps.length - 1));
      [steps[i], steps[i + 1]] = [steps[i + 1], steps[i]];
      this.program = steps;
      return;
    }
    for (let i = steps.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [steps[i], steps[j]] = [steps[j], steps[i]];
    }
    this.program = steps;
  },

  showPuzzle() {
    this.puzzleOpen = true;
    const panel = document.getElementById('puzzlePanel');
    if (panel) panel.classList.remove('hidden');
    const title = document.getElementById('puzzleTitle');
    if (title) title.textContent = this.currentLevel.puzzle.title;
    document.getElementById('feedbackBox').textContent =
      'ถึงประตูแล้ว! ' + this.currentLevel.puzzle.hint + ' — เรียงจากบนลงล่าง แล้วกดตรวจลำดับ';
    this.renderProgram();
    const runBtn = document.getElementById('btnRun');
    if (runBtn) runBtn.textContent = 'ตรวจลำดับ';
  },

  renderProgram() {
    const list = document.getElementById('programList');
    if (!list) return;
    list.innerHTML = '';
    this.program.forEach((cmd, index) => {
      const row = document.createElement('div');
      row.className = 'program-item';
      row.draggable = true;
      row.innerHTML = `
        <span class="muted">${index + 1}.</span>
        <span class="label">${cmd.text}</span>
        <button type="button" class="icon-btn" data-act="up" style="background:#e6f5ff;color:#0b4f78;">↑</button>
        <button type="button" class="icon-btn" data-act="down" style="background:#e6f5ff;color:#0b4f78;">↓</button>
      `;
      row.querySelector('[data-act="up"]').onclick = () => {
        if (index === 0) return;
        [this.program[index - 1], this.program[index]] = [this.program[index], this.program[index - 1]];
        this.renderProgram();
      };
      row.querySelector('[data-act="down"]').onclick = () => {
        if (index >= this.program.length - 1) return;
        [this.program[index + 1], this.program[index]] = [this.program[index], this.program[index + 1]];
        this.renderProgram();
      };
      row.addEventListener('dragstart', () => { this.dragIndex = index; row.classList.add('dragging'); });
      row.addEventListener('dragend', () => { this.dragIndex = null; row.classList.remove('dragging'); });
      row.addEventListener('dragover', (e) => { e.preventDefault(); row.classList.add('drop-target'); });
      row.addEventListener('dragleave', () => row.classList.remove('drop-target'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        row.classList.remove('drop-target');
        const from = this.dragIndex;
        if (from == null || from === index) return;
        const [item] = this.program.splice(from, 1);
        this.program.splice(index, 0, item);
        this.renderProgram();
      });
      list.appendChild(row);
    });
  },

  resetBoard() {
    this.shufflePuzzle(this.currentLevel);
    this.puzzleOpen = false;
    const panel = document.getElementById('puzzlePanel');
    if (panel) panel.classList.add('hidden');
    document.getElementById('feedbackBox').textContent = 'เริ่มด่านใหม่ — เดินไปโลงหินอีกครั้ง';
    if (this.currentLevel) Platformer.load(this.currentLevel);
  },

  async submitPuzzle() {
    if (!this.puzzleOpen) {
      document.getElementById('feedbackBox').textContent = 'เดินไปให้ถึงโลงหินก่อน แล้วค่อยเรียงขั้นตอน';
      return;
    }
    this.attempt += 1;
    const got = this.program.map((s) => s.id).join(',');
    const need = this.currentLevel.puzzle.correct.join(',');
    const ok = got === need;
    const duration = Math.round((Date.now() - this.startTime) / 1000);

    if (!ok) {
      document.getElementById('feedbackBox').textContent = getFeedback('order');
      GameEngine.beep(180, 0.12);
      await this.logAttempt({
        success: false, score: 0, stars: 0, duration,
        errors: 1, commandsUsed: this.program.length
      });
      return;
    }

    const scored = scoreAttempt({
      success: true,
      commandCount: this.program.length,
      optimal: this.currentLevel.puzzle.correct.length,
      attempt: this.attempt,
      duration,
      errors: 0
    });
    GameEngine.beep(740, 0.12);
    document.getElementById('feedbackBox').textContent = 'ถูกต้อง! เรียงขั้นตอนได้ครบตามภาพ';
    await this.logAttempt({
      success: true, score: scored.score, stars: scored.stars, duration,
      errors: 0, commandsUsed: this.program.length
    });
    await this.refreshProgress();
    this.showResultModal(scored);
  },

  async logAttempt(data, opts = {}) {
    if (!opts.silent) AppUI.showLoading(true);
    try {
      const res = await API.saveGameProgress({
        studentId: this.session.studentId,
        level: this.currentLevel.id,
        attempt: this.attempt,
        duration: data.duration,
        commandsUsed: data.commandsUsed,
        success: data.success,
        score: data.score,
        stars: data.stars,
        errors: data.errors,
        commands: this.program.map((p) => p.id || p.text).join(','),
        eventId: generateEventId(),
        sessionId: this.session.sessionId
      });
      if (res.unlockedLevel) this.unlocked = res.unlockedLevel;
      if (res.status) {
        Auth.updateSession({ status: res.status, unlockedLevel: this.unlocked });
        this.session.status = res.status;
      }
    } catch (err) {
      if (!opts.silent) {
        document.getElementById('feedbackBox').textContent =
          err.message || 'การเชื่อมต่อขัดข้อง กำลังพยายามบันทึกข้อมูลอีกครั้ง';
      }
    } finally {
      if (!opts.silent) AppUI.showLoading(false);
    }
  },

  showResultModal(scored) {
    const modal = document.getElementById('resultModal');
    document.getElementById('modalTitle').textContent = 'ผ่านด่าน!';
    document.getElementById('modalStars').textContent = '⭐'.repeat(scored.stars) + '☆'.repeat(3 - scored.stars);
    document.getElementById('modalScore').textContent = `คะแนนด่าน: ${scored.score} / 100`;
    document.getElementById('modalMsg').textContent =
      scored.stars === 3 ? 'ผ่านดีมาก!' : scored.stars === 2 ? 'ผ่านแล้ว!' : 'ผ่านขั้นต่ำ — ลองเรียงให้เร็วและแม่นขึ้นได้';
    const hasNext = this.currentLevel.id < 10 && this.currentLevel.id + 1 <= this.unlocked;
    document.getElementById('modalNext').classList.toggle('hidden', !hasNext);
    document.getElementById('modalHub').classList.toggle('hidden', hasNext);
    if (this.currentLevel.id === 10) {
      document.getElementById('modalMsg').textContent += ' ผ่านครบ 10 ด่านแล้ว — กดดูผลสรุปได้จาก Hub';
      document.getElementById('modalNext').classList.add('hidden');
      document.getElementById('modalHub').classList.remove('hidden');
    }
    modal.classList.remove('hidden');
  }
};

function getFeedback(reason) {
  const tips = {
    order: ['ลองตรวจลำดับขั้นอีกครั้ง จากเริ่มจนจบ', 'คิดว่าอะไรต้องเกิดก่อน แล้วเรียงใหม่'],
    incomplete: ['ยังไม่ครบขั้นตอนที่ด่านนี้ต้องการ']
  };
  const list = tips[reason] || tips.incomplete;
  return list[Math.floor(Math.random() * list.length)];
}

function scoreAttempt({ success, commandCount, optimal, attempt, duration, errors }) {
  if (!success) return { score: 0, stars: 0 };
  let score = 80;
  if (commandCount <= (optimal || commandCount)) score += 10;
  if (attempt <= 3) score += 6;
  if (duration < 180) score += 4;
  score = Math.min(100, score);
  let stars = 2;
  if (score >= 90) stars = 3;
  else if (score < 75) stars = 1;
  return { score, stars };
}

document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('[data-view]')) GameApp.init();
});
