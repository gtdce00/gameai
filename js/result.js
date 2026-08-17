/**
 * Result page — สรุปเกม 10 ด่าน (ไม่มี Pre/Post)
 */
async function loadResultPage() {
  if (!Auth.guardPage('result')) return;
  const session = Auth.getSession();
  const nameEl = document.getElementById('resultStudent');
  if (nameEl) nameEl.textContent = `${session.name} (${session.studentId})`;

  const logoutBtn = document.getElementById('btnLogoutResult') || document.getElementById('btnLogout');
  if (logoutBtn && !logoutBtn.dataset.bound) {
    logoutBtn.dataset.bound = '1';
    logoutBtn.onclick = () => {
      Auth.logout();
      navigateTo('login');
    };
  }

  try {
    const res = await API.getStudentResult(session.studentId);
    const games = res.games || [];
    const passed = {};
    let stars = 0;
    const bestScores = [];
    games.filter((g) => g.success).forEach((g) => {
      const L = Number(g.level);
      if (!passed[L] || g.score > passed[L].score) passed[L] = g;
    });
    Object.values(passed).forEach((g) => {
      stars += Number(g.stars || 0);
      bestScores.push(Number(g.score || 0));
    });
    const levels = Object.keys(passed).length;
    const avg = bestScores.length
      ? Math.round(bestScores.reduce((a, b) => a + b, 0) / bestScores.length)
      : 0;

    document.getElementById('preScore').textContent = `${levels} / 10`;
    document.getElementById('postScore').textContent = `${avg} / 100`;
    document.getElementById('prePercent').textContent = levels >= 10 ? 'ผ่านครบทุกด่าน' : `เหลืออีก ${10 - levels} ด่าน`;
    document.getElementById('postPercent').textContent = 'จากด่านที่ผ่าน';
    document.getElementById('diffScore').textContent = `${stars} / 30`;
    document.getElementById('gameProgress').textContent = String(games.length);

    let msg = 'ขอบคุณที่ตั้งใจเรียนรู้และฝึกคิดอย่างเป็นขั้นตอน';
    if (levels >= 10) msg = 'ผ่านครบ 10 ด่านแล้ว — เก่งมากที่เรียงขั้นตอนได้จนจบภารกิจ!';
    else if (levels > 0) msg = `ผ่านแล้ว ${levels} ด่าน ลองด่านถัดไปต่อได้จาก Hub`;
    document.getElementById('encourage').textContent = msg;
    document.getElementById('closingMsg').textContent =
      'ข้อความนี้แสดงเฉพาะผลของเธอเอง ไม่มีการเปรียบเทียบกับผู้อื่น';
  } catch (err) {
    document.getElementById('encourage').textContent = err.message || 'โหลดผลลัพธ์ไม่สำเร็จ';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('[data-view]')) loadResultPage();
});
