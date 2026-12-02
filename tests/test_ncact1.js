// New campaign, Act I "Ash on the Wind" + its side quests + companions (hidden behind CAMPAIGN2): switch off = nothing;
// the story finds you (letter / level / place / hours); a scripted hero walks the whole act stage by stage (talks through
// dialogue2.js, fights through quests.js), every side quest too, with no softlocks; rewards land; party: a teammate on the
// same step moves with the leader (campaign.js shareStep) and gets the same flags; every text has Polish.
//   W=/path/to/game/ node test_ncact1.js   -> "ncact1 ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the new regions (Deepvault) only join the world when the campaign is on while scripts load
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_/.test(f)) throw e; } }
vm.runInContext(`
NC2_FORCE = undefined;
let n = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = (id = "h1") => { const s = G.newSave(id, "Tester", "nord"); s.id = id; s.level = 1; s.gold = 100; delete s.intro; at(s, "Riverwood"); return s; };
const strong = (s, rec = 10) => { s.level = rec; for (const k of Object.keys(s.skills)) s.skills[k].lvl = Math.max(s.skills[k].lvl, 20 + rec * 2); G.setHealth(s, G.maxHealth(s), G.now()); s.dead = null; };
const isNight0 = G.isNight;
const night = (v) => { G.isNight = () => v; };
night(false);
const ALL = Object.keys(NCQ.DEFS);

if (typeof NCREG !== "undefined") { const tmp = G.newSave("tmpv", "T", "nord"); NCREG.unlock(tmp, "vaalheim"); }   // Vaalheim's places (Act IV) join the world once found
// 0. data: every place real, every talk exists, every text has Polish, every reward item exists
for (const id of ALL) {
  const d = NCQ.DEFS[id];
  OK(d.name.en && (d.name._pl ?? d.name.pl), id + " name has Polish");
  if (d.hook) { OK(WORLD.places[d.hook.place], id + " hook place " + d.hook.place); OK(DIALOGUE2.get(d.hook.dlg), id + " hook talk"); OK(d.hook.lead.pl, id + " lead Polish"); }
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
for (const [tid, tk] of Object.entries(DIALOGUE2.TALKS)) {
  if (!/^nc(1|_sq|_brenna|_odalys|_saska|_torb)/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    OK(typeof nd.say === "object" && nd.say.en && nd.say.pl, tid + "." + nid + " says in EN+PL");
    for (const o of nd.opts || []) OK(o.text && o.text.en && o.text.pl, tid + "." + nid + " option EN+PL");
  }
}
for (const sc of ["nc1_letter", "nc1_gate", "nc1_masq", "nc1_end"]) OK(SCENEHOOK.get(sc) && SCENEHOOK.get(sc).shots.length, "scene " + sc);
OK(D.ITEMS.tk_nc_second_smile && D.ITEMS.tk_nc_second_smile.slot === "trinket", "act reward artifact is a trinket");
for (const cid of ["nc_brenna", "nc_odalys", "nc_saska", "nc_torb"]) { const cd = COMPANIONS.comp(cid); OK(cd && WORLD.places[cd.recruit.place] && cd.saga.stages.every((g) => !g.place || WORLD.places[g.place]), cid + " places real"); OK(D.ITEMS[cd.saga.gear.id] && D.ITEMS[cd.keepsake.id], cid + " gear + keepsake"); }

// 1. switch off: nothing starts, no letter, no leads
{
  CAMPAIGN2.set(false); const s = hero("off"); s.level = 9; at(s, "Whiterun");
  QUESTS.check(s);
  OK(!(s.quests || {}).nc_act1, "off: no Act I");
  OK(!(s.inv || []).some((r) => r.item === "nc_letter"), "off: no letter");
  OK(NPCTASKS.list(s).every((e) => !/^nc2/.test(e.key)), "off: no leads");
}
CAMPAIGN2.set(true);

// 2. the story finds you: the letter (read any time), level 5, a place, 6 hours
{
  const s = hero("a"); QUESTS.check(s);
  OK((s.inv || []).some((r) => r.item === "nc_letter"), "after the intro there's a letter");
  OK(!s.quests.nc_act1, "not started yet at level 1 in Riverwood by day");
  const e = NPCTASKS.list(s).find((x) => x.key === "nc2letter"); OK(e && e.act, "the letter is in the Journal with Read");
  e.act.run(s); OK(s.quests.nc_act1 && s.quests.nc_act1.stage === 0, "reading starts Act I");
  OK(!(s.inv || []).some((r) => r.item === "nc_letter"), "letter used up");
  const b = hero("b"); b.level = 5; QUESTS.check(b); OK(b.quests.nc_act1, "level 5 starts it");
  const p = hero("p"); at(p, "Bleak Falls Barrow"); QUESTS.check(p); OK(p.quests.nc_act1, "Bleak Falls Barrow starts it");
  const h = hero("h"); QUESTS.check(h); h.nc2.pt = 6 * 3600; QUESTS.check(h); OK(h.quests.nc_act1, "6 hours of play start it");
  const i = hero("i"); i.intro = { done: false }; i.level = 9; QUESTS.check(i); OK(!i.quests?.nc_act1 && !(i.inv || []).some((r) => r.item === "nc_letter"), "not during the intro");
}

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

// 3. the whole act, then every side quest it starts or offers
{
  const s = hero("main"); s.level = 5; QUESTS.check(s); OK(s.quests.nc_act1, "started");
  const g0 = s.gold;
  walk(s, "nc_act1");
  OK(s.nc2f.nc_act1_done && s.nc2f.nc1_masq_won && s.nc2f.nc_wardens, "act flags set");
  OK((s.inv || []).some((r) => r.item === "tk_nc_second_smile") && (s.inv || []).some((r) => r.item === "nc_never_mask"), "act rewards in the pack");
  OK((s.titles || []).includes("Gate Warden"), "title Gate Warden");
  OK(s.gold > g0 + 1000, "gold rewards paid");
  OK(s.quests.nc_sq_widow && s.quests.nc_sq_twosons && s.quests.nc_sq_tengraves, "story starts its side quests");
  OK(s.nc2.scn && s.nc2.scn.includes("nc1_end"), "the act-end scene is queued");
  OK(s.quests.nc_act2 && s.quests.nc_act2.stage === 0, "Act II starts when Act I ends");
  delete s.quests.nc_act2;   // Act II has its own test (test_ncact2.js); keep this hero's side-quest walk to Act I
  for (const id of ["nc_sq_widow", "nc_sq_twosons", "nc_sq_tengraves"]) walk(s, id);
  for (const id of ["nc_sq_honest", "nc_sq_ghost", "nc_sq_silentmill"]) {
    const d = NCQ.DEFS[id]; at(s, d.hook.place);
    const lead = NPCTASKS.list(s).find((e) => e.key === "nc2lead:" + id); OK(lead && lead.act, id + " lead in the Journal with Talk here");
    if (!s.quests[id]) { const cp = s; const sess = DIALOGUE2.start(cp, d.hook.dlg); for (let g = 0; g < 10 && !sess.ended; g++) { const ops = DIALOGUE2.options(cp, sess); DIALOGUE2.choose(cp, sess, ops[0].i); } }
    OK(s.quests[id], id + " started from its hook talk");
    walk(s, id);
  }
  for (const it of ["tk_nc_two_cups", "nc_masq_shoes", "tk_nc_liars_bead", "nc_watch_shield", "nc_funeral_shroud", "tk_nc_silent_grindstone"]) OK((s.inv || []).some((r) => r.item === it), "side reward " + it);
  // companions: each can be met where the story says, and joins (one at a time)
  for (const [cid, place] of [["nc_brenna", "Riverwood"], ["nc_odalys", "Whiterun"], ["nc_saska", "Whiterun"], ["nc_torb", "Falkreath"]]) {
    if (s.follower) { s.follower = null; if (s.companions) s.companions.active = null; }
    at(s, place); OK(COMPANIONS.meetable(s).some((x) => x.id === cid), cid + " can be met at " + place);
    OK(COMPANIONS.recruit(s, cid) && s.follower && s.follower.id === cid, cid + " joins");
  }
}

// 4. off again after playing: nothing new triggers, nothing breaks
{
  CAMPAIGN2.set(false); const s = hero("off2"); s.level = 10; QUESTS.check(s); OK(!s.quests?.nc_act1, "off: still nothing"); CAMPAIGN2.set(true);
}

// 5. party: the leader moves the story, a teammate on the same step catches up with the same flags
{
  const L = hero("lead"), M = hero("mem"); for (const x of [L, M]) { x.level = 5; QUESTS.check(x); }
  OK(L.quests.nc_act1 && M.quests.nc_act1, "both on Act I");
  doStage(L, "nc_act1"); OK(L.quests.nc_act1.stage === 1, "leader on stage 1");
  const msgs = CAMPAIGN.shareStep(M, CAMPAIGN.leaderStages(L));
  OK(M.quests.nc_act1.stage === 1 && msgs.length === 1, "member catches up one step");
  OK(M.nc2f && M.nc2f["nc_act1:0"], "member gets the stage flag too");
  OK(QUESTS.L.nc_act1.stages[1].obj.fight, "next step is the gate fight");
}

// 6. Polish: quest text translates, the hero's sex shows in talk lines
{
  const s = hero("pl");
  OK(I18N.PL["Ash on the Wind"] === "Popiół na wietrze", "act name in Polish");
  const st = NCQ.DEFS.nc_act1.stages[9].text;
  I18N.setSex("f"); OK(/zobaczyła/.test(st.pl), "woman hero: zobaczyła"); I18N.setSex("m"); OK(/zobaczył /.test(st.pl), "man hero: zobaczył"); I18N.setSex(null);
}
G.isNight = isNight0;
console.log("ncact1 ok (" + n + " checks)");
`, c);
