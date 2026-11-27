// Golden Eagle Pizza — animated production line (Canvas 2D, all drawings original; no images, no emoji).
// PizzaScene.mount(canvas, opts) -> controller.  opts:
//   servers {id:n}, mode "idle" | "run", demand (pizzas/hr, run mode), caps (show capacity in labels),
//   bn (station id to tag as bottleneck), fresh {id:k} (last k units of a station are newly bought),
//   onTick(stats) (run mode, ~10x/s), onEnd(stats)
(function () {
  const S = () => CAP.STATIONS;
  const C = { red: "#e2452b", red2: "#c23520", yellow: "#ffc93c", green: "#3fa34d", ink: "#3a2414", cream: "#fff6e3", blush: "#ffe0cc",
    wall: "#ffe7a3", sky: "#bfe9ff", road: "#7d8a99", side: "#f6e7c6", stroke: "#efc07a" };
  const SHIRTS = ["#4aa3df", "#3fa34d", "#9b6bd6", "#ff8a3d", "#e2452b", "#1fb5a8"];
  const SKIN = ["#f5cba7", "#e0a878", "#c68642", "#8d5524", "#f1c27d"];
  const popAt = {};                       // "station:slot" -> time the slot first appeared (for the "new unit" pop)
  let cur = null;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p;
  const ease = (p) => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function circ(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); }

  // ---------- little drawings ----------
  function pizza(g, x, y, s, stage) {        // s = size (diameter-ish)
    const r = s / 2;
    if (stage <= 0) {                        // order ticket
      g.save(); g.translate(x, y); g.rotate(-0.12); g.fillStyle = "#fff"; g.strokeStyle = "#c9b48a"; g.lineWidth = 1;
      rr(g, -r * 0.7, -r * 0.85, r * 1.4, r * 1.7, 2); g.fill(); g.stroke();
      g.fillStyle = C.red; g.fillRect(-r * 0.5, -r * 0.6, r, r * 0.22); g.fillStyle = "#b9a37c";
      for (let k = 0; k < 3; k++) g.fillRect(-r * 0.5, -r * 0.15 + k * r * 0.32, r * (k === 2 ? 0.6 : 1), r * 0.12);
      g.restore(); return;
    }
    if (stage >= 4) {                        // boxed
      g.fillStyle = "#d9a066"; g.strokeStyle = "#9c6a35"; g.lineWidth = 1; rr(g, x - r, y - r * 0.8, s, s * 0.8, 2); g.fill(); g.stroke();
      g.fillStyle = "#c58c52"; g.fillRect(x - r, y - r * 0.8, s, r * 0.25); circ(g, x, y + r * 0.05, r * 0.28, C.red);
      return;
    }
    circ(g, x, y, r, stage === 1 ? "#f3dcaa" : stage === 2 ? "#f2cf8a" : "#d99a3c");
    if (stage === 1) { circ(g, x, y, r * 0.72, "#fbecc8"); return; }
    circ(g, x, y, r * 0.78, stage === 2 ? C.red : "#e8692f");
    circ(g, x - r * 0.25, y - r * 0.2, r * 0.25, stage === 2 ? "#fff3b8" : "#ffd45c");
    circ(g, x + r * 0.3, y + r * 0.15, r * 0.25, stage === 2 ? "#fff3b8" : "#ffd45c");
    [[0.3, -0.35], [-0.35, 0.3], [0.05, 0.45], [-0.1, -0.05]].forEach(([a, b]) => circ(g, x + a * r, y + b * r, r * 0.13, "#9e1f17"));
  }
  function person(g, x, y, s, o) {           // standing person, feet at y. o: {shirt, skin, hat, sad, sleepy, t, walk, flip}
    const bob = o.walk ? Math.abs(Math.sin(o.t * 9)) * s * 0.05 : Math.sin(o.t * 2.2) * s * 0.02;
    const by = y - bob;
    if (o.walk) { g.strokeStyle = C.ink; g.lineWidth = Math.max(1.5, s * 0.06); g.lineCap = "round";
      const sw = Math.sin(o.t * 9) * s * 0.12; g.beginPath(); g.moveTo(x - s * 0.06, by - s * 0.28); g.lineTo(x - s * 0.06 + sw, y);
      g.moveTo(x + s * 0.06, by - s * 0.28); g.lineTo(x + s * 0.06 - sw, y); g.stroke(); }
    else { g.fillStyle = C.ink; g.fillRect(x - s * 0.11, by - s * 0.3, s * 0.08, s * 0.3); g.fillRect(x + s * 0.03, by - s * 0.3, s * 0.08, s * 0.3); }
    g.fillStyle = o.shirt; rr(g, x - s * 0.17, by - s * 0.66, s * 0.34, s * 0.4, s * 0.1); g.fill();
    if (o.apron) { g.fillStyle = "#fff"; rr(g, x - s * 0.11, by - s * 0.52, s * 0.22, s * 0.26, s * 0.04); g.fill(); }
    const hy = by - s * 0.8; circ(g, x, hy, s * 0.15, o.skin);
    if (o.hat) { g.fillStyle = "#fff"; g.strokeStyle = "#d8cdb8"; g.lineWidth = 1; g.fillRect(x - s * 0.12, hy - s * 0.2, s * 0.24, s * 0.08);
      g.beginPath(); g.arc(x - s * 0.07, hy - s * 0.26, s * 0.08, 0, 7); g.arc(x + s * 0.07, hy - s * 0.26, s * 0.08, 0, 7); g.arc(x, hy - s * 0.3, s * 0.09, 0, 7); g.fill(); }
    else if (o.helmet) { g.fillStyle = o.helmet; g.beginPath(); g.arc(x, hy - s * 0.02, s * 0.165, Math.PI, 0); g.fill(); }
    g.fillStyle = C.ink; g.strokeStyle = C.ink; g.lineWidth = Math.max(1, s * 0.03);
    const ex = o.flip ? -1 : 1;
    if (o.sleepy) { g.beginPath(); g.moveTo(x - s * 0.08, hy); g.lineTo(x - s * 0.02, hy); g.moveTo(x + s * 0.03, hy); g.lineTo(x + s * 0.09, hy); g.stroke(); }
    else { circ(g, x - s * 0.05 + ex * s * 0.02, hy - s * 0.01, Math.max(1, s * 0.022), C.ink); circ(g, x + s * 0.05 + ex * s * 0.02, hy - s * 0.01, Math.max(1, s * 0.022), C.ink); }
    g.beginPath(); if (o.sad) g.arc(x, hy + s * 0.09, s * 0.05, Math.PI * 1.15, Math.PI * 1.85); else g.arc(x, hy + s * 0.03, s * 0.05, 0.2, Math.PI - 0.2); g.stroke();
  }
  function zzz(g, x, y, s, t) {
    g.fillStyle = "#5b6bb5"; g.font = `700 ${Math.max(9, s * 0.2)}px Inter, sans-serif`; g.textAlign = "left";
    for (let k = 0; k < 2; k++) { const p = (t * 0.5 + k * 0.5) % 1; g.globalAlpha = 1 - p; g.fillText("z", x + p * s * 0.2 + k * 3, y - p * s * 0.3); }
    g.globalAlpha = 1;
  }
  function oven(g, cx, cy, s, busy, t) {
    const w = s * 0.86, h = s * 0.66, x = cx - w / 2, y = cy - h / 2 + s * 0.08;
    g.fillStyle = "#b94a2c"; rr(g, x, y, w, h, s * 0.12); g.fill();
    g.strokeStyle = "#e9875f"; g.lineWidth = 1; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x + 3, y + h * k / 3); g.lineTo(x + w - 3, y + h * k / 3); g.stroke(); }
    g.fillStyle = "#8e3b24"; g.fillRect(cx - s * 0.07, y - s * 0.16, s * 0.14, s * 0.17);
    const fl = busy ? 0.75 + 0.25 * Math.sin(t * 13) : 0;
    g.fillStyle = busy ? `rgba(255,${150 + 60 * fl | 0},40,1)` : "#3b2a22"; g.beginPath(); g.ellipse(cx, y + h * 0.58, w * 0.34, h * 0.3, 0, Math.PI, 0); g.lineTo(cx + w * 0.34, y + h * 0.82); g.lineTo(cx - w * 0.34, y + h * 0.82); g.closePath(); g.fill();
    if (busy) for (let k = 0; k < 2; k++) { const p = (t * 0.6 + k * 0.5) % 1; g.globalAlpha = 0.6 * (1 - p); circ(g, cx + Math.sin(p * 6 + k) * 3, y - s * 0.18 - p * s * 0.3, s * 0.06 + p * s * 0.05, "#fff"); }
    g.globalAlpha = 1;
  }
  function scooter(g, x, y, s, shirt, skin, dir, t, rider) {   // y = ground
    g.save(); g.translate(x, y); g.scale(dir, 1);
    if (rider) person(g, -s * 0.1, -s * 0.22, s * 0.78, { shirt, skin, helmet: C.yellow, t });
    circ(g, -s * 0.28, -s * 0.1, s * 0.1, "#333"); circ(g, s * 0.3, -s * 0.1, s * 0.1, "#333");
    circ(g, -s * 0.28, -s * 0.1, s * 0.04, "#bbb"); circ(g, s * 0.3, -s * 0.1, s * 0.04, "#bbb");
    g.fillStyle = C.red; rr(g, -s * 0.4, -s * 0.3, s * 0.5, s * 0.15, s * 0.07); g.fill();
    g.beginPath(); g.moveTo(s * 0.06, -s * 0.16); g.lineTo(s * 0.34, -s * 0.16); g.lineTo(s * 0.26, -s * 0.52); g.lineTo(s * 0.16, -s * 0.52); g.closePath(); g.fill();
    g.fillStyle = "#555"; g.fillRect(s * 0.12, -s * 0.58, s * 0.2, s * 0.05);
    g.fillStyle = C.yellow; rr(g, -s * 0.56, -s * 0.58, s * 0.24, s * 0.24, 3); g.fill(); circ(g, -s * 0.44, -s * 0.46, s * 0.05, C.red);
    g.restore();
  }
  function ring(g, x, y, r, p, col) {
    g.lineWidth = Math.max(2, r * 0.35); g.strokeStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke();
  }

  // ---------- layout ----------
  function layout(W, sv) {
    const wide = W >= 620, L = { W, wide, cells: [] }, n = S().length;
    if (wide) {
      L.top = 46; L.kb = 250; L.H = 340; L.street = { y: 256, side: 22 };
      L.door = { x: 36, y: L.kb - 6 }; L.walkY = 274; L.lane = [298, 324];
      const x0 = 74, cw = (W - x0 - 8) / n;
      for (let i = 0; i < n; i++) L.cells.push({ x: x0 + i * cw + 3, y: L.top + 6, w: cw - 6, h: L.kb - L.top - 12, hh: 42 });
    } else {
      L.top = 50; const ch = 104; L.kb = L.top + 4 + n * ch; L.H = L.kb + 82; L.street = { y: L.kb + 4, side: 0 };
      L.door = { x: 34, y: 46 }; L.walkY = 40; L.lane = [L.kb + 30, L.kb + 62];
      for (let i = 0; i < n; i++) L.cells.push({ x: 6, y: L.top + 4 + i * ch, w: W - 12, h: ch - 8, hh: 34 });
    }
    L.cells.forEach((c, i) => {
      const s = S()[i], qa = { x: c.x + 6, y: c.y + c.hh, w: (c.w - 12) * 0.36, h: c.h - c.hh - 6 };
      const sa = { x: qa.x + qa.w + 6, y: qa.y, w: c.w - 18 - qa.w, h: qa.h };
      c.qa = qa; c.sa = sa;
      const qs = wide ? 18 : 16; c.qs = qs; c.qc = Math.max(1, Math.floor(qa.w / (qs + 2))); c.qr = Math.max(1, Math.floor(qa.h / (qs + 2)));
      const k = sv[s.id]; let best = { size: 0 };
      for (let cols = 1; cols <= k; cols++) { const rows = Math.ceil(k / cols), size = Math.min(sa.w / cols, sa.h / rows); if (size > best.size) best = { size, cols, rows }; }
      const size = Math.min(best.size, wide ? 72 : 58); c.slot = size;
      const gx = sa.x + (sa.w - best.cols * size) / 2, gy = sa.y + (sa.h - best.rows * size) / 2;
      c.slots = Array.from({ length: k }, (_, j) => ({ x: gx + (j % best.cols + 0.5) * size, y: gy + (Math.floor(j / best.cols) + 0.5) * size }));
    });
    L.exit = { x: L.cells[n - 1].x + L.cells[n - 1].w / 2 };
    return L;
  }
  function qpos(c, k) {
    const col = c.qc - 1 - Math.floor(k / c.qr) % c.qc, row = c.qr - 1 - (k % c.qr);
    return { x: c.qa.x + (col + 0.5) * (c.qa.w / c.qc), y: c.qa.y + (row + 0.5) * (c.qa.h / c.qr) };
  }

  // ---------- background (cached) ----------
  function drawBg(g, L) {
    const W = L.W, H = L.H;
    g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
    const sz = 22; for (let y = L.top; y < L.kb; y += sz) for (let x = 0; x < W; x += sz) if (((x / sz) + (y - L.top) / sz) % 2 === 0) { g.fillStyle = C.blush; g.fillRect(x, y, sz, sz); }
    if (L.wide) {
      g.fillStyle = C.wall; g.fillRect(0, 0, W, L.top); g.fillStyle = "#ffd77a"; for (let x = 0; x < W; x += 16) g.fillRect(x, L.top - 6, 8, 6);
      [[W * 0.1, 0], [W * 0.82, 1]].forEach(([wx]) => { g.fillStyle = "#fff"; rr(g, wx, 6, 74, 30, 6); g.fill(); g.fillStyle = C.sky; rr(g, wx + 3, 9, 68, 24, 4); g.fill();
        circ(g, wx + 52, 18, 6, C.yellow); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(wx + 22, 24, 12, 5, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(wx + 36, 9, 2, 24); });
      sign(g, W / 2, 23, 15);
      g.fillStyle = "#ffeec4"; g.fillRect(0, L.top, 70, L.kb - L.top); g.strokeStyle = C.stroke; g.lineWidth = 2; g.beginPath(); g.moveTo(70, L.top); g.lineTo(70, L.kb); g.stroke();
      g.fillStyle = C.ink; g.font = "700 11px Inter, sans-serif"; g.textAlign = "center"; g.fillText("ORDERS", 36, L.top + 20); g.fillText("IN", 36, L.top + 34);
      g.fillStyle = "#a8642f"; rr(g, 14, L.kb - 72, 44, 68, 5); g.fill(); g.fillStyle = C.sky; rr(g, 21, L.kb - 64, 30, 22, 3); g.fill(); circ(g, 51, L.kb - 36, 2.5, C.yellow);
      // street
      const y0 = L.street.y; g.fillStyle = C.side; g.fillRect(0, y0, W, 28); g.fillStyle = "#e0cfa6"; for (let x = 0; x < W; x += 30) g.fillRect(x, y0, 1.5, 28);
      g.fillStyle = "#d9c79d"; g.fillRect(0, y0 + 26, W, 4);
      g.fillStyle = C.road; g.fillRect(0, y0 + 30, W, H - y0 - 30); g.fillStyle = "#ffe066"; for (let x = 0; x < W; x += 34) g.fillRect(x, (L.lane[0] + L.lane[1]) / 2 - 8, 18, 3);
    } else {
      g.fillStyle = C.sky; g.fillRect(0, 0, W, 14); circ(g, W - 24, 8, 10, C.yellow);
      g.fillStyle = C.side; g.fillRect(0, 14, W, L.top - 14); g.fillStyle = "#e0cfa6"; for (let x = 0; x < W; x += 30) g.fillRect(x, 14, 1.5, L.top - 14);
      g.fillStyle = "#a8642f"; rr(g, 20, 4, 28, 42, 4); g.fill(); g.fillStyle = C.sky; rr(g, 25, 9, 18, 14, 2); g.fill();
      sign(g, W * 0.62, 26, 13);
      const y0 = L.street.y; g.fillStyle = "#d9c79d"; g.fillRect(0, y0, W, 6); g.fillStyle = C.road; g.fillRect(0, y0 + 6, W, H - y0 - 6);
      g.fillStyle = "#ffe066"; for (let x = 0; x < W; x += 34) g.fillRect(x, (L.lane[0] + L.lane[1]) / 2 - 10, 18, 3);
    }
  }
  function sign(g, x, y, fs) {
    g.font = `800 ${fs}px Fredoka, "Baloo 2", Inter, sans-serif`; const t = "GOLDEN EAGLE PIZZA", w = g.measureText(t).width + 26;
    g.fillStyle = C.red; rr(g, x - w / 2, y - fs * 0.95, w, fs * 1.9, fs * 0.9); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; rr(g, x - w / 2 + 3, y - fs * 0.95 + 3, w - 6, fs * 1.9 - 6, fs * 0.7); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, y + 1); g.textBaseline = "alphabetic";
  }

  // ---------- scene ----------
  function Scene(cv, o) {
    this.cv = cv; this.o = o; this.g = cv.getContext("2d"); this.speed = o.speed || 1; this.alive = true; this.walkers = []; this.nextPass = 1.5;
    this.resize(); this.onR = () => this.resize(); addEventListener("resize", this.onR);
    if (o.mode === "run") this.initSim();
    this.last = performance.now(); this.lastTick = 0;
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  const P = Scene.prototype;
  P.resize = function () {
    const W = Math.max(300, this.cv.parentElement.clientWidth), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.L = layout(W, this.o.servers);
    this.cv.width = W * dpr; this.cv.height = this.L.H * dpr; this.cv.style.height = this.L.H + "px"; this.dpr = dpr;
    this.bg = document.createElement("canvas"); this.bg.width = this.cv.width; this.bg.height = this.cv.height;
    const b = this.bg.getContext("2d"); b.scale(dpr, dpr); drawBg(b, this.L);
  };
  P.stop = function () { this.alive = false; cancelAnimationFrame(this.raf); removeEventListener("resize", this.onR); };
  P.setSpeed = function (k) { this.speed = k; };
  P.skip = function () { if (this.sim && !this.sim.done) { this.advance(60); this.finish(); } };
  P.replay = function () { if (this.o.mode === "run") { this.initSim(); } };

  // --- discrete-event-ish simulation of one hour (after a hidden one-hour warm-up so the line is in steady state)
  P.initSim = function () {
    const sv = this.o.servers;
    this.st = S().map((s) => ({ q: [], srv: Array.from({ length: sv[s.id] }, () => null), busy: 0 }));
    this.transit = []; this.walkers = []; this.t = -60; this.nextArr = -60 + 0.5; this.ia = 60 / this.o.demand; this.K = 8;
    this.stats = { delivered: 0, lost: 0, orders: 0, wip: 0, t: 0 };
    this.sim = { done: false };
    // if demand exceeds capacity, start the warm-up with a full pile at the bottleneck so the shown hour is in steady state
    const a = CAP.analyse(sv), b = S().findIndex((x) => x.id === a.bottleneck);
    if (this.o.demand > a.C + 1e-9) for (let k = 0; k < this.K; k++) st0(this.st[b].q, b);
    this.advance(0);
    this.stats = { delivered: 0, lost: 0, orders: 0, wip: 0, t: 0 }; this.st.forEach((s) => s.busy = 0);
    this.walkers = this.walkers.filter((w) => w.t0 > -3);
  };
  function st0(q, b) { q.push({ stage: b, to: b, from: null }); }
  P.advance = function (tEnd) {
    const st = this.st, n = st.length, Sx = S(), dt = 0.05;
    while (this.t < tEnd - 1e-9) {
      const t = this.t = Math.min(tEnd, this.t + dt);
      for (let k = this.transit.length - 1; k >= 0; k--) { const it = this.transit[k]; if (t >= it.t1) { this.transit.splice(k, 1); st[it.to].q.push(it); } }
      for (let i = n - 1; i >= 0; i--) st[i].srv.forEach((sl, j) => {
        if (sl && t >= sl.end - 1e-9) { st[i].srv[j] = null; const it = sl.it; it.stage = i + 1;
          if (i < n - 1) { it.from = { i, j }; it.to = i + 1; it.t0 = t; it.t1 = t + 0.6; this.transit.push(it); } }
      });
      while (t >= this.nextArr) {
        const at = this.nextArr; this.nextArr += this.ia; this.stats.orders++;
        const backlog = this.transit.length + st.reduce((a, s) => a + s.q.length, 0);
        const w = { t0: at, sad: backlog >= this.K, shirt: SHIRTS[this.stats.orders % 6], skin: SKIN[(this.stats.orders * 3) % 5] };
        this.walkers.push(w);
        if (w.sad) this.stats.lost++;
        else this.transit.push({ stage: 0, to: 0, from: null, t0: at + 2.5, t1: at + 3.2 });
      }
      for (let i = 0; i < n; i++) { const s = st[i]; for (let j = 0; j < s.srv.length && s.q.length; j++) if (!s.srv[j]) {
        s.srv[j] = { it: s.q.shift(), start: t, end: t + Sx[i].min, who: j }; if (i === n - 1) this.stats.delivered++; } }
      st.forEach((s) => s.busy += s.srv.filter(Boolean).length * dt);
    }
    this.walkers = this.walkers.filter((w) => this.t - w.t0 < 12);
    this.stats.t = Math.max(0, this.t);
    this.stats.wip = this.transit.filter((it) => this.t >= it.t0).length + st.reduce((a, s) => a + s.q.length + s.srv.filter(Boolean).length, 0);
    this.stats.util = st.map((s, i) => s.busy / Math.max(1e-9, this.t > 0 ? this.t : 1) / s.srv.length);
  };
  P.finish = function () { if (this.sim.done) return; this.sim.done = true; if (this.o.onTick) this.o.onTick(this.stats); if (this.o.onEnd) this.o.onEnd(this.stats); };

  P.frame = function (now) {
    if (!this.alive) return;
    if (!this.cv.isConnected) return this.stop();
    const dtr = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.rt = now / 1000;
    if (this.o.mode === "run" && !this.sim.done) {
      this.advance(Math.min(60, this.t + dtr * 4 * this.speed));       // 1x: one hour in 15 s
      if (now - this.lastTick > 90 && this.o.onTick) { this.lastTick = now; this.o.onTick(this.stats); }
      if (this.t >= 60) this.finish();
    } else if (this.o.mode !== "run") {
      this.nextPass -= dtr; if (this.nextPass < 0) { this.nextPass = 3 + Math.random() * 3; this.walkers.push({ rt0: this.rt, pass: true, shirt: SHIRTS[(Math.random() * 6) | 0], skin: SKIN[(Math.random() * 5) | 0] }); }
      this.walkers = this.walkers.filter((w) => this.rt - w.rt0 < 9);
    }
    this.draw();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  };

  P.draw = function () {
    const g = this.g, L = this.L, o = this.o, rt = this.rt, run = o.mode === "run", Sx = S(), t = this.t || 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.bg, 0, 0); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // cells
    L.cells.forEach((c, i) => {
      const s = Sx[i], k = o.servers[s.id], isBn = o.bn === s.id;
      g.fillStyle = "rgba(255,255,255,.86)"; rr(g, c.x, c.y, c.w, c.h, 12); g.fill();
      g.lineWidth = isBn ? 3 : 2; g.strokeStyle = isBn ? C.red2 : C.stroke; if (isBn) g.setLineDash([7, 4]); g.stroke(); g.setLineDash([]);
      g.textAlign = "left"; g.fillStyle = C.ink;
      circ(g, c.x + 15, c.y + 15, 9, isBn ? C.red2 : "#2f8a3e"); g.fillStyle = "#fff"; g.font = "700 11px Inter, sans-serif"; g.textAlign = "center"; g.fillText(i + 1, c.x + 15, c.y + 19);
      g.textAlign = "left"; g.fillStyle = C.ink; g.font = "700 13px Inter, sans-serif"; g.fillText(s.name, c.x + 29, c.y + 19);
      g.font = "500 11px Inter, sans-serif"; g.fillStyle = "#6b5440";
      const info = `${s.min} min · ${k} ${s.unit}${k > 1 ? "s" : ""}${o.caps ? ` · ${+(60 / s.min * k).toFixed(1)}/hr` : ""}`;
      if (L.wide) g.fillText(info, c.x + 10, c.y + 35); else g.fillText(info, c.x + 29 + g.measureText(s.name).width * 1.2 + 8, c.y + 19);
      if (isBn) { g.font = "800 10px Inter, sans-serif"; const tw = g.measureText("BOTTLENECK").width + 12, bx = c.x + c.w - tw - 6, by = L.wide ? c.y - 9 : c.y + 6;
        g.fillStyle = C.red2; rr(g, bx, by, tw, 16, 8); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText("BOTTLENECK", bx + tw / 2, by + 11.5); g.textAlign = "left"; }
      // queue area
      g.strokeStyle = "rgba(160,120,70,.35)"; g.setLineDash([3, 3]); g.lineWidth = 1; rr(g, c.qa.x, c.qa.y, c.qa.w, c.qa.h, 6); g.stroke(); g.setLineDash([]);
      if (!run) { g.fillStyle = "rgba(107,84,64,.55)"; g.font = "500 10px Inter, sans-serif"; g.textAlign = "center"; g.fillText("waiting", c.qa.x + c.qa.w / 2, c.qa.y + c.qa.h / 2 + 3); }
    });
    // queues
    if (run) L.cells.forEach((c, i) => {
      const q = this.st[i].q, cap = c.qc * c.qr, shown = Math.min(q.length, cap);
      for (let k = 0; k < shown; k++) { const p = qpos(c, k); pizza(g, p.x, p.y, c.qs, q[k].stage); }
      if (q.length > cap) { g.fillStyle = C.red2; rr(g, c.qa.x + 2, c.qa.y + 2, 30, 16, 8); g.fill(); g.fillStyle = "#fff"; g.font = "700 10px Inter"; g.textAlign = "center"; g.fillText("+" + (q.length - cap), c.qa.x + 17, c.qa.y + 13.5); }
      if (q.length >= 4) { g.font = "800 10px Inter, sans-serif"; const tx = `${q.length} waiting!`, tw = g.measureText(tx).width + 10, bx = c.qa.x + c.qa.w - tw - 2;
        g.fillStyle = C.red2; rr(g, bx, c.qa.y + 2, tw, 15, 7); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(tx, bx + tw / 2, c.qa.y + 13); }
    });
    // servers
    L.cells.forEach((c, i) => {
      const s = Sx[i], sz = c.slot, fresh = (o.fresh && o.fresh[s.id]) || 0, k = o.servers[s.id];
      c.slots.forEach((p, j) => {
        const sl = run ? this.st[i].srv[j] : null, busy = !!sl, prog = busy ? clamp((t - sl.start) / s.min, 0, 1) : 0;
        const isNew = j >= k - fresh, key = s.id + ":" + j;
        let sc = 1; if (isNew) { if (popAt[key] == null) popAt[key] = rt; const a = rt - popAt[key]; sc = a < 0.5 ? ease(a / 0.5) * 1.15 : 1 + 0.15 * Math.max(0, 1 - (a - 0.5) * 4); }
        g.save(); g.translate(p.x, p.y); g.scale(sc, sc); g.translate(-p.x, -p.y);
        if (isNew) { g.fillStyle = "rgba(255,201,60,.35)"; circ(g, p.x, p.y, sz * 0.48, "rgba(255,214,90,.45)"); }
        const sh = SHIRTS[(i * 2 + j) % 6], sk = SKIN[(i + j * 2) % 5];
        if (s.id === "oven") {
          oven(g, p.x, p.y, sz * 0.95, busy, rt + j);
          if (busy) { pizza(g, p.x, p.y + sz * 0.17, sz * 0.26, prog < 0.6 ? 2 : 3); ring(g, p.x + sz * 0.36, p.y - sz * 0.3, sz * 0.09, prog, C.green); }
          else if (run) { g.fillStyle = "#6b5440"; g.font = "600 9px Inter"; g.textAlign = "center"; g.fillText("empty", p.x, p.y + sz * 0.47); }
        } else if (s.id === "deliv") {
          g.strokeStyle = "rgba(90,90,90,.45)"; g.lineWidth = 1.5; g.setLineDash([4, 3]); rr(g, p.x - sz * 0.42, p.y - sz * 0.42, sz * 0.84, sz * 0.84, 6); g.stroke(); g.setLineDash([]);
          if (busy) { g.fillStyle = "#6b5440"; g.font = `700 ${Math.max(9, sz * 0.18)}px Inter`; g.textAlign = "center"; g.fillText("OUT", p.x, p.y + 2); ring(g, p.x, p.y - sz * 0.02, sz * 0.3, prog, C.green); }
          else { scooter(g, p.x + sz * 0.04, p.y + sz * 0.38, sz * 0.7, sh, sk, 1, rt + j, true); if (run) zzz(g, p.x + sz * 0.18, p.y - sz * 0.25, sz, rt + j); }
        } else {
          person(g, p.x, p.y + sz * 0.2, sz * 0.78, { shirt: sh, skin: sk, hat: true, apron: true, t: rt + j * 0.7, sleepy: run && !busy });
          g.fillStyle = "#c98b4f"; rr(g, p.x - sz * 0.42, p.y + sz * 0.14, sz * 0.84, sz * 0.13, 3); g.fill();
          if (busy) { const wig = Math.sin(rt * 14) * sz * 0.03; pizza(g, p.x + wig, p.y + sz * 0.12, sz * 0.3, prog < 0.5 ? i : i + 1); ring(g, p.x + sz * 0.34, p.y - sz * 0.32, sz * 0.09, prog, C.green); }
          else if (run) zzz(g, p.x + sz * 0.12, p.y - sz * 0.42, sz, rt + j);
        }
        if (isNew) { g.fillStyle = C.yellow; g.strokeStyle = C.ink; g.lineWidth = 1; rr(g, p.x - sz * 0.45, p.y - sz * 0.48, 28, 13, 6); g.fill(); g.stroke();
          g.fillStyle = C.ink; g.font = "800 8.5px Inter"; g.textAlign = "center"; g.fillText("NEW", p.x - sz * 0.45 + 14, p.y - sz * 0.48 + 9.5); }
        g.restore();
      });
    });
    // items moving between steps
    if (run) this.transit.forEach((it) => {
      if (t < it.t0) return;
      const to = L.cells[it.to], q = this.st[it.to].q, target = qpos(to, Math.min(q.length, to.qc * to.qr - 1));
      const from = it.from ? L.cells[it.from.i].slots[it.from.j] : { x: L.door.x, y: L.door.y };
      const p = ease(clamp((t - it.t0) / (it.t1 - it.t0), 0, 1)), hop = Math.sin(p * Math.PI) * 14;
      pizza(g, lerp(from.x, target.x, p), lerp(from.y, target.y, p) - hop, to.qs, it.stage);
    });
    // street: scooters out on delivery
    if (run) { const di = Sx.length - 1, dmin = Sx[di].min, W = L.W;
      this.st[di].srv.forEach((sl, j) => { if (!sl) return; const p = (t - sl.start) / dmin, sh = SHIRTS[(di * 2 + j) % 6], sk = SKIN[(di + j * 2) % 5], sz = L.wide ? 44 : 36;
        if (p < 0.45) scooter(g, lerp(L.exit.x, W + 50, ease(p / 0.45)), L.lane[0] + 2, sz, sh, sk, 1, rt + j, true);
        else if (p > 0.6) scooter(g, lerp(W + 50, L.exit.x, ease((p - 0.6) / 0.4)), L.lane[1] + 2, sz, sh, sk, -1, rt + j, true); });
    }
    // customers walking in (or walking away when the shop is too backed up)
    const ps = L.wide ? 30 : 26;
    this.walkers.forEach((w) => {
      if (w.pass) { const a = (rt - w.rt0) / 8; person(g, lerp(-20, L.W + 20, a), L.walkY + 6, ps, { shirt: w.shirt, skin: w.skin, walk: true, t: rt * 0.8 }); return; }
      const a = t - w.t0; if (a < 0) return;
      const x0 = -20, x1 = L.door.x + (L.wide ? 6 : 26);
      if (!w.sad) { if (a > 2.5) return; person(g, lerp(x0, x1, a / 2.5), L.walkY + 6, ps, { shirt: w.shirt, skin: w.skin, walk: true, t: a * 0.8 }); return; }
      let x, walk = true, flip = false;
      if (a < 2.5) x = lerp(x0, x1, a / 2.5); else if (a < 4.5) { x = x1; walk = false; } else if (a < 10) { x = lerp(x1, x0 - 10, (a - 4.5) / 5.5); flip = true; } else return;
      person(g, x, L.walkY + 6, ps, { shirt: w.shirt, skin: w.skin, walk, t: a * 0.8, sad: a > 2.5, flip });
      if (a > 2.5) { const bx = x + 8, by = L.walkY - ps * 0.95; g.fillStyle = "#fff"; g.strokeStyle = C.red2; g.lineWidth = 1.5; rr(g, bx, by - 13, 70, 17, 8); g.fill(); g.stroke();
        g.fillStyle = C.red2; g.font = "700 10px Inter"; g.textAlign = "left"; g.fillText("✕ lost sale", bx + 6, by - 1); }
    });
  };

  window.PizzaScene = { mount(cv, o) { if (cur) cur.stop(); cur = new Scene(cv, o); return cur; }, stop() { if (cur) cur.stop(); cur = null; }, resetPops() { for (const k in popAt) delete popAt[k]; }, pizza, person };
})();
