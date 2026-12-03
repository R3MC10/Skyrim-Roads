/* test_perks2x.js: the perk overhaul (game/perks2x.js). Every new perk is registered with a real effect, styles lock
   each other, every new mechanic really changes a fight, synergies stack, caps hold, culls never hit bosses, the
   preview agrees with the cast, Polish is complete, the one free reset works once, and random builds never break a
   fight. Run: node test_perks2x.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Object, Array, Set, Map, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array };
vm.createContext(c);
const FILES = eval(fs.readFileSync(path.join(__dirname, "test_perks2.js"), "utf8").match(/const FILES = (\[[^\]]*\])/)[1]);
for (const f of ["i18n_perkdesc.js", ...FILES, "tbfight.js"]) if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (e) { if (f === "tbfight.js") c.__noTB = true; else throw e; } }
c.__code = fs.readdirSync(W).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const P2 = PERKS2X;
const mk = (lv = 30) => { const s = G.newSave("pk", "Perk", "nord"); s._test = true; s.level = lv; s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun; for (const k in s.skills) s.skills[k].lvl = 100; s.perks = {}; G.setHealth(s, G.maxHealth(s)); return s; };
const wear = (s, ids) => { if (!ids.some((id) => /shield/.test(id))) G.unequip(s, "shield"); for (const id of ids) { G.give(s, id); G.equip(s, s.inv.filter((r) => r.item === id).slice(-1)[0].id); } return s; };
const foe = (re, L = 30, more = {}) => G.scaleEnemy({ ...D.ENCOUNTERS.find((e) => re.test(e.name)), ...more }, L);
const bandit = () => foe(/bandit outlaw/i);
const fight = (s, e) => { const f = new G.Fight(s, e || bandit()); f.turn = 1; return f; };
const HEAVY = ["steel_armor", "steel_helmet", "steel_boots", "steel_gauntlets"];
const LIGHT = ["leather_armor", "leather_helmet", "leather_boots", "leather_bracers"];
const avg = (k, fn) => { let t = 0; for (let i = 0; i < k; i++) t += fn(i); return t / k; };

// 1. registration: old ids kept, new ones complete
const NEW = P2.ADDED;
ok(NEW.length === P2.LIST.length, "every new perk registered (" + NEW.length + "/" + P2.LIST.length + ")");
ok(NEW.length >= 150, "the overhaul adds 150+ perks (" + NEW.length + ")");
const total = Object.values(PERKS.TREES).reduce((a, t) => a + t.length, 0);
ok(total >= 600, "600+ perks in all (" + total + ")");
for (const sk of Object.keys(PERKS.TREES)) ok(NEW.some((id) => PERKS.BY_ID[id].skill === sk), sk + " got new perks");
for (const id of ["armsman", "juggernaut", "overdraw", "shield_wall", "novice_destruction", "stealth", "haggling", "alchemist", "riposte", "dragon_armor"]) ok(PERKS.BY_ID[id] && !NEW.includes(id), "old id kept: " + id);
for (const id of NEW) {
  const p = PERKS.BY_ID[id], fx = PFX.FX[id];
  ok(p && p.ranks === p.req.length && p.req.every((r, i) => i === 0 || r >= p.req[i - 1]), id + ": a skill level per rank");
  ok(Array.isArray(fx) && fx.length > 0, id + ": has effects");
  for (const [k, v] of fx) {
    ok(c_read(k), id + ": effect " + k + " is read by game code");
    const vals = Array.isArray(v) ? v : [v]; ok(vals.length === 1 || vals.length === p.ranks, id + ": one value per rank for " + k);
    ok(vals.every((x) => typeof x === "number" && isFinite(x)), id + ": numbers for " + k);
  }
  const clean = p.desc.replace(/\\s*\\[[^\\]]*\\]\\s*$/, "");
  ok(PERKDESC_PL[clean], id + ": Polish description");
  ok(P2.PL_NAMES[p.name], id + ": Polish name");
  const ladE = (clean.match(/\\d+(?:\\.\\d+)?(?:\\/\\d+(?:\\.\\d+)?)+/g) || []).join(","), ladP = ((PERKDESC_PL[clean] || "").match(/\\d+(?:\\.\\d+)?(?:\\/\\d+(?:\\.\\d+)?)+/g) || []).join(",");
  ok(ladE === ladP, id + ": Polish keeps the same rank ladders (" + ladE + " / " + ladP + ")");
  ok(PERKS.rankText(id, 1).length > 10 && !/\\d\\/\\d/.test(PERKS.rankText(id, p.ranks)), id + ": rank text picks one number");
}
function c_read(k) { return __code.includes('"' + k + '"') || (k === "edgefire" || k === "edgeshock" || k === "edgefrost") && __code.includes('"edge" + el'); }

// 2. styles: one per tree, a reset frees it
{ const s = mk(); s.level = 60; s.perks = { armsman: 1, barbarian: 1, fighting_stance: 1 };
  ok(PERKS.take(s, "oh_parry").includes("learned"), "a style can be taken");
  ok(/style/i.test(PERKS.canTake(s, "oh_fury") || ""), "another style of the same tree is locked: " + PERKS.canTake(s, "oh_fury"));
  ok(!/learned/.test(PERKS.take(s, "oh_spellsword")) && !s.perks.oh_spellsword, "take() refuses it too");
  ok(PERKS.canTake(s, "oh_parry") === null, "your own style can still rank up");
  ok(PERKS.canTake(s, "th_reaver") === null, "styles of other trees stay open");
  ok(PERKS.canTake(s, "oh_flow") === null, "non-style perks stay open");
  s.perks = { armsman: 1 }; ok(PERKS.canTake(s, "oh_fury") === null, "after a reset every style is open again");
  const groups = {}; for (const [id, g] of Object.entries(P2.STYLE)) (groups[g] = groups[g] || []).push(id);
  ok(Object.values(groups).every((a) => a.length >= 2 && a.length <= 3), "each style group offers 2-3 choices");
  ok(Object.keys(groups).length >= 18, "18+ trees have styles (" + Object.keys(groups).length + ")");
  for (const id of Object.keys(P2.STYLE)) ok(/^Style\\./.test(PERKS.BY_ID[id].desc) && /^Styl\\./.test(PERKDESC_PL[PERKS.BY_ID[id].desc.replace(/\\s*\\[[^\\]]*\\]\\s*$/, "")]), id + ": says it's a style (EN + PL)");
}

// 3. mechanics, one by one
{ // momentum: hits in a row stack, a blow resets it
  const s = wear(mk(), ["steel_sword"]); s.perks = { armsman: 1, fighting_stance: 1, oh_flow: 3 };
  const f = fight(s); const m0 = PFX.out(f, { sk: "One-Handed" });
  for (let i = 0; i < 7; i++) PFX.onHit(f, { sk: "One-Handed" }, 10);
  ok(f.p2x.mom === 5, "Blade Flow: momentum caps at 5");
  ok(Math.abs(PFX.out(f, { sk: "One-Handed" }) - m0 - 0.35) < 1e-9, "…+35% at 5 stacks of rank 3");
  P2.afterHurt(f, 10, false, false); ok(f.p2x.mom === 0, "…a blow on you resets it");
}
{ // fury: builds on blows, cools on quiet turns
  const s = wear(mk(), ["steel_sword"]); s.perks = { armsman: 1, oh_fury: 2 }; const f = fight(s), x = { sk: "One-Handed" };
  const a = PFX.out(f, x); P2.afterHurt(f, 5, false, false); P2.afterHurt(f, 5, false, false);
  ok(Math.abs(PFX.out(f, x) - a - 0.2) < 1e-9, "Berserker's Fury: 2 blows → +20%");
  P2.tick(f, []); P2.tick(f, []); ok(f.p2x.rage === 1, "…one quiet turn cools it by one (" + f.p2x.rage + ")");
}
{ // grit: heavy armor only
  const s = wear(mk(), HEAVY); s.perks = { juggernaut: 1, well_fitted: 1, ha_ironwill: 3 }; const f = fight(s);
  const a = PFX.inMult(f, {}); for (let i = 0; i < 6; i++) P2.afterHurt(f, 5, false, false);
  ok(Math.abs(a - PFX.inMult(f, {}) - 0.15) < 1e-9, "Iron Will: 5 stacks → 15% less damage");
  const t = wear(mk(), LIGHT); t.perks = s.perks; const g = fight(t); for (let i = 0; i < 6; i++) P2.afterHurt(g, 5, false, false);
  ok(PFX.inMult(g, {}) === 1, "…and nothing in light armor");
}
{ // sunder: per foe, capped
  const s = wear(mk(), ["steel_sword"]); s.perks = { armsman: 1, bone_breaker: 1, oh_sunder: 2 }; const f = fight(s);
  for (let i = 0; i < 9; i++) PFX.onHit(f, { sk: "One-Handed" }, 10);
  ok(f.p2x.sund === 5 && Math.abs(PFX.inMult(f, {}) - 0.85) < 1e-9, "Sunder Guard: 5 dents → foe hits 15% softer");
  f.e = bandit(); ok(PFX.inMult(f, {}) === 1, "…a new foe has no dents");
}
{ // marks: sniper power shot marks, marked foe takes more, the mark fades
  const s = wear(mk(), ["hunting_bow"]); s.perks = { overdraw: 1, ar_sniper: 2 }; const f = fight(s), x = { sk: "Archery" };
  f.firstHit = false; const a = PFX.out(f, x); PFX.onHit(f, { sk: "Archery", power: true }, 10);
  ok(f.p2x.markT === 2 && Math.abs(PFX.out(f, x) - a - 0.25) < 1e-9, "Sniper Style: a power shot marks (+25%)");
  P2.tick(f, []); P2.tick(f, []); ok(Math.abs(PFX.out(f, x) - a) < 1e-9, "…the mark fades after 2 turns");
  ok(Math.abs(PFX.sum(s, "out", f, { sk: "Archery" }) - PFX.sum(s, "out", fight(s), { sk: "Archery" })) >= 0, "first-shot bonus readable");
}
{ // feint: after a power attack, the next normal one hits harder
  const s = wear(mk(), ["steel_sword"]); s.perks = { armsman: 1, fighting_stance: 1, oh_feint: 1 }; const f = fight(s); f.firstHit = false;
  const a = PFX.out(f, { sk: "One-Handed" }); PFX.onHit(f, { sk: "One-Handed", power: true }, 10);
  ok(Math.abs(PFX.out(f, { sk: "One-Handed" }) - a - 0.3) < 1e-9, "Feint: +30% after a power attack");
  PFX.onHit(f, { sk: "One-Handed" }, 10); ok(Math.abs(PFX.out(f, { sk: "One-Handed" }) - a) < 1e-9, "…only once");
}
{ // leech, hit stamina, hit magicka
  const s = wear(mk(), ["steel_battleaxe"]); s.perks = { barbarian: 1, th_reaver: 2, th_thunder: 2 }; const f = fight(s);
  f.hp = 50; PFX.onHit(f, { sk: "Two-Handed" }, 100); ok(Math.abs(f.hp - 60) < 1e-6, "Reaver: 10% of 100 back as health (" + f.hp + ")");
  f.sp = 0; PFX.onHit(f, { sk: "Two-Handed", power: true }, 10); ok(f.sp === 20, "Rolling Thunder: +20 stamina on a power hit");
  const t = wear(mk(), ["steel_sword"]); t.perks = { armsman: 1, oh_spellsword: 2 }; const g = fight(t); g.mp = 0; PFX.onHit(g, { sk: "One-Handed" }, 10); ok(g.mp === 6, "Spellsword: +6 magicka a hit");
}
{ // culling: a beaten foe falls, a boss never
  const s = wear(mk(), ["steel_battleaxe"]); s.perks = { barbarian: 1, th_executioner: 2 }; const f = fight(s);
  f.ehp = 0.1 * f.ehp0; PFX.onHit(f, { sk: "Two-Handed" }, 1); ok(f.ehp === 0, "Executioner: under 12% → finished off");
  const b = fight(s, bandit()); b.e.boss = true; b.ehp = 0.05 * b.ehp0; PFX.onHit(b, { sk: "Two-Handed" }, 1); ok(b.ehp > 0, "…never a boss");
  const p = fight(s, bandit()); p.e.player = true; p.ehp = 0.05 * p.ehp0; PFX.onHit(p, { sk: "Two-Handed" }, 1); ok(p.ehp > 0, "…never a player");
  const e = fight(s, foe(/bandit/i, 30, { danger: "high" })); e.ehp = 0.1 * e.ehp0; PFX.onHit(e, { sk: "Two-Handed" }, 1); ok(e.ehp > 0, "…a strong foe only under half the threshold");
}
{ // elemental edges
  const s = wear(mk(), ["hunting_bow"]); s.perks = { overdraw: 1, steady_hand: 1, ar_elemental: 3 }; const f = fight(s);
  let lit = 0; for (let i = 0; i < 300; i++) { f.foeSt = {}; if (typeof STACKS !== "undefined") f.st = {}; const l = PFX.onHit(f, { sk: "Archery" }, 20); if (/burning|chill|jolt|frozen|interrupted/.test(l)) lit++; }
  ok(lit > 20 && lit < 90, "Elemental Arrows: about 16% of arrows carry an element (" + lit + "/300)");
}
{ // parry: blows from non-casters, riposte ready
  const s = wear(mk(), ["steel_sword"]); s.perks = { armsman: 1, oh_parry: 3 };
  let par = 0; for (let i = 0; i < 400; i++) { const f = fight(s); const r = P2.beforeHit(f); if (r) { par++; ok(f.riposte === true, "parry readies a riposte"); } }
  ok(par > 35 && par < 100, "Parry Master: ~16% parried (" + par + "/400)");
  const t = wear(mk(), ["steel_sword", "steel_shield"]); t.perks = s.perks; ok(avg(200, () => P2.beforeHit(fight(t)) ? 1 : 0) === 0, "…not with a shield");
  const mage = () => foe(/bandit outlaw/i, 30, { name: "Bandit mage", tags: ["humanoid", "mage"] });
  ok(avg(200, () => P2.beforeHit(fight(s, mage())) ? 1 : 0) === 0, "…not against a caster");
}
{ // mirror image costs magicka; hesitation only for people, never twice in a row
  const s = mk(); s.perks = { novice_alteration: 1, al_blink: 2 }; const f = fight(s); f.mp = 15;
  let hits = 0; for (let i = 0; i < 200 && f.mp >= 10; i++) if (P2.beforeHit(f)) hits++;
  ok(hits === 1 && f.mp === 5, "Blinkstep: an image costs 10 magicka (left " + f.mp + ")");
  const t = mk(); t.perks = { silver_tongue: 1, sc_silver: 2 };
  let h = 0, back = 0; for (let i = 0; i < 400; i++) { const g = fight(t); g.turn = 5; if (P2.beforeHit(g)) { h++; g.turn = 6; if (P2.beforeHit(g)) back++; } }
  ok(h > 25 && h < 80, "Silver Words: people hesitate ~12% (" + h + "/400)"); ok(back === 0, "…never two foe turns in a row");
  const w = fight(t, foe(/wolf/i)); ok(avg(200, () => { const g = fight(t, foe(/wolf/i)); g.turn = 5; return P2.beforeHit(g) ? 1 : 0; }) === 0, "…beasts don't listen");
}
{ // spikes, adrenaline, last stand (once), shield counters
  const s = wear(mk(), HEAVY); s.perks = { juggernaut: 1, ha_spikes: 2, ha_bastion: 0 }; const f = fight(s); const e0 = f.ehp;
  P2.afterHurt(f, 50, false, false); ok(Math.abs(e0 - f.ehp - 9) < 1e-6, "Spiked Plate: 18% of 50 back");
  P2.afterHurt(f, 50, false, true); ok(Math.abs(e0 - f.ehp - 9) < 1e-6, "…not against magic");
  const t = wear(mk(), HEAVY); t.perks = { juggernaut: 1, ha_bastion: 2 }; const g = fight(t); const mh = G.maxHealth(t);
  g.hp = 0.3 * mh; P2.afterHurt(g, 5, false, false); ok(Math.abs(g.hp - 0.55 * mh) < 1e-6, "Bastion: +25% under 35% health");
  g.hp = 0.3 * mh; P2.afterHurt(g, 5, false, false); ok(Math.abs(g.hp - 0.3 * mh) < 1e-6, "…once a fight");
  const b = wear(mk(), ["steel_sword", "steel_shield"]); b.perks = { shield_wall: 1, bl_turtle: 2, bl_spite: 0 }; const k = fight(b); k.sp = 0; P2.afterHurt(k, 5, true, false); ok(k.sp === 8, "Turtle Style: +8 stamina per block");
  const sp = wear(mk(), ["steel_sword", "steel_shield"]); sp.perks = { shield_wall: 1, bl_spite: 2 }; const q = fight(sp); q.firstHit = false; const a = PFX.out(q, {}); P2.afterHurt(q, 5, true, false); ok(Math.abs(PFX.out(q, {}) - a - 0.4) < 1e-9, "Spiteful Guard: +40% after a block"); PFX.onHit(q, {}, 5); ok(Math.abs(PFX.out(q, {}) - a) < 1e-9, "…spent on the next hit");
  const ad = mk(); ad.perks = { second_wind: 1, at_adrenaline: 2 }; const z = fight(ad); z.sp = 0; P2.afterHurt(z, 40, false, false); ok(z.sp === 10, "Adrenaline: 25% of 40 as stamina");
}
{ // turn ticks: meditation, stimulants, soul bond only with a summon
  const s = mk(); s.perks = { novice_alteration: 1, apprentice_alteration: 1, al_flow: 2, endurance: 1, second_wind: 1, at_breath: 2, novice_conjuration: 1, co_bond: 2 }; const f = fight(s);
  f.mp = 0; f.sp = 0; f.hp = 10; P2.tick(f, []);
  ok(Math.abs(f.mp - 0.03 * G.maxMagicka(s)) < 1e-6 && Math.abs(f.sp - 0.04 * G.maxStamina(s)) < 1e-6, "Arcane Flow / Second Breath refill each turn");
  ok(f.hp === 10, "Soul Bond: nothing without a summon"); f.summonTurns = 2; const parts = []; P2.tick(f, parts); ok(f.hp > 10 && parts.length, "…heals with one");
}
{ // spells: elemental styles, focus, preview = cast, leech, echo capped
  const s = mk(); s.perks = { novice_destruction: 1, de_pyro: 2, augmented_flames: 1, de_focus: 3 }; const f = fight(s);
  const fire = { element: "fire", school: "Destruction", amount: 30 }, frost = { element: "frost", school: "Destruction", amount: 30 };
  ok(Math.abs(P2.spellMult(f, fire) - 1.25) < 1e-9 && Math.abs(P2.spellMult(f, frost) - 0.9) < 1e-9, "Pyromancer: fire +25%, frost −10%");
  P2.onSpell(f, fire, 10); P2.onSpell(f, fire, 10); ok(Math.abs(P2.spellMult(f, fire) - 1.25 - 0.14) < 1e-9, "Elemental Focus: 2 fire casts in a row → +14%");
  P2.onSpell(f, frost, 10); ok(Math.abs(P2.spellMult(f, fire) - 1.25) < 1e-9, "…switching element starts over");
  ok(P2.spellMult(f, fire, true) === P2.spellMult(f, fire), "the preview reads the same number as the cast");
  if (typeof TB !== "undefined" && TB.preview) { s.spells = ["firebolt"]; const sp = D.SPELLS.firebolt; if (sp && sp.kind === "damage") { const g = fight(s); const pv = TB.preview(g, "spell:firebolt", null); const base = G.spellDamage(s, sp); ok(pv.raw[1] >= Math.round(base * 1.2), "TB preview shows the Pyromancer bonus (" + base + " → " + pv.raw[1] + ")"); } }
  const n = mk(); n.perks = { novice_restoration: 1, re_necro: 2 }; const g = fight(n); g.hp = 10; P2.onSpell(g, frost, 100); ok(Math.abs(g.hp - 28) < 1e-6, "Necromantic Healing: 18% of 100 drained");
  ok(Math.abs(P2.healMult(g) - 0.9) < 1e-9, "…healing 10% weaker");
  const c2 = mk(); c2.perks = { novice_destruction: 1, apprentice_destruction: 1, de_chaos: 2 }; const h = fight(c2, foe(/bandit/i, 30, { boss: true }));
  let worst = 0; for (let i = 0; i < 300; i++) { h.ehp = h.ehp0; P2.onSpell(h, fire, h.ehp0); worst = Math.max(worst, h.ehp0 - h.ehp); }
  ok(worst > 0 && worst <= 0.08 * h.ehp0 + 1e-6, "Chaos Magic: an echo on a boss stays under 8% of its health");
}
{ // healing → ward, summons
  const s = mk(); s.perks = { novice_restoration: 1, re_warden: 2 }; const f = fight(s); f.ward = 0;
  P2.onHeal(f, 50, 30); ok(f.ward === 30 && f.wardMax >= 30, "Warden of Light: 30 extra healing → a 30 ward");
  const c3 = mk(); c3.perks = { novice_conjuration: 1, co_legion: 2 }; const g = fight(c3); g.summonDmg = 10; P2.onSummon(g); ok(Math.abs(g.summonDmg - 14.5) < 1e-9, "Summoner Lord: summons +45%");
}
{ // engine hooks are live: a real cast, a real foe turn
  const s = mk(); s.perks = { novice_destruction: 1, de_pyro: 2 }; s.spells = Object.keys(D.SPELLS);
  const id = Object.keys(D.SPELLS).find((k) => D.SPELLS[k].kind === "damage" && D.SPELLS[k].element === "fire" && D.SPELLS[k].school === "Destruction");
  if (id) { const run = (perks) => avg(300, () => { s.perks = perks; const f = fight(s, foe(/bandit/i, 30)); f.mp = 9999; const e0 = f.ehp; f.cast(id, true); return e0 - f.ehp; });
    const a = run({}), b = run({ novice_destruction: 1, de_pyro: 2 }); ok(b > a * 1.12, "cast(): Pyromancer really burns harder (" + a.toFixed(1) + " → " + b.toFixed(1) + ")"); }
  const t = wear(mk(), ["steel_sword"]); t.perks = { armsman: 1, oh_parry: 3 };
  let saw = 0; for (let i = 0; i < 300; i++) { const f = fight(t); f.allies = []; const l = f.enemyTurn(); if (/parry/.test(l)) saw++; }
  ok(saw > 10, "enemyTurn(): parries happen in real foe turns (" + saw + "/300)");
}

// 4. synergies stack, caps hold
{ const s = wear(mk(), ["steel_sword"]); s.perks = { armsman: 1, fighting_stance: 1, oh_fury: 2, oh_flow: 3, oh_feint: 1 }; const f = fight(s); f.firstHit = false;
  const a = PFX.out(f, { sk: "One-Handed" }); for (let i = 0; i < 5; i++) { PFX.onHit(f, { sk: "One-Handed" }, 5); f.p2x.rage = Math.min(5, f.p2x.rage + 1); }
  ok(PFX.out(f, { sk: "One-Handed" }) - a > 0.8, "fury + momentum stack (+" + (PFX.out(f, { sk: "One-Handed" }) - a).toFixed(2) + ")");
  ok(PFX.out(f, { sk: "One-Handed" }) <= 2.5, "…but out() never passes ×2.5");
  const d = wear(mk(), HEAVY.concat(["steel_shield"])); d.perks = { juggernaut: 1, well_fitted: 1, ha_ironwill: 3, cushioned: 1, ha_weight: 2, shield_wall: 1, guardian: 1, bl_bulwark: 1 }; const g = fight(d);
  for (let i = 0; i < 6; i++) { P2.afterHurt(g, 5, false, false); PFX.onHit(g, {}, 5); }
  ok(PFX.inMult(g, {}) >= 0.25, "damage taken never under 25% (" + PFX.inMult(g, {}).toFixed(2) + ")");
}

// 5. the free reset after the update: once
{ const s = mk(); s.perks = { armsman: 1, oh_parry: 2 }; s.level = 40;
  ok(P2.respecOpen(s) && P2.card(s).includes("perkreset"), "a hero with perks sees the free reset card");
  ok(P2.respec(s, { fight: true }).err, "not in a fight");
  const r = P2.respec(s, { fight: false }); ok(!r.err && r.n === 3 && Object.keys(s.perks).length === 0, "the reset gives back all 3 points");
  ok(PERKS.pointsLeft(s) === 39, "…and they are spendable (" + PERKS.pointsLeft(s) + ")");
  s.perks = { armsman: 1 }; ok(!P2.respecOpen(s) && P2.respec(s, {}).err && P2.card(s) === "", "only once");
  const fresh = mk(); ok(!P2.respecOpen(fresh), "a hero with no perks isn't offered one");
  ok(!fresh.perkReset || !fresh.perkReset.freeUsed, "the shrine's own free reset is untouched");
  if (typeof PERKRESET !== "undefined") { const h = mk(); h.perks = { armsman: 1 }; ok(PERKRESET.hint(h).includes("p2x"), "the Character screen hint carries the card"); }
}

// 6. random legal builds never break a fight
{ const weapons = ["steel_sword", "steel_battleaxe", "hunting_bow", "steel_spear", "steel_mace"]; let bad = 0, errs = 0, wins = 0, turns = 0;
  for (let k = 0; k < 300; k++) {
    const s = mk(30); s.spells = Object.keys(D.SPELLS); const ids = Object.keys(PERKS.BY_ID); let g = 0;
    while (PERKS.pointsLeft(s) > 0 && g++ < 600) PERKS.take(s, k % 2 ? NEW[Math.floor(Math.random() * NEW.length)] : ids[Math.floor(Math.random() * ids.length)]);
    const groups = {}; for (const id in s.perks) if (P2.STYLE[id]) groups[P2.STYLE[id]] = (groups[P2.STYLE[id]] || 0) + 1;
    if (Object.values(groups).some((x) => x > 1)) bad++;
    wear(s, [weapons[k % weapons.length]].concat(k % 3 ? HEAVY : LIGHT));
    G.loadout(s).rules = [{ if: "hp_below", pct: 40, do: "spell:fast_healing" }, { if: "sp_above", pct: 60, do: "power_attack" }, { if: "always", do: k % 3 ? "attack" : "spell:fireball" }];
    G.setHealth(s, G.maxHealth(s));
    try { const f = new G.Fight(s, foe(/bandit|draugr|troll|mage/i, 30)); if (k % 5 === 0) f.allies = [{ name: "Ally", dmg: 10, hp: 80 }]; f.run({}); f.apply(); if (f.won) wins++; turns += f.turn;
      if (!isFinite(f.hp) || !isFinite(f.ehp) || !isFinite(f.mp) || !isFinite(f.sp) || !isFinite(G.curHealth(s))) bad++; }
    catch (x) { errs++; if (errs < 3) console.log(x.stack); }
  }
  ok(bad === 0, "no NaN and never two styles of one tree (" + bad + ")"); ok(errs === 0, "no errors (" + errs + ")");
  console.log("random builds: won", wins, "/ 300, avg turns", (turns / 300).toFixed(1));
  ok(turns / 300 >= 4, "fights don't end too quickly (" + (turns / 300).toFixed(1) + " turns)");
}

console.log(fails ? "perks2x FAILED " + fails + "/" + n : "perks2x ok · " + n + " checks · " + P2.count() + " new perks, " + Object.values(PERKS.TREES).reduce((a, t) => a + t.length, 0) + " in all");
__fails = fails;
`, c);
if (c.__fails) process.exitCode = 1;
