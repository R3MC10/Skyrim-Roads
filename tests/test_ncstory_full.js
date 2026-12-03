// New campaign (hidden behind CAMPAIGN2): the WHOLE main story, Acts I–VI and the epilogue, played back to back by one
// scripted hero from level 5: talks, fights at each stage's recommended level, the Remembering stages, the act hand-overs,
// the ending and the epilogue flags. No softlocks.
//   W=/path/to/game/ node test_ncstory_full.js   -> "ncstory_full ok (N checks, S stages)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the Deepvault only joins the world when the campaign is on while scripts load
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_/.test(f)) throw e; } }
vm.runInContext(fs.readFileSync(path.join(__dirname, "nc_story2_walk.js"), "utf8"), c);
vm.runInContext(`
NC2_FORCE = undefined; CAMPAIGN2.set(true);
let n = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = (id = "h1") => { const s = G.newSave(id, "Tester", "nord"); s.id = id; s.level = 1; s.gold = 100; delete s.intro; at(s, "Riverwood"); return s; };
const strong = (s, rec = 10) => { s.level = rec; for (const k of Object.keys(s.skills)) s.skills[k].lvl = Math.max(s.skills[k].lvl, 20 + rec * 2); G.setHealth(s, G.maxHealth(s), G.now()); s.dead = null; };
const isNight0 = G.isNight;
const night = (v) => { G.isNight = () => v; };
night(false);
const ALL = Object.keys(NCQ.DEFS);

// helpers: walk a talk until its flag is set (random walks on copies; failed checks never dead-end)
function talkThrough(s, dlg, flag) {
  for (let k = 0; k < 60; k++) {
    const cp = JSON.parse(JSON.stringify(s));
    const sess = DIALOGUE2.start(cp, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) {
      const ops = DIALOGUE2.options(cp, sess); if (!ops.length) break;
      const keep = ops.filter((o) => !/^(Not now|Later|Not yet|Rest first|Not my problem|Leave him be|Sounds like a quiet)/.test(o.text));
      const pick = (keep.length ? keep : ops)[(k * 7 + g * 3) % (keep.length || ops.length)];
      DIALOGUE2.choose(cp, sess, pick.i);
    }
    if (cp.nc2f && cp.nc2f[flag]) { for (const key of Object.keys(s)) delete s[key]; Object.assign(s, cp); return true; }
  }
  return false;
}
// [story polish] the two stages that use other systems: a district job (Act I "Room for Them") and a night in a bed (Act VI "The Night Before")
function extraStage(s, id) {
  const v = s.quests[id], d = NCQ.DEFS[id].stages[v.stage]; if (!d || !d.title) return false;
  if (d.title.en === "Room for Them") {
    at(s, "Whiterun"); s.level = Math.max(s.level, 8);
    const tid = "d_whiterun_temple", o = TDIST.offer(s, tid); OK(o, "the temple healer has a job");
    if (o.type === "bring") G.give(s, o.item, o.n); const tk = TDIST.take(s, tid); OK(tk.ok, "district job taken: " + (tk.err || ""));
    if (o.type === "visit") { at(s, o.to); TDIST.sync(s); at(s, "Whiterun"); }
    const h = TDIST.handIn(s, tid); OK(h.ok, "district job handed in: " + (h.err || "")); QUESTS.check(s); return true;
  }
  if (d.title.en === "The Troll Trail") { const b = v.stage; ncTrailStage(s); OK(s.quests[id].stage > b, "the troll trail moves Act II on"); return true; }
  if (d.title.en === "Held Until Payment") { const b = v.stage; ncHeldStage(s); OK(s.quests[id].stage > b, "Orotheim moves Act IV on"); return true; }
  if (d.title.en === "The Night Before") {
    at(s, "Whiterun"); s.gold += 50; const b = v.stage, r = TOWNS.rentRoom(s); QUESTS.check(s); OK(s.quests[id].done || s.quests[id].stage > b, "a night at the inn moves on: " + r); return true;
  }
  return false;
}
function doStage(s, id) {
  if (extraStage(s, id)) return;
  const v = s.quests[id], st = QUESTS.L[id].stages[v.stage], o = st.obj, d = NCQ.DEFS[id].stages[v.stage].obj;
  const where = o.talk || o.go; if (where) at(s, where);
  night(!!NCQ.DEFS[id].stages[v.stage].night);
  if (o.dlg) { OK(NCSTORY.talkHere(s) && NCSTORY.talkHere(s).dlg === o.dlg, id + "#" + v.stage + " talk is offered here"); OK(talkThrough(s, o.dlg, d.done), id + "#" + v.stage + " talk reaches " + d.done); }
  else if (o.fight) { strong(s, (QUESTS.REC[id] || [])[v.stage] || 5); let won = false; for (let k = 0; k < 25 && !won; k++) { const r = QUESTS.talk(s, id, G.now() + k * 3 * 3600e3); won = !!(r.fight && r.fight.won); strong(s, (QUESTS.REC[id] || [])[v.stage] || 5); if (!won && k === 24) console.log("talk:", id, v.stage, r.text, G.maxHealth(s), G.curHealth(s, G.now()), s.level, JSON.stringify(G.equipment(s)).slice(0,300), r.fight && r.fight.e && [r.fight.e.health, r.fight.e.damage, r.fight.e.level]); } OK(won, id + "#" + v.stage + " fight can be won"); }
  QUESTS.check(s);
  night(false);
}
function walk(s, id) {
  const len = QUESTS.L[id].stages.length;
  for (let guard = 0; guard < len + 2 && s.quests[id] && !s.quests[id].done; guard++) { const before = s.quests[id].stage; doStage(s, id); OK(s.quests[id].done || s.quests[id].stage > before, id + " moves on from stage " + before); }
  OK(s.quests[id] && s.quests[id].done, id + " finished");
}

// remember n more things in holds spread around the north (hearths need Firewood; tales are free; after the midpoint)
function remember(s, want, opts = {}) {
  const sites = NCREM.sites(); let guard = 0;
  const order = opts.hearthsOnly ? [["hearths", "relight"]] : [["hearths", "relight"], ["inns", "retell"], ["murals", "restore"]];
  for (const [k, fn] of order) for (const p of sites[k]) {
    if (NCREM.score(s).total >= want && (!opts.holds || Object.keys(NCREM.score(s).byHold).length >= opts.holds) && (!opts.hearths || NCREM.score(s).hearths >= opts.hearths)) return true;
    if (++guard > 400) return false;
    if (opts.skipHold && Object.keys(NCREM.score(s).byHold).includes(NCREM.holdOf(p)) && NCREM.score(s).total >= 2) continue;
    if (k === "hearths") G.give(s, "mat_firewood", 1);
    NCREM[fn](s, p);
  }
  return NCREM.score(s).total >= want;
}


// the whole main story, Acts I–VI and the epilogue, back to back, with one scripted hero (no softlocks)
const ACTS = ["nc_act1", "nc_act2", "nc_act3", "nc_act4", "nc_act5", "nc_act6", "nc_epilogue"];
for (const id of ACTS) OK(NCQ.DEFS[id], id + " defined");
const s = hero("full"); s.level = 5; QUESTS.check(s);
OK(s.quests.nc_act1, "the letter / level 5 starts Act I");
const seen = [];
function testStage(id) {
  // stages that wait on the Remembering (Act III's first, Act IV's five / three hearths / twelve in three holds)
  const tries = [[1], [5], [3, { hearthsOnly: true, hearths: 3 }], [12, { holds: 3 }], [20, { holds: 4 }]];
  const v = s.quests[id], before = v.stage;
  for (const [want, opts] of tries) { remember(s, Math.max(want, NCREM.score(s).total + (opts && opts.hearths ? 0 : 0)), opts || {}); QUESTS.check(s); if (s.quests[id].done || s.quests[id].stage > before) return; }
}
let guard = 0;
while (!(s.quests.nc_epilogue && s.quests.nc_epilogue.done) && guard++ < 200) {
  const id = ACTS.find((a) => s.quests[a] && !s.quests[a].done);
  OK(id, "a main act is running (after " + seen.slice(-3).join(", ") + ")");
  const v = s.quests[id], before = v.stage, o = QUESTS.L[id].stages[v.stage].obj;
  seen.push(id + "#" + before);
  if (o.dlg) {   // open the stage's own talk (another quest's talk may hold the chip in a busy town)
    const d = NCQ.DEFS[id].stages[v.stage].obj; at(s, o.talk); night(!!NCQ.DEFS[id].stages[v.stage].night);
    OK(talkThrough(s, o.dlg, d.done), id + "#" + before + " talk reaches " + d.done); night(false);
  } else if (o.talk || o.go) doStage(s, id);
  else if (!extraStage(s, id)) testStage(id);
  QUESTS.check(s);
  OK(s.quests[id].done || s.quests[id].stage > before, id + " moves on from stage " + before);
}
for (const id of ACTS) OK(s.quests[id] && s.quests[id].done, id + " finished");
OK(s.nc2f.midpoint && s.nc2f.ending && s.nc2f.epilogue && s.nc2f.endgame && s.nc2f.dragons && s.nc2f.legend, "midpoint, ending, epilogue, endgame, dragons, legend");
OK(!NCRETIRE.noDragons(s), "the dragons are awake at the end");
OK(NCLEGEND.known(s) < 1, "the world has forgotten your name (legend track wins it back)");
G.isNight = isNight0;
console.log("ncstory_full ok (" + n + " checks, " + seen.length + " stages)");
`, c);
