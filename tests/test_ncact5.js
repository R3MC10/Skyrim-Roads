// New campaign, Act V "The Sea of Ice" + its side quests (hidden behind CAMPAIGN2): Act IV hands over to Act V; a
// scripted hero walks every stage from the end-of-Act-IV state (talks, fights incl. the Stillkeeper and the Collector);
// the Far-North opens (NCREG); the Ashfold only starts to crawl at Act V's end; every side quest; no softlocks; rewards
// land; party catch-up; every text has Polish; switch off = nothing.
//   W=/path/to/game/ node test_ncact5.js   -> "ncact5 ok (N checks)"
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


const A5 = ["nc_act5", "nc_sq_piratemoot", "nc_sq_lighthouse", "nc_sq_icebreaker"];
// 0. data
for (const id of A5) {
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
OK(NCQ.DEFS.nc_act5.stages.length === 15, "Act V has 15 stages");
for (const [tid, tk] of Object.entries(DIALOGUE2.TALKS)) {
  if (!/^nc(5_|_sq(pm|lk|ib)_)/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    OK(typeof nd.say === "object" && nd.say.en && nd.say.pl, tid + "." + nid + " says in EN+PL");
    for (const o of nd.opts || []) OK(o.text && o.text.en && o.text.pl, tid + "." + nid + " option EN+PL");
  }
}
for (const sc of ["nc5_open", "nc5_north", "nc5_ice", "nc5_moment", "nc5_massacre", "nc5_valdemar", "nc5_end", "nc5_deck", "nc5_collector"]) OK(SCENEHOOK.get(sc) && SCENEHOOK.get(sc).shots.length, "scene " + sc);
OK(SCENEHOOK.get("nc5_north").shots.some((x) => x.kind === "map"), "Far-North map cinematic");
OK(SCENEHOOK.get("nc5_end").shots.some((x) => x.kind === "map" && x.fx.some((f) => f.type === "border")), "act-end map cinematic moves the Ashfold border");
for (const tk of ["tk_nc_held_breath", "tk_nc_unpaid_coin", "tk_nc_small_mercies"]) OK(D.ITEMS[tk] && D.ITEMS[tk].slot === "trinket", tk + " is a trinket");
OK(NCQ.DEFS.nc_act5.stages[12].scene === "nc5_collector" && NCQ.DEFS.nc_act5.stages[9].scene === "nc5_deck", "the Collector has its own scene; a moment on the sail home");
OK(NCQ.DEFS.nc_act5.stages[4].obj.go === "Rimehaven" && NCQ.DEFS.nc_act5.stages[5].obj.talk === "Rimehaven", "the ship north lands where the next talk is (no detour)");
OK(SCENEHOOK.get("nc5_collector").shots.every((x) => (x.lines || []).every((l) => l.en && l.pl)) && SCENEHOOK.get("nc5_deck").shots.every((x) => (x.lines || []).every((l) => l.en && l.pl)), "new scenes EN+PL");
OK(SCENEHOOK.get("nc5_collector").shots[0].art === "realm-morrowane" && ARTFALL.keys("realm-morrowane").includes("room-treasure-barrow"), "the Collector's scene uses a real painting (ARTFALL)");
OK([11, 14].every((i) => /carriage/.test(NCQ.DEFS.nc_act5.stages[i].text.en) && /powozem/.test(NCQ.DEFS.nc_act5.stages[i].text.pl)), "carriage hints on the long walks");
const kp = NCQ.DEFS.nc_act5.line.stages[8].obj.fight, cl = NCQ.DEFS.nc_act5.line.stages[12].obj.fight;
OK(kp.boss && kp.bossProf === "ncb_stillkeeper" && BOSSFIGHT.PROF.ncb_stillkeeper && BOSSFIGHT.PROF.ncb_stillkeeper.th.length === 2, "the Stillkeeper is a 3-phase boss");
OK(cl.boss && cl.bossProf === "ncb_the_collector" && BOSSFIGHT.PROF.ncb_the_collector, "the Collector uses its siege-horror phases");

// 1. switch off: nothing
{
  CAMPAIGN2.set(false); const s = hero("off"); s.level = 34; s.nc2f = { nc_act4_done: 1, nc_act3_done: 1, nc5_ship: 1 }; at(s, "Solitude"); QUESTS.check(s);
  OK(!(s.quests || {}).nc_act5, "off: no Act V");
  OK(NPCTASKS.list(s).every((e) => !/^nc2lead:nc_sq_(piratemoot|lighthouse|icebreaker)/.test(e.key)), "off: no Act V leads");
  CAMPAIGN2.set(true);
}

// 2. Act IV hands over to Act V, and the Ashfold doesn't crawl yet
{
  const s = hero("hand"); s.level = 33; QUESTS.check(s);
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, nc_act3_done: 1, midpoint: 1 };
  NCQ.start(s, "nc_act4"); s.quests.nc_act4.stage = NCQ.DEFS.nc_act4.stages.length - 1; QUESTS.check(s);
  doStage(s, "nc_act4");
  OK(s.quests.nc_act4.done && s.quests.nc_act5 && s.quests.nc_act5.stage === 0, "Act IV's end starts Act V");
  OK(s.nc2.reg.act === 5, "region act 5");
  OK(s.nc2.reg.since == null, "the Ashfold isn't crawling yet during Act V");
  OK(NCFAC.act(s) >= 5, "factions see Act V (Two Banners)");
}

