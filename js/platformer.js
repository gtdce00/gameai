/**
 * CODE QUEST Platformer — เดิน/กระโดดแบบมาริโอ้ ถึงประตูแล้วเรียงขั้นตอน
 * สไปรต์: Kenney Pixel Platformer (CC0) + ภาพที่สร้างในโปรเจกต์
 */
const Platformer = {
  TILE: 36,
  canvas: null,
  ctx: null,
  level: null,
  grid: [],
  rows: 0,
  cols: 0,
  player: null,
  keys: {},
  cameraX: 0,
  coins: 0,
  coinsTotal: 0,
  running: false,
  loopId: 0,
  onDoor: null,
  onNeedCoins: null,
  onDie: null,
  dead: false,
  doorReached: false,
  imgs: {},
  ready: false,
  tickN: 0,

  async init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = Math.min(960, window.innerWidth - 24);
    this.canvas.height = 360;
    await this.loadImages();
    this.bindInput();
    this.ready = true;
  },

  loadImages() {
    const map = {
      hero: 'assets/characters/hero-robot.png',
      dude: 'assets/characters/dude.png',
      chars: 'assets/characters/characters.png',
      tiles: 'assets/tiles/tilemap.png',
      door: 'assets/icons/door-glow.png',
      coin: 'assets/icons/coin-star.png',
      bg: 'assets/backgrounds/bg-hills.png'
    };
    const jobs = Object.entries(map).map(([key, src]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.imgs[key] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = src;
    }));
    return Promise.all(jobs);
  },

  bindInput() {
    if (this._inputBound) return;
    this._inputBound = true;
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      this.keys[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  },

  setTouch(code, down) {
    this.keys[code] = down;
  },

  load(level) {
    this.stop();
    this.level = level;
    this.grid = level.world.map((r) => r.split(''));
    this.rows = this.grid.length;
    this.cols = Math.max(...this.grid.map((r) => r.length));
    this.grid = this.grid.map((r) => {
      while (r.length < this.cols) r.push('.');
      return r;
    });
    this.coins = 0;
    this.coinsTotal = 0;
    this.dead = false;
    this.doorReached = false;
    this.cameraX = 0;
    let sx = 1, sy = this.rows - 2;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (this.grid[y][x] === 'S') { sx = x; sy = y; this.grid[y][x] = '.'; }
        if (this.grid[y][x] === 'C') this.coinsTotal++;
      }
    }
    const T = this.TILE;
    this.player = {
      x: sx * T + 4,
      y: sy * T - 8,
      vx: 0, vy: 0,
      w: 26, h: 38,
      facing: 1,
      onGround: false
    };
    this.resize();
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.update();
      this.draw();
      this.loopId = requestAnimationFrame(loop);
    };
    this.loopId = requestAnimationFrame(loop);
  },

  stop() {
    this.running = false;
    if (this.loopId) cancelAnimationFrame(this.loopId);
  },

  resize() {
    if (!this.canvas) return;
    this.canvas.width = Math.min(960, Math.max(320, (this.canvas.parentElement?.clientWidth || 960) - 8));
    this.canvas.height = 360;
  },

  tileAt(px, py) {
    const T = this.TILE;
    const tx = Math.floor(px / T);
    const ty = Math.floor(py / T);
    if (ty < 0 || tx < 0 || ty >= this.rows || tx >= this.cols) return '#';
    return this.grid[ty][tx];
  },

  solid(ch) { return ch === '#' || ch === '='; },

  overlaps(ch) {
    const p = this.player;
    const pts = [
      [p.x + 4, p.y + 4], [p.x + p.w - 4, p.y + 4],
      [p.x + 4, p.y + p.h - 4], [p.x + p.w - 4, p.y + p.h - 4],
      [p.x + p.w / 2, p.y + p.h / 2]
    ];
    return pts.some(([x, y]) => this.tileAt(x, y) === ch);
  },

  collectCoins() {
    const T = this.TILE;
    const p = this.player;
    const x0 = Math.floor(p.x / T);
    const y0 = Math.floor(p.y / T);
    for (let y = y0; y <= y0 + 2; y++) {
      for (let x = x0; x <= x0 + 2; x++) {
        if (y >= 0 && x >= 0 && y < this.rows && x < this.cols && this.grid[y][x] === 'C') {
          const cx = x * T + T / 2;
          const cy = y * T + T / 2;
          if (Math.abs(p.x + p.w / 2 - cx) < T && Math.abs(p.y + p.h / 2 - cy) < T) {
            this.grid[y][x] = '.';
            this.coins++;
            GameEngine.beep?.(880, 0.06);
          }
        }
      }
    }
  },

  update() {
    if (this.dead || this.doorReached) return;
    this.tickN++;
    const p = this.player;
    const left = this.keys.ArrowLeft || this.keys.KeyA;
    const right = this.keys.ArrowRight || this.keys.KeyD;
    const jump = this.keys.ArrowUp || this.keys.Space || this.keys.KeyW;

    const acc = 0.55, max = 4.2, fric = 0.82;
    if (left) { p.vx -= acc; p.facing = -1; }
    if (right) { p.vx += acc; p.facing = 1; }
    if (!left && !right) p.vx *= fric;
    p.vx = Math.max(-max, Math.min(max, p.vx));

    p.vy += 0.28;
    if (jump && p.onGround) {
      p.vy = -11.4;
      p.onGround = false;
      GameEngine.beep?.(520, 0.05);
    }

    this.moveAxis(p.vx, 0);
    this.moveAxis(0, p.vy);

    if (p.y > this.rows * this.TILE + 40) this.kill();
    if (this.overlaps('^')) this.kill();

    this.collectCoins();

    if (this.overlaps('D')) {
      this.doorReached = true;
      this.running = false;
      GameEngine.beep?.(740, 0.12);
      if (this.onDoor) this.onDoor();
    }

    const view = this.canvas.width;
    const target = p.x - view * 0.35;
    this.cameraX += (target - this.cameraX) * 0.12;
    this.cameraX = Math.max(0, Math.min(this.cameraX, this.cols * this.TILE - view));
  },

  moveAxis(dx, dy) {
    const p = this.player;
    p.x += dx;
    p.y += dy;
    p.onGround = false;
    const T = this.TILE;
    const x0 = Math.floor(p.x / T) - 1;
    const y0 = Math.floor(p.y / T) - 1;
    for (let y = y0; y <= y0 + 3; y++) {
      for (let x = x0; x <= x0 + 3; x++) {
        if (y < 0 || x < 0 || y >= this.rows || x >= this.cols) continue;
        if (!this.solid(this.grid[y][x])) continue;
        const rx = x * T, ry = y * T;
        if (p.x < rx + T && p.x + p.w > rx && p.y < ry + T && p.y + p.h > ry) {
          if (dx > 0) p.x = rx - p.w;
          if (dx < 0) p.x = rx + T;
          if (dy > 0) { p.y = ry - p.h; p.vy = 0; p.onGround = true; }
          if (dy < 0) { p.y = ry + T; p.vy = 0; }
        }
      }
    }
  },

  kill() {
    if (this.dead) return;
    this.dead = true;
    this.running = false;
    GameEngine.beep?.(180, 0.14);
    if (this.onDie) this.onDie();
  },

  reset() {
    if (this.level) this.load(this.level);
  },

  draw() {
    const { ctx, canvas, TILE: T } = this;
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (this.imgs.bg) {
      const bg = this.imgs.bg;
      const par = -this.cameraX * 0.25;
      ctx.drawImage(bg, par % canvas.width, 0, canvas.width, canvas.height);
      ctx.drawImage(bg, (par % canvas.width) + canvas.width, 0, canvas.width, canvas.height);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
      g.addColorStop(0, '#7ec8ff');
      g.addColorStop(1, '#c8f0c8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.save();
    ctx.translate(-Math.floor(this.cameraX), 0);

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const ch = this.grid[y][x];
        const px = x * T, py = y * T;
        if (ch === '#' || ch === '=') {
          if (this.imgs.tiles) {
            const tw = 18;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.imgs.tiles, 0, 0, tw, tw, px, py, T, T);
          } else {
            ctx.fillStyle = ch === '=' ? '#5d9b3e' : '#3d7a28';
            ctx.fillRect(px, py, T, T);
            ctx.fillStyle = '#7dce4a';
            ctx.fillRect(px, py, T, 6);
          }
        } else if (ch === 'C') {
          if (this.imgs.coin) ctx.drawImage(this.imgs.coin, px + 4, py + 4, T - 8, T - 8);
          else {
            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(px + T / 2, py + T / 2, 10, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (ch === 'D') {
          if (this.imgs.door) ctx.drawImage(this.imgs.door, px - 6, py - T, T + 12, T * 2);
          else {
            ctx.fillStyle = '#8d4b2b';
            ctx.fillRect(px + 4, py - T + 8, T - 8, T * 2 - 8);
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(px + T / 2 + 4, py + 10, 6, 6);
          }
        } else if (ch === '^') {
          ctx.fillStyle = '#d64545';
          ctx.beginPath();
          ctx.moveTo(px, py + T);
          ctx.lineTo(px + T / 2, py + 4);
          ctx.lineTo(px + T, py + T);
          ctx.fill();
        }
      }
    }

    const p = this.player;
    const bob = p.onGround ? 0 : Math.sin(this.tickN / 4) * 1;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + bob);
    ctx.scale(p.facing, 1);
    if (this.imgs.hero) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.imgs.hero, -p.w / 2, 0, p.w + 6, p.h + 4);
    } else if (this.imgs.dude) {
      const frame = p.onGround && Math.abs(p.vx) > 0.4 ? 1 + Math.floor(this.tickN / 6) % 4 : 4;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.imgs.dude, frame * 32, 0, 32, 48, -16, 0, 32, p.h);
    } else {
      ctx.fillStyle = '#7ad7ff';
      ctx.fillRect(-p.w / 2, 0, p.w, p.h);
      ctx.fillStyle = '#123047';
      ctx.fillRect(-8, 10, 5, 5);
      ctx.fillRect(4, 10, 5, 5);
      ctx.fillStyle = '#ff8a3d';
      ctx.fillRect(-10, 24, 20, 6);
    }
    ctx.restore();
    ctx.restore();

    ctx.fillStyle = 'rgba(8,30,45,.55)';
    ctx.fillRect(8, 8, 168, 36);
    ctx.fillStyle = '#fff';
    ctx.font = '700 14px Sarabun, sans-serif';
    ctx.fillText('เหรียญ ' + this.coins + '/' + this.coinsTotal, 18, 32);
  }
};

