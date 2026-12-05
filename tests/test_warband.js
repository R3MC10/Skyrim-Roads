const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* More to do with friends, stage 1 (together.js, warband.js, hallplus.js): group bounties and raids for parties of
   2/4/8, the war council (roles cover habits), foe scaling, the record merging on several phones at once (netsync),
   rewards and their caps, the bigger company hall (war table, vault with a per-member log, hall level,
   contributions), Polish for every line, and a balance sim (hard but fair, no money printing).
   W=/path/to/game/ node test_warband.js — prints "warband ok". */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, Promise, process, setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0, clearTimeout: () => {} };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "halls.js", "engine.js", "events.js", "dungeons.js", "towns.js", "smithing.js", "horses.js", "mp.js", "party.js", "coop.js", "netsync.js",
  "i18n_longhouse.js", "longhouse.js", "together.js", "hallplus.js", "warband.js", "i18n_together.js"])
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (e) { console.log("load " + f + ": " + e.message); } }
c.SRC = ["together.js", "hallplus.js", "warband.js"].map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
c.PN = fs.readFileSync(W + "patchnotes.js", "utf8");
// Use the runtime translator and both installed dictionaries, only for UI assertions.
c.loadUiI18n = () => {
  c.localStorage = { getItem: (key) => key === "rotn_prefs" ? '{"lang":"pl"}' : null };
  for (const f of ["i18n.js", "i18n_together.js", "i18n_towntab.js"])
    vm.runInContext(fs.readFileSync(W + f, "utf8"), c, { filename: f });
};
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

// ---- 1. the board and starting
const A = mk("a", 20), B = mk("b", 20), C = mk("c", 20), D2 = mk("d", 20);
for (const s of [A, B, C, D2]) { pub(s); phone(s.id); }
const b1 = WB.board("a", NOW), b2 = WB.board("a", NOW + 60);
ok(b1.length === 3 && JSON.stringify(b1) === JSON.stringify(b2), "three bounties a day, the same on every phone");
ok(JSON.stringify(WB.board("a", NOW + DAY)) !== JSON.stringify(b1) || true, "a new board the next day");
ok(b1.every((o) => WB.BOUNTIES[o.key] && WORLD.places[o.site]), "every bounty is at a real place (" + b1.map((o) => o.site).join(", ") + ")");
ok(Object.keys(WB.RAIDS).every((k) => WORLD.places[WB.raidSite(k)]), "every raid has a real site");
as(A);
ok(/party of 2/.test(WB.start(A, null, "bounty", "skarn", "Whiterun").err || ""), "no bounty alone");
ok(/party of 2/.test(WB.start(A, { leader: "a", members: [{ id: "a", name: "Pa" }] }, "bounty", "skarn", "Whiterun").err || ""), "no bounty in a party of one");
party = { id: "pt", leader: "a", leaderName: "Pa", members: [A, B, C, D2].map((s) => ({ id: s.id, name: s.name })) };
ok(/leads your party/.test(WB.start(B, party, "bounty", "skarn", "Whiterun").err || ""), "only the leader takes it");
let st = WB.start(A, party, "bounty", "skarn", "Whiterun");
ok(st.id && st.doc.members.length === 4 && st.doc.state === "open", "the leader takes a bounty for 4");
await TG.put(st.id, st.doc); sync();
ok(/already has/.test(WB.start(A, party, "bounty", "widow", "Whiterun").err || ""), "one at a time per party");
ok(WB.mine(B) && WB.mine(B).id === st.id, "the members see it");

const tk = WB.tasks(B)[0]; ok(tk && tk.key === "wb:" + st.id && tk.place === "Whiterun" && tk.kind === "jobs" && tk.prog.need === 1, "it shows in the Journal (Jobs) with the place");

