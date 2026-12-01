/* Pictures and sound never change a fight's dice. [fightrng]
   The fight's dice are Math.random (tbfight.js records them for Retry and replays them after the fight screen closes;
   tests seed them). Drawing code that also called Math.random (sparks, blood, shake, snow, the break-bar shards, music,
   arrows, death animations) ate numbers from that stream, so what got drawn (screen size, quality, GPU or Classic, frame
   rate) changed what a foe did next. Picture and sound code now uses VRAND (vrand.js), its own stream.
   Checks:
   1. Seeded fights (same dice seed, same moves) end exactly alike (every log line, health, rounds) whether nothing is
      drawn between steps, a little is drawn, or a lot is drawn (VRAND, ARROWFX shots and ticks, COMBATFX deaths).
   2. The check can fail: drawing with Math.random instead does change some fights (so check 1 means something).
   3. The picture/sound files call Math.random only as the fallback for when VRAND isn't loaded.
   W=/path/to/game/ node test_fightrng.js   (FIGHTS=n, default 40) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const N = +(process.env.FIGHTS || 40);
let fails = 0;
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };

// ---------------------------------------------------------------- the game, loaded the way test_fightfuzz.js does
let dseed = 1;
const dice = () => { dseed = (dseed * 1664525 + 1013904223) >>> 0; return dseed / 4294967296; };
let cseed = 1;   // the player's choices: their own stream, so only the dice are under test
const choice = () => { cseed = (cseed * 22695477 + 1) >>> 0; return cseed / 4294967296; };
const c = { process: { env: process.env }, console: { ...console, log() {}, warn() {} }, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Number, String, structuredClone, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {} };
c.Math.random = dice;
c.window = c; c.globalThis = c;
vm.createContext(c);
const html = fs.readFileSync(W + "index.html", "utf8");
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^http/.test(f) && f !== "ui.js" && f !== "store.js");
ok(files[0] === "vrand.js" || (files[0] === "gameicons.js" && files[1] === "vrand.js"), "vrand.js loads before every other script (after gameicons.js, which must be first and draws no random)");
for (const f of files) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
const tbsrc = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(tbsrc.slice(tbsrc.indexOf("const LEVELS"), tbsrc.indexOf("if (!process.env.SIMONLY)")), c);
ok(typeof c.VRAND === "function" && typeof c.TB !== "undefined" && typeof c.G !== "undefined", "game loaded (VRAND, TB, G)");
c.choice = choice;

vm.runInContext(`
var FR_BUILDS = ["warrior", "twohand", "archer", "mage", "spellsword"];
var FR_ROAD = D.ENCOUNTERS.filter((e) => (e.health || e.hp) > 0 && e.damage > 0 && !e.peaceful && !e.talk && !e.trade).map((e) => e.name);
function frPick(a) { return a[Math.floor(choice() * a.length)]; }
/* one seeded fight; draw(step) runs between steps like a frame of the fight screen. Returns a fingerprint. */
function frPlay(i, draw) {
  const b = frPick(FR_BUILDS), L = frPick([5, 10, 20, 30]), s = fresh(b, L);
  for (const it of ["potion_health", "potion_magicka"]) if (D.ITEMS[it]) G.give(s, it, 2);
  const f = new G.Fight(s, enc(frPick(FR_ROAD), L));
  const ss = new TB.Session(f, {});
  let r = ss.begin(), g = 0;
  draw(0);
  while (!ss.done && g++ < 600) {
    if (r && r.turn === "me") {
      const ms = ["attack", "attack", "power_attack", "block", "end", "potion:health"].concat((s.spells || []).map((x) => "spell:" + x));
      let a = null; for (let k = 0; k < 8 && !a; k++) { const m = frPick(ms); if (m === "end" || ss.canAfford(m)) a = m; }
      r = ss.act(a || "end");
      if (r && r.err) r = ss.act("end");
      if (r && r.turn === "next") r = ss.advance();
    } else if (r && r.turn === "wait") { if (ss.waiting) ss.waiting.skip = true; r = ss.advance(); }
    else r = ss.advance();
    draw(g);
  }
  return JSON.stringify([ss.done, ss.round, Math.round(f.hp * 100), Math.round(f.ehp * 100), f.won, ss.ev.map((e) => String(e.text || ""))]);
}
`, c);

// ---------------------------------------------------------------- what "drawing" does between steps
const AF = c.ARROWFX && c.ARROWFX.scene ? c.ARROWFX.scene({ s: 1, groundY: 200 }) : null;
const CFX = c.COMBATFX || null;
function drawSome(k) {
  return (g) => {
    for (let n = 0; n < k; n++) c.VRAND();
    if (AF) { AF.fire("shot" + g + "-" + k, { x0: 40, y0: 150, x1: 400, y1: 140, dur: 0.4, miss: g % 3 === 0 }); for (let t = 0; t < k; t++) AF.tick(1 / 60); }
    if (CFX) for (let n = 0; n < Math.min(k, 6); n++) CFX.deathOf({ who: "me", wt: "sword", el: null }, "bandit", { melee: true, person: true, gore: true, wt: "sword" });
  };
}
const nothing = () => {};
const badDraw = (g) => { if (g % 2) c.Math.random(); };   // the old way: a picture rolling the fight's dice

function run(i, draw) { dseed = 1000 + i * 7919; cseed = 50 + i * 104729; c.VRAND.seed(i); return vm.runInContext("frPlay", c)(i, draw); }

let same = 0, diffBad = 0, errs = 0;
const firedBefore = AF ? AF.fired() : 0;
for (let i = 0; i < N; i++) {
  let a, b, d, e;
  try { a = run(i, nothing); b = run(i, drawSome(3)); d = run(i, drawSome(40)); e = run(i, badDraw); }
  catch (x) { errs++; if (errs < 4) console.log("  fight " + i + " threw: " + x.message); continue; }
  if (a === b && a === d) same++; else if (fails < 8) console.log("  fight " + i + " changed by drawing");
  if (a !== e) diffBad++;
}
ok(errs === 0, "fights ran without errors");
ok(same === N, `drawing between steps never changes a fight (${same}/${N} identical, little and lots of drawing)`);
ok(!AF || AF.fired() > firedBefore, "the arrow effect really fired while testing (" + (AF ? AF.fired() - firedBefore : 0) + " shots)");
ok(diffBad > 0, `the test can tell: drawing with the fight's dice changes ${diffBad}/${N} fights`);

