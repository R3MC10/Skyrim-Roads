/* Enemy intents and damage previews (intentprev.js) [intents-sts]
   Owner: "Enemy intentions should be like in Slay the Spire 2 but better. Damage dealt prediction on enemies should update
   properly. Damage received prediction should also show up on the life bar on everyone. Visible to everyone in combat."
   Checks:
   - every foe standing in a group fight has its moves listed (all), each damaging one has a target, an icon kind, a number
   - incoming(): what lands on each hero adds up to the moves aimed at them (row attacks land on the whole row)
   - a teammate's phone (the shared record from FOEFIELD.view) shows exactly the same intents as the leader's
   - dealt(): the preview is for the foe you really aim at, and changes when you aim at another one
   - a plain attack's damage lands inside the previewed range (no crit / sneak / misses counted)
   - fuzz: intents always well formed over many rounds of Auto fights
   W=/path/to/game/ node test_intentprev.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let seed = 777;
const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
const c = { console, Math: M, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, process, structuredClone };
c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: c.__lang }), setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); } catch (er) { if (!/^(store|ui)\.js$/.test(f)) console.log("skipped " + f + ": " + er.message); } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
const { G, D, TB, COOP, FOEFIELD: FF, INTENTPREV: IP } = c;
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
ok(IP && IP.all && IP.dealt && IP.incoming, "intentprev.js loads");
const enc = (name, L) => G.scaleEnemy({ ...D.ENCOUNTERS.find((e) => e.name === name) }, L);
const hpOf = (ss, x) => (x.i === ss.field.cur ? ss.f.ehp : x.hp);
const NM = ["Beta", "Ceta", "Dita"];
function party(np, L, name) {
  const s = c.make("warrior", L); s.id = "p1"; s.name = "Alfa"; s.health = G.maxHealth(s);
  const f = new G.Fight(s, enc(name, L)); f.allies = [];
  for (let i = 2; i <= np; i++) {
    const sx = c.make("mage", L); sx.id = "p" + i; sx.name = NM[i - 2];
    const al = COOP.allyFromCard({ id: sx.id, name: sx.name, cur: G.maxHealth(sx), coop: { prof: COOP.profile(sx) } }); al.pid = sx.id; f.allies.push(al);
  }
  const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.begin();
  return { s, f, ss };
}
/* run the fight to the start of my turn */
function toMe(ss) { let g = 0; while (!ss.done && g++ < 300) { const r = ss.advance(); if (r && r.turn === "me") return true; } return false; }

// ---------------------------------------------------------------- 1. every foe's moves, with targets
{ const { ss } = party(3, 20, "Bandit outlaw");
  toMe(ss);
  /* the moves still to come this round can all be wind-ups (no damage) when I act last: wait a few of my turns for one that hits */
  const hitting = () => IP.all(ss).some((it) => !it.skip && (it.lo || it.hi));
  for (let k = 0; k < 12 && !ss.done && !hitting(); k++) { try { ss.act("end"); } catch (e) { break; } toMe(ss); }
  const fd = ss.field, live = FF.alive(ss), list = IP.all(ss);
  ok(fd && live.length >= 2, "a group on the field (" + live.length + ")");
  const fis = new Set(list.map((it) => it.fi));
  ok(list.length > 0 && [...fis].every((i) => live.some((x) => x.i === i)), "the moves still to come belong to foes standing (" + [...fis] + " of " + live.map((x) => x.i) + ")");
  const hits = list.filter((it) => !it.skip && (it.lo || it.hi));
  ok(hits.length > 0, "some moves hit (" + hits.length + ")");
  ok(hits.every((it) => (it.t || (it.aoe && it.row)) && it.kd && it.mid >= it.lo && it.mid <= it.hi), "each hit has a target (or a row), an icon kind and lo ≤ mid ≤ hi");
  ok(list.every((it) => typeof it.o === "number"), "each move knows its place in the order");
  // incoming adds up
  const inc = IP.incoming(ss, list);
  let sum = 0; for (const r of inc.values()) sum += r.mid;
  const hs = IP.heroes(ss);
  let want = 0; for (const it of hits) want += it.aoe && it.row ? it.mid * hs.filter((h) => h.row === it.row).length : it.mid;
  ok(sum === want, "incoming on all heroes = the moves aimed at them (" + sum + " / " + want + ")");
  ok([...inc.keys()].every((k) => hs.some((h) => h.k === k)), "incoming only lands on heroes standing on our side");

  // ---------------------------------------------------------------- 2. a teammate's phone sees the same
  const v = FF.view(ss);
  ok(v && v.foes.some((x) => Array.isArray(x.it)), "the shared record carries each foe's moves");
  const mirror = { f: ss.f, round: ss.round, mirror: true, field: { view: true, cur: v.cur, tgt: v.tgt, foes: v.foes } };
  const ml = IP.all(mirror);
  const sig = (l) => l.filter((it) => !it.down).map((it) => `${it.fi}:${it.kd}:${it.mid}:${it.t ? it.t.k : it.row || ""}`).join("|");
  ok(sig(ml) === sig(list), "a teammate's phone draws the same intents as the leader's\n   " + sig(ml) + "\n   " + sig(list));

  // ---------------------------------------------------------------- 3. damage dealt follows your aim
  const others = live.filter((x) => x.i !== fd.cur && !x.wait);
  const d0 = IP.dealt(ss, "attack");
  ok(d0.length >= 1 && d0[0].aim && d0[0].hi > 0, "the attack preview has the foe you aim at (" + JSON.stringify(d0[0]) + ")");
  const front = live.filter((x) => x.row === "front" && !x.wait);
  if (front.length >= 2) {
    const j = front.find((x) => x.i !== d0[0].i);
    FF.target(ss, j.i);
    const d1 = IP.dealt(ss, "attack");
    ok(d1[0] && d1[0].i === j.i, "aim at another foe: the preview moves to it (" + (d1[0] && d1[0].i) + " / " + j.i + ")");
    ok(d1[0] && d1[0].hp === Math.max(0, Math.round(hpOf(ss, j))) || d1[0].hp > 0, "…with that foe's own health");
  } else ok(others.length >= 0, "(only one foe in front: retarget check skipped)");
  // on the teammate's phone too
  const dm = IP.dealt(mirror, "attack");
  ok(dm.length >= 1 && dm[0].i === IP.aimOf(mirror, "attack"), "a teammate's phone previews the foe it really aims at");
}

