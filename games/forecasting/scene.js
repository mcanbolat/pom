// Forecasting Contest — "Brewed Awakening" sunny café scene (Canvas 2D, original drawings).
// The café brews the forecast number of cups (rack fills), customers arrive (actual demand),
// leftover cups (over-forecast) or a line of missed customers (under-forecast) are shown.
(function () {
  const COL = { wall: "#ffe7cc", wall2: "#ffd9b0", floor: "#f6c98d", plank: "#e8b06c", awnA: "#ff6b4a", awnB: "#fff7ee",
    sky: "#8fd7ff", sky2: "#c9eeff", sun: "#ffd23f", board: "#2f4f46", wood: "#b8733d", wood2: "#9a5d2e",
    counter: "#2bb5a0", counter2: "#1f9784", cup: "#ffffff", sleeve: ["#ff6b4a", "#ffc93c", "#2bb5a0", "#e2557d", "#6cc4ff"],
    ink: "#3b2516", chalk: ["#fff7d6", "#ffb3c7", "#a8f0ff", "#ffe27a"] };
  const SKIN = ["#f5d0b5", "#e8b48f", "#c98e63", "#a06a43", "#7a4b2c", "#ffdcc2"];
  const SHIRT = ["#ff6b4a", "#2bb5a0", "#6c8cff", "#e2557d", "#ffb020", "#8bc34a", "#b06cff", "#00a6d6"];

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

  function CafeScene(canvas) {
    const g = canvas.getContext("2d");
    let W = 600, H = 300, raf = 0, t0 = performance.now(), last = t0;
    let mode = "idle", preview = null, month = 0, speed = 1, clock = 0, onDone = null, play = null, confetti = [];
    const S = {};

    function layout() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, Math.round(canvas.clientWidth || canvas.parentNode.clientWidth || 600));
      H = W < 520 ? 280 : 340;
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + "px";
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      S.floorY = Math.round(H * 0.70);
      S.rackX = 12; S.rackW = Math.round(W * (W < 520 ? 0.47 : 0.42)); S.rackY = 48; S.rackH = S.floorY - 34 - S.rackY;
      S.cw = W < 520 ? 17 : 22; S.ch = S.cw + 6;
      S.cols = Math.min(10, Math.floor((S.rackW - 16) / S.cw)); S.rackW = S.cols * S.cw + 16; S.rows = Math.max(3, Math.floor((S.rackH - 8) / S.ch));
      S.cap = S.cols * S.rows;
      S.counterX = S.rackX + S.rackW + 16;
      S.doorX = W - (W < 520 ? 52 : 70); S.doorW = W < 520 ? 42 : 54;
      S.boardX = S.counterX + 6; S.boardW = Math.max(90, S.doorX - S.boardX - 14); S.boardY = 34; S.boardH = Math.min(118, S.floorY - 70);
    }
    // pick a "cups per icon" unit so the rack holds max(F, A)
    function unitFor(n) { const opts = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]; for (const u of opts) if (Math.ceil(n / u) <= S.cap) return u; return 1000; }
    function cupPos(i) { const c = i % S.cols, r = Math.floor(i / S.cols); return [S.rackX + 8 + c * S.cw, S.rackY + S.rackH - 6 - (r + 1) * S.ch + 4]; }

    function drawCup(x, y, s, sleeve, alpha, steam, tt) {
      g.save(); g.globalAlpha = alpha;
      const w = s * 0.72, h = s * 0.82;
      g.fillStyle = COL.cup; g.strokeStyle = "#c9a98a"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.86, y + h); g.lineTo(x + w * 0.14, y + h); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = sleeve; g.fillRect(x + w * 0.08, y + h * 0.38, w * 0.84, h * 0.3);
      g.fillStyle = "#7a4a2a"; rr(g, x - 1, y - 3, w + 2, 4, 2); g.fill();
      if (steam) { g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.5; g.beginPath();
        const sx = x + w / 2, o = Math.sin(tt / 300 + x) * 2; g.moveTo(sx, y - 4); g.quadraticCurveTo(sx + 3 + o, y - 8, sx, y - 12); g.stroke(); }
      g.restore();
    }
    function drawPerson(x, y, seed, mood, alpha, holding, bob) {
      g.save(); g.globalAlpha = alpha; const sc = W < 520 ? 0.82 : 1;
      g.translate(x, y + bob); g.scale(sc, sc);
      g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.ellipse(0, 2 - bob / sc, 11, 3, 0, 0, 7); g.fill();
      g.fillStyle = SHIRT[seed % SHIRT.length]; rr(g, -9, -30, 18, 28, 7); g.fill();
      g.fillStyle = "#4a5a7a"; g.fillRect(-7, -6, 5, 7); g.fillRect(2, -6, 5, 7);
      g.fillStyle = SKIN[(seed * 7) % SKIN.length]; g.beginPath(); g.arc(0, -38, 9, 0, 7); g.fill();
      g.fillStyle = ["#3b2516", "#f0c04a", "#7a3b1d", "#1d1d2b", "#c0582a"][(seed * 3) % 5]; g.beginPath(); g.arc(0, -41, 9, Math.PI, 0); g.fill();
      g.fillStyle = "#222"; g.beginPath(); g.arc(-3, -38, 1.3, 0, 7); g.arc(3, -38, 1.3, 0, 7); g.fill();
      g.strokeStyle = "#5a2a1a"; g.lineWidth = 1.4; g.beginPath();
      if (mood > 0) g.arc(0, -35.5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); else g.arc(0, -31.5, 3, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
      if (holding) drawCup(-16, -22, 12, COL.sleeve[seed % 5], 1, false, 0);
      g.restore();
    }
    function chalk(txt, x, y, size, col, align) { g.font = `700 ${size}px "Comic Sans MS","Chalkboard SE","Marker Felt",Inter,sans-serif`; g.fillStyle = col; g.textAlign = align || "center"; g.fillText(txt, x, y); }

    function background(tt) {
      // wall + floor
      const wg = g.createLinearGradient(0, 0, 0, S.floorY); wg.addColorStop(0, COL.wall); wg.addColorStop(1, COL.wall2);
      g.fillStyle = wg; g.fillRect(0, 0, W, S.floorY);
      g.fillStyle = COL.floor; g.fillRect(0, S.floorY, W, H - S.floorY);
      g.strokeStyle = COL.plank; g.lineWidth = 1; for (let y = S.floorY + 14; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      // window with sky + sun (behind the door area)
      const wy = 34;
      // door with a sunny view
      g.fillStyle = "#8fd7ff"; rr(g, S.doorX, wy, S.doorW, S.floorY - wy, 6); g.fill();
      const sg = g.createLinearGradient(0, wy, 0, S.floorY); sg.addColorStop(0, COL.sky); sg.addColorStop(1, COL.sky2); g.fillStyle = sg; rr(g, S.doorX + 5, wy + 5, S.doorW - 10, S.floorY - wy - 30, 4); g.fill();
      g.save(); g.beginPath(); rr(g, S.doorX + 5, wy + 5, S.doorW - 10, S.floorY - wy - 30, 4); g.clip();
      const sx = S.doorX + S.doorW * 0.62, sy = wy + 26;
      g.fillStyle = COL.sun; g.beginPath(); g.arc(sx, sy, 11, 0, 7); g.fill();
      g.strokeStyle = COL.sun; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + tt / 2500; g.beginPath(); g.moveTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14); g.lineTo(sx + Math.cos(a) * 19, sy + Math.sin(a) * 19); g.stroke(); }
      g.fillStyle = "#fff"; const cxo = ((tt / 60) % (S.doorW + 40)) - 20; g.beginPath(); g.ellipse(S.doorX + cxo, wy + 52, 10, 5, 0, 0, 7); g.ellipse(S.doorX + cxo + 8, wy + 49, 8, 5, 0, 0, 7); g.fill();
      g.fillStyle = "#7cd67c"; g.fillRect(S.doorX, S.floorY - 34, S.doorW, 10);
      g.restore();
      g.strokeStyle = "#ff6b4a"; g.lineWidth = 4; rr(g, S.doorX, wy, S.doorW, S.floorY - wy, 6); g.stroke();
      g.fillStyle = "#fff"; rr(g, S.doorX + 6, S.floorY - 24, S.doorW - 12, 14, 3); g.fill();
      g.font = `800 ${W < 520 ? 8 : 9}px Inter,sans-serif`; g.fillStyle = "#e2462a"; g.textAlign = "center"; g.fillText("OPEN", S.doorX + S.doorW / 2, S.floorY - 14);
      // awning
      const n = Math.ceil(W / 28); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? COL.awnB : COL.awnA; g.fillRect(i * 28, 0, 28, 16); g.beginPath(); g.arc(i * 28 + 14, 16, 14, 0, Math.PI); g.fill(); }
      // rack (wooden shelves)
      g.fillStyle = "#fff3e3"; rr(g, S.rackX, S.rackY - 4, S.rackW, S.rackH + 8, 8); g.fill();
      g.strokeStyle = COL.wood; g.lineWidth = 3; rr(g, S.rackX, S.rackY - 4, S.rackW, S.rackH + 8, 8); g.stroke();
      g.fillStyle = COL.wood; for (let r = 0; r < S.rows; r++) { const y = S.rackY + S.rackH - 6 - r * S.ch + 4; g.fillRect(S.rackX + 4, y, S.rackW - 8, 2.5); }
      // counter
      const cy = S.floorY - 30;
      g.fillStyle = COL.counter; rr(g, 4, cy, S.counterX + 8, S.floorY - cy + 8, 6); g.fill();
      g.fillStyle = COL.counter2; for (let x = 16; x < S.counterX; x += 22) g.fillRect(x, cy + 10, 10, S.floorY - cy - 6);
      g.fillStyle = "#ffcf5a"; rr(g, 0, cy - 6, S.counterX + 16, 8, 4); g.fill();
      // espresso machine at counter end
      const ex = S.counterX - 26, ey = cy - 30;
      g.fillStyle = "#ff8f6b"; rr(g, ex, ey, 30, 26, 5); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(ex + 15, ey + 10, 5, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 2; for (let k = 0; k < 2; k++) { const o = Math.sin(tt / 280 + k * 2) * 3; g.beginPath(); g.moveTo(ex + 10 + k * 10, ey - 2); g.quadraticCurveTo(ex + 14 + k * 10 + o, ey - 10, ex + 10 + k * 10, ey - 18); g.stroke(); }
      // chalkboard
      if (S.boardW > 60) {
        g.fillStyle = COL.wood2; rr(g, S.boardX - 4, S.boardY - 4, S.boardW + 8, S.boardH + 8, 6); g.fill();
        g.fillStyle = COL.board; rr(g, S.boardX, S.boardY, S.boardW, S.boardH, 4); g.fill();
      }
    }
    function board(lines) {
      if (S.boardW <= 60) return;
      const cx = S.boardX + S.boardW / 2, big = W < 520 ? 11 : 16;
      lines.forEach((l, i) => chalk(l[0], cx, S.boardY + 20 + i * (big + 7), l[2] || (i === 0 ? big - 2 : big), l[1] || COL.chalk[i % 4]));
    }

    function frame(now) {
      if (!canvas.isConnected) { cancelAnimationFrame(raf); raf = 0; return; }
      const dt = Math.min(64, now - last); last = now; const tt = now - t0;
      if (mode === "play") clock += dt * speed;
      g.clearRect(0, 0, W, H); background(tt);
      if (mode === "idle") drawIdle(tt); else drawPlay(tt);
      // confetti
      confetti = confetti.filter((p) => p.y < H + 10); confetti.forEach((p) => { p.x += p.vx * dt / 16; p.y += p.vy * dt / 16; p.vy += 0.05; p.a += 0.1;
        g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-3, -2, 6, 4); g.restore(); });
      raf = requestAnimationFrame(frame);
    }
    function drawIdle(tt) {
      const v = preview;
      board([["Month " + month, COL.chalk[3]], ["How many cups", COL.chalk[0], W < 520 ? 11 : 13], ["should we brew?", COL.chalk[0], W < 520 ? 11 : 13], [v != null ? "☕ " + Math.round(v) : "?", COL.chalk[2]]]);
      if (v != null && v > 0) {
        const u = unitFor(v), n = Math.min(S.cap, Math.round(v / u));
        for (let i = 0; i < n; i++) { const [x, y] = cupPos(i); drawCup(x, y, S.cw - 2, COL.sleeve[i % 5], 0.45, false, tt); }
        rackLabel(W < 520 ? `Plan: ${n} cups (1 cup = ${u})` : `Plan: ${Math.round(v)} → ${n} cups (1 cup = ${u})`);
      } else rackLabel("Rack is empty");
      // a barista behind the counter
      drawPerson(S.counterX - 46, S.floorY - 26, 4, 1, 1, false, Math.sin(tt / 400) * 1.2);
    }
    function rackLabel(t) { g.font = `700 ${W < 520 ? 10 : 12}px Inter,sans-serif`; g.fillStyle = COL.ink; g.textAlign = "left"; g.fillText(t, S.rackX + 2, S.rackY - 10 + (S.rackY > 40 ? 0 : 0)); }

    function drawPlay(tt) {
      const p = play, T = clock;
      // phase 1: brew (cups pop in)
      const nBrewShown = T >= p.tBrew ? p.nCups : Math.floor(p.nCups * T / p.tBrew);
      // phase 2: customers
      let served = 0, missed = 0;
      const people = [];
      for (let i = 0; i < p.nCust; i++) {
        const ts = p.tBrew + 150 + i * p.gap, local = T - ts; if (local < 0) continue;
        const walk = 700, xc = S.counterX + 14, x0 = W + 14, y = S.floorY + 26;
        if (local < walk) { people.push([x0 + (xc + 6 - x0) * ease(local / walk), y, i, 1, 1, false, Math.abs(Math.sin(local / 90)) * -2.5]); continue; }
        if (i < p.nCups) { served++; const out = (local - walk) / 700; if (out < 1) people.push([xc + 6 + out * (W - xc), y + 16, i, 1, 1 - out, true, Math.abs(Math.sin(local / 90)) * -2.5]); }
        else { missed++; const j = i - p.nCups, sp = Math.min(22, (S.doorX - xc - 10) / Math.max(1, p.nCust - p.nCups)); const tx = xc + 12 + j * sp, k = Math.min(1, (local - walk) / 400);
          people.push([xc + 6 + (tx - xc - 6) * ease(k), y - 4 + (j % 2) * 6, i, -1, 1, false, 0]); }
      }
      // rack cups: brewed minus served (taken from the end)
      const onRack = Math.max(0, nBrewShown - served), allDone = T >= p.tEnd;
      for (let i = 0; i < onRack; i++) { const [x, y] = cupPos(i); drawCup(x, y, S.cw - 2, COL.sleeve[i % 5], 1, i % 7 === 0, tt);
        if (allDone && p.left > 0 && i >= onRack - Math.max(0, p.nCups - p.nCust) ) { g.fillStyle = "rgba(108,196,255,.45)"; rr(g, x - 2, y - 5, S.cw, S.ch - 1, 4); g.fill();
          g.strokeStyle = "#1c7fc0"; g.lineWidth = 1.5; g.setLineDash([3, 2]); rr(g, x - 2, y - 5, S.cw, S.ch - 1, 4); g.stroke(); g.setLineDash([]); } }
      rackLabel(T < p.tBrew ? `Brewing… ${Math.round(p.F * Math.min(1, T / p.tBrew))}` : W < 520 ? `On rack: ${onRack} (1 cup = ${p.u})` : `Brewed ${Math.round(p.F)} · on rack ${onRack} cups (1 cup = ${p.u})`);
      drawPerson(S.counterX - 46, S.floorY - 26, 4, 1, 1, false, Math.sin(tt / 200) * 1.5);
      people.sort((a, b) => a[1] - b[1]).forEach((q) => drawPerson(q[0], q[1], q[2], q[3], q[4], q[5], q[6]));
      if (missed > 0) { const xc = S.counterX + 14, txt = `😞 ${missed} customer${missed > 1 ? "s" : ""} missed out`; g.font = `800 ${W < 520 ? 10 : 12}px Inter,sans-serif`;
        const w = g.measureText(txt).width + 16, y = S.floorY + 36, lx = Math.min(xc, W - 6 - w); g.fillStyle = "#ffe1d8"; rr(g, lx, y, w, 18, 9); g.fill(); g.strokeStyle = "#e2462a"; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = "#a3260f"; g.textAlign = "left"; g.fillText(txt, lx + 8, y + 13); }
      const servedUnits = Math.round(Math.min(p.A, served * p.u)), demandUnits = Math.round(Math.min(p.A, (served + missed) * p.u));
      const soldOut = served >= p.nCups && missed > 0;
      board([["Month " + month, COL.chalk[3]], [`Brewed: ${Math.round(p.F)}`, COL.chalk[0]], [`Customers: ${T >= p.tEnd ? p.A : demandUnits}`, COL.chalk[2]],
        [soldOut ? "SOLD OUT!" : T >= p.tEnd ? (p.left > 0 ? `Leftover: ${Math.round(p.F - p.A)}` : "Just right!") : "Serving…", soldOut ? "#ffb3c7" : COL.chalk[3]]]);
      if (T >= p.tEnd) { if (!p.fired) { p.fired = true; finish(); } banner(); }
    }
    function banner() {
      const p = play, e = p.A - p.F, txt = p.great ? (e ? `☀ Best barista this month! (${e > 0 ? "under" : "over"} by ${Math.round(Math.abs(e))})` : "☀ Spot on!") : e > 0 ? `Under by ${Math.round(e)} · customers missed out` : e < 0 ? `Over by ${Math.round(-e)} · leftover cups` : "Spot on!";
      g.font = `800 ${W < 520 ? 13 : 16}px Inter,sans-serif`; const w = g.measureText(txt).width + 26, x = (W - w) / 2, y = H - 30;
      g.fillStyle = p.great ? "#2bb5a0" : e > 0 ? "#ff6b4a" : "#ffb020"; rr(g, x, y, w, 24, 12); g.fill();
      g.fillStyle = p.great || e > 0 ? "#fff" : "#3b2516"; g.textAlign = "center"; g.fillText(txt, W / 2, y + 17);
    }
    function finish() {
      if (play.great) for (let i = 0; i < 70; i++) confetti.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * 0.45, vx: (Math.random() - .5) * 6, vy: -Math.random() * 4 - 1, a: Math.random() * 6, c: ["#ff6b4a", "#ffc93c", "#2bb5a0", "#e2557d", "#6cc4ff"][i % 5] });
      const cb = onDone; onDone = null; if (cb) cb();
    }

    layout();
    const ro = new ResizeObserver(() => layout()); ro.observe(canvas);
    raf = requestAnimationFrame(frame);
    return {
      setMonth(m) { month = m; },
      preview(v) { preview = isFinite(v) ? v : null; },
      play(F, A, great, cb) {
        const u = unitFor(Math.max(F, A)), nCups = Math.round(F / u), nCust = Math.round(A / u);
        const gap = Math.min(220, 2600 / Math.max(1, nCust)), tBrew = 1600;
        play = { F, A, u, nCups, nCust, gap, tBrew, tEnd: tBrew + 150 + nCust * gap + 900, left: nCups - nCust, great, fired: false };
        mode = "play"; clock = 0; onDone = cb;
      },
      speed(s) { speed = s; },
      skip() { if (play) clock = play.tEnd + 1000; },
      stop() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); }
    };
  }
  window.CafeScene = CafeScene;
})();
