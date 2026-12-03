const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* Pacing (pacing.js + featlock.js FEATLOCK.add / gate): a fresh hero sees only the starter set of the new systems, each
   gate opens at its trigger, heroes from before keep everything they reached, Show all features opens all, the "New:"
   cards queue one at a time, every card in English and Polish. W=/path/to/game/ node test_pacing.js → "pacing ok". */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || __GAME;
const ROOT = path.join(W, "..");
const c = { process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Uint32Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, Symbol, Error, structuredClone, setTimeout, clearTimeout };
vm.createContext(c);
const html = fs.readFileSync(W + "index.html", "utf8");
const order = [...html.matchAll(/<script src="([^"]+\.js)"/g)].map((m) => m[1]);
const WANT = new Set(["data.js", "world.js", "terrain.js", "solworld.js", "formulas.js", "perks.js", "perkfx.js", "racefx.js", "legendary.js", "powers.js", "engine.js", "unlocks.js",
  "events.js", "dungeons.js", "towns.js", "wevents.js", "weatherfx.js", "enchanting.js", "quests.js", "npctasks.js", "introquests.js", "horses.js", "horsetravel.js", "cooking.js", "party.js",
  "smithing.js", "ammo.js", "survival.js", "shopcap.js", "pouches.js", "perks2x.js", "stacks.js", "magic.js", "tomes.js", "spellbook.js", "spellcraft.js", "reactions.js", "tbfight.js",
  "foekit.js", "foeintent.js", "combatmod.js", "spellsmod.js", "spellresearch.js", "huntgame.js", "huntmod.js", "mapqol.js", "featlock.js", "campaign.js", "gearmod_data.js", "gearmod.js", "museum.js", "pacing.js"]);