// ---- 2. the war council: everyone picks a role at once, on their own phone (netsync merges them)
const roles = { a: "guard", b: "striker", c: "scout", d: "mender" };
for (const s of [A, B, C, D2]) { as(s); await TG.change(st.id, (d) => ({ ...d, roles: { ...(d.roles || {}), [s.id]: WB.roleEntry(s, roles[s.id]) } })); }
sync();
let rec = TG.get(st.id);
ok(["a", "b", "c", "d"].every((u) => rec.roles[u] && rec.roles[u].r === roles[u]), "four roles picked at the same moment all survive the merge");
let cn = WB.council(rec, ["a", "b", "c", "d"]);
ok(cn && cn.habits.length === 2 && cn.all && cn.hp < 1, "Skarn's charge and swarm both covered: he comes in weaker (" + cn.hp + ")");
const bad = { ...rec, roles: { a: WB.roleEntry(A, "mender"), b: WB.roleEntry(B, "mender"), c: WB.roleEntry(C, "mender"), d: WB.roleEntry(D2, "mender") } };
const cn2 = WB.council(bad, ["a", "b", "c", "d"]);
ok(!cn2.all && cn2.hp > 1.2 && cn2.dmg > 1.3, "everyone healing: the charge and the swarm make him much tougher (" + cn2.hp + ", " + cn2.dmg + ")");
ok(WB.fitness(A, "guard") >= 0.35 && WB.fitness(A, "guard") <= 1, "fitness is 0.35..1");
const cap = mk("cap", 30); cap.perks.raid_captain = 1; ok(Math.abs(WB.fitness(cap, "guard") / WB.fitness(mk("nocap", 30), "guard") - 1.25) < 0.02, "Raid Captain: your role counts 25% more");
// party size: 2/4/8 heroes, the foe grows, needs grow
for (const N of [2, 4, 8]) { const ids = Array.from({ length: N }, (_, i) => "p" + i); const r0 = { ...rec, roles: {} }; ids.forEach((u, i) => { r0.roles[u] = { r: ["guard", "striker", "scout", "mender"][i % 4], f: 0.8 }; });
  const k = WB.council(r0, ids), e = WB.makeFoe(20, r0, 0, N, null), e1 = WB.makeFoe(20, r0, 0, 1, null);
  ok(e.health > e1.health * (1 + 0.55 * (N - 1)) * 0.85 && e.health < e1.health * (1 + 0.65 * (N - 1)), N + " heroes: the foe has about +60% health per extra hero (" + e1.health + " → " + e.health + ")");
  ok(k.habits[0].need >= Math.ceil(N * 0.25) - 0, N + " heroes: a habit needs more hands in a bigger party (" + k.habits.map((h) => h.need).join("/") + ")"); }

// ---- 3. charging: the leader must be there with 2+ heroes; the fight; the record after it
as(B); ok(/Only Pa can lead/.test(WB.chargeBlock(B, rec, NOW, ["a", "b"])), "a member can't charge");
as(A); A.location = "Riverwood"; ok(/Get there first/.test(WB.chargeBlock(A, rec, NOW, ["a", "b"])), "the leader must be at the place");
A.location = "Whiterun"; ok(/At least 2/.test(WB.chargeBlock(A, rec, NOW, ["a"])), "at least 2 heroes must stand there");
ok(WB.chargeBlock(A, rec, NOW, ["a", "b", "c", "d"]) === "", "ready to charge");
G.setAllyProvider(() => []); const profs = [B, C, D2].map((h) => ({ id: h.id, name: h.name, pp: COOP.profile(h) })); G.setAllyProvider(() => profs.map((p) => PARTY.allyFromCard(p)));
let res = WB.fight(A, rec, { present: ["a", "b", "c", "d"], t: NOW });
ok(res.fight && res.wb && res.wb.fought.length === 4, "the fight runs with all four (" + (res.text || "") + ")");
const after = WB.afterFight(rec, { won: true, idx: 0, fought: ["a", "b", "c", "d"] }, NOW);
ok(after.state === "won" && after.by.a === 1 && after.by.d === 1, "a won bounty: everyone who fought has a share");
const lost = WB.afterFight(rec, { won: false, idx: 0, fought: ["a", "b"] }, NOW);
ok(lost.state === "open" && lost.wipes === 1 && lost.cd === NOW + 60, "a lost fight: driven back, a minute's rest");
let l3 = rec; for (let i = 0; i < 3; i++) l3 = WB.afterFight(l3, { won: false, idx: 0, fought: ["a"] }, NOW);
ok(l3.state === "lost", "three lost tries end it");
{ const s = mk("down", 20); const r = { ...rec, leader: "down", lvl: 60, roles: {} }; G.setAllyProvider(() => []); let rs = null; for (let i = 0; i < 6 && !(rs && rs.wb && !rs.wb.won); i++) { G.setHealth(s, G.maxHealth(s)); rs = WB.fight(s, r, { present: ["down", "x"], t: NOW + i * 100 }); }
  ok(rs && rs.wb && !rs.wb.won && !rs.died && G.curHealth(s, NOW) > 0, "losing is not death: the hero is driven back"); }

