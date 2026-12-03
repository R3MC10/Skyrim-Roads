/* test_diag.js: black map round 2 (branch claude/blackmap2) and the Diagnostics screen (game/diag.js).
   Owner's Android phone, 3 Dec 2026, after the round-1 fix: World tab map black, hero bar (level circle, name, date,
   gold) empty, the map's top ribbon empty, no Favourites button, while the panel and tabs below worked. That is the
   screen you get when ui.js start() stops part-way (after the party watcher has drawn the panel): the map's drawing
   loop, the 1 s update and Favourites are set up at its end. This checks that
     - every statement in start() runs on its own (step(...)), so one failing part can't stop the rest,
     - a failing step / update part / map frame is logged and listed in Diagnostics,
     - the map repaints its cached pictures after the phone takes the canvas memory away (WorldMap.lost),
     - DIAG works without a page (snapshot, errors, engine names), and the bug report carries its data,
     - the Menu hub and Settings have a Diagnostics entry. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const W = process.env.W || path.join(__dirname, "../game/");
const read = (f) => fs.readFileSync(path.join(W, f), "utf8");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---------------------------------------------------------------- ui.js start(): every part on its own
const ui = read("ui.js");
const a = ui.indexOf("  function start() {"), b = ui.indexOf("\n  }\n", a);
ok(a > 0 && b > a, "start() found");
const body = ui.slice(a, b).split("\n").slice(1);
let bad = [], depth = 0;
const count = (t) => { let d = 0, q = null; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === "`") q = c; else if (t.startsWith("//", i)) break; else if ("([{".includes(c)) d++; else if (")]}".includes(c)) d--; } return d; };
for (const line of body) {
  if (depth === 0 && /^    \S/.test(line)) {
    const t = line.trim();
    if (!(t.startsWith("step(") || t.startsWith("let ") || t.startsWith("const ") || t.startsWith("//") || t.startsWith("app.innerHTML") || t.startsWith("tabsEl.") || t.startsWith("window.scrollTo"))) bad.push(t.slice(0, 80));
  }
  depth += count(line.replace(/`[^`]*`/g, "``"));
  if (depth < 0) depth = 0;
}
ok(!bad.length, "every statement of start() runs inside step(): " + JSON.stringify(bad.slice(0, 5)));
for (const k of ["requestAnimationFrame", "setInterval", "TABMENU", "FAVWHEEL"]) ok(new RegExp(`step\\("${k}"`).test(ui.slice(a, b)), `${k} is its own step in start()`);
ok(/const step = \(tag, fn\) => guard\("start " \+ tag, fn\)/.test(ui), "step() logs through guard()");
ok(/DIAG\.fail\(tag, e\)/.test(ui), "guard() tells Diagnostics which part failed");
ok(/catch \(e\) \{[^}]*DIAG\.canvasFail\("map", e\)/.test(ui) && /console\.error\("\[tick\] map frame failed:"/.test(ui), "a map frame that throws is logged, the loop goes on");
ok(/DIAG\.track\("map", m, \(\) => \{[^}]*WorldMap\.lost\(\)/.test(ui) && /DIAG\.drew\("map"\)/.test(ui), "the map canvas is tracked and repaints after its memory comes back");
ok(/DIAG\.settingsHTML\(\)/.test(ui) && /DIAG\.isOpen\(\)\) \{ DIAG\.close\(\)/.test(ui), "Settings has Diagnostics; Back closes it");

// run start()'s step() helper the way ui.js does: a throwing part is logged once and the next part still runs
{
  const g = ui.slice(ui.indexOf("  const tickFailed = {};"), ui.indexOf("  function tick() {"));
  const logs = [], fails = [];
  const fn = new Function("console", "DIAG", g + "\nreturn { guard, step };");
  const { step } = fn({ error: (...x) => logs.push(x.join(" ")) }, { fail: (t) => fails.push(t) });
  const ran = [];
  step("A", () => ran.push("A")); step("B", () => { throw new Error("boom"); }); step("C", () => ran.push("C")); step("B", () => { throw new Error("again"); });
  ok(ran.join() === "A,C", "a step after a failing one still runs");
  ok(logs.length === 1 && /\[tick\] start B failed/.test(logs[0]) && fails.join() === "start B", "the failure is logged once and listed: " + logs);
}

// ---------------------------------------------------------------- map.js: repaint after a lost context
const map = read("map.js");
ok(/function lost\(\) \{[\s\S]{0,300}base = null; fog = null;[\s\S]{0,400}INKMAP\.reset\(\)[\s\S]{0,80}MAPTILES\.reset\(\)/.test(map) && /return \{ draw(: safeDraw)?, lost,/.test(map), "WorldMap.lost() drops every cached picture");
// [mapcheck] a failing sharp layer or a failing frame never leaves the map black, and is listed in Diagnostics
ok(/function layer\(name[\s\S]{0,200}DIAG\.fail\("map " \+ name/.test(map) && /layer\("tiles"/.test(map) && /layer\("detail"/.test(map), "the tile and detail layers are guarded and logged");
ok(/function safeDraw\(canvas, v\) \{[\s\S]{0,200}DIAG\.fail\("map draw"[\s\S]{0,200}plain\(canvas, v\)/.test(map), "a failed map frame falls back to the plain painted map");

// ---------------------------------------------------------------- diag.js without a page
global.PATCHNOTES = { LIST: [{ id: "nc2", build: 0 }, { id: "b460", build: 460 }, { id: "b459", build: 459 }], latest: () => ({ build: 0 }) };
const DIAG = require(path.join(W, "diag.js"));
ok(DIAG.snapshot().device.build === 460, "the build is the newest numbered one (a hidden note with build 0 on top doesn't count)");
DIAG.err("uncaught", new Error("x is not defined")); DIAG.fail("start TOWNS", new Error("bad place"));
DIAG.fail("start TOWNS", new Error("second time"));
const snap = DIAG.snapshot();
ok(snap.failed["start TOWNS"] && /bad place/.test(snap.failed["start TOWNS"].text), "a failed part is kept with its first error");
ok(snap.errors.length === 2 && /x is not defined/.test(snap.errors[0]) && /part start TOWNS/.test(snap.errors[1]), "errors are kept in order: " + JSON.stringify(snap.errors));
for (let i = 0; i < 30; i++) DIAG.err("promise", "r" + i);
ok(DIAG.snapshot().errors.length === 20, "only the last 20 errors are kept");
ok(DIAG.engine("Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36") === "Android 14 · WebView 131.0.6778.135", "Android WebView named");
ok(DIAG.engine("Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36") === "Android 13 · Chrome 120.0.0.0", "Chrome on Android named");
ok(/Diagnostics/.test(DIAG.settingsHTML()) && /data-diag="open"/.test(DIAG.settingsHTML()), "the Settings row opens Diagnostics");
const h = DIAG.html();
ok(/Parts that failed/.test(h) && /start TOWNS/.test(h) && /Drawing surfaces/.test(h) && /Pictures/.test(h) && /Last errors/.test(h), "the screen has every section");
global.I18N = { lang: () => "pl" };
ok(/Diagnostyka/.test(DIAG.html()) && /Części, które zawiodły/.test(DIAG.html()) && /Diagnostyka/.test(DIAG.settingsHTML()), "Polish screen");
delete global.I18N;
DIAG._reset();

// ---------------------------------------------------------------- the bug report carries the same data
global.DIAG = DIAG; DIAG.fail("start X", new Error("y"));
const BUG = require(path.join(W, "bugreport.js"));
const p = BUG.payload({ title: "t", text: "x" }, { S: null });
ok(p.state && p.state.diag && p.state.diag.failed["start X"] && Array.isArray(p.state.diag.canvases) && p.state.diag.device, "a bug report includes the Diagnostics data");

// ---------------------------------------------------------------- the Menu hub tile, the page, the patch notes
const hub = read("menuhub.js");
ok(/\["diag", "game", "Diagnostics"/.test(hub) && /case "diag": if \(typeof DIAG !== "undefined"\) DIAG\.open\(\)/.test(hub), "Menu hub has a Diagnostics tile");
const html = read("index.html");
ok(html.indexOf('<script src="diag.js"></script>') > html.indexOf('<script src="bugreport.js"></script>') && html.indexOf('<script src="diag.js"></script>') < html.indexOf('<script src="ui.js"></script>'), "diag.js loads after bugreport.js, before ui.js");
const st = html.lastIndexOf("</style>");
ok(html.lastIndexOf(".modal.diagm") > html.indexOf("</style>") && html.lastIndexOf(".modal.diagm") < st, "its CSS is in the second style block");
ok(/"Diagnostics": "Diagnostyka"/.test(read("i18n_bugreport.js")), "Polish tile name");
console.log(`test_diag ok (${n} checks)`);
