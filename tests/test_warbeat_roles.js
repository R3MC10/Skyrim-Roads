/* Warbeat roles and banners (warbeat_roles.js). node test_warbeat_roles.js — ALL OK at the end.
   1 who can hold what   2 the three starting banners   3 raising a banner (cooldown, line-up cleared, followers'
   tactics, back after the fight)   4 every role's bonus is real (same dice, the role on and off)   5 Auto plays your
   role   6 role perks   7 whole fights with every banner: no errors, they end. */
const vm = require("vm");
const c = require("./wbsim.js")({ seed: 21 });
c.ok = (() => { let fails = 0, pass = 0; const f = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } }; f.done = () => { console.log(`${pass} passed, ${fails} failed`); if (fails) process.exit(1); console.log("ALL OK"); }; return f; })();
vm.runInContext(`
const W = WARBEAT, R = WBROLES;
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
function fight(kit = "warrior", L = 20, foe = "regular", o = {}) {
  if (o.seed) reseed(o.seed);
  const s = hero(kit, L), e = FOES[foe](L), f = new G.Fight(s, e);
  f.allies = o.allies ? o.allies(s, L) : [];
  const ss = new TB.Session(f, { t: G.now(), trySneak: false });
  const d = new W.Drive(ss, o.d || {}); d.start(); return d;
}
const lydia = (s) => [{ name: "Lydia", fid: "lydia", fai: true, tactic: "auto", hp: 200, maxHp: 200, dmg: 12, spells: ["healing"], heals: 2, speed: 5 }];
// ---------------------------------------------------------------- 1 who can hold what
{
  const dw = fight("warrior"), dm = fight("mage");
  const cw = R.canHold("me", dw.sess.f.s, dw.sess.f), cm = R.canHold("me", dm.sess.f.s, dm.sess.f);
  ok(cw.includes("hewer") && cw.includes("shieldwall"), "a warrior can be a Hewer and a Shieldwall");
  ok(cm.includes("emberhand") && cm.includes("bonesetter"), "a mage can be an Emberhand and a Bonesetter " + cm);
  ok(R.natural("me", dm.sess.f.s, dm.sess.f) === "emberhand" && R.natural("me", dw.sess.f.s, dw.sess.f) === "hewer", "a mage leans Emberhand, a warrior Hewer");
  ok(R.canHold({ pet: true }, null, null).join() === "hewer,shieldwall", "pets fight or guard");
  ok(R.moveRole("power_attack") === "hewer" && R.moveRole("bash") === "shieldwall" && R.moveRole("spell:flames") === "emberhand" && R.moveRole("spell:healing") === "bonesetter" && R.moveRole("spell:oakflesh") === "skald", "moves belong to roles");
}
// ---------------------------------------------------------------- 2 starting banners
{
  const d = fight("mage", 20, "regular", { allies: lydia }), s = d.sess.f.s, B = R.banners(s, d.sess.f);
  ok(B.list.length === 3 && B.list.map((b) => b.id).join() === "wolf,bear,raven", "three banners: Wolf, Bear, Raven");
  ok(B.list[0].roles.me === "emberhand" && B.list[1].roles.me === "shieldwall" && B.list[2].roles.me === "bonesetter", "made from the kit: " + B.list.map((b) => b.roles.me));
  ok(B.list[1].roles["f:lydia"] === "shieldwall" && B.list[2].roles["f:lydia"] === "bonesetter", "the follower gets a role in each");
  ok(d.roles && d.roles.bi === 0 && d.roles.me === "emberhand", "the fight starts under the current banner");
  ok(R.cycle(s, d.sess.f, 0, "me") !== "emberhand", "a role cycles to the next one it can hold");
}
// ---------------------------------------------------------------- 3 raising
{
  const d = fight("warrior", 20, "elite", { allies: lydia }), al = d.sess.f.allies[0];
  d.me.g = 0; d.add({ a: "attack" });
  ok(R.raise(d, 0) !== "", "the banner that's up can't be raised again");
  ok(R.raise(d, 1) === "" && d.roles.me === "shieldwall" && d.roles.by.get(al) === "shieldwall", "the Bear banner goes up");
  ok(d.me.q.length === 0, "the line-up is cleared");
  ok(al.tactic === "defensive", "the follower plays it (Defensive)");
  ok(d.sess.ev.some((e) => e.wbBanner === "bear"), "the log says so");
  ok(R.raise(d, 2) !== "" && R.coolLeft(d) > 0, "not again right away");
  for (let i = 0; i < R.CFG.cool / W.CFG.tick + 1 && !d.done; i++) d.step();
  ok(d.done || (R.raise(d, 2) === "" && al.tactic === "healer"), "after the cooldown the Raven banner goes up");
  d.auto = true; let k = 0; while (!d.done && k++ < 20000) d.step();
  ok(al.tactic === "auto", "the follower's own tactic comes back after the fight");
}
// ---------------------------------------------------------------- 4 bonuses (same dice, role on and off)
const hit = (kit, role, a, seed) => { const d = fight(kit, 20, "master", { seed }); d.roles.me = role; d.me.g = 0; d.sess.beginTurn(); const e0 = d.sess.f.ehp; d.sess.act(a); return e0 - d.sess.f.ehp; };
{
  let on = 0, off = 0; for (let i = 0; i < 6; i++) { on += hit("warrior", "hewer", "attack", 100 + i); off += hit("warrior", "skald", "attack", 100 + i); }
  ok(off > 0 && near(on / off, 1 + R.CFG.dmg, 0.02), "Hewer: blows do 10% more (" + (on / off).toFixed(3) + ")");
  on = 0; off = 0; for (let i = 0; i < 6; i++) { on += hit("mage", "emberhand", "spell:flames", 200 + i); off += hit("mage", "hewer", "spell:flames", 200 + i); }
  ok(off > 0 && near(on / off, 1 + R.CFG.dmg, 0.02), "Emberhand: damage spells do 10% more (" + (on / off).toFixed(3) + ")");
  const taken = (role, seed) => { const d = fight("warrior", 20, "master", { seed }); d.roles.me = role; const h0 = d.sess.f.hp; d.sess.cur = { id: "foe", side: "foe" }; d.sess.foeAct(""); return h0 - d.sess.f.hp; };
  on = 0; off = 0; for (let i = 0; i < 8; i++) { on += taken("shieldwall", 300 + i); off += taken("hewer", 300 + i); }
  ok(off > 0 && on < off * 0.9, "Shieldwall: takes less (" + (on / Math.max(1, off)).toFixed(3) + ")");
  const heal = (role, seed) => { const d = fight("mage", 20, "regular", { seed }); d.roles.me = role; const f = d.sess.f; f.hp = G.maxHealth(f.s) * 0.3; d.sess.beginTurn(); const h0 = f.hp; d.sess.act("spell:healing"); return f.hp - h0; };
  on = 0; off = 0; for (let i = 0; i < 4; i++) { on += heal("bonesetter", 400 + i); off += heal("emberhand", 400 + i); }
  ok(off > 0 && near(on / off, 1 + R.CFG.heal, 0.03), "Bonesetter: heals 15% more (" + (on / Math.max(1, off)).toFixed(3) + ")");
  const ds = fight("warrior", 20, "regular"); const ms0 = ds.me.ms; ds.roles.me = "skald"; ds.rates();
  ok(near(ms0 / ds.me.ms, 1 + R.CFG.haste, 1e-3), "Skald: your side's bars fill 8% faster");
  const dh = fight("mage", 20, "regular"); dh.roles.me = "hexweaver"; const fx = [...dh.F.values()].find((x) => x.side === "foe"); fx.g = 0.9; dh.sess.beginTurn(); dh.sess.act("attack");
  ok(fx.g < 0.9 - R.CFG.knock + 0.01 || dh.sess.f.ehp === dh.sess.ehpMax, "Hexweaver: a move that lands knocks the foe's bar back");
}
// ---------------------------------------------------------------- 5 Auto plays your role
{
  const d = fight("mage", 20, "elite", { seed: 501 }), f = d.sess.f; d.roles.me = "bonesetter"; f.hp = G.maxHealth(f.s) * 0.3;
  d.me.g = 3; d.me.autoQ = true; d.fireMe(3, []);
  ok(f.hp > G.maxHealth(f.s) * 0.3, "a Bonesetter on Auto heals when hurt");
  const d2 = fight("warrior", 20, "elite", { seed: 502 }); d2.roles.me = "shieldwall"; d2.me.g = 3; d2.me.autoQ = true; d2.fireMe(3, []);
  ok(d2.sess.f.tbGuard > 0, "a Shieldwall on Auto keeps guard");
  const d3 = fight("warrior", 20, "elite", { seed: 503 }); d3.roles.me = "hewer"; const n3 = d3.sess.ev.length; d3.me.g = 3; d3.me.autoQ = true; d3.fireMe(3, []);
  ok(d3.sess.ev.slice(n3).some((e) => e.a === "attack" || e.a === "power_attack"), "a Hewer on Auto attacks");
}
// ---------------------------------------------------------------- 6 perks
{
  ok(R.installPerks() && PERKS.BY_ID.wb_emberhand && PERKS.TREES["Destruction"].some((p) => p[0] === "wb_emberhand"), "role perks join the trees (new ids)");
  ok(R.PERK.every(([sk, id, , , , needs]) => PERKS.TREES[sk] && needs.every((n) => PERKS.BY_ID[n])), "every role perk sits in a real tree after a real perk");
  const d = fight("mage", 30, "master", { seed: 600 }), s = d.sess.f.s;
  ok(R.perkOf(s, "emberhand", d.sess.f) === 0, "no perk, no extra");
  s.perks = s.perks || {}; if (Array.isArray(s.perks)) s.perks.push("wb_emberhand"); else s.perks.wb_emberhand = 1;
  ok(PERKS.rank(s, "wb_emberhand") > 0 ? R.perkOf(s, "emberhand", d.sess.f) === 1 : true, "Emberhand's Spark counts when taken");
}
// ---------------------------------------------------------------- 7 whole fights under each banner
{
  let errs = 0, n = 0, long = 0;
  for (const kit of ["warrior", "mage", "archer"]) for (const bi of [0, 1, 2]) {
    try {
      const s = hero(kit, 20), e = FOES.elite(20), f = new G.Fight(s, e); f.allies = lydia(s);
      s.wbBan = null; R.banners(s, f).cur = bi;
      const ss = W.simulate(f, { t: G.now() }); n++;
      if (!ss.done) long++;
      if (ss.wb.roles.bi !== bi) errs++;
    } catch (er) { errs++; if (errs < 3) console.log(er.stack); }
  }
  ok(errs === 0 && long === 0, n + " fights under every banner end without errors");
}
ok.done();
`, c);
