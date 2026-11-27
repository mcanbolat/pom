// Product Mix Puzzle — bright apparel workshop scene (HTML/CSS/SVG, original drawings).
// Three resource "time tanks" fill with hoodie hours and jacket hours (overflowing when a plan
// does not fit), a garment rack fills with the plan, and a cash register shows the profit.
(function () {
  const HC = "#14a89a", JC = "#e8467c";
  const HOODIE = (c) => `<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 0.5v2.5" stroke="#8a8f99" stroke-width="1.2"/><path d="M6 8 3 11l2.2 3 1.8-1.4V24h10V12.6l1.8 1.4L21 11l-3-3c-1.6-2.4-3-3.4-6-3.4S7.6 5.6 6 8Z" fill="${c}" stroke="#0b5f57" stroke-width=".8"/><ellipse cx="12" cy="8.2" rx="2.6" ry="1.9" fill="#0b6f66"/><rect x="9" y="16.5" width="6" height="3.4" rx="1" fill="#0f8c80"/><path d="M11 10v3M13 10v3" stroke="#fff" stroke-width=".8"/></svg>`;
  const JACKET = (c) => `<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 0.5v2.5" stroke="#8a8f99" stroke-width="1.2"/><path d="M8 5 3 9.5l2.2 3.6L7 11.6V24h10V11.6l1.8 1.5L21 9.5 16 5l-2.4-.6L12 8l-1.6-3.6Z" fill="${c}" stroke="#9c1f4b" stroke-width=".8"/><path d="M12 8v16" stroke="#ffd166" stroke-width="1.1"/><path d="M10.4 4.4 12 8l1.6-3.6" fill="#ffd1df"/><rect x="8" y="17" width="2.6" height="2" rx=".5" fill="#b8285a"/><rect x="13.4" y="17" width="2.6" height="2" rx=".5" fill="#b8285a"/></svg>`;
  const ICON = { cut: "✂️", sew: "🧵", fin: "🏷️" };

  function css() {
    if (document.getElementById("wsCss")) return;
    const s = document.createElement("style"); s.id = "wsCss";
    s.textContent = `
    .ws{position:relative;border-radius:16px;overflow:hidden;border:2px solid #ffc7dc;background:linear-gradient(180deg,#fff6fb,#fffdf7);padding:34px 12px 12px}
    .ws:before{content:"";position:absolute;left:0;right:0;top:0;height:22px;background:
      conic-gradient(from 135deg at 50% 0,#ff5d8f 0 90deg,transparent 0) 0 0/36px 22px repeat-x}
    .ws:after{content:"";position:absolute;left:0;right:0;top:0;height:22px;background:conic-gradient(from 135deg at 50% 0,#ffc93c 0 90deg,transparent 0) 18px 0/36px 22px repeat-x;opacity:.95;pointer-events:none}
    .ws .rolls{position:absolute;right:12px;top:32px;display:flex;gap:4px}
    .ws .rolls i{display:block;width:12px;height:22px;border-radius:7px;box-shadow:inset -3px 0 0 rgba(0,0,0,.12)}
    .ws .mode{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;padding:2px 10px;border-radius:999px;background:#fff;border:2px solid #ffc7dc;color:#a3245a}
    .tanks{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:10px 0 6px}
    .tank{text-align:center}
    .tank .nm{font-weight:800;font-size:13px;color:#3d2352}
    .tank .tube{position:relative;height:150px;margin:4px auto 0;width:min(84px,100%);border:3px solid #7d8aa3;border-top:0;border-radius:0 0 18px 18px;background:repeating-linear-gradient(180deg,#f4f8ff 0 14px,#eaf1fb 14px 15px);overflow:visible}
    .tank .lay{position:absolute;left:0;right:0;transition:height .9s cubic-bezier(.3,1.2,.5,1),bottom .9s cubic-bezier(.3,1.2,.5,1)}
    .tank .lay.h{bottom:0;background:${HC};border-radius:0 0 15px 15px}
    .tank .lay.j{background:${JC}}
    .tank .cap{position:absolute;left:-8px;right:-8px;border-top:3px dashed #3d2352;font-size:10px;font-weight:800;color:#3d2352;text-align:right;transition:bottom .4s}
    .tank .cap span{position:absolute;right:-2px;top:-17px;background:#fff;padding:0 4px;border-radius:4px}
    .tank .over{position:absolute;left:0;right:0;background:repeating-linear-gradient(45deg,#ff3b3b 0 6px,#ff8a8a 6px 12px);opacity:.92;transition:height .9s,bottom .9s}
    .tank.bad .tube{border-color:#d62828;animation:wob .5s ease 3}
    .tank .spill{position:absolute;left:50%;top:-8px;width:10px;height:10px;margin-left:-5px;border-radius:0 50% 50% 50%;transform:rotate(45deg);background:#ff3b3b;opacity:0}
    .tank.bad .spill{animation:drip 1s ease-in infinite}
    .tank .rd{font-size:12px;margin-top:4px;font-weight:600}.tank.bad .rd{color:#c01616;font-weight:800}
    @keyframes wob{0%,100%{transform:none}25%{transform:rotate(-2deg)}75%{transform:rotate(2deg)}}
    @keyframes drip{0%{opacity:0;transform:translate(0,0) rotate(45deg)}20%{opacity:1}100%{opacity:0;transform:translate(16px,60px) rotate(45deg)}}
    .legend{display:flex;gap:12px;justify-content:center;font-size:12px;margin:2px 0 8px;flex-wrap:wrap}
    .legend b{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:4px}
    .floor{display:grid;grid-template-columns:1fr 150px;gap:12px;align-items:end;margin:6px -12px -12px;padding:12px;background:repeating-linear-gradient(90deg,#fbe3bb 0 46px,#f6d6a4 46px 48px)}
    @media (max-width:440px){.floor{grid-template-columns:1fr}.tank .tube{height:120px}}
    .rack{position:relative;padding:14px 8px 8px;background:#fff9;border-radius:12px;border:2px solid #f3c98b}
    .rack .rail{position:absolute;left:6px;right:6px;top:8px;height:5px;border-radius:3px;background:#8a8f99}
    .rack .row{display:flex;flex-wrap:wrap;gap:1px;min-height:30px;align-items:flex-start;margin-top:4px}
    .rack .row svg{width:22px;height:24px;animation:hang .5s cubic-bezier(.3,1.6,.5,1) both;transform-origin:50% 0}
    .rack .lbl{font-size:12px;font-weight:700;color:#3d2352}
    @keyframes hang{0%{opacity:0;transform:translateY(-14px) rotate(-12deg)}100%{opacity:1;transform:none}}
    .reg{background:linear-gradient(180deg,#ffd166,#ffb020);border-radius:14px 14px 8px 8px;padding:10px;box-shadow:0 4px 0 #d68a00;text-align:center;position:relative}
    .reg .scr{background:#173d2e;color:#7dffb0;font:700 20px ui-monospace,Menlo,Consolas,monospace;border-radius:8px;padding:6px 4px;min-height:38px}
    .reg .scr.no{color:#ffb0b0;font-size:13px;line-height:26px}
    .reg .keys{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:6px}.reg .keys i{display:block;height:9px;border-radius:3px;background:#fff6dc}
    .reg .tag{font-size:11px;font-weight:800;color:#5a3a00;margin-top:6px;letter-spacing:.5px}
    .reg.ka{animation:ka .5s ease}
    @keyframes ka{0%{transform:scale(1)}40%{transform:scale(1.07) rotate(-1deg)}100%{transform:none}}
    .wstamp{margin-top:10px;border-radius:12px;padding:9px 12px;font-weight:700;animation:hang .5s ease both}
    .wstamp.good{background:#e3f8f2;border:2px solid #14a89a;color:#0b5f57}.wstamp.bad{background:#ffe8e8;border:2px solid #e23b3b;color:#9c1414}
    .spark{position:absolute;font-size:18px;animation:sp 1.2s ease-out forwards;pointer-events:none}
    @keyframes sp{0%{opacity:1;transform:translate(0,0) scale(.6)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.2)}}`;
    document.head.appendChild(s);
  }

  // render the workshop for plan (x, y); prev = previous plan to animate from; mode "preview" | "result"
  function Workshop(el, P, CONS) {
    css(); let shown = { x: 0, y: 0 }, raf = 0, money = 0;
    el.innerHTML = `<div class="ws"><div class="rolls" aria-hidden="true"><i style="background:#ff5d8f"></i><i style="background:#ffc93c"></i><i style="background:#14a89a"></i><i style="background:#6c8cff"></i></div>
      <span class="mode" id="wsMode">Planning</span>
      <div class="tanks">${CONS.map((c) => `<div class="tank" id="tk_${c.id}"><div class="nm">${ICON[c.id] || ""} ${c.name}</div>
        <div class="tube"><div class="lay h"></div><div class="lay j"></div><div class="over"></div><div class="cap"><span>${c.rhs} h</span></div><div class="spill"></div></div>
        <div class="rd"></div></div>`).join("")}</div>
      <div class="legend"><span><b style="background:${HC}"></b>hours for hoodies</span><span><b style="background:${JC}"></b>hours for jackets</span><span><b style="background:repeating-linear-gradient(45deg,#ff3b3b 0 3px,#ff8a8a 3px 6px)"></b>overflow (not enough time)</span></div>
      <div class="floor"><div class="rack"><div class="rail"></div><div class="lbl" id="rkH"></div><div class="row" id="rowH"></div><div class="lbl" id="rkJ"></div><div class="row" id="rowJ"></div></div>
        <div class="reg" id="reg"><div class="scr" id="regS">$0</div><div class="keys"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="tag">CASH REGISTER · weekly profit</div></div></div>
      <div id="wsStamp"></div></div>`;
    const $ = (s) => el.querySelector(s);
    function tanks(x, y) {
      CONS.forEach((c) => {
        const top = c.rhs * 1.3, hU = c.a * x, jU = c.b * y, used = hU + jU, pct = (v) => Math.min(100, v / top * 100);
        const t = $("#tk_" + c.id), capP = c.rhs / top * 100, hP = pct(Math.min(hU, c.rhs)), jP = Math.max(0, pct(Math.min(used, c.rhs)) - hP);
        t.querySelector(".lay.h").style.height = hP + "%";
        const j = t.querySelector(".lay.j"); j.style.bottom = hP + "%"; j.style.height = jP + "%";
        const o = t.querySelector(".over"); o.style.bottom = capP + "%"; o.style.height = used > c.rhs ? Math.max(4, pct(used) - capP) + "%" : "0%";
        t.querySelector(".cap").style.bottom = capP + "%";
        const bad = used > c.rhs + 1e-9; t.classList.toggle("bad", bad);
        t.querySelector(".rd").innerHTML = bad ? `${+used.toFixed(1)} / ${c.rhs} h<br>⚠ over by ${+(used - c.rhs).toFixed(1)}` : `${+used.toFixed(1)} / ${c.rhs} h<br><span class="muted">${+(c.rhs - used).toFixed(1)} h spare</span>`;
      });
    }
    function rack(x, y, anim) {
      const m = Math.max(x, y), u = m <= 25 ? 1 : m <= 50 ? 2 : m <= 125 ? 5 : Math.ceil(m / 25), row = (n, f, c) => Array.from({ length: Math.min(40, Math.round(n / u)) }, (_, i) => f(c).replace("<svg", `<svg style="animation-delay:${anim ? i * 40 : 0}ms${anim ? "" : ";animation:none"}"`)).join("");
      $("#rkH").textContent = `Hoodies: ${+x.toFixed(2)}${u > 1 ? `  (each = ${u})` : ""}`; $("#rkJ").textContent = `Jackets: ${+y.toFixed(2)}${u > 1 ? `  (each = ${u})` : ""}`;
      $("#rowH").innerHTML = row(x, HOODIE, HC); $("#rowJ").innerHTML = row(y, JACKET, JC);
    }
    function register(x, y, feasible, anim) {
      const s = $("#regS"), target = P.px * x + P.py * y; cancelAnimationFrame(raf);
      if (!feasible) { s.className = "scr no"; s.textContent = "✘ plan won't fit"; return; }
      s.className = "scr"; if (!anim) { money = target; s.textContent = POM.money(target); return; }
      const from = 0, t0 = performance.now(), D = 1100;
      const step = (now) => { if (!el.isConnected) return; const k = Math.min(1, (now - t0) / D); money = from + (target - from) * (1 - Math.pow(1 - k, 3)); s.textContent = POM.money(Math.round(money)); if (k < 1) raf = requestAnimationFrame(step); else { $("#reg").classList.add("ka"); } };
      raf = requestAnimationFrame(step);
    }
    function sparkle() {
      const r = $("#reg"); for (let i = 0; i < 8; i++) { const sp = document.createElement("span"); sp.className = "spark"; sp.textContent = ["✨", "💵", "⭐"][i % 3];
        sp.style.left = "50%"; sp.style.top = "20%"; sp.style.setProperty("--dx", (Math.cos(i) * 60) + "px"); sp.style.setProperty("--dy", (-30 - Math.sin(i) * 40) + "px"); r.appendChild(sp); setTimeout(() => sp.remove(), 1300); }
    }
    const api = {
      preview(x, y) { $("#wsMode").textContent = "Planning (preview)"; $("#wsStamp").innerHTML = ""; const f = LP.check(x, y).feasible; tanks(x, y); rack(x, y, false); register(x, y, f, false); shown = { x, y }; },
      // animate a submitted try: start from empty, then fill
      result(t, best) {
        $("#wsMode").textContent = `Try #${t.n} result`; tanks(0, 0); rack(0, 0, false); $("#regS").textContent = "$0";
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!el.isConnected) return; tanks(t.x, t.y); rack(t.x, t.y, true); register(t.x, t.y, t.feasible, true);
          const names = t.violated.map((v) => CONS.find((c) => c.id === v).name.toLowerCase());
          $("#wsStamp").innerHTML = t.feasible ? `<div class="wstamp good">✔ It fits! This plan earns ${POM.money(t.profit)}${best && best.n === t.n ? " · new best plan! 🎉" : ""}</div>`
            : `<div class="wstamp bad">✘ Uh-oh, not enough ${names.join(" and ")} time. The plan overflows, so it can't be made this week.</div>`;
          if (t.feasible && best && best.n === t.n) setTimeout(() => el.isConnected && sparkle(), 900);
        }));
      },
      stop() { cancelAnimationFrame(raf); }
    };
    return api;
  }
  window.Workshop = Workshop;
})();
