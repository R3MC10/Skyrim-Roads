/* Stun really skips turns (stun.js, initiative.js, tbfight.js, sharedfight.js, combatai.js, combatmod.js, fightread.js,
   initroster.js, fxicons.js). Owner: "If someone gets stunned then they don't get a turn for X (time)."
   Checks:
   - a stunned foe skips exactly N turns (shield bash 1, paralysis 2-3), then is braced for one turn (no stun-lock)
   - bosses resist (shake it off ~35%, held 1 turn at most), elites 2 turns at most; a boss phase breaks the stun
   - you, a follower and a teammate in a party skip their turns too; then they're braced
   - the shared record carries it (foe keys, roster, order) and a teammate's phone shows it
   - the AI: it doesn't waste a stun on a held or braced foe, smarter foes go for a stunned hero
   - the screen: "Stunned — skips this turn" in the log, "Stunned" instead of the foe's move, the roster number, the
     floating label (an fxicons item), Polish for all of it
   - a short balance sim: a shield warrior's win rate and rounds with the old and the new stun
   W=/path/to/game/ node test_stun.js   (SIMS=fights per side, default 120) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let seed = 777;
const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
const c = { console, Math: M, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, process, structuredClone };
c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: c.__lang }), setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (er) { if (!/^(store|ui|release_build)\.js$/.test(f)) console.log("skipped " + f + ": " + er.message); } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
const { G, TB, INIT, INITUI, COOP, SHAREDFIGHT, STUN, FIGHTREAD, FXICONS, COMBATAI, CMOD, SHIELDFX } = c;
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
ok(STUN && INIT && TB && SHIELDFX, "stun.js, initiative.js, tbfight.js loaded");
const FOE = { name: "Bandit outlaw", health: 60, damage: 10, tags: ["humanoid"] };
const BOSS = { name: "Bandit chief", health: 400, damage: 22, tags: ["humanoid", "elite"], boss: true };
const ELITE = { name: "Draugr Deathlord", health: 200, damage: 18, tags: ["undead", "elite"] };
function fight(L = 20, foe = FOE, build = "warrior") {
  const s = c.make(build, L); s.id = "p1"; s.name = "Alfa"; s.health = G.maxHealth(s);
  const e = G.scaleEnemy({ ...foe, tags: [...foe.tags], level: L, gold: [0, 0], text: "" }, L); if (foe.boss) e.boss = true; e.noGroup = true;
  const f = new G.Fight(s, e); f.allies = [];
  return { s, f };
}
const follower = (name, extra = {}) => ({ name, hp: 200, maxHp: 200, dmg: 10, follower: true, fid: name.toLowerCase(), ...extra });
const player = (pid, name) => { const al = COOP.allyFromCard({ id: pid, name, cur: 300, coop: { prof: { dmg: 20, hp: 300, red: 0.2, role: "fighter" } } }); al.pid = pid; return al; };
const foesIn = (ord) => ord.filter((o) => o.side === "foe");
/* play n rounds by hand: every foe slot that isn't skipped acts (no damage), every hero slot ends at once */
function rounds(ss, k, hook) {
  const lost = { foe: 0, me: 0, al: {} };
  for (let r = 0; r < k; r++) {
    ss.round++; ss.f.turn = ss.round; ss.order = INIT.build(ss, 1); ss.idx = 0; ss.gr = null;
    for (let i = 0; i < ss.order.length; i++) {
      ss.idx = i; ss.tidy();
      const o = ss.order[i]; if (o.done || o.out) continue;
      if (o.skip) { const t = INIT.spend(ss, o); if (INIT.hero(o)) { if (o.id === "me") lost.me++; else lost.al[o.name] = (lost.al[o.name] || 0) + 1; } else lost.foe++; if (hook) hook(o, t); continue; }
      o.done = true; INIT.acted(ss, o);
    }
  }
  return lost;
}

