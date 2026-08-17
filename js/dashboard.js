/**
 * Teacher Dashboard
 */
const Dash = {
  data: null,

  async init() {
    if (!Auth.requireTeacher()) return;

    if (!this._bound) {
      this._bound = true;
      const logoutBtn = document.getElementById('btnLogoutDash') || document.getElementById('btnLogout');
      if (logoutBtn) {
        logoutBtn.onclick = () => {
          Auth.logoutTeacher();
          navigateTo('login');
        };
      }
      document.getElementById('btnExportCSV').onclick = () => this.exportCSV();
      document.getElementById('btnExportJSON').onclick = () => this.exportJSON();
      document.getElementById('detailClose').onclick = () => this.closeDetail();
      document.getElementById('searchInput').oninput = () => this.renderTable();
      document.getElementById('classFilter').onchange = () => this.renderTable();
      document.getElementById('statusFilter').onchange = () => this.renderTable();
    }

    await this.load();
  },

  async load() {
    const res = await API.getDashboard();
    this.data = res;
    this.renderStats();
    this.renderCharts();
    this.fillFilters();
    this.renderTable();
  },

  renderStats() {
    const o = this.data.overview;
    const items = [
      ['นักเรียนทั้งหมด', o.totalStudents],
      ['กำลังเล่น', o.playingCount],
      ['ผ่าน 10 ด่าน', o.gameCompletedCount]
    ];
    const games = this.data.games || [];
    const success = games.filter((g) => g.success);
    const avgScore = success.length
      ? Math.round(success.reduce((a, g) => a + Number(g.score || 0), 0) / success.length)
      : 0;
    items.push(['เฉลี่ยคะแนนด่าน', avgScore]);
    document.getElementById('statGrid').innerHTML = items.map(([label, value]) => `
      <div class="stat-card">
        <div class="label">${label}</div>
        <div class="value">${value}</div>
      </div>
    `).join('');
  },

  renderCharts() {
    const o = this.data.overview;
    const levels = this.data.levelStats || {};
    document.getElementById('chartPrePost').innerHTML = Array.from({ length: 10 }, (_, i) => {
      const L = i + 1;
      const avg = Math.round(Number(levels[L]?.avgScore || 0));
      return this.bar('L' + L, avg, 100);
    }).join('');

    document.getElementById('chartLevels').innerHTML = Array.from({ length: 10 }, (_, i) => {
      const L = i + 1;
      const n = levels[L]?.clearCount || 0;
      return this.bar('L' + L, n, Math.max(1, o.totalStudents));
    }).join('');
  },

  bar(label, value, max) {
    const pct = Math.min(100, Math.round((Number(value) / max) * 100));
    return `
      <div class="bar-row">
        <span>${label}</span>
        <div class="bar-track"><span style="width:${pct}%"></span></div>
        <span>${value}</span>
      </div>`;
  },

  fillFilters() {
    const classes = [...new Set(this.data.students.map((s) => s.class))].sort();
    const sel = document.getElementById('classFilter');
    if (!sel) return;
    const keep = sel.value;
    sel.innerHTML = '<option value="">ทุกชั้น</option>';
    classes.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      sel.appendChild(opt);
    });
    if (keep && classes.includes(keep)) sel.value = keep;
  },

  filteredStudents() {
    const q = document.getElementById('searchInput').value.trim().toLowerCase();
    const cls = document.getElementById('classFilter').value;
    const st = document.getElementById('statusFilter').value;
    return this.data.students.filter((s) => {
      if (cls && s.class !== cls) return false;
      if (st && s.status !== st) return false;
      if (q) {
        const hay = `${s.student_id} ${s.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  },

  renderTable() {
    const tbody = document.querySelector('#studentTable tbody');
    const rows = this.filteredStudents();
    tbody.innerHTML = rows.map((s) => {
      const games = (this.data.games || []).filter((g) =>
        String(g.studentId || g.student_id) === String(s.student_id)
      );
      const passed = {};
      games.filter((g) => g.success).forEach((g) => {
        const L = Number(g.level);
        if (!passed[L] || g.score > passed[L].score) passed[L] = g;
      });
      const n = Object.keys(passed).length;
      const scores = Object.values(passed).map((g) => Number(g.score || 0));
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : '–';
      const stars = Object.values(passed).reduce((a, g) => a + Number(g.stars || 0), 0);
      return `<tr>
        <td><button type="button" class="linkish" data-id="${s.student_id}">${s.student_id} · ${s.name}</button></td>
        <td>${s.class}</td>
        <td>${n}/10</td>
        <td>${avg}</td>
        <td>${stars}</td>
        <td>${games.length}</td>
        <td>${s.status}</td>
      </tr>`;
    }).join('') || `<tr><td colspan="7">ไม่พบข้อมูล</td></tr>`;

    tbody.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.onclick = () => this.openDetail(btn.dataset.id);
    });
  },

  async openDetail(studentId) {
    const res = await API.getStudentDetail(studentId);
    const s = res.student;
    const sum = res.summary || {};
    document.getElementById('detailTitle').textContent = `${s.student_id} · ${s.name}`;
    document.getElementById('detailStats').innerHTML = `
      <div class="stat-card"><div class="label">ด่านที่ผ่าน</div><div class="value">${sum.completed_levels ?? 0}/10</div></div>
      <div class="stat-card"><div class="label">สถานะ</div><div class="value" style="font-size:1rem;">${s.status}</div></div>
    `;
    const tbody = document.querySelector('#detailLevels tbody');
    tbody.innerHTML = Array.from({ length: 10 }, (_, i) => {
      const L = i + 1;
      const info = res.levelBest[L] || {};
      const best = info.best;
      return `<tr>
        <td>${L}</td>
        <td>${best ? best.score : '–'}</td>
        <td>${best ? best.stars : '–'}</td>
        <td>${info.attempts || 0}</td>
        <td>${best ? best.duration + 's' : '–'}</td>
        <td>${best ? best.errors : '–'}</td>
        <td>${info.status}</td>
      </tr>`;
    }).join('');

    const modal = document.getElementById('detailModal');
    modal.classList.remove('hidden');
    modal.style.display = 'grid';
  },

  closeDetail() {
    const modal = document.getElementById('detailModal');
    modal.classList.add('hidden');
    modal.style.display = 'none';
  },

  async exportJSON() {
    const res = await API.exportData('json');
    this.download(
      'codequest-export.json',
      JSON.stringify(res.data, null, 2),
      'application/json'
    );
  },

  async exportCSV() {
    const res = await API.exportData('csv');
    const students = res.data.students || [];
    const headers = [
      'student_id', 'name', 'class', 'status', 'completed_levels'
    ];
    const lines = [headers.join(',')];
    students.forEach((s) => {
      lines.push(headers.map((h) => csvEscape(s[h])).join(','));
    });
    // Game progress sheet-like section
    lines.push('');
    lines.push('timestamp,studentId,level,attempt,duration,commandsUsed,success,score,stars,errors');
    (res.data.games || []).forEach((g) => {
      lines.push([
        g.timestamp, g.studentId, g.level, g.attempt, g.duration,
        g.commandsUsed, g.success, g.score, g.stars, g.errors
      ].map(csvEscape).join(','));
    });
    this.download('codequest-export.csv', lines.join('\n'), 'text/csv');
  },

  download(filename, text, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
};

function csvEscape(v) {
  const s = v == null ? '' : String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('[data-view]')) Dash.init();
});
