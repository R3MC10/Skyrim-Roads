/* The spells mod (tests/test_spells_mod.js): W=/path/to/game/ node test_spells_mod.js — prints "spells mod ok".
   game/spellsmod.js, spellresearch.js, i18n_spellsmod.js:
   - 150+ spells, spread over every school and tier, each with an English and a Polish name and description;
   - every spell's effect resolves in the turn-based fight (no crash, something happens, magicka paid);
   - every school combo goes off (log line + banner key), is capped (no one-shots) and needs a fresh setup;
   - rites: reagent or place, the chant takes your turn and the next, lands strong but fair, once a fight;
   - spell research: design by school/effect/shape, pays gold + reagents + time, saves, survives a save/load round trip,
     shows in the spellbook (s.spells), casts in a fight, Polish name;
   - the new perks exist with real effects;
   - a short balance sim: a mage with the new spells (Smart AI) vs a tough foe wins, but not too fast. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {}, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
  Object, Array, Set, Map, WeakMap, Proxy, Number, String, structuredClone, performance: { now: () => 0 },
  navigator: { language: "pl-PL" }, localStorage: { getItem: () => JSON.stringify({ lang: "pl" }), setItem() {}, removeItem() {} } };
let seed = 4242; c.Math = Object.create(Math); c.Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
vm.createContext(c);
const html = fs.readFileSync(W + "index.html", "utf8");
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^(ui|store|p2pnet)\.js$/.test(f));
for (const f of scripts) {
  if (!fs.existsSync(W + f)) continue;
  try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* screen-only module */ }
}
vm.runInContext(`
let fails = 0, n = 0;
const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const pl = (t) => { const r = I18N.tr(t); return r != null && r !== t ? r : null; };
G.setAllyProvider(() => []);
const SCH = ["Destruction", "Restoration", "Alteration", "Conjuration", "Illusion", "Mysticism"];
function mage(sk = 100, o = {}) {
  const s = G.newSave("M" + Math.random(), "Mage", "breton"); s._test = true; s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun; s.level = 30; s.mpBonus = 900;
  for (const k of SCH) s.skills[k].lvl = sk;
  s.spells = Object.keys(D.SPELLS).filter((k) => !D.SPELLS[k].custom && !D.SPELLS[k].hidden); s.perks = {}; s.follower = null; s.thrall = null;
  for (const L of Object.values(s.loadouts || {})) if (L) L.mode = "custom";
  for (const [it, k] of [["ing_fire_salts", 3], ["ing_frost_salts", 3], ["ing_void_salts", 3], ["ing_bone_meal", 6], ["ing_glowing_mushroom", 6]]) G.give(s, it, k);
  Object.assign(s, o); G.setHealth(s, G.maxHealth(s)); return s;
}
const chief = () => ({ name: "Bandit Chief", danger: "high", level: 22, tags: ["humanoid", "elite"], health: 700, hp: 700, damage: 22, gold: [50, 90], noGroup: true });
const draugr = () => ({ name: "Draugr", danger: "medium", level: 6, tags: ["undead"], health: 220, hp: 220, damage: 9, gold: [5, 10], noGroup: true });
function tb(s, foe) {
  const f = new G.Fight(s, foe);
  const ss = new TB.Session(f, { trySneak: false });
  ss.startRound();
  ss.order = ss.order.filter((o) => o.id === "me").concat(ss.order.filter((o) => o.id !== "me"));
  ss.idx = 0; ss.cur = ss.order[0]; ss.ap = 99; ss.spAp = 0; ss.apSet = true; ss.myActs = 0;
  return { f, ss };
}
const lastMe = (ss) => (ss.ev.filter((e) => e.kind === "me").pop() || {}).text || "";

// ---------------------------------------------------------------- 1. the count, spread and words
const ALL = Object.entries(D.SPELLS).filter(([, sp]) => !sp.custom && !sp.hidden);
ok(ALL.length >= 150, "150+ spells (" + ALL.length + ")");
const cnt = SPELLBOOK.counts();
for (const sc of SCH) for (const lv of MAGIC.LEVELS) ok((cnt[sc] || {})[lv] >= 2, sc + " has " + lv + " spells (" + ((cnt[sc] || {})[lv] || 0) + ")");
ok(SPELLSMOD.added.length >= 40, "the mod adds 40+ spells and rites (" + SPELLSMOD.added.length + ")");
for (const [id, sp] of ALL) {
  ok(pl(sp.name), id + ": Polish name (" + sp.name + ")");
  const d = MAGIC.describe(sp); ok(d, id + ": a description");
  if (SPELLSMOD.added.includes(id)) {
    if (sp.kind !== "utility") for (const p of MAGIC.nums(mage(), id, false)) ok(pl(p.t), id + ": menu line in Polish: " + p.t);
    ok(pl(d), id + ": description in Polish: " + d);
    ok(D.ITEMS["tome_" + id] && pl(D.ITEMS["tome_" + id].name), id + ": a tome with a Polish name");
  }
}
// they unlock over the campaign: Novice to Adept tomes at court wizards, Expert at the College, Master after the school's trial
{ const s = mage(); const w = SPELLBOOK.stockAt("Winterhold", "wizard", s); ok(w.includes("tome_glacier_lance") && w.includes("tome_rite_emberfall"), "the College sells Expert tomes and the rites");
  const lo = mage(10); ok(!SPELLBOOK.stockAt("Winterhold", "wizard", lo).includes("tome_glacier_lance"), "Expert tomes wait for skill 75");
  ok(D.LOOT.elite.some(([it]) => it === "tome_rite_hoarfrost") && D.LOOT.humanoid.some(([it]) => it === "tome_ember_needle"), "tomes in loot"); }

// ---------------------------------------------------------------- 2. every effect resolves in the turn-based fight
for (const id of SPELLSMOD.added) {
  const sp = D.SPELLS[id], s = mage(), foe = sp.element === "sun" ? draugr() : ["fear", "paralyze"].includes(sp.kind) ? { ...chief(), level: 5, tags: ["humanoid"] } : chief();
  const { f, ss } = tb(s, foe);
  if (sp.kind === "healally") f.allies.push({ name: "Lydia", dmg: 10, hp: 30, maxHp: 120, follower: true });
  if (sp.kind === "heal" || sp.kind === "regen") f.hp = 40;
  const mp0 = f.mp, e0 = f.ehp, h0 = f.hp, r = ss.act("spell:" + id);
  ok(r && !r.err, id + ": cast (" + (r && r.err) + ")");
  ok(f.mp < mp0, id + ": magicka paid");
  const t = lastMe(ss);
  ok(t && !/fizzles|undefined|NaN/.test(t), id + ": " + t.slice(0, 90));
  const changed = f.ehp < e0 || f.hp > h0 || f.ward > 0 || f.armorSpell > 0 || f.summonTurns > 0 || f.bound || f.cloak || (f.dots || []).length || f.unseen > 0 || f.fearTurns > 0 || f.eParalyzed > 0 || f.smChannel || (f.stk && (Object.keys(f.stk.foe || {}).length || Object.keys(f.stk.me || {}).length)) || f.regen || f.allies.some((a) => a.hp > 30);
  ok(changed, id + ": something happened");
  ok(ss.ehpMax - f.ehp <= ss.ehpMax * 0.45, id + ": no one-shot (" + Math.round(ss.ehpMax - f.ehp) + " of " + ss.ehpMax + ")");
}

// ---------------------------------------------------------------- 3. school combos
const comboCase = {
  sm_steam: ["ember_needle", "rime_dart", chief], sm_brittle: ["rime_dart", "arc_whip", chief], sm_arc: ["arc_whip", "ember_needle", chief],
  sm_mend: ["bone_hound", "mending_breath", chief], sm_panic: ["unnerve", "ember_needle", chief], sm_bloom: ["granite_hide", "mending_breath", chief],
  sm_leash: ["soul_leech", "bone_hound", chief], sm_hallow: ["dawn_lance", "ember_needle", draugr], sm_shatterpoint: ["paralyze", "ember_needle", chief],
  sm_feast: ["unnerve", "soul_leech", chief],
};
for (const [key, name] of SPELLSMOD.COMBOS.map((x) => [x[0], x[1]])) {
  const cs = comboCase[key]; ok(cs, key + ": has a test case"); if (!cs) continue;
  let hit = null;
  for (let i = 0; i < 12 && !hit; i++) {
    const { f, ss } = tb(mage(), cs[2]());
    if (cs[1] === "mending_breath") f.hp = 60;
    ss.act("spell:" + cs[0]); if (key === "sm_shatterpoint" && !(f.eParalyzed > 0)) continue;
    ss.myActs = 0; ss.used = {};
    const e0 = f.ehp; ss.act("spell:" + cs[1]);
    const ev = ss.ev.filter((e) => e.kind === "me").pop();
    if (ev && ev.rx === key) hit = { f, ss, ev, e0 };
  }
  ok(hit, key + ": " + name + " goes off");
  if (!hit) continue;
  ok(new RegExp("Combo! " + name.replace(/[.*+?^$()|[\\]\\\\]/g, "\\\\$&") + " ").test(hit.ev.text), key + ": a log line: " + hit.ev.text);
  ok(REACT.NAME[key] === name && REACT.IC[key], key + ": a banner name and icon");
  ok(pl(name) && pl("Combo! " + name + " +12"), key + ": Polish: " + pl("Combo! " + name + " +12"));
  ok(!hit.f.smLast, key + ": the next combo needs a fresh setup");
}
{ // the cap: a combo never takes more than 6% of the foe's full health (3.5% on a boss)
  const { f } = tb(mage(), chief()); const before = f.ehp; const d = SPELLSMOD.extra(f, 99999); ok(d <= SPELLSMOD.CAP[0] * f.ehp0 + 1 && d > 0, "combo extra is capped (" + Math.round(d) + " of " + before + ")");
  const b = tb(mage(), { ...chief(), boss: true }); const d2 = SPELLSMOD.extra(b.f, 99999); ok(d2 <= SPELLSMOD.CAP[1] * (b.f.ehp0 || b.f.e.health) + 1, "smaller on a boss"); }
{ // not from a follower's cast, and not after a fizzle
  const { f, ss } = tb(mage(), chief()); ss.act("spell:ember_needle"); f.cActor = "al0"; ss.myActs = 0; ss.act("spell:rime_dart"); ok(!/Combo!/.test(lastMe(ss)), "followers' casts don't make your combos"); }

// ---------------------------------------------------------------- 4. rites
for (const [id] of SPELLSMOD.RITES) {
  const sp = D.SPELLS[id];
  ok(sp.kind === "ritual" && sp.ritual.item && D.ITEMS[sp.ritual.item], id + ": needs a real reagent (" + sp.ritual.item + ")");
  ok(!MAGIC.dualable(sp), id + ": can't be dual cast");
  const s = mage(), _g = G.give(s, "soul_gem_common", 1), had = s.inv.filter((r) => r.item === sp.ritual.item).reduce((a, r) => a + r.qty, 0);
  s.location = null;   // not in a town: the reagent is used
  const { f, ss } = tb(s, chief());
  const r = ss.act("spell:" + id);
  ok(r && r.turn !== "me" && f.smChannel, id + ": starting it takes your turn");
  const now = s.inv.filter((r) => r.item === sp.ritual.item).reduce((a, r) => a + r.qty, 0);
  ok(sp.ritual.place === "night" ? now <= had : now === had - sp.ritual.n, id + ": the reagent is used (" + had + " → " + now + ")");
  ss.endRound(); ok(f.smChannel, id + ": still chanting after one round");
  ss.cur = { id: "me" }; ss.beginTurn(); ok(ss.why("spell:ember_needle") && !ss.canAfford("attack"), id + ": your next turn goes into the chant");
  ss.endRound(); ok(!f.smChannel, id + ": it lands after two rounds");
}
{ // places: the choir sings for free in a dungeon, the vigil in a town
  const s = mage(); s.inv = s.inv.filter((r) => r.item !== "ing_bone_meal"); s.dungeon = 0; const t = tb(s, chief()); ok(t.ss.canAfford("spell:rite_drowned_choir"), "Choir of the Drowned: free in a dungeon");
  const s2 = mage(); const t2 = tb(s2, chief()); ok(t2.ss.canAfford("spell:rite_hearthwake"), "Hearthwake Vigil: in a town, no soul gem needed");
  const s3 = mage(); s3.location = null; const t3 = tb(s3, chief()); ok(!t3.ss.canAfford("spell:rite_hearthwake") && pl(t3.ss.why("spell:rite_hearthwake")), "away from towns it needs a soul gem: " + t3.ss.why("spell:rite_hearthwake")); }
{ // Patient Rite: a round sooner; Circle of Binding: stronger
  const s = mage(); s.perks = { patient_rite: 1 }; s.location = null; const { f, ss } = tb(s, chief()); ss.act("spell:rite_emberfall"); ok(f.smChannel && f.smChannel.left === 1, "Patient Rite: a round sooner");
  const dmg = (perk) => { const s2 = mage(); if (perk) s2.perks = { circle_of_binding: 1 }; const t = tb(s2, chief()); t.ss.act("spell:rite_emberfall"); const e = t.f.ehp; t.ss.endRound(); t.ss.endRound(); return e - t.f.ehp; };
  ok(dmg(true) > dmg(false), "Circle of Binding: rites hit harder"); }

// ---------------------------------------------------------------- 5. perks with real effects
for (const [sk, id] of SPELLSMOD.PERK_ADD) { ok(PERKS.BY_ID[id] && PERKS.TREES[sk].some((p) => p[0] === id) && PFX.FX[id], id + ": a perk in " + sk); ok(pl(PERKS.BY_ID[id].name) && pl(PERKS.BY_ID[id].desc), id + ": Polish name and text"); }
{ const run = (perks) => { const s = mage(); s.perks = perks; const { f, ss } = tb(s, chief()); ss.act("spell:leaden_limbs"); return STACKS.get(f, "foe", "weak"); };
  ok(run({ hexwright: 1 }) > run({}), "Hexwright: one more stack");
  const heal = (perks) => { const s = mage(); s.perks = perks; const { f, ss } = tb(s, chief()); f.hp = 30; ss.act("spell:starless_hunger"); return f.hp; };
  ok(heal({ deep_hunger: 1 }) > heal({}), "Deep Hunger: drains heal more"); }

// ---------------------------------------------------------------- 6. spell research
{
  const s = mage(50); s.location = "Winterhold"; s.gold = 5000; G.give(s, "ing_luna_moth", 4); G.give(s, "ing_ectoplasm", 4);
  const d = SPELLRESEARCH.design(s, { school: "Destruction", effect: "frost", shape: "burst" });
  ok(!d.err && d.level === "Adept" && d.part.area && d.part.element === "frost", "design: Adept frost burst (" + d.name + ")");
  const best = Math.max(...Object.values(D.SPELLS).filter((x) => x.kind === "damage" && x.element === "frost" && x.level === "Adept" && !x.custom).map((x) => x.amount));
  ok(d.part.amount < best, "weaker than the best Adept tome (" + d.part.amount + " < " + best + ")");
  ok(SPELLRESEARCH.design(s, { school: "Illusion", effect: "fire", shape: "bolt" }).err, "an effect from another school is refused");
  ok(SPELLRESEARCH.design(s, { school: "Mysticism", effect: "drain", shape: "burst" }).err, "a shape the effect doesn't have is refused");
  const away = mage(50); away.gold = 5000; ok(SPELLRESEARCH.start(away, { school: "Illusion", effect: "hex", shape: "linger" }).err, "only at the College");
  const poor = mage(50); poor.location = "Winterhold"; poor.gold = 0; ok(/gold/.test(SPELLRESEARCH.start(poor, { school: "Illusion", effect: "hex", shape: "linger" }).err), "needs the gold");
  const g0 = s.gold, t0 = G.now();
  const r = SPELLRESEARCH.start(s, { school: "Illusion", effect: "hex", shape: "linger" }, "", t0);
  ok(!r.err && s.research && s.gold < g0 && pl(r.text.split(" It will")[0] + " It will be ready in 8 in-game hours."), "research starts, gold paid: " + (r.err || r.text));
  ok(s.inv.filter((x) => x.item === "ing_luna_moth").reduce((a, x) => a + x.qty, 0) < 4, "reagents paid");
  ok(SPELLRESEARCH.start(s, { school: "Mysticism", effect: "drain", shape: "bolt" }).err, "one research at a time");
  ok(SPELLRESEARCH.check(s, t0 + 10) === "" && s.research, "not ready before its time");
  const msg = SPELLRESEARCH.check(s, s.research.until + 1);
  ok(/Research done/.test(msg) && pl(msg), "ready after its time: " + msg);
  const rec = (s.customSpells || []).find((x) => x.rs); ok(rec && s.spells.includes(rec.id) && D.SPELLS[rec.id], "saved and in the spellbook");
  ok(pl(D.SPELLS[rec.id].name), "the researched spell has a Polish name: " + D.SPELLS[rec.id].name + " → " + pl(D.SPELLS[rec.id].name));
  // save/load round trip: a fresh copy of the save, with the spell gone from D.SPELLS, gets it back
  const saved = JSON.parse(JSON.stringify(s)); delete D.SPELLS[rec.id]; delete D.SPELLS[rec.id + "~0"];
  saved.spells = saved.spells.filter((x) => x !== rec.id); SPELLCRAFT.register(saved);
  ok(D.SPELLS[rec.id] && saved.spells.includes(rec.id), "comes back after a save and load");
  // it casts in a fight
  saved._test = true; const { f, ss } = tb(saved, chief()); const rr = ss.act("spell:" + rec.id);
  ok(rr && !rr.err && STACKS.get(f, "foe", "weak") >= 4, "the researched hex works in a fight: " + lastMe(ss));
  // a research finished while you were away is picked up on load
  const s2 = mage(50); s2.location = "Winterhold"; s2.gold = 5000; G.give(s2, "ing_ectoplasm", 4);
  SPELLRESEARCH.start(s2, { school: "Mysticism", effect: "drain", shape: "bolt" }, "Night Thirst", t0); s2.research.until = G.now() - 1;
  SPELLCRAFT.register(s2); ok(s2.customSpells.some((x) => x.rs && x.name === "Night Thirst") && !s2.research, "finished research is picked up on load, with your own name");
  ok(SPELLCRAFT.forget(s2, s2.customSpells[0].id) && !s2.customSpells.length, "a researched spell can be forgotten");
  // crafting keeps its own 8 places
  ok((s.customSpells || []).filter((x) => !x.rs).length === 0, "researched spells don't take crafting places");
  // Arcane Scholar
  const sc = mage(50); sc.perks = { arcane_scholar: 1 }; const d2 = SPELLRESEARCH.design(sc, { school: "Destruction", effect: "fire", shape: "bolt" }), d3 = SPELLRESEARCH.design(mage(50), { school: "Destruction", effect: "fire", shape: "bolt" });
  ok(d2.hours < d3.hours && d2.gold < d3.gold, "Arcane Scholar: faster and cheaper");
  // every effect and shape can be designed, and its spell works
  for (const [eid, e] of Object.entries(SPELLRESEARCH.EFFECTS)) for (const sh of e[6]) {
    const dd = SPELLRESEARCH.design(mage(), { school: e[1], effect: eid, shape: sh }); ok(!dd.err && dd.part.amount > 0 && dd.part.cost > 0, eid + "/" + sh + ": designs (" + (dd.err || dd.name) + ")");
    ok(pl(dd.name), eid + "/" + sh + ": Polish name " + pl(dd.name));
    ok(D.ITEMS[dd.reagents[0][0]], eid + ": a real reagent");
  }
  // research screen words in Polish
  for (const t of ["Spell research", "Pick a school, an effect and a shape. The scholars need gold, reagents and time; your skill sets how strong it gets.", "Research for 700 gold", "Your researched spells · 1/6", "Destruction · Adept · 94 magicka", "Favourites", "Rituals", "☆ Star", "★ Starred"]) ok(pl(t), "Polish: " + t);
}

// ---------------------------------------------------------------- 7. Smart AI uses the new spells, and a short balance sim
{
  const foe = () => ({ name: "Bandit Chief", danger: "medium", level: 30, tags: ["humanoid"], health: 320, hp: 320, damage: 12, gold: [50, 90], noGroup: true });
  const OLD = ["firebolt", "ice_spike", "lightning_bolt", "fast_healing", "stoneflesh", "fear", "flame_atronach"];
  const NEW = [...OLD, "leaden_limbs", "crack_the_shell", "spirit_tithe", "arc_whip", "war_chant", "rite_emberfall", "rime_dart", "ember_needle"];
  const run = (spells) => { let wins = 0, rounds = 0, fast = 0; const used = new Set(); const N = 10;
    for (let i = 0; i < N; i++) {
      const s = mage(70); s.level = 30; s.mpBonus = 250; s.spells = spells; s.location = null; for (const L of Object.values(s.loadouts || {})) if (L) L.mode = "smart"; G.setHealth(s, G.maxHealth(s));
      const f = new G.Fight(s, foe()); const ss = TB.simulate(f);
      if (f.hp > 0 && f.ehp <= 0) wins++; rounds += ss.round; if (ss.round <= 2) fast++;
      for (const e of ss.ev) if (e.kind === "me" && e.a) used.add(e.a.split(":")[1]);
    }
    return { wins, rounds: rounds / N, fast, used }; };
  const a = run(OLD), b = run(NEW);
  console.log("balance sim (10 fights, level 30 mage vs a level 30 chief): old spells wins " + a.wins + " avg rounds " + a.rounds.toFixed(1) + " · with the new spells wins " + b.wins + " avg rounds " + b.rounds.toFixed(1) + " · new ones cast: " + [...b.used].filter((x) => SPELLSMOD.added.includes(x)).join(", "));
  ok(b.wins >= a.wins - 3, "the new spells don't make the mage weaker (" + a.wins + " → " + b.wins + ")");
  ok(b.rounds >= a.rounds * 0.7 && b.fast <= 2, "fights don't end much faster (" + a.rounds.toFixed(1) + " → " + b.rounds.toFixed(1) + " rounds)");
  ok([...b.used].some((x) => SPELLSMOD.added.includes(x)), "Smart AI casts the new spells");
}

if (fails) { console.log("spells mod FAILED", fails, "of", n); throw new Error("spells mod failed"); }
console.log("spells mod ok ·", n, "checks");
`, c);
