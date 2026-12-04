/* mg_gather.js: the gathering mini-games on the shared core (mgcore.js). [OURS] [mgacts]
   Owner (3 Dec 2026): "not timed, mechanical, unique on phone AND PC, AAA". Part 4 of the mini-game rework. Nothing here
   counts down: you read the plant or the rock, then do the move with your hands. Quality comes from precision and
   choices, never speed.
     HARVEST (harvestgame.js opens it; harvest.js keeps the yields: rough 1, good 2, perfect 3)
       flower  SNIP: cut across the stem on the gold node mark, along the slant of the dashed guide, without slicing a
               leaf. Phone: one swipe. PC: the shears follow the mouse, Q / E or the wheel tilt them, click snips.
       root    DIG: draw a ring of spade cuts round the root: close enough to lift it, never through a root line
               (the tips that poke out show how far it spreads). Phone: draw the ring. PC: click spade stabs, Enter lifts.
       fungus  SCRAPE: run the knife along the seam where the shelf meets the bark, from the hinge dot, in one stroke.
       nirn    EASE OUT: pull along the way the stalk leans, straight and far enough to clear the mud. Off the lean the
               strain lines go red and the root tears. PC: A / D set the angle, W eases it up one notch at a time.
       berry   PICK: twist each ripe berry off AWAY from its little stalk (green ones are hatched: leave them). PC: click a
               berry, then the direction key.
       egg     LIFT: guide the egg out through a gap in the twigs to the basket without knocking it. PC: arrow keys nudge it.
       clam    PRY: slide the knife into the lip where the bubbles rise, along the seam. PC: aim with the mouse, Q / E tilt.
     MINING (minegame.js opens it; its rules stay: plan / strike / 3-2-1 blow power, a clean split on a Perfect)
       The rock face is a wall of stones. Ore stones show a crack with a wide mouth: swipe INTO the mouth, ALONG the
       crack (phone), or put the pick on it, turn it with Q / E or the wheel and click (PC). On the mouth and along the
       crack = a Perfect blow (3), near it = Good (2), off it = a glancing blow (1). Each blow opens the next crack.
       Veins you haven't spotted look like plain rock until you hit them; plain rock breaks at once and wastes the swing.
   Tolerances (TOL) are calibrated in tests/test_mg_acts.js so the model average player lands near the old games'
   spread (25% Perfect, 55% Good, 20% rough): yields and gold per hour stay as they were. Perks keep their ids and get
   real effects here: Sure Hands (hfast) = the harvest's own tolerance (×1.3 via HARVEST.tolOf) and bigger guides;
   Prospector (prospect) = every vein shows, and their cracks show their mouths clearly; Green Thumb doubles as before. */