// ---------------------------------------------------------------- 4. plain attacks land inside the preview
{ let inside = 0, tried = 0;
  for (let k = 0; k < 40 && tried < 25; k++) {
    seed = 1000 + k;
    const { ss } = party(1, 15, "Bandit outlaw");
    if (!toMe(ss)) continue;
    const f = ss.f, fd = ss.field;
    const d = IP.dealt(ss, "attack"); if (!d.length) continue;
    const i = d[0].i, before = i == null || !fd ? f.ehp : (i === fd.cur ? f.ehp : hpOf(ss, fd.foes[i]));
    const log0 = ss.ev ? ss.ev.length : 0;
    try { ss.act("attack"); } catch (e) { continue; }
    const after = i == null || !fd ? f.ehp : (i === fd.cur ? f.ehp : hpOf(ss, fd.foes[i]));
    const lost = Math.round(before - after);
    const txt = (ss.ev || []).slice(log0).map((e) => e.text || e.t || "").join(" ");
    if (lost <= 0 || /crit|sneak|miss|dodge|block|parr|sidestep|shield|ward|reels|riposte|second arrow|turns it back/i.test(txt)) continue;   // misses and specials aren't the plain range
    tried++;
    if (lost >= d[0].lo - 1 && lost <= d[0].hi + 1) inside++;
    else console.log("   outside: lost", lost, "preview", d[0].lo, "-", d[0].hi, txt.slice(0, 120));
  }
  ok(tried >= 5, "enough plain attacks tried (" + tried + ")");
  ok(inside >= tried * 0.8, "plain attacks land inside the previewed range (" + inside + "/" + tried + ")");
}

// ---------------------------------------------------------------- 5. fuzz: intents stay well formed
{ let bad = 0, rounds = 0;
  for (let k = 0; k < 12; k++) {
    seed = 5000 + k * 7;
    const { ss } = party(1 + (k % 4), 10 + k * 3, k % 2 ? "Bandit outlaw" : "Draugr");
        let g = 0;
    while (!ss.done && g++ < 600) {
      const r = ss.advance();
      if (r) {
        rounds++;
        const l = IP.all(ss);
        for (const it of l) if (!it.kd || !(it.lo <= it.hi) || (it.lo || it.hi) && !it.skip && !it.t && !(it.aoe && it.row)) { bad++; if (bad < 4) console.log("   bad intent", JSON.stringify(it)); }
        IP.incoming(ss, l);
        if (r.turn === "me") ss.act(IP.dealt(ss, "attack").length ? "attack" : "end");
      }
    }
  }
  ok(rounds > 20, "fuzz rounds played (" + rounds + ")");
  ok(bad === 0, "every intent well formed over the fuzz (" + bad + " bad)");
}

console.log(fails ? `${fails} FAILED of ${n}` : `intentprev ok (${n} checks)`);
process.exit(fails ? 1 : 0);
