// Line Balancing Puzzle — "watch your line run" animation (Canvas 2D, original drawings only).
// ScooterLine.mount(canvas, {stations:[{no, tasks:[ids], load}], ct, cycles, onTick(info), onEnd()}) -> controller
(function () {
  const C = { sky: "#dff3ff", wall: "#eaf7ff", floor: "#d9f5ea", belt: "#5d7184", belt2: "#7f93a6", ink: "#1d3346", mint: "#2fbf8f", blue: "#2f9be0", red: "#d94a3a", sun: "#ffcf3f", orange: "#ff8a3d" };
  const PAL = ["#2f9be0", "#2fbf8f", "#ff8a3d", "#9b6bd6", "#f25f8b", "#14a3a3", "#e2b100", "#5b7be0", "#7cbf3f", "#d9703a"];
  const SKIN = ["#f5cba7", "#c68642", "#e0a878", "#8d5524", "#f1c27d"];
  let cur = null;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p, ease = (p) => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function circ(g, x, y, r, f) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); }

  // a scooter drawn part by part: done = Set of task ids finished
  function scooter(g, x, y, s, done) {
    const has = (id) => done.has(id); g.lineCap = "round"; g.lineJoin = "round";
    if (has("A")) { g.strokeStyle = "#8796a5"; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x - s * 0.44, y - s * 0.12); g.lineTo(x + s * 0.3, y - s * 0.12); g.stroke(); }
    if (has("D")) { g.fillStyle = C.mint; rr(g, x - s * 0.3, y - s * 0.12, s * 0.42, s * 0.08, 3); g.fill(); g.fillStyle = "#fff"; g.fillRect(x - s * 0.12, y - s * 0.105, s * 0.06, s * 0.05); }
    if (has("B")) { g.fillStyle = C.blue; rr(g, x - s * 0.42, y - s * 0.2, s * 0.7, s * 0.08, s * 0.04); g.fill(); }
    if (has("C")) { g.strokeStyle = "#4a5a6a"; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x + s * 0.38, y - s * 0.06); g.lineTo(x + s * 0.3, y - s * 0.5); g.stroke(); }
    if (has("H")) { g.strokeStyle = "#4a5a6a"; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x + s * 0.3, y - s * 0.5); g.lineTo(x + s * 0.25, y - s * 0.86); g.stroke();
      g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(x + s * 0.13, y - s * 0.88); g.lineTo(x + s * 0.37, y - s * 0.86); g.stroke(); g.strokeStyle = C.ink; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(x + s * 0.13, y - s * 0.88); g.lineTo(x + s * 0.17, y - s * 0.88); g.stroke(); }
    if (has("F")) { g.strokeStyle = C.orange; g.lineWidth = s * 0.025; g.beginPath(); g.moveTo(x + s * 0.27, y - s * 0.78); g.quadraticCurveTo(x + s * 0.2, y - s * 0.45, x + s * 0.32, y - s * 0.22); g.stroke(); }
    if (has("E")) { circ(g, x + s * 0.38, y - s * 0.06, s * 0.11, C.ink); circ(g, x + s * 0.38, y - s * 0.06, s * 0.045, "#cfd8e0"); }
    if (has("G")) { circ(g, x - s * 0.4, y - s * 0.06, s * 0.11, C.ink); circ(g, x - s * 0.4, y - s * 0.06, s * 0.06, C.orange); circ(g, x - s * 0.4, y - s * 0.06, s * 0.025, "#fff"); }
    if (has("I")) { g.fillStyle = "rgba(255,214,60,.45)"; g.beginPath(); g.moveTo(x + s * 0.33, y - s * 0.62); g.lineTo(x + s * 0.62, y - s * 0.7); g.lineTo(x + s * 0.62, y - s * 0.5); g.closePath(); g.fill(); circ(g, x + s * 0.32, y - s * 0.62, s * 0.04, C.sun); }
    if (has("J")) { circ(g, x - s * 0.2, y - s * 0.5, s * 0.12, C.mint); g.strokeStyle = "#fff"; g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(x - s * 0.26, y - s * 0.5); g.lineTo(x - s * 0.21, y - s * 0.45); g.lineTo(x - s * 0.13, y - s * 0.56); g.stroke(); }
  }
  function worker(g, x, y, s, o) {           // feet at y
    const tap = o.idle ? Math.max(0, Math.sin(o.t * 12)) * s * 0.06 : 0;
    g.fillStyle = C.ink; g.fillRect(x - s * 0.1, y - s * 0.3, s * 0.08, s * 0.3);
    g.save(); g.translate(x + s * 0.06, y); g.rotate(-tap / s * 3); g.fillRect(-s * 0.04, -s * 0.3, s * 0.08, s * 0.3); g.fillRect(-s * 0.04, -s * 0.04, s * 0.14, s * 0.05); g.restore();
    g.fillStyle = o.color; rr(g, x - s * 0.17, y - s * 0.66, s * 0.34, s * 0.4, s * 0.09); g.fill();
    g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(x - s * 0.09, y - s * 0.6, s * 0.04, s * 0.32); g.fillRect(x + s * 0.05, y - s * 0.6, s * 0.04, s * 0.32);
    const hy = y - s * 0.8; circ(g, x, hy, s * 0.15, o.skin);
    g.fillStyle = C.sun; g.beginPath(); g.arc(x, hy - s * 0.03, s * 0.165, Math.PI, 0); g.fill(); g.fillRect(x - s * 0.2, hy - s * 0.05, s * 0.4, s * 0.04);
    g.fillStyle = C.ink; circ(g, x - s * 0.05, hy + s * 0.02, Math.max(1, s * 0.022), C.ink); circ(g, x + s * 0.05, hy + s * 0.02, Math.max(1, s * 0.022), C.ink);
    g.strokeStyle = C.ink; g.lineWidth = Math.max(1, s * 0.03); g.beginPath();
    if (o.idle) { g.moveTo(x - s * 0.04, hy + s * 0.08); g.lineTo(x + s * 0.04, hy + s * 0.08); } else g.arc(x, hy + s * 0.05, s * 0.05, 0.2, Math.PI - 0.2); g.stroke();
    // arm with wrench toward the belt
    const ang = o.idle ? 0.9 : 0.2 + Math.sin(o.t * 14) * 0.35;
    g.save(); g.translate(x + s * 0.14, y - s * 0.6); g.rotate(-ang); g.strokeStyle = o.color; g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 0.28, 0); g.stroke();
    if (!o.idle) { g.strokeStyle = "#8796a5"; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(s * 0.28, 0); g.lineTo(s * 0.45, 0); g.stroke(); }
    g.restore();
  }

  function Line(cv, o) {
    this.cv = cv; this.o = o; this.g = cv.getContext("2d"); this.speed = 1; this.alive = true; this.T = 0; this.done = false;
    const order = LINE.TASKS.map((t) => t.id);
    this.st = o.stations.map((s) => {               // tasks in precedence order with finish offsets
      const ts = s.tasks.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)); let c = 0;
      return { ...s, seq: ts.map((id) => { c += LINE.TASKS.find((t) => t.id === id).t; return { id, end: c }; }) };
    });
    this.before = this.st.map((_, i) => new Set(this.st.slice(0, i).flatMap((s) => s.tasks)));
    this.cycles = o.cycles || this.st.length + 4;
    const stopFollow = () => this.userScrolled = true; ['pointerdown', 'wheel', 'touchstart'].forEach((e) => cv.parentElement.addEventListener(e, stopFollow, { passive: true }));
    this.resize(); this.onR = () => this.resize(); addEventListener("resize", this.onR);
    this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  const P = Line.prototype;
  P.resize = function () {
    const box = this.cv.parentElement, n = this.st.length, avail = box.clientWidth;
    this.sw = Math.max(104, Math.min(170, (avail - 180) / n)); this.W = Math.max(avail, 40 + n * this.sw + 140); this.H = 300;
    const dpr = Math.min(2, devicePixelRatio || 1); this.dpr = dpr;
    this.cv.width = this.W * dpr; this.cv.height = this.H * dpr; this.cv.style.width = this.W + "px"; this.cv.style.height = this.H + "px";
  };
  P.stop = function () { this.alive = false; cancelAnimationFrame(this.raf); removeEventListener("resize", this.onR); };
  P.setSpeed = function (k) { this.speed = k; };
  P.skip = function () { this.T = this.cycles; this.end(); };
  P.replay = function () { this.T = 0; this.done = false; this.userScrolled = false; };
  P.end = function () { if (this.done) return; this.done = true; if (this.o.onTick) this.o.onTick(this.info()); if (this.o.onEnd) this.o.onEnd(); };
  P.info = function () { const c = Math.min(this.cycles, Math.floor(this.T)); return { cycle: c, finished: Math.max(0, c - this.st.length + 1), total: this.cycles }; };
  P.frame = function (now) {
    if (!this.alive) return; if (!this.cv.isConnected) return this.stop();
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.rt = now / 1000;
    if (!this.done) { this.T += dt / 1.8 * this.speed; if (this.T >= this.cycles) { this.T = this.cycles; this.end(); } if (this.o.onTick) this.o.onTick(this.info()); }
    const box = this.cv.parentElement;
    if (!this.userScrolled && box.scrollWidth > box.clientWidth + 4) {       // follow the newest scooter on narrow screens
      const lead = Math.min(this.st.length - 1, Math.floor(this.T)), x = 30 + lead * this.sw + this.sw / 2, want = clamp(x - box.clientWidth * 0.6, 0, box.scrollWidth - box.clientWidth);
      box.scrollLeft += (want - box.scrollLeft) * 0.08;
    }
    this.draw(); this.raf = requestAnimationFrame((t) => this.frame(t));
  };
  P.draw = function () {
    const g = this.g, W = this.W, H = this.H, n = this.st.length, sw = this.sw, ct = this.o.ct, x0 = 30;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // room
    g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
    for (let x = 40; x < W; x += 220) { g.fillStyle = "#fff"; rr(g, x, 12, 120, 54, 8); g.fill(); g.fillStyle = C.sky; rr(g, x + 5, 17, 110, 44, 5); g.fill(); circ(g, x + 92, 32, 9, C.sun);
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x + 40 + Math.sin(this.rt * 0.3 + x) * 10, 44, 18, 6, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(x + 59, 17, 2, 44); }
    g.fillStyle = C.floor; g.fillRect(0, 170, W, H - 170); g.fillStyle = "#c4ecdc"; for (let x = 0; x < W; x += 40) g.fillRect(x, 170, 2, H - 170);
    const T = this.T, c = Math.floor(T), ph = T - c, workP = 0.72, tin = ph < workP ? ph / workP * ct : ct, mv = ph < workP ? 0 : ease((ph - workP) / (1 - workP)), moving = !this.done && ph >= workP;
    // conveyor
    const by = 200, ssz = Math.min(78, sw * 0.62); g.fillStyle = C.belt; rr(g, 10, by - 8, W - 20, 18, 9); g.fill(); g.fillStyle = C.belt2;
    const off = ((c + (this.done ? 0 : mv)) * sw) % 24; for (let x = 14 + off; x < W - 14; x += 24) g.fillRect(x, by - 5, 10, 3);
    for (let x = 20; x < W - 10; x += 60) { circ(g, x, by + 1, 4, "#3f5162"); }
    // stations
    this.st.forEach((s, i) => {
      const cx = x0 + i * sw + sw / 2, col = PAL[(s.no - 1) % PAL.length];
      g.fillStyle = "rgba(255,255,255,.85)"; rr(g, cx - sw / 2 + 4, 74, sw - 8, 26, 8); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
      g.fillStyle = C.ink; g.font = "700 12px Inter, sans-serif"; g.textAlign = "center"; g.fillText(`Station ${s.no}: ${s.tasks.join(" ")}`, cx, 91);
      const scooterHere = !this.done ? c - i >= 0 && c - i < this.cycles : c - 1 - i >= 0;
      const working = scooterHere && tin < s.load && !this.done, idle = !working;
      worker(g, cx - sw * 0.3, by - 9, 58, { color: col, skin: SKIN[i % 5], idle, t: this.rt + i });
      if (idle && scooterHere && !this.done && !moving) { g.font = "700 10px Inter"; g.fillStyle = "#fff"; rr(g, cx - sw * 0.3 - 34, 108, 68, 17, 8); g.fill(); g.strokeStyle = C.orange; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "#a3500f"; g.textAlign = "center"; g.fillText("idle · tap tap", cx - sw * 0.3, 120); }
      if (!scooterHere && !this.done && !moving) { g.font = "600 10px Inter"; g.fillStyle = "#5b6f80"; g.textAlign = "center"; g.fillText("waiting for", cx + sw * 0.14, by - 40); g.fillText("a scooter", cx + sw * 0.14, by - 28); }
      // load bar: work vs idle against the cycle time, with a moving clock marker
      const bx = cx - sw / 2 + 8, bw = sw - 16, yb = 234;
      g.fillStyle = "#fff"; rr(g, bx, yb, bw, 14, 7); g.fill(); g.strokeStyle = "#b8cfdd"; g.lineWidth = 1; g.stroke();
      g.fillStyle = col; rr(g, bx, yb, bw * s.load / ct, 14, 7); g.fill();
      g.save(); rr(g, bx + bw * s.load / ct, yb, bw * (1 - s.load / ct), 14, 7); g.clip(); g.strokeStyle = "rgba(255,138,61,.55)"; g.lineWidth = 3;
      for (let k = -20; k < bw; k += 7) { g.beginPath(); g.moveTo(bx + k, yb + 14); g.lineTo(bx + k + 14, yb); g.stroke(); } g.restore();
      if (!this.done) { const mx = bx + bw * tin / ct; g.fillStyle = C.ink; g.beginPath(); g.moveTo(mx - 5, yb - 7); g.lineTo(mx + 5, yb - 7); g.lineTo(mx, yb); g.closePath(); g.fill(); }
      g.fillStyle = C.ink; g.font = "600 11px Inter"; g.textAlign = "center";
      g.fillText(`work ${s.load} s`, cx, yb + 28); g.fillStyle = "#a3500f"; g.fillText(`idle ${+(ct - s.load).toFixed(1)} s`, cx, yb + 42);
      if (working) { for (let k = 0; k < 3; k++) { const a = this.rt * 9 + k * 2; circ(g, cx + sw * 0.05 + Math.cos(a) * 10, by - 44 + Math.sin(a) * 8, 1.8, C.sun); } }
    });
    // scooters on the belt
    const total = this.cycles;
    for (let u = 0; u < total; u++) {
      const pos = c - u;                       // station index the scooter is at during this cycle
      if (pos < 0) continue;
      let x, doneSet;
      if (pos < n) {
        const s = this.st[pos], set = new Set(this.before[pos]);
        const t = this.done ? ct : tin; s.seq.forEach((q) => { if (t >= q.end) set.add(q.id); }); doneSet = set;
        x = x0 + pos * sw + sw / 2 + sw * 0.14 + mv * sw;
        if (this.done) { if (pos >= n) continue; }
      } else {
        doneSet = new Set(LINE.TASKS.map((t) => t.id)); const k = pos - n + (this.done ? 0 : mv);
        x = x0 + n * sw + 60 + k * 80; if (x > W + 40) continue;
      }
      scooter(g, x, by - 9, ssz, doneSet);
    }
    // exit zone
    g.fillStyle = "rgba(47,191,143,.15)"; g.fillRect(x0 + n * sw + 4, 74, W - (x0 + n * sw + 4), 26);
    g.fillStyle = "#1f7a5c"; g.font = "800 11px Inter"; g.textAlign = "left"; g.fillText("READY TO RIDE →", x0 + n * sw + 12, 91);
    if (moving) { g.fillStyle = "rgba(29,51,70,.75)"; g.font = "700 12px Inter"; g.textAlign = "center"; g.fillText("the line moves: every scooter advances one station", W / 2, 294); }
  };
  window.ScooterLine = { mount(cv, o) { if (cur) cur.stop(); cur = new Line(cv, o); return cur; }, stop() { if (cur) cur.stop(); cur = null; }, scooter, worker, PAL };
})();
