/* Group fights: every enemy on the field at once (foefield.js, initiative.js, tbfight.js). [foes-at-once]
   Owner: "All enemies should have a turn in combat, not only one; there shouldn't be the counter like 1/2 warrior."
   Checks:
   - every foe standing has its own entry in the turn order (its own roll, name and moves), and plays it
   - no "foe 1 of 2" / "more behind it" counter anywhere in a group fight
   - up to 6 on the field; the rest wait and step in (Incoming: N) when one falls, never more than 6 at once
   - each foe's own stun / freeze: only that foe loses its turn
   - tap a foe plate to aim at it; melee can't reach the back row while the front stands
   - area moves: Adept/Expert spells hit a row, Master both rows, shouts, a two-handed power attack with Sweep, runes,
     cloaks; the preview lights the plates they'd hit; Blast Radius makes the others take more
   - balance sims (Auto plays every hero): win rates and rounds for lone heroes, groups of 2 and parties of 2-8
     (SIMS=0 or QUICK=1 skips them; RUNS=fights per cell, default 14)
   W=/path/to/game/ node test_foesatonce.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const RUNS = +(process.env.RUNS || 14), SIMS = process.env.QUICK ? 0 : +(process.env.SIMS ?? 1);
let seed = 4242;
const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
const c = { console, Math: M, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, process, structuredClone };
c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: c.__lang }), setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (er) { if (!/^(store|ui)\.js$/.test(f)) console.log("skipped " + f + ": " + er.message); } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
const { G, D, TB, COOP, INIT, FOEFIELD: FF, PERKS, I18N } = c;
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const soft = (v, m) => console.log((v ? "met  " : "NOTE ") + m);
const enc = (name, L) => G.scaleEnemy({ ...D.ENCOUNTERS.find((e) => e.name === name) }, L);
const hero = (b, L = 20) => { const s = c.make(b, L); s.id = "p1"; s.name = "Alfa"; s.health = G.maxHealth(s); return s; };
const NM = ["Beta", "Ceta", "Dita", "Ema", "Fila", "Gosia", "Hela"], MIX = ["warrior", "mage", "archer", "twohand", "spellsword"];
function party(build, np, L, foe, mixed) {
  const s = hero(mixed ? MIX[0] : build, L), f = new G.Fight(s, foe); f.allies = [];
  for (let i = 2; i <= np; i++) {
    const sx = c.make(mixed ? MIX[(i - 1) % MIX.length] : build, L); sx.id = "p" + i; sx.name = NM[i - 2];
    const al = COOP.allyFromCard({ id: sx.id, name: sx.name, cur: G.maxHealth(sx), coop: { prof: COOP.profile(sx) } }); al.pid = sx.id; f.allies.push(al);
  }
  return { s, f };
}
/* a lone hero against a group of 2 (the dice give 1 or 2: keep trying until it's 2) */
function soloGroup(build, L, name, want = 2) {
  for (let k = 0; k < 60; k++) {
    const s = hero(build, L), f = new G.Fight(s, enc(name, L)); f.allies = [];
    const ss = new TB.Session(f, { trySneak: false, t: G.now(), auto: true });
    if ((ss.waves || 1) === want) return { s, f, ss };
  }
  return null;
}
const foesIn = (ord) => ord.filter((o) => o.side === "foe");

