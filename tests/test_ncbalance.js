// New campaign (hidden): WHOLE-CAMPAIGN BALANCE. One loader (the full game, switch on), one seeded dice stream (so the
// numbers are the same on every run), 5 builds at each fight's own level, and every kind of new-campaign fight:
//   story  — every NCQ fight (main Acts I–VI + story-linked side quests) at its stage's recommended level, with its allies
//   side   — every NCSIDE named boss (region quests, monster-family arcs, faction finales) at its quest level + 2
//   lodge  — the 12 named monster contracts at their level, prepared (oil + known weakness)
//   gates  — every Prince's herald at gate / outpost / fortress size (levels 15 / 25 / 35)
//   realm  — endgame avatars tier 1 and 5 at level 40, ancient dragons at 40, seasonal villains at 35
// Targets (CAMPAIGN2.md §15.14): normal fights 80–95%, bosses 60–80%, no single hit over 60% of max health, no boss won in 2
// rounds or fewer (normal fights: at most 1 in 10), the same bar as test_ncside2_bosses / test_ncfoes. The fast run (CI, 5 fights a row: too few for a win rate) checks the hard rules; FULL=1 runs more
// fights per row and prints the table for the doc.
//   node test_ncbalance.js            FULL=1 node test_ncbalance.js            ONLY=story|side|lodge|gates|realm
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const FULL = !!process.env.FULL, ONLY = process.env.ONLY || "", PICK = process.env.PICK ? new RegExp(process.env.PICK, "i") : null;
// a seeded Math: every Math.random in the game draws from one stream, so a run is repeatable (no flaky sims)
function seeded(seed) { let a = seed >>> 0; const M = Object.create(Math); M.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; M.reseed = (s) => { a = s >>> 0; }; return M; }
const SM = seeded(20261202);
const c = { console, Math: SM, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_/.test(f)) throw e; } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL " + m); } };
c.ok = ok; c.FULL = FULL; c.ONLY = ONLY; c.PICK = PICK;
vm.runInContext(`
NC2_FORCE = undefined; CAMPAIGN2.set(true);
const BUILDS = (typeof process !== "undefined" && process.env.BUILDS ? process.env.BUILDS.split(",") : ["warrior", "twohand", "archer", "mage", "spellsword"]);
const N = FULL ? 4 : 1;                 // fights per build per row (5 builds → 20 full, 5 fast)
const bad = (t) => /NaN|undefined|\\[object/.test(String(t));
const hero = (build, L, loc) => { const s = make(build, L); s.health = G.maxHealth(s); s.healthTs = G.now(); s.id = s.id || "B" + build + L; s.name = s.name || "Hero";
  s.nc2 = s.nc2 || {}; s.nc2f = s.nc2f || {}; if (loc && WORLD.places[loc]) { s.location = loc; [s.x, s.y] = WORLD.places[loc]; } return s; };
const ROWS = [];
// a dungeon's end-room boss is built by dungeons.js foe(…, boss): scaled to you, then ×0.8 health and damage
const endBoss = (e) => { e.health = Math.round(e.health * 0.8); e.hp = e.health; e.damage = Math.round(e.damage * 0.8 * 10) / 10; return e; };
function row(cat, label, L, mk, allies, isBoss) {
  if (PICK && !PICK.test(label)) return null;
  let w = 0, r = 0, k = 0, quick = 0, one = 0, b2 = 0, minR = 1e9;
  for (let i = 0; i < N; i++) for (let bi = 0; bi < BUILDS.length; bi++) {
    Math.reseed(9973 * (ROWS.length + 1) + 31 * i + bi);
    const s = hero(BUILDS[bi], L); let e;
    try { e = mk(s, i); } catch (err) { ok(false, label + " builds its foe: " + err.message); return; }
    if (!e) { ok(false, label + " builds its foe"); return; }
    const f = new G.Fight(s, e); f.allies = (allies || []).map(([name, dmg]) => ({ name, dmg }));
    const mh = G.maxHealth(s), ss = TB.simulate(f, { trySneak: false });
    let big = 0, prev = mh; for (const ev of ss.ev) if (typeof ev.hp === "number") { big = Math.max(big, prev - ev.hp); prev = ev.hp; }
    const won = f.ehp <= 0 && f.hp > 0; k++; w += won; r += ss.round; minR = Math.min(minR, ss.round);
    if (won && ss.round <= 2) quick++; if (big / mh > 0.6) one++; if (ss.ev.some((x) => bad(x.text))) b2++;
  }
  const x = { cat, label, L, boss: !!isBoss, win: Math.round(100 * w / k), rounds: +(r / k).toFixed(1), minR, quick, one, b2, k };
  ROWS.push(x); return x;
}
// ---- story: every NCQ fight
if (!ONLY || ONLY === "story") for (const id of Object.keys(NCQ.DEFS)) {
  const L0 = QUESTS.L[id]; if (!L0) continue;
  L0.stages.forEach((st, i) => { const o = st.obj; if (!o || !o.fight) return;
    const L = (QUESTS.REC[id] || [])[i] || 5;
    row("story", id + "#" + i + " " + (o.fight.name || ""), L, (s) => { s.quests = s.quests || {}; s.quests[id] = { stage: i }; return QUESTS.foeFor(s, id, i, o.fight); }, o.allies, !!(o.fight.boss || o.fight.bossProf || o.fight.prof)); });
}
// ---- side: NCSIDE named bosses (objects) and faction bosses (NCFAC keys)
if (!ONLY || ONLY === "side") for (const id of NCSIDE.ORDER) { const q = NCSIDE.Q[id];
  for (const g of q.stages) { if (!g.boss) continue; const L = (q.level || 10) + 2;
    if (typeof g.boss === "string") { if (typeof NCFAC === "undefined" || !NCFAC.bossDef(g.boss)) continue;
      row("side", id + " " + (NCFAC.BOSSES[g.boss].e.name || g.boss), L, (s) => endBoss(G.scaleEnemy(NCFAC.bossDef(g.boss), G.fightLevel(s))), null, true); }
    else row("side", id + " " + (g.boss.name && g.boss.name.en || ""), L, (s) => NCSIDE.makeBoss(s, g.boss, null), null, true);
  }
}
// ---- lodge: named contracts, prepared
if ((!ONLY || ONLY === "lodge") && typeof NCJOBS !== "undefined") for (const id of Object.keys(NCJOBS.BEAST)) {
  const b = NCJOBS.BEAST[id], L = Math.max(10, (LEGHUNT.BY[id] && LEGHUNT.BY[id].lvl) || 20);
  row("lodge", "contract " + id, L, (s) => { NCJOBS.st(s).oil = { id: b.oil, beast: id }; const e = G.scaleEnemy(LEGHUNT.foeFor(s, id, "ambush"), G.fightLevel(s)); e.lhKnown = 1; return e; }, null, true);
}
// ---- gates: the real gate bosses (GATEDATA.KINDS[p].boss[tier]) as a gate room builds them: scaled to you, × the
//      stage's toughness (nc_gates.js dressRoom), with their prince's moves (NCHOLLOW.adopt)
if ((!ONLY || ONLY === "gates") && typeof GATEDATA !== "undefined") {
  if (typeof GATES !== "undefined" && GATES.install) try { GATES.install(); } catch (e) {}
  for (const pr of Object.keys(GATEDATA.KINDS)) { const R = GATEDATA.KINDS[pr]; if (R.late) continue;
    GATEDATA.STAGES.slice(0, 3).forEach((T2, ti) => { const L = [15, 25, 35][ti], key = R.boss[ti];
      row("gates", "gate boss " + pr + " (" + T2.key + ")", L, (s) => { const def = DUNGEONS.ENEMY[key] || (GATEDATA.CREATURES || {})[key]; if (!def) throw new Error("no " + key);
        const e = endBoss(G.scaleEnemy({ ...def }, G.fightLevel(s))); e.health = Math.round(e.health * T2.foe); e.hp = e.health; e.damage = Math.round(e.damage * T2.foe * 10) / 10; e.boss = true;
        if (typeof NCHOLLOW !== "undefined" && NCHOLLOW.adopt) NCHOLLOW.adopt(e); return e; }, null, true); });
  }
}
// ---- realm: avatars, dragons, seasons (endgame, after the ending)
if ((!ONLY || ONLY === "realm") && typeof NCEND !== "undefined") {
  const E = NCEND, DT = NCENDDATA, T0 = Date.UTC(2026, 11, 7, 12) / 1000; E.install && E.install();
  const done = (s) => { s.nc2f = { ...(s.nc2f || {}), ending: 1, epilogue: 1 }; return s; };
  const avatar = (s, p, tier) => { done(s); const site = E.riftSite(p); s.location = site; [s.x, s.y] = WORLD.places[site]; E.st(s).top[p] = 4; const err = E.enter(s, p, tier, T0); if (err) throw new Error(err);
    s.dungeon.row = s.dungeon.rows.length - 2; s.dungeon.col = 0; s.dungeon.rows[s.dungeon.row][0].links = [0]; DUNGEONS.enterRoom(s, 0); const e = s.dungeon.room.enemy; s.dungeon = null; s.location = "Whiterun"; return e; };
  for (const p of Object.keys(DT.REALMS)) { row("realm", "avatar " + p + " T1", 40, (s) => avatar(s, p, 0), null, true); row("realm", "avatar " + p + " T5", 40, (s) => avatar(s, p, 4), null, true); }
  for (const who of Object.keys(DT.DRAGONS)) row("realm", "dragon " + who, 40, (s) => E.huntFoe(done(s), { kind: "dragon", id: "nch-1", who, site: "Whiterun" }, 40), null, true);
  for (const who of Object.keys(DT.SEASONS).filter((x) => x !== "testvillain")) row("realm", "season " + who, 35, (s) => E.huntFoe(done(s), { kind: "season", id: "ncs-1-" + who, who, site: "Whiterun" }, 35), null, true);
}
// ---- checks + table
const band = (x) => x.cat === "realm" && /T5/.test(x.label) ? [10, 85] : x.cat === "realm" ? [25, 100] : x.boss ? [40, 100] : [50, 100];
for (const x of ROWS) {
  const tag = x.cat + " " + x.label + " L" + x.L + ": win " + x.win + "%, rounds " + x.rounds;
  ok(x.one === 0, "no one-shots: " + tag); ok(x.b2 === 0, "log reads fine: " + tag); ok(x.boss ? x.quick === 0 : x.quick <= Math.ceil(x.k * 0.1), "never over too fast (≤2 rounds; normal fights: at most 1 in 10): " + tag);
  const [lo, hi] = band(x); if (FULL) ok(x.win >= lo && x.win <= hi, "win rate in [" + lo + ", " + hi + "]: " + tag);
}
const byCat = {}; for (const x of ROWS) { const k = x.cat + (x.boss ? " boss" : ""); (byCat[k] = byCat[k] || []).push(x); }
console.log("category".padEnd(14), "rows", "avg win", "min", "max", "avg rounds");
for (const [k, xs] of Object.entries(byCat)) { const ws = xs.map((x) => x.win); console.log(k.padEnd(14), String(xs.length).padStart(4), String(Math.round(ws.reduce((a, b) => a + b, 0) / ws.length) + "%").padStart(7), String(Math.min(...ws)).padStart(4), String(Math.max(...ws)).padStart(4), (xs.reduce((a, b) => a + b.rounds, 0) / xs.length).toFixed(1).padStart(8)); }
if (FULL || process.env.ROWS) for (const x of ROWS) console.log(x.cat.padEnd(6), (x.boss ? "B" : " "), ("L" + x.L).padEnd(4), String(x.win).padStart(3) + "%", String(x.rounds).padStart(5), x.label);
if (!PICK) ok(ROWS.length >= 60, "covers the campaign (" + ROWS.length + " rows)");
`, c);
console.log(fails ? fails + " FAILED (" + n + " checks)" : "ncbalance ok (" + n + " checks)");
process.exit(fails ? 1 : 0);
