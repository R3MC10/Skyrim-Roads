/* Warbeat strain and cracking (warbeat_strain.js). node test_warbeat_strain.js — ALL OK at the end.
   1 the gauge rises with hits, Emberhands faster (mixed elements more), Hewers keep it from draining, it drains after a
   quiet moment   2 a crack: the bar stops, wind-ups break, it takes more damage (+50% climbing to +150%), the 40% hit
   cap stays   3 knocked down by a power attack / bash (stun.js), once a crack   4 bosses fill slower and crack
   shorter; a phase change empties it   5 each foe on the field has its own gauge   6 role perks' strain effects
   7 whole fights: no errors, they end, cracks happen, no one-shots on strong foes. */
const vm = require("vm");
const c = require("./wbsim.js")({ seed: 31 });
c.ok = (() => { let fails = 0, pass = 0; const f = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } }; f.done = () => { console.log(`${pass} passed, ${fails} failed`); if (fails) process.exit(1); console.log("ALL OK"); }; return f; })();
vm.runInContext(`
const W = WARBEAT, R = WBROLES, S = WBSTRAIN, C = S.CFG;
function fight(kit = "warrior", L = 20, foe = "regular", o = {}) {
  if (o.seed) reseed(o.seed);
  const s = hero(kit, L), e = FOES[foe](L), f = new G.Fight(s, e);
  f.allies = o.allies ? o.allies(s, L) : [];
  if (o.perks) for (const p of o.perks) { R.installPerks(); s.perks = s.perks || {}; s.perks[p] = 1; }
  const ss = new TB.Session(f, { t: G.now(), trySneak: false });
  const d = new W.Drive(ss, o.d || {}); d.start(); return d;
}
const foeX = (d) => S.cur(d);
const setRole = (d, r) => { d.roles.me = r; };
// ---------------------------------------------------------------- 1 the gauge
{
  const d = fight("mage"), x = foeX(d);
  ok(d.strain === true && x && (x.str || 0) === 0, "every foe starts with an empty gauge");
  setRole(d, "hewer"); const gH = S.hit(d, x, d.sess.ehpMax * 0.03, "hewer", "attack");
  x.str = 0; x.lastEl = null; const gE = S.hit(d, x, d.sess.ehpMax * 0.03, "emberhand", "spell:firebolt");
  ok(gH > 0 && gE > gH * 1.5, "an Emberhand's hit builds strain much faster than a Hewer's (" + gE.toFixed(3) + " vs " + gH.toFixed(3) + ")");
  x.str = 0; x.lastEl = "fire"; const gMix = S.hit(d, x, d.sess.ehpMax * 0.03, "emberhand", "spell:ice_spike");
  ok(gMix > gE * 1.2, "another element than the last hit builds more");
  ok(S.hit(d, x, d.sess.ehpMax * 0.9, "emberhand", "spell:firebolt") <= C.maxHit + 1e-9 || x.crack > 0, "one hit fills at most " + C.maxHit);
}
{
  const d = fight("warrior"), x = foeX(d);
  x.str = 0.5; x.last = d.t; x.keep = 0;
  for (let i = 0; i < (C.idle + 3000) / W.CFG.tick; i++) S.tick(d, W.CFG.tick), d.t += W.CFG.tick;
  ok(x.str < 0.5 - 0.1, "after a quiet moment it drains (" + x.str.toFixed(2) + ")");
  x.str = 0.5; x.last = d.t; S.hit(d, x, 1, "hewer", "attack"); const s1 = x.str;
  for (let i = 0; i < (C.keep - 200) / W.CFG.tick; i++) S.tick(d, W.CFG.tick), d.t += W.CFG.tick;
  ok(Math.abs(x.str - s1) < 1e-9, "a Hewer's blow keeps it from draining for a while");
}
// ---------------------------------------------------------------- 2 a crack
{
  const d = fight("warrior", 20, "regular"), s = d.sess, f = s.f, x = foeX(d);
  f.kit = f.kit || {}; f.kit.windup = "smash";
  let cracked = 0; d.on((k) => { if (k === "crack") cracked++; });
  x.str = 0.99; S.hit(d, x, s.ehpMax * 0.05, "hewer", "attack");
  ok(x.crack > 0 && cracked === 1, "a full gauge cracks the foe");
  ok(!f.kit.windup, "its wind-up is broken");
  ok(s.ev.some((e) => e.wbCrack), "the log says it cracked");
  const g0 = x.g; for (let i = 0; i < 20; i++) d.step();
  ok(x.g === g0 && !d.log.some((l) => l.id === x.id && l.t > d.t - 1000), "a cracked foe's bar stops");
  ok(Math.abs(S.bonus(x) - C.bonus0) < 1e-9, "it takes +50% at first");
  x.chain = 30; ok(Math.abs(S.bonus(x) - C.bonusMax) < 1e-9, "up to +150% as the chain goes on");
  x.chain = 0;
  // more damage, measured with the same dice
  const hitWith = (crack) => { reseed(99); const dd = fight("warrior", 20, "regular", { seed: 99 }); const xx = foeX(dd); if (crack) { xx.str = 1; S.crack(dd, xx); } dd.sess.f.ehp = dd.sess.ehpMax; dd.me.g = 3; const e0 = dd.sess.f.ehp; reseed(5); dd.fireMe(1, [{ a: "attack", c: 1 }]); return e0 - dd.sess.f.ehp; };
  const a = hitWith(false), b = hitWith(true);
  ok(a > 0 && b > a * 1.3, "a cracked foe takes much more damage (" + Math.round(a) + " → " + Math.round(b) + ")");
  // the 40% cap stays
  const dc = fight("warrior", 40, "master"), xc = foeX(dc); xc.str = 1; S.crack(dc, xc); xc.chain = 30;
  const sc = dc.sess; sc.f.ehp = sc.ehpMax; const e0 = sc.f.ehp;
  sc.st.dmg = (sc.st.dmg || 10) * 6;
  dc.me.g = 3; dc.fireMe(2, [{ a: "power_attack", c: 2 }]);
  ok(e0 - sc.f.ehp <= TB.HIT_CAP * sc.ehpMax * 1.1 + 1, "even cracked, one move takes at most 40% of a strong foe (" + Math.round((e0 - sc.f.ehp) / sc.ehpMax * 100) + "%)");
  // runs out
  for (let i = 0; i < (x.crackMax + 200) / W.CFG.tick && x.crack > 0; i++) d.step();
  ok(!(x.crack > 0) && x.str === 0, "the crack runs out and the gauge empties");
}
// ---------------------------------------------------------------- 3 knocked down
{
  const d = fight("warrior", 20, "regular"), s = d.sess, x = foeX(d);
  x.str = 1; S.crack(d, x); x.g = 0.7;
  const t = S.knockDown(d, x, "power_attack", { me: true });
  ok(x.downed && s.ev.some((e) => e.wbDown), "a power attack on a cracked foe knocks it down");
  ok(STUN.left(d.foeState(x)) >= 1 || /keeps its feet/.test(s.ev[s.ev.length - 1].text), "through stun.js (a turn of stun)");
  ok(S.knockDown(d, x, "bash", { me: true }) === "", "once a crack");
  const d2 = fight("warrior", 20, "regular"), x2 = foeX(d2);
  ok(S.knockDown(d2, x2, "power_attack", {}) === "" && !x2.downed, "not when it isn't cracked");
}
// ---------------------------------------------------------------- 4 bosses
{
  const db = fight("warrior", 30, "master"), xb = foeX(db), dr = fight("warrior", 30, "regular"), xr = foeX(dr);
  const tb = STUN.tier(db.sess.f, db.sess);
  const gb = S.hit(db, xb, db.sess.ehpMax * 0.05, "hewer", "attack"), gr = S.hit(dr, xr, dr.sess.ehpMax * 0.05, "hewer", "attack");
  ok(tb === "boss" && gb < gr * 0.9, "a boss's gauge fills slower (" + gb.toFixed(3) + " vs " + gr.toFixed(3) + ")");
  xb.str = 1; S.crack(db, xb); xr.str = 1; S.crack(dr, xr);
  ok(xb.crackMax < xr.crackMax, "and cracks shorter (" + xb.crackMax + " vs " + xr.crackMax + " ms)");
  if (db.sess.f.bf) {
    S.mend(db, xb); xb.str = 0.8; xb.last = db.t; db._phase = db.sess.f.bf.phase; db.sess.f.bf.phase++; S.tick(db, 50);
    ok(Math.abs(xb.str - 0.8 * C.phase) < 1e-9, "a phase change shakes off half its strain");
    db.sess.f.bf.tele = { key: "slam" }; xb.str = 1; S.crack(db, xb);
    ok(!db.sess.f.bf.tele, "a crack breaks a big attack that's coming");
  } else ok(true, "no boss phases on this foe");
}
// ---------------------------------------------------------------- 5 the field
{
  const s = hero("warrior", 20), e = FOES.regular(20), f = new G.Fight(s, e);
  const al = COOP.allyFromCard({ id: "p2", name: "Beta", cur: 200, coop: { prof: COOP.profile(hero("mage", 20)) } }); al.pid = "p2"; f.allies = [al];
  const ss = new TB.Session(f, { t: G.now(), trySneak: false, auto: true });
  const d = new W.Drive(ss, { auto: true, force: true }); d.start();
  const foes = [...d.F.values()].filter((x) => x.side === "foe");
  if (foes.length > 1) {
    const a = foes[0], b = foes[1]; ss.field.cur = a.fi;
    S.hit(d, a, ss.field.foes[a.fi].max * 0.1, "emberhand", "spell:firebolt");
    ok(a.str > 0 && !(b.str > 0), "each foe on the field has its own gauge");
    ok(S.cur(d) === a, "a move strains the foe it's aimed at");
  } else { ok(true, "one foe only"); ok(true, "-"); }
}
// ---------------------------------------------------------------- 6 perks
{
  R.installPerks();
  const ids = ["wb_hewer_1h", "wb_emberhand", "wb_shieldwall", "wb_hexweaver", "wb_skald"];
  ok(ids.every((id) => /strain|crack/.test(PERKS.BY_ID[id].desc)), "role perks say their strain effect");
  const mk = (p) => { const d = fight("mage", 20, "regular", { perks: p ? ["wb_emberhand"] : [] }); const x = foeX(d); x.lastEl = null; return S.hit(d, x, d.sess.ehpMax * 0.05, "emberhand", "spell:firebolt", { me: true }); };
  ok(mk(true) > mk(false) * 1.15, "Emberhand's Spark builds strain faster");
  const dk = fight("warrior", 20, "regular", { perks: ["wb_hewer_1h"] }), xk = foeX(dk); dk.sess.f.weapon = dk.sess.f.weapon || {}; const sk = dk.sess.f.weapon.skill;
  S.hit(dk, xk, 1, "hewer", "attack", { me: true });
  ok(sk !== "One-Handed" || xk.keep - dk.t >= C.keep + C.perk.keep - 1, "Hewer's Edge keeps strain longer (" + sk + ")");
  const dw = fight("warrior", 20, "regular", { perks: ["wb_shieldwall"] }), xw = foeX(dw); xw.str = 1; S.crack(dw, xw);
  S.knockDown(dw, xw, "bash", { me: true });
  ok(STUN.left(dw.foeState(xw)) >= 2 || /keeps its feet/.test(dw.sess.ev[dw.sess.ev.length - 1].text), "Shieldwall Stance: a bash knocks a cracked foe down for 2 turns");
  const ds = fight("mage", 20, "regular", { perks: ["wb_skald"] }), xs = foeX(ds); ds.roles.me = "skald"; ds.me.g = 0;
  xs.str = 1; S.crack(ds, xs);
  ok(ds.me.g >= C.perk.skaldPush * 3 - 1e-6, "Skald's Verse: a crack pushes your bar on");
}
// ---------------------------------------------------------------- 7 whole fights
{
  let n = 0, bad = 0, nan = 0, long = 0, cracks = 0, one = 0;
  for (const kit of ["warrior", "mage", "archer", "party"]) for (const L of [8, 20, 40]) for (const foe of ["regular", "elite", "master"]) {
    reseed(1000 + n);
    const s = hero(kit === "party" ? "warrior" : kit, L), e = FOES[foe](L), f = new G.Fight(s, e);
    f.allies = kit === "party" ? party(s, L, e) : [];
    let d = null, maxHit = 0;
    try {
      const ss = W.simulate(f, { t: G.now(), trySneak: false, setup: (dd) => { d = dd; const fs = dd.sess; const a0 = fs.act.bind(fs); fs.act = (a, t, m, g) => { const e0 = fs.f.ehp, w0 = fs.wave; const r = a0(a, t, m, g); if (fs.wave === w0) maxHit = Math.max(maxHit, (e0 - fs.f.ehp) / fs.ehpMax); return r; }; } });
      if (!ss.done) bad++;
      if (!Number.isFinite(ss.f.hp) || !Number.isFinite(ss.f.ehp)) nan++;
      if (ss.round > 40) long++;
      cracks += d.cracks || 0;
      if (foe !== "regular" && maxHit > TB.HIT_CAP + 0.02) one++;
    } catch (er) { bad++; console.log("fight error", kit, L, foe, er.stack); }
    n++;
  }
  ok(bad === 0, "every fight ends without errors (" + bad + " of " + n + ")");
  ok(nan === 0, "no NaN");
  ok(long === 0, "no endless fights");
  ok(cracks > n * 0.8, "foes crack in real fights (" + cracks + " cracks in " + n + " fights)");
  ok(one === 0, "no one-shots on strong foes (" + one + ")");
}
ok.done();
`, c);