function getFeedback(reason) {
  const tips = {
    wall: ['ลองตรวจสอบสิ่งกีดขวางด้านหน้า', 'ลำดับขั้นตอนอาจยังไม่ถูก'],
    order: ['ลองตรวจลำดับขั้นอีกครั้ง จากเริ่มจนจบ'],
    coins: ['ยังเก็บเหรียญไม่ครบ ลองสำรวจแท่นด้านบน'],
    dead: ['ลองจังหวะกระโดดใหม่ แล้วไปประตูอีกครั้ง'],
    incomplete: ['ยังไม่ครบขั้นตอนที่ประตูต้องการ']
  };
  const list = tips[reason] || tips.incomplete;
  return list[Math.floor(Math.random() * list.length)];
}

function scoreAttempt({ success, commandCount, optimal, attempt, duration, errors }) {
  if (!success) return { score: 0, stars: 0 };
  let score = 70;
  if (commandCount <= (optimal || commandCount)) score += 15;
  if (attempt <= 2) score += 8;
  if (duration < 120) score += 5;
  if (!errors) score += 5;
  score = Math.min(100, score);
  let stars = 1;
  if (score >= 90) stars = 3;
  else if (score >= 75) stars = 2;
  return { score, stars };
}

const GameEngine = {
  soundOn: true,
  _ac: null,
  beep(freq, dur) {
    if (!this.soundOn) return;
    try {
      const ctx = this._ac || (this._ac = new (window.AudioContext || window.webkitAudioContext)());
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq;
      o.type = 'sine';
      g.gain.value = 0.04;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch (_) { /* ignore */ }
  },
  stop() { Platformer.stop(); },
  init(canvas) { return Platformer.init(canvas); }
};
