// Combat mod (combatmod.js): dodge roll (works, costs AP + stamina, chance by armour and skill, party mates), smarter foes
// (new kit moves planned ahead so intents stay true, targeting the hurt, pack focus, fleeing), injuries (apply, show,
// heal by bed / camp / potion / spell / healer), the 5 new perks with real effects, Polish for the new lines, and a quick
// balance sim (mod on vs off: fights don't end much faster, no one-shots on strong foes).
//   W=/path/to/game/ node test_combat_mod.js      (N=10 fights per row by default)
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, process };
c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: c.__lang }), setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (er) { if (!/^(store|ui)\.js$/.test(f)) console.log("skipped " + f + ": " + er.message); } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
const { G, TB, CMOD, REACT, FOEKIT, FOEINTENT, FIGHTREAD, PFX, PERKS, D, SURV, TOWNS, FOL2 } = c;
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const N = +(process.env.N || 10);
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const foeOf = (base, L, extra = {}) => { const e = G.scaleEnemy({ ...base, tags: [...base.tags], level: L, danger: base.danger || "high", gold: [0, 0], text: "", ...extra }, L); if (extra.boss) { e.health = Math.round(e.health * 0.8); e.hp = e.health; e.damage = Math.round(e.damage * 8) / 10; } return e; };
const hire = (s, id) => { s.follower = { id, hp: 1, ts: G.now() }; FOL2.st(s, id); s.follower.hp = FOL2.maxHp(s, id); };
const fightOf = (build, L, e, fol) => { const s = c.make(build, L); s.health = G.maxHealth(s); s.healthTs = G.now(); if (fol) hire(s, fol); const f = new G.Fight(s, e); if (!fol) f.allies = []; return f; };
const CHIEF = { name: "Bandit chief", health: 170, damage: 22, tags: ["humanoid", "elite"] };
const BANDIT = { name: "Bandit outlaw", health: 60, damage: 10, tags: ["humanoid"], danger: "normal" };
const WOLF = { name: "Wolf", health: 50, damage: 9, tags: ["beast", "animal"], danger: "normal" };
const MAGE = { name: "Bandit mage", health: 70, damage: 12, tags: ["humanoid", "mage"], arch: "mage", danger: "normal" };
const TROLL = { name: "Frost troll", health: 200, damage: 24, tags: ["beast", "elite"] };
const sessOf = (f) => { const s = new TB.Session(f, { trySneak: false }); s.round = 1; f.turn = 1; s.order = [{ id: "me", name: "me", init: 99 }, { id: "foe", name: "foe", init: 1 }]; s.idx = 0; s.cur = s.order[0]; s.beginTurn(); return s; };

// ---- 1. the module is in and wired
{
  ok(CMOD && REACT.owns("rx:dodge") && FOEKIT.MOVES.circle && FOEKIT.WIND.flank && FIGHTREAD.INTENT.flank && FOEINTENT.WHY.pack, "combatmod.js loaded and wired into reactions, foekit, fightread, foeintent");
  for (const id of ["cm_tuck_roll", "cm_counter_roll", "cm_ready_feet", "cm_thick_skinned", "cm_field_dressing"]) ok(PERKS.BY_ID[id] && PFX.FX[id], "perk " + id + " registered with effects");
  ok(PERKS.BY_ID.evasion && PERKS.BY_ID.roll, "old perk ids kept");
}