const loaded = [], skipped = [];
for (const f of order) if (WANT.has(f) && fs.existsSync(W + f)) {
  try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); loaded.push(f); } catch (e) { skipped.push(f + ": " + e.message.slice(0, 80)); }
}
let fails = 0, n = 0;
const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
for (const f of ["featlock.js", "pacing.js", "survival.js", "combatmod.js", "spellsmod.js", "huntmod.js", "museum.js", "pouches.js", "perks2x.js"]) ok(loaded.includes(f), "loads " + f + (skipped.length ? " (skipped: " + skipped.join(" | ") + ")" : ""));
c.__ok = ok;
vm.runInContext(`
var LANG = "en"; var I18N = { lang: () => LANG, tr: (x) => x, add() {} };
const ok = __ok, FL = FEATLOCK, U = UNLOCKS, P = PACING;
const IDS = P.GATES.filter((g) => !g.hidden).map((g) => g.id);
const hero = (lv = 1) => { const s = G.newSave("pc" + Math.random(), "Remi", "nord"); U.newHero(s); s.level = lv; s.location = null; s.x = 0.5; s.y = 0.5; s.intro = { done: lv > 1 }; FL.apply(s); return s; };
const old = (lv = 1) => { const s = G.newSave("old" + Math.random(), "Old", "nord"); s.level = lv; s.x = 0.5; s.y = 0.5; return s; };
FL.setShowAll(false);

// ---- every gate is registered and documented
ok(IDS.length >= 13, "13+ paced systems registered (" + IDS.length + ")");
for (const id of IDS) ok(FL.get(id) && FL.get(id).q, id + " is a paced FEATLOCK feature");
ok(typeof FL.add === "function" && typeof FL.gate === "function" && typeof U.add === "function", "the gating API: FEATLOCK.add, FEATLOCK.gate, UNLOCKS.add");

// ---- a fresh hero sees only the starter set
const s = hero(1);
ok(s.flk && s.flk.pv === FL.PACE_V, "a new hero is paced from the start (S.flk.pv)");
for (const id of IDS) ok(!FL.isOpen(s, id), "fresh hero: " + id + " is closed");
const hud = SURV.hudHTML(s);
ok(/Warmth/.test(hud) && /Food/.test(hud), "fresh hero: warmth and food meters show");
ok(!/Drink/.test(hud) && !/Rest/.test(hud), "fresh hero: no drink or rest meter yet");
ok(SURV.rates(s).drink === 0 && SURV.rates(s).rest === 0, "fresh hero: drink and rest don't drop while hidden");
ok(!SURV.effects(s).some((e) => /Refreshed|Thirsty|Tired|Parched|Exhausted/.test(e.name)), "fresh hero: no drink/rest effects");
ok(SURV.campHTML(s) === "", "fresh hero (in the escape): no Camp card");
ok(!FL.gate(s, "surv_camp", { discover: true }), "camping can't be discovered during the intro");
const f = { s, e: { name: "Bandit" }, ehp: 50, sp: 200, hp: 100 };
ok(!CMOD.can(f), "fresh hero: no dodge roll yet");
ok(!REACT.moves(f).some((m) => m[0] === CMOD.MOVE), "fresh hero: Dodge isn't on the action bar");
ok(U.section(s, "hmlodge") === false && U.section(s, "museum") === false, "fresh hero: no hunters' lodge, no Hall of Finds in the Area tab");
ok(U.sections(s, ["inn", "hmlodge", "museum"]).join() === "inn", "UNLOCKS.sections drops paced sections");
ok(U.act(s, "mqkey") && /Not yet/.test(U.lockedLine(U.act(s, "mqkey"))), "fresh hero: the map key button is refused with a gentle line");
ok(U.act(s, "srch") !== null, "fresh hero: research buttons are refused");
ok(SPELLRESEARCH.html(s) === "", "fresh hero: no spell research screen");
ok(HUNTMOD.wildHTML(s) === "" && HUNTMOD.tick(s) === "", "fresh hero: no tracks");
const pouch = Object.keys(D.ITEMS).find((id) => D.ITEMS[id].pouch);
ok(pouch && !SHOPCAP.filter([pouch, "food_bread"]).includes(pouch) && SHOPCAP.ok(pouch) === false, "fresh hero: pouches aren't sold");
const deep = PERKS2X.ADDED.find((id) => PERKS.BY_ID[id] && PERKS.BY_ID[id].req && PERKS.BY_ID[id].req[0] >= 30);
const vanilla = Object.keys(PERKS.BY_ID).find((id) => !PERKS2X.ADDED.includes(id));
ok(deep && !P.perkShown(s, deep), "fresh hero: deeper overhaul perks are hidden (" + deep + ")");
ok(P.perkShown(s, vanilla), "fresh hero: the plain perks show");
ok(/body\\.fl-lock-map_key #mqBtn/.test(FL.css()), "locked map key is hidden by a body class");

// ---- each gate opens at its trigger
const t = hero(1); t.intro.done = true;
t.level = 2; FL.sync(t, true);
ok(FL.isOpen(t, "cm_dodge") && CMOD.can({ ...f, s: t }), "level 2: the dodge roll opens");
const t2 = hero(1); t2.intro.done = true; t2.lt = { foes: 2 }; ok(FL.isOpen(t2, "cm_dodge"), "or after your first two fights");
ok(!FL.isOpen(t, "surv_drink"), "level 2: no thirst yet");
ok(FL.gate(t, "surv_camp", { discover: true }) && FL.isOpen(t, "surv_camp"), "level 2 in the wilds: the first stop teaches camping");
ok(SURV.campHTML(t) !== "", "the Camp card shows once camping is open");
t.level = 3; FL.sync(t, true);
ok(FL.isOpen(t, "surv_drink") && /Drink/.test(SURV.hudHTML(t)), "level 3: thirst joins the meters");
const t3 = hero(1); t3.intro.done = true; t3.quests = t3.quests || {}; t3.quests.nc_act1 = { stage: 1 }; ok(FL.isOpen(t3, "surv_drink"), "or the first step of act 1");
t.level = 4; FL.sync(t, true);
ok(FL.isOpen(t, "surv_rest") && /Rest/.test(SURV.hudHTML(t)) && SURV.rates(t).rest > 0, "level 4: rest joins the meters");
const j = hero(2); j.intro.done = true;
ok(!FL.gate(j, "cm_injury", { discover: true }), "level 2: a big hit leaves no injury yet");
j.level = 3; ok(FL.gate(j, "cm_injury", { discover: true }) && FL.isOpen(j, "cm_injury"), "level 3: the first big hit opens injuries");
// combos: the first two different spells in a row at one foe
const cf = (s0) => { const e = { name: "Wolf" }; const sp = D.SPELLS.flames, fr = D.SPELLS.frostbite; const fo = { s: s0, e, ehp: 80, turn: 2, smLast: { ...SPELLSMOD.tagOf(sp), r: 2, e, id: "flames" } }; return SPELLSMOD.comboAfter(fo, fr, "frostbite", 90, "You hit for 10"); };
const m1 = hero(1); ok(!/Combo!/.test(cf(m1)) && !FL.isOpen(m1, "spl_combo"), "no combo during the escape");
const m2 = hero(1); m2.intro.done = true; const out = cf(m2);
ok(FL.isOpen(m2, "spl_combo") && /Combo!/.test(out), "the first two different spells in a row open combos (" + out + ")");
const r = hero(1); r.intro.done = true; r.level = 15; ok(FL.isOpen(r, "spl_research") && SPELLRESEARCH.html(r) !== "" && U.act(r, "srch") === null, "spell research opens (College, or level 15)");
const r2 = hero(3); r2.quests = r2.quests || {}; r2.quests.college = { stage: 1 }; ok(FL.isOpen(r2, "spl_research"), "joining the College opens research");
const rite = Object.keys(D.SPELLS).find((k) => D.SPELLS[k].kind === "ritual");
const r3 = hero(3); r3.spells.push(rite); ok(FL.isOpen(r3, "spl_rite"), "learning a ritual brings its explanation card");
const pk = hero(P.PLV); const dsk = PERKS.BY_ID[deep].skill; pk.skills[dsk].lvl = PERKS.BY_ID[deep].req[0] - P.NEAR;
ok(P.perkShown(pk, deep), "a deeper perk shows once the skill is " + P.NEAR + " below what it needs");
ok(FL.isOpen(pk, "p2x_styles") || !PERKS2X.ADDED.some((id) => PERKS.BY_ID[id].style && PERKS.BY_ID[id].skill === dsk), "perk styles get their card when the first style is near");
const h = hero(4); h.intro.done = true; FL.sync(h, true);
ok(FL.isOpen(h, "hm_lodge") && U.section(h, "hmlodge"), "level 4: the hunters' lodge opens (gathering is open)");
ok(!FL.isOpen(h, "hm_tracks"), "tracks wait for a lodge visit");
h.location = "Whiterun"; HUNTMOD.townHTML(h); h.location = null;
ok(FL.isOpen(h, "hm_tracks"), "a visit to the hunters' lodge opens tracking");
const mu = hero(3); const slot = MUSEUM.allSlots()[0];
if (slot) { ok(!FL.isOpen(mu, "museum"), "no museum before a unique"); G.give(mu, slot, 1); ok(FL.isOpen(mu, "museum") && U.section(mu, "museum"), "the first unique find opens the Hall of Finds"); }
const mk = hero(1); mk.intro.done = true; mk.discovered = [...new Set(mk.discovered || [])];
for (const p of Object.keys(WORLD.places).filter((p) => !mk.discovered.includes(p)).slice(0, 3)) mk.discovered.push(p);
ok(FL.isOpen(mk, "map_key"), "three new places found: the map key opens");
const po = hero(1); po.intro.done = true; FL.apply(po);
ok(!FL.isOpen(po, "pouches"), "light pack: no pouches yet");
G.give(po, "iron_ingot" in D.ITEMS ? "iron_ingot" : "mat_iron", Math.ceil(G.capacity(po) * 0.9 / Math.max(0.1, (D.ITEMS.mat_iron || D.ITEMS.iron_ingot || { weight: 1 }).weight || 1)));
ok(FL.isOpen(po, "pouches") && SHOPCAP.filter([pouch]).includes(pouch), "a heavy pack opens pouches in shops (" + Math.round(G.carried(po)) + "/" + G.capacity(po) + ")");
const lv6 = hero(6); FL.apply(lv6); ok(FL.isOpen(lv6, "pouches"), "or level 6");

// ---- heroes from before this build keep what they reached; old saves see everything
const v = hero(8); v.intro.done = true; delete v.flk.pv; v.camp = { pos: [0.5, 0.5], until: 1 }; v.hmod = { kills: { wolf: 2 }, skins: 2, wall: [], bnt: [] }; v.cmInj = [{ id: "deep_cut" }];
FL.sync(v, true);
for (const id of ["surv_drink", "surv_rest", "surv_camp", "cm_dodge", "cm_injury", "hm_lodge", "hm_tracks", "map_key", "pouches", "p2x_deep"]) ok(FL.isOpen(v, id), "existing level-8 hero keeps " + id);
ok(!(v.flk.q || []).length, "and gets no pile of cards for them");
ok(P.perkShown(v, deep), "existing hero: full perk trees");
const o = old(1);
for (const id of IDS) ok(FL.isOpen(o, id), "old save: " + id + " open");
ok(/Drink/.test(SURV.hudHTML(o)) && P.perkShown(o, deep), "old save: full survival meters and perk trees");

// ---- Show all features
const a = hero(1);
FL.setShowAll(true, a);
ok(IDS.every((id) => FL.isOpen(a, id)) && CMOD.can({ ...f, s: a }) && /Rest/.test(SURV.hudHTML(a)), "Show all features opens every paced system");
FL.setShowAll(false, a);
ok(!FL.isOpen(a, "surv_rest") && !FL.isOpen(a, "pouches"), "turning it off closes them again");

// ---- cards: queued, one at a time
const q = hero(1); q.intro.done = true; q.level = 4; q.lt = { foes: 3 };
FL.sync(q);
const N = (q.flk.q || []).length;
ok(N >= 3, "several systems opening at once wait in a queue (" + N + ")");
const c1 = FL.nextCard(q, 1000, true);
ok(c1 && c1.name && q.flk.seen[c1.id], "the first card comes when the screen is calm");
ok(FL.nextCard(q, 1001, true) === null, "no second card right after the first");
ok(FL.nextCard(q, 1000 + FL.GAP, false) === null, "no card while something else is on screen (or a fight)");
const c2 = FL.nextCard(q, 1000 + FL.GAP, true);
ok(c2 && c2.id !== c1.id, "the next card comes later, one at a time");
ok(!FL.enqueue(q, c1.id), "a card already seen never comes again");
ok(q.flk.q.length === N - 2, "the rest still wait");

// ---- English and Polish
for (const g of P.GATES.filter((g) => !g.hidden)) {
  ok(g.name && g.line && g.pl && g.pl.name && g.pl.line && g.pl.line !== g.line, g.id + ": card in English and Polish");
  ok(!/fallout/i.test(g.line + g.pl.line), g.id + ": no Fallout");
}
LANG = "pl"; const tp = FL.cardText("surv_drink"); ok(tp.kicker === "Nowość" && tp.title === "Pragnienie", "the card reads Polish in Polish");
LANG = "en"; const te = FL.cardText("surv_drink"); ok(te.kicker === "New" && te.title === "Thirst", "and English in English");
// [qa4] a brand-new hero's first trips: no giant or troll (high danger) on the road before level 3
{ const r = G.newSave("rd" + Math.random(), "Remi", "nord"); r.location = null; r.x = 400; r.y = 300; let hi = 0;
  for (let i = 0; i < 300; i++) { const e = G.rollEncounter(r, 1e6 + i * 977); if (e && e.danger === "high") hi++; }
  ok(hi === 0, "level 1: no high-danger road foes (" + hi + ")");
  r.level = 5; let hi5 = 0; for (let i = 0; i < 300; i++) { const e = G.rollEncounter(r, 1e6 + i * 977); if (e && e.danger === "high") hi5++; }
  ok(hi5 > 0, "level 5: they come back (" + hi5 + ")"); }
`, c);

// ---- files and docs
const idx = (f) => order.indexOf(f);
ok(idx("pacing.js") > idx("featlock.js") && idx("pacing.js") > idx("museum.js") && idx("pacing.js") < idx("ui.js"), "index.html loads pacing.js after featlock.js and the mods, before ui.js");
const doc = fs.existsSync(path.join(ROOT, "PACING.md")) ? fs.readFileSync(path.join(ROOT, "PACING.md"), "utf8") : "";
ok(doc.length > 0, "PACING.md exists");
for (const g of c.PACING.GATES.filter((g) => !g.hidden)) ok(doc.includes(g.id), "PACING.md lists " + g.id);
const cl = fs.existsSync(path.join(ROOT, "CLAUDE.md")) ? fs.readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8") : "";
ok(/New content arrives gradually/.test(cl), "CLAUDE.md has the standing rule");
ok(/FEATLOCK\.gate/.test(fs.readFileSync(W + "featlock.js", "utf8").slice(0, 5000)), "featlock.js documents the gating API at the top");
console.log(fails ? fails + " FAILED of " + n : "pacing ok (" + n + " checks)");
if (fails) process.exitCode = 1;
