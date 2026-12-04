const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* More to do with friends, stage 3 (tavgames.js): party games at the inn for 2/4/8 players: Hearthbones (dice),
   Ravens' Bid (cards), Iron Grip (arm-wrestling), Horn and Hearth (drinking), The Feast. Every player moves on their own
   phone at the same moment (netsync merges them), every phone works out the same result, the pot is only the stakes
   (ties split, refunds), the feast buff, the perk, and Polish. W=/path/to/game/ node test_tavgames.js -> "tavgames ok". */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, Promise, process, setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {} };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "halls.js", "engine.js", "events.js", "dungeons.js", "towns.js", "smithing.js", "horses.js", "mp.js", "party.js", "coop.js", "netsync.js",
  "arena.js", "i18n_longhouse.js", "longhouse.js", "together.js", "hallplus.js", "warband.js", "spar.js", "cooking.js", "tavgames.js", "i18n_together.js"])
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (e) { console.log("load " + f + ": " + e.message); } }
c.SRC = ["tavgames.js"].map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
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



const TV = TAVGAMES;
const H = Array.from({ length: 8 }, (_, i) => mk("t" + i, 8 + i * 4));
for (const s of H) { pub(s); phone(s.id); s.location = "Whiterun"; }
async function table(game, N, stake, tt) {
  for (const s of H) s.gold = 1000;
  as(H[0]); const r = TV.lay(H[0], game, stake, tt, []); if (r.err) return { err: r.err };
  await TG.put(r.id, r.doc); sync();
  for (let i = 1; i < N; i++) { as(H[i]); const err = await TG.change(r.id, (d) => TV.sitDoc(d, H[i], tt + i)); if (!err) H[i].gold -= stake; }
  sync();
  if (game !== "feast") { as(H[0]); await TG.change(r.id, (d) => TV.startDoc(d, H[0]) || d); sync(); }
  return { id: r.id };
}
/* every player makes one move on their own phone, all before anyone hears the others (worst case for merging) */
async function together(N, id, fn) { for (let i = 0; i < N; i++) { as(H[i]); const mv = fn(i, TG.get(id)); if (mv) await TG.change(id, (d) => TV.moveDoc(d, H[i], mv[0], mv[1]) || d); } sync(); }
const sameOnAll = (N, id) => { const rs = H.slice(0, N).map((s) => { as(s); return JSON.stringify(TV.result(TG.get(id))); }); return rs.every((x) => x === rs[0]); };
async function settle(N, id) { const g0 = H.slice(0, N).reduce((a, s) => a + s.gold, 0); const out = []; for (let i = 0; i < N; i++) { as(H[i]); const k = TV.claimable(TG.get(id), H[i].id, NOW); if (!k) { out.push(null); continue; } await TG.change(id, (x) => ({ ...x, claims: { ...(x.claims || {}), [H[i].id]: 1 } })); out.push(TV.give(H[i], TG.get(id), k, NOW)); ok(!TV.give(H[i], TG.get(id), k, NOW), "collect once"); } sync(); return { gained: H.slice(0, N).reduce((a, s) => a + s.gold, 0) - g0, out }; }
let tt = NOW;
// ---- Hearthbones for 2, 4, 8
for (const N of [2, 4, 8]) {
  tt += 1000; const { id } = await table("dice", N, 25, tt);
  ok(TV.seatIds(TG.get(id)).length === N && TG.get(id).state === "on", "dice x" + N + ": everyone sits and it starts");
  await together(N, id, () => ["roll"]); await together(N, id, (i) => ["hold", 0]); await together(N, id, (i) => (i % 2 ? ["keep"] : ["roll"])); await together(N, id, (i) => (i % 2 ? null : ["roll"]));
  const d = TG.get(id);
  ok(TV.seatIds(d).every((u) => d.moves[u] && d.moves[u].done), "dice x" + N + ": every hand is set (merged from " + N + " phones)");
  ok(TV.seatIds(d).every((u, i) => JSON.stringify(TV.diceRoll(id, u, 1)) === JSON.stringify(TV.diceRoll(id, u, 1))), "dice are seeded per table and player");
  ok(d.moves[H[0].id].dice[0] === TV.diceRoll(id, H[0].id, 1)[0], "a kept die stays");
  ok(sameOnAll(N, id) && TV.result(d).done, "dice x" + N + ": the same result on every phone");
  const st = await settle(N, id); ok(st.gained === 25 * N, "dice x" + N + ": the pot is only the stakes (" + st.gained + ")");
}
ok(TV.diceScore([6, 6, 6, 6, 6]).score === 70 && TV.diceScore([1, 2, 3, 4, 5]).hand === "Run of five" && TV.diceScore([2, 2, 3, 3, 3]).hand === "House", "dice hands score as written");
ok(TV.moveDoc({ id: "x", kind: "table", game: "dice", state: "on", seats: { [H[0].id]: {} }, moves: { [H[0].id]: { n: 3, dice: [1, 1, 1, 1, 1], held: [0, 0, 0, 0, 0], done: false } } }, H[0], "roll") === null, "no fourth throw");
{ const p = mk("tr", 20); p.perks.tavern_regular = 1; ok(TV.throwsOf(p) === 4 && TV.headOf(p) === TV.headOf(mk("tr2", 20)) + 30, "Tavern Regular: one more throw, a harder head"); }
// ---- Ravens' Bid for 2, 4, 6
for (const N of [2, 4, 6]) {
  tt += 1000; const { id } = await table("cards", N, 10, tt);
  for (let r = 0; r < TV.CARDS; r++) await together(N, id, (i) => ["card", ((i + r) % TV.CARDS) + 1]);
  const d = TG.get(id), st = TV.cardsState(d);
  ok(st.done && st.round === TV.CARDS, "cards x" + N + ": seven crowns bid (" + st.round + ")");
  ok(Object.values(st.pts).reduce((a, v) => a + v, 0) + st.carry === 28 || Object.values(st.pts).reduce((a, v) => a + v, 0) <= 28, "cards x" + N + ": no more than the 28 crowns are given");
  ok(sameOnAll(N, id), "cards x" + N + ": the same result on every phone");
  as(H[0]); ok(TV.moveDoc(TG.get(id), H[0], "card", 3) === null, "no card played twice / after the end");
  const s2 = await settle(N, id); ok(s2.gained === 10 * N, "cards x" + N + ": pot = stakes");
}
// rolled-over crowns
{ const d = { id: "cx", kind: "table", game: "cards", state: "on", seats: { a: { t: 1 }, b: { t: 2 } }, moves: { a: [5, 7], b: [5, 1] } }; const st = TV.cardsState(d); const cr = TV.crowns("cx");
  ok(st.log[0].by === null && st.log[1].by === "a" && st.pts.a === cr[0] + cr[1], "a matched bid rolls the crown over to the next"); }
