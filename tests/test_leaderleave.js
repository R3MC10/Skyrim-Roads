// [party2] Owner: "Leader leaves = all leave." The party leader walks out of a co-op dungeon: everyone leaves with them, the
// loot vote runs for all (gold split evenly), nobody is left on a stale room screen. A member who walks out leaves alone.
// 2 and 8 heroes.   node tests/test_leaderleave.js
const __GAME = process.env.W || require("path").join(__dirname, "../game/");
const fs = require("fs"), vm = require("vm");
let fails = 0;
const ok = (cond, m) => { if (!cond) { fails++; console.log("FAIL", m); } else if (process.env.V) console.log("ok", m); };
const clock = { ms: 1_700_000_000_000 };
const cx = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp, Promise, setTimeout, clearTimeout,
  G: { now: () => clock.ms / 1000, note() {}, setHealth() {}, curHealth: (s) => s.hp, maxHealth: () => 100, scaleEnemy: (e) => e },
  D: { ITEMS: { iron_sword: { name: "Iron Sword", slot: "weapon" }, potion_health: { name: "Potion of Healing", slot: "potion" }, amulet_talos: { name: "Amulet of Talos", slot: "neck" } }, LOOT: { elite: [] } },
  DUNGEONS: {
    info: (p) => (p ? { theme: "nordruin", tier: 2 } : null), layout: () => [[{ type: "fight", links: [0] }], [{ type: "boss", links: [] }]], refillLeft: () => 0,
    THEMES: { nordruin: { loot: [] } }, ENEMY: {},
    leave(s) { s.leftWithSnap = s.dungeon?.deep ? s.dungeon.deep.snap : undefined; s.dungeon = null; return "You climb back into daylight."; },
  },
};
vm.createContext(cx);
for (const f of ["coop.js", "lootvote.js", "dundropout.js"]) vm.runInContext(fs.readFileSync(__GAME + f, "utf8").replace(/^const (COOP|LOOTVOTE|DUNDROP) =/m, "var $1 ="), cx, { filename: f });
const { COOP, LOOTVOTE: LV, DUNDROP: DD } = cx;

// ---------------------------------------------------------------- the shared world (a perfect network) and the phones
const world = { runs: {}, rbeat: {} };
const phones = [];
const list = (col) => Object.entries(world[col] || {}).map(([id, d]) => ({ ...d, id }));
function emit(col) { for (const p of phones) if (!p.asleep && !p.gone) (p.w[col] || []).forEach((f) => f(list(col))); }
function storeFor(p) {
  return {
    online: true,
    watch(col, cb) { (p.w[col] = p.w[col] || []).push(cb); cb(list(col)); },
    async put(col, id, doc) { if (p.gone) return; (world[col] = world[col] || {})[id] = JSON.parse(JSON.stringify(doc)); emit(col); return true; },
    async remove(col, id) { delete (world[col] || {})[id]; emit(col); },
    async change(col, id, fn) { const cur = world[col]?.[id]; if (!cur) return null; const before = JSON.parse(JSON.stringify(cur)); const nx = fn(JSON.parse(JSON.stringify(cur))); if (nx) world[col][id] = nx; else delete world[col][id]; emit(col); return { before, after: nx }; },
  };
}
const cards = {};
function phone(s) {
  const p = { s, w: {}, notices: [], toasts: [], joined: [], asleep: false, gone: false };
  p.api = DD.mount({ S: () => p.s, Store: storeFor(p), toast: (m) => p.toasts.push(m), cardOf: (id) => cards[id], online: (id) => !!cards[id] && clock.ms - cards[id].updated < 180e3,
    persist() {}, renderPanel() {}, closeDungeon() { p.closed = (p.closed || 0) + 1; }, coopJoin: async (id) => { p.joined.push(id); await storeFor(p).change("runs", id, (x) => COOP.addMember(x, p.s) || x); },
    nowMs: () => clock.ms, timers: false, onNotice: (n, html) => p.notices.push({ n, html }) });
  phones.push(p);
  return p;
}
function run(secs, who = phones) { for (let k = 0; k < secs; k++) { clock.ms += 1000; for (const p of who) if (!p.asleep && !p.gone) p.api.tick(); } }
const hero = (id, name) => ({ id, name, level: 20, hp: 80, gold: 100, inv: [{ id: 1, item: "iron_sword", qty: 1 }], nextInv: 2, location: "Bleak Falls Barrow", dungeon: null });
const inside = (s, runId) => { s.dungeon = { place: "Bleak Falls Barrow", run: runId, rows: [], row: 0, col: 0, room: null, found: ["Iron Sword"], gold: 30, cstep: 1, t: cx.G.now() }; };
async function openRun(leader, mates, pool) {
  const r = COOP.newRun(leader);
  let doc = { ...r.doc, id: r.id };
  for (const m of mates) doc = COOP.addMember(doc, m);
  doc.status = "in"; doc.pool = pool || null; delete doc.id;
  world.runs[r.id] = doc; emit("runs");
  for (const s of [leader, ...mates]) inside(s, r.id);
  return r.id;
}
const reset = () => { phones.length = 0; world.runs = {}; world.rbeat = {}; for (const k of Object.keys(cards)) delete cards[k]; };
const card = (id, name) => { cards[id] = { id, name, updated: clock.ms }; };
const tick = async (n = 3) => { for (let k = 0; k < n; k++) { await new Promise((ok) => setTimeout(ok, 0)); run(1); } };
const NAMES = ["Alfa", "Beta", "Ceta", "Delta", "Echo", "Foxa", "Gala", "Hela"];