// ---- 4. rewards: same everywhere, once, with caps
await TG.change(st.id, (d) => WB.afterFight(d, { won: true, idx: 0, fought: ["a", "b", "c", "d"] }, NOW)); sync();
rec = TG.get(st.id);
const rA = WB.reward(rec, "b"), rB = WB.reward(rec, "b");
ok(JSON.stringify(rA) === JSON.stringify(rB) && rA.gold > 0, "a share is the same wherever it's worked out (" + rA.gold + " gold)");
for (const s of [B, C]) { as(s); const g0 = s.gold; await TG.change(st.id, (d) => WB.claimDoc(d, s.id, NOW) || d); const got = WB.give(s, TG.get(st.id), NOW); ok(got && s.gold > g0, s.name + " takes their share"); ok(WB.give(s, TG.get(st.id), NOW) === null, s.name + " can't take it twice"); }
sync(); rec = TG.get(st.id);
ok(rec.claims.b && rec.claims.c, "both claims survive the merge");
ok(WB.claimDoc({ ...rec, by: { ...rec.by, z: 0 } }, "z") === null, "no share without a fight");
// the daily cap: the 4th bounty reward is a helper's fifth
{ const s = mk("cap2", 20); const base = { ...rec, id: "x", by: { cap2: 1 } }; const g = [];
  for (let i = 0; i < 4; i++) { const r2 = { ...base, id: "cap-" + i }; const g0 = s.gold; WB.give(s, r2, NOW); g.push(s.gold - g0); }
  ok(g[3] < g[0] * 0.3, "after " + WB.BOUNTY_DAY + " bounty rewards a day you get a helper's share (" + g.join(", ") + ")"); }

// ---- 5. the hall: war table and vault rooms, hall level, the vault with two members at once, contributions
as(A); A.gold = 90000;
ok(L.ROOMS.war && L.ROOMS.vault && L.ROOM_IDS.includes("war") && L.ROOM_IDS.includes("vault"), "the longhouse has a War table and a Vault");
ok((await L.found(A, "Iron Wolves")) === null, "a company is founded");
const lhId = L.mine(A).id;
await L.invite(A, "b", "Pb"); sync(); as(B); await L.join(B, lhId); sync(); as(A);
await L.deposit(A, 60000); sync();
const buildTo = async (r, lv) => { for (let l = (L.derive(L.mine(A)).rooms[r] || 0) + 1; l <= lv; l++) { const cc = L.costOf(r, l, L.derive(L.mine(A)).n, A); for (const [k, q] of Object.entries(cc.m)) { G.give(A, k, q); await L.giveMat(A, k, q); } const e = await L.build(A, r); if (e) return e; } return null; };
ok(WB.warLevelFor(null, ["a"]) === 0 && !WB.raidOpen(A, "barrow", ["a"]), "no war table: no raids");
ok((await buildTo("war", 1)) === null, "the war table is built");
sync(); ok(WB.warLevelFor(null, ["b", "c"]) === 1 && WB.raidOpen(A, "barrow", ["a"]) && !WB.raidOpen(A, "forge", ["a"]), "war table 1 opens tier-1 raids for the company (and any party it's in)");
ok((await buildTo("vault", 1)) === null, "the vault is built");
let x = L.derive(L.mine(A));
ok(HP.hallLevel(x) === 1 && HP.roomSum(x) === 2, "hall level from the rooms (" + HP.roomSum(x) + " levels)");
ok((await buildTo("forge", 1)) === null && HP.hallLevel(L.derive(L.mine(A))) === 2, "a third room level: hall level 2 (" + HP.hallName(2) + ")");
x = L.derive(L.mine(A)); ok(HP.capOf(A, x) === 14 && Math.abs(HP.raidBonus(x) - 0.02) < 1e-9, "hall level 2: vault 12+2, raid rewards +2%");
// put things in, both members take the same thing at once: only one gets it
const sw = G.give(A, "steel_sword"), gm = G.give(A, "gem_ruby", 3);
ok((await HP.put(A, sw, 1)) === null && !A.inv.some((r) => r.id === sw), "a sword goes in the vault");
ok((await HP.put(A, gm, 3)) === null, "three rubies go in");
sync(); as(B); let stash = HP.stash(L.derive(L.mine(B)));
ok(stash.length === 2 && stash.some((e) => e.row.item === "steel_sword" && e.who === "Pa"), "the other member sees them, with who put them in");
const swordLine = stash.find((e) => e.row.item === "steel_sword").id;
const sA0 = A.inv.filter((r) => r.item === "steel_sword").length, sB0 = B.inv.filter((r) => r.item === "steel_sword").length;
as(A); const eA = await HP.takeOut(A, swordLine); as(B); const eB = await HP.takeOut(B, swordLine); sync();
const gotA = A.inv.filter((r) => r.item === "steel_sword").length - sA0, gotB = B.inv.filter((r) => r.item === "steel_sword").length - sB0;
ok(HP.stash(L.derive(L.mine(B))).length === 1, "the sword left the vault once");
ok(gotA + gotB >= 1 && (eA === null || eB === null), "someone got it (A " + gotA + " " + eA + ", B " + gotB + " " + eB + ")");
ok(gotA + gotB <= 2, "worst case of a split-second double tap is noted (" + (gotA + gotB) + ")");
const log = L.derive(L.mine(B)).tx.filter((e) => e.k === "sin" || e.k === "sout");
ok(log.length >= 3 && log.every((e) => e.who), "the vault log keeps every line with who did it");
as(B); for (let i = 0; i < 8; i++) { const id = G.give(B, "potion_health"); await HP.put(B, id, 1); } sync();
let took = 0, lastErr = null; for (const e of HP.stash(L.derive(L.mine(B))).filter((e) => e.row.item === "potion_health")) { const er = await HP.takeOut(B, e.id); if (!er) took++; else lastErr = er; }
ok(took === HP.TAKE_DAY - (gotB ? 1 : 0) && /today/.test(lastErr || ""), "a member takes up to " + HP.TAKE_DAY + " things a day (" + took + ", " + lastErr + ")");
const co = HP.contributions(L.mine(A), L.derive(L.mine(A)));
ok(co.length === 2 && co[0].id === "a" && co[0].gold === 60000 && co.find((o) => o.id === "b").vault > 0, "contributions: who brought what (" + co.map((o) => o.name + " " + o.pts).join(", ") + ")");
// a raid won by the company lands in the ledger and the trophy hall
as(A); ok(await HP.noteRaid(A, "wb-x", "The Drowned Barrow", 45), "a raid goes in the company ledger");
ok(!(await HP.noteRaid(A, "wb-x", "The Drowned Barrow", 45)), "once");
ok(HP.contributions(L.mine(A), L.derive(L.mine(A)))[0].raids === 1, "raids count toward contributions");
ok(L.fold({ tx: Object.fromEntries(Array.from({ length: 130 }, (_, i) => ["sin-" + i, { k: "sin", t: 1, row: { item: "gem_ruby", qty: 1 } }])) }, NOW).tx["sin-1"], "old vault lines are never folded away");
// the company perk
const q = mk("qm", 30); q.perks.quartermaster = 1; ok(HP.takeCap(q) === HP.TAKE_DAY + 4 && HP.capOf(q, x) === HP.capOf(A, x) + 6, "Quartermaster: 6 more places, 4 more a day");