// ---- Iron Grip for 2 (a third can't sit)
tt += 1000; { const { id } = await table("arm", 2, 50, tt); as(H[2]); ok(/full/.test(TV.sitDoc({ ...TG.get(id), state: "open" }, H[2], tt)), "Iron Grip is for two");
  const picks = [["push", "twist"], ["brace", "brace"], ["twist", "brace"], ["brace", "push"], ["push", "twist"], ["brace", "push"], ["twist", "brace"], ["push", "twist"], ["brace", "brace"], ["twist", "push"]];
  for (let r = 0; r < picks.length && !TV.armState(TG.get(id)).done; r++) { const st = TV.armState(TG.get(id)); await together(2, id, (i) => { const m = picks[r][i]; return TV.armState(TG.get(id)).br[H[i].id] >= Math.max(0, { push: 2, twist: 1, brace: -1 }[m]) ? [m] : ["brace"]; }); }
  const st = TV.armState(TG.get(id));
  ok(st.done && Math.abs(st.pos) >= TV.WIN_AT, "arm: someone pins the other (" + st.pos + " after " + st.round + ")");
  ok(Object.values(st.br).every((b) => b >= 0 && b <= 8), "breath stays 0..8");
  ok(sameOnAll(2, id), "arm: the same result on both phones");
  const s3 = await settle(2, id); ok(s3.gained === 100, "arm: winner takes the 100 pot"); }
{ const strong = { id: "aa", kind: "table", game: "arm", state: "on", seats: { a: { t: 1, pw: 60 }, b: { t: 2, pw: 30 } }, moves: { a: ["brace", "brace", "brace"], b: ["brace", "brace", "brace"] } };
  ok(TV.armState(strong).pos === 3, "the same pick: the stronger arm wins the notch"); }
