// New campaign, Act VI "The Unwritten", the ending and the epilogue "A Name Again" (hidden behind CAMPAIGN2), plus the
// Act V debt hunt (Tallyman ambushes, the debt clock): Act V hands over; a scripted hero walks every stage from the
// end-of-Act-V state through Nhal, the ending, the epilogue; the flags other systems read (ending, epilogue, endgame,
// dragons, legend); the white patches heal; the Ashfold falls back; party catch-up; Polish; switch off = nothing.
//   W=/path/to/game/ node test_ncact6.js   -> "ncact6 ok (N checks)"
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


const A6 = ["nc_act6", "nc_epilogue"];
// 0. data
for (const id of A6) {
  const d = NCQ.DEFS[id]; OK(d, id + " defined");
  OK(d.name.en && (d.name._pl ?? d.name.pl), id + " name has Polish");
  d.stages.forEach((st, i) => {
    OK((st.title._pl ?? st.title.pl) && (st.text._pl ?? st.text.pl), id + "#" + i + " Polish title/text");
    const o = st.obj; const p = o.talk || o.go || o.clear;
    if (p) OK(WORLD.places[p], id + "#" + i + " place exists: " + p);
    if (o.dlg) OK(DIALOGUE2.get(o.dlg), id + "#" + i + " talk " + o.dlg);
    if (o.fight) OK(o.fight.health > 0 && o.fight.pl, id + "#" + i + " fight has a Polish name");
    for (const it of (st.reward || {}).items || []) OK(D.ITEMS[it], id + "#" + i + " reward item " + it);
  });
}
OK(NCQ.DEFS.nc_act6.stages.length === 15, "Act VI has 15 stages");
for (const [tid, tk] of Object.entries(DIALOGUE2.TALKS)) {
  if (!/^nc6_/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    OK(typeof nd.say === "object" && nd.say.en && nd.say.pl, tid + "." + nid + " says in EN+PL");
    for (const o of nd.opts || []) OK(o.text && o.text.en && o.text.pl, tid + "." + nid + " option EN+PL");
  }
}
for (const sc of ["nc6_open", "nc6_march", "nc6_ashfold", "nc6_unmaking", "nc6_library", "nc6_nhal", "nc_nhal_unwriting", "nc_nhal_mirror", "nc_nhal_hearthlight", "nc6_star", "nc6_ending", "nc6_credits", "nc6_stranger", "nc6_dragons"]) OK(SCENEHOOK.get(sc) && SCENEHOOK.get(sc).shots.length, "scene " + sc);
OK(SCENEHOOK.get("nc6_ending").shots.some((x) => x.kind === "map"), "ending map cinematic");
for (const p of BOSSFIGHT.PROF.ncb_nhal.ph || []) if (p && p.scene) OK(SCENEHOOK.get(p.scene), "Nhal phase scene defined: " + p.scene);
const nh = NCQ.DEFS.nc_act6.line.stages[12].obj.fight;
OK(nh.boss && nh.bossProf === "ncb_nhal" && BOSSFIGHT.PROF.ncb_nhal.th.length === 3, "Nhal is a 4-phase boss");
for (const tk of ["tk_nc_named_quiet", "tk_nc_ember_ash"]) OK(D.ITEMS[tk] && D.ITEMS[tk].slot === "trinket", tk + " is a trinket");
OK(Object.keys(NCACT6.FATES).length === 19, "a fate for each of the 19 companions");
for (const [id, [a, b]] of Object.entries(NCACT6.FATES)) { OK(COMPANIONS.comp(id), "fate for a real companion " + id); OK(a.en && a._pl && b.en && b._pl, id + " fates EN+PL"); }

// 1. switch off: nothing
{
  CAMPAIGN2.set(false); const s = hero("off"); s.level = 40; s.nc2f = { nc_act5_done: 1 }; at(s, "Whiterun"); QUESTS.check(s);
  OK(!(s.quests || {}).nc_act6, "off: no Act VI");
  OK(!NCDEBT.active(s) && !NCDEBT.entries(s).length, "off: no debt clock");
  CAMPAIGN2.set(true);
}

