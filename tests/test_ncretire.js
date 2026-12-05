// New campaign (hidden): what nc_retire.js retires while CAMPAIGN2 is on (CAMPAIGN2.md §15.6), and that nothing changes
// with the switch off. Also the Ember fixes: Kindle's preview == its real hit (wards soak it, nobody sidesteps it).
//   node test_ncretire.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = vm.createContext({ process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RUNS: 10, NC2_FORCE: false });
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
const FILES = JSON.parse(TBT.match(/for \(const f of (\[[^\]]+\])\)/)[1]).filter((f) => f !== "tbfight.js" && f !== "foeintent.js")
  .concat(["world.js", "campaign2.js", "arttodo.js", "legendary.js", "trinkets.js", "foekit.js", "fightread.js", "foeintent.js", "initiative.js", "tbfight.js", "bossfight.js",
    "nc_gatedata.js", "nc_hush.js", "nc_hollow.js", "nc_bossphases.js", "nc_remember.js", "nc_ember.js", "nc_legend.js",
    "civilwar.js", "daedric.js", "worldevents.js", "encounters.js", "featlock.js", "campaign.js", "nc_retire.js"]);
for (const f of [...new Set(FILES)]) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const { G, TB, D, QUESTS, NCRETIRE: R, NCEMBER: E, WEVENTS, POWERS, SHOUTS2 } = c;
const WORLDEV = c.WORLDEV, ENC = c.ENC, CIVILWAR = c.CIVILWAR, DAEDRIC = c.DAEDRIC, FEATLOCK = c.FEATLOCK, CAMPAIGN = c.CAMPAIGN;
ok(R && QUESTS && WEVENTS, "modules load");
const fresh = (L = 10) => { const s = c.make("warrior", L); s.health = G.maxHealth(s); s.healthTs = G.now(); s.nc2f = {}; s.quests = {}; s.gold = 100; return s; };
const sw = (v) => { c.NC2_FORCE = v; };
const DAY = 86400, T0 = Math.floor(G.now());

// ---- quest lines
const retiredIds = [...R.lines()];
ok(retiredIds.includes("main") && (!CIVILWAR || CIVILWAR.LINES.every((id) => retiredIds.includes(id))) && (!DAEDRIC || DAEDRIC.LINES.every((id) => retiredIds.includes(id))),
  "main, Civil War and Daedric lines are the retired ones (" + retiredIds.length + ")");
{
  sw(false); const s = fresh(); QUESTS.check(s);
  ok(s.quests.main && !s.quests.main.done, "switch off: the Dragonborn main quest starts as before");
  ok(QUESTS.active(s).some((x) => x.id === "main"), "switch off: it's in the Journal");
  if (CIVILWAR) { s.location = QUESTS.L[CIVILWAR.LINES[0]].start; ok(QUESTS.canJoin(s, CIVILWAR.LINES[0]) && QUESTS.visible(s, CIVILWAR.LINES[0]), "switch off: the Civil War can be joined"); }
}
{
  sw(true); const s = fresh(); QUESTS.check(s);
  ok(!s.quests.main, "switch on: the Dragonborn main quest never starts");
  for (const id of retiredIds) {
    if (!QUESTS.L[id]) continue;
    const st = QUESTS.L[id].start; if (st) s.location = st;
    ok(!QUESTS.canJoin(s, id) && !QUESTS.visible(s, id), "switch on: " + id + " can't be joined or seen");
    const msg = QUESTS.join(s, id); ok(!s.quests[id], "switch on: joining " + id + " does nothing (" + msg + ")");
  }
  s.quests.main = { stage: 2, t: G.now(), bf: 1 };   // an old save that had it
  ok(!QUESTS.active(s).some((x) => x.id === "main"), "switch on: an old main quest stays out of the Journal");
  for (let i = 0; i < 5; i++) QUESTS.check(s);
  ok(s.quests.main.stage === 2, "switch on: an old main quest never moves on");
  ok(QUESTS.L.companions && (s.location = "Whiterun", QUESTS.canJoin(s, "companions")), "switch on: guilds are not retired here (rewritten elsewhere)");
}

// ---- dragons
{
  sw(false);
  let raids = 0; for (let t = T0; t < T0 + 2 * DAY; t += 600) if (WEVENTS.activeRaid(t)) raids++;
  ok(raids > 0, "switch off: dragon raids happen (" + raids + " samples)");
  let mig = 0; if (WORLDEV) for (let t = T0; t < T0 + 30 * DAY; t += 3600) if (WORLDEV.active(t).some((e) => e.kind === "mig" || e.kind === "inv")) mig++;
  ok(!WORLDEV || mig > 0, "switch off: dragon migrations / invasions happen");
  sw(true); const s = fresh(); R.note(s);
  raids = 0; for (let t = T0; t < T0 + 2 * DAY; t += 600) if (WEVENTS.activeRaid(t) || WEVENTS.nextRaid(t)) raids++;
  ok(raids === 0, "switch on: no dragon raids before the thaw");
  mig = 0; if (WORLDEV) for (let t = T0; t < T0 + 30 * DAY; t += 3600) if (WORLDEV.active(t).some((e) => e.kind === "mig" || e.kind === "inv") || WORLDEV.upcoming(t).some((e) => e.kind === "mig" || e.kind === "inv")) mig++;
  ok(mig === 0, "switch on: no migrations or invasions before the thaw");
  if (WORLDEV) { let other = 0; for (let t = T0; t < T0 + 30 * DAY; t += 3600) if (WORLDEV.active(t).length) other++; ok(other > 0, "switch on: festivals and caravans still come"); }
  // road: a lot of high-danger rolls with no dragon
  const rs = fresh(40); rs.location = null; rs.x = 400; rs.y = 300;
  let drag = 0, rolls = 0;
  for (let i = 0; i < 600; i++) { try { const e = G.rollEncounter ? G.rollEncounter(rs, T0 + i * 977) : null; if (e) { rolls++; if ((e.tags || []).includes && (e.tags || []).includes("dragon") || /dragon/i.test(e.name || "")) drag++; } } catch (er) { break; } }
  ok(!G.rollEncounter || drag === 0, "switch on: no dragons on the road (" + rolls + " rolls)");
  if (ENC) { const dfly = ENC.L.find((d) => d.id === "dragonfly"); ok(!dfly || !dfly.when(rs, { ground: "Tundra" }), "switch on: no dragon-overhead road event"); }
  rs.nc2f.ending = 1; R.note(rs);
  raids = 0; for (let t = T0; t < T0 + 2 * DAY; t += 600) if (WEVENTS.activeRaid(t)) raids++;
  ok(raids > 0, "after the ending (the thaw) the dragons come back");
  sw(false);
}