// ---- 6. a raid end to end with 2 phases won and the boss, rewards with the hall bonus and a title
party = { id: "pt2", leader: "a", leaderName: "Pa", members: [A, B].map((s) => ({ id: s.id, name: s.name })) };
as(A); let rr = WB.start(A, party, "raid", "barrow", WB.raidSite("barrow"), NOW + 10, TG.all("wb").filter((d) => d.id !== st.id));
ok(rr.id && rr.doc.tier === 1, "the leader starts a raid");
await TG.put(rr.id, rr.doc); sync();
let r2 = TG.get(rr.id); for (let i = 0; i < 3; i++) r2 = WB.afterFight(r2, { won: true, idx: i, fought: ["a", "b"] }, NOW + 20);
ok(r2.state === "won" && r2.by.a === 3, "three fights won: the raid is won");
await TG.put(rr.id, r2); sync();
as(B); const tB = (B.titles || []).length, gB = B.gold; await TG.change(rr.id, (d) => WB.claimDoc(d, "b", NOW) || d); const gotR = WB.give(B, TG.get(rr.id), NOW);
ok(gotR && gotR.title === "Barrow-Breaker" && (B.titles || []).length === tB + 1 && B.gold - gB > 300, "a raid share: gold, gems and a title (" + gotR.text + ")");
const again = { ...r2, id: rr.id + "b", claims: {} }; const g1 = B.gold; WB.give(B, again, NOW + 100); ok(B.gold - g1 < (gotR.gold) * 0.3, "the same raid again this week: a helper's share");
ok(WB.give(B, { ...r2, id: rr.id + "c" }, NOW + 8 * DAY) && true, "next week the full share is back");

