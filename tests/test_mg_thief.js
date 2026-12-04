/* test_mg_thief.js: the thief mini-games (mg_thief.js, mini-game rework part 2). W=/path/to/game/ node test_mg_thief.js
   Checks: every lock mechanism at every level is solvable by a careful hand and replays exactly; the rules do what the
   game says (binding order, overset jams and resets, too light / too stiff tension, spool false sets, wafers in any
   order, wards, rune gates); a careful, patient player never snaps a pick (only bad technique does) and the bend eases
   at rest; the model average player opens as many locks as the old roll on fresh locks (calibration holds); a careful
   pickpocket is never caught, noise comes from speed, cloth, leather, weight and the glance; the pocket calibration
   holds; perks (old ids) have real effects; Polish exists for the new words; no clock anywhere. */
const __GAME = process.env.W || require("path").join(__dirname, "../game/");
const fs = require("fs"), vm = require("vm");
const W = __GAME;
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, URLSearchParams, RegExp };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "immerse.js", "mgcore.js", "mg_thief.js", "lockgame.js", "pickgame.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
c.__src = fs.readFileSync(W + "mg_thief.js", "utf8");
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const T = MGTHIEF, C = MGCORE, rng = C.rng;
// a careful hand: knows the lock by feel (finds the binding pin, stops in the band, eases on false sets), rests often
function careful(st) {
  const send = (e) => T.lockInput(st, e);
  let g = 0;
  if (st.pins) {
    send(["t", st.tLo + (st.spoolMax - st.tLo) * 0.5 + 0.001]);
    if (st.mech !== "spool") send(["t", (st.tLo + st.tHi) / 2]);
    while (!st.over && g++ < 200) {
      const b = st.mech === "wafer" ? st.pins.findIndex((p) => p.state !== "set") : T.bindIdx(st);
      const P = st.pins[b]; send(["x", b]);
      for (let v = 0.02; v < P.h; v += 0.02) send(["l", v]);
      send(["l", P.h]); send(["r"]); send(["z", 4000]);
    }
  } else if (st.mech === "warded") {
    for (const Wd of st.wards) { send(["m", Wd.at - 0.03, Wd.g]); send(["m", Wd.at + 0.03, Wd.g]); }
    send(["m", 0.97, 0.5]); send(["m", 0.97, 1]);
  } else while (!st.over && g++ < 50) { send(["a", st.rings[st.cur].gate]); send(["s"]); }
  return st;
}
// 1. every mechanism at every level: solvable, no picks lost, replays exactly
for (const mech of T.MECHS) for (let tier = 0; tier < 5; tier++) {
  let solved = 0, broke = 0, rep = 0;
  for (let i = 0; i < 25; i++) {
    const cfg = { mech, n: T.COUNT[mech][tier], tolMul: 0.5, picks: 3 }, seed = 1000 + i * 31 + tier;
    const evs = []; const st = T.lockMake(seed, cfg), orig = T.lockInput;
    // record the careful hand's inputs, then replay them on a fresh lock
    const rec = T.lockMake(seed, cfg); const keep = []; const send0 = (e) => { keep.push(e); T.lockInput(rec, e); };
    careful(st);
    if (st.opened) solved++; broke += st.broken;
    const again = T.lockMake(seed, cfg); careful(again);
    if (again.opened === st.opened && again.broken === st.broken && JSON.stringify(T.progress(again)) === JSON.stringify(T.progress(st))) rep++;
  }
  ok(solved === 25 && broke === 0, mech + " tier " + tier + ": a careful hand opens every lock, no picks lost (" + solved + "/25, " + broke + " broken)");
  ok(rep === 25, mech + " tier " + tier + ": the same seed and inputs give the same lock");
}
ok(T.mechFor({ tier: 0 }) === "warded" && T.mechFor({ tier: 1 }) === "wafer" && T.mechFor({ tier: 2 }) === "pin" && T.mechFor({ tier: 3 }) === "spool" && T.mechFor({ tier: 4 }) === "rune", "one mechanism per lock level");
ok(T.mechFor({ tier: 2, face: "dwemer" }) === "rune" && T.mechFor({ tier: 3, face: "nordic" }) === "rune" && T.mechFor({ tier: 1, face: "dwemer" }) === "wafer", "old Nordic and Dwemer locks are rune locks from Adept up");
ok(T.mechFor({ tier: 0, mech: "rune" }) === "rune", "a caller can ask for a mechanism (heist vaults: rune safes)");
// 2. pins: the rules
{ const st = T.lockMake(77, { mech: "pin", n: 5, tolMul: 1, picks: 3 });
  const b = st.order[0], other = st.order[1], P = st.pins[b];
  T.lockInput(st, ["t", st.tLo * 0.5]); T.lockInput(st, ["x", b]); T.lockInput(st, ["l", P.h]); T.lockInput(st, ["r"]);
  ok(P.state === "down" && P.lift === 0, "too little tension: nothing binds, nothing sets");
  T.lockInput(st, ["t", (st.tLo + st.tHi) / 2]);
  T.lockInput(st, ["x", other]); T.lockInput(st, ["l", st.pins[other].h]); T.lockInput(st, ["r"]);
  ok(st.pins[other].state === "down" && st.bend === 0, "a pin out of binding order springs back, no wear");
  T.lockInput(st, ["x", b]); for (let v = 0.05; v < P.h; v += 0.05) T.lockInput(st, ["l", v]); T.lockInput(st, ["l", P.h]);
  ok(P.near && st.fx.some((e) => e.k === "near"), "the binding pin at the line: you feel it (near)");
  T.lockInput(st, ["r"]);
  ok(P.state === "set" && st.fx.some((e) => e.k === "set") && st.bend > 0, "let go on the line: it sets (and lifting bent the pick a little)");
  const b2 = T.bindIdx(st); ok(b2 === st.order[1], "the next pin in the order binds now");
  T.lockInput(st, ["x", b2]); T.lockInput(st, ["l", Math.min(1, st.pins[b2].h + 0.25)]);
  ok(st.pins[b2].state === "jam", "lift past the line: overset, it jams");
  const d0 = st.dmg; T.lockInput(st, ["l", 1]); ok(st.dmg > d0, "pushing a jammed pin damages the pick");
  T.lockInput(st, ["r"]); ok(st.pins[b2].state === "jam" && T.bindIdx(st) === b2, "a jammed pin stays stuck and blocks the rest");
  T.lockInput(st, ["t", 0]); ok(st.pins.every((p) => p.state === "down") && st.fx.some((e) => e.k === "drop"), "let the tension off: every pin drops (set ones too)");
  const sz = T.lockMake(77, { mech: "pin", n: 5, tolMul: 1, picks: 3 });
  T.lockInput(sz, ["t", Math.min(1, sz.tHi + 0.1)]); T.lockInput(sz, ["x", sz.order[0]]); T.lockInput(sz, ["l", 0.6]);
  ok(sz.pins[sz.order[0]].lift <= 0.15 && sz.dmg > 0.3, "too much tension: the binding pin seizes and forcing it hurts the pick"); }
