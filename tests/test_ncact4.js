// New campaign, Act IV "The Remembering" + its side quests (hidden behind CAMPAIGN2): Act III hands over
// to Act IV; a scripted hero walks every stage from the end-of-Act-III state (talks, fights incl. the Assayer boss), the
// Remembering score gates three stages and wakes Speak the Name and Kindle; Vaalheim opens (NCREG); every side quest; no
// softlocks; rewards land; party catch-up; every text has Polish; switch off = nothing.
//   W=/path/to/game/ node test_ncact4.js   -> "ncact4 ok (N checks)"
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
function doStage(s, id) {
  const v = s.quests[id], st = QUESTS.L[id].stages[v.stage], o = st.obj, d = NCQ.DEFS[id].stages[v.stage].obj;
  const where = o.talk || o.go; if (where) at(s, where);
  night(!!NCQ.DEFS[id].stages[v.stage].night);
  if (NCQ.DEFS[id].stages[v.stage].title.en === "Held Until Payment") { ncHeldStage(s); night(false); return; }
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

const A4 = ["nc_act4", "nc_sq_index", "nc_sq_orphan", "nc_sq_oldletter"];
// 0. data (Vaalheim's places only exist once found: open it on a throwaway hero first)
{ const tmp = hero("tmp"); NCREG.unlock(tmp, "vaalheim"); }
for (const id of A4) {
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
OK(NCQ.DEFS.nc_act4.stages.length === 17, "Act IV has 17 stages");
OK(NCQ.DEFS.nc_act4.stages[8].title.en === "Held Until Payment" && NCQ.DEFS.nc_act4.stages[8].obj.at === "Orotheim" && WORLD.places.Orotheim, "Act IV #8: Orotheim has a map target");
OK(NCQ.DEFS.nc_act4.stages[8].title.pl && NCQ.DEFS.nc_act4.stages[8].text.pl && NCQ.DEFS.nc_act4.stages[8].text.en, "Act IV #8 EN+PL");
OK(!DYNDUN.STORY.has("Orotheim") && WORLD.placeThemes.Orotheim && DYNDUN.FITS[WORLD.placeThemes.Orotheim[0]], "Orotheim is a changing-dungeon place");
for (const [tid, tk] of Object.entries(DIALOGUE2.TALKS)) {
  if (!/^nc(4_|_sq(si|or|lt)_)/.test(tid)) continue;
  for (const [nid, nd] of Object.entries(tk.nodes)) {
    OK(typeof nd.say === "object" && nd.say.en && nd.say.pl, tid + "." + nid + " says in EN+PL");
    for (const o of nd.opts || []) OK(o.text && o.text.en && o.text.pl, tid + "." + nid + " option EN+PL");
  }
}
for (const sc of ["nc4_open", "nc4_priest", "nc4_valley", "nc4_rorik", "nc4_gold", "nc4_trial", "nc4_valdemar", "nc4_end"]) OK(SCENEHOOK.get(sc) && SCENEHOOK.get(sc).shots.length, "scene " + sc);
OK(SCENEHOOK.get("nc4_valley").shots.some((x) => x.kind === "map"), "Vaalheim map cinematic");
OK(D.ITEMS.tk_nc_heart_of_want && D.ITEMS.tk_nc_heart_of_want.slot === "trinket", "Kaelhurn's artifact is a trinket");
const asy = NCQ.DEFS.nc_act4.line.stages[11].obj.fight;
OK(asy.boss && asy.bossProf === "ncb_assayer" && BOSSFIGHT.PROF.ncb_assayer && BOSSFIGHT.PROF.ncb_assayer.th.length === 2, "the Assayer is a 3-phase boss");

// story round 2: the Escrow-Keeper is fought alone at the bottom of Orotheim: a steel-kitted level-29 hero (no potions) wins
// it reliably, but it's a real fight (sim: ~80% win, ~22 turns, about a third of your health left)
{
  let win = 0, turns = 0, hp = 0; const N = 40;
  for (let i = 0; i < N; i++) {
    const s = G.newSave("esc" + i, "T", "nord"); s.id = "esc" + i; delete s.intro; const lv = 29; s.level = lv; s.hpBonus = (lv - 1) * 6; s.spBonus = (lv - 1) * 4;
    for (const sk of Object.values(s.skills)) sk.lvl = Math.min(100, sk.lvl + (lv - 1) * 2);
    for (const it of ["steel_sword", "steel_armor", "steel_helmet", "steel_boots", "steel_gauntlets", "steel_shield"]) { G.give(s, it); G.equip(s, s.inv[s.inv.length - 1].id); }
    G.setHealth(s, G.maxHealth(s), G.now());
    s.nc2f = { nc_act3_done: 1, midpoint: 1 }; NCQ.start(s, "nc_act4"); s.quests.nc_act4.stage = NCSTORY2.idx("nc_act4", "Held Until Payment");
    at(s, "Orotheim"); OK(!DUNGEONS.enter(s), "Orotheim opens (sim " + i + ")");
    const d = s.dungeon; d.row = d.rows.length - 2; d.col = 0; d.room = null; DUNGEONS.enterRoom(s, 0);
    OK(d.room.enemy && d.room.enemy.name === "The Escrow-Keeper", "the master is the Escrow-Keeper");
    const res = DUNGEONS.act(s, "fight");
    if (res.cleared) { win++; hp += G.curHealth(s) / G.maxHealth(s); }
    turns += (res.fight && res.fight.turn) || 0;
  }
  OK(win / N >= 0.6, "a steel-kitted level-29 hero beats the Escrow-Keeper reliably: " + win + "/" + N);
  OK(turns / N >= 10, "not a quick fight: " + (turns / N).toFixed(1) + " turns");
  OK(win && hp / win < 0.8, "not a walkover: " + (hp / Math.max(1, win)).toFixed(2) + " health left");
}

// story round 2: heroes already past Held Until Payment (old numbering) keep their place, once
{
  const T = (i) => NCQ.DEFS.nc_act4.stages[i].title.en;
  OK(T(8) === "Held Until Payment" && T(9) === "The Long Truce", "Act IV's added step sits at 8");
  const old = hero("lay1"); (old.quests = old.quests || {}).nc_act4 = { stage: 10, t: G.now() };   // old numbering: 10 was The Gilded Kiln
  old.nc2f = {}; for (let j = 0; j < 10; j++) old.nc2f["nc_act4:" + j] = 1;
  NCQ.relayout(old);
  OK(old.quests.nc_act4.stage === 11 && T(11) === "The Gilded Kiln", "an old save on the Gilded Kiln doesn't refight earlier steps");
  OK(old.nc2f["nc_act4:10"] && old.nc2f["nc_act4:8"] && !old.nc2f["nc_act4:11"], "stage flags move with it");
  NCQ.relayout(old); OK(old.quests.nc_act4.stage === 11, "moved only once");
  const tr = hero("lay2"); (tr.quests = tr.quests || {}).nc_act4 = { stage: 8, t: G.now() }; NCQ.relayout(tr);   // old 8: the Long Truce
  OK(tr.quests.nc_act4.stage === 8, "an old save on the Long Truce (not done yet) does the new Orotheim step first, then the Truce");
  const bl = hero("lay3"); (bl.quests = bl.quests || {}).nc_act4 = { stage: 7, t: G.now() }; NCQ.relayout(bl);
  OK(bl.quests.nc_act4.stage === 7, "an old save on the Bailiffs is before the new step: unchanged");
  const nw = hero("lay4"); nw.nc2f = { nc_act3_done: 1, midpoint: 1 }; NCQ.start(nw, "nc_act4"); nw.quests.nc_act4.stage = 10; NCQ.relayout(nw);
  OK(nw.quests.nc_act4.stage === 10, "a hero who started on the new numbering is left alone");
  const fr = hero("lay5"); fr.nc2f = { nc4_rorik_back: 1 }; (fr.quests = fr.quests || {}).nc_act4 = { stage: 10, t: G.now() }; NCQ.relayout(fr);
  OK(fr.quests.nc_act4.stage === 10, "a hero who freed Rorikstead is left alone");
}

// 1. switch off: nothing
{
  CAMPAIGN2.set(false); const s = hero("off"); s.level = 30; s.nc2f = { nc_act3_done: 1, midpoint: 1, nc4_open: 1 }; at(s, "Riften"); QUESTS.check(s);
  OK(!(s.quests || {}).nc_act4, "off: no Act IV");
  OK(NPCTASKS.list(s).every((e) => !/^nc2lead:nc_sq_(index|orphan|oldletter)/.test(e.key)), "off: no Act IV leads");
  CAMPAIGN2.set(true);
}

// 2. Act III hands over to Act IV
{
  const s = hero("hand"); s.level = 26; QUESTS.check(s);
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, midpoint: 1 };
  NCQ.start(s, "nc_act3"); s.quests.nc_act3.stage = 14; QUESTS.check(s);
  doStage(s, "nc_act3");
  OK(s.quests.nc_act3.done && s.quests.nc_act4 && s.quests.nc_act4.stage === 0, "Act III's end starts Act IV");
  OK(s.nc2.reg.act === 4, "region act 4");
}

// 3. from the end of Act III: every stage, Remembering gates, Ember wakes, Vaalheim, rewards
{
  const s = hero("main"); s.level = 26; QUESTS.check(s);
  s.quests.nc_act3 = { stage: 15, done: true, t: G.now() };
  s.nc2f = { ...(s.nc2f || {}), nc_act1_done: 1, nc_act2_done: 1, nc_act3_done: 1, midpoint: 1, nc3_father_spared: 1 };
  NCREG.setAct(s, 4);
  NCQ.start(s, "nc_act4"); OK(s.quests.nc_act4 && s.quests.nc_act4.stage === 0, "Act IV started");
  OK(s.nc2.scn && s.nc2.scn.includes("nc4_open"), "opening scene queued");
  const g0 = s.gold;
  doStage(s, "nc_act4"); OK(s.quests.nc_act4.stage === 1, "the white map");
  // stage 1 waits for five remembered things
  QUESTS.check(s); OK(s.quests.nc_act4.stage === 1, "Five Names waits");
  OK(!NCEMBER.known(s, "speak_name"), "Speak the Name still asleep");
  OK(remember(s, 5), "remember five things"); QUESTS.check(s);
  OK(s.quests.nc_act4.stage === 2 && s.nc2f.nc4_five, "five things remembered move the act on");
  OK(NCEMBER.known(s, "speak_name") || NCEMBER.list(s).includes("speak_name"), "Speak the Name wakes");
  OK(s.nc2.scn.includes("nc4_priest"), "the priest twist scene queued");
  doStage(s, "nc_act4"); OK(s.nc2.reg.open.vaalheim && WORLD.places.Vaalheim, "Vaalheim opened");
  OK(s.nc2.scn.includes("nc4_valley"), "Vaalheim map cinematic queued");
  doStage(s, "nc_act4"); doStage(s, "nc_act4");
  OK(s.nc2f.nc4_sigrun && (s.inv || []).some((r) => r.item === "tk_nc_empty_chair"), "sat in the chair");
  // stage 5 waits for three hearths
  QUESTS.check(s); const h0 = NCREM.score(s).hearths;
  if (h0 < 3) { OK(s.quests.nc_act4.stage === 5, "The Old Rites waits for three hearths"); OK(remember(s, 0, { hearthsOnly: true, hearths: 3 }), "relight three hearths"); QUESTS.check(s); }
  OK(s.quests.nc_act4.stage === 6 && s.nc2f.nc4_rites, "the old rites done");
  while (s.quests.nc_act4.stage < 12) { const b = s.quests.nc_act4.stage; doStage(s, "nc_act4"); OK(s.quests.nc_act4.stage > b, "nc_act4 moves on from " + b); }
  OK(s.nc2f.nc4_guarantor && s.nc2f.nc4_truce && s.nc2f.nc4_gold && s.nc2f.nc4_assayer_won, "Rorikstead, the truce, the gold, the Assayer");
  // stage 11 waits for twelve things in three holds
  QUESTS.check(s); if (NCREM.score(s).total < 12) OK(s.quests.nc_act4.stage === 12, "The North Remembers waits");
  OK(remember(s, 12, { holds: 3 }), "remember twelve things in three holds"); QUESTS.check(s);
  OK(s.quests.nc_act4.stage === 13 && s.nc2f.nc4_kindle, "twelve remembered move the act on");
  OK(NCEMBER.known(s, "kindle") || NCEMBER.list(s).includes("kindle"), "Kindle wakes");
  while (!s.quests.nc_act4.done) { const b = s.quests.nc_act4.stage; doStage(s, "nc_act4"); OK(s.quests.nc_act4.done || s.quests.nc_act4.stage > b, "nc_act4 moves on from " + b); }
  OK(s.nc2f.nc4_rorik_back && (s.inv || []).some((r) => r.item === "nc_rorik_drawer_label"), "Rorikstead freed from Orotheim");
  OK(s.nc2f.nc_act4_done && s.nc2f.nc4_valdemar && s.nc2f.nc4_trial && s.nc2f.nc4_torvar_stood, "Act IV finished");
  OK(s.nc2.reg.act === 5, "region act set to 5");
  OK(s.nc2.scn.includes("nc4_end"), "act-end scene queued");
  for (const it of ["tk_nc_heart_of_want", "nc_assayer_loupe", "nc_vaal_ember_brand", "nc_guarantor_receipt", "nc_valdemar_ring"]) OK((s.inv || []).some((r) => r.item === it), "act reward " + it);
  OK(s.gold > g0 + 3500, "gold rewards paid");
  OK(NCFAC.act(s) >= 5, "factions see Act V (Ash Vigil reformed, Two Banners)");
  // side quests
  for (const id of ["nc_sq_index", "nc_sq_orphan", "nc_sq_oldletter"]) {
    const d = NCQ.DEFS[id]; at(s, d.hook.place); s.level = Math.max(s.level, 30);
    const lead = NPCTASKS.list(s).find((e) => e.key === "nc2lead:" + id); OK(lead && lead.act, id + " lead in the Journal with Talk here");
    OK(NCSTORY.talkHere(s) && NCSTORY.talkHere(s).dlg === d.hook.dlg, id + " hook chip here");
    const sess = DIALOGUE2.start(s, d.hook.dlg); for (let g = 0; g < 10 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); DIALOGUE2.choose(s, sess, ops[0].i); }
    OK(s.quests[id], id + " started from its hook");
    walk(s, id);
  }
  for (const it of ["nc_hearth_before_nine", "tk_nc_index_slip", "tk_nc_birthday_candle", "tk_nc_old_ember"]) OK((s.inv || []).some((r) => r.item === it), "side reward " + it);
  OK(s.nc2f.nc_runa_keeper, "Runa keeps the shrine");
}
// Act IV side quests wait for their moment
{ const s = hero("early"); s.level = 30; s.nc2f = {}; at(s, "Winterhold"); OK(!NPCTASKS.list(s).some((e) => e.key === "nc2lead:nc_sq_index"), "Shalidor's Index waits for the midpoint");
  at(s, "Riverwood"); OK(!NPCTASKS.list(s).some((e) => e.key === "nc2lead:nc_sq_oldletter"), "the old letter waits for Vaalheim"); }

