// Scoop Street Summer Fest: seeded M/M/s hour simulation + bright daytime canvas animation.
// The animation is one random hour for illustration; costs/score always come from QUEUE (exact formulas).
(function () {
  const KC = ["#ff4f8b", "#16a57a", "#f5a300", "#2f7cf6", "#ff6a1f", "#8f4fe0", "#e8336f", "#0f9b8e"]; // kiosk awnings
  const SHIRT = ["#ff5d8f", "#3d8bfd", "#ffb000", "#22b58a", "#9b5de5", "#ff7a2f", "#00a6c8", "#e63946", "#06c58f", "#f15bb5"];
  const MOODS = [[1, "😀", "under 1 min"], [3, "🙂", "1–3 min"], [6, "😐", "3–6 min"], [10, "😟", "6–10 min"], [Infinity, "😠", "over 10 min"]];
  const moodIdx = (w) => MOODS.findIndex((m) => w < m[0]);
  const faceFor = (w) => w < 1 ? "😀" : w < 3 ? "🙂" : w < 6 ? "😐" : w < 10 ? "😟" : w < 15 ? "😠" : "😡";
  const expo = (r, rate) => -Math.log(1 - r()) / rate;

  // One hour (0–60 min) of an M/M/s single line. A 60-minute warm-up at the same rates fills the line first,
  // so the hour starts "in progress". Arrivals and service times come from separate seeded streams tied to
  // the customer, so every staffing choice sees exactly the same crowd.
  function simHour(lambda, mu, s, seed, warm) {
    warm = warm == null ? 60 : warm;
    const rA = POM.rng(seed), rS = POM.rng(seed + 7919), lamM = lambda / 60, muM = mu / 60, cust = [];
    let t = -warm, id = 0;
    for (;;) { t += expo(rA, lamM); if (t >= 60) break; cust.push({ id: id++, arr: t, svc: expo(rS, muM) }); }
    const free = Array(s).fill(-Infinity);
    cust.forEach((c) => {
      let j = free.findIndex((f) => f <= c.arr);
      if (j < 0) { j = 0; for (let i = 1; i < s; i++) if (free[i] < free[j]) j = i; }
      c.srv = j; c.start = Math.max(c.arr, free[j]); c.dep = c.start + c.svc; free[j] = c.dep; c.wait = c.start - c.arr;
    });
    const inH = cust.filter((c) => c.arr >= 0), n = inH.length, series = [];
    let maxQ = 0;
    for (let x = 0; x <= 60.001; x += 0.5) { const q = cust.filter((c) => c.arr <= x && c.start > x).length; maxQ = Math.max(maxQ, q); series.push([x, q]); }
    return { cust, s, lambda, mu, n, series, maxQ, avgWait: n ? inH.reduce((a, c) => a + c.wait, 0) / n : 0,
      maxWait: n ? Math.max(...inH.map((c) => c.wait)) : 0, pctWait: n ? inH.filter((c) => c.wait > 0.05).length / n : 0 };
  }
  function statsAt(day, t) {
    const moods = [0, 0, 0, 0, 0]; let arrived = 0, waiting = 0, busy = 0, served = 0, wsum = 0, wn = 0;
    day.cust.forEach((c) => {
      if (c.arr >= 0 && c.arr <= t) arrived++;
      if (c.arr <= t && c.start > t) waiting++;
      if (c.start <= t && c.dep > t) busy++;
      if (c.dep <= t && c.dep >= 0) served++;
      if (c.arr >= 0 && c.start <= t) { wsum += c.wait; wn++; moods[moodIdx(c.wait)]++; }
    });
    return { arrived, waiting, busy, served, avgWait: wn ? wsum / wn : 0, moods };
  }

  // ---------- layouts ----------
  function layout(mobile, max_s) {
    if (!mobile) {
      const L = { W: 1000, H: 470, mobile, ground: 222, kiosks: [], rowsY: [334, 382, 430], perRow: 7, x0: 276, dx: 36, wheel: [190, 122, 78], sun: [54, 58] };
      for (let i = 0; i < max_s; i++) L.kiosks.push({ cx: 360 + i * 82, top: 112 });
      L.exit = (k) => [[k.cx + 18, 452], [L.W + 40, 452]];
      return L;
    }
    const L = { W: 520, H: 712, mobile, ground: 96, kiosks: [], rowsY: [586, 634, 682], perRow: 13, x0: 486, dx: 36, wheel: null, sun: [40, 46] };
    for (let i = 0; i < max_s; i++) L.kiosks.push({ cx: 80 + (i % 4) * 120, top: i < 4 ? 112 : 340 });
    L.exit = (k) => [[k.cx + 40, k.top + 196], [L.W + 40, k.top + 196]];
    return L;
  }
  const L_spot = (k) => [k.cx, k.top + 184];
  function slot(L, i) { const r = Math.floor(i / L.perRow), c = i % L.perRow, y = L.rowsY[r];
    const x = r % 2 === 0 ? L.x0 - c * L.dx : L.x0 - (L.perRow - 1 - c) * L.dx; return [x, y]; }

  // ---------- drawing helpers ----------
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function emoji(ctx, e, x, y, size) { ctx.font = `${size}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText(e, x, y); }
  function cloud(ctx, x, y, s) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 16 * s, 0, 7); ctx.arc(x + 18 * s, y - 9 * s, 20 * s, 0, 7); ctx.arc(x + 40 * s, y, 15 * s, 0, 7); ctx.rect(x, y - 2 * s, 40 * s, 16 * s); ctx.fill(); }
  function bunting(ctx, W, now, y0) {
    const n = Math.round(W / 34), sag = 12; ctx.strokeStyle = "#7a5a3a"; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= n; i++) { const x = i / n * W, y = y0 + Math.sin(i / n * Math.PI) * sag; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    for (let i = 0; i < n; i++) { const x = (i + .5) / n * W, y = y0 + Math.sin((i + .5) / n * Math.PI) * sag, sw = Math.sin(now / 500 + i) * 2;
      ctx.fillStyle = SHIRT[i % SHIRT.length]; ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.lineTo(x + sw, y + 20); ctx.closePath(); ctx.fill(); }
  }
  function sun(ctx, x, y, now) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(now / 6000); ctx.fillStyle = "#ffd23f";
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(30, -5); ctx.lineTo(46, 0); ctx.lineTo(30, 5); ctx.fill(); }
    ctx.restore(); const g = ctx.createRadialGradient(x - 6, y - 6, 4, x, y, 28); g.addColorStop(0, "#fff6b0"); g.addColorStop(1, "#ffc61a");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
  }
  function wheel(ctx, cx, cy, r, now, groundY) {
    ctx.strokeStyle = "#d9c7f5"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 44, groundY); ctx.lineTo(cx, cy); ctx.lineTo(cx + 44, groundY); ctx.stroke();
    ctx.strokeStyle = "#c3a6f0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    const a0 = now / 9000; ctx.lineWidth = 1.5;
    for (let i = 0; i < 10; i++) { const a = a0 + i * Math.PI / 5, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.strokeStyle = "#d9c7f5"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = SHIRT[i % SHIRT.length]; rr(ctx, x - 8, y, 16, 12, 4); ctx.fill(); }
    ctx.fillStyle = "#9b5de5"; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
  }
  function kiosk(ctx, k, i, open, prog, now) {
    const w = 76, x = k.cx - w / 2, top = k.top, c = KC[i];
    ctx.fillStyle = "rgba(60,40,10,.12)"; ctx.beginPath(); ctx.ellipse(k.cx, top + 172, 42, 7, 0, 0, 7); ctx.fill();
    // body
    ctx.fillStyle = "#fffdf7"; ctx.strokeStyle = "#ead9bd"; ctx.lineWidth = 2; rr(ctx, x + 4, top + 24, w - 8, 148, 6); ctx.fill(); ctx.stroke();
    // window
    if (open) {
      ctx.fillStyle = "#fff0c4"; ctx.fillRect(x + 10, top + 38, w - 20, 66);
      emoji(ctx, "🧑‍🍳", k.cx, top + 80 + Math.sin(now / 400 + i) * 1.5, 30);
      if (prog != null) { ctx.fillStyle = "#ffffff"; rr(ctx, x + 12, top + 42, w - 24, 8, 4); ctx.fill(); ctx.fillStyle = c; rr(ctx, x + 12, top + 42, Math.max(8, (w - 24) * prog), 8, 4); ctx.fill(); }
      else { ctx.fillStyle = "#1b7a4f"; ctx.font = "700 10px Fredoka, Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✓ FREE", k.cx, top + 47); }
    } else {
      ctx.fillStyle = "#cfd6df"; ctx.fillRect(x + 10, top + 38, w - 20, 66); ctx.strokeStyle = "#aeb8c5"; ctx.lineWidth = 1.5;
      for (let y = top + 44; y < top + 104; y += 7) { ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + w - 10, y); ctx.stroke(); }
      ctx.save(); ctx.translate(k.cx, top + 72); ctx.rotate(-0.12); ctx.fillStyle = "#fff"; ctx.strokeStyle = "#c2185b"; ctx.lineWidth = 2; rr(ctx, -26, -10, 52, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#a3124a"; ctx.font = "800 11px Fredoka, Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("CLOSED", 0, 1); ctx.restore();
    }
    // counter front
    ctx.fillStyle = open ? c : "#d9dee5"; rr(ctx, x + 4, top + 106, w - 8, 66, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x + 4, top + 112, w - 8, 6);
    if (open) emoji(ctx, i % 2 ? "🍋" : "🍦", k.cx, top + 140, 24); else emoji(ctx, "💤", k.cx, top + 140, 18);
    // awning (stripes + scallops)
    const n = 6, sw = w / n; for (let j = 0; j < n; j++) { ctx.fillStyle = j % 2 ? "#ffffff" : (open ? c : "#b8c0cb"); ctx.fillRect(x + j * sw, top + 6, sw, 22);
      ctx.beginPath(); ctx.arc(x + j * sw + sw / 2, top + 28, sw / 2, 0, Math.PI); ctx.fill(); }
    // sign
    ctx.fillStyle = open ? c : "#9aa3b0"; rr(ctx, k.cx - 17, top - 18, 34, 24, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "700 15px Fredoka, Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), k.cx, top - 5);
  }
  function person(ctx, x, y, id, face, extra, moving, now) {
    const b = moving ? Math.sin(now / 70 + id) * 2.2 : 0;
    ctx.fillStyle = "rgba(60,40,10,.16)"; ctx.beginPath(); ctx.ellipse(x, y + 19, 11, 4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#34405a"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.lineTo(x - 4 + b, y + 18); ctx.moveTo(x + 4, y + 8); ctx.lineTo(x + 4 - b, y + 18); ctx.stroke();
    ctx.fillStyle = SHIRT[id % SHIRT.length]; rr(ctx, x - 10, y - 5, 20, 16, 7); ctx.fill();
    emoji(ctx, face, x, y - 15 - Math.abs(b) * .5, 24);
    if (extra) emoji(ctx, extra, x + 14, y + 2, 15);
  }

  // ---------- the scene ----------
  function scene(canvas, o) {
    const L = layout(o.mobile, o.max_s), day = o.day; canvas.width = L.W; canvas.height = L.H;
    const ctx = canvas.getContext("2d"), pos = new Map(), leaving = new Map(), gone = new Set();
    const clouds = [[120, 52, 1], [520, 34, .8], [800, 70, 1.1]];
    let first = true;
    function draw(t, now, dt, label) {
      const W = L.W, H = L.H;
      // sky
      const g = ctx.createLinearGradient(0, 0, 0, L.ground); g.addColorStop(0, "#74cdfb"); g.addColorStop(1, "#d4f1ff"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, L.ground);
      sun(ctx, L.sun[0], L.sun[1], now);
      clouds.forEach(([x, y, s], i) => cloud(ctx, ((x + now * 0.012 * (1 + i * .3)) % (W + 160)) - 80, y, s));
      if (L.wheel) wheel(ctx, L.wheel[0], L.wheel[1], L.wheel[2], now, L.ground + 4);
      // grass + pavement
      ctx.fillStyle = "#86d86a"; ctx.fillRect(0, L.ground - 8, W, 14);
      ctx.fillStyle = "#fbe9c8"; ctx.fillRect(0, L.ground + 4, W, H - L.ground);
      ctx.strokeStyle = "#f2dcb3"; ctx.lineWidth = 1; for (let y = L.ground + 30; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      bunting(ctx, W, now, 6);
      // snake-line ropes
      const xmin = L.x0 - (L.perRow - 1) * L.dx, xmax = L.x0, ys = L.rowsY, half = (ys[1] - ys[0]) / 2;
      ctx.strokeStyle = "#e8336f"; ctx.lineWidth = 3;
      const rope = (x1, x2, y) => { ctx.beginPath(); ctx.moveTo(x1, y); ctx.quadraticCurveTo((x1 + x2) / 2, y + 5, x2, y); ctx.stroke(); [x1, x2].forEach((x) => { ctx.fillStyle = "#c9a227"; ctx.fillRect(x - 2, y - 14, 4, 18); ctx.beginPath(); ctx.arc(x, y - 15, 4, 0, 7); ctx.fill(); }); };
      rope(xmin - 20, xmax + 20, ys[0] - half);
      ys.forEach((y, r) => { if (r < ys.length - 1) rope(r % 2 === 0 ? xmin + 16 : xmin - 20, r % 2 === 0 ? xmax + 20 : xmax - 16, y + half); });
      rope(xmin + 16, xmax + 20, ys[ys.length - 1] + half);
      ctx.fillStyle = "#1d2b45"; ctx.font = "700 12px Fredoka, Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const sx = (xmin + xmax) / 2, sy = ys[0] - half - 24; ctx.fillStyle = "#fff"; rr(ctx, sx - 84, sy - 11, 168, 22, 11); ctx.fill(); ctx.fillStyle = "#1d2b45"; ctx.fillText("ONE LINE → next free counter", sx, sy);
      // kiosks
      const busyBy = new Array(L.kiosks.length).fill(null);
      day.cust.forEach((c) => { if (c.start <= t && c.dep > t) busyBy[c.srv] = c; });
      L.kiosks.forEach((k, i) => kiosk(ctx, k, i, i < day.s, busyBy[i] ? (t - busyBy[i].start) / busyBy[i].svc : null, now));
      // people targets
      const want = []; let q = 0, hidden = 0;
      day.cust.forEach((c) => {
        if (c.arr > t || gone.has(c.id)) return;
        if (c.start > t) { if (q < L.perRow * L.rowsY.length) want.push([c, slot(L, q), faceFor(t - c.arr), t - c.arr > 15 ? "💢" : null]); else hidden++; q++; }
        else if (c.dep > t) want.push([c, L_spot(L.kiosks[c.srv]), faceFor(c.wait), null]);
        else if (!leaving.has(c.id)) { if (first || t - c.dep > 6) { gone.add(c.id); return; } const p = pos.get(c.id) || L_spot(L.kiosks[c.srv]); leaving.set(c.id, { c, t0: now, path: [p, ...L.exit(L.kiosks[c.srv])] }); }
      });
      // leaving people (drawn first, behind)
      leaving.forEach((lv, id) => {
        const u = (now - lv.t0) / 1600; if (u >= 1) { leaving.delete(id); gone.add(id); pos.delete(id); return; }
        const segs = lv.path, n = segs.length - 1, f = u * n, si = Math.min(n - 1, Math.floor(f)), v = f - si;
        const x = segs[si][0] + (segs[si + 1][0] - segs[si][0]) * v, y = segs[si][1] + (segs[si + 1][1] - segs[si][1]) * v;
        person(ctx, x, y, lv.c.id, lv.c.wait < 8 ? "😋" : "😤", lv.c.id % 2 ? "🍋" : "🍦", true, now);
      });
      const step = 520 * dt;
      want.sort((a, b) => a[1][1] - b[1][1]).forEach(([c, [tx, ty], face, extra]) => {
        let p = pos.get(c.id); if (!p) p = first ? [tx, ty] : [-30, L.rowsY[L.rowsY.length - 1]];
        const dx = tx - p[0], dy = ty - p[1], d = Math.hypot(dx, dy), moving = d > 1;
        p = d <= step || o.snap ? [tx, ty] : [p[0] + dx / d * step, p[1] + dy / d * step]; pos.set(c.id, p);
        person(ctx, p[0], p[1], c.id, face, extra, moving, now);
      });
      first = false; o.snap = false;
      if (hidden) { const y = L.rowsY[L.rowsY.length - 1] + 2; ctx.fillStyle = "#e8336f"; rr(ctx, 4, y - 15, 92, 30, 15); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "700 13px Fredoka, Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(`+${hidden} more`, 50, y); }
      // clock pill
      ctx.fillStyle = "rgba(255,255,255,.92)"; rr(ctx, W - 186, 30, 174, 38, 19); ctx.fill();
      ctx.fillStyle = "#1d2b45"; ctx.font = "700 20px Fredoka, Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, W - 99, 50);
    }
    return { draw, L, snap() { o.snap = true; leaving.clear(); day.cust.forEach((c) => { if (c.dep <= 60) gone.add(c.id); }); } };
  }

  // small line-length chart drawn by hand (fast, bright)
  function lineChart(cv, day, t, lq, xlab) {
    const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, l = 34, r = 10, tp = 12, b = 22, ymax = Math.max(4, Math.ceil(day.maxQ * 1.15), Math.ceil(lq * 1.3));
    const X = (x) => l + x / 60 * (W - l - r), Y = (y) => H - b - y / ymax * (H - tp - b);
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fffaf0"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#f0dcc0"; ctx.lineWidth = 1; ctx.fillStyle = "#4d5a70"; ctx.font = "11px Inter, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    const stepY = Math.max(1, Math.ceil(ymax / 4)); for (let y = 0; y <= ymax; y += stepY) { ctx.beginPath(); ctx.moveTo(l, Y(y)); ctx.lineTo(W - r, Y(y)); ctx.stroke(); ctx.fillText(y, l - 5, Y(y)); }
    ctx.textAlign = "center"; ctx.textBaseline = "top"; [0, 30, 60].forEach((x) => ctx.fillText(xlab(x), X(x), H - b + 5));
    const pts = day.series.filter((p) => p[0] <= t + 1e-9);
    if (pts.length) { ctx.beginPath(); ctx.moveTo(X(0), Y(0)); pts.forEach(([x, y]) => ctx.lineTo(X(x), Y(y))); ctx.lineTo(X(pts[pts.length - 1][0]), Y(0)); ctx.closePath();
      ctx.fillStyle = "rgba(255,79,139,.22)"; ctx.fill(); ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.strokeStyle = "#e8336f"; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.setLineDash([6, 4]); ctx.strokeStyle = "#2f7cf6"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(l, Y(lq)); ctx.lineTo(W - r, Y(lq)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#1f5fc9"; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.font = "600 11px Inter, sans-serif"; ctx.fillText(`exact long-run average Lq = ${lq.toFixed(2)}`, W - r - 2, Y(lq) - 3);
  }

  // utilization gauge (semicircle) — zones are labelled in words too
  function gaugeSVG() {
    const arc = (a0, a1, col) => { const p = (a) => [100 + 80 * Math.cos(Math.PI * (1 - a)), 100 - 80 * Math.sin(Math.PI * (1 - a))]; const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return `<path d="M${x0} ${y0} A80 80 0 0 1 ${x1} ${y1}" stroke="${col}" stroke-width="18" fill="none"/>`; };
    return `<svg viewBox="0 0 200 146" class="gauge" role="img" aria-label="Utilization gauge">
      ${arc(0, .7, "#5fd39b")}${arc(.7, .85, "#ffd23f")}${arc(.85, 1, "#ff8a4c")}
      <text x="22" y="118" font-size="9" fill="#4d5a70">0%</text><text x="164" y="118" font-size="9" fill="#4d5a70">100%</text>
      <text x="40" y="44" font-size="9" fill="#1b7a4f" font-weight="700">calm</text><text x="120" y="30" font-size="9" fill="#8a5a00" font-weight="700">busy</text><text x="160" y="62" font-size="9" fill="#b2400b" font-weight="700">hectic</text>
      <g id="gNeedle" style="transform-origin:100px 100px;transform:rotate(-90deg);transition:transform .6s cubic-bezier(.3,1.6,.5,1)"><path d="M97 100 L100 30 L103 100 Z" fill="#1d2b45"/></g>
      <circle cx="100" cy="100" r="8" fill="#1d2b45"/><text id="gVal" x="100" y="136" text-anchor="middle" font-size="20" font-weight="700" fill="#1d2b45" font-family="Fredoka,Inter,sans-serif">–</text></svg>`;
  }
  function setGauge(root, rho) {
    const nd = root.querySelector("#gNeedle"), v = root.querySelector("#gVal"); if (!nd) return;
    if (rho == null) { nd.style.transform = "rotate(-90deg)"; v.textContent = "–"; nd.classList.remove("shake"); return; }
    const a = Math.min(1.04, rho) * 180 - 90; nd.style.transform = `rotate(${a}deg)`; v.textContent = Math.round(rho * 100) + "%";
    v.setAttribute("fill", rho >= 1 ? "#c2185b" : "#1d2b45"); nd.classList.toggle("shake", rho >= 1);
  }

  // cost seesaw: wages vs waiting cost, heavier side goes down
  function seesaw(el, wages, waiting, money) {
    const tot = wages + waiting, target = Math.max(-16, Math.min(16, (waiting - wages) / Math.max(1, tot) * 26)) * Math.PI / 180;
    el.innerHTML = `<svg viewBox="0 58 360 184" class="seesaw" role="img" aria-label="Cost seesaw: wages ${money(wages)} versus waiting ${money(waiting)}">
      <path d="M180 108 L154 190 L206 190 Z" fill="#ffb000"/><rect x="120" y="188" width="120" height="8" rx="4" fill="#e6a000"/>
      <g id="ssB"></g></svg>`;
    const g = el.querySelector("#ssB"), t0 = performance.now();
    const pan = (x, y, col, title, val, icon) => `<line x1="${x}" y1="${y}" x2="${x - 30}" y2="${y + 40}" stroke="#8c7a64"/><line x1="${x}" y1="${y}" x2="${x + 30}" y2="${y + 40}" stroke="#8c7a64"/>
      <path d="M${x - 40} ${y + 40} Q${x} ${y + 62} ${x + 40} ${y + 40} Z" fill="${col}"/>
      <text x="${x}" y="${y + 30}" text-anchor="middle" font-size="22">${icon}</text>
      <text x="${x}" y="${y + 78}" text-anchor="middle" font-size="12" font-weight="700" fill="#1d2b45" font-family="Inter,sans-serif">${title}</text>
      <text x="${x}" y="${y + 94}" text-anchor="middle" font-size="15" font-weight="700" fill="#1d2b45" font-family="Fredoka,Inter,sans-serif">${money(val)}</text>`;
    const step = (now) => {
      const u = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - u, 3) * Math.cos(u * 9) , a = target * e;
      const lx = 180 - 130 * Math.cos(a), ly = 108 - 130 * Math.sin(a), rx = 180 + 130 * Math.cos(a), ry = 108 + 130 * Math.sin(a);
      g.innerHTML = pan(lx, ly, "#9fd8ff", "Wages", wages, "🧑‍🍳") + pan(rx, ry, "#ffc2d6", "Waiting cost", waiting, "⏳") +
        `<line x1="${lx}" y1="${ly}" x2="${rx}" y2="${ry}" stroke="#1d2b45" stroke-width="7" stroke-linecap="round"/><circle cx="180" cy="108" r="6" fill="#fff" stroke="#1d2b45" stroke-width="3"/>`;
      if (u < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // single-counter illustration for the M/M/1 warm-up
  function oneCounterSVG(lambda, mu) {
    const ppl = ["🙂", "😐", "🙂"].map((f, i) => `<g transform="translate(${236 - i * 42},150)"><rect x="-10" y="-4" width="20" height="16" rx="7" fill="${SHIRT[i + 1]}"/><line x1="-4" y1="12" x2="-4" y2="22" stroke="#34405a" stroke-width="3.5" stroke-linecap="round"/><line x1="4" y1="12" x2="4" y2="22" stroke="#34405a" stroke-width="3.5" stroke-linecap="round"/><text x="0" y="-14" text-anchor="middle" font-size="24" dominant-baseline="middle">${f}</text></g>`).join("");
    const stripes = Array.from({ length: 6 }, (_, j) => `<rect x="${292 + j * 14}" y="42" width="14" height="22" fill="${j % 2 ? "#fff" : KC[0]}"/><circle cx="${299 + j * 14}" cy="64" r="7" fill="${j % 2 ? "#fff" : KC[0]}"/>`).join("");
    return `<svg viewBox="0 0 420 250" class="illo" role="img" aria-label="One counter with one line: customers arrive at rate lambda and are served at rate mu">
      <defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74cdfb"/><stop offset="1" stop-color="#d4f1ff"/></linearGradient></defs>
      <rect width="420" height="120" fill="url(#skyg)"/><rect y="112" width="420" height="10" fill="#86d86a"/><rect y="120" width="420" height="130" fill="#fbe9c8"/>
      <circle cx="40" cy="38" r="20" fill="#ffd23f"/>
      <rect x="296" y="60" width="76" height="140" rx="6" fill="#fffdf7" stroke="#ead9bd" stroke-width="2"/>${stripes}
      <rect x="302" y="72" width="64" height="58" fill="#fff0c4"/><text x="334" y="106" text-anchor="middle" font-size="30" dominant-baseline="middle">🧑‍🍳</text>
      <rect x="296" y="132" width="76" height="68" rx="6" fill="${KC[0]}"/><text x="334" y="168" text-anchor="middle" font-size="24" dominant-baseline="middle">🍦</text>
      <rect x="318" y="20" width="32" height="22" rx="8" fill="${KC[0]}"/><text x="334" y="35" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">1</text>
      ${ppl}
      <g transform="translate(274,178)"><rect x="-10" y="-4" width="20" height="16" rx="7" fill="${SHIRT[0]}"/><text x="0" y="-14" text-anchor="middle" font-size="24" dominant-baseline="middle">😀</text></g>
      <path d="M20 214 L130 214" stroke="#2f7cf6" stroke-width="4" marker-end="url(#ar)"/>
      <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#2f7cf6"/></marker><marker id="ar2" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#16a57a"/></marker></defs>
      <text x="20" y="236" font-size="13" font-weight="700" fill="#1f5fc9" font-family="Inter,sans-serif">arrive λ = ${lambda}/hr</text>
      <path d="M384 190 Q404 214 410 238" stroke="#16a57a" stroke-width="4" fill="none" marker-end="url(#ar2)"/>
      <text x="292" y="232" font-size="13" font-weight="700" fill="#127a5b" font-family="Inter,sans-serif">served μ = ${mu}/hr</text>
      <text x="410" y="210" font-size="18" text-anchor="end">🍦</text>
      <text x="196" y="112" text-anchor="middle" font-size="12" font-weight="700" fill="#1d2b45" font-family="Inter,sans-serif">the line (Lq, Wq)</text>
    </svg>`;
  }

  window.SCOOP = { KC, MOODS, faceFor, simHour, statsAt, scene, lineChart, gaugeSVG, setGauge, seesaw, oneCounterSVG };
})();
