/**
 * Google Apps Script Config
 * 1) สร้าง Google Sheet ใหม่
 * 2) คัดลอก Spreadsheet ID จาก URL มาใส่ด้านล่าง
 * 3) รันฟังก์ชัน setupSheets() หนึ่งครั้ง
 */
var APP_CONFIG = {
  gameName: 'CODE QUEST: ภารกิจนักคิด',
  version: '1.0.0',
  testVersion: 'CT-P5-v1',
  teacherPassword: 'teacher2026',
  researchMode: true,
  /** ใส่ Spreadsheet ID ที่นี่ */
  spreadsheetId: '1mwDY5Tvi8vkdvI_CYrNfYPCKJJzYWX2gX7ubRI225UM'
};

/**
 * Answer key — เก็บฝั่งเซิร์ฟเวอร์เท่านั้น
 * ต้องตรงกับ js/answer-key.js (ใช้ตอน DEMO_MODE)
 */
var ANSWER_KEY_SERVER = {
  1: 'B', 2: 'C', 3: 'B', 4: 'C', 5: 'B',
  6: 'B', 7: 'B', 8: 'B', 9: 'B', 10: 'A',
  11: 'B', 12: 'B', 13: 'C', 14: 'B', 15: 'B',
  16: 'B', 17: 'B', 18: 'B', 19: 'B', 20: 'B',
  21: 'B', 22: 'B', 23: 'B', 24: 'B', 25: 'A',
  26: 'A', 27: 'B', 28: 'A', 29: 'B', 30: 'A'
};