// heavier tension = wider band (a stance), but more bend per lift
{ const st = T.lockMake(5, { mech: "pin", n: 4, tolMul: 1, picks: 3 });
  T.lockInput(st, ["t", st.tLo + 0.001]); const lo = T.bandOf(st); T.lockInput(st, ["t", st.tHi - 0.001]); const hi = T.bandOf(st);
  ok(hi > lo * 1.5, "heavier tension sets more readily (" + lo.toFixed(3) + " → " + hi.toFixed(3) + ")");
  const a = T.lockMake(5, { mech: "pin", n: 4, tolMul: 1, picks: 3 }), b = T.lockMake(5, { mech: "pin", n: 4, tolMul: 1, picks: 3 });
  T.lockInput(a, ["t", a.tLo + 0.01]); T.lockInput(b, ["t", b.tHi - 0.01]);
  for (const s of [a, b]) { T.lockInput(s, ["x", s.order[0]]); T.lockInput(s, ["l", s.pins[s.order[0]].h * 0.8]); }
  ok(b.bend > a.bend, "...and bends the pick faster"); }
// spools: false set with full tension, through with eased tension
{ let seen = 0;
  for (let sd = 1; sd < 40 && !seen; sd++) {
    const st = T.lockMake(sd, { mech: "spool", n: 5, tolMul: 1, picks: 3 });
    const b = st.order[0], P = st.pins[b]; if (!P.spool) continue;
    T.lockInput(st, ["t", st.tHi - 0.01]); T.lockInput(st, ["x", b]); T.lockInput(st, ["l", P.spoolAt + 0.05]);
    ok(P.state === "false" && P.lift === P.spoolAt, "a spool with full tension: a false set");
    const d0 = st.dmg; T.lockInput(st, ["l", P.h]); ok(st.dmg > d0 && P.state === "false", "forcing a false set bends the pick, it doesn't go");
    T.lockInput(st, ["t", st.tLo + (st.spoolMax - st.tLo) * 0.5]); T.lockInput(st, ["l", P.spoolAt + 0.05]);
    ok(P.state === "down" && P.passed, "eased tension: it lifts through the spool");
    T.lockInput(st, ["l", P.h]); T.lockInput(st, ["r"]); ok(P.state === "set", "...and sets at the line");
    seen++;
  }
  ok(seen, "found a lock whose first pin is a spool"); }
