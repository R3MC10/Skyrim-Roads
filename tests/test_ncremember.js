// New campaign (hidden): the Remembering (nc_remember.js), Ember powers (nc_ember.js), legend track (nc_legend.js).
// Checks the switch, the sites, every remembering act, the score that NCBOSS Hearthlight reads, the white patches,
// Ember powers in a real fight (cost, once a fight, deterministic for party phones, preview == result), shouts retired
// only with the switch on, the legend track's math and the trinket tiers from Legendary skills.  node test_ncremember.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = vm.createContext({ process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RUNS: 10, NC2_FORCE: true });
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
const FILES = JSON.parse(TBT.match(/for \(const f of (\[[^\]]+\])\)/)[1]).filter((f) => f !== "tbfight.js" && f !== "foeintent.js")
  .concat(["world.js", "campaign2.js", "arttodo.js", "legendary.js", "trinkets.js", "foekit.js", "fightread.js", "foeintent.js", "initiative.js", "tbfight.js", "bossfight.js", "nc_gatedata.js", "nc_hush.js", "nc_hollow.js", "nc_bossphases.js", "nc_remember.js", "nc_ember.js", "nc_legend.js"]);
for (const f of [...new Set(FILES)]) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const { G, TB, D, NCREM: R, NCEMBER: E, NCLEGEND: LG, NCBOSS, NCHOLLOW: H, WORLD, PFX, PERKS, LEGEND } = c;
const fresh = (L = 20) => { const s = c.make("warrior", L); s.health = G.maxHealth(s); s.healthTs = G.now(); s.nc2f = {}; s.gold = 100; return s; };
const fightOf = (s, e) => { const f = new G.Fight(s, e); f.allies = []; return f; };
const bad = (t) => /NaN|undefined|\[object/.test(String(t));
const bandit = (L) => G.scaleEnemy({ ...D.ENCOUNTERS.find((x) => x.name === "Bandit outlaw") }, L);

// ---- sites
{
  const s = R.sites();
  ok(s.murals.length >= 60, "60+ murals: " + s.murals.length);
  ok(s.inns.length >= 20 && s.hearths.length >= 30, `inns ${s.inns.length}, hearths ${s.hearths.length}`);
  ok(s.murals.every((n) => WORLD.places[n]) && s.inns.every((n) => WORLD.places[n]), "every site is a real place");
  ok(R.TALES.length === 10 && R.TALES.every((t) => t.lines.length === 4 && t.end.pl && t.verse.pl && t.title.pl && t.lines.every((l) => l.en && l.pl)), "10 tales, 4 lines + end + verse, all with native Polish");
  ok(R.MURAL.every((m) => m.en && m.pl), "mural scenes in EN + PL");
}

// ---- the switch: nothing with the campaign off
{
  c.NC2_FORCE = false;
  const s = fresh(); s.location = "Whiterun"; s.nc2f.midpoint = 1;
  ok(R.options(s).length === 0, "switch off: no options anywhere");
  ok(R.retell(s, "Whiterun") === null && R.restore(s, R.sites().murals[0]) === null, "switch off: nothing can be remembered");
  ok(!E.known(s, "hearthlight") && !E.retired(s), "switch off: no Ember, shouts not retired");
  const f = fightOf(s, bandit(20));
  ok(f.affordable("ember:hearthlight") === false, "switch off: the fight refuses ember actions");
  ok(!LG.open(s) && LG.pfx(s).length === 0, "switch off: no legend track");
  c.NC2_FORCE = true;
}

// ---- before the midpoint: study and listen only (no hints, no score)
{
  const s = fresh(); const site = R.sites().murals[0]; s.location = site;
  const o = R.options(s); ok(o.length === 1 && o[0].act === "study", "a mural before the midpoint can only be studied");
  ok(!/Hjarta/.test(R.study(s)), "studying gives no name away");
  ok(R.remembered(s) === 0, "studying doesn't count");
  s.location = "Whiterun"; const t = R.listen(s, "Whiterun", false);
  ok(t && t.lines.length === 4 && t.end === null && s.gold === 100, "listening without a round: no ending, no gold spent");
  const t2 = R.listen(s, "Whiterun", true);
  ok(t2.end && s.gold === 100 - R.ROUND && s.nc2.rem.heard[t2.id], "a round (5 gold) buys the ending and collects the tale");
  ok(R.TALES.every((tl) => !/Hjarta/.test(tl.lines.map((l) => l.en).join(" ") + tl.end.en)), "tales before the midpoint never name her");
  ok(R.retell(s, "Whiterun") === null && R.relight(s, "Riverwood").err, "retelling and relighting wait for the midpoint");
  ok(!R.blank(s, [...R.blankSet()][0]), "no white patches before the midpoint");
}

// ---- after the midpoint: restore, retell, relight → S.nc2.remembered (Hearthlight reads it)
{
  const s = fresh(); s.nc2f.midpoint = 1;
  const site = R.sites().murals[3]; s.location = site;
  ok(R.options(s)[0].act === "restore", "after the midpoint a mural can be restored");
  ok(R.brushLayout(site).length === 6 && JSON.stringify(R.brushLayout(site)) === JSON.stringify(R.brushLayout(site)), "the brush layout is the same every time");
  ok(/class="ncr-cell dirt"/.test(R.brushHTML(site)), "brush mini-game draws dirty patches");
  const txt = R.restore(s, site); ok(txt && R.remembered(s) === 1 && s.nc2.remembered === 1, "restored mural → remembered 1");
  ok(R.restore(s, site) === null && R.remembered(s) === 1, "a mural counts once");
  const rt = R.retell(s, "Whiterun"); ok(rt && rt.verse && R.remembered(s) === 2, "retold tale → 2");
  const r0 = R.relight(s, "Riverwood"); ok(r0.err, "no firewood: can't relight");
  G.give(s, "mat_firewood", 2);
  const r1 = R.relight(s, "Riverwood"); ok(r1.ok && R.remembered(s) === 3, "relit hearth with 1 firewood → 3");
  ok((s.inv.find((x) => x.item === "mat_firewood") || {}).qty === 1, "relighting uses 1 firewood");
  const sc = R.score(s); ok(sc.murals === 1 && sc.tales === 1 && sc.hearths === 1 && Object.values(sc.byHold).reduce((a, b) => a + b, 0) === 3, "score by kind and hold adds up");
  ok(NCBOSS.remembered(s) === 3, "NCBOSS Hearthlight reads the same number: " + NCBOSS.remembered(s));
  // white patches heal when the hold is remembered enough
  const bl = [...R.blankSet()].find((n) => R.blank(s, n));
  ok(!!bl, "after the midpoint some places are blanked out");
  const hold = R.holdOf(bl);
  const more = [...R.sites().hearths, ...R.sites().inns, ...R.sites().murals].filter((n) => R.holdOf(n) === hold && n !== bl);
  G.give(s, "mat_firewood", 20);
  for (const n of more) { if (R.score(s).byHold[hold] >= R.WHITE_HEAL) break; R.restore(s, n); R.retell(s, n); R.relight(s, n); }
  ok(!R.blank(s, bl), `remembering ${R.WHITE_HEAL} things in ${hold} heals its white patches`);
  let heard = 0; R.onChange(() => heard++); R.restore(s, R.sites().murals.find((n) => !s.nc2.rem.murals[n])); ok(heard === 1, "listeners hear each remembering");
}

// ---- Ember powers
{
  const s = fresh(25);
  ok(E.list(s).length === 0, "before the midpoint the Ember sleeps");
  s.nc2f.midpoint = 1;
  ok(E.list(s).join() === "hearthlight", "midpoint: Hearthlight wakes");
  s.nc2 = s.nc2 || {}; s.nc2.remembered = 5; ok(E.known(s, "speak_name") && !E.known(s, "kindle"), "remembered 5: Speak the Name");
  s.nc2.remembered = 12; ok(E.list(s).length === 3, "remembered 12: all three");
  const s2 = fresh(25); s2.nc2f["ember:kindle"] = 1; ok(E.known(s2, "kindle"), "a story flag can unlock a power directly");
  // in a fight
  const e = bandit(25), f = fightOf(s, e);
  ok(f.affordable("ember:hearthlight") && f.affordable("ember:kindle"), "the fight offers known powers");
  ok(!f.affordable("shout:unrelenting_force"), "shouts are retired with the campaign on");
  f.hp = Math.round(G.maxHealth(s) * 0.4); const hp0 = f.hp, sp0 = f.sp;
  const pv = TB.preview(f, "ember:hearthlight");
  const log = f.act("ember:hearthlight");
  ok(!bad(log) && f.hp - hp0 === pv.heal && pv.heal > 0, `Hearthlight heals what the preview said: ${f.hp - hp0} vs ${pv.heal}`);
  ok(sp0 - f.sp === E.COST_SP, "costs its stamina once");
  ok(!f.affordable("ember:hearthlight"), "once a fight");
  const eh = f.ehp, pk = TB.preview(f, "ember:kindle"); f.act("ember:kindle");
  ok(Math.abs((eh - f.ehp) - pk.hi) < 0.01 && pk.hi > 0, `Kindle burns what the preview said: ${eh - f.ehp} vs ${pk.hi}`);
  ok(TB.cost(f, "ember:kindle").sp === E.COST_SP && TB.cost(f, "ember:kindle").eng.sp === E.COST_SP, "the bar's price matches, paid once");
  // Speak the Name clears the Hollow statuses
  f.ncHush = 2; f.ncVeil = 2; f.ncErased = { a: "power_attack", n: 2 }; f.kit = f.kit || {}; f.kit.evade = 0.6;
  const ls = f.act("ember:speak_name");
  ok(!f.ncHush && !f.ncVeil && !f.ncErased && !f.kit.evade && !bad(ls), "Speak the Name clears Hush/Veil/Erase and a sidestep");
  // Kindle breaks Stillness
  const f2 = fightOf(s, bandit(25)); f2.kit = f2.kit || {}; f2.kit.windup = "stilled"; f2.act("ember:kindle");
  ok(f2.kit.windup == null, "Kindle breaks a Stillness wind-up");
  // the Remembering makes it stronger; the ending fades it
  const a = E.numbers(fightOf(s, bandit(25)), "kindle").dmg; s.nc2.remembered = 30; const b = E.numbers(fightOf(s, bandit(25)), "kindle").dmg;
  ok(b > a, `more remembered → stronger (${a} → ${b})`);
  s.nc2f.ending = 1; const d = E.numbers(fightOf(s, bandit(25)), "kindle").dmg; ok(d < b, "after the ending the Ember fades");
  delete s.nc2f.ending;
  // deterministic: two phones, same state, same moves → same result
  const run = () => { const ss = fresh(25); ss.nc2f.midpoint = 1; ss.nc2 = { remembered: 14 }; const ff = fightOf(ss, bandit(25)); ff.hp = 50; ff.allies = [{ name: "Lydia", hp: 40, maxHp: 120, follower: true }]; ff.ncHush = 1; const out = [ff.act("ember:hearthlight"), ff.act("ember:speak_name"), ff.act("ember:kindle")]; return JSON.stringify([out, ff.hp, ff.ehp, ff.sp, ff.allies[0].hp, ff.ncHush]); };
  ok(run() === run(), "the same moves give the same numbers on every phone");
  const fa = fightOf(s, bandit(25)); fa.allies = [{ name: "Lydia", hp: 40, maxHp: 120, follower: true }]; fa.act("ember:hearthlight");
  ok(fa.allies[0].hp > 40 && fa.allies[0].hp <= 120, "Hearthlight warms the allies too");
  // the fight bar's power place
  const bar = TB.call ? null : null;
  ok(E.ACTIONS(fightOf(s, bandit(25))).length === 3, "the bar's power place lists the Ember powers");
  // Polish strings
  ok(Object.values(E.POWERS).every((p) => p.name.pl && p.desc.pl), "Ember powers in Polish");
}

// ---- shouts: retired only with the switch on
{
  const s = fresh(25); s.words = ["FUS", "RO", "DAH"]; s.unlocked = ["FUS", "RO", "DAH"];
  c.NC2_FORCE = false;
  const f = fightOf(s, bandit(25));
  const offOk = f.affordable("shout:unrelenting_force");
  c.NC2_FORCE = true;
  const f2 = fightOf(s, bandit(25));
  ok(f2.affordable("shout:unrelenting_force") === false, "switch on: a known shout can't be used");
  ok(offOk !== false || !f.pw, "switch off: shouts work as before (or the hero has no power bar)");
}

// ---- the Ember Warmth perk (only with the switch on)
{
  if (!PERKS.BY_ID.ember_warmth) E.addPerk();
  ok(PERKS.BY_ID.ember_warmth && PFX.FX.ember_warmth, "Ember Warmth exists in Restoration with the switch on");
  const s = fresh(25); s.nc2f.midpoint = 1; const k0 = E.strength(s); s.perks = { ...(s.perks || {}), ember_warmth: 2 }; const k1 = E.strength(s);
  ok(Math.abs(k1 - k0 - 0.3) < 1e-9, "rank 2 adds +30%: " + (k1 - k0));
}

// ---- legend track
{
  const s = fresh(30);
  ok(!LG.open(s), "not open at 30 without the epilogue");
  s.nc2f.epilogue = 1; ok(LG.open(s) && LG.level(s) === 0, "the epilogue opens it at legend 0");
  s.level += 3; ok(LG.level(s) === 3 && LG.pending(s) === 3, "3 levels later: 3 picks waiting");
  const o1 = LG.offer(s, 1); ok(o1.length === 3 && new Set(o1).size === 3 && JSON.stringify(o1) === JSON.stringify(LG.offer(s, 1)), "3 different bonuses, same on every phone");
  ok(!LG.pick(s, LG.IDS.find((i) => !o1.includes(i))), "can't pick a bonus that wasn't offered");
  const carry0 = PFX.num(s, "carry");
  const pickId = o1.includes("carry") ? "carry" : o1[0];
  ok(LG.pick(s, pickId) && LG.pending(s) === 2, "picking one leaves 2");
  if (pickId === "carry") ok(PFX.num(s, "carry") - carry0 === 15, "the carry bonus reaches the perk sums: +15");
  else ok(LG.pfx(s).length === 1, "a picked bonus reaches the perk sums");
  const s5 = fresh(55); ok(LG.open(s5), `level ${LG.OPEN_LEVEL}+ opens it without the story`);
  s5.level += 5; for (let i = 1; i <= 5; i++) LG.pick(s5, LG.offer(s5, i)[0]);
  ok(LG.title(s5) && (s5.titles || []).includes(LG.title(s5)), "legend 5 gives a title: " + LG.title(s5));
  ok((s5.titles || []).includes("Remembered"), "[endgame QA] the legend title is kept in English (the screen says it in Polish)");
  // Legendary skills → trinket tiers (+10% each, max +2)
  const sl = fresh(40); sl.legend = { "One-Handed": 2, Block: 1 };
  ok(LG.tiers(sl) === 1 && Math.abs(LG.trinketMul(sl) - 1.1) < 1e-9, "3 Legendary stars: +1 trinket tier");
  sl.legend = { "One-Handed": 5, Block: 5 }; ok(LG.tiers(sl) === 2, "max +2 tiers");
  const S2 = fresh(25); S2.nc2f.ending = 1; S2.nc2f.epilogue = 1; LG.open(S2); ok(LG.known(S2) === 0, "after the ending the north starts with your name forgotten");
  S2.level += 10; ok(LG.known(S2) === 0.5, "legend 10: half remembered");
  ok(/Legend|Legenda/.test(LG.journal(s)), "Journal page renders");
}

// ---- files: hooks are inert when off (cheap checks first)
{
  const src = fs.readFileSync(W + "nc_remember.js", "utf8");
  ok(/function loop\(\) \{\s*const S = me\(\); if \(!S\) return;\s*if \(!on\(S\)\)/.test(src), "the card loop returns at once with the switch off");
  ok(/function drawMap\(g, P, sc, t, rm\) \{\s*const S = me\(\); if \(!S \|\| !on\(S\)/.test(src), "map drawing returns at once with the switch off");
  const ix = fs.readFileSync(W + "index.html", "utf8");
  ok(["nc_remember.js", "nc_ember.js", "nc_legend.js"].every((f) => ix.includes(`<script src="${f}">`)), "scripts load");
}

console.log(fails ? `${fails} FAILED of ${n}` : `ncremember ok (${n} checks)`);
process.exit(fails ? 1 : 0);
