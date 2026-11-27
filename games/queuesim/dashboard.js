// Instructor dashboard: Neon City Toll Plaza (queue simulation)
(function () {
  const D = QSIM.DEFAULTS;
  function render(el, session, data) {
    DK.reset();
    const P = { ...D, ...session.params }, SC = QSIM.scenarios(P), ps = DK.prep(data), runs = ps.flatMap((p) => p.ev("run")), fin = ps.filter((p) => p.summary && p.finished_at);
    const by = SC.map((sc, i) => { const r = runs.filter((x) => x.k === i + 1), day = QSIM.simulate(P, sc, QSIM.typicalSeed(P)).stats, th = QSIM.theory(sc);
      return { sc, r, sim: day.Wq, th: th ? th.Wq : null, med: DK.median(r.map((x) => x.pred)), under: r.length ? r.filter((x) => x.pred < x.Wq).length / r.length : null }; });
    const reps = ps.map((p) => p.ev("reps")[0]).filter(Boolean);
    el.innerHTML = DK.kpis([["Joined", ps.length], ["Finished", fin.length], ["Median intuition score", DK.f(DK.median(fin.map((p) => p.summary.score)), 0)],
        ...by.map((b) => [`Underestimated: ${b.sc.short}`, DK.pct(b.under)])]) +
      `<div class="grid2">${DK.card("Class predictions vs. simulation vs. formula (avg wait in line, min)", DK.canvas("c1", 280))}
        ${DK.card("Every prediction vs. what the simulation showed", DK.canvas("c2", 280) + `<p class="small muted">Points under the dashed line are underestimates. Log scales.</p>`)}</div>
       <div class="grid2">${DK.card("Intuition scores", DK.canvas("c3", 220))}${DK.card("Night-to-night variability (rush-hour design, " + P.reps + " nights)", DK.canvas("c4", 220))}</div>
       <div class="card"><h3>Debrief: lessons learned</h3><ol class="small" style="margin:0;padding-left:18px">
        <li><b>Lines form below 100% utilization.</b> One fast booth at ${Math.round(P.lambda / P.mu_fast * 100)}% busy still averaged ${DK.f(by[0].sim, 1)} min in line (formula ${DK.f(by[0].th, 1)}). The class median guess was ${DK.f(by[0].med, 1)}.</li>
        <li><b>Pooling.</b> Same two booths: one shared line ${DK.f(by[1].sim, 1)} min vs. separate lanes ${DK.f(by[2].sim, 1)} min. Ask: where do you see single snake lines, and why do grocery stores still use separate ones?</li>
        <li><b>Fast vs. many.</b> One fast booth vs. two slow booths with a shared line: the wait in line is similar, but time in the system is shorter with the fast booth. The trade-off is redundancy when that one booth breaks down.</li>
        <li><b>Non-linearity.</b> +${Math.round((P.surge - 1) * 100)}% traffic took utilization from ${Math.round(P.lambda / P.mu_fast * 100)}% to ${Math.round(P.lambda * P.surge / P.mu_fast * 100)}%, and the simulated wait went from ${DK.f(by[0].sim, 1)} to ${DK.f(by[3].sim, 1)} min (long-run formula ${DK.f(by[3].th, 1)}). ${DK.pct(by[3].under)} of students underestimated it.</li>
        <li><b>Simulation practice.</b> Common random numbers (the same cars in every design) make comparisons fair. Starting empty biases a short run, so use a warm-up period. One run is one sample, so replicate and report a confidence interval.</li>
        <li><b>Arena mapping.</b> Create (arrivals, exponential with mean ${DK.f(60 / P.lambda, 2)} min) → Queue (FIFO) → Process (Seize-Delay-Release, exponential service) → Dispose. The same model can be built in Arena to check these numbers.</li></ol></div>
       <div class="grid2">${DK.card("Reflections", `<div class="small" style="max-height:340px;overflow:auto">${DK.reflections(ps)}</div>`)}${DK.card("Leaderboard (intuition score)", DK.leaderboard(ps, "Score", (v) => Math.round(v)))}</div>`;
    const $ = (id) => el.querySelector("#" + id);
    DK.chart($("c1"), { type: "bar", data: { labels: SC.map((s) => s.short), datasets: [
      { label: "Class median prediction", data: by.map((b) => b.med), backgroundColor: "#3b6fb6" }, { label: "Simulated (this night)", data: by.map((b) => b.sim), backgroundColor: "#b23a2b" },
      { label: "Formula (long run)", data: by.map((b) => b.th), backgroundColor: "#d08a00" }] } });
    const pts = runs.map((r) => ({ x: Math.max(0.1, r.Wq), y: Math.max(0.1, r.pred), s: r.scenario }));
    DK.chart($("c2"), { type: "scatter", data: { datasets: [
      ...SC.map((sc, i) => ({ label: sc.short, data: pts.filter((p) => p.s === sc.key), backgroundColor: DK.COLORS[i] + "cc", pointRadius: 5 })),
      { label: "Perfect prediction", type: "line", data: [{ x: 0.1, y: 0.1 }, { x: 100, y: 100 }], borderColor: "#5d6762", borderDash: [6, 4], pointRadius: 0 }] },
      options: { scales: { x: { type: "logarithmic", title: { display: true, text: "Simulated wait (min)" } }, y: { type: "logarithmic", title: { display: true, text: "Predicted wait (min)" } } } } });
    const h = DK.hist(fin.map((p) => p.summary.score), 10, 0, 100.01);
    DK.chart($("c3"), { type: "bar", data: { labels: h.labels.map((l) => l.split("–").map(Math.round).join("–")), datasets: [{ label: "Students", data: h.counts, backgroundColor: "#00533e" }] }, options: { plugins: { legend: { display: false } } } });
    const w = reps.length ? reps[0].values : QSIM.replicate(P, SC[3], P.reps, (P.seed || 1) + 9).map((r) => r.Wq);
    DK.chart($("c4"), { type: "bar", data: { labels: w.map((_, i) => "N" + (i + 1)), datasets: [{ label: "Avg wait in line that night (min)", data: w, backgroundColor: "#b23a2b" }] } });
  }
  function demo(session) {
    const P = { ...D, ...session.params }, SC = QSIM.scenarios(P), players = DK.fakePlayers(28), events = [];
    const days = SC.map((sc) => ({ sc, s: QSIM.simulate(P, sc, QSIM.typicalSeed(P)).stats, th: QSIM.theory(sc) }));
    players.forEach((p, i) => {
      const runs = days.map((d, k) => { const bias = [1.1, 0.8, 0.6, 0.35][k] * (0.5 + Math.random()); const pred = +(d.s.Wq * bias).toFixed(1);
        return { k: k + 1, scenario: d.sc.key, pred, Wq: d.s.Wq, W: d.s.W, util: d.s.util, maxQ: d.s.maxQ, theory_Wq: d.th.Wq }; });
      runs.forEach((r) => { events.push({ player_id: p.id, round: r.k, kind: "predict", data: { k: r.k, pred: r.pred } }); events.push({ player_id: p.id, round: r.k, kind: "run", data: r }); });
      if (p.finished_at) { const errs = runs.map((r) => Math.abs(Math.log((r.pred + .1) / (r.Wq + .1))));
        p.summary = { score: 100 * Math.exp(-errs.reduce((a, b) => a + b, 0) / errs.length) };
        events.push({ player_id: p.id, round: 0, kind: "reflection", data: { text: ["Rush hour was way worse than I thought.", "I didn't expect separate lanes to be twice as slow.", "One night is just luck, need many runs."][i % 3] } }); }
    });
    return { players, events };
  }
  window.POM_GAMES.queuesim = { key: "queuesim", title: "Neon City Toll Plaza", codePrefix: "NEON", defaults: D,
    params: [{ key: "lambda", label: "Arrivals (cars/hour)", type: "number" }, { key: "mu_fast", label: "Fast booth rate (cars/hour)", type: "number" },
      { key: "mu_slow", label: "Slow booth rate (cars/hour, each)", type: "number" }, { key: "surge", label: "Rush-hour traffic multiplier", type: "number", step: 0.01 },
      { key: "hours", label: "Hours in the night shift", type: "number", min: 1, max: 24 }, { key: "reps", label: "Replications in the variability test", type: "number", min: 5, max: 100 }],
    render, demo };
})();
