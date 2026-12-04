// No-softlock fuzzer. Plays the NEW campaign (CAMPAIGN2 on) and the LIVE game (switch off) with random-but-legal player
// choices for many seeds and, after every step, checks that nobody can get stuck:
//   - every active quest has a next action that exists and can be reached (a real place, a talk that is registered and
//     offered there, a dungeon that can be entered, a wait that ends)
//   - quest items can't be sold away
//   - the main story can always go on (a main act is running, or the letter is in the pack, or it's all done)
//   - no NaN / Infinity / "undefined" in the save; save -> load (G.migrate) keeps every quest record as it was
//   - the Journal lists every active quest
//   - a companion you parted ways with can be found again (their saga must not be lost)
// At the end of each seed a solver tries to FINISH every active side quest and move the main story on from the state
// the random player left behind (on a copy). Anything it can't do is a softlock.
// Every needed story flag (companion recruits, saga steps, leads) must be one that some content can set (static check).
//   node test_softlock.js            -> 200 seeds (CI)
//   FULL=1 node test_softlock.js     -> 2000 seeds
//   SEED=17 node test_softlock.js    -> one seed, verbose
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const SEEDS = process.env.SEED ? [+process.env.SEED] : Array.from({ length: process.env.FULL ? 2000 : 200 }, (_, i) => i + 1);
const VERBOSE = !!process.env.SEED;
const M = Object.create(Math);
let rngState = 1;
M.random = () => { rngState = (rngState + 0x6d2b79f5) | 0; let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const c = { console, Math: M, Date, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the new regions only join the world when the campaign is on while scripts load
c.__seed = (n) => { rngState = n * 2654435761 | 0; };
c.__SEEDS = SEEDS; c.__VERBOSE = VERBOSE;
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_/.test(f)) throw e; } }
vm.runInContext(`
NC2_FORCE = undefined; CAMPAIGN2.set(true);
let n = 0; const fails = []; const HARD = new Set();
const OK = (x, m) => { if (!x) throw new Error(m); n++; };
let clock = 2e6; G.now = () => clock;
const rnd = (k) => Math.floor(Math.random() * k), pickOne = (a) => a[rnd(a.length)], chance = (p) => Math.random() < p;
const clone = (o) => JSON.parse(JSON.stringify(o));
const isNight0 = G.isNight; let nightV = false; G.isNight = () => nightV;
const placeOK = (p) => !!(p && WORLD.places[p]);
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; if (typeof NCREG !== "undefined" && NCREG.lookAround) try { NCREG.lookAround(s, p); } catch (e) { /* no layer */ } };
/* can the hero walk/ride/sail there right now? (new-region layers open through the story) */
function reachable(s, p) {
  const q = WORLD.places[p]; if (!q) return false;
  const L = WORLD.layerOf ? WORLD.layerOf(q) : "skyrim";
  const open = (id) => typeof NCREG !== "undefined" && NCREG.isOpen(s, id);
  if (L === "deepvault") return open("deepvault") || open("lifts");
  if (L === "farnorth") return open("farnorth");
  if (L === "skyrim" && typeof NCREGIONS !== "undefined" && NCREGIONS.inValley && NCREGIONS.inValley(q)) return open("vaalheim");
  return true;
}
const strong = (s, rec) => { s.level = Math.max(s.level, rec); s.hpBonus = Math.max(s.hpBonus || 0, (s.level - 1) * 6); s.spBonus = Math.max(s.spBonus || 0, (s.level - 1) * 3); s.mpBonus = Math.max(s.mpBonus || 0, (s.level - 1) * 1); /* level-ups raise health, stamina, magicka like a player would */ for (const k of Object.keys(s.skills)) s.skills[k].lvl = Math.max(s.skills[k].lvl, 20 + rec * 2); G.setHealth(s, G.maxHealth(s), clock); s.dead = null; };
const tickAll = (s) => { try { NCSIDE.tick(s); } catch (e) {} try { if (typeof COMPANIONS !== "undefined") COMPANIONS.sagaTick(s); } catch (e) {} return QUESTS.check(s); };
const camp = (s) => CAMPAIGN2.on(s);

/* --------------------------------------------------------------- 0. static: every needed flag can be set somewhere */
(function staticFlags() {
  const settable = new Set(["midpoint", "ending", "epilogue", "endgame", "dragons", "legend"]);
  const scan = (x) => { if (!x || typeof x !== "object") return; if (Array.isArray(x)) return x.forEach(scan);
    if (typeof x.flag === "string" && !x.if && !x.need) settable.add(x.flag); for (const [k, v] of Object.entries(x)) if (k !== "if" && k !== "need" && k !== "cond") scan(v); };
  for (const t of Object.values(DIALOGUE2.TALKS || {})) scan(t);
  for (const q of Object.values(NCSIDE.Q)) { scan(q.reward); scan(q.ways); }
  for (const d of Object.values(NCQ.DEFS)) for (const g of d.stages || []) { if (g.obj && g.obj.done) settable.add(g.obj.done); scan(g.reward); }
  for (const d of Object.values(NCQ.DEFS)) { settable.add(d.id + "_done"); (d.stages || []).forEach((g, i) => { settable.add(d.id + ":" + i); for (const f of (g.reward && g.reward.flags) || []) settable.add(f); if (g.obj && g.obj.flag) settable.add(g.obj.flag); }); }
  for (const m of fs_src.matchAll(/flags:\\s*\\[([^\\]]*)\\]/g)) for (const f of m[1].matchAll(/["']([a-z0-9_:]+)["']/gi)) settable.add(f[1]);
  const src = fs_src; for (const m of src.matchAll(/nc2f(?:\\.([a-z0-9_]+)|\\[\\s*["'\`]([a-z0-9_:]+)["'\`]\\s*\\])\\s*=(?!=)/gi)) settable.add(m[1] || m[2]);
  for (const m of src.matchAll(/setFlag\\(\\s*\\w+\\s*,\\s*["']([a-z0-9_:]+)["']/gi)) settable.add(m[1]);
  const need = [];
  const scanNeed = (x, where) => { if (!x || typeof x !== "object") return; if (Array.isArray(x)) return x.forEach((y) => scanNeed(y, where));
    if (typeof x.flag === "string") need.push([x.flag, where]); for (const k of ["any", "all", "not"]) if (x[k]) scanNeed(x[k], where); };
  for (const cdef of (typeof COMPDATA !== "undefined" ? COMPDATA.LIST : []) || []) {
    if (/sample/i.test(cdef.id + JSON.stringify(cdef.name || ""))) continue;
    if (cdef.recruit && cdef.recruit.need) scanNeed(cdef.recruit.need, cdef.id + " recruit");
    for (const g of (cdef.saga && cdef.saga.stages) || []) if (g.kind === "flag") need.push([g.flag, cdef.id + " saga"]);
  }
  for (const d of Object.values(NCQ.DEFS)) if (d.hook && d.hook.need) scanNeed(d.hook.need, d.id + " lead");
  for (const [f, where] of need) { const ok = settable.has(f) || settable.has(f.replace(/^quest:/, "")); if (!ok) fails.push("static: " + where + " waits on flag '" + f + "' that nothing sets"); n++; }
})();

/* --------------------------------------------------------------- talks: random walk / walk-until */
const pickOpt = (ops) => { const keep = ops.filter((o) => !/^(Not now|Later|Not yet|Leave|Keep it a while)/i.test(o.text)); return pickOne(keep.length && chance(0.85) ? keep : ops); };
function talkRandom(s, dlg) {
  if (!DIALOGUE2.get(dlg)) return false;
  const sess = DIALOGUE2.start(s, dlg); if (!sess) return false;
  for (let g = 0; g < 24 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); if (!ops.length) break; DIALOGUE2.choose(s, sess, pickOpt(ops).i); }
  return true;
}
/* try a talk on copies until test(copy) is true; then keep that copy's state */
function talkUntil(s, open, test, tries = 50) {
  for (let k = 0; k < tries; k++) {
    const cp = clone(s); const dlg = open(cp); if (!dlg) return false;
    const sess = DIALOGUE2.start(cp, dlg); if (!sess) return false;
    for (let g = 0; g < 24 && !sess.ended; g++) { const ops = DIALOGUE2.options(cp, sess); if (!ops.length) break; DIALOGUE2.choose(cp, sess, pickOpt(ops).i); }
    if (test(cp)) { for (const key of Object.keys(s)) delete s[key]; Object.assign(s, cp); return true; }
  }
  return false;
}

/* --------------------------------------------------------------- what each active quest needs next */
function sideNext(s, id) {
  const q = NCSIDE.Q[id], v = s.ncsq[id], g = q.stages[v.st];
  if (!g) return { err: "stage " + v.st + " doesn't exist" };
  if (g.talk) { const p = g.at || (q.place === "*town" ? v.town : q.place); if (!DIALOGUE2.get(NCSIDE.tid(id, g.talk))) return { err: "talk " + g.talk + " isn't registered" }; if (!placeOK(p)) return { err: "talk place '" + p + "' doesn't exist" }; return { talk: p }; }
  if (g.go) return placeOK(g.go) ? { go: g.go } : { err: "go place '" + g.go + "' doesn't exist" };
  if (g.clear) return placeOK(g.clear) && DUNGEONS.enterable(g.clear) ? { clear: g.clear } : { err: "'" + g.clear + "' isn't an enterable dungeon" };
  if (g.wait) return g.wait > 0 && g.wait < 30 * 86400 ? { wait: g.wait } : { err: "wait of " + g.wait + "s never ends" };
  return { err: "stage " + v.st + " has no objective" };
}
function mainNext(s, id) {
  const v = s.quests[id], st = QUESTS.L[id].stages[v.stage];
  if (!st) return { err: id + " stage " + v.stage + " doesn't exist" };
  const o = st.obj || {};
  for (const k of ["go", "clear", "talk"]) if (o[k] && !placeOK(o[k])) return { err: id + "#" + v.stage + " " + k + " place '" + o[k] + "' doesn't exist" };
  if (o.dlg && !DIALOGUE2.get(o.dlg)) return { err: id + "#" + v.stage + " talk " + o.dlg + " isn't registered" };
  return { o };
}

/* --------------------------------------------------------------- invariants after every step */
function bad(x, p = "s", out = []) {
  if (out.length > 3) return out;
  if (typeof x === "number" && !Number.isFinite(x)) out.push(p + " = " + x);
  else if (x === "undefined" || x === "NaN") out.push(p + ' = "' + x + '"');
  else if (Array.isArray(x)) x.forEach((y, i) => { if (y === undefined) out.push(p + "[" + i + "] = undefined"); else bad(y, p + "[" + i + "]", out); });
  else if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) bad(y, p + "." + k, out);
  return out;
}
const QKEYS = ["quests", "ncsq", "nc2f", "companions", "follower", "jobs"];
const qpart = (s) => JSON.stringify(QKEYS.map((k) => s[k] ?? null));
function invariants(s, where) {
  const b = bad(s); OK(!b.length, where + ": bad values in the save: " + b.join(", "));
  const s2 = clone(s); G.migrate(s2); tickAll(s2); const s1 = clone(s); tickAll(s1);
  OK(qpart(s1) === qpart(s2), where + ": save -> load changes the quest records");
  if (camp(s)) {
    const tasks = NCSIDE.tasks(s).map((t) => t.key);
    for (const [id, v] of Object.entries(s.ncsq || {})) {
      if (v.done != null || !NCSIDE.Q[id]) continue;
      const nx = sideNext(s, id); OK(!nx.err, where + ": side quest " + id + ": " + nx.err);
      OK(tasks.includes("ncsq:" + id), where + ": side quest " + id + " is missing from the Journal");
      if (nx.talk && s.location === nx.talk && !s.trip && !s.dungeon) OK(NCSIDE.talksHere(s).some((h) => h.id === id), where + ": side quest " + id + "'s talk isn't offered at " + nx.talk);
    }
  }
  const act = QUESTS.active(s);
  for (const [id, v] of Object.entries(s.quests || {})) {
    if (v.done || !QUESTS.L[id] || (typeof NCRETIRE !== "undefined" && NCRETIRE.retired(s, id))) continue;
    const nx = mainNext(s, id); OK(!nx.err, where + ": " + nx.err);
    OK(act.some((a) => a.id === id), where + ": quest " + id + " is missing from the Journal");
  }
  // the main story can always go on
  if (camp(s)) {
    if ((s.level || 1) >= 5 && !(s.intro && !s.intro.done)) {
      const acts = Object.keys(NCQ.DEFS).filter((k) => NCSTORY.MAIN === k || /^nc_act\\d$|^nc_epilogue$/.test(k));
      const running = acts.some((k) => s.quests[k] && !s.quests[k].done), all = s.nc2f && s.nc2f.epilogue && s.quests.nc_epilogue && s.quests.nc_epilogue.done;
      OK(running || all || NCSTORY.hasLetter(s) || (s.nc2f && s.nc2f.ending), where + ": no main act running, no letter, story not over (main story blocked)");
    }
  } else if (!(s.quests.opening && !s.quests.opening.done)) OK(s.quests.main, where + ": live main quest missing");
  // quest items can't be sold away
  for (const r of s.inv || []) { const it = D.ITEMS[r.item]; if (!it || !(it.ncsq || it.quest)) continue;
    const cp = clone(s); cp.location = "Whiterun"; const msg = G.sell(cp, r.id, 1, Math.floor(clock / 86400) * 86400 + 12 * 3600);
    OK(cp.inv.some((x) => x.id === r.id && x.qty === r.qty), where + ": quest item " + r.item + " can be sold (" + msg + ")"); }
  // a companion you parted with can be found again
  if (camp(s) && s.companions && s.companions.met) for (const [id, st] of Object.entries(s.companions.met)) {
    if (!st.rec || (s.follower && s.follower.id === id)) continue;
    OK(COMPANIONS.findable && placeOK(COMPANIONS.findable(s, id)) && reachable(s, COMPANIONS.findable(s, id)), where + ": companion " + id + " left the party and can never be found again" + (st.saga && !st.saga.done ? " (saga stuck)" : ""));
  }
}

/* --------------------------------------------------------------- solvers (used by actions and the end check) */
function solveSide(s, id, maxSteps = 14) {
  for (let k = 0; k < maxSteps; k++) {
    const v = s.ncsq[id]; if (!v) return "abandoned"; if (v.done != null) return "done";
    const nx = sideNext(s, id); if (nx.err) return nx.err;
    const pl = nx.talk || nx.go || nx.clear;
    if (pl && !reachable(s, pl)) return "needs '" + pl + "' which can't be reached yet";
    if (nx.talk) { at(s, nx.talk); const before = v.st;
      const ok = talkUntil(s, (cp) => { const h = NCSIDE.talksHere(cp).find((x) => x.id === id); return h ? h.talk : null; }, (cp) => !cp.ncsq[id] || cp.ncsq[id].done != null || cp.ncsq[id].st !== before);
      if (!ok) return "talk at " + nx.talk + " never moves on (stage " + before + ")"; continue; }
    if (nx.go) { at(s, nx.go); NCSIDE.tick(s); continue; }
    if (nx.clear) { clock += 60; s.cleared = s.cleared || {}; s.cleared[nx.clear] = clock; NCSIDE.tick(s); continue; }
    if (nx.wait) { clock += nx.wait + 1; NCSIDE.tick(s); continue; }
  }
  return s.ncsq[id] && s.ncsq[id].done != null ? "done" : "didn't finish in " + maxSteps + " steps (loop?)";
}
const REMEMBER = [[1], [5], [3, { hearths: 3 }], [12, { holds: 3 }], [20, { holds: 4 }]];
function remember(s, want, opts = {}) {
  const sites = NCREM.sites(); let guard = 0;
  for (const [k, fn] of [["hearths", "relight"], ["inns", "retell"], ["murals", "restore"]]) for (const p of sites[k]) {
    const sc = NCREM.score(s);
    if (sc.total >= want && (!opts.holds || Object.keys(sc.byHold).length >= opts.holds) && (!opts.hearths || sc.hearths >= opts.hearths)) return;
    if (++guard > 400) return; if (k === "hearths") G.give(s, "mat_firewood", 1); try { NCREM[fn](s, p); } catch (e) {}
  }
}
/* a job for someone in one of the town's districts, done the way a player does it: take it, go / bring, hand it in */
function districtJob(s, town) {
  if (typeof TDIST === "undefined") return false;
  for (const id of TDIST.BY_TOWN[town] || []) {
    const r = TDIST.take(s, id); if (!r || !r.ok) continue;
    const t = s.tdist.t[id]; if (t.type === "bring") G.give(s, t.item, t.n); else t.reached = true;
    const h = TDIST.handIn(s, id); if (h && h.ok) return true; TDIST.abandon(s, id);
  }
  return false;
}
/* a story trail the way a player walks it: stop in the wilds near the place, the prints turn up (HUNTMOD.spawn), follow them
   to the end (HUNTMOD.found), fight what waits there; the win goes through engine.js's beast loot (HUNTMOD.fightCarcass) */
function storyTrail(s, place, lvl) {
  const P = WORLD.places[place]; if (!P) return false;
  for (const [dx, dy] of [[-70, 0], [70, 0], [0, -70], [0, 70], [-50, -50], [50, 50], [-50, 50], [50, -50], [-110, 0], [110, 0]]) {
    s.location = null; s.trip = null; s.dungeon = null; s.x = P[0] + dx / 1000; s.y = P[1] + dy / 700;
    if (!HUNTMOD.storyFor(s)) continue;
    const tr = HUNTMOD.spawn(s, clock); if (!tr || !tr.sk) continue;
    s.x = tr.tx; s.y = tr.ty; const e = HUNTMOD.found(s); if (!e) continue;
    strong(s, lvl); const f = new G.Fight(s, e, null, clock); f.run({ t: clock, trySneak: false }); f.apply(clock);
    if (f.won && f.hp > 0) { HUNTMOD.fightCarcass(s, e); at(s, place); return true; }
  }
  at(s, place); return false;
}
/* one step of a main quest. weak=true: fight at whatever level the hero has (may lose) */
function stepMain(s, id, weak) {
  const v = s.quests[id], before = v.stage, nx = mainNext(s, id); if (nx.err) return nx.err;
  const o = nx.o, d = NCQ.DEFS[id] ? NCQ.DEFS[id].stages[v.stage].obj : null;
  const where = o.talk || o.go || o.clear;
  if (where && !reachable(s, where)) return "needs '" + where + "' which can't be reached";
  if (where) at(s, where);
  nightV = !!(NCQ.DEFS[id] && NCQ.DEFS[id].stages[v.stage].night);
  try {
    if (o.dlg) { if (!talkUntil(s, () => o.dlg, (cp) => cp.nc2f && cp.nc2f[d.done])) return id + "#" + before + " talk never sets " + (d && d.done); }
    else if (o.fight) { const rec = QUESTS.recOf(id, before) || 5;
      // at the recommended level first; if that keeps failing, the player can always level up (+5, +10): only then is it stuck
      for (const [extra, tries] of weak ? [[0, 1]] : [[0, 25], [5, 10], [10, 10]]) {
        for (let k = 0; k < tries && s.quests[id].stage === before && !s.quests[id].done; k++) { if (!weak) strong(s, rec + extra); clock += 3 * 3600; const rr = QUESTS.talk(s, id, clock); if (__VERBOSE && k === tries - 1) console.log("DBGF", id, before, extra, s.race, rr.text, G.maxHealth(s), G.curHealth(s, clock), JSON.stringify(s.follower), (rr.fight && rr.fight.e) ? [rr.fight.e.health, rr.fight.e.damage] : ""); }
        if (s.quests[id].done || s.quests[id].stage > before) { if (extra && !weak) HARD.add(id + "#" + before + " (" + s.race + ", won only at level " + (rec + extra) + " vs recommended " + rec + ")"); break; }
      } }
    else if (o.talk) { strong(s, QUESTS.recOf(id, before) || 5); QUESTS.talk(s, id, clock); }
    else if (o.clear) { clock += 60; s.cleared = s.cleared || {}; s.cleared[o.clear] = clock; }
    else if (!o.go) { for (const [want, opts] of REMEMBER) { remember(s, Math.max(want, 0), opts || {}); tickAll(s); if (s.quests[id].done || s.quests[id].stage > before) break; } }
    // [story polish] "do a job for someone in this town's districts" (towndistricts.js): done the way a player does it
    if (typeof o.test === "function" && o.at && typeof TDIST !== "undefined" && (TDIST.BY_TOWN[o.at] || []).length)
      for (let k = 0; k < 8 && !s.quests[id].done && s.quests[id].stage === before && !o.test(s); k++) { at(s, o.at); districtJob(s, o.at); clock += 3600; tickAll(s); }
    // [story round 2] a story trail (huntmod.js addStory, e.g. Act II's troll trail): stop in the hills, follow the prints, win the fight at the end
    if (typeof o.test === "function" && o.at && typeof HUNTMOD !== "undefined")
      for (let k = 0; k < 4 && !s.quests[id].done && s.quests[id].stage === before && !o.test(s); k++) { storyTrail(s, o.at, QUESTS.recOf(id, before) || 14); clock += 3600; tickAll(s); }
    // [story round 2] "go in and clear it" told by a test (Act IV's vault in Orotheim): clear the dungeon at that place
    if (typeof o.test === "function" && o.at && !s.quests[id].done && s.quests[id].stage === before && !o.test(s) && typeof DUNGEONS !== "undefined" && DUNGEONS.enterable(o.at)) {
      clock += 60; s.cleared = s.cleared || {}; s.cleared[o.at] = clock; tickAll(s); }
    // [story polish] "sleep one night" (Act VI, The Night Before): rent the inn's room in that town
    if (typeof o.test === "function" && o.at && !s.quests[id].done && s.quests[id].stage === before && !o.test(s) && typeof TOWNS !== "undefined" && TOWNS.rentRoom) {
      at(s, o.at); clock += 3600; s.gold += 100; TOWNS.rentRoom(s, clock); tickAll(s); }
    tickAll(s);
  } finally { nightV = false; }
  return s.quests[id].done || s.quests[id].stage > before ? "ok" : weak ? "lost" : id + "#" + before + " doesn't move on (" + JSON.stringify(Object.keys(o)) + ")";
}

/* --------------------------------------------------------------- checkpoints: the whole story once, snapshots along the way */
const hero = (id = "fz", race) => { const s = G.newSave(id, "Fuzz", race || pickOne(["nord", "imperial", "khajiit", "dunmer", "breton", "orc"])); s.id = id; s.level = 1; s.gold = 300; delete s.intro; at(s, "Riverwood"); return s; };
const SNAP = [];
(function () {
  __seed(9999); const s = hero("ck", "nord"); s.level = 5; tickAll(s);
  const ACTS = ["nc_act1", "nc_act2", "nc_act3", "nc_act4", "nc_act5", "nc_act6", "nc_epilogue"];
  for (let guard = 0; guard < 220 && !(s.quests.nc_epilogue && s.quests.nc_epilogue.done); guard++) {
    if (guard % 9 === 0) SNAP.push(clone(s));
    const id = ACTS.find((a) => s.quests[a] && !s.quests[a].done); if (!id) break;
    const r = stepMain(s, id, false); if (r !== "ok") { fails.push("checkpoints: " + r); break; }
  }
  SNAP.push(clone(s));
})();
if (SNAP.length <= 8) { console.log(fails.join("\\n")); throw new Error("story checkpoints: " + SNAP.length); }

/* --------------------------------------------------------------- random-but-legal actions */
const sideIds = () => Object.keys(NCSIDE.Q);
function targets(s) {
  const out = [];
  for (const [id, v] of Object.entries(s.ncsq || {})) if (v.done == null && NCSIDE.Q[id]) { const nx = sideNext(s, id); const p = nx.talk || nx.go || nx.clear; if (p) out.push(p); }
  for (const a of QUESTS.active(s)) { const o = (a.st && a.st.obj) || {}; const p = o.talk || o.go || o.clear; if (p) out.push(p); }
  for (const id of sideIds()) if (NCSIDE.available(s, id) && NCSIDE.Q[id].place !== "*town") out.push(NCSIDE.Q[id].place);
  if (typeof COMPDATA !== "undefined") for (const cd of COMPDATA.LIST) if (cd.recruit && cd.recruit.place) out.push(cd.recruit.place);
  return out.filter((p) => placeOK(p) && reachable(s, p));
}
const towns = Object.keys(WORLD.places).filter((p) => ["city", "town"].includes(WORLD.places[p][2]));
const ACTIONS = [
  [6, "travel", (s) => { const ts = targets(s); const p = ts.length && chance(0.7) ? pickOne(ts) : pickOne(Object.keys(WORLD.places).filter((q) => reachable(s, q))); at(s, p); tickAll(s); return p; }],
  [7, "talk", (s) => {
    const hs = [...(camp(s) ? NCSIDE.talksHere(s).map((h) => h.talk) : [])];
    if (camp(s)) { const t = NCSTORY.talkHere(s); if (t) hs.push(t.dlg); if (typeof COMPANIONS !== "undefined") for (const cd of COMPANIONS.meetable(s)) if (cd.recruit && cd.recruit.dlg) hs.push(cd.recruit.dlg); }
    if (!hs.length) return "nobody";
    const d = pickOne(hs); const h = NCSIDE.talksHere(s).find((x) => x.talk === d); if (h && h.fresh) NCSIDE.startQ(s, h.id);
    talkRandom(s, d); tickAll(s); return d; }],
  [5, "side-objective", (s) => {
    const act = Object.entries(s.ncsq || {}).filter(([id, v]) => v.done == null && NCSIDE.Q[id]); if (!act.length) return "none";
    const [id] = pickOne(act), nx = sideNext(s, id);
    if (nx.go && reachable(s, nx.go)) at(s, nx.go); else if (nx.clear && reachable(s, nx.clear)) { clock += 60; (s.cleared = s.cleared || {})[nx.clear] = clock; } else if (nx.wait) clock += nx.wait + 1;
    tickAll(s); return id; }],
  [2, "abandon", (s) => { const act = Object.entries(s.ncsq || {}).filter(([, v]) => v.done == null); if (!act.length) return "none"; const [id] = pickOne(act); NCSIDE.abandon(s, id);
    OK(!s.ncsq[id] || NCSIDE.available(s, id) || (s.level || 1) < (NCSIDE.Q[id].level || 1), "abandoned " + id + " can't be taken again"); return id; }],
  [4, "time", (s) => { clock += rnd(4) * 86400 + rnd(86400); tickAll(s); return "ok"; }],
  [3, "level", (s) => { s.level = Math.min(60, (s.level || 1) + rnd(4)); for (const k of Object.keys(s.skills)) if (chance(0.3)) s.skills[k].lvl = Math.min(100, s.skills[k].lvl + rnd(15)); tickAll(s); return s.level; }],
  [2, "lose-fight", (s) => { try { G.die(s, pickOne(["Bandit Chief", "Draugr Deathlord", "Frost Troll"]), clock, true); } catch (e) { return "no-die"; } G.setHealth(s, G.maxHealth(s), clock); s.dead = null; tickAll(s); return "ok"; }],
  [2, "sell", (s) => { const t = pickOne(towns.filter((p) => reachable(s, p))); at(s, t); const r = pickOne(s.inv || []); if (!r) return "empty"; const it = D.ITEMS[r.item]; const before = JSON.stringify(s.inv); const msg = G.sell(s, r.id, 1, clock + 10 * 3600);
    if (it && (it.ncsq || it.quest || it.ncq)) OK(JSON.stringify(s.inv) === before, "quest item " + r.item + " was sold: " + msg); return r.item; }],
  [2, "companion", (s) => { if (s.follower && chance(0.5)) { TOWNS.dismiss(s); return "dismissed"; }
    if (camp(s) && typeof COMPANIONS !== "undefined") { const m = COMPANIONS.meetable(s); if (m.length && !s.follower) { COMPANIONS.recruit(s, pickOne(m).id); return "recruited"; }
      if (!s.follower && COMPANIONS.rejoin) for (const [id, st] of Object.entries((s.companions && s.companions.met) || {})) if (st.rec && COMPANIONS.findable(s, id)) { const p = COMPANIONS.findable(s, id); if (typeof p === "string" && reachable(s, p)) { at(s, p); COMPANIONS.rejoin(s, id); return "rejoined " + id; } } }
    return "none"; }],
  [5, "story", (s) => { const ACTS = Object.keys(NCQ.DEFS).filter((k) => /^nc_act\\d$|^nc_epilogue$/.test(k)); const id = (camp(s) ? ACTS : ["main"]).find((a) => s.quests[a] && !s.quests[a].done);
    if (!id) { if (camp(s) && NCSTORY.hasLetter(s)) { NCSTORY.readLetter(s); tickAll(s); return "letter"; } return "none"; }
    if (!camp(s) && !NCQ.DEFS[id]) { const o = (QUESTS.L[id].stages[s.quests[id].stage] || {}).obj || {}; if (!(o.go || o.clear || o.talk)) return "skip"; }
    return stepMain(s, id, chance(0.4)); }],
];
const WSUM = ACTIONS.reduce((a, x) => a + x[0], 0);
const pickAction = () => { let r = rnd(WSUM); for (const a of ACTIONS) { if ((r -= a[0]) < 0) return a; } return ACTIONS[0]; };

/* --------------------------------------------------------------- the end check: can everything still be finished? */
function endCheck(s, tag) {
  for (const [id, v] of Object.entries(s.ncsq || {})) {
    if (v.done != null || !NCSIDE.Q[id] || !camp(s)) continue;
    const cp = clone(s); strong(cp, Math.max(cp.level, NCSIDE.Q[id].level || 1));
    const r = solveSide(cp, id);
    if (r === "done") { n++; continue; }
    if (/can't be reached yet/.test(r)) { // fine only if the quest could not have been taken without the region (giver in the same locked layer is fine too)
      const giverOk = NCSIDE.Q[id].place === "*town" || reachable(s, NCSIDE.Q[id].place);
      if (__VERBOSE) console.log("DBG", id, JSON.stringify(s.nc2 && s.nc2.reg), s.location, JSON.stringify(s.ncsq[id]), s.quests.nc_act5 && JSON.stringify(s.quests.nc_act5));
    OK(!giverOk, tag + ": side quest " + id + " " + r + " (giver reachable, target not)"); continue; }
    OK(false, tag + ": side quest " + id + ": " + r);
  }
  // quests on offer right now must be finishable too (a few per seed)
  if (camp(s)) {
    const offer = sideIds().filter((id) => NCSIDE.available(s, id) && NCSIDE.Q[id].place !== "*town" && reachable(s, NCSIDE.Q[id].place));
    for (let k = 0; k < 3 && offer.length; k++) {
      const id = offer.splice(rnd(offer.length), 1)[0]; const cp = clone(s); strong(cp, Math.max(cp.level, NCSIDE.Q[id].level || 1));
      at(cp, NCSIDE.Q[id].place); OK(NCSIDE.talksHere(cp).some((h) => h.id === id && h.fresh), tag + ": offered quest " + id + " isn't offered at its giver");
      NCSIDE.startQ(cp, id); const r = solveSide(cp, id);
      OK(r === "done", tag + ": offered quest " + id + ": " + r);
    }
  }
  const ACTS = camp(s) ? Object.keys(NCQ.DEFS).filter((k) => /^nc_act\\d$|^nc_epilogue$/.test(k)) : [];
  const id = ACTS.find((a) => s.quests[a] && !s.quests[a].done);
  if (id) { const cp = clone(s); for (let k = 0; k < 3 && cp.quests[id] && !cp.quests[id].done; k++) { const r = stepMain(cp, id, false); OK(r === "ok", tag + ": main story stuck: " + r); } }
  // the live game: its main quest / guild lines move on from here (go / clear / talk stages; flag stages are other tests')
  if (!camp(s)) for (const a of QUESTS.active(s)) {
    const o = ((QUESTS.L[a.id].stages[a.stage] || {}).obj) || {}; if (!(o.go || o.clear || o.talk) || typeof o.test === "function" || o.masks) continue;
    const cp = clone(s); strong(cp, Math.max(cp.level, QUESTS.recOf(a.id, a.stage) || 1)); const r = stepMain(cp, a.id, false);
    OK(r === "ok", tag + ": live quest " + a.id + " stuck: " + r);
  }
  // a companion's saga can be walked from here
  if (camp(s) && s.follower && COMPANIONS.isComp(s.follower.id)) {
    const cp = clone(s), cid = cp.follower.id;
    for (let k = 0; k < 6; k++) {
      const ss = COMPANIONS.sagaState(cp, cid); if (ss.k === "open") { COMPANIONS.sagaStart(cp, cid); continue; } if (ss.k !== "on") break;
      const g = ss.stage, before = ss.i;
      if (g.kind === "go" || g.kind === "clear") { OK(placeOK(g.place), tag + ": " + cid + " saga place '" + g.place + "' doesn't exist"); if (!reachable(cp, g.place)) break; at(cp, g.place); if (g.kind === "clear") { clock += 60; (cp.cleared = cp.cleared || {})[g.place] = clock; } }
      else if (g.kind === "loyal") COMPANIONS.addLoyalty(cp, cid, 100);
      else if (g.kind === "talk") { OK(DIALOGUE2.get(g.dlg), tag + ": " + cid + " saga talk missing"); if (g.place) at(cp, g.place); talkUntil(cp, () => g.dlg, (c2) => COMPANIONS.sagaState(c2, cid).i !== before || COMPANIONS.sagaState(c2, cid).k === "done"); }
      else if (g.kind === "flag") break;   // waits on other content (static check above)
      COMPANIONS.sagaTick(cp);
      const ns = COMPANIONS.sagaState(cp, cid);
      OK(ns.k === "done" || ns.i !== before, tag + ": " + cid + " saga stage " + before + " (" + g.kind + ") doesn't move on");
    }
  }
  if (camp(s) && s.follower && COMPANIONS.isComp(s.follower.id)) {
    const cid = s.follower.id, ss = COMPANIONS.sagaState(s, cid);
    if (ss.k === "on") { const g = ss.stage; const p = g.place; if (p) OK(placeOK(p), tag + ": " + cid + " saga stage place '" + p + "' doesn't exist"); if (g.dlg) OK(DIALOGUE2.get(g.dlg), tag + ": " + cid + " saga talk " + g.dlg + " isn't registered"); }
  }
}

/* --------------------------------------------------------------- regressions (stuck cases this fuzzer found) */
(function regressions() {
  CAMPAIGN2.set(true);
  // 1. a recruited companion you part ways with waits in a town and can travel with you again (their saga isn't lost)
  for (const cd of COMPDATA.LIST) {
    if (/sample/i.test(cd.id)) continue;
    const s = hero("rg_" + cd.id, "nord"); s.level = 30; s.companions = { met: {}, active: null };
    COMPANIONS.recruit(s, cd.id); OK(s.follower && s.follower.id === cd.id, cd.id + " joins");
    const msg = TOWNS.dismiss(s); const p = COMPANIONS.findable(s, cd.id);
    OK(!s.follower && placeOK(p) && ["city", "town"].includes(WORLD.places[p][2]), cd.id + " waits in a town after parting: " + p);
    OK(msg.includes(p), cd.id + " parting line says where: " + msg);
    if (s.location !== p) OK(!COMPANIONS.waiting(s).some((c) => c.id === cd.id), cd.id + " isn't waiting where you stand");
    at(s, p); OK(COMPANIONS.waiting(s).some((c) => c.id === cd.id), cd.id + " is found in " + p);
    COMPANIONS.rejoin(s, cd.id); OK(s.follower && s.follower.id === cd.id, cd.id + " travels with you again");
  }
  // 2. quest things never leave you: a merchant won't take them (story rings, pages, the Golden Claw...)
  const s = hero("rg_items", "nord"); at(s, "Whiterun");
  for (const [id, it] of Object.entries(D.ITEMS)) if (it.quest || it.ncsq) {
    const row = G.give(s, id, 1); const msg = G.sell(s, row, 1, 2e6 + 12 * 3600);
    OK(s.inv.some((r) => r.id === row), "quest item " + id + " can't be sold (" + msg + ")");
  }
  // 3. every companion's saga can be walked from the first talk to the end (talk / go / clear / loyal / flag stages)
  for (const cd of COMPDATA.LIST) {
    if (!cd.saga || /sample/i.test(cd.id)) continue;
    const s2 = hero("sg_" + cd.id, "nord"); s2.level = 40; s2.companions = { met: {}, active: null }; s2.nc2f = s2.nc2f || {};
    s2.nc2f.nc_grima_hunger = 1;   // Grima's last talk waits on the Lodge contract kill (covered by test_ncjobs)
    COMPANIONS.recruit(s2, cd.id); COMPANIONS.addLoyalty(s2, cd.id, 100); COMPANIONS.sagaTick(s2);
    for (let k = 0; k < 8; k++) {
      const ss = COMPANIONS.sagaState(s2, cd.id); if (ss.k === "done") break;
      if (ss.k === "open") { COMPANIONS.sagaStart(s2, cd.id); continue; }
      OK(ss.k === "on", cd.id + " saga is running: " + ss.k);
      const g = ss.stage, before = ss.i;
      if (g.kind === "go" || g.kind === "clear") { OK(placeOK(g.place), cd.id + " saga place " + g.place); at(s2, g.place); if (g.kind === "clear") { clock += 60; (s2.cleared = s2.cleared || {})[g.place] = clock; } }
      else if (g.kind === "loyal") COMPANIONS.addLoyalty(s2, cd.id, 100);
      else if (g.kind === "flag") s2.nc2f[g.flag] = 1;   // set by other content (static flag check)
      else if (g.kind === "talk") { OK(DIALOGUE2.get(g.dlg), cd.id + " saga talk " + g.dlg); if (g.place) at(s2, g.place);
        OK(talkUntil(s2, () => g.dlg, (c2) => COMPANIONS.sagaState(c2, cd.id).k === "done" || COMPANIONS.sagaState(c2, cd.id).i !== before, 60), cd.id + " saga talk " + g.dlg + " (stage " + before + ") never moves the saga on"); }
      COMPANIONS.sagaTick(s2);
      const ns = COMPANIONS.sagaState(s2, cd.id); OK(ns.k === "done" || ns.i > before, cd.id + " saga stage " + before + " (" + g.kind + ") moves on");
    }
    OK(COMPANIONS.sagaState(s2, cd.id).k === "done", cd.id + " saga can be finished");
  }
})();


/* --------------------------------------------------------------- run the seeds */
let steps = 0; const byKind = {};
for (const seed of __SEEDS) {
  __seed(seed);
  const live = seed % 4 === 0;
  CAMPAIGN2.set(!live);
  let s;
  if (live) { s = hero("live" + seed); s.level = 1 + rnd(30); QUESTS.ensure(s); }
  else if (chance(0.15)) { s = hero("fresh" + seed); s.level = 1 + rnd(8); }
  else { s = clone(pickOne(SNAP)); s.id = "fz" + seed; }
  clock = 2e6 + seed * 7919; tickAll(s);
  const log = [];
  try {
    invariants(s, "seed " + seed + " start");
    for (let k = 0; k < (process.env.FULL ? 60 : 40); k++) {
      const [, kind, fn] = pickAction(); byKind[kind] = (byKind[kind] || 0) + 1;
      const what = fn(s); log.push(kind + ":" + what); steps++;
      invariants(s, "seed " + seed + " step " + k + " (" + kind + " " + what + ")");
    }
    endCheck(s, "seed " + seed + " end");
  } catch (e) {
    fails.push((live ? "[live] " : "[campaign] ") + e.message + (__VERBOSE ? "\\n   path: " + log.join(" | ") : "   (SEED=" + seed + " for the path)"));
  }
}
G.isNight = isNight0;
const uniq = [...new Set(fails.map((f) => f.replace(/seed \\d+ (step \\d+ )?/, "").replace(/\\(SEED=\\d+.*$/, "")))];
if (fails.length) { console.log(uniq.slice(0, 40).map((u) => u + "  <- e.g. " + (fails.find((f) => f.replace(/seed \\d+ (step \\d+ )?/, "").replace(/\\(SEED=\\d+.*$/, "") === u).match(/SEED=(\\d+)/) || [])[1]).join("\\n")); console.log(fails.length + " FAILED (" + uniq.length + " distinct), " + __SEEDS.length + " seeds, " + steps + " steps"); process.exitCode = 1; }
if (HARD.size) console.log("note (balance, not stuck): " + [...HARD].slice(0, 12).join("; "));
if (!fails.length) console.log("softlock ok (" + n + " checks, " + __SEEDS.length + " seeds, " + steps + " steps; " + JSON.stringify(byKind) + ")");
`, Object.assign(c, { fs_src: fs.readdirSync(W).filter((f) => /^nc_|^comp|^dialogue2/.test(f) && f.endsWith(".js")).map((f) => fs.readFileSync(W + f, "utf8")).join("\n") }));
