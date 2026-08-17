/**
 * ภาพนิ่งแต่ละด่าน — ทุกอย่างอยู่ระดับพื้น เน้นบทเรียน ไม่ต้องกระโดดเก็บเหรียญ
 */
function lvHash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h) + s.charCodeAt(i) | 0;
  return h;
}
function stillScene(title, inner) {
  const gid = 'lv' + Math.abs(lvHash(title));
  return `<svg viewBox="0 0 640 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0b4f78"/>
        <stop offset="100%" stop-color="#1fa3a3"/>
      </linearGradient>
    </defs>
    <rect width="640" height="280" rx="18" fill="url(#${gid})"/>
    <rect x="0" y="232" width="640" height="48" fill="#2d6a4f"/>
    <rect x="0" y="224" width="640" height="10" fill="#40916c"/>
    <text x="24" y="36" fill="#fff" font-size="18" font-family="Sarabun, sans-serif" font-weight="700">${title}</text>
    ${inner.join('')}
  </svg>`;
}
function stillBot(x, y) {
  return `<g transform="translate(${x},${y})">
    <rect x="0" y="0" width="44" height="44" rx="12" fill="#7ad7ff"/>
    <circle cx="14" cy="16" r="5" fill="#123047"/>
    <circle cx="30" cy="16" r="5" fill="#123047"/>
    <rect x="10" y="28" width="24" height="7" rx="3" fill="#ff8a3d"/>
  </g>`;
}
function stillDoor(x, y) {
  return `<g transform="translate(${x},${y})">
    <rect width="46" height="70" rx="8" fill="#ffd166"/>
    <rect x="8" y="12" width="30" height="46" rx="4" fill="#0b4f78"/>
    <circle cx="34" cy="38" r="4" fill="#ffd166"/>
  </g>`;
}
function stillCoin(x, y) {
  return `<g transform="translate(${x},${y})">
    <circle cx="14" cy="14" r="14" fill="#ffd166"/>
    <text x="14" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="#7c4a00">★</text>
  </g>`;
}
function stillFlag(x, y) {
  return `<g transform="translate(${x},${y})">
    <rect width="6" height="48" fill="#fff"/>
    <polygon points="6,0 36,14 6,28" fill="#7dffa3"/>
  </g>`;
}
function stillBox(x, y, t) {
  return `<g transform="translate(${x},${y})">
    <rect width="100" height="38" rx="10" fill="#fff"/>
    <text x="50" y="25" text-anchor="middle" font-size="13" font-family="Sarabun,sans-serif" font-weight="700" fill="#123047">${t}</text>
  </g>`;
}

function getLevelArt(id) {
  const GROUND = 178;
  const arts = {
    1: stillScene('ด่าน 1 · ทีละขั้น', [
      stillBot(40, GROUND), stillCoin(180, 190), stillCoin(280, 190),
      stillDoor(480, 154), stillFlag(550, 176),
      stillBox(200, 50, '1 เริ่ม'), stillBox(320, 50, '2 เดิน'), stillBox(440, 50, '3 เปิด')
    ]),
    2: stillScene('ด่าน 2 · วางแผนก่อน', [
      stillBot(40, GROUND), stillCoin(220, 190), stillDoor(500, 154),
      stillBox(160, 50, 'คิดก่อน'), stillBox(300, 50, 'แล้วทำ')
    ]),
    3: stillScene('ด่าน 3 · แยกงาน', [
      stillBot(36, GROUND), stillCoin(140, 190), stillCoin(230, 190), stillCoin(320, 190),
      stillDoor(500, 154), stillBox(200, 48, 'เก็บทีละดวง')
    ]),
    4: stillScene('ด่าน 4 · รูปแบบซ้ำ', [
      stillBot(28, GROUND),
      stillCoin(130, 190), stillCoin(210, 190), stillCoin(290, 190), stillCoin(370, 190),
      stillDoor(510, 154), stillBox(220, 48, 'ซ้ำแบบเดิม')
    ]),
    5: stillScene('ด่าน 5 · เลือกสิ่งจำเป็น', [
      `<circle cx="160" cy="80" r="12" fill="#b8f2e6"/>`,
      `<circle cx="230" cy="70" r="10" fill="#ffc9c9"/>`,
      `<circle cx="300" cy="85" r="11" fill="#e599f7"/>`,
      stillBot(40, GROUND), stillCoin(240, 190), stillDoor(500, 154),
      stillBox(360, 48, 'ไม่ต้องใช้สี')
    ]),
    6: stillScene('ด่าน 6 · ทำซ้ำ', [
      stillBot(28, GROUND), stillCoin(140, 190), stillCoin(230, 190), stillCoin(320, 190),
      stillDoor(500, 154), stillBox(400, 48, 'ทำซ้ำ × 3')
    ]),
    7: stillScene('ด่าน 7 · ถ้าโล่งแล้วเดิน', [
      stillBot(40, GROUND), stillCoin(250, 190), stillDoor(500, 154),
      stillBox(160, 48, 'โล่งไหม?'), stillBox(300, 48, 'เดินหน้า')
    ]),
    8: stillScene('ด่าน 8 · หาข้อผิด', [
      stillBot(40, GROUND), stillDoor(220, 154), stillFlag(520, 176),
      stillBox(300, 48, 'ลำดับผิด'), stillBox(430, 48, 'แก้ให้ถูก')
    ]),
    9: stillScene('ด่าน 9 · หลายขั้น', [
      stillBot(28, GROUND), stillCoin(160, 190), stillCoin(260, 190), stillDoor(500, 154),
      stillBox(180, 48, 'แผน'), stillBox(300, 48, 'เก็บ'), stillBox(420, 48, 'เปิด')
    ]),
    10: stillScene('ด่าน 10 · สรุปนักคิด', [
      stillBot(24, GROUND), stillCoin(140, 190), stillCoin(220, 190), stillCoin(300, 190),
      stillDoor(480, 154), stillFlag(550, 176),
      stillBox(160, 48, 'แยกงาน'), stillBox(290, 48, 'หารูปแบบ'), stillBox(430, 48, 'ตรวจ')
    ])
  };
  return arts[id] || stillScene('CODE QUEST', [stillBot(280, GROUND)]);
}
