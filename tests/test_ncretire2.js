// New campaign (hidden): old content that kept surfacing with CAMPAIGN2 on — the dragon-priest masks quest
// ("What to do next"), Miraak's Dragonborn quest, the Civil War "Pick a Side" courier, Daedric black-shrine contracts,
// dragon whispers at inns and loading tips about dragon souls/shouts. Loads the whole game (index.html order).
// Switch off: all of it behaves as before.   node test_ncretire2.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const html = fs.readFileSync(W + "index.html", "utf8");
const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !/^https?:/.test(s));
const store = {};
const c = { console: { log() {}, warn() {}, error() {}, info() {} }, Math, Date, JSON, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  requestAnimationFrame: () => 0, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  navigator: { userAgent: "node" }, location: { search: "", hash: "" } };
c.window = c; c.globalThis = c; c.self = c;
vm.createContext(c);
let loaded = 0;
for (const s of srcs) { try { vm.runInContext(fs.readFileSync(W + s, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: s }); loaded++; } catch (e) { /* DOM-only modules */ } }
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const R = c.NCRETIRE, Q = c.QUESTS, P = c.PRIESTS, B = c.BARGAIN, SQ = c.SIDEQ, LV = c.LIVING, IM = c.IMM;
ok(R && Q && P && B && SQ && LV && IM, "modules load (" + loaded + " scripts)");
const sw = (v) => { c.NC2_FORCE = v; };
const hero = (lvl) => ({ name: "T", level: lvl, race: "nord", stats: {}, skills: {}, quests: {}, nc2f: {}, gold: 500, inv: [], discovered: [], journal: [], location: "Whiterun", dragons: 0 });

// ---- the retired list
for (const id of ["masks", "dragonborn", "cw_choice"]) ok([...R.lines()].includes(id), id + " is retired with the switch on");

// ---- masks of the dragon priests
{
  sw(false); const s = hero(40); R.note(s);
  ok(P.shouldStart(s) === true, "switch off: the masks quest is offered at its level");
  s.quests.masks = { stage: 0, t: 1 }; ok(P.questOn(s), "switch off: masks quest on");
  ok(Q.active(s).some((x) => x.id === "masks"), "switch off: masks quest in the Journal / What to do next");
  sw(true); const t = hero(40); R.note(t);
  ok(P.shouldStart(t) === false, "switch on: the masks quest is never offered");
  try { Q.ensure(t); } catch (e) { /* other ensure parts */ }
  ok(!t.quests.masks, "switch on: QUESTS.ensure doesn't start the masks quest");
  t.quests.masks = { stage: 0, t: 1 };
  ok(!Q.active(t).some((x) => x.id === "masks"), "switch on: an old save's masks quest stays out of the Journal / What to do next");
  ok(!P.questOn(t) && P.marker(t) === null, "switch on: no masks lair marker");
  sw(false);
}
// ---- Pick a Side (Civil War courier)
{
  sw(false); const s = hero(25); const m = SQ.sync(s);
  ok(c.SIDES ? !!s.quests.cw_choice : true, "switch off: the Pick a Side courier comes at level 20+ (" + (m ? "note" : "none") + ")");
  sw(true); const t = hero(25); ok(SQ.sync(t) === null && !t.quests.cw_choice, "switch on: no Pick a Side courier");
  // [fixes3] QUESTS.ensure/check reach sidequest.js's own sync directly (not through SIDEQ.sync): it must stay quiet too
  const u = hero(25); Q.ensure(u); const msgs = Q.check(u) || [];
  ok(!(u.quests && u.quests.cw_choice) && !msgs.some((x) => /Pick a Side/.test(String(x))), "switch on: QUESTS.ensure/check start no Pick a Side quest or note");
  ok(!c.SIDES || !c.SIDES.shouldPrompt(u), "switch on: no 'Three letters' courier popup");
  sw(false);
}
// ---- Daedric black-shrine contracts
{
  sw(true); const t = hero(40); ok(B.canOffer(t) === false && B.rollEvent(t) === null, "switch on: no Daedric shrine contracts");
  sw(false);
}
// ---- dragon whispers at inns
{
  sw(true); const t = hero(30); R.note(t);
  ok(Array.isArray(LV.WH.dragon.where) && LV.WH.dragon.where.length === 0, "switch on: no dragon roost whispers before the thaw");
  t.nc2f.dragons = true; R.note(t);
  ok(LV.WH.dragon.where.length > 0, "after the thaw: dragon whispers come back");
  sw(false); const s = hero(30); R.note(s); ok(LV.WH.dragon.where.length > 0, "switch off: dragon whispers as before");
}
// ---- loading tips
{
  sw(true); const t = hero(10); R.note(t);
  const bad = IM.TIPS.filter((x) => !R.tipOk(x));
  ok(bad.length > 0 && bad.every((x) => R.OLD_TIP.test(x)), "switch on: tips about the old story (dragon souls, shouts, Dawnguard…) are held back (" + bad.length + ")");
  ok(IM.TIPS.filter(R.tipOk).length > 20, "switch on: plenty of other tips left");
  sw(false); const s = hero(10); R.note(s); ok(IM.TIPS.every(R.tipOk), "switch off: every tip shows");
}
// ---- [nc-solstheim] Dawnguard, the Dwemer Lexicon, the side pick, Thalmor/pilgrim encounters, guard barks
{
  const DG = c.DAWNGUARD, SD = c.SIDES, EN = c.ENC, IMB = IM.BARKS;
  ok(DG && SD && EN && IMB, "Dawnguard / sides / encounters / barks load");
  sw(true);
  for (const id of [...DG.LINES, "dw_lexicon"]) ok(R.lines().has(id), "switch on: " + id + " is retired");
  { const t = hero(30); t.location = "Fort Dawnguard"; R.note(t);
    ok(!Q.canJoin(t, "dg_awakening") && typeof Q.join(t, "dg_awakening") === "string" && !t.quests.dg_awakening, "switch on: Dawnguard: Awakening can't be joined");
    t.quests.dg_awakening = { stage: 0, t: 1, done: true }; t.location = "Castle Volkihar";
    ok(!Q.canJoin(t, "dg_volkihar") && !DG.canChoose(t, "dg_volkihar"), "switch on: no side in the vampire war (old save)");
    DG.choose(t, "volkihar"); ok(!t.quests.dg_volkihar, "switch on: DAWNGUARD.choose does nothing");
    t.quests.dg_dawnguard = { stage: 2, t: 1 };
    ok(!Q.active(t).some((x) => /^dg_/.test(x.id)), "switch on: an old save's Dawnguard quests stay out of the Journal");
    t.location = "Markarth"; ok(!Q.canJoin(t, "dw_lexicon") && !Q.active(t).some((x) => x.id === "dw_lexicon"), "switch on: no Dwemer Lexicon");
  }
  { const t = hero(25); R.note(t);
    ok(SD.shouldPrompt(t) === false && SD.needsPick(t) === false, "switch on: no Stormcloak/Legion/Dominion side prompt");
    const r = SD.pick(t, "stormcloak"); ok(r && r.err && !t.side, "switch on: picking a side is refused");
  }
  { const t = hero(25); R.note(t);
    for (const id of ["thalmor", "pilgrims"]) { const d = EN.L.find((x) => x.id === id); ok(d && d.when && d.when(t, {}) === false, "switch on: road encounter " + id + " retired"); }
    ok(IMB.dragon.every((x) => !/Dragonborn/.test(x)) && IMB.elf.every((x) => !/Thalmor/.test(x)), "switch on: guard barks don't say Dragonborn or Thalmor");
  }
  sw(false);
  { const s = hero(30); s.location = "Fort Dawnguard"; R.note(s);
    ok(!R.lines().has("dg_awakening") || !R.retired(s, "dg_awakening"), "switch off: Dawnguard not retired");
    ok(Q.canJoin(s, "dg_awakening"), "switch off: Dawnguard: Awakening can be joined at Fort Dawnguard");
    ok(SD.needsPick(hero(25)) === true, "switch off: the side pick still comes at level 20+");
    const d = EN.L.find((x) => x.id === "thalmor"); ok(!d.when || d.when(s, {}) !== false, "switch off: Thalmor encounter as before");
    ok(IMB.dragon.some((x) => /Dragonborn/.test(x)), "switch off: the old Dragonborn barks");
    s.location = "Markarth"; s.level = 20; ok(Q.canJoin(s, "dw_lexicon"), "switch off: Dwemer Lexicon can be joined in Markarth");
  }
}