// 3. from the end of Act IV: every stage, rewards, the Far-North, the crawl at the end
{
  const s = hero("main"); s.level = 33; QUESTS.check(s);
  s.quests.nc_act4 = { stage: NCQ.DEFS.nc_act4.stages.length, done: true, t: G.now() };
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, nc_act3_done: 1, nc_act4_done: 1, midpoint: 1 };
  NCREG.setAct(s, 5); OK(s.nc2.reg.since == null, "setAct(5) during Act V: no crawl");
  NCQ.start(s, "nc_act5"); OK(s.quests.nc_act5 && s.quests.nc_act5.stage === 0, "Act V started");
  OK(s.nc2.scn && s.nc2.scn.includes("nc5_open"), "opening scene queued");
  const g0 = s.gold;
  for (let k = 0; k < 3; k++) { const b = s.quests.nc_act5.stage; doStage(s, "nc_act5"); OK(s.quests.nc_act5.stage > b, "nc_act5 moves on from " + b); }
  OK(s.nc2f.nc5_open && s.nc2f.nc5_hounds && s.nc2f.nc5_proof, "page, hounds, proof");
  OK((s.inv || []).some((r) => r.item === "nc_tally_page"), "the account page in the pack");
  doStage(s, "nc_act5");
  OK(s.nc2f.nc5_ship && s.nc2.reg.open && s.nc2.reg.open.farnorth, "a ship north: the Far-North opens");
  OK(s.nc2.scn.includes("nc5_north"), "Far-North map cinematic queued");
  while (!s.quests.nc_act5.done) { const b = s.quests.nc_act5.stage; doStage(s, "nc_act5"); OK(s.quests.nc_act5.done || s.quests.nc_act5.stage > b, "nc_act5 moves on from " + b); }
  OK(s.nc2f.nc_act5_done && s.nc2f.nc5_lie_seen && s.nc2f.nc5_signature && s.nc2f.nc5_truce_held && s.nc2f.nc5_debt_void && s.nc2f.nc5_valdemar_end, "Act V finished");
  for (const sc of ["nc5_ice", "nc5_moment", "nc5_massacre", "nc5_valdemar", "nc5_end", "nc5_deck", "nc5_collector"]) OK(s.nc2.scn.includes(sc), "scene queued " + sc);
  for (const it of ["nc_rime_harpoon", "nc_frozen_signature", "tk_nc_held_breath", "tk_nc_unpaid_coin", "tk_nc_small_mercies"]) OK((s.inv || []).some((r) => r.item === it), "act reward " + it);
  OK(s.gold > g0 + 4500, "gold rewards paid");
  OK(s.nc2.reg.act === 6 && s.nc2.reg.since != null, "the Ashfold starts to crawl (act 6)");
  OK(NCFAC.act(s) >= 6, "factions see after Act V (Ash Vigil reformed)");
  // side quests
  s.nc2f.nc_sqpm_seat = 0;
  for (const id of ["nc_sq_piratemoot", "nc_sq_lighthouse", "nc_sq_icebreaker"]) {
    const d = NCQ.DEFS[id]; at(s, d.hook.place); s.level = Math.max(s.level, 38);
    const lead = NPCTASKS.list(s).find((e) => e.key === "nc2lead:" + id); OK(lead && lead.act, id + " lead in the Journal with Talk here");
    OK(NCSTORY.talkHere(s) && NCSTORY.talkHere(s).dlg === d.hook.dlg, id + " hook chip here");
    const sess = DIALOGUE2.start(s, d.hook.dlg); for (let g = 0; g < 10 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); DIALOGUE2.choose(s, sess, ops[0].i); }
    OK(s.quests[id], id + " started from its hook");
    walk(s, id);
  }
  for (const it of ["nc_rime_chart", "tk_nc_saltjaw_bead", "tk_nc_keeper_lamp", "tk_nc_icebreaker_compass", "nc_icebreaker_log"]) OK((s.inv || []).some((r) => r.item === it), "side reward " + it);
}
// side quests wait for their moment; the pirates open the Far-North early
{ const s = hero("early"); s.level = 30; s.nc2f = {}; at(s, "Solitude"); OK(!NPCTASKS.list(s).some((e) => e.key === "nc2lead:nc_sq_piratemoot"), "the Pirate Moot waits for Act III");
  at(s, "Rime Landing"); OK(!NPCTASKS.list(s).some((e) => e.key === "nc2lead:nc_sq_icebreaker"), "the Icebreaker waits for the ship north"); }
{ const s = hero("pm"); s.level = 26; QUESTS.check(s); s.nc2f = { ...(s.nc2f || {}), nc_act3_done: 1 }; at(s, "Solitude");
  const sess = DIALOGUE2.start(s, "nc_sqpm_hook"); DIALOGUE2.choose(s, sess, DIALOGUE2.options(s, sess)[0].i); walk(s, "nc_sq_piratemoot");
  OK(s.nc2.reg.open && s.nc2.reg.open.farnorth, "the pirates' chart opens the Far-North early");
  OK(DIALOGUE2.options(s, DIALOGUE2.start(s, "nc5_ship")).some((o) => /Hrefna/.test(o.text)), "↺ Hrefna offers her ship in Act V"); }
{ const s = hero("lk"); s.level = 30; s.nc2f = { nc_sqlh_letgo: 1, nc5_lie_seen: 0 };
  const sess = DIALOGUE2.start(s, "nc5_moments"); DIALOGUE2.choose(s, sess, DIALOGUE2.options(s, sess).find((o) => /sailors/.test(o.text)).i);
  OK(DIALOGUE2.options(s, sess).some((o) => /lighthouse/.test(o.text)), "↺ the lighthouse keeper appears in the Glass Wave"); }

