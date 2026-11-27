// Bakery Productivity Challenge — animated bakery floor (Canvas 2D, no images).
// BakeryScene(canvas, P) → { setPlan(d), playWeek(row, onDone), showDone(row), skip(), setSpeed(x), start(), stop() }
(function () {
  const UNIT = 100;                 // loaves per loaf icon
  const BASE_MS = 5200;             // one animated week at 1×
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const SKIN = ["#f6d1b1", "#e0ac84", "#c68a63", "#9a6643", "#f1c6a0", "#7a4c33"];
  const C = {
    wallTop: "#fff4dd", wallBot: "#ffe9c4", stripe: "rgba(255,190,170,.18)", floorA: "#fde3c8", floorB: "#f8d2b0",
    brick: "#df7c52", brickDk: "#b95a35", door: "#5b3424", wood: "#c98b52", woodDk: "#9c6334", table: "#f3d9b6",
    tableEdge: "#d9a978", ink: "#4a2e1f", crust: "#c9772f", crustDk: "#99531c", dough: "#fbefd8", mint: "#8fd6c0",
    sky: "#a9e1ff", sun: "#ffd54d", good: "#3aa26a", warn: "#f29b38", bad: "#e04e3c"
  };

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  function arc(p0, p1, t, lift) { // quadratic hop from p0 to p1
    const e = ease(t), mx = (p0.x + p1.x) / 2, my = Math.min(p0.y, p1.y) - lift;
    const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e;
    return { x: a * p0.x + b * mx + c * p1.x, y: a * p0.y + b * my + c * p1.y };
  }

  function BakeryScene(canvas, P) {
    const g = canvas.getContext("2d");
    let W = 0, H = 0, L = null, raf = 0, last = 0, running = false;
    let mode = "plan", plan = { bakers: 5, ovens: 1, mixer: false, robot: false, training: false }, trained = false;
    let row = null, t = 0, speed = 1, onDone = null, sparkle = 0, dust = [];
    let sim = null;   // precomputed week: icons, extra dough, per-oven fill

    function resize() {
      const box = canvas.parentElement.getBoundingClientRect();
      W = Math.max(300, Math.floor(box.width)); H = W < 560 ? 260 : 320;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px";
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout(); draw();
    }
    function cfg() { return mode === "plan" ? { ...plan, trained: trained || plan.training } : row; }

    function layout() {
      const d = cfg(), floorY = Math.round(H * 0.63);
      const narrow = W < 560;
      const oz = { x0: W * 0.015, x1: W * (narrow ? 0.25 : 0.31) }, n = d.ovens;
      const ow = Math.min(100, (oz.x1 - oz.x0) / Math.max(2, n) - 8), oh = ow * 1.02;
      const ovBottom = floorY + H * 0.11, gap = ((oz.x1 - oz.x0) - n * ow) / (n + 1);
      const ovens = Array.from({ length: n }, (_, i) => ({ x: oz.x0 + gap + i * (ow + gap), y: ovBottom - oh, w: ow, h: oh }));
      const tx0 = W * (narrow ? 0.265 : 0.33), tx1 = W * (narrow ? 0.745 : 0.71), ty = floorY + H * 0.05;
      const nb = d.bakers, nRows = Math.ceil(nb / (narrow ? 4 : 6)), perFront = Math.ceil(nb / nRows);
      const avail = (tx1 - tx0 - 12) / (Math.max(perFront, 3) + (d.mixer ? 1.5 : 0) + (d.robot ? 1.7 : 0));
      const s = Math.max(14, Math.min(42, avail * 0.95, H * 0.12));
      const mixW = d.mixer ? s * 1.5 : 0, robW = d.robot ? s * 1.7 : 0;
      const bx0 = tx0 + 6 + mixW, bx1 = tx1 - 6 - robW;
      const bakers = [];
      for (let i = 0; i < nb; i++) {
        const r = Math.floor(i / perFront), k = i - r * perFront, cnt = Math.min(perFront, nb - r * perFront);
        const step = (bx1 - bx0) / cnt;
        bakers.push({ x: bx0 + step * (k + 0.5) + (r % 2 ? step * 0.25 : 0), base: ty - r * s * 0.5, s: s * (1 - 0.12 * r), back: r > 0, row: r, skin: SKIN[(i * 5 + 2) % SKIN.length], ph: i * 1.7 });
      }
      bakers.sort((a, b) => b.row - a.row);
      const sh = { x0: W * 0.745, x1: W * 0.985, top: H * 0.24, bot: floorY + H * 0.15 };
      const boards = [0, 1, 2].map((k) => sh.top + (sh.bot - sh.top) * (0.3 + k * 0.33));
      const cols = 8, lw = (sh.x1 - sh.x0 - 14) / cols, slots = [];
      for (let b = 2; b >= 0; b--) for (let layer = 0; layer < 2; layer++) for (let c = 0; c < cols; c++)
        slots.push({ x: sh.x0 + 7 + lw * (c + 0.5) + (layer ? lw * 0.5 : 0) * (c < cols - 1 ? 1 : 0), y: boards[b] - lw * 0.28 - layer * lw * 0.42 });
      L = { floorY, ovens, ow, tx0, tx1, ty, s, mixW, robW, bakers, sh, boards, lw, slots };
    }

    // ------------------------------------------------------------ the week simulation (for animation only)
    function prepare(r) {
      const mult = (r.mixer ? P.mixer_mult : 1) * (r.robot ? P.robot_mult : 1) * (r.trained ? P.training_mult : 1);
      const laborCap = r.bakers * P.hours * P.rate * mult * (r.shock || 1);
      const n = r.out > 0 ? Math.max(1, Math.round(r.out / UNIT)) : 0;
      const extra = r.oven_limited ? Math.min(24, Math.round((laborCap - r.out) / UNIT)) : 0;
      const icons = Array.from({ length: n }, (_, i) => ({ oven: i % r.ovens, ta: 0.16 + 0.8 * (i + 0.5) / n, slot: i }));
      const extras = Array.from({ length: extra }, (_, i) => 0.18 + 0.78 * (i + 0.5) / Math.max(1, extra));
      sim = { icons, extras, fill: r.out / r.ovens / P.oven_cap, laborCap };
    }

    // ------------------------------------------------------------ drawing
    function drawRoom(time) {
      const fy = L.floorY;
      let gr = g.createLinearGradient(0, 0, 0, fy); gr.addColorStop(0, C.wallTop); gr.addColorStop(1, C.wallBot);
      g.fillStyle = gr; g.fillRect(0, 0, W, fy);
      g.fillStyle = C.stripe; for (let x = 0; x < W; x += 36) g.fillRect(x, 0, 14, fy);
      // window with sky + sun
      const wx = L.tx0 + (L.tx1 - L.tx0) * 0.26, ww = (L.tx1 - L.tx0) * 0.48, wy = H * 0.05, wh = H * 0.26;
      g.fillStyle = "#fff"; rr(g, wx - 5, wy - 5, ww + 10, wh + 10, 10); g.fill();
      gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, "#8fd3ff"); gr.addColorStop(1, "#d8f3ff");
      g.fillStyle = gr; rr(g, wx, wy, ww, wh, 7); g.fill();
      g.save(); rr(g, wx, wy, ww, wh, 7); g.clip();
      const sx = wx + ww * 0.72, sy = wy + wh * 0.42, sr = wh * 0.2;
      g.fillStyle = "rgba(255,213,77,.35)"; g.beginPath(); g.arc(sx, sy, sr * (1.5 + 0.08 * Math.sin(time / 600)), 0, 7); g.fill();
      g.fillStyle = C.sun; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
      g.fillStyle = "#fff"; [[0.2, 0.35, 1], [0.42, 0.7, 0.8]].forEach(([fx, fy2, k]) => {
        const cx = wx + ((fx * ww + time * 0.006 * k) % (ww + 40)) - 20, cy = wy + fy2 * wh, r = wh * 0.09;
        g.beginPath(); g.arc(cx, cy, r, 0, 7); g.arc(cx + r, cy - r * 0.5, r * 1.1, 0, 7); g.arc(cx + r * 2, cy, r, 0, 7); g.fill(); });
      g.restore();
      g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
      // sunbeam
      g.fillStyle = "rgba(255,236,150,.22)"; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx + ww, wy + wh); g.lineTo(wx + ww * 1.25, H); g.lineTo(wx - ww * 0.1, H); g.closePath(); g.fill();
      // floor tiles
      g.fillStyle = C.floorA; g.fillRect(0, fy, W, H - fy);
      const ts = 26; g.fillStyle = C.floorB;
      for (let y = fy, r = 0; y < H; y += ts / 2, r++) for (let x = (r % 2) * ts; x < W; x += ts * 2) g.fillRect(x, y, ts, ts / 2);
      g.fillStyle = "rgba(160,90,40,.18)"; g.fillRect(0, fy, W, 3);
    }

    function drawOven(o, i, glow, fill, time) {
      const { x, y, w, h } = o;
      // chimney
      g.fillStyle = C.brickDk; g.fillRect(x + w * 0.62, y - h * 0.32, w * 0.16, h * 0.4);
      if (glow > 0) for (let k = 0; k < 3; k++) {
        const p = ((time / 900 + k / 3) % 1); g.fillStyle = `rgba(255,255,255,${0.55 * (1 - p)})`;
        g.beginPath(); g.arc(x + w * 0.7 + Math.sin(p * 6 + k) * 4, y - h * 0.34 - p * h * 0.5, 3 + p * 6, 0, 7); g.fill();
      }
      // dome body
      g.fillStyle = C.brick; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + h * 0.45); g.quadraticCurveTo(x, y, x + w / 2, y); g.quadraticCurveTo(x + w, y, x + w, y + h * 0.45); g.lineTo(x + w, y + h); g.closePath(); g.fill();
      g.strokeStyle = "rgba(120,50,20,.25)"; g.lineWidth = 1;
      for (let r = 1; r < 6; r++) { const yy = y + h * 0.25 + r * h * 0.13; g.beginPath(); g.moveTo(x + 3, yy); g.lineTo(x + w - 3, yy); g.stroke(); }
      // door
      const dx = x + w * 0.2, dw = w * 0.6, dy = y + h * 0.42, dh = h * 0.42;
      g.fillStyle = C.door; g.beginPath(); g.moveTo(dx, dy + dh); g.lineTo(dx, dy + dw / 2); g.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); g.lineTo(dx + dw, dy + dh); g.closePath(); g.fill();
      if (glow > 0) {
        const fl = 0.75 + 0.25 * Math.sin(time / 90 + i * 2) * Math.sin(time / 37 + i);
        const gr = g.createRadialGradient(dx + dw / 2, dy + dh * 0.8, 2, dx + dw / 2, dy + dh * 0.7, dw * 0.8);
        gr.addColorStop(0, `rgba(255,240,140,${glow})`); gr.addColorStop(0.5, `rgba(255,150,40,${glow * fl})`); gr.addColorStop(1, "rgba(220,70,20,0)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(dx, dy + dh); g.lineTo(dx, dy + dw / 2); g.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); g.lineTo(dx + dw, dy + dh); g.closePath(); g.fill();
        g.fillStyle = `rgba(255,190,90,${0.25 * glow})`; g.beginPath(); g.ellipse(dx + dw / 2, y + h + 4, w * 0.6, 6, 0, 0, 7); g.fill();
      }
      g.fillStyle = C.brickDk; g.fillRect(x - 3, y + h - 5, w + 6, 6);
      // capacity bar
      const by = y + h + 7, bh = 9, full = fill >= 0.985;
      g.fillStyle = "#fff"; rr(g, x, by, w, bh, 4.5); g.fill(); g.strokeStyle = "rgba(74,46,31,.35)"; g.lineWidth = 1; rr(g, x, by, w, bh, 4.5); g.stroke();
      if (fill > 0) { g.fillStyle = full ? C.bad : fill > 0.8 ? C.warn : C.good; rr(g, x + 1, by + 1, Math.max(4, (w - 2) * Math.min(1, fill)), bh - 2, 3.5); g.fill(); }
      g.fillStyle = C.ink; g.font = `700 ${Math.max(9, Math.min(11, w * 0.16))}px Inter, sans-serif`; g.textAlign = "center";
      g.fillText(full ? "FULL" : fill > 0 ? Math.round(fill * 100) + "% used" : "oven " + (i + 1), x + w / 2, by + bh + 11);
    }

    function drawBaker(b, working, time, happy, waiting) {
      const s = b.s, x = b.x, base = b.base;
      const bob = working ? Math.sin(time / 140 + b.ph) * s * 0.06 : Math.sin(time / 700 + b.ph) * s * 0.025;
      const bodyTop = base - s * 0.95 + bob;
      // body (chef coat)
      g.fillStyle = "#ffffff"; rr(g, x - s * 0.42, bodyTop, s * 0.84, s * 1.1, s * 0.3); g.fill();
      g.strokeStyle = "rgba(74,46,31,.25)"; g.lineWidth = 1; rr(g, x - s * 0.42, bodyTop, s * 0.84, s * 1.1, s * 0.3); g.stroke();
      g.fillStyle = "#f4a3b5"; g.beginPath(); g.moveTo(x - s * 0.18, bodyTop + 1); g.lineTo(x, bodyTop + s * 0.22); g.lineTo(x + s * 0.18, bodyTop + 1); g.fill(); // neckerchief
      if (trainedNow()) { g.fillStyle = "#f5b400"; star(x + s * 0.2, bodyTop + s * 0.45, s * 0.12); }
      // head
      const hy = bodyTop - s * 0.26;
      g.fillStyle = b.skin; g.beginPath(); g.arc(x, hy, s * 0.27, 0, 7); g.fill();
      g.fillStyle = C.ink; g.beginPath(); g.arc(x - s * 0.09, hy - s * 0.02, s * 0.03 + 0.6, 0, 7); g.arc(x + s * 0.09, hy - s * 0.02, s * 0.03 + 0.6, 0, 7); g.fill();
      g.strokeStyle = C.ink; g.lineWidth = Math.max(1, s * 0.05); g.beginPath();
      if (happy) g.arc(x, hy + s * 0.04, s * 0.1, 0.15 * Math.PI, 0.85 * Math.PI); else { g.moveTo(x - s * 0.06, hy + s * 0.12); g.lineTo(x + s * 0.06, hy + s * 0.12); }
      g.stroke();
      g.fillStyle = "rgba(255,120,120,.35)"; g.beginPath(); g.arc(x - s * 0.17, hy + s * 0.07, s * 0.05, 0, 7); g.arc(x + s * 0.17, hy + s * 0.07, s * 0.05, 0, 7); g.fill();
      // chef hat
      g.fillStyle = "#fff"; g.strokeStyle = "rgba(74,46,31,.25)";
      const ht = hy - s * 0.24; g.fillRect(x - s * 0.22, ht - s * 0.12, s * 0.44, s * 0.14);
      g.beginPath(); g.arc(x - s * 0.15, ht - s * 0.2, s * 0.15, 0, 7); g.arc(x + s * 0.15, ht - s * 0.2, s * 0.15, 0, 7); g.arc(x, ht - s * 0.3, s * 0.18, 0, 7); g.fill();
      // arms to the table
      const hand = working ? Math.abs(Math.sin(time / 130 + b.ph)) * s * 0.18 : 0;
      g.strokeStyle = "#fff"; g.lineWidth = s * 0.17; g.lineCap = "round";
      g.beginPath(); g.moveTo(x - s * 0.36, bodyTop + s * 0.3); g.lineTo(x - s * 0.3, base - hand + 2); g.moveTo(x + s * 0.36, bodyTop + s * 0.3); g.lineTo(x + s * 0.3, base - (s * 0.18 - hand) + 2); g.stroke();
      g.fillStyle = b.skin; g.beginPath(); g.arc(x - s * 0.3, base - hand + 2, s * 0.08, 0, 7); g.arc(x + s * 0.3, base - (s * 0.18 - hand) + 2, s * 0.08, 0, 7); g.fill();
      g.lineCap = "butt";
      if (waiting) { g.font = `${Math.round(s * 0.5)}px sans-serif`; g.textAlign = "center"; g.fillText("⏳", x + s * 0.35, hy - s * 0.55); }
    }
    function star(x, y, r) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
    function trainedNow() { const d = cfg(); return !!(d && (d.trained || d.training)); }

    function drawTable(working, time) {
      const { tx0, tx1, ty, s } = L, th = H * 0.2;
      g.fillStyle = C.tableEdge; rr(g, tx0, ty, tx1 - tx0, 9, 4); g.fill();
      g.fillStyle = C.table; rr(g, tx0 + 2, ty - 2, tx1 - tx0 - 4, 8, 4); g.fill();
      g.fillStyle = C.wood; g.fillRect(tx0 + 4, ty + 9, tx1 - tx0 - 8, th * 0.45);
      g.fillStyle = C.woodDk; g.fillRect(tx0 + 10, ty + 9 + th * 0.45, 8, th * 0.4); g.fillRect(tx1 - 18, ty + 9 + th * 0.45, 8, th * 0.4);
      g.fillStyle = "rgba(255,255,255,.25)"; for (let k = 1; k < 4; k++) g.fillRect(tx0 + 4 + (tx1 - tx0 - 8) * k / 4, ty + 12, 2, th * 0.4);
      // dough on the table, rolling pin
      g.fillStyle = C.dough; L.bakers.filter((b) => !b.back).forEach((b, k) => { g.beginPath(); g.ellipse(b.x + (k % 2 ? -1 : 1) * s * 0.05, ty - 1, s * 0.22, s * 0.09, 0, Math.PI, 0); g.fill(); });
      void working; void time;
    }
    function drawMixer(working, time) {
      const s = L.s, x = L.tx0 + 6 + L.mixW / 2, y = L.ty;
      g.fillStyle = C.mint; rr(g, x - s * 0.55, y - s * 0.16, s * 1.1, s * 0.16, 4); g.fill();
      rr(g, x + s * 0.2, y - s * 1.25, s * 0.28, s * 1.1, 6); g.fill();
      rr(g, x - s * 0.5, y - s * 1.35, s * 0.98, s * 0.38, s * 0.18); g.fill();
      g.fillStyle = "#d7dee3"; g.beginPath(); g.moveTo(x - s * 0.45, y - s * 0.65); g.lineTo(x + s * 0.2, y - s * 0.65); g.lineTo(x + s * 0.1, y - s * 0.17); g.lineTo(x - s * 0.35, y - s * 0.17); g.closePath(); g.fill();
      g.strokeStyle = "#8a9aa5"; g.lineWidth = 1.5; const a = working ? time / 60 : 0;
      for (let k = 0; k < 3; k++) { const dx = Math.sin(a + k * 2.1) * s * 0.15; g.beginPath(); g.moveTo(x - s * 0.12, y - s * 0.97); g.quadraticCurveTo(x - s * 0.12 + dx, y - s * 0.45, x - s * 0.12, y - s * 0.4); g.stroke(); }
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x + s * 0.3, y - s * 1.16, s * 0.05, 0, 7); g.fill();
      label("Mixer", x, y + s * 0.42);
    }
    function drawRobot(working, time) {
      const s = L.s, x = L.tx1 - 6 - L.robW / 2, y = L.ty;
      const sw = working ? Math.sin(time / 220) : 0;
      // packing box
      g.fillStyle = "#e9b77d"; g.fillRect(x + s * 0.1, y - s * 0.42, s * 0.7, s * 0.42); g.fillStyle = "#d39a5c"; g.fillRect(x + s * 0.1, y - s * 0.42, s * 0.7, s * 0.08);
      // robot body
      g.fillStyle = "#7cc4f4"; rr(g, x - s * 0.75, y - s * 0.9, s * 0.8, s * 0.9, s * 0.18); g.fill();
      g.fillStyle = "#fff"; rr(g, x - s * 0.65, y - s * 0.78, s * 0.6, s * 0.34, s * 0.1); g.fill();
      g.fillStyle = C.ink; g.beginPath(); g.arc(x - s * 0.47, y - s * 0.61, s * 0.06, 0, 7); g.arc(x - s * 0.23, y - s * 0.61, s * 0.06, 0, 7); g.fill();
      g.strokeStyle = "#5aa8db"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - s * 0.35, y - s * 0.9); g.lineTo(x - s * 0.35, y - s * 1.1); g.stroke();
      g.fillStyle = working && Math.sin(time / 150) > 0 ? "#ff6b6b" : "#ffd54d"; g.beginPath(); g.arc(x - s * 0.35, y - s * 1.14, s * 0.07, 0, 7); g.fill();
      // arm
      g.strokeStyle = "#5aa8db"; g.lineWidth = s * 0.12; g.lineCap = "round";
      const ex = x + s * 0.2, ey = y - s * 0.9 + sw * s * 0.15;
      g.beginPath(); g.moveTo(x, y - s * 0.55); g.lineTo(ex, ey); g.lineTo(x + s * 0.45, y - s * 0.55 + sw * s * 0.12); g.stroke(); g.lineCap = "butt";
      label("Robot", x - s * 0.1, y + s * 0.42);
    }
    function label(txt, x, y) {
      g.font = "700 10px Inter, sans-serif"; g.textAlign = "center"; const w = g.measureText(txt).width + 10;
      g.fillStyle = "rgba(255,255,255,.9)"; rr(g, x - w / 2, y - 10, w, 14, 7); g.fill(); g.fillStyle = C.ink; g.fillText(txt, x, y + 1);
    }
    function drawShelves() {
      const { sh, boards } = L;
      g.fillStyle = "rgba(156,99,52,.18)"; g.fillRect(sh.x0 + 4, sh.top + 4, sh.x1 - sh.x0 - 8, sh.bot - sh.top - 4);
      g.fillStyle = C.woodDk; g.fillRect(sh.x0, sh.top, 6, sh.bot - sh.top); g.fillRect(sh.x1 - 6, sh.top, 6, sh.bot - sh.top);
      g.fillStyle = C.wood; boards.forEach((y) => { g.fillRect(sh.x0, y, sh.x1 - sh.x0, 6); });
      g.fillStyle = "#f7a8b8"; rr(g, sh.x0 + 4, sh.top - 16, sh.x1 - sh.x0 - 8, 18, 6); g.fill();
      g.fillStyle = C.ink; g.font = "700 11px Inter, sans-serif"; g.textAlign = "center"; g.fillText(sh.x1 - sh.x0 > 110 ? "FRESH BREAD" : "BREAD", (sh.x0 + sh.x1) / 2, sh.top - 3);
    }
    function loaf(x, y, w) {
      const h = w * 0.55;
      g.fillStyle = C.crustDk; g.beginPath(); g.ellipse(x, y + h * 0.08, w / 2, h / 2, 0, 0, 7); g.fill();
      g.fillStyle = C.crust; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,236,200,.85)"; g.lineWidth = Math.max(1, w * 0.07);
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * w * 0.22 - w * 0.06, y + h * 0.18); g.lineTo(x + k * w * 0.22 + w * 0.06, y - h * 0.2); g.stroke(); }
    }
    function doughBall(x, y, r) { g.fillStyle = C.dough; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = "rgba(180,140,90,.5)"; g.lineWidth = 1; g.stroke(); }

    function drawDust(dt, working) {
      if (working && dust.length < 60 && Math.random() < 0.5 * speed) {
        const b = L.bakers[Math.floor(Math.random() * L.bakers.length)];
        if (b) dust.push({ x: b.x + (Math.random() - 0.5) * L.s, y: L.ty - 2, vx: (Math.random() - 0.5) * 0.02, vy: -0.02 - Math.random() * 0.03, life: 1 });
      }
      dust = dust.filter((p) => (p.life -= dt / 1400) > 0);
      dust.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = `rgba(255,255,255,${0.8 * p.life})`; g.beginPath(); g.arc(p.x, p.y, 1.6 + (1 - p.life) * 2, 0, 7); g.fill(); });
    }

    function draw(time = performance.now(), dt = 16) {
      if (!L || !W) return;
      const d = cfg(); if (!d) return;
      g.clearRect(0, 0, W, H);
      drawRoom(time);
      const baking = mode === "week" && t < 1, done = mode === "done" || (mode === "week" && t >= 1);
      const tt = mode === "plan" ? 0 : done ? 1 : t;
      // training certificate on the wall
      if (trainedNow()) {
        const w = Math.min(70, Math.max(46, W * 0.09)), h = w * 0.72, x = 10, y = 42;
        g.fillStyle = "#fff8d6"; rr(g, x, y, w, h, 4); g.fill(); g.strokeStyle = "#e0b24a"; g.lineWidth = 2; rr(g, x, y, w, h, 4); g.stroke();
        g.font = `${Math.round(h * 0.42)}px sans-serif`; g.textAlign = "center"; g.fillStyle = C.ink; g.fillText("🎓", x + w / 2, y + h * 0.55);
        g.font = "700 9px Inter, sans-serif"; g.fillText("TRAINED", x + w / 2, y + h * 0.88);
      }
      drawShelves();
      // ovens
      const fills = L.ovens.map(() => 0);
      if (sim && mode !== "plan") L.ovens.forEach((o, i) => {
        const mine = sim.icons.filter((ic) => ic.oven === i), dn = mine.filter((ic) => tt >= ic.ta - 0.05).length;
        fills[i] = mine.length ? sim.fill * dn / mine.length : 0;
      });
      L.ovens.forEach((o, i) => drawOven(o, i, baking ? 1 : done ? 0.25 : 0, fills[i], time));
      // waiting dough (oven bottleneck)
      if (sim && mode !== "plan" && sim.extras.length) {
        const shown = sim.extras.filter((te) => tt >= te).length, ox = L.ovens[L.ovens.length - 1].x + L.ow + 4, r = Math.max(4, L.s * 0.16);
        const tray = { x: Math.min(ox + 4, L.tx0 - r * 7), y: L.floorY + H * 0.2 };
        g.fillStyle = "#b9c3cc"; rr(g, tray.x - 2, tray.y, r * 7 + 4, 5, 2); g.fill();
        for (let k = 0; k < shown; k++) { const row2 = Math.floor(k / 6), col = k % 6 - row2 * 0.5 * (row2 % 2); doughBall(tray.x + r + col * r * 1.1 + row2 * r * 0.55, tray.y - r - row2 * r * 1.5, r); }
        if (shown) { g.font = "700 11px Inter, sans-serif"; const txt = "⚠ Ovens full: dough waits"; const w = g.measureText(txt).width + 12;
          const lx = Math.max(4, Math.min(W - w - 4, tray.x - w / 2 + r * 3.5)), ly = H - 18;
          g.fillStyle = "#fff0ee"; rr(g, lx, ly, w, 16, 8); g.fill(); g.strokeStyle = C.bad; g.lineWidth = 1.5; rr(g, lx, ly, w, 16, 8); g.stroke();
          g.fillStyle = "#a3271a"; g.textAlign = "left"; g.fillText(txt, lx + 6, ly + 12); }
      }
      // bakers + table + equipment
      const waitingIdx = sim && sim.extras.length && baking ? Math.max(1, Math.round(L.bakers.length * Math.min(0.5, sim.extras.length / (sim.icons.length + sim.extras.length)))) : 0;
      L.bakers.forEach((b, k) => drawBaker(b, baking && k >= waitingIdx, time, done, baking && k < waitingIdx && Math.sin(time / 500 + k) > 0));
      drawTable(baking, time);
      if (d.mixer) drawMixer(baking, time);
      if (d.robot) drawRobot(baking, time);
      // loaves on shelves + in flight
      if (sim && mode !== "plan") {
        const lw = L.lw * 0.9;
        sim.icons.forEach((ic) => {
          const sl = L.slots[ic.slot % L.slots.length], o = L.ovens[ic.oven];
          const door = { x: o.x + o.w / 2, y: o.y + o.h * 0.75 }, tbl = { x: lerp(L.tx0 + L.mixW, L.tx1 - L.robW, (ic.slot * 0.37) % 1), y: L.ty - 4 };
          if (tt >= ic.ta) loaf(sl.x, sl.y, lw);
          else if (tt >= ic.ta - 0.06) { const p = arc(door, sl, (tt - (ic.ta - 0.06)) / 0.06, H * 0.25); loaf(p.x, p.y, lw); }
          else if (tt >= ic.ta - 0.15 && tt < ic.ta - 0.1) { const p = arc(tbl, door, (tt - (ic.ta - 0.15)) / 0.05, H * 0.12); doughBall(p.x, p.y, lw * 0.28); }
        });
      }
      drawDust(dt, baking);
      // overlays: day + counter
      if (mode !== "plan" && row) {
        const loaves = Math.round(row.out * Math.min(1, sim.icons.filter((ic) => tt >= ic.ta).length / Math.max(1, sim.icons.length)));
        pill(`🍞 ${loaves.toLocaleString("en-US")} loaves`, W - 8, 8, "right", "#fff");
        const day = done ? "Week done!" : "📅 " + DAYS[Math.min(4, Math.floor(tt * 5))];
        pill(day, 8, 8, "left", done ? "#d8f5e3" : "#fff");
        g.fillStyle = "rgba(74,46,31,.12)"; g.fillRect(0, 0, W, 4); g.fillStyle = C.sun; g.fillRect(0, 0, W * tt, 4);
      } else if (mode === "plan") pill("Plan your week, then press Bake", 8, 8, "left", "#fff");
      if (done && sparkle > 0) {
        sparkle -= dt / 1600; g.fillStyle = `rgba(255,200,40,${Math.max(0, sparkle)})`;
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + time / 900, r = (1 - sparkle) * 60 + 10; star((L.sh.x0 + L.sh.x1) / 2 + Math.cos(a) * r, (L.sh.top + L.sh.bot) / 2 + Math.sin(a) * r * 0.6, 5); }
      }
    }
    function pill(txt, x, y, align, bg) {
      g.font = "700 13px Inter, sans-serif"; const w = g.measureText(txt).width + 18, x0 = align === "right" ? x - w : x;
      g.fillStyle = "rgba(74,46,31,.12)"; rr(g, x0 + 1, y + 2, w, 24, 12); g.fill();
      g.fillStyle = bg; rr(g, x0, y, w, 24, 12); g.fill(); g.fillStyle = C.ink; g.textAlign = "left"; g.fillText(txt, x0 + 9, y + 16.5);
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(64, now - (last || now)); last = now;
      if (mode === "week" && t < 1) {
        t = Math.min(1, t + dt * speed / BASE_MS);
        if (t >= 1) finishWeek();
      }
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    }
    function finishWeek() { t = 1; mode = "done"; sparkle = 1; const cb = onDone; onDone = null; if (cb) cb(); }

    const ro = new ResizeObserver(() => resize());
    const api = {
      UNIT,
      start() { if (running) return; running = true; last = 0; if (!W) resize(); raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); },
      setPlan(d, alreadyTrained) { mode = "plan"; plan = { ...d }; trained = !!alreadyTrained; row = null; sim = null; t = 0; onDone = null; layout(); draw(); },
      playWeek(r, cb) { mode = "week"; row = r; t = 0; onDone = cb; prepare(r); layout(); dust = []; },
      showDone(r) { mode = "done"; row = r; t = 1; sparkle = 0; prepare(r); layout(); draw(); },
      skip() { if (mode === "week" && t < 1) finishWeek(); },
      setSpeed(x) { speed = x; },
      get playing() { return mode === "week" && t < 1; }
    };
    ro.observe(canvas.parentElement);
    return api;
  }
  window.BakeryScene = BakeryScene;
})();
