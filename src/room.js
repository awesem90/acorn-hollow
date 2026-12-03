// The treehouse: a hollow carved into an old oak. Static art is painted once
// into `bg`; furniture is depth-sorted with the players so you can walk behind things.
(function () {
  const A = G.art;
  const R = (G.room = {});

  const IN = { x: 28, y: 12, w: 328, h: 192, r: 22 }; // the hollowed-out interior
  const FLOOR_TOP = 64;
  const FLOOR_BOTTOM = IN.y + IN.h - 2;

  // Horizontal extent of the interior on row y (rounded corners), or null.
  function span(y) {
    if (y < IN.y || y >= IN.y + IN.h) return null;
    const r = IN.r, top = IN.y + r, bot = IN.y + IN.h - r;
    let dy = 0;
    if (y < top) dy = top - (y + 0.5);
    else if (y >= bot) dy = y + 0.5 - bot;
    const inset = dy > 0 ? Math.round(r - Math.sqrt(Math.max(0, r * r - dy * dy))) : 0;
    return [IN.x + inset, IN.x + IN.w - inset];
  }

  // ------------------------------------------------------------------ background
  function bark(c, rnd) {
    A.rect(c, 0, 0, G.W, G.H, '#6b4426');
    for (let i = 0; i < 1100; i++) {
      let x = (rnd() * G.W) | 0;
      const y = (rnd() * G.H) | 0, len = 4 + ((rnd() * 18) | 0);
      const col = rnd() < 0.5 ? '#5a381f' : rnd() < 0.6 ? '#7a4f2e' : '#4a2c16';
      for (let k = 0; k < len; k++) {
        A.px(c, x, y + k, col);
        if (rnd() < 0.15) x += rnd() < 0.5 ? -1 : 1;
      }
    }
    for (const [kx, ky] of [[13, 70], [371, 150], [16, 176], [366, 44]]) {
      A.ellipse(c, kx, ky, 6, 8, '#4a2c16');
      A.ellipse(c, kx, ky, 4, 6, '#3a2010');
      A.ellipse(c, kx, ky - 1, 2, 3, '#24140a');
    }
    // Moss and tiny mushrooms on the bottom lip of the hollow.
    for (let x = 30; x < 354; x += 2) {
      if (rnd() < 0.55) A.rect(c, x, 206 + ((rnd() * 2) | 0), 2 + ((rnd() * 3) | 0), 2, rnd() < 0.5 ? '#5e7f2e' : '#7a9a3a');
    }
    for (const mx of [64, 72, 250, 330]) {
      A.rect(c, mx, 210, 1, 4, '#efe2c4');
      A.rect(c, mx - 2, 208, 5, 2, '#c8553d');
      A.px(c, mx - 1, 208, '#f6d9b0');
    }
  }

  function wall(c, rnd) {
    const y0 = IN.y, y1 = FLOOR_TOP;
    let i = 0;
    for (let x = IN.x; x < IN.x + IN.w; x += 12, i++) {
      A.rect(c, x, y0, 12, y1 - y0, ['#8b5a2b', '#80522a', '#94612f'][i % 3]);
      A.rect(c, x, y0, 1, y1 - y0, '#5a3518');
      A.rect(c, x + 1, y0, 1, y1 - y0, '#9e6c3a');
      for (let k = 0; k < 6; k++) A.rect(c, x + 3 + ((rnd() * 8) | 0), y0 + ((rnd() * (y1 - y0 - 8)) | 0), 1, 3 + ((rnd() * 5) | 0), '#714622');
    }
    for (let k = 0; k < 12; k++) { c.fillStyle = `rgba(30,15,5,${0.4 * (1 - k / 12)})`; c.fillRect(IN.x, y0 + k, IN.w, 1); }
    A.rect(c, IN.x, y1 - 6, IN.w, 6, '#5e3a1c');
    A.rect(c, IN.x, y1 - 6, IN.w, 1, '#8a5a30');
    A.rect(c, IN.x, y1 - 1, IN.w, 1, '#3e2410');
  }

  function floor(c, rnd) {
    const cols = ['#b37b45', '#aa7340', '#b98249', '#a56f3d'];
    for (let y = FLOOR_TOP; y < IN.y + IN.h; y += 9) {
      let x = IN.x - ((rnd() * 40) | 0);
      while (x < IN.x + IN.w) {
        const len = 36 + ((rnd() * 40) | 0);
        A.rect(c, x, y, len, 9, cols[(rnd() * cols.length) | 0]);
        A.rect(c, x, y, len, 1, '#c79058');
        A.rect(c, x, y + 8, len, 1, '#6e4523');
        A.rect(c, x, y, 1, 9, '#6e4523');
        for (let k = 0; k < 3; k++) A.rect(c, x + 2 + ((rnd() * (len - 12)) | 0), y + 2 + ((rnd() * 5) | 0), 4 + ((rnd() * 10) | 0), 1, 'rgba(90,50,20,0.3)');
        A.px(c, x + 3, y + 4, '#5a3518');
        A.px(c, x + len - 3, y + 4, '#5a3518');
        x += len;
      }
    }
    for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(40,20,5,${0.45 * (1 - k / 7)})`; c.fillRect(IN.x, FLOOR_TOP + k, IN.w, 1); }
  }

  function windowPane(c, rnd) {
    const cx = 250, cy = 33, r = 15;
    A.ellipse(c, cx, cy, r + 1, r + 1, '#4a2c16');
    A.ellipse(c, cx, cy, r, r, '#9b6b3a');
    A.ellipse(c, cx, cy, r - 1, r - 1, '#7a4f2a');
    const leaves = [];
    for (let i = 0; i < 9; i++) leaves.push([cx - 12 + rnd() * 24, cy - 12 + rnd() * 26, 4 + rnd() * 5]);
    const ri = r - 3;
    for (let y = -ri; y < ri; y++) {
      for (let x = -ri; x < ri; x++) {
        if ((x + 0.5) ** 2 + (y + 0.5) ** 2 > ri * ri) continue;
        const t = (y + ri) / (2 * ri);
        let col = t < 0.5 ? '#a9dcef' : '#cdebd8';
        for (const [lx, ly, lr] of leaves) {
          const d = Math.hypot(cx + x - lx, cy + y - ly);
          if (d < lr) col = d < lr * 0.5 ? '#78a845' : rnd() < 0.5 ? '#5d8f3a' : '#4a7a30';
        }
        A.px(c, cx + x, cy + y, col);
      }
    }
    A.rect(c, cx - 1, cy - ri, 2, ri * 2, '#9b6b3a');
    A.rect(c, cx - ri, cy - 1, ri * 2, 2, '#9b6b3a');
    A.rect(c, cx - 6, cy - 8, 2, 2, 'rgba(255,255,255,0.6)');
    A.box(c, cx - 17, cy + 15, 34, 4, '#b98a52', '#4a2c16');
    A.rect(c, cx - 16, cy + 18, 32, 1, '#6e4523');
  }

  function garland(c) {
    const pins = [36, 98, 160, 222, 290, 348];
    const leafCols = ['#e07b39', '#c4452f', '#e8b33c', '#7a9a3a'];
    for (let i = 0; i < pins.length - 1; i++) {
      const xa = pins[i], xb = pins[i + 1];
      for (let x = xa; x <= xb; x++) {
        const y = 15 + Math.round(Math.sin(((x - xa) / (xb - xa)) * Math.PI) * 5);
        A.px(c, x, y, '#3a2416');
        if ((x - xa) % 6 === 3) {
          const col = leafCols[(((x / 6) | 0) + i) % 4];
          A.rect(c, x - 1, y + 1, 3, 2, col);
          A.px(c, x, y + 3, col);
          A.px(c, x - 1, y + 1, 'rgba(255,255,255,0.3)');
        }
      }
      A.rect(c, xa - 1, 14, 3, 2, '#c9995a');
    }
  }

  function basket(c, x, y, w, h) {
    A.weave(c, x, y, w, h);
    A.rect(c, x - 1, y - 1, w + 2, 1, '#4a2f15');
    A.rect(c, x - 1, y + h, w + 2, 1, '#4a2f15');
    A.rect(c, x - 1, y, 1, h, '#4a2f15');
    A.rect(c, x + w, y, 1, h, '#4a2f15');
    A.rect(c, x, y, w, 1, '#d2a566');
    for (let i = 0; i + 4 <= w; i += 4) A.miniAcorn(c, x + i, y - 4 + ((i / 4) % 2));
  }

  // Burlap sack: frilly opening, rope-tied neck, slumped round body.
  function sack(c, cx, bottom, w, h, withAcorns) {
    const top = bottom - h;
    const half = (j) => {
      if (j < 3) return 4 + j * 0.6;
      if (j < 5) return 3;
      const t = (j - 5) / (h - 6);
      return 3 + (w / 2 - 3) * Math.sin(Math.min(1, t * 1.35) * Math.PI / 2);
    };
    for (let j = 0; j < h; j++) {
      const hw = Math.round(half(j)), y = top + j;
      A.rect(c, cx - hw - 1, y, hw * 2 + 2, 1, '#4e3618');
      if (j === 0 || j === h - 1) continue;
      for (let i = -hw; i < hw; i++) {
        let col = (i + j) % 2 ? '#c29a5c' : '#b58d52';
        if (i < -hw + 2) col = '#d6b47a';
        if (i >= hw - 3) col = '#9c7642';
        A.px(c, cx + i, y, col);
      }
    }
    A.rect(c, cx - 3, top + 1, 6, 1, '#4a3218');       // dark opening
    A.rect(c, cx - 4, top + 3, 8, 2, '#7a4a22');       // rope
    A.px(c, cx + 4, top + 5, '#7a4a22'); A.px(c, cx + 5, top + 6, '#7a4a22');
    A.rect(c, cx - 2, top + h - 8, 3, 3, '#9c7642');   // little stitched patch
    if (withAcorns) { A.miniAcorn(c, cx - 4, top - 3); A.miniAcorn(c, cx, top - 4); }
  }

  function lanternSconce(c, x, y) {
    A.rect(c, x - 1, y - 6, 2, 6, '#3a2a1a');
    A.rect(c, x - 3, y - 6, 6, 1, '#3a2a1a');
    A.box(c, x - 4, y, 8, 11, '#ffd27a', '#2e2014');
    A.rect(c, x - 2, y + 2, 4, 6, '#fff3c0');
    A.rect(c, x - 5, y - 1, 10, 2, '#4a3420');
    A.rect(c, x - 4, y + 11, 8, 2, '#4a3420');
  }

  // Irregular fieldstone masonry.
  function stones(c, x0, y0, w, h, rnd) {
    A.rect(c, x0, y0, w, h, '#4e463e');
    const cols = ['#8a7f72', '#9a8e80', '#7a6f63', '#a39684', '#857a6c'];
    for (let y = y0, row = 0; y < y0 + h; y += 5, row++) {
      let x = x0 - (row % 2 ? 3 : 0);
      while (x < x0 + w) {
        const sw = 5 + ((rnd() * 5) | 0);
        const sx = Math.max(x, x0), ex = Math.min(x + sw - 1, x0 + w);
        if (ex - sx >= 2) {
          const sh = Math.min(4, y0 + h - y);
          A.rect(c, sx, y, ex - sx, sh, cols[(rnd() * cols.length) | 0]);
          A.rect(c, sx, y, ex - sx, 1, 'rgba(255,255,255,0.12)');
          A.rect(c, sx, y + sh - 1, ex - sx, 1, 'rgba(0,0,0,0.18)');
        }
        x += sw;
      }
    }
  }

  function kitchenWall(c) {
    // stone chimney breast rising up to the ceiling
    const rnd = G.rng(99);
    stones(c, 137, IN.y, 30, 36, rnd);
    A.rect(c, 136, IN.y, 1, 36, '#3a2a1e');
    A.rect(c, 167, IN.y, 1, 36, '#3a2a1e');
    for (let k = 0; k < 4; k++) A.rect(c, 168 + k, IN.y, 1, 36, `rgba(30,15,5,${0.35 - k * 0.08})`);
    // soot stain above the fire
    for (let j = 0; j < 14; j++) { c.fillStyle = `rgba(20,12,8,${0.25 * (j / 14)})`; c.fillRect(146 - (j >> 2), 32 + j, 13 + (j >> 1), 1); }
    // hearth stones on the floor in front
    const r2 = G.rng(5);
    stones(c, 128, 84, 48, 7, r2);
    A.rect(c, 128, 90, 48, 1, '#3a2a1e');
    // shelf with jars
    A.rect(c, 176, 28, 50, 3, '#b98a52');
    A.rect(c, 176, 31, 50, 1, '#4a2c16');
    A.rect(c, 180, 31, 2, 5, '#6e4523');
    A.rect(c, 220, 31, 2, 5, '#6e4523');
    const jars = [['#e8a93c', 8], ['#8e3b5a', 7], ['#c9b37a', 9], ['#9a6233', 8], ['#7fa36a', 6]];
    let jx = 178;
    for (const [col, h] of jars) {
      A.box(c, jx, 28 - h, 7, h, 'rgba(220,240,255,0.55)', '#3e3a3a');
      A.rect(c, jx + 1, 28 - h + 3, 5, h - 4, col);
      A.rect(c, jx, 28 - h - 2, 7, 2, '#c8553d');
      A.px(c, jx + 1, 28 - h + 1, '#ffffff');
      jx += 9;
    }
    // utensil rail
    A.rect(c, 180, 37, 42, 1, '#3a2a1a');
    const metal = '#a8aeb6', dark = '#5a5f66';
    A.rect(c, 185, 37, 1, 7, dark); A.ellipse(c, 185, 46, 2, 2, metal);                 // spoon
    A.rect(c, 193, 37, 1, 6, dark); A.ellipseO(c, 194, 45, 3, 2, metal, dark);           // ladle
    A.rect(c, 202, 37, 1, 5, dark); A.box(c, 200, 42, 5, 4, metal, dark);                // spatula
    A.rect(c, 211, 37, 1, 4, dark); A.ellipseO(c, 211, 44, 2, 3, '#d9dde2', dark);       // whisk
    A.rect(c, 218, 37, 1, 4, '#8a5a30'); A.ellipseO(c, 218, 44, 3, 3, '#b8643a', '#5a2a14'); // little pan
  }

  function storageWall(c) {
    A.rect(c, 34, 32, 78, 3, '#b98a52');
    A.rect(c, 34, 35, 78, 1, '#4a2c16');
    A.rect(c, 40, 35, 2, 6, '#6e4523');
    A.rect(c, 104, 35, 2, 6, '#6e4523');
    basket(c, 37, 24, 16, 8);
    sack(c, 63, 32, 12, 13, true);
    basket(c, 73, 22, 12, 10);
    A.box(c, 90, 21, 9, 11, 'rgba(220,240,255,0.55)', '#3e3a3a');
    A.miniAcorn(c, 92, 27); A.miniAcorn(c, 93, 23);
    A.rect(c, 90, 19, 9, 2, '#6b4423');
    // hanging dried berries next to the shelf
    A.rect(c, 108, 16, 1, 6, '#3a2416');
    for (let i = 0; i < 4; i++) A.ellipse(c, 108 + (i % 2 ? 1 : -1), 23 + i * 2, 2, 1, '#a8324a');
  }

  function bedWall(c) {
    // little framed painting of an acorn on a hill
    A.box(c, 306, 21, 24, 19, '#e8cf9c', '#5a3a1c');
    A.rect(c, 307, 22, 22, 17, '#b9dbe6');
    A.ellipse(c, 318, 38, 14, 6, '#7fa36a');
    c.drawImage(A.acorn, 315, 25);
    A.rect(c, 305, 20, 26, 1, '#8a5a30');
  }

  function rug(c) {
    const cx = 176, cy = 142;
    A.ellipse(c, cx, cy, 50, 24, '#6b2828');
    A.ellipse(c, cx, cy, 48, 22, '#b5523b');
    A.ellipse(c, cx, cy, 42, 19, '#e3b77a');
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) A.rect(c, cx + Math.cos(a) * 39 - 1, cy + Math.sin(a) * 17 - 1, 2, 2, '#b5523b');
    A.ellipse(c, cx, cy, 34, 14, '#b5523b');
    A.ellipse(c, cx, cy, 30, 12, '#ead3a0');
    A.ellipse(c, cx, cy, 20, 8, '#7fa36a');
    A.ellipse(c, cx, cy, 10, 4, '#b5523b');
    // fringe
    for (const side of [-1, 1]) for (let k = -6; k <= 6; k += 2) A.rect(c, cx + side * 50 + (side > 0 ? 0 : -2), cy + k, 2, 1, '#e3b77a');
  }

  function ladderHole(c) {
    const x = 290, y = 160, w = 30, h = 30;
    // open trapdoor lid lying on the floor
    A.rect(c, x - 26, y + 4, 24, h - 4, 'rgba(40,20,5,0.3)'); // shadow
    A.box(c, x - 27, y + 2, 24, h - 4, '#b98249', '#4a2c16');
    for (let k = 1; k < 4; k++) A.rect(c, x - 27 + k * 6, y + 3, 1, h - 6, '#7d5230');
    A.rect(c, x - 26, y + 6, 22, 2, '#8a5a30');
    A.rect(c, x - 26, y + h - 9, 22, 2, '#8a5a30');
    A.ellipseO(c, x - 15, y + 15, 3, 3, '#4a2c16', '#3a3a40'); // iron ring handle
    A.ellipse(c, x - 15, y + 15, 2, 2, '#b98249');
    // the hole itself
    A.box(c, x - 2, y - 2, w + 4, h + 4, '#7d5230', '#3e2410');
    for (let j = 0; j < h; j++) {
      const t = j / h;
      A.rect(c, x, y + j, w, 1, `rgb(${46 - t * 26 | 0},${29 - t * 17 | 0},${16 - t * 10 | 0})`);
    }
    // ladder going down into the dark
    for (let j = 0; j < h; j++) {
      const a = 1 - j / h;
      c.globalAlpha = a;
      A.px(c, x + 7, y + j, '#a87140');
      A.px(c, x + 22, y + j, '#a87140');
      if (j % 6 === 2) A.rect(c, x + 7, y + j, 16, 2, '#c08a52');
      c.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- furniture
  function obj(def) {
    const [cv, cx] = G.makeCanvas(G.W, G.H);
    if (def.paint) def.paint(cx);
    def.canvas = cv;
    def.zone = def.zone || def.solid;
    def.sortY = def.sortY || def.solid.y + def.solid.h;
    return def;
  }

  function paintStashBasket(c, count, squash) {
    const x = 44, w = 40, top = 74, bottom = 96;
    A.weave(c, x, top, w, bottom - top);
    A.rect(c, x - 1, top, 1, bottom - top, '#4a2f15');
    A.rect(c, x + w, top, 1, bottom - top, '#4a2f15');
    A.rect(c, x, bottom, w, 1, '#4a2f15');
    A.rect(c, x, bottom - 3, w, 3, 'rgba(40,20,5,0.3)');
    // pile of acorns, grows with the stash
    const shown = Math.min(count, 35); // 35 fills a neat 7-row heap; more would stack a thin tower
    const rnd = G.rng(7);
    let n = 0;
    for (let row = 0; n < shown; row++) {
      const rowW = Math.max(8, 38 - row * 5);
      const per = Math.max(1, Math.floor(rowW / 4.2));
      const rowY = top - 5 - row * 3 + squash; // first row peeks over the rim (acorns are 4 px tall)
      for (let i = 0; i < per && n < shown; i++, n++) {
        const ax = x + 20 - rowW / 2 + i * (rowW / per) + rnd() * 1.5;
        A.miniAcorn(c, ax, rowY);
      }
    }
    // rim drawn last so the acorns sit inside
    A.box(c, x - 2, top - 2, w + 4, 5, '#d2a566', '#4a2f15');
    A.rect(c, x - 1, top - 1, w + 2, 1, '#e8c088');
    // label tag
    A.box(c, x + 15, top + 7, 11, 10, '#ead3a0', '#5a3a1c');
    A.miniAcorn(c, x + 18, top + 10);
  }

  function paintCrate(c) {
    const x = 90, y = 70, w = 24, h = 22;
    A.box(c, x, y, w, h, '#a87140', '#4a2c16');
    for (let k = 1; k < 3; k++) A.rect(c, x + 1, y + k * 7, w - 2, 1, '#6e4523');
    A.rect(c, x + 2, y + 1, 2, h - 2, '#8a5a30');
    A.rect(c, x + w - 4, y + 1, 2, h - 2, '#8a5a30');
    A.box(c, x - 1, y - 6, w + 2, 7, '#8a5a30', '#4a2c16');
    for (let i = 0; i < 5; i++) A.miniAcorn(c, x + 1 + i * 4.5, y - 9 + (i % 2));
  }

  // Open stone hearth with an arched firebox and a wooden mantel.
  const HEARTH = { cx: 152, archTop: 55, archR: 11, floor: 83 };
  function paintHearth(c) {
    const rnd = G.rng(321);
    const { cx, archTop, archR, floor } = HEARTH;
    stones(c, 132, 47, 40, floor - 46, rnd);
    A.rect(c, 131, 47, 1, floor - 46, '#3a2a1e');
    A.rect(c, 172, 47, 1, floor - 46, '#3a2a1e');
    // arch opening (soot-black inside, warmer towards the floor)
    const acy = archTop + archR;
    for (let y = archTop - 2; y < floor; y++) {
      const dy = y < acy ? acy - y : 0;
      const r = archR + 2;
      if (dy > r) continue;
      const hw = Math.round(Math.sqrt(r * r - dy * dy));
      A.rect(c, cx - hw, y, hw * 2, 1, y % 3 === 0 ? '#b3a693' : '#9a8e80'); // arch stones ring
    }
    for (let y = archTop; y < floor; y++) {
      const dy = y < acy ? acy - y : 0;
      if (dy > archR) continue;
      const hw = Math.round(Math.sqrt(archR * archR - dy * dy));
      const t = (y - archTop) / (floor - archTop);
      A.rect(c, cx - hw, y, hw * 2, 1, `rgb(${30 + t * 30 | 0},${18 + t * 14 | 0},${12 + t * 6 | 0})`);
    }
    A.box(c, cx - 3, archTop - 3, 6, 4, '#b3a693', '#4e463e'); // keystone
    A.rect(c, cx - archR, floor - 2, archR * 2, 2, '#4a3a30');  // ash bed
    for (let i = 0; i < 6; i++) A.px(c, cx - 8 + i * 3, floor - 2, '#6a5a50');
    // wooden mantel beam + a few treasures on it
    A.box(c, 128, 43, 48, 5, '#8a5a30', '#3e2410');
    A.rect(c, 129, 44, 46, 1, '#b98249');
    A.rect(c, 130, 48, 2, 3, '#3e2410'); A.rect(c, 172, 48, 2, 3, '#3e2410');
    c.drawImage(A.acorn, 149, 34);
    A.box(c, 133, 36, 3, 7, '#f6eed8', '#a89c84'); A.rect(c, 132, 42, 5, 1, '#c9995a'); // candle
    A.box(c, 164, 37, 6, 6, 'rgba(220,240,255,0.55)', '#3e3a3a'); A.rect(c, 165, 39, 4, 3, '#8e3b5a'); A.rect(c, 164, 36, 6, 1, '#c8553d');
  }

  // Fire, logs and the hanging cauldron are animated every frame.
  function drawFire(ctx, t) {
    const { cx, floor } = HEARTH;
    const base = floor - 3;
    // back logs
    A.rect(ctx, cx - 8, base - 1, 16, 3, '#5a3a1c');
    // flames
    for (let i = -8; i <= 8; i++) {
      const fx = cx + i;
      const h = Math.round(13 - Math.abs(i) * 1.2 + 2.5 * Math.sin(t * 9 + i * 1.3) + 1.8 * Math.sin(t * 14.7 + i * 0.7));
      if (h <= 0) continue;
      A.rect(ctx, fx, base - h, 1, h, '#e8501a');
      if (h > 2) A.rect(ctx, fx, base - h + 2, 1, h - 2, '#ff8a1a');
      if (h > 5) A.rect(ctx, fx, base - Math.round(h * 0.6), 1, Math.round(h * 0.6), '#ffd23f');
      if (h > 9) A.rect(ctx, fx, base - Math.round(h * 0.3), 1, Math.round(h * 0.3), '#fff3b0');
    }
    // hanging cauldron
    for (let y = HEARTH.archTop; y < 62; y += 2) A.px(ctx, cx, y, '#55555c');
    A.rect(ctx, cx - 5, 61, 11, 1, '#55555c');
    A.ellipseO(ctx, cx + 0.5, 67, 7, 5, '#2e2e34', '#141418');
    A.rect(ctx, cx - 6, 62, 13, 2, '#4a4a52');
    A.rect(ctx, cx - 5, 62, 11, 1, '#c98a4b'); // acorn soup!
    A.px(ctx, cx - 4, 65, '#6a6a74'); A.px(ctx, cx - 4, 66, '#6a6a74');
    // front log, crossed
    A.rect(ctx, cx - 9, base + 1, 19, 3, '#6b4423');
    A.rect(ctx, cx - 9, base + 1, 19, 1, '#8a5a30');
    A.ellipse(ctx, cx - 9, base + 2.5, 1.5, 1.5, '#c9995a');
    A.ellipse(ctx, cx + 10, base + 2.5, 1.5, 1.5, '#c9995a');
    const glow = 0.5 + 0.5 * Math.sin(t * 6);
    ctx.globalAlpha = 0.5 + glow * 0.5;
    A.rect(ctx, cx - 7, base + 4, 14, 1, '#ff9a30');
    ctx.globalAlpha = 1;
  }

  function paintCounter(c) {
    const x = 176, y = 60, w = 54, h = 24;
    A.box(c, x, y, w, h, '#8a5a30', '#4a2c16');
    A.box(c, x + 3, y + 5, 22, h - 7, '#9b6b3a', '#5a3518');
    A.box(c, x + 28, y + 5, 22, h - 7, '#9b6b3a', '#5a3518');
    A.rect(c, x + 22, y + 13, 2, 2, '#e8c088');
    A.rect(c, x + 30, y + 13, 2, 2, '#e8c088');
    A.box(c, x - 1, y - 4, w + 2, 6, '#c9995a', '#4a2c16');
    A.rect(c, x, y - 3, w, 1, '#e0b878');
    // cutting board + mixing bowl
    A.box(c, x + 3, y - 7, 14, 5, '#d8b07a', '#6e4523');
    A.ellipseO(c, x + 26, y - 5, 6, 3, '#e8e2d4', '#6e6a64');
    A.ellipse(c, x + 26, y - 6, 4, 1, '#c98a4b');
    // muffin plate
    A.ellipseO(c, x + 43, y - 3, 8, 2, '#f4efe4', '#8a857a');
  }

  function paintBed(c) {
    const x = 292, y = 62, w = 54, h = 58;
    // headboard
    A.ellipseO(c, x + w / 2, y - 2, w / 2, 10, '#9b6b3a', '#4a2c16');
    A.rect(c, x, y - 2, w, 8, '#4a2c16');
    A.rect(c, x + 1, y - 2, w - 2, 7, '#9b6b3a');
    A.ellipse(c, x + w / 2, y - 4, 6, 4, '#7a4f2a');
    c.drawImage(A.acorn, x + w / 2 - 3, y - 9);
    A.rect(c, x - 1, y - 6, 4, 14, '#7a4f2a');
    A.rect(c, x + w - 3, y - 6, 4, 14, '#7a4f2a');
    // frame & mattress
    A.box(c, x, y + 4, w, h - 4, '#8a5a30', '#4a2c16');
    A.rect(c, x + 2, y + 5, w - 4, h - 10, '#f3ead8');
    // pillows
    A.box(c, x + 4, y + 7, 21, 10, '#fbf4e4', '#9a8a70');
    A.box(c, x + 29, y + 7, 21, 10, '#fbf4e4', '#9a8a70');
    // patchwork quilt
    const qy = y + 20, qh = h - 26;
    const cols = ['#e0a458', '#c8553d', '#7fa36a', '#f2d0a4', '#8fb8c9', '#d98c8c'];
    const rnd = G.rng(42);
    for (let py = 0; py < qh; py += 8) {
      for (let px = 0; px < w - 4; px += 10) {
        A.rect(c, x + 2 + px, qy + py, Math.min(10, w - 4 - px), Math.min(8, qh - py), cols[(rnd() * cols.length) | 0]);
        A.rect(c, x + 2 + px, qy + py, 1, Math.min(8, qh - py), 'rgba(80,40,20,0.35)');
      }
      A.rect(c, x + 2, qy + py, w - 4, 1, 'rgba(80,40,20,0.35)');
    }
    A.rect(c, x + 2, qy - 2, w - 4, 3, '#fbf4e4'); // folded sheet
    A.rect(c, x + 2, qy + 1, w - 4, 1, 'rgba(80,40,20,0.3)');
    // footboard
    A.box(c, x - 1, y + h - 6, w + 2, 7, '#9b6b3a', '#4a2c16');
    A.rect(c, x, y + h - 5, w, 1, '#c08a52');
  }

  function paintTable(c) {
    const cx = 176, cy = 125;
    A.ellipse(c, cx, cy + 14, 14, 4, 'rgba(40,20,5,0.35)');
    A.box(c, cx - 3, cy + 2, 6, 12, '#7a4f2a', '#3e2410');
    A.ellipseO(c, cx, cy + 14, 8, 3, '#7a4f2a', '#3e2410');
    A.ellipseO(c, cx, cy + 2, 21, 10, '#8a5a30', '#3e2410');
    A.ellipseO(c, cx, cy, 21, 10, '#b98249', '#3e2410');
    A.ellipse(c, cx, cy, 16, 7, '#c38c52');
    A.ellipse(c, cx, cy, 9, 4, '#f4ecda'); // doily
    A.ellipse(c, cx, cy, 6, 2, '#e8dcc4');
    // teapot + cups
    A.ellipseO(c, cx, cy - 2, 5, 4, '#7fa36a', '#2e4a20');
    A.rect(c, cx - 1, cy - 7, 2, 2, '#2e4a20');
    A.rect(c, cx + 5, cy - 3, 3, 1, '#2e4a20');
    A.px(c, cx - 2, cy - 4, '#c9e6b0');
    for (const ox of [-13, 12]) { A.box(c, cx + ox - 2, cy - 1, 5, 4, '#fbf4e4', '#8a6a4a'); A.rect(c, cx + ox - 1, cy - 1, 3, 1, '#9a5a2e'); }
  }

  function paintStool(c, cx, cy) {
    A.rect(c, cx - 4, cy - 2, 2, 6, '#5a3518');
    A.rect(c, cx + 2, cy - 2, 2, 6, '#5a3518');
    A.ellipseO(c, cx, cy - 1, 7, 3, '#8a5a30', '#3e2410');
    A.ellipseO(c, cx, cy - 3, 7, 3, '#c9995a', '#3e2410');
  }

  function paintLadderTop(c) {
    for (const lx of [297, 312]) {
      A.rect(c, lx, 150, 2, 12, '#a87140');
      A.rect(c, lx, 150, 1, 12, '#c89a62');
      A.rect(c, lx - 1, 149, 4, 2, '#6e4523');
    }
    A.rect(c, 297, 154, 17, 2, '#c08a52');
    A.rect(c, 297, 156, 17, 1, '#6e4523');
  }

  function paintPlant(c) {
    const cx = 343, bottom = 150;
    const leaf = ['#5d8f3a', '#78a845', '#4a7a30'];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.33;
      for (let t = 0; t < 12; t++) {
        const lx = cx + Math.cos(a) * t, ly = bottom - 10 + Math.sin(a) * t + (t * t) / 28;
        A.rect(c, lx, ly, t % 3 === 0 ? 3 : 2, 1, leaf[(i + t) % 3]);
      }
    }
    A.box(c, cx - 6, bottom - 10, 12, 10, '#c86a3c', '#5a2a14');
    A.rect(c, cx - 7, bottom - 11, 14, 3, '#d87e4c');
    A.rect(c, cx - 7, bottom - 11, 14, 1, '#5a2a14');
  }

  // Reading nook: a squishy green armchair with a knitted blanket.
  function paintArmchair(c) {
    const x = 80, y = 154, w = 32, cx = 96;
    A.ellipse(c, cx, 183, 18, 3, 'rgba(40,20,5,0.35)');
    A.ellipseO(c, cx, y + 3, 13, 4, '#7a9a5a', '#2e4a20');
    A.box(c, x + 3, y + 2, w - 6, 13, '#7a9a5a', '#2e4a20');
    A.rect(c, x + 4, y + 2, w - 8, 1, '#9cc078');
    for (const bx of [89, 96, 103]) { A.px(c, bx, y + 7, '#4a6a35'); A.px(c, bx, y + 8, '#a8cc84'); }
    A.box(c, x + 5, y + 13, w - 10, 13, '#8fb06a', '#2e4a20');   // seat cushion
    A.rect(c, x + 6, y + 14, w - 12, 2, '#a8cc84');
    A.rect(c, x + 6, y + 24, w - 12, 1, '#5e7f40');
    A.box(c, x, y + 8, 8, 19, '#6b8a4a', '#2e4a20');               // arms
    A.box(c, x + w - 8, y + 8, 8, 19, '#6b8a4a', '#2e4a20');
    A.rect(c, x + 1, y + 9, 6, 2, '#9cc078');
    A.rect(c, x + w - 7, y + 9, 6, 2, '#9cc078');
    A.rect(c, x + 1, y + 27, 3, 3, '#4a2c16');                     // legs
    A.rect(c, x + w - 4, y + 27, 3, 3, '#4a2c16');
    // knitted blanket over the right arm
    for (let j = 0; j < 15; j++) {
      A.rect(c, x + w - 9, y + 10 + j, 10, 1, j % 4 < 2 ? '#e0a458' : '#c8553d');
      if (j % 2) A.px(c, x + w - 9 + (j % 4), y + 10 + j, '#f2d0a4');
    }
    A.rect(c, x + w - 10, y + 10, 1, 15, '#7a3a20');
    A.rect(c, x + w + 1, y + 10, 1, 15, '#7a3a20');
    for (let k = 0; k < 5; k++) A.px(c, x + w - 8 + k * 2, y + 25, '#e0a458'); // fringe
  }

  function paintSideTable(c) {
    const cx = 124, top = 166;
    A.ellipse(c, cx, 178, 8, 2, 'rgba(40,20,5,0.35)');
    A.rect(c, cx - 1, top + 2, 3, 10, '#5a3518');
    A.ellipseO(c, cx, 177, 5, 2, '#7a4f2a', '#3e2410');
    A.ellipseO(c, cx, top + 1, 8, 4, '#8a5a30', '#3e2410');
    A.ellipseO(c, cx, top, 8, 4, '#b98249', '#3e2410');
    // two little picture books
    A.box(c, cx - 7, top - 3, 8, 3, '#8fb8c9', '#2e4a5a');
    A.box(c, cx - 6, top - 5, 7, 3, '#d98c8c', '#6b2a2a');
    A.rect(c, cx - 5, top - 4, 5, 1, '#f6e7c8');
    // candle on a saucer
    A.ellipseO(c, cx + 4, top - 1, 3, 1, '#e8e2d4', '#6e6a64');
    A.box(c, cx + 3, top - 8, 3, 7, '#f6eed8', '#a89c84');
  }

  // White outline around a painted object, used to highlight what a player can use.
  function outlineOf(src) {
    const [c, x] = G.makeCanvas(G.W, G.H);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(src, dx, dy);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#fff3c4';
    x.fillRect(0, 0, G.W, G.H);
    x.globalCompositeOperation = 'destination-out';
    x.drawImage(src, 0, 0);
    return c;
  }

  // ------------------------------------------------------------------- build
  R.build = function () {
    const rnd = G.rng(1234);
    const [bg, b] = G.makeCanvas(G.W, G.H);
    bark(b, rnd);

    const [inner, ic] = G.makeCanvas(G.W, G.H);
    wall(ic, rnd);
    floor(ic, rnd);
    for (let y = IN.y; y < IN.y + IN.h; y++) {
      const s = span(y);
      b.drawImage(inner, s[0], y, s[1] - s[0], 1, s[0], y, s[1] - s[0], 1);
    }
    // carved rim + soft darkening toward the round walls
    for (let y = IN.y; y < IN.y + IN.h; y++) {
      const [xl, xr] = span(y);
      for (let k = 0; k < 22; k++) {
        b.fillStyle = `rgba(30,15,5,${0.28 * (1 - k / 22)})`;
        b.fillRect(xl + k, y, 1, 1);
        b.fillRect(xr - 1 - k, y, 1, 1);
      }
      A.px(b, xl, y, '#2e1a0c'); A.px(b, xl + 1, y, '#4e2f17');
      A.px(b, xr - 1, y, '#2e1a0c'); A.px(b, xr - 2, y, '#4e2f17');
      A.px(b, xl - 1, y, '#94643a'); A.px(b, xr, y, '#94643a');
    }
    const [tl, tr] = span(IN.y);
    A.rect(b, tl, IN.y, tr - tl, 2, '#2e1a0c');
    const [bl, br] = span(IN.y + IN.h - 1);
    A.rect(b, bl - 4, IN.y + IN.h, br - bl + 8, 2, '#9b6b3a'); // front lip of the hollow
    A.rect(b, bl - 4, IN.y + IN.h + 2, br - bl + 8, 1, '#4a2c16');

    windowPane(b, rnd);
    storageWall(b);
    kitchenWall(b);
    bedWall(b);
    garland(b);
    lanternSconce(b, 126, 30);
    lanternSconce(b, 280, 30);
    rug(b);
    ladderHole(b);
    R.bg = bg;

    R.lights = [
      { x: 126, y: 36, r: 46, rgb: '255,196,110', base: 0.5, sprite: null },
      { x: 280, y: 36, r: 46, rgb: '255,196,110', base: 0.5, sprite: null },
      { x: 152, y: 72, r: 54, rgb: '255,130,40', base: 0.62, sprite: null, fire: true },
      { x: 128, y: 157, r: 26, rgb: '255,200,120', base: 0.5, sprite: null, candle: true },
    ];
    R.lights.forEach((l) => (l.sprite = A.glow(l.r, l.rgb)));

    const [vig, vc] = G.makeCanvas(G.W, G.H);
    const g = vc.createRadialGradient(G.W / 2, G.H / 2 + 10, 60, G.W / 2, G.H / 2, 230);
    g.addColorStop(0, 'rgba(20,10,3,0)');
    g.addColorStop(1, 'rgba(20,10,3,0.55)');
    vc.fillStyle = g;
    vc.fillRect(0, 0, G.W, G.H);
    R.vignette = vig;

    R.motes = Array.from({ length: 16 }, () => ({ u: Math.random(), v: Math.random(), s: G.rand(0.02, 0.06), p: Math.random() * 6 }));

    R.objects = makeObjects();
    R.byId = (id) => R.objects.find((o) => o.id === id);
    R.solids = R.objects.filter((o) => o.solid && !o.walkable).map((o) => o.solid);
  };

  // Every object: `icon` is shown in the button prompt, `interact` does the thing.
  // Words are never shown: bubbles hold pictures and (big) numbers only.
  // Bubble items: 'acorn' = icon, '~acorn' = faded icon, a number = big number.
  // interact() returns 'look' when it only shows a bubble (the chipmunk looks surprised).
  function makeObjects() {
    const look = (g, o, items, x, y) => { g.bubble(o.id, x, y, items); return 'look'; };
    // Armchair and stools: one chipmunk per seat.
    const sitDown = (o, p, g) => {
      const s = o.seat;
      if (g.players.some((q) => q.seat === o)) { G.audio.play('nope'); return look(g, o, ['chair', 'no'], s.x, s.y + s.drawY - 30); }
      p.sitOn(o);
      G.audio.play('sit');
      for (let i = 0; i < 3; i++) g.particle('heart', s.x + G.rand(-6, 6), s.y + s.drawY - 22, { vy: -G.rand(10, 18), vx: G.rand(-6, 6) });
      return 'do';
    };
    return [
      obj({
        id: 'stash', solid: { x: 41, y: 74, w: 46, h: 22 }, pointer: [64, 58],
        icon: (p) => (p.pocket > 0 ? 'basket' : 'eye'),
        interact(p, g) {
          if (p.pocket > 0) {
            const n = p.pocket;
            g.state.stash += n;
            p.pocket = 0;
            g.stashBounce = 0.35;
            g.floatText(64, 62, `+${n}`, 'acorn');
            G.audio.play('deposit');
            g.questEvent('store');
            g.save();
            return 'do';
          }
          return look(g, this, [g.state.stash, 'acorn'], 64, 64); // just the big number
        },
        draw(ctx, g) {
          const squash = g.stashBounce > 0 ? Math.round(Math.sin(g.stashBounce * 18) * 1) : 0;
          const key = g.state.stash + ':' + squash;
          if (this._key !== key) {
            const [cv, cx] = G.makeCanvas(G.W, G.H);
            paintStashBasket(cx, g.state.stash, squash);
            this._cache = cv; this._key = key;
          }
          ctx.drawImage(this._cache, 0, 0);
        },
      }),
      obj({ id: 'crate', solid: { x: 89, y: 78, w: 26, h: 14 }, paint: paintCrate, icon: () => 'eye',
            interact(p, g) { return look(g, this, ['snow', 'acorn', 'heart'], 102, 58); } }),
      obj({ id: 'sackA', solid: { x: 31, y: 114, w: 20, h: 10 }, paint: (c) => sack(c, 41, 124, 20, 22, true), icon: () => 'eye',
            interact(p, g) { return look(g, this, ['seeds', 'heart'], 44, 98); } }),
      obj({ id: 'sackB', solid: { x: 31, y: 142, w: 20, h: 10 }, paint: (c) => sack(c, 41, 152, 18, 18, false), icon: () => 'eye',
            interact(p, g) { return look(g, this, ['seeds', '~acorn'], 44, 130); } }),
      obj({
        id: 'hearth', solid: { x: 131, y: 68, w: 42, h: 17 }, paint: paintHearth, pointer: [152, 30],
        icon: () => 'muffin',
        interact(p, g) {
          if (g.state.stash >= 3) {
            g.state.stash -= 3;
            g.state.muffins += 1;
            g.floatText(152, 48, '+1', 'muffin');
            G.audio.play('bake');
            for (let i = 0; i < 6; i++) g.particle('steam', 152 + G.rand(-4, 4), 60, { vy: -G.rand(8, 16) });
            g.questEvent('bake');
            g.save();
            return 'do';
          }
          // show the recipe: 3 acorns -> 1 muffin, with the missing acorns faded out
          G.audio.play('nope');
          const have = g.state.stash;
          return look(g, this, [0, 1, 2].map((i) => (i < have ? 'acorn' : '~acorn')).concat(['arrow', 'muffin']), 152, 46);
        },
        draw(ctx, g) {
          ctx.drawImage(this.canvas, 0, 0);
          drawFire(ctx, g.t);
        },
      }),
      obj({
        id: 'counter', solid: { x: 175, y: 66, w: 56, h: 18 }, paint: paintCounter, icon: () => 'eye',
        interact(p, g) { return look(g, this, [g.state.muffins, 'muffin'], 219, 44); },
        draw(ctx, g) {
          ctx.drawImage(this.canvas, 0, 0);
          const m = Math.min(g.state.muffins, 3);
          const spots = [[212, 51], [219, 50], [215.5, 47]];
          for (let i = 0; i < m; i++) ctx.drawImage(A.muffin, spots[i][0], spots[i][1]);
        },
      }),
      obj({
        id: 'bed', solid: { x: 291, y: 60, w: 56, h: 60 }, paint: paintBed, pointer: [319, 40],
        icon: () => 'moon',
        interact(p, g) { g.sleep(); return 'do'; },
      }),
      obj({
        id: 'table', solid: { x: 158, y: 124, w: 36, h: 12 }, paint: paintTable, sortY: 134, pointer: [176, 104],
        icon: (p, g) => (g.state.muffins > 0 ? 'muffin' : 'eye'),
        interact(p, g) {
          if (g.state.muffins > 0) {
            g.state.muffins -= 1;
            G.audio.play('eat');
            for (let i = 0; i < 6; i++) g.particle('heart', p.x + G.rand(-6, 6), p.y - 26, { vy: -G.rand(14, 24), vx: G.rand(-8, 8) });
            g.questEvent('eat');
            g.save();
            return 'do';
          }
          return look(g, this, ['~muffin', 'arrow', 'heart'], 176, 112);
        },
      }),
      // Stools: sit facing the table; while seated, interact eats a muffin (useWith: 'table').
      obj({ id: 'stoolL', solid: { x: 140, y: 131, w: 10, h: 5 }, paint: (c) => paintStool(c, 145, 134),
            seat: { x: 145, y: 137, drawY: -6, facing: 1, stand: [145, 145], useWith: 'table' },
            icon: () => 'chair', interact(p, g) { return sitDown(this, p, g); } }),
      obj({ id: 'stoolR', solid: { x: 202, y: 131, w: 10, h: 5 }, paint: (c) => paintStool(c, 207, 134),
            seat: { x: 207, y: 137, drawY: -6, facing: -1, stand: [207, 145], useWith: 'table' },
            icon: () => 'chair', interact(p, g) { return sitDown(this, p, g); } }),
      obj({
        id: 'ladder', solid: { x: 289, y: 158, w: 32, h: 34 }, sortY: 162, paint: paintLadderTop,
        icon: () => 'down',
        interact(p, g) { return look(g, this, ['down', 'tree', 'lock'], 305, 146); }, // forest: coming soon
      }),
      obj({ id: 'plant', solid: { x: 336, y: 142, w: 14, h: 8 }, paint: paintPlant, icon: () => 'eye',
            interact(p, g) { return look(g, this, ['heart'], 343, 126); } }),
      obj({ id: 'window', solid: { x: 236, y: 64, w: 28, h: 2 }, walkable: true, sortY: 0, icon: () => 'eye',
            shape: (c) => { A.ellipse(c, 250, 33, 16, 16, '#000'); A.rect(c, 233, 48, 34, 4, '#000'); },
            interact(p, g) { return look(g, this, ['leaf', 'sun', 'tree'], 250, 54); } }),
      obj({
        id: 'armchair', solid: { x: 80, y: 168, w: 32, h: 13 }, paint: paintArmchair,
        seat: { x: 96, y: 183, drawY: -8, stand: [96, 194] },
        icon: () => 'chair',
        interact(p, g) { return sitDown(this, p, g); },
      }),
      obj({
        id: 'sidetable', solid: { x: 116, y: 171, w: 16, h: 8 }, paint: paintSideTable, icon: () => 'eye',
        interact(p, g) { return look(g, this, ['book', 'zzz'], 124, 150); },
        draw(ctx, g) {
          ctx.drawImage(this.canvas, 0, 0);
          const t = g.t, fl = Math.sin(t * 9) + Math.sin(t * 15.3) > 0.6 ? 1 : 0;
          A.px(ctx, 128, 157, '#3a2416');
          A.rect(ctx, 127 + fl, 153, 2, 3, '#ffb52e');
          A.px(ctx, 127 + fl, 152, '#fff0a0');
          A.px(ctx, 128, 155, '#fff6d0');
        },
      }),
    ];
  }

  // Pulsing outline around objects some player is about to use.
  R.drawHighlight = function (ctx, o, t) {
    if (!o._shapeCanvas && o.shape) { const [c, x] = G.makeCanvas(G.W, G.H); o.shape(x); o._shapeCanvas = c; }
    const src = o._shapeCanvas || o._cache || o.canvas;
    if (o._olSrc !== src) { o._ol = outlineOf(src); o._olSrc = src; }
    ctx.globalAlpha = 0.5 + 0.35 * Math.sin(t * 6);
    ctx.drawImage(o._ol, 0, 0);
    ctx.globalAlpha = 1;
  };

  // Sleeping chipmunks: curled up on the pillows with the quilt pulled over them.
  R.drawSleepers = function (ctx, sleepers) {
    if (!sleepers.length) return;
    const bed = R.objects.find((o) => o.id === 'bed');
    const n = sleepers.length;
    ctx.save();
    ctx.beginPath();
    ctx.rect(293, 60, 52, 30); // stay inside the bed frame
    ctx.clip();
    sleepers.forEach((p, i) => {
      const x = n === 1 ? 319 : 307 + Math.round((i * 24) / (n - 1));
      p.drawPose(ctx, 'die', 3, x, 82, i % 2 ? -1 : 1);
    });
    ctx.restore();
    ctx.drawImage(bed.canvas, 291, 81, 58, 42, 291, 81, 58, 42); // quilt over them
  };

  // ----------------------------------------------------------------- queries
  R.isFree = function (box) {
    if (box.y < FLOOR_TOP + 2 || box.y + box.h > FLOOR_BOTTOM) return false;
    for (const yy of [box.y, box.y + box.h - 1]) {
      const s = span(Math.round(yy));
      if (!s || box.x < s[0] + 3 || box.x + box.w > s[1] - 3) return false;
    }
    for (const s of R.solids) if (G.overlap(box, s)) return false;
    return true;
  };

  R.findTarget = function (p) {
    const [dx, dy] = G.DIRS[p.dir];
    const rx = p.x + dx * 9, ry = p.y - 2 + dy * 9;
    let best = null, bestD = 7;
    for (const o of R.objects) {
      if (!o.interact) continue;
      const d = Math.min(G.distToRect(rx, ry, o.zone), G.distToRect(p.x, p.y - 2, o.zone) + 2);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  };

  R.drawObject = function (ctx, o, g) {
    if (o.draw) o.draw.call(o, ctx, g);
    else if (o.canvas) ctx.drawImage(o.canvas, 0, 0);
  };

  R.drawLighting = function (ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // sunbeam from the window
    ctx.fillStyle = 'rgba(255,240,200,0.05)';
    ctx.beginPath();
    ctx.moveTo(238, 46); ctx.lineTo(262, 46); ctx.lineTo(238, 168); ctx.lineTo(196, 168); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.04)';
    ctx.beginPath();
    ctx.moveTo(244, 46); ctx.lineTo(256, 46); ctx.lineTo(230, 160); ctx.lineTo(208, 160); ctx.closePath();
    ctx.fill();
    // floating dust in the beam
    for (const m of R.motes) {
      const v = (m.v + t * m.s) % 1;
      const y = 50 + v * 110;
      const x = 250 - v * 32 + (m.u - 0.5) * 22 + Math.sin(t * 0.8 + m.p) * 3;
      const a = 0.35 + 0.35 * Math.sin(t * 2 + m.p);
      ctx.fillStyle = `rgba(255,245,210,${a})`;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    R.drawLights(ctx, t, 0.55);
    ctx.restore();
    ctx.drawImage(R.vignette, 0, 0);
  };

  // Lanterns, candle and fire glow (also drawn again on top of the night darkness).
  R.drawLights = function (ctx, t, strength) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    R.lights.forEach((l, i) => {
      const flick = l.fire || l.candle
        ? 0.12 * Math.sin(t * 13 + i) + 0.08 * Math.sin(t * 23.1 + i)
        : 0.05 * Math.sin(t * 5 + i * 2) + 0.03 * Math.sin(t * 11.7 + i);
      ctx.globalAlpha = G.clamp((l.base + flick) * strength, 0, 1);
      ctx.drawImage(l.sprite, l.x - l.r, l.y - l.r);
    });
    ctx.restore();
  };

  R.FLOOR_TOP = FLOOR_TOP;
  R.FLOOR_BOTTOM = FLOOR_BOTTOM;
})();