// ---- shouts and words
{
  sw(true); const s = fresh(); s.words = [];
  POWERS.learnWord(s, "FUS"); ok(!(s.words || []).includes("FUS"), "switch on: no shout words are learned");
  ok(POWERS.nextWord(s) == null, "switch on: no next word to find");
  if (SHOUTS2) { const place = Object.keys(SHOUTS2.WALLS || {})[0]; ok(!place || SHOUTS2.readWall(s, place) == null, "switch on: Word Walls teach nothing"); }
  if (ENC) { const wr = ENC.L.find((d) => d.id === "wordrumour"); ok(!wr || !wr.when(s, {}), "switch on: no Word Wall rumours"); const es = ENC.L.find((d) => d.id === "escort"); ok(!es || !es.when(s, { sol: false }), "switch on: no Civil War prisoner escorts"); }
  ok(E.retired(s), "switch on: shouts are retired (nc_ember.js)");
  sw(false); const s2 = fresh(); s2.words = [];
  POWERS.learnWord(s2, "FUS"); ok(s2.words.includes("FUS"), "switch off: words are learned as before");
  if (ENC) { const wr = ENC.L.find((d) => d.id === "wordrumour"); ok(!wr || wr.when(s2, {}), "switch off: Word Wall rumours as before"); }
}

// ---- the old main stage from the new story (teaching code)
{
  sw(true); const s = fresh();
  ok(R.mainStage(s) === -1, "before the story: -1");
  const at = (n) => { s.quests.nc_act1 = { stage: n, t: G.now() }; return R.mainStage(s); };
  ok(at(0) === 0 && at(1) === 1 && at(3) === 2 && at(5) === 4 && at(8) === 5 && at(10) === 6, "Act I stages map onto the old lessons");
  s.quests.nc_act1 = { stage: 13, done: true }; ok(R.mainStage(s) === 6, "Act I done: every lesson");
  if (CAMPAIGN && CAMPAIGN.lessonsDue) {
    s.quests.nc_act1 = { stage: 3, t: G.now() };
    const due = CAMPAIGN.lessonsDue(s); ok(due.includes(1) && due.includes(2) && !due.includes(4), "campaign.js lessons follow the new story: " + due);
  }
  sw(false);
}

// ---- Kindle: preview == hit (a real turn-based session)
function kindleCase(setup) {
  sw(true);
  const s = fresh(25); s.nc2f.midpoint = 1; s.nc2f["ember:kindle"] = 1; s.nc2 = { remembered: 14 };
  const e = G.scaleEnemy({ ...D.ENCOUNTERS.find((x) => x.name === "Bandit outlaw") }, 25);
  const f = new G.Fight(s, e); f.allies = [];
  const ss = new TB.Session(f, { trySneak: false, t: G.now() });
  // Start on the hero's slot so only the defense set by this case affects Kindle.
  ss.startRound();
  ss.idx = ss.order.findIndex((slot) => slot.id === "me");
  ss.advance();
  f.sp = Math.max(f.sp || 0, 100);
  setup(f);
  const pv = TB.preview(f, "ember:kindle", ss), before = f.ehp;
  ss.act("ember:kindle");
  const dealt = Math.round(before - f.ehp);
  sw(false);
  return { pv, dealt };
}
{
  const a = kindleCase(() => {});
  ok(a.pv.hi > 0 && a.dealt === a.pv.hi && a.pv.lo === a.pv.hi, "Kindle: preview " + a.pv.lo + "–" + a.pv.hi + " == hit " + a.dealt);
  const b = kindleCase((f) => { f.kit = f.kit || {}; f.kit.ward = 6; });
  ok(b.dealt === b.pv.hi && b.pv.lo === b.pv.hi && b.pv.hi < a.pv.hi, "Kindle vs a ward: the ward soaks it in the preview and the hit alike (" + b.pv.hi + " / " + b.dealt + ")");
  const d = kindleCase((f) => { f.kit = f.kit || {}; f.kit.evade = 0.9; });
  ok(d.pv.lo > 0 && d.dealt === d.pv.hi, "Kindle vs a sidestep: magic isn't sidestepped (" + d.pv.lo + " / " + d.dealt + ")");
}
// ---- Ember detail card
{
  sw(true); const s = fresh(20);
  for (const id of E.IDS) { const d = E.detail(s, id); ok(d && d.name && d.desc && d.nums && d.cost && d.how && !/NaN|undefined/.test(JSON.stringify(d)), "detail card for " + id); }
  sw(false);
}
console.log(fails ? `${fails} of ${n} FAILED` : `ncretire ok (${n} checks)`);
process.exit(fails ? 1 : 0);
