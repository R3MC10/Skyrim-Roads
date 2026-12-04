// Slidable tab bars (slidetabs.js): the pure helpers, the row list and the wiring in index.html.
const fs = require("fs"), path = require("path"), assert = require("assert");
const W = process.env.W || path.join(__dirname, "../game/");
const ST = require(W + "slidetabs.js");
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(ST.modeFor("auto", 3) === "few" && ST.modeFor("auto", 4) === "slide" && ST.modeFor("slide", 2) === "slide", "≤ 3 tabs may wrap, 4+ slide, 'slide' rows always slide");
let e = ST.edges(0, 500, 300); ok(!e.l && e.r && e.over, "at the start only the right edge hides tabs");
e = ST.edges(200, 500, 300); ok(e.l && !e.r, "at the end only the left edge");
e = ST.edges(100, 500, 300); ok(e.l && e.r, "in the middle both");
e = ST.edges(0, 301, 300); ok(!e.over && !e.l && !e.r, "a row that fits shows no fades");
ok(ST.reveal(0, 300, 50, 60, 30, 400) === 0, "a tab in view stays put");
ok(ST.reveal(0, 300, 320, 80, 30, 400) === 130, "a tab past the right edge slides in, clear of the fade");
ok(ST.reveal(200, 300, 100, 60, 30, 400) === 70, "a tab past the left edge slides in, clear of the fade");
ok(ST.reveal(0, 300, 600, 80, 30, 400) === 400, "never past the end");
ok(ST.wheelStep(0, 100, false, 0) === 100 && ST.wheelStep(0, 100, true, 0) === 100 && ST.wheelStep(80, 10, false, 0) === 80, "wheel: the bigger axis wins, shift+wheel works");
ok(ST.wheelStep(0, 3, false, 1) === 48, "wheel in lines");
ok(ST.stepIdx(0, 5, -1) === 0 && ST.stepIdx(4, 5, 1) === 4 && ST.stepIdx(2, 5, 1) === 3, "Q/E and arrows stop at the ends");

const html = fs.readFileSync(W + "index.html", "utf8");
ok(/<script src="slidetabs\.js"><\/script>/.test(html), "index.html loads slidetabs.js");
const css = html.slice(html.indexOf("</style>") + 8);
ok(/\.st-row\{[^}]*flex-wrap:nowrap!important[^}]*overflow-x:auto!important[^}]*overscroll-behavior-x:contain/.test(css), "a slidable row: one line, scrolls sideways, the page doesn't move");
ok(/\.st-row>\*,\.st-few>\*\{[^}]*flex-shrink:0!important[^}]*white-space:nowrap!important/.test(css), "labels never squeezed");
ok(/prefers-reduced-motion:reduce\)\{\.st-row/.test(css), "reduce motion respected");
// every row the module knows is a real row somewhere in the game (no dead selectors), and none is in the fight screen
const src = fs.readdirSync(W).filter((f) => f.endsWith(".js") && !f.startsWith("i18n")).map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
for (const [sel] of ST.ROWS) {
  const cls = sel.match(/^\.([\w-]+)(?:\.([\w-]+))?/), has = sel.match(/data-(act|tw)=(\w+)/);
  const want = has ? `data-${has[1]}="${has[2]}"` : cls[2] || cls[1];
  ok(src.includes(want), `row ${sel} is drawn somewhere (${want})`);
}
ok(!ST.ROWS.some(([s]) => /fc-|hb-tabs|tbf/.test(s)), "the fight screen's rows are left alone");
console.log(`slidetabs ok (${n} checks)`);
