const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* The campaign teaches everything (featlock.js + campaign.js): a new hero starts with Items/Journal/Map, features open
   along the main quest, trainer lessons, the Journal's first Track, old saves see everything, Show all, and party
   members catching up on shared active quests. W=/path/to/game/ node test_campaign.js → "campaign ok". */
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

// ---- lessons along the main quest open systems early (in story order)
const h = hero(1); h.quests = { main: { stage: 0, t: 0, bf: 1 } };
ok(!U.open(h, "gathering") && !U.open(h, "shouts") && !U.open(h, "followers"), "level 1: gathering, shouts, followers closed");
h.quests.main.stage = 1; C.applyLessons(h);
ok(U.open(h, "gathering"), "Bleak Falls Barrow opens gathering");
ok(!U.open(h, "shouts"), "shouts still closed at Bleak Falls");
h.quests.main.stage = 2; C.applyLessons(h);
ok(FL.isOpen(h, "magic"), "the Dragonstone (Farengar) opens Magic");
ok((h.inv || []).some((r) => r.item === "tome_sparks") || h.spells.includes("sparks"), "Farengar gives a Sparks tome");
h.quests.main.stage = 3; C.applyLessons(h);
ok(U.open(h, "shouts"), "Dragon Rising opens shouts");
h.quests.main.stage = 4; C.applyLessons(h);
ok(U.open(h, "followers") && U.open(h, "horses"), "Thane: followers and horses open");
h.quests.main.stage = 6; C.applyLessons(h);
ok(U.open(h, "dungeons") && U.open(h, "enchanting"), "Ustengrav opens dungeons, A Blade in the Dark opens enchanting");
ok(h.unlocks.gathering === "story" && h.level === 1, "story unlocks are marked 'story' and don't need the level");
const giv = (h.inv || []).filter((r) => r.item === "tome_sparks").length;
C.applyLessons(h);
ok((h.inv || []).filter((r) => r.item === "tome_sparks").length === giv, "lessons run once");
ok(Object.keys(C.LESSONS).every((k) => +k >= 1 && +k < QUESTS.L.main.stages.length), "every lesson sits on a real main-quest stage");
ok(QUESTS.L.main.stages.length === 7, "the main quest keeps its 7 stages (old progress stays valid)");

// ---- trainer lessons
const t = hero(3); t.quests = { main: { stage: 1, t: 0, bf: 1 } };
const offered = C.offers(t);
ok(offered.includes("train_smith") && offered.includes("train_alch") && offered.includes("train_gather") && offered.includes("train_sneak"), "Whiterun trainers are offered after reaching Whiterun");
ok(!offered.includes("train_magic") && !offered.includes("train_horse"), "Farengar's and the stables' lessons wait for their step");
ok(Object.keys(C.TRAINERS).length >= 6, "at least 6 trainer lessons");
const ent = C.lessonEntries(t);
ok(ent.length === offered.length && ent.every((e) => e.act && e.act.label === "Start lesson" && e.tab === "misc"), "offers show in the Journal with Start lesson");
ok(NPCTASKS.list(t).some((e) => e.key === "lesson:train_smith"), "the Journal (NPCTASKS) lists the lessons");
ok(!U.open(t, "smithing"), "the forge is closed at level 3");
const line = C.startTrainer(t, "train_smith");
ok(/Hot Iron/.test(line) && U.open(t, "smithing") && t.trackQ === "train_smith", "starting Hot Iron opens the forge and tracks it");
ok(!C.offers(t).includes("train_smith"), "a started lesson isn't offered again");
ok(QUESTS.active(t).some((a) => a.id === "train_smith"), "the lesson is a normal Journal quest");
t.skills.Smithing.xp = (t.skills.Smithing.xp || 0) + 10;
const g0 = t.gold; const msgs = QUESTS.check(t);
ok(t.quests.train_smith.done && t.gold >= g0 + 40, "making something finishes Hot Iron (40 gold)");
C.startTrainer(t, "train_gather");
ok(U.open(t, "gathering") && !t.quests.train_gather.done, "Faendal's lesson opens gathering");
t.gather = { got: { a: 2, b: 1 } }; QUESTS.check(t);
ok(t.quests.train_gather.done, "picking three finishes it");
const p = hero(2); p.quests = { main: { stage: 1, t: 0, bf: 1 } };
ok(C.offers(p).includes("train_party"), "the party lesson is offered after the intro");
C.startTrainer(p, "train_party"); QUESTS.check(p);
ok(!p.quests.train_party.done, "the party lesson waits for a party");
p.flk.partied = 1; QUESTS.check(p);
ok(p.quests.train_party.done, "travelling in a party finishes it");

// ---- the Journal: glows until the first Track, then on anything new
const j = hero(1); j.quests = { main: { stage: 1, t: 0, bf: 1 } };
ok(C.journalNew(j), "the Journal glows before the first Track");
C.journalSeen(j);
ok(C.journalNew(j), "...and keeps glowing until a quest is tracked");
const gj = j.gold, m = C.tracked(j);
ok(/Tracked/.test(m) && j.gold === gj + 25, "the first Track gives 25 gold");
ok(C.tracked(j) === "" && j.gold === gj + 25, "...only once");
ok(!C.journalNew(j), "after the first Track the Journal is quiet");
j.quests.main.stage = 2;
ok(C.journalNew(j), "a new quest step makes it glow again");
C.journalSeen(j);
ok(!C.journalNew(j), "opening the Journal stops the glow");
ok(!C.journalNew(old(5)), "old saves: no glow");

// ---- party: shared progress on active quests
const L = hero(5), M = hero(5), X = hero(5);
for (const z of [L, M, X]) z.quests = { main: { stage: 1, t: 0, bf: 1 } };
L.quests.main.stage = 3; L.quests.companions = { stage: 2, t: 0 };
M.quests.companions = { stage: 0, t: 0 };
const qp = C.leaderStages(L);
ok(qp.main === 3 && qp.companions === 2, "the leader's stages go on the party record");
L.quests.train_smith = { stage: 0, t: 0 }; L.quests.opening = { stage: 2, t: 0 };
ok(!("train_smith" in C.leaderStages(L)) && !("opening" in C.leaderStages(L)), "lessons and the opening aren't shared");
const mg = M.gold, r1 = C.shareStep(M, qp);
ok(M.quests.main.stage === 2 && M.quests.companions.stage === 1 && r1.length === 2, "a member a step behind moves on one step per quest");
ok(M.gold > mg, "...and gets that step's reward");
C.shareStep(M, qp);
ok(M.quests.main.stage === 3 && M.quests.companions.stage === 2, "next tick: caught up");
C.shareStep(M, qp);
ok(M.quests.main.stage === 3 && M.quests.companions.stage === 2, "never past the leader");
ok(!X.quests.companions, "someone without that quest doesn't get it");
X.quests.main.done = true; const xr = C.shareStep(X, qp);
ok(xr.length === 0, "finished quests don't move");

// ---- show all features (veterans)
const v = hero(1); v.intro = { done: false };
FL.setShowAll(true, v);
ok(FL.isOpen(v, "magic") && FL.isOpen(v, "social") && U.open(v, "legendary"), "Show all opens everything (level unlocks too)");
FL.setShowAll(false, v);
ok(!FL.isOpen(v, "magic") && !U.open(v, "legendary"), "turning it off closes them again");

console.log(fails ? fails + " FAILED of " + n : "campaign ok (" + n + " checks)");
if (fails) process.exitCode = 1;
`, c);
process.exitCode = c.process.exitCode || process.exitCode;