// wafers: any order
{ const st = T.lockMake(9, { mech: "wafer", n: 4, tolMul: 1, picks: 3 });
  T.lockInput(st, ["t", (st.tLo + st.tHi) / 2]);
  const order = [3, 1, 0, 2]; for (const i of order) { T.lockInput(st, ["x", i]); T.lockInput(st, ["l", st.pins[i].h]); T.lockInput(st, ["r"]); }
  ok(st.opened, "wafers set in any order");
  const s2 = T.lockMake(9, { mech: "wafer", n: 4, tolMul: 1, picks: 3 }); T.lockInput(s2, ["t", (s2.tLo + s2.tHi) / 2]); T.lockInput(s2, ["x", 0]); T.lockInput(s2, ["l", 1]);
  ok(s2.dmg > 0 && s2.fx.some((e) => e.k === "skip"), "lifting a wafer past its notch skips and wears the pick"); T.lockInput(s2, ["r"]); ok(s2.pins[0].state === "down", "...and it doesn't set"); }
// wards
{ const st = T.lockMake(4, { mech: "warded", n: 3, tolMul: 1, picks: 3 }), w0 = st.wards[0];
  T.lockInput(st, ["m", w0.at + 0.05, w0.g > 0.5 ? 0 : 1]);
  ok(st.d < w0.at && st.dmg >= 0.2 && st.fx.some((e) => e.k === "ward"), "outside the gap: the tip stops against the ward and the pick jars");
  const d0 = st.dmg; T.lockInput(st, ["m", w0.at + 0.05, w0.g > 0.5 ? 0 : 1]); ok(st.dmg > d0 && st.dmg < d0 + 0.2, "keeping on pushing wears it, a little at a time");
  T.lockInput(st, ["m", w0.at - 0.1, w0.g]); T.lockInput(st, ["m", w0.at + 0.05, w0.g]); ok(st.d > w0.at, "through the gap it passes"); }
