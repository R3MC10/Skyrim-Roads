const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* Features that open as you play (featlock.js): what a new hero sees, what opens when, old saves see everything,
   Show all features. W=/path/to/game/ node test_featlock.js → "featlock ok". */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME;
const c = { process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String };
vm.createContext(c);
const F = ["data.js", "world.js", "terrain.js", "solworld.js", "formulas.js", "perks.js", "perkfx.js", "legendary.js", "powers.js", "engine.js", "unlocks.js",
  "events.js", "dungeons.js", "towns.js", "encounters.js", "quests.js", "npctasks.js", "introquests.js", "featlock.js", "campaign.js"];
for (const f of F) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const FL = FEATLOCK, C = CAMPAIGN, U = UNLOCKS;
const hero = (lv = 1) => { const s = G.newSave("cg" + Math.random(), "Remi", "nord"); U.newHero(s); s.level = lv; s.location = null; return s; };
const old = (lv = 1) => { const s = G.newSave("old" + Math.random(), "Old", "nord"); s.level = lv; return s; };   // a save from before this build: no S.flk

// ---- a new hero starts with Items, Journal and Map only
const s = hero(1);
ok(!!s.flk, "UNLOCKS.newHero marks a new campaign hero (S.flk)");
s.intro = { done: false };                                     // the escape dungeon (intro.js) is running
for (const id of ["town", "skills", "magic", "social"]) ok(!FL.isOpen(s, id), id + " is hidden at the start");
ok(U.tab(s, "@magic") === false && U.tab(s, "stars") === false && U.tab(s, "stats") === false, "Magic, Skills and Stats sub-tabs are hidden at the start");
ok(U.tab(s, "@items") !== false && U.tab(s, "hero") !== false, "Items and the character sheet stay");
s.intro.done = true;
ok(FL.isOpen(s, "social"), "Social opens after the intro");
const s2 = hero(1); s2.intro = { done: false }; s2.flk.met = 1;
ok(FL.isOpen(s2, "social"), "Social opens early when you meet another player");
s.location = "Whiterun";
ok(FL.isOpen(s, "town"), "the Area tab opens in the first town");
s.level = 2;
ok(FL.isOpen(s, "skills"), "Skills and stats open at the first level-up");
ok(!FL.isOpen(s, "magic"), "Magic still waits for a spell");
s.spells.push("sparks");
ok(FL.isOpen(s, "magic"), "Magic opens with the first new spell");
const s3 = hero(1); s3.skills.Destruction.xp = (s3.skills.Destruction.xp || 0) + 5;
ok(FL.isOpen(s3, "magic"), "Magic opens after the first cast (magic skill XP rises)");
const fresh = FL.sync(s, true);
ok(fresh.length >= 3 && s.flk.o.town && s.flk.o.magic, "sync records what opened (and it stays open)");
s.location = null; s.level = 1;
ok(FL.isOpen(s, "town") && FL.isOpen(s, "skills"), "once open, a feature stays open");

// ---- old saves see everything
const o = old(1);
for (const id of ["town", "skills", "magic", "social"]) ok(FL.isOpen(o, id), "old save: " + id + " open");
ok(U.tab(o, "@magic") !== false && U.tab(o, "stars") !== false, "old save: sub-tabs open");
ok(C.offers(o).length === 0, "old save: no lessons pushed on them");

// ---- [qa4] a system's own "New:" card (careers, districts, homes, road tales) waits in the same queue: one at a time
{ const h = hero(3); h.intro = { done: true }; h.flk.q = [];
  ok(FL.card(h, { key: "jm:hunter", kicker: "New", title: "Hunter ranks", line: "Ranks." }) === true, "a mod card is queued for a paced hero");
  ok(FL.card(h, { key: "jm:hunter", title: "Hunter ranks" }) === false, "the same card is never queued twice");
  FL.enqueue(h, "skills");
  const a = FL.nextCard(h, 1000, true), b = FL.nextCard(h, 1003, true), b2 = FL.nextCard(h, 1009, true);
  ok(a && a.name === "Hunter ranks" && a.card, "the mod card comes out of the queue first: " + (a && a.name));
  ok(!b && b2 && b2.id === "skills", "the next card waits the gap (GAP seconds)");
  ok(FL.card(h, { key: "jm:hunter", title: "Hunter ranks" }) === false, "a card already shown never comes back");
  const pushed = []; const R0 = globalThis.REWARDS; globalThis.REWARDS = { push: (r) => pushed.push(r) };
  ok(FL.card(old(3), { key: "td:new:x", title: "District" }) === false && pushed.length === 1, "an old save (no pacing) gets the card at once");
  globalThis.REWARDS = R0; }

// ---- show all features (veterans)
const v = hero(1); v.intro = { done: false };
FL.setShowAll(true, v);
ok(FL.isOpen(v, "magic") && FL.isOpen(v, "social") && U.open(v, "legendary"), "Show all opens everything (level unlocks too)");
FL.setShowAll(false, v);
ok(!FL.isOpen(v, "magic") && !U.open(v, "legendary"), "turning it off closes them again");

ok(typeof FL.css() === "string" && /fl-lock-magic/.test(FL.css()) && /data-tab=social/.test(FL.css()), "locked buttons are hidden by body classes (not greyed)");
ok(FL.settingsRow((k, o, cur) => k + ":" + cur).includes("showAll"), "Settings has the Show all features row");
console.log(fails ? fails + " FAILED of " + n : "featlock ok (" + n + " checks)");
if (fails) process.exitCode = 1;
`, c);
process.exitCode = c.process.exitCode || process.exitCode;
