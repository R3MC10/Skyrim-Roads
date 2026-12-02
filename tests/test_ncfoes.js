// New campaign (hidden): Hollowborn foes, Hollow-touched variants, Hush/Erase, the boss-phase framework (nc_hollow.js,
// nc_hush.js, nc_bossphases.js). Checks the data, every move, the statuses, the switch, the loot, the bosses' phases
// and a balance sim (no one-shots, fights not too quick, winnable). node test_ncfoes.js [--quick]
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = vm.createContext({ process: { env: process.env }, console, Math: require("./seedmath")(+(process.env.SEED || 20261202)), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RUNS: 10, NC2_FORCE: true });
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
const FILES = JSON.parse(TBT.match(/for \(const f of (\[[^\]]+\])\)/)[1]).filter((f) => f !== "tbfight.js" && f !== "foeintent.js")
  .concat(["campaign2.js", "arttodo.js", "dragons.js", "priests.js", "daedric.js", "foekit.js", "fightread.js", "foeintent.js", "initiative.js", "tbfight.js", "bossfight.js", "nc_gatedata.js", "nc_hush.js", "nc_hollow.js", "nc_bossphases.js"]);
for (const f of [...new Set(FILES)]) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const { G, TB, D, BOSSFIGHT, FOEKIT, FIGHTREAD, NCHOLLOW: H, NCHUSH, NCBOSS, DUNGEONS } = c;
const quick = process.argv.includes("--quick");
const fightOf = (build, L, e) => { const s = c.make(build, L); s.health = G.maxHealth(s); s.healthTs = G.now(); const f = new G.Fight(s, e); f.allies = []; return f; };
const bad = (t) => /NaN|undefined|\[object/.test(String(t));

// ---- the switch: nothing shows with the campaign off
{
  const src = fs.readFileSync(W + "nc_hollow.js", "utf8");
  ok(/function maybeTouch\(s, e, hold[^)]*\) \{\s*if \(!e \|\| !on\(s\)/.test(src), "road variants ask the campaign switch first");
  ok(/function install\(force\) \{\s*if \(installed \|\| !\(force \|\| on\(\)\)\)/.test(src), "items and recipes only with the switch on");
  c.GATES = { corruption: () => 5, princeNear: () => "nhal" };
  c.NC2_FORCE = false;
  const e = G.scaleEnemy({ ...D.ENCOUNTERS.find((x) => x.name === "Bandit outlaw") }, 20);
  let changed = 0; for (let i = 0; i < 200; i++) if (H.maybeTouch({ level: 20 }, e, "The Rift") !== e) changed++;
  ok(changed === 0, "with the campaign off, no Hollow-touched foes on the road");
  c.NC2_FORCE = true;
  let t = 0; for (let i = 0; i < 2000; i++) if (H.maybeTouch({ level: 20 }, e, "The Rift").nc) t++;
  ok(t > 2000 * 0.3 && t < 2000 * 0.5, "with it on and a gate open nearby, about 40% are touched: " + t);
  c.GATES = { corruption: () => 0 };
  t = 0; for (let i = 0; i < 300; i++) if (H.maybeTouch({ level: 20 }, e, "The Rift").nc) t++;
  ok(t === 0, "no open gate nearby: none");
  delete c.GATES;
  ok(H.installed && D.ITEMS.mat_hollow_ash && D.ITEMS.soulgem_hollow?.slot === "soulgem", "the Hollow materials and soul gem exist with the switch on");
}

// ---- Hollowborn: 6 princes × (soldier, beast, trickster, siege horror)
{
  const ids = Object.keys(H.CREATURES);
  ok(ids.length === 24, "24 Hollowborn");
  for (const pr of Object.keys(H.PRINCES)) {
    const kinds = H.byPrince(pr).map((k) => H.CREATURES[k].kind).sort().join(",");
    ok(kinds === "beast,siege,soldier,trickster", pr + " has a soldier, a beast, a trickster and a siege horror: " + kinds);
    ok(H.heraldOf(pr, 25)?.boss && BOSSFIGHT.PROF["ncb_herald_" + pr], pr + " has a gate herald with its own phases");
  }
  for (const id of ids) {
    const C = H.CREATURES[id];
    for (const k of C.ncKit) ok(FOEKIT.MOVES[k] && (FIGHTREAD.INTENT[k] || FOEKIT.MOVES[k].buff === undefined), `${id}: move ${k} exists with an intent chip`);
    for (const L of [10, 25, 40]) {
      const e = H.make(id, L);
      ok(e && e.health > 0 && e.damage > 0 && e.nc === C.prince && !bad(JSON.stringify(e)), `${id} at ${L}`);
      if (C.kind === "siege") ok(e.boss && BOSSFIGHT.PROF[e.bossProf]?.custom, `${id} is a boss with its own phases`);
    }
    const f = fightOf("warrior", 20, H.make(id, 20)); FOEKIT.setup(f);
    for (const k of C.ncKit) ok(f.kit.ids.includes(k), `${id} carries ${k} in a fight`);
  }
  for (const k of Object.keys(H.INTENTS)) ok(FIGHTREAD.INTENT[k], "intent chip for " + k);
}

// ---- every Hollow move runs and reads fine
{
  const moves = [...new Set([...Object.keys(H.MOVES), ...Object.keys(NCHUSH.MOVES)])];
  for (const id of moves) {
    for (const build of ["warrior", "mage"]) {
      const e = H.make("blank", 25), f = fightOf(build, 25, e); const sess = new TB.Session(f, { trySneak: false });
      f.ward = 20; f.ncLastDealt = 30; f.ehp = Math.round(sess.ehpMax * 0.6);
      const hp0 = f.hp, ehp0 = f.ehp;
      let t = ""; try { t = FOEKIT.MOVES[id].run(f, () => f.enemyTurn(), e.name); } catch (x) { t = "THREW " + x.message; }
      ok(t && !bad(t) && !/THREW/.test(t), `${id} (${build}): ${t}`);
      ok(f.hp > 0 && f.hp <= hp0 + 0.01 && Number.isFinite(f.hp) && Number.isFinite(f.ehp) && f.ehp >= ehp0 - 0.01, `${id}: health stays sane`);
    }
  }
  // Stillness: shown a turn ahead, lands as a double blow
  const f = fightOf("warrior", 25, H.make("stillwraith", 25)); FOEKIT.setup(f);
  f.kit.ids = ["still"]; const pl = FOEKIT.plan(f, 2, () => 0);
  ok(pl[0]?.id === "still" && pl[1]?.id === "land" && pl[1].wind === "stilled", "Stillness is planned with its double blow after it: " + JSON.stringify(pl));
}

// ---- Hush and Erase
{
  const e = H.make("hush_hound", 25), f = fightOf("mage", 25, e), sess = new TB.Session(f, { trySneak: false });
  const sp = "spell:" + (f.s.spells || [])[0];
  sess.beginTurn && sess.beginTurn();
  ok(!sess.why(sp) || /AP|magicka/.test(sess.why(sp)), "a spell is fine before the Hush");
  NCHUSH.hush(f, 2);
  ok(/Hushed/.test(sess.why(sp)) && !/Hushed/.test(sess.why("attack")), "Hushed: no spells, the plain attack still works");
  ok(FOEKIT.chips(f).some((x) => x[0] === "nchush"), "a Hushed chip on the frame");
  NCHUSH.tick(sess); ok(f.ncHush === 1, "the Hush counts down each round");
  const back = NCHUSH.tick(sess); ok(f.ncHush === 0 && back.some((t) => /voice comes back/.test(t)), "and lifts: " + back.join(" | "));
  // Erase takes what you leaned on most
  f.ncUse = { [sp]: 4, attack: 9, "potion:health": 1 };
  const t = NCHUSH.erase(f, sess, 2);
  ok(f.ncErased?.a === sp && /erases/.test(t) && !bad(t), "Erase takes the move you used most (never the plain attack): " + t);
  ok(/Erased/.test(sess.why(sp)), "an erased move can't be used");
  NCHUSH.tick(sess); NCHUSH.tick(sess); ok(!f.ncErased && !sess.why(sp).includes("Erased"), "it comes back after 2 rounds");
  f.ward = 30; const t2 = NCHUSH.erase(f, sess, 2); ok(f.ward === 0 && /ward/.test(t2) && !f.ncErased, "with a ward up, Erase wipes the ward instead: " + t2);
  // the Veil: intents become blank shapes
  const g = fightOf("warrior", 25, H.make("eraser", 25)), s2 = new TB.Session(g, { trySneak: false }); s2.begin();
  NCHUSH.veil(g, 2); const its = FIGHTREAD.intents(s2);
  ok(its.length && its.filter((x) => !x.skip).every((x) => x.unknown && x.label === "???"), "Veiled: every move shows as a blank shape");
  ok(TB.FOE_KEYS.includes("ncHush") && TB.FOE_KEYS.includes("ncErased") && TB.FOE_KEYS.includes("ncVeil"), "Hush, Erase and Veil are shared in party fights");
}

// ---- Hollow-touched variants of every family
{
  const pool = [...D.ENCOUNTERS, ...Object.values(DUNGEONS.ENEMY).filter(Boolean)];
  let touched = 0;
  for (const base of pool) {
    const e = G.scaleEnemy({ ...base, tags: [...(base.tags || [])] }, 20), x = H.touch(e);
    if (base.kind === "event") { ok(x === e, "events aren't touched"); continue; }
    touched++;
    ok(x.nc && x.name !== e.name && x.health > e.health && x.damage >= e.damage && x.tags.includes("hollow") && x.ncKit.includes(H.PRINCES[x.nc].move), `${e.name} → ${x.name}`);
  }
  ok(touched > 40, "variants for every family on the roads and in dungeons: " + touched);
  const fams = new Set(pool.map((p) => H.familyOf(p).fam));
  for (const fam of ["undead", "falmer", "dwemer", "troll", "giant", "forsworn", "vampire", "bandit", "beast"]) ok(fams.has(fam), "family covered on the roads/in dungeons: " + fam);
  for (const [nm, fam] of [["Spriggan", "spriggan"], ["Werewolf", "werewolf"], ["Hagraven", "forsworn"], ["Necromancer", "mage"], ["Chaurus", "falmer"]]) ok(H.familyOf({ name: nm }).fam === fam, nm + " → " + fam);
  const boss = { name: "Chief", boss: true, tags: [] }; ok(H.touch(boss) === boss, "bosses aren't touched");
  const pl = { name: "Ann", player: true }; ok(H.touch(pl) === pl, "players aren't touched");
  ok(H.touch(H.touch({ name: "Wolf", tags: ["beast"], health: 30, damage: 5 }), "nhal").nc === "ithrael", "a touched foe isn't touched twice");
}

// ---- loot: Hollow materials, a soul gem from a siege horror
{
  const s = c.make("warrior", 25); s.inv = s.inv || [];
  const got = [];
  const give = (ss, id, q = 1) => got.push([id, q]);
  H.loot(s, H.make("gnawhound", 25), give, () => 0);
  ok(got.some(([id]) => id === "mat_hollow_ash") && got.some(([id]) => id === H.PRINCES.ourgrim.mat), "a Hollowborn drops ash and its prince's material: " + JSON.stringify(got));
  got.length = 0; H.loot(s, H.make("glacier_that_walks", 30), give, () => 0.99);
  ok(got.some(([id]) => id === "soulgem_hollow") && got.some(([id]) => id === H.PRINCES.ithrael.mat), "a siege horror always drops a Hollow soul gem: " + JSON.stringify(got));
  got.length = 0; H.loot(s, { name: "Wolf" }, give); ok(!got.length, "plain foes drop nothing extra");
  const SM = vm.runInContext("typeof SMITH !== 'undefined' ? SMITH : null", c);
  if (SM) ok(SM.RECIPES.hollowsteel_sword && SM.REFINE.some((r) => r[0] === "mat_hollowsteel") && SM.GROUPS.some((g) => g[0] === "hollow"), "Hollowsteel at the forge and the smelter");
  ok(/magBoost/.test(fs.readFileSync(W + "enchanting.js", "utf8")), "the Hollow soul gem makes stronger enchantments");
}

// ---- the gates' own Hollowborn (nc_gatedata.js) get their prince's moves and boss phases
{
  const GD = vm.runInContext("GATEDATA", c);
  ok(H.PRINCES.vaskareth.mat === GD.KINDS.vaskareth.mat && !D.ITEMS.mat_mask_lacquer, "one shard per prince, shared with the gates");
  let n2 = 0;
  for (const [key, cr] of Object.entries(GD.CREATURES)) {
    const e = { ...cr, tags: [...cr.tags], boss: /_boss\d$/.test(key) };
    H.adopt(e);
    ok(e.nc && e.ncKit.length && e.ncKit.every((k) => FOEKIT.MOVES[k]), `${cr.name} fights with its prince's moves: ${e.ncKit}`);
    if (e.boss) ok(BOSSFIGHT.PROF[e.bossProf]?.custom, `${cr.name} gets Hollow boss phases: ${e.bossProf}`);
    n2++;
  }
  ok(n2 >= 40, "every gate creature adopted: " + n2);
  const road = { name: "Masked bandit outlaw", tags: ["humanoid", "demontouched"], health: 80, damage: 12 }; H.adopt(road);
  ok(road.nc === "vaskareth" && road.ncKit.includes("mimic"), "a demon-touched road foe fights like its prince: " + road.ncKit);
  const plain = { name: "Bandit outlaw", tags: ["humanoid"] }; H.adopt(plain); ok(!plain.nc && !plain.ncKit, "plain foes are left alone");
  // through a real fight: the herald's phases come from FOEKIT.setup → adopt → BOSSFIGHT.setup
  const he = G.scaleEnemy({ ...GD.CREATURES.nhal_boss0, tags: [...GD.CREATURES.nhal_boss0.tags] }, 25); he.boss = true;
  const hf = fightOf("warrior", 25, he), hs = new TB.Session(hf, { trySneak: false });
  ok(hf.bf?.prof === "ncb_herald_nhal" && hf.kit.ids.includes("erase"), "a gate herald in a fight: Hollow phases and moves (" + hf.bf?.prof + ", " + hf.kit.ids + ")");
  const ss = TB.simulate(hf, { trySneak: false }); ok(ss.round >= 4 && !ss.ev.some((x) => bad(x.text)), "and the fight plays out: " + ss.round + " rounds");
}

// ---- boss phases: custom profiles, Nhal's four phases
{
  for (const id of Object.keys(BOSSFIGHT.PROF).filter((k) => /^ncb_/.test(k))) {
    const P = BOSSFIGHT.PROF[id];
    ok(P.custom && P.ph.length === P.th.length + 1 && P.tele.length >= P.ph.length, id + ": phases and big attacks line up");
  }
  const e = H.make("blank", 40, {}); e.boss = true; e.bossProf = "ncb_nhal"; e.name = "Nhal"; e.qboss = true; e.health = Math.round(e.health * 3);
  const f = fightOf("warrior", 40, e), s = new TB.Session(f, { trySneak: false }), b = f.bf;
  ok(b && b.prof === "ncb_nhal" && b.th.length === 3, "Nhal: four phases");
  ok(f.ncVeil > 0 && b.rfx.includes("veilPulse"), "phase 1, The Hush: veiled from the start");
  const nr = () => { s.round++; };
  f.ehp = s.ehpMax * 0.74; s.over; ok(b.phase === 1 && b.rfx.includes("erasePulse") && !b.rfx.includes("veilPulse"), "phase 2, Unwriting: it erases an action every round");
  nr(); f.ehp = s.ehpMax * 0.49; s.over; ok(b.phase === 2 && b.mirror && b.rage >= 1, "phase 3, the Mirror Page: it hits as hard as you");
  nr(); f.s.nc2 = { remembered: 10 }; f.ehp = s.ehpMax * 0.24; s.over; ok(b.phase === 3 && b.vuln > 0.4 && b.rfx.includes("hearth"), "phase 4, Hearthlight: what the north remembered makes it weaker: " + b.vuln);
  const before = f.ehp, t = BOSSFIGHT.answer(s, "attack", before + 100); ok(f.ehp < before && /remembered/.test(t), "your blows hit harder in Hearthlight: " + t);
  ok(s.ev.filter((x) => x.phase).every((x) => !bad(x.text)) && s.ev.some((x) => x.ncScene === "nc_nhal_mirror"), "phase banners read fine and ask for their scenes");
  // a party of 4+ gets one more mechanic per phase
  const g = fightOf("warrior", 30, H.make("swollen_feast", 30)), s4 = new TB.Session(g, { trySneak: false });
  g.bf.big = true; g.ehp = s4.ehpMax * 0.74; s4.over;
  ok(g.bf.rfx.includes("enrageTimer") && g.bf.add, "4+ players: the feast also gets angrier over time");
}

// ---- balance: Hollowborn and their bosses (no one-shots, not too quick, winnable)
{
  const BUILDS = ["warrior", "twohand", "archer", "mage", "spellsword"];
  const N = quick ? 4 : 10, rows = [];
  const run = (build, L, e) => {
    const f = fightOf(build, L, e), mh = G.maxHealth(f.s), ss = TB.simulate(f, { trySneak: false });
    let big = 0, prev = mh;
    for (const ev of ss.ev) { if (typeof ev.hp === "number") { big = Math.max(big, prev - ev.hp); prev = ev.hp; } }
    return { won: f.ehp <= 0 && f.hp > 0, rounds: ss.round, big: big / mh, bad: ss.ev.some((x) => bad(x.text)) };
  };
  for (const L of [10, 25, 40]) for (const kind of ["plain", "herald", "siege"]) {
    let w = 0, r = 0, quick2 = 0, oneShot = 0, k = 0, b2 = 0;
    for (const pr of Object.keys(H.PRINCES)) for (let i = 0; i < N; i++) {
      const ids = H.byPrince(pr), plain = ids.filter((x) => H.CREATURES[x].kind !== "siege");
      const e = kind === "plain" ? H.make(plain[i % plain.length], L) : kind === "herald" ? H.heraldOf(pr, L, i) : H.make(ids.find((x) => H.CREATURES[x].kind === "siege"), L);
      const z = run(BUILDS[(i + k) % BUILDS.length], L, e); k++;
      w += z.won; r += z.rounds; if (z.won && z.rounds <= 2) quick2++; if (z.big > 0.6) oneShot++; if (z.bad) b2++;
    }
    const row = `${kind} at ${L}: win ${(100 * w / k).toFixed(0)}%, rounds ${(r / k).toFixed(1)}, over in ≤2 rounds ${quick2}, one hit >60% of health ${oneShot}`;
    console.log(row); rows.push(row);
    ok(oneShot === 0, "no one-shots: " + row);
    ok(b2 === 0, "log reads fine: " + row);
    ok(quick2 <= Math.ceil(k * (kind === "plain" ? 0.2 : 0.02)), "fights don't end too quickly: " + row);
    ok(kind === "plain" ? r / k >= 3 : r / k >= 5, "they last a while: " + row);
    if (kind !== "siege" || L >= 25) ok(w / k >= (kind === "plain" ? 0.7 : 0.45), "winnable alone: " + row);
  }
}

// ---- Polish
{
  const src = fs.readFileSync(W + "i18n_ncfoes.js", "utf8");
  for (const C of Object.values(H.CREATURES)) ok(src.includes(JSON.stringify(C.name)), "Polish name: " + C.name);
  for (const m of [...Object.values(H.MOVES), ...Object.values(NCHUSH.MOVES)]) ok(src.includes(JSON.stringify(m.label)), "Polish move: " + m.label);
  for (const it of Object.values(H.ITEMS)) ok(it.pl || src.includes(JSON.stringify(it.name)), "Polish item: " + it.name);   // the gates' shards carry their own Polish
}
console.log(fails ? `${fails}/${n} FAILED` : `ncfoes ok (${n} checks)`);
process.exit(fails ? 1 : 0);
