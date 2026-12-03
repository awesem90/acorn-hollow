// Game state, main loop, HUD, picture bubbles and quests. Household state (stash, muffins,
// day, stars) is shared by all players: perfect for couch co-op.
// The game never shows words: only pictures and numbers, so small kids can play.
(function () {
  const A = G.art;
  const SAVE_KEY = 'acornHollow.save.v2';
  const MAX_PLAYERS = 4;
  const $ = (id) => document.getElementById(id);

  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Daily quest chain, told with pictures. `at` = object the pointer arrow hovers over.
  const QUESTS = [
    { id: 'gather', icons: ['acorn'], key: 'acorn' },
    { id: 'store', icons: ['acorn', 'arrow', 'basket'], key: 'basket', at: 'stash' },
    { id: 'bake', icons: ['acorn', 'acorn', 'acorn', 'arrow', 'muffin'], key: 'fire', at: 'hearth' },
    { id: 'eat', icons: ['muffin', 'arrow', 'heart'], key: 'heart', at: 'table' },
    { id: 'sleep', icons: ['bed', 'arrow', 'moon'], key: 'moon', at: 'bed' },
  ];

  const game = (G.game = {
    t: 0,
    room: G.room,
    players: [],
    acorns: [],
    particles: [],
    state: { day: 1, stash: 0, muffins: 0, stars: 0, quest: null, floor: null },
    fade: null,
    title: true,
    blockAct: false,
    stashBounce: 0,
    scale: 3,

    frozen() { return this.title || !!this.fade; },

    // A picture bubble over a spot in the room. One bubble per key at a time.
    bubble(key, x, y, items, dur = 2.4) {
      const old = bubbles[key];
      if (old) { clearTimeout(old.timer); old.el.remove(); }
      const el = document.createElement('div');
      el.className = 'bubble';
      el.style.left = x * this.scale + 'px';
      el.style.top = y * this.scale + 'px';
      fillItems(el, items);
      $('bubbles').appendChild(el);
      const timer = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); delete bubbles[key]; }, dur * 1000);
      bubbles[key] = { el, timer };
    },

    toast(items, dur = 2.2) { this.bubble('toast', G.W / 2, G.H * 0.42, items, dur); },

    particle(type, x, y, o = {}) {
      this.particles.push({ type, x, y, vx: o.vx || 0, vy: o.vy || 0, life: o.life || 1.2, age: 0 });
    },

    floatText(x, y, text, icon) {
      const el = document.createElement('div');
      el.className = 'float';
      el.style.left = x * this.scale + 'px';
      el.style.top = y * this.scale + 'px';
      el.append(text);
      if (icon) el.appendChild(iconImg(icon));
      $('floats').appendChild(el);
      setTimeout(() => el.remove(), 1300);
    },

    save() {
      this.state.floor = this.acorns.map((a) => [Math.round(a.x), Math.round(a.y)]);
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch (e) { /* private mode etc. */ }
      updateHud();
    },

    load() {
      try {
        const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (s) Object.assign(this.state, s);
      } catch (e) { /* ignore broken saves */ }
      if (Array.isArray(this.state.floor)) this.acorns = this.state.floor.map(([x, y]) => newAcorn(x, y));
      else spawnAcorns(5);
      if (!this.state.quest) newQuestDay();
    },

    sleep() {
      G.audio.play('sleep');
      this.questEvent('sleep');
      this.fade = { t: 0 };
      for (const p of this.players) if (p.seat) p.standUp();
    },

    // ---- quests
    questEvent(id) {
      const q = this.state.quest;
      if (id === 'pick') {
        q.picked++;
        if (!q.done.gather && q.picked >= q.target) completeQuest('gather');
      } else {
        // Steps count only in order, so the card and arrow always tell one clear story.
        const current = QUESTS.find((s) => !q.done[s.id]);
        if (current && current.id === id) completeQuest(id);
      }
      updateQuest();
    },
  });

  // ------------------------------------------------------------- icons/UI
  const bubbles = {};

  function iconImg(name, k = 1) {
    const ghost = name[0] === '~';
    const id = ghost ? name.slice(1) : name;
    const cv = A.icons[id];
    const img = document.createElement('img');
    img.className = 'icon';
    img.src = A.iconURL(id, ghost);
    img.style.width = `calc(var(--s) * ${cv.width * k}px)`;
    return img;
  }

  function fillItems(el, items, k = 1) {
    for (const it of items) {
      if (typeof it === 'number') {
        const n = document.createElement('span');
        n.className = 'num';
        n.textContent = it;
        el.appendChild(n);
      } else {
        el.appendChild(iconImg(it, typeof it === 'string' && it === 'arrow' ? k * 0.8 : k));
      }
    }
  }

  function setupStaticIcons() {
    document.querySelectorAll('img[data-icon]').forEach((img) => {
      const cv = A.icons[img.dataset.icon];
      img.src = A.iconURL(img.dataset.icon);
      img.style.width = `calc(var(--s) * ${cv.width * (+img.dataset.scale || 1)}px)`;
    });
    // big friendly chipmunk on the title screen
    const p = new G.Player(0, 'none', 0, 0);
    const [c, x] = G.makeCanvas(36, 34);
    p.drawPose(x, 'idle', 0, 18, 32, 1);
    const hero = $('titleHero');
    hero.appendChild(iconImg('acorn', 2.2));
    const img = document.createElement('img');
    img.className = 'icon';
    img.src = c.toDataURL();
    img.style.width = 'calc(var(--s) * 36px * 3)';
    hero.appendChild(img);
    hero.appendChild(iconImg('acorn', 2.2));
  }

  // ---------------------------------------------------------------- quests
  function newQuestDay() {
    const target = Math.min(5, game.acorns.length);
    game.state.quest = { picked: 0, target, done: {} };
    if (target === 0) game.state.quest.done.gather = true;
    updateQuest();
  }

  function currentQuest() {
    const q = game.state.quest;
    return q ? QUESTS.find((d) => !q.done[d.id]) : null;
  }

  function completeQuest(id) {
    game.state.quest.done[id] = true;
    game.state.stars++;
    G.audio.play('quest');
    const card = $('quest');
    card.classList.remove('done'); void card.offsetWidth; card.classList.add('done');
    bump('chipStars');
    game.save();
  }

  let questKey = '';
  function updateQuest() {
    const q = game.state.quest;
    const cur = currentQuest();
    const key = JSON.stringify([q, cur && cur.id, game.title]);
    if (key === questKey) return;
    questKey = key;
    const card = $('quest');
    card.style.display = game.title || !q ? 'none' : 'flex';
    if (!q) return;
    const now = $('questNow'), pips = $('questPips'), steps = $('questSteps');
    now.innerHTML = ''; pips.innerHTML = ''; steps.innerHTML = '';
    if (cur) fillItems(now, cur.icons, 1.3);
    else fillItems(now, ['star', 'heart', 'star'], 1.3);
    if (cur && cur.id === 'gather') { // one acorn picture per acorn still to find
      for (let i = 0; i < q.target; i++) pips.appendChild(iconImg(i < q.picked ? 'acorn' : '~acorn'));
    }
    for (const d of QUESTS) {
      const s = document.createElement('span');
      s.className = 'step' + (q.done[d.id] ? ' done' : '') + (cur === d ? ' now' : '');
      s.appendChild(iconImg(d.key));
      if (q.done[d.id]) { const t = iconImg('check', 0.7); t.classList.add('tick'); s.appendChild(t); }
      steps.appendChild(s);
    }
  }

  // Bouncing arrow over where the current quest happens.
  function drawQuestPointer() {
    const cur = currentQuest();
    if (!cur || game.frozen()) return;
    let x, y;
    if (cur.id === 'gather') {
      const ref = game.players[0];
      let best = null, bd = 1e9;
      for (const a of game.acorns) {
        if (a.fly) continue;
        const d = Math.hypot(a.x - ref.x, a.y - ref.y);
        if (d < bd) { bd = d; best = a; }
      }
      if (!best) return;
      x = best.x; y = best.y - 13;
    } else {
      if (cur.id === 'store' && !game.players.some((p) => p.pocket > 0)) return;
      [x, y] = G.room.byId(cur.at).pointer;
    }
    const bob = Math.round(Math.sin(game.t * 5) * 2);
    ctx.drawImage(A.icons.down, Math.round(x - A.icons.down.width / 2), Math.round(y - A.icons.down.height + bob));
  }

  // ---------------------------------------------------------------- acorns
  const WINDOW = { x: 250, y: 40 };
  function newAcorn(x, y) { return { x, y, phase: Math.random() * 6, pop: 0.3, fly: null }; }

  // fly = true: the acorns tumble in through the window one after another.
  function spawnAcorns(n, fly) {
    let placed = 0;
    for (let tries = 0; tries < 400 && placed < n && game.acorns.length < 12; tries++) {
      const x = G.rand(40, 344), y = G.rand(94, 198);
      const box = { x: x - 6, y: y - 5, w: 12, h: 7 };
      if (!G.room.isFree(box)) continue;
      if (game.acorns.some((a) => Math.hypot(a.x - x, a.y - y) < 18)) continue;
      if (game.players.some((p) => Math.hypot(p.x - x, p.y - y) < 20)) continue;
      const a = newAcorn(x, y);
      if (fly) a.fly = { t: -placed * 0.28, dur: 0.75 + Math.hypot(x - WINDOW.x, y - WINDOW.y) / 400 };
      game.acorns.push(a);
      placed++;
    }
  }

  function updateAcorns(dt) {
    for (const a of game.acorns) {
      if (a.fly) {
        a.fly.t += dt;
        if (a.fly.t >= a.fly.dur) {
          a.fly = null;
          a.pop = 0.15;
          G.audio.play('land');
          for (let k = 0; k < 4; k++) game.particle('dust', a.x + G.rand(-3, 3), a.y - 1, { vx: G.rand(-12, 12), vy: -G.rand(2, 8), life: 0.4 });
        }
      } else {
        a.pop = Math.max(0, a.pop - dt);
      }
    }
    for (const p of game.players) {
      if (p.seat || p.sleeping) continue;
      for (let i = game.acorns.length - 1; i >= 0; i--) {
        const a = game.acorns[i];
        if (a.fly) continue;
        if (Math.hypot(p.x - a.x, p.y - a.y) < 9) {
          game.acorns.splice(i, 1);
          p.pocket++;
          G.audio.play('pickup');
          for (let k = 0; k < 6; k++) game.particle('sparkle', a.x, a.y - 5, { vx: G.rand(-30, 30), vy: G.rand(-40, -10), life: 0.6 });
          game.questEvent('pick');
          game.save();
        }
      }
    }
  }

  function drawAcorn(a) {
    if (a.fly) {
      if (a.fly.t < 0) return;
      const k = a.fly.t / a.fly.dur;
      const fx = WINDOW.x + (a.x - WINDOW.x) * k;
      const fy = WINDOW.y + (a.y - WINDOW.y) * k - Math.sin(k * Math.PI) * 26;
      ctx.globalAlpha = k;
      ctx.fillStyle = 'rgba(40,20,5,0.3)';
      ctx.fillRect(Math.round(a.x) - 3, Math.round(a.y) - 1, 7, 2);
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(Math.round(fx), Math.round(fy) - 5);
      ctx.rotate(Math.round(k * 8) * (Math.PI / 2)); // tumbling, in crisp 90° steps
      ctx.drawImage(A.acorn, -3, -5);
      ctx.restore();
      return;
    }
    const bob = Math.round(Math.sin(game.t * 3 + a.phase) * 1);
    const x = Math.round(a.x), y = Math.round(a.y);
    ctx.fillStyle = 'rgba(40,20,5,0.3)';
    ctx.fillRect(x - 3, y - 1, 7, 2);
    const s = a.pop > 0 ? -Math.round(a.pop * 20) : 0;
    ctx.drawImage(A.acorn, x - 3, y - 10 + bob + s);
    if (((game.t * 1.3 + a.phase) % 3) < 0.25) { // occasional twinkle
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(x + 2, y - 10 + bob, 1, 1);
    }
  }

  // ------------------------------------------------------------- particles
  function updateParticles(dt) {
    for (const p of game.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'sparkle') p.vy += 90 * dt;
      if (p.type === 'steam') p.vx = Math.sin(p.age * 4 + p.y) * 4;
      if (p.type === 'zed') p.vx = Math.sin(p.age * 3) * 6;
      if (p.type === 'spark') p.vx += G.rand(-40, 40) * dt;
    }
    game.particles = game.particles.filter((p) => p.age < p.life);
  }

  function drawParticles(only) {
    for (const p of game.particles) {
      if (only && p.type !== only) continue;
      const k = 1 - p.age / p.life;
      const x = Math.round(p.x), y = Math.round(p.y);
      ctx.globalAlpha = Math.min(1, k * 1.5);
      if (p.type === 'sparkle') {
        ctx.fillStyle = '#fff3a0';
        ctx.fillRect(x, y, 1, 1);
        if (k > 0.5) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
      } else if (p.type === 'heart') {
        ctx.drawImage(A.heart, x - 3, y - 3);
      } else if (p.type === 'steam') {
        ctx.globalAlpha = k * 0.5;
        A.ellipse(ctx, x, y, 2 + (1 - k) * 2, 2 + (1 - k) * 2, '#f4eee6');
      } else if (p.type === 'zed') {
        ctx.drawImage(A.zed, x, y);
      } else if (p.type === 'dust') {
        ctx.globalAlpha = k * 0.55;
        const r = 1 + Math.round((1 - k) * 2);
        A.ellipse(ctx, x, y, r, r, '#ead2a4');
      } else if (p.type === 'spark') {
        ctx.fillStyle = k > 0.5 ? '#ffd23f' : '#ff7a1a';
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ------------------------------------------------------------------- HUD
  function bump(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }

  let hudKey = '', houseKey = '';
  function updateHud() {
    const s = game.state;
    const hk = [s.day, s.stash, s.muffins, s.stars].join();
    if (hk !== houseKey) {
      const prev = houseKey.split(',');
      if (prev[1] !== undefined && +prev[1] !== s.stash) bump('chipStash');
      if (prev[2] !== undefined && +prev[2] !== s.muffins) bump('chipMuffins');
      houseKey = hk;
      $('day').textContent = s.day;
      $('stash').textContent = s.stash;
      $('muffins').textContent = s.muffins;
      $('stars').textContent = s.stars;
    }
    const key = game.players.map((p) => p.pocket).join(',');
    if (key !== hudKey || $('players').children.length !== game.players.length) {
      hudKey = key;
      const box = $('players');
      box.innerHTML = '';
      for (const p of game.players) {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.style.borderColor = p.pal.ui;
        const face = document.createElement('img');
        face.className = 'icon face';
        face.src = p.face;
        const b = document.createElement('b');
        b.textContent = p.pocket;
        chip.append(face, iconImg('acorn'), b);
        box.appendChild(chip);
      }
    }
    // join hint: [+] and the buttons that are still free
    const hint = $('joinHint');
    const free = !game.title && game.players.length < MAX_PLAYERS;
    const taken = new Set(game.players.map((p) => p.device));
    const hintKey = free ? [...taken].join() + G.input.hasGamepad() + G.input.hasTouch() : '';
    if (hint._key !== hintKey) {
      hint._key = hintKey;
      hint.innerHTML = '';
      if (free) {
        hint.appendChild(iconImg('plus'));
        if (!taken.has('kb1') && !G.input.hasTouch()) hint.appendChild(iconImg('keyE'));
        if (!taken.has('kb2') && !G.input.hasTouch()) hint.appendChild(iconImg('keyEnter'));
        hint.appendChild(iconImg('padA'));
        if (G.input.hasTouch() && !taken.has('touch')) hint.appendChild(iconImg('tap'));
      }
    }
  }

  const promptEls = [];
  function updatePrompts() {
    game.players.forEach((p, i) => {
      let el = promptEls[i];
      if (!el) { el = promptEls[i] = document.createElement('div'); el.className = 'prompt'; $('prompts').appendChild(el); }
      if (p.target && !game.frozen() && !bubbles[p.target.id]) {
        const keyIcon = p.device === 'kb1' ? 'keyE' : p.device === 'kb2' ? 'keyEnter' : p.device === 'touch' ? 'tap' : 'padA';
        const icon = p.target.icon(p, game);
        const k = keyIcon + icon;
        if (el._k !== k) {
          el._k = k;
          el.innerHTML = '';
          const row = document.createElement('span');
          row.append(iconImg(keyIcon), iconImg(icon));
          el.appendChild(row);
        }
        el.style.left = p.x * game.scale + 'px';
        el.style.top = (p.y - 33 + (p.seat ? p.seat.seat.drawY : 0)) * game.scale + 'px';
        el.style.display = 'block';
      } else {
        el.style.display = 'none';
      }
    });
  }

  // ---------------------------------------------------------------- players
  function addPlayer(device) {
    const i = game.players.length;
    const spawns = [[176, 182], [196, 182], [156, 182], [216, 182]];
    const [x, y] = spawns[i];
    const p = new G.Player(i, device, x, y);
    game.players.push(p);
    for (let k = 0; k < 8; k++) game.particle('sparkle', x, y - 8, { vx: G.rand(-40, 40), vy: G.rand(-50, -10), life: 0.7 });
    G.audio.play('join');
    updateHud();
    return p;
  }

  // ------------------------------------------------------------------ sleep
  // Bedtime: dusk -> everyone tucked into bed -> night -> morning, acorns blow in.
  const DUSK = 1.0, WAKE = 3.6, DAWN = 1.0;
  function updateFade(dt) {
    const f = game.fade;
    if (!f) return;
    f.t += dt;
    if (!f.tucked && f.t > 0.8) {
      f.tucked = true;
      for (const p of game.players) p.sleeping = true;
    }
    if (!f.slept && f.t > 2.0) {
      f.slept = true;
      game.state.day += 1;
      game.save();
    }
    if (f.tucked && !f.woke && Math.random() < dt * 2.5) game.particle('zed', 312 + G.rand(-8, 14), 72, { vy: -12, life: 1.5 });
    if (!f.woke && f.t > WAKE) {
      f.woke = true;
      game.players.forEach((p, i) => {
        p.sleeping = false;
        p.x = 300 + i * 14; p.y = 128;
        p.facing = -1; p.dir = 'down';
        p.play('hop');
      });
    }
    if (!f.acorns && f.t > WAKE + DAWN * 0.8) {
      f.acorns = true;
      G.audio.play('morning');
      spawnAcorns(G.randInt(4, 6), true);
      newQuestDay();
      game.toast(['sun', game.state.day]);
      game.save();
    }
    if (f.acorns && !game.acorns.some((a) => a.fly)) game.fade = null;
  }

  function fadeAlpha() {
    const f = game.fade;
    if (!f) return 0;
    if (f.t < DUSK) return f.t / DUSK;
    if (f.t < WAKE) return 1;
    return Math.max(0, 1 - (f.t - WAKE) / DAWN);
  }

  // ------------------------------------------------------------------- loop
  function update(dt) {
    game.t += dt;
    G.input.update();
    game.blockAct = false;

    if (G.input.wasPressed('KeyM')) {
      G.audio.muted = !G.audio.muted;
      game.toast([G.audio.muted ? 'mute' : 'speaker'], 1.2);
    }

    const taken = new Set(game.players.map((p) => p.device));
    if (game.players.length < MAX_PLAYERS && !game.fade) {
      const dev = G.input.pollJoin(taken);
      if (dev) {
        if (game.title) { game.title = false; $('title').style.display = 'none'; }
        const p = addPlayer(dev);
        game.bubble('join' + p.index, p.x, p.y - 30, ['heart'], 1.5);
        game.blockAct = true;
        updateQuest();
      }
    }

    updateFade(dt);
    game.stashBounce = Math.max(0, game.stashBounce - dt);
    for (const p of game.players) p.update(dt, game);
    updateAcorns(dt);
    updateParticles(dt);
    if (Math.random() < dt * 1.5) game.particle('steam', 152 + G.rand(-3, 3), 60, { vy: -G.rand(6, 12), life: 1.6 });
    if (Math.random() < dt * 3) game.particle('spark', 152 + G.rand(-6, 6), 72, { vy: -G.rand(18, 34), life: G.rand(0.5, 0.9) });
    if (Math.random() < dt * 2.2) G.audio.play('crackle');
    updateHud();
    updatePrompts();
    G.input.endFrame();
  }

  function render() {
    ctx.drawImage(G.room.bg, 0, 0);
    const list = [];
    for (const o of G.room.objects) list.push({ y: o.sortY, draw: () => G.room.drawObject(ctx, o, game) });
    for (const a of game.acorns) list.push({ y: a.y, draw: () => drawAcorn(a) });
    for (const p of game.players) if (!p.sleeping) list.push({ y: p.y, draw: () => p.draw(ctx) });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.draw();
    G.room.drawSleepers(ctx, game.players.filter((p) => p.sleeping));
    // highlight what each player is about to use
    if (!game.frozen()) {
      const targets = new Set(game.players.map((p) => p.target).filter(Boolean));
      for (const o of targets) G.room.drawHighlight(ctx, o, game.t);
    }
    drawParticles();
    G.room.drawLighting(ctx, game.t);
    drawQuestPointer();
    const fa = fadeAlpha();
    if (fa > 0) {
      // a cosy night: dark blue, but the lanterns and fire keep glowing
      ctx.fillStyle = `rgba(14,16,44,${fa * 0.72})`;
      ctx.fillRect(0, 0, G.W, G.H);
      G.room.drawLights(ctx, game.t, fa * 0.7);
      drawParticles('zed');
    }
  }

  function resize() {
    const s = Math.max(1, Math.min(innerWidth / G.W, innerHeight / G.H));
    const scale = s >= 2 ? Math.floor(s) : s; // whole-number scaling keeps pixels crisp
    game.scale = scale;
    canvas.style.width = G.W * scale + 'px';
    canvas.style.height = G.H * scale + 'px';
    $('stage').style.width = G.W * scale + 'px';
    $('stage').style.height = G.H * scale + 'px';
    document.documentElement.style.setProperty('--s', scale);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  // Debug helpers from the browser console:
  //   G.game.step(2)  advance 2 seconds by hand     G.game.reset()  wipe the save
  game.step = (seconds = 1 / 60) => { for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60); render(); };
  game.reset = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); };

  G.room.build();
  addEventListener('resize', resize);
  resize();
  G.loadSheets().then(() => {
    game.load();
    setupStaticIcons();
    $('tapBtn').style.backgroundImage = `url(${A.iconURL('tap')})`;
    $('rotateHint').src = A.iconURL('phone');
    G.input.setupTouch();
    updateHud();
    updateQuest();
    requestAnimationFrame(frame);
  }, (e) => console.error('Could not load sprites', e));
})();
