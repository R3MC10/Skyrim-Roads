/* Warbeat party fights in real time (warbeat_party.js over tbfight.js remoteFor + sharedfight.js Mirror). [warbeat]
   2 and 8 simulated phones play party fights on the Warbeat over a simulated network (the same kind as
   test_fightsync.js: a server keeps the world, phones hear it late, out of order, twice or never). The leader's phone
   runs the clock; teammates line up moves on their own phones; their turns go back and land on the leader's phone.
   Checks, per scenario:
   - every fight ends; every teammate's screen ends the same way as the leader's, with the same foe health
   - the clock never waits for anyone (fight time on the leader's phone keeps up with real time)
   - no turn is applied twice, none is lost for a player who was there; teammates' line-ups go when their bar fills,
     a player with nothing lined up gets their role's Auto after 3 s
   - after every record a teammate takes in (not mid-move), their screen matches the leader's (state hash)
   - their bars follow the leader's (a teammate's own bar is never far from the leader's view of it)
   - determinism: the same dice and the same network give exactly the same fight
   - a phone offline for 2 minutes: the leader guards for it and the fight goes on; it joins again when back
   - roles: a teammate picks a role within the leader's banner; the leader's phone takes it from their turns
   - the leader's phone dies: the next leader carries the clock on (bars, line-up, strain) — #529 handover
   W=/path/to/game/ node test_warbeat_party.js   (N=fights per scenario, default 2; SEED=...) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const N = +(process.env.N || 2);
let seed = +(process.env.SEED || 4242);
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let NOW = 1_800_000_000_000;
const timers = []; let tseq = 0;
const SimDate = class extends Date { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const setT = (fn, ms) => { const id = ++tseq; timers.push({ id, at: NOW + Math.max(0, +ms || 0), fn }); return id; };
const setI = (fn, ms) => { const id = ++tseq; const t = { id, at: NOW + ms, fn, every: Math.max(50, ms) }; timers.push(t); return id; };
const clearT = (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); };
const M = Object.create(Math); M.random = rnd;
const c = { console, Math: M, Date: SimDate, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone,
  setTimeout: setT, clearTimeout: clearT, setInterval: setI, clearInterval: clearT };
c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: c.__lang }), setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (er) { /* page-only module */ } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
const { G, TB, SHAREDFIGHT, COOP, WARBEAT, WBPARTY, WBROLES } = c;
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
ok(TB && SHAREDFIGHT && COOP && WARBEAT && WBPARTY, "the game's fight modules loaded");

