// Input devices, built for couch co-op: every player is bound to one device.
// Devices: 'kb1' (WASD + E/Space), 'kb2' (arrows + Enter), 'gp0'..'gp3' (gamepads).
G.input = (() => {
  const keys = new Set();
  const pressed = new Set();
  const pads = {}; // id -> { x, y, act, actPrev }

  const KB = {
    kb1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], act: ['KeyE', 'Space'], label: 'E' },
    kb2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
           act: ['Enter', 'NumpadEnter', 'ShiftRight'], label: 'Enter' },
  };

  addEventListener('keydown', (e) => {
    G.audio.ensure();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  // ---- Touch screen ('touch' device): a floating thumb stick on the left half of the screen
  // and a big round paw button on the right. Shown on touch screens (or with ?touch in the URL).
  const touch = { on: false, x: 0, y: 0, act: false, tap: false, stickId: null, btnIds: new Set() };
  const STICK_R = 46; // css px the knob can travel

  function setupTouch() {
    const want = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
    if (want) enableTouch();
    // a first real touch also turns it on (e.g. touch laptops)
    addEventListener('touchstart', enableTouch, { once: true, passive: true });
  }

  function enableTouch() {
    if (touch.on) return;
    touch.on = true;
    document.body.classList.add('touch');
    const stickZone = document.getElementById('stickZone');
    const base = document.getElementById('stickBase');
    const knob = document.getElementById('stickKnob');
    const btn = document.getElementById('tapBtn');

    const moveKnob = (e) => {
      const r = base._origin;
      let dx = e.clientX - r.x, dy = e.clientY - r.y;
      const len = Math.hypot(dx, dy);
      if (len > STICK_R) { dx *= STICK_R / len; dy *= STICK_R / len; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const n = Math.hypot(dx, dy) / STICK_R;
      touch.x = n < 0.2 ? 0 : dx / STICK_R;
      touch.y = n < 0.2 ? 0 : dy / STICK_R;
    };
    const endStick = () => {
      touch.stickId = null;
      touch.x = touch.y = 0;
      knob.style.transform = '';
      base.classList.remove('live');
      base.style.left = base.style.top = ''; // back to its resting spot
    };
    stickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      wake();
      if (touch.stickId !== null) return;
      touch.stickId = e.pointerId;
      try { stickZone.setPointerCapture(e.pointerId); } catch (err) {}
      base._origin = { x: e.clientX, y: e.clientY };
      base.style.left = e.clientX + 'px';
      base.style.top = e.clientY + 'px';
      base.classList.add('live');
      moveKnob(e);
    });
    stickZone.addEventListener('pointermove', (e) => { if (e.pointerId === touch.stickId) moveKnob(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      stickZone.addEventListener(ev, (e) => { if (e.pointerId === touch.stickId) endStick(); });
    }

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      wake();
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      touch.btnIds.add(e.pointerId);
      touch.act = true;
      touch.tap = true; // latched until the game reads it, so a very quick tap is never lost
      btn.classList.add('down');
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      btn.addEventListener(ev, (e) => {
        touch.btnIds.delete(e.pointerId);
        if (!touch.btnIds.size) { touch.act = false; btn.classList.remove('down'); }
      });
    }
  }

  // First touch: start sound, and on phones go full screen in landscape (where the browser allows it).
  let woke = false;
  function wake() {
    G.audio.ensure();
    if (woke) return;
    woke = true;
    const el = document.documentElement;
    if (matchMedia('(pointer: coarse)').matches && el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen({ navigationUI: 'hide' })
        .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
        .catch(() => {});
    }
  }

  const any = (list) => list.some((k) => keys.has(k));
  const anyPressed = (list) => list.some((k) => pressed.has(k));

  function update() {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const gp = list[i];
      const id = 'gp' + i;
      const prev = pads[id];
      if (!gp || !gp.connected) { delete pads[id]; continue; }
      let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
      if (Math.hypot(x, y) < 0.25) { x = 0; y = 0; }
      const b = (n) => gp.buttons[n] && gp.buttons[n].pressed;
      if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
      const act = b(0);
      pads[id] = { x, y, act, actPrev: prev ? prev.act : act }; // no "press" on first sight
      if (act && !(prev && prev.act)) G.audio.ensure();
    }
  }

  function read(dev) {
    if (KB[dev]) {
      const k = KB[dev];
      return {
        x: (any(k.right) ? 1 : 0) - (any(k.left) ? 1 : 0),
        y: (any(k.down) ? 1 : 0) - (any(k.up) ? 1 : 0),
        act: anyPressed(k.act),
      };
    }
    if (dev === 'touch') return { x: touch.x, y: touch.y, act: touch.tap };
    const p = pads[dev];
    if (!p) return { x: 0, y: 0, act: false };
    return { x: p.x, y: p.y, act: p.act && !p.actPrev };
  }

  // Returns a device id whose interact button was just pressed and isn't taken yet.
  function pollJoin(taken) {
    for (const dev of [...Object.keys(KB), ...Object.keys(pads), ...(touch.on ? ['touch'] : [])]) {
      if (!taken.has(dev) && read(dev).act) return dev;
    }
    return null;
  }

  const label = (dev) => (KB[dev] ? KB[dev].label : 'A');
  const wasPressed = (code) => pressed.has(code);
  const hasGamepad = () => Object.keys(pads).length > 0;
  const hasTouch = () => touch.on;

  function endFrame() {
    pressed.clear();
    for (const id in pads) pads[id].actPrev = pads[id].act;
    touch.tap = false;
  }

  return { update, read, pollJoin, label, wasPressed, hasGamepad, hasTouch, setupTouch, endFrame };
})();
