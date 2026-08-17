/**
 * ภาพประกอบเฉพาะข้อ — SVG ในตัว ไม่พึ่งเน็ต
 * ใช้คู่กับรูปสถานการณ์ PNG ใน assets/questions/sit1–6.png
 */
function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h) + s.charCodeAt(i) | 0;
  return h;
}
function svgScene(title, inner) {
  const gid = 'g' + Math.abs(hashCode(title));
  return `<svg viewBox="0 0 360 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0b4f78"/>
        <stop offset="100%" stop-color="#1fa3a3"/>
      </linearGradient>
    </defs>
    <rect width="360" height="180" rx="16" fill="url(#${gid})"/>
    <text x="18" y="28" fill="#fff" font-size="14" font-family="Sarabun, sans-serif" font-weight="700">${title}</text>
    ${inner.join('')}
  </svg>`;
}
function getQuestionArt(id) {
  const arts = {
    1: svgScene('เก็บดาว 3 จุด', [
      star(40, 70), star(160, 40), star(280, 80),
      bot(40, 130), flag(300, 130)
    ]),
    2: svgScene('เก็บแล้วกลับฐาน', [
      bot(40, 120), star(160, 50), home(280, 110)
    ]),
    3: svgScene('แยกเป็นขั้นย่อย', [
      box(30, 50, 'ใหญ่'), arrow(), box(150, 50, '1'), box(210, 50, '2'), box(270, 50, '3')
    ]),
    4: svgScene('พิกัดดาว', [
      gridMini(), bot(50, 140), star(50, 50), star(220, 50)
    ]),
    5: svgScene('แบ่งงานทีละขั้น', [
      box(40, 70, 'ไป'), box(130, 70, 'เก็บ'), box(220, 70, 'กลับ')
    ]),
    6: svgScene('เดิน เลี้ยว เดิน เลี้ยว', [
      pathL(40), pathL(140), pathL(240)
    ]),
    7: svgScene('หาความซ้ำ', [
      box(30, 80, 'A'), box(90, 80, 'A'), box(150, 80, 'A'), box(230, 80, 'ทำซ้ำ')
    ]),
    8: svgScene('ตัว L สามรอบ', [
      pathL(40), pathL(140), pathL(240)
    ]),
    9: svgScene('รูปแบบช่วยย่อคำสั่ง', [
      box(40, 70, 'ยาว'), arrow(), box(200, 70, 'สั้น')
    ]),
    10: svgScene('หน้า หน้า ขวา ×2', [
      box(20, 80, 'หน้า×2'), box(120, 80, 'ขวา'), box(210, 80, 'ซ้ำ')
    ]),
    11: svgScene('ข้อมูลเยอะ', [
      deco(), pathSimple(), flag(300, 120)
    ]),
    12: svgScene('เลือกข้อมูลสำคัญ', [
      box(40, 70, 'จำเป็น'), box(180, 70, 'ไม่จำเป็น')
    ]),
    13: svgScene('ละเลยของตกแต่ง', [
      deco(), bot(40, 130), flag(300, 130)
    ]),
    14: svgScene('ดูเฉพาะทางเดิน', [
      pathSimple(), bot(40, 130)
    ]),
    15: svgScene('คัดกรองข้อมูล', [
      box(40, 60, 'ทั้งหมด'), arrow(), box(200, 60, 'สำคัญ')
    ]),
    16: svgScene('อัลกอริทึม', [
      box(30, 70, '1'), box(110, 70, '2'), box(190, 70, '3'), flag(280, 70)
    ]),
    17: svgScene('หันบน แล้วไปขวา', [
      bot(80, 90), arrowR()
    ]),
    18: svgScene('ลำดับชัดเจน', [
      box(40, 70, 'เริ่ม'), box(140, 70, 'ทำ'), box(240, 70, 'จบ')
    ]),
    19: svgScene('กำแพงด้านหน้า', [
      bot(60, 90), wall(140, 50), flag(260, 90)
    ]),
    20: svgScene('วางแผนก่อนวิ่ง', [
      box(40, 70, 'แผน'), arrow(), box(200, 70, 'RUN')
    ]),
    21: svgScene('เดินหน้า 2 ช่อง', [
      bot(40, 100), box(140, 90, '1'), box(210, 90, '2'), flag(290, 100)
    ]),
    22: svgScene('เจอสิ่งกีดขวาง', [
      bot(50, 100), spike(140, 110), flag(280, 100)
    ]),
    23: svgScene('ถ้า...แล้ว...', [
      box(40, 70, 'IF'), box(150, 70, 'THEN')
    ]),
    24: svgScene('โล่งก็เดินหน้า', [
      bot(50, 100), box(150, 80, 'โล่ง'), flag(280, 100)
    ]),
    25: svgScene('ตัดสินใจตามสถานการณ์', [
      box(40, 50, 'มีหนาม'), box(40, 110, 'ไม่มี'), flag(260, 80)
    ]),
    26: svgScene('เลี้ยวเร็วไป', [
      bot(40, 100), box(140, 80, 'เลี้ยว?'), wall(240, 60)
    ]),
    27: svgScene('ตรวจทีละขั้น', [
      box(30, 80, '1'), box(100, 80, '2'), box(170, 80, '3'), box(250, 80, 'ตรวจ')
    ]),
    28: svgScene('หา → แก้ → ทดสอบ', [
      box(20, 80, 'หา'), box(110, 80, 'แก้'), box(200, 80, 'ลองใหม่')
    ]),
    29: svgScene('ชนกำแพง', [
      bot(50, 90), wall(150, 50)
    ]),
    30: svgScene('ทดสอบซ้ำ', [
      box(40, 70, 'แก้'), arrow(), box(200, 70, 'RUN ใหม่')
    ])
  };
  return arts[id] || svgScene('CODE QUEST', [bot(160, 90)]);
}
function bot(x, y) {
  return `<g transform="translate(${x},${y})">
    <rect x="0" y="0" width="36" height="36" rx="10" fill="#7ad7ff"/>
    <circle cx="12" cy="14" r="4" fill="#123047"/>
    <circle cx="24" cy="14" r="4" fill="#123047"/>
    <rect x="8" y="24" width="20" height="6" rx="3" fill="#ff8a3d"/>
  </g>`;
}
function star(x, y) {
  return `<polygon transform="translate(${x},${y})" points="12,0 15,8 24,8 17,13 19,22 12,17 5,22 7,13 0,8 9,8" fill="#ffd166"/>`;
}
function flag(x, y) {
  return `<g transform="translate(${x},${y})">
    <rect x="0" y="0" width="6" height="40" fill="#fff"/>
    <polygon points="6,0 34,12 6,24" fill="#7dffa3"/>
  </g>`;
}
function home(x, y) {
  return `<g transform="translate(${x},${y})">
    <polygon points="24,0 48,18 0,18" fill="#ff8a3d"/>
    <rect x="8" y="18" width="32" height="24" fill="#fff"/>
  </g>`;
}
function box(x, y, t) {
  return `<g transform="translate(${x},${y})">
    <rect width="70" height="44" rx="10" fill="#fff"/>
    <text x="35" y="28" text-anchor="middle" font-size="13" font-family="Sarabun,sans-serif" font-weight="700" fill="#123047">${t}</text>
  </g>`;
}
function arrow() {
  return `<text x="125" y="95" font-size="28" fill="#ffd166">→</text>`;
}
function arrowR() {
  return `<text x="140" y="110" font-size="36" fill="#ffd166">→</text>`;
}
function pathL(x) {
  return `<path d="M${x} 140 h50 v-50" stroke="#ffd166" stroke-width="8" fill="none" stroke-linecap="round"/>`;
}
function wall(x, y) {
  return `<rect x="${x}" y="${y}" width="28" height="80" rx="4" fill="#314b5e"/>`;
}
function spike(x, y) {
  return `<polygon points="${x},${y + 30} ${x + 16},${y} ${x + 32},${y + 30}" fill="#d64545"/>`;
}
function deco() {
  return `<circle cx="90" cy="70" r="10" fill="#b8f2e6"/><circle cx="180" cy="55" r="8" fill="#ffc9c9"/><circle cx="250" cy="75" r="11" fill="#e599f7"/>`;
}
function pathSimple() {
  return `<rect x="40" y="140" width="260" height="14" rx="7" fill="#7dffa3"/>`;
}
function gridMini() {
  return `<g stroke="rgba(255,255,255,.35)" fill="none">
    <rect x="40" y="48" width="160" height="120"/>
    <path d="M40 88 h160 M40 128 h160 M80 48 v120 M120 48 v120 M160 48 v120"/>
  </g>`;
}
