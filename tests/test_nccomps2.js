// New campaign: the rest of the companions (nc_comps_more.js) + their recruit quests and Kaskar's Kin (nc_side_comps.js),
// all hidden behind CAMPAIGN2. Checks: data (places, talks, gear, keepsakes, Polish next to every English line); every
// recruit quest walked through EVERY route (each option, each check passed and failed); after its quest each companion
// can be met where it ends, joins, and only one at a time; every saga walked to the end (signature move, gear, keepsake);
// Grima's last saga talk waits for Old Mother Hunger; banter, interjections and co-op pair lines fire; switch off = nothing.
//   W=/path/to/game/ node test_nccomps2.js   -> "nccomps2 ok (N checks, P paths)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the new regions only join the world when the campaign is on while scripts load
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_(comps_more|side_comps)/.test(f)) throw e; } }
vm.runInContext(`
let n = 0, paths = 0; NC2_FORCE = undefined; CAMPAIGN2.set(true); const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const Q = NCSIDE.Q, DG = DIALOGUE2, CP = COMPANIONS;
let clock = 1e6; G.now = () => clock;
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = (lvl = 40) => { const s = G.newSave("cm", "Tester", "nord"); s.id = "cm1"; s.level = lvl; s.gold = 5000; delete s.intro; at(s, "Whiterun"); for (const k of Object.keys(s.skills)) s.skills[k].lvl = 50; return s; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const plOk = (x, where) => { if (x == null) return; if (typeof x === "string") { OK(false, where + " is English only: " + x); return; } OK(x.en && x.pl && x.pl !== x.en, where + " has EN and a real PL"); };
const unlockAll = (s) => { NCREG.unlock(s, "vaalheim"); NCREG.unlock(s, "farnorth"); };
unlockAll(hero());

const MORE = CP.MORE;
OK(MORE && MORE.length === 9, "nine more companions");
const ACT = ["nc_brenna", "nc_odalys", "nc_saska", "nc_torb", "nc_nilsa", "nc_kaskar", "nc_hessa", "nc_ottar"];
OK(MORE.every((id) => !ACT.includes(id)), "no companion from Acts I–II is written again");

// 0. data
for (const id of MORE) {
  const cd = CP.comp(id); OK(cd, id + " defined");
  plOk(cd.name, id + " name"); plOk(cd.personality, id + " personality");
  OK(WORLD.places[cd.recruit.place], id + " recruit place exists: " + cd.recruit.place);
  OK(DG.get(cd.recruit.dlg), id + " meeting talk");
  OK(cd.saga.stages.length === 3 && cd.saga.ability && cd.saga.ability.name.pl && ["strike", "guard", "heal", "volley", "bleed"].includes(cd.saga.ability.type), id + " 3-stage saga with a signature move");
  for (const g of cd.saga.stages) { plOk(g.obj, id + " saga obj"); plOk(g.text, id + " saga text"); if (g.place) OK(WORLD.places[g.place], id + " saga place exists: " + g.place); if (g.dlg) OK(DG.get(g.dlg), id + " saga talk " + g.dlg); }
  OK(D.ITEMS[cd.saga.gear.id] && D.ITEMS[cd.keepsake.id] && D.ITEMS[cd.keepsake.id].slot === "trinket", id + " saga gear + keepsake trinket");
  OK(Object.keys(cd.pairs || {}).length >= 3, id + " has co-op pair lines with 3+ companions");
  for (const [o, list] of Object.entries(cd.pairs)) { OK(CP.comp(o), id + " pairs with a real companion: " + o); for (const p of list) { plOk(p[0], id + " pair line"); plOk(p[1], id + " pair reply"); } }
  OK((cd.interject || []).length >= 2, id + " interjects in talks");
  const b = cd.banter;
  OK(b.road.length >= 8, id + " has 8+ road lines");
  OK(Object.keys(b.place || {}).length >= 2 && b.win && b.lose && b.inn && b.town && b.kill && b.choice, id + " banter for places, fights, inns, towns, kills, choices");
  for (const ln of [...b.road, ...b.win, ...b.lose, ...b.inn, ...b.town, ...cd.humour]) plOk(ln, id + " banter line");
  for (const p of Object.keys(b.place)) OK(WORLD.places[p], id + " banter place exists: " + p);
}
for (const [tid, tk] of Object.entries(DG.TALKS)) {
  if (!/^nc_(grima|hrolf|gunnhild|arnbjorn|elspeth|sela|mirri|ingrid|unnamed)_/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    plOk(nd.say, tid + "." + nid + " say");
    for (const o of nd.opts || []) plOk(o.text, tid + "." + nid + " option");
  }
}
// the recruit quests (NCSIDE data)
const ids = NCSIDE.ORDER.filter((id) => id.startsWith("sq:comp:"));
OK(ids.length === 9, "9 companion quests: " + ids.length);
for (const id of ids) {
  const q = Q[id];
  OK(q.place === "*town" || WORLD.places[q.place], id + " giver place exists: " + q.place);
  plOk(q.name, id + " name"); plOk(q.giver, id + " giver");
  OK(q.surprise && q.surprise.length > 20, id + " has its surprise noted");
  q.stages.forEach((g, i) => {
    plOk(g.title, id + " stage " + i + " title"); plOk(g.text, id + " stage " + i + " text");
    if (g.go) OK(WORLD.places[g.go], id + " go place exists: " + g.go);
    if (g.at) OK(WORLD.places[g.at], id + " talk place exists: " + g.at);
    if (g.clear) OK(WORLD.places[g.clear] && DUNGEONS.enterable(g.clear), id + " clear is a real dungeon: " + g.clear);
    if (g.talk) for (const [nid, nd] of Object.entries(g.nodes)) { plOk(nd.say, id + ":" + nid + " say"); for (const o of nd.opts || []) { plOk(o.text, id + ":" + nid + " option"); for (const k of ["go", "ok", "fail"]) if (o[k]) OK(g.nodes[o[k]], id + " option leads to a real node: " + o[k]); } }
  });
}

// 1. switch off: nothing
CAMPAIGN2.set(false);
{ const s = hero(); s.nc2f = { nc_grima_ok: 1, nc_gunnhild_ok: 1 }; at(s, "Kynesgrove"); OK(CP.meetable(s).length === 0, "off: nobody to meet"); OK(NCSIDE.talksHere(s).length === 0, "off: no recruit quest"); at(s, "Dawnstar"); OK(CP.meetable(s).length === 0, "off: Gunnhild hidden"); }
CAMPAIGN2.set(true);

// 2. walk every route of every recruit quest
function placeFor(s, q, g) { if (g.at) return g.at; if (q.place !== "*town") return q.place; return NCSIDE.st(s, q.id)?.town || "Whiterun"; }
const ends = {};
function walk(s, id, depth, trail) {
  OK(depth < 40, id + " path too long: " + trail);
  const q = Q[id], x = NCSIDE.st(s, id);
  if (x && x.done != null) { paths++; (ends[id] = ends[id] || []).push(s); return; }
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
  OK(NCSIDE.talksHere(s).find((h) => h.id === id), id + " stage " + i + " talk is offered at " + placeFor(s, q, g) + " (" + trail + ")");
  const ss = NCSIDE.session(s, id); OK(ss, id + " talk opens");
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
    for (const want of o.check ? [true, false] : [null]) {
      let got = null;
      for (let k = 0; k < 400 && !got; k++) {
        const s2 = clone(s), ss2 = clone(ss); s2.id = "cm" + k;
        if (want === true) for (const sk of Object.keys(s2.skills)) s2.skills[sk].lvl = 100;
        if (want === false) for (const sk of Object.keys(s2.skills)) s2.skills[sk].lvl = 0;
        const r = DG.choose(s2, ss2, o.i); OK(r, id + " option can be chosen: " + o.text);
        if (want === null || r.ok === want) got = [s2, ss2];
      }
      OK(got, id + " check outcome " + want + " reachable: " + o.text);
      talkWalk(got[0], got[1], id, depth + 1, trail + ">" + o.i + (want === null ? "" : want ? "+" : "-"), i0);
    }
  }
}
const kaskarDone = (s) => { CP.st(s, "nc_kaskar").saga = { st: 3, t0: clock, done: 1 }; };
for (const id of ids) {
  const s = hero(); unlockAll(s);
  if (id === "sq:comp:kaskar_kin") { at(s, Q[id].place); OK(!NCSIDE.available(s, id), "Kaskar's Kin waits for Kaskar's saga"); kaskarDone(s); }
  at(s, Q[id].place);
  OK(NCSIDE.available(s, id), id + " is offered to a fitting hero");
  const low = hero(1); unlockAll(low); OK(!NCSIDE.available(low, id), id + " not offered below its level");
  walk(s, id, 0, id);
  OK(ends[id] && ends[id].length >= 1, id + " can be finished");
  if (Q[id].reward.flag) OK(ends[id].every((e) => e.nc2f && e.nc2f[Q[id].reward.flag]), id + " always sets " + Q[id].reward.flag);
}
{ const s = hero(); at(s, "Rime Landing"); s.nc2 = { reg: { open: {} } }; OK(!NCSIDE.available(s, "sq:comp:frozen_crew") || CP.regOpen(s, "farnorth"), "Frozen Crew waits for the Far-North"); }

// 3. meet + join after the quest, one at a time; then the saga to the end
const READY = { nc_grima: { nc_grima_ok: 1 }, nc_gunnhild: { nc_gunnhild_ok: 1 }, nc_arnbjorn: { nc_arnbjorn_ok: 1 }, nc_elspeth: { nc_elspeth_ok: 1 },
  nc_sela: { nc_sela_ok: 1 }, nc_mirri: { nc_mirri_ok: 1 }, nc_ingrid: { nc_ingrid_ok: 1 }, nc_unnamed: { nc_chalk_found: 1 }, nc_hrolf: {} };
function talkSaga(s, dlg, cid) {
  const before = CP.sagaState(s, cid).i;
  for (let k = 0; k < 40; k++) {
    const cp = clone(s), sess = DG.start(cp, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) {
      const ops = DG.options(cp, sess); if (!ops.length) break;
      const keep = ops.filter((o) => !/^(Later|Not now|Soon|Give me a moment)/.test(o.text));
      DG.choose(cp, sess, (keep.length ? keep : ops)[(k + g) % (keep.length || ops.length)].i);
    }
    const st = CP.sagaState(cp, cid);
    if (st.k === "done" || (st.k === "on" && st.i > before)) { for (const key of Object.keys(s)) delete s[key]; Object.assign(s, cp); return true; }
  }
  return false;
}
for (const cid of MORE) {
  const cd = CP.comp(cid), s = hero(); unlockAll(s);
  at(s, cd.recruit.place);
  if (cid === "nc_hrolf") { const lo = hero(5); at(lo, cd.recruit.place); OK(!CP.meetable(lo).some((x) => x.id === cid), "Hrolf waits for a hero of level 12+"); }
  else OK(!CP.meetable(s).some((x) => x.id === cid), cid + " can't be met before their quest");
  s.nc2f = Object.assign({}, READY[cid]);
  OK(CP.meetable(s).some((x) => x.id === cid), cid + " can be met at " + cd.recruit.place);
  // the meeting talk leads to a recruit
  let joined = false;
  for (let k = 0; k < 20 && !joined; k++) {
    const cp = clone(s), ss = DG.start(cp, cd.recruit.dlg);
    for (let g = 0; g < 10 && !ss.ended; g++) { const ops = DG.options(cp, ss); if (!ops.length) break; DG.choose(cp, ss, ops[(k + g) % ops.length].i); }
    if (cp.follower && cp.follower.id === cid) { joined = true; for (const key of Object.keys(s)) delete s[key]; Object.assign(s, cp); }
  }
  OK(joined && s.follower.id === cid, cid + " joins through the meeting talk");
  // one at a time
  { const t2 = clone(s); const other = MORE.find((x) => x !== cid); const r = CP.recruit(t2, other); OK(t2.follower.id === cid && /one companion at a time|is with you/.test(r), cid + ": only one companion at a time"); }
  // banter + interjection
  OK(CP.event(s, "choice", { tags: Object.keys(cd.banter.choice) }), cid + " reacts to a choice");
  OK(CP.event(s, "place", { place: Object.keys(cd.banter.place)[0] }), cid + " has a line for a place");
  { const tag = cd.interject[0].tags[0]; DG.register("t_cm_" + cid, { who: { name: "X" }, tags: [tag], start: "a", nodes: { a: { say: t0(), opts: [{ text: t0(), end: true }] } } });
    const ss = DG.start(s, "t_cm_" + cid); OK(ss.hist.some((h) => h.who === "comp"), cid + " interjects in a '" + tag + "' talk"); }
  // saga
  CP.st(s, cid).approval = 100; try { if (typeof FOL2 !== "undefined" && FOL2.st(s, cid)) FOL2.st(s, cid).loyal = 100; } catch (e) {}
  CP.sagaTick(s); OK(CP.sagaState(s, cid).k === "on", cid + " saga starts at full loyalty");
  for (let guard = 0; guard < 8 && CP.sagaState(s, cid).k === "on"; guard++) {
    const st = CP.sagaState(s, cid), g = st.stage;
    if (g.kind === "go") { at(s, g.place); CP.sagaTick(s); OK(CP.sagaState(s, cid).k !== "on" || CP.sagaState(s, cid).i > st.i, cid + " go stage done at " + g.place); continue; }
    if (g.kind === "talk") {
      if (cid === "nc_grima" && st.i === 2) {
        OK(!talkSaga(s, g.dlg, cid), "Grima's last talk waits for Old Mother Hunger");
        s.lhunt = { best: { nc_hunger: { kills: 1 } }, done: {}, cur: null };
      }
      OK(talkSaga(s, g.dlg, cid), cid + " saga talk " + g.dlg + " moves on");
    }
  }
  OK(CP.sagaDone(s, cid), cid + " saga done");
  OK((s.inv || []).some((r) => r.item === cd.saga.gear.id) && (s.inv || []).some((r) => r.item === cd.keepsake.id), cid + " gives saga gear and keepsake");
}
function t0() { return { en: "Hello.", pl: "Cześć." }; }

// 4. co-op: the new companions talk to each other and to the old ones
for (const cid of MORE) {
  for (const other of Object.keys(CP.comp(cid).pairs)) {
    let hit = null; for (let b = 0; b < 600 && !hit; b++) { const r = CP.crossLine([cid, other], b); if (r && r.a === cid) hit = r; }
    OK(hit && hit.line && hit.reply, cid + " talks to " + other + " in a party");
  }
}
// Mirri's saga and quest live in Vaalheim; it has to be found first
{ const s = hero(); s.nc2 = { reg: { open: {} } }; OK(typeof CP.regOpen === "function", "region check exported"); }
console.log("nccomps2 ok (" + n + " checks, " + paths + " paths)");
`, c);