// ---- 2. dodge roll: costs 1 AP + stamina, chance by armour and skill, avoids the blow
{
  const f = fightOf("warrior", 20, foeOf(CHIEF, 20)), s = sessOf(f); f.sp = 200;
  const sp0 = f.sp, ap0 = s.myActs, cst = TB.cost(f, "rx:dodge", s);
  ok(cst.acts === 1 && cst.sp > 0, `dodge costs 1 AP and stamina (${cst.sp})`);
  const r = s.act("rx:dodge");
  ok(r && !r.err && s.myActs === ap0 + 1 && f.sp < sp0, "dodge spends its AP and stamina");
  ok(f.cmDodge > 0 && /roll clear/.test(s.ev[s.ev.length - 1].text), "dodge readies a roll, said in the log");
  ok(!s.canAfford("rx:dodge"), "only one roll at a time");
  // heavy vs light vs none
  const heavy = fightOf("warrior", 30, foeOf(CHIEF, 30)), light = fightOf("archer", 30, foeOf(CHIEF, 30)), robe = fightOf("mage", 30, foeOf(CHIEF, 30));
  const ch = [heavy, light, robe].map((x) => CMOD.chance(x));
  ok(ch[0] < ch[1] && ch.every((x) => x >= 0.1 && x <= 0.7), `heavy armour rolls worse than light (${ch.map((x) => x.toFixed(2)).join(" / ")})`);
  light.s.skills.Acrobatics.lvl = 100; ok(CMOD.chance(light) > ch[1], "Acrobatics helps");
  // the roll avoids blows: many tries
  let got = 0, tries = 300, dmgd = 0;
  for (let i = 0; i < tries; i++) {
    const g = fightOf("archer", 20, foeOf(CHIEF, 20)); g.cmDodge = 0.5; g.cmDodgeN = 1; g.hp = 1e5;
    const h0 = g.hp, t = g.enemyTurn(); if (/you dodge \(dodge roll\)/.test(t)) { got++; if (g.hp !== h0) dmgd++; }
    ok(!(g.cmDodge > 0) || /miss/.test(t), "a roll is used up by the blow");
  }
  ok(got > tries * 0.3 && got < tries * 0.6 && dmgd === 0, `a 50% roll dodges about half the blows that would land, for no damage (${got}/${tries})`);
  // stays until your next turn, then drops
  const f2 = fightOf("archer", 20, foeOf(CHIEF, 20)), s2 = sessOf(f2); f2.sp = 200; s2.act("rx:dodge"); s2.beginTurn(); ok(!(f2.cmDodge > 0), "the roll ends when your turn comes back");
  // party mates: their phone says they rolled
  const al = { name: "Alfa", coop: true, hp: 300, maxHp: 300, red: 0, player: true, pid: "a1" };
  CMOD.fromMate(al, { dodge: 0.99 }); ok(al.cmDodge === 0.7, "a mate's roll is capped on the leader's phone");
  const fm = fightOf("warrior", 20, foeOf(CHIEF, 20)); fm.allies = [al]; let mates = 0;
  for (let i = 0; i < 200; i++) { al.cmDodge = 0.7; al.hp = 300; const t = c.COOP.hitAlly(fm, al); if (/rolls clear/.test(t)) mates++; }
  ok(mates > 80 && mates < 160, `a party mate's roll works on the leader's phone, everyone's log says so (${mates}/200)`);
  // Auto rolls before a big blow aimed at you
  const f3 = fightOf("warrior", 20, foeOf(CHIEF, 20)), s3 = sessOf(f3); f3.sp = 300; f3.kit.windup = "smash"; s3.myActs = 1;
  ok(REACT.ai(s3, "attack") === "rx:dodge", "the Smart AI rolls before a big blow");
  f3.kit.windup = "run"; ok(REACT.ai(s3, "attack") === "power_attack", "…and hits a foe hard that's about to run");
}