// ---------------------------------------------------------------- the picture/sound files themselves
const VISUAL = ["fightart.js", "snowfx.js", "sparks.js", "dunfx.js", "sound.js", "foerig.js", "arrowfx.js", "movefx.js", "combatfx.js", "skyart.js", "travelart.js", "tbradial.js"];
const left = [];
for (const f of VISUAL) {
  const src = fs.readFileSync(W + f, "utf8").replace(/\(typeof VRAND\s*===\s*"function"\s*\?\s*VRAND\(\)\s*:\s*Math\.random\(\)\)/g, "VR()").replace(/\(typeof VRAND\s*===\s*"function"\s*\?\s*VRAND\s*:\s*Math\.random\)/g, "VR");
  src.split("\n").forEach((l, n) => { if (/Math\.random/.test(l) && !/rnd = Math\.random\)|\[fightrng-ok\]/.test(l)) left.push(f + ":" + (n + 1)); });
}
ok(left.length === 0, "picture and sound files don't roll the fight's dice" + (left.length ? ": " + left.slice(0, 8).join(", ") : ""));
const tbui = fs.readFileSync(W + "tbui.js", "utf8"), bb = tbui.slice(tbui.indexOf("breakBar"), tbui.indexOf("breakBar") + 1600);
ok(!/[^?:]Math\.random\(\)/.test(bb.replace(/\(typeof VRAND==="function"\?VRAND\(\):Math\.random\(\)\)/g, "")), "the break-bar shards use their own dice");

console.log(fails ? `${fails} FAILED` : "fightrng ok");
process.exit(fails ? 1 : 0);
