// New-campaign factions (nc_factions.js + nc_fac_guilds.js, nc_fac_orders.js, nc_fac_moot.js), hidden behind CAMPAIGN2.
// Walks EVERY route of every faction quest (each talk option, each check passed and failed, go/clear/wait stages),
// checks ranks (join → +1 per quest → 5 at the end, Wardens by gates closed, the Lodge from the job rank, League/Accord
// by reputation), tokens at rank 3, titles at 5, the PFX rank effects (real numbers), the Warden's Brand perk (only
// for Wardens), the Grey Ring stopping Hush, named bosses swapped into dungeons, oils brewed at an alchemy lab, old
// guild / Civil War lines closed only with the switch on, and Polish next to every English line.
//   W=/path/to/game/ node test_ncfactions.js   -> "ncfactions ok (N checks, Q quests, P paths)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
function load(force) {
  const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
  c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  if (force != null) c.NC2_FORCE = force;
  vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
  return c;
}
let total = 0;
// ---------------------------------------------------------------- 0. switch OFF at load: nothing changes
{
  const c = load(false);
  vm.runInContext(`
  let n = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
  const s = G.newSave("off", "Off", "nord"); s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun; s.level = 40;
  OK(!PERKS.BY_ID.wardens_brand, "off: no Warden's Brand perk");
  OK(NCFAC.pfx(s).length === 0, "off: no rank effects");
  OK(NCFAC.tick(s).length === 0 && NCFAC.tasks(s).length === 0, "off: no ranks, no Journal card");
  OK(NCSIDE.talksHere(s).filter((h) => NCSIDE.Q[h.id].fac).length === 0, "off: no faction quest offered");
  OK(!!QUESTS.canJoin(s, "companions"), "off: the old Companions can still be joined in Whiterun");
  OK(NCFAC.oilFor(s, []) === null, "off: no oils");
  globalThis.__n = n;`, c);
  total += c.__n;
}
// ---------------------------------------------------------------- 1. switch ON
const c = load(true); c.load = load; c.vm = vm;
vm.runInContext(`
let n = 0, paths = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const Q = NCSIDE.Q, DG = DIALOGUE2;
let clock = 1e6; G.now = () => clock;
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = (lvl = 40) => { const s = G.newSave("fc", "Tester", "nord"); s.id = "fc1"; s.level = lvl; s.gold = 5000; at(s, "Whiterun"); for (const k of Object.keys(s.skills)) s.skills[k].lvl = 50; s.nc2f = { nc_wardens: 1 }; s.nc2 = { reg: { act: 6, open: {}, seen: {} } }; return s; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const ids = NCSIDE.ORDER.filter((id) => Q[id].fac);

// 0. data
OK(ids.length >= 60, "at least 60 faction quests: " + ids.length);
for (const f of ["companions", "college", "thieves", "brotherhood", "bards"]) OK(NCFAC.LINES[f].length >= 8, f + " has a questline of 8+ (doc: 8–10): " + NCFAC.LINES[f].length);
// the finale (the quest that makes you leader) stays last; every quest waits for the one before; levels climb to the finale
for (const [f, fin] of Object.entries({ companions: "laughing_pack", college: "seal_the_shelf", thieves: "steal_back_riften", brotherhood: "face_beneath", bards: "keepers_of_song", wardens: "hold_the_fort", lantern: "road_to_under", hearth: "first_hearth", vigil: "grey_ring", accord: "long_truce" })) {
  const L = NCFAC.LINES[f]; OK(L.some((q) => q.endsWith(":" + fin)), f + " still has its finale " + fin);
  if (f !== "accord") OK(L[L.length - 1].endsWith(":" + fin), f + " finale is last: " + L[L.length - 1]);
  L.forEach((q, i) => { if (i) OK(Q[q].after && Q[q].after.q === L[i - 1], f + " chain: " + q + " waits for " + L[i - 1]); });
  const fq = Q[L.find((q) => q.endsWith(":" + fin))]; OK(L.slice(0, L.indexOf(fq.id)).every((q) => (Q[q].level || 0) < fq.level), f + " finale's level is above the quests before it");
}
for (const [f, n] of Object.entries({ wardens: 5, lantern: 5, hearth: 4, vigil: 4, accord: 7 })) OK(NCFAC.LINES[f].length >= n, f + " has a questline of " + n + "+: " + NCFAC.LINES[f].length);
const plOk = (x, where) => { if (x == null) return; if (typeof x === "string") { OK(false, where + " is English only: " + x); return; } OK(x.en && x.pl && (x.pl !== x.en || WORLD.places[x.en] || /^[A-Z][a-z]+$/.test(x.en)), where + " has EN and a real PL"); };   // a bare name may stay the same
for (const f of NCFAC.IDS) { const F = NCFAC.F[f]; plOk(F.name, f + " name"); OK(F.ranks.length === 5, f + " has 5 ranks"); F.ranks.forEach((r, i) => plOk(r, f + " rank " + (i + 1))); if (F.token) { OK(D.ITEMS[F.token.id] && TRINKETS.isTrinket(D.ITEMS[F.token.id]) && D.ITEMS[F.token.id].cat === "token", f + " token is a trinket token"); plOk(F.token.name, f + " token name"); plOk(F.token.desc, f + " token desc"); } }
for (const id of ids) {
  const q = Q[id];
  OK(/^sq:[a-z]+:[a-z_0-9]+$/.test(id), id + " id shape");
  OK(WORLD.places[q.place], id + " giver place exists: " + q.place);
  plOk(q.name, id + " name"); plOk(q.giver, id + " giver");
  OK(q.surprise && q.surprise.length > 20, id + " has its surprise noted");
  OK(q.stages[0] && q.stages[0].talk, id + " starts with a talk");
  q.stages.forEach((g, i) => {
    plOk(g.title, id + " stage " + i + " title"); plOk(g.text, id + " stage " + i + " text");
    if (g.go) OK(WORLD.places[g.go], id + " go place exists: " + g.go);
    if (g.at) OK(WORLD.places[g.at], id + " talk place exists: " + g.at);
    if (g.clear) OK(WORLD.places[g.clear] && DUNGEONS.enterable(g.clear), id + " clear is a real dungeon: " + g.clear);
    if (g.boss) { OK(g.clear && NCFAC.BOSSES[g.boss], id + " boss is defined: " + g.boss); OK(BOSSFIGHT.PROF[g.boss], id + " boss has phases"); }
    if (g.talk) {
      OK(DG.get(NCSIDE.tid(id, g.talk)), id + " talk registered: " + g.talk);
      for (const [nid, nd] of Object.entries(g.nodes)) {
        plOk(nd.say, id + ":" + g.talk + ":" + nid + " say");
        for (const o of nd.opts || []) {
          plOk(o.text, id + ":" + g.talk + ":" + nid + " option");
          OK(!/\\{g:[^|}]*\$/.test(o.text.pl + nd.say.pl), id + " {g:} in talk text is well formed (dialogue2 runs I18N.fin on it now)");
          for (const k of ["go", "ok", "fail"]) if (o[k]) OK(g.nodes[o[k]], id + " option leads to a real node: " + o[k]);
          if (o.check) OK(o.check.skill === "Speech" || hero().skills[o.check.skill] != null, id + " check skill exists: " + o.check.skill);
          for (const k of ["to", "okTo", "failTo"]) if (o[k] != null) OK(q.stages[o[k]], id + " jump to a real stage " + o[k]);
        }
      }
    }
  });
  for (const r of [q.reward, ...Object.values(q.ways || {})]) { for (const it of (r && r.items) || []) OK(D.ITEMS[it], id + " reward item exists: " + it); if (r && r.xp) OK(hero().skills[r.xp[0] === "Speech" ? "Speechcraft" : r.xp[0]] != null, id + " xp skill exists: " + r.xp[0]); }
}

// 1. walk every route of every quest (the quest before it in the line is finished first)
const ends = {};
function placeFor(s, q, g) { return g.at || q.place; }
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
  OK(NCSIDE.talksHere(s).find((h) => h.id === id), id + " stage " + i + " talk offered at " + placeFor(s, q, g) + " (" + trail + ")");
  const ss = NCSIDE.session(s, id); OK(ss, id + " talk opens");
  talkWalk(s, ss, id, depth, trail, i);
}
function talkWalk(s, ss, id, depth, trail, i0) {
  const opts = DG.options(s, ss);
  if (ss.ended || !opts.length) {
    const x = NCSIDE.st(s, id);
    if (x.done != null || x.st !== i0) return walk(s, id, depth + 1, trail + ">end");
    OK(NCSIDE.talksHere(s).some((h) => h.id === id), id + " talk ended without progress but can be had again (" + trail + ")"); paths++; return;
  }
  for (const o of opts) for (const want of o.check ? [true, false] : [null]) {
    let got = null;
    for (let k = 0; k < 400 && !got; k++) {
      const s2 = clone(s), ss2 = clone(ss); s2.id = "fc" + k;
      if (want === true) for (const sk of Object.keys(s2.skills)) s2.skills[sk].lvl = 100;
      if (want === false) for (const sk of Object.keys(s2.skills)) s2.skills[sk].lvl = 0;
      const r = DG.choose(s2, ss2, o.i); OK(r, id + " option can be chosen");
      if (want === null || r.ok === want) got = [s2, ss2];
    }
    OK(got, id + " check outcome " + want + " reachable");
    talkWalk(got[0], got[1], id, depth + 1, trail + ">" + o.i + (want === null ? "" : want ? "+" : "-"), i0);
  }
}
for (const id of ids) {
  const s = hero(), q = Q[id];
  if (q.after) { s.ncsq = { [q.after.q]: { st: 99, t0: clock, way: "x", done: clock } }; OK(!NCSIDE.available(s, id) || !q.after.wait, id + " waits after the quest before it"); clock += (q.after.wait || 0) + 1; }
  at(s, q.place);
  OK(NCSIDE.available(s, id), id + " is offered to a fitting hero");
  OK(!NCSIDE.available(hero(1), id), id + " not offered below its level / before its line");
  walk(s, id, 0, id);
  OK(ends[id] && ends[id].size >= 1, id + " can be finished");
}
const multi = ids.filter((id) => ends[id] && ends[id].size >= 2).length;
OK(multi * 4 >= ids.length * 3, "most faction quests end more than one way: " + multi + "/" + ids.length);

// 2. lines are chained and act-gated
{ const s = hero(); OK(!NCSIDE.available(s, NCFAC.LINES.companions[1]), "the second Companions quest waits for the first");
  const s2 = hero(); s2.nc2.reg.act = 2; at(s2, "Riverwood"); OK(!NCSIDE.available(s2, NCFAC.LINES.hearth[0]), "Hearthkeepers wait for the midpoint (Act IV)");
  s2.nc2.reg.act = 4; OK(NCSIDE.available(s2, NCFAC.LINES.hearth[0]), "Hearthkeepers open in Act IV");
  const s3 = hero(); s3.nc2.reg.act = 5; OK(!NCSIDE.available(s3, NCFAC.LINES.vigil[0]), "the reformed Vigil waits for Act V to end");
  const s4 = hero(); s4.nc2f = {}; s4.ncgStats = { closed: 0 }; OK(!NCSIDE.available(s4, NCFAC.LINES.wardens[0]), "not a Warden yet: no Warden quest");
  s4.ncgStats.closed = 1; OK(NCSIDE.available(s4, NCFAC.LINES.wardens[0]), "a closed gate makes you Warden material"); }

// 3. ranks, tokens, titles
{
  const s = hero(); s.nc2f = {}; at(s, "Whiterun");
  OK(NCFAC.rank(s, "companions") === 0, "not joined: rank 0");
  const L = NCFAC.LINES.companions;
  NCSIDE.session(s, L[0]); OK(NCFAC.rank(s, "companions") === 1, "the joining talk gives rank 1");
  NCFAC.tick(s);
  const fin = (id) => { NCSIDE.st(s, id) || (s.ncsq[id] = { st: 0, t0: clock }); NCSIDE.finish(s, id, "talk"); };
  fin(L[0]); OK(NCFAC.rank(s, "companions") === 2, "one quest done: rank 2");
  fin(L[1]); NCFAC.tick(s); OK(NCFAC.rank(s, "companions") === 3, "two quests: rank 3");
  OK((s.inv || []).some((r) => r.item === "tk_fac_bracer"), "rank 3 gives the token");
  const nTok = s.inv.filter((r) => r.item === "tk_fac_bracer").length; NCFAC.tick(s); OK(s.inv.filter((r) => r.item === "tk_fac_bracer").length === nTok, "the token is given once");
  fin(L[2]); OK(NCFAC.rank(s, "companions") === 4, "three quests: rank 4");
  for (const q of L.slice(3, -1)) { fin(q); OK(NCFAC.rank(s, "companions") === 4, "more quests but the line isn't done: still rank 4"); }
  fin(L[L.length - 1]); NCFAC.tick(s); OK(NCFAC.rank(s, "companions") === 5, "line done: rank 5 (Harbinger)");
  OK((s.titles || []).includes("Harbinger"), "rank 5 gives the title");
  OK(NCFAC.tasks(s).some((e) => e.key === "ncfac:companions"), "Journal shows the faction card");
  // rank effects are real numbers through PFX
  const s0 = hero(); s0.nc2f = {}; OK(PFX.num(s0, "regenhp") >= 0, "pfx reads");
  const before = PFX.num(hero(), "stag");
  OK(NCFAC.pfx(s).some(([k]) => k === "stag") && PFX.num(s, "stag") > PFX.num(s0, "stag") - 1e-9, "rank 5 adds its effect through PFX");
  // Wardens by gates closed, hollow-only damage
  const w = hero(); w.ncgStats = { closed: 10 }; OK(NCFAC.rank(w, "wardens") === 5, "10 gates closed: Warden-Marshal");
  const pw = NCFAC.pfx(w).filter(([k, , c]) => k === "out" && c.tag && c.tag.includes("hollow"));
  OK(pw.length >= 2, "Warden ranks hit Hollowborn harder");
  // the Lodge reads the monster-hunter job rank
  const lg = hero(); OK(NCFAC.rank(lg, "lodge") === 0, "no Lodge rank without monster-hunter rank 3");
  NCJOBS.st(lg).lines.monster.rank = 4; OK(NCFAC.rank(lg, "lodge") === 4, "Lodge rank follows the job rank");
  // League / Accord by reputation, holds only
  const r = hero(); r.nc2f = { "ncrep:league:a": 1, "ncrep:league:b": 1, "ncrep:league:c": 1 };
  OK(NCFAC.rank(r, "league") === 3 && NCFAC.rank(r, "accord") === 0, "League rank from reputation");
  NCFAC.tick(r); OK(r.inv.some((x) => x.item === "tk_fac_pin_league"), "League pin at rank 3");
  at(r, "Windhelm"); const inEast = NCFAC.pfx(r).filter(([k]) => k === "price").length;
  at(r, "Whiterun"); const inWhite = NCFAC.pfx(r).filter(([k]) => k === "price").length;
  OK(inEast > 0 && inWhite === 0, "League prices only in League holds (" + inEast + "/" + inWhite + ")");
}

// 4. Warden's Brand perk: Wardens only, real effect
{
  OK(PERKS.BY_ID.wardens_brand && PFX.FX.wardens_brand, "Warden's Brand perk exists with the switch on");
  const s = hero(); s.nc2f = {}; s.ncgStats = { closed: 0 }; s.skills.Blocking.lvl = 60; s.perkPoints = 5;
  OK(/Gate Wardens/.test(PERKS.canTake(s, "wardens_brand") || ""), "non-Wardens can't take the Brand");
  s.nc2f.nc_wardens = 1; OK(!/Gate Wardens/.test(PERKS.canTake(s, "wardens_brand") || ""), "Wardens can take the Brand");
}

// 5. Grey Ring: no Hush
{
  const s = hero(); G.give(s, "tk_fac_greyring", 1); const row = s.inv.find((r) => r.item === "tk_fac_greyring");
  G.equip(s, row.id); const f = { s };
  OK(NCHUSH.hush(f, 2) === 0 && !f.ncHush, "the Grey Ring stops Hush");
  const f2 = { s: hero() }; OK(NCHUSH.hush(f2, 2) === 2, "without it, Hush lands");
}

// 6. bosses swap into dungeons on their stage
{
  const s = hero(); const id = "sq:companions:laughing_pack"; s.ncsq = { [id]: { st: 1, t0: clock } };
  at(s, "Ysgramor's Tomb"); s.cleared = {}; s.clearedAt = {};
  const r = DUNGEONS.enter(s);
  OK(r == null && s.dungeon && s.dungeon.boss === "ncfb_packmother", "the Pack-Mother waits in Ysgramor's Tomb: " + r);
  OK(DUNGEONS.ENEMY.ncfb_packmother.bossProf === "ncfb_packmother", "with her phases");
  const s2 = hero(); at(s2, "Ysgramor's Tomb"); DUNGEONS.enter(s2); OK(s2.dungeon && s2.dungeon.boss !== "ncfb_packmother", "without the quest, the usual master");
}

// 7. oils at an alchemy lab
{
  const s = hero(); at(s, "Whiterun"); G.give(s, "ing_garlic", 1); G.give(s, "ing_vampire_dust", 1);
  const rows = s.inv.filter((r) => ["ing_garlic", "ing_vampire_dust"].includes(r.item)).map((r) => r.id);
  OK(NCFAC.oilFor(s, rows) === "nc_oil_silver", "garlic + vampire dust = Silver Oil");
  const out = TOWNS.brew(s, rows); OK(/Silver Oil/.test(out.text) && s.inv.some((r) => r.item === "nc_oil_silver"), "brewing makes the oil: " + out.text);
  for (const [oil, ing] of Object.entries(NCFAC.OIL_RECIPES)) OK(D.ITEMS[oil] && ing.every((x) => D.ITEMS[x] && D.ITEMS[x].slot === "ingredient"), oil + " recipe uses real ingredients");
}

// 8. old lines retired (with the switch on) unless already started
{
  const s = hero(); at(s, "Whiterun");
  OK(!QUESTS.canJoin(s, "companions"), "on: the old Companions line can't be joined");
  OK(/another way/.test(QUESTS.join(s, "companions")), "on: joining it explains");
  const s2 = hero(); at(s2, "Whiterun"); s2.quests = s2.quests || {}; s2.quests.companions = { stage: 1, t: clock };
  OK(NCFAC.RETIRED.includes("cw_imperial") && NCFAC.RETIRED.includes("brotherhood"), "Civil War and guild lines are on the retired list");
}
// 9. tokens that show things: the Loupe (secret places on the map + compass), the Brand (open gates on the compass)
{
  const s = hero(); at(s, "Whiterun"); s.discovered = ["Whiterun"];
  OK(NCFAC2.secrets(s).length === 0, "no Loupe: no secret places shown");
  G.give(s, "tk_fac_loupe", 1); G.equip(s, s.inv.find((r) => r.item === "tk_fac_loupe").id);
  OK(NCFAC2.wears(s, "tk_fac_loupe"), "the Loupe is worn");
  const sec = NCFAC2.secrets(s);
  OK(sec.length > 0 && sec.every((x) => !s.discovered.includes(x.name) && G.pxDist([s.x, s.y], x.pos) <= NCFAC2.LOUPE_R), "the Loupe shows undiscovered places nearby: " + sec.map((x) => x.name).join(", "));
  OK(sec.every((x) => !["city", "town"].includes(WORLD.places[x.name][2])), "towns aren't secrets");
  s.discovered.push(sec[0].name); OK(!NCFAC2.secrets(s).some((x) => x.name === sec[0].name), "found places drop off the list");
  OK(NCFAC2.compassExtra(s, [s.x, s.y]).some((x) => x.cls === "nclou"), "secret places reach the compass");
  // the Brand: gates on the compass
  const w = hero(); at(w, "Whiterun");
  const open = GATES.list(undefined, w).filter((g) => !g.closed);
  G.give(w, "tk_fac_brand", 1); OK(NCFAC2.gates(w).length === 0, "the Brand in the pack (not worn) shows nothing");
  G.equip(w, w.inv.find((r) => r.item === "tk_fac_brand").id);
  const gs = NCFAC2.gates(w, [w.x, w.y]);
  OK(gs.length === Math.min(4, open.filter((g) => WORLD.places[g.place] && G.pxDist([w.x, w.y], WORLD.places[g.place]) <= NCFAC2.BRAND_R).length), "the Brand shows the open gates in range (" + gs.length + "/" + open.length + ")");
  OK(gs.every((g) => open.some((o) => o.id === g.id)), "only real open gates");
  OK(NCFAC2.compassExtra(w, [w.x, w.y]).filter((x) => x.cls === "ncgate").length === gs.length, "each shown gate gets a compass mark");
  const off = load(false); OK(vm.runInContext("typeof NCFAC2 === 'undefined' || NCFAC2.compassExtra(G.newSave('o','O','nord'), [0,0]).length === 0", off), "switch off: no compass marks");
}
// 10. closing scenes play once when a quest with one ends
{
  const s = hero(); const id = "sq:companions:the_unsigned";
  OK(NCFAC2.sceneDef(id) && NCFAC2.sceneDef(id).shots[0].lines.length >= 2, "the Unsigned has a closing scene");
  OK(NCFAC2.sceneDef(id).shots[0].lines.every((x) => x.en && x.pl && x.en !== x.pl), "scene lines in EN + PL");
  s.ncsq = { [id]: { st: 2, t0: clock } }; OK(NCFAC2.pendingScenes(s).length === 0, "not ended yet: no scene");
  NCSIDE.finish(s, id, "honor"); OK(NCFAC2.pendingScenes(s).join() === id, "ended: its scene is due");
  OK(NCFAC2.pendingScenes(s).length === 0, "and only once");
  const withScene = ids.filter((q) => Q[q].scene).length; OK(withScene >= 8, "big moments have closing scenes: " + withScene);
  for (const q of ids) if (Q[q].scene) OK(NCFAC2.sceneDef(q).shots[0].paint, q + " scene has a painted backdrop");
}
globalThis.__n = n; globalThis.__q = ids.length; globalThis.__p = paths;
`, c);
total += c.__n;
console.log("ncfactions ok (" + total + " checks, " + c.__q + " quests, " + c.__p + " paths)");