// 4. every route of every story talk reaches its flag
for (const [dlg, flag, base] of [["nc4_odalys", "nc4_open"], ["nc4_shepherd", "nc4_shepherd"], ["nc4_sigrun", "nc4_sigrun"], ["nc4_truce", "nc4_truce"], ["nc4_gold", "nc4_gold"],
  ["nc4_trial", "nc4_trial"], ["nc4_trial", "nc4_trial", { nc3_father_spared: 1 }], ["nc4_valdemar", "nc4_valdemar"], ["nc_sqsi_end", "nc_sqsi_read"], ["nc_sqor_shrine", "nc_sqor_sang"], ["nc_sqlt_grave", "nc_sqlt_read"]]) {
  OK(DIALOGUE2.get(dlg), dlg + " exists");
  for (let k = 0; k < 40; k++) {
    const s = hero("r" + k); s.gold = 1000; s.level = 30; s.nc2f = { ...(base || {}) };
    const sess = DIALOGUE2.start(s, dlg);
    for (let g = 0; g < 20 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); if (!ops.length) break; DIALOGUE2.choose(s, sess, ops[(k * 5 + g * 7 + k * g) % ops.length].i); }
    OK(sess.ended, dlg + " route " + k + " ends");
    OK(s.nc2f[flag], dlg + " route " + k + " reaches " + flag);
  }
}
{ const s = hero("ev"); s.level = 30; s.nc2f = { nc3_father_spared: 1 }; const sess = DIALOGUE2.start(s, "nc4_trial");
  for (let g = 0; g < 20 && !sess.ended; g++) { const ops = DIALOGUE2.options(s, sess); const e = ops.find((o) => /Eirik|Let them vote|Then vote|Who among/.test(o.text)) || ops[0]; DIALOGUE2.choose(s, sess, e.i); }
  OK(s.nc2f.nc4_eirik_vote, "a spared Eirik votes for you"); }

