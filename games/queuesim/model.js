// Neon City Toll Plaza — queue simulation engine. Heizer Module D + simulation (Module F) ideas.
// The whole day is precomputed (arrival, line, service start, booth, departure for every car),
// so the animation just reads the state of the system at any clock time.
(function () {
  const DEFAULTS = { hours: 8, lambda: 48, mu_fast: 60, mu_slow: 30, surge: 1.19, reps: 20, start_hour: 16 };
  // the four designs students compare (rates per hour)
  function scenarios(P) {
    return [
      { key: "fast1", title: "One fast booth", short: "1 fast booth", servers: 1, lines: 1, mu: P.mu_fast, lambda: P.lambda,
        blurb: `One modern booth that serves ${P.mu_fast} cars an hour (one car a minute on average).` },
      { key: "pooled2", title: "Two booths, one shared line", short: "2 booths · shared line", servers: 2, lines: 1, mu: P.mu_slow, lambda: P.lambda,
        blurb: `Two older booths, each ${P.mu_slow} cars an hour. All cars wait in one line and go to whichever booth frees up first.` },
      { key: "separate2", title: "Two booths, separate lines", short: "2 booths · separate lines", servers: 2, lines: 2, mu: P.mu_slow, lambda: P.lambda,
        blurb: `The same two booths, but each has its own lane. Each car is sent to a lane by where it enters the plaza, and it can't switch lanes after that.` },
      { key: "surge", title: "Rush hour: one fast booth, more traffic", short: "1 fast booth · +" + Math.round((P.surge - 1) * 100) + "% traffic", servers: 1, lines: 1, mu: P.mu_fast, lambda: +(P.lambda * P.surge).toFixed(1),
        blurb: `Same single fast booth, but traffic is up ${Math.round((P.surge - 1) * 100)}% (${+(P.lambda * P.surge).toFixed(1)} cars an hour).` }
    ];
  }
  const expo = (u) => -Math.log(1 - u);
  // base random draws shared by all scenarios (common random numbers): unit-rate interarrival and service "work"
  function draws(seed, n) {
    const r = POM.rng(seed), a = [], s = [], tie = [];
    for (let i = 0; i < n; i++) { a.push(expo(r())); s.push(expo(r())); tie.push(r()); }
    return { a, s, tie };
  }
  // simulate one day of scenario sc; times in minutes
  function simulate(P, sc, seed) {
    const T = P.hours * 60, n = Math.ceil(sc.lambda / 60 * T * 1.6) + 50, d = draws(seed, n), cars = [];
    let t = 0;
    for (let i = 0; i < n; i++) { t += d.a[i] / (sc.lambda / 60); if (t > T) break; cars.push({ id: i, arr: t, work: d.s[i], tie: d.tie[i] }); }
    const svc = (c) => c.work / (sc.mu / 60);
    if (sc.lines === 1) {                                   // one FIFO line, first free booth
      const free = Array(sc.servers).fill(0);
      cars.forEach((c) => { let b = 0; for (let k = 1; k < sc.servers; k++) if (free[k] < free[b]) b = k;
        c.line = 0; c.booth = b; c.start = Math.max(c.arr, free[b]); c.dep = c.start + svc(c); free[b] = c.dep; });
    } else {                                                // a lane per booth; cars are assigned a lane by where they enter (random), no switching
      const deps = Array.from({ length: sc.lines }, () => []);
      cars.forEach((c) => {
        const L = Math.floor(c.tie * sc.lines);
        const last = deps[L].length ? deps[L][deps[L].length - 1] : 0;
        c.line = L; c.booth = L; c.start = Math.max(c.arr, last); c.dep = c.start + svc(c); deps[L].push(c.dep);
      });
    }
    return { sc, cars, T, stats: stats(cars, sc, T) };
  }
  function stats(cars, sc, T) {
    const done = cars.filter((c) => c.dep <= T), n = cars.length;
    const wq = cars.map((c) => c.start - c.arr), w = cars.map((c) => c.dep - c.arr);
    const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
    // time-average queue length and busy time over [0, T]
    let areaQ = 0, busy = 0; cars.forEach((c) => { areaQ += Math.max(0, Math.min(c.start, T) - c.arr); busy += Math.max(0, Math.min(c.dep, T) - Math.min(c.start, T)); });
    let maxQ = 0; const ev = []; cars.forEach((c) => { ev.push([c.arr, 1]); ev.push([c.start, -1]); }); ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let q = 0; ev.forEach(([, d]) => { q += d; maxQ = Math.max(maxQ, q); });
    return { n, served: done.length, Wq: mean(wq), W: mean(w), Lq: areaQ / T, util: busy / (T * sc.servers), maxQ,
      pct_wait5: wq.filter((x) => x > 5).length / Math.max(1, n), maxWq: Math.max(0, ...wq) };
  }
  // queue length seen at time t, per line, plus who is where (for animation)
  function stateAt(day, t) {
    const lines = Array.from({ length: day.sc.lines }, () => []), busy = Array(day.sc.servers).fill(null), leaving = [];
    for (const c of day.cars) {
      if (c.arr > t) break;
      if (t < c.start) lines[c.line].push(c); else if (t < c.dep) busy[c.booth] = c; else if (t < c.dep + 0.8) leaving.push(c);
    }
    return { lines, busy, leaving, arrived: day.cars.filter((c) => c.arr <= t).length, served: day.cars.filter((c) => c.dep <= t).length };
  }
  // M/M/s theory (minutes); separate lines approximated as independent M/M/1 with λ/2 each
  function theory(sc) {
    const fact = (k) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return f; };
    const mms = (l, m, s) => { const r = l / m, rho = r / s; if (rho >= 1) return null; let sum = 0; for (let k = 0; k < s; k++) sum += Math.pow(r, k) / fact(k);
      const P0 = 1 / (sum + Math.pow(r, s) / (fact(s) * (1 - rho))), Lq = P0 * Math.pow(r, s) * rho / (fact(s) * Math.pow(1 - rho, 2));
      return { rho, Lq, Wq: Lq / l * 60, W: (Lq / l + 1 / m) * 60 }; };
    return sc.lines === 1 ? mms(sc.lambda, sc.mu, sc.servers) : mms(sc.lambda / sc.lines, sc.mu, 1);
  }
  function replicate(P, sc, k, seed0) { return Array.from({ length: k }, (_, i) => simulate(P, sc, seed0 + 1000 * (i + 1)).stats); }
  // pick a "typical night" for the animated runs: the seed whose four results are closest to the 40-night averages
  const _typ = {};
  function typicalSeed(P) {
    const base = (P.seed || 12345) + 77, key = JSON.stringify([base, P.hours, P.lambda, P.mu_fast, P.mu_slow, P.surge]);
    if (_typ[key]) return _typ[key];
    const SC = scenarios(P), cands = Array.from({ length: 40 }, (_, i) => base + i * 7919);
    const res = cands.map((sd) => SC.map((sc) => simulate(P, sc, sd).stats.Wq));
    const ref = SC.map((_, j) => res.reduce((t, r) => t + r[j], 0) / res.length);
    let best = 0, bd = Infinity;
    res.forEach((r, i) => { const ok = r[1] < r[2] && r[0] < r[3]; const d = r.reduce((t, w, j) => t + Math.abs(Math.log((w + .1) / (ref[j] + .1))), 0) + (ok ? 0 : 99); if (d < bd) { bd = d; best = i; } });
    return (_typ[key] = cands[best]);
  }
  window.QSIM = { DEFAULTS, scenarios, simulate, stateAt, theory, replicate, typicalSeed };
})();
