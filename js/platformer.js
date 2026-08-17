/**
 * CODE QUEST Platformer — เดินช้า กระโดดแบบมาริโอ้
 * แอสเซ็ตหลัก: โฟลเดอร์ PNG (Forbidden Graveyard 2D Platformer Tileset)
 * ตัวละคร: Kenney Pixel Platformer (ชุด PNG ไม่มีสไปรต์ผู้เล่น)
 */
const Platformer = {
  TILE: 40,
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
  onDie: null,
  dead: false,
  doorReached: false,
  imgs: {},
  ready: false,
  tickN: 0,
  coyote: 0,
  jumpBuf: 0,
  _respawn: 0,
  _inputBound: false,

  async init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    await this.loadImages();
    this.bindInput();
    this.ready = true;
  },

  assetSrc(key, path) {
    if (typeof CQ_ASSETS !== 'undefined' && CQ_ASSETS && CQ_ASSETS[key]) return CQ_ASSETS[key];
    return path;
  },

  loadImages() {
    const map = {
      ground: 'assets/fg/ground.png',
      groundL: 'assets/fg/ground-left.png',
      groundR: 'assets/fg/ground-right.png',
      brick: 'assets/fg/brick.png',
      spike: 'assets/fg/spike.png',
      bonus: 'assets/fg/bonus.png',
      box: 'assets/fg/box.png',
      coin: 'assets/fg/coin.png',
      coin2: 'assets/fg/coin2.png',
      star: 'assets/fg/star.png',
      door: 'assets/fg/door.png',
      tree: 'assets/fg/tree.png',
      bush: 'assets/fg/bush.png',
      headstone: 'assets/fg/headstone.png',
      lantern: 'assets/fg/lantern.png',
      fence: 'assets/fg/fence.png',
      flag: 'assets/fg/flag.png',
      bg: 'assets/fg/bg.png',
      bg2: 'assets/fg/bg2.png',
      chars: 'assets/characters/characters.png',
      dude: 'assets/characters/dude.png'
    };
    const jobs = Object.entries(map).map(([key, src]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.imgs[key] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = this.assetSrc(key, src);
    }));
    return Promise.all(jobs);
  },

  bindInput() {
    if (this._inputBound) return;
    this._inputBound = true;
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      this.keys[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => { this.keys = {}; });
    window.addEventListener('resize', () => this.resize());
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
    this.coyote = 0;
    this.jumpBuf = 0;
    let sx = 1, sy = this.rows - 2;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (this.grid[y][x] === 'S') { sx = x; sy = y; this.grid[y][x] = '.'; }
        if (this.grid[y][x] === 'C') this.coinsTotal++;
      }
    }
    const T = this.TILE;
    this.player = {
      x: sx * T + 8,
      y: sy * T - 2,
      vx: 0, vy: 0,
      w: 22, h: 30,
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
    this.loopId = 0;
    if (this._respawn) {
      clearTimeout(this._respawn);
      this._respawn = 0;
    }
    this.keys = {};
  },

  resize() {
    if (!this.canvas) return;
    const w = this.canvas.parentElement ? this.canvas.parentElement.clientWidth : 960;
    this.canvas.width = Math.min(960, Math.max(320, w - 8));
    this.canvas.height = 380;
  },

  worldOffsetY() {
    const worldH = this.rows * this.TILE;
    return Math.max(0, this.canvas.height - worldH);
  },

  tileAt(px, py) {
    const T = this.TILE;
    const tx = Math.floor(px / T);
    const ty = Math.floor(py / T);
    if (ty < 0 || tx < 0 || ty >= this.rows || tx >= this.cols) return '#';
    return this.grid[ty][tx];
  },

  solid(ch) { return ch === '#' || ch === '=' || ch === '?'; },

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
            GameEngine.beep?.(980, 0.05);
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

    if (jump) this.jumpBuf = 10;
    else if (this.jumpBuf > 0) this.jumpBuf--;

    const acc = 0.16, max = 1.55, fric = 0.78;
    if (left) { p.vx -= acc; p.facing = -1; }
    if (right) { p.vx += acc; p.facing = 1; }
    if (!left && !right) p.vx *= fric;
    if (Math.abs(p.vx) < 0.04) p.vx = 0;
    p.vx = Math.max(-max, Math.min(max, p.vx));

    if (p.onGround) this.coyote = 10;
    else if (this.coyote > 0) this.coyote--;

    let grav = 0.42;
    if (p.vy < 0) grav = jump ? 0.28 : 0.72;
    p.vy = Math.min(7, p.vy + grav);

    if (this.jumpBuf > 0 && this.coyote > 0) {
      p.vy = -7.6;
      p.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      GameEngine.beep?.(520, 0.04);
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
      this.draw();
      if (this.onDoor) this.onDoor();
    }

    const view = this.canvas.width;
    const target = p.x - view * 0.38;
    this.cameraX += (target - this.cameraX) * 0.08;
    this.cameraX = Math.max(0, Math.min(this.cameraX, Math.max(0, this.cols * this.TILE - view)));
  },

  moveAxis(dx, dy) {
    const p = this.player;
    p.x += dx;
    p.y += dy;
    if (dy !== 0) p.onGround = false;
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
    GameEngine.beep?.(180, 0.12);
    if (this.onDie) this.onDie();
    this._respawn = setTimeout(() => {
      if (this.level) this.load(this.level);
    }, 750);
  },

  reset() {
    if (this.level) this.load(this.level);
  },

  blit(img, x, y, w, h) {
    if (!img) return false;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.drawImage(img, x, y, w, h);
    return true;
  },

  drawSky() {
    const { ctx, canvas } = this;
    const par = -this.cameraX * 0.18;
    if (this.imgs.bg) {
      const iw = canvas.width;
      const start = par % iw;
      for (let x = start - iw; x < canvas.width + iw; x += iw) {
        ctx.drawImage(this.imgs.bg, x, 0, iw, canvas.height);
      }
    } else {
      ctx.fillStyle = '#2a1848';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (this.imgs.bg2) {
      const par2 = -this.cameraX * 0.35;
      const iw = canvas.width;
      ctx.globalAlpha = 0.85;
      const start = par2 % iw;
      for (let x = start - iw; x < canvas.width + iw; x += iw) {
        ctx.drawImage(this.imgs.bg2, x, canvas.height * 0.28, iw, canvas.height * 0.72);
      }
      ctx.globalAlpha = 1;
    }
  },

  groundTile(x, y) {
    const left = x > 0 && this.solid(this.grid[y][x - 1]);
    const right = x < this.cols - 1 && this.solid(this.grid[y][x + 1]);
    if (!left && this.imgs.groundL) return this.imgs.groundL;
    if (!right && this.imgs.groundR) return this.imgs.groundR;
    return this.imgs.ground;
  },

  draw() {
    const { ctx, canvas, TILE: T } = this;
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.drawSky();

    ctx.save();
    ctx.translate(-Math.floor(this.cameraX), this.worldOffsetY());

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const ch = this.grid[y][x];
        const px = x * T, py = y * T;
        if (ch === '#') {
          const img = this.groundTile(x, y);
          if (!this.blit(img, px, py, T, T)) {
            ctx.fillStyle = '#4a4458';
            ctx.fillRect(px, py, T, T);
            ctx.fillStyle = '#c5d45a';
            ctx.fillRect(px, py, T, 8);
          }
        } else if (ch === '=') {
          if (!this.blit(this.imgs.brick, px, py, T, T)) {
            ctx.fillStyle = '#6b6578';
            ctx.fillRect(px, py, T, T);
          }
        } else if (ch === '?') {
          this.blit(this.imgs.bonus || this.imgs.box, px, py, T, T);
        } else if (ch === 'B') {
          this.blit(this.imgs.bush, px, py - 8, T, T + 8);
        } else if (ch === 'T') {
          this.blit(this.imgs.tree, px - 8, py - T, T + 16, T * 2);
        } else if (ch === 'H') {
          this.blit(this.imgs.headstone, px + 4, py - 10, T - 8, T + 10);
        } else if (ch === 'L') {
          this.blit(this.imgs.lantern, px + 6, py - 16, T - 12, T + 16);
        } else if (ch === 'E') {
          this.blit(this.imgs.fence, px, py + 8, T, T - 8);
        } else if (ch === 'F') {
          this.blit(this.imgs.flag, px, py - 12, T, T + 12);
        } else if (ch === 'C') {
          const spin = Math.floor(this.tickN / 10) % 2;
          const img = spin ? this.imgs.star : (this.imgs.coin || this.imgs.star);
          if (!this.blit(img, px + 6, py + 4, T - 12, T - 12) && this.imgs.coin2) {
            this.blit(this.imgs.coin2, px + 6, py + 4, T - 12, T - 12);
          } else if (!img) {
            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(px + T / 2, py + T / 2, 10, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (ch === 'D') {
          if (!this.blit(this.imgs.door, px - 10, py - T * 0.85, T * 1.6, T * 1.9)) {
            ctx.fillStyle = '#3d3348';
            ctx.fillRect(px + 4, py - T + 8, T - 8, T * 2 - 8);
          }
        } else if (ch === '^') {
          if (!this.blit(this.imgs.spike, px, py + 8, T, T - 8)) {
            ctx.fillStyle = '#c45c6a';
            ctx.beginPath();
            ctx.moveTo(px, py + T);
            ctx.lineTo(px + T / 2, py + 6);
            ctx.lineTo(px + T, py + T);
            ctx.fill();
          }
        }
      }
    }

    const p = this.player;
    const walking = p.onGround && Math.abs(p.vx) > 0.15;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y);
    ctx.scale(p.facing, 1);
    ctx.imageSmoothingEnabled = false;
    if (this.imgs.chars) {
      const frame = walking ? 1 + Math.floor(this.tickN / 10) % 2 : 0;
      const jumpF = p.onGround ? frame : 2;
      ctx.drawImage(this.imgs.chars, jumpF * 24, 0, 24, 24, -16, 0, 32, 34);
    } else if (this.imgs.dude) {
      const frame = walking ? Math.floor(this.tickN / 8) % 4 : 0;
      ctx.drawImage(this.imgs.dude, frame * 32, 0, 32, 48, -16, -4, 32, 36);
    } else {
      ctx.fillStyle = '#7ad7ff';
      ctx.fillRect(-p.w / 2, 0, p.w, p.h);
    }
    ctx.restore();
    ctx.restore();

    ctx.fillStyle = 'rgba(18,10,28,.7)';
    ctx.fillRect(8, 8, 268, 40);
    ctx.fillStyle = '#fff';
    ctx.font = '700 14px Sarabun, sans-serif';
    ctx.fillText('ดาว ' + this.coins + '/' + this.coinsTotal + '  ·  ← →  กระโดดค้าง = สูง', 16, 34);
  }
};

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
