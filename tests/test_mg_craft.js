const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* Crafting mini-games (mg_craft.js on mgcore.js) [mgcraft]: every game is solvable (a careful answer is Perfect), sloppy
   answers grade low, the model player's grade spread matches today's crafting (mean ≈ 0.62 at skill 0.5, mostly Good and
   Great), better hands do better, Auto is Good, the perks really change the games (old ids kept), steps join with
   progress, and the forge, the whetstone, the lab, the enchanter and the Rune table use up materials exactly as before.
   W=/path/to/game/ node test_mg_craft.js   (prints "mg_craft ok · N checks") */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js",
  "quests.js", "horses.js", "hall.js", "bounty.js", "visits.js", "cooking.js", "arena.js", "market.js", "smithing.js", "mp.js", "craftgames.js", "smithgame.js", "mgcore.js", "mg_craft.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f });
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const M = MGCRAFT, K = MGCORE, rnd = () => K.rng(17);
const fresh = () => { const s = G.newSave("A", "Smith", "nord"); s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun; s.inv = []; s.gold = 0; return s; };
const ctxOf = (g, w = 1, quick = false) => ({ g, w, rnd: rnd(), pc: false, quick });
const play = (k, g, ans, w = 1) => { const ctx = ctxOf(g, w), pz = M.GAMES[k].setup(ctx); return M.GAMES[k].score(pz, typeof ans === "function" ? ans(pz) : ans, ctx); };

// 1. grades: the core's tiers sit inside the crafting grades; Auto (0.5) = Good = Quick craft
ok(M.gradeOf(0.5) === CG.QUICK && M.gradeOf(K.auto().score) === "good", "Auto is Good, exactly Quick craft");
ok(M.gradeOf(0.05) === "botched" && M.gradeOf(0.3) === "rough" && M.gradeOf(0.36) === "good" && M.gradeOf(0.65) === "great" && M.gradeOf(0.8) === "masterful" && M.gradeOf(0.9) === "perfect", "grade lines");
ok(M.gradeOf(K.TIERS.perfect) !== "good" && M.gradeOf(K.TIERS.good - 0.01) === "rough", "a core Perfect is at least Great, a core Miss is Rough");

// 2. every game is solvable: the careful answer is Perfect; nothing done (or a scribble) is Botched / Rough
const perfect = {
  forge: (pz) => { const steps = [{ k: "heat", h: pz.target }]; for (let i = 0; i < pz.folds; i++) steps.push({ k: "fold", err: 0 }); let st = M.forgeRun(pz, steps);
    for (let b = 0; b < pz.blows; b++) { if (st.h < pz.target - 0.08) steps.push({ k: "heat", h: pz.target }); const errs = st.cur.map((q, i) => Math.hypot(q[0] - pz.tgt[i][0], q[1] - pz.tgt[i][1])); let k = 0, best = -1;
      pz.tgt.forEach((t, i) => { let v = 0; st.cur.forEach((q, j) => { const d = Math.hypot(t[0] - q[0], t[1] - q[1]); v += errs[j] * Math.exp(-(d * d) / 180); }); if (v > best) { best = v; k = i; } });
      steps.push({ k: "blow", p: pz.tgt[k], wt: Math.min(1, Math.max(0.1, errs[k] / 12)) }); st = M.forgeRun(pz, steps); } return { steps, quench: 0 }; },
  smelt: (pz) => M.smelt.sim(pz, 1.2, K.rng(3)),
  tan: (pz) => ({ strokes: pz.tpl.strokes }),
  facet: (pz) => ({ cuts: pz.pts.slice(1).map((p, i) => [pz.pts[i], p]) }),
  brew: (pz) => { const s = []; for (let a = 0; a <= pz.turns * 360; a += 4) s.push([50 + Math.cos(a * Math.PI / 180) * 19.5, 50 + Math.sin(a * Math.PI / 180) * 19.5]);
    const drops = []; let v = 0; while (pz.line - v > 3) { drops.push(1); v += M.squeeze(1); } drops.push(Math.max(0, Math.min(1, ((pz.line - v - 0.4) / 2.6))) ** (1 / 1.3)); return { grind: [s], drops, order: pz.order }; },
  enchant: (pz) => ({ traces: pz.glyphs.map((g) => g.strokes), link: pz.slots, charge: pz.want }),
  carve: (pz) => ({ runes: pz.tpls.map((t) => t.strokes) }),
  whet: (pz) => ({ passes: Array.from({ length: pz.passes }, () => pz.bevel) }),
};
const G0 = { forge: { id: "steel_sword", skill: 40 }, smelt: { value: 50 }, tan: { id: "leather_armor" }, facet: { id: "gold_ring", value: 600 },
  brew: { ids: ["fire_salts", "frost_salts", "glowing_mushroom"] }, enchant: { eff: "fire", skill: 50, soul: 3 }, carve: { el: "fire", dl: "bolt", mods: ["quick"] }, whet: { sub: "weapon", skill: 40 } };