// rune rings
{ const st = T.lockMake(12, { mech: "rune", n: 3, tolMul: 1, picks: 3 }), R = st.rings[0];
  ok(st.rings.every((r) => C.angDiff(r.a, r.gate) >= 50), "no ring starts on its gate");
  T.lockInput(st, ["a", R.gate + 30]); const far = T.runeFeel(st); T.lockInput(st, ["a", R.gate + 3]); const near = T.runeFeel(st);
  ok(near > far && near > 0.85, "the rune warms up as the gate nears (" + far.toFixed(2) + " → " + near.toFixed(2) + ")");
  T.lockInput(st, ["a", R.gate + 30]); T.lockInput(st, ["s"]); ok(!R.set && st.dmg > 0.3, "a press off the gate slips the stylus");
  T.lockInput(st, ["a", R.gate]); T.lockInput(st, ["s"]); ok(R.set && st.cur === 1, "on the gate it drops in; the next ring");
  const wide = T.lockMake(12, { mech: "rune", n: 3, tolMul: 1, picks: 3, wide: true }); T.lockInput(wide, ["a", wide.rings[0].gate + 60]); const st2 = T.lockMake(12, { mech: "rune", n: 3, tolMul: 1, picks: 3 }); T.lockInput(st2, ["a", st2.rings[0].gate + 60]);
  ok(T.runeFeel(wide) > 0 && T.runeFeel(st2) === 0, "Dwemer Lore: gates warm up from twice as far"); }
// 3. picks: bend eases at rest; snapping only from bad technique; Unbreakable never; the old fix kept
{ const st = T.lockMake(21, { mech: "pin", n: 5, tolMul: 1, picks: 3 }); T.lockInput(st, ["t", (st.tLo + st.tHi) / 2]);
  const b = st.order[0]; T.lockInput(st, ["x", b]);
  for (let k = 0; k < 12; k++) { T.lockInput(st, ["l", st.pins[b].h * 0.9]); T.lockInput(st, ["r"]); T.lockInput(st, ["x", b]); }
  const bent = st.bend; ok(bent > 0.3 && st.broken === 0 && st.fx.some((e) => e.k === "groan"), "lifting again and again bends the pick till it groans, but a bend alone never snaps it (" + bent.toFixed(2) + ")");
  T.lockInput(st, ["z", 1000]); ok(st.bend < bent && st.bend > 0, "a second at rest takes some of the bend out");
  T.lockInput(st, ["z", 4000]); ok(st.bend === 0, "a few seconds at rest: a straight pick again"); }
{ const st = T.lockMake(22, { mech: "pin", n: 5, tolMul: 1, picks: 3 }); T.lockInput(st, ["t", st.tHi + 0.2]);
  let snaps = 0; for (let k = 0; k < 60 && !st.over; k++) { const b0 = st.broken; T.lockInput(st, ["x", T.bindIdx(st)]); T.lockInput(st, ["l", 1]); T.lockInput(st, ["r"]); T.lockInput(st, ["z", 5000]); if (st.broken > b0) snaps++; }
  ok(st.over && !st.opened && snaps === 3 && st.picks === 0, "forcing seized pins snaps pick after pick, even with rests (damage stays)");
  const u = T.lockMake(22, { mech: "pin", n: 5, tolMul: 1, picks: 3, unb: true }); T.lockInput(u, ["t", u.tHi + 0.2]);
  for (let k = 0; k < 60; k++) { T.lockInput(u, ["x", T.bindIdx(u)]); T.lockInput(u, ["l", 1]); T.lockInput(u, ["r"]); }
  ok(!u.over && u.broken === 0, "Unbreakable: it groans but never snaps"); }
{ let snapped = 0; for (const mech of T.MECHS) for (let i = 0; i < 20; i++) { const st = careful(T.lockMake(500 + i, { mech, n: T.COUNT[mech][4], tolMul: 0.3, picks: 3 })); snapped += st.broken; }
  ok(snapped === 0, "careful, patient technique never snaps a pick, even on narrow bands (" + snapped + ")"); }
