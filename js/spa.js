/**
 * SPA bootstrap — เปิดมาที่หน้าแรกเสมอ ต้องล็อกอินก่อนเข้าใช้งาน
 */
document.addEventListener('DOMContentLoaded', () => {
  bindLoginForms();

  Router.on('home', () => updateHomeSessionUI());
  Router.on('login', () => {
    bindLoginForms();
    updateLoginSessionUI();
  });
  Router.on('game', () => GameApp.init());
  Router.on('result', () => loadResultPage());
  Router.on('dashboard', () => Dash.init());

  const params = new URLSearchParams(location.search);
  let start = 'home';
  if (params.get('mode') === 'teacher' || params.get('view') === 'dashboard') {
    const teacher = Storage.getTeacherSession();
    start = teacher ? 'dashboard' : 'login';
  }

  Router.start(start);
});

function updateHomeSessionUI() {
  const box = document.getElementById('homeResumeBox');
  if (!box) return;
  const student = Auth.getSession();
  if (student && student.role === 'student') {
    box.classList.remove('hidden');
    document.getElementById('homeResumeText').textContent =
      `เคยเข้าใช้งานแล้ว: ${student.name} (${student.studentId}) · สถานะ ${student.status}`;
  } else {
    box.classList.add('hidden');
  }
}

function updateLoginSessionUI() {
  const box = document.getElementById('loginResumeBox');
  if (!box) return;
  const student = Auth.getSession();
  if (student && student.role === 'student') {
    box.classList.remove('hidden');
    document.getElementById('loginResumeText').textContent =
      `${student.name} (${student.studentId}) — กด「ทำต่อ」เพื่อไปต่อจากจุดเดิม`;
  } else {
    box.classList.add('hidden');
  }
}

function continueStudentSession() {
  const student = Auth.getSession();
  if (!student) {
    navigateTo('login');
    return;
  }
  navigateTo(getRouteForStatus(student.status));
}

function logoutAndStayHome() {
  Auth.logout();
  Auth.logoutTeacher();
  updateHomeSessionUI();
  updateLoginSessionUI();
  navigateTo('home');
}