for (const [k, g] of Object.entries(G0)) {
  const good = play(k, g, perfect[k]), none = play(k, g, {});
  ok(M.gradeOf(good.score) === "perfect" || (k === "forge" && good.score >= 0.74) || (k === "smelt" && good.score >= 0.74), k + ": the careful answer is Perfect (or close for the forge and smelter) " + good.score.toFixed(2) + " " + JSON.stringify(good.parts));
  ok(["botched", "rough"].includes(M.gradeOf(none.score)), k + ": doing nothing is Botched or Rough " + none.score.toFixed(2));
}
ok(play("carve", G0.carve, (pz) => ({ typed: pz.glyphs })).score > 0.95, "carve: typing the rune (PC) is as good as carving it");
ok(play("carve", G0.carve, (pz) => ({ runes: pz.tpls.map((t) => t.strokes.map((s) => s.slice().reverse())) })).score < play("carve", G0.carve, perfect.carve).score - 0.2, "carve: against the chisel's direction tears the stone");
ok(play("whet", G0.whet, (pz) => ({ passes: Array.from({ length: pz.passes }, () => pz.bevel.slice().reverse()) })).score < 0.6, "whet: tip to heel rolls the edge");
ok(play("brew", G0.brew, (pz) => Object.assign(perfect.brew(pz), { grind: [[...perfect.brew(pz).grind[0], ...perfect.brew(pz).grind[0]]] })).parts.grind < 0.4, "brew: grinding twice as long makes paste");
ok(play("enchant", G0.enchant, (pz) => Object.assign(perfect.enchant(pz), { charge: [pz.motes].concat(pz.want.slice(1).map(() => 0)) })).parts.charge < 0.75, "enchant: all the light in one glyph is a poor share");

// 3. the forge: blows ON the outline shape the metal, blows off it only flatten it; cold metal barely moves; burnt steel is brittle
{ const pz = M.forge.setup(ctxOf({ id: "iron_sword", skill: 40 })), e0 = M.forgeRun(pz, []).err;
  const on = M.forgeRun(pz, [{ k: "heat", h: pz.target }, { k: "blow", p: pz.tgt[0], wt: 0.8 }]).err, off = M.forgeRun(pz, [{ k: "heat", h: pz.target }, { k: "blow", p: [80, 20], wt: 0.8 }]).err;
  const cold = M.forgeRun(pz, [{ k: "heat", h: 0.2 }, { k: "blow", p: pz.tgt[0], wt: 0.8 }]).err;
  ok(on < e0 && off >= e0 - 1e-9 && cold > on, "on the line shapes (" + e0.toFixed(3) + " → " + on.toFixed(3) + "), off it doesn't (" + off.toFixed(3) + "), cold barely (" + cold.toFixed(3) + ")");
  const a = M.forge.score(pz, perfect.forge(pz), ctxOf({})), b = M.forge.score(pz, Object.assign(perfect.forge(pz), { steps: [{ k: "heat", h: 0.99 }].concat(perfect.forge(pz).steps.slice(1)) }), ctxOf({}));
  ok(b.parts.burnt && b.score < a.score, "white heat burns the steel");
  ok(M.forgeRun(pz, Array.from({ length: 40 }, () => ({ k: "blow", p: pz.tgt[3], wt: 1 }))).blows === pz.blows, "blows stop at the piece's limit (" + pz.blows + ")");
  const st = M.forgeRun(pz, [{ k: "heat", h: 0.7 }, { k: "blow", p: [80, 50], wt: 1 }]); ok(st.h < 0.7, "every blow cools the metal");
  for (const id of ["iron_sword", "iron_dagger", "iron_greatsword", "steel_battleaxe", "iron_war_axe", "steel_mace", "iron_spear", "dwarven_bow", "iron_shield", "steel_helmet", "steel_armor", "iron_gauntlets", "iron_boots"])
    ok(M.FORMS[M.formOf(id)] && M.METALS[M.metalOf(id)], "every forge recipe has a form and a metal: " + id + " = " + M.formOf(id) + " / " + M.metalOf(id));
  const steel = M.forge.setup(ctxOf({ id: "steel_sword", skill: 40 })), iron = M.forge.setup(ctxOf({ id: "iron_sword", skill: 10 }));
  ok(steel.folds === 1 && iron.folds === 0 && steel.target !== iron.target, "steel folds once and works hotter than iron"); }