// ---- 3. smarter foes: kits, plans and intents agree
{
  const kit = (base, L = 15) => { const f = fightOf("warrior", L, foeOf(base, L)); sessOf(f); return f.kit.ids; };
  ok(kit(WOLF).includes("circle"), "wolves circle (pack)");
  ok(kit(BANDIT).includes("circle") && kit(BANDIT).includes("bandage"), "bandits circle and bandage");
  ok(kit(MAGE).includes("step_back"), "mages step back");
  ok(!kit(CHIEF).includes("flee"), "elites never run");
  // circle → flank on the plan, and the intents show it
  const f = fightOf("warrior", 15, foeOf(WOLF, 15)), s = sessOf(f);
  f.kit.ids = ["circle"]; f.kit.cd = {}; f.kit.used = {};
  let pl = null; for (let i = 0; i < 40 && !(pl && pl[0].id === "circle"); i++) pl = FOEKIT.plan(f, 2);
  ok(pl[0].id === "circle" && pl[1].id === "land" && pl[1].wind === "flank", "a planned Circle is followed by its Flank attack");
  const its = FIGHTREAD.intents(s, 2);
  ok(its[0].tele && its[1].big && its[1].label === "Flank attack" && its[1].hi > 0, "the intent chips show Circle, then a big Flank attack");
  // fleeing: only one-on-one, low, ordinary foes; the plan says so; it ends the fight
  const g = fightOf("warrior", 15, foeOf(BANDIT, 15)), sg = sessOf(g);
  { const fk = { f: { e: { name: "x" } }, field: null, waves: 1, players: 0 }; CMOD.setup(fk); ok(fk.f.cmSolo, "a one-on-one fight: a foe may run"); const fg = { f: { e: { name: "x" } }, field: {}, waves: 1, players: 0 }; CMOD.setup(fg); ok(!fg.f.cmSolo, "never from a group on the field"); }
  g.cmSolo = true;   // (foegroups.js sometimes brings 2-3 of them: this test wants one)
  g.kit.ids = ["flee"]; g.kit.cd = {}; g.kit.used = {}; g.ehp = g.ehp0 * 0.1;
  ok(CMOD.canFlee(g), "a nearly beaten bandit may run");
  let fp = null; for (let i = 0; i < 40 && !(fp && fp[0].id === "flee"); i++) fp = FOEKIT.plan(g, 2);
  ok(fp[0].id === "flee" && fp[1].wind === "run", "the plan shows it looking for a way out, then running");
  ok(FIGHTREAD.intents(sg, 2).some((x) => x.label === "Runs away"), "the intent says it will run");
  FOEKIT.turn(g, () => g.enemyTurn()); const t2 = FOEKIT.turn(g, () => g.enemyTurn());
  ok(g.endWon && /runs off/.test(t2), "unless you hit it, it gets away and the fight ends");
  const bs = fightOf("warrior", 15, foeOf(BANDIT, 15, { boss: true })); sessOf(bs); bs.kit.ids.push("flee"); bs.ehp = 1; ok(!CMOD.canFlee(bs), "bosses never run");
  // targeting: the most hurt, pack focus, Story keeps plain targets
  const h = fightOf("warrior", 20, foeOf(WOLF, 20), "lydia"), sh = sessOf(h);
  const ly = h.allies[0]; ly.hp0 = ly.hp0 || ly.hp; ly.hp = ly.hp0 * 0.2;
  let at = 0, why = 0; const r1 = rng(99); for (let i = 0; i < 400; i++) { const al = FOEINTENT.roll(h, r1); if (al === ly) at++; if (h._cmWhy === "focus") why++; h._cmWhy = null; }
  CMOD.off = true; let at0 = 0; const r2 = rng(99); for (let i = 0; i < 400; i++) if (FOEINTENT.roll(h, r2) === ly) at0++; CMOD.off = false;
  ok(at > at0 + 20 && why > 50, `foes go for the hurt follower more (${at0} → ${at} of 400, ${why} said why)`);
  ly.hp = ly.hp0;
  let pk = 0; for (let i = 0; i < 200; i++) { const ts = FOEINTENT.plan(sh, Math.random, 3); if (ts.some((t) => t.why === "pack")) pk++; }
  ok(pk > 20, `a pack piles on one target, and the chip says why (${pk}/200)`);
  ok(/pack piles on/.test(FOEINTENT.WHY.pack({ n: "Lydia" })), "the reason reads plainly");
}