// 4. every route of every story talk reaches its flag
for (const [dlg, flag, base] of [["nc5_odalys", "nc5_open"], ["nc5_college", "nc5_proof"], ["nc5_ship", "nc5_ship"], ["nc5_ship", "nc5_ship", { nc_sqpm_seat: 1 }],
  ["nc5_rimehaven", "nc5_town"], ["nc5_rimehaven", "nc5_town", { midpoint: 1 }], ["nc5_moments", "nc5_lie_seen"], ["nc5_moments", "nc5_lie_seen", { nc_sqlh_letgo: 1 }],
  ["nc5_crack", "nc5_truce_held"], ["nc5_crack", "nc5_truce_held", { nc5_signature: 1 }], ["nc5_counting", "nc5_valdemar_found"], ["nc5_valdemar", "nc5_valdemar_end"],
  ["nc_sqpm_camp", "nc_sqpm_truth"], ["nc_sqpm_moot", "nc_sqpm_seat"], ["nc_sqlh_boat", "nc_sqlh_seen"], ["nc_sqlh_letgo", "nc_sqlh_letgo"], ["nc_sqib_crew", "nc_sqib_truth"], ["nc_sqib_end", "nc_sqib_done"]]) {
  OK(DIALOGUE2.get(dlg), dlg + " exists");
  for (let k = 0; k < 40; k++) {
    const s = hero("r" + k); s.gold = 1000; s.level = 34; s.nc2f = { ...(base || {}) };
    const sess = DIALOGUE2.start(s, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); if (!ops.length) break; DIALOGUE2.choose(s, sess, ops[(k * 5 + g * 7 + k * g) % ops.length].i); }
    OK(sess.ended, dlg + " route " + k + " ends");
    OK(s.nc2f[flag], dlg + " route " + k + " reaches " + flag);
  }
}
{ const s = hero("dr"); s.level = 34; s.nc2f = {}; const sess = DIALOGUE2.start(s, "nc5_moments");
  DIALOGUE2.choose(s, sess, DIALOGUE2.options(s, sess).find((o) => /Look up/.test(o.text)).i); DIALOGUE2.choose(s, sess, DIALOGUE2.options(s, sess)[0].i);
  OK(s.nc2f.nc5_dragon_seen, "the frozen dragon is seen (endgame seed)"); }

// 5. party: leader moves Act V, teammate on the same step catches up with the same flags
{
  const L = hero("lead"), M = hero("mem");
  for (const x of [L, M]) { x.level = 33; QUESTS.check(x); x.nc2f = { ...(x.nc2f || {}), nc_act4_done: 1, midpoint: 1 }; NCQ.start(x, "nc_act5"); }
  doStage(L, "nc_act5"); OK(L.quests.nc_act5.stage === 1, "leader on stage 1");
  const msgs = CAMPAIGN.shareStep(M, CAMPAIGN.leaderStages(L));
  OK(M.quests.nc_act5.stage === 1 && msgs.length >= 1, "member catches up one step");
  OK(M.nc2f["nc_act5:0"], "member gets the stage flag");
}

// 6. Polish
OK(I18N.PL["The Sea of Ice"] === "Morze Lodu" || (I18N.tr && I18N.tr("The Sea of Ice") === "Morze Lodu"), "act name in Polish");
OK(I18N.PL["The Stillkeeper"] === "Strażnik Bezruchu", "boss name in Polish");
G.isNight = isNight0;
console.log("ncact5 ok (" + n + " checks)");
`, c);