// 4. smelt: all the slag out over the rim is clean; carrying it about the pot drags metal; a dip with nothing on it slops
{ const pz = M.smelt.setup(ctxOf({ value: 50 })), best = M.smelt.score(pz, M.smelt.sim(pz, 1.2, K.rng(4)), {});
  ok(best.parts.rest === 0 && best.score > 0.6, "a tidy skim takes it all " + JSON.stringify(best.parts));
  const empty = M.smelt.score(pz, { dips: [[[50, 54], [50, 10]]] }, {}); ok(empty.parts.spilt === 1 && empty.score < 0.35, "an empty dip slops metal and leaves the slag");
  ok(pz.dips >= Math.ceil(pz.slag.length / M.CARRY), "enough dips to get it all"); }

// 5. calibration: the model player at skill 0.5 gets today's spread; better hands do better
const SPREAD = {};
for (const [k, g] of Object.entries(G0)) {
  const T = { botched: 0, rough: 0, good: 0, great: 0, masterful: 0, perfect: 0 }; let m = 0, N = 0;
  const r = K.rng(99); for (let i = 0; i < 300; i++) { const ctx = { g, w: 1, rnd: r, pc: false, quick: false }, pz = M.GAMES[k].setup(ctx), s = M.GAMES[k].score(pz, M.GAMES[k].sim(pz, 0.5, r, ctx), ctx).score; T[M.gradeOf(s)]++; m += s; N++; }
  m /= N; for (const x in T) T[x] = Math.round((100 * T[x]) / N);
  SPREAD[k] = Object.assign({ mean: +m.toFixed(2) }, T);
  ok(m > 0.54 && m < 0.72, k + ": mean at skill 0.5 near 0.62 (" + m.toFixed(2) + ")");
  ok(T.botched + T.rough <= 30 && T.great + T.masterful + T.perfect >= 25 && T.perfect <= 25 && T.good >= 15, k + ": spread like today's crafting " + JSON.stringify(T));
  const lo = K.calibrate(M.GAMES[k], g, 200, 0.15, 5).mean, hi = K.calibrate(M.GAMES[k], g, 200, 0.85, 5).mean;
  ok(hi > m + 0.04 && m > lo + 0.04, k + ": better hands do better (" + lo.toFixed(2) + " < " + m.toFixed(2) + " < " + hi.toFixed(2) + ")");
  ok(K.calibrate(M.GAMES[k], g, 200, 0.5, 5, 1.25).mean > K.calibrate(M.GAMES[k], g, 200, 0.5, 5, 0.75).mean, k + ": skill and perks (a wider tolerance) help");
}
console.log("model player at skill 0.5:", JSON.stringify(SPREAD));

// 6. quick (real-time) versions are short and on the same scale
for (const [k, g] of Object.entries(G0)) { const pz = M.GAMES[k].setup({ g, w: 1, rnd: K.rng(2), pc: false, quick: true }); ok(!!pz, k + ": has a quick setup"); }

// 7. perks: real effects, old ids kept
{ const s = fresh(); s.perks = s.perks || {};
  const w0 = CG.widen(s, "forge", 50); s.perks.forge_sense = 2; const w1 = CG.widen(s, "forge", 50);
  ok(w1 > w0 * 1.45 && CG.widen(s, "smelt", 50) === w1 && CG.widen(s, "whet", 50) === w1, "Forge Sense widens every forge game (" + w0.toFixed(2) + " → " + w1.toFixed(2) + ")");
  const pz0 = M.forge.setup(ctxOf({ id: "iron_sword", s: fresh() })), pz1 = M.forge.setup(ctxOf({ id: "iron_sword", s }));
  const cool = (pz) => M.forgeRun(pz, [{ k: "heat", h: 0.7 }, { k: "blow", p: [80, 50], wt: 1 }]).h; ok(cool(pz1) > cool(pz0), "Forge Sense: the metal cools slower per blow");
  s.perks.steady_pestle = 1; ok(CG.widen(s, "brew", 50) > CG.widen(fresh(), "brew", 50) && M.brew.setup(ctxOf({ ids: G0.brew.ids, s })).read === 1, "Steady Pestle: a wider lab game and the next ingredient glows");
  s.perks.glyph_binder = 1; ok(CG.widen(s, "enchant", 50) > CG.widen(fresh(), "enchant", 50) && M.enchant.setup(ctxOf({ eff: "fire", s })).snap, "Glyph Binder: a wider enchanter game, glyphs never over-fill");
  s.perks.rune_scholar = 2; ok(Math.abs(PFX.num(s, "carvetol") - 0.3) < 1e-9 && CG.widen(s, "carve", 50) > CG.widen(fresh(), "carve", 50), "Rune Scholar: carving is more forgiving");
  for (const id of ["forge_sense", "rune_scholar", "steady_pestle", "glyph_binder", "alchemist", "enchanter", "steel_smithing", "arcane_blacksmith", "prospector", "whetstone", "spellwright"]) ok(PERKS.BY_ID[id], "perk id exists: " + id);
  ok(PERKS.BY_ID.steady_pestle.skill === "Alchemy" && PERKS.BY_ID.glyph_binder.skill === "Enchanting", "new perks sit in their skills"); }

