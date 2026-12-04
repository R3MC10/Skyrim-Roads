/* Warbeat pacing and the first-fight tips (warbeat_pace.js). node test_warbeat_pace.js — ALL OK at the end.
   1 the gates: roles from level 4, banners from 6, strain from 8 for a new hero; old saves have everything; the cards
   come in English and Polish and only with the new combat switched on   2 in a fight: no roles (and no role-sized foe
   health) before level 4; your role but no banners before 6; no strain before 8   3 the tips: the bar first, then the
   first fight with each new piece, each once; none on a teammate's phone. */
const vm = require("vm");
const c = require("./wbsim.js")({ seed: 41 });
c.ok = (() => { let fails = 0, pass = 0; const f = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } }; f.done = () => { console.log(`${pass} passed, ${fails} failed`); if (fails) process.exit(1); console.log("ALL OK"); }; return f; })();
vm.runInContext(`
const P = WBPACE, W = WARBEAT;
const fresh = (L) => { const s = hero("warrior", L); s.flk = { o: {} }; return s; };   // a hero made after the gates (FEATLOCK)
function fight(s, foe = "regular") { reseed(5); const e = FOES[foe](s.level), f = new G.Fight(s, e); f.allies = []; const ss = new TB.Session(f, { t: G.now(), trySneak: false }); const d = new W.Drive(ss); d.start(); return d; }
// ---------------------------------------------------------------- 1 gates
ok(P.GATES.length === 3 && P.GATES.every((g) => g.name && g.line && g.pl && g.pl.name && g.pl.line), "three gates, each with an English and a Polish card");
ok(P.GATES.every((g) => g.when(hero("warrior", 40)) === false), "no cards while the new combat is off (the old fights never see them)");
ok(FEATLOCK.gated(fresh(2)) === true, "a new hero is gated");
const at = (L) => ["roles", "banners", "strain"].map((k) => P.open(fresh(L), k) ? 1 : 0).join("");
ok(at(1) === "000" && at(3) === "000", "level 1-3: the bar only (" + at(3) + ")");
ok(at(4) === "100" && at(5) === "100", "level 4: roles (" + at(4) + ")");
ok(at(6) === "110" && at(7) === "110", "level 6: banners (" + at(6) + ")");
ok(at(8) === "111", "level 8: strain (" + at(8) + ")");
ok(["roles", "banners", "strain"].every((k) => P.open(hero("warrior", 2), k)), "an old save has everything at once");
// ---------------------------------------------------------------- 2 in a fight
{
  const d3 = fight(fresh(3)), d4 = fight(fresh(4)), d6 = fight(fresh(6)), d8 = fight(fresh(8));
  ok(!d3.roles && !d3.strain, "level 3: no roles, no strain in the fight");
  ok(d4.roles && d4.bannersOpen === false && !d4.strain, "level 4: your role, no banners yet");
  ok(WBROLES.raise(d4, 1) === "Banners come a little later", "and raising one says so");
  ok(d6.roles && d6.bannersOpen === true && !d6.strain, "level 6: banners");
  ok(d8.roles && d8.bannersOpen === true && d8.strain === true, "level 8: strain");
  // no role bonuses → no role-sized foe health either
  const sA = fresh(3), sB = hero("warrior", 3);
  const a = fight(sA), b = fight(sB);
  ok(b.sess.ehpMax > a.sess.ehpMax * 1.05, "foes aren't made tougher for roles a hero doesn't have yet (" + a.sess.ehpMax + " vs " + b.sess.ehpMax + ")");
  let ok3 = 0; for (let i = 0; i < 6; i++) { reseed(300 + i); const s = fresh(3); const f = new G.Fight(s, FOES.regular(3)); f.allies = []; const ss = W.simulate(f, { t: G.now(), trySneak: false }); if (ss.done) ok3++; }
  ok(ok3 === 6, "level-3 fights on the plain bar run to the end");
}
// ---------------------------------------------------------------- 3 the tips
{
  const s = hero("warrior", 10); delete s.wbTut;
  const d = fight(s);
  ok(P.pick(d) === "bar", "the first fight on the bar teaches the bar");
  P.mark(s, "bar"); ok(P.pick(fight(s)) === "roles", "then the first fight with roles");
  P.mark(s, "roles"); ok(P.pick(fight(s)) === "banners", "then banners");
  P.mark(s, "banners"); ok(P.pick(fight(s)) === "strain", "then strain");
  P.mark(s, "strain"); ok(P.pick(fight(s)) === null, "then none: each shows once");
  ok(P.STEPS.bar.length === 4 && P.STEPS.bar.every((x) => x.at && x.t), "the bar's tips: four short steps pinned to what they talk about");
  const s2 = fresh(2); ok(P.pick(fight(s2)) === "bar", "a new hero gets the bar's tips");
  P.mark(s2, "bar"); ok(P.pick(fight(s2)) === null, "and nothing about roles before they open");
  ok(P.pick({ member: true, sess: { f: { s } } }) === null, "no tips on a teammate's phone in a party fight");
}
ok.done();
`, c);