// 4. calibration: the model average player on FRESH locks opens about as often as the old roll (picks count)
{ const rows = []; let worst = 0;
  for (const [mech, tier] of [["warded", 0], ["wafer", 1], ["pin", 2], ["spool", 3], ["rune", 4]]) for (const ch of [0.25, 0.5, 0.8]) for (const picks of [2, 3]) {
    const k = T.calLock(mech, T.COUNT[mech][tier], ch, picks), rnd = rng(99 + tier); let won = 0; const N = 300;
    for (let i = 0; i < N; i++) { const st = T.lockMake(777777 + i * 104729 + tier, { mech, n: T.COUNT[mech][tier], tolMul: k, picks }); T.simLock(st, 0.5, rnd); if (st.opened) won++; }
    const want = T.oldOdds(ch, picks), got = won / N; worst = Math.max(worst, Math.abs(got - want));
    if (picks === 3) rows.push(mech + " " + ch + ": old " + want.toFixed(2) + " game " + got.toFixed(2) + " (k " + k.toFixed(2) + ")");
  }
  console.log(rows.join(" | "));
  ok(worst <= 0.09, "average player within 9 points of the old odds on fresh locks (worst " + worst.toFixed(3) + ")"); }
{ const k1 = T.calLock("pin", 5, 0.3, 3), k2 = T.calLock("pin", 5, 0.8, 3); ok(k2 > k1, "better odds (skill, perks) = wider bands (" + k1.toFixed(2) + " → " + k2.toFixed(2) + ")"); }
{ // a skilled hand does better than average, a clumsy one worse
  const k = T.calLock("pin", 5, 0.5, 3), rate = (sk) => { const rnd = rng(5); let w = 0; for (let i = 0; i < 200; i++) { const st = T.lockMake(3000 + i, { mech: "pin", n: 5, tolMul: k, picks: 3 }); T.simLock(st, sk, rnd); if (st.opened) w++; } return w / 200; };
  const lo = rate(0.2), mid = rate(0.5), hi = rate(0.85); ok(hi > mid && mid > lo, "good hands do better (" + lo.toFixed(2) + " < " + mid.toFixed(2) + " < " + hi.toFixed(2) + ")"); }
// 5. lockCfg from the save: skill + perks
{ const s = G.newSave("Lk", "Lk", "nord"); s.skills.Lockpicking.lvl = 30;
  const a = T.lockCfg(Object.assign({ tier: 2, picks: 3, chance: G.lockChance(s, 2) }, T.lockPerks(s)));
  s.skills.Lockpicking.lvl = 80; const b = T.lockCfg(Object.assign({ tier: 2, picks: 3, chance: G.lockChance(s, 2) }, T.lockPerks(s)));
  ok(b.tolMul > a.tolMul, "more Lockpicking: wider bands");
  s.perks = s.perks || {}; s.perks.steady_pick = 2; const pk = T.lockPerks(s);
  ok(Math.abs(pk.feel - 0.3) < 1e-9, "Steady Pick rank 2 reads lockfeel 0.3");
  const c2 = T.lockCfg(Object.assign({ tier: 2, picks: 3, chance: G.lockChance(s, 2) }, pk)); const st0 = T.lockMake(1, b), st1 = T.lockMake(1, c2);
  ok(st1.tol > st0.tol * 1.25 && st1.smax > st0.smax * 1.45, "Steady Pick: wider bands, a pick that bends longer");
  ok(!pk.mark, "no Quick Hands: nothing marked"); s.perks.quick_hands = 1; ok(T.lockPerks(s).mark, "Quick Hands marks the binding pin (lockmark)");
  s.perks.dwemer_lore = 1; ok(T.lockPerks(s).wide, "Dwemer Lore widens the rune gates' warmth"); }