// 8. pacing: the steps join as you grow
{ ok(M.forge.setup(ctxOf({ id: "iron_sword", skill: 10 })).folds === 0 && M.forge.setup(ctxOf({ id: "steel_sword", skill: 25 })).folds === 1 && M.forge.setup(ctxOf({ id: "iron_helmet", skill: 90 })).folds === 0, "folding: blades of steel and better (plates never)");
  ok(M.enchant.setup(ctxOf({ eff: "fire", skill: 20 })).slots.length === 2 && M.enchant.setup(ctxOf({ eff: "fire", skill: 45 })).slots.length === 3, "enchanting: a third slot from Enchanting 40");
  ok(M.whet.setup(ctxOf({ skill: 20 })).passes === 2 && M.whet.setup(ctxOf({ skill: 35 })).passes === 3, "whetstone: a third pass from Smithing 30");
  ok(!M.brew.setup(ctxOf({ ids: ["a", "b"] })).order && M.brew.setup(ctxOf({ ids: G0.brew.ids })).order, "alchemy: the order step only with three ingredients");
  const o = M.rightOrder(["fire_salts", "frost_salts", "glowing_mushroom"]); ok(o[0] === "glowing_mushroom" && o.length === 3, "the order: earth first, then what balances the flask " + o.join(">")); }

// 9. materials are used up exactly as before, whatever the grade
{ const need = SMITH.RECIPES.iron_sword.mats;
  for (const g of ["rough", "good", "great", "masterful", "perfect"]) { const s = fresh(); G.give(s, "mat_iron", 10); G.give(s, "mat_strips", 6); const m = CG.smithMake(s, "iron_sword", g);
    ok(/^You make/.test(m) && SMITH.count(s, "mat_iron") === 10 - need[0][1] && SMITH.count(s, "mat_strips") === 6 - need[1][1], "forging (" + g + ") uses the recipe's materials"); }
  const s = fresh(); G.give(s, "mat_iron", 10); G.give(s, "mat_strips", 6); CG.smithMake(s, "iron_sword", "botched"); ok(SMITH.count(s, "mat_iron") === 10 - need[0][1] + Math.floor(need[0][1] / 2), "a botched blade gives half back (as before)");
  // improving: every grade spends the ingot; Great and better add the small forging bonus; Botched changes nothing else
  const tmp = (g) => { const t = fresh(); const id = G.give(t, "iron_sword"); G.give(t, "mat_iron", 2); const m = CG.temper(t, id, g); return { m, r: G.invRow(t, id), iron: SMITH.count(t, "mat_iron") }; };
  const q = tmp(CG.QUICK), p = tmp("perfect"), b = tmp("botched");
  ok(q.iron === 1 && p.iron === 1 && b.iron === 1, "improving uses one ingot at every grade (" + q.iron + p.iron + b.iron + ")");
  ok(p.r.temper === q.r.temper + 2 && p.r.tq === q.r.tq, "a perfect whetstone adds the forging bonus on top (" + q.r.temper + " → " + p.r.temper + ")");
  ok(!b.r.tq && !b.r.temper && /edge rolls/.test(b.m), "a botched whetstone: the ingot is spent, the blade unchanged");
  const away = fresh(); away.location = "Helgen"; const aid = G.give(away, "iron_sword"); G.give(away, "mat_iron", 1); ok(!/edge rolls/.test(CG.temper(away, aid, "botched")) && SMITH.count(away, "mat_iron") === 1, "no forge, no botch (nothing spent)");
  // refining and brewing use what they always did
  const r1 = fresh(); G.give(r1, "ore_iron", 4); const k = SMITH.REFINE.findIndex((x) => x[0] === "mat_iron"); CG.refine(r1, k, false, "great"); ok(SMITH.count(r1, "ore_iron") === 2, "smelting uses the ore");
  const b1 = fresh(); G.give(b1, "ing_blue_flower"); G.give(b1, "ing_wheat"); CG.brew(b1, b1.inv.map((x) => x.id), "great"); ok(!b1.inv.some((x) => x.item === "ing_blue_flower" || x.item === "ing_wheat"), "brewing uses the ingredients"); }

console.log(fails ? fails + " of " + n + " checks failed" : "mg_craft ok · " + n + " checks");
if (fails) throw new Error("mg_craft failed");
`, c);
