// Complaint Detective — shared model (game + dashboard). Heizer Ch. 6, the seven tools of TQM.
// Sunny Toy Works sells toy cars online. Students sort customer complaints into categories and
// complaint types for 8 weeks (a check sheet), then build a Pareto chart, a p-chart and a
// cause-and-effect diagram, and pick one improvement project.
(function () {
  const DEFAULTS = {
    weeks: 8, per_week: 5, orders: 1000, rate: 0.035,   // orders per week; base complaints per order
    spike_week: 6, spike: 0.04,                        // one-off: trial courier in week 6 adds late deliveries
    noise: 0.15
  };
  const CATS = [
    { k: "product", name: "Product defect", e: "🔧", hint: "Something is wrong with the toy itself" },
    { k: "shipping", name: "Shipping & delivery", e: "🚚", hint: "Late, wrong or broken on the way" },
    { k: "packaging", name: "Packaging", e: "📦", hint: "The box, not the toy" },
    { k: "billing", name: "Billing", e: "💳", hint: "Charges, refunds, promo codes" },
    { k: "service", name: "Customer service", e: "☎️", hint: "How we treated the customer" }
  ];
  // w = share of base complaints (sums to 100)
  const TYPES = [
    { id: "wheels", cat: "product", name: "Wheels fall off", w: 26, texts: [
      "Two days after my son opened it, a front wheel came off and rolled under the couch.",
      "The wheels keep popping off whenever the car hits a wall. Not very sturdy!",
      "One of the back wheels was loose right out of the box and fell off on the first run."] },
    { id: "battery", cat: "product", name: "Motor / battery doesn't work", w: 14, texts: [
      "New batteries in, switch on, and nothing. The car won't move at all.",
      "The motor makes a buzzing sound but the wheels don't turn.",
      "It ran for ten minutes and then died. Fresh batteries didn't help."] },
    { id: "missing", cat: "product", name: "Missing parts", w: 7, texts: [
      "The kit was supposed to come with a spoiler and stickers. Neither was in the box.",
      "We counted the pieces twice. The remote control was not included."] },
    { id: "paint", cat: "product", name: "Paint chipped or peeling", w: 5, texts: [
      "The red paint is flaking off the hood after one afternoon of play.",
      "There were chips in the paint on the roof when we opened it."] },
    { id: "late", cat: "shipping", name: "Arrived late", w: 18, texts: [
      "Ordered for a birthday with 3-day shipping. It showed up a week later, after the party.",
      "Tracking said 'out for delivery' for four days. Finally arrived yesterday.",
      "The delivery date kept slipping. It came 6 days after you promised."] },
    { id: "transit", cat: "shipping", name: "Damaged in shipping", w: 9, texts: [
      "The outer carton had a hole in it and the car inside had a snapped-off bumper.",
      "Arrived with the windshield cracked. The shipping box looked like it had been run over."] },
    { id: "wrong", cat: "shipping", name: "Wrong item sent", w: 3, texts: [
      "I ordered the blue racer and received a yellow dump truck.",
      "This is the 1:24 size, not the 1:18 model I paid for."] },
    { id: "crushed", cat: "packaging", name: "Gift box crushed (toy OK)", w: 3, texts: [
      "The toy itself is fine, but the display box is dented and torn. It was meant to be a gift.",
      "Car works great, but the box was crumpled so I can't wrap it nicely."] },
    { id: "hardopen", cat: "packaging", name: "Hard to open", w: 1.5, texts: [
      "It took scissors, pliers and 20 minutes to free the car from all the twist ties.",
      "The plastic clamshell cut my finger. Please make it easier to open."] },
    { id: "double", cat: "billing", name: "Charged twice", w: 4, texts: [
      "My credit card shows two charges of $34.99 for one order.",
      "I was billed twice for the same car. Please refund one."] },
    { id: "promo", cat: "billing", name: "Promo code not applied", w: 2.5, texts: [
      "The SUMMER20 code said 'accepted' but the total didn't go down.",
      "I used the newsletter discount code and was still charged full price."] },
    { id: "hold", cat: "service", name: "Long wait on the phone", w: 4, texts: [
      "I was on hold for 45 minutes before anyone picked up.",
      "Called three times and never got past the hold music."] },
    { id: "rude", cat: "service", name: "Unhelpful or rude agent", w: 2, texts: [
      "The agent told me it was my fault and hung up.",
      "The person on chat ignored my question and kept pasting the same link."] }
  ];
  const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));
  const CAT = Object.fromEntries(CATS.map((c) => [c.k, c]));
  const WSUM = TYPES.reduce((s, t) => s + t.w, 0);
  const NAMES = ["Maria G.", "Tom B.", "Aisha K.", "Jun L.", "Priya S.", "Dan W.", "Elena R.", "Kofi A.", "Hannah M.", "Luis P.", "Grace T.", "Omar F.",
    "Sofia D.", "Ben H.", "Mei C.", "Jake O.", "Nadia Y.", "Chris V.", "Ruth N.", "Sam E."];
  const CHANNELS = [["📧", "Email"], ["☎️", "Phone call"], ["⭐", "Online review"], ["💬", "Chat"]];

  // Cause-and-effect (fishbone) for the chronic #1 product problem
  const BONES = [
    { k: "people", name: "People (manpower)" }, { k: "machines", name: "Machines" }, { k: "methods", name: "Methods" },
    { k: "materials", name: "Materials" }, { k: "measurement", name: "Measurement" }, { k: "environment", name: "Environment" }];
  const CAUSES = [
    { t: "New hires were never trained on wheel fitting", b: "people" },
    { t: "Axle press is out of calibration", b: "machines" },
    { t: "Work instruction has no step to check wheel fit", b: "methods" },
    { t: "Wheel hubs now come from a cheaper supplier", b: "materials" },
    { t: "The go/no-go gauge for axle fit is worn", b: "measurement" },
    { t: "Hot, humid summer air makes the plastic swell", b: "environment" }];

  // Improvement projects: fix share of the targeted complaint type (base rate, not the one-off spike)
  const PROJECTS = [
    { k: "wheels", t: "Recalibrate the axle press, add a wheel-fit check, retrain new hires", target: "wheels", cut: 0.7, e: "🔧" },
    { k: "late", t: "Switch every order to a premium courier", target: "late", cut: 0.5, e: "🚚" },
    { k: "battery", t: "Inspect every incoming motor and battery from the supplier", target: "battery", cut: 0.6, e: "🔋" },
    { k: "hold", t: "Hire two more call-center agents", target: "hold", cut: 0.8, e: "☎️" }];

  // ---------- the 8 weeks of data (same for everyone in a session) ----------
  function data(P) {
    const r = POM.rng((P.seed || 1) * 31 + 5), W = P.weeks, weeks = [];
    const jit = () => 1 + P.noise * (2 * r() - 1);
    for (let w = 1; w <= W; w++) {
      const orders = Math.round(P.orders * (1 + 0.06 * (2 * r() - 1)));
      const counts = {};
      TYPES.forEach((t) => {
        let ex = orders * P.rate * t.w / WSUM;
        if (t.id === "late" && w === P.spike_week) ex += orders * P.spike;
        counts[t.id] = Math.max(0, Math.round(ex * jit()));
      });
      const total = Object.values(counts).reduce((s, x) => s + x, 0);
      weeks.push({ week: w, orders, counts, total, p: total / orders });
    }
    const totals = {}; TYPES.forEach((t) => totals[t.id] = weeks.reduce((s, x) => s + x.counts[t.id], 0));
    const N = weeks.reduce((s, x) => s + x.total, 0), orders = weeks.reduce((s, x) => s + x.orders, 0);
    const pareto = TYPES.map((t) => ({ id: t.id, n: totals[t.id] })).sort((a, b) => b.n - a.n || TYPES.indexOf(TYPE[a.id]) - TYPES.indexOf(TYPE[b.id]));
    let cum = 0; pareto.forEach((x) => { cum += x.n; x.pct = x.n / N; x.cum = cum / N; });
    const vital = []; for (const x of pareto) { vital.push(x.id); if (x.cum >= 0.8 - 1e-9) break; }
    const pbar = N / orders, nbar = orders / W, sig = Math.sqrt(pbar * (1 - pbar) / nbar);
    const pc = { pbar, nbar, ucl: pbar + 3 * sig, lcl: Math.max(0, pbar - 3 * sig) };
    pc.out = weeks.filter((x) => x.p > pc.ucl || x.p < pc.lcl).map((x) => x.week);
    const byCat = weeks.map((x) => Object.fromEntries(CATS.map((c) => [c.k, TYPES.filter((t) => t.cat === c.k).reduce((s, t) => s + x.counts[t.id], 0)])));
    // projects: complaints avoided per week, on the normal (non-spike) level
    const normal = (id) => weeks.filter((x) => !(id === "late" && x.week === P.spike_week)).reduce((s, x, _, a) => s + x.counts[id] / a.length, 0);
    const proj = PROJECTS.map((p) => ({ ...p, base: normal(p.target), saved: normal(p.target) * p.cut }));
    const best = Math.max(...proj.map((p) => p.saved));
    return { weeks, totals, N, orders, pareto, vital, pc, byCat, proj, best };
  }

  // the complaints a student sorts in week w (drawn from that week's mix)
  function sample(P, w) {
    const D = data(P), wk = D.weeks[w - 1], r = POM.rng((P.seed || 1) * 977 + w * 131);
    const pool = []; TYPES.forEach((t) => { for (let i = 0; i < wk.counts[t.id]; i++) pool.push(t.id); });
    const out = [], used = {};
    for (let i = 0; i < P.per_week && pool.length; i++) {
      let id = pool.splice(Math.floor(r() * pool.length), 1)[0];
      if (used[id] >= 2 && pool.some((x) => !used[x])) { pool.push(id); id = pool.splice(pool.findIndex((x) => !used[x]), 1)[0]; }   // keep variety
      used[id] = (used[id] || 0) + 1;
      const t = TYPE[id], k = Math.floor(r() * t.texts.length) + (w + i) ;
      out.push({ i, id, cat: t.cat, text: t.texts[k % t.texts.length], who: NAMES[Math.floor(r() * NAMES.length)], ch: CHANNELS[Math.floor(r() * CHANNELS.length)] });
    }
    return out;
  }

  // scoring: cost warm-up 10, sorting 30, Pareto 20, p-chart 15, fishbone 10, decision 15 = 100
  const quizPts = (st) => Object.values(st || {}).reduce((s, q) => s + (q.ok ? [0, 5, 3, 1][q.tries] || 0 : 0), 0);
  function score(ev, P) {
    const D = data(P), weeks = ev.week || [];
    const n = weeks.reduce((s, w) => s + w.answers.length, 0);
    const pts = weeks.reduce((s, w) => s + w.answers.reduce((a, x) => a + (x.ok_type ? 1 : x.ok_cat ? 0.5 : 0), 0), 0);
    const sort = n ? 30 * pts / n : 0;
    const coq = ev.classify ? 10 * ev.classify.correct / COQ_ITEMS.length : 0;
    const par = ev.pareto ? quizPts(ev.pareto.quiz) + 5 * jacc(ev.pareto.vital || [], D.vital) : 0;
    const pch = ev.pchart ? quizPts(ev.pchart.quiz) + (same(ev.pchart.out || [], D.pc.out) ? 5 : 0) : 0;
    const fish = ev.fishbone ? 10 * ev.fishbone.correct / CAUSES.length : 0;
    const pr = ev.decision ? D.proj.find((p) => p.k === ev.decision.pick) : null;
    const dec = pr ? 15 * pr.saved / D.best : 0;
    return { coq, sort, par, pch, fish, dec, total: Math.round(coq + sort + par + pch + fish + dec) };
  }
  const jacc = (a, b) => { const A = new Set(a), B = new Set(b), i = [...A].filter((x) => B.has(x)).length, u = new Set([...a, ...b]).size; return u ? i / u : 0; };
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

  // warm-up: the four costs of quality (Heizer Ch. 6)
  const COQ_ITEMS = [
    { t: "Training workers in quality methods", c: "prevention" },
    { t: "Testing incoming parts from suppliers", c: "appraisal" },
    { t: "Reworking a defective unit before it ships", c: "internal" },
    { t: "Warranty repairs and product returns", c: "external" },
    { t: "Designing the product to be easier to assemble right", c: "prevention" },
    { t: "Scrap from units that fail final inspection", c: "internal" },
    { t: "Lost future sales from unhappy customers", c: "external" },
    { t: "Wages of inspectors checking finished units", c: "appraisal" }];
  const COQ_CATS = { prevention: "Prevention", appraisal: "Appraisal", internal: "Internal failure", external: "External failure" };

  window.QUAL = { COQ_ITEMS, COQ_CATS, DEFAULTS, CATS, CAT, TYPES, TYPE, BONES, CAUSES, PROJECTS, data, sample, score, jacc };
})();