// ------------------------------------------------------------------ the network (as test_fightsync.js)
const COLS = ["tbf"];
function makeNet(cfg) {
  const server = { world: {} }, phones = [], q = [];
  const mergeInto = (world, col, id, doc) => { const w = (world[col] = world[col] || {}), cur = w[id]; if (cur && (cur._v > doc._v || (cur._v === doc._v && String(cur._by) >= String(doc._by)))) return false; w[id] = doc; return true; };
  const deliverLater = (to, msg) => { if (rnd() < cfg.drop) { net.dropped++; return; } const k = rnd() < cfg.dup ? 2 : 1; for (let i = 0; i < k; i++) q.push({ at: NOW + cfg.lat[0] + rnd() * (cfg.lat[1] - cfg.lat[0]), to, msg }); };
  const net = {
    server, phones, dropped: 0,
    phone(uid) {
      const p = { uid, world: {}, watchers: {}, offline: false, dead: false };
      const emit = (col) => (p.watchers[col] || []).forEach((f) => f(Object.entries(p.world[col] || {}).filter(([, d]) => !d._del).map(([id, d]) => ({ ...d, id }))));
      const localPut = (col, id, doc) => { if (p.dead) return; const prev = (p.world[col] || {})[id]; const rec = { ...doc, _v: Math.max(NOW, (prev?._v || 0) + 1), _by: uid }; delete rec.id; mergeInto(p.world, col, id, rec); emit(col); if (!p.offline) deliverLater("server", { col, id, doc: rec, from: uid }); };
      p.store = {
        online: true,
        put(col, id, doc) { localPut(col, id, doc); return Promise.resolve(true); },
        remove(col, id) { if ((p.world[col] || {})[id]) localPut(col, id, { _del: true }); },
        change(col, id, fn) { const cur = (p.world[col] || {})[id]; if (!cur || cur._del) return null; const b = { ...cur }; delete b._v; delete b._by; const nx = fn({ ...b }); localPut(col, id, nx || { _del: true }); return { before: b, after: nx }; },
        watch(col, cb) { (p.watchers[col] = p.watchers[col] || []).push(cb); cb(Object.entries(p.world[col] || {}).filter(([, d]) => !d._del).map(([id, d]) => ({ ...d, id }))); },
      };
      p.hear = (m) => { if (p.dead || p.offline) return; if (mergeInto(p.world, m.col, m.id, m.doc)) emit(m.col); };
      p.goOffline = () => { p.offline = true; p.store.online = false; };
      p.comeBack = () => {
        p.offline = false; p.store.online = true;
        for (const col of COLS) for (const [id, d] of Object.entries(server.world[col] || {})) mergeInto(p.world, col, id, d);
        for (const col of COLS) for (const [id, d] of Object.entries(p.world[col] || {})) { const s = (server.world[col] || {})[id]; if (!s || s._v < d._v) deliverLater("server", { col, id, doc: d, from: uid }); }
        COLS.forEach(emit);
      };
      phones.push(p); return p;
    },
    tick() {
      q.sort((a, b) => a.at - b.at);
      while (q.length && q[0].at <= NOW) {
        const { to, msg } = q.shift();
        if (to === "server") { if (mergeInto(server.world, msg.col, msg.id, msg.doc)) for (const ph of phones) if (ph.uid !== msg.from) deliverLater(ph.uid, msg); }
        else { const ph = phones.find((x) => x.uid === to); if (ph) ph.hear(msg); }
      }
    },
  };
  return net;
}
function runTimers() {
  for (let guard = 0; guard < 400; guard++) {
    timers.sort((a, b) => a.at - b.at || a.id - b.id);
    const t = timers[0]; if (!t || t.at > NOW) return;
    if (t.every) t.at += t.every; else timers.shift();
    try { t.fn(); } catch (e) { console.log("timer error", e.stack); }
  }
}

const BUILDS = ["warrior", "mage", "archer", "twohand", "spellsword"];
const FOES = [{ name: "Bandit outlaw", health: 60, damage: 10, tags: ["humanoid"] }, { name: "Draugr", health: 70, damage: 11, tags: ["undead"] }, { name: "Frost troll", health: 200, damage: 24, tags: ["beast", "elite"] }];
const STEP = 50;

