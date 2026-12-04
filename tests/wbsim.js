/* wbsim.js: the shared set-up for the Warbeat tests (test_warbeat.js, test_bal_sim_warbeat.js). [warbeat]
   Loads the whole game the way test_bal_stack.js does (every script in index.html, seeded dice, a fixed clock) and
   borrows its heroes (level, gear, perks a player would have) and foes (regular, elite, dungeon master, dragon).
   require("./wbsim.js")({ seed, runs }) → the vm context: c.make, c.hero(kit, L), c.FOES[kind](L), c.party(s, L, foe),
   c.WARBEAT, c.TB, c.G, c.reseed(n). */
const fs = require("fs"), vm = require("vm"), path = require("path");
module.exports = function load(o = {}) {
  const W = process.env.W || path.join(__dirname, "../game/");
  let seed = (o.seed || +(process.env.SEED || 7)) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const M = Object.create(Math); M.random = rnd;
  const T_FIX = +(process.env.T0 || 1800000000) * 1000;
  class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [T_FIX])); } static now() { return T_FIX; } }
  const c = { console, Math: M, Date: FixedDate, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone, RUNS: o.runs || 8, rnd };
  c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: "en" }), setItem() {}, removeItem() {} };
  c.reseed = (n) => { seed = n >>> 0; };
  vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (er) { /* page-only module */ } }
  const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
  vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
  // test_bal_stack.js's heroes and foes (its code sits in a template string there: undo the doubled backslashes)
  const BS = fs.readFileSync(path.join(__dirname, "test_bal_stack.js"), "utf8");
  const from = BS.indexOf("// ------------------------------------------------------------------ heroes"), to = BS.indexOf("function fight(");
  vm.runInContext("const clamp = (x, a, b) => Math.max(a, Math.min(b, x));\n" + BS.slice(from, to).replace(/\\\\/g, "\\") + "\nthis.hero = hero; this.FOES = FOES; this.party = party;", c);
  return c;
};
