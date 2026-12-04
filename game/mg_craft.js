/* mg_craft.js: the crafting mini-games, rebuilt on mgcore.js. [OURS] [mgcraft]
   Owner (3 Dec 2026): "not timed, mechanical, unique on mobile and PC", "AAA quality"; "forge: fold, hammer and quench
   by feel, not a bar". Nothing here counts down and nothing fails by itself: you look, decide and do it with your
   hands. Quality comes from precision and choices, never speed.
     FORGE (weapons and armour at the forge; metal bows too)
       1. Heat: pump the bellows (phone: pull the handle down, the longer the pull the more air; PC: the mouse wheel,
          one notch a puff, or W / S). The bar glows hotter; it HOLDS its colour while you decide. Match the colour on
          the swatch ("Work it at: bright orange"; each metal has its own), then take it out. Past white it burns.
       2. Fold (steel and better blades): fold the bar over along the dashed line (a swipe from end to end). Each metal
          wants its own number of folds (the note says); every fold cools it a little.
       3. Hammer: the gold dashed outline is the blade (or plate) to be. Every blow moves the metal under it toward the
          outline: strike ON the outline where the metal isn't yet. Phone: touch the spot, pull back to raise the
          hammer (further = heavier, wider blow), let go. PC: the mouse aims, the wheel or 1 2 3 picks light / medium
          / heavy, click to strike. A blow off the line only flattens the metal out of shape. Each blow cools the
          metal: cold metal barely moves, so Reheat (back to step 1) when it dulls. Up to 12 blows; To the water ends it.
       4. Quench: the piece hangs over the barrel and sways a little (hold still and it settles). Tilt it so it goes
          in straight, point first (phone: drag sideways; PC: the mouse or Q / E), then plunge (tap the water / click /
          Space). Shape counts most, then the heat and the quench, then the folds.
     SMELT (ore at the smelter): skim the slag. Grey crusts float on the molten ore; drag the skimmer through them and
       out over the rim. It holds two crusts at a time and you get a few dips. PC: drag with the mouse, or move it with
       the direction keys and Space to dip / lift.
     TAN / CUT (pelts, leather gear, wooden bows, the archery and sneak contests): cut along the chalk line on the hide
       in one steady stroke (PC: the mouse; hold Shift to steady the knife).
     FACET (jewellery): a gem with numbered marks: cut each facet as a straight line from mark to mark, in order
       (phone: a swipe each; PC: click mark after mark).
     BREW (the alchemy lab): 1. grind the first ingredient with round strokes in the mortar until the last lump is
       gone (don't grind it to paste); 2. squeeze the dropper to fill the flask to the line (phone: pull the bulb
       down, deeper = more; PC: the wheel, one notch a drop); 3. add the ingredients in the right order: hold one over
       the flask and read the surface (a calm swirl = next; it spits = not yet).
     ENCHANT (the arcane enchanter): trace each slot's glyph (it opens big in the middle), draw the link through the
       slots in order in one stroke, then share the soul gem's charge: drag a light from the gem onto a slot (PC: click
       a slot to add, right click to take back); each glyph shows by its ticks how much it wants.
     CARVE (the Rune table): carve each rune stroke by stroke with the chisel, in the numbered order and direction.
       PC: the mouse, or type it: a direction key per stroke, Space between strokes.
     WHET (improving gear at the forge): three passes along the bevel of the edge, heel to tip, steady and on the line.
   Results: a score 0..1 becomes the crafting grade (craftgames.js CG.grade: Botched … Perfect) with the same small
   capped, fading bonuses as before. Auto (in every game) = the plain Good result (what Quick craft always gave).
   Materials are used up exactly as before (smithing.js, towns.js, enchanting.js): the games never change the cost.
   Balance: TOL holds every tolerance; tests/test_mg_craft.js runs the model player (MGCORE.calibrate, skill 0.5) and
   checks the grade spread stays near today's (mean ≈ 0.65: mostly Good and Great, a few Masterful, rare Perfect,
   rare Rough). Skill widens every tolerance (×0.75 at 0 … ×1.25 at 100); perks (perkfx.js, old ids kept) add more.
   Pacing: steps join as you grow (folding from Smithing 20 or steel, a third enchanting slot at Enchanting 40, the
   alchemy order step with three ingredients, the third whetstone pass at Smithing 30). */
