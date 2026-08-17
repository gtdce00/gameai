/**
 * Login — ใช้ได้ทั้ง SPA และหน้าแยก
 */
function bindLoginForms() {
  const studentForm = document.getElementById('studentForm');
  const teacherForm = document.getElementById('teacherForm');
  if (!studentForm || studentForm.dataset.bound) return;
  studentForm.dataset.bound = '1';

  studentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    AppUI.hideAlert('studentError');
    const studentId = document.getElementById('studentId').value;
    const className = document.getElementById('className').value;
    const number = document.getElementById('number').value;
    const btn = document.getElementById('studentSubmit');
    btn.disabled = true;
    AppUI.showLoading(true);
    try {
      const res = await Auth.loginStudent(studentId, className, number);
      if (!res.ok) {
        AppUI.showAlert('studentError', res.message || 'ไม่พบข้อมูลนักเรียน กรุณาตรวจสอบรหัสอีกครั้ง');
        return;
      }
      navigateTo(res.route);
    } catch (err) {
      AppUI.showAlert('studentError', err.message || 'เกิดข้อผิดพลาด');
    } finally {
      btn.disabled = false;
      AppUI.showLoading(false);
    }
  });

  teacherForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    AppUI.hideAlert('teacherError');
    const password = document.getElementById('teacherPassword').value;
    const res = Auth.loginTeacher(password);
    if (!res.ok) {
      AppUI.showAlert('teacherError', res.message);
      return;
    }
    navigateTo('dashboard');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // หน้าแยก: ไม่บังคับข้ามไปข้อสอบ — ให้ล็อกอินเอง
  bindLoginForms();
});