const tree = PERKS.TREES.Lockpicking.map((p) => p[0]);
for (const id of ["novice_locks", "apprentice_locks", "adept_locks", "expert_locks", "master_locks", "unbreakable", "quick_hands", "wax_key", "wayfarers_nose", "dwemer_lore", "steady_pick"]) ok(tree.includes(id), "old perk kept: " + id);
for (const id of ["light_fingers", "night_thief", "cutpurse", "extra_pockets", "misdirection"]) ok(PERKS.TREES.Pickpocket.some((p) => p[0] === id), "old perk kept: " + id);
ok(/mini-game|lockpicking game/.test(PERKS.BY_ID.quick_hands.desc) && /pickpocket game/.test(PERKS.BY_ID.cutpurse.desc) && /pickpocket game/.test(PERKS.BY_ID.misdirection.desc) && /Rune locks/.test(PERKS.BY_ID.dwemer_lore.desc), "the perks say what they do in the games");
ok(/set band/.test(PERKS.BY_ID.steady_pick.desc), "Steady Pick's words follow the new game");
// 6. pockets: the rules
{ const st = T.ppMake(3, { w: 1, pocket: "pouch" }), pk = st.pk;
  const slow = (to, v = 20) => { for (;;) { const a = st.hand, L = Math.hypot(to[0] - a[0], to[1] - a[1]); if (L < 0.05 || st.over) break; const s = Math.min(1.5, L); T.ppMove(st, a[0] + (to[0] - a[0]) * s / L, a[1] + (to[1] - a[1]) * s / L, s / v * 1000); T.ppRest(st, s / v * 1000); } };
  slow([pk.mouth[0], pk.mouth[1] - 6]); slow([pk.mouth[0], pk.mouth[1] + 1]); slow(pk.purse);
  ok(st.got && st.A < 0.05, "slow hands through the mouth: the purse, no noise (" + st.A.toFixed(3) + ")");
  slow([pk.mouth[0], pk.mouth[1] - 6]); slow(st.sleeve);
  ok(st.hit && !st.caught, "...and back to the sleeve: lifted"); }
{ const fast = T.ppMake(3, { w: 1, pocket: "pouch" }), slow = T.ppMake(3, { w: 1, pocket: "pouch" });
  T.ppMove(fast, 12, 76, 40); T.ppMove(slow, 12, 76, 2000);
  ok(fast.A > 0.1 && slow.A === 0, "speed makes noise (" + fast.A.toFixed(2) + " vs " + slow.A + ")"); }
{ const a = T.ppMake(3, { w: 1, pocket: "pouch" }); T.ppMove(a, 26, 66, 3000); T.ppMove(a, 26, 59, 3000); T.ppMove(a, 31.5, 66, 3000);
  ok(a.fx.some((e) => e.k === "brush") && a.A >= 0.09, "into the pocket through the leather (not the mouth): loud");
  const b = T.ppMake(3, { w: 1, pocket: "pocket" }); T.ppMove(b, 50, 60, 5000);
  ok(b.A > 0 && b.fx.some((e) => e.k === "rustle"), "dragging over the coat rustles"); }
{ const st = T.ppMake(3, { w: 1, pocket: "pouch", gaze0: 110 }); ok(T.inCone(st, [26, 70]), "their glance covers the pouch");
  const st2 = T.ppMake(3, { w: 1, pocket: "pouch", gaze0: -20 });
  T.ppMove(st, 20, 70, 100); T.ppMove(st2, 20, 70, 100); ok(st.A > st2.A * 2.5, "moving in their glance is far louder"); }
{ const st = T.ppMake(3, { w: 1, pocket: "pouch", gaze0: -20 }); T.ppMove(st, 13, 84, 180);
  ok(C.angDiff(st.goal, -20) > 20, "a noise turns their head toward it");
  const A0 = st.A; for (let k = 0; k < 60; k++) T.ppRest(st, 100);
  ok(st.A < A0 && st.A >= st.sus && st.sus > 0 && C.angDiff(st.gaze, st.gaze0) < 5, "hold still: they settle and look away again, but some suspicion stays (" + A0.toFixed(2) + " → " + st.A.toFixed(2) + ")");
  const a = T.ppMake(3, { w: 1, pocket: "pouch", gaze0: -20 }), m = T.ppMake(3, { w: 1, pocket: "pouch", gaze0: -20, turn: 0.5 }); T.ppMove(a, 13, 84, 180); T.ppMove(m, 13, 84, 180);
  ok(C.angDiff(m.goal, -20) < C.angDiff(a.goal, -20) * 0.75, "Misdirection: the head turns about half as far (" + C.angDiff(m.goal, -20).toFixed(0) + "° vs " + C.angDiff(a.goal, -20).toFixed(0) + "°)"); }
{ const run = (clink) => { const st = T.ppMake(5, { w: 1, pocket: "pouch", weight: 1, clink }); st.got = true; T.ppMove(st, 20, 85, 200); return st.A; };
  ok(run(false) < run(true), "Cutpurse: coins don't clink"); }
{ const a = T.ppMake(5, { w: 1, pocket: "pouch", weight: 0 }), b = T.ppMake(5, { w: 1, pocket: "pouch", weight: 1 }); a.got = b.got = true; T.ppMove(a, 20, 85, 150); T.ppMove(b, 20, 85, 150);
  ok(b.A > a.A, "a heavy purse is louder to carry"); }