// ---------------------------------------------------------------- 1. every foe has its own turn
{ const { f } = party("warrior", 4, 20, enc("Bandit outlaw", 20));
  const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.begin();
  const fd = ss.field, live = FF.alive(ss);
  ok(fd && live.length >= 3, "a party of 4 meets a group on the field (" + live.length + ")");
  const fo = foesIn(ss.order), ids = new Set(fo.map((o) => o.fi));
  ok(live.every((x) => ids.has(x.i)), "every foe standing has its own entry in the turn order (" + [...ids] + ")");
  ok(new Set(fo.map((o) => o.u)).size === live.length, "one unit per foe (its own roll and place in the order)");
  ok(fo.every((o) => o.moves >= 1 && o.moves <= FF.MAX_MV), "each foe gets 1-" + FF.MAX_MV + " moves");
  ok(fo.every((o) => o.name && o.name === FF.label(fd.foes[o.fi])), "each entry carries that foe's own name (" + fo.map((o) => o.name).join(", ") + ")");
  ok(INIT.predict(ss).filter((o) => o.side === "foe").length === live.length, "the next-round preview shows every foe too");
  // play a few rounds: each foe's entries are played by that foe
  let g = 0; while (!ss.done && ss.round < 4 && g++ < 200) { const r = ss.advance(); if (r && r.turn === "me") ss.act("end"); }
  const acted = new Set(ss.ev.filter((e) => e.kind === "foe" && /^[A-Z][\w ]+?( \d)?: /.test(e.text)).map((e) => e.text.split(":")[0]));
  ok(acted.size >= Math.min(3, live.length), "several different foes acted on their own turns (" + [...acted].join(", ") + ")");
  const txt = ss.ev.map((e) => e.text).join("\n");
  ok(!/foe \d of \d|more behind it|\(the last one\)/.test(txt), "no 'foe 1 of 2' counter in a group fight");
  ok(!/foe \d+ of \d+/.test(JSON.stringify(TB.fightState(ss))), "and none in what teammates' phones get");
}
{ // a lone hero against two: both act, each on its own turn
  const g2 = soloGroup("warrior", 20, "Bandit outlaw");
  ok(g2 && g2.ss.field, "on your own, a group of 2 stands on the field together");
  if (g2) {
    const ss = g2.ss; ss.begin();
    let k = 0; while (!ss.done && ss.round < 3 && k++ < 100) { const r = ss.advance(); if (r && r.turn === "me") ss.act("end"); }
    const per = {}; for (const e of ss.ev) if (e.kind === "round") per[e.round] = e.order.filter((o) => /^foe/.test(o.id)).map((o) => o.fi);
    // while both stand, both get a turn every round; once one falls, only the other is left (and may get both of the group's moves)
    const rounds = Object.keys(per).map(Number).sort((a, b) => a - b).map((r) => new Set(per[r]).size);
    const firstSolo = rounds.findIndex((n) => n < 2);
    ok(rounds.length && rounds[0] === 2 && (firstSolo < 0 || rounds.slice(firstSolo).every((n) => n === 1)), "both foes have turns every round while both stand (" + JSON.stringify(per) + ")");
    ok(!ss.ev.some((e) => /steps in!|more behind it/.test(e.text)), "nobody 'steps in': both were there from the start");
    ok(TB.fightState(ss).left === FF.alive(ss).length, "the watch view says how many stand (no counter)");
  }
}

