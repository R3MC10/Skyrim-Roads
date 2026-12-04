// Hero tab redesign (starsky.js, herohub.js, invmarks.js + the junk mark in invqol.js):
//   the skill sky's layout (every perk of every tree placed, no label on another label or a star, phone and PC),
//   the small sign drawings, star states and next goals, the build planner, junk / favourite marks and selling junk,
//   the green / red compare against what you wear, and the hub tiles (pacing gates respected).
//   node tests/test_herotab.js  -> "herotab ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
function load(lang) {
  const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
    Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Reflect, Number, String, RegExp, Symbol, Promise, Error, TypeError, process, structuredClone,
    performance: { now: () => 0 }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, navigator: { language: lang, languages: [lang] } };
  c.localStorage = { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : null), setItem() {}, removeItem() {} };
  c.window = c; c.globalThis = c; vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let) (\w+) =/gm, "var $2 =").replace(/^class (\w+)/gm, "var $1 = class $1"), c, { filename: f }); } catch (e) { /* a browser-only file */ } }
  return c;
}
const c = load("en");
const { PERKS, SKYUI, STARSKY, HEROHUB, INVMARK, INVQOL, G, D, WORLD } = c;
ok(STARSKY && HEROHUB && INVMARK && SKYUI && PERKS, "modules load");

// ---------------------------------------------------------------- 1. the sky layout: every perk placed, nothing on top of anything
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
for (const mode of ["phone", "pc"]) for (const [skill, tree] of Object.entries(PERKS.TREES)) {
  const L = SKYUI.layout(tree, { mode });
  ok(tree.every((p) => L.pos[p[0]] && L.labels[p[0]]), `${mode} ${skill}: every perk has a star and a label`);
  const stars = tree.map((p) => ({ id: p[0], x: L.pos[p[0]][0] - 9, y: L.pos[p[0]][1] - 9, w: 18, h: 18 }));
  let lab = 0, st = 0, same = 0;
  for (let i = 0; i < tree.length; i++) {
    const a = L.labels[tree[i][0]];
    for (let j = i + 1; j < tree.length; j++) { if (hit(a, L.labels[tree[j][0]])) lab++; if (L.pos[tree[i][0]][0] === L.pos[tree[j][0]][0] && L.pos[tree[i][0]][1] === L.pos[tree[j][0]][1]) same++; }
    for (const s of stars) if (s.id !== tree[i][0] && hit(a, s)) st++;
  }
  ok(!lab, `${mode} ${skill}: no label on another (${lab})`);
  ok(!st, `${mode} ${skill}: no label on a star (${st})`);
  ok(!same, `${mode} ${skill}: no two stars in one place`);
  ok(tree.every((p) => L.pos[p[0]][0] >= 0 && L.pos[p[0]][1] >= 0 && L.pos[p[0]][0] <= L.W && L.pos[p[0]][1] <= L.H), `${mode} ${skill}: stars inside the sky`);
}
// the small sign drawing in the sky: the same perks, inside its box, no two on one spot
for (const skill of D.ALL_SKILLS) {
  const g = STARSKY.signGeo(skill), tree = PERKS.TREES[skill] || [];
  const ids = Object.keys(g.pts);
  ok(tree.length ? ids.length === tree.length && tree.every((p) => g.pts[p[0]]) : ids.length === 5, `sign ${skill}: one star per perk`);
  ok(ids.every((id) => g.pts[id][0] >= 0 && g.pts[id][0] <= g.w && g.pts[id][1] >= 0 && g.pts[id][1] <= g.h), `sign ${skill}: inside its box`);
  const seen = new Set(ids.map((id) => g.pts[id].join(","))); ok(seen.size === ids.length, `sign ${skill}: no two stars on one spot`);
  ok(g.lines.every(([a, b]) => g.pts[a] && g.pts[b]), `sign ${skill}: lines join stars`);
}
ok(STARSKY.signGeo("One-Handed") === STARSKY.signGeo("One-Handed"), "sign drawings are cached (same shape every time)");

