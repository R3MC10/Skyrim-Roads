const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// [firstuse] gather.js works its patches out per cell, only where someone looks. Same patches, same order as building
// the whole map at once: checks around() / byId() on a fresh copy (nothing built yet) against the full list.
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
function load() {
  const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy };
  vm.createContext(c);
  const files = ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "smithing.js", "roam.js"];
  if (fs.existsSync(W + "solworld.js")) files.push("solworld.js");
  for (const f of ["perkfx.js"]) if (fs.existsSync(W + f)) files.splice(files.indexOf("powers.js"), 0, f);
  files.push("explore.js", "gather.js");
  for (const f of files) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
  return c;
}
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL", msg); } else console.log("ok  ", msg); };
const lazy = load(), full = load();
const N = full.GATHER.nodes(), key = (L) => L.map((n) => n.id + "@" + n.pos.join(",") + ":" + n.ing).join("|");
// a full list built the old way: buckets from the whole map, in build order
const BUCKET = 60, MW = 1000, MH = 700, BY = new Map();
for (const n of N) { const k = `${Math.floor(n.pos[0] * MW / BUCKET)}:${Math.floor(n.pos[1] * MH / BUCKET)}`; if (!BY.has(k)) BY.set(k, []); BY.get(k).push(n); }
const pxd = (a, b) => Math.hypot((a[0] - b[0]) * MW, (a[1] - b[1]) * MH);
function oldAround(pos, px) {
  const bx = Math.floor(pos[0] * MW / BUCKET), by = Math.floor(pos[1] * MH / BUCKET), reach = Math.ceil(px / BUCKET), out = [];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) for (const n of BY.get(`${bx + dx}:${by + dy}`) || []) if (pxd(pos, n.pos) <= px) out.push(n);
  return out;
}
let same = 0, tried = 0, seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const oy = full.WORLD.SOL_OY || 0;
for (let i = 0; i < 400; i++) {
  const pos = i % 5 === 4 && oy ? [rnd(), oy + rnd() * 0.9] : [rnd(), rnd()], px = [25, 60, 140][i % 3];
  tried++; if (key(lazy.GATHER.around(pos, px)) === key(oldAround(pos, px))) same++;
}
ok(same === tried, `around() gives the same patches in the same order at ${same}/${tried} spots`);
ok(lazy.GATHER.nodes().length === N.length && key(lazy.GATHER.nodes()) === key(N), "nodes() after lazy use: the same full list, same order");
const fresh = load(); let idOk = 0;
for (const n of N) { const m = fresh.GATHER.byId(n.id); if (m && m.ing === n.ing && m.pos.join() === n.pos.join()) idOk++; }
ok(idOk === N.length, `byId() on a fresh copy finds every patch (${idOk}/${N.length})`);
ok(!fresh.GATHER.byId("s9999-9999") && !fresh.GATHER.byId("nope"), "byId() of no patch: nothing");
// the old file, when given, must agree too (W_OLD=/path/to/old/gather.js)
if (process.env.GATHER_OLD && fs.existsSync(process.env.GATHER_OLD)) {
  const o = load(); vm.runInContext(fs.readFileSync(process.env.GATHER_OLD, "utf8").replace(/^const (\w+) =/m, "var $1 ="), o);
  ok(key(o.GATHER.nodes()) === key(N), "same patches as the old whole-map build");
}
// cost: one look around builds a few buckets, not the whole map
const c2 = load(); const t0 = Date.now(); c2.GATHER.around([0.5, 0.5], 140); const t1 = Date.now() - t0;
const t2 = Date.now(); c2.GATHER.nodes(); const t3 = Date.now() - t2;
console.log(`first look around: ${t1} ms · whole map: ${t3} ms`);
ok(t1 * 3 < t3 + 30, "the first look around is much cheaper than building the whole map");
console.log(fails ? `${fails} FAILED` : "all ok");
process.exit(fails ? 1 : 0);
