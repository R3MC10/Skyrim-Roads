const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// Tappable treasure-map X (treasurex.js): hit-testing, the map panel (placepanel.js), Show map, the arrival prompt, i18n.
const fs = require("fs"), vm = require("vm");
const W = __GAME;
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "smithing.js", "roam.js", "explore.js", "mp.js", "placepanel.js", "treasurex.js"])
  vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
let fails = 0;
c.ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL", msg); } else console.log("ok  ", msg); };
vm.runInContext(`
const s = G.newSave("p1", "T", "nord");
G.give(s, "map_tm1"); G.give(s, "map_tm2");
const ms = EXPLORE.marks(s);
ok(ms.length === 2, "two maps, two Xs");
const a = ms.find((m) => m.id === "tm1"), b = ms.find((m) => m.id === "tm2");
// hit test on a fake transform
const tr = { k: 2, ox: -100, oy: -50 }, Wd = 1000, Hd = 700;
const sx = a.pos[0] * Wd * tr.k + tr.ox, sy = a.pos[1] * Hd * tr.k + tr.oy;
ok(TREASUREX.at(s, tr, Wd, Hd, sx, sy)?.id === "tm1", "a tap on the X hits it");
ok(TREASUREX.at(s, tr, Wd, Hd, sx + 25, sy + 10)?.id === "tm1", "a near miss (27 px) still hits it");
ok(TREASUREX.at(s, tr, Wd, Hd, sx + 60, sy) === null, "60 px away misses");
ok(TREASUREX.HIT * 2 >= 44, "the finger target is at least 44 px across");
// the panel, far away
s.x = 0.1; s.y = 0.1; s.location = null;
const ctx = { fmtMin: (m) => m + " min", KIND: {}, party: null, roamSpot: null };
let sp = PLACEPANEL.spec(s, "__tmap:tm1", ctx);
ok(sp && sp.title === "Treasure Map I", "panel title is the map's name");
ok(/crooked pine/.test(sp.pre), "panel shows the map's hint");
ok(sp.actions[0].label === "Go there" && sp.actions[0].data.place === "__tmap:tm1", "far: Go there");
ok(sp.actions.some((x) => x.data.act === "xmapshow"), "Show map is offered");
ok(/away/.test(sp.rows[0][1]), "far: shows how far");
// standing on the X
s.x = a.pos[0]; s.y = a.pos[1];
sp = PLACEPANEL.spec(s, "__tmap:tm1", ctx);
ok(sp.actions[0].label === "Dig" && sp.actions[0].data.act === "xdig" && sp.actions[0].data.id === "tm1", "on the spot: Dig");
ok(/on the spot/.test(sp.rows[0][1]), "on the spot row");
ok(/data-act="xdig"/.test(TREASUREX.mapHTML(s, "tm1")), "Show map on the spot offers Dig");
s.x = 0.1; s.y = 0.1;
ok(/data-place="__tmap:tm1"/.test(TREASUREX.mapHTML(s, "tm1")), "Show map far away offers Go there");
// arrival prompt: only when a trip ends on an X, once
TREASUREX.reset();
s.x = a.pos[0]; s.y = a.pos[1]; s.trip = null;
const opened = []; const io = { open: (h) => (opened.push(h), true) };
TREASUREX.tick(s, io); TREASUREX.tick(s, io); ok(opened.length === 0, "no prompt just for standing on an X");
s.trip = { status: "travel" }; s.x = 0.1; s.y = 0.1; TREASUREX.tick(s, io);
s.trip = null; s.x = b.pos[0]; s.y = b.pos[1]; TREASUREX.tick(s, io);
ok(opened.length === 1 && /data-id="tm2"/.test(opened[0]), "a trip ending on an X asks to dig");
TREASUREX.tick(s, io); ok(opened.length === 1, "asked only once");
const busy = { open: () => false };
s.trip = { status: "travel" }; TREASUREX.tick(s, io); s.trip = null; s.x = a.pos[0]; s.y = a.pos[1];
TREASUREX.tick(s, busy); TREASUREX.tick(s, busy); TREASUREX.tick(s, io); ok(opened.length === 2 && /data-id="tm1"/.test(opened[1]), "a window already open delays the prompt, it isn't lost");
s.trip = { status: "travel" }; TREASUREX.tick(s, io); s.trip = null; s.x = 0.1; s.y = 0.1; TREASUREX.tick(s, io);
s.x = a.pos[0]; s.y = a.pos[1]; TREASUREX.tick(s, io); ok(opened.length === 2, "a trip ending elsewhere doesn't ask later");
s.trip = { status: "travel" }; TREASUREX.tick(s, io); ok(opened.length === 2, "no prompt while travelling past");
s.trip = null;
// dig via the panel's action, then the X is gone
s.x = a.pos[0]; s.y = a.pos[1];
const g0 = s.gold, r = EXPLORE.act(s, "xdig", "tm1");
ok(r.got && s.gold > g0, "Dig gives the treasure");
ok(!EXPLORE.marks(s).some((m) => m.id === "tm1") && PLACEPANEL.spec(s, "__tmap:tm1", ctx) === null, "a dug X is gone and its panel closes");
ok(TREASUREX.mark(s, "tm2") && TREASUREX.mark(s, "nope") === null, "other maps stay; unknown ids are null");
`, c);
// Polish strings
const p = { console, Object, Array, RegExp, String };
vm.createContext(p);
vm.runInContext(fs.readFileSync(W + "i18n_treasurex.js", "utf8"), p);
const ex = vm.runInContext("I18N_EXTRA", p);
c.ok(ex.words["Go there"] === "Idź tam" && ex.words["Dig"] === "Kop" && ex.words["Show map"], "Polish for the buttons");
const pat = ex.pat.find(([re]) => re.test("Treasure Map III"));
c.ok(pat && pat[1]("Treasure Map III".match(pat[0])) === "Mapa skarbu III", "Polish for map names");
const notes = fs.readFileSync(W + "patchnotes.js", "utf8"), m = notes.match(/id: "b402-treasurex"[\s\S]*?\] \}/);
c.ok(m && [...m[0].matchAll(/"([^"]{20,})",/g)].every((x) => ex.words[x[1]]), "patch note lines have Polish");
c.ok(/src="treasurex\.js"/.test(fs.readFileSync(W + "index.html", "utf8")) && /src="i18n_treasurex\.js"/.test(fs.readFileSync(W + "index.html", "utf8")), "scripts are loaded");
console.log(fails ? `${fails} FAILED` : "all ok");
process.exit(fails ? 1 : 0);
