// Cost of Quality — animated toy factory line (Canvas 2D, no images).
// ToyScene(canvas, P) → { preview({Q, inspect, rate, month}), playMonth(r, onProgress, onDone), showDone(r, onProgress), skip(), setSpeed(x), start(), stop() }
// onProgress(p) gets live counts {made, inspected, caught, shipped, returned, cost:{prevention, appraisal, internal, external}, t}
(function () {
  const ICONS = 40;                // toys on the belt per month
  const BASE_MS = 6500;
  const BIN_UNIT = 40;              // units per crate/parcel drawn in the rework and returns bins            // one animated month at 1×
  const TRAVEL = 0.26;             // share of the month a toy needs to ride the whole belt
  const TOY = ["#ff6b6b", "#4dabf7", "#ffd43b", "#69db7c", "#b197fc", "#ffa94d"];
  const C = { wallA: "#e7f6ff", wallB: "#fffbe6", floor: "#ffe8a3", floorDk: "#f7d978", belt: "#5c6f82", beltHi: "#8aa0b4",
    ink: "#23303d", red: "#e03131", blue: "#1c7ed6", green: "#2f9e44", machine: "#4dabf7", machineDk: "#1971c2" };

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.max(0, Math.min(1, t));
  function lcg(seed) { let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  function ToyScene(canvas, P) {
    const g = canvas.getContext("2d");
    let W = 0, H = 0, L = null, raf = 0, last = 0, running = false;
    let mode = "preview", pv = { Q: 0, inspect: 0, rate: P.d0, month: 1 }, row = null, t = 0, speed = 1;
    let sim = null, onDone = null, onProgress = null, lastProg = -1, confetti = 0;

    function resize() {
      const box = canvas.parentElement.getBoundingClientRect();
      W = Math.max(300, Math.floor(box.width)); H = W < 560 ? 270 : 320;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px";
      g.setTransform(dpr, 0, 0, dpr, 0, 0); layout(); draw(performance.now(), 0);
    }
    function layout() {
      const narrow = W < 560, beltY = Math.round(H * 0.6);
      L = { narrow, beltY, bx0: W * 0.17, bx1: W * 0.83, xi: W * 0.47, u: Math.max(11, Math.min(19, W * 0.02)),
        mach: { x: W * 0.015, y: H * 0.26, w: W * 0.16, h: beltY - H * 0.26 + 26 },
        bin: { x: W * 0.47 - Math.max(30, W * 0.05), y: beltY + 34, w: Math.max(60, W * 0.1), h: H - beltY - 44 },
        ret: { x: W * 0.665, y: beltY + 40, w: Math.max(56, W * 0.09), h: H - beltY - 50 },
        cust: { x: W * 0.855, y: H * 0.2, w: W * 0.135, h: H * 0.72 } };
    }
    function cfg() { return mode === "preview" ? pv : { Q: row.Q, inspect: row.inspect, rate: row.rate, month: row.month }; }

    // ------------------------------------------------------------ month → toys on the belt
    function prepare(r) {
      const unit = P.units / ICONS;
      const defI = r.defects > 0 ? Math.max(1, Math.round(r.defects / unit)) : 0;
      const caughtI = r.defects > 0 ? Math.min(defI, Math.round(defI * r.caught / r.defects)) : 0;
      const inspDefI = Math.min(defI, Math.max(caughtI, Math.round(defI * r.inspect)));
      const inspI = Math.max(inspDefI, Math.round(ICONS * r.inspect));
      const rnd = lcg(r.month * 31 + 7), idx = Array.from({ length: ICONS }, (_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      const toys = Array.from({ length: ICONS }, (_, i) => ({ i, t0: 0.02 + 0.68 * i / ICONS, color: TOY[(i * 7) % TOY.length], def: false, insp: false, caught: false, cust: i % 6 }));
      const defs = idx.slice(0, defI); defs.forEach((k) => toys[k].def = true);
      defs.slice(0, inspDefI).forEach((k) => toys[k].insp = true);
      defs.slice(0, caughtI).forEach((k) => toys[k].caught = true);
      let need = inspI - inspDefI; idx.slice(defI).forEach((k) => { if (need > 0) { toys[k].insp = true; need--; } });
      sim = { toys, unit, defI, caughtI, escI: defI - caughtI, inspI };
    }
    const tInsp = () => TRAVEL * (L.xi - L.bx0) / (L.bx1 - L.bx0);
    function progress(tt) {
      const r = row, s = sim, ti = tInsp();
      let made = 0, insp = 0, caught = 0, shipped = 0, returned = 0;
      s.toys.forEach((y) => {
        if (tt >= y.t0) made++;
        if (y.insp && tt >= y.t0 + ti) insp++;
        if (y.caught && tt >= y.t0 + ti + 0.03) caught++;
        if (!y.caught && tt >= y.t0 + TRAVEL) shipped++;
        if (y.def && !y.caught && tt >= y.t0 + TRAVEL + 0.06) returned++;
      });
      const sc = (n, N, v) => N ? Math.round(v * n / N) : 0, end = tt >= 1;
      return { t: tt, made: end ? P.units : sc(made, ICONS, P.units), inspected: end ? Math.round(P.units * r.inspect) : sc(insp, s.inspI, Math.round(P.units * r.inspect)),
        caught: end ? r.caught : sc(caught, s.caughtI, r.caught), shipped: end ? P.units - r.caught : sc(shipped, ICONS - s.caughtI, P.units - r.caught),
        returned: end ? r.escaped : sc(returned, s.escI, r.escaped), defects: r.defects,
        cost: { prevention: Math.round(r.cost.prevention * clamp01(tt)), appraisal: Math.round(r.cost.appraisal * clamp01(tt)),
                internal: end ? r.cost.internal : sc(caught, s.caughtI, r.cost.internal), external: end ? r.cost.external : sc(returned, s.escI, r.cost.external) } };
    }

    // ------------------------------------------------------------ drawing helpers
    function person(x, y, s, shirt, skin, opts = {}) {
      g.fillStyle = shirt; rr(g, x - s * 0.42, y - s * 0.9, s * 0.84, s * 0.95, s * 0.3); g.fill();
      g.fillStyle = skin; g.beginPath(); g.arc(x, y - s * 1.12, s * 0.28, 0, 7); g.fill();
      g.fillStyle = C.ink; g.beginPath(); g.arc(x - s * 0.09, y - s * 1.14, s * 0.035 + 0.5, 0, 7); g.arc(x + s * 0.09, y - s * 1.14, s * 0.035 + 0.5, 0, 7); g.fill();
      g.strokeStyle = C.ink; g.lineWidth = Math.max(1, s * 0.05); g.beginPath();
      if (opts.sad) g.arc(x, y - s * 0.94, s * 0.09, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(x, y - s * 1.08, s * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      if (opts.hat) { g.fillStyle = opts.hat; g.beginPath(); g.arc(x, y - s * 1.24, s * 0.3, Math.PI, 0); g.fill(); g.fillRect(x - s * 0.36, y - s * 1.26, s * 0.72, s * 0.07); }
      if (opts.star) { g.fillStyle = "#fcc419"; star(x + s * 0.18, y - s * 0.6, s * 0.13); }
    }
    function star(x, y, r) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
    function toy(x, y, y0, opts) { // a little toy car, y = bottom of wheels
      const u = L.u, col = y0.color;
      g.fillStyle = col; rr(g, x - u * 0.7, y - u * 0.75, u * 1.4, u * 0.5, u * 0.15); g.fill();
      rr(g, x - u * 0.38, y - u * 1.08, u * 0.76, u * 0.4, u * 0.14); g.fill();
      g.fillStyle = "#e7f5ff"; rr(g, x - u * 0.28, y - u * 1.0, u * 0.24, u * 0.24, 2); g.fill(); rr(g, x + u * 0.04, y - u * 1.0, u * 0.24, u * 0.24, 2); g.fill();
      g.fillStyle = C.ink; g.beginPath(); g.arc(x - u * 0.4, y - u * 0.22, u * 0.2, 0, 7); if (!(y0.def && opts.revealed)) g.arc(x + u * 0.4, y - u * 0.22, u * 0.2, 0, 7); g.fill();
      if (y0.def && opts.revealed) { // crack + missing wheel + red badge
        g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - u * 0.1, y - u * 1.05); g.lineTo(x + u * 0.05, y - u * 0.8); g.lineTo(x - u * 0.08, y - u * 0.6); g.lineTo(x + u * 0.1, y - u * 0.35); g.stroke();
        g.strokeStyle = C.ink; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.arc(x + u * 0.4, y - u * 0.22, u * 0.2, 0, 7); g.stroke(); g.setLineDash([]);
        badge(x + u * 0.62, y - u * 1.15, C.red, "!");
      } else if (opts.checked) badge(x + u * 0.62, y - u * 1.15, C.blue, "✓");
    }
    function badge(x, y, col, txt) {
      const r = Math.max(5, L.u * 0.32); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.font = `800 ${Math.round(r * 1.5)}px Inter, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, x, y + 0.5); g.textBaseline = "alphabetic";
    }
    function parcel(x, y, s) { g.fillStyle = "#d9a066"; rr(g, x - s / 2, y - s / 2, s, s * 0.8, 2); g.fill(); g.fillStyle = "#b07a43"; g.fillRect(x - 1.5, y - s / 2, 3, s * 0.8); g.fillStyle = C.red; g.font = `800 ${Math.round(s * 0.7)}px sans-serif`; g.textAlign = "center"; g.fillText("↩", x + s * 0.55, y - s * 0.35); }
    function tag(txt, x, y, bg, fg, size = 11) {
      g.font = `700 ${size}px Inter, sans-serif`; const w = g.measureText(txt).width + 12;
      g.fillStyle = bg; rr(g, x - w / 2, y - size - 3, w, size + 8, (size + 8) / 2); g.fill(); g.fillStyle = fg; g.textAlign = "center"; g.fillText(txt, x, y + 1);
    }

    function drawRoom(time, d) {
      const by = L.beltY;
      let gr = g.createLinearGradient(0, 0, 0, by); gr.addColorStop(0, C.wallA); gr.addColorStop(1, C.wallB); g.fillStyle = gr; g.fillRect(0, 0, W, by + 30);
      // big sunny windows
      const wy = H * 0.07, wh = H * 0.27;
      [[0.52, 0.12], [0.67, 0.12]].forEach(([fx, fw], k) => {
        const x = W * fx, w = W * fw; g.fillStyle = "#fff"; rr(g, x - 4, wy - 4, w + 8, wh + 8, 8); g.fill();
        const sg = g.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, "#74c0fc"); sg.addColorStop(1, "#d0ebff"); g.fillStyle = sg; rr(g, x, wy, w, wh, 6); g.fill();
        g.save(); rr(g, x, wy, w, wh, 6); g.clip();
        if (k === 1) { g.fillStyle = "rgba(255,212,59,.35)"; g.beginPath(); g.arc(x + w * 0.6, wy + wh * 0.4, wh * 0.32, 0, 7); g.fill(); g.fillStyle = "#ffd43b"; g.beginPath(); g.arc(x + w * 0.6, wy + wh * 0.4, wh * 0.2, 0, 7); g.fill(); }
        g.fillStyle = "#fff"; const cx = x + ((time * 0.01 + k * 60) % (w + 50)) - 25; g.beginPath(); g.arc(cx, wy + wh * 0.7, 7, 0, 7); g.arc(cx + 9, wy + wh * 0.64, 9, 0, 7); g.arc(cx + 19, wy + wh * 0.7, 7, 0, 7); g.fill();
        g.restore(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w / 2, wy); g.lineTo(x + w / 2, wy + wh); g.stroke();
      });
      // floor
      g.fillStyle = C.floor; g.fillRect(0, by + 30, W, H - by - 30);
      g.fillStyle = C.floorDk; for (let x = -20; x < W; x += 44) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 16, by + 30); g.lineTo(x + 22, by + 30); g.lineTo(x + 6, H); g.fill(); }
      // prevention: posters, banner
      const Q = d.Q, px = W * (L.narrow ? 0.19 : 0.2), pw = Math.min(64, W * 0.075), ph = pw * 1.15, py = H * (L.narrow ? 0.15 : 0.08);
      const posters = [[3000, "#ffe066", "✅", "Do it right"], [9000, "#b2f2bb", "🎯", "Zero defects"], [16000, "#d0bfff", "🤝", "Supplier pact"]];
      posters.forEach(([q, col, ic, txt], k) => { if (Q < q) return; const x = px + k * (pw + (L.narrow ? 4 : 8)); if (L.narrow && k > 1) return;
        g.save(); g.translate(x + pw / 2, py); g.rotate((k - 1) * 0.04); g.fillStyle = col; rr(g, -pw / 2, 0, pw, ph, 5); g.fill();
        g.fillStyle = "#e03131"; g.beginPath(); g.arc(0, 4, 3, 0, 7); g.fill();
        g.font = `${Math.round(pw * 0.42)}px sans-serif`; g.textAlign = "center"; g.fillStyle = C.ink; g.fillText(ic, 0, ph * 0.55);
        if (!L.narrow) { g.font = `700 ${Math.max(8, Math.round(pw * 0.14))}px Inter, sans-serif`; g.fillText(txt, 0, ph * 0.86); } g.restore(); });
      if (Q >= 24000 && !L.narrow) { const x = W * 0.2, w = W * 0.25; g.fillStyle = "#ff8787"; rr(g, x, H * 0.015, w, 18, 9); g.fill(); g.fillStyle = "#fff"; g.font = "800 11px Inter, sans-serif"; g.textAlign = "center"; g.fillText("⭐ QUALITY CHAMPIONS ⭐", x + w / 2, H * 0.015 + 13); }
    }
    function drawMachine(time, working, d) {
      const m = L.mach, up = d.Q >= 16000;
      g.fillStyle = "rgba(0,0,0,.08)"; g.beginPath(); g.ellipse(m.x + m.w / 2, m.y + m.h + 2, m.w * 0.55, 6, 0, 0, 7); g.fill();
      g.fillStyle = up ? "#20c997" : C.machine; rr(g, m.x, m.y, m.w, m.h, 12); g.fill();
      g.fillStyle = up ? "#0ca678" : C.machineDk; rr(g, m.x + m.w * 0.15, m.y - m.h * 0.18, m.w * 0.5, m.h * 0.22, 6); g.fill(); // hopper
      g.fillStyle = "#fff"; rr(g, m.x + m.w * 0.12, m.y + m.h * 0.12, m.w * 0.76, m.h * 0.26, 6); g.fill();
      g.fillStyle = C.ink; g.textAlign = "center";
      const name = L.narrow ? (up ? "TOYS 2" : "TOYS") : (up ? "TOY-O-MATIC 2" : "TOY-O-MATIC");
      let fs = 13; g.font = `800 ${fs}px Inter, sans-serif`; while (fs > 7 && g.measureText(name).width > m.w * 0.7) { fs--; g.font = `800 ${fs}px Inter, sans-serif`; }
      g.fillText(name, m.x + m.w / 2, m.y + m.h * 0.25 + fs * 0.4);
      const gr = Math.min(m.w * 0.17, m.h * 0.13), a = working ? time / 300 : 0;
      [[0.32, 0.6, 1], [0.66, 0.66, -1]].forEach(([fx, fy, dir]) => { const cx = m.x + m.w * fx, cy = m.y + m.h * fy;
        g.fillStyle = "#ffd43b"; g.beginPath(); for (let k = 0; k < 16; k++) { const ang = a * dir + k * Math.PI / 8, q = k % 2 ? gr * 0.75 : gr; g.lineTo(cx + Math.cos(ang) * q, cy + Math.sin(ang) * q); } g.closePath(); g.fill();
        g.fillStyle = up ? "#0ca678" : C.machineDk; g.beginPath(); g.arc(cx, cy, gr * 0.3, 0, 7); g.fill(); });
      g.fillStyle = working ? (Math.sin(time / 200) > 0 ? "#51cf66" : "#b2f2bb") : "#ced4da"; g.beginPath(); g.arc(m.x + m.w * 0.85, m.y + m.h * 0.88, 4, 0, 7); g.fill();
      if (up) { g.fillStyle = "#fff59d"; star(m.x + m.w * 0.9, m.y + 6, 6); star(m.x + 8, m.y + m.h * 0.48, 4); }
      // workers next to the machine (more and starred with prevention)
      const nW = 1 + (d.Q >= 8000 ? 1 : 0), s = L.u * 1.25;
      for (let k = 0; k < nW; k++) person(m.x + m.w * (0.25 + 0.5 * k), L.beltY + 34 + (working ? Math.sin(time / 260 + k) * 1.2 : 0), s * 0.95, k ? "#ff922b" : "#748ffc", k ? "#c68a63" : "#f1c6a0", { hat: "#ffd43b", star: d.Q >= 8000 });
    }
    function drawBelt(time, moving) {
      const { bx0, bx1, beltY } = L, h = 12, off = moving ? (time * 0.06 * speed) % 18 : 0;
      g.fillStyle = "#adb5bd"; for (let x = bx0 + 20; x < bx1; x += 70) g.fillRect(x, beltY + h, 6, 22);
      g.fillStyle = C.belt; rr(g, bx0, beltY, bx1 - bx0, h, 6); g.fill();
      g.save(); rr(g, bx0, beltY, bx1 - bx0, h, 6); g.clip(); g.fillStyle = C.beltHi; for (let x = bx0 - 18 + off; x < bx1; x += 18) g.fillRect(x, beltY + 2, 7, h - 4); g.restore();
      // ship door
      const dx = bx1 - 4, dw = W * 0.03 + 8, dh = H * 0.2;
      g.fillStyle = "#ffa94d"; rr(g, dx, beltY - dh + h, dw, dh, 6); g.fill(); g.fillStyle = "#e8590c"; rr(g, dx + 3, beltY - dh + h + 3, dw - 6, dh - 6, 4); g.fill();
      g.fillStyle = "#fff"; g.font = "800 10px Inter, sans-serif"; g.textAlign = "center"; g.save(); g.translate(dx + dw / 2, beltY - dh / 2 + h); g.rotate(-Math.PI / 2); g.fillText("SHIP", 0, 4); g.restore();
    }
    function drawBooth(time, d, flash) {
      const x = L.xi, by = L.beltY, top = H * 0.24, hw = Math.max(34, W * 0.055), open = d.inspect > 0;
      g.fillStyle = "#ced4da"; g.fillRect(x - hw, top + 10, 5, by - top - 10); g.fillRect(x + hw - 5, top + 10, 5, by - top - 10);
      g.fillStyle = open ? "#ff6b6b" : "#adb5bd"; g.beginPath(); g.moveTo(x - hw - 8, top + 14); g.lineTo(x, top - 8); g.lineTo(x + hw + 8, top + 14); g.closePath(); g.fill();
      g.fillStyle = "#fff"; for (let k = -3; k <= 3; k++) { g.beginPath(); g.arc(x + k * hw / 3.4, top + 14, hw / 7.5, 0, Math.PI); g.fill(); }
      const ly = by - L.u * 2.2;
      if (open) {
        g.strokeStyle = "#868e96"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, top + 16); g.lineTo(x, ly - 10); g.stroke();
        g.fillStyle = flash > 0 ? `rgba(255,236,153,${0.4 + 0.5 * flash})` : "rgba(208,235,255,.55)"; g.strokeStyle = "#495057"; g.lineWidth = 3;
        g.beginPath(); g.arc(x, ly, 10, 0, 7); g.fill(); g.stroke();
        if (flash > 0) { g.fillStyle = `rgba(255,236,153,${0.25 * flash})`; g.beginPath(); g.moveTo(x - 8, ly + 6); g.lineTo(x + 8, ly + 6); g.lineTo(x + L.u, by); g.lineTo(x - L.u, by); g.fill(); }
      } else tag("CLOSED", x, by - L.u * 2, "#fff", "#868e96", 11);
      label(`🔍 ${L.narrow ? "" : "Inspect "}${Math.round(d.inspect * 100)}%`, x, top - 14);
    }
    function drawInspectors(d, time) {
      if (!(d.inspect > 0)) return;
      const x = L.xi, hw = Math.max(34, W * 0.055), n = Math.max(1, Math.round(d.inspect * 4)), s = L.u * 1.6;
      for (let k = 0; k < n; k++) { const side = k % 2 ? 1 : -1, off = Math.floor(k / 2);
        person(x + side * (hw + s * 0.15 + off * s * 0.95), L.beltY + 6 + Math.sin(time / 400 + k) * 0.8, s, "#4dabf7", ["#f6d1b1", "#9a6643", "#e0ac84", "#7a4c33"][k], { hat: "#fff" }); }
    }
    function label(txt, x, y) { tag(txt, x, y, "rgba(255,255,255,.92)", C.ink, 11); }
    function drawBin(b, title, col, items, kind) {
      g.fillStyle = col; rr(g, b.x, b.y, b.w, b.h, 8); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(b.x + 4, b.y + 4, b.w - 8, 4);
      const per = Math.max(1, Math.floor((b.w - 8) / (L.u * 1.1)));
      for (let k = 0; k < items; k++) { const cx = b.x + 4 + L.u * 0.6 + (k % per) * L.u * 1.1, cy = b.y + b.h - 6 - Math.floor(k / per) * L.u * 0.55;
        if (cy < b.y + 26) break;
        if (kind === "rework") { g.fillStyle = "#ff8787"; rr(g, cx - L.u * 0.5, cy - L.u * 0.45, L.u, L.u * 0.45, 3); g.fill(); g.fillStyle = "#fff"; g.fillRect(cx - 1, cy - L.u * 0.45, 2, L.u * 0.45); }
        else { g.fillStyle = "#d9a066"; rr(g, cx - L.u * 0.45, cy - L.u * 0.5, L.u * 0.9, L.u * 0.5, 2); g.fill(); g.fillStyle = "#b07a43"; g.fillRect(cx - 1, cy - L.u * 0.5, 2, L.u * 0.5); } }
      tag(title, b.x + b.w / 2, b.y + 14, "#fff", C.ink, 10);
    }
    function drawCustomers(time, moods) {
      const c = L.cust; g.fillStyle = "#fff"; rr(g, c.x, c.y, c.w, c.h, 12); g.fill(); g.strokeStyle = "#ffd8a8"; g.lineWidth = 2; rr(g, c.x, c.y, c.w, c.h, 12); g.stroke();
      g.fillStyle = C.ink; g.font = `800 ${L.narrow ? 9 : 11}px Inter, sans-serif`; g.textAlign = "center"; g.fillText(L.narrow ? "BUYERS" : "CUSTOMERS", c.x + c.w / 2, c.y + 15);
      const s = Math.min(c.w / 2.6, (c.h - 24) / 3 / 1.6);
      for (let k = 0; k < 6; k++) { const cx = c.x + c.w * (k % 2 ? 0.72 : 0.28), cy = c.y + 24 + (Math.floor(k / 2) + 1) * (c.h - 24) / 3 - 4, md = moods[k];
        person(cx, cy, s, ["#f783ac", "#63e6be", "#ffd43b", "#74c0fc", "#b197fc", "#ffa94d"][k], ["#f6d1b1", "#c68a63", "#e0ac84", "#7a4c33", "#f1c6a0", "#9a6643"][k], { sad: md && md.sad > 0 });
        if (md && md.sad > 0) { g.font = `${Math.round(s * 0.6)}px sans-serif`; g.fillText("💢", cx + s * 0.45, cy - s * 1.35); }
        else if (md && md.happy > 0) { g.fillStyle = "#f03e3e"; g.font = `${Math.round(s * 0.55)}px sans-serif`; g.fillText("♥", cx + s * 0.45, cy - s * 1.3 - (1 - md.happy) * 6); g.fillStyle = C.ink; } }
    }
    function drawDefectMeter(d, shownRate) {
      const w = Math.min(190, W * 0.4), x = W - w - 8, y = 8, h = 26;
      g.fillStyle = "rgba(0,0,0,.08)"; rr(g, x + 1, y + 2, w, h, 13); g.fill(); g.fillStyle = "#fff"; rr(g, x, y, w, h, 13); g.fill();
      g.fillStyle = C.ink; g.font = "700 11px Inter, sans-serif"; g.textAlign = "left"; g.fillText(L.narrow ? "Defects" : "Defect rate", x + 10, y + 17);
      const bx = x + (L.narrow ? 56 : 78), bw = w - (L.narrow ? 56 : 78) - 50, f = clamp01(shownRate / 0.1);
      g.fillStyle = "#e9ecef"; rr(g, bx, y + 9, bw, 8, 4); g.fill();
      g.fillStyle = shownRate > 0.05 ? C.red : shownRate > 0.025 ? "#f08c00" : C.green; rr(g, bx, y + 9, Math.max(6, bw * f), 8, 4); g.fill();
      g.fillStyle = C.ink; g.font = "800 12px Inter, sans-serif"; g.textAlign = "right"; g.fillText((shownRate * 100).toFixed(1) + "%", x + w - 10, y + 17);
      void d;
    }
    function pill(txt, x, y, bg) { g.font = "700 12px Inter, sans-serif"; const w = g.measureText(txt).width + 18;
      g.fillStyle = "rgba(0,0,0,.08)"; rr(g, x + 1, y + 2, w, 26, 13); g.fill(); g.fillStyle = bg; rr(g, x, y, w, 26, 13); g.fill(); g.fillStyle = C.ink; g.textAlign = "left"; g.fillText(txt, x + 9, y + 17); }

    function draw(time, dt) {
      if (!L || !W) return;
      const d = cfg(), active = mode === "play" && t < 1, tt = mode === "preview" ? 0 : mode === "done" ? 1 : t;
      g.clearRect(0, 0, W, H);
      drawRoom(time, d);
      // bins under the belt
      let inBin = 0, inRet = 0, flash = 0; const moods = [];
      const ti = sim ? tInsp() : 0;
      if (sim && mode !== "preview") sim.toys.forEach((y) => {
        if (y.caught && tt >= y.t0 + ti + 0.03) inBin++;
        if (y.def && !y.caught && tt >= y.t0 + TRAVEL + 0.06) inRet++;
        if (y.insp && Math.abs(tt - (y.t0 + ti)) < 0.012) flash = Math.max(flash, 1 - Math.abs(tt - (y.t0 + ti)) / 0.012);
        const arr = tt - (y.t0 + TRAVEL);
        if (!y.caught && arr >= 0 && arr < 0.08) { const m = moods[y.cust] || (moods[y.cust] = { sad: 0, happy: 0 }); if (y.def) m.sad = 1; else m.happy = Math.max(m.happy, 1 - arr / 0.08); }
      });
      if (sim && mode !== "preview") { const p = progress(tt); inBin = Math.ceil(p.caught / BIN_UNIT); inRet = Math.ceil(p.returned / BIN_UNIT); }
      drawBin(L.bin, L.narrow ? "🔧 Rework" : "🔧 Rework (internal)", "#ffc9c9", inBin, "rework");
      drawBin(L.ret, L.narrow ? "↩ Returns" : "↩ Returns (external)", "#ffe3e3", inRet, "returns");
      drawMachine(time, active, d);
      drawBooth(time, d, flash);
      drawInspectors(d, time);
      drawBelt(time, active);
      drawCustomers(time, moods);
      // toys
      if (sim && mode !== "preview") sim.toys.forEach((y) => {
        const a = tt - y.t0; if (a < 0) return;
        const past = a >= ti, revealed = true;
        if (y.caught && past) { const f = (a - ti) / 0.03; if (f >= 1) return; toy(L.xi, L.beltY + ease(f) * (L.bin.y + 10 - L.beltY), y, { revealed: true }); return; }
        if (a < TRAVEL) { toy(L.bx0 + (L.bx1 - L.bx0) * a / TRAVEL, L.beltY, y, { revealed, checked: y.insp && past }); return; }
        if (y.def) { const f = (a - TRAVEL) / 0.06; if (f >= 1) return; // returned parcel flies back
          const c = L.cust, sx = c.x + c.w * 0.3, sy = c.y + c.h * 0.5, ex = L.ret.x + L.ret.w / 2, ey = L.ret.y + 8, e = ease(f);
          parcel(sx + (ex - sx) * e, sy + (ey - sy) * e - Math.sin(e * Math.PI) * H * 0.15, L.u); }
      });
      // overlays
      if (mode === "preview") pill(`📅 Month ${d.month}: set your plan`, 8, 8, "#fff");
      else { pill(tt >= 1 ? `✅ Month ${d.month} done` : `📅 Month ${d.month} · week ${Math.min(4, 1 + Math.floor(tt * 4))}`, 8, 8, tt >= 1 ? "#d3f9d8" : "#fff");
        g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(0, 0, W, 4); g.fillStyle = "#fcc419"; g.fillRect(0, 0, W * tt, 4); }
      drawDefectMeter(d, d.rate);
      if (confetti > 0 && mode === "done") { confetti -= dt / 1800; for (let k = 0; k < 24; k++) { const x = (k * 97 + time * 0.05) % W, y = ((k * 53) % 100) / 100 * H * 0.5 + (1 - confetti) * H * 0.4;
        g.fillStyle = TOY[k % TOY.length] + "cc"; g.fillRect(x, y, 5, 8); } }
      // progress callback (throttled to visible changes)
      if (onProgress && sim && mode !== "preview") { const key = Math.round(tt * 400); if (key !== lastProg) { lastProg = key; onProgress(progress(tt)); } }
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(64, now - (last || now)); last = now;
      if (mode === "play") { t = Math.min(1, t + dt * speed / BASE_MS); if (t >= 1) finish(); }
      draw(now, dt); raf = requestAnimationFrame(frame);
    }
    function finish() { t = 1; mode = "done"; const r = row, good = r && r.escaped < P.units * 0.02; confetti = good ? 1 : 0; lastProg = -1; const cb = onDone; onDone = null; if (cb) cb(); }

    const ro = new ResizeObserver(() => resize()); ro.observe(canvas.parentElement);
    return {
      ICONS, BIN_UNIT,
      start() { if (running) return; running = true; last = 0; if (!W) resize(); raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); ro.disconnect(); },
      preview(p) { mode = "preview"; pv = { ...pv, ...p }; sim = null; if (L) draw(performance.now(), 0); },
      playMonth(r, prog, cb) { row = r; mode = "play"; t = 0; onProgress = prog; onDone = cb; lastProg = -1; prepare(r); },
      showDone(r, prog) { row = r; mode = "done"; t = 1; onProgress = prog; lastProg = -1; confetti = 0; prepare(r); if (L) draw(performance.now(), 0); },
      skip() { if (mode === "play") finish(); },
      setSpeed(x) { speed = x; },
      get playing() { return mode === "play"; }
    };
  }
  window.ToyScene = ToyScene;
})();
