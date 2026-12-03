// [party3] Owner: "Dropped leader hands over." The leader's phone drops out of a co-op dungeon run (app closed / offline past
// the grace period): the next member leads the run (and the party), the run goes on for everyone still there, everyone is
// told "Alfa dropped out — Beta leads the party now". Open room votes break ties for the new leader, the loot vote is
// sealed by the new leader (the dropped one keeps their share), a fight in progress is picked up by the new leader's phone
// with the foes' health as it was. A NON-leader who drops still ends the run for everyone (b325 rule). The old leader,
// back again, is out at the entrance as a member and can rejoin. 2 and 8 heroes.
//   node tests/test_leaderdrop.js
const __GAME = process.env.W || require("path").join(__dirname, "../game/");
const fs = require("fs"), vm = require("vm"), path = require("path");
let fails = 0, checks = 0;
const ok = (cond, m) => { checks++; if (!cond) { fails++; console.log("FAIL", m); } else if (process.env.V) console.log("ok", m); };

// ================================================================ part A: the run record and the phones (pure modules, perfect network)
const clock = { ms: 1_700_000_000_000 };
const cx = {
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp, Promise, setTimeout, clearTimeout,
  G: { now: () => clock.ms / 1000, note() {}, setHealth() {}, curHealth: (s) => s.hp, maxHealth: () => 100, scaleEnemy: (e) => e },
  D: { ITEMS: { iron_sword: { name: "Iron Sword", slot: "weapon" }, potion_health: { name: "Potion of Healing", slot: "potion" } }, LOOT: { elite: [] } },
  DUNGEONS: {
    info: (p) => (p ? { theme: "nordruin", tier: 2 } : null), layout: () => [[{ type: "fight", links: [0] }], [{ type: "boss", links: [] }]], refillLeft: () => 0,
    THEMES: { nordruin: { loot: [] } }, ENEMY: {},
    leave(s) { s.dungeon = null; return "You climb back into daylight."; },
  },
};
vm.createContext(cx);
for (const f of ["coop.js", "lootvote.js", "partyvote.js", "dundropout.js"]) vm.runInContext(fs.readFileSync(__GAME + f, "utf8").replace(/^const (COOP|LOOTVOTE|PARTYVOTE|DUNDROP) =/m, "var $1 ="), cx, { filename: f });
const { COOP, LOOTVOTE: LV, PARTYVOTE: PV, DUNDROP: DD } = cx;

