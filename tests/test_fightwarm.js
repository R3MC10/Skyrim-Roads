/* Fight warm-up (fightwarm.js) and rig.js plan mode. W=/path/to/game/ node test_fightwarm.js — prints ALL OK.
   Without a page nothing runs (no work, no errors); the hooks are in place; PAINTRIG.plan never makes anything itself
   and hands back one job per part the draw would have made. */
const fs = require("fs"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0;
const ok = (c, m) => { n++; if (!c) { console.error("FAIL " + m); process.exit(1); } };

// ---- no page: switched off, harmless
const FW = require(W + "fightwarm.js");
ok(FW.on() === false, "off without a page");
ok(FW.tick({ trip: { status: "travel" } }) === undefined && FW.warm({}) === false, "tick/warm do nothing without a page");
ok(FW.hold({}, {}, () => {}) === false, "hold never holds without a page");
const st = FW.stats(); ok(st.planned === 0 && st.done === 0 && st.queued === 0, "no work queued");
ok(FW._t.upcoming({ trip: { status: "travel" } }).gpu === false, "travel: light warm-up (no GPU)");
ok(FW._t.upcoming({ trip: { status: "encounter", encounter: { name: "Wolf" } } }).foe.name === "Wolf", "encounter: its foe");
ok(FW._t.upcoming({ trip: { status: "event" } }).gpu === true, "event card: full warm-up");
ok(FW._t.upcoming({}) === null, "in town: nothing");

// ---- rig.js plan mode: the part cache is checked, nothing is made, one job per missing part
const rig = fs.readFileSync(W + "rig.js", "utf8");
ok(/function plan\(fn\)/.test(rig) && /return \{[^\n]*\bplan,[^\n]*\bsample\b/.test(rig), "PAINTRIG.plan exported");   // (rig.js now also exports prefer between them)
ok(/if \(!c && DRY\)/.test(rig), "pic() lists instead of baking in plan mode");
global.RIGDATA = require(W + "rigdata.js");
const R = require(W + "rig.js");
let ran = 0; const jobs = R.plan(() => { ran++; });
ok(ran === 1 && Array.isArray(jobs) && jobs.length === 0, "plan runs the draw once; nothing missing → no jobs");
ok(R.plan(() => { throw new Error("x"); }).length === 0 && !R.broken, "a failing draw in plan mode doesn't switch the rig off");

// ---- hooks
const ui = fs.readFileSync(W + "ui.js", "utf8"), fa = fs.readFileSync(W + "fightart.js", "utf8"), html = fs.readFileSync(W + "index.html", "utf8");
ok(/FIGHTWARM\.tick\(S\)/.test(ui), "ui.js tick hook");
ok(/FIGHTWARM\.hold\(el, rec, mount\)/.test(fa), "fightart.js mount hook");
const iW = html.indexOf('src="fightwarm.js"'), iU = html.indexOf('src="ui.js"');
for (const f of ["rig.js", "riglook.js", "fightart.js", "foelook.js", "battlescene.js", "glrender.js", "assets.js"]) ok(html.indexOf(`src="${f}"`) > 0 && html.indexOf(`src="${f}"`) < iW, f + " loads before fightwarm.js");
ok(iW > 0 && iW < iU, "fightwarm.js loads before ui.js");
ok(/\.fscene\[data-prep\]::after/.test(html), "Preparing… note styled");
console.log(`ALL OK (${n})`);
