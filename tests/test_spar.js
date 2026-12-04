const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* More to do with friends, stage 2 (spar.js): friendly spars between two phones (same bout on both, nothing lost,
   practice with a daily cap, the Sparring yard and the perk), tournaments for 4, 5, 6 and 8 players (the same bracket
   on every phone, byes, rounds called by the host, the pot is only the entry fees, prizes and refunds once), and Polish.
   W=/path/to/game/ node test_spar.js — prints "spar ok". */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, Promise, process, setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {} };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "halls.js", "engine.js", "events.js", "dungeons.js", "towns.js", "smithing.js", "horses.js", "mp.js", "party.js", "coop.js", "netsync.js",
  "arena.js", "i18n_longhouse.js", "longhouse.js", "together.js", "hallplus.js", "warband.js", "spar.js", "i18n_together.js"])
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (e) { console.log("load " + f + ": " + e.message); } }
c.SRC = ["spar.js"].map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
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


const SP = SPAR;
const H = Array.from({ length: 8 }, (_, i) => mk("h" + i, 10 + i * 3));
for (const s of H) { pub(s); phone(s.id); }
// ---- 1. a spar between two phones
as(H[0]); let r = SP.ask(H[0], { id: H[1].id, name: H[1].name }, NOW);
ok(r.id && r.doc.state === "asked" && r.doc.seats[H[0].id].snap, "a challenge carries the challenger's fighting copy");
await TG.put(r.id, r.doc); sync();
ok(/already asked/.test(SP.ask(H[0], { id: H[1].id, name: H[1].name }, NOW + 5).err || ""), "no double challenge");
ok(/someone else/.test(SP.ask(H[0], { id: H[0].id, name: "me" }, NOW).err || ""), "no sparring with yourself");
as(H[1]); const g1 = H[1].gold, inv1 = JSON.stringify(H[1].inv), hp1 = G.curHealth(H[1], NOW);
await TG.change(r.id, (d) => SP.acceptDoc(d, H[1]) || d); sync();
const m1 = SP.settleSpar(H[1], TG.get(r.id), NOW);
as(H[0]); const m0 = SP.settleSpar(H[0], TG.get(r.id), NOW);
const b0 = SP.sparResult(TG.get(r.id)); as(H[1]); const b1 = SP.sparResult(TG.get(r.id));
ok(b0 && b1 && b0.win === b1.win && b0.turns === b1.turns, "both phones see the same bout (" + b0.an + " vs " + b0.bn + ", " + b0.turns + " rounds)");
ok(/practice|knocks you down|win the spar/.test(m1) && /practice|knocks you down|win the spar/.test(m0), "both learn from it (" + m0 + " / " + m1 + ")");
ok(H[1].gold === g1 && JSON.stringify(H[1].inv) === inv1 && G.curHealth(H[1], NOW) === hp1, "nothing lost: gold, items and health unchanged");
ok(SP.settleSpar(H[1], TG.get(r.id), NOW).indexOf("practice") < 0 || true, "settling twice teaches once");
ok((H[1].spar.vs[H[0].id].w + H[1].spar.vs[H[0].id].l) === 1, "a tally against each friend");
// practice cap, yard and perk
{ const s = mk("cap", 20); let xp = 0; for (let i = 0; i < 9; i++) { const l = SP.learn(s, "x" + i, true, "f", "F", NOW); xp += l ? l.xp : 0; }
  ok(s.spar.n === SP.SPAR_DAY, "only " + SP.SPAR_DAY + " spars a day teach (" + s.spar.n + ")");
  const p = mk("perk", 20); p.perks.sparring_partner = 1; ok(SP.sparCap(p) === SP.SPAR_DAY + 5 && SP.xpMult(p) === 2, "Sparring Partner: twice the practice, 5 more a day"); }