const MGCRAFT = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, { fromError, blend, clamp, dist, gauss, angOf, angDiff } = C;
  const R1 = (v) => (+v).toFixed(1);
  const tr = C.tr, esc = C.esc;
  const pfx = (s, k) => { try { return typeof PFX !== "undefined" && s ? +PFX.num(s, k) || 0 : 0; } catch (e) { return 0; } };
  const hash = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* every tolerance in one table (× ctx.w: skill, perks, Easy timing). Calibrated by tests/test_mg_craft.js so the
     model average player (skill 0.5) at w = 1 lands near today's crafting spread. */
  const TOL = {
    heat: 0.0307,      // forge: heat off the swatch (0..1 of the glow scale)
    fold: 0.0384,      // forge: fold stroke error (unit box)
    shape: 0.0169,    // forge: mean distance of the metal from the outline (hundredths of the picture)
    quench: 3.84,       // forge: degrees off straight down
    slag: 0.1,      // smelt: share of slag left in the crucible
    stir: 0.0537,       // smelt: the skimmer's way through the melt past a tidy route (hundreds of picture units)
    cut: 0.0199,       // tan: cut error (unit box)
    facet: 1.54,      // facet: mean miss of a facet's ends (picture units)
    grind: 0.051,     // brew: rounds off the right fineness
    drops: 0.0811,     // brew: drops off the line
    glyph: 0.0221,    // enchant: glyph trace error (unit box)
    link: 1.66,       // enchant: mean miss of the slots by the link stroke (picture units)
    charge: 0.415,     // enchant: motes misplaced
    carve: 0.0352,     // carve: rune error (unit box)
    seq: 0.117,        // carve typed (PC): edit share
    whet: 1.12,       // whet: mean distance from the bevel (picture units)
  };

  // ================================================================== shared bits
  /* the colour of hot iron: grey → dark red → cherry → orange → yellow → white */
  const STOPS = [[0, [74, 74, 80]], [0.25, [116, 40, 26]], [0.45, [200, 46, 22]], [0.6, [242, 98, 24]], [0.75, [255, 170, 46]], [0.88, [255, 228, 142]], [1, [255, 252, 236]]];
  function heatRGB(t) {
    t = clamp(t, 0, 1);
    for (let i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], f = (t - a) / (b - a || 1); return ca.map((v, k) => Math.round(v + (cb[k] - v) * f)); }
    return STOPS[STOPS.length - 1][1].slice();
  }
  const heatCSS = (t, a = 1) => `rgba(${heatRGB(t).join(",")},${a})`;
  const HEAT_NAMES = [[0.47, "cherry red"], [0.55, "deep orange"], [0.64, "orange"], [0.72, "bright orange"], [0.8, "yellow orange"], [1, "yellow"]];
  const heatName = (t) => HEAT_NAMES.find(([v]) => t <= v)[1];
  /* polygon helpers: closed contours as point lists */
  const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  function contour(P, n) {
    let pts = P.map((p) => [p[0], p[1]]); if (area(pts) < 0) pts.reverse();
    const c = C.centroid(pts);
    let k = 0, best = Infinity; pts.forEach((p, i) => { const d = angDiff(angOf(p[0] - c[0], p[1] - c[1]), 180) + (p[1] < c[1] ? 0 : 0.01); if (d < best) { best = d; k = i; } });
    pts = pts.slice(k).concat(pts.slice(0, k));
    return C.resample(pts.concat([pts[0]]), n + 1).slice(0, n);
  }
  const polyD = (P) => "M" + P.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L") + " Z";
  const lineD = (P) => "M" + P.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L");
  function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = clamp(t, 0, 1); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  const toPoly = (p, P) => { let m = Infinity; for (let i = 0; i < P.length; i++) m = Math.min(m, segDist(p, P[i], P[(i + 1) % P.length])); return m; };
  const toLine = (p, P) => { let m = Infinity; for (let i = 1; i < P.length; i++) m = Math.min(m, segDist(p, P[i - 1], P[i])); return m; };
  const arc = (cx, cy, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  /* the model player's skill → its hand: how far its fingers land off the mark (picture units) */
  const hand = (skill) => 3.4 - 2.4 * clamp(skill);
  /* games made of several steps average out: their score is spread back around Good, so a great hand can still reach
     Perfect and a poor one still falls to Rough (k > 1) */
  const spread = (v, k) => clamp(0.5 + (v - 0.5) * k);
  /* people have good and bad days: each play the model's hand is a little better or worse than its skill */
  const mood = (skill, rnd) => clamp(skill + gauss(rnd) * 0.22, 0, 1.2);

  // ================================================================== FORGE: rules (pure)
  /* the piece being forged: its outline (160 × 100 picture), the metal's working colour and how many folds it wants */
  const FORMS = {
    sword: [[18, 54], [38, 54], [38, 50], [122, 50], [146, 58], [122, 66], [38, 66], [38, 62], [18, 62]],
    dagger: [[34, 54], [56, 54], [56, 49], [104, 49], [128, 58], [104, 67], [56, 67], [56, 62], [34, 62]],
    greatsword: [[8, 54], [32, 54], [32, 49], [128, 49], [152, 58], [128, 67], [32, 67], [32, 62], [8, 62]],
    spear: [[10, 55], [104, 55], [112, 47], [150, 58], [112, 69], [104, 61], [10, 61]],
    axe: [[22, 55], [92, 55], [98, 38], [118, 30], [126, 58], [118, 86], [98, 78], [92, 61], [22, 61]],
    battleaxe: [[14, 55], [56, 55], [52, 32], [72, 40], [78, 55], [100, 55], [106, 40], [126, 32], [122, 58], [126, 84], [106, 76], [100, 61], [78, 61], [72, 76], [52, 84], [56, 61], [14, 61]],
    mace: [[22, 55], [94, 55], [100, 42], [122, 36], [142, 44], [146, 58], [142, 72], [122, 80], [100, 74], [94, 61], [22, 61]],
    bow: arc(80, 112, 72, 212, 328, 14).concat(arc(80, 112, 62, 328, 212, 14)),
    shield: arc(80, 56, 32, 0, 359, 28),
    head: [[48, 82], [46, 60], [52, 42], [66, 30], [80, 27], [94, 30], [108, 42], [114, 60], [112, 82], [98, 82], [96, 64], [64, 64], [62, 82]],
    chest: [[52, 28], [68, 24], [80, 32], [92, 24], [108, 28], [118, 48], [110, 62], [112, 88], [48, 88], [50, 62], [42, 48]],
    hands: [[60, 88], [56, 60], [58, 40], [66, 28], [80, 24], [94, 28], [102, 42], [106, 60], [100, 88]],
    feet: [[58, 24], [84, 24], [84, 62], [112, 68], [122, 84], [58, 88]],
  };
  const PLATES = new Set(["shield", "head", "chest", "hands", "feet"]);
  /* each metal: its working colour on the 0..1 glow scale, the folds it wants, how fast it cools per blow */
  const METALS = {
    iron: { heat: 0.62, folds: 0, cool: 1 }, steel: { heat: 0.7, folds: 1, cool: 1 }, elven: { heat: 0.79, folds: 2, cool: 0.9 },
    dwarven: { heat: 0.74, folds: 2, cool: 0.85 }, orcish: { heat: 0.52, folds: 2, cool: 1.1 }, ebony: { heat: 0.48, folds: 3, cool: 1.1 },
    glass: { heat: 0.82, folds: 2, cool: 0.9 }, daedric: { heat: 0.45, folds: 3, cool: 1.2 }, dragon: { heat: 0.68, folds: 3, cool: 1 },
    silver: { heat: 0.58, folds: 0, cool: 1.2 }, gold: { heat: 0.55, folds: 0, cool: 1.3 },
  };
  const N_PTS = 40, MAX_BLOWS = 12;
  function formOf(id) {
    const it = (typeof D !== "undefined" && D.ITEMS && D.ITEMS[id]) || {}, k = String(id || "");
    if (it.slot && it.slot !== "weapon") return FORMS[it.slot] ? it.slot : "chest";
    if (/greatsword|claymore/.test(k)) return "greatsword";
    if (/battleaxe/.test(k)) return "battleaxe";
    if (/war_?axe|axe/.test(k)) return "axe";
    if (/dagger|knife/.test(k)) return "dagger";
    if (/warhammer|mace|hammer|club/.test(k)) return "mace";
    if (/spear|halberd|pike|glaive/.test(k)) return "spear";
    if (/bow/.test(k)) return "bow";
    return "sword";
  }
  function metalOf(id) {
    const k = String(id || ""), rc = typeof SMITH !== "undefined" && SMITH.RECIPES && SMITH.RECIPES[id], m0 = rc && rc.mats && rc.mats[0] ? rc.mats[0][0] : "";
    for (const m of Object.keys(METALS)) if (k.startsWith(m)) return m;
    if (/chainmail/.test(k)) return "steel";
    if (/moonstone/.test(m0)) return "elven"; if (/dwarven/.test(m0)) return "dwarven"; if (/steel|corundum/.test(m0)) return "steel";
    if (/ebony/.test(m0)) return "ebony"; if (/malachite|glass/.test(m0)) return "glass"; if (/orichalcum/.test(m0)) return "orcish";
    if (/silver/.test(m0)) return "silver"; if (/gold/.test(m0)) return "gold";
    return "iron";
  }
  /* the bar you start from: every point of the metal has its place on the outline. A blade starts as a short flat bar
     (shorter, its edges pressed in), a plate as a thick slab (the shape shrunk toward its middle) */
  function barFor(tgt, plate) {
    const c = C.centroid(tgt);
    if (plate) return tgt.map(([x, y]) => [c[0] + (x - c[0]) * 0.5, c[1] + (y - c[1]) * 0.5]);
    return tgt.map(([x, y]) => { const dy = y - c[1]; return [c[0] + (x - c[0]) * 0.74, c[1] + Math.sign(dy) * Math.min(Math.abs(dy) * 0.7, 4.2)]; });
  }
  /* how well hot metal takes a blow (1 at the working colour or above, less as it cools) */
  const workable = (h, target) => (h >= target - 0.06 ? (h > 0.95 ? 0.7 : 1) : clamp(1 - (target - 0.06 - h) * 3.2, 0.12, 1));
  /* one blow: p = where (picture units), wt = 0 light .. 1 heavy. Moves the metal (cur) toward the outline (tgt). */
  function blow(cur, tgt, outline, p, wt, h, target) {
    const sig = 5 + 10 * wt, gain = (0.5 + 0.45 * wt) * workable(h, target);
    const onLine = toPoly(p, outline), acc = Math.exp(-(onLine * onLine) / (2 * (1.9 + 1.2 * wt) ** 2));
    for (let i = 0; i < cur.length; i++) {
      const c = cur[i], d = dist(p, c), w8 = Math.exp(-(d * d) / (2 * sig * sig)); if (w8 < 0.01) continue;
      const e = [tgt[i][0] - c[0], tgt[i][1] - c[1]];
      c[0] += e[0] * w8 * gain * acc; c[1] += e[1] * w8 * gain * acc;
      if (acc < 0.98) { const L = Math.max(0.5, d), k = w8 * gain * (1 - acc) * 2.2; c[0] += ((c[0] - p[0]) / L) * k; c[1] += ((c[1] - p[1]) / L) * k; }   // off the line: it only spreads
    }
    return acc;
  }
  const shapeErr = (cur, tgt) => avg(cur.map((c, i) => dist(c, tgt[i]))) / 100;   // mean distance, in hundredths of the picture
  const coolOf = (pz, wt) => 0.026 * pz.cool * (1 - Math.min(0.8, pz.fc)) * (0.6 + 0.7 * wt);
  /* replay what the player did → the state (the view and score() both use this: one truth) */
  function forgeRun(pz, steps) {
    const cur = pz.bar.map((p) => [p[0], p[1]]), heats = [], folds = [];
    let h = pz.h0, burnt = false, blows = 0, foldCut = 0;
    for (const st of steps || []) {
      if (st.k === "heat") { h = clamp(+st.h || 0, 0, 1.05); if (h > 0.95) burnt = true; heats.push(Math.abs(h - pz.target)); }
      else if (st.k === "fold") { folds.push(+st.err || 0); h = Math.max(0, h - 0.07 * pz.cool); foldCut = 1; }
      else if (st.k === "blow" && blows < pz.blows) { blow(cur, pz.tgt, pz.outline, st.p, clamp(+st.wt || 0), h, pz.target); blows++; h = Math.max(0, h - coolOf(pz, clamp(+st.wt || 0))); }
    }
    return { cur, heats, folds, h, burnt, blows, foldCut, err: shapeErr(cur, pz.tgt) };
  }
  const forge = C.define({
    id: "forge",
    tip: "Pump to the swatch's colour, strike ON the gold outline, quench straight down",
    tipPC: "Wheel or W/S pumps the bellows; aim with the mouse, wheel or 1 2 3 sets the blow, click strikes",
    setup(ctx) {
      const { g, w } = ctx, id = g.id || "iron_sword";
      const form = g.form || formOf(id), metal = g.metal || metalOf(id), M = METALS[metal] || METALS.iron, plate = PLATES.has(form);
      const outline = FORMS[form].map((p) => [p[0], p[1]]), tgt = contour(outline, N_PTS), bar = barFor(tgt, plate);
      const b = C.bbox(outline), skill = g.skill ?? 30;
      const folds = plate || form === "bow" || ctx.quick ? 0 : skill < 20 && metal === "iron" ? 0 : M.folds;
      return { vb: [0, 0, 160, 100], id, form, metal, plate, outline, tgt, bar, size: Math.max(b.w, b.h), blows: plate ? MAX_BLOWS + 4 : MAX_BLOWS, target: M.heat, cool: M.cool, folds, h0: 0.16,
        fc: clamp(pfx(g.s, "forgecool") + (g.fc || 0), 0, 0.8), w, quick: !!ctx.quick, what: g.what || "" };
    },
    score(pz, ans) {
      const w = pz.w, r = forgeRun(pz, ans && ans.steps);
      if (!r.heats.length) r.heats.push(Math.abs(pz.h0 - pz.target));
      const heat = avg(r.heats.map((e) => fromError(e, TOL.heat * w))) * (r.burnt ? 0.6 : 1);
      const shape = r.blows ? fromError(r.err, TOL.shape * w) : 0;
      const q = ans && ans.quench != null ? fromError(Math.max(0, Math.abs(ans.quench) - 1), TOL.quench * w, 3) : 0.2;
      const parts = [[heat, 0.22], [shape, 0.46], [q, 0.22]];
      let fold = null;
      if (pz.folds) { const n = r.folds.length, acc = n ? avg(r.folds.map((e) => fromError(e, TOL.fold * w))) : 0.4; fold = acc * (n === pz.folds ? 1 : n < pz.folds ? 0.55 + 0.45 * (n / pz.folds) : Math.max(0.5, 1 - 0.18 * (n - pz.folds))); parts.push([fold, 0.1]); }
      return { score: spread(blend(parts), 1.3), parts: { heat: +heat.toFixed(3), shape: +shape.toFixed(3), err: +r.err.toFixed(4), quench: +q.toFixed(3), fold: fold == null ? null : +fold.toFixed(3), blows: r.blows, burnt: r.burnt } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd);
      const steps = [], sh = 0.075 - 0.05 * skill, ph = hand(skill), heatTo = () => { let h = pz.target + gauss(rnd) * sh * (rnd() < 0.15 ? 1.8 : 1); if (rnd() < 0.03 * (1 - skill)) h = 0.97; steps.push({ k: "heat", h }); return h; };
      heatTo();
      if (pz.folds) { let n = pz.folds; if (rnd() < 0.25 - 0.2 * skill) n += rnd() < 0.5 ? -1 : 1; for (let i = 0; i < Math.max(0, n); i++) steps.push({ k: "fold", err: Math.abs(gauss(rnd)) * (0.075 - 0.05 * skill) + 0.012 }); }
      let st = forgeRun(pz, steps);
      for (let b = 0; b < pz.blows - 1 && st.err > 0.008 + 0.012 * (1 - skill); b++) {
        if (st.h < pz.target - 0.12 - 0.08 * (1 - skill)) { heatTo(); st = forgeRun(pz, steps); }
        // a sensible smith: the spot on the outline with the most metal still to move around it, a blow that fits
        const errs = st.cur.map((c, i) => dist(c, pz.tgt[i]));
        let k = 0, best = -1;
        pz.tgt.forEach((t, i) => { let v = 0; st.cur.forEach((c, j) => { const d = dist(t, c); v += errs[j] * Math.exp(-(d * d) / 180); }); if (v > best) { best = v; k = i; } });
        const e = errs[k], t = pz.tgt[k], p = [t[0] + gauss(rnd) * ph, t[1] + gauss(rnd) * ph], wt = clamp(e / 12 + gauss(rnd) * 0.15, 0.1, 1);
        steps.push({ k: "blow", p, wt }); st = forgeRun(pz, steps);
      }
      return { steps, quench: gauss(rnd) * (9.5 - 6.5 * skill) };
    },
    demo(pz, pc) {
      const k = pz.tgt.reduce((b, t, i) => (dist(pz.bar[i], t) > dist(pz.bar[b], pz.tgt[b]) ? i : b), 0), t = pz.tgt[k];
      return { strokes: pc ? [] : [[[36, 66], [36, 86]]], taps: [t], keys: pc ? ["Wheel", "LMB"] : null, line: pc ? "Wheel to pump, then click ON the gold outline" : "Pull the bellows down, then strike ON the gold outline" };
    },
  });

  // ================================================================== SMELT: skim the slag (pure)
  const POT = { c: [50, 54], r: 34 }, CARRY = 2;
  function smeltRun(pz, dips) {
    const left = pz.slag.map((b) => ({ x: b.x, y: b.y, r: b.r, gone: false })), out = { taken: 0, spilt: 0, used: 0, stir: 0 };
    for (const path of (dips || []).slice(0, pz.dips)) {
      if (!path || path.length < 2) continue;
      out.used++;
      const held = [];
      for (const p of path) {
        for (const b of left) if (!b.gone && !held.includes(b) && held.length < CARRY && Math.hypot(p[0] - b.x, p[1] - b.y) < b.r + 2) held.push(b);
        for (const b of held) { b.x = p[0]; b.y = p[1]; }
      }
      const end = path[path.length - 1], outside = Math.hypot(end[0] - POT.c[0], end[1] - POT.c[1]) > POT.r - 1;
      if (outside) for (const b of held) { b.gone = true; out.taken++; }
      else for (const b of held) { const d = Math.hypot(b.x - POT.c[0], b.y - POT.c[1]); if (d > POT.r - 5) { const k = (POT.r - 5) / d; b.x = POT.c[0] + (b.x - POT.c[0]) * k; b.y = POT.c[1] + (b.y - POT.c[1]) * k; } }
      if (outside && !held.length) out.spilt++;   // a dip out over the rim with nothing on it slops metal
      let L = 0; for (let i = 1; i < path.length; i++) if (Math.hypot(path[i][0] - POT.c[0], path[i][1] - POT.c[1]) < POT.r) L += dist(path[i - 1], path[i]);
      out.stir += L;                                 // every bit of the skimmer's way through the melt drags a little metal with it
    }
    const tot = pz.slag.reduce((a, b) => a + b.r * b.r, 0), rest = left.filter((b) => !b.gone).reduce((a, b) => a + b.r * b.r, 0);
    return { left, rest: rest / (tot || 1), ...out };
  }
  const smelt = C.define({
    id: "smelt",
    tip: "Drag the skimmer through the grey slag and out over the rim. Two crusts a dip",
    tipPC: "Drag with the mouse, or move with the direction keys and Space to dip and lift",
    setup(ctx) {
      const { g, w, rnd } = ctx, n = ctx.quick ? 4 : clamp(5 + Math.round((g.value || 20) / 40), 5, 8), slag = [];
      for (let i = 0; i < n * 40 && slag.length < n; i++) {
        const a = rnd() * Math.PI * 2, d = 6 + rnd() * 21, b = { x: POT.c[0] + Math.cos(a) * d, y: POT.c[1] + Math.sin(a) * d, r: 2.6 + rnd() * 2 };
        if (slag.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 2.5)) slag.push(b);
      }
      // par: the skimmer's way through the melt on a tidy route (each crust straight out over the nearest rim)
      const par = slag.reduce((a, b) => a + (POT.r - Math.hypot(b.x - POT.c[0], b.y - POT.c[1])), 0) * 0.8;
      return { slag, par, dips: Math.ceil(slag.length / CARRY) + 1, w, ore: g.ore || "ore_iron", col: g.col || [255, 150, 60] };
    },
    score(pz, ans) {
      const r = smeltRun(pz, ans && ans.dips);
      const clean = fromError(r.rest, TOL.slag * pz.w), kept = fromError(Math.max(0, r.stir - pz.par) / 100, TOL.stir * pz.w);
      return { score: clamp(blend([[clean, 0.7], [kept, 0.3]]) * (1 - 0.06 * r.spilt)), parts: { rest: +r.rest.toFixed(3), taken: r.taken, spilt: r.spilt, dips: r.used, stir: Math.round(r.stir), par: Math.round(pz.par) } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd);
      const left = pz.slag.map((b) => ({ ...b })), dips = [], ph = hand(skill) * 1.5;
      for (let d = 0; d < pz.dips && left.length; d++) {
        // pick the crust nearest the rim, then the nearest one to it; out over the rim past the last
        left.sort((a, b) => Math.hypot(b.x - 50, b.y - 54) - Math.hypot(a.x - 50, a.y - 54));
        const a = left.shift(); let b = null;
        if (left.length && rnd() < 0.55 + 0.45 * skill) { left.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)); b = left.shift(); }
        const pts = [b, a].filter(Boolean).map((o) => [o.x + gauss(rnd) * ph, o.y + gauss(rnd) * ph]);
        const last = pts[pts.length - 1], ang = Math.atan2(last[1] - 54, last[0] - 50) + gauss(rnd) * (0.8 - 0.6 * clamp(skill)), out = [50 + Math.cos(ang) * (POT.r + 6), 54 + Math.sin(ang) * (POT.r + 6)];
        const path = []; const way = [pts[0]].concat(pts.slice(1), [out]);
        for (let i = 1; i < way.length; i++) for (let k = 0; k <= 8; k++) path.push([lerp(way[i - 1][0], way[i][0], k / 8), lerp(way[i - 1][1], way[i][1], k / 8)]);
        dips.push(path);
      }
      return { dips };
    },
    demo(pz) { const b = pz.slag[0], a = Math.atan2(b.y - 54, b.x - 50); return { strokes: [[[b.x, b.y], [50 + Math.cos(a) * 42, 54 + Math.sin(a) * 42]]], line: "Through the slag and out over the rim" }; },
  });

  // ================================================================== TAN / CUT (pure)
  const smoothC = (pts, n = 5) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } out.push(pts[pts.length - 1]); return out; };
  /* chalk patterns on the hide: one stroke each (start at the bright end) */
  const CUTS = {
    strip: smoothC([[16, 40], [36, 34], [58, 42], [80, 34], [88, 44]]),
    panel: smoothC([[24, 26], [74, 24], [80, 52], [72, 78], [28, 80], [20, 54], [24, 26]]),
    hide: smoothC([[20, 50], [30, 28], [52, 20], [74, 28], [82, 50], [72, 74], [50, 82], [28, 74], [22, 56]]),
    boot: smoothC([[34, 18], [56, 18], [58, 60], [80, 66], [84, 82], [34, 84], [34, 18]]),
    glove: smoothC([[30, 84], [26, 50], [36, 24], [50, 18], [66, 24], [76, 48], [72, 84]]),
    stave: smoothC([[14, 74], [34, 40], [60, 26], [86, 30]]),
    mark: smoothC([[18, 30], [40, 66], [62, 34], [84, 70]]),
  };
  function cutFor(g) {
    if (g.pattern && CUTS[g.pattern]) return g.pattern;
    const it = (typeof D !== "undefined" && D.ITEMS && D.ITEMS[g.id]) || {}, k = String(g.id || "");
    if (/bow/.test(k)) return "stave";
    if (it.slot === "feet") return "boot"; if (it.slot === "hands") return "glove"; if (it.slot === "chest" || it.slot === "head" || it.slot === "shield") return "panel";
    if (/strips/.test(k)) return "strip"; if (g.contest) return "mark";
    return "hide";
  }
  const tan = C.define({
    id: "tan",
    tip: "Cut along the chalk line in one steady stroke, from the bright end",
    tipPC: "Hold the left button and cut along the chalk line. Shift steadies the knife",
    setup(ctx) { const { g, w } = ctx, k = cutFor(g); return { k, tpl: { id: "cut-" + k, strokes: [CUTS[k]] }, w, wood: k === "stave" }; },
    score(pz, ans) { const st = (ans && ans.strokes) || []; const e = C.compare(st.slice(0, 1), pz.tpl).err; return { score: fromError(e, TOL.cut * pz.w), parts: { err: +e.toFixed(4) } }; },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd); return { strokes: C.noisy(pz.tpl, (5 - 3.6 * skill) * (rnd() < 0.18 - 0.15 * skill ? 1.9 : 1) * (0.75 + rnd() * 0.5), rnd) }; },
    demo(pz) { return { strokes: pz.tpl.strokes, line: "From the bright end, along the chalk" }; },
  });

  // ================================================================== FACET (jewellery, pure)
  const GEMS = {
    round: Array.from({ length: 8 }, (_, i) => [50 + Math.cos((i * 45 - 90) * Math.PI / 180) * 30, 52 + Math.sin((i * 45 - 90) * Math.PI / 180) * 30]),
    oval: Array.from({ length: 8 }, (_, i) => [50 + Math.cos((i * 45 - 90) * Math.PI / 180) * 24, 52 + Math.sin((i * 45 - 90) * Math.PI / 180) * 33]),
    pear: [[50, 16], [66, 40], [74, 60], [66, 80], [50, 87], [34, 80], [26, 60], [34, 40]],
  };
  /* the facet order: a star through the stone, so every cut crosses the last */
  const FACET_ORDER = { 5: [0, 2, 4, 6, 0], 6: [0, 3, 5, 2, 7, 4, 1], 7: [0, 3, 6, 1, 4, 7, 2, 5] };
  const facet = C.define({
    id: "facet",
    tip: "Cut each facet straight from mark to mark, in the numbered order",
    tipPC: "Click the marks in order: each click cuts a facet from the last mark",
    setup(ctx) {
      const { g, w, rnd } = ctx, kind = /necklace|amulet|circlet/.test(String(g.id)) ? "pear" : /diamond|flawless/.test(String(g.id)) ? "round" : ["round", "oval"][Math.floor(rnd() * 2)];
      const n = ctx.quick ? 4 : clamp(4 + Math.floor((g.value || 100) / 300), 4, 7), order = (FACET_ORDER[n] || FACET_ORDER[7]).slice(0, n + 1);
      return { kind, rim: GEMS[kind], order, pts: order.map((i) => GEMS[kind][i]), w, col: g.col || [140, 200, 255] };
    },
    score(pz, ans) {
      const cuts = (ans && ans.cuts) || [], n = pz.pts.length - 1, miss = [];
      for (let i = 0; i < n; i++) {
        const c = cuts[i]; if (!c || c.length < 2) { miss.push(14); continue; }
        const a = c[0], b = c[c.length - 1], want0 = pz.pts[i], want1 = pz.pts[i + 1];
        let m = (dist(a, want0) + dist(b, want1)) / 2;
        if (c.length > 2) { let dev = 0; for (const p of c) dev = Math.max(dev, segDist(p, a, b)); m += Math.max(0, dev - 1.2) * 0.5; }   // a wobbly swipe isn't a clean facet
        miss.push(m);
      }
      return { score: spread(fromError(avg(miss), TOL.facet * pz.w), 1.2), parts: { miss: +avg(miss).toFixed(2), cuts: Math.min(cuts.length, n) } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd);
      const ph = hand(skill) * 0.85, cuts = [];
      let at = null;
      for (let i = 0; i < pz.pts.length - 1; i++) { const a = at || [pz.pts[i][0] + gauss(rnd) * ph, pz.pts[i][1] + gauss(rnd) * ph], b = [pz.pts[i + 1][0] + gauss(rnd) * ph, pz.pts[i + 1][1] + gauss(rnd) * ph]; cuts.push([a, b]); at = rnd() < 0.5 ? null : [b[0] + gauss(rnd) * ph * 0.4, b[1] + gauss(rnd) * ph * 0.4]; }
      return { cuts };
    },
    demo(pz, pc) { return { strokes: pc ? [] : [[pz.pts[0], pz.pts[1]]], taps: pc ? [pz.pts[0], pz.pts[1]] : [], line: pc ? "Click mark 1, then mark 2" : "Swipe straight from mark 1 to mark 2" }; },
  });

  // ================================================================== BREW (alchemy, pure)
  const MORTAR = { c: [50, 50], r: 30, r0: 9 };
  /* rounds of the pestle from a stroke: how far around the middle it went (only the part inside the bowl counts) and
     how round it was (distance from the middle steady) */
  function grindOf(strokes) {
    let turns = 0, dev = 0, n = 0;
    for (const s of strokes || []) {
      for (let i = 1; i < s.length; i++) {
        const a = s[i - 1], b = s[i], ra = dist(a, MORTAR.c), rb = dist(b, MORTAR.c);
        if (rb > MORTAR.r + 2 || rb < MORTAR.r0 * 0.6) continue;
        let d = angOf(b[0] - 50, b[1] - 50) - angOf(a[0] - 50, a[1] - 50); if (d > 180) d -= 360; if (d < -180) d += 360;
        turns += Math.abs(d) / 360 * (Math.abs(rb - ra) < 6 ? 1 : 0.5);
        dev += Math.abs(rb - (MORTAR.r + MORTAR.r0) / 2) > (MORTAR.r - MORTAR.r0) / 2 ? 1 : 0; n++;
      }
    }
    return { turns, off: n ? dev / n : 0 };
  }
  /* the dropper: a squeeze of depth 0..1 lets out 0.4..3 drops (the line is not on a whole drop) */
  const squeeze = (d) => 0.4 + 2.6 * clamp(d) ** 1.3;
  /* the ingredients' natures: they read off the flask ("calm swirl" = this one now) */
  const NATURES = ["ember", "frost", "earth", "spirit"];
  function natureOf(id) {
    const it = (typeof D !== "undefined" && D.ITEMS && D.ITEMS[id]) || {}, n = String(it.name || id).toLowerCase();
    if (/fire|ember|salt|ash|dragon|flame|spark|scale|blister|daedra|heart/.test(n)) return "ember";
    if (/frost|ice|snow|mirriam|wisp|moon|pearl|glow/.test(n)) return "frost";
    if (/root|cap|fung|moss|mushroom|bark|tooth|bone|horn|claw|nirn|beetle|egg|grass/.test(n)) return "earth";
    return NATURES[hash(id) % 4];
  }
  /* the right order: earth settles first, then the flask asks for what balances it (ember after frost, frost after
     ember), spirit last. Ties keep the order you picked them. */
  const RANK = { earth: 0, frost: 1, ember: 2, spirit: 3 };
  function rightOrder(ids) {
    const list = ids.map((id, i) => ({ id, i, n: natureOf(id) })).sort((a, b) => RANK[a.n] - RANK[b.n] || a.i - b.i);
    const out = [], fr = list.filter((x) => x.n === "frost"), em = list.filter((x) => x.n === "ember");
    for (const x of list.filter((y) => y.n === "earth")) out.push(x);
    while (fr.length || em.length) { const last = out.length ? out[out.length - 1].n : ""; const pick = last === "frost" ? (em.shift() || fr.shift()) : (fr.shift() || em.shift()); out.push(pick); }
    for (const x of list.filter((y) => y.n === "spirit")) out.push(x);
    return out.map((x) => x.id);
  }
  const brew = C.define({
    id: "brew",
    tip: "Grind round until the lumps are gone, fill to the line, then add what calms the flask",
    tipPC: "Grind with mouse circles; the wheel squeezes the dropper; hold an ingredient over the flask to read it",
    setup(ctx) {
      const { g, w, rnd } = ctx, ids = (g.ids && g.ids.length ? g.ids : ["red_mountain_flower", "blue_mountain_flower"]).slice(0, 4);
      const turns = ctx.quick ? 1.5 : 2.2 + Math.round(rnd() * 4) / 4, line = ctx.quick ? 3 : 3.6 + Math.round(rnd() * 20) / 10;
      const order = ids.length >= 3 && !ctx.quick ? rightOrder(ids) : null;
      return { ids, order, turns, line, w, natures: ids.map(natureOf), col: g.col || [120, 200, 140], read: clamp(pfx(g.s, "brewread"), 0, 1) };
    },
    score(pz, ans) {
      const w = pz.w, gr = grindOf(ans && ans.grind), drops = ((ans && ans.drops) || []).reduce((a, d) => a + squeeze(d), 0);
      const grind = fromError(Math.abs(gr.turns - pz.turns), TOL.grind * w * pz.turns) * (1 - 0.35 * clamp(gr.off - 0.1, 0, 1));
      const meas = fromError(Math.abs(drops - pz.line), TOL.drops * w * (1 + pz.line / 8));
      const parts = [[grind, 0.4], [meas, 0.4]];
      let order = null;
      if (pz.order) { const got = (ans && ans.order) || []; let right = 0; pz.order.forEach((id, i) => { if (got[i] === id) right++; }); order = right / pz.order.length; parts.push([order, 0.2]); }
      return { score: spread(blend(parts), 1.1), parts: { grind: +grind.toFixed(3), turns: +gr.turns.toFixed(2), drops: +drops.toFixed(2), measure: +meas.toFixed(3), order } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd);
      // grind: stops somewhere near when the last lump goes; the stroke is a wobbly circle
      const t = pz.turns + gauss(rnd) * (0.6 - 0.42 * skill), r = 19.5, s = [];
      for (let a = 0; a <= Math.max(0.1, t) * 360; a += 12) { const rr = r + gauss(rnd) * (2.4 - 1.4 * skill); s.push([50 + Math.cos(a * Math.PI / 180) * rr, 50 + Math.sin(a * Math.PI / 180) * rr]); }
      // drops: big squeezes first, then small ones as the line comes near; a misjudged last one now and then
      const drops = []; let v = 0;
      while (v < pz.line - 0.25 && drops.length < 12) { const need = pz.line - v, d = clamp(need > 2.5 ? 0.75 : clamp((need - 0.4) / 2.6) ** (1 / 1.3) + gauss(rnd) * (0.2 - 0.14 * skill), 0, 1); drops.push(d); v += squeeze(d); }
      let order = null;
      if (pz.order) { order = pz.order.slice(); if (rnd() < 0.3 - 0.25 * skill) { const i = Math.floor(rnd() * (order.length - 1)); [order[i], order[i + 1]] = [order[i + 1], order[i]]; } }
      return { grind: [s], drops, order };
    },
    demo(pz, pc) { return { strokes: pc ? [arc(50, 50, 19, 0, 350, 16)] : [arc(50, 50, 19, 0, 350, 16)], keys: pc ? ["LMB"] : null, line: "Grind round and round in the bowl" }; },
  });

  // ================================================================== ENCHANT (pure)
  const T = (id, ...strokes) => ({ id, strokes });
  /* glyphs: one family per kind of effect; drawn big (0..100) while you trace, small in their slot */
  const GLYPHS = {
    fire: T("g-fire", [[30, 82], [44, 40], [56, 60], [70, 18]]),
    frost: T("g-frost", [[22, 26], [50, 80], [78, 26]]),
    shock: T("g-shock", [[32, 16], [66, 42], [34, 60], [68, 86]]),
    life: T("g-life", arc(50, 50, 30, -90, 260, 20)),
    guard: T("g-guard", [[24, 24], [76, 24], [76, 66], [50, 84], [24, 66], [24, 24]]),
    drain: T("g-drain", [[20, 30], [50, 70], [80, 30], [50, 50]]),
    mind: T("g-mind", smoothC([[18, 52], [50, 26], [82, 52], [50, 76], [24, 56]], 5)),
    skill: T("g-skill", [[22, 80], [36, 22], [50, 60], [64, 22], [78, 80]]),
  };
  function glyphKind(eff) {
    const e = String(eff || "");
    if (/fire|ember|burn|wildfire/.test(e)) return "fire"; if (/frost|rime|chill|ice|numb/.test(e)) return "frost"; if (/shock|storm|thunder|lightning/.test(e)) return "shock";
    if (/health|heal|regen|life|restore|mend/.test(e)) return "life"; if (/resist|armor|ward|block|shield|thorn/.test(e)) return "guard";
    if (/absorb|drain|siphon|leech|blood|reap/.test(e)) return "drain"; if (/fear|calm|paraly|turn|banish|mind|hex/.test(e)) return "mind";
    return "skill";
  }
  /* slot spots on the item picture (0..100), by what it is */
  const SLOTS = { weapon: [[36, 64], [56, 48], [76, 32]], armor: [[50, 30], [36, 56], [64, 56]], jewel: [[38, 50], [62, 50], [50, 30]] };
  const SECOND = ["skill", "guard", "life", "mind", "drain"];
  const enchant = C.define({
    id: "enchant",
    tip: "Trace each slot's glyph, link the slots in order in one stroke, then share out the soul's light",
    tipPC: "Draw with the mouse; click a slot to give it light, right click to take it back",
    setup(ctx) {
      const { g, w } = ctx, kind = g.kind === "jewel" ? "jewel" : g.kind === "armor" ? "armor" : "weapon";
      const n = ctx.quick ? 1 : (g.skill ?? 30) >= 40 ? 3 : 2, k0 = glyphKind(g.eff), h = hash(g.eff || "x");
      const glyphs = [GLYPHS[k0]]; for (let i = 1; i < n; i++) { const k = SECOND[(h + i * 3) % SECOND.length]; glyphs.push(GLYPHS[k === k0 ? "skill" : k]); }
      const soul = clamp(g.soul || 3, 1, 5), motes = 2 + soul + (n - 1);   // a petty soul: 3 lights; grand: 7 (+ a slot)
      const want = glyphs.map((_, i) => (i === 0 ? Math.ceil(motes / 2) : 0)); let rest = motes - want[0]; for (let i = 1; rest > 0; i = i % (n - 1 || 1) + 1) { if (n === 1) { want[0] += rest; break; } want[i]++; rest--; }
      return { kind, slots: SLOTS[kind].slice(0, n), glyphs, motes, want, w, col: g.col || [150, 170, 255], ench: g.eff || "", snap: pfx(g.s, "enchsnap") > 0 };
    },
    score(pz, ans) {
      const w = pz.w, tr0 = (ans && ans.traces) || [], each = pz.glyphs.map((t, i) => fromError(C.compare(tr0[i] || [], t).err, TOL.glyph * w));
      const glyph = avg(each);
      let link = 1;
      if (pz.slots.length > 1) {
        const st = (ans && ans.link) || []; let m = 0, last = -1, order = true;
        pz.slots.forEach((s, i) => { let best = Infinity, at = -1; st.forEach((p, k) => { const d = dist(p, s); if (d < best) { best = d; at = k; } }); m += Math.min(20, best); if (at < last) order = false; last = at; });
        link = st.length > 1 ? fromError(m / pz.slots.length, TOL.link * w) * (order ? 1 : 0.6) : 0;
      }
      const give = (ans && ans.charge) || [], off = pz.want.reduce((a, v, i) => a + Math.abs((give[i] || 0) - v), 0);
      const charge = fromError(off / 2, TOL.charge * w);
      return { score: spread(blend([[glyph, 0.55], [link, pz.slots.length > 1 ? 0.2 : 0], [charge, 0.25]]), 1.2), parts: { glyph: +glyph.toFixed(3), link: +link.toFixed(3), charge: +charge.toFixed(3), off } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd);
      const traces = pz.glyphs.map((t) => C.noisy(t, (5.2 - 3.8 * skill) * (rnd() < 0.2 - 0.17 * skill ? 2 : 1) * (0.75 + rnd() * 0.5), rnd));
      const ph = hand(skill), link = [];
      pz.slots.forEach((s, i) => { const p = [s[0] + gauss(rnd) * ph, s[1] + gauss(rnd) * ph]; if (i) { const q = link[link.length - 1]; for (let k = 1; k < 6; k++) link.push([lerp(q[0], p[0], k / 6), lerp(q[1], p[1], k / 6)]); } link.push(p); });
      const charge = pz.want.slice(); if (rnd() < 0.35 - 0.3 * skill && charge.length > 1) { charge[0]--; charge[1]++; }
      return { traces, link, charge };
    },
    demo(pz) { return { strokes: [pz.glyphs[0].strokes[0]], line: "Trace the glyph from the bright dot" }; },
  });

  // ================================================================== CARVE (the Rune table, pure)
  /* stone runes: angular, carved stroke by stroke (one per element, delivery and modifier) */
  const STONE = {
    fire: T("c-fire", [[30, 84], [50, 16]], [[50, 16], [70, 84]], [[38, 58], [62, 58]]),
    frost: T("c-frost", [[50, 14], [50, 86]], [[24, 32], [76, 68]], [[76, 32], [24, 68]]),
    shock: T("c-shock", [[62, 14], [36, 50], [64, 50], [38, 86]]),
    poison: T("c-poison", [[26, 20], [50, 50], [74, 20]], [[50, 50], [50, 86]]),
    healing: T("c-heal", [[50, 14], [50, 86]], [[22, 42], [78, 42]]),
    ward: T("c-ward", [[22, 22], [78, 22], [78, 60], [50, 84], [22, 60], [22, 22]]),
    bolt: T("c-bolt", [[18, 50], [82, 50]], [[64, 32], [82, 50], [64, 68]]),
    touch: T("c-touch", [[30, 20], [30, 80], [70, 80]]),
    rune: T("c-rune", [[50, 16], [80, 50], [50, 84], [20, 50], [50, 16]]),
    cloak: T("c-cloak", [[20, 30], [50, 16], [80, 30]], [[20, 30], [26, 84]], [[80, 30], [74, 84]]),
    area: T("c-area", [[50, 14], [50, 86]], [[14, 50], [86, 50]], [[24, 24], [76, 76]]),
    over: T("c-over", [[16, 70], [34, 30], [50, 70], [66, 30], [84, 70]]),
    mod: T("c-mod", [[30, 20], [70, 50], [30, 80]]),
  };
  const carve = C.define({
    id: "carve",
    tip: "Carve each stroke in its numbered order and direction",
    tipPC: "Carve with the mouse, or type each stroke: a direction key, Space between strokes",
    setup(ctx) {
      const { g, w } = ctx, list = [STONE[g.el] || STONE.fire, STONE[g.dl] || STONE.bolt].concat((g.mods || []).length && !ctx.quick ? [STONE.mod] : []);
      const tpls = ctx.quick ? list.slice(0, 1) : list;
      return { tpls, glyphs: tpls.map(C.glyphOf), w, col: g.col || [255, 160, 90] };
    },
    score(pz, ans) {
      const w = pz.w;
      if (ans && ans.typed) { const e = pz.glyphs.map((gl, i) => C.seqErr(ans.typed[i] || [], gl)); return { score: avg(e.map((x) => fromError(x, TOL.seq * w))), parts: { typed: e } }; }
      const runes = (ans && ans.runes) || [];
      const errs = pz.tpls.map((t, i) => { const st = runes[i] || []; let e = C.compare(st, t).err; st.forEach((s, j) => { const ts = t.strokes[j]; if (ts && s.length > 1 && dist(s[0], ts[ts.length - 1]) + 4 < dist(s[0], ts[0])) e += 0.03; }); return e; });   // carved the wrong way: the chisel tears
      return { score: avg(errs.map((e) => fromError(e, TOL.carve * w))), parts: { errs: errs.map((e) => +e.toFixed(3)) } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd); return { runes: pz.tpls.map((t) => C.noisy(t, (5 - 3.6 * skill) * (rnd() < 0.2 - 0.17 * skill ? 1.9 : 1) * (0.75 + rnd() * 0.5), rnd)) }; },
    demo(pz, pc) { return { strokes: [pz.tpls[0].strokes[0]], keys: pc ? pz.glyphs[0].slice(0, 4).map((d) => (d === "|" ? "Space" : C.KEY_OF_DIR[d])) : null, line: "Stroke 1 first, in the arrow's direction" }; },
  });

  // ================================================================== WHET (improving gear, pure)
  const whet = C.define({
    id: "whet",
    tip: "Three passes along the bevel line, from the heel to the tip",
    tipPC: "Drag along the bevel from the heel to the tip, three times",
    setup(ctx) {
      const { g, w } = ctx, armor = g.sub === "armor";
      const bevel = armor ? smoothC([[16, 70], [34, 52], [56, 44], [78, 46], [88, 56]]) : smoothC([[12, 62], [44, 56], [74, 48], [92, 36]]);
      return { armor, bevel, passes: ctx.quick ? 1 : (g.skill ?? 30) >= 30 ? 3 : 2, w };
    },
    score(pz, ans) {
      const st = ((ans && ans.passes) || []).slice(0, pz.passes), each = [];
      for (let i = 0; i < pz.passes; i++) {
        const s = st[i]; if (!s || s.length < 2) { each.push(0); continue; }
        const pts = C.resample(s, 24), m = avg(pts.map((p) => toLine(p, pz.bevel)));
        const cover = dist(s[0], pz.bevel[0]) + dist(s[s.length - 1], pz.bevel[pz.bevel.length - 1]);   // heel to tip, all the way
        const back = dist(s[0], pz.bevel[pz.bevel.length - 1]) < dist(s[0], pz.bevel[0]);              // tip to heel rolls the edge
        each.push(fromError(m + Math.max(0, cover - 10) * 0.12 + (back ? 1.5 : 0), TOL.whet * pz.w));
      }
      return { score: spread(avg(each), 1.2), parts: { passes: each.map((x) => +x.toFixed(3)) } };
    },
    sim(pz, skill, rnd) {
      skill = mood(skill, rnd);
      const passes = [];
      for (let i = 0; i < pz.passes; i++) { const off = gauss(rnd) * (1.6 - 1.1 * skill); passes.push(C.noisy({ strokes: [pz.bevel] }, (3.6 - 2.6 * skill) * (0.7 + rnd() * 0.6), rnd)[0].map(([x, y]) => [x, y + off])); }
      return { passes };
    },
    demo(pz) { return { strokes: [pz.bevel], line: "Heel to tip, along the bevel" }; },
  });

  /* a game's score → the crafting grade (CG.GRADES names). The core's tiers (0.35 / 0.75) sit inside it: a core "Miss"
     is Rough (or Botched for scribbles), a core "Perfect" is Great at least. Auto (0.5) is Good, exactly Quick craft. */
  const GRADE_AT = [["botched", 0], ["rough", 0.12], ["good", 0.35], ["great", 0.6], ["masterful", 0.74], ["perfect", 0.87]];
  function gradeOf(score) { let g = "botched"; for (const [k, v] of GRADE_AT) if (score >= v) g = k; return g; }
  const GAMES = { forge, smelt, tan, facet, brew, enchant, carve, whet };
  // the screens (SVG, input, feel) are in mg_craftview.js: they attach view / viewPC to these defs
  return { TOL, GAMES, GRADE_AT, gradeOf, forge, smelt, tan, facet, brew, enchant, carve, whet, FORMS, METALS, PLATES, formOf, metalOf, forgeRun, blow, heatRGB, heatCSS, heatName, contour, smeltRun, CUTS, cutFor, GEMS, grindOf, squeeze, natureOf, rightOrder, GLYPHS, glyphKind, STONE, MAX_BLOWS, POT, CARRY };
})();
if (typeof module !== "undefined") module.exports = MGCRAFT;
