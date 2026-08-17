/**
 * Pre-test / Post-test runner
 * shuffleOptions: สุ่มลำดับตัวเลือก (Post-test) โดย map เฉลยตามตำแหน่งใหม่ฝั่ง server/demo
 */
const TestApp = {
  mode: 'pretest',
  shuffleOptions: false,
  index: 0,
  answers: {},           // questionId -> original key (A/B/C/D)
  displayMaps: {},       // questionId -> { displayKey -> originalKey }
  startTime: 0,
  submitting: false,
  questions: [],

  init({ mode, shuffleOptions = false }) {
    this.mode = mode;
    this.shuffleOptions = shuffleOptions;
    if (!Auth.guardPage(mode)) return;

    const session = Auth.getSession();
    document.getElementById('studentLabel').textContent =
      `${session.name} (${session.studentId}) · ${session.class} เลขที่ ${session.number}`;

    this.questions = QUESTION_BANK.map((q) => ({ ...q }));
    this.startTime = Date.now();
    this.submitting = false;
    this.index = 0;
    this.answers = {};
    this.displayMaps = {};

    const saved = Storage.get(`${mode}_draft_${session.studentId}`, null);
    if (saved && saved.answers) {
      this.answers = saved.answers;
      this.displayMaps = saved.displayMaps || {};
      this.index = Math.min(saved.index || 0, 29);
    }

    this.questions.forEach((q) => {
      if (!this.displayMaps[q.id]) {
        this.displayMaps[q.id] = this.buildOptionMap(q, this.shuffleOptions);
      }
    });

    if (!this._bound) {
      this._bound = true;
    }
    document.getElementById('btnPrev').onclick = () => this.prev();
    document.getElementById('btnNext').onclick = () => this.next();
    document.getElementById('btnBackReview').onclick = () => this.showQuestion(true);
    document.getElementById('btnSubmit').onclick = () => this.submit();

    document.getElementById('questionCard')?.classList.remove('hidden');
    document.getElementById('reviewCard')?.classList.add('hidden');
    document.getElementById('situationBanner')?.classList.remove('hidden');
    document.getElementById('btnSubmit').disabled = false;

    const modeLabel = document.getElementById('testModeLabel');
    if (modeLabel) {
      modeLabel.textContent = mode === 'pretest'
        ? 'แบบทดสอบก่อนเรียน (Pre-test) 30 ข้อ'
        : 'แบบทดสอบหลังเรียน (Post-test) 30 ข้อ';
    }

    this.render();
  },

  buildOptionMap(question, shuffle) {
    const keys = ['A', 'B', 'C', 'D'];
    let order = [...keys];
    if (shuffle) {
      // Fisher-Yates
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    // displayKey -> originalKey
    const map = {};
    keys.forEach((displayKey, i) => {
      map[displayKey] = order[i];
    });
    // Also store reverse for rendering texts
    map._order = order; // original keys in display order A,B,C,D
    return map;
  },

  persist() {
    const session = Auth.getSession();
    Storage.set(`${this.mode}_draft_${session.studentId}`, {
      answers: this.answers,
      displayMaps: this.displayMaps,
      index: this.index,
      updatedAt: Date.now()
    });
  },

  current() {
    return this.questions[this.index];
  },

  render() {
    const q = this.current();
    const skill = CONFIG.ctSkills[q.skill];
    document.getElementById('qCounter').textContent = `ข้อที่ ${this.index + 1} / 30`;
    document.getElementById('qProgress').style.width = `${((this.index + 1) / 30) * 100}%`;
    document.getElementById('situationNo').textContent = q.situation;
    document.getElementById('situationTitle').textContent = q.situationTitle;
    document.getElementById('skillLabel').textContent = skill
      ? `ทักษะ: ${skill.id} ${skill.nameTh}`
      : '';
    const art = document.getElementById('situationArt');
    art.dataset.art = 'sit' + q.situation;
    art.innerHTML = '';
    const img = document.createElement('img');
    img.src = q.image || ('assets/questions/sit' + q.situation + '.png');
    img.alt = q.situationTitle;
    img.onerror = () => { img.style.display = 'none'; };
    art.appendChild(img);

    let diagram = document.getElementById('questionDiagram');
    if (!diagram) {
      diagram = document.createElement('div');
      diagram.id = 'questionDiagram';
      diagram.className = 'question-diagram';
      document.getElementById('questionText').before(diagram);
    }
    diagram.innerHTML = (typeof getQuestionArt === 'function') ? getQuestionArt(q.id) : '';

    const story = document.getElementById('questionStory') || (() => {
      const p = document.createElement('p');
      p.id = 'questionStory';
      p.className = 'muted';
      document.getElementById('questionText').before(p);
      return p;
    })();
    story.textContent = q.story || '';

    document.getElementById('questionText').textContent = q.question;

    const map = this.displayMaps[q.id];
    const selectedOriginal = this.answers[q.id] || null;
    const box = document.getElementById('options');
    box.innerHTML = '';

    ['A', 'B', 'C', 'D'].forEach((displayKey, i) => {
      const originalKey = map._order[i];
      const text = q.options[originalKey];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option' + (selectedOriginal === originalKey ? ' selected' : '');
      btn.innerHTML = `<span class="option-key">${displayKey}</span><span>${text}</span>`;
      btn.addEventListener('click', () => {
        // Store ORIGINAL answer key so grading stays correct after shuffle
        this.answers[q.id] = originalKey;
        this.persist();
        document.getElementById('navWarn').classList.add('hidden');
        this.render();
      });
      box.appendChild(btn);
    });

    document.getElementById('btnPrev').disabled = this.index === 0;
    document.getElementById('btnNext').textContent = this.index === 29 ? 'ตรวจคำตอบ' : 'ถัดไป';
  },

  prev() {
    if (this.index > 0) {
      this.index--;
      this.persist();
      this.render();
    }
  },

  next() {
    const q = this.current();
    if (!this.answers[q.id]) {
      document.getElementById('navWarn').classList.remove('hidden');
      return;
    }
    document.getElementById('navWarn').classList.add('hidden');

    if (this.index < 29) {
      this.index++;
      this.persist();
      this.render();
      return;
    }
    this.showReview();
  },

  showReview() {
    const missing = [];
    for (let i = 1; i <= 30; i++) {
      if (!this.answers[i]) missing.push(i);
    }
    if (missing.length) {
      this.index = missing[0] - 1;
      document.getElementById('navWarn').classList.remove('hidden');
      document.getElementById('navWarn').textContent = `ยังไม่ได้ตอบข้อ ${missing.join(', ')}`;
      this.render();
      return;
    }

    document.getElementById('questionCard').classList.add('hidden');
    document.getElementById('situationBanner')?.classList.add('hidden');
    const review = document.getElementById('reviewCard');
    review.classList.remove('hidden');
    const list = document.getElementById('reviewList');
    list.innerHTML = '';
    for (let i = 1; i <= 30; i++) {
      const div = document.createElement('div');
      div.className = 'review-item';
      div.innerHTML = `<span>ข้อ ${i}</span><span>ตอบแล้ว</span>`;
      list.appendChild(div);
    }
  },

  showQuestion() {
    document.getElementById('reviewCard').classList.add('hidden');
    document.getElementById('questionCard').classList.remove('hidden');
    document.getElementById('situationBanner')?.classList.remove('hidden');
    this.render();
  },

  async submit() {
    if (this.submitting) return;
    this.submitting = true;
    const btn = document.getElementById('btnSubmit');
    btn.disabled = true;
    AppUI.showLoading(true);

    const session = Auth.getSession();
    const duration = Math.round((Date.now() - this.startTime) / 1000);
    const eventId = generateEventId();

    try {
      const payload = {
        studentId: session.studentId,
        answers: this.answers,
        duration,
        eventId,
        sessionId: session.sessionId
      };

      const res = this.mode === 'pretest'
        ? await API.savePretest(payload)
        : await API.savePosttest(payload);

      if (!res.ok) throw new Error(res.message || 'บันทึกไม่สำเร็จ');

      Storage.remove(`${this.mode}_draft_${session.studentId}`);

      if (this.mode === 'pretest') {
        Auth.updateSession({ status: 'PRETEST_COMPLETED', unlockedLevel: 1 });
        navigateTo('game');
      } else {
        Auth.updateSession({ status: 'POSTTEST_COMPLETED' });
        navigateTo('result');
      }
    } catch (err) {
      const msg = document.getElementById('submitMsg');
      msg.className = 'alert alert-error';
      msg.textContent = err.message || 'การเชื่อมต่อขัดข้อง กำลังพยายามบันทึกข้อมูลอีกครั้ง';
      msg.classList.remove('hidden');
      this.submitting = false;
      btn.disabled = false;
    } finally {
      AppUI.showLoading(false);
    }
  }
};