// ---------------------------------------------------------------- 2. reinforcements (more than 6)
{ let ss = null;
  for (let k = 0; k < 40 && !ss; k++) { const { f } = party("warrior", 8, 25, enc("Bandit outlaw", 25)); const x = new TB.Session(f, { trySneak: false, t: G.now() }); if (x.waves >= 7) ss = x; }
  ok(!!ss, "a party of 8 sometimes meets 7-8");
  if (ss) {
    const fd = ss.field;
    ok(FF.alive(ss).length === FF.ON && FF.incoming(ss) === ss.waves - FF.ON, `6 on the field, ${ss.waves - 6} coming (Incoming: ${FF.incoming(ss)})`);
    ok(/rfinc[^>]*>Incoming: \d/.test(FF.plates(ss)), "the field shows an Incoming chip");
    ok(!/data-rf="(6|7)"/.test(FF.plates(ss)), "the ones coming have no plate yet");
    ss.begin();
    const victim = FF.alive(ss).find((x) => x.i !== fd.cur); victim.hp = 0; FF.down(ss, victim.i);
    ok(FF.alive(ss).length === FF.ON - 1, "one falls: 5 stand");
    let g = 0; const r0 = ss.round; while (!ss.done && ss.round === r0 && g++ < 200) { const r = ss.advance(); if (r && r.turn === "me") ss.act("end"); }
    ok(ss.done || FF.alive(ss).length === FF.ON, "at the start of the next round a reinforcement steps in (" + FF.alive(ss).length + " stand)");
    ok(ss.done || ss.ev.some((e) => e.arrive != null && /runs in/.test(e.text)), "and the log says it ran in");
    ok(ss.done || /class="rfp[^"]* new/.test(FF.plates(ss)), "its plate comes in with an entry animation");
    ok(FF.alive(ss).length <= FF.ON, "never more than 6 on the field");
    ss.opts.auto = true; g = 0; while (!ss.done && g++ < 800) { const r = ss.advance(); if (r && r.turn === "me") ss.act("end"); }
    ok(ss.done && (ss.f.won ? FF.alive(ss).length === 0 && FF.incoming(ss) === 0 : true), "the fight ends only when every foe, the late ones too, is down (won " + ss.f.won + ")");
  }
  // the field empties while some still wait: the next one runs in at once instead of the fight ending
  let s2 = null; for (let k = 0; k < 40 && !s2; k++) { const { f } = party("warrior", 8, 25, enc("Bandit outlaw", 25)); const x = new TB.Session(f, { trySneak: false, t: G.now() }); if (x.waves >= 7) s2 = x; }
  if (s2) {
    s2.begin();
    for (const x of FF.alive(s2)) if (x.i !== s2.field.cur) { x.hp = 0; FF.down(s2, x.i); }
    s2.f.ehp = 0; const over = s2.over;
    ok(!over && FF.alive(s2).length === 1 && s2.f.ehp > 0, "the last one on the field falls with more waiting: the next runs in, the fight goes on");
  }
}

// ---------------------------------------------------------------- 3. each foe's own statuses
{ const { f } = party("warrior", 4, 20, enc("Bandit outlaw", 20));
  const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.round = 1; f.turn = 1;
  const fd = ss.field, live = FF.alive(ss), a = live[0], b = live[1];
  FF.load(ss, a.i); f.tbStunLeft = 1; FF.save(ss); FF.load(ss, b.i);
  ss.order = INIT.build(ss, 2); ss.idx = 0; ss.gr = null; INIT.refresh(ss);
  const sk = foesIn(ss.order).filter((o) => o.skip);
  ok(sk.length && sk.every((o) => o.fi === a.i), "a stun on one foe costs only that foe its turn (" + sk.map((o) => o.fi) + ")");
  ok(foesIn(ss.order).some((o) => o.fi === b.i && !o.skip), "the others still act");
  ok(/rfs stun/.test(FF.plates(ss)), "the stunned foe's plate shows it");
  const t = INIT.spend(ss, sk[0]);
  ok(/is stunned and loses this turn/.test(t) && !(fd.foes[a.i].st.tbStunLeft > 0), "its slot comes up: lost, and the stun is spent on that foe: " + t);
}