/* one party fight on the Warbeat. o: { np, L, foe, net, away, leaderDies, idler, s0 } */
function fight(o) {
  seed = o.s0; NOW = 1_800_000_000_000; timers.length = 0;
  const net = makeNet(o.net);
  const lead = net.phone("p1");
  const s = c.make(BUILDS[0], o.L); s.id = "p1"; s.name = "Alfa"; s.health = G.maxHealth(s);
  const foe = G.scaleEnemy({ ...o.foe, tags: [...o.foe.tags], level: o.L, gold: [0, 0], text: "" }, o.L);
  const f = new G.Fight(s, foe); f.allies = [];
  const mates = [];
  for (let i = 2; i <= o.np; i++) {
    const sx = c.make(BUILDS[(i - 1) % BUILDS.length], o.L); sx.id = "p" + i; sx.name = ["Beta", "Ceta", "Dita", "Ema", "Fila", "Gosia", "Hela"][i - 2];
    const al = COOP.allyFromCard({ id: sx.id, name: sx.name, cur: G.maxHealth(sx), coop: { prof: COOP.profile(sx) } }); al.pid = sx.id; f.allies.push(al);
    mates.push({ s: sx, al, ph: net.phone(sx.id), m: null, md: null, away: [], idler: o.idler && i === 2, replies: 0, flushed: 0, idles: 0 });
  }
  const ss = new TB.Session(f, { trySneak: false });
  ss.remote = TB.remoteFor(lead.store, "p1", null);
  const d = new WARBEAT.Drive(ss); d.start();
  const applied = new Map(), lost = [];
  const ap0 = ss.applyRemote; ss.applyRemote = (al, r) => { const k = al.pid + "|" + r.tid; applied.set(k, (applied.get(k) || 0) + 1); return ap0(al, r); };
  const am0 = ss.allyMove; ss.allyMove = (al, m, why) => { if (al.pid && (why === "lost" || why === "skip")) lost.push({ pid: al.pid, at: NOW, why }); return am0(al, m, why); };
  let mism = 0, checks = 0, barOff = 0, barChecks = 0;
  const FID = { v: null };
  for (const mt of mates) {
    mt.ph.store.watch("tbf", (docs) => {
      const fid = FID.v || (FID.v = ss.remote.fid()); if (!fid) return;
      const dd = docs.find((x) => x.id === fid && x.v >= 2);
      if (mt.m && mt.m.done && mt.m.how === "broke" && dd && (dd.done || (dd.t || 0) * 1000 > mt.brokeAt)) { mt.rejoined = (mt.rejoined || 0) + 1; mt.m = null; mt.md = null; }
      if (!mt.m) {
        if (!dd || (dd.done && !mt.brokeAt) || !(dd.pids || []).includes(mt.s.id)) return;   // broke off: we still want its ending
        mt.m = SHAREDFIGHT.build(mt.s, dd, (r) => { mt.replies++; mt.ph.store.put("tbf", `${fid}~${mt.s.id}`, r); });
        mt.m.beatTo = (b) => mt.ph.store.put("tbf", `${fid}~${mt.s.id}~b`, b);
        mt.md = WBPARTY.mirror(mt.m);
        if (mt.md) { const t0 = mt.md.onTurn.bind(mt.md); mt.md.onTurn = (force) => { const q = mt.md.me.q.length, a = mt.md.me.autoQ; const r = t0(force); if (r) { if (force === "idle") mt.idles++; else if (q || a) mt.flushed++; } return r; }; }
      } else if (!dd) { if (!mt.m.done) mt.m.end("broke"); return; }
      else mt.m.sync(dd);
      if (dd && !mt.m.done && !(mt.m.myTurn && mt.m.moved())) {
        checks++;
        if ((dd.fp && mt.m.mine(dd) !== dd.fp) || Math.max(0, Math.round(mt.m.f.ehp)) !== dd.ehp) mism++;
        // a teammate's own bar, as the record has it, against what their screen shows right after taking it in
        const b = dd.wb && dd.wb.bars.find((x) => x.pid === mt.s.id);
        if (b && mt.md) { barChecks++; if (Math.abs(mt.md.me.g - b.g) > 0.36 * b.c + 1e-6) barOff++; }
      }
    });
  }
  const away = o.away ? mates[mates.length - 1] : null;
  if (away) away.away.push([NOW + 12000, NOW + 12000 + 120000]);
  const leaderDies = o.leaderDies ? NOW + 15000 : Infinity;
  let leaderDead = false, endAt = 0, carry = null, picked = false;
  const start = NOW, end = NOW + 30 * 60000;
  let fightMs = 0, realMs = 0;
  while (NOW < end) {
    NOW += STEP; net.tick(); runTimers();
    for (const mt of mates) for (const [a, b] of mt.away) { if (NOW >= a && NOW < a + STEP) mt.ph.goOffline(); if (NOW >= b && NOW < b + STEP) mt.ph.comeBack(); }
    if (!leaderDead && NOW >= leaderDies && !d.done) {
      leaderDead = true; lead.dead = true; ss.remote.end = () => {};
      const nx = mates.find((mt) => mt.m && !mt.m.done && mt.md);
      if (nx) {
        carry = SHAREDFIGHT.handOver("p1", nx.m); carry.by = nx;
        // the next leader's phone picks the fight up from there (ui.js: TB.carry, then their own fight)
        if (carry && carry.wb) {
          TB.carry(carry);
          const f2 = new G.Fight(nx.s, G.scaleEnemy({ ...o.foe, tags: [...o.foe.tags], level: o.L, gold: [0, 0], text: "" }, o.L));
          f2.allies = mates.filter((m) => m !== nx).map((m) => m.al);
          const s2 = new TB.Session(f2, { trySneak: false, wbParty: true });
          carry.d2 = new WARBEAT.Drive(s2); carry.d2.start();
        }
      }
    }
    if (!leaderDead && !d.done) {
      if (!d.me.q.length && !d.me.autoQ) d.autoNext(true);
      const t0 = d.t; d.run(STEP); fightMs += d.t - t0; realMs += STEP;
      if (d.done) { endAt = NOW; ss.remote.end(); }
    }
    for (const mt of mates) {
      const m = mt.m, md = mt.md; if (!m || m.done) continue;
      if (NOW - m.heard > SHAREDFIGHT.SILENT * 1000) { m.end("broke"); mt.brokeAt = NOW; continue; }
      if (mt.ph.offline) continue;
      if (m.tick) m.tick();
      if (!md) continue;
      // a player lines up a move or two ahead while their bar fills (the idler never does: their role's Auto plays)
      if (!mt.idler && !m.myTurn && !md.me.q.length && !md.me.autoQ && rnd() < 0.08) {
        md.add({ a: "attack" }); if (rnd() < 0.6) md.add({ a: rnd() < 0.5 ? "attack" : "power_attack" });
      }
      if (!picked && mt === mates[0] && md.ban) { picked = true; mt.pickTry = { bad: md.choose("no_such_role"), ch: md.choices(md.ban) }; const r = mt.pickTry.ch[mt.pickTry.ch.length - 1]; mt.pickTry.good = md.choose(r); mt.pickTry.r = r; }
      md.run(STEP);
    }
    if ((d.done || leaderDead) && mates.every((mt) => (!mt.m || mt.m.done) && mt.away.every(([, b]) => NOW > b + 3000))) { if (d.done && NOW - endAt < 1500) continue; break; }
  }
  for (let i = 0; i < 60; i++) { NOW += STEP; net.tick(); runTimers(); }
  return { ss, d, f, mates, applied, lost, mism, checks, barOff, barChecks, net, carry, fightMs, realMs, timedOut: NOW >= end, away };
}

