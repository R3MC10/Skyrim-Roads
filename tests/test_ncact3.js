// New campaign, Act III "Below" + the MIDPOINT + its side quests + companions (hidden behind CAMPAIGN2): Act II hands over
// to Act III; a scripted hero walks every stage from the end-of-Act-II state (talks, fights incl. the Haldor boss), the
// midpoint opens the Remembering (NCREM) and wakes the Ember (NCEMBER); the Deepvault opens (NCREG); every side quest; no
// softlocks; rewards land; companions can be met and join; party catch-up; every text has Polish; switch off = nothing.
//   W=/path/to/game/ node test_ncact3.js   -> "ncact3 ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the Deepvault only joins the world when the campaign is on while scripts load
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_/.test(f)) throw e; } }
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
function doStage(s, id) {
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



const A3 = ["nc_act3", "nc_sq_spiders", "nc_sq_lampbook", "nc_sq_painter"];
// 0. data
for (const id of A3) {
  const d = NCQ.DEFS[id]; OK(d, id + " defined");
  OK(d.name.en && (d.name._pl ?? d.name.pl), id + " name has Polish");
  if (d.hook) { OK(WORLD.places[d.hook.place], id + " hook place"); OK(DIALOGUE2.get(d.hook.dlg), id + " hook talk"); OK(d.hook.lead.pl, id + " lead Polish"); }
  d.stages.forEach((st, i) => {
    OK((st.title._pl ?? st.title.pl) && (st.text._pl ?? st.text.pl), id + "#" + i + " Polish title/text");
    const o = st.obj; const p = o.talk || o.go || o.clear;
    if (p) OK(WORLD.places[p], id + "#" + i + " place exists: " + p);
    if (o.dlg) OK(DIALOGUE2.get(o.dlg), id + "#" + i + " talk " + o.dlg);
    if (o.fight) OK(o.fight.health > 0 && o.fight.pl, id + "#" + i + " fight has a Polish name");
    for (const it of (st.reward || {}).items || []) OK(D.ITEMS[it], id + "#" + i + " reward item " + it);
  });
}
OK(NCQ.DEFS.nc_act3.stages.length === 15, "Act III has 15 stages");
OK(NCQ.DEFS.nc_act2.stages[16].reward.start === "nc_act3", "Act II's last stage starts Act III");
for (const [tid, tk] of Object.entries(DIALOGUE2.TALKS)) {
  if (!/^nc(3_|_sq(sp|lk|bp)_|_torvar|_veyla)/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    OK(typeof nd.say === "object" && nd.say.en && nd.say.pl, tid + "." + nid + " says in EN+PL");
    for (const o of nd.opts || []) OK(o.text && o.text.en && o.text.pl, tid + "." + nid + " option EN+PL");
  }
}
for (const sc of ["nc3_open", "nc3_first_sight", "nc3_mural", "nc3_hearth", "nc3_name", "nc3_white", "nc3_end"]) OK(SCENEHOOK.get(sc) && SCENEHOOK.get(sc).shots.length, "scene " + sc);
OK(SCENEHOOK.get("nc3_white").shots.some((x) => x.kind === "map"), "midpoint map cinematic");
OK(D.ITEMS.tk_nc_wardens_coal && D.ITEMS.tk_nc_wardens_coal.slot === "trinket", "midpoint artifact is a trinket");
const hal = NCQ.DEFS.nc_act3.line.stages[11].obj.fight;
OK(hal.boss && hal.bossProf === "ncb_haldor" && BOSSFIGHT.PROF.ncb_haldor && BOSSFIGHT.PROF.ncb_haldor.th.length === 2, "Haldor is a 3-phase boss");
for (const cid of ["nc_torvar", "nc_veyla"]) {
  const cd = COMPANIONS.comp(cid); OK(cd, cid + " defined");
  OK(WORLD.places[cd.recruit.place] && cd.saga.stages.every((g) => !g.place || WORLD.places[g.place]), cid + " places real");
  OK(D.ITEMS[cd.saga.gear.id] && D.ITEMS[cd.keepsake.id], cid + " gear + keepsake");
  OK(cd.saga.stages.length === 3 && cd.saga.ability && cd.saga.ability.name.pl, cid + " 3-stage saga with a signature move");
  OK(Object.keys(cd.pairs || {}).length >= 2, cid + " has co-op pair lines");
  for (const g of cd.saga.stages) if (g.dlg) OK(DIALOGUE2.get(g.dlg), cid + " saga talk " + g.dlg);
}

// 1. switch off: nothing
{
  CAMPAIGN2.set(false); const s = hero("off"); s.level = 25; s.nc2f = { nc_act2_done: 1 }; at(s, "Riften"); QUESTS.check(s);
  OK(!(s.quests || {}).nc_act3, "off: no Act III");
  OK(NPCTASKS.list(s).every((e) => !/^nc2lead:nc_sq_(spiders|lampbook|painter)/.test(e.key)), "off: no Act III leads");
  CAMPAIGN2.set(true);
}

// 2. from the end of Act II: Act III, the midpoint, every stage, rewards, companions
{
  const s = hero("main"); s.level = 19; QUESTS.check(s);
  s.quests.nc_act1 = { stage: 14, done: true, t: G.now() }; s.quests.nc_act2 = { stage: 17, done: true, t: G.now() };
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, nc2_vigil_named: 1, nc2_torvar_ring: 1 };
  NCQ.start(s, "nc_act3"); OK(s.quests.nc_act3 && s.quests.nc_act3.stage === 0, "Act III started");
  OK(s.nc2.scn && s.nc2.scn.includes("nc3_open"), "opening scene queued");
  OK(!NCREM.midpoint(s) && NCEMBER.list(s).length === 0, "before the midpoint: no Ember, no Remembering");
  OK(NCREM.relight(s, "Riverwood").err, "before the midpoint: hearths can't be relit");
  const g0 = s.gold;
  // walk to the 'Speak Her Name' stage
  while (s.quests.nc_act3.stage < 13) { const b = s.quests.nc_act3.stage; doStage(s, "nc_act3"); OK(s.quests.nc_act3.stage > b, "nc_act3 moves on from " + b); }
  OK(s.nc2.reg && s.nc2.reg.open && s.nc2.reg.open.deepvault, "the Deepvault opened");
  OK(s.nc2.reg.act === 3, "region act set to 3");
  OK(s.nc2f.midpoint && s.nc2f.nc3_name && s.nc2f.nc3_haldor_won, "MIDPOINT reached");
  OK(NCREM.midpoint(s), "NCREM sees the midpoint");
  OK(NCEMBER.list(s).includes("hearthlight") || NCEMBER.known(s, "hearthlight"), "the Ember wakes: Hearthlight");
  OK(s.nc2.scn.includes("nc3_name") && s.nc2.scn.includes("nc3_white"), "midpoint scenes queued");
  OK(NCREM.blank && Object.keys(WORLD.places).some((p) => NCREM.blank(s, p)), "white patches appear on the map");
  for (const it of ["nc_haldor_key", "tk_nc_wardens_coal", "nc_hearth_ember", "nc_dwemer_ledger"]) OK((s.inv || []).some((r) => r.item === it), "act reward " + it);
  // stage 13 waits for the Remembering
  QUESTS.check(s); OK(s.quests.nc_act3.stage === 13, "Speak Her Name waits for a remembered thing");
  at(s, "Riverwood"); G.give(s, "mat_firewood", 1);
  const r = NCREM.relight(s, "Riverwood"); OK(r && r.ok, "relight Riverwood's hearth");
  QUESTS.check(s); OK(s.quests.nc_act3.stage === 14, "the first hearth moves the act on");
  doStage(s, "nc_act3");
  OK(s.quests.nc_act3.done && s.nc2f.nc_act3_done && s.nc2f.nc3_turned, "Act III finished");
  OK(s.nc2.reg.act === 4, "region act set to 4");
  OK(s.nc2.scn.includes("nc3_end"), "act-end scene queued");
  OK(s.gold > g0 + 3000, "gold rewards paid");
  // side quests
  for (const id of ["nc_sq_spiders", "nc_sq_lampbook", "nc_sq_painter"]) {
    const d = NCQ.DEFS[id]; at(s, d.hook.place); s.level = Math.max(s.level, 25);
    const lead = NPCTASKS.list(s).find((e) => e.key === "nc2lead:" + id); OK(lead && lead.act, id + " lead in the Journal with Talk here");
    OK(NCSTORY.talkHere(s) && NCSTORY.talkHere(s).dlg === d.hook.dlg, id + " hook chip here");
    const sess = DIALOGUE2.start(s, d.hook.dlg); for (let g = 0; g < 10 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); DIALOGUE2.choose(s, sess, ops[0].i); }
    OK(s.quests[id], id + " started from its hook");
    walk(s, id);
  }
  OK(s.nc2.reg.open.lifts, "the spiders open the lifts");
  for (const it of ["nc_silk_map", "tk_nc_spider_thread", "nc_unburned_book", "tk_nc_hearth_rhyme", "nc_hollow_murals", "tk_nc_blind_brush"]) OK((s.inv || []).some((r) => r.item === it), "side reward " + it);
  for (const [cid, place] of [["nc_torvar", "Riften"], ["nc_veyla", "The Painted Hollow"]]) {
    if (s.follower) { s.follower = null; if (s.companions) s.companions.active = null; }
    at(s, place); OK(COMPANIONS.meetable(s).some((x) => x.id === cid), cid + " can be met at " + place);
    OK(COMPANIONS.recruit(s, cid) && s.follower && s.follower.id === cid, cid + " joins");
  }
}
// the painter waits for the midpoint
{ const s = hero("early"); s.level = 25; s.nc2f = { nc3_veyla: 1 }; at(s, "The Painted Hollow"); OK(!NPCTASKS.list(s).some((e) => e.key === "nc2lead:nc_sq_painter"), "The Blind Painter waits for the midpoint"); }