(async () => {
  // ---------------------------------------------------------------- pure: leaderLeft
  {
    const lead = hero("a", "Alfa"), mate = hero("b", "Beta");
    const r = COOP.newRun(lead); let doc = COOP.addMember({ ...r.doc }, mate); doc.status = "in"; doc.pool = { items: [{ item: "iron_sword", qty: 1 }], gold: 10 };
    ok(DD.leaderLeft(doc, { id: "b", name: "Beta" }, 1, LV) === doc, "a member walking out is not 'the leader left'");
    const solo = COOP.newRun(lead).doc; solo.status = "in";
    ok(DD.leaderLeft(solo, { id: "a", name: "Alfa" }, 1, LV) === solo, "a leader alone in the run: nothing to end for others");
    const e = DD.leaderLeft(doc, { id: "a", name: "Alfa" }, 1, LV);
    ok(e.ended && e.status === "ended" && e.ended.out?.id === "a" && !Object.keys(e.ended.drops).length, "the leader walking out ends the run, out = the leader");
    ok(e.members.every((m) => m.left), "everyone is out of the run");
    ok(e.vote && e.vote.members.join() === "a,b" && e.vote.leader === "a", "the loot vote is for everyone, led by the leader: " + JSON.stringify(e.vote?.members));
    ok(DD.leaderLeft(e, { id: "a", name: "Alfa" }, 2, LV) === e, "twice changes nothing");
    ok(DD.noticeFor(e, "a") === null, "the leader gets no 'the run is over' notice (they walked out themselves)");
    const n = DD.noticeFor(e, "b");
    ok(n && n.kind === "leader" && n.who === "Alfa", "the member is told the leader led them out: " + JSON.stringify(n));
    ok(!COOP.addMember(e, mate), "nobody can rejoin a run that ended");
    ok(COOP.join(mate, e) === "That run is over.", "nor step back into it");
    // a member walks out: leaves alone, the rest go on with the leader
    const m1 = COOP.removeMember(doc, "b");
    ok(m1.leader === "a" && !m1.ended && m1.members.find((m) => m.id === "b").left, "a member walking out leaves alone");
  }

  // ---------------------------------------------------------------- phones: 2 and 8 heroes
  for (const N of [2, 8]) {
    reset();
    const heroes = NAMES.slice(0, N).map((nm, i) => hero("h" + i, nm));
    heroes.forEach((h) => card(h.id, h.name));
    const ps = heroes.map((h) => phone(h));
    const pool = { items: [{ item: "iron_sword", qty: 1 }, { item: "amulet_talos", qty: 1 }], gold: 100 * N + 3 };
    const id = await openRun(heroes[0], heroes.slice(1), pool);
    await tick(3);
    ok(heroes.every((h) => h.dungeon?.run === id), `${N}: everyone is inside`);
    // a member (not the leader) walks out first, when there are more than 2: they go alone
    let alone = null;
    if (N > 2) {
      alone = heroes[N - 1];
      await storeFor(ps[N - 1]).change("runs", id, (x) => COOP.removeMember(x, alone.id));
      cx.DUNGEONS.leave(alone);
      await tick(2);
      ok(!world.runs[id].ended && world.runs[id].leader === "h0", `${N}: a member walking out doesn't end the run`);
      ok(heroes.slice(0, N - 1).every((h) => h.dungeon?.run === id), `${N}: the others are still inside with the leader`);
    }
    // the leader walks out
    cx.DUNGEONS.leave(heroes[0]);
    const done = await ps[0].api.leaderOut(id);
    ok(done === true, `${N}: leaderOut says the party left`);
    await tick(3);
    const r = world.runs[id];
    ok(r.ended?.out?.id === "h0", `${N}: the run says the leader led everyone out`);
    const stay = heroes.slice(0, alone ? N - 1 : N);
    ok(heroes.every((h) => !h.dungeon), `${N}: nobody is still inside (no stale room screen)`);
    ok(stay.slice(1).every((h, i) => ps[i + 1].closed >= 1), `${N}: every member's dungeon screen was closed`);
    ok(stay.slice(1).every((h, i) => ps[i + 1].notices.some((x) => x.n.kind === "leader" && /Alfa \(the party leader\) left Bleak Falls Barrow, so the whole party left with them\./.test(x.html))), `${N}: every member sees who led them out`);
    ok(!ps[0].notices.length, `${N}: the leader gets no notice of their own`);
    ok(stay.every((h) => h.lastRun === id || h.id === "h0"), `${N}: the loot vote still reaches the members (lastRun)`);
    ok(r.vote && r.vote.members.length === (alone ? N - 1 : N) && !r.vote.members.includes(alone?.id) && r.vote.leader === "h0", `${N}: one loot vote for everyone still in the run (not who walked out alone), led by the leader (${r.vote?.members?.length})`);
    // everyone votes; the leader seals; gold is split evenly
    let v = r.vote;
    for (const h of heroes) v = LV.castVote(v, h.id, h.id === "h1" ? [0] : [], cx.G.now(), 0);
    v = LV.seal(v, "h0", cx.G.now());
    const res = LV.resolve(LV.final(v), "run:" + id);
    const each = Math.floor(pool.gold / v.members.length);
    ok(v.members.every((m) => res.gold[m] === each + (m === "h0" ? pool.gold - each * v.members.length : 0)), `${N}: gold split evenly (${each} each)`);
    ok(res.items.h1.length === 1 && res.items.h0.length === 1, `${N}: the wanted item goes to who wanted it, the other to the leader`);
  }

  // ---------------------------------------------------------------- [party3] the leader's phone drops: after the grace period the lead passes, the run goes on
  {
    reset();
    const heroes = ["Alfa", "Beta", "Ceta"].map((nm, i) => hero("d" + i, nm));
    heroes.forEach((h) => card(h.id, h.name));
    const ps = heroes.map((h) => phone(h));
    const id = await openRun(heroes[0], heroes.slice(1), { items: [], gold: 30 });
    await tick(3);
    ps[0].gone = true;
    run(10, ps.slice(1));
    ok(heroes[1].dungeon && heroes[2].dungeon && world.runs[id].leader === "d0", "a dropped leader doesn't change anything at once");
    run(DD.GRACE_MS / 1000 + 5, ps.slice(1)); await tick(2);
    const r = world.runs[id];
    ok(heroes[1].dungeon && heroes[2].dungeon && !r.ended && r.leader === "d1" && r.handed?.from?.id === "d0", "after the grace period the lead passes to Beta and the run goes on (not 'led out', not ended)");
    ok(ps[2].notices.some((x) => x.n.kind === "handed" && /Alfa dropped out — Beta leads the party now/.test(x.html)), "the notice names who dropped and who leads now");
  }

  console.log(fails ? `FAILED ${fails}` : "leaderleave: all ok");
  process.exit(fails ? 1 : 0);
})();
