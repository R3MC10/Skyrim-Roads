const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* World tab redesign: the journey diary (jdiary.js), the living map's roads and travellers (livemap.js) and the slim
   HUD's survival icons and settings (worldtab.js), in node.  W=/path/to/game/ node test_worldtab.js -> "worldtab ok". */
const fs = require("fs"), vm = require("vm");
const W = __GAME;
const c = { process: { env: process.env }, console: { log: console.log, warn() {}, error() {} }, Math, Date, JSON, Object, Array, Set, Map, WeakMap, Number, String, RegExp, Symbol, Error, Proxy, Reflect,
  Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array, structuredClone, setTimeout: () => 0, clearTimeout() {}, performance: { now: () => 0 } };
c.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
c.window = c; c.globalThis = c;
vm.createContext(c);
const html = fs.readFileSync(W + "index.html", "utf8");
const order = [...html.matchAll(/<script src="([^"]+\.js)"/g)].map((m) => m[1]);
const WANT = new Set(["data.js", "world.js", "terrain.js", "formulas.js", "engine.js", "wevents.js", "quests.js", "jdiary.js", "livemap.js", "worldtab.js", "patchnotes.js", "i18n_patchnotes_pl.js"]);
for (const f of order) if (WANT.has(f) && fs.existsSync(W + f)) {
  try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let) (\w+) =/gm, "var $2 ="), c, { filename: f }); } catch (e) { console.log("load " + f + ": " + e.message.slice(0, 120)); }
}
vm.runInContext(`
let fails = 0, n = 0; const ok = (cond, m) => { n++; if (!cond) { fails++; console.log("FAIL", m); } };
ok(typeof JDIARY !== "undefined" && typeof LIVEMAP !== "undefined" && typeof WTAB !== "undefined", "modules load in node");

// ---------------- jdiary: a journey from setting out to arriving
const P = WORLD.places, from = "Riverwood", to = "Whiterun";
const S = { id: "me", x: P[from][0], y: P[from][1], location: from, jdiary: [] };
let t = 1.8e9;
ok(JDIARY.tick(S, t) === null, "no trip, no note");
S.trip = { origin: from, destName: to, dest: P[to].slice(0, 2), start: [S.x, S.y], path: [[S.x, S.y], P[to].slice(0, 2)], idx: 0, status: "travel" }; S.location = null;
const n1 = JDIARY.tick(S, t);
ok(n1 && n1.k === "depart" && n1.p.from === from && n1.p.to === to, "setting out is written down " + JSON.stringify(n1));
ok(/Riverwood/.test(JDIARY.text(n1)) && /Whiterun/.test(JDIARY.text(n1)), "the note names both ends: " + JDIARY.text(n1));
ok(JDIARY.tick(S, t + 1) === null, "nothing new, no note");
// trouble on the road
S.trip.status = "encounter"; S.trip.encounter = { name: "Bandit" };
const n2 = JDIARY.tick(S, t + 5);
ok(n2 && n2.k === "trouble", "trouble on the road gets a note");
S.trip.status = "travel";
// quiet notes wait 20 s
const quiet = JDIARY.add(S, "night", { hold: "Whiterun" }, t + 8, S.jdiary[0].trip);
ok(quiet === null, "a quiet note right after another waits");
const later = JDIARY.add(S, "night", { hold: "Whiterun" }, t + 40, S.jdiary[0].trip);
ok(later && later.k === "night", "a quiet note later is written");
// never more than PER_TRIP a journey (forced notes aside)
for (let i = 0; i < 20; i++) JDIARY.add(S, "dawn", {}, t + 100 + i * 30, S.jdiary[0].trip);
ok(S.jdiary.filter((x) => x.trip === S.jdiary[0].trip).length <= JDIARY.PER_TRIP, "at most " + JDIARY.PER_TRIP + " notes a journey");
// arriving
S.trip = null; S.location = to; [S.x, S.y] = P[to];
const n3 = JDIARY.tick(S, t + 900);
ok(n3 && (n3.k === "arrive" || n3.k === "arriveLong") && n3.p.to === to, "arriving is written down " + JSON.stringify(n3));
const js = JDIARY.journeys(S);
ok(js.length === 1 && js[0].from === from && js[0].to === to && js[0].notes.length >= 4, "one journey with its notes " + js.length);
// the weather line with the day of the journey
const wn = { k: "wx", p: { wx: "snow", high: true, day: 3 }, t: 5, trip: "a" };
ok(/^Snow on the (pass|high road), day 3\\.$/.test(JDIARY.text(wn)), "Snow on the pass, day 3: " + JDIARY.text(wn));
// every kind has words, in English and Polish, no leftover braces
for (const [k, list] of Object.entries(JDIARY.T)) for (const [en, pl] of list) ok(en && pl && en !== pl, "words for " + k);
for (const [k, list] of Object.entries(JDIARY.WX)) for (const [en, pl] of list) ok(en && pl && en !== pl, "weather words for " + k);
for (const [k, list] of Object.entries(JDIARY.GROUND)) for (const [en, pl] of list) ok(en && pl && en !== pl && Terrain.NAMES[k], "ground words for " + Terrain.NAMES[k]);
for (const nn of S.jdiary) ok(JDIARY.text(nn) && !/[{}]/.test(JDIARY.text(nn)), "no placeholder left: " + JDIARY.text(nn));
// the Journal section
const ph = JDIARY.panel(S);
ok(/Journey diary/.test(ph) && /jd-trip/.test(ph) && /<details class="jd-trip" open>/.test(ph), "the Journal shows the journey, newest open");
ok(/Journey diary/.test(JDIARY.panel({})) && /Set off/.test(JDIARY.panel({})), "an empty diary says how it fills");
// the book is capped
const big = { id: "b", jdiary: [] };
for (let i = 0; i < 200; i++) JDIARY.add(big, "dawn", {}, 1e9 + i * 100, "trip" + i);
ok(big.jdiary.length === JDIARY.MAX, "at most " + JDIARY.MAX + " notes kept: " + big.jdiary.length);
ok(JDIARY.journeys(big)[0].key === "trip199", "newest journey first");
// a hero in a dungeon writes nothing
ok(JDIARY.tick({ id: "d", dungeon: { place: "x" }, x: 0.5, y: 0.5 }, t) === null, "nothing in a dungeon");

// ---------------- livemap: roads and travellers
const R = LIVEMAP.roads();
ok(R.length >= 10 && R.every((r) => r.pts.length >= 2 && r.len > 4), "the road network as polylines: " + R.length);
const r0 = R[0], a0 = LIVEMAP.along(r0, 0), a1 = LIVEMAP.along(r0, 1);
ok(Math.abs(a0[0] - r0.pts[0][0]) < 1e-9 && Math.abs(a1[0] - r0.pts[r0.pts.length - 1][0]) < 1e-9, "along() runs end to end");
const Wk = LIVEMAP.walkers();
ok(Wk.length > 30 && Wk.length < 400, "travellers on the roads: " + Wk.length);
ok(Wk.some((w) => w.cart) && Wk.some((w) => !w.cart), "walkers and carts");
// travellers move, stay on their road's box and walk back again
const w0 = Wk[0], p0 = LIVEMAP.walkerPos(w0, 0), p1 = LIVEMAP.walkerPos(w0, 30);
ok(p0 && p1 && (p0.x !== p1.x || p0.y !== p1.y), "a traveller moves");
const rr = R[w0.r], xs = rr.pts.map((p) => p[0]), ys = rr.pts.map((p) => p[1]);
let inside = true; for (let s = 0; s < 3000; s += 37) { const p = LIVEMAP.walkerPos(w0, s); if (p.x < Math.min(...xs) - 1e-6 || p.x > Math.max(...xs) + 1e-6 || p.y < Math.min(...ys) - 1e-6 || p.y > Math.max(...ys) + 1e-6) inside = false; }
ok(inside, "a traveller keeps to the road");
// fog: a point far from everything you've seen is fogged, next to a found town it isn't
ok(LIVEMAP.fogged([0.05, 0.05], { discovered: [from], explored: [] }), "far away is fogged");
ok(!LIVEMAP.fogged(P[from].slice(0, 2), { discovered: [from], explored: [] }), "next to a found town is clear");

// ---------------- worldtab: survival icons and the setting
ok(WTAB.need(100) === 0 && WTAB.need(45) === 0 && WTAB.need(30) === 1 && WTAB.need(10) === 2, "need levels: fine / low / very low");
ok(WTAB.enabled() === true, "full-screen map on by default");
let seg = (k, opts, cur) => k + ":" + cur;
ok(/wtFull:on/.test(WTAB.settingsHTML(seg)), "the setting shows On");
ok(WTAB.pref("wtFull", "off") === true && WTAB.enabled() === false, "Off turns it off");
ok(/wtFull:off/.test(WTAB.settingsHTML(seg)), "the setting shows Off");
WTAB.pref("wtFull", "on"); ok(WTAB.enabled(), "and back on");
ok(WTAB.pref("other", 1) === false, "other settings are not ours");

// ---------------- the patch note, in English and Polish
const note = PATCHNOTES.LIST.find((e) => /worldtab/.test(e.id));
ok(note && note.items.length >= 4, "a patch note for the World tab");
const words = (typeof I18N_EXTRA !== "undefined" && I18N_EXTRA.words) || {};
ok(note && words[note.title] && note.items.every((x) => words[x]), "the patch note is in Polish");
ok(new Set(PATCHNOTES.LIST.map((e) => e.id)).size === PATCHNOTES.LIST.length, "patch note ids are unique");
console.log(fails ? fails + " of " + n + " failed" : "worldtab ok (" + n + " checks)");
if (fails) process.exitCode = 1;
`, c);