// 2. Act V gaps: the debt clock and Tallyman ambushes
{
  const s = hero("debt"); s.level = 34; QUESTS.check(s);
  s.nc2f = { ...(s.nc2f || {}), nc_act4_done: 1, midpoint: 1 }; NCQ.start(s, "nc_act5");
  OK(!NCDEBT.active(s), "no account before the first collectors");
  doStage(s, "nc_act5"); doStage(s, "nc_act5");
  OK(NCDEBT.active(s), "the account is open after the Debt-Hounds");
  const e = NCDEBT.entries(s); OK(e.length === 1 && e[0].key === "ncdebt" && /Delphine/.test(e[0].text), "debt clock in the Journal names Delphine first");
  OK(NPCTASKS.list(s).some((x) => x.key === "ncdebt"), "the clock is a Journal task");
  s.quests.nc_act5.t = G.now() - 3 * 86400; OK(NCDEBT.forgotten(s).length === 4, "one more name forgotten each day");
  const r0 = Math.random; Math.random = () => 0.01; at(s, "Riverwood");
  const foe = G.rollEncounter(s, G.now());
  OK(foe && foe.ncDebt && /Tallymen/.test(foe.name) && foe.health > 0, "a Tallyman ambush on the road");
  const foe2 = G.rollEncounter(s, G.now() + 600); OK(!foe2.ncDebt, "no second ambush within half a day");
  const foe3 = G.rollEncounter(s, G.now() + 86400); OK(foe3.ncDebt, "another ambush a day later");
  Math.random = r0;
  OK(/ambushes survived: 2/.test(NCDEBT.entries(s)[0].text), "the clock counts ambushes");
  s.nc2f.nc5_debt_void = 1; OK(!NCDEBT.active(s) && !NCDEBT.entries(s).length, "the debt broken: the clock stops");
  Math.random = () => 0.01; OK(!G.rollEncounter(s, G.now() + 3 * 86400).ncDebt, "no ambushes once the debt is broken"); Math.random = r0;
}

// 3. Act V hands over to Act VI
{
  const s = hero("hand"); s.level = 38; QUESTS.check(s);
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, nc_act3_done: 1, nc_act4_done: 1, midpoint: 1 };
  NCQ.start(s, "nc_act5"); s.quests.nc_act5.stage = 14; QUESTS.check(s);
  doStage(s, "nc_act5");
  OK(s.quests.nc_act5.done && s.quests.nc_act6 && s.quests.nc_act6.stage === 0, "Act V's end starts Act VI");
  OK(s.nc2.scn && s.nc2.scn.includes("nc6_open"), "Act VI opening scene queued");
}