// ---- Horn and Hearth for 4 and 8
for (const N of [4, 8]) {
  tt += 1000; const { id } = await table("drink", N, 10, tt);
  for (let r = 0; r < 40; r++) { const d = TG.get(id); if (TV.result(d).done) break; await together(N, id, (i) => { const m = (d.moves || {})[H[i].id]; if (m && (m.down || m.stop)) return null; return i % 3 === 0 && m && m.horns >= 6 ? ["stop"] : [i % 2 ? "gulp" : "sip"]; }); }
  const d = TG.get(id), r = TV.result(d);
  ok(r.done && TV.seatIds(d).some((u) => d.moves[u].down), "drink x" + N + ": it ends and someone is under the table");
  ok(sameOnAll(N, id), "drink x" + N + ": the same result everywhere");
  const s4 = await settle(N, id); ok(s4.gained === 10 * N, "drink x" + N + ": pot = stakes");
}
// ---- the Feast for 4
tt += 1000; { const { id } = await table("feast", 4, 0, tt);
  for (let i = 0; i < 4; i++) { G.give(H[i], "food_bread" in D.ITEMS ? "food_bread" : Object.keys(D.ITEMS).find((k) => D.ITEMS[k].slot === "food"), 4); }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { as(H[i]); const r = TV.bringDish(H[i], TG.get(id)); if (typeof r === "object") await TG.change(id, (x) => ({ ...x, moves: { ...(x.moves || {}), [H[i].id]: r.nx.moves[H[i].id] } })); }
  sync(); ok(TV.dishesOf(TG.get(id)) === 12, "feast: 3 dishes each, merged (" + TV.dishesOf(TG.get(id)) + ")");
  as(H[1]); ok(!TV.serveDoc(TG.get(id), H[1]), "only the host serves");
  as(H[0]); await TG.change(id, (x) => TV.serveDoc(x, H[0]) || x); sync();
  for (let i = 0; i < 4; i++) { as(H[i]); const mh = G.maxHealth(H[i]); const k = TV.claimable(TG.get(id), H[i].id, NOW); await TG.change(id, (x) => ({ ...x, claims: { ...(x.claims || {}), [H[i].id]: 1 } })); const g = TV.give(H[i], TG.get(id), k, NOW); ok(g && /feast/i.test(g.text) && G.fxSum(H[i], "max:health", NOW) === TV.feastBuff(12).hp, "feast: " + H[i].name + " is well fed (" + g.text + ")"); } }
// ---- refunds, ties
tt += 1000; { const { id } = await table("dice", 1, 50, tt); as(H[0]); await TG.change(id, (d) => TV.offDoc(d, H[0]) || d); sync(); const g0 = H[0].gold; const k = TV.claimable(TG.get(id), H[0].id, NOW); TV.give(H[0], TG.get(id), k, NOW); ok(k === "refund" && H[0].gold === g0 + 50, "a cleared table gives the stake back"); }
{ const d = { id: "tie", kind: "table", game: "drink", stake: 25, state: "on", seats: { a: { t: 1 }, b: { t: 2 }, c: { t: 3 } }, moves: { a: { horns: 4, stop: true }, b: { horns: 4, stop: true }, c: { horns: 2, stop: true } } };
  ok(TV.payout(d, "a") + TV.payout(d, "b") + TV.payout(d, "c") === 75 && TV.payout(d, "c") === 0, "a tie splits the pot"); }
ok(/in a town/.test(TV.lay({ ...H[0], location: null, gold: 99 }, "dice", 0, NOW, []).err || ""), "tables only in towns");
// ---- Polish
const strs = new Set(); for (const m of SRC.matchAll(/\\bT\\(\\s*"((?:[^"\\\\]|\\\\.)*)"/g)) strs.add(m[1]);
for (const g of Object.values(TV.GAMES)) { strs.add(g.name); strs.add(g.text); }
["Five alike", "Run of five", "Four alike", "House", "Run of four", "Three alike", "Two pairs", "Nothing", "Push", "Brace", "Twist", "Tavern Regular", "Tavern games"].forEach((x) => strs.add(x));
const miss = [...strs].filter((s) => s && !(s in I18N_TOGETHER.PL));
ok(miss.length === 0, "every line has Polish (" + miss.slice(0, 6).join(" | ") + ")");
ok(!/Jarl|Septim|Skyrim|Tamriel|Fallout/i.test(SRC), "no lore names, no Fallout");
console.log(fails ? fails + " FAILED of " + n : "tavgames ok (" + n + " checks)");
if (fails) process.exitCode = 1;
})().catch((e) => { console.log("CRASH", e && e.stack); process.exitCode = 1; });
`, c);