// 3. every route of every story talk reaches its flag
for (const [dlg, flag] of [["nc3_torvar", "nc3_torvar"], ["nc3_landing", "nc3_landing"], ["nc3_veyla", "nc3_veyla"], ["nc3_ledger", "nc3_ledger"], ["nc3_father", "nc3_father"],
  ["nc3_name", "midpoint"], ["nc3_turn", "nc3_turned"], ["nc_sqsp_1", "nc_sqsp_lift"], ["nc_sqlk_2", "nc_sqlk_end"], ["nc_sqbp_1", "nc_sqbp_end"]]) {
  OK(DIALOGUE2.get(dlg), dlg + " exists");
  for (let k = 0; k < 40; k++) {
    const s = hero("r" + k); s.gold = 1000; s.level = 25; s.nc2f = {};
    const sess = DIALOGUE2.start(s, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); if (!ops.length) break; DIALOGUE2.choose(s, sess, ops[(k * 5 + g * 7 + k * g) % ops.length].i); }
    OK(sess.ended, dlg + " route " + k + " ends");
    OK(s.nc2f[flag], dlg + " route " + k + " reaches " + flag);
  }
}

// 4. party: leader moves Act III, teammate on the same step catches up with the same flags
{
  const L = hero("lead"), M = hero("mem");
  for (const x of [L, M]) { x.level = 19; QUESTS.check(x); x.nc2f = { ...(x.nc2f || {}), nc_act2_done: 1 }; NCQ.start(x, "nc_act3"); }
  doStage(L, "nc_act3"); OK(L.quests.nc_act3.stage === 1, "leader on stage 1");
  const msgs = CAMPAIGN.shareStep(M, CAMPAIGN.leaderStages(L));
  OK(M.quests.nc_act3.stage === 1 && msgs.length >= 1, "member catches up one step");
  OK(M.nc2f["nc_act3:0"], "member gets the stage flag");
}

// 5. Polish
OK(I18N.PL["Below"] === "W głębi" || (I18N.tr && I18N.tr("Below") === "W głębi"), "act name in Polish: " + I18N.PL["Below"]);
OK(I18N.PL["Haldor the Unsleeping"] === "Haldor Bezsenny", "boss name in Polish");
G.isNight = isNight0;
console.log("ncact3 ok (" + n + " checks)");
`, c);