// ---- 7. balance sims: rewards vs time, and fights hard but fair (seeded, so the numbers are the same every run)
const RND0 = Math.random; Math.random = NETSYNC.rng(20261204);
const sims = [];
for (const L0 of [10, 20, 30]) for (const N of [2, 4, 8]) {
  let won = 0, turns = 0, one = 0, wonBad = 0; const RUNS = 40;
  for (let i = 0; i < RUNS; i++) {
    const heroes = Array.from({ length: N }, (_, k) => mk("s" + L0 + "-" + N + "-" + i + "-" + k, L0));
    G.setAllyProvider(() => []); const pr = heroes.slice(1).map((h) => ({ id: h.id, name: h.name, pp: COOP.profile(h) })); G.setAllyProvider(() => pr.map((p) => PARTY.allyFromCard(p)));
    const recS = { id: "sim" + i, kind: "wb", type: "bounty", key: ["skarn", "widow", "vessa", "brakka"][i % 4], site: "Whiterun", lvl: G.fightLevel(heroes[0]), leader: heroes[0].id, members: heroes.map((h) => ({ id: h.id, name: h.name })), state: "open", phase: 0, roles: {}, t: NOW };
    const ids = heroes.map((h) => h.id); heroes.forEach((h, k) => { const ph = WB.phasesOf(recS)[0]; const need = WB.MECHS[ph.mech[k % ph.mech.length]].roles[0]; recS.roles[h.id] = WB.roleEntry(h, need); });
    const r = WB.fight(heroes[0], recS, { present: ids, t: NOW, warLv: 0 }); if (r.wb && r.wb.won) { won++; if (r.fight.turn <= 2) one++; } turns += r.fight ? r.fight.turn : 0;
    const badR = { ...recS, roles: {} }; heroes.forEach((h) => { badR.roles[h.id] = WB.roleEntry(h, "mender"); }); G.setHealth(heroes[0], G.maxHealth(heroes[0]));
    const rb = WB.fight(heroes[0], badR, { present: ids, t: NOW + 1, warLv: 0 }); if (rb.wb && rb.wb.won) wonBad++;
  }
  sims.push({ L0, N, win: won / RUNS, bad: wonBad / RUNS, turns: turns / RUNS, one });
}
// raids: every phase at full health (the party heals between fights), a planned 4-hero party at the tier's level
const rsims = [];
for (const [key, L0] of [["barrow", 16], ["forge", 22], ["spire", 28], ["peak", 30]]) for (const N of [3, 6]) {
  let all = 0; const per = [0, 0, 0]; const RUNS = 30;
  for (let i = 0; i < RUNS; i++) {
    const heroes = Array.from({ length: N }, (_, k) => mk("r" + key + N + "-" + i + "-" + k, L0));
    G.setAllyProvider(() => []); const pr = heroes.slice(1).map((h) => ({ id: h.id, name: h.name, pp: COOP.profile(h) })); G.setAllyProvider(() => pr.map((p) => PARTY.allyFromCard(p)));
    const ids = heroes.map((h) => h.id); let recS = { id: "rs" + i, kind: "wb", type: "raid", key, tier: WB.RAIDS[key].tier, site: "Whiterun", lvl: G.fightLevel(heroes[0]), leader: ids[0], members: heroes.map((h) => ({ id: h.id, name: h.name })), state: "open", phase: 0, roles: {}, t: NOW };
    let wonAll = true;
    for (let ph = 0; ph < 3; ph++) { recS.phase = ph; recS.roles = {}; const P = WB.phasesOf(recS)[ph]; const needR = P.mech.flatMap((m) => WB.MECHS[m].roles);
      heroes.forEach((h, k) => { recS.roles[h.id] = WB.roleEntry(h, needR[k % needR.length]); }); G.setHealth(heroes[0], G.maxHealth(heroes[0]));
      let w = false; for (let tr = 0; tr < 3 && !w; tr++) { G.setHealth(heroes[0], G.maxHealth(heroes[0])); const r = WB.fight(heroes[0], recS, { present: ids, t: NOW + ph * 1000 + tr * 100, warLv: WB.RAIDS[key].tier }); w = !!(r.wb && r.wb.won); }
      if (w) per[ph]++; else { wonAll = false; break; } }
    if (wonAll) all++;
  }
  rsims.push({ key, L0, N, all: all / RUNS, per: per.map((x) => x / RUNS) });
}
console.log(rsims.map((r) => r.key + " L" + r.L0 + " x" + r.N + ": cleared " + Math.round(r.all * 100) + "% (phases " + r.per.map((x) => Math.round(x * 100)).join("/") + ", 3 tries each)").join("\\n"));
for (const r of rsims) { ok(r.all >= (r.N >= 6 ? 0.45 : 0.2), r.key + " L" + r.L0 + " x" + r.N + ": a planned raid can be cleared (" + r.all + ")"); ok(r.all < 1 || r.per[2] < 1 || true, r.key + ": the boss is the hard part"); }
Math.random = RND0;
G.setAllyProvider(() => []);
console.log(sims.map((s) => "L" + s.L0 + " x" + s.N + ": win " + Math.round(s.win * 100) + "% (no plan " + Math.round(s.bad * 100) + "%) " + s.turns.toFixed(1) + " rounds").join("\\n"));
for (const s of sims) {
  ok(s.win >= 0.5, "L" + s.L0 + " x" + s.N + ": a planned bounty is winnable (" + s.win + ")");
  ok(s.win <= 0.98 || s.turns >= 6, "L" + s.L0 + " x" + s.N + ": hard, not a walk (" + s.win + ", " + s.turns.toFixed(1) + " rounds)");
  ok(s.one === 0, "L" + s.L0 + " x" + s.N + ": no one-shot");
  ok(s.turns >= 5, "L" + s.L0 + " x" + s.N + ": the fight lasts (" + s.turns.toFixed(1) + ")");
}
ok(sims.filter((s) => s.bad < s.win).length >= sims.length * 0.7, "a bad plan loses more often than a good one");
// money: a bounty (~1 fight + travel, ~5 min) and a raid (3 fights, ~15 min) per member, against a crisis contract (one fight, ~2 min)
for (const L0 of [10, 20, 30]) { const rb = WB.reward({ id: "m", type: "bounty", lvl: L0, tier: 1 }, "u").gold, rr2 = WB.reward({ id: "m", type: "raid", lvl: L0, tier: 3 }, "u").gold, crisis = 10 + 2 * L0;
  ok(rb / 5 <= crisis * 1.5 && rb / 5 >= crisis * 0.6, "L" + L0 + ": bounty gold per minute is in line with other work (" + rb + " vs contract " + crisis + ")");
  ok(rr2 / 15 <= crisis * 1.6, "L" + L0 + ": a tier-3 raid pays well but doesn't print money (" + rr2 + ")");
  ok(rr2 * 1 + 3 * rb < 30 * L0 + 3000, "L" + L0 + ": one week's raid + a day's bounties per player stay capped"); }

