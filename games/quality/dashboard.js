// Instructor dashboard: Complaint Detective (Ch. 6, quality tools)
(function () {
  const D0 = QUAL.DEFAULTS, CC = { product: "#e8590c", shipping: "#1c7ed6", packaging: "#ae3ec9", billing: "#2f9e44", service: "#f59f00" };
  function render(el, session, data) {
    DK.reset();
    const P = { ...D0, ...session.params }, D = QUAL.data(P), ps = DK.prep(data);
    const fin = ps.filter((p) => p.summary && p.finished_at);
    const ans = ps.flatMap((p) => p.ev("week").flatMap((w) => w.answers || []));
    const acc = ans.length ? ans.filter((a) => a.ok_type).length / ans.length : null;
    const one = (p, k) => p.ev(k)[0];
    const par = ps.map((p) => one(p, "pareto")).filter(Boolean), pch = ps.map((p) => one(p, "pchart")).filter(Boolean);
    const cls = ps.map((p) => one(p, "classify")).filter(Boolean);
    const fish = ps.map((p) => one(p, "fishbone")).filter(Boolean), dec = ps.map((p) => one(p, "decision")).filter(Boolean);
    const firstTry = (arr, key) => { const a = arr.filter((x) => x.quiz && x.quiz[key]); return a.length ? DK.pct(a.filter((x) => x.quiz[key].ok && x.quiz[key].tries === 1).length / a.length) : "–"; };
    // per complaint type: share filed correctly, and the most common wrong answer
    const byType = QUAL.TYPES.map((t) => { const a = ans.filter((x) => x.id === t.id), wrong = {};
      a.filter((x) => !x.ok_type).forEach((x) => { const k = x.type_pick || "?"; wrong[k] = (wrong[k] || 0) + 1; });
      const top = Object.entries(wrong).sort((x, y) => y[1] - x[1])[0];
      return { t, n: a.length, acc: a.length ? a.filter((x) => x.ok_type).length / a.length : null, top: top ? (QUAL.TYPE[top[0]] ? QUAL.TYPE[top[0]].name : top[0]) + ` (${top[1]})` : "–" }; });
    el.innerHTML = DK.kpis([["Joined", ps.length], ["Finished", fin.length], ["Median score", DK.f(DK.median(fin.map((p) => p.summary.score)), 0) + " / 100"],
        ["Complaints filed correctly", DK.pct(acc)], ["Cost warm-up: avg correct", cls.length ? DK.f(DK.mean(cls.map((c) => c.correct)), 1) + " / 8" : "–"], ["Picked the wheel project", dec.length ? DK.pct(dec.filter((d) => d.pick === "wheels").length / dec.length) : "–"]]) +
      `<div class="grid2">${DK.card("The class data: Pareto chart (same for every student)", DK.canvas("c1", 300))}${DK.card("p-chart: weekly complaint rate", DK.canvas("c2", 300) +
        `<p class="small muted">p̄ = ${(D.pc.pbar * 100).toFixed(2)}%, UCL = ${(D.pc.ucl * 100).toFixed(2)}%, n̄ = ${D.pc.nbar.toFixed(0)}. Out of control: week ${D.pc.out.join(", ") || "none"}.</p>`)}</div>
       <div class="grid2">${DK.card("Sorting: % filed exactly right, by complaint type", DK.canvas("c3", 320))}
        ${DK.card("Most common mistakes", DK.table(["True complaint", "Seen", "Right", "Most common wrong pick"], byType.filter((x) => x.n).sort((a, b) => a.acc - b.acc).map((x) => [x.t.name, x.n, DK.pct(x.acc), x.top])))}</div>
       <div class="grid2">${DK.card("Which project did students fund?", DK.canvas("c4", 260) + `<p class="small muted">Complaints avoided per normal week: ${D.proj.map((p) => `${QUAL.TYPE[p.target].name} ${p.saved.toFixed(1)}`).join(" · ")}.</p>`)}
        ${DK.card("Analysis steps", DK.table(["Question", "Right on 1st try"], [
          ["Total complaints (" + D.N + ")", firstTry(par, "n")], ["Top type % (" + (D.pareto[0].pct * 100).toFixed(1) + "%)", firstTry(par, "p1")],
          ["Top-3 cumulative % (" + (D.pareto[2].cum * 100).toFixed(1) + "%)", firstTry(par, "c3")], ["p̄ (" + (D.pc.pbar * 100).toFixed(2) + "%)", firstTry(pch, "pbar")],
          ["UCL (" + (D.pc.ucl * 100).toFixed(2) + "%)", firstTry(pch, "ucl")],
          ["Vital few: average overlap with the right set", par.length ? DK.pct(DK.mean(par.map((x) => x.overlap))) : "–"],
          ["Found the out-of-control week exactly", pch.length ? DK.pct(pch.filter((x) => (x.out || []).length === D.pc.out.length && D.pc.out.every((w) => x.out.includes(w))).length / pch.length) : "–"],
          ["Fishbone: average causes placed right (of 6)", fish.length ? DK.f(DK.mean(fish.map((f) => f.correct)), 1) : "–"]]))}</div>
       <div class="card"><h3>Debrief</h3><ol class="small" style="margin:0;padding-left:18px">
        <li><b>Costs of quality.</b> Complaints are external failures, the most expensive bin. By the time a customer complains, the cost is already paid.</li>
        <li><b>Check sheet.</b> ${D.N} complaints from ${D.orders.toLocaleString()} orders, turned into counts by type and week. Sorting is the hard part: ask which pairs students mixed up (e.g. “Damaged in shipping” vs “Gift box crushed”).</li>
        <li><b>Pareto.</b> ${D.vital.length} of ${D.pareto.length} types make up ${(D.pareto[D.vital.length - 1].cum * 100).toFixed(0)}% of complaints. The #1 bar is “${QUAL.TYPE[D.pareto[0].id].name}.”</li>
        <li><b>p-chart and stratification.</b> Week ${P.spike_week} is above the UCL: a trial courier (assignable cause), dropped after one week. Without that week, “${QUAL.TYPE.wheels.name}” leads every week. Lesson: check whether the tallest Pareto bar is chronic or a one-off before acting.</li>
        <li><b>Fishbone.</b> Six candidate causes for loose wheels on the 6 bones. Next step in real life: collect data (scatter diagram, histogram) to confirm the root cause.</li>
        <li><b>Decision.</b> The wheel project avoids ${D.proj.find((p) => p.k === "wheels").saved.toFixed(1)} complaints a week, the courier project only ${D.proj.find((p) => p.k === "late").saved.toFixed(1)}. Link to TQM, PDCA, and Juran's “vital few.”</li></ol></div>
       <div class="grid2">${DK.card("Reflections", `<div class="small" style="max-height:340px;overflow:auto">${DK.reflections(ps)}</div>`)}${DK.card("Leaderboard", DK.leaderboard(ps, "Score", (v) => v))}</div>`;
    const $ = (id) => el.querySelector("#" + id);
    DK.chart($("c0"), { type: "bar", data: { labels: QUAL.COQ_ITEMS.map((it) => it.t.length > 34 ? it.t.slice(0, 32) + "…" : it.t),
      datasets: [{ label: "% correct", data: QUAL.COQ_ITEMS.map((it, i) => cls.length ? cls.filter((c) => c.answers[i] === it.c).length / cls.length * 100 : null), backgroundColor: "#00533e" }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { min: 0, max: 100 } } } });
    DK.chart($("c1"), { data: { labels: D.pareto.map((x) => QUAL.TYPE[x.id].name), datasets: [
      { type: "bar", label: "Complaints", data: D.pareto.map((x) => x.n), backgroundColor: D.pareto.map((x) => CC[QUAL.TYPE[x.id].cat]), yAxisID: "y", order: 2 },
      { type: "line", label: "Cumulative %", data: D.pareto.map((x) => +(x.cum * 100).toFixed(1)), borderColor: "#18201d", yAxisID: "y1", order: 1 }] },
      options: { scales: { y1: { position: "right", min: 0, max: 100, grid: { drawOnChartArea: false } }, x: { ticks: { autoSkip: false, maxRotation: 60, minRotation: 40, font: { size: 10 } } } } } });
    DK.chart($("c2"), { type: "line", data: { labels: D.weeks.map((w) => "Wk " + w.week), datasets: [
      { label: "Complaint rate %", data: D.weeks.map((w) => +(w.p * 100).toFixed(2)), borderColor: "#00533e", backgroundColor: "#00533e", pointRadius: 5 },
      { label: "UCL", data: D.weeks.map(() => +(D.pc.ucl * 100).toFixed(2)), borderColor: "#b23a2b", borderDash: [6, 4], pointRadius: 0 },
      { label: "p̄", data: D.weeks.map(() => +(D.pc.pbar * 100).toFixed(2)), borderColor: "#d08a00", pointRadius: 0 },
      { label: "LCL", data: D.weeks.map(() => +(D.pc.lcl * 100).toFixed(2)), borderColor: "#b23a2b", borderDash: [6, 4], pointRadius: 0 }] },
      options: { scales: { y: { min: 0 } } } });
    const bt = byType.filter((x) => x.n);
    DK.chart($("c3"), { type: "bar", data: { labels: bt.map((x) => x.t.name), datasets: [{ label: "% exactly right", data: bt.map((x) => x.acc * 100), backgroundColor: bt.map((x) => CC[x.t.cat]) }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { min: 0, max: 100 } } } });
    DK.chart($("c4"), { type: "bar", data: { labels: QUAL.PROJECTS.map((p) => QUAL.TYPE[p.target].name), datasets: [{ label: "Students", data: QUAL.PROJECTS.map((p) => dec.filter((d) => d.pick === p.k).length), backgroundColor: "#00533e" }] },
      options: { plugins: { legend: { display: false } } } });
  }
  function demo(session) {
    const P = { ...D0, ...session.params }, D = QUAL.data(P), players = DK.fakePlayers(26), events = [];
    const conf = { transit: "crushed", crushed: "transit", battery: "missing", hold: "rude", promo: "double", wrong: "late" };
    players.forEach((p, i) => {
      const skill = 0.55 + (i % 5) * 0.1, r = POM.rng(1000 + i), ev = { week: [] };
      const ca = {}; QUAL.COQ_ITEMS.forEach((it, k) => ca[k] = r() < .7 ? it.c : "appraisal");
      ev.classify = { correct: QUAL.COQ_ITEMS.filter((it, k) => ca[k] === it.c).length, n: 8, answers: ca };
      events.push({ player_id: p.id, round: 0, kind: "classify", data: ev.classify });
      for (let w = 1; w <= P.weeks; w++) {
        const answers = QUAL.sample(P, w).map((c) => { const right = r() < skill; const tp = right ? c.id : (conf[c.id] || QUAL.TYPES[Math.floor(r() * QUAL.TYPES.length)].id);
          return { id: c.id, cat_pick: QUAL.TYPE[tp].cat, type_pick: tp, ok_cat: QUAL.TYPE[tp].cat === c.cat, ok_type: tp === c.id }; });
        const d = { week: w, answers, correct: answers.filter((a) => a.ok_type).length, n: answers.length }; ev.week.push(d);
        events.push({ player_id: p.id, round: w, kind: "week", data: d });
      }
      const q = (ok) => ({ tries: ok ? 1 : 2, ok: true, answers: [] });
      const vital = D.vital.slice(0, Math.max(2, D.vital.length - (i % 3)));
      ev.pareto = { quiz: { n: q(r() < .8), p1: q(r() < .6), c3: q(r() < .5) }, vital, overlap: QUAL.jacc(vital, D.vital) };
      ev.pchart = { quiz: { pbar: q(r() < .6), ucl: q(r() < .4) }, out: r() < .75 ? D.pc.out : [] };
      const fa = QUAL.CAUSES.map((c) => r() < skill ? c.b : QUAL.BONES[Math.floor(r() * 6)].k);
      ev.fishbone = { answers: fa, correct: fa.filter((a, k) => a === QUAL.CAUSES[k].b).length };
      ev.decision = { pick: ["wheels", "wheels", "late", "wheels", "battery", "late", "wheels"][i % 7] };
      ["pareto", "pchart", "fishbone", "decision"].forEach((k) => events.push({ player_id: p.id, round: 0, kind: k, data: ev[k] }));
      if (p.finished_at) {
        const sc = QUAL.score(ev, P), pr = D.proj.find((x) => x.k === ev.decision.pick);
        p.summary = { score: sc.total, parts: sc, sort_acc: ev.week.reduce((s, w) => s + w.correct, 0) / ev.week.reduce((s, w) => s + w.n, 0), pick: pr.k, saved: pr.saved, best: D.best };
        events.push({ player_id: p.id, round: 0, kind: "reflection", data: { text: { wheels: "Late delivery was mostly week 6, so I picked the wheels: it shows up every week.", late: "Late delivery was the tallest bar on the Pareto chart.", battery: "Battery problems seemed easy to fix at the supplier." }[pr.k] } });
      }
    });
    return { players, events };
  }
  window.POM_GAMES.quality = { key: "quality", title: "Complaint Detective", codePrefix: "QUAL", defaults: D0,
    params: [{ key: "weeks", label: "Weeks of data", type: "number", min: 6, max: 12 },
      { key: "per_week", label: "Complaints each student sorts per week", type: "number", min: 2, max: 10 },
      { key: "orders", label: "Orders per week", type: "number", min: 200, max: 5000 },
      { key: "spike_week", label: "Week of the courier spike", type: "number", min: 2, max: 12 }],
    render, demo };
})();