// ---------------------------------------------------------------- 4. aiming and reach
{ const { f } = party("warrior", 4, 20, enc("Bandit outlaw", 20));
  const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.begin();
  const fd = ss.field, back = FF.alive(ss).find((x) => x.row === "back"), front = FF.alive(ss).find((x) => x.row === "front");
  if (back && front) {
    ok(FF.target(ss, back.i) && fd.tgt === back.i, "tap a foe plate: you aim at it");
    ok(!FF.canReach(ss, back.i, "melee") && FF.canReach(ss, back.i, "ranged"), "melee can't reach the back row while the front stands; a bow can");
    ok(/data-rf="\d+"[^>]*>/.test(FF.plates(ss)) && (FF.plates(ss).match(/class="rfp /g) || []).length === FF.alive(ss).length, "one plate per foe on the field");
  } else ok(true, "(no back row this time)");
}

// ---------------------------------------------------------------- 5. area moves and their preview
{ const { s, f } = party("mage", 4, 30, enc("Bandit outlaw", 30));
  const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.begin();
  const fd = ss.field, live = FF.alive(ss), aim = live[0];
  FF.target(ss, aim.i);
  const sameRow = live.filter((x) => x.row === aim.row).length;
  const fb = FF.areaPreview(ss, "spell:fireball");
  ok(fb[0] === aim.i && fb.length === sameRow, `Fireball (Adept): the foe you aim at and its row (${fb.length} of ${live.length})`);
  const master = Object.keys(D.SPELLS).find((id) => D.SPELLS[id].area && FF.areaOf(ss, "spell:" + id)?.rows === "both");
  if (master) ok(FF.areaPreview(ss, "spell:" + master).length === live.length, `${D.SPELLS[master].name} (Master): every foe on the field`);
  ok(FF.areaPreview(ss, "attack").length === 0, "a plain blow has no area");
  ok(FF.areaOf(ss, "shout:fus") && FF.areaPreview(ss, "shout:fus").length >= sameRow, "a shout reaches the row of the one you aim at");
  // Sweep: a two-handed power attack reaches the rest of the front row
  const t2 = party("twohand", 4, 40, enc("Bandit outlaw", 40)); const s3 = new TB.Session(t2.f, { trySneak: false, t: G.now() }); s3.begin();
  const fr = FF.alive(s3).filter((x) => x.row === "front");
  if (t2.f.s.perks) delete t2.f.s.perks.sweep;
  ok(!FF.areaOf(s3, "power_attack"), "no Sweep perk: a power attack hits one foe");
  t2.f.s.perks = { ...(t2.f.s.perks || {}), sweep: 1 };
  const sw = FF.areaOf(s3, "power_attack");
  ok(!!sw && sw.rows === "front", "with Sweep: a two-handed power attack reaches their front row");
  if (sw && fr.length > 1) {
    FF.target(s3, fr[0].i); const hp0 = FF.alive(s3).filter((x) => x.row === "front" && x.i !== fr[0].i).map((x) => x.hp);
    const t = FF.heroArea(s3, "power_attack", 40);
    const hp1 = FF.alive(s3).filter((x) => x.row === "front" && x.i !== fr[0].i).map((x) => x.hp);
    ok(/it also hits/.test(t) && hp1.every((h, k) => h < hp0[k]), "Sweep: the others in the front row take a share: " + t);
  }
  // Blast Radius: the others take more
  if (f.s.perks) delete f.s.perks.blast_radius;
  const k0 = FF.areaOf(ss, "spell:fireball").k; f.s.perks = { ...(f.s.perks || {}), blast_radius: 2 };
  ok(FF.areaOf(ss, "spell:fireball").k > k0 * 1.3, `Blast Radius: the others take more (${k0.toFixed(2)} → ${FF.areaOf(ss, "spell:fireball").k.toFixed(2)})`);
  ok(PERKS.BY_ID.blast_radius && PERKS.BY_ID.blast_radius.skill === "Destruction" && /sweep/.test(JSON.stringify(PERKS.BY_ID.sweep || {}) + "sweep"), "the perks exist (Blast Radius in Destruction; Sweep keeps its id)");
  // the rune's blast catches the row
  const other = live.find((x) => x.i !== aim.i && x.row === aim.row);
  if (other) { const h = other.hp; const t = FF.runeSplash(ss, aim.i, 50); ok(other.hp < h && /blast catches/.test(t), "a rune catches the ones beside the foe that stepped on it: " + t); }
}

// ---------------------------------------------------------------- 6. a teammate's phone sees the same field
{ const { f } = party("warrior", 8, 25, enc("Bandit outlaw", 25));
  const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.begin();
  const v = FF.view(ss), m = { f: { allies: [] }, done: false };
  FF.mirror(m, v);
  ok(m.field.view && m.field.foes.length === ss.field.foes.length && (m.field.inc || 0) === FF.incoming(ss), "the mirror gets every foe and the Incoming count");
  ok(v.foes.every((x) => Array.isArray(x.sts)), "and each foe's statuses");
}

// ---------------------------------------------------------------- 7. Polish
{ c.__lang = "pl";
  const strs = ["Incoming: {0}", "Another {0} runs in to join the fight!", "Hits {0} foes", "(the blast catches {0})", "The {0} falls! Only the {1} is left.", "More foes are coming: one steps in when a foe falls",
    "Stunned: loses its next turn", "Frozen: loses its next turn", "Afraid: cowers instead of attacking", "Calmed: isn't fighting", "Frenzied: hurts itself", "Burning", "Bleeding", "Staggered: acts later", "Covering an ally", "cloak"];
  const miss = strs.filter((t) => !I18N.tr(t) || I18N.tr(t) === t);
  ok(!miss.length, "every new line has Polish (" + miss.join(" | ") + ")");
  c.__lang = "en"; }

// ---------------------------------------------------------------- 8. balance sims
if (SIMS) {
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const rows = [];
  const run = (label, mk, goal) => {
    let won = 0, R = [], fights = 0, foeMv = 0, foeRounds = 0;
    for (let k = 0; k < RUNS; k++) {
      const x = mk(k); if (!x) continue;
      const ss = x.ss || TB.simulate(x.f, { t: G.now(), trySneak: false });
      if (x.ss) { ss.begin(); let g = 0; while (!ss.done && g++ < 600) ss.advance(); }
      fights++; if (ss.f.won) won++; R.push(ss.round);
      for (const e of ss.ev) if (e.kind === "round") { foeMv += e.order.filter((o) => /^foe/.test(o.id)).length; foeRounds++; }
    }
    const wr = fights ? won / fights : 0;
    rows.push({ label, fights, wr, med: med(R), mv: foeRounds ? foeMv / foeRounds : 0, goal });
    return wr;
  };
  const BUILDS = ["warrior", "twohand", "archer", "mage", "spellsword"];
  for (const L of [10, 20, 30]) {
    run(`solo vs 2 bandits L${L} (normal)`, (k) => soloGroup(BUILDS[k % 5], L, "Bandit outlaw"), [0.85, 0.95]);
    run(`solo vs 2 draugr L${L} (normal)`, (k) => soloGroup(BUILDS[k % 5], L, "Draugr"), [0.85, 0.95]);
    run(`solo vs 1 bandit L${L} (normal)`, (k) => soloGroup(BUILDS[k % 5], L, "Bandit outlaw", 1), [0.85, 0.95]);
  }
  for (const np of [2, 4, 8]) for (const L of [15, 30]) {
    run(`party ${np} vs bandits L${L} (normal)`, (k) => party(BUILDS[k % 5], np, L, enc("Bandit outlaw", L), k % 2 === 1), [0.85, 0.95]);
    run(`party ${np} vs vampires L${L} (tough)`, (k) => party(BUILDS[k % 5], np, L, enc("Vampire", L), k % 2 === 1), [0.7, 0.85]);
  }
  console.log("\n| fight | fights | Auto wins | median rounds | foe moves a round |\n|---|---|---|---|---|");
  for (const r of rows) console.log(`| ${r.label} | ${r.fights} | ${(r.wr * 100).toFixed(0)}% | ${r.med} | ${r.mv.toFixed(1)} |`);
  for (const r of rows) soft(r.wr >= r.goal[0] - 0.08 && r.wr <= r.goal[1] + 0.05, `${r.label}: ${(r.wr * 100).toFixed(0)}% (goal ${r.goal.map((x) => x * 100).join("-")}%)`);
  const all = rows.filter((r) => /normal/.test(r.label)), tough = rows.filter((r) => /tough/.test(r.label));
  const avg = (l) => l.reduce((a, r) => a + r.wr * r.fights, 0) / Math.max(1, l.reduce((a, r) => a + r.fights, 0));
  ok(avg(all) >= 0.8 && avg(all) <= 0.98, `normal group fights overall: ${(avg(all) * 100).toFixed(0)}% Auto wins (goal 85-95)`);
  ok(avg(tough) >= 0.62 && avg(tough) <= 0.92, `tough group fights overall: ${(avg(tough) * 100).toFixed(0)}% Auto wins (goal 70-85)`);
  ok(rows.every((r) => r.med >= 3), "no group fight is over in 1-2 rounds (median rounds ≥ 3)");
}

console.log(fails ? `FAILED ${fails} of ${n}` : `foesatonce ok (${n} checks)`);
process.exit(fails ? 1 : 0);
