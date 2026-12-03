// The player chipmunk, animated from the sprite sheet in assets/chipmunk.js
// (generated from the artist's sheet by tools/slice-sprites.ps1).
// Each player gets a recoloured copy of the sheet and its own input device.
(function () {
  // Fur recolours: hue shift (degrees), saturation and lightness multipliers.
  G.PALETTES = [
    { ui: '#e08a4a', hue: 0, sat: 1, light: 1 },
    { ui: '#f2c45a', hue: 10, sat: 1.05, light: 1.22 },
    { ui: '#b8c4d0', hue: 0, sat: 0.18, light: 1.05 },
    { ui: '#e8705a', hue: -14, sat: 1.2, light: 0.92 },
  ];

  // Time-based animations. 'run' is special: it advances with distance travelled.
  const ANIMS = {
    idle: { from: 'idle', frames: [0, 1, 2, 1], fps: 2.5, loop: true },
    blink: { from: 'idle', frames: [3], fps: 4, loop: false },      // happy eyes-closed
    run: { from: 'run', frames: [0, 1, 2, 3], loop: true },
    hop: { from: 'jump', frames: [0, 1, 2, 2, 3], fps: 10, loop: false },
    surprised: { from: 'other', frames: [0], fps: 1, loop: false },
    happy: { from: 'idle', frames: [3], fps: 1.2, loop: false },
    // also in the sheet for later: 'hurt' (2), 'die' (4), 'other' frame 1
  };

  const MAX_SPEED = 60;   // px/s
  const ACCEL = 480;      // px/s² when pushing the stick
  const BRAKE = 640;      // px/s² when letting go
  const STRIDE = 6.5;     // px travelled per run frame, so paws match the floor

  let sheet = null; // { img, meta, offsets }

  G.loadSheets = () => new Promise((resolve, reject) => {
    const def = G.SHEETS && G.SHEETS.chipmunk;
    if (!def) return reject(new Error('assets/chipmunk.js not loaded'));
    const img = new Image();
    img.onload = () => {
      const art = patchRunArms(img, def.meta);
      sheet = { img: art, meta: def.meta, offsets: torsoOffsets(art, def.meta) };
      resolve();
    };
    img.onerror = reject;
    img.src = def.src;
  });

  // In the artist's run cycle the front arm reaches forward in every frame, so running looked
  // stiff. Repaint the arm in run frames 2 and 3 so it swings: forward, far forward, down, back.
  // Rows are pixel strings starting at column `x`: ' ' keeps the original pixel, '.' clears it.
  const ARM_COLORS = { '#': '#0a0200', o: '#bb5b24', s: '#8a3618', d: '#561e10', c: '#fccb93' };
  const RUN_ARM_PATCHES = {
    2: { x: 18, rows: { // arm hanging straight down
      22: 'cd#oo#cc#......',
      23: 'c##os#cc#......',
      24: '###os#cc#......',
      25: 'oo#cc#cc#......',
      26: 'ooo##cc##......',
    } },
    3: { x: 18, rows: { // arm swung back
      21: 'cd#d#oo#cc#....',
      22: 'cd##oos#cc#....',
      23: 'cd#oos#ccc#....',
      24: 'd#os#occcc#....',
      25: '#cc#oocccc###..',
      26: '###oocccc#dd#..',
    } },
  };
  function patchRunArms(img, meta) {
    const [c, x] = G.makeCanvas(img.width, img.height);
    x.drawImage(img, 0, 0);
    for (const f in RUN_ARM_PATCHES) {
      const [ox, oy] = meta.anims.run[f];
      const p = RUN_ARM_PATCHES[f];
      for (const row in p.rows) {
        [...p.rows[row]].forEach((ch, i) => {
          if (ch === ' ') return;
          const px = ox + p.x + i, py = oy + +row;
          x.clearRect(px, py, 1, 1);
          if (ch !== '.') { x.fillStyle = ARM_COLORS[ch]; x.fillRect(px, py, 1, 1); }
        });
      }
    }
    return c;
  }

  // The artist's frames aren't lined up with each other: running frames sit ~5px further
  // forward than idle ones, which makes the body lurch when starting/stopping. Measure the
  // head+body centre of every frame and shift each one so the torso stays put.
  function torsoOffsets(img, meta) {
    const { cellW, cellH } = meta;
    const [c, x] = G.makeCanvas(img.width, img.height);
    x.drawImage(img, 0, 0);
    const torso = (ox, oy) => {
      const d = x.getImageData(ox, oy, cellW, cellH).data;
      let y0 = cellH, y1 = 0;
      for (let yy = 0; yy < cellH; yy++) for (let xx = 0; xx < cellW; xx++) {
        if (d[(yy * cellW + xx) * 4 + 3]) { y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
      }
      let sx = 0, n = 0;
      for (let yy = y0; yy <= y0 + (y1 - y0) * 0.6; yy++) for (let xx = 0; xx < cellW; xx++) {
        if (d[(yy * cellW + xx) * 4 + 3]) { sx += xx; n++; }
      }
      return n ? sx / n : cellW / 2;
    };
    const ref = torso(...meta.anims.idle[0]);
    const offsets = {};
    for (const name in meta.anims) {
      offsets[name] = meta.anims[name].map(([ox, oy]) => (name === 'die' ? 0 : Math.round(ref - torso(ox, oy))));
    }
    return offsets;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (s === 0) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => {
      t = (t + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }

  // Recolour the fur, leave outlines, pink ears and the cream belly alone.
  function tinted(pal) {
    const { img } = sheet;
    const [c, x] = G.makeCanvas(img.width, img.height);
    x.drawImage(img, 0, 0);
    if (pal.hue === 0 && pal.sat === 1 && pal.light === 1) return c;
    const data = x.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      const furry = h < 45 && l > 0.16 && l < 0.72 && !(h < 10 && l > 0.6); // not outline, pink or cream
      if (!furry) continue;
      const [r, g, b] = hslToRgb(h + pal.hue, G.clamp(s * pal.sat, 0, 1), G.clamp(l * pal.light, 0, 0.9));
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    x.putImageData(data, 0, 0);
    return c;
  }

  // Mirror every cell in place (the art faces right; this gives the left-facing sheet).
  function mirrored(src) {
    const { cellW, cellH } = sheet.meta;
    const [c, x] = G.makeCanvas(src.width, src.height);
    for (let oy = 0; oy < src.height; oy += cellH) {
      for (let ox = 0; ox < src.width; ox += cellW) {
        x.save();
        x.translate(ox + cellW, oy);
        x.scale(-1, 1);
        x.drawImage(src, ox, oy, cellW, cellH, 0, 0, cellW, cellH);
        x.restore();
      }
    }
    return c;
  }

  // Tight crop of the head from the first idle frame, for the HUD.
  function faceURL(sheetCanvas) {
    const { cellW, cellH, anims } = sheet.meta;
    const [ox, oy] = anims.idle[0];
    const src = sheetCanvas.getContext('2d').getImageData(ox, oy, cellW, cellH).data;
    let x0 = cellW, y0 = cellH, x1 = 0, y1 = 0;
    for (let y = 0; y < cellH; y++) for (let x = 0; x < cellW; x++) {
      if (src[(y * cellW + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const h = Math.round((y1 - y0) * 0.6), w = Math.round((x1 - x0) * 0.62);
    const [c, x] = G.makeCanvas(w, h);
    x.drawImage(sheetCanvas, ox + x1 - w + 1, oy + y0, w, h, 0, 0, w, h);
    return c.toDataURL();
  }

  class Player {
    constructor(index, device, x, y) {
      this.index = index;
      this.device = device;
      this.pal = G.PALETTES[index % G.PALETTES.length];
      this.sheetR = tinted(this.pal);
      this.sheetL = mirrored(this.sheetR);
      this.face = faceURL(this.sheetR);
      this.x = x; this.y = y;
      this.vx = 0; this.vy = 0;
      this.stride = 0;
      this.dir = 'down';     // for interaction reach
      this.facing = 1;       // 1 = right, -1 = left (the art is side-on)
      this.pocket = 0;
      this.target = null;
      this.anim = 'idle';
      this.animT = 0;
      this.blinkIn = G.rand(2, 5);
      this.play('hop');
    }

    get moving() { return this.anim === 'run'; }

    // One-shot animation (hop, surprised, happy); returns to idle afterwards.
    play(name) { this.anim = name; this.animT = 0; }

    sitOn(chair) {
      this.seat = chair;
      this.x = chair.seat.x; this.y = chair.seat.y;
      this.vx = this.vy = 0;
      this.facing = chair.seat.facing || 1;
      this.play('happy');
    }

    standUp() {
      const [sx, sy] = this.seat.seat.stand;
      this.seat = null;
      this.x = sx; this.y = sy;
      this.play('hop');
    }

    hitbox(x = this.x, y = this.y) { return { x: x - 5, y: y - 4, w: 10, h: 5 }; }

    update(dt, game) {
      this.target = null;
      this.animT += dt;
      const a = ANIMS[this.anim];
      const oneShotDone = !a.loop && this.animT >= a.frames.length / a.fps;

      if (game.frozen()) {
        this.vx = this.vy = 0;
        if (this.anim === 'run' || oneShotDone) this.play('idle');
        return;
      }
      const inp = G.input.read(this.device);
      let mx = inp.x, my = inp.y;
      const len = Math.hypot(mx, my);
      if (len > 1) { mx /= len; my /= len; }
      const pushing = len > 0.2 && !(this.anim === 'hop' && !oneShotDone);

      if (this.seat) {
        // Seated: moving gets you up. At the table (stools) interact uses the table, so you can
        // eat sitting down; in the armchair interact gets you up too.
        const useWith = this.seat.seat.useWith && game.room.byId(this.seat.seat.useWith);
        if (useWith) this.target = useWith;
        const act = inp.act && !game.blockAct;
        if (len > 0.2 || (act && !useWith)) this.standUp();
        else if (act) this.play(useWith.interact(this, game) === 'look' ? 'surprised' : 'happy');
        else if (oneShotDone) this.play('idle');
        return;
      }

      // Smooth speeding up and slowing down instead of instant starts/stops.
      const tx = pushing ? mx * MAX_SPEED : 0, ty = pushing ? my * MAX_SPEED : 0;
      let dvx = tx - this.vx, dvy = ty - this.vy;
      const dl = Math.hypot(dvx, dvy), maxDv = (pushing ? ACCEL : BRAKE) * dt;
      if (dl > maxDv) { dvx *= maxDv / dl; dvy *= maxDv / dl; }
      this.vx += dvx; this.vy += dvy;

      if (pushing) {
        if (Math.abs(mx) > 0.2) this.facing = Math.sign(mx);
        const [cdx, cdy] = G.DIRS[this.dir];
        const keeps = (cdx && Math.sign(mx) === cdx && Math.abs(mx) > 0.3) || (cdy && Math.sign(my) === cdy && Math.abs(my) > 0.3);
        if (!keeps) this.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : (my > 0 ? 'down' : 'up');
      }

      const nx = this.x + this.vx * dt;
      if (game.room.isFree(this.hitbox(nx, this.y))) this.x = nx; else this.vx = 0;
      const ny = this.y + this.vy * dt;
      if (game.room.isFree(this.hitbox(this.x, ny))) this.y = ny; else this.vy = 0;

      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 8) {
        if (this.anim !== 'run') { this.play('run'); this.stride = STRIDE * 0.5; }
        const before = Math.floor(this.stride / STRIDE);
        this.stride += speed * dt;
        const step = Math.floor(this.stride / STRIDE);
        if (step !== before && step % 2 === 1) { // a paw lands
          G.audio.play('step');
          game.particle('dust', this.x - this.facing * 6, this.y - 1, { vx: -this.facing * G.rand(6, 14), vy: -G.rand(3, 8), life: 0.45 });
        }
      } else {
        if (this.anim === 'run' || oneShotDone) this.play('idle');
        if (this.anim === 'idle') {
          this.blinkIn -= dt;
          if (this.blinkIn <= 0) { this.play('blink'); this.blinkIn = G.rand(3, 6); }
        }
      }

      this.target = game.room.findTarget(this);
      if (inp.act && this.target && !game.blockAct) {
        const z = this.target.zone;
        const cx = z.x + z.w / 2;
        if (Math.abs(cx - this.x) > 4) this.facing = Math.sign(cx - this.x); // turn towards it
        this.vx = this.vy = 0;
        const result = this.target.interact(this, game);
        if (this.anim !== 'happy' && !this.seat) this.play(result === 'look' ? 'surprised' : 'happy');
      }
    }

    frame() {
      const a = ANIMS[this.anim];
      let i;
      if (this.anim === 'run') i = Math.floor(this.stride / STRIDE) % a.frames.length;
      else {
        i = Math.floor(this.animT * a.fps);
        i = a.loop ? i % a.frames.length : Math.min(i, a.frames.length - 1);
      }
      const k = a.frames[i];
      return [...sheet.meta.anims[a.from][k], sheet.offsets[a.from][k]];
    }

    draw(ctx) {
      const { cellW, cellH, footX, footY } = sheet.meta;
      const x = Math.round(this.x);
      let y = Math.round(this.y);
      if (this.seat) {
        y += this.seat.seat.drawY;
      } else {
        ctx.fillStyle = 'rgba(40,20,5,0.3)';
        ctx.fillRect(x - 7, y - 1, 14, 2);
        ctx.fillRect(x - 5, y - 2, 10, 4);
      }
      const [sx, sy, off] = this.frame();
      const img = this.facing > 0 ? this.sheetR : this.sheetL;
      ctx.drawImage(img, sx, sy, cellW, cellH, x - footX + off * this.facing, y - footY, cellW, cellH);
    }

    // Draw a specific sheet frame somewhere (e.g. asleep in bed).
    drawPose(ctx, anim, index, x, y, facing) {
      const { cellW, cellH, footX, footY } = sheet.meta;
      const [sx, sy] = sheet.meta.anims[anim][index];
      ctx.drawImage(facing > 0 ? this.sheetR : this.sheetL, sx, sy, cellW, cellH, x - footX, y - footY, cellW, cellH);
    }
  }

  G.Player = Player;
})();
