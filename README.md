# CODE QUEST: ภารกิจนักคิด

เกมการศึกษาแบบบล็อกคำสั่งสำหรับนักเรียนชั้น ป.5  
ส่งเสริมทักษะการคิดเชิงคำนวณ (CT) และความสามารถในการแก้ปัญหา

## โครงสร้างไฟล์

```
/
├── index.html
├── login.html
├── pretest.html
├── game.html
├── posttest.html
├── result.html
├── dashboard.html
├── css/
├── js/
│   ├── config.js          ← ตั้งค่าจุดเดียว
│   ├── questions.js       ← Question Bank 30 ข้อ
│   ├── answer-key.js      ← เฉลย (Demo)
│   ├── levels.js          ← ด่าน 1–10
│   ├── game-engine.js
│   └── ...
├── assets/
└── google-apps-script/
    ├── Code.gs
    └── config.gs
```

## ให้นักเรียนเข้าแบบลิงก์เดียว (แนะนำ)

1. รัน `tools/build-gas-app.ps1` เพื่อสร้าง `google-apps-script/App.html`
2. ใน Apps Script สร้างไฟล์ HTML ชื่อ **App** (File type: HTML) แล้ววางเนื้อหาจาก `App.html`
3. อัปเดต `Code.gs` (มี `doGet` เสิร์ฟหน้า App แล้ว)
4. Deploy → New version
5. ให้นักเรียนเปิด **Web App URL** เพียงลิงก์เดียว (ทำ QR Code ได้)

หรือเปิดในเครื่อง: ดับเบิลคลิก **`app.html`** / **`index.html`**

## ลำดับการใช้งานนักเรียน

LOGIN → PRE-TEST (30) → GAME HUB → Level 1–10 → POST-TEST (30) → RESULT

## ตั้งค่า Google Sheets

1. สร้าง Google Spreadsheet ใหม่
2. คัดลอก **Spreadsheet ID** จาก URL  
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`
3. เปิด Extensions → Apps Script
4. วางโค้ดจาก:
   - `google-apps-script/config.gs`
   - `google-apps-script/Code.gs`
5. ใส่ Spreadsheet ID ใน `config.gs`
6. รันฟังก์ชัน `setupSheets()` หนึ่งครั้ง (อนุญาตสิทธิ์)
7. จะได้ชีต: `Students`, `PreTest`, `GameProgress`, `PostTest`, `Summary`, `Settings`, `Events`

### หัวตารางสำคัญ

| Sheet | Columns |
|-------|---------|
| Students | student_id, name, class, number, status |
| PreTest / PostTest | timestamp, student_id, q1…q30, score, duration, event_id |
| GameProgress | timestamp, student_id, level, attempt, duration, commands, success, errors, score, stars, … |
| Summary | student_id, name, class, pre_score, post_score, difference, pre_percent, post_percent, completed_levels |

## Deploy Google Apps Script Web App

1. ใน Apps Script: **Deploy → New deployment**
2. Type: **Web app**
3. Execute as: **Me**
4. Who has access: **Anyone**
5. Deploy แล้วคัดลอก **Web App URL**
6. ใส่ URL ใน `js/config.js` → `GAS_WEB_APP_URL`
7. ตั้ง `DEMO_MODE: false`

## โหมดต่าง ๆ

| ตัวแปร | ไฟล์ | ความหมาย |
|--------|------|----------|
| `DEMO_MODE: true` | `js/config.js` | ใช้ LocalStorage ไม่ส่ง Sheets |
| `DEMO_MODE: false` | `js/config.js` | เชื่อม GAS จริง |
| `RESEARCH_MODE: true` | `js/config.js` | บังคับลำดับ Pre→Game→Post ไม่แสดงเฉลย |
| `RESEARCH_MODE: false` | `js/config.js` | โหมดทดลองสำหรับครู (ผ่อนกฎลำดับได้ตามที่ปรับในโค้ด) |

## เพิ่มนักเรียน

- **Demo:** แก้ `js/demo-data.js` ใน `DemoDB.ensure()` หรือเพิ่มผ่าน LocalStorage key `codequest_db_students`
- **Production:** เพิ่มแถวในชีต `Students`  
  ตัวอย่าง: `P004 | เด็กหญิงใหม่ | 5/1 | 3 | NOT_STARTED`

## แก้ไขข้อสอบ

แก้ที่ `js/questions.js` เท่านั้น (Question Bank กลาง)  
แก้เฉลยคู่กันที่:

- `js/answer-key.js` (Demo)
- `google-apps-script/config.gs` → `ANSWER_KEY_SERVER` (Production)

Post-test สุ่มลำดับตัวเลือกอัตโนมัติ แต่เก็บคำตอบเป็น key ต้นฉบับก่อนส่งตรวจ

## เพิ่ม Level

เพิ่ม object ในอาร์เรย์ `LEVELS` ที่ `js/levels.js`  
กำหนด `map`, `availableBlocks`, `skills`, `objective` ตามรูปแบบด่านเดิม

## Teacher Dashboard

1. เข้า `login.html?mode=teacher`
2. ใส่รหัสผ่านครู
3. ดู Overview / กราฟ / ตาราง
4. คลิกชื่อนักเรียนเพื่อดูรายละเอียดรายด่าน
5. กด Export CSV หรือ Export JSON

## CT Mapping ด่าน

| Level | CT |
|------|----|
| 1–2 | CT4 |
| 3 | CT1 |
| 4 | CT2 |
| 5 | CT3 |
| 6 | CT2 + CT4 |
| 7 | CT4 |
| 8 | CT5 |
| 9 | CT1 + CT4 + CT5 |
| 10 | CT1–CT5 |

## หมายเหตุงานวิจัย

เครื่องมือนี้เป็นส่วนหนึ่งของวิจัยในชั้นเรียนขนาดเล็ก  
ประกอบด้วยเกม 10 ด่าน + แบบทดสอบ Pre/Post 30 ข้อ + บันทึกพฤติกรรมการเล่น  
ไม่ได้อ้างว่าผ่านการตรวจสอบโดยผู้เชี่ยวชาญภายนอก