const world = { runs: {}, rbeat: {}, parties: {} };
const phones = [];
const list = (col) => Object.entries(world[col] || {}).map(([id, d]) => ({ ...d, id }));
function emit(col) { for (const p of phones) if (!p.gone) (p.w[col] || []).forEach((f) => f(list(col))); }
function storeFor(p) {
  return {
    online: true,
    watch(col, cb) { (p.w[col] = p.w[col] || []).push(cb); cb(list(col)); },
    async put(col, id, doc) { if (p.gone) return; (world[col] = world[col] || {})[id] = JSON.parse(JSON.stringify(doc)); emit(col); return true; },
    async remove(col, id) { if (p.gone) return; delete (world[col] || {})[id]; emit(col); },
    async change(col, id, fn) { if (p.gone) return null; const cur = world[col]?.[id]; if (!cur) return null; const before = JSON.parse(JSON.stringify(cur)); const nx = fn(JSON.parse(JSON.stringify({ ...cur, id }))); if (nx) { const { id: _i, ...body } = nx; world[col][id] = body; } else delete world[col][id]; emit(col); return { before, after: nx }; },
  };
}
const cards = {};
const fightsClosed = [];   // SHAREDFIGHT.handOver calls (one per phone that had the old leader's fight on screen)
cx.SHAREDFIGHT = null;
function phone(s) {
  const p = { s, w: {}, notices: [], toasts: [], takeOvers: [], gone: false };
  const st = storeFor(p);
  p.api = DD.mount({ S: () => p.s, Store: st, toast: (m) => p.toasts.push(m), cardOf: (id) => cards[id], online: (id) => !!cards[id] && clock.ms - cards[id].updated < 180e3,
    persist() {}, renderPanel() {}, closeDungeon() { p.closed = (p.closed || 0) + 1; },
    coopJoin: async (id) => { await st.change("runs", id, (x) => COOP.addMember(x, p.s) || x); const r = world.runs[id]; if (r && COOP.isMember(r, p.s.id) && !r.members.find((m) => m.id === p.s.id).left) inside(p.s, id, r.path.length); },
    party: () => { const e = Object.entries(world.parties).find(([, x]) => x.members.some((m) => m.id === p.s.id)); return e ? { ...e[1], id: e[0] } : null; },
    takeOver: (r, carry) => p.takeOvers.push({ leader: r.leader, carry }),
    nowMs: () => clock.ms, timers: false, onNotice: (n, html) => p.notices.push({ n, html }) });
  phones.push(p);
  return p;
}
function run(secs, who = phones) { for (let k = 0; k < secs; k++) { clock.ms += 1000; for (const p of who) if (!p.gone) p.api.tick(); for (const id of Object.keys(cards)) if (!phones.find((p) => p.s.id === id)?.gone) cards[id].updated = clock.ms; } }
const settle = async (n = 3) => { for (let k = 0; k < n; k++) { await new Promise((ok) => setTimeout(ok, 0)); run(1); } };
const hero = (id, name) => ({ id, name, level: 20, hp: 80, gold: 100, inv: [], nextInv: 2, location: "Bleak Falls Barrow", dungeon: null });
const inside = (s, runId, cstep = 1) => { s.dungeon = { place: "Bleak Falls Barrow", run: runId, rows: [], row: 0, col: 0, room: { type: "fight" }, found: [], gold: 0, cstep, t: cx.G.now() }; };
const NAMES = ["Alfa", "Beta", "Ceta", "Dita", "Ema", "Fila", "Gosia", "Hela"];
function reset() { phones.length = 0; world.runs = {}; world.rbeat = {}; world.parties = {}; fightsClosed.length = 0; cx.SHAREDFIGHT = null; for (const k of Object.keys(cards)) delete cards[k]; }
async function party(N, extra = {}) {
  reset();
  const heroes = NAMES.slice(0, N).map((nm, i) => hero("h" + i, nm));
  heroes.forEach((h) => { cards[h.id] = { id: h.id, name: h.name, updated: clock.ms }; });
  world.parties.pt1 = { leader: "h0", leaderName: "Alfa", members: heroes.map((h) => ({ id: h.id, name: h.name })), invites: [], t: cx.G.now() };
  const r = COOP.newRun(heroes[0], cx.G.now(), { ...world.parties.pt1, id: "pt1" });
  const doc = { ...r.doc, status: "in", path: [[0, 0]], rooms: [{ type: "fight" }], pool: { items: [{ item: "iron_sword", qty: 1 }], gold: 10 * N }, ...extra };
  world.runs[r.id] = doc;
  const ps = heroes.map((h) => phone(h));
  heroes.forEach((h) => inside(h, r.id));
  emit("runs");
  await settle(3);
  return { id: r.id, heroes, ps };
}
const dropLeader = async (ps, secs = DD.GRACE_MS / 1000 + 4) => { ps[0].gone = true; run(secs); await settle(2); };