// ---- 4. injuries: apply, show, heal
{
  CMOD.force = true;
  const s = c.make("warrior", 20);
  ok(CMOD.give(s, "cracked_ribs") && CMOD.list(s).length === 1, "an injury sticks to the hero");
  const f = new G.Fight(s, foeOf(CHIEF, 20)); f.allies = [];
  ok(Math.abs(PFX.inMult(f, {}) - 1.08) < 1e-9 || PFX.inMult(f, {}) > 1.07, "cracked ribs: blows hurt more (" + PFX.inMult(f, {}).toFixed(3) + ")");
  { const o0 = PFX.out(f, {}); ok(CMOD.give(s, "sprained_wrist") && Math.abs(PFX.out(f, {}) - (o0 - 0.1)) < 1e-9, "sprained wrist: your blows do 10% less"); }
  ok(/Cracked ribs/.test(CMOD.heroHTML(s)) && /Injuries/.test(SURV.infoHTML(s)) && /cmheal/.test(SURV.infoHTML(s)) === CMOD.inTown(s), "shown on the hero page and the survival sheet");
  CMOD.give(s, "deep_cut"); ok(!CMOD.give(s, "concussion") && CMOD.list(s).length === 3, "three at most");
  // a potion treats the deep cut only
  const drunk = CMOD.treat(s, "minor"); ok(drunk[0] === "Deep cut" && CMOD.list(s).length === 2, "a healing potion treats a deep cut");
  ok(CMOD.treat(s, "minor").length === 0, "…but not cracked ribs");
  // a bed heals all
  s.rested = G.now() + 999; ok(CMOD.list(s).length === 0, "a night in a bed heals them all");
  // the healer
  CMOD.give(s, "concussion"); s.location = "Whiterun"; s.trip = null; s.dungeon = null; s.gold = 1000;
  const g0 = s.gold, m = CMOD.healer(s); ok(CMOD.list(s).length === 0 && s.gold < g0 && /healer/i.test(m), "a healer in town fixes them for gold: " + m);
  CMOD.give(s, "concussion"); ok(/healer/i.test(SURV.act(s, "cmheal")) && !CMOD.list(s).length, "the healer button goes through the survival sheet");
  // a strong healing spell treats any; Field Dressing makes any healing spell do it
  CMOD.give(s, "cracked_ribs"); ok(CMOD.treat(s, "one")[0] === "Cracked ribs", "a strong heal treats cracked ribs");
  // in a fight: a big hit or dropping low can injure; never trash, never more than one a fight
  let inj = 0;
  for (let i = 0; i < 200; i++) {
    const q = c.make("warrior", 20), fq = new G.Fight(q, foeOf(CHIEF, 20)); fq.allies = []; const sq = sessOf(fq);
    const mh = G.maxHealth(q); fq.hp = 0.2 * mh; const t = CMOD.afterFoe(sq, 0.6 * mh, "Bandit chief hits 40 (critical)");
    if (/Injured/.test(t)) { inj++; ok(CMOD.list(q).length === 1 && fq.cmInjGot, "the injury is saved"); ok(CMOD.afterFoe(sq, 0.6 * mh, "x (critical)") === "", "one injury a fight"); }
  }
  ok(inj > 40 && inj < 140, `a crit that knocks you low injures about half the time (${inj}/200)`);
  { const q = c.make("warrior", 20); q.perks = { ...(q.perks || {}), juggernaut: 1, cm_thick_skinned: 1 }; let k = 0;
    for (let i = 0; i < 200; i++) { q.cmInj = []; const fq = new G.Fight(q, foeOf(CHIEF, 20)); fq.allies = []; const sq = sessOf(fq); const mh = G.maxHealth(q); fq.hp = 0.2 * mh; if (/Injured/.test(CMOD.afterFoe(sq, 0.6 * mh, "x (critical)"))) k++; }
    ok(k < inj * 0.75, `Thick-Skinned: fewer injuries (${inj} → ${k})`); }
  { const q = c.make("warrior", 20), fq = new G.Fight(q, foeOf({ ...BANDIT, danger: "low" }, 20)); fq.allies = []; const sq = sessOf(fq); sq.trash = true; const mh = G.maxHealth(q); fq.hp = 0.1 * mh; let k = 0; for (let i = 0; i < 50; i++) if (/Injured/.test(CMOD.afterFoe(sq, mh, "x (critical)"))) k++; ok(k === 0, "skeevers and mudcrabs don't injure"); }
  // camp sleep: one injury (all with tent + fire)
  const s2 = c.make("warrior", 20); CMOD.give(s2, "cracked_ribs"); CMOD.give(s2, "deep_cut");
  ok(/treated/.test(CMOD.campSleep(s2, false)) && CMOD.list(s2).length === 1, "a rough camp sleep treats one"); CMOD.campSleep(s2, true); ok(!CMOD.list(s2).length, "a tent and a fire treat all");
  // Field Dressing
  const s3 = c.make("mage", 20); s3.perks.novice_restoration = 1; s3.perks.cm_field_dressing = 1; CMOD.give(s3, "cracked_ribs");
  const f3 = new G.Fight(s3, foeOf(CHIEF, 20)); f3.allies = []; const ss = sessOf(f3);
  const heal = (s3.spells || []).find((id) => D.SPELLS[id] && D.SPELLS[id].kind === "heal") || "healing";
  ok(/treated/.test(CMOD.afterMove(ss, "spell:" + heal, f3.hp)) && !CMOD.list(s3).length, "Field Dressing: any healing spell treats cracked ribs");
  // Ready Feet: a free roll at a big blow
  const s4 = c.make("archer", 20); s4.perks.agile_defender = 1; s4.perks.cm_ready_feet = 1;
  const f4 = new G.Fight(s4, foeOf(CHIEF, 20)); f4.allies = []; sessOf(f4); f4.kit.windup = "smash"; f4.tgtNow = null; f4.hp = 1e5;
  const t4 = FOEKIT.turn(f4, () => f4.enemyTurn()); ok(f4.cmReflexUsed && !(f4.cmDodge > 0), "Ready Feet rolls once at a big blow: " + t4.slice(0, 80));
  CMOD.force = false;
}

