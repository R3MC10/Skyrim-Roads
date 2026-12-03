// New campaign, Act II "The Hungry Holds" + its side quests + companions (hidden behind CAMPAIGN2): Act I hands over to
// Act II; a scripted hero walks every stage from the end-of-Act-I state (talks through dialogue2.js, fights through
// quests.js), every side quest too, with no softlocks; rewards land; companions can be met and join; party: a teammate on
// the same step moves with the leader and gets the same flags; every text has Polish; switch off = nothing.
//   W=/path/to/game/ node test_ncact2.js   -> "ncact2 ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_/.test(f)) throw e; } }
vm.runInContext(fs.readFileSync(path.join(__dirname, "nc_story2_walk.js"), "utf8"), c);
vm.runInContext(`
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
  if (NCQ.DEFS[id].stages[v.stage].title.en === "The Troll Trail") { ncTrailStage(s); night(false); return; }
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


const A2 = ["nc_act2", "nc_sq_sisters", "nc_sq_jars", "nc_sq_bounty"];
// 0. data: every place real, every talk exists, every text has Polish, every reward item exists
for (const id of A2) {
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
    if (st.reward && st.reward.start) OK(NCQ.DEFS[st.reward.start], id + "#" + i + " starts a real quest");
  });
}
OK(NCQ.DEFS.nc_act2.stages.length === 17, "Act II has 17 stages");
OK(NCQ.DEFS.nc_act2.stages[7].obj.talk === "Dawnstar" && NCQ.DEFS.nc_act2.stages[7].obj.dlg === "nc2_lodge", "Act II #7: the lodge contract in Dawnstar");
OK(NCQ.DEFS.nc_act2.stages[8].obj.test && NCQ.DEFS.nc_act2.stages[8].obj.at === "Hob's Fall Cave" && WORLD.places["Hob's Fall Cave"], "Act II #8: the troll trail has a map target");
OK(NCQ.DEFS.nc_act2.line.stages[9].obj.allies.some((a) => /Aslaug/.test(a[0])), "Aslaug fights at Hob's Fall");
OK(NCQ.DEFS.nc_act1.stages[14].reward.start === "nc_act2", "Act I's last stage starts Act II");
for (const [tid, tk] of Object.entries(DIALOGUE2.TALKS)) {
  if (!/^nc(2_|_sq[sjb]_|_nilsa|_kaskar|_hessa|_ottar)/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    OK(typeof nd.say === "object" && nd.say.en && nd.say.pl, tid + "." + nid + " says in EN+PL");
    for (const o of nd.opts || []) OK(o.text && o.text.en && o.text.pl, tid + "." + nid + " option EN+PL");
  }
}
for (const sc of ["nc2_open", "nc2_jars", "nc2_table", "nc2_larder", "nc2_end"]) OK(SCENEHOOK.get(sc) && SCENEHOOK.get(sc).shots.length, "scene " + sc);
OK(D.ITEMS.tk_nc_gnawing_ring && D.ITEMS.tk_nc_gnawing_ring.slot === "trinket", "act reward artifact is a trinket");
OK(NCQ.DEFS.nc_act2.line.stages[15].obj.fight.boss && NCQ.DEFS.nc_act2.line.stages[15].obj.fight.bossProf === "ncb_herald_ourgrim", "Mother Mawl is a phased boss");
for (const cid of ["nc_nilsa", "nc_kaskar", "nc_hessa", "nc_ottar"]) {
  const cd = COMPANIONS.comp(cid); OK(cd, cid + " defined");
  OK(WORLD.places[cd.recruit.place] && cd.saga.stages.every((g) => !g.place || WORLD.places[g.place]), cid + " places real");
  OK(D.ITEMS[cd.saga.gear.id] && D.ITEMS[cd.keepsake.id], cid + " gear + keepsake");
  OK(cd.saga.stages.length === 3 && cd.saga.ability && cd.saga.ability.name.pl, cid + " 3-stage saga with a signature move");
  OK(Object.keys(cd.pairs || {}).length >= 2, cid + " has co-op pair lines");
  for (const g of cd.saga.stages) if (g.dlg) OK(DIALOGUE2.get(g.dlg), cid + " saga talk " + g.dlg);
}

// story round 2: companions react, every new line in EN+PL, the lodge opens for a hero who doesn't have it yet
for (const [id, ln] of Object.entries(NCSTORY2.TRAIL_LINES)) OK(COMPANIONS.comp(id) && ln.en && ln.pl, "trail line for " + id);
for (const [id, ln] of Object.entries(NCSTORY2.VAULT_LINES)) OK(COMPANIONS.comp(id) && ln.en && ln.pl, "vault line for " + id);
for (const e of NCSTORY2.ECHO) OK(NCECHO.BY[e.id] && e.line.en && e.line.pl && DIALOGUE2.get(e.talk) && (!e.comp || COMPANIONS.comp(e.comp)), "echo " + e.id);
OK(["nc_brenna", "nc_odalys", "nc_saska", "nc_torb", "nc_kaskar"].every((c) => DIALOGUE2.get("nc2_lodge").interject[c]), "companions speak up at the lodge");
OK(["nc_brenna", "nc_torvar"].every((c) => NCSTORY2.VAULT_LINES[c]) && NCSTORY2.TRAIL_LINES.nc_brenna, "Brenna and Torvar have lines at the new beats");
{ const s = hero("comp"); s.follower = { id: "nc_brenna" }; OK(/Brenna/.test(NCSTORY2.compLine(s, NCSTORY2.VAULT_LINES)), "your follower's line names them"); s.follower = null; OK(NCSTORY2.compLine(s, NCSTORY2.VAULT_LINES) === "", "no follower, no line"); }
{ const s = hero("gate"); s.level = 15; s.flk = { v: 1, pv: 1, o: {}, base: {}, seen: {} }; s.hmod = {}; s.lt = {};
  const lockedBefore = !FEATLOCK.isOpen(s, "hm_lodge") || !FEATLOCK.isOpen(s, "hm_tracks");
  NCSTORY2.openLodge(s); OK(FEATLOCK.isOpen(s, "hm_lodge") && FEATLOCK.isOpen(s, "hm_tracks"), "the contract opens the lodge and tracking (was locked: " + lockedBefore + ")"); }
{ const s = hero("away"); at(s, "Markarth"); s.quests = { nc_act2: { stage: 8, t: G.now() } }; s.nc2f = {}; OK(!HUNTMOD.storyFor(s), "no troll trail far from the Pale"); }

// story round 2: heroes already past the two added steps (old numbering) keep their place, once; new-numbering heroes are left alone
{
  const T = (i) => NCQ.DEFS.nc_act2.stages[i].title.en;
  OK(T(7) === "The Lodge's Contract" && T(8) === "The Troll Trail" && T(9) === "The Jar-Keepers", "Act II's added steps sit at 7 and 8");
  const old = hero("lay1"); (old.quests = old.quests || {}).nc_act2 = { stage: 9, t: G.now() };   // old numbering: 9 was The Vigil's Fire
  old.nc2f = { nc_act1_done: 1 }; for (let j = 0; j < 9; j++) old.nc2f["nc_act2:" + j] = 1;
  NCQ.relayout(old);
  OK(old.quests.nc_act2.stage === 11 && T(11) === "The Vigil's Fire", "an old save on The Vigil's Fire stays there");
  OK(old.nc2f["nc_act2:10"] && old.nc2f["nc_act2:7"] && old.nc2f["nc_act2:8"] && !old.nc2f["nc_act2:11"], "stage flags move with it");
  NCQ.relayout(old); OK(old.quests.nc_act2.stage === 11, "moved only once");
  const kas = hero("lay2"); (kas.quests = kas.quests || {}).nc_act2 = { stage: 8, t: G.now() }; NCQ.relayout(kas);   // old 8: the troll talk (Jar-Keepers already beaten)
  OK(kas.quests.nc_act2.stage === 10 && T(10) === "Not Eat. Keep.", "an old save on the troll talk doesn't refight the Jar-Keepers");
  const jar = hero("lay3"); (jar.quests = jar.quests || {}).nc_act2 = { stage: 7, t: G.now() }; NCQ.relayout(jar);
  OK(jar.quests.nc_act2.stage === 7, "an old save right before the troll cave just takes the new contract first");
  const nw = hero("lay4"); nw.nc2f = { nc_act1_done: 1 }; NCQ.start(nw, "nc_act2"); nw.quests.nc_act2.stage = 11; NCQ.relayout(nw);
  OK(nw.quests.nc_act2.stage === 11, "a hero who started on the new numbering is left alone");
  const mid = hero("lay5"); mid.nc2f = { nc2_lodge: 1 }; (mid.quests = mid.quests || {}).nc_act2 = { stage: 8, t: G.now() }; NCQ.relayout(mid);
  OK(mid.quests.nc_act2.stage === 8, "a hero on the trail (contract taken) is left alone");
  const tr = hero("lay6"); tr.nc2f = { nc2_lodge: 1, nc2_trail_done: 1 }; (tr.quests = tr.quests || {}).nc_act2 = { stage: 9, t: G.now() }; NCQ.relayout(tr);
  OK(tr.quests.nc_act2.stage === 9, "a hero who walked the trail is left alone");
  const dn = hero("lay7"); (dn.quests = dn.quests || {}).nc_act2 = { stage: 15, done: true, t: G.now() }; NCQ.relayout(dn);
  OK(dn.quests.nc_act2.done && dn.quests.nc_act2.stage === 15, "a finished Act II is left alone");
}

// 1. switch off: nothing
{
  CAMPAIGN2.set(false); const s = hero("off"); s.level = 20; s.nc2f = { nc_act1_done: 1 }; at(s, "Whiterun"); QUESTS.check(s);
  OK(!(s.quests || {}).nc_act2, "off: no Act II");
  OK(NPCTASKS.list(s).every((e) => !/^nc2lead:nc_sq_bounty/.test(e.key)), "off: no bounty lead");
  CAMPAIGN2.set(true);
}

// 2. from the end of Act I: Act II starts, every stage, every side quest, rewards, companions
{
  const s = hero("main"); s.level = 12; QUESTS.check(s);
  (s.quests = s.quests || {}).nc_act1 = { stage: 14, done: true, t: G.now() }; s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc1_brenna_open: 1, nc1_odalys_open: 1 };
  NCQ.start(s, "nc_act2"); OK(s.quests.nc_act2 && s.quests.nc_act2.stage === 0, "Act II started");
  OK(s.nc2.scn && s.nc2.scn.includes("nc2_open"), "opening scene queued");
  const g0 = s.gold;
  // the bounty lead shows only once the Ratway is reached
  at(s, "Riften"); OK(!NPCTASKS.list(s).some((e) => e.key === "nc2lead:nc_sq_bounty"), "bounty lead waits for the Rift");
  walk(s, "nc_act2");
  OK(s.quests.nc_act3, "Act II starts Act III"); delete s.quests.nc_act3; if (s.nc2 && s.nc2.scn) s.nc2.scn = s.nc2.scn.filter((x) => !/^nc3_/.test(x));   // Act III talks would take the Riften chip
  OK(s.nc2f.nc2_trail_won && s.nc2f.nc2_lodge && (s.inv || []).some((r) => r.item === "nc_vigil_collar"), "the lodge contract and the troll trail done");
  OK(s.nc2f.nc_act2_done && s.nc2f.nc2_mawl_won && s.nc2f.nc2_vigil_named && s.nc2f.nc2_page_blank, "act flags set");
  OK(s.nc2f.nc2_kaskar_spared && s.nc2f.nc2_nilsa_free && s.nc2f.nc2_ottar_met && s.nc2f.nc2_quiet_named, "story companions + the Quiet named");
  for (const it of ["tk_nc_gnawing_ring", "nc_mawl_ladle", "nc_blank_page", "nc_vigil_ring"]) OK((s.inv || []).some((r) => r.item === it), "act reward " + it);
  OK(s.gold > g0 + 1500, "gold rewards paid");
  OK(s.nc2.scn && s.nc2.scn.includes("nc2_end"), "act-end scene queued");
  OK(s.quests.nc_sq_jars, "the troll talk starts Memory Jars");
  if (!s.quests.nc_sq_sisters) { NCQ.start(s, "nc_sq_sisters"); }
  OK(s.quests.nc_sq_sisters, "Prison Sisters running");
  for (const id of ["nc_sq_sisters", "nc_sq_jars"]) walk(s, id);
  const d = NCQ.DEFS.nc_sq_bounty; at(s, d.hook.place);
  const lead = NPCTASKS.list(s).find((e) => e.key === "nc2lead:nc_sq_bounty"); OK(lead && lead.act, "bounty lead in the Journal with Talk here");
  { const sess = DIALOGUE2.start(s, d.hook.dlg); for (let g = 0; g < 10 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); DIALOGUE2.choose(s, sess, ops[0].i); } }
  OK(s.quests.nc_sq_bounty, "bounty started from its hook");
  walk(s, "nc_sq_bounty");
  for (const it of ["nc_cidhna_apron", "tk_nc_sisters_spoon", "nc_hermit_flute", "tk_nc_village_song", "tk_nc_name_bead"]) OK((s.inv || []).some((r) => r.item === it), "side reward " + it);
  for (const [cid, place] of [["nc_nilsa", "Shor's Stone"], ["nc_kaskar", "Hob's Fall Cave"], ["nc_hessa", "Riften"], ["nc_ottar", "Riften"]]) {
    if (s.follower) { s.follower = null; if (s.companions) s.companions.active = null; }
    at(s, place); OK(COMPANIONS.meetable(s).some((x) => x.id === cid), cid + " can be met at " + place);
    OK(COMPANIONS.recruit(s, cid) && s.follower && s.follower.id === cid, cid + " joins");
  }
  // Ottar waits for the end of the act
  const o = hero("ottar"); o.nc2f = { nc2_ottar_met: 1 }; at(o, "Riften"); OK(!COMPANIONS.meetable(o).some((x) => x.id === "nc_ottar"), "Ottar only joins after Act II");
}

// 3. every route of every story talk reaches its flag (random walks, failed checks never dead-end)
for (const [dlg, flag] of [["nc2_hand", "nc2_hand"], ["nc2_miners", "nc2_miners"], ["nc2_matron", "nc2_matron"], ["nc2_morthal", "nc2_morthal"], ["nc2_pale", "nc2_pale"], ["nc2_lodge", "nc2_lodge"],
  ["nc2_kaskar", "nc2_kaskar_spared"], ["nc2_ottar", "nc2_vigil_trail"], ["nc2_page", "nc2_page_blank"], ["nc2_vigil", "nc2_vigil_named"], ["nc_sqs_2", "nc_sqs_end"], ["nc_sqj_2", "nc_sqj_end"], ["nc_sqb_1", "nc_sqb_met"]]) {
  const tk = DIALOGUE2.get(dlg), ends = new Set();
  for (let k = 0; k < 40; k++) {
    const s = hero("r" + k); s.gold = 1000; s.level = 15; s.nc2f = {};
    const sess = DIALOGUE2.start(s, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); if (!ops.length) break; DIALOGUE2.choose(s, sess, ops[(k * 5 + g * 7 + k * g) % ops.length].i); }
    OK(sess.ended, dlg + " route " + k + " ends");
    if (s.nc2f[flag]) ends.add(sess.node || "x");
    else OK(false, dlg + " route " + k + " misses " + flag);
  }
  OK(tk, dlg + " exists");
}

// 4. party: leader moves Act II, teammate on the same step catches up with the same flags
{
  const L = hero("lead"), M = hero("mem");
  for (const x of [L, M]) { x.level = 12; QUESTS.check(x); x.nc2f = { ...(x.nc2f || {}), nc_act1_done: 1 }; NCQ.start(x, "nc_act2"); }
  doStage(L, "nc_act2"); OK(L.quests.nc_act2.stage === 1, "leader on stage 1");
  const msgs = CAMPAIGN.shareStep(M, CAMPAIGN.leaderStages(L));
  OK(M.quests.nc_act2.stage === 1 && msgs.length >= 1, "member catches up one step");
  OK(M.nc2f["nc_act2:0"], "member gets the stage flag");
}

// 5. Polish
OK(I18N.PL["The Hungry Holds"] === "Głodne władztwa", "act name in Polish");
OK(I18N.PL["Mother Mawl"] === "Matka Mawl", "boss name in Polish");
G.isNight = isNight0;
console.log("ncact2 ok (" + n + " checks)");
`, c);