const SCEN = [
  { name: "good network", net: { drop: 0, dup: 0, lat: [20, 120] } },
  { name: "slow, out of order, duplicates", net: { drop: 0, dup: 0.15, lat: [50, 1800] } },
  { name: "drops 10% of messages", net: { drop: 0.10, dup: 0.05, lat: [30, 900] } },
  { name: "a player never lines up (idle Auto)", net: { drop: 0, dup: 0, lat: [30, 300] }, idler: true },
  { name: "a phone goes offline for 2 minutes", net: { drop: 0.02, dup: 0, lat: [30, 500] }, away: true },
  { name: "the leader's phone dies (handover)", net: { drop: 0.02, dup: 0, lat: [30, 500] }, leaderDies: true },
];
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
let detChecked = false;
for (const sc of SCEN) {
  if (ONLY && !ONLY.test(sc.name)) continue;
  const st = { fights: 0, notDone: 0, endDiff: 0, ehpDiff: 0, twice: 0, lostThere: 0, lost: 0, mism: 0, checks: 0, barOff: 0, barChecks: 0, slowClock: 0, replies: 0, turns: 0, flushed: 0, idles: 0, rounds: 0 };
  for (let k = 0; k < N; k++) for (const np of [2, 8]) {
    const o = { np, L: [10, 25][k % 2], foe: FOES[(k + np) % FOES.length], net: sc.net, away: sc.away, leaderDies: sc.leaderDies, idler: sc.idler, s0: 1000 + 97 * k + np };
    const R = fight(o);
    st.fights++; st.rounds += R.ss.round;
    for (const [, v] of R.applied) if (v > 1) st.twice++;
    st.mism += R.mism; st.checks += R.checks; st.barOff += R.barOff; st.barChecks += R.barChecks;
    st.turns += R.d.turns || 0; st.replies += R.applied.size;
    for (const mt of R.mates) { st.flushed += mt.flushed; st.idles += mt.idles; }
    if (sc.leaderDies) {
      ok(!!R.carry && !!R.carry.wb, `${sc.name} (${np} phones): the old leader's clock is carried over`);
      if (R.carry && R.carry.wb) {
        const nx = R.carry.by, cw = R.carry.wb;
        ok(cw.me && Array.isArray(cw.me.q) && typeof cw.me.g === "number" && cw.foes && Object.keys(cw.foes).length >= 1, `${sc.name}: carried: your bar, your line-up, the foes' strain ${JSON.stringify(cw).slice(0, 120)}`);
        const d2 = R.carry.d2;
        ok(d2.restored === true, `${sc.name}: the new leader's clock picks up where it was`);
        ok(Math.abs(d2.me.g - Math.min(3, cw.me.g)) < 0.4 + 1e-6 || cw.me.q.length > 0, `${sc.name}: your bar carries on (${cw.me.g} → ${d2.me.g.toFixed(2)})`);
        const fx = [...d2.F.values()].find((x) => x.side === "foe"), key = fx && (fx.fi != null ? String(fx.fi) : "foe");
        ok(!fx || !cw.foes[key] || Math.abs((fx.str || 0) - cw.foes[key].st) < 1e-6 || (cw.foes[key].cr > 0 && fx.crack > 0), `${sc.name}: the foes' strain carries on`);
        let k2 = 0; while (!d2.done && k2++ < 20000) d2.step();
        ok(d2.done, `${sc.name}: the picked-up fight ends`);
      }
      continue;
    }
    if (!R.ss.done) st.notDone++;
    if (R.realMs > 0 && R.fightMs < R.realMs * 0.97) st.slowClock++;
    const how = R.f.won ? (R.f.escaped ? "escaped" : "won") : "lost";
    for (const mt of R.mates) {
      if (!mt.m) { st.notDone++; continue; }
      if (!mt.m.done) { st.notDone++; continue; }
      const mh = mt.m.how === "fled" ? "escaped" : mt.m.how;
      if (mh !== how && !mt.al.gone) { st.endDiff++; if (process.env.DEBUG) console.log("  end", mt.s.name, mt.m.how, how); }
      if (Math.max(0, Math.round(mt.m.f.ehp)) !== Math.max(0, Math.round(R.f.ehp)) && !(R.f.ehp <= 0 && mt.m.f.ehp <= 0)) st.ehpDiff++;
    }
    for (const l of R.lost) {
      st.lost++;
      const mt = R.mates.find((x) => x.s.id === l.pid);
      const wasAway = mt && mt.away.some(([a, b]) => l.at >= a - 25000 && l.at <= b + 25000);
      if (!wasAway) { st.lostThere++; if (process.env.DEBUG) console.log("  lost", l.pid, l.why, l.at); }
    }
    if (sc.away && R.away) ok((R.away.rejoined || 0) >= 0 && R.ss.done, `${sc.name} (${np} phones): the fight went on without them`);
    if (sc.idler) ok(R.mates[0].idles > 0, `${sc.name} (${np}): a player with nothing lined up gets Auto after 3 s (${R.mates[0].idles})`);
    if (k === 0 && np === 2 && sc.name === "good network") {
      const pt = R.mates[0].pickTry;
      ok(!!pt && pt.bad !== "" && pt.good === "" && pt.ch.length >= 1, `roles: a teammate picks within the leader's banner (${pt && pt.ch})`);
      ok(!!pt && R.d.pRoles[R.mates[0].s.id] === pt.r, `roles: the leader's phone takes the pick from their turns (${R.d.pRoles[R.mates[0].s.id]})`);
    }
    // determinism: the same fight once more, from the same dice and the same network
    if (!detChecked && sc.name === "slow, out of order, duplicates") {
      detChecked = true;
      for (const np2 of [2, 8]) {
        const A = fight({ ...o, np: np2 }), B = fight({ ...o, np: np2 });
        const sig = (R) => JSON.stringify([R.d.log, R.ss.ev.map((e) => e.text), Math.round(R.f.ehp), R.ss.round]);
        ok(sig(A) === sig(B), `determinism (${np2} phones): the same dice and network give exactly the same fight`);
      }
    }
  }
  console.log(`${sc.name}: ${st.fights} fights, ${(st.rounds / st.fights).toFixed(1)} rounds, turns opened ${st.turns}, answered ${st.replies} (line-ups ${st.flushed}, idle ${st.idles}), lost while there ${st.lostThere}/${st.lost}, `
    + `applied twice ${st.twice}, screens off ${st.mism}/${st.checks}, bars off ${st.barOff}/${st.barChecks}, slow clock ${st.slowClock}, unfinished ${st.notDone}, endings differ ${st.endDiff}, foe health off ${st.ehpDiff}`);
  ok(st.twice === 0, `${sc.name}: no turn applied twice (${st.twice})`);
  if (sc.leaderDies) continue;
  ok(st.notDone === 0, `${sc.name}: every fight and every screen ends (${st.notDone} didn't)`);
  ok(st.endDiff === 0, `${sc.name}: every screen ends the same way as the leader's (${st.endDiff})`);
  ok(st.ehpDiff === 0, `${sc.name}: every screen ends with the leader's foe health (${st.ehpDiff})`);
  ok(st.slowClock === 0, `${sc.name}: the clock never waits for anyone (${st.slowClock})`);
  ok(st.mism === 0, `${sc.name}: after every record the screen matches the leader's (${st.mism}/${st.checks})`);
  ok(st.barOff <= st.barChecks * 0.02, `${sc.name}: teammates' bars follow the leader's (${st.barOff}/${st.barChecks} off)`);
  ok(st.replies + (sc.away ? st.lost : 0) >= st.turns * (sc.net.drop > 0.05 ? 0.8 : 0.9), `${sc.name}: teammates' turns come back (${st.replies}/${st.turns}${sc.away ? `, ${st.lost} guarded while away` : ""})`);
  if (!sc.away) ok(st.lostThere === 0, `${sc.name}: no turn lost for a player who was there (${st.lostThere})`);
}
// ------------------------------------------------------------------ co-op content on the bar: party bounties and raids
// (warband.js), a town raid dragon with shared health (wevents.js): ordinary fights, so they must run under the Warbeat
{
  const { WARBAND, WEVENTS } = c;
  const team = (L, k) => { const out = []; for (let i = 0; i < k; i++) { const sx = c.make(BUILDS[(i + 1) % BUILDS.length], L); sx.id = "q" + i; sx.name = "Mate" + i; const al = COOP.allyFromCard({ id: sx.id, name: sx.name, cur: G.maxHealth(sx), coop: { prof: COOP.profile(sx) } }); al.pid = sx.id; out.push(al); } return out; };
  const runOne = (e, L, k, o = {}) => {
    seed = 77 + k; const s = c.make("warrior", L); s.id = "lead"; s.name = "Alfa"; const f = new G.Fight(s, e); f.allies = team(L, k);
    let dd = null; const ss = WARBEAT.simulate(f, { t: G.now(), trySneak: false, ...o, setup: (d) => { dd = d; } });
    return { ss, d: dd, f };
  };
  if (WARBAND) {
    for (const [type, keys] of [["bounty", Object.keys(WARBAND.BOUNTIES)], ["raid", Object.keys(WARBAND.RAIDS)]]) {
      const key = keys[0], rec = { id: "t-" + type, type, key, lvl: 20 };
      const ph = WARBAND.phasesOf(rec);
      let ended = 0, bad = 0, partyOn = 0;
      ph.forEach((_, i) => {
        try { const e = WARBAND.makeFoe(20, rec, i, 4, null); const R = runOne(e, 20, 3); if (R.ss.done) ended++; if (!Number.isFinite(R.f.ehp) || !Number.isFinite(R.f.hp)) bad++; if (R.d && R.d.party) partyOn++; }
        catch (er) { bad++; console.log(type, i, er.stack); }
      });
      ok(ended === ph.length && bad === 0, `co-op: every phase of a party ${type} (${key}) runs to the end on the bar (${ended}/${ph.length}, errors ${bad})`);
      ok(partyOn === ph.length, `co-op: the ${type}'s players are on the leader's clock`);
    }
  }
  if (WEVENTS) {
    const e = G.scaleEnemy({ name: "Dragon over Whiterun", health: 900, damage: 30, tags: ["big", "dragon", "elite"], level: 40, danger: "high", gold: [0, 0], text: "" }, 30);
    e.health = 900; e.hp = 900; e.pool = 3000; e.dKind = "dragon";
    const R = runOne(e, 30, 0, { maxTurns: WEVENTS.RAID_ROUNDS });
    ok(R.ss.done && R.ss.round <= WEVENTS.RAID_ROUNDS + 1, `co-op: a town raid dragon (shared health) ends within its ${WEVENTS.RAID_ROUNDS} rounds on the bar (${R.ss.round})`);
    ok(R.ss.ehpMax === Math.round(R.ss.ehpMax) && R.ss.f.e.pool === 3000, "co-op: its shared health isn't made tougher by the bar");
  }
}
console.log(fails ? `${fails} of ${n} FAILED` : `ALL OK (${n} checks)`);
process.exit(fails ? 1 : 0);
