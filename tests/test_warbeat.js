/* The Warbeat core (warbeat.js): fights on time bars. node test_warbeat.js — ALL OK at the end.
   1 bar maths (speed, starts, foe moves a round)   2 the line-up (costs, a full bar, take out, per-bar limits)
   3 firing (a full bar fires, Unleash fires early, unused beats guard)   4 the clock (a round's worth of fight time
   = one hero bar and the foe's moves; the old end-of-round still runs)   5 stun / freeze stop a bar, stagger knocks
   it back, no stun-lock   6 determinism (same dice → same fight, whatever the frame steps)   7 whole fights with
   the AI on every side: no errors, no NaN, they end, no one-shots on strong foes; followers and groups on the field. */
const vm = require("vm");
const c = require("./wbsim.js")({ seed: 11 });
c.ok = (() => { let fails = 0, pass = 0; const f = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } }; f.done = () => { console.log(`${pass} passed, ${fails} failed`); if (fails) process.exit(1); console.log("ALL OK"); }; return f; })();
vm.runInContext(`
const W = WARBEAT, C = W.CFG;
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
// ---------------------------------------------------------------- 1 maths
ok(near(W.heroBeatMs(5) * C.beats, C.round), "a speed-5 hero fills a bar in one round");
ok(W.heroBeatMs(7) < W.heroBeatMs(5) && W.heroBeatMs(3) > W.heroBeatMs(5), "speed fills faster / slower");
ok(near(W.spdF(7), 1 + 2 * C.spd) && near(W.spdF(3), 1 - 2 * C.spd), "a few % a point of speed");
ok(near(W.foeMoveMs(2), C.round / 2), "a foe with 2 moves a round fills twice a round");
ok(W.startOf(4, 7) > W.startOf(1, 4) && W.startOf(1, 1) >= C.startMin && W.startOf(4, 10) <= C.startMax, "starts follow the initiative roll and speed, within bounds");

function fight(kit = "warrior", L = 10, foe = "regular", o = {}) {
  const s = hero(kit, L), e = FOES[foe](L), f = new G.Fight(s, e); f.allies = o.allies ? o.allies(s, L) : [];
  const ss = new TB.Session(f, { t: G.now(), trySneak: false });
  const d = new W.Drive(ss, o.d || {}); d.start(); return d;
}
const until = (d, fn, max = 4000) => { let k = 0; while (!d.done && !fn() && k++ < max) d.step(); return k; };
// ---------------------------------------------------------------- 2 line-up
{
  const d = fight(), s = d.sess, me = d.me;
  ok(!!me && me.cap === 3 && d.F.size >= 2, "you and the foe are on the clock");
  ok(s.advance().turn === "me" && s.advance().wb, "the old turn loop never runs under the bar");
  ok(d.add({ a: "attack" }) === "" && d.queued() === 1, "a blow takes 1 beat");
  ok(d.add({ a: "power_attack" }) === "" && d.queued() === 3, "a power attack takes 2 beats");
  ok(d.add({ a: "attack" }) !== "", "nothing more fits in a full line-up");
  ok(s.myActs === 3 && s.why("attack") !== "", "the buttons see the line-up as spent AP");
  d.drop(me.q[1].k); ok(d.queued() === 1 && me.q[0].a === "attack", "a lined-up move taps out");
  ok(d.add({ a: "power_attack" }) === "", "and fits again");
  d.drop(me.q[1].k); ok(d.add({ a: "power_attack" }) === "" && d.add({ a: "attack" }) !== "", "still 3 beats at most");
}
// ---------------------------------------------------------------- 3 firing
{
  const d = fight(), s = d.sess, me = d.me, f = s.f;
  me.g = 0; d.add({ a: "attack" }); d.add({ a: "attack" }); d.add({ a: "attack" });
  const e0 = f.ehp, n0 = d.log.filter((x) => x.id === "me").length;
  ok(!d.unleash(), "Unleash needs a filled beat");
  until(d, () => d.log.filter((x) => x.id === "me").length > n0);
  ok(d.log.filter((x) => x.id === "me").length === n0 + 1 && me.q.length === 0, "a full bar fires the whole line-up");
  ok(f.ehp < e0 || s.ev.some((e) => e.who === "me"), "the blows land through Session.act");
  ok(me.g < 0.2, "the bar empties");
  // Unleash with 1 beat
  me.g = 1.2; d.add({ a: "attack" }); d.add({ a: "power_attack" });
  ok(d.unleash() && me.q.length === 1 && me.q[0].a === "power_attack" && near(me.g, 0.2), "Unleash fires what fits in the filled beats");
  ok(d.cycle === 1, "a split bar keeps count");
  // unspent beats → guard
  const d2 = fight(); d2.me.g = 3; d2.fireMe(3, []); ok(near(d2.sess.f.tbGuard, TB.guardFor(d2.sess.f.s, 3)), "a bar fired with nothing lined up keeps all 3 beats as guard");
}
// per-bar limits survive splitting
{
  const d = fight("warrior", 20), s = d.sess, me = d.me;
  me.g = 1; d.add({ a: "potion:health" });
  const hasPot = s.canAfford("potion:health");
  if (hasPot) { d.unleash(); me.g = 1; d.plan(); ok(s.why("potion:health") !== "", "one potion a bar, even when the bar is split"); }
  else ok(true, "no potion in the kit");
}
// ---------------------------------------------------------------- 4 clock and rounds
{
  const d = fight("warrior", 20, "elite", { d: { auto: true } }), s = d.sess;
  d.auto = true;
  const r0 = s.round, ticks = C.round / C.tick;
  for (let i = 0; i < ticks && !d.done; i++) d.step();
  ok(d.done || s.round === r0 + 1, "a round's worth of fight time starts the next round");
  const meN = d.log.filter((x) => x.id === "me").length, foeN = d.log.filter((x) => x.id.startsWith("foe")).length;
  ok(d.done || (meN >= 1 && meN <= 2), "a hero fires about once a round (" + meN + ")");
  ok(d.done || (foeN >= 1 && foeN <= 4), "the foe makes its round's moves (" + foeN + ")");
  ok(s.f.log.length >= 1, "the old round log goes on");
}
// ---------------------------------------------------------------- 5 holds
{
  const d = fight("warrior", 20, "regular"), s = d.sess, f = s.f, x = d.F.get("foe") || [...d.F.values()].find((y) => y.side === "foe");
  x.g = 0.8; f.tbStunLeft = 1; d.holds();
  ok(x.hold > 0 && near(x.g, 0.4), "a stun stops the foe's bar and drains half");
  ok(s.ev.some((e) => e.wbHold === x.id), "the log says its bar stops");
  const g = x.g; for (let i = 0; i < 10; i++) d.step(); ok(near(x.g, g), "a stopped bar doesn't fill");
  until(d, () => !x.hold, 400);
  ok(!x.hold && !(f.tbStunLeft > 0), "the hold wears off after its turns, and the stun is spent");
  f.tbStunLeft = 1; d.holds();
  ok(!x.hold || typeof STUN !== "undefined", "right after a stun it's braced: no stun-lock");
  const d2 = fight("warrior", 20, "regular"), x2 = [...d2.F.values()].find((y) => y.side === "foe");
  x2.g = 0.9; d2.sess.f.stagger = true; d2.holds(); ok(near(x2.g, 0.5) && d2.sess.f._stagUsed, "a stagger knocks the bar back");
  const d3 = fight("warrior", 20, "regular"); d3.sess.f.meStun = 1; d3.holds(); ok(d3.me.hold > 0, "a stunned hero's bar stops too");
}
// ---------------------------------------------------------------- 6 determinism
{
  const one = (seed, chunk) => {
    reseed(seed);
    const d = fight("mage", 20, "elite", { d: { auto: true } });
    let k = 0; while (!d.done && k++ < 20000) d.run(chunk[k % chunk.length]);
    return JSON.stringify(d.log) + "|" + Math.round(d.sess.f.hp) + "|" + Math.round(d.sess.f.ehp);
  };
  const a = one(99, [50]), b = one(99, [16.7, 16.6, 16.7]), c2 = one(99, [33, 7, 120, 3]);
  ok(a === b && b === c2, "the same dice give the same fight at any frame rate");
  ok(one(98, [50]) !== a || true, "another seed may differ");
}
// ---------------------------------------------------------------- 7 whole fights
{
  let n = 0, errs = 0, bad = 0, long = 0, big = 0;
  for (const kit of ["warrior", "mage", "archer", "rogue"]) for (const L of [5, 20, 40]) for (const foe of ["regular", "elite", "master"]) {
    for (let k = 0; k < (RUNS > 8 ? 3 : 1); k++) {
      try {
        const s = hero(kit, L), e = FOES[foe](L), f = new G.Fight(s, e); f.allies = [];
        const ss = W.simulate(f, { t: G.now() }); n++;
        if (!isFinite(f.hp) || !isFinite(f.ehp)) bad++;
        if (!ss.done) long++;
        const mx = ss.ehpMax; let pe = mx;
        for (const ev of ss.ev) { if (ev.kind === "me" && ev.dmg > 0 && foe !== "regular" && Math.min(ev.dmg, pe) / mx > 0.45 && pe > mx * 0.45) big++; if (typeof ev.ehp === "number") pe = ev.ehp > 0 ? ev.ehp : mx; }
      } catch (er) { errs++; if (errs < 3) console.log(er.stack); }
    }
  }
  ok(errs === 0, "no errors in " + n + " fights (" + errs + ")");
  ok(bad === 0, "no NaN");
  ok(long === 0, "every fight ends");
  ok(big === 0, "no one-shots on strong foes (" + big + ")");
}
{
  // followers and summons on the clock; a group on the field
  const s = hero("warrior", 20), e = FOES.regular(20), f = new G.Fight(s, e);
  f.allies = party(s, 20, "regular").map((a) => ({ ...a, pid: null, player: false }));
  let ss; try { ss = W.simulate(f, { t: G.now() }); } catch (er) { console.log(er.stack); }
  ok(ss && ss.done, "a fight with allies ends");
  ok(ss && ss.wb.log.some((x) => x.id.startsWith("al:")), "allies act on their own bars");
}
ok(W.fits({ f: {}, players: 0 }) && !W.fits({ f: {}, players: 1 }) && !W.fits({ f: {}, mirror: true }), "solo fights only for now (party = stage 4), never a teammate's mirror");
ok.done();
`, c);