// pocket calibration on fresh marks
{ let worst = 0; const rows = [];
  for (const ch of [0.15, 0.4, 0.7, 0.9]) { const w = T.calPocket(ch), rnd = rng(1234); let hit = 0; const N = 300; for (let i = 0; i < N; i++) { const st = T.ppMake(99991 + i * 7, { w }); T.simPocket(st, 0.5, rnd); if (st.hit) hit++; } const got = hit / N; worst = Math.max(worst, Math.abs(got - ch)); rows.push(ch + "→" + got.toFixed(2)); }
  console.log("pockets: " + rows.join(" "));
  ok(worst <= 0.08, "pickpocket: the average hand lifts as often as the old roll (worst " + worst.toFixed(3) + ")");
  ok(T.calPocket(0.2) < T.calPocket(0.8), "better odds = a quieter mark"); }
{ // a careful pickpocket (slow, waits when looked at) is basically never caught at fair odds
  const w = T.calPocket(0.5), rnd = rng(8); let hit = 0; for (let i = 0; i < 200; i++) { const st = T.ppMake(4000 + i, { w }); T.simPocket(st, 1, rnd); if (st.hit) hit++; }
  ok(hit / 200 > 0.75, "a careful hand does much better than the old roll (" + (hit / 200).toFixed(2) + " at 50%)"); }
// 7. scoring through the core (Auto = average, results are tiers), no clock
{ const r = C.scoreOf(T.lock, { cfg: { mech: "pin", n: 4, tolMul: 1, picks: 3 } }, { opened: true, broken: 0 });
  const r2 = C.scoreOf(T.lock, { cfg: { mech: "pin", n: 4, tolMul: 1, picks: 3 } }, { opened: true, broken: 2 });
  const r3 = C.scoreOf(T.lock, { cfg: { mech: "pin", n: 4, tolMul: 1, picks: 3 } }, { opened: false, broken: 3 });
  ok(r.tier === "perfect" && r2.tier === "good" && r3.tier === "poor", "lock grades: clean open Perfect, open with snaps Good, failed Miss");
  const p1 = C.scoreOf(T.pocket, { cfg: { w: 1 } }, { hit: true, peak: 0.1 }), p2 = C.scoreOf(T.pocket, { cfg: { w: 1 } }, { hit: false, caught: true });
  ok(p1.tier === "perfect" && p2.tier === "poor", "pocket grades");
  ok(C.auto(T.lock).tier === "good", "Auto = the average result");
  ok(!/setTimeout\\([^)]*(caught|over|lost)/.test(__src) && !/limit\\s*:/.test(__src), "nothing in the thief games ends by a clock"); }
// 8. Polish for the new words and both lockgame/pickgame use the core
{ const PL = T.PL; for (const k of ["Pin lock", "Rune lock", "Tension", "Find the pin that resists, lift it to the gold line and let go", "Walk away", "sleeve", "They're looking round: hold still", "Caught!"]) ok(PL[k] && PL[k] !== k, "Polish: " + k);
  for (const k of Object.keys(T.PERK_PL)) ok(I18N_EXTRA.words[k] === T.PERK_PL[k], "Polish perk line: " + k.slice(0, 40)); }
ok(IMM.open === LOCKGAME.open && IMM.pick === LOCKGAME.pick && IMM.wantsGame === LOCKGAME.wants, "immerse.js points at the lock game");
ok(typeof PICKGAME.open === "function" && !PICKGAME.wants(), "pickgame: no game outside a browser");
console.log(fails ? "mg_thief FAILED " + fails + "/" + n : "mg_thief ok (" + n + " checks)");
if (fails) throw new Error("mg_thief failed");
`, c);