// ---------------------------------------------------------------- 2. star states and next goals
const mk = (lv, sk = 15) => { const s = G.newSave("ht" + lv, "Sky", "nord"); s._test = true; s.level = lv; s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun; for (const k in s.skills) s.skills[k].lvl = sk; s.perks = {}; return s; };
let S = mk(6, 25);
let st = STARSKY.states(S, "One-Handed");
ok(st.armsman.can && !st.armsman.goal, "a root you can take: can, not a goal");
ok(st.bladesman.lock && /Armsman/.test(st.bladesman.need), "needs another perk first: lock + its name " + st.bladesman.need);
PERKS.take(S, "armsman"); st = STARSKY.states(S, "One-Handed");
ok(st.armsman.rk === 1 && st.fighting_stance.can, "Armsman lit, Fighting Stance (20) takeable at 25");
ok(st.bladesman.low && st.bladesman.goal && st.bladesman.need === "One-Handed 30", "Bladesman: a next goal that needs One-Handed 30 (" + st.bladesman.need + ")");
const gl = STARSKY.goals(S, "One-Handed", 3);
ok(gl.length && gl.every((id) => st[id].goal) && st[gl[0]].req <= st[gl[gl.length - 1]].req, "goals: nearest first " + gl.join());
S.level = 2; st = STARSKY.states(S, "One-Handed");   // all points spent: takeable stars become goals that need a point
ok(PERKS.pointsLeft(S) <= 0 && st.fighting_stance.pts && st.fighting_stance.goal && /point/.test(st.fighting_stance.need), "no points: a goal that needs a perk point");
ok(st[STARSKY.goals(S, "One-Handed", 3)[0]].pts, "a point short comes first among goals");
const sg = STARSKY.signs(S); ok(sg.length === D.ALL_SKILLS.length && sg.find((x) => x.skill === "One-Handed").lit === 1, "signs: one per skill, lit count");