(async () => {
  // ---------------------------------------------------------------- pure: handOver
  {
    const r0 = { id: "r1", leader: "a", leaderName: "Alfa", status: "in", members: [{ id: "a", name: "Alfa" }, { id: "b", name: "Beta", left: true }, { id: "c", name: "Ceta" }], at: { a: { step: 2 }, c: { step: 2 } } };
    const r1 = DD.handOver(r0, { id: "a", name: "Alfa" }, 100);
    ok(r1.leader === "c" && r1.leaderName === "Ceta", "the next member still in the run leads (one who walked out is skipped)");
    ok(r1.members.find((m) => m.id === "a").left && r1.members.find((m) => m.id === "a").dropped === 100, "the old leader is out of the run, marked as dropped");
    ok(r1.handed.n === 1 && r1.handed.from.name === "Alfa" && r1.handed.to.name === "Ceta" && !r1.at.a, "the hand-over is on the record");
    ok(DD.handOver(r1, { id: "a" }, 101) === r1, "writing it twice changes nothing");
    ok(DD.handOver(r0, { id: "c" }, 100) === r0, "a member is not handed anything");
    ok(DD.handOver({ ...r0, ended: { t: 1 } }, { id: "a" }, 100).leader === "a", "an ended run is left alone");
    const solo = { id: "r2", leader: "a", members: [{ id: "a" }] };
    ok(DD.handOver(solo, { id: "a" }, 1) === solo, "nobody left to lead: unchanged");
    const back = COOP.addMember({ ...r1, t: cx.G.now() }, { id: "a", name: "Alfa", level: 20 });
    ok(back && !back.members.find((m) => m.id === "a").left && back.members.find((m) => m.id === "a").dropped === undefined && back.leader === "c", "the old leader can rejoin as a member (the lead stays)");
    ok(DD.handNotice(r1, "c").kind === "handed" && DD.handNotice(r1, "c").me && DD.handNotice(r1, "a").kind === "handedme", "notices: the new leader, the one who dropped");
  }

  for (const N of [2, 8]) {
    // ---------------------------------------------------------------- the leader drops mid-room
    {
      const { id, heroes, ps } = await party(N);
      ps[0].gone = true; run(10); await settle(1);
      ok(world.runs[id].leader === "h0" && !world.runs[id].handed, `${N}: nothing happens inside the grace period`);
      run(DD.GRACE_MS / 1000); await settle(2);
      const r = world.runs[id];
      ok(!r.ended && r.status === "in" && r.leader === "h1" && r.leaderName === "Beta", `${N}: after the grace period Beta leads and the run goes on`);
      ok(heroes.slice(1).every((h) => h.dungeon?.run === id), `${N}: everyone still there stays inside`);
      ok(ps.slice(1).every((p) => p.notices.filter((x) => x.n.kind === "handed").length === 1), `${N}: everyone still there is told once`);
      ok(ps.slice(2).every((p) => p.notices.some((x) => /Alfa dropped out — Beta leads the party now\./.test(x.html))), `${N}: "Alfa dropped out — Beta leads the party now"`);
      ok(ps[1].notices.some((x) => /Alfa dropped out — you lead the party now/.test(x.html)), `${N}: Beta is told she leads now`);
      ok(ps[1].takeOvers.length === 1 && ps.slice(2).every((p) => !p.takeOvers.length), `${N}: only the new leader's phone takes over the leader's jobs`);
      ok(world.parties.pt1.leader === "h1" && world.parties.pt1.leaderName === "Beta" && world.parties.pt1.members.some((m) => m.id === "h0"), `${N}: Beta leads the party too; Alfa is still in it`);
      ok(heroes.slice(1).every((h) => h.ddHand?.[id] === 1), `${N}: each phone remembers it saw the hand-over`);
      run(60); await settle(1);
      ok(!world.runs[id].ended && world.runs[id].leader === "h1" && ps.slice(1).every((p) => p.notices.length === 1), `${N}: nothing more happens after that`);
      // the old leader comes back: out at the entrance as a member, can rejoin; nobody fights over the lead
      ps[0].gone = false; cards.h0.updated = clock.ms; ps[0].api.onRuns(list("runs")); await settle(2);
      ok(!heroes[0].dungeon && ps[0].notices.some((x) => x.n.kind === "handedme" && /You dropped out of Bleak Falls Barrow — Beta leads the party now/.test(x.html)), `${N}: Alfa comes back at the entrance and is told Beta leads now`);
      ok(world.runs[id].leader === "h1" && world.parties.pt1.leader === "h1" && !world.runs[id].ended, `${N}: Alfa's return changes no leader and doesn't end the run`);
      await ps[0].api.doAct("rejoin"); await settle(2);
      const m0 = world.runs[id].members.find((m) => m.id === "h0");
      ok(m0 && !m0.left && heroes[0].dungeon?.run === id && world.runs[id].leader === "h1", `${N}: Alfa rejoins the run as a member`);
      run(DD.GRACE_MS / 1000 + 5); await settle(1);
      ok(!world.runs[id].ended && world.runs[id].leader === "h1" && heroes.every((h) => h.dungeon?.run === id), `${N}: everyone carries on together`);
    }

    // ---------------------------------------------------------------- mid-vote: the tie-break goes to the new leader, the vote doesn't hang
    {
      const spec = { did: "1|act|0|fight,sneak", kind: "act", title: "What does the party do?", opts: [["fight", "Fight"], ["sneak", "Sneak past"]] };
      const { id, ps } = await party(N);
      let r = PV.open({ ...world.runs[id] }, "h0", spec, cx.G.now());
      r = PV.cast(r, "h0", "fight"); r = PV.cast(r, "h1", "sneak"); if (N > 2) r = PV.cast(r, "h2", "fight");
      world.runs[id] = r; emit("runs");
      ok(PV.winner(r.pv) === (N > 2 ? "fight" : "fight"), `${N}: before the drop Alfa's side wins`);
      await dropLeader(ps);
      r = world.runs[id];
      ok(r.pv.leader === "h1" && !r.pv.who.includes("h0") && r.pv.votes.h0 === undefined, `${N}: the open vote moves to Beta; Alfa's vote no longer counts`);
      ok(PV.winner(r.pv) === "sneak", `${N}: a tie now goes Beta's way (${PV.winner(r.pv)})`);
      ok(PV.settle(r, "h0", ["h0"], cx.G.now(), true) === r, `${N}: Alfa's phone can't settle it any more`);
      const on = r.members.filter((m) => !m.left).map((m) => m.id);
      const done = PV.settle(r, "h1", on, cx.G.now() + PV.VOTE_SECONDS + 1);
      ok(done.pv.res && done.pv.res.key === "sneak", `${N}: Beta's phone settles it when time is up (it doesn't hang on Alfa)`);
      const allVoted = { ...r, pv: { ...r.pv, votes: Object.fromEntries(on.map((u) => [u, "fight"])) } };
      ok(PV.due(allVoted.pv, on, cx.G.now(), allVoted), `${N}: with everyone still there voted, it's due at once`);
    }

    // ---------------------------------------------------------------- the loot vote: Beta seals it, gold split evenly, Alfa keeps a share
    {
      const { id, ps } = await party(N);
      await dropLeader(ps);
      let r = world.runs[id];
      r = LV.startRunVote(r, cx.G.now());
      ok(r.vote.members.length === N && r.vote.members.includes("h0") && r.vote.leader === "h1", `${N}: the end-of-run vote has everyone, Alfa too (their share waits), led by Beta`);
      let v = r.vote;
      for (const m of v.members) if (m !== "h0") v = LV.castVote(v, m, m === "h1" ? [0] : [], cx.G.now(), 0);
      const later = cx.G.now() + LV.VOTE_SECONDS + 1;
      ok(!LV.seal(v, "h0", later).sealed && LV.seal(v, "h1", later).sealed, `${N}: Beta seals it, Alfa can't`);
      const res = LV.resolve(LV.final(LV.seal(v, "h1", later)), "run:" + id);
      const each = Math.floor(r.pool.gold / N);
      ok(v.members.every((m) => res.gold[m] >= each) && Object.values(res.gold).reduce((a, b) => a + b, 0) === r.pool.gold, `${N}: gold split evenly (${each} each)`);
      ok(res.items.h1.length === 1, `${N}: the item goes to who wanted it`);
      // a loot vote already open when Alfa drops moves to Beta
      const { id: id2, ps: ps2 } = await party(N);
      world.runs[id2] = LV.startRunVote(world.runs[id2], cx.G.now()); emit("runs");
      await dropLeader(ps2);
      ok(world.runs[id2].vote.leader === "h1" && world.runs[id2].vote.members.includes("h0"), `${N}: an open loot vote is sealed by Beta now, Alfa still in it`);
    }

    // ---------------------------------------------------------------- mid-fight: every phone closes Alfa's fight, Beta's phone picks it up
    {
      const { id, ps } = await party(N);
      cx.SHAREDFIGHT = { handOver(host) { fightsClosed.push(host); return { foe: "Draugr", frac: 0.4, from: host }; } };
      await dropLeader(ps);
      ok(fightsClosed.length === N - 1 && fightsClosed.every((h) => h === "h0"), `${N}: every phone still there closes Alfa's fight on its screen (${fightsClosed.length})`);
      const t = ps[1].takeOvers[0];
      ok(t && t.leader === "h1" && t.carry && t.carry.frac === 0.4 && t.carry.foe === "Draugr", `${N}: Beta's phone picks the fight up where it was (foe at 40%)`);
      ok(!world.runs[id].ended, `${N}: the run goes on`);
    }

    // ---------------------------------------------------------------- a non-leader who drops still ends the run for everyone (unchanged)
    {
      const { id, heroes, ps } = await party(N);
      const k = N - 1;
      ps[k].gone = true; run(DD.GRACE_MS / 1000 + 4); await settle(2);
      const r = world.runs[id];
      ok(r.ended && r.ended.drops[heroes[k].id] && r.leader === "h0" && !r.handed, `${N}: a member drops: the run ends for everyone (b325 rule kept)`);
      ok(heroes.filter((_, i) => i !== k).every((h) => !h.dungeon), `${N}: everyone is out`);
      ok(ps[0].notices.some((x) => x.n.kind === "left" && /Go back in together/.test(x.html) && /Wait for/.test(x.html)), `${N}: "Go back in together / Wait for" is still offered`);
    }

    // ---------------------------------------------------------------- the leader and a member drop together: that's a member drop, the run ends
    if (N > 2) {
      const { id, ps } = await party(N);
      ps[0].gone = true; ps[3].gone = true; run(DD.GRACE_MS / 1000 + 4); await settle(2);
      const r = world.runs[id];
      ok(r.ended && r.ended.drops.h0 && r.ended.drops.h3 && !r.handed, `${N}: leader + member dropped at once: the run ends`);
    }
  }

  // ---------------------------------------------------------------- the old leader's phone, back after a long time offline, can't end the run with stale news
  {
    const { id, heroes, ps } = await party(3);
    await dropLeader(ps);
    const r = world.runs[id];
    const before = JSON.stringify(r);
    // Alfa's phone still holds the old copy where she leads; whatever it writes is refused for a hero who is no longer in the run
    const wrote = DD.endRun(JSON.parse(before), [{ id: "h1", name: "Beta" }], "h0", cx.G.now(), LV);
    ok(wrote.ended, "(endRun on its own would end it)");
    ps[0].gone = false; ps[0].api.tick(); ps[0].api.onRuns(list("runs")); ps[0].api.tick(); await settle(1);
    ok(!world.runs[id].ended && world.runs[id].leader === "h1", "her phone coming back doesn't end the run or take the lead back");
    ok(!heroes[0].dungeon, "she is out at the entrance");
  }

  // ================================================================ part B: the fight itself (the whole game loaded)
  {
    const c = { console, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, process, structuredClone, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {} };
    c.localStorage = { getItem: () => JSON.stringify({ lang: "en" }), setItem() {}, removeItem() {} };
    vm.createContext(c);
    for (const f of fs.readFileSync(__GAME + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
      if (fs.existsSync(__GAME + f)) { try { vm.runInContext(fs.readFileSync(__GAME + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (er) { if (!/^(store|ui)\.js$/.test(f) && process.env.V) console.log("skipped " + f + ": " + er.message); } }
    const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
    vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
    const { G, TB, SHAREDFIGHT, COOP: CO } = c;
    ok(TB && SHAREDFIGHT && CO && TB.carry && SHAREDFIGHT.handOver, "tbfight.js / sharedfight.js loaded with the hand-over parts");
    const heroOf = (id, name, b = "warrior") => { const s = c.make(b, 20); s.id = id; s.name = name; s.health = G.maxHealth(s); s.healthTs = G.now(); return s; };
    const foeOf = () => G.scaleEnemy({ name: "Draugr", health: 70, damage: 11, tags: ["undead"], level: 20, gold: [0, 0], text: "" }, 20);
    function partyFight(lead, mates) {
      const f = new G.Fight(lead, foeOf()); f.allies = [];
      for (const sx of mates) { const al = CO.allyFromCard({ id: sx.id, name: sx.name, cur: G.maxHealth(sx), coop: { prof: CO.profile(sx) } }); al.pid = sx.id; f.allies.push(al); }
      const ss = new TB.Session(f, { trySneak: false }); ss.remote = { ask() {}, end() {} };
      return ss;
    }
    for (const N of [2, 8]) {
      const A = heroOf("p1", "Alfa"), mates = NAMES.slice(1, N).map((nm, i) => heroOf("p" + (i + 2), nm, i % 2 ? "mage" : "twohand"));
      const ss = partyFight(A, mates);
      const field = ss.field?.foes;
      // the foe side takes a beating on Alfa's phone
      if (field) { field.forEach((x, i) => { x.hp = i === 0 ? Math.round(x.max * 0.5) : x.max; }); field[0] && (ss.f.ehp = field[0].hp); if (field.length > 1) { field[field.length - 1].hp = 0; field[field.length - 1].down = true; } }
      else ss.f.ehp = Math.round(ss.ehpMax * 0.5);
      const d = { id: "fid-" + N, owner: "p1", ownerName: "Alfa", ...TB.fightState(ss) };
      const B = mates[0];
      const m = SHAREDFIGHT.build(B, d, () => {});
      m.f.hp = Math.round(G.maxHealth(B) * 0.6);
      ok(SHAREDFIGHT.handOver("pX", m) === null, `${N}: a fight that isn't the dropped leader's stays open`);
      const carry = SHAREDFIGHT.handOver("p1", m);
      const tot = d.field ? d.field.foes.reduce((a, x) => a + x.max, 0) : ss.ehpMax, left = d.field ? d.field.foes.reduce((a, x) => a + (x.down ? 0 : x.hp), 0) : ss.f.ehp;
      ok(carry && Math.abs(carry.frac - left / tot) < 0.02 && carry.foe === "Draugr" && carry.from === "p1", `${N}: Beta's screen says how the fight stood (${carry && carry.frac.toFixed(2)} of the foes' health left)`);
      ok(m.done && m.how === "handed", `${N}: Alfa's fight is closed on Beta's screen, with no result`);
      ok(Math.abs(G.curHealth(B) - Math.round(G.maxHealth(B) * 0.6)) <= 1, `${N}: Beta keeps the health she had in the fight`);
      ok(SHAREDFIGHT.handOver("p1", m) === null, `${N}: closing it twice does nothing`);
      // Beta's phone starts the fight again as the leader, with the rest of the party (Alfa is gone)
      TB.carry(carry);
      const ss2 = partyFight(B, mates.slice(1));
      const f2 = ss2.field?.foes;
      if (f2) ok(f2.every((x) => Math.abs(x.hp - Math.max(1, Math.round(x.max * carry.frac))) <= 1) && ss2.f.ehp === f2[ss2.field.cur ?? 0].hp, `${N}: the foes Beta's phone fights have the health they had left (${f2.map((x) => x.hp + "/" + x.max).join(" ")})`);
      else ok(Math.abs(ss2.f.ehp - Math.round(ss2.ehpMax * carry.frac)) <= 1, `${N}: the foe Beta's phone fights has the health it had left (${Math.round(ss2.f.ehp)}/${ss2.ehpMax})`);
      ok(ss2.carried && !TB.carrying, `${N}: the carried state is used once`);
      const ss3 = partyFight(B, mates.slice(1));
      ok(ss3.f.ehp >= (ss3.field ? ss3.field.foes[ss3.field.cur ?? 0].max : ss3.ehpMax) - 1, `${N}: the next fight starts at full health`);
      TB.carry({ ...carry, foe: "Bandit outlaw" }); const ss4 = partyFight(B, mates.slice(1));
      ok(!ss4.carried, `${N}: carried state for another foe is never used`);
      TB.carry(null);
      let r = ss2.begin(), g = 0;
      while (!ss2.done && g++ < 400) { r = r.turn === "me" ? ss2.act("end") : r.turn === "wait" ? (ss2.waiting && (ss2.waiting.skip = true), ss2.advance()) : ss2.advance(); }
      ok(ss2.done || g >= 400, `${N}: the picked-up fight plays on (${g} steps, ${ss2.done ? "over" : "still going"})`);
    }
  }

  console.log(fails ? `FAILED ${fails} of ${checks}` : `leaderdrop: all ok (${checks} checks)`);
  process.exit(fails ? 1 : 0);
})();
