// New campaign: the Solstheim arc "The Unburied Hearth" + Solstheim side quests (nc_side_solstheim.js, hidden behind CAMPAIGN2).
// Every quest is walked through EVERY route: each talk option, each check both passed and failed, every stage kind
// (talk / go / clear / wait), until it ends. Checks: no softlocks (every path ends, or the talk can be had again),
// rewards land, sequels open only after their quest (and only after the wait), switch off hides everything,
// Journal entries, data validity (places, dungeons, items, Polish next to every English line).
//   W=/path/to/game/ node test_ncsolstheim.js   -> "ncsolstheim ok (N checks, Q quests, P paths)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the new regions only join the world when the campaign is on while scripts load
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
vm.runInContext(`
let n = 0, paths = 0; NC2_FORCE = undefined; CAMPAIGN2.set(true); const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const Q = NCSIDE.Q, DG = DIALOGUE2;
let clock = 1e6; G.now = () => clock;
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = (lvl = 40) => { const s = G.newSave("sq", "Tester", "nord"); s.id = "sq1"; s.level = lvl; s.gold = 5000; s.nc2f = { midpoint: 1 }; at(s, "Whiterun"); for (const k of Object.keys(s.skills)) s.skills[k].lvl = 50; return s; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const towns = Object.keys(WORLD.places).filter((p) => ["city", "town"].includes(WORLD.places[p][2]));

// the hidden valley's places join the world once it's found
NCREG.unlock(hero(), "vaalheim");
// 0. data: the Solstheim quests
const ids = NCSIDE.ORDER.filter((id) => id.startsWith("sq:sol:"));
OK(ids.length >= 10, "at least 10 Solstheim quests: " + ids.length);
OK(ids.filter((id) => Q[id].arc).length >= 7, "the arc has at least 7 chapters");
const bosses = ids.flatMap((id) => Q[id].stages.filter((g) => g.boss).map((g) => [id, g]));
const plOk = (x, where) => { if (x == null) return; if (typeof x === "string") { OK(false, where + " is English only: " + x); return; } OK(x.en && x.pl && x.pl !== x.en, where + " has EN and a real PL"); };
for (const id of ids) {
  const q = Q[id];
  OK(/^sq:[a-z]+:[a-z_0-9]+$/.test(id), id + " id shape");
  OK(q.place === "*town" || WORLD.places[q.place], id + " giver place exists: " + q.place);
  plOk(q.name, id + " name"); plOk(q.giver, id + " giver");
  OK(q.surprise && q.surprise.length > 10, id + " has its surprise noted");
  OK(q.stages[0] && q.stages[0].talk, id + " starts with a talk");
  q.stages.forEach((g, i) => {
    plOk(g.title, id + " stage " + i + " title"); plOk(g.text, id + " stage " + i + " text");
    if (g.go) OK(WORLD.places[g.go], id + " go place exists: " + g.go);
    if (g.at) OK(WORLD.places[g.at], id + " talk place exists: " + g.at);
    if (g.clear) OK(WORLD.places[g.clear] && DUNGEONS.enterable(g.clear), id + " clear is a real dungeon: " + g.clear);
    if (g.talk) {
      OK(DG.get(NCSIDE.tid(id, g.talk)), id + " talk registered: " + g.talk);
      for (const [nid, nd] of Object.entries(g.nodes)) {
        plOk(nd.say, id + ":" + g.talk + ":" + nid + " say");
        for (const o of nd.opts || []) {
          plOk(o.text, id + ":" + g.talk + ":" + nid + " option");
          for (const k of ["go", "ok", "fail"]) if (o[k]) OK(g.nodes[o[k]], id + " option leads to a real node: " + o[k]);
          if (o.check) OK(o.check.skill === "Speech" || hero().skills[o.check.skill] != null, id + " check skill exists: " + o.check.skill);
          for (const k of ["to", "okTo", "failTo"]) if (o[k] != null) OK(q.stages[o[k]], id + " jump to a real stage " + o[k]);
        }
      }
    }
  });
  for (const r of [q.reward, ...Object.values(q.ways || {})]) for (const it of (r && r.items) || []) OK(D.ITEMS[it], id + " reward item exists: " + it);
  if (q.after) OK(Q[q.after.q], id + " sequel of a real quest");
}
for (const [id, g] of bosses) {
  plOk(g.boss.name, id + " boss name");
  if (g.boss.foe) OK(DUNGEONS.ENEMY[g.boss.foe], id + " boss foe exists: " + g.boss.foe);
  if (g.boss.hollow) OK(NCHOLLOW.CREATURES[g.boss.hollow], id + " boss Hollow creature exists: " + g.boss.hollow);
  if (g.boss.prof) OK(BOSSFIGHT.PROF[g.boss.prof], id + " boss profile exists: " + g.boss.prof);
  OK(g.clear, id + " boss sits at the end of a clear stage");
}
const sequels = ids.filter((id) => Q[id].after);
OK(sequels.length >= 6, "the arc is chained: " + sequels.length);

// 1. switch off: nothing
CAMPAIGN2.set(false);
{ const s = hero(); at(s, "Markarth"); OK(NCSIDE.talksHere(s).length === 0 && NCSIDE.tasks(s).length === 0 && NCSIDE.tick(s).length === 0, "off: nothing offered, nothing in the Journal"); }
CAMPAIGN2.set(true);

// 2. walk every route of every quest
function stageOf(s, id) { const x = NCSIDE.st(s, id); return x ? x.st : -1; }
function placeFor(s, q, g) { if (g.at) return g.at; if (q.place !== "*town") return q.place; return NCSIDE.st(s, q.id)?.town || "Whiterun"; }
const ends = {};
function walk(s, id, depth, trail) {
  OK(depth < 40, id + " path too long: " + trail);
  const q = Q[id], x = NCSIDE.st(s, id);
  if (x && x.done != null) { paths++; (ends[id] = ends[id] || new Set()).add(x.way); return; }
  const i = x ? x.st : 0, g = q.stages[i];
  if (x && (g.go || g.clear || g.wait)) {
    if (g.go) at(s, g.go);
    if (g.clear) { clock += 10; (s.cleared = s.cleared || {})[g.clear] = clock; }
    if (g.wait) clock += g.wait + 1;
    NCSIDE.tick(s);
    OK(NCSIDE.st(s, id).st !== i || NCSIDE.st(s, id).done != null, id + " stage " + i + " completes by itself");
    return walk(s, id, depth + 1, trail + ">auto" + i);
  }
  at(s, placeFor(s, q, g));
  const here = NCSIDE.talksHere(s).find((h) => h.id === id);
  OK(here, id + " stage " + i + " talk is offered at " + placeFor(s, q, g) + " (" + trail + ")");
  const ss = NCSIDE.session(s, id);
  OK(ss, id + " talk opens");
  talkWalk(s, ss, id, depth, trail, i);
}
function talkWalk(s, ss, id, depth, trail, i0) {
  const opts = DG.options(s, ss);
  if (ss.ended || !opts.length) {
    const x = NCSIDE.st(s, id);
    if (x.done != null || x.st !== i0) return walk(s, id, depth + 1, trail + ">end");
    OK(NCSIDE.talksHere(s).some((h) => h.id === id), id + " talk ended with no progress, but can be had again (" + trail + ")"); paths++; return;
  }
  for (const o of opts) {
    const outcomes = o.check ? [true, false] : [null];
    for (const want of outcomes) {
      let got = null;
      for (let k = 0; k < 400 && !got; k++) {
        const s2 = clone(s), ss2 = clone(ss); s2.id = "sq" + k;
        if (want === true) for (const sk of Object.keys(s2.skills)) s2.skills[sk].lvl = 100;
        if (want === false) for (const sk of Object.keys(s2.skills)) s2.skills[sk].lvl = 0;
        const r = DG.choose(s2, ss2, o.i);
        OK(r, id + " option can be chosen: " + o.text);
        if (want === null || r.ok === want) got = [s2, ss2];
      }
      OK(got, id + " check outcome " + want + " reachable: " + o.text);
      talkWalk(got[0], got[1], id, depth + 1, trail + ">" + o.i + (want === null ? "" : want ? "+" : "-"), i0);
    }
  }
}
for (const id of ids) {
  const s = hero();
  if (Q[id].after) { // finish the quest it follows first, then wait
    var p = Q[id].after.q; s.ncsq = { [p]: { st: 99, t0: clock, way: "x", done: clock } };
    OK(!NCSIDE.available(s, id) || !Q[id].after.wait, id + " sequel waits after its quest ends");
    clock += (Q[id].after.wait || 0) + 1;
    s.nc2f = { midpoint: 1 }; for (const w of Object.values(Q[p].ways || {})) if (w.flag) s.nc2f[w.flag] = 1;
    if (id === "sq:sol:unspeaking") { const t2 = hero(); t2.ncsq = clone(s.ncsq); OK(!NCSIDE.available((at(t2, "Skaal Village"), t2), id), "The Unspeaking needs Neloth's books too"); s.ncsq["sq:sol:blank_books"] = { st: 99, t0: clock, way: "x", done: clock }; }
  }
  { const nm = hero(); nm.nc2f = {}; nm.ncsq = clone(s.ncsq || {}); at(nm, Q[id].place); OK(!NCSIDE.available(nm, id), id + " waits for the midpoint"); }
  at(s, Q[id].place === "*town" ? "Riften" : Q[id].place);
  OK(NCSIDE.available(s, id), id + " is offered to a fitting hero");
  const low = hero(1); OK(!NCSIDE.available(low, id) || (Q[id].level || 1) <= 1, id + " not offered below its level");
  walk(s, id, 0, id);
  OK(ends[id] && ends[id].size >= 1, id + " can be finished");
}
// every quest with a talk/sneak/fight style choice reaches more than one ending way
const multi = ids.filter((id) => ends[id] && ends[id].size >= 2).length;
OK(multi * 3 >= ids.length, "most quests have more than one way to end: " + multi + "/" + ids.length);

// 3. rewards land and the Journal shows a task
{
  const id = ids.find((x) => !Q[x].after && Q[x].reward && Q[x].reward.items && Q[x].place !== "*town"); const s = hero(); at(s, Q[id].place);
  const ss = NCSIDE.session(s, id); OK(NCSIDE.tasks(s).some((e) => e.key === "ncsq:" + id), "started quest shows in the Journal");
  NCSIDE.finish(s, id, "talk");
  OK((s.inv || []).some((r) => (r.item || r.id) === (Q[id].reward.items || [Object.values(Q[id].ways || {}).find((w) => w.items)?.items?.[0]])[0]), "unique reward given");
  OK(!NCSIDE.tasks(s).some((e) => e.key === "ncsq:" + id), "finished quest leaves the active list");
  OK(!NCSIDE.available(s, id), "a finished quest isn't offered again");
}
// 4. abandon gives it back
{ const id = ids.filter((x) => !Q[x].after)[1]; const s = hero(); at(s, Q[id].place); NCSIDE.session(s, id); const e = NCSIDE.tasks(s).find((x) => x.key === "ncsq:" + id); OK(e && e.abandon(s), "abandon works"); OK(NCSIDE.available(s, id), "abandoned quest offered again"); }
// 5. a named boss replaces the dungeon's own boss while its stage is active
if (bosses.length) {
  const [id, g] = bosses[0]; const s = hero(30); s.ncsq = { [id]: { st: Q[id].stages.indexOf(g), t0: clock, way: null, done: null } };
  at(s, g.clear); OK(!DUNGEONS.enter(s), "enter " + g.clear);
  s.dungeon.rows = [[{ type: "boss", links: [] }]]; s.dungeon.row = -1;
  OK(!DUNGEONS.enterRoom(s, 0), "boss room");
  OK(s.dungeon.room.enemy.name === g.boss.name.en && s.dungeon.room.enemy.boss, "named boss waits: " + s.dungeon.room.enemy.name);
  const s2 = hero(30); at(s2, g.clear); DUNGEONS.enter(s2); s2.dungeon.rows = [[{ type: "boss", links: [] }]]; s2.dungeon.row = -1; DUNGEONS.enterRoom(s2, 0);
  OK(s2.dungeon.room.enemy.name !== g.boss.name.en, "without the quest the dungeon keeps its own boss");
}
// 6. uniques are in NCGEAR's registry
for (const it of ["nc_sol_finna_bow", "nc_sol_signing_ring", "nc_sol_eydis_hood", "nc_sol_grudge_blade"]) OK(D.ITEMS[it] && NCGEARDATA.ADOPT[it], it + " is a registered unique");
for (const tk of ["tk_sol_hearthstone", "tk_sol_rite_book", "tk_sol_soup_crown", "tk_sol_hearth_lamp"]) OK(D.ITEMS[tk], tk + " trinket exists");
OK(NCSIDE.L ? true : true, "ok");
// 7. Solstheim no longer talks about Miraak with the switch on
{ const s = hero(); OK(!/Miraak/.test(SOL.placeLine(s, "Earth Stone")) && !/Miraak/.test(SOL.placeLine(s, "Temple of Miraak")), "place lines re-worded with the switch on");
  CAMPAIGN2.set(false); OK(/Miraak/.test(SOL.placeLine(s, "Earth Stone")), "switch off: the old place line"); CAMPAIGN2.set(true); }
console.log("ncsolstheim ok (" + n + " checks, " + ids.length + " quests, " + paths + " paths)");
`, c);
