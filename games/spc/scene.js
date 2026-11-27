// Control Chart Detective — "Sunny Squeeze" juice bottling line scene (Canvas 2D, original drawings).
// Each sample of n bottles is filled, rides the conveyor to the inspector's scale, is weighed,
// and its mean is "dropped" onto the x̄ chart below (onPoint callback reveals chart point k).
(function () {
  const JUICE = [["#ff9f1c", "#ffd08a"], ["#ff4f7b", "#ffb3c6"], ["#57c84d", "#c4f0b8"], ["#9b5de5", "#d9c2f7"], ["#ffbe0b", "#ffe79a"]];
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  // n illustrative bottle volumes with exactly the sample's mean and range
  function bottles(seed, mean, range, n) {
    let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const u = [0, 1]; while (u.length < n) u.push(0.15 + 0.7 * r());
    for (let i = u.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [u[i], u[j]] = [u[j], u[i]]; }
    const mu = u.reduce((a, b) => a + b, 0) / n, lo = mean - range * mu; return u.map((x) => lo + range * x);
  }

  function LineScene(canvas, o) {
    // o: { pts:[{mean,range}], n, target, sigma, juice, onPoint(k), onDone() }
    const g = canvas.getContext("2d"), N = o.pts.length, J = JUICE[(o.juice || 0) % JUICE.length];
    let W = 900, H = 260, raf = 0, last = performance.now(), t0 = last, clock = 0, speed = 1, revealed = 0, done = false;
    const PER = 800, TRAVEL = 1200, WEIGH = 400, EXIT = 520, S = {};
    const B = o.pts.map((p, k) => bottles(k + 1 + (o.juice || 0) * 31, p.mean, p.range, o.n));
    function layout() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, Math.round(canvas.clientWidth || 900)); H = W < 560 ? 230 : 260;
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + "px"; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      S.beltY = H - 62; S.bw = W < 560 ? 9 : 14; S.bh = W < 560 ? 32 : 44; S.gap = S.bw + (W < 560 ? 2 : 5);
      S.groupW = o.n * S.gap; S.fillX = W < 560 ? 44 : 90; S.scaleX = Math.round(W * (W < 560 ? 0.6 : 0.62));
    }
    function lvl(v) { return Math.max(0.12, Math.min(0.97, 0.62 + (v - o.target) / (4 * o.sigma) * 0.33)); }
    function bottle(x, y, v, a) {
      const w = S.bw, h = S.bh, neck = h * 0.22; g.save(); g.globalAlpha = a;
      g.fillStyle = "rgba(255,255,255,.75)"; g.strokeStyle = "#7aa7c7"; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(x + w * 0.32, y - h); g.lineTo(x + w * 0.68, y - h); g.lineTo(x + w * 0.68, y - h + neck); g.quadraticCurveTo(x + w, y - h + neck + 3, x + w, y - h + neck + 8);
      g.lineTo(x + w, y - 2); g.quadraticCurveTo(x + w, y, x + w - 2, y); g.lineTo(x + 2, y); g.quadraticCurveTo(x, y, x, y - 2); g.lineTo(x, y - h + neck + 8); g.quadraticCurveTo(x, y - h + neck + 3, x + w * 0.32, y - h + neck); g.closePath(); g.fill();
      g.save(); g.clip(); const fh = (h - neck - 4) * lvl(v); const jg = g.createLinearGradient(0, y - fh, 0, y); jg.addColorStop(0, J[1]); jg.addColorStop(0.25, J[0]); jg.addColorStop(1, J[0]);
      g.fillStyle = jg; g.fillRect(x, y - fh, w, fh); g.restore(); g.stroke();
      // target fill mark
      const ty = y - (h - neck - 4) * 0.62; g.strokeStyle = "#2b4a63"; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(x - 2, ty); g.lineTo(x + w + 2, ty); g.stroke(); g.setLineDash([]);
      g.fillStyle = J[0]; rr(g, x + w * 0.26, y - h - 4, w * 0.48, 5, 2); g.fill();
      g.restore();
    }
    function cloud(x, y, s) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, 18 * s, 9 * s, 0, 0, 7); g.ellipse(x + 14 * s, y - 5 * s, 13 * s, 9 * s, 0, 0, 7); g.ellipse(x - 13 * s, y - 2 * s, 10 * s, 7 * s, 0, 0, 7); g.fill(); }
    function fruit(x, y, r, kind) {
      if (kind === 0) { g.fillStyle = "#ff9f1c"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "#ffc15e"; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .3, 0, 7); g.fill(); }
      if (kind === 1) { g.fillStyle = "#ff4f7b"; g.beginPath(); g.moveTo(x - r, y - r * .4); g.quadraticCurveTo(x, y - r * 1.1, x + r, y - r * .4); g.quadraticCurveTo(x + r * .6, y + r, x, y + r * 1.1); g.quadraticCurveTo(x - r * .6, y + r, x - r, y - r * .4); g.fill();
        g.fillStyle = "#fff3b0"; for (let k = 0; k < 5; k++) g.fillRect(x - r * .5 + (k % 3) * r * .45, y - r * .1 + Math.floor(k / 3) * r * .45, 2, 2); }
      if (kind === 2) { g.fillStyle = "#ffe14d"; g.beginPath(); g.ellipse(x, y, r * 1.15, r * .8, -0.3, 0, 7); g.fill(); }
      g.fillStyle = "#57c84d"; g.beginPath(); g.ellipse(x + r * .2, y - r * 1.05, r * .45, r * .2, -0.5, 0, 7); g.fill();
    }
    function scene(tt) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#9fe0ff"); sky.addColorStop(0.55, "#e6f8ff"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const sx = W - 46, sy = 36; g.fillStyle = "#ffe14d"; g.beginPath(); g.arc(sx, sy, 20, 0, 7); g.fill();
      g.strokeStyle = "#ffd000"; g.lineWidth = 3; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + tt / 3000; g.beginPath(); g.moveTo(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26); g.lineTo(sx + Math.cos(a) * 34, sy + Math.sin(a) * 34); g.stroke(); }
      cloud(((tt / 45) % (W + 120)) - 60, 30, 1); cloud(((tt / 70 + W / 2) % (W + 120)) - 60, 54, 0.75);
      // factory wall with painted fruit
      g.fillStyle = "#fff1d0"; g.fillRect(0, 74, W, S.beltY - 74 + 30); g.fillStyle = "#ffd98a"; g.fillRect(0, 74, W, 8);
      for (let x = S.fillX + (W < 560 ? 34 : 52), k = 0; x < W - 60; x += W < 560 ? 70 : 96, k++) fruit(x + 20, 112, W < 560 ? 9 : 12, k % 3);
      g.fillStyle = "#ffd98a"; g.fillRect(0, S.beltY + 18, W, H - S.beltY);
      g.fillStyle = "#f5c66a"; for (let x = 0; x < W; x += 40) g.fillRect(x, S.beltY + 30, 20, 3);
      // conveyor
      g.fillStyle = "#4a5a6a"; rr(g, 6, S.beltY, W - 12, 12, 6); g.fill();
      g.fillStyle = "#7f93a6"; const off = (clock / 14) % 16; for (let x = 10 - off + 16; x < W - 12; x += 16) g.fillRect(x, S.beltY + 2, 7, 3);
      g.fillStyle = "#334250"; for (let x = 20; x < W - 12; x += 40) { g.beginPath(); g.arc(x, S.beltY + 14, 4, 0, 7); g.fill(); }
      g.fillStyle = "#99aabb"; g.fillRect(20, S.beltY + 12, 6, 18); g.fillRect(W - 26, S.beltY + 12, 6, 18);
      // filler machine
      const fw = W < 560 ? 64 : 92, fx = S.fillX - fw / 2, fy = 50, fb = S.beltY - S.bh - 14;
      g.fillStyle = "#ff8fab"; rr(g, fx, fy, fw, fb - fy, 12); g.fill(); g.fillStyle = "#ff6f96"; g.fillRect(fx, fb - 16, fw, 16);
      g.fillStyle = "#fff"; rr(g, fx + 8, fy + 10, fw - 16, 40, 10); g.fill();
      g.fillStyle = J[0]; const lv = 22 + Math.sin(tt / 500) * 4; rr(g, fx + 11, fy + 47 - lv, fw - 22, lv, 6); g.fill();
      g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(fx + 22, fy + 47 - lv + 6, 3, 0, 7); g.arc(fx + 34, fy + 47 - lv + 12, 2, 0, 7); g.fill();
      g.fillStyle = "#3a1f00"; g.font = `800 ${W < 560 ? 9 : 11}px Inter,sans-serif`; g.textAlign = "center"; g.fillText("FILLER", fx + fw / 2, fy + 66);
      g.fillStyle = "#7f93a6"; g.fillRect(S.fillX - 5, fb, 10, 8);
      // scale + inspector
      const scx = S.scaleX, pw = S.groupW + 16; g.fillStyle = "#49c6ff"; rr(g, scx - 8, S.beltY - 6, pw, 8, 3); g.fill();
      g.fillStyle = "#2b4a63"; rr(g, scx + pw / 2 - 46, S.beltY + 22, 92, 26, 6); g.fill();
      return { scx, pw };
    }
    function inspector(x, y, talk, txt) {
      const s = W < 560 ? 0.85 : 1; g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = "#57c84d"; rr(g, -11, -40, 22, 34, 8); g.fill(); g.fillStyle = "#3b4c66"; g.fillRect(-9, -8, 7, 10); g.fillRect(2, -8, 7, 10);
      g.fillStyle = "#e8b48f"; g.beginPath(); g.arc(0, -50, 10, 0, 7); g.fill();
      g.fillStyle = "#ffd000"; g.beginPath(); g.arc(0, -53, 11, Math.PI, 0); g.fill(); g.fillRect(-13, -54, 26, 3);
      g.fillStyle = "#222"; g.beginPath(); g.arc(-3.5, -50, 1.4, 0, 7); g.arc(3.5, -50, 1.4, 0, 7); g.fill();
      g.strokeStyle = "#7a3b1d"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, -47, 3, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.fillStyle = "#fff"; g.strokeStyle = "#a0855b"; rr(g, 8, -34, 13, 17, 2); g.fill(); g.stroke();
      g.restore();
      if (talk) { g.font = `800 ${W < 560 ? 10 : 12}px Inter,sans-serif`; const w = g.measureText(txt).width + 16, bx = Math.min(W - w - 6, x - w / 2), by = y - 92 * s;
        g.fillStyle = "#fff"; rr(g, bx, by, w, 22, 11); g.fill(); g.strokeStyle = "#49c6ff"; g.lineWidth = 2; g.stroke();
        g.fillStyle = "#2b4a63"; g.textAlign = "left"; g.fillText(txt, bx + 8, by + 15); }
    }
    function frame(now) {
      if (!canvas.isConnected) { cancelAnimationFrame(raf); raf = 0; return; }
      const dt = Math.min(64, now - last); last = now; const tt = now - t0;
      if (!done) clock += dt * speed;
      g.clearRect(0, 0, W, H); const { scx, pw } = scene(tt);
      const T = clock, startX = S.fillX - S.groupW / 2, endX = scx + 8, gx0 = W + 10;
      let weighing = -1;
      for (let k = 0; k < N; k++) {
        const ts = k * PER, l = T - ts; if (l < 0) break;
        let x, a = 1, lift = 0;
        if (l < TRAVEL) { x = startX + (endX - startX) * (l / TRAVEL); if (l < 260) lift = 0; }
        else if (l < TRAVEL + WEIGH) { x = endX; weighing = k; }
        else if (l < TRAVEL + WEIGH + EXIT) { const e = (l - TRAVEL - WEIGH) / EXIT; x = endX + (gx0 - endX) * e; a = 1 - e * 0.6; }
        else continue;
        // filling: bottles rise from empty at the filler for the first 260 ms
        B[k].forEach((v, j) => { const fillT = Math.min(1, l / 260); bottle(x + j * S.gap, S.beltY - 1 - lift, l < 260 ? o.target - (1 - fillT) * 12 * o.sigma : v, a); });
        if (l >= TRAVEL + WEIGH * 0.5 && k >= revealed) { revealed = k + 1; o.onPoint && o.onPoint(k); }
        // the mean "drops" onto the chart below
        const dl = l - TRAVEL - WEIGH * 0.5; if (dl > 0 && dl < 700) { const e = dl / 700; g.globalAlpha = 1 - e; g.fillStyle = J[0]; g.strokeStyle = "#fff"; g.lineWidth = 2;
          g.beginPath(); g.arc(scx + pw / 2, S.beltY + 56 + e * 30, 7, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; }
      }
      const cur = weighing >= 0 ? weighing : Math.min(N, revealed) - 1;
      g.font = `700 ${W < 560 ? 10 : 12}px ui-monospace,Menlo,Consolas,monospace`; g.fillStyle = "#8ff0a4"; g.textAlign = "center";
      g.fillText(cur >= 0 ? `${o.pts[cur].mean.toFixed(1)} ml` : "--- ml", scx + pw / 2, S.beltY + 39);
      inspector(Math.min(W - 24, scx + pw + (W < 560 ? 14 : 26)), S.beltY - 4, weighing >= 0, weighing >= 0 ? `Sample ${weighing + 1}: x̄ = ${o.pts[weighing].mean.toFixed(1)} ml` : "");
      g.font = `800 ${W < 560 ? 11 : 13}px Inter,sans-serif`; g.fillStyle = "#3a1f00"; g.textAlign = "left";
      const hx = W < 560 ? 10 : S.fillX + 60; g.fillText(`Sample ${Math.min(N, revealed)} / ${N}`, hx, 22);
      g.font = `600 ${W < 560 ? 9 : 11}px Inter,sans-serif`; g.fillStyle = "#5a4a2a"; g.fillText(`n = ${o.n} bottles per sample · dashed mark = ${o.target} ml target`, hx, 38);
      if (done) { const t = "✔ Run complete: study the charts below"; g.font = `800 ${W < 560 ? 11 : 13}px Inter,sans-serif`; const w = g.measureText(t).width + 24;
        g.fillStyle = "#2f8a26"; rr(g, (W - w) / 2, S.beltY - 46, w, 26, 13); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(t, W / 2, S.beltY - 28); }
      if (!done && revealed >= N && T > (N - 1) * PER + TRAVEL + WEIGH + EXIT) { done = true; o.onDone && o.onDone(); }
      raf = requestAnimationFrame(frame);
    }
    layout(); const ro = new ResizeObserver(layout); ro.observe(canvas); raf = requestAnimationFrame(frame);
    return {
      speed(s) { speed = s; },
      finish() { if (done) return; clock = (N - 1) * PER + TRAVEL + WEIGH + EXIT + 1; for (let k = revealed; k < N; k++) o.onPoint && o.onPoint(k); revealed = N; done = true; o.onDone && o.onDone(); },
      get done() { return done; },
      stop() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); }
    };
  }
  window.LineScene = LineScene;
})();