// 4. Act VI from the end of Act V: every stage, the ending, the epilogue, the flags
function finale(s, opts = {}) {
  QUESTS.check(s);
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, nc_act3_done: 1, nc_act4_done: 1, nc_act5_done: 1, midpoint: 1, nc5_debt_void: 1 };
  NCREG.setAct(s, 6);
  NCQ.start(s, "nc_act6");
  if (opts.remember) OK(remember(s, opts.remember), "remembered " + opts.remember);
  while (!s.quests.nc_act6.done) {
    const b = s.quests.nc_act6.stage;
    OK(!s.nc2f.ending, "no ending flag before the last stage (" + b + ")");
    doStage(s, "nc_act6"); OK(s.quests.nc_act6.done || s.quests.nc_act6.stage > b, "nc_act6 moves on from " + b);
  }
}
{
  const s = hero("main"); s.level = 39;
  COMPANIONS.recruit(s, "nc_torvar"); COMPANIONS.st(s, "nc_brenna").rec = 1;
  const g0 = s.gold;
  finale(s, { remember: 8 });
  OK(s.nc2f.nc6_council && s.nc2f.nc6_banners && s.nc2f.nc6_town && s.nc2f.nc6_door && s.nc2f.nc6_child && s.nc2f.nc6_hjarta && s.nc2f.nc6_named, "every story flag set");
  OK(s.nc2f.ending && s.nc2f.nc_act6_done, "the ending flag");
  for (const it of ["nc_hearthbrand", "nc_star_shard", "tk_nc_named_quiet", "tk_nc_ember_ash"]) OK((s.inv || []).some((r) => r.item === it), "act reward " + it);
  OK(s.gold > g0 + 6000, "gold rewards paid");
  for (const sc of ["nc6_march", "nc6_ashfold", "nc6_unmaking", "nc6_library", "nc6_nhal", "nc6_star", "nc6_ending", "nc6_credits"]) OK(s.nc2.scn.includes(sc), "scene queued " + sc);
  // the ending's world effects
  { const k1 = NCEMBER.strength(s); s.nc2f.ending = 0; const k0 = NCEMBER.strength(s); s.nc2f.ending = 1; OK(k1 < k0 && Math.abs(k1 / k0 - 0.6) < 0.01, "the Ember fades to 60% after the ending"); }
  OK(NCLEGEND.known(s) < 1, "the world forgets your name");
  const blanks = Object.keys(WORLD.places).filter((p) => NCREM.blank(s, p)); OK(blanks.length === 0, "the white patches heal");
  const v = NCREGIONS.view ? NCREGIONS.view(s) : null; if (v) OK(v.act <= 4 && v.since == null, "the Ashfold falls back and stops crawling");
  // the epilogue
  OK(s.quests.nc_epilogue && s.quests.nc_epilogue.stage === 0, "the epilogue starts");
  OK(!NCRETIRE.awake(s) && NCRETIRE.noDragons(s), "dragons still asleep before the thaw");
  if (typeof NCEND !== "undefined") OK(!NCEND.unlocked(s), "endgame waits for the thaw");
  while (!s.quests.nc_epilogue.done) { const b = s.quests.nc_epilogue.stage; doStage(s, "nc_epilogue"); OK(s.quests.nc_epilogue.done || s.quests.nc_epilogue.stage > b, "nc_epilogue moves on from " + b); }
  OK(s.nc2f.epilogue && s.nc2f.endgame && s.nc2f.dragons && s.nc2f.legend && s.nc2f.nc_epilogue_done, "epilogue flags: epilogue, endgame, dragons, legend");
  if (typeof NCEND !== "undefined") OK(NCEND.unlocked(s), "endgame opens at the thaw");
  OK(!NCRETIRE.noDragons(s), "dragons are awake");
  OK(NCLEGEND.open(s) !== false, "legend track open");
  OK(s.nc2.scn.includes("nc6_fates") && s.nc2.scn.includes("nc6_dragons"), "fates + dragons scenes queued");
  const f = NCACT6.fates(s); OK(f.some((x) => x.id === "nc_torvar") && f.some((x) => x.id === "nc_brenna"), "fates of the companions you met");
  OK(NCACT6.fatesScene(s).shots.length === f.length, "one fate card each");
  OK(NCACT6.fatesScene(hero("lone")).shots.length === 1, "a lone hero gets one card");
}

// 5. every route of every story talk reaches its flag
for (const [dlg, flag, base] of [["nc6_council", "nc6_council"], ["nc6_council", "nc6_council", { midpoint: 1 }], ["nc6_banners", "nc6_banners"], ["nc6_town", "nc6_town"],
  ["nc6_door", "nc6_door"], ["nc6_door", "nc6_door", { midpoint: 1 }], ["nc6_child", "nc6_child"], ["nc6_hjarta", "nc6_hjarta"], ["nc6_name", "nc6_named"], ["nc6_name", "nc6_named", { nc6_banners: 1, nc6_child: 1 }],
  ["nc6_loyal", "nc6_loyal"], ["nc6_loyal", "nc6_loyal", { nc6_torvar_mother: 1 }]]) {
  OK(DIALOGUE2.get(dlg), dlg + " exists");
  for (let k = 0; k < 40; k++) {
    const s = hero("r" + k); s.gold = 1000; s.level = 40; s.nc2f = { ...(base || {}) };
    const sess = DIALOGUE2.start(s, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); if (!ops.length) break; DIALOGUE2.choose(s, sess, ops[(k * 5 + g * 7 + k * g) % ops.length].i); }
    OK(sess.ended, dlg + " route " + k + " ends");
    OK(s.nc2f[flag], dlg + " route " + k + " reaches " + flag);
  }
}

