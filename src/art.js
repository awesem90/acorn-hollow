// Pixel-art toolkit: everything is drawn in code, so there are no image files.
// Small sprites are written as text grids (one char = one pixel, '.' = empty).
(function () {
  const A = (G.art = {});

  A.rect = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  A.px = (c, x, y, col) => A.rect(c, x, y, 1, 1, col);
  A.box = (c, x, y, w, h, fill, line) => {
    A.rect(c, x, y, w, h, line);
    A.rect(c, x + 1, y + 1, w - 2, h - 2, fill);
  };
  // Crisp (non-antialiased) filled ellipse.
  A.ellipse = (c, cx, cy, rx, ry, col) => {
    c.fillStyle = col;
    for (let j = 0; j < ry * 2; j++) {
      const yy = j - ry + 0.5;
      const hw = rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)));
      const w = Math.round(hw * 2);
      if (w > 0) c.fillRect(Math.round(cx - w / 2), Math.round(cy - ry + j), w, 1);
    }
  };
  A.ellipseO = (c, cx, cy, rx, ry, fill, line) => {
    A.ellipse(c, cx, cy, rx, ry, line);
    A.ellipse(c, cx, cy, rx - 1, ry - 1, fill);
  };

  A.sprite = (rows, pal, name) => {
    const h = rows.length, w = rows[0].length;
    rows.forEach((r, i) => { if (r.length !== w) console.warn(`sprite ${name || ''} row ${i} is ${r.length} wide, expected ${w}`); });
    const [cv, cx] = G.makeCanvas(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = pal[rows[y][x]];
        if (col) { cx.fillStyle = col; cx.fillRect(x, y, 1, 1); }
      }
    }
    return cv;
  };

  A.flip = (cv) => {
    const [c, x] = G.makeCanvas(cv.width, cv.height);
    x.translate(cv.width, 0);
    x.scale(-1, 1);
    x.drawImage(cv, 0, 0);
    return c;
  };

  A.glow = (r, rgb) => {
    const [c, x] = G.makeCanvas(r * 2, r * 2);
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.4, `rgba(${rgb},0.45)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, r * 2, r * 2);
    return c;
  };

  // ---------- Small item sprites ----------
  const ACORN_PAL = { o: '#3e2410', C: '#6b4423', c: '#8a5a33', a: '#c98a4b', h: '#f0c28a', d: '#a86d35' };
  A.acorn = A.sprite([
    '...o...',
    '.ooooo.',
    'oCcCcCo',
    'oCCCCCo',
    'ooooooo',
    'oahaado',
    'oaaaado',
    '.oaado.',
    '..ooo..',
  ], ACORN_PAL, 'acorn');

  A.muffin = A.sprite([
    '..ooo..',
    '.okkko.',
    'okKkkko',
    'okkkKko',
    'ooooooo',
    'opPpPpo',
    '.pPpPp.',
    '.ooooo.',
  ], { o: '#4a2a14', k: '#9a5a2e', K: '#5a3018', p: '#f1dfb8', P: '#d9bd8a' }, 'muffin');

  A.heart = A.sprite([
    '.oo.oo.',
    'orrorro',
    'orhrrro',
    '.orrro.',
    '..oro..',
    '...o...',
  ], { o: '#8a2a3a', r: '#e05a6a', h: '#ffb0bb' }, 'heart');

  A.zed = A.sprite([
    'zzzz',
    '..z.',
    '.z..',
    'zzzz',
  ], { z: '#cfe0ff' }, 'zed');

  // Mini acorn (4x4) used for piles in baskets and sacks.
  A.miniAcorn = (c, x, y) => {
    A.rect(c, x, y, 4, 1, '#5a3a1c');
    A.rect(c, x, y + 1, 4, 1, '#7d5230');
    A.rect(c, x, y + 2, 4, 1, '#c98a4b');
    A.rect(c, x + 1, y + 3, 2, 1, '#a86d35');
    A.px(c, x + 1, y + 2, '#efc08a');
  };

  // Woven basket texture.
  A.weave = (c, x, y, w, h) => {
    for (let j = 0; j < h; j++) {
      const band = (j / 3) | 0;
      for (let i = 0; i < w; i++) {
        const v = (((i + (band % 2) * 2) >> 1) % 2) === 0;
        A.px(c, x + i, y + j, v ? '#b5874a' : '#916537');
      }
      if (j % 3 === 2) A.rect(c, x, y + j, w, 1, 'rgba(60,35,15,0.35)');
    }
  };

  // Handy: turn a canvas into a data URL for crisp HTML icons.
  A.url = (cv) => cv.toDataURL();

  // ---------- Icons (the game uses pictures instead of words) ----------
  const mk = (w, h, fn) => { const [c, x] = G.makeCanvas(w, h); fn(x); return c; };
  // Add a 1px outline around whatever is drawn (so icons read on any background).
  A.outlined = (cv, col = '#3a2416') => {
    const [c, x] = G.makeCanvas(cv.width + 2, cv.height + 2);
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(cv, dx, dy);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    x.drawImage(cv, 1, 1);
    return c;
  };
  // Faded, see-through version (e.g. "you still need this acorn").
  A.ghost = (cv) => mk(cv.width, cv.height, (x) => {
    x.globalAlpha = 0.35;
    x.drawImage(cv, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.6;
    x.fillStyle = '#8a7a66';
    x.fillRect(0, 0, cv.width, cv.height);
  });

  const glyph = (x, rows, ox, oy, col) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') A.px(x, ox + i, oy + j, col); }));
  const GLYPHS = {
    E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'],
    A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'],
    W: ['x...x', 'x...x', 'x.x.x', 'xx.xx', 'x...x'],
    S: ['xxx', 'x..', 'xxx', '..x', 'xxx'],
    D: ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'],
    enter: ['....x', '....x', '.x..x', 'xxxxx', '.x...'],
    up: ['..x..', '.xxx.', 'x.x.x', '..x..', '..x..'],
    down: ['..x..', '..x..', 'x.x.x', '.xxx.', '..x..'],
    left: ['..x..', '.x...', 'xxxxx', '.x...', '..x..'],
    right: ['..x..', '...x.', 'xxxxx', '...x.', '..x..'],
  };
  const keycap = (g) => mk(11, 11, (x) => {
    A.box(x, 0, 0, 11, 11, '#f4efe4', '#3a2416');
    A.rect(x, 1, 8, 9, 2, '#c9c0b0');
    const w = GLYPHS[g][0].length;
    glyph(x, GLYPHS[g], Math.floor((11 - w) / 2), 2, '#3a2416');
  });

  const I = (A.icons = {});
  I.acorn = A.acorn;
  I.muffin = A.muffin;
  I.heart = A.heart;
  I.zzz = A.outlined(mk(9, 9, (x) => { x.drawImage(A.zed, 0, 5); x.drawImage(A.zed, 4, 0); }), '#3a4a7a');
  I.keyE = keycap('E');
  I.keyEnter = keycap('enter');
  ['W', 'A', 'S', 'D', 'up', 'down', 'left', 'right'].forEach((k) => (I['key' + k] = keycap(k)));
  I.padA = mk(11, 11, (x) => {
    A.ellipseO(x, 5.5, 5.5, 5.5, 5.5, '#5cb85c', '#1f4a1f');
    glyph(x, GLYPHS.A, 4, 3, '#ffffff');
  });
  // Touch screen: the round paw button and the thumb stick (same pictures as the on-screen controls).
  I.tap = mk(13, 13, (x) => {
    A.ellipseO(x, 6.5, 6.5, 6.5, 6.5, '#f0a040', '#7a4416');
    glyph(x, ['.x.x.x.', '.x.x.x.', '.......', '..xxx..', '.xxxxx.', '.xxxxx.', '..x.x..'], 3, 3, '#fff4dc');
  });
  I.stick = mk(13, 13, (x) => {
    A.ellipseO(x, 6.5, 6.5, 6.5, 6.5, '#6b5440', '#2e1c0e');
    A.ellipseO(x, 6.5, 5.5, 3.5, 3.5, '#f4efe4', '#3a2416');
  });
  I.phone = A.outlined(mk(9, 15, (x) => {
    A.rect(x, 0, 0, 9, 15, '#3a3a44');
    A.rect(x, 1, 2, 7, 10, '#8fd0f0');
    A.rect(x, 1, 8, 7, 4, '#7ab85a');
    A.rect(x, 3, 13, 3, 1, '#8a8f99');
  }), '#f4efe4');
  I.gamepad = A.outlined(mk(15, 9, (x) => {
    A.ellipse(x, 4, 5, 4, 4, '#8a8f99'); A.ellipse(x, 11, 5, 4, 4, '#8a8f99');
    A.rect(x, 3, 1, 9, 6, '#8a8f99');
    A.rect(x, 2, 4, 5, 1, '#3a3a40'); A.rect(x, 4, 2, 1, 5, '#3a3a40');   // d-pad
    A.px(x, 11, 3, '#5cb85c'); A.px(x, 12, 5, '#e05a5a'); A.px(x, 10, 5, '#4a8ad0'); A.px(x, 11, 6, '#f2c45a');
  }));
  I.arrow = mk(7, 7, (x) => glyph(x, ['...x...', '...xx..', 'xxxxxx.', 'xxxxxxx', 'xxxxxx.', '...xx..', '...x...'], 0, 0, '#8a5a30'));
  I.down = A.outlined(mk(7, 8, (x) => glyph(x, ['.xxxxx.', '.xxxxx.', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...', '.......'], 0, 0, '#ffd23f')));
  I.basket = A.outlined(mk(13, 11, (x) => {
    A.weave(x, 1, 4, 11, 7);
    A.rect(x, 0, 3, 13, 2, '#d2a566');
    A.miniAcorn(x, 2, 0); A.miniAcorn(x, 7, 0);
  }));
  I.fire = A.outlined(mk(11, 12, (x) => {
    A.ellipse(x, 5.5, 7, 4, 4, '#ff7a1a');
    A.rect(x, 4, 1, 3, 4, '#ff7a1a'); A.rect(x, 2, 3, 2, 3, '#ff7a1a'); A.rect(x, 7, 2, 2, 4, '#ff7a1a');
    A.ellipse(x, 5.5, 8, 2, 2, '#ffd23f'); A.rect(x, 5, 5, 1, 2, '#ffd23f');
    A.rect(x, 0, 10, 11, 2, '#7a4f2a'); A.rect(x, 1, 10, 9, 1, '#a87140');
  }));
  I.bed = A.outlined(mk(15, 9, (x) => {
    A.rect(x, 0, 0, 3, 9, '#9b6b3a');
    A.rect(x, 3, 4, 12, 3, '#f3ead8');
    A.rect(x, 3, 2, 4, 2, '#fbf4e4');
    ['#e0a458', '#c8553d', '#7fa36a', '#8fb8c9'].forEach((c, i) => A.rect(x, 7 + i * 2, 2, 2, 3, c));
    A.rect(x, 3, 7, 12, 2, '#7a4f2a');
  }));
  I.moon = A.outlined(mk(9, 9, (x) => {
    A.ellipse(x, 4.5, 4.5, 4.5, 4.5, '#ffd76a');
    x.globalCompositeOperation = 'destination-out';
    A.ellipse(x, 7, 3, 4, 4, '#000');
  }), '#3a4a7a');
  I.sun = A.outlined(mk(13, 13, (x) => {
    for (let a = 0; a < 8; a++) A.rect(x, 6 + Math.round(Math.cos(a * Math.PI / 4) * 5), 6 + Math.round(Math.sin(a * Math.PI / 4) * 5), 1, 1, '#ffb52e');
    A.ellipse(x, 6.5, 6.5, 3.5, 3.5, '#ffd23f');
    A.px(x, 5, 5, '#fff3a0');
  }), '#a85a14');
  I.star = A.outlined(mk(9, 9, (x) => glyph(x, ['....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '..xx.xx..', '.xx...xx.', '.x.....x.', '.........'], 0, 0, '#ffd23f')), '#a85a14');
  I.check = A.outlined(mk(9, 8, (x) => glyph(x, ['.......xx', '......xxx', '.....xxx.', 'xx..xxx..', 'xxxxxx...', '.xxxx....', '..xx.....', '.........'], 0, 0, '#5cb85c')), '#1f4a1f');
  I.no = A.outlined(mk(7, 7, (x) => glyph(x, ['xx...xx', '.xx.xx.', '..xxx..', '..xxx..', '.xx.xx.', 'xx...xx', '.......'], 0, 0, '#e05a5a')), '#6b1a1a');
  I.plus = A.outlined(mk(5, 5, (x) => glyph(x, ['..x..', '..x..', 'xxxxx', '..x..', '..x..'], 0, 0, '#5cb85c')), '#1f4a1f');
  I.eye = A.outlined(mk(9, 7, (x) => {
    A.ellipse(x, 4.5, 3.5, 4.5, 3.5, '#fff8ea');
    A.ellipse(x, 4.5, 3.5, 2, 2, '#4a8ad0');
    A.rect(x, 4, 3, 1, 1, '#1a1a2a');
  }));
  I.leaf = A.outlined(mk(9, 9, (x) => {
    for (let j = 0; j < 8; j++) { const w = Math.round(Math.sin((j / 8) * Math.PI) * 3) + 1; A.rect(x, 8 - j - w, j, w * 2 - 1, 1, j < 4 ? '#e07b39' : '#c4452f'); }
    for (let k = 0; k < 7; k++) A.px(x, 7 - k, k + 1, '#7a3a14');
  }), '#5a2a10');
  I.lock = A.outlined(mk(7, 9, (x) => {
    A.rect(x, 1, 0, 5, 1, '#9aa0a8'); A.rect(x, 1, 0, 1, 4, '#9aa0a8'); A.rect(x, 5, 0, 1, 4, '#9aa0a8');
    A.rect(x, 0, 4, 7, 5, '#e8b33c'); A.rect(x, 3, 5, 1, 2, '#6b4423');
  }));
  I.seeds = A.outlined(mk(9, 11, (x) => {
    A.ellipse(x, 4.5, 7, 4.5, 4, '#c29a5c');
    A.rect(x, 3, 2, 3, 2, '#c29a5c'); A.rect(x, 3, 3, 3, 1, '#7a4a22');
    A.rect(x, 2, 0, 5, 2, '#d6b47a');
    A.px(x, 3, 7, '#9c7642'); A.px(x, 6, 8, '#9c7642');
  }));
  I.snow = A.outlined(mk(7, 7, (x) => glyph(x, ['x..x..x', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', 'x..x..x'], 0, 0, '#e8f4ff')), '#3a6ea8');
  I.book = A.outlined(mk(10, 8, (x) => {
    A.rect(x, 0, 0, 5, 8, '#d98c8c'); A.rect(x, 5, 0, 5, 8, '#8fb8c9');
    A.rect(x, 1, 1, 3, 6, '#f6e7c8'); A.rect(x, 6, 1, 3, 6, '#f6e7c8');
    A.rect(x, 2, 2, 2, 1, '#8a7a66'); A.rect(x, 6, 2, 2, 1, '#8a7a66'); A.rect(x, 2, 4, 2, 1, '#8a7a66'); A.rect(x, 6, 4, 2, 1, '#8a7a66');
  }));
  I.chair = A.outlined(mk(11, 10, (x) => {
    A.rect(x, 2, 0, 7, 6, '#7a9a5a'); A.rect(x, 2, 5, 7, 3, '#8fb06a');
    A.rect(x, 0, 3, 2, 6, '#6b8a4a'); A.rect(x, 9, 3, 2, 6, '#6b8a4a');
    A.px(x, 1, 9, '#4a2c16'); A.px(x, 9, 9, '#4a2c16');
  }));
  I.speaker = A.outlined(mk(9, 8, (x) => {
    A.rect(x, 0, 2, 2, 4, '#8a7a66'); glyph(x, ['..x', '.xx', 'xxx', 'xxx', '.xx', '..x'], 2, 1, '#8a7a66');
    A.px(x, 6, 3, '#8a7a66'); A.px(x, 6, 4, '#8a7a66'); A.rect(x, 8, 1, 1, 6, '#8a7a66');
  }));
  I.mute = mk(13, 10, (x) => { x.drawImage(I.speaker, 0, 0); x.drawImage(I.no, 5, 1); });
  I.tree = A.outlined(mk(11, 12, (x) => {
    A.rect(x, 4, 7, 3, 5, '#7a4f2a');
    A.ellipse(x, 5.5, 4.5, 5.5, 4.5, '#5d8f3a'); A.ellipse(x, 4, 3, 2, 2, '#78a845');
  }), '#24401a');

  A.iconURL = (() => {
    const cache = {};
    return (name, ghost) => {
      const key = name + (ghost ? ':g' : '');
      if (!cache[key]) cache[key] = (ghost ? A.ghost(I[name]) : I[name]).toDataURL();
      return cache[key];
    };
  })();
})();
