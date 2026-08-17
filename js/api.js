/**
 * API layer — DEMO_MODE uses LocalStorage; production uses Google Apps Script
 */
const API = {
  async request(action, payload = {}) {
    if (CONFIG.DEMO_MODE) {
      return DemoAPI.handle(action, payload);
    }

    if (!CONFIG.GAS_WEB_APP_URL) {
      throw new Error('ยังไม่ได้ตั้งค่า GAS_WEB_APP_URL ใน config.js');
    }

    const body = {
      action,
      payload,
      eventId: payload.eventId || generateEventId(),
      timestamp: new Date().toISOString()
    };

    try {
      const res = await fetch(CONFIG.GAS_WEB_APP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      // ไม่ ok = error ทางธุรกิจ (เช่น ไม่พบนักเรียน) — ส่งกลับให้ UI จัดการ
      if (!data.ok) return data;
      return data;
    } catch (err) {
      Storage.enqueue({ action, payload: body });
      if (location.protocol === 'file:') {
        throw new Error(
          'เชื่อมต่อ Google Sheets ไม่สำเร็จ (เปิดจากไฟล์ท้องถิ่น) — ตรวจสอบเน็ต หรือตั้ง DEMO_MODE: true เพื่อทดลองออฟไลน์'
        );
      }
      throw new Error('การเชื่อมต่อขัดข้อง กำลังพยายามบันทึกข้อมูลอีกครั้ง');
    }
  },

  getStudent(studentId, className, number) {
    return this.request('getStudent', { studentId, className, number });
  },

  savePretest(data) {
    return this.request('savePretest', data);
  },

  saveGameProgress(data) {
    return this.request('saveGameProgress', data);
  },

  savePosttest(data) {
    return this.request('savePosttest', data);
  },

  getStudentResult(studentId) {
    return this.request('getStudentResult', { studentId });
  },

  getDashboard() {
    return this.request('getDashboard', {});
  },

  getStudentList() {
    return this.request('getStudentList', {});
  },

  getStudentDetail(studentId) {
    return this.request('getStudentDetail', { studentId });
  },

  exportData(format) {
    return this.request('exportData', { format });
  },

  async flushQueue() {
    if (CONFIG.DEMO_MODE || !navigator.onLine) return;
    const q = Storage.getQueue();
    if (!q.length) return;
    const remaining = [];
    for (const item of q) {
      try {
        await this.request(item.action, item.payload);
      } catch {
        remaining.push(item);
      }
    }
    Storage.setQueue(remaining);
  }
};

window.addEventListener('online', () => {
  API.flushQueue().catch(() => {});
});