// ---------------------------------------------------------------- 3. the build planner
S = mk(10, 40);
ok(!Object.keys(STARSKY.planOf(S)).length && S.perkPlan === undefined, "no plan at first (nothing saved)");
let path0 = STARSKY.planPath(S, "savage_strike");   // needs Fighting Stance, which needs Armsman
ok(path0.map((x) => x[0]).join() === "armsman,fighting_stance,savage_strike" && path0.every((x) => x[1] === 1), "plan path: prerequisites first " + JSON.stringify(path0));
ok(/Savage Strike/.test(STARSKY.planTap(S, "savage_strike")), "plan tap says what it planned");
ok(S.perkPlan.armsman === 1 && S.perkPlan.fighting_stance === 1 && S.perkPlan.savage_strike === 1, "planned with the stars on the way");
let sm = STARSKY.planSum(S);
ok(sm.points === 3 && sm.n === 3 && sm.skills["One-Handed"] === 50 && sm.short === Math.max(0, 3 - PERKS.pointsLeft(S)), "plan cost: 3 points, One-Handed 50 " + JSON.stringify(sm));
STARSKY.planTap(S, "armsman"); ok(S.perkPlan.armsman === 2, "tap a planned ranked perk: one more rank");
ok(STARSKY.planNext(S) === "armsman", "next to take: the lowest takeable planned star");
PERKS.take(S, "armsman"); PERKS.take(S, "armsman");
ok(!("armsman" in STARSKY.planOf(S)), "a planned perk you reached leaves the plan");
ok(STARSKY.planNext(S) === "fighting_stance", "then the next one");
STARSKY.planDrop(S, "fighting_stance");
ok(!("savage_strike" in STARSKY.planOf(S)), "dropping a star drops the planned stars only it opened");
S.skills["One-Handed"].lvl = 15; STARSKY.planTap(S, "bladesman");
ok(STARSKY.planNext(S) === null && STARSKY.planSum(S).skills["One-Handed"] === 30, "a star your skill can't reach yet is never 'next'; the plan says the level it needs");
for (let i = 0; i < 3; i++) STARSKY.planTap(S, "bladesman");
ok(!("bladesman" in STARSKY.planOf(S)), "tapping past the top rank takes it out of the plan");
STARSKY.planTap(S, "bladesman"); STARSKY.planClear(S); ok(S.perkPlan === undefined, "clear");
// a full tree planned on a maxed hero: every perk reachable, the cost adds up
const V = mk(80, 100); let want = 0;
for (const [id, , ranks] of PERKS.TREES["Destruction"]) { if (!c.PACING || c.PACING.perkShown(V, id)) { STARSKY.planTap(V, id); for (let r = 1; r < ranks; r++) STARSKY.planTap(V, id); } }
for (const id of Object.keys(V.perkPlan || {})) want += V.perkPlan[id];
sm = STARSKY.planSum(V); ok(sm.points === want && sm.n === Object.keys(V.perkPlan).length && !Object.keys(sm.skills).length, "a whole tree planned: cost adds up " + sm.points);
let guard = 0; while (STARSKY.planNext(V) && guard++ < 400) PERKS.take(V, STARSKY.planNext(V));
ok(!STARSKY.planNext(V) && (PERKS.pointsLeft(V) <= 0 || !Object.keys(STARSKY.planOf(V)).length || Object.keys(STARSKY.planOf(V)).every((id) => PERKS.canTake(V, id))), "Take next walks the plan without breaking a rule");
// the page draws without NaN / undefined in both views, every sign
const T = mk(12, 35); PERKS.take(T, "armsman");
for (const sk of D.ALL_SKILLS) { c.TABMENU.starSkill = sk; for (const v of ["sky", "sign"]) { STARSKY.view = v; const h = STARSKY.html(T, ""); ok(h.includes('class="panel ss') && !/NaN|undefined/.test(h), `page ${v} ${sk}`); } }
STARSKY.view = "sky"; c.TABMENU.starSkill = "One-Handed";
ok((STARSKY.html(T, "").match(/class="ss-card/g) || []).length === D.ALL_SKILLS.length, "one sign per skill in the sky");
STARSKY.view = "sign"; STARSKY.planTap(T, "savage_strike");
let h = STARSKY.html(T, ""); ok(/class="st[^"]*plan/.test(h) && /class="gh"/.test(h), "planned stars drawn as ghost stars");
ok(/class="st[^"]*goal/.test(h), "next goals drawn brighter");
ok(/data-ss-take="1"/.test(h) || !STARSKY.planNext(T), "Take next in the plan bar");
STARSKY.view = "sky";

// ---------------------------------------------------------------- 4. junk / favourite marks and selling junk
const I = mk(8, 30); I.gold = 0;
const give = (id) => { G.give(I, id); return I.inv.filter((r) => r.item === id).slice(-1)[0]; };
const gem = give("gem_ruby"), sword = give("steel_sword"), potion = give("potion_health");
ok(!INVQOL.isJunk(gem) && !INVQOL.junk(I).some((j) => j.r.id === gem.id), "a gem isn't junk on its own");
ok(/marked Junk/.test(INVQOL.toggleJunk(I, gem.id)) && INVQOL.isJunk(gem), "mark junk");
ok(INVQOL.junk(I).some((j) => j.r.id === gem.id && j.why === "you marked it junk"), "your junk mark puts it on the junk list");
INVQOL.toggleKeep(I, gem.id); ok(!gem.junk && gem.keep, "Keep clears Junk");
INVQOL.toggleJunk(I, gem.id); ok(gem.junk && !gem.keep, "Junk clears Keep");
INVQOL.toggleJunk(I, gem.id); ok(!gem.junk, "unmark");
const worn = G.equipment(I).weapon; if (worn) { worn.junk = 1; ok(!INVQOL.junk(I).some((j) => j.r.id === worn.id), "what you wear is never sold as junk"); delete worn.junk; }
INVQOL.toggleJunk(I, potion.id);
ok(INVMARK.inCat(I, potion, "junk") && !INVMARK.inCat(I, sword, "junk"), "Junk tab: marked things");
ok(INVMARK.counts(I).junk === INVMARK.junkIds(I).size && INVMARK.counts(I).junk >= 1, "Junk count");
INVQOL.toggleKeep(I, sword.id); ok(INVMARK.inCat(I, sword, "favs"), "Favourites tab: kept things");
ok(INVMARK.special("junk") && INVMARK.special("favs") && !INVMARK.special("weapons"), "special tabs");
const t = G.now(); let k = t; while (!G.shopsOpen(k)) k += 600;
const g0 = I.gold, had = I.inv.some((r) => r.id === potion.id);
const msg = INVMARK.sellNow(I, false, k);
ok(had && !I.inv.some((r) => r.id === potion.id) && I.gold > g0 && /Sold/.test(msg) && /Buy it back/.test(msg), "one tap sells the junk: " + msg);
ok(I.inv.some((r) => r.id === sword.id), "kept things stay");
ok(INVMARK.footHTML(I, true) === "" || /iqjunknow/.test(INVMARK.footHTML(I, true)), "junk bar only when there is junk");
INVQOL.toggleJunk(I, gem.id); ok(/iqjunknow/.test(INVMARK.footHTML(I, true)) && !/iqjunknow/.test(INVMARK.footHTML(I, false)), "the one-tap button only at a shop");
ok(/data-act="iqjunkmark"/.test(INVQOL.acts(I, gem, false).join("")), "the Junk button in an item's actions");
ok(/iq-jk/.test(INVQOL.badge(I, gem.item, gem)), "a junk mark in the list");

// ---------------------------------------------------------------- 5. compare arrows: green / red against what you wear
const C = mk(8, 30); const cw = G.equipment(C).weapon;
G.give(C, "iron_dagger"); const dag = C.inv.filter((r) => r.item === "iron_dagger").slice(-1)[0];
G.give(C, "elven_sword"); const big = C.inv.filter((r) => r.item === "elven_sword").slice(-1)[0];
if (cw && D.ITEMS[cw.item].skill === "One-Handed") {
  const a = INVMARK.statCmp(C, dag), b = INVMARK.statCmp(C, big);
  ok(a.cls === "iq-dn" && /^-\d+ against/.test(a.tip), "worse: red, by how much " + JSON.stringify(a));
  ok(b.cls === "iq-up" && /^\+\d+ against/.test(b.tip), "better: green " + JSON.stringify(b));
  ok(INVMARK.statCmp(C, cw).cls === "", "what you wear: no colour");
} else ok(false, "starting weapon is one-handed");
ok(INVMARK.statCmp(C, C.inv.find((r) => D.ITEMS[r.item]?.slot === "potion") || { item: "potion_health", id: -1 }).cls === "", "potions: no compare");

// ---------------------------------------------------------------- 6. the hub tiles and the stats card
const H = mk(1, 15); H.perks = {};
let tiles = HEROHUB.tiles(H).map((x) => x[0]);
ok(["stars", "items", "magic", "stats"].every((x) => tiles.includes(x)), "hub: Skills, Items, Magic, Stats " + tiles);
ok(tiles.includes("perks") === c.MENUS.opened(H, "perks") && tiles.includes("follower") === c.MENUS.opened(H, "follower"), "hub: Perks / Follower only once they're open (pacing)");
const H2 = mk(20, 40); tiles = HEROHUB.tiles(H2);
ok(tiles.find((x) => x[0] === "stars")[3] === PERKS.pointsLeft(H2) && PERKS.pointsLeft(H2) > 0, "Skills tile shows the points to spend");
ok(HEROHUB.word("Magicka") === (c.WORLDNAMES && c.WORLDNAMES.on && c.WORLDNAMES.on() ? c.WORLDNAMES.rn("Magicka") : "Magicka"), "Magicka through the game's own naming");
const card = HEROHUB.card(H2, { figure: "<img>", race: D.RACES[H2.race], fp: { got: 3, all: 9 }, armor: 20, damage: 7 });
ok(/hh-scene/.test(card) && /hh-ring/.test(card) && (card.match(/hh-tile/g) || []).length >= 4 && !/NaN|undefined/.test(card), "the card draws");
ok((card.match(/data-act="tabgo"/g) || []).length === tiles.length, "every tile opens a screen");

// ---------------------------------------------------------------- 7. Polish
const P = load("pl");
const pS = (() => { const s = P.G.newSave("pl", "Sky", "nord"); s._test = true; s.level = 6; for (const k in s.skills) s.skills[k].lvl = 25; s.perks = { armsman: 1 }; return s; })();
P.TABMENU.starSkill = "One-Handed"; P.STARSKY.view = "sky";
const ph = P.STARSKY.html(pS, "");
ok(/Wejdź między gwiazdy/.test(ph) && /punkty atutów/.test(ph) && !/Enter the stars|perk point/.test(ph), "the sky in Polish");
ok(/Umiejętności/.test(P.HEROHUB.tilesHTML(pS)) && !/>Skills</.test(P.HEROHUB.tilesHTML(pS)), "hub tiles in Polish");
ok(P.I18N.tr("Junk") === "Rupiecie" && P.I18N.tr("Marked junk") === "Oznaczone jako rupieć", "junk words in Polish");

console.log(fails ? `herotab FAILED ${fails}/${n}` : `herotab ok (${n} checks)`);
if (fails) process.exit(1);