// 5. party: leader moves Act IV, teammate on the same step catches up with the same flags
{
  const L = hero("lead"), M = hero("mem");
  for (const x of [L, M]) { x.level = 26; QUESTS.check(x); x.nc2f = { ...(x.nc2f || {}), nc_act3_done: 1, midpoint: 1 }; NCQ.start(x, "nc_act4"); }
  doStage(L, "nc_act4"); OK(L.quests.nc_act4.stage === 1, "leader on stage 1");
  const msgs = CAMPAIGN.shareStep(M, CAMPAIGN.leaderStages(L));
  OK(M.quests.nc_act4.stage === 1 && msgs.length >= 1, "member catches up one step");
  OK(M.nc2f["nc_act4:0"], "member gets the stage flag");
}

// 6. Polish
OK(I18N.PL["The Remembering"] === "Pamiętanie" || (I18N.tr && I18N.tr("The Remembering") === "Pamiętanie"), "act name in Polish");
OK(I18N.PL["Kaelhurn's Assayer"] === "Probierz Kaelhurna", "boss name in Polish");
// [qa4] a stage that finishes by itself (a test, no talk/go) never tells you to "come back" somewhere
OK((NCQ.DEFS.nc_act4.stages || []).length > 5, "act 4 stages found");
for (const st of NCQ.DEFS.nc_act4.stages) if (st.obj && st.obj.test && !st.obj.talk && !st.obj.go)
  OK(!/come back|return to|go back/i.test(typeof st.text === "string" ? st.text : String(st.text)), "no 'come back' on a stage that ends by itself: " + st.title);
G.isNight = isNight0;
console.log("ncact4 ok (" + n + " checks)");
`, c);
