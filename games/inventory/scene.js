// Order Up! — animated campus-store scene (Canvas 2D, original drawings only).
// Top strip: the supply road (delivery trucks = orders in the pipeline, placed by weeks until arrival).
// Bottom: the store floor (shelf of hoodies = on-hand stock, customers buying or leaving empty-handed).
(function () {
  const W = 640, H = 480, ROAD_Y = 122, FLOOR_Y = 452, DOCK_X = 92, DEPOT_X = 520;
  const HOOD = ["#ff6b6b", "#ffc93c", "#2ec4b6", "#4d8df7", "#a97bf0", "#ff9f43", "#38c172", "#ff7eb6"];
  const SHIRT = ["#ff8a5c", "#4d8df7", "#2ec4b6", "#a97bf0", "#ffc93c", "#ff6b9d", "#38c172", "#5bc0eb"];
  const SKIN = ["#f6d1b1", "#e8b58f", "#c98e64", "#9b6a46", "#6e4a33"];
  const HAIR = ["#3b2a20", "#7a4b2a", "#d9a441", "#1d1d1d", "#b5542f"];
  const SHELF = { x0: 42, boards: [262, 332, 402], per: 20, dx: 19 };  // 60 hoodie icons, 10 hoodies each
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function hoodie(c, x, y, w, col) {               // x, y = bottom centre
    const h = w * 1.05;
    c.fillStyle = col; c.strokeStyle = "rgba(0,0,0,.22)"; c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x - w * .32, y); c.lineTo(x - w * .32, y - h * .55); c.lineTo(x - w * .5, y - h * .3); c.lineTo(x - w * .5, y - h * .62);
    c.quadraticCurveTo(x - w * .42, y - h * .8, x - w * .2, y - h * .82); c.lineTo(x + w * .2, y - h * .82);
    c.quadraticCurveTo(x + w * .42, y - h * .8, x + w * .5, y - h * .62); c.lineTo(x + w * .5, y - h * .3); c.lineTo(x + w * .32, y - h * .55); c.lineTo(x + w * .32, y); c.closePath();
    c.fill(); c.stroke();
    c.beginPath(); c.arc(x, y - h * .82, w * .2, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,.35)"; rr(c, x - w * .17, y - h * .32, w * .34, h * .16, 2); c.fill();
  }
  function cloud(c, x, y, s) {
    c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath();
    c.arc(x, y, 14 * s, 0, 7); c.arc(x + 16 * s, y - 8 * s, 17 * s, 0, 7); c.arc(x + 34 * s, y, 13 * s, 0, 7); c.arc(x + 17 * s, y + 4 * s, 13 * s, 0, 7); c.fill();
  }
  function truck(c, x, y, q, col, tag, t, alpha) {  // x = centre, y = road line; faces left
    c.save(); c.globalAlpha = alpha == null ? 1 : alpha; const b = Math.sin(t * 9 + x) * .6;
    c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(x, y + 3, 50, 5, 0, 0, 7); c.fill();
    rr(c, x - 22, y - 46 + b, 70, 38, 6); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#2b3a55"; c.lineWidth = 2; c.stroke();
    c.fillStyle = col; c.fillRect(x - 22, y - 22 + b, 70, 7);
    rr(c, x - 50, y - 34 + b, 30, 26, 6); c.fillStyle = col; c.fill(); c.stroke();
    c.fillStyle = "#cdeeff"; rr(c, x - 46, y - 30 + b, 14, 11, 3); c.fill();
    c.fillStyle = "#2b3a55"; [x - 36, x + 30].forEach((wx) => { c.beginPath(); c.arc(wx, y - 6, 8, 0, 7); c.fill(); c.fillStyle = "#e6e9ef"; c.beginPath(); c.arc(wx, y - 6, 3, 0, 7); c.fill(); c.fillStyle = "#2b3a55"; });
    c.fillStyle = "#2b3a55"; c.font = "800 20px Fredoka, Inter, sans-serif"; c.textAlign = "center"; c.fillText(q, x + 13, y - 28 + b);
    if (tag) {
      c.font = "700 14px Inter, sans-serif"; const tw = c.measureText(tag).width + 14;
      rr(c, x + 13 - tw / 2, y - 72, tw, 21, 10); c.fillStyle = tag === "NEW!" ? "#ffc93c" : "#2b3a55"; c.fill();
      c.fillStyle = tag === "NEW!" ? "#2b3a55" : "#fff"; c.fillText(tag, x + 13, y - 56.5);
    }
    c.restore();
  }
  function person(c, p, t) {
    const x = p.x, y = FLOOR_Y, walking = p.moving, sw = walking ? Math.sin(t * 14 + p.ph) * 6 : 0, dir = p.dir || -1;
    c.save(); c.globalAlpha = p.alpha == null ? 1 : p.alpha;
    c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(x, y + 2, 13, 3.5, 0, 0, 7); c.fill();
    c.strokeStyle = "#2b3a55"; c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); c.moveTo(x - 3, y - 18); c.lineTo(x - 3 + sw, y); c.moveTo(x + 3, y - 18); c.lineTo(x + 3 - sw, y); c.stroke();
    c.fillStyle = p.col; rr(c, x - 10, y - 42, 20, 26, 7); c.fill();
    c.strokeStyle = p.skin; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 9 * dir, y - 37); c.lineTo(x + (14 + (p.carry ? 2 : 0)) * dir, y - 24 - (p.carry ? 6 : 0)); c.stroke();
    c.fillStyle = p.skin; c.beginPath(); c.arc(x, y - 52, 10, 0, 7); c.fill();
    c.fillStyle = p.hair; c.beginPath(); c.arc(x, y - 55, 10, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    c.fillStyle = "#2b3a55"; c.beginPath(); c.arc(x + 3.5 * dir, y - 53, 1.4, 0, 7); c.arc(x - 1.5 * dir, y - 53, 1.4, 0, 7); c.fill();
    c.strokeStyle = "#2b3a55"; c.lineWidth = 1.6; c.beginPath();
    if (p.mood === "sad") c.arc(x + 1 * dir, y - 45, 3.5, Math.PI * 1.15, Math.PI * 1.85); else c.arc(x + 1 * dir, y - 49, 3.5, Math.PI * .15, Math.PI * .85);
    c.stroke();
    if (p.carry) hoodie(c, x + 16 * dir, y - 18, 16, p.carry);
    if (p.bubble) {
      c.font = "700 15px Inter, sans-serif"; const tw = c.measureText(p.bubble).width + 14;
      c.fillStyle = "#fff"; c.strokeStyle = "#e0523f"; c.lineWidth = 2; rr(c, x - tw / 2, y - 94, tw, 26, 12); c.fill(); c.stroke();
      c.fillStyle = "#c0392b"; c.textAlign = "center"; c.fillText(p.bubble, x, y - 76);
    }
    c.restore();
  }

  function create(canvas, opt) {
    const c = canvas.getContext("2d"), lead = opt.lead || 2, slotX = (k) => DOCK_X + (DEPOT_X - DOCK_X) * Math.min(k, lead) / lead;
    let dpr = 1, raf = 0, last = performance.now(), clock = 0;
    const v = { week: 1, shelf: 0, trucks: [], people: [], floats: [], sold: 0, lost: 0, demand: 0, showHud: false };
    let anim = null;
    const sizer = () => { dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = W * dpr; canvas.height = H * dpr; };
    sizer();

    function setState(week, onHand, pipe) {
      v.week = week; v.shelf = onHand;
      v.trucks = pipe.map((o) => ({ q: o.q, k: o.due - week, x: slotX(o.due - week), col: HOOD[o.due % HOOD.length], alpha: 1 }));
      v.people = []; v.floats = [];
    }
    function tagFor(k) { return k <= 0 ? "here now" : k === 1 ? "1 week" : k + " weeks"; }

    // ---------- one week of animation ----------
    // ev: {week, arrived, order, demand, sales, lost, onHand0 (before arrivals), onHand (end), pipeBefore: [{due,q}] (incl. arriving), speed}
    function play(ev) {
      finish();
      const w = ev.week, ph = { arr: [0, .9], cust: [.9, 3.2], move: [3.2, 3.7] }, T = 3.7;
      v.week = w; v.shelf = ev.onHand0; v.sold = 0; v.lost = 0; v.demand = ev.demand; v.showHud = true; v.floats = [];
      v.trucks = ev.pipeBefore.map((o) => ({ q: o.q, k: o.due - w, x: slotX(o.due - w), col: HOOD[o.due % HOOD.length], alpha: 1 }));
      if (ev.order > 0) v.trucks.push({ q: ev.order, k: lead, x: slotX(lead), col: HOOD[(w + lead) % HOOD.length], alpha: 0, fresh: true });
      // customers: each figure = about 10 shoppers
      const n = ev.demand > 0 ? Math.max(1, Math.round(ev.demand / 10)) : 0;
      let nLost = ev.lost > 0 ? Math.max(1, Math.round(ev.lost / 10)) : 0; if (nLost > n) nLost = n;
      let nSold = n - nLost; if (ev.sales > 0 && nSold === 0) { nSold = 1; if (nLost > 1) nLost--; }
      const r = POM.rng(w * 977 + 13), people = [];
      for (let i = 0; i < nSold + nLost; i++) {
        const sold = i < nSold, start = ph.cust[0] + (ph.cust[1] - ph.cust[0] - 1.05) * (i / Math.max(1, nSold + nLost - 1));
        people.push({ sold, start, units: sold ? ev.sales / nSold : ev.lost / nLost, tx: 70 + r() * 320, col: SHIRT[Math.floor(r() * SHIRT.length)], skin: SKIN[Math.floor(r() * SKIN.length)],
          hair: HAIR[Math.floor(r() * HAIR.length)], ph: r() * 6, x: 660, alpha: 1, done: false, took: false, carry: null, mood: "happy", bubble: null, dir: -1, moving: false });
      }
      v.people = people;
      anim = { ev, t: 0, T, ph, speed: ev.speed || 1, resolve: null, people };
      return new Promise((res) => { anim.resolve = res; if (anim.speed === Infinity) finish(); });
    }
    function stepAnim(dt) {
      const a = anim; if (!a) return;
      a.t = Math.min(a.T, a.t + dt * a.speed); const t = a.t, ev = a.ev;
      // arrivals: truck at the dock unloads, then drives off
      const pa = ease((t - .15) / .65);
      v.trucks.forEach((tr) => {
        if (tr.k === 0) { tr.x = slotX(0) - 220 * ease((t - .85) / .5); tr.alpha = 1 - ease((t - 1.1) / .3); tr.q = Math.round(ev.arrived * (1 - pa)); }
        if (tr.fresh) tr.alpha = ease((t - .1) / .35);
        if (tr.k > 0) tr.x = lerp(slotX(tr.k), slotX(tr.k - 1), ease((t - a.ph.move[0]) / (a.ph.move[1] - a.ph.move[0])));
      });
      if (ev.arrived > 0 && t > .2 && t < .85 && Math.random() < .25) v.floats.push({ box: true, x0: slotX(0), y0: ROAD_Y - 30, x1: 60 + Math.random() * 340, y1: 380, t0: t, dur: .45 });
      // customers
      let taken = 0;
      a.people.forEach((p) => {
        const lt = t - p.start, walk = .42, dist = 660 - p.tx;
        if (lt < 0) { p.alpha = 0; return; }
        p.alpha = 1;
        if (lt < walk) { p.x = 660 - dist * ease(lt / walk); p.dir = -1; p.moving = true; }
        else if (lt < walk + .22) { p.moving = false;
          if (!p.took) { p.took = true; if (p.sold) { p.carry = HOOD[Math.floor(p.ph * 10) % HOOD.length]; v.sold = Math.min(ev.sales, v.sold + p.units); }
            else { p.mood = "sad"; p.bubble = "Sold out!"; v.lost = Math.min(ev.lost, v.lost + p.units); v.floats.push({ text: "−$" + Math.round(p.units * (opt.stockout || 5)), x: p.tx, y: FLOOR_Y - 100, t0: t, col: "#c0392b" }); } } }
        else { const k = ease((lt - walk - .22) / walk); p.x = p.tx + (700 - p.tx) * k; p.dir = 1; p.moving = k < 1; if (lt > walk * 2 + .3) p.bubble = null; }
        if (p.took && p.sold) taken += p.units;
      });
      v.shelf = Math.max(0, ev.onHand0 + ev.arrived * pa - taken);
      if (a.t >= a.T) finish();
    }
    function finish() {
      if (!anim) return; const a = anim, ev = a.ev; anim = null;
      v.sold = ev.sales; v.lost = ev.lost; v.shelf = ev.onHand; v.people = []; v.floats = [];
      v.trucks = v.trucks.filter((tr) => tr.k > 0).map((tr) => ({ ...tr, k: tr.k - 1, x: slotX(tr.k - 1), alpha: 1, fresh: false }));
      v.week = ev.week + 1; if (a.resolve) a.resolve();
    }

    // ---------- drawing ----------
    function draw() {
      const t = clock;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      // sky strip
      let g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, "#7fd0ff"); g.addColorStop(1, "#d8f3ff"); c.fillStyle = g; c.fillRect(0, 0, W, 150);
      c.save(); c.translate(600, 34); c.rotate(t * .25); c.fillStyle = "#ffd84a"; for (let i = 0; i < 10; i++) { c.rotate(Math.PI / 5); c.fillRect(20, -2, 10, 4); } c.restore();
      c.fillStyle = "#ffcf33"; c.beginPath(); c.arc(600, 34, 17, 0, 7); c.fill();
      cloud(c, ((t * 9) % 760) - 80, 30, .9); cloud(c, ((t * 6 + 380) % 760) - 80, 52, .7);
      c.fillStyle = "#8fd694"; c.beginPath(); c.ellipse(170, 132, 190, 50, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#6cc97a"; c.beginPath(); c.ellipse(450, 136, 230, 46, 0, Math.PI, 0); c.fill();
      // supplier warehouse (right)
      c.fillStyle = "#ffe8c2"; c.fillRect(560, 60, 80, 62); c.fillStyle = "#e5734a"; c.beginPath(); c.moveTo(552, 62); c.lineTo(600, 38); c.lineTo(648, 62); c.fill();
      c.fillStyle = "#b4542f"; c.fillRect(578, 86, 30, 36); c.fillStyle = "#2b3a55"; c.font = "700 10px Inter, sans-serif"; c.textAlign = "center"; c.fillText("SUPPLIER", 600, 78);
      // store back dock (left)
      c.fillStyle = "#fff"; c.fillRect(0, 48, 40, 74); c.fillStyle = "#4d8df7"; c.fillRect(0, 48, 40, 10); c.fillStyle = "#2b3a55"; c.fillText("DOCK", 20, 74);
      // road
      c.fillStyle = "#5f6b7a"; c.fillRect(0, ROAD_Y, W, 22); c.fillStyle = "#fff"; for (let x = ((-t * 30) % 30) + 0; x < W; x += 30) c.fillRect(x, ROAD_Y + 10, 14, 2.5);
      c.fillStyle = "#8fd694"; c.fillRect(0, ROAD_Y + 22, W, 6);
      // trucks
      v.trucks.slice().sort((a, b) => b.x - a.x).forEach((tr) => truck(c, tr.x, ROAD_Y + 14, tr.q, tr.col, tr.fresh && tr.alpha < 1.01 && anim ? "NEW!" : tagFor(tr.k), t, tr.alpha));
      if (!v.trucks.length) { c.fillStyle = "rgba(43,58,85,.75)"; c.font = "700 16px Inter, sans-serif"; c.textAlign = "center"; c.fillText("No trucks on the road: nothing is on order", 300, ROAD_Y - 12); }
      // ---------- store interior ----------
      g = c.createLinearGradient(0, 150, 0, FLOOR_Y); g.addColorStop(0, "#fff6e0"); g.addColorStop(1, "#ffeccc"); c.fillStyle = g; c.fillRect(0, 150, W, FLOOR_Y - 150);
      c.fillStyle = "#ffb347"; c.fillRect(0, 150, W, 8);
      // bunting
      for (let i = 0; i < 16; i++) { const x = 12 + i * 40; c.fillStyle = HOOD[i % HOOD.length]; c.beginPath(); c.moveTo(x, 162); c.lineTo(x + 26, 162); c.lineTo(x + 13, 182 + Math.sin(t * 2 + i) * 1.5); c.fill(); }
      c.strokeStyle = "#c98e64"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 162); c.lineTo(W, 162); c.stroke();
      // window with campus view
      rr(c, 440, 200, 100, 92, 8); c.fillStyle = "#bfeaff"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6; c.stroke();
      c.save(); rr(c, 443, 203, 94, 86, 6); c.clip(); c.fillStyle = "#7fcf7a"; c.fillRect(440, 262, 100, 40); c.fillStyle = "#3fae5a"; c.beginPath(); c.arc(470, 250, 18, 0, 7); c.arc(512, 244, 22, 0, 7); c.fill();
      c.fillStyle = "#8a5a3b"; c.fillRect(468, 258, 4, 12); c.fillRect(510, 258, 4, 12); c.restore();
      c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(490, 200); c.lineTo(490, 292); c.stroke();
      // door
      rr(c, 566, 222, 62, FLOOR_Y - 222, 6); c.fillStyle = "#4d8df7"; c.fill(); c.fillStyle = "#cdeeff"; rr(c, 574, 232, 46, 120, 5); c.fill();
      c.fillStyle = "#ffc93c"; c.beginPath(); c.arc(618, 380, 4, 0, 7); c.fill();
      c.fillStyle = "#2b3a55"; c.font = "700 11px Inter, sans-serif"; c.textAlign = "center"; c.fillText("OPEN", 597, 300);
      // shelf unit
      c.fillStyle = "#c98e64"; c.fillRect(SHELF.x0 - 14, 200, 8, FLOOR_Y - 200); c.fillRect(SHELF.x0 + SHELF.per * SHELF.dx + 2, 200, 8, FLOOR_Y - 200);
      SHELF.boards.forEach((by) => { c.fillStyle = "#e0a878"; c.fillRect(SHELF.x0 - 14, by, SHELF.per * SHELF.dx + 24, 7); c.fillStyle = "rgba(0,0,0,.08)"; c.fillRect(SHELF.x0 - 14, by + 7, SHELF.per * SHELF.dx + 24, 3); });
      const icons = Math.ceil(Math.max(0, v.shelf) / 10 - 1e-9), shown = Math.min(icons, SHELF.boards.length * SHELF.per);
      for (let i = 0; i < shown; i++) { const b = Math.floor(i / SHELF.per), j = i % SHELF.per; hoodie(c, SHELF.x0 + j * SHELF.dx + 9, SHELF.boards[SHELF.boards.length - 1 - b], 17, HOOD[(i * 3 + b) % HOOD.length]); }
      // shelf label
      const oh = Math.round(Math.max(0, v.shelf)), lbl = oh ? `On the shelf: ${oh}` : "Shelf empty!";
      c.font = "800 19px Fredoka, Inter, sans-serif"; const lw = c.measureText(lbl).width + 22;
      rr(c, SHELF.x0 - 8, 192, lw, 30, 15); c.fillStyle = oh ? "#2b3a55" : "#e0523f"; c.fill(); c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(lbl, SHELF.x0 + 3, 214);
      if (icons > shown) { const extra = `+${(icons - shown) * 10} in the back room`; c.font = "700 14px Inter, sans-serif"; const ew = c.measureText(extra).width + 16; rr(c, SHELF.x0 + lw, 198, ew, 22, 11); c.fillStyle = "#ffc93c"; c.fill(); c.fillStyle = "#2b3a55"; c.fillText(extra, SHELF.x0 + lw + 8, 213); }
      // floor
      c.fillStyle = "#f2c48d"; c.fillRect(0, FLOOR_Y, W, H - FLOOR_Y); c.strokeStyle = "rgba(0,0,0,.07)"; c.lineWidth = 1; for (let x = 0; x < W; x += 48) { c.beginPath(); c.moveTo(x, FLOOR_Y); c.lineTo(x - 10, H); c.stroke(); }
      // floating boxes / texts
      v.floats = v.floats.filter((f) => { const k = ((anim ? anim.t : 99) - f.t0) / (f.dur || .9); if (k > 1 || k < 0) return false;
        if (f.box) { const x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 60; c.fillStyle = "#d9a066"; rr(c, x - 8, y - 8, 16, 14, 2); c.fill(); c.strokeStyle = "#8a5a3b"; c.stroke(); }
        else { c.globalAlpha = 1 - k; c.fillStyle = f.col; c.font = "800 20px Fredoka, Inter, sans-serif"; c.textAlign = "center"; c.fillText(f.text, f.x, f.y - k * 30); c.globalAlpha = 1; }
        return true; });
      // people
      v.people.forEach((p) => { if (p.alpha > 0 && p.x < 650) person(c, p, t); });
      // HUD
      c.font = "800 17px Fredoka, Inter, sans-serif"; c.textAlign = "right";
      const hud = v.showHud && (anim || v.sold || v.lost) ? `Week ${anim ? anim.ev.week : v.week - 1}: sold ${Math.round(v.sold)}${v.lost ? ` · lost ${Math.round(v.lost)}` : ""}` : `Week ${v.week}`;
      const hw = c.measureText(hud).width + 20; rr(c, W - 10 - hw, 186, hw, 28, 14); c.fillStyle = "rgba(255,255,255,.92)"; c.fill(); c.strokeStyle = v.lost && anim ? "#e0523f" : "#4d8df7"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#2b3a55"; c.fillText(hud, W - 20, 206);
    }
    function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
      if (anim) stepAnim(dt);
      draw(); raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return {
      setState, play, skip: finish, busy: () => !!anim,
      setSpeed(s) { if (anim) { anim.speed = s; if (s === Infinity) finish(); } },
      destroy() { cancelAnimationFrame(raf); anim = null; }
    };
  }
  window.INVSCENE = { create, hoodie, HOOD };
})();
