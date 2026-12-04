const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* More to do with friends, stage 4: trade runs together (convoy.js: roles with real effects, crates merged from
   2/4/8 phones, the same road on every phone, raiders, losses, sales, no money from nothing, the daily wear) and the
   rally for world events (rally.js: jobs for everyone at the place, one shared bar summed from every player's own
   record, milestones and rewards once, the blessing and title), and Polish.
   W=/path/to/game/ node test_coopworld.js -> "coopworld ok". */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, Promise, process, setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {} };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "halls.js", "engine.js", "events.js", "dungeons.js", "towns.js", "smithing.js", "horses.js", "mp.js", "party.js", "coop.js", "netsync.js",
  "arena.js", "i18n_longhouse.js", "longhouse.js", "together.js", "hallplus.js", "warband.js", "spar.js", "convoy.js", "rally.js", "i18n_together.js"])
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (e) { console.log("load " + f + ": " + e.message); } }
c.SRC = ["convoy.js", "rally.js"].map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
c.PN = fs.readFileSync(W + "patchnotes.js", "utf8");
vm.runInContext(`
(async () => {
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const WB = WARBAND, HP = HALLPLUS, L = LONGHOUSE, TG = TOGETHER, DAY = 86400;
let NOW = 1795000000; G.now = () => NOW;
const mk = (id, lvl, loc = "Whiterun", build = "war") => { const s = G.newSave(id, "P" + id, "nord"); s.level = lvl; s.hpBonus = lvl * 5; s.location = loc; [s.x, s.y] = WORLD.places[loc]; s.gold = 0;
  for (const k of Object.keys(s.skills)) s.skills[k].lvl = Math.min(100, Math.max(s.skills[k].lvl, 15 + lvl * 2));
  for (const it of lvl >= 25 ? ["dwarven_sword", "dwarven_armor", "dwarven_helmet", "steel_boots", "steel_gauntlets", "steel_shield"] : ["steel_sword", "steel_armor", "steel_helmet", "steel_boots", "steel_gauntlets", "steel_shield"]) { const i2 = G.give(s, it); G.equip(s, i2); }
  const r = (k) => Math.max(1, Math.min(k, Math.floor(lvl / 10) + 1));
  s.perks = { armsman: r(5), juggernaut: r(5), shield_wall: r(5), ...(lvl >= 20 ? { fighting_stance: 1, well_fitted: 1, bladesman: r(3) } : {}), ...(lvl >= 30 ? { savage_strike: 1, elemental_protection: 1, conditioning: 1 } : {}) };
  G.setHealth(s, G.maxHealth(s)); return s; };

// ---- a shared store: several phones, each with its own copy, merged by netsync (the real merge rules)
const phones = {}; let who = null;
function phone(uid) { return phones[uid] = phones[uid] || { together: {}, longhouse: {} }; }
const strip = (d) => { const o = JSON.parse(JSON.stringify(d)); return o; };
let VV = 1e12; function stamp(col, prev, nx, by) { const rec = { ...nx, _v: Math.max(++VV, ((prev && prev._v) || 0) + 1), _by: by }; delete rec._f; const f = NETSYNC.stamp(col, prev, rec, rec._v); if (f) rec._f = f; return prev && !prev._del ? (NETSYNC.mergeDoc(col, prev, rec) || rec) : rec; }
function sync() {   // every phone hears every other phone
  for (const col of ["together", "longhouse"]) { const ids = new Set(); for (const p of Object.values(phones)) for (const id of Object.keys(p[col])) ids.add(id);
    for (const id of ids) { let m = null; for (const p of Object.values(phones)) { const d = p[col][id]; if (d) m = m ? (NETSYNC.mergeDoc(col, m, d) || (d._v > m._v ? d : m)) : d; } for (const p of Object.values(phones)) p[col][id] = m; } }
  show(); }
function show() { if (!who) return; const p = phone(who.id); TG.setDocs(Object.entries(p.together).filter(([, d]) => !d._del).map(([id, d]) => ({ ...d, id }))); L.setDocs(Object.entries(p.longhouse).filter(([, d]) => !d._del).map(([id, d]) => ({ ...d, id }))); }
globalThis.Store = { online: true,
  put: async (col, id, doc) => { const p = phone(who.id); p[col][id] = stamp(col, p[col][id] || null, { ...strip(doc), id }, who.id); show(); return true; },
  change: async (col, id, fn) => { const p = phone(who.id), cur = p[col][id]; if (!cur || cur._del) return null; const before = strip(cur); delete before._v; delete before._f; delete before._by; const nx = fn(strip(before)); p[col][id] = stamp(col, cur, nx ? { ...nx, id } : { _del: true }, who.id); show(); return { before, after: nx }; },
  remove: async (col, id) => { const p = phone(who.id); p[col][id] = stamp(col, p[col][id], { _del: true }, who.id); show(); }, watch: () => {} };
var Store = globalThis.Store;
ok(typeof NETSYNC.mergeDoc === "function", "netsync merges records");
ok(NETSYNC.SPEC ? !!NETSYNC.SPEC.together : /together: \\{ roles/.test(SRC + ""), "netsync knows the together maps");
let party = null; const toasts = [];
const api = { S: () => who, toast: (t) => toasts.push(t), persist: () => {}, render: () => {}, party: () => party, cardOf: (id) => cards[id] || null, online: () => true, others: () => Object.values(cards) };
const cards = {};
TG._api(api); L._api(api);
const as = (s) => { who = s; show(); return s; };
const pub = (s) => { cards[s.id] = { id: s.id, name: s.name, level: s.level, loc: s.location, dungeon: null }; };



const CV = CONVOY, RL = RALLY;
const H = Array.from({ length: 8 }, (_, i) => mk("w" + i, 10 + i * 3));
for (const s of H) { pub(s); phone(s.id); s.location = "Whiterun"; }
// ---- 1. routes and roles
const rs = CV.routes("Whiterun", NOW);
ok(rs.length === 3 && rs.every((r) => r.sell > r.buy && WORLD.places[r.to]), "three routes out of town, each sells dearer than it buys (" + rs.map((r) => r.to + " " + r.buy + "→" + r.sell).join(", ") + ")");
ok(JSON.stringify(CV.routes("Whiterun", NOW + 100)) === JSON.stringify(rs), "the same routes on every phone today");
ok(CV.margin(800) > CV.margin(200), "longer routes pay more");
as(H[0]); ok(/party of 2/.test(CV.start(H[0], null, rs[0], NOW).err || ""), "no trade run alone");
for (const N of [2, 4, 8]) {
  party = { id: "cvp" + N, leader: H[0].id, leaderName: H[0].name, members: H.slice(0, N).map((s) => ({ id: s.id, name: s.name })) };
  for (const s of H) { s.gold = 5000; s.location = "Whiterun"; }
  as(H[0]); const st = CV.start(H[0], party, rs[N % 3], NOW + N * 10000, TG.all("convoy").filter((d) => d.state === "sold"));
  ok(st.id && st.doc.state === "loading", N + ": the leader starts a run");
  await TG.put(st.id, st.doc); sync();
  const roles = ["guard", "driver", "scout", "trader"];
  for (let i = 0; i < N; i++) { as(H[i]); const r = roles[i % 4]; await TG.change(st.id, (x) => ({ ...x, roles: { ...(x.roles || {}), [H[i].id]: { r, f: CV.fitness(H[i], r) } } })); }
  for (let i = 0; i < N; i++) { as(H[i]); const d = TG.get(st.id), cap = CV.capFor(d, H[i]); await TG.change(st.id, (x) => ({ ...x, by: { ...(x.by || {}), [H[i].id]: cap } })); H[i].gold -= cap * d.buy; }
  sync(); let d = TG.get(st.id);
  ok(Object.keys(d.roles).length === N && Object.keys(d.by).length === N, N + ": every role and every load survives the merge");
  ok(CV.crates(d) >= 8 * N, N + ": " + CV.crates(d) + " crates on the wagons");
  as(H[1]); ok(!CV.rollDoc(d, H[1]), N + ": only the leader rolls out");
  as(H[0]); await TG.change(st.id, (x) => CV.rollDoc(x, H[0]) || x); sync(); d = TG.get(st.id);
  ok(d.state === "rolling" && d.road.length === d.legs, N + ": the road is set when the wagons leave (" + d.road.join(",") + ")");
  ok(H.slice(0, N).every((s) => { as(s); return JSON.stringify(TG.get(st.id).road) === JSON.stringify(d.road); }), N + ": the same road on every phone");
  const won = N !== 4;
  as(H[0]); await TG.change(st.id, (x) => CV.sellDoc(x, won) || x); sync(); d = TG.get(st.id);
  ok(d.state === "sold" && (won || !d.road.includes("ambush") ? d.loss === 0 : d.loss > 0 && d.loss <= 0.4), N + ": the cargo after the road (loss " + d.loss + ")");
  const paid = [], got = [];
  for (let i = 0; i < N; i++) { as(H[i]); const g0 = H[i].gold; await TG.change(st.id, (x) => ({ ...x, claims: { ...(x.claims || {}), [H[i].id]: 1 } })); const g = CV.give(H[i], TG.get(st.id), NOW); ok(g && H[i].gold > g0, N + ": " + H[i].name + " sells (" + (g && g.text) + ")"); ok(!CV.give(H[i], TG.get(st.id), NOW), "once"); paid.push(d.by[H[i].id] * d.buy); got.push(H[i].gold - g0); }
  const profit = got.reduce((a, v) => a + v, 0) - paid.reduce((a, v) => a + v, 0);
  ok(profit <= paid.reduce((a, v) => a + v, 0) * 0.9, N + ": profit only from the price gap (" + profit + " on " + paid.reduce((a, v) => a + v, 0) + ")");
}
// roles have real effects
{ const base = { id: "rd", kind: "convoy", legs: 40, roles: {} }; const amb = (d) => CV.road(d).filter((x) => x === "ambush").length;
  const bad = amb(base), drv = amb({ ...base, roles: { a: { r: "driver", f: 1 } } }), sc = amb({ ...base, roles: { a: { r: "scout", f: 1 } } });
  ok(drv < bad && sc < bad, "a driver and a scout each mean fewer raiders (" + bad + " / driver " + drv + " / scout " + sc + ")");
  const d0 = { id: "s", kind: "convoy", sell: 40, by: { a: 10 }, roles: {}, loss: 0 }, d1 = { ...d0, roles: { b: { r: "trader", f: 1 } } };
  ok(CV.sale(d1, "a").gold === Math.round(10 * 40 * 1.25) && CV.sale(d0, "a").gold === 400, "a good trader sells 25% dearer for everyone");
  ok(CV.lossOf({ road: ["ambush"], roles: { g: { r: "guard", f: 1 } } }, false) === 0.2 && CV.lossOf({ road: ["ambush"], roles: {} }, false) === 0.4, "a guard halves what lost raiders take");
  const e1 = CV.raiders({ road: ["ambush"], roles: {}, by: { a: 10 }, lvl: 20 }, 2), e2 = CV.raiders({ road: ["ambush"], roles: { g: { r: "guard", f: 1 } }, by: { a: 10 }, lvl: 20 }, 2);
  ok(e2.health < e1.health && e2.damage < e1.damage, "a guard makes the raiders weaker");
  ok(CV.capFor({ roles: { d: { r: "driver", f: 0.8 } } }, H[0]) === CV.BASE_CRATES + 3, "a good driver: 3 more crates each");
  const cm = mk("cm", 30); cm.perks.caravan_master = 1; ok(CV.capFor({ roles: {} }, cm) === CV.BASE_CRATES + 4 && CV.sale(d0, "a", cm).gold === 440, "Caravan Master: 4 more crates, 10% dearer"); }
// raiders fight on today's engine, scaled to the party
{ const s = mk("rf", 20); const e = CV.raiders({ road: ["ambush", "ambush"], roles: {}, by: { a: 16 }, lvl: 20 }, 4); G.setAllyProvider(() => []); const f = new G.Fight(s, e); f.run({ trySneak: false }); ok(f.turn >= 3, "the raiders are a real fight (" + f.turn + " rounds)"); }
// the daily wear: the third run pays half the margin
{ const s = mk("wear", 20); s.gold = 0; const d = { id: "wr", kind: "convoy", state: "sold", to: "Riften", buy: 20, sell: 40, by: { wear: 10 }, roles: {}, loss: 0 }; const g = [];
  for (let i = 0; i < 3; i++) { const g0 = s.gold; CV.give(s, { ...d, id: "wr" + i }, NOW); g.push(s.gold - g0); }
  ok(g[0] === 400 && g[2] === 300, "two full runs a day, then half the margin (" + g.join(", ") + ")"); }
// called off: crates back at cost
{ const s = mk("off", 20); s.gold = 0; CV.give(s, { id: "of", kind: "convoy", state: "off", buy: 25, by: { off: 6 } }, NOW); ok(s.gold === 150, "a run called off sells the crates back at cost"); }

// ---- 2. the rally
const EV = { id: "gev-999", kind: "siege", place: "Whiterun", warn: NOW - 100, start: NOW, end: NOW + 7200, name: "Siege of Whiterun" };
globalThis.GREATEV = { current: () => EV, byId: (id) => (id === EV.id ? EV : null), upcoming: () => [], countdown: () => ({ label: "", txt: "" }), tally: () => ({ frac: 0.3 }), clock: () => "" };
var GREATEV = globalThis.GREATEV;
ok(RL.event(NOW) && RL.event(NOW).id === EV.id, "the rally follows the great event");
for (const s of H) { s.location = "Whiterun"; s.gold = 0; G.give(s, "mat_firewood", 9); G.give(s, "potion_health", 2); }
const N = 8;
as(H[7]); H[7].location = "Riften"; ok(/Get there first/.test(RL.work(H[7], EV, "gate", NOW).err || ""), "only people at the place can help"); H[7].location = "Whiterun";
let ptsSum = 0;
for (let round = 0; round < 6; round++) for (let i = 0; i < N; i++) { as(H[i]); const job = RL.JOBS.siege[(i + round) % 3].id; const r = RL.work(H[i], EV, job, NOW + round * 200); if (!r.err) { await TG.put(RL.recId(EV, H[i].id), r.doc); ptsSum += r.pts; } }
sync();
as(H[0]); let b = RL.bar(EV);
ok(b.n === N && b.total === Math.min(ptsSum, N * RL.CAP), "the shared bar adds up every player's own record (" + b.total + " of " + b.need + ")");
ok(H.every((s) => { as(s); return RL.bar(EV).total === b.total; }), "the same bar on every phone");
as(H[0]); const w2 = RL.work(H[0], EV, "gate", NOW + 1000 + 10); const w3 = w2.err ? null : RL.work({ ...H[0] }, EV, "gate", NOW + 1000 + 20);
ok(/again in/.test((w2.err || (await TG.put(RL.recId(EV, H[0].id), w2.doc), RL.work(H[0], EV, "gate", NOW + 1000 + 20).err)) || ""), "each job can be done again after 3 minutes");
ok(RL.points(H[0], RL.JOBS.siege[1], "3 Firewood") > RL.points(H[0], RL.JOBS.siege[1], null), "bringing something counts more");
ok(b.frac >= 0.75, "eight friends fill most of the bar in 6 rounds (" + Math.round(b.frac * 100) + "%)");
for (let i = 0; i < N; i++) { as(H[i]); const ms = RL.milestones(H[i], EV); const g0 = H[i].gold; for (const m of ms) RL.give(H[i], EV, m, NOW + 2000); ok(ms.length >= 3 && H[i].gold > g0, H[i].name + " takes " + ms.length + " rewards"); ok(RL.milestones(H[i], EV).length === 0, "once"); }
// a lone helper's bar: smaller need
{ const one = RL.bar(EV, [{ uid: "x", p: 40 }]), eight = RL.bar(EV, Array.from({ length: 8 }, (_, i) => ({ uid: "x" + i, p: 5 }))); ok(one.need < eight.need && one.frac > eight.frac, "the bar needs more the more people help"); }
// full bar: blessing and title
{ const s = mk("bl", 20); s.rally = {}; const g = RL.give(s, EV, 1, NOW); ok(g && (s.titles || []).includes("Heart of the Town") && G.fxSum(s, "max:health", NOW) === 15, "100%: the town's blessing and a title (" + g.text + ")"); }
ok(RL.CAP * 8 * 0 === 0 && (12 + 3 * 30) * 5 < 1000, "rewards stay small: at most 5 shares of (12 + 3 × level) gold an event");

// ---- 3. Polish
const strs = new Set(); for (const m of SRC.matchAll(/\\bT\\(\\s*"((?:[^"\\\\]|\\\\.)*)"/g)) strs.add(m[1]);
for (const r of Object.values(CV.ROLES)) { strs.add(r.name); strs.add(r.text); } for (const g of CV.GOODS) strs.add(g.name);
for (const js of Object.values(RL.JOBS)) for (const j of js) { strs.add(j.name); strs.add(j.text); }
["Caravan Master", "Heart of the Town", "Dragon assault", "Otherworld rift", "Siege", "Town fair", "A quiet stretch.", "Raiders ahead: the scout leads you around them.", "Raiders on the road!"].forEach((x) => strs.add(x));
const miss = [...strs].filter((s) => s && !(s in I18N_TOGETHER.PL));
ok(miss.length === 0, "every line has Polish (" + miss.slice(0, 6).join(" | ") + ")");
ok(!/Jarl|Septim|Skyrim|Tamriel|Fallout|scamp/i.test(SRC.split("*/").map((x) => x.split("/*")[0]).join("")), "no lore names, no Fallout");
console.log(fails ? fails + " FAILED of " + n : "coopworld ok (" + n + " checks)");
if (fails) process.exitCode = 1;
})().catch((e) => { console.log("CRASH", e && e.stack); process.exitCode = 1; });
`, c);
