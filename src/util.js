// Shared namespace + small helpers. Everything hangs off the global `G`
// so the game runs straight from index.html (no build step, no server needed).
window.G = window.G || {};

G.W = 384; // internal resolution (pixel-art canvas), scaled up to fit the window
G.H = 224;

G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
G.rand = (a, b) => a + Math.random() * (b - a);
G.randInt = (a, b) => Math.floor(G.rand(a, b + 1));

G.makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
};

// Deterministic random so textures look the same every load.
G.rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

G.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

G.distToRect = (px, py, r) => {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
};

G.DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