// ---- [lairfix] no dragon foe before the thaw: empty lairs get a Hollow squatter, Blackreach's dragon sleeps
{
  const DG = c.DUNGEONS;
  const places = [];
  try { const all = (c.WORLD && (c.WORLD.PLACES || c.WORLD.places)) || {}; for (const k of Object.keys(all)) { const i = DG.info(k); if (i && i.theme === "lair") places.push(k); } } catch (e) { /* none */ }
  for (const k of ["Bonestrewn Crest", "Mount Anthor", "Shearpoint", "Northwind Summit"]) if (!places.includes(k) && DG.info(k)) places.push(k);
  ok(places.length >= 4, "lair places found (" + places.length + ")");
  const enter = (S, p) => { S.location = p; S.trip = null; S.cleared = {}; S.dungeon = null; const r = DG.enter(S); return { r, key: S.dungeon && S.dungeon.boss }; };
  sw(true);
  for (const p of places) {
    const S = hero(30); const { r, key } = enter(S, p);
    const e = key && DG.ENEMY[key];
    ok(!r && key && key !== "dragon" && e && !(e.tags || []).includes("dragon"), "switch on: " + p + " holds no dragon before the thaw (" + key + ")");
  }
  { const S = hero(30); R.note(S); ok(/cold and empty/.test(DG.describe("Bonestrewn Crest")), "switch on: a lair is described as an empty nest"); const { key } = enter(S, "Bonestrewn Crest"); ok(key === "nc_lair_laughing_hound", "Bonestrewn Crest: the laughing hounds' nest"); }
  { const S = hero(30); const { key } = enter(S, "Mount Anthor"); ok(key === "nc_lair_blank", "Mount Anthor: a Blank on the cairn"); }
  { const S = hero(45); S.nc2f = { ending: true, epilogue: true, dragons: true }; const { key } = enter(S, "Bonestrewn Crest"); ok(key === "dragon", "switch on, after the thaw: the dragon is back"); }
  if (c.BLACKREACH) { const S = hero(40); S.location = "Mzark Tower"; ok(c.BLACKREACH.canCall(S) === false, "switch on: Blackreach's dragon can't be called before the thaw"); }
  sw(false);
  { const S = hero(30); R.note(S); ok(/dragon lair/i.test(DG.describe("Bonestrewn Crest")), "switch off: the old lair text"); }
  for (const p of places.slice(0, 3)) { const S = hero(30); const { key } = enter(S, p); ok(key === "dragon", "switch off: " + p + " still has its dragon"); }
}
console.log(fails ? `${fails} of ${n} FAILED` : `ncretire2 ok (${n} checks)`);
process.exit(fails ? 1 : 0);