// 6. party: leader moves Act VI, teammate on the same step catches up with the same flags
{
  const L = hero("lead"), M = hero("mem");
  for (const x of [L, M]) { x.level = 39; QUESTS.check(x); x.nc2f = { ...(x.nc2f || {}), nc_act5_done: 1, midpoint: 1 }; NCQ.start(x, "nc_act6"); }
  doStage(L, "nc_act6"); OK(L.quests.nc_act6.stage === 1, "leader on stage 1");
  const msgs = CAMPAIGN.shareStep(M, CAMPAIGN.leaderStages(L));
  OK(M.quests.nc_act6.stage === 1 && msgs.length >= 1, "member catches up one step");
  OK(M.nc2f["nc_act6:0"], "member gets the stage flag");
}

// 6b. [endgame QA] heroes who were already past a step added later (Act I "Room for Them", Act VI "The Night Before")
// keep their place: the old numbering moves up by one, once; heroes on the new numbering are left alone
{
  const s = hero("lay1"); s.nc2f = { nc_act5_done: 1, "nc_act6:0": 1, "nc_act6:1": 1, "nc_act6:2": 1, "nc_act6:3": 1, "nc_act6:4": 1, nc6_council: 1, nc6_banners: 1, nc6_town: 1 };
  (s.quests = s.quests || {}).nc_act6 = { stage: 5, t: G.now() };   // old numbering: stage 5 was The Unmaking (now stage 6)
  NCQ.relayout(s);
  OK(s.quests.nc_act6.stage === 6 && NCQ.DEFS.nc_act6.stages[6].title.en === "The Unmaking", "an old Act VI save stays on The Unmaking");
  OK(s.nc2f["nc_act6:5"] && s.nc2f["nc_act6:1"] && !s.nc2f["nc_act6:6"], "stage flags move with it");
  NCQ.relayout(s); OK(s.quests.nc_act6.stage === 6, "moved only once");
  const nw = hero("lay2"); nw.nc2f = { nc_act5_done: 1 }; NCQ.start(nw, "nc_act6"); nw.quests.nc_act6.stage = 5; NCQ.relayout(nw);
  OK(nw.quests.nc_act6.stage === 5, "a hero who started on the new numbering is left alone");
  const mid = hero("lay3"); mid.nc2f = { nc6_night: 1 }; (mid.quests = mid.quests || {}).nc_act6 = { stage: 5, t: G.now() }; NCQ.relayout(mid);
  OK(mid.quests.nc_act6.stage === 5, "a hero who already slept the Night Before is left alone");
  const a1 = hero("lay4"); (a1.quests = a1.quests || {}).nc_act1 = { stage: 11, t: G.now() }; NCQ.relayout(a1);
  OK(a1.quests.nc_act1.stage === 12 && NCQ.DEFS.nc_act1.stages[12].title.en === "The Guest List", "an old Act I save on The Guest List stays there");
  const a2 = hero("lay5"); (a2.quests = a2.quests || {}).nc_act1 = { stage: 9, t: G.now() }; NCQ.relayout(a2);
  OK(a2.quests.nc_act1.stage === 9, "an old Act I save right at the new step just does it");
}

// 7. Polish
OK(I18N.PL["The Unwritten"] === "Niezapisane" || (I18N.tr && I18N.tr("The Unwritten") === "Niezapisane"), "act name in Polish");
OK(I18N.PL["Morrowane's Tallymen"] === "Rachmistrze Morrowane", "Tallymen in Polish");
G.isNight = isNight0;
console.log("ncact6 ok (" + n + " checks)");
`, c);