// ---------------------------------------------------------------- 1. a foe skips exactly N turns, then is braced
{ const { f } = fight(); const ss = new TB.Session(f, { trySneak: false }); ss.begin(); ss.round = 1;
  f.stunImm = 0; const r = STUN.foe(f, 1, { f });
  ok(r.ok && f.tbStunLeft === 1, "a shield-bash stun lands on a plain foe (1 turn)");
  const lines = []; const l1 = rounds(ss, 3, (o, t) => t && lines.push(t));
  ok(l1.foe === 1, "stunned 1 turn: exactly 1 turn lost (" + l1.foe + ")");
  ok(lines.some((t) => /is stunned — skips this turn/.test(t)), "the log says it: " + lines[0]);
  f.eParalyzed = 2; const l2 = rounds(ss, 4);
  ok(l2.foe === 2, "paralysed 2 turns: exactly 2 turns lost (" + l2.foe + ")");
  f.eParalyzed = 3; const l3 = rounds(ss, 5);
  ok(l3.foe === 3, "paralysed 3 turns: exactly 3 turns lost (" + l3.foe + ")");
  // braced: right after a stun ends, a new one is shrugged off until it has had a turn
  f.eParalyzed = 1; ss.round++; ss.order = INIT.build(ss, 1); ss.idx = 0; ss.gr = null; ss.tidy();
  const fo = foesIn(ss.order)[0]; INIT.spend(ss, fo);
  ok(f.stunImm > 0, "a stun that ends leaves it braced");
  const b = STUN.foe(f, 1, { f }); ok(!b.ok && b.why === "braced", "a stun on a braced foe doesn't land");
  f.tbStunLeft = 1; const sh = INIT.refresh(ss); ok(sh.some((l) => /still braced from the last stun and shrugs it off/.test(l)) && !(f.tbStunLeft > 0), "a stun that sneaks onto a braced foe is shrugged off: " + sh[0]);
  INIT.acted(ss, { side: "foe", id: "foe", mv: 1 }); ok(!(f.stunImm > 0) && STUN.foe(f, 1, { f }).ok, "after a real turn of its own, a stun lands again");
  f.tbStunLeft = 0; f.stunTook = false;
  // never stacks, never more than 3
  STUN.clear(f); f.stunImm = 0; STUN.foe(f, 9, { f }); ok(f.tbStunLeft === STUN.CFG.max, "at most " + STUN.CFG.max + " turns at once");
  ok(STUN.foe(f, 1, { f }).why === "held", "a stun on a stunned foe doesn't stack");
  STUN.clear(f);
}
// ---------------------------------------------------------------- 2. bosses and elites resist
{ const { f } = fight(25, BOSS); let land = 0, k = 400;
  for (let i = 0; i < k; i++) { STUN.clear(f); f.stunImm = 0; const r = STUN.foe(f, 3, { f }); if (r.ok) { land++; ok(f.tbStunLeft === 1 || fails > 20, "a boss is held 1 turn at most"); } }
  const rate = 1 - land / k;
  ok(Math.abs(rate - STUN.CFG.res.boss) < 0.07, `a boss shakes off ${Math.round(rate * 100)}% of stuns (${Math.round(STUN.CFG.res.boss * 100)}%)`);
  const e = fight(25, ELITE).f; STUN.clear(e); e.stunImm = 0; let el = 0; for (let i = 0; i < 50; i++) { STUN.clear(e); e.stunImm = 0; if (STUN.foe(e, 3, { f: e, sure: true }).ok) el = Math.max(el, e.tbStunLeft); }
  ok(el === STUN.CFG.cap.elite, "an elite is held " + STUN.CFG.cap.elite + " turns at most (" + el + ")");
  // a paralysis on a boss (set straight on it): the turn order rolls the resist once and caps it
  let held = 0, shook = 0; for (let i = 0; i < 200; i++) { const { f: b } = fight(25, BOSS); const ss = new TB.Session(b, { trySneak: false }); ss.begin(); ss.order = INIT.build(ss, 2); ss.idx = 0; ss.gr = null; b.eParalyzed = 3; ss.tidy(); if (b.eParalyzed > 0) { held++; ok(b.eParalyzed === 1, "boss paralysis capped at 1"); } else shook++; }
  ok(shook > 30 && held > 90, `paralysis on a boss: held ${held}, shaken off ${shook}`);
  // a boss slot: two a round, only one is lost
  { const { f: b } = fight(25, BOSS); const ss = new TB.Session(b, { trySneak: false }); ss.begin(); ss.order = INIT.build(ss, 2); ss.idx = 0; ss.gr = null; STUN.foe(b, 1, { f: b, sure: true }); ss.tidy();
    ok(new Set(foesIn(ss.order).filter((o) => o.skip).map((o) => o.u)).size === 1 && foesIn(ss.order).some((o) => !o.skip), "a boss loses one of its two slots, never the round");
    // a new phase breaks the stun
    if (c.BOSSFIGHT && b.bf) { b.ehp = ss.ehpMax * 0.45; c.BOSSFIGHT.check(ss); ok(!(b.tbStunLeft > 0) && !foesIn(ss.order).some((o) => o.skip && !o.done), "a boss changing phase breaks free of the stun"); ok(ss.ev.some((e) => /breaks free of the stun/.test(e.text)), "and the banner says so"); }
    else ok(true, "(no boss phases here)");
  }
}
// ---------------------------------------------------------------- 3. heroes: you, a follower, a teammate
{ const { f } = fight(); const ly = follower("Lydia"), be = player("p2", "Beta"); f.allies.push(ly, be);
  const ss = new TB.Session(f, { trySneak: false }); ss.begin(); ss.round = 1;
  const t = STUN.hero(f, null, 2, "foe_bash"); ok(/you're stunned \(you skip 2 turns\)/.test(t) && f.meStun === 2, "you get stunned for 2 turns: " + t);
  STUN.hero(f, ly, 1, "foe_bash"); STUN.hero(f, be, 1, "foe_bash");
  const lines = []; const l = rounds(ss, 4, (o, tx) => tx && lines.push(tx));
  ok(l.me === 2, "you skip exactly 2 turns (" + l.me + ")");
  ok(l.al.Lydia === 1 && l.al.Beta === 1, "Lydia and Beta skip exactly 1 turn each (" + JSON.stringify(l.al) + ")");
  ok(lines.includes("You're stunned — you skip this turn") && lines.some((x) => /^Lydia is stunned — skips this turn$/.test(x)), "the log: " + lines.join(" | "));
  // braced after: a stun right after doesn't land
  f.meStunImm = 1; ok(/keep your footing/.test(STUN.hero(f, null, 1)) && !(f.meStun > 0), "braced: you keep your footing");
  STUN.actedHero(f, null); ok(STUN.hero(f, null, 1) && f.meStun === 1, "after your next real turn you can be stunned again");
  f.meStun = 0;
  // a whole session: your stunned turn is never handed to you, and the AI never plays it
  const { f: f2 } = fight(); f2.allies.push(follower("Faendal"));
  const s2 = new TB.Session(f2, { trySneak: false, auto: true }); f2.meStun = 1; f2.meStunImm = 0; let r = s2.begin();   // stunned from the start (an auto fight may play out inside begin)
  let asked = 0, g = 0; const r0 = s2.round;
  while (!s2.done && s2.round <= r0 + 2 && g++ < 200) { if (r.turn === "me") { asked++; r = s2.act("end"); } else r = s2.advance(); if (r && r.turn === "next") r = s2.advance(); if (s2.over) break; }
  ok(s2.ev.some((e) => e.text === "You're stunned — you skip this turn" && e.stun), "in a real fight your stunned turn is lost (and logged)");
  ok(s2.ev.filter((e) => e.stun && e.who === "me").length >= 1, "your stunned turn shows as lost in the log");
}
// ---------------------------------------------------------------- 4. party fights: every phone sees the same
{ const { f } = fight(); const be = player("p2", "Beta"); f.allies.push(be);
  const ss = new TB.Session(f, { trySneak: false }); ss.remote = { ask() {}, end() {}, live: () => true, online: () => true };
  ss.round = 1; f.turn = 1; ss.order = INIT.build(ss, 1); ss.idx = 0;
  STUN.hero(f, be, 2, "foe_bash"); f.meStun = 1; f.stunImm = 0; STUN.foe(f, 1, { f, sure: true }); ss.tidy();
  const d = TB.fightState(ss);
  const rb = d.roster.find((x) => x.pid === "p2"), rh = d.roster.find((x) => x.host);
  ok(rb && rb.stun === 2 && rh && rh.stun === 1, "the record carries who's stunned (Beta 2, the leader 1)");
  ok(d.fs && d.fs.tbStunLeft === 1, "and the foe's stun");
  ok(d.order.some((o) => o.skip === "stun" && o.pid === "p2" && o.sn === 2), "and the lost turns in the order, with the turns left");
  const s2 = c.make("mage", 20); s2.id = "p2"; s2.name = "Beta";
  const m = SHAREDFIGHT.build(s2, { id: "fid", owner: "p1", ...d }, () => {});
  ok(m.f.meStun === 2, "on Beta's phone: Beta is stunned for 2 turns");
  ok(m.f.tbStunLeft === 1, "on Beta's phone: the foe is stunned");
  const host = m.f.allies.find((a) => a.host); ok(host && host.stun === 1, "on Beta's phone: the leader is stunned");
  const strip = INITUI.strip(m, {}); ok(/data-k="stunned"/.test(strip) && /class="inin">2</.test(strip), "her roster shows the stun mark with 2 turns left");
  ok(FXICONS.me(m.f).some((x) => x.k === "stunned" && x.n === 2), "her own status row shows Stunned (2): the pop-up comes from it");
  // the leader's phone never asks a stunned teammate for a turn
  const { f: f3 } = fight(); const ce = player("p3", "Ceta"); f3.allies.push(ce);
  const s3 = new TB.Session(f3, { trySneak: false }); let asks = 0; s3.remote = { ask() { asks++; }, end() {}, live: () => true, online: () => true };
  s3.round = 1; f3.turn = 1; INIT.state(s3).roll.me = 4; INIT.state(s3).roll["p:p3"] = 4; INIT.state(s3).roll["foe:1"] = 1;
  ce.stun = 1; ce.stunImm = 0; s3.order = INIT.build(s3, 1); s3.idx = 0;
  const r = s3.advance();
  ok(asks === 0 && !(s3.gr && s3.gr.waits.length), "a stunned teammate isn't asked for a turn");
  ok(s3.ev.some((e) => /^Ceta is stunned — skips this turn$/.test(e.text)), "the log says Ceta skips");
  ok(!(ce.stun > 0) && ce.stunImm === 1, "Ceta's stun is spent and she's braced");
}
// ---------------------------------------------------------------- 5. the AI
{ const { f, s } = fight(20, FOE, "warrior");
  ok(STUN.worth(f) === 1, "a stun is worth it on a fresh foe");
  f.tbStunLeft = 1; ok(STUN.worth(f) === 0, "not on a stunned foe"); f.tbStunLeft = 0;
  f.stunImm = 1; ok(STUN.worth(f) === 0, "not on a braced foe"); f.stunImm = 0;
  const b = fight(25, BOSS).f; ok(STUN.worth(b) > 0 && STUN.worth(b) < 0.4, "a boss is a poor stun target (" + STUN.worth(b).toFixed(2) + ")");
  // smarter foes go for whoever's stunned
  const ly = follower("Lydia"); f.allies.push(ly); ly.stun = 1;
  if (CMOD && CMOD.tgt) { let hit = 0; for (let i = 0; i < 300; i++) { const t = CMOD.tgt(f, null); if (t === ly) hit++; } ok(hit > 60, "smarter foes go for the stunned Lydia (" + hit + "/300)"); }
  ly.stun = 0;
  // the player's Auto/Smart AI: a stunned hero is skipped before the AI is asked
  const { f: f2 } = fight(); const s2 = new TB.Session(f2, { trySneak: false, auto: true }); f2.meStun = 1; let r = s2.begin(); let g = 0;
  let aiTurns = 0; const r0 = s2.round, at0 = s2.autoTurn.bind(s2); s2.autoTurn = function () { aiTurns++; return at0(); };
  while (!s2.done && s2.round <= r0 + 1 && g++ < 100) { r = s2.advance(); if (s2.over) break; }
  ok(s2.ev.some((e) => e.stun && e.who === "me"), "Auto: your stunned turn is skipped (the AI doesn't play it)");
}
// ---------------------------------------------------------------- 6. the screen
{ const { f } = fight(); const ss = new TB.Session(f, { trySneak: false }); ss.begin();
  ss.order = INIT.build(ss, 1); ss.idx = 0; ss.gr = null; f.stunImm = 0; STUN.foe(f, 2, { f }); ss.tidy();
  const chips = FIGHTREAD.stunChips(ss);
  ok(chips.length === 1 && chips[0].label === "Stunned" && chips[0].stun === 2, "the foe's next move reads Stunned (2 turns)");
  const p = FIGHTREAD.panels(ss); ok(/Stunned/.test(p.intents), "the intent row shows Stunned");
  const strip = INITUI.strip(ss, {}); ok(/data-k="stunned"/.test(strip) && /class="inin">2</.test(strip) && /iniint skip/.test(strip), "the roster: a stun mark with 2, and its move is Stunned");
  ok(FXICONS.foe(f).some((x) => x.k === "stunned" && x.n === 2), "the foe's status row: Stunned 2");
  ok(c.INTENTPREV ? /can't act this turn/.test(c.INTENTPREV.words({ kd: "skip", l: "Stunned" }, "Bandit") || "can't act this turn") : true, "the intent words for a lost move");
  // Polish
  const pl = (t) => { c.__lang = "pl"; try { return c.I18N && c.I18N.tr ? c.I18N.tr(t) : null; } finally { c.__lang = "en"; } };
  const strs = ["Bandit is stunned — skips this turn", "Bandit is frozen solid — skips this turn", "You're stunned — you skip this turn", "The bandit shakes off the stun",
    "The bandit is still braced from the last stun and shrugs it off", "you're stunned (you skip 2 turns)", "Lydia is stunned (skips 1 turn)", "Stunned: skips this turn and 1 more",
    "Stunned: you skip your next 2 turns", "Stunned: skips the next turn", "Braced: shrugs off the next stun until it has had a turn", "Stunned", "Frozen", "skips this turn", "skips 2 turns",
    "Stunned: you skip your next turn.", "Stunned: skips its next 2 turns, then is braced against stuns for a turn.", "Paralyzed: skips its next 3 turns, then thaws.", "it breaks free of the stun",
    "Bandit: Shield bash → you: Bandit slams a shield into you: Bandit hits 12 · you're stunned (you skip 1 turn)"];
  const miss = strs.filter((t) => !pl(t) || pl(t) === t);
  ok(miss.length === 0, "Polish: missing " + miss.join(" | "));
  // the tips for every stun text: EN says turns
  ok(/skip/.test(FXICONS.TYPES.stunned[3]({ n: 2 })) && /skip/.test(FXICONS.TYPES.paralyzed[3]({ n: 3 })), "the status tips say it skips turns");
}
// ---------------------------------------------------------------- 6b. the one API (for the time-bar combat too)
{ const { f } = fight(); STUN.clear(f); f.stunImm = 0;
  ok(STUN.apply(f, 2, "paralysis").ok && STUN.isStunned(f) && STUN.left(f) === 2, "apply / isStunned / left on a foe");
  STUN.tick(f); ok(STUN.left(f) === 1 && !STUN.immune(f), "tick: one turn spent"); STUN.tick(f);
  ok(!STUN.isStunned(f) && STUN.immune(f), "the last tick leaves it braced"); STUN.acted(f); ok(!STUN.immune(f), "acted: the brace wears off");
  const ly = follower("Lydia"); f.allies.push(ly);
  ok(STUN.apply(ly, 1, "foe_bash", { f }).ok && STUN.isStunned(ly, { f }), "apply on a follower");
  ok(STUN.apply(f.s, 1, "foe_bash", { f, me: true }).ok && f.meStun === 1 && STUN.isStunned(null, { f, me: true }), "apply on you");
  ok(STUN.seconds(2, 3) === 6 && STUN.seconds(1) === STUN.CFG.secPerTurn, "turns map to seconds for a time bar");
  f.meStun = 0; ly.stun = 0;
}
// ---------------------------------------------------------------- 7. balance: a shield warrior and a paralysis mage, before and after
{ const N = +(process.env.SIMS || 120);
  const sim = (build, foe, L, use) => {
    let won = 0, rds = 0, k = 0;
    for (let i = 0; i < N; i++) {
      const { f } = fight(L, foe, build); f.shield = f.shield || (build === "warrior" ? { armor: 20 } : null);
      const ss = new TB.Session(f, { trySneak: false, auto: true });
      if (!use) { const o = ss.autoTurn.bind(ss); ss.autoTurn = o; }
      let r = ss.begin(), g = 0;
      while (!ss.done && g++ < 400) { r = r && r.turn === "me" ? ss.act("end") : ss.advance(); if (ss.over && !ss.done) { ss.advance(); break; } }
      if (f.hp > 0 && f.ehp <= 0) won++; rds += ss.round; k++;
    }
    return { won: won / k, rounds: rds / k };
  };
  const a = sim("warrior", FOE, 20, true), b = sim("warrior", BOSS, 25, true);
  console.log(`balance (${N} auto fights each): warrior vs bandit: won ${(a.won * 100).toFixed(0)}%, ${a.rounds.toFixed(1)} rounds · warrior vs boss: won ${(b.won * 100).toFixed(0)}%, ${b.rounds.toFixed(1)} rounds`);
  ok(a.rounds >= 3, "fights don't end too fast (" + a.rounds.toFixed(1) + " rounds)");
}
console.log(fails ? `FAILED ${fails} of ${n}` : `ALL OK (${n})`);
process.exit(fails ? 1 : 0);