// ---- 5. Polish: the new lines translate, no Fallout
{
  c.__lang = "pl";
  const I = c.I18N, pl = (x) => I.tr(x);
  const lines = ["Bandit outlaw attacks, but you dodge (dodge roll)", "Wolf circles round you, looking for an opening. Dodge, guard or hit it hard!", "Wolf darts in from the side: Wolf hits 22",
    "Bandit mage steps back out of reach (your next blow may miss)", "Bandit outlaw binds a wound: +12", "Bandit outlaw breaks away and runs off! It got away.",
    "Bandit outlaw backs away, looking for a way out. Hit it hard or it runs!", "Bandit archer ducks behind cover (your next blow may miss)"];
  for (const l of lines) { const r = pl(l); ok(r && r !== l && !/\b(you|the|blow|hits)\b/.test(r), "PL: " + l + " → " + r); }
  for (const k of Object.values(CMOD.KINDS)) { ok(pl(k.name) && pl(k.name) !== k.name, "PL name " + k.name); ok(pl(k.what) && pl(k.what) !== k.what, "PL effect " + k.name); }
  for (const id of CMOD.ADDED) { const p = PERKS.BY_ID[id]; ok(pl(p.name) !== p.name, "PL perk name " + p.name); ok(c.PERKDESC_PL[p.desc.replace(/\s*\[[^\]]*\]\s*$/, "")], "PL perk desc " + p.name); }
  for (const v of Object.values(CMOD.INTENT)) { ok(pl(v.label) !== v.label, "PL intent " + v.label); if (v.note) ok(pl(v.note) !== v.note, "PL note " + v.note); }
  const sv = c.make("warrior", 20); CMOD.give(sv, "deep_cut"); const hh = CMOD.heroHTML(sv); ok(/Rany/.test(hh) && /Głębokie/.test(hh), "the hero page panel in Polish");
  c.__lang = "en";
  ok(!/fallout/i.test(fs.readFileSync(W + "combatmod.js", "utf8") + fs.readFileSync(W + "i18n_combatmod.js", "utf8")), "no Fallout");
}

// ---- 6. balance: mod on vs off (same dice). Fights don't end much faster, no blow takes half a strong foe, no one-shots on you
{
  const ROWS = [["warrior", 30, CHIEF, false], ["twohand", 25, TROLL, false], ["mage", 20, MAGE, false], ["archer", 20, WOLF, "faendal"], ["warrior", 25, CHIEF, "lydia", true], ["spellsword", 15, BANDIT, false]];
  console.log("build      L  foe           fol      boss | off: win rnds | on: win rnds  dodges  biggest blow on you");
  const rnd0 = Math.random;
  for (const [ri, [build, L, base, fol, boss]] of ROWS.entries()) {
    const res = {};
    for (const off of [true, false]) {
      CMOD.off = off; let w = 0, r = 0, dg = 0, bigMe = 0;
      for (let i = 0; i < N; i++) {
        Math.random = rng(7000 * (ri + 1) + i);
        const f = fightOf(build, L, foeOf(base, L, boss ? { boss: true } : {}), fol);
        const s = TB.simulate(f, { trySneak: false });
        if (f.hp > 0) w++; r += s.round;   // won: not beaten (a foe that ran off counts: you lived)
        dg += f.cmDodges || 0;
        const mh = G.maxHealth(f.s); for (const e of s.ev) if (e.kind === "foe" && e.dmg > 0 && e.hp + e.dmg > 0.42 * mh) bigMe = Math.max(bigMe, e.dmg / mh);   // a blow on a hero above 40% (below that the cap lets it finish you)
      }
      Math.random = rnd0;
      res[off ? "off" : "on"] = { w: w / N, r: r / N, dg: dg / N, bigMe };
    }
    CMOD.off = false;
    console.log(`${build.padEnd(10)} ${String(L).padStart(2)} ${base.name.padEnd(13)} ${String(fol || "-").padEnd(8)} ${boss ? "boss" : "    "} |      ${(res.off.w * 100).toFixed(0).padStart(3)}% ${res.off.r.toFixed(1).padStart(4)} |     ${(res.on.w * 100).toFixed(0).padStart(3)}% ${res.on.r.toFixed(1).padStart(4)}  ${res.on.dg.toFixed(1).padStart(5)}   ${(res.on.bigMe * 100).toFixed(0)}%`);
    ok(res.on.r >= res.off.r * 0.85 - 0.5, `${build} L${L} ${base.name}: the mod doesn't end fights faster (${res.off.r.toFixed(1)} → ${res.on.r.toFixed(1)} rounds)`);
    ok(res.on.bigMe <= Math.max(0.41, res.off.bigMe + 0.02), `${build} L${L} ${base.name}: no blow takes more than 40% of your health (${(res.off.bigMe * 100).toFixed(0)}% → ${(res.on.bigMe * 100).toFixed(0)}%)`);
    ok(res.on.w >= res.off.w - 0.35, `${build} L${L} ${base.name}: still winnable (${(res.off.w * 100).toFixed(0)}% → ${(res.on.w * 100).toFixed(0)}%)`);
  }
}

console.log(fails ? `${fails} of ${n} checks FAILED` : `ALL OK (${n} checks)`);
process.exit(fails ? 1 : 0);