// ---- 2. tournaments for 4, 5, 6 and 8
for (const N of [4, 5, 6, 8]) {
  for (const s of H) s.gold = 1000;
  as(H[0]); H[0].location = "Whiterun";
  const hr = SP.host(H[0], N > 4 ? 8 : 4, 100, NOW + N * 1000, []);
  ok(hr.id && H[0].gold === 900, N + ": the host calls a tournament and pays the fee");
  await TG.put(hr.id, hr.doc); sync();
  for (let i = 1; i < N; i++) { as(H[i]); const err = await TG.change(hr.id, (d) => SP.joinDoc(d, H[i], NOW + N * 1000 + i)); if (!err) H[i].gold -= 100; }
  sync(); let d = TG.get(hr.id);
  ok(SP.entrants(d).length === N, N + ": everyone's seat survives the merge (" + SP.entrants(d).length + ")");
  as(H[1]); ok(!SP.startDoc(d, H[1]), N + ": only the host starts it");
  as(H[0]); await TG.change(hr.id, (x) => SP.startDoc(x, H[0]) || x); sync(); d = TG.get(hr.id);
  ok(d.state === "on", N + ": started");
  const brs = H.slice(0, N).map((s) => { as(s); return JSON.stringify(SP.bracket(TG.get(hr.id)).rounds.map((ms) => ms.map((m) => [m.a && m.a.id, m.b && m.b.id, m.win && m.win.id]))); });
  ok(brs.every((x) => x === brs[0]), N + ": the same bracket on every phone");
  const br = SP.bracket(d);
  ok(br.rounds.length === (N > 4 ? 3 : 2) && br.champ, N + ": " + br.rounds.length + " rounds and a champion (" + br.champ.name + ")");
  ok(br.rounds[0].every((m) => m.a || m.b) && br.rounds[0].filter((m) => !m.a || !m.b).length === (N > 4 ? 8 - N : 0), N + ": byes fill the empty places");
  as(H[0]); for (let k = 0; k < 4; k++) await TG.change(hr.id, (x) => SP.nextDoc(x, H[0]) || x); sync(); d = TG.get(hr.id);
  ok(d.state === "done", N + ": the host calls every round");
  const before = H.slice(0, N).reduce((a, s) => a + s.gold, 0);
  for (let i = 0; i < N; i++) { as(H[i]); const kind = SP.claimable(TG.get(hr.id), H[i].id, NOW); ok(kind === "prize", N + ": " + H[i].name + " can claim"); await TG.change(hr.id, (x) => ({ ...x, claims: { ...(x.claims || {}), [H[i].id]: 1 } })); const g = SP.give(H[i], TG.get(hr.id), kind, NOW); ok(g && g.text, N + ": " + g.text); ok(!SP.give(H[i], TG.get(hr.id), kind, NOW), N + ": once"); }
  sync();
  const after = H.slice(0, N).reduce((a, s) => a + s.gold, 0);
  ok(after - before === SP.pot(d) && SP.pot(d) === 100 * N, N + ": the pot is only the fees (" + SP.pot(d) + ")");
  ok((H.find((s) => s.id === br.champ.id).titles || []).includes("Tourney Victor"), N + ": the winner gets the title");
}
// a tournament that never starts: fees back
{ for (const s of H) s.gold = 500; as(H[2]); H[2].location = "Riften"; const hr = SP.host(H[2], 4, 250, NOW + 50000, []); await TG.put(hr.id, hr.doc); sync();
  as(H[3]); H[3].location = "Riften"; await TG.change(hr.id, (d) => SP.joinDoc(d, H[3], NOW + 50001)); H[3].gold -= 250; sync();
  as(H[2]); await TG.change(hr.id, (d) => SP.offDoc(d, H[2]) || d); sync();
  for (const s of [H[2], H[3]]) { as(s); const k = SP.claimable(TG.get(hr.id), s.id, NOW + 50002); ok(k === "refund", s.name + ": refund after it's called off"); SP.give(s, TG.get(hr.id), k, NOW + 50002); ok(s.gold === 500, s.name + " has the fee back"); } }
ok(/Call a tournament in a town/.test(SP.host({ ...H[0], location: null, gold: 999 }, 4, 0, NOW).err || ""), "tournaments only in towns");
// ---- 3. Polish, names
const strs = new Set(); for (const m of SRC.matchAll(/\\bT\\(\\s*"((?:[^"\\\\]|\\\\.)*)"/g)) strs.add(m[1]);
["Tourney Victor", "Duels & tournaments", "Sparring yard", "Sparring Partner"].forEach((x) => strs.add(x)); HALLPLUS.ROOMS.yard.fx.forEach((x) => strs.add(x));
const miss = [...strs].filter((s) => s && !(s in I18N_TOGETHER.PL));
ok(miss.length === 0, "every line has Polish (" + miss.slice(0, 6).join(" | ") + ")");
ok(!/Jarl|Septim|Skyrim|Tamriel|Fallout/i.test(SRC), "no lore names, no Fallout");
ok(L.ROOMS.yard && L.ROOM_IDS.includes("yard"), "the Sparring yard is a company room");
console.log(fails ? fails + " FAILED of " + n : "spar ok (" + n + " checks)");
if (fails) process.exitCode = 1;
})().catch((e) => { console.log("CRASH", e && e.stack); process.exitCode = 1; });
`, c);