const MGGATHER = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, { fromError, blend, clamp, angDiff, angOf, dist, gauss } = C;
  const R1 = (v) => (+v).toFixed(1);
  const tr = C.tr, esc = C.esc;
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const lineD = (pts) => "M" + pts.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L");
  const polar = (cx, cy, r, a) => [cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r];
  const axial = (a, b) => { const d = angDiff(a, b); return Math.min(d, 180 - d); };   // angle between two LINES (no direction)
  /* where segment p1-p2 meets segment p3-p4: [x, y, t] or null */
  function cross(p1, p2, p3, p4) {
    const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]); if (Math.abs(d) < 1e-9) return null;
    const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d, u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1]), t] : null;
  }
  const inEll = (p, e) => ((p[0] - e.x) / e.rx) ** 2 + ((p[1] - e.y) / e.ry) ** 2 <= 1;
  const quad = (p0, p1, p2, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; });

  /* every game's tolerances in one table (× w: Sure Hands, Easy timing). Calibrated in tests/test_mg_acts.js. */
  const TOL = {
    snip: 1.02, root: 0.31, scrape: 0.79, nirn: 1.5, berry: 0.43, egg: 0.118, clam: 0.68,   // harvest: each kind's combined error, in its own units
    mine: 0.72,                                                                         // mining: blow error (mouth distance + crack angle)
  };
  const GOOD = { snip: 2.16, root: 2.0, scrape: 3.3, nirn: 1.64, berry: 2.14, egg: 5.8, clam: 1.97, mine: 1.95 };   // where Good ends, in tolerances
  const sc = (k, e, w) => fromError(e, TOL[k] * w, GOOD[k]);

  const ink = (cls, d, extra = "") => `<path class="${cls}" d="${d}"${extra}/>`;
  const DEFS = `<defs><pattern id="mgaHatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V2.4" stroke="rgba(30,40,20,.7)" stroke-width=".9"/></pattern>
    <radialGradient id="mgaGlow"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient></defs>`;
  /* the painting of this plant (harvest-<kind>.webp) as a small framed specimen in the corner: the real art we have */
  const specimen = (kind) => { try { const u = typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url("harvest-" + kind) : ""; return u && kind !== "clam" ? `<g class="mga-spec"><rect x="2" y="2" width="20" height="20" rx="2"/><image href="${u}" x="2.5" y="2.5" width="19" height="19" preserveAspectRatio="xMidYMid slice"/></g>` : ""; } catch (e) { return ""; } };
  const leafPath = (x, y, ang, L, W) => { const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c - v * s, y + u * s + v * c]; const p = [P(0, 0), P(L * 0.5, -W), P(L, 0), P(L * 0.5, W)]; return `M${R1(p[0][0])} ${R1(p[0][1])}Q${R1(p[1][0])} ${R1(p[1][1])} ${R1(p[2][0])} ${R1(p[2][1])}Q${R1(p[3][0])} ${R1(p[3][1])} ${R1(p[0][0])} ${R1(p[0][1])}Z`; };
  /* a leaf as an ellipse (for hit tests) */
  const leafEll = (x, y, ang, L, W) => ({ x: x + Math.cos((ang * Math.PI) / 180) * L * 0.5, y: y + Math.sin((ang * Math.PI) / 180) * L * 0.5, rx: L * 0.5, ry: W * 0.75, ang });
  const inLeaf = (p, e) => { const a = (-e.ang * Math.PI) / 180, dx = p[0] - e.x, dy = p[1] - e.y; return inEll([dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)], { x: 0, y: 0, rx: e.rx, ry: e.ry }); };

  // ================================================================== HARVEST: the seven ways to pick
  const K = {};
  /* ---- flower: snip the stem at the node, along the slant */
  K.flower = {
    setup(ctx) {
      const { rnd } = ctx, bend = (rnd() - 0.5) * 22, top = [50 + bend * 0.6, 12];
      const stem = quad([50, 96], [50 + bend, 55], top, 24);
      const yc = 52 + rnd() * 22, slant = (rnd() < 0.5 ? -1 : 1) * (22 + rnd() * 16);
      const at = stem.reduce((b, p) => (Math.abs(p[1] - yc) < Math.abs(b[1] - yc) ? p : b), stem[0]);
      const leaves = [[at[0], yc - 7 - rnd() * 4, 180 + 25 + rnd() * 25, 20, 5], [at[0], yc + 8 + rnd() * 4, -25 - rnd() * 25, 21, 5.5], [at[0], yc - 18 - rnd() * 6, -20 - rnd() * 20, 16, 4], [at[0], yc + 22 + rnd() * 6, 200, 17, 4.5]]
        .map(([x, y, a, L, W]) => { const s = stem.reduce((b, p) => (Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b), stem[0]); return { x: s[0], y, ang: a, L, W }; });
      return { stem, cut: [at[0], yc], slant, leaves, heads: Array.from({ length: 9 }, (_, i) => [top[0] + (i % 2 ? 3.5 : -3.5), top[1] + i * 3.2]) };
    },
    /* answer: { line: [[x0,y0],[x1,y1]] } (the cut) */
    err(pz, ans) {
      const L = ans && ans.line; if (!L || L.length < 2) return { e: 9 };
      let hit = null; for (let i = 1; i < pz.stem.length && !hit; i++) hit = cross(L[0], L[1], pz.stem[i - 1], pz.stem[i]);
      if (!hit) return { e: 9, miss: 1 };
      const dy = Math.abs(hit[1] - pz.cut[1]) / 3, da = axial(angOf(L[1][0] - L[0][0], L[1][1] - L[0][1]), (pz.slant + 360) % 360) / 14;
      let bruise = 0; for (const lf of pz.leaves) { const e = leafEll(lf.x, lf.y, lf.ang, lf.L, lf.W); for (let k = 0; k <= 20; k++) { const p = [L[0][0] + (L[1][0] - L[0][0]) * k / 20, L[0][1] + (L[1][1] - L[0][1]) * k / 20]; if (inLeaf(p, e)) { bruise++; break; } } }
      return { e: Math.hypot(dy, da) + bruise * 0.9, dy, da, bruise };
    },
    sim(pz, skill, rnd) {
      const k = 1.25 - skill, y = pz.cut[1] + gauss(rnd) * 3.1 * k, a = pz.slant + gauss(rnd) * 12 * k + (rnd() < 0.12 * k ? 30 : 0);
      const at = pz.stem.reduce((b, p) => (Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b), pz.stem[0]), half = 9 + rnd() * 5 * k + (rnd() < 0.25 * k ? 8 : 0);
      const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
      return { line: [[at[0] - c * half, y - s * half], [at[0] + c * half, y + s * half]] };
    },
    demo(pz, pc) { const c = Math.cos((pz.slant * Math.PI) / 180) * 12, s = Math.sin((pz.slant * Math.PI) / 180) * 12; return pc ? { taps: [pz.cut], keys: ["Q", "E", "LMB"], line: "Tilt the shears to the guide, click on the gold mark" } : { strokes: [[[pz.cut[0] - c, pz.cut[1] - s], [pz.cut[0] + c, pz.cut[1] + s]]], line: "Swipe across the stem on the gold mark, along the guide" }; },
    tip: "Cut across the stem on the gold mark, along the dashed slant. Don't slice a leaf",
    tipPC: "Tilt the shears with Q / E (or the wheel) to the dashed slant, click on the gold mark",
  };
  /* ---- root: a ring of cuts round the root, outside every root line */
  K.root = {
    setup(ctx) {
      const { rnd } = ctx, c = [50, 50], roots = [], tips = [];
      const n = 6 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const a = 15 + (150 / (n - 1)) * i + (rnd() - 0.5) * 12, L = 16 + rnd() * 14, pts = [c.slice()];
        let x = c[0], y = c[1], aa = a;
        for (let k = 1; k <= 5; k++) { aa += (rnd() - 0.5) * 18; x += Math.cos((aa * Math.PI) / 180) * L / 5; y += Math.sin((aa * Math.PI) / 180) * L / 5; pts.push([x, y]); }
        roots.push(pts); if (rnd() < 0.75) tips.push(pts[pts.length - 1]);
      }
      if (!tips.length) tips.push(roots[0][roots[0].length - 1]);
      return { c, roots, tips, ground: 44, margin: 5.5, leaves: Array.from({ length: 5 }, (_, i) => [50, 44, -90 + (i - 2) * 22, 18 - Math.abs(i - 2) * 2, 3.5]) };
    },
    clear(pz, p) { let m = Infinity; for (const r of pz.roots) for (let i = 1; i < r.length; i++) m = Math.min(m, segDist(p, r[i - 1], r[i])); return m; },
    /* answer: { ring: [[x, y], ...] } (closed by joining the ends) */
    err(pz, ans) {
      const R = ans && ans.ring; if (!R || R.length < 4) return { e: 9 };
      const pts = C.resample(R.concat([R[0]]), 60);
      let cut = 0, dev = 0;
      for (const p of pts) { const cl = K.root.clear(pz, p); if (cl < 1.6) cut++; dev += Math.abs(cl - pz.margin); }
      dev /= pts.length;
      // does it go all the way round the root? (the angle swept round its centre)
      const cc = [pz.c[0], pz.c[1] + 8]; let sweep = 0;
      for (let i = 1; i < pts.length; i++) { let d = angOf(pts[i][0] - cc[0], pts[i][1] - cc[1]) - angOf(pts[i - 1][0] - cc[0], pts[i - 1][1] - cc[1]); d = ((d + 540) % 360) - 180; sweep += d; }
      const round = clamp(Math.abs(sweep) / 330), gap = dist(R[0], R[R.length - 1]);
      return { e: dev / 3.2 + (cut / pts.length) * 7 + (1 - round) * 3 + Math.max(0, gap - 12) / 10, cut, dev, round };
    },
    sim(pz, skill, rnd) {
      const k = 1.25 - skill, cc = [pz.c[0], pz.c[1] + 8], out = [];
      const greedy = (rnd() < 0.2 * k ? 2.5 * k : 0) + gauss(rnd) * 1.6 * k;   // a little too close or too wide all round
      let wob = 0;
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * 360; let r = 4;
        while (r < 48) { const p = polar(cc[0], cc[1], r, a); if (K.root.clear(pz, p) >= pz.margin) break; r += 0.5; }
        wob = wob * 0.7 + gauss(rnd) * 1.6 * k; r = Math.max(3, r + wob - greedy); out.push(polar(cc[0], cc[1], r, a));
      }
      return { ring: out };
    },
    demo(pz, pc) { const cc = [pz.c[0], pz.c[1] + 8], ring = Array.from({ length: 25 }, (_, i) => polar(cc[0], cc[1], 30, i * 15)); return pc ? { taps: ring.filter((_, i) => i % 4 === 0), keys: ["LMB", "Enter"], line: "Click spade cuts round it, outside the roots, then Enter" } : { strokes: [ring], line: "Draw a ring round the root, just outside the root tips" }; },
    tip: "Draw a ring of cuts round the root: outside every root line, but close",
    tipPC: "Click spade cuts round the root, outside every root line; Enter lifts it",
  };
  /* ---- fungus: one stroke along the seam from the hinge */
  K.fungus = {
    setup(ctx) {
      const { rnd } = ctx, y0 = 52 + rnd() * 10, dir = rnd() < 0.5;
      const p0 = [18, y0 + (rnd() - 0.5) * 8], p1 = [50, y0 - 6 - rnd() * 10], p2 = [82, y0 + (rnd() - 0.5) * 8];
      const seam = quad(dir ? p0 : p2, p1, dir ? p2 : p0, 30);
      return { seam, tpl: { id: "seam", strokes: [seam] } };
    },
    err(pz, ans) {
      const s = ans && ans.strokes; if (!s || !s.length || s[0].length < 2) return { e: 9 };
      const r = C.compare([s[0]], pz.tpl);
      // the knife must start on the hinge (the seam's first end)
      const st = dist(s[0][0], pz.seam[0]) / 30;
      return { e: (r.err + Math.max(0, st - 0.12) * 0.05) / 0.034, raw: r.err, cov: r.coverage };
    },
    sim(pz, skill, rnd) { return { strokes: C.noisy(pz.tpl, 1.3 + (1.15 - skill) * 3.2, rnd, { cut: rnd() < 0.15 * (1.2 - skill) ? 0.25 : 0 }) }; },
    demo: (pz) => ({ strokes: [pz.seam], line: "From the bright dot, along the seam, in one stroke" }),
    tip: "From the bright dot, run the knife along the seam in one stroke",
  };
  /* ---- nirn: pull along the lean */
  K.nirn = {
    setup(ctx) { const { rnd } = ctx, lean = -90 + (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 26); return { tuber: [50 + (rnd() - 0.5) * 10, 74], lean, mud: 62, need: 26 }; },
    err(pz, ans) {
      const P = ans && ans.path; if (!P || P.length < 2) return { e: 9 };
      const grip = dist(P[0], pz.tuber) / 5;
      const pts = C.resample(P, 24); let off = 0, n = 0;
      for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); if (d < 0.05) continue; off += angDiff(angOf(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), (pz.lean + 360) % 360) * d; n += d; }
      off = n ? off / n : 90;
      const far = dist(P[0], P[P.length - 1]), short = Math.max(0, pz.need - far) / 8;
      return { e: off / 11 + Math.max(0, grip - 0.4) + short, off, far, strain: off / 25 };
    },
    sim(pz, skill, rnd) {
      const k = 1.25 - skill, a = pz.lean + gauss(rnd) * 10 * k + (rnd() < 0.15 * k ? (rnd() < 0.5 ? -1 : 1) * 25 : 0), wob = 5 * k, out = [[pz.tuber[0] + gauss(rnd) * 1.5 * k, pz.tuber[1] + gauss(rnd) * 1.5 * k]], L = pz.need + 2 + rnd() * 6 - (rnd() < 0.12 * k ? 10 : 0);
      for (let i = 1; i <= 10; i++) { const p = polar(out[0][0], out[0][1], (L * i) / 10, a + gauss(rnd) * wob); out.push(p); }
      return { path: out };
    },
    demo(pz, pc) { const e = polar(pz.tuber[0], pz.tuber[1], 30, pz.lean); return pc ? { taps: [pz.tuber], keys: ["A", "D", "W"], line: "Set the angle to the stalk's lean (A / D), ease it up with W" } : { strokes: [[pz.tuber, e]], line: "Pull along the way the stalk leans" }; },
    tip: "Pull it out along the way its stalk leans: straight, and far enough to clear the mud",
    tipPC: "A / D turn the pull to the stalk's lean, W eases it up a notch",
  };
  /* ---- berry: twist each ripe one off away from its stalk */
  const DIR8 = [0, 45, 90, 135, 180, 225, 270, 315];
  K.berry = {
    setup(ctx) {
      const { rnd } = ctx, spots = [[30, 34], [52, 26], [72, 36], [24, 56], [46, 50], [68, 58], [38, 72], [60, 76], [80, 70]].sort(() => rnd() - 0.5);
      const nr = 3 + Math.floor(rnd() * 2), ng = 2 + Math.floor(rnd() * 2);
      const berries = spots.slice(0, nr + ng).map(([x, y], i) => ({ x: x + (rnd() - 0.5) * 4, y: y + (rnd() - 0.5) * 4, ripe: i < nr, stalk: DIR8[Math.floor(rnd() * 8)] }));
      return { berries, r: 5.2 };
    },
    /* answer: { picks: [[i, ang], ...] } in order */
    err(pz, ans) {
      const P = (ans && ans.picks) || []; let off = 0, n = 0, green = 0; const got = new Set();
      for (const [i, a] of P) { const b = pz.berries[i]; if (!b || got.has(i)) continue; got.add(i); if (!b.ripe) { green++; continue; } off += angDiff(a, (b.stalk + 180) % 360); n++; }
      const ripe = pz.berries.filter((b) => b.ripe).length, left = ripe - n;
      return { e: (n ? off / n : 90) / 26 + green * 0.9 + left * 0.8, green, left };
    },
    sim(pz, skill, rnd) {
      const k = 1.25 - skill, picks = [];
      pz.berries.forEach((b, i) => {
        if (b.ripe) picks.push([i, (b.stalk + 180 + gauss(rnd) * 26 * k + 360) % 360]);
        else if (rnd() < 0.06 * k) picks.push([i, 0]);
      });
      return { picks };
    },
    demo(pz, pc) { const b = pz.berries.find((x) => x.ripe), e = polar(b.x, b.y, 12, b.stalk + 180); return pc ? { taps: [[b.x, b.y]], keys: [C.KEY_OF_DIR[C.dir8(b.stalk + 180)]], line: "Click a red berry, then the key away from its stalk" } : { strokes: [[[b.x, b.y], e]], line: "Swipe each red berry away from its stalk" }; },
    tip: "Twist each red berry off away from its stalk. Leave the hatched green ones",
    tipPC: "Click a red berry, then the direction key away from its stalk. Leave the hatched green ones",
  };
  /* ---- egg: out through a gap, to the basket */
  K.egg = {
    setup(ctx) {
      const { rnd } = ctx, c = [52, 64], twigs = [], gapA = 200 + rnd() * 110, gapW = 26 + rnd() * 10;
      // a crown of twigs round the nest, one gap; a couple of loose twigs over the top
      for (let a = 0; a < 360; a += 24) {
        const mid = (a + 12) % 360; if (angDiff(mid, gapA) < gapW) continue;
        const r = 22 + rnd() * 3, p0 = polar(c[0], c[1], r, a + rnd() * 4), p1 = polar(c[0], c[1], r + 2 + rnd() * 6, a + 22 + rnd() * 6);
        twigs.push([p0, p1]);
      }
      const sd = rnd() < 0.5 ? -1 : 1, g0 = polar(c[0], c[1], 31, gapA + sd * 17); twigs.push([g0, polar(g0[0], g0[1], 11, gapA + sd * (80 + rnd() * 20))]);
      // keep the way out clear: no twig within reach of the egg's straight path out of the gap
      const out = [c, polar(c[0], c[1], 44, gapA)], ok = (t) => Math.min(segDist(t[0], out[0], out[1]), segDist(t[1], out[0], out[1]), segDist(out[1], t[0], t[1])) > 8.5 && !cross(t[0], t[1], out[0], out[1]);
      const bk = polar(c[0], c[1], 44, gapA + (rnd() - 0.5) * 30);
      return { c, egg: c.slice(), r: 5.5, twigs: twigs.filter(ok), basket: [clamp(bk[0], 12, 88), clamp(bk[1], 12, 40)], gapA };
    },
    /* answer: { path: [[x, y], ...] } (the egg's centre) */
    err(pz, ans) {
      const P = ans && ans.path; if (!P || P.length < 2) return { e: 9 };
      const pts = C.resample(P, Math.max(20, Math.round(C.pathLen(P) / 1.2)));
      let pen = 0, knocks = 0, inHit = false;
      for (const p of pts) { let m = Infinity; for (const t of pz.twigs) m = Math.min(m, segDist(p, t[0], t[1])); const d = Math.max(0, pz.r + 3.5 - m); pen += d > 3.5 ? 1 + (d - 3.5) * 2 : d * 0.25; if (d > 4.1 && !inHit) { knocks++; inHit = true; } else if (d <= 3.7) inHit = false; }
      const home = dist(P[P.length - 1], pz.basket);
      return { e: pen / 5 + knocks * 0.55 + Math.max(0, home - 8) / 6, knocks };
    },
    sim(pz, skill, rnd) {
      const k = 1.25 - skill, out = [pz.c.slice()], g = polar(pz.c[0], pz.c[1], 22, pz.gapA), g2 = polar(pz.c[0], pz.c[1], 36, pz.gapA);
      const wob = 2.6 * k, via = [g, g2, [(g2[0] + pz.basket[0]) / 2, (g2[1] + pz.basket[1]) / 2], pz.basket];
      let p = pz.c.slice();
      for (const v of via) { for (let i = 1; i <= 6; i++) { const q = [p[0] + (v[0] - p[0]) * i / 6 + gauss(rnd) * wob, p[1] + (v[1] - p[1]) * i / 6 + gauss(rnd) * wob]; out.push(q); } p = v; }
      return { path: out };
    },
    demo(pz, pc) { const g = polar(pz.c[0], pz.c[1], 28, pz.gapA); return pc ? { taps: [pz.c], keys: ["Up", "Left", "Right", "Down"], line: "Nudge the egg out through the gap with the arrow keys" } : { strokes: [[pz.c, g, pz.basket]], line: "Drag the egg out through the gap to the basket" }; },
    tip: "Drag the egg out through the gap in the twigs to the basket. Don't knock it",
    tipPC: "Nudge the egg with the arrow keys (or drag it): out through the gap, to the basket",
  };
  /* ---- clam: knife into the lip where the bubbles rise, along the seam */
  K.clam = {
    setup(ctx) {
      const { rnd } = ctx, c = [50, 56], rx = 26, ry = 17, t = -150 + rnd() * 120;   // the weak spot on the lip (deg round the shell)
      const at = [c[0] + Math.cos((t * Math.PI) / 180) * rx, c[1] + Math.sin((t * Math.PI) / 180) * ry * 0.35];
      const tangent = angOf(-Math.sin((t * Math.PI) / 180) * rx, Math.cos((t * Math.PI) / 180) * ry * 0.35);
      const inward = angOf(c[0] - at[0], c[1] - at[1]);
      return { c, rx, ry, at, ang: (inward + 360) % 360, tangent, t };
    },
    /* answer: { p: [x, y] (where the knife goes in), ang (its push, deg) } */
    err(pz, ans) { if (!ans || !ans.p) return { e: 9 }; const d = dist(ans.p, pz.at) / 3.2, a = angDiff(ans.ang, pz.ang) / 16; return { e: Math.hypot(d, a), d, a }; },
    sim(pz, skill, rnd) { const k = 1.25 - skill; return { p: [pz.at[0] + gauss(rnd) * 2.8 * k, pz.at[1] + gauss(rnd) * 2.2 * k], ang: (pz.ang + gauss(rnd) * 15 * k + 360) % 360 }; },
    demo(pz, pc) { const s = polar(pz.at[0], pz.at[1], -14, pz.ang); return pc ? { taps: [pz.at], keys: ["Q", "E", "LMB"], line: "Point the knife into the bubbles, tilt it along the seam, click" } : { strokes: [[s, pz.at]], line: "Swipe into the bubbles, along the seam" }; },
    tip: "Slide the knife into the lip where the bubbles rise, along the seam",
    tipPC: "Point the knife at the bubbles, tilt it with Q / E (or the wheel), click to push",
  };

  const harvest = C.define({
    id: "harvest",
    tip: "Read the plant, then pick it the way it wants",
    setup(ctx) { const kind = K[ctx.g.kind] ? ctx.g.kind : "flower"; return Object.assign({ kind, vb: [0, 0, 100, 100] }, K[kind].setup(ctx)); },
    score(pz, ans, ctx) { const r = K[pz.kind].err(pz, ans); return { score: sc(pz.kind === "fungus" ? "scrape" : pz.kind === "flower" ? "snip" : pz.kind, r.e, ctx.w), parts: r }; },
    sim(pz, skill, rnd) { return K[pz.kind].sim(pz, skill, rnd); },
    demo(pz, pc) { return K[pz.kind].demo(pz, pc); },
    view: (api, pz) => harvestView(api, pz, false),
    viewPC: (api, pz) => harvestView(api, pz, true),
  });
  /* the tip for this kind (core shows def.tip; the caller passes the kind's own line as the hint) */
  const tipOf = (kind, pc) => (pc && K[kind]?.tipPC) || K[kind]?.tip || "";

  // ------------------------------------------------------------------ harvest screens
  function harvestView(api, pz, pc) {
    const big = api.ctx.w > 1.05;   // Sure Hands / Easy timing: bolder guides
    const soil = `<rect class="mga-sky" x="0" y="0" width="100" height="100"/>`;
    const base = DEFS + soil + specimen(pz.kind);
    let done = false;
    const finish = (ans, fxAt, good) => {
      if (done) return; done = true;
      const r = harvest.score(pz, ans, api.ctx), q = r.score;
      api.impact(fxAt[0], fxAt[1], { power: q > 0.75 ? 1.2 : 0.7, kind: pz.kind === "clam" || pz.kind === "root" ? "mote" : "fleck", col: q > 0.75 ? C.INK.gold : q > 0.35 ? [190, 214, 130] : [160, 120, 90], sound: good || (q > 0.35 ? "gather-herb" : "miss"), n: q > 0.75 ? 20 : 10 });
      setTimeout(() => api.done(ans), api.reduced ? 60 : 260);
    };
    const V = VIEWS[pz.kind];
    V(api, pz, pc, base, big, finish);
  }
  const VIEWS = {};
  VIEWS.flower = (api, pz, pc, base, big, finish) => {
    const guideL = 13 * (big ? 1.25 : 1), c = Math.cos((pz.slant * Math.PI) / 180), s = Math.sin((pz.slant * Math.PI) / 180);
    api.draw(base + `<path class="mga-ground" d="M0 92C30 88 70 90 100 87V100H0Z"/>`
      + ink("mga-stem", lineD(pz.stem)) + pz.leaves.map((l) => ink("mga-leaf", leafPath(l.x, l.y, l.ang, l.L, l.W))).join("")
      + pz.heads.map(([x, y], i) => `<ellipse class="mga-petal" cx="${R1(x)}" cy="${R1(y)}" rx="3.6" ry="2.6" transform="rotate(${i % 2 ? 20 : -20} ${R1(x)} ${R1(y)})"/>`).join("")
      + `<path class="mga-guide" d="M${R1(pz.cut[0] - c * guideL)} ${R1(pz.cut[1] - s * guideL)}L${R1(pz.cut[0] + c * guideL)} ${R1(pz.cut[1] + s * guideL)}"/>`
      + `<circle class="mga-node" cx="${R1(pz.cut[0])}" cy="${R1(pz.cut[1])}" r="${big ? 2.2 : 1.6}"/>`
      + `<g class="mga-shears" style="display:${pc ? "" : "none"}"><path d="M-9 0H9M-6 -2.5L6 2.5M-6 2.5L6 -2.5"/><circle cx="-10" cy="-3" r="2"/><circle cx="-10" cy="3" r="2"/></g>`);
    const sh = api.svg.querySelector(".mga-shears");
    if (pc) {
      let at = [50, 50], ang = 0;
      const place = () => sh.setAttribute("transform", `translate(${R1(at[0])} ${R1(at[1])}) rotate(${R1(ang)})`);
      place();
      api.setHint(`${api.cap("Q")}${api.cap("E")} ${esc(tr("tilt"))} · ${api.cap("Wheel")} · ${api.cap("LMB")} ${esc(tr("snip"))}`);
      api.pointer({ hover(p) { at = p; place(); }, move(p) { at = p; place(); }, wheel(d) { ang = (ang + d * 6 + 360) % 360; place(); api.sfx("mg-tick"); },
        up(sk) { const p = sk[sk.length - 1], cc = Math.cos((ang * Math.PI) / 180) * 12, ss = Math.sin((ang * Math.PI) / 180) * 12; api.sfx("mg-snip"); finish({ line: [[p[0] - cc, p[1] - ss], [p[0] + cc, p[1] + ss]] }, p); } });
      api.keys((k, ev, d) => { if (!d) return; if (k === "Q") ang = (ang - 6 + 360) % 360; if (k === "E") ang = (ang + 6) % 360; api.press(k); place(); if (k === "Space" || k === "Enter") { const cc = Math.cos((ang * Math.PI) / 180) * 12, ss = Math.sin((ang * Math.PI) / 180) * 12; api.sfx("mg-snip"); finish({ line: [[at[0] - cc, at[1] - ss], [at[0] + cc, at[1] + ss]] }, at); } }, (k) => /^(Q|E|Space|Enter)$/.test(k));
    } else {
      api.setHint(esc(tr("Swipe across the stem on the gold mark, along the guide")));
      let tl = null;
      api.pointer({ down(p) { tl = api.fx.trail(); tl.add(p); }, move(p) { tl && tl.add(p); }, up(sk) { if (tl) tl.end(); if (sk.length < 2 || C.dist(sk[0], sk[sk.length - 1]) < 6) return; api.sfx("mg-snip"); const sw = C.swipe(sk); finish({ line: [sw.from, sw.to] }, pz.cut); } });
    }
  };
  VIEWS.root = (api, pz, pc, base, big, finish) => {
    api.draw(base + `<rect class="mga-soil" x="0" y="${pz.ground}" width="100" height="${100 - pz.ground}"/><path class="mga-ground" d="M0 ${pz.ground}H100"/>`
      + pz.leaves.map((l) => ink("mga-leaf", leafPath(...l))).join("")
      + `<g class="mga-roots${big ? " big" : ""}">${pz.roots.map((r) => ink("mga-rootline", lineD(r))).join("")}</g>`
      + pz.tips.map(([x, y]) => `<circle class="mga-tip" cx="${R1(x)}" cy="${R1(y)}" r="1.4"/>`).join("")
      + `<path class="mga-ring" d=""/><g class="mga-stabs"></g>`);
    const ring = api.svg.querySelector(".mga-ring"), stabs = api.svg.querySelector(".mga-stabs");
    const show = (pts, closed) => ring.setAttribute("d", pts.length > 1 ? lineD(closed ? pts.concat([pts[0]]) : pts) : "");
    const end = (pts) => { show(pts, true); api.sfx("gather-ore"); finish({ ring: pts }, pz.c, "gather-herb"); };
    if (pc) {
      const pts = [];
      api.setHint(`${api.cap("LMB")} ${esc(tr("a spade cut"))} · ${api.cap("Backspace")} ${esc(tr("undo"))} · ${api.cap("Enter")} ${esc(tr("lift it"))}`);
      const redraw = () => { stabs.innerHTML = pts.map(([x, y]) => `<path class="mga-stab" d="M${R1(x - 1.6)} ${R1(y - 1.6)}L${R1(x + 1.6)} ${R1(y + 1.6)}"/>`).join(""); show(pts, pts.length > 2); };
      api.pointer({ up(sk) { const p = sk[sk.length - 1]; pts.push(p); api.sfx("mg-dig"); api.haptic("tick"); const cl = K.root.clear(pz, p); if (cl < 1.6) api.impact(p[0], p[1], { power: 0.4, kind: "mote", col: [214, 120, 80], haptic: "poor", shake: 0 }); redraw(); } });
      api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Backspace") { pts.pop(); redraw(); } if (k === "Enter" && pts.length >= 4) end(pts.slice()); }, (k) => /^(Enter|Backspace)$/.test(k));
    } else {
      api.setHint(esc(tr("Draw a ring round the root, just outside the root tips")));
      let tl = null;
      api.pointer({ down(p) { tl = api.fx.trail(); tl.add(p); }, move(p, id, s) { tl && tl.add(p); show(s, false); const cl = K.root.clear(pz, p); if (tl) tl.q = clamp(1 - Math.abs(cl - pz.margin) / 6); if (cl < 1.6 && !s._cut) { s._cut = 1; api.haptic("poor"); api.sfx("mg-dig"); } else if (cl >= 1.6) s._cut = 0; }, up(sk) { if (tl) tl.end(); if (C.pathLen(sk) < 30) { show([], false); return; } end(sk); } });
    }
  };
  VIEWS.fungus = (api, pz, pc, base, big, finish) => {
    const cap = pz.seam.map((p, i) => [p[0], p[1] - 10 - Math.sin((i / (pz.seam.length - 1)) * Math.PI) * 10]);
    api.draw(base + `<rect class="mga-bark" x="0" y="40" width="100" height="60"/>` + [48, 62, 76, 90].map((y) => `<path class="mga-barkline" d="M0 ${y}C30 ${y - 3} 60 ${y + 3} 100 ${y - 1}"/>`).join("")
      + `<path class="mga-shelf" d="${lineD(pz.seam)} L${cap.slice().reverse().map((p) => R1(p[0]) + " " + R1(p[1])).join(" L")}Z"/>`
      + ink("mga-guide", lineD(pz.seam), big ? ' style="stroke-width:1.1"' : "") + `<circle class="mga-node" cx="${R1(pz.seam[0][0])}" cy="${R1(pz.seam[0][1])}" r="2"/>`);
    api.setHint(esc(tr(pc ? "Hold the mouse button and run the knife along the seam" : "From the bright dot, along the seam, in one stroke")));
    let tl = null;
    api.pointer({ down(p) { tl = api.fx.trail(); tl.add(p); }, move(p) { if (!tl) return; tl.add(p); let m = Infinity; for (let i = 1; i < pz.seam.length; i++) m = Math.min(m, segDist(p, pz.seam[i - 1], pz.seam[i])); tl.q = clamp(1 - m / 5); if (m < 2) api.sfx("mg-ink"); },
      up(sk) { if (tl) tl.end(); if (C.pathLen(sk) < 20) return; finish({ strokes: [sk] }, sk[sk.length - 1]); } });
  };
  VIEWS.nirn = (api, pz, pc, base, big, finish) => {
    const lp = polar(pz.tuber[0], pz.tuber[1], 50, pz.lean);
    api.draw(base + `<rect class="mga-water" x="0" y="${pz.mud - 6}" width="100" height="8"/><rect class="mga-mud" x="0" y="${pz.mud}" width="100" height="${100 - pz.mud}"/>`
      + `<g class="mga-plant">${ink("mga-stalk", `M${R1(pz.tuber[0])} ${R1(pz.tuber[1])}L${R1(lp[0])} ${R1(lp[1])}`)}${[-1, 1].map((sd) => ink("mga-leaf", leafPath(...polar(pz.tuber[0], pz.tuber[1], 30, pz.lean), pz.lean + sd * 35, 16, 3.5))).join("")}<ellipse class="mga-tuber" cx="${R1(pz.tuber[0])}" cy="${R1(pz.tuber[1])}" rx="7" ry="5.5"/></g>`
      + [0, 1, 2].map((i) => `<path class="mga-strain s${i}" d=""/>`).join("") + `<path class="mga-pull" d=""/>`);
    const plant = api.svg.querySelector(".mga-plant"), pull = api.svg.querySelector(".mga-pull"), strains = [...api.svg.querySelectorAll(".mga-strain")];
    const show = (path) => {
      if (!path || path.length < 2) { pull.setAttribute("d", ""); plant.removeAttribute("transform"); strains.forEach((s) => s.setAttribute("d", "")); return; }
      const e = K.nirn.err(pz, { path }), a = path[path.length - 1], d = [a[0] - path[0][0], a[1] - path[0][1]];
      pull.setAttribute("d", lineD(path)); plant.setAttribute("transform", `translate(${R1(d[0] * 0.5)} ${R1(d[1] * 0.5)})`);
      strains.forEach((s, i) => { const r = polar(pz.tuber[0], pz.tuber[1] + 4, 4, 60 + i * 30); s.setAttribute("d", `M${R1(r[0] + d[0] * 0.5)} ${R1(r[1] + d[1] * 0.5)}L${R1(r[0] - 3 + i * 3)} ${R1(pz.tuber[1] + 10)}`); s.classList.toggle("hot", e.strain > 0.45 + i * 0.25); });
      return e;
    };
    if (pc) {
      let ang = -90, L = 0; const st = pz.tuber.slice();
      const path = () => [st, polar(st[0], st[1], L, ang)];
      const ghost = () => { const g = polar(st[0], st[1], 14, ang); pull.setAttribute("d", `M${R1(st[0])} ${R1(st[1])}L${R1(g[0])} ${R1(g[1])}`); pull.classList.add("aim"); };
      ghost();
      api.setHint(`${api.cap("A")}${api.cap("D")} ${esc(tr("angle"))} · ${api.cap("W")} ${esc(tr("ease up a notch"))}`);
      const steps = [];
      api.keys((k, ev, d) => {
        if (!d) return; api.press(k);
        if (k === "A" || k === "Left") ang -= 5; if (k === "D" || k === "Right") ang += 5;
        if (k === "W" || k === "Up") { L += 5; steps.push(polar(st[0], st[1], L, ang)); api.sfx("mg-creak"); api.haptic("step"); }
        if (!L) ghost(); else { pull.classList.remove("aim"); show([st].concat(steps)); }
        if (L >= pz.need + 4) finish({ path: [st].concat(steps) }, steps[steps.length - 1]);
      }, (k) => /^(A|D|W|Left|Right|Up)$/.test(k));
      api.pointer({ down() {}, move(p, id, s) { show(s); }, up(sk) { if (C.dist(sk[0], sk[sk.length - 1]) < 8) { show(null); return; } finish({ path: sk }, sk[sk.length - 1]); } });
    } else {
      api.setHint(esc(tr("Pull along the way the stalk leans")));
      api.pointer({ move(p, id, s) { const e = show(s); if (e && e.strain > 0.7 && !s._b) { s._b = 1; api.haptic("poor"); api.sfx("mg-creak"); } }, up(sk) { if (C.dist(sk[0], sk[sk.length - 1]) < 8) { show(null); return; } finish({ path: sk }, sk[sk.length - 1]); } });
    }
  };
  VIEWS.berry = (api, pz, pc, base, big, finish) => {
    const picks = [], gone = new Set();
    const bush = `<path class="mga-branch" d="M50 98C46 80 38 66 30 40M48 80C58 62 66 48 72 34M44 70C30 62 26 58 22 56M52 60C60 58 70 60 80 70"/>`
      + [[26, 44, -120], [58, 40, -40], [36, 64, 160], [70, 50, 10], [44, 30, -80], [62, 70, 40]].map(([x, y, a]) => ink("mga-leaf soft", leafPath(x, y, a, 16, 4))).join("");
    api.draw(base + bush + pz.berries.map((b, i) => { const s = polar(b.x, b.y, pz.r + 3.4, b.stalk); return `<g class="mga-berry ${b.ripe ? "ripe" : "green"}" data-i="${i}"><path class="mga-bstalk" d="M${R1(b.x)} ${R1(b.y)}L${R1(s[0])} ${R1(s[1])}"/><circle cx="${R1(b.x)}" cy="${R1(b.y)}" r="${b.ripe ? pz.r : pz.r * 0.8}"/>${b.ripe ? `<circle class="hl" cx="${R1(b.x - 1.6)}" cy="${R1(b.y - 1.8)}" r="1.2"/>` : `<circle class="hatch" cx="${R1(b.x)}" cy="${R1(b.y)}" r="${pz.r * 0.8}"/>`}</g>`; }).join(""));
    const ripeN = pz.berries.filter((b) => b.ripe).length;
    const pick = (i, a) => {
      if (gone.has(i)) return; gone.add(i); picks.push([i, a]);
      const b = pz.berries[i], el = api.svg.querySelector(`.mga-berry[data-i="${i}"]`);
      const good = b.ripe && angDiff(a, (b.stalk + 180) % 360) < 30 * api.ctx.w;
      if (el) { el.classList.add("picked"); const t = polar(0, 0, 14, a); el.style.transform = `translate(${R1(t[0])}px,${R1(t[1])}px)`; }
      api.impact(b.x, b.y, { power: b.ripe ? (good ? 0.8 : 0.5) : 0.6, kind: b.ripe ? "fleck" : "mote", col: b.ripe ? (good ? [255, 120, 110] : [200, 110, 90]) : [150, 190, 110], sound: b.ripe ? "gather-herb" : "miss", haptic: b.ripe ? (good ? "good" : "tick") : "poor", n: 8, shake: 0, stop: 30 });
      api.progress(picks.filter(([j]) => pz.berries[j].ripe).length / ripeN);
      if (pz.berries.every((bb, j) => !bb.ripe || gone.has(j))) finish({ picks }, [50, 50]);
    };
    const hitAt = (p) => pz.berries.findIndex((b, i) => !gone.has(i) && dist(p, [b.x, b.y]) <= pz.r + 3);
    if (pc) {
      let sel = -1;
      api.setHint(`${api.cap("LMB")} ${esc(tr("a berry"))} · ${esc(tr("then"))} W A S D / Q E Z C`);
      const mark = () => api.svg.querySelectorAll(".mga-berry").forEach((e) => e.classList.toggle("sel", +e.dataset.i === sel));
      api.pointer({ up(sk) { const i = hitAt(sk[sk.length - 1]); if (i < 0) return; if (sk.length > 3 && C.dist(sk[0], sk[sk.length - 1]) > 6) return pick(i, C.swipe(sk).ang); sel = i; mark(); api.sfx("mg-tick"); } });
      api.keys((k, ev, d) => { if (!d || sel < 0) return; const dd = C.DIR_KEYS[k]; if (!dd) return; api.press(k); const i = sel; sel = -1; mark(); pick(i, C.DIR_ANG[dd]); }, (k) => !!C.DIR_KEYS[k]);
    } else {
      api.setHint(esc(tr("Swipe each red berry away from its stalk")));
      api.pointer({ up(sk) { if (sk.length < 2 || C.dist(sk[0], sk[sk.length - 1]) < 5) return; const i = hitAt(sk[0]); if (i < 0) return; pick(i, C.swipe(sk).ang); } });
    }
    // a "done" button: leave the rest (unpicked ripe berries count against you)
    addBtn(api, tr("Done"), () => finish({ picks }, [50, 50]));
  };
  VIEWS.egg = (api, pz, pc, base, big, finish) => {
    api.draw(base + `<ellipse class="mga-nest" cx="${pz.c[0]}" cy="${pz.c[1] + 4}" rx="30" ry="24"/>` + pz.twigs.map((t) => ink("mga-twig", lineD(t))).join("")
      + `<g class="mga-basket"><path d="M${pz.basket[0] - 10} ${pz.basket[1] - 2}Q${pz.basket[0]} ${pz.basket[1] + 14} ${pz.basket[0] + 10} ${pz.basket[1] - 2}Z"/><path class="rim" d="M${pz.basket[0] - 10} ${pz.basket[1] - 2}H${pz.basket[0] + 10}"/></g>`
      + `<path class="mga-route" d=""/><g class="mga-egg"><ellipse rx="${pz.r - 0.6}" ry="${pz.r + 0.4}"/><circle class="spk" cx="-1.4" cy="-1" r=".8"/><circle class="spk" cx="1.6" cy="1.6" r=".6"/></g>`);
    const egg = api.svg.querySelector(".mga-egg"), route = api.svg.querySelector(".mga-route");
    const path = [pz.c.slice()];
    let knocked = false;
    const place = () => {
      const p = path[path.length - 1]; egg.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); route.setAttribute("d", path.length > 1 ? lineD(path) : "");
      let m = Infinity; for (const t of pz.twigs) m = Math.min(m, segDist(p, t[0], t[1]));
      if (m < pz.r - 0.6 && !knocked) { knocked = true; egg.classList.add("knock"); api.haptic("poor"); api.sfx("mg-tick"); api.fx.bloom(p[0], p[1], { r: 8, c: [214, 120, 80], a: 0.5 }); } else if (m >= pz.r) { knocked = false; egg.classList.remove("knock"); }
      if (dist(p, pz.basket) < 6) finish({ path: path.slice() }, pz.basket, "gather-herb");
    };
    place();
    let grab = false;
    api.pointer({ down(p) { grab = dist(p, path[path.length - 1]) < pz.r + 6; }, move(p) { if (!grab) return; path.push(p); place(); }, up() { grab = false; } });
    if (pc) {
      api.setHint(`↑ ← ↓ → ${esc(tr("nudge the egg"))} · ${esc(tr("or drag it"))}`);
      api.keys((k, ev, d) => { if (!d) return; const dd = C.DIR_KEYS[k]; if (!dd) return; api.press(k); const p = path[path.length - 1]; path.push(polar(p[0], p[1], 3, C.DIR_ANG[dd])); api.sfx("mg-tick"); place(); }, (k) => !!C.DIR_KEYS[k]);
    } else api.setHint(esc(tr("Drag the egg out through the gap to the basket")));
  };
  VIEWS.clam = (api, pz, pc, base, big, finish) => {
    const { c, rx, ry } = pz;
    api.draw(base + `<rect class="mga-sand" x="0" y="60" width="100" height="40"/><ellipse class="mga-shell" cx="${c[0]}" cy="${c[1] + 6}" rx="${rx}" ry="${ry}"/><ellipse class="mga-shell top" cx="${c[0]}" cy="${c[1] - 2}" rx="${rx}" ry="${ry * 0.8}"/>`
      + `<path class="mga-lip" d="M${c[0] - rx} ${c[1]}Q${c[0]} ${c[1] + ry * 0.7} ${c[0] + rx} ${c[1]}"/>` + [0, 1, 2].map((i) => `<circle class="mga-bubble b${i}" cx="${R1(pz.at[0] + (i - 1) * 1.6)}" cy="${R1(pz.at[1] - 3 - i * 3.5)}" r="${(1.6 - i * 0.3).toFixed(1)}"/>`).join("")
      + `<g class="mga-knife"><path d="M0 0L-16 -1.6L-16 1.6Z"/><rect x="-24" y="-2.2" width="8" height="4.4" rx="1"/></g>`);
    const kn = api.svg.querySelector(".mga-knife");
    let at = [50, 30], ang = 90;
    const place = () => kn.setAttribute("transform", `translate(${R1(at[0])} ${R1(at[1])}) rotate(${R1(ang)})`);
    place();
    if (pc) {
      api.setHint(`${api.cap("Q")}${api.cap("E")} ${esc(tr("tilt"))} · ${api.cap("LMB")} ${esc(tr("push"))}`);
      api.pointer({ hover(p) { at = p; place(); }, wheel(d) { ang = (ang + d * 6 + 360) % 360; place(); api.sfx("mg-tick"); }, up(sk) { at = sk[sk.length - 1]; place(); api.sfx("mg-spark"); finish({ p: at.slice(), ang }, at); } });
      api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Q") ang = (ang - 6 + 360) % 360; if (k === "E") ang = (ang + 6) % 360; place(); }, (k) => /^(Q|E)$/.test(k));
    } else {
      api.setHint(esc(tr("Swipe into the bubbles, along the seam")));
      api.pointer({ move(p, id, s) { if (s.length > 1) { at = p; ang = C.swipe(s).ang; place(); } }, up(sk) { if (C.dist(sk[0], sk[sk.length - 1]) < 5) return; const sw = C.swipe(sk); at = sw.to; ang = sw.ang; place(); api.sfx("mg-spark"); finish({ p: sw.to, ang: sw.ang }, sw.to); } });
    }
  };
  /* an action button (Done, Draw, Play, Step...) in a row under the hint (it carries the core's button classes, so the
     core's pointer handling leaves it alone); big touch targets on phones, keys on PC as each game says */
  function addBtn(api, label, fn, cls = "") {
    let row = api.html(".mga-acts");
    if (!row) { const inn = api.html(".mcg-in"); if (!inn) return null; row = document.createElement("div"); row.className = "mcg-btns mga-acts"; inn.appendChild(row); }
    const b = document.createElement("button"); b.type = "button"; b.className = "mcg-btn mga-x " + cls; b.textContent = label;
    b.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    b.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); fn(); });
    row.appendChild(b); return b;
  }

  // ================================================================== MINING: read the cracks, strike the seams
  /* a cell's box in the 100×100 wall */
  const CELL = (i, cols = 4) => { const c = i % cols, r = Math.floor(i / cols), w = 92 / cols; return { x: 4 + c * w, y: 4 + r * w, w: w - 1.5, cx: 4 + c * w + (w - 1.5) / 2, cy: 4 + r * w + (w - 1.5) / 2 }; };
  /* the crack for blow k on stone i: a mouth (where to land) and the way the crack runs (the blow's angle) */
  function seamOf(pz, i, k) {
    const b = CELL(i, pz.cols), r = C.rng(pz.seed * 31 + i * 7 + k * 101), a = Math.floor(r() * 8) * 45 + (r() - 0.5) * 30;
    const back = polar(b.cx, b.cy, b.w * (0.18 + r() * 0.12), a + 180);
    const mouth = [clamp(back[0], b.x + 3, b.x + b.w - 3), clamp(back[1], b.y + 3, b.y + b.w - 3)];
    return { mouth, ang: (a + 360) % 360, end: polar(mouth[0], mouth[1], b.w * 0.42, a) };
  }
  /* how good one blow is: 0..1 (and its error) */
  function blowErr(pz, i, k, p, ang) { const s = seamOf(pz, i, k), d = dist(p, s.mouth) / 2.6, a = angDiff(ang, s.ang) / 16; return Math.hypot(d, a); }
  const blowScore = (pz, i, k, p, ang, w) => sc("mine", blowErr(pz, i, k, p, ang), w);
  const powerOf = (score) => (score >= C.TIERS.perfect ? 3 : score >= C.TIERS.good ? 2 : 1);
  const mine = C.define({
    id: "mine",
    tip: "Swipe into each crack's wide mouth, along the crack. Glinting stones hold ore",
    tipPC: "Put the pick on a crack's mouth, turn it along the crack (Q / E, wheel), click",
    /* g: the MINEGAME plan ({cells, swings, ...}) */
    setup(ctx) {
      const plan = ctx.g.plan || ctx.g, cols = Math.round(Math.sqrt(plan.cells.length)) || 4;
      return { plan, cols, seed: Math.floor(ctx.rnd() * 1e9), spot: !!ctx.g.spot, vb: [0, 0, 100, 100] };
    },
    /* answer: { blows: [[i, x, y, ang], ...] } in order. Score = the mean blow on ore (plain rock doesn't count) */
    score(pz, ans, ctx) {
      const hits = {}, sx = []; let n = 0, t = 0;
      for (const [i, x, y, a] of (ans && ans.blows) || []) {
        const c = pz.plan.cells[i]; if (!c) continue;
        const k = hits[i] = (hits[i] || 0);
        hits[i]++;
        if (c.kind === "stone") continue;
        const s = blowScore(pz, i, k, [x, y], a, ctx.w); sx.push(s); t += s; n++;
      }
      return { score: n ? t / n : 0.35, parts: { blows: sx } };
    },
    /* a model miner: hits the glinting stones first, then pokes the rest */
    sim(pz, skill, rnd, ctx) {
      const kk = 1.25 - skill, plan = pz.plan, blows = [], hp = plan.cells.map((c) => c.hp);
      let swings = plan.swings;
      const order = plan.cells.map((c, i) => [c.glint || pz.spot ? 0 : 1, rnd(), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
      for (const i of order) {
        let k = 0;
        while (hp[i] > 0 && swings > 0) {
          const s = seamOf(pz, i, k), p = [s.mouth[0] + gauss(rnd) * 2.3 * kk, s.mouth[1] + gauss(rnd) * 2.3 * kk], a = (s.ang + gauss(rnd) * 14 * kk + 360) % 360;
          blows.push([i, p[0], p[1], a]); swings--;
          const c = plan.cells[i]; hp[i] -= c.kind === "stone" ? 1 : powerOf(blowScore(pz, i, k, p, a, ctx ? ctx.w : 1)); k++;
        }
        if (swings <= 0) break;
      }
      return { blows };
    },
    demo(pz, pc) { const i = pz.plan.cells.findIndex((c) => c.kind !== "stone" && (c.glint || pz.spot)); const s = seamOf(pz, Math.max(0, i), 0), from = polar(s.mouth[0], s.mouth[1], 14, s.ang + 180); return pc ? { taps: [s.mouth], keys: ["Q", "E", "LMB"], line: "Pick on the crack's mouth, turn it along the crack, click" } : { strokes: [[from, s.mouth]], line: "Swipe into the crack's mouth, along the crack" }; },
    view: (api, pz) => mineView(api, pz, false),
    viewPC: (api, pz) => mineView(api, pz, true),
  });
  function mineView(api, pz, pc) {
    const plan = pz.plan, M = typeof MINEGAME !== "undefined" ? MINEGAME : null, blows = [], hits = plan.cells.map(() => 0);
    const bg = (() => { try { return typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url("mg-mining-bg") : ""; } catch (e) { return ""; } })();
    const stone = (i) => { const b = CELL(i, pz.cols), j = (k) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1 * 2.2; return `M${R1(b.x + j(1))} ${R1(b.y + j(2))}L${R1(b.x + b.w * 0.5)} ${R1(b.y + j(3) * 0.5)}L${R1(b.x + b.w - j(4))} ${R1(b.y + j(5))}L${R1(b.x + b.w - j(6) * 0.5)} ${R1(b.cy)}L${R1(b.x + b.w - j(7))} ${R1(b.y + b.w - j(8))}L${R1(b.cx)} ${R1(b.y + b.w - j(9) * 0.5)}L${R1(b.x + j(10))} ${R1(b.y + b.w - j(11))}L${R1(b.x + j(12) * 0.5)} ${R1(b.cy)}Z`; };
    const oreCol = (id) => (/gem_/.test(id) ? "#9fe3ff" : /gold/.test(id) ? "#f0c24a" : /silver|moonstone|quicksilver/.test(id) ? "#d8dde3" : /ebony/.test(id) ? "#5b4a6e" : /corundum/.test(id) ? "#d08a4a" : /malachite/.test(id) ? "#62c08a" : "#b0866a");
    api.draw(DEFS + (bg ? `<image class="mga-cave" href="${bg}" x="-40" y="-10" width="180" height="120" preserveAspectRatio="xMidYMid slice"/>` : "") + `<rect class="mga-wallbg" x="2" y="2" width="96" height="96" rx="3"/>`
      + plan.cells.map((c, i) => `<g class="mga-stone ${c.kind}${c.glint || pz.spot ? " seen" : ""}" data-i="${i}"><path class="body" d="${stone(i)}"/>`
        + (c.kind !== "stone" ? `<g class="vein" style="--oc:${oreCol(c.item)}">${[0, 1, 2].map((k) => { const b = CELL(i, pz.cols), p = polar(b.cx, b.cy, b.w * 0.22, i * 70 + k * 120); return `<circle cx="${R1(p[0])}" cy="${R1(p[1])}" r="${(1.6 + k * 0.4).toFixed(1)}"/>`; }).join("")}</g>` : `<path class="hair" d="M${R1(CELL(i, pz.cols).x + 4)} ${R1(CELL(i, pz.cols).cy)}l6 3 5 -4"/>`)
        + `<g class="seam"></g></g>`).join("")
      + `<g class="mga-pick" style="display:none"><path d="M0 0L-5 -1.8L-5 1.8Z"/><path class="haft" d="M-5 0H-22"/></g><g class="mga-haul" transform="translate(4 96)"></g>`);
    const pick = api.svg.querySelector(".mga-pick");
    const showSeam = (i) => {
      const g = api.svg.querySelector(`.mga-stone[data-i="${i}"] .seam`), c = plan.cells[i]; if (!g) return;
      if (c.broken || c.kind === "stone" || !(c.glint || pz.spot || hits[i])) { g.innerHTML = ""; return; }
      const s = seamOf(pz, i, hits[i]), w = api.ctx.w > 1.05 || pz.spot ? 1.3 : 1;
      const side = (sd) => polar(s.mouth[0], s.mouth[1], 1.6 * w, s.ang + 90 * sd);
      g.innerHTML = `<path class="crack" d="M${R1(side(1)[0])} ${R1(side(1)[1])}L${R1(s.end[0])} ${R1(s.end[1])}L${R1(side(-1)[0])} ${R1(side(-1)[1])}"/><circle class="mouth" cx="${R1(s.mouth[0])}" cy="${R1(s.mouth[1])}" r="${R1(1.1 * w)}"/>`;
    };
    plan.cells.forEach((c, i) => showSeam(i));
    const swingsEl = () => api.setHint((pc ? `${api.cap("Q")}${api.cap("E")} ${esc(tr("turn the pick"))} · ${api.cap("LMB")} ${esc(tr("strike"))} · ` : esc(tr("Swipe into a crack's mouth, along it")) + " · ") + esc(tr("Swings left")) + ` <b>${plan.swings}</b>`);
    swingsEl();
    let over = false;
    const haul = () => { const h = api.svg.querySelector(".mga-haul"); if (h) h.innerHTML = Object.entries(plan.got).map(([id, n], k) => `<g transform="translate(${k * 12} 0)"><circle r="3" fill="${oreCol(id)}"/><text x="4" y="1.5">×${n}</text></g>`).join(""); };
    const end = () => { if (over) return; over = true; setTimeout(() => api.done({ blows }), api.reduced ? 80 : 450); };
    const strike = (i, p, ang) => {
      if (over || plan.over || plan.swings <= 0) return;
      const c = plan.cells[i]; if (!c || c.broken) return;
      const k = hits[i], s = c.kind === "stone" ? 0 : blowScore(pz, i, k, p, ang, api.ctx.w), pw = c.kind === "stone" ? 1 : powerOf(s);
      blows.push([i, +R1(p[0]), +R1(p[1]), Math.round(ang)]); hits[i]++;
      const r = M ? M.strike(plan, i, pw) : null;
      const el = api.svg.querySelector(`.mga-stone[data-i="${i}"]`);
      if (el) { el.classList.add("struck"); setTimeout(() => el.classList.remove("struck"), 260); el.classList.add("seen"); }
      api.impact(p[0], p[1], { power: pw === 3 ? 1.3 : pw === 2 ? 0.9 : 0.5, kind: pw === 3 ? "spark" : "fleck", col: pw === 3 ? C.INK.hot : [150, 140, 128], sound: pw === 3 ? "mg-spark" : pw === 2 ? "gather-ore" : "mg-chip", haptic: pw === 3 ? "clang" : "impact", ang: ang + 180, spread: 120, n: pw === 3 ? 18 : 10 });
      if (r && r.broke) { if (el) el.classList.add("broken"); if (r.item) { api.fx.burst(CELL(i, pz.cols).cx, CELL(i, pz.cols).cy, { n: 14, kind: "mote", c: [255, 220, 150] }); api.sfx("pickup"); haul(); } }
      showSeam(i); swingsEl();
      api.progress(1 - plan.swings / plan.swings0);
      if (plan.over || plan.swings <= 0) end();
    };
    const cellAt = (p) => plan.cells.findIndex((c, i) => { const b = CELL(i, pz.cols); return !c.broken && p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.w; });
    if (pc) {
      let at = [50, 50], ang = 45; pick.style.display = "";
      const place = () => pick.setAttribute("transform", `translate(${R1(at[0])} ${R1(at[1])}) rotate(${R1(ang)})`);
      place();
      api.pointer({ hover(p) { at = p; place(); }, wheel(d) { ang = (ang + d * 8 + 360) % 360; place(); api.sfx("mg-tick"); }, up(sk) { const p = sk[sk.length - 1], i = cellAt(p); if (i < 0) return; at = p; if (sk.length > 3 && C.dist(sk[0], p) > 6) ang = C.swipe(sk).ang; place(); strike(i, p, ang); } });
      api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Q") ang = (ang - 8 + 360) % 360; if (k === "E") ang = (ang + 8) % 360; place(); if (k === "Space") { const i = cellAt(at); if (i >= 0) strike(i, at, ang); } }, (k) => /^(Q|E|Space)$/.test(k));
    } else {
      let tl = null;
      api.pointer({ down(p) { tl = api.fx.trail(); tl.add(p); }, move(p) { tl && tl.add(p); }, up(sk) { if (tl) tl.end(); if (sk.length < 2 || C.dist(sk[0], sk[sk.length - 1]) < 4) return; const sw = C.swipe(sk), i = cellAt(sw.to); if (i < 0) return; strike(i, sw.to, sw.ang); } });
    }
    addBtn(api, tr("Done"), end, "mga-done");
  }

  // ================================================================== art we still want (placeholders are drawn above)
  if (typeof ARTTODO !== "undefined" && ARTTODO.add) try {
    ARTTODO.add("mga-plants", { size: "512×512 each, transparent", file: "mga-stem.webp, mga-root.webp, mga-shelf.webp, mga-clam.webp, mga-nest.webp", what: "Hand-drawn ink plants for the hands-on gathering games: a flower stem with a node and leaves, a root spread in soil (cut-away), a bracket fungus on bark, a clam on sand, a twig nest with an egg", where: "mg_gather.js harvest views (drawn in SVG ink for now; the painted harvest-<kind>.webp shows as the specimen in the corner)" });
  } catch (e) { /* art list unavailable */ }

  return { TOL, GOOD, K, harvest, mine, tipOf, seamOf, blowErr, blowScore, powerOf, CELL, addBtn, cross, segDist };
})();
if (typeof module !== "undefined") module.exports = MGGATHER;