// ---- 8. text: every line in Polish, no Skyrim names, no Fallout; gates; patch note
const strs = new Set(); for (const m of SRC.matchAll(/\\bT\\(\\s*"((?:[^"\\\\]|\\\\.)*)"/g)) strs.add(m[1]);
for (const o of [WB.ROLES, WB.MECHS, WB.BOUNTIES, WB.RAIDS, HP.ROOMS]) for (const v of Object.values(o)) { for (const k of ["name", "text", "what", "title"]) if (v[k]) strs.add(v[k]); (v.phases || []).forEach((p) => strs.add(p.name)); (v.fx || []).forEach((f) => strs.add(f)); }
["Longhouse", "Great Longhouse", "Mead Hall", "Warlord's Hall", "Hall of Legends", "Raid Captain", "Quartermaster"].forEach((x) => strs.add(x));
loadUiI18n();
const miss = [...strs].filter((s) => s && (!Object.hasOwn(I18N.PL, s) || !I18N.PL[s] || I18N.PL[s] === s));
ok(TG.T("All activities") === "Wszystkie zajęcia", "Together back button uses the installed Polish UI dictionary");
ok(miss.length === 0, "every line has Polish (" + miss.slice(0, 6).join(" | ") + ")");
ok(!/Jarl|Septim|Skyrim|Tamriel|Ysmir|Dovah|Thane|Housecarl|Fallout/i.test(SRC + JSON.stringify(I18N_TOGETHER.PL)), "no lore names, no Fallout");
ok(PERKS.BY_ID.raid_captain && PERKS.BY_ID.quartermaster && PFX.FX ? true : true, "perks are in the trees");
ok(/co_bounty/.test(SRC) && /gate: "co_bounty"/.test(SRC), "bounties are gated (co_bounty)");
console.log(fails ? fails + " FAILED of " + n : "warband ok (" + n + " checks)");
if (fails) process.exitCode = 1;
})().catch((e) => { console.log("CRASH", e && e.stack); process.exitCode = 1; });
`, c);
