/* mg_thief.js: the thief mini-games, rebuilt on mgcore.js (part 2 of 4). [OURS] [mgthief]
   Owner (3 Dec 2026): "not timed, mechanical to perform ... unique on mobile and PC", "AAA quality"; he likes physical
   puzzles, aim & position, draw/trace, combos & stances. Nothing here counts down and nothing tests reflexes: every
   lock and every pocket waits for you. You lose picks only through bad technique, and the mark only notices clumsy hands.

     LOCKS (lockgame.js opens them: chests, doors, strongboxes, buried chests, the escape's cell gate, heist doors and vaults)
       Each lock level has its own mechanism (o.mech overrides; mechFor picks by tier and lock face):
       WARDED (Novice): an old skeleton lock. Steer the pick's tip through the gaps in the ward plates (they're drawn: a
         gap is the tolerance), then lift the bolt lever at the back. Pushing into a ward plate jars the pick.
       WAFER (Apprentice): flat wafers, any order. Light tension on the wrench, then lift each wafer until its notch
         meets the gold line and let go. Lift past the notch and it skips (and wears the pick).
       PIN (Adept): a real pin-tumbler. Tension on the wrench, then the pins in BINDING ORDER: only one pin binds at a
         time (it resists; the others spring back). Lift it till the gap between its two halves meets the shear line
         (it glows and you feel a tick), let go: click, it sets and the plug turns a hair. Lift past the line and it
         jams (overset): let the tension off, everything drops, start again. Too little tension: nothing binds and set
         pins fall. Too much: the binding pin seizes and pushing it bends the pick hard.
         Tension is a STANCE: heavier tension gives a wider set band but bends the pick faster on every lift.
       SPOOL (Expert): pins as above, some with a spool: at the spool the plug kicks back (a false set). Ease the
         tension below the spool's point and lift through; forcing a false set with full tension bends the pick.
       RUNE (Master; Nordic and Dwemer locks from Adept; heist vaults = safes): rune rings, outer to inner. Turn the
         ring; as its hidden gate nears the fence the rune under the fence warms up and the ratchet ticks get heavier.
         Press when it's right on: the ring drops into place. A press off the gate slips the stylus (a bent pick).
       The pick: a bend that eases while you rest (the old fix kept: it straightens in about three seconds) plus damage
       from bad technique (overset pushes, forcing a seized pin or a false set, ramming wards, slipping off a rune gate)
       that stays until the pick snaps. bend + damage >= 1 → snap (Steady Pick: longer). Unbreakable: never.
       Phone: one finger on the tension wrench (left edge; it stays where you leave it), another on the pick (slide
         sideways to a pin, drag up to lift, let go to set). Two fingers at once work, one finger at a time works too.
         Warded: drag to steer the tip. Rune: drag around the dial, tap the fence (or the Press stone) to press.
       PC: mouse over a pin, hold the left button and move up to lift, let go to set; the wheel or Q / E sets tension;
         W / S lift in fine steps (Shift: finer), Space lets go, A / D or the arrows pick the pin. Warded: hold and
         move, or W A S D. Rune: wheel / A D turn the ring (Shift: fine), Space presses.
     POCKETS (pickgame.js: townsfolk, other players)
       A mark from behind, with a target pocket (belt pouch, coat pocket or shoulder satchel) and your sleeve in a
       corner. Bring your hand to the pocket's mouth, through the slot (brushing the leather is loud), take the purse,
       and back to your sleeve. Noise comes from moving fast, dragging over their coat and, once you hold the purse,
       its weight (coins clink). Noise turns their head: the glance cone swings toward the sound, and moving inside it
       is far louder. Hold still and they settle and look away again (waiting is always safe), but every slip leaves a
       little suspicion behind. Their attention fills the eye at the top: full eye = caught.
       Phone: drag anywhere (the hand moves with your finger, it doesn't jump). PC: hold the left button and move;
       Shift = a careful hand (slower, finer); W A S D / arrows nudge it quietly.
   Balance: each lock's tolerance (and each mark's noise) is set from the old dice odds by a model average player on
   these exact rules (calLock / calPocket: binary search, cached), so an average player opens as many locks and lifts
   as many purses as the old roll did, picks included; careful hands do better. Auto (the button, or Settings → Quick
   pick for locks) = the old roll. tests/test_mg_thief.js checks every mechanism and every calibration.
   Perks (old ids, real effects, added below): Steady Pick (lockfeel) widens every band and makes picks bend longer;
   Quick Hands marks the binding pin, the binding ring and the ward gaps' centres; Dwemer Lore makes rune gates warm up
   from twice as far; Cutpurse: coins don't clink; Misdirection: a mark's glance turns only half as far toward a noise.
   Lock tiers keep their perks (Novice..Master Locks) and skill: they raise the old odds, and so widen the bands. */
const MGTHIEF = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, { clamp, gauss, angDiff, angOf } = C;
  const R1 = (v) => (+v).toFixed(1), R2 = (v) => (+v).toFixed(2);
  const tr = C.tr, esc = C.esc;
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // ================================================================== LOCKS: the rules (pure, no DOM, no clock)
  const MECHS = ["warded", "wafer", "pin", "spool", "rune"];
  const MECH_NAME = { warded: "Warded lock", wafer: "Wafer lock", pin: "Pin lock", spool: "Spool-pin lock", rune: "Rune lock" };
  /* by lock level: Novice warded, Apprentice wafer, Adept pin, Expert spool, Master rune; old Nordic and Dwemer locks
     are rune locks from Adept up (o.mech wins, e.g. a heist vault is always a rune safe) */
  function mechFor(o = {}) {
    if (MECHS.includes(o.mech)) return o.mech;
    const t = clamp(o.tier | 0, 0, 4), ancient = o.face === "dwemer" || o.face === "nordic";
    if (t >= 4 || (ancient && t >= 2)) return "rune";
    return ["warded", "wafer", "pin", "spool"][t];
  }
  /* parts per lock: [Novice .. Master] */
  const COUNT = { warded: [2, 3, 3, 3, 3], wafer: [4, 4, 4, 5, 5], pin: [4, 4, 5, 5, 6], spool: [5, 5, 5, 6, 6], rune: [3, 3, 3, 4, 4] };
  /* each mechanism's band at k = 1 (k = the calibrated scale): warded gap half-height and wafer/pin set band in lift
     units (0..1), rune gate in degrees */
  const BASE = { warded: 0.075, wafer: 0.06, pin: 0.045, spool: 0.045, rune: 5 };
  const EASE_PER_S = 0.35;   // a resting pick loses this much bend a second (fully straight from the edge in ~3 s)
  const FEEL_DEG = 40;       // a rune gate warms up from this far (Dwemer Lore: twice)

  /* cfg: { mech, n, tolMul (k × perks × Easy timing), picks, unb, feel (Steady Pick 0..0.6), mark (Quick Hands), wide
     (Dwemer Lore) } */
  function lockMake(seed, cfg) {
    const r = C.rng((seed >>> 0) || 1), mech = cfg.mech, n = cfg.n | 0;
    const st = { seed: seed >>> 0, mech, n, cfg, tol: BASE[mech] * (cfg.tolMul || 1), smax: 1 + (5 / 3) * (cfg.feel || 0), picks: cfg.picks | 0, unb: !!cfg.unb,
      broken: 0, bend: 0, dmg: 0, over: false, opened: false, left: false, fx: [], lift: 0, cur: 0, moves: 0 };
    if (mech === "warded") {
      st.wards = range(n).map((i) => ({ at: (i + 1) / (n + 1) * 0.86, g: 0.2 + r() * 0.6 }));
      st.d = 0; st.y = 0.5; st.lever = 0; st.pressing = false;
    } else if (mech === "rune") {
      st.rings = range(n).map(() => ({ gate: Math.floor(r() * 72) * 5, a: Math.floor(r() * 72) * 5, set: false }));
      for (const R of st.rings) if (angDiff(R.a, R.gate) < 50) R.a = (R.gate + 120 + Math.floor(r() * 24) * 5) % 360;   // never starts on its gate
    } else {
      st.tLo = 0.16 + r() * 0.3; st.tHi = st.tLo + (mech === "wafer" ? 0.42 : 0.3); st.spoolMax = st.tLo + 0.45 * (st.tHi - st.tLo);
      st.tension = 0;
      st.pins = range(n).map(() => ({ h: 0.3 + r() * 0.48, lift: 0, state: "down", spool: false, spoolAt: 0, passed: false, ex: 0, near: false, skip: false }));
      st.order = shuffle(range(n), r);
      if (mech === "spool") for (const i of shuffle(range(n), r).slice(0, n >= 6 ? 3 : 2)) { const P = st.pins[i]; P.spool = true; P.h = Math.max(P.h, 0.45); P.spoolAt = Math.max(0.14, P.h - 0.14 - r() * 0.08); }
    }
    return st;
  }
  const fx = (st, k, o = {}) => { st.fx.push(Object.assign({ k }, o)); if (st.fx.length > 60) st.fx.splice(0, st.fx.length - 60); };
  /* bend + damage → snap? (Unbreakable: it groans but holds) */
  function checkSnap(st) {
    // a bend alone never snaps a pick (it groans: rest it); only bad technique (damage) on top of it does
    if (st.bend > st.smax * 0.9) { st.bend = st.smax * 0.9; if (!st.groaned) { st.groaned = true; fx(st, "groan"); } } else st.groaned = false;
    if (st.over || st.dmg <= 0 || st.bend + st.dmg < st.smax) return false;
    if (st.unb) { const k = (st.smax * 0.97) / (st.bend + st.dmg); st.bend *= k; st.dmg *= k; fx(st, "groan"); return false; }
    st.picks--; st.broken++; st.bend = 0; st.dmg = 0; st.lift = 0; st.pressing = false;
    if (st.pins) { const P = st.pins[st.cur]; if (P && P.state === "down") { P.lift = 0; P.skip = false; P.near = false; } if (P) P.ex = 0; }
    if (st.mech === "warded") { st.d = 0; st.y = 0.5; st.lever = 0; }   // a fresh pick starts at the keyhole again
    fx(st, "snap");
    if (st.picks <= 0) { st.over = true; st.opened = false; fx(st, "lost"); }
    return true;
  }
  const tensionU = (st) => clamp((st.tension - st.tLo) / (st.tHi - st.tLo));
  /* the set band right now: heavier tension (inside the window) sets more readily */
  const bandOf = (st) => st.tol * (0.7 + 0.6 * tensionU(st));
  /* which pin binds (-1: none, the tension is too light). Wafers: every unset wafer binds (any order). */
  function bindIdx(st) {
    if (!st.pins || st.tension < st.tLo) return -1;
    for (const i of st.order) if (st.pins[i].state !== "set") return i;
    return -1;
  }
  const binds = (st, i) => (st.mech === "wafer" ? st.tension >= st.tLo && st.pins[i].state !== "set" : bindIdx(st) === i);
  function opened(st) { st.over = true; st.opened = true; fx(st, "open"); }

  function setTension(st, v) {
    const old = st.tension; st.tension = clamp(+v || 0);
    if (st.tension < st.tLo && old >= st.tLo) {   // let off: every set, jammed and false-set pin drops
      let n = 0;
      for (const P of st.pins) { if (P.state !== "down" || P.lift > 0.02) n++; P.state = "down"; P.lift = 0; P.passed = false; P.skip = false; P.near = false; P.ex = 0; }
      st.lift = 0;
      if (n) fx(st, "drop", { n });
    }
  }
  function select(st, i) {
    i = clamp(Math.round(+i), 0, st.n - 1);
    if (i === st.cur) return;
    release(st); st.cur = i; fx(st, "sel", { i });
  }
  function lift(st, v) {
    const i = st.cur, P = st.pins[i]; if (!P) return;
    v = clamp(+v || 0); st.lift = v; st.moves++;
    if (P.state === "set") { P.lift = Math.min(v, P.h * 0.85); return; }   // under a set pin the key pin rides freely (it can't overset)
    if (!binds(st, i)) {   // a loose pin: springy, no feel, no wear
      if (P.state === "down") P.lift = v;
      return;
    }
    const t = st.tension, u = tensionU(st), band = bandOf(st);
    if (t > st.tHi) {   // seized: it barely moves; pushing bends the pick hard
      const cap = Math.max(0.14, Math.min(P.lift, 0.14)), push = Math.max(0, v - cap);
      if (push > P.ex) { st.dmg += (push - P.ex) * 0.9; P.ex = push; fx(st, "seize", { i, p: push }); checkSnap(st); }
      P.lift = Math.min(v, cap);
      return;
    }
    if (P.state === "jam") {   // overset: stuck up; pushing it only hurts the pick
      const push = Math.max(0, v - P.lift);
      if (push > P.ex) { st.dmg += (push - P.ex) * 1.0; P.ex = push; fx(st, "strain", { i }); checkSnap(st); }
      return;
    }
    if (P.state === "false") {   // a false set at the spool: ease the tension to lift through, else it only bends the pick
      if (t > st.spoolMax) {
        const push = Math.max(0, v - P.spoolAt);
        if (push > P.ex) { st.dmg += (push - P.ex) * 0.6; P.ex = push; fx(st, "strain", { i }); checkSnap(st); }
        return;
      }
      P.state = "down"; P.passed = true; P.ex = 0; fx(st, "spool", { i });
    }
    if (P.spool && !P.passed && v >= P.spoolAt) {
      if (t > st.spoolMax) { if (P.lift < P.spoolAt) st.bend += (P.spoolAt - P.lift) * 0.3 * (0.5 + u); P.lift = P.spoolAt; P.state = "false"; P.ex = 0; fx(st, "false", { i }); checkSnap(st); return; }
      P.passed = true; fx(st, "spool", { i });
    }
    if (v > P.lift) st.bend += (v - P.lift) * 0.3 * (0.5 + u);   // friction: every lift of a binding pin bends the pick a little
    P.lift = v;
    const err = v - P.h;
    if (err > band) {
      if (st.mech === "wafer") { if (!P.skip) { P.skip = true; st.dmg += 0.18; fx(st, "skip", { i }); } }
      else { P.state = "jam"; P.ex = 0; P.near = false; fx(st, "jam", { i }); }
    }
    const near = Math.abs(err) <= band && P.state === "down" && !P.skip;
    if (near && !P.near) fx(st, "near", { i });
    P.near = near;
    checkSnap(st);
  }
  function release(st) {
    const i = st.cur, P = st.pins && st.pins[i]; st.lift = 0; if (!P) return;
    P.ex = 0;
    if (P.state === "down") {
      if (!P.skip && binds(st, i) && st.tension <= st.tHi && Math.abs(P.lift - P.h) <= bandOf(st)) {
        P.state = "set"; P.lift = 0; P.near = false; fx(st, "set", { i });
        if (st.pins.every((p) => p.state === "set")) opened(st);
        return;
      }
      if (P.lift > 0.05) fx(st, "spring", { i });
      P.lift = 0; P.skip = false; P.near = false;
    } else if (P.state === "set") P.lift = 0;
  }
  /* warded: move the tip to depth d (0 keyhole .. 1 back) and height y (0 bottom .. 1 top). Crossing a ward plate
     needs the tip inside its gap; else it stops against the plate (and ramming it jars the pick). At the back, lift
     to throw the bolt. */
  function wardMove(st, d, y) {
    d = clamp(+d || 0); y = clamp(+y || 0); st.moves++;
    const d0 = st.d, y0 = st.y;
    if (d > d0) {
      for (const W of st.wards) {
        if (W.at <= d0 || W.at > d) continue;
        const u = (W.at - d0) / Math.max(1e-6, d - d0), yc = y0 + (y - y0) * u;
        if (Math.abs(yc - W.g) <= st.tol) { if (!W.passed) { W.passed = true; fx(st, "ward-pass", { at: W.at }); } continue; }
        const stop = W.at - 0.006, push = d - stop;
        if (!st.pressing) { st.dmg += 0.2; st.pressing = true; fx(st, "ward", { at: W.at, y: yc }); }
        else st.dmg += push * 0.25;
        st.d = stop; st.y = yc;
        checkSnap(st);
        return;
      }
    }
    if (d < d0 - 0.002) st.pressing = false;
    st.d = d; st.y = y;
    // inside a plate's thickness the tip can't leave the gap
    const back = st.wards[st.wards.length - 1].at;
    if (st.d >= back + 0.05) {
      const lv = clamp((st.y - 0.45) / 0.45);
      if (lv > st.lever + 0.08) fx(st, "lever", { v: lv });
      st.lever = Math.max(st.lever * 0.3, lv);
      if (lv >= 0.98) opened(st);
    } else st.lever = 0;
  }
  /* rune: turn the current ring to angle a (degrees), or press it */
  function runeTurn(st, a) {
    const R = st.rings[st.cur]; if (!R) return;
    const prev = R.a; R.a = ((+a % 360) + 360) % 360; st.moves++;
    const step = 6, k0 = Math.floor(prev / step), k1 = Math.floor(R.a / step);
    if (k0 !== k1) fx(st, "tick", { p: runeFeel(st) });
  }
  const runeFeel = (st) => { const R = st.rings[st.cur]; if (!R) return 0; return clamp(1 - angDiff(R.a, R.gate) / (FEEL_DEG * (st.cfg.wide ? 2 : 1))); };
  function runePress(st) {
    const R = st.rings[st.cur]; if (!R) return;
    if (angDiff(R.a, R.gate) <= st.tol) {
      R.set = true; R.a = R.gate; fx(st, "set", { i: st.cur }); st.cur++;
      if (st.cur >= st.rings.length) opened(st);
      return;
    }
    st.dmg += 0.34; fx(st, "slip", { i: st.cur, off: angDiff(R.a, R.gate) }); checkSnap(st);
  }
  /* one input. ev: ["t", tension] ["x", pin] ["l", lift] ["r"] (pins and wafers) · ["m", depth, height] (warded) ·
     ["a", angle] ["s"] (rune) · ["z", ms] rest (the bend eases; the pick isn't pushing) · ["q"] walk away */
  function lockInput(st, ev) {
    if (st.over || !ev) return st;
    const k = ev[0];
    if (k === "q") { st.over = true; st.left = true; return st; }
    if (k === "z") { st.bend = Math.max(0, st.bend - (Math.max(0, +ev[1] || 0) / 1000) * EASE_PER_S); return st; }
    if (st.pins) {
      if (k === "t") setTension(st, ev[1]);
      else if (k === "x") select(st, ev[1]);
      else if (k === "l") lift(st, ev[1]);
      else if (k === "r") release(st);
    } else if (st.mech === "warded") { if (k === "m") wardMove(st, ev[1], ev[2]); }
    else if (st.mech === "rune") { if (k === "a") runeTurn(st, ev[1]); else if (k === "s") runePress(st); }
    return st;
  }
  function lockReplay(seed, cfg, evs) { const st = lockMake(seed, cfg); for (const e of evs) lockInput(st, e); return st; }
  /* how far along (0..1): for watchers and the progress line */
  function progress(st) {
    if (st.opened) return 1;
    if (st.pins) return st.pins.filter((p) => p.state === "set").length / st.n;
    if (st.rings) return st.rings.filter((r) => r.set).length / st.n;
    return clamp(st.d / 0.95);
  }

  // ================================================================== LOCKS: the model player (balance)
  /* skill 0.5 = average. Drives the REAL rules with the inputs a person would give: guesses a tension, feels for the
     binding pin (free), lifts toward the line and lets go a little off (sig), rests when the pick feels bent. */
  function simLock(st, skill = 0.5, rnd = Math.random) {
    const send = (e) => lockInput(st, e);
    let guard = 0;
    if (st.pins) {
      const span = st.tHi - st.tLo, sig = 0.05 * (1.45 - skill);
      let t = clamp(st.tLo + span * (0.5 + gauss(rnd) * (0.5 - 0.3 * skill)));
      send(["t", t]);
      while (!st.over && guard++ < 300) {
        if (st.tension < st.tLo) { t = clamp(t + span * 0.4); send(["t", t]); continue; }
        if (st.tension > st.tHi) {   // they lift a pin, feel it seize, and push a little before easing off
          send(["x", bindIdx(st)]); send(["l", 0.14 + 0.08 + 0.2 * rnd() * (1 - skill)]); send(["r"]);
          t = clamp(t - span * (0.35 + 0.3 * rnd())); send(["t", t]); continue;
        }
        const b = st.mech === "wafer" ? st.pins.findIndex((p) => p.state !== "set") : bindIdx(st);
        if (b < 0) break;
        const P = st.pins[b]; send(["x", b]);
        if (P.state === "jam") {   // stuck: a puzzled push, then off with the tension and start again
          if (rnd() < 0.5 - 0.3 * skill) send(["l", P.lift + 0.12]);
          send(["r"]); send(["t", 0]); send(["z", 800]); send(["t", t]); continue;
        }
        if (P.state === "false") {   // the plug kicked back: some force it first, then everyone eases the tension
          if (rnd() < 0.6 - 0.4 * skill) send(["l", P.spoolAt + 0.12]);
          t = clamp(st.tLo + (st.spoolMax - st.tLo) * (0.3 + 0.5 * rnd())); send(["t", t]);
        }
        const tgt = P.h + gauss(rnd) * sig;
        for (let v = P.lift + 0.06; v < tgt && P.state === "down" && !st.over; v += 0.06) send(["l", v]);
        if (P.state === "down" && !st.over) send(["l", tgt]);
        send(["r"]);
        if (st.bend > 0.5) send(["z", 2000 + 2000 * rnd()]);
      }
    } else if (st.mech === "warded") {
      const sig = 0.12 * (1.45 - skill);
      for (let wi = 0; wi < st.wards.length && !st.over && guard < 300; wi++) {
        const W = st.wards[wi]; let tries = 0;
        while (!st.over && st.d < W.at && guard++ < 300) {
          const y = W.g + gauss(rnd) * sig * (tries ? 0.75 : 1);
          send(["m", Math.max(st.d, W.at - 0.04), y]); send(["m", W.at + 0.03, y]);
          if (st.d < W.at) { send(["m", W.at - 0.06, y]); tries++; if (st.dmg > 0.5 && rnd() < 0.3) send(["z", 1500]); }
          else if (!st.over && st.d === 0) wi = -1;   // a snapped pick: from the keyhole again
        }
        if (st.d === 0 && st.broken) wi = -1;
      }
      if (!st.over) { send(["m", 0.97, 0.5]); send(["m", 0.97, 1]); }
    } else {
      const sig = 5.5 * (1.45 - skill);
      while (!st.over && guard++ < 300) { const R = st.rings[st.cur]; send(["a", R.gate + gauss(rnd) * sig]); send(["s"]); }
    }
    return st;
  }
  /* the old dice odds over the lock's picks: what an average player should open */
  const oldOdds = (c, picks) => 1 - Math.pow(1 - clamp(c, 0, 1), Math.max(1, picks | 0));
  const CAL = new Map();
  /* the k (band scale) at which the model average player opens a lock as often as the old roll: binary search on the
     real rules with fixed seeds (deterministic, cached) */
  function calLock(mech, n, chance, picks, N = 140) {
    picks = clamp(picks | 0, 1, 9);
    const target = clamp(oldOdds(chance, picks), 0.02, 0.995), key = `${mech}|${n}|${Math.round(target * 200)}|${picks}`;
    if (CAL.has(key)) return CAL.get(key);
    const rate = (k) => { let ok = 0; const rnd = C.rng(4242 + n * 7 + picks); for (let i = 0; i < N; i++) { const st = lockMake(9001 + i * 7919, { mech, n, tolMul: k, picks, unb: false }); simLock(st, 0.5, rnd); if (st.opened) ok++; } return ok / N; };
    let lo = Math.log(0.12), hi = Math.log(14);
    for (let i = 0; i < 13; i++) { const mid = (lo + hi) / 2; if (rate(Math.exp(mid)) < target) lo = mid; else hi = mid; }
    const k = Math.exp((lo + hi) / 2);
    CAL.set(key, k);
    return k;
  }
  /* a lock as lockgame.js asks for it: o = { tier, picks, chance, unbreakable, face, mech, feel, mark, wide } → cfg */
  function lockCfg(o = {}) {
    const mech = mechFor(o), tier = clamp(o.tier | 0, 0, 4), n = o.n || COUNT[mech][tier], picks = Math.max(1, o.picks | 0 || 3);
    const k = calLock(mech, n, o.chance ?? 0.5, o.unbreakable ? Math.min(picks, 3) : picks);
    return { mech, n, tier, tolMul: k * (1 + (o.feel || 0)), picks, unb: !!o.unbreakable, feel: o.feel || 0, mark: !!o.mark, wide: !!o.wide, k };
  }

  // ================================================================== POCKETS: the rules (pure)
  const V_SAFE = 34;          // units a second a hand can move without a sound
  const CONE = 26;            // half-angle of the mark's glance
  const HEAD = [50, 14];
  /* the mark from behind (100×100 picture): the coat's outline (cloth: dragging over it rustles) */
  const BODY = [[36, 22], [64, 22], [73, 32], [71, 58], [74, 100], [26, 100], [29, 58], [27, 32]];
  /* the pockets: interior box, mouth (the slot on its top edge: centre x, y), the purse inside, which side your sleeve
     comes from, and a way round the leather (via: the model player's and the lesson's route) */
  const POCKETS = {
    pouch: { box: [16, 60, 31, 78], mouth: [23.5, 60], purse: [23.5, 73], side: "L", via: [11, 55], cloth: false, word: "belt pouch" },
    pocket: { box: [57, 64, 70, 81], mouth: [63.5, 64], purse: [63.5, 76], side: "R", via: [77, 58], cloth: true, word: "coat pocket" },
    satchel: { box: [35, 36, 51, 50], mouth: [43, 36], purse: [43, 45], side: "L", via: [29, 31], cloth: true, word: "shoulder satchel" },
  };
  const SLEEVE = { L: [9, 92], R: [91, 92] }, SLEEVE_R = 8;
  function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  const inBox = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
  /* cfg: { w (calibrated scale × perks × Easy timing), weight 0..1, pocket id, gaze0 (default look, degrees),
     clink (false: Cutpurse), turn (1, Misdirection 0.5) } */
  function ppMake(seed, cfg) {
    const r = C.rng((seed >>> 0) || 1);
    const ids = Object.keys(POCKETS), pid = POCKETS[cfg.pocket] ? cfg.pocket : ids[Math.floor(r() * ids.length)], pk = POCKETS[pid];
    const gaze0 = cfg.gaze0 ?? (pk.side === "L" ? -25 + r() * 30 : 175 + r() * 30);   // looking away from your side
    const hand = SLEEVE[pk.side].slice();
    return { seed: seed >>> 0, cfg, pid, pk, w: cfg.w || 1, weight: clamp(cfg.weight ?? 0.5), slot: Math.max(1.8, 3 * Math.sqrt(cfg.w || 1)), hand, sleeve: SLEEVE[pk.side].slice(),
      inside: false, got: false, A: 0, sus: 0, peak: 0, gaze: gaze0, gaze0, goal: gaze0, quiet: 0, over: false, hit: false, caught: false, left: false, fx: [], moves: 0, noise: 0 };
  }
  const inCone = (st, p) => { const dx = p[0] - HEAD[0], dy = p[1] - HEAD[1]; return Math.hypot(dx, dy) > 6 && angDiff(angOf(dx, dy), st.gaze) <= CONE; };
  function ppNoise(st, n, at, why) {
    if (n <= 0) return;
    n /= st.w;
    st.A += n; st.sus += n * 0.3; st.peak = Math.max(st.peak, st.A); st.noise = n; st.quiet = 0;
    // a sound turns their head toward it (Misdirection: half as far)
    const pull = clamp(n * 14) * (st.cfg.turn ?? 1);
    if (pull > 0.05) { const to = angOf(at[0] - HEAD[0], at[1] - HEAD[1]), d = ((to - st.goal + 540) % 360) - 180; st.goal = (st.goal + d * pull + 360) % 360; }
    fx(st, why, { n, x: at[0], y: at[1] });
    if (st.A >= 1) { st.over = true; st.caught = true; fx(st, "caught"); }
  }
  /* move the hand to (x, y) over ms milliseconds */
  function ppMove(st, x, y, ms) {
    if (st.over) return st;
    const a = st.hand, b = [clamp(+x, 0, 100), clamp(+y, 0, 100)], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.01) return st;
    st.moves++;
    const v = (len / Math.max(8, +ms || 16)) * 1000, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], pk = st.pk, box = pk.box;
    let n = Math.max(0, v - V_SAFE) / V_SAFE * len * 0.011, why = "fast";
    const wasIn = inBox(a, box), isIn = inBox(b, box);
    if (inPoly(mid, BODY) && !inBox(mid, box)) { n += len * 0.006 * clamp(v / V_SAFE, 0.3, 1.5); why = "rustle"; }   // over their coat: slower = quieter
    if (wasIn !== isIn) {   // through the pocket's edge: the mouth is quiet, the leather isn't
      const t = (box[1] - a[1]) / ((b[1] - a[1]) || 1e-6), xc = a[0] + (b[0] - a[0]) * t;
      const viaMouth = t >= -0.01 && t <= 1.01 && Math.abs(xc - pk.mouth[0]) <= st.slot && Math.abs(b[1] - a[1]) > 1e-6;
      if (!viaMouth) { n += 0.09; why = "brush"; } else fx(st, isIn ? "in" : "out");
    }
    st.inside = isIn;
    if (st.got) { n *= 1 + st.weight * 1.5; if (st.cfg.clink !== false && v > V_SAFE * 0.7) { n += len * 0.004 * st.weight; if (why === "fast") why = "clink"; } }
    if (inCone(st, b) || inCone(st, mid)) n *= 3.2;
    st.hand = b;
    ppNoise(st, n, b, why);
    if (st.over) return st;
    if (!st.got && isIn && Math.hypot(b[0] - pk.purse[0], b[1] - pk.purse[1]) <= 3.4) { st.got = true; fx(st, "grab"); }
    if (st.got && !isIn && Math.hypot(b[0] - st.sleeve[0], b[1] - st.sleeve[1]) <= SLEEVE_R) { st.over = true; st.hit = true; fx(st, "away"); }
    return st;
  }
  /* time passes with your hand still (or the view's frame): their head turns toward the last sound, then settles back
     when it's been quiet a while; attention fades to the suspicion you've left behind */
  function ppRest(st, ms) {
    if (st.over) return st;
    const s = Math.max(0, +ms || 0) / 1000; st.quiet += s * 1000;
    if (st.quiet > 700) st.goal = st.goal + ((((st.gaze0 - st.goal + 540) % 360) - 180) * clamp(s * 1.2));
    const d = ((st.goal - st.gaze + 540) % 360) - 180, stepA = 110 * s;
    st.gaze = (st.gaze + clamp(d, -stepA, stepA) + 360) % 360;
    if (st.quiet > 300) st.A = Math.max(st.sus, st.A - s * 0.12);
    return st;
  }
  /* ev: ["m", x, y, ms] · ["z", ms] · ["q"] */
  function ppInput(st, ev) {
    if (st.over || !ev) return st;
    if (ev[0] === "m") return ppMove(st, ev[1], ev[2], ev[3]);
    if (ev[0] === "z") return ppRest(st, ev[1]);
    if (ev[0] === "q") { st.over = true; st.left = true; }
    return st;
  }
  /* the model player: plans a route (sleeve → above the mouth → through it → the purse → back out → sleeve), moves at
     a speed around the quiet limit (sloppier hands faster and less even), and waits when the mark looks round */
  function simPocket(st, skill = 0.5, rnd = Math.random) {
    const pk = st.pk, sigM = 1.9 * (1.45 - skill);
    const approach = [pk.mouth[0] + gauss(rnd) * 1.2, pk.mouth[1] - 7];
    const via = [pk.via[0] + gauss(rnd) * 2 * (1.45 - skill), pk.via[1] + gauss(rnd) * 2 * (1.45 - skill)];
    const legs = [via, approach, [pk.mouth[0] + gauss(rnd) * sigM, pk.mouth[1] - 0.6], [pk.mouth[0], pk.mouth[1] + 1.5], pk.purse.slice(), [pk.mouth[0], pk.mouth[1] + 1.5], [pk.mouth[0] + gauss(rnd) * sigM, pk.mouth[1] - 0.6], approach, via, st.sleeve.slice()];
    const pace = () => V_SAFE * Math.exp(gauss(rnd) * 0.35 * (1.45 - skill)) * (0.82 + 0.3 * (1 - skill));
    let guard = 0;
    for (const to of legs) {
      if (st.over) break;
      const v = pace();
      for (;;) {
        if (st.over || guard++ > 600) break;
        const a = st.hand, L = Math.hypot(to[0] - a[0], to[1] - a[1]); if (L < 0.05) break;
        const stp = Math.min(2.5, L), p = [a[0] + (to[0] - a[0]) * stp / L, a[1] + (to[1] - a[1]) * stp / L];
        const look = inCone(st, p) || st.A > 0.5;
        if (look && rnd() < 0.45 + 0.45 * skill) { ppRest(st, 1500); continue; }
        ppMove(st, p[0], p[1], (stp / v) * 1000);
        ppRest(st, (stp / v) * 1000);
      }
    }
    return st;
  }
  const PCAL = new Map();
  /* the noise scale w at which the model average player lifts a purse as often as the old roll */
  function calPocket(chance, weight = 0.5, N = 160) {
    const target = clamp(chance, 0.03, 0.97), key = `${Math.round(target * 200)}|${Math.round(weight * 10)}`;
    if (PCAL.has(key)) return PCAL.get(key);
    const rate = (w) => { let ok = 0; const rnd = C.rng(777); for (let i = 0; i < N; i++) { const st = ppMake(5003 + i * 104729, { w, weight }); simPocket(st, 0.5, rnd); if (st.hit) ok++; } return ok / N; };
    let lo = Math.log(0.15), hi = Math.log(12);
    for (let i = 0; i < 13; i++) { const mid = (lo + hi) / 2; if (rate(Math.exp(mid)) < target) lo = mid; else hi = mid; }
    const w = Math.exp((lo + hi) / 2);
    PCAL.set(key, w);
    return w;
  }

  // ================================================================== LOCKS: the game (mgcore def)
  const PIN_X0 = 28, PIN_X1 = 90, SHEAR = 50, REST = 66, TRAVEL = 16, LIFT_DRAG = 42;   // picture units; LIFT_DRAG = finger travel for a full lift
  const pinX = (st, i) => (st.n > 1 ? PIN_X0 + (i * (PIN_X1 - PIN_X0)) / (st.n - 1) : (PIN_X0 + PIN_X1) / 2);
  const T_TOP = 24, T_BOT = 90;   // the tension track (left edge)
  const tensionY = (t) => T_BOT - t * (T_BOT - T_TOP);
  const WD = { x0: 94, x1: 20, y0: 72, y1: 32 };   // warded: depth 0 at the keyhole (right) .. 1 at the back; height 0 bottom .. 1 top
  const wx = (d) => WD.x0 + (WD.x1 - WD.x0) * d, wy = (y) => WD.y0 + (WD.y1 - WD.y0) * y;
  const RC = [54, 56];   // rune dial centre
  const ringR = (st, i) => 38.5 - i * (st.n >= 4 ? 7.6 : 8.6);
  const DEFS = `<defs>
    <linearGradient id="mgtBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5f34"/><stop offset=".5" stop-color="#5b4523"/><stop offset="1" stop-color="#3a2b14"/></linearGradient>
    <linearGradient id="mgtPlug" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b08a4a"/><stop offset="1" stop-color="#6e5428"/></linearGradient>
    <linearGradient id="mgtKey" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8f94"/><stop offset=".45" stop-color="#e6e9ec"/><stop offset="1" stop-color="#7b8086"/></linearGradient>
    <linearGradient id="mgtDrv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d5a2e"/><stop offset=".45" stop-color="#d9b56a"/><stop offset="1" stop-color="#6d5a2e"/></linearGradient>
    <pattern id="mgtHatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V2.4" stroke="#D55E00" stroke-width=".9"/></pattern>
    <radialGradient id="mgtVig" cx="50%" cy="48%" r="62%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
    <radialGradient id="mgtWarm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd36a" stop-opacity=".95"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
  </defs>`;
  const PLATE_IMG = { chest: "mg-lockpick-chest-bg.webp", door: "mg-lockpick-door-bg.webp" };
  const backdrop = (g) => `<image href="${PLATE_IMG[g.plate] || PLATE_IMG.chest}" x="-40" y="-12" width="180" height="124" preserveAspectRatio="xMidYMid slice" opacity=".42"/><rect x="-10" y="-10" width="120" height="120" fill="url(#mgtVig)"/>`;
  const springD = (x, y0, y1) => { const n = 7, h = (y1 - y0) / n; let d = `M${R1(x)} ${R1(y0)}`; for (let k = 0; k < n; k++) d += `L${R1(x + (k % 2 ? -2 : 2))} ${R1(y0 + h * (k + 0.5))}`; return d + `L${R1(x)} ${R1(y1)}`; };
  /* the painted pick (tool-lockpick.webp: handle left, hook right), its hook at (x, y), the body running to (px, py) */
  const pickSVG = (cls = "mgt-pick") => `<g class="${cls}"><path class="mgt-pickline" d="M0 0L80 0"/><g transform="scale(-1 1)"><image href="tool-lockpick.webp" x="-80" y="-3.3" width="82" height="7" preserveAspectRatio="none"/></g></g>`;
  const placePick = (el, x, y, px, py) => { if (!el) return; const a = (Math.atan2(py - y, px - x) * 180) / Math.PI; el.setAttribute("transform", `translate(${R2(x)} ${R2(y)}) rotate(${R2(a)})`); };
  /* the HUD: picks left (little picks) and the pick's bend (gold) + damage (hatched red) */
  function hudSVG(st) {
    return `<g class="mgt-hud"><g class="mgt-picks"></g><rect class="mgt-bar0" x="64" y="8.6" width="32" height="2.6" rx="1.3"/><rect class="mgt-bend" x="64" y="8.6" width="0" height="2.6" rx="1.3"/><rect class="mgt-dmg" x="64" y="8.6" width="0" height="2.6" fill="url(#mgtHatch)"/></g>`;
  }
  function hudUpdate(api, st, last) {
    const h = api.svg, k = `${st.picks}|${st.unb}`;
    if (last.picks !== k) {
      last.picks = k;
      const g = h.querySelector(".mgt-picks");
      g.innerHTML = st.unb ? `<text class="mgt-inf" x="96" y="6.4">∞ ${esc(tr("Unbreakable pick"))}</text>`
        : Array.from({ length: Math.min(10, Math.max(0, st.picks)) }, (_, i) => `<path class="mgt-mini" d="M${R1(95 - i * 3.4)} 2.2v4.6l-1 1"/>`).join("") + `<text class="mgt-pn" x="${R1(93.6 - Math.min(10, st.picks) * 3.4)}" y="6.6">${st.picks}</text>`;
    }
    const sm = st.smax, b = clamp(st.bend / sm), d = clamp(st.dmg / sm);
    h.querySelector(".mgt-dmg").setAttribute("width", R2(32 * d));
    const be = h.querySelector(".mgt-bend"); be.setAttribute("x", R2(64 + 32 * d)); be.setAttribute("width", R2(32 * Math.min(b, 1 - d)));
    h.querySelector(".mgt-hud").classList.toggle("hot", b + d > 0.7);
  }
  /* sounds and buzzes for the rules' events (st.fx), shared by every lock */
  function lockFeel(api, st, at) {
    const out = st.fx.splice(0);
    for (const e of out) {
      const p = at(e);
      switch (e.k) {
        case "near": api.haptic("tick"); api.sfx("mg-pin"); break;
        case "set": api.impact(p[0], p[1], { power: 0.6, kind: "spark", col: [255, 226, 150], sound: "mg-set", haptic: "good", n: 10, stop: 40 }); break;
        case "jam": api.impact(p[0], p[1], { power: 0.5, kind: "fleck", col: [213, 94, 0], sound: "mg-false", haptic: "clang", n: 6 }); break;
        case "false": api.impact(p[0], p[1], { power: 0.5, kind: "mote", col: [230, 159, 0], sound: "mg-false", haptic: "step", n: 6, shake: 0 }); break;
        case "spool": api.sfx("mg-pin"); api.haptic("step"); break;
        case "skip": api.impact(p[0], p[1], { power: 0.4, kind: "fleck", col: [213, 94, 0], sound: "mg-scrape", haptic: "poor", n: 5 }); break;
        case "seize": case "strain": api.sfx("mg-scrape"); api.haptic("draw"); break;
        case "spring": api.sfx("mg-pin", 0.02); break;
        case "drop": api.sfx("mg-pin"); api.sfx("mg-pin", 0.05); api.sfx("mg-pin", 0.11); api.haptic("poor"); break;
        case "ward": api.impact(p[0], p[1], { power: 0.6, kind: "spark", col: [255, 200, 120], sound: "mg-ward", haptic: "clang", n: 8 }); break;
        case "ward-pass": api.sfx("mg-pin"); api.haptic("tick"); break;
        case "lever": api.sfx("mg-dial"); break;
        case "tick": api.sfx("mg-dial"); if (e.p > 0.55) api.haptic(e.p > 0.85 ? "step" : "tick"); break;
        case "slip": api.impact(p[0], p[1], { power: 0.7, kind: "spark", col: [213, 94, 0], sound: "mg-scrape", haptic: "poor", n: 8 }); break;
        case "groan": api.sfx("mg-scrape"); break;
        case "snap": api.impact(p[0], p[1], { power: 1.3, kind: "spark", col: [255, 236, 200], sound: "lockpick-break", haptic: "poor", n: 22, stop: 120 }); api.el.classList.remove("mgt-snapped"); void api.el.offsetWidth; api.el.classList.add("mgt-snapped"); break;
        case "open": break;
        default: break;
      }
    }
    return out;
  }
  const HINTS = {
    pin: { light: "Nothing binds: more tension on the wrench", stiff: "Too stiff: ease the tension", jam: "Overset! Let the tension off to reset the pins", false: "False set: ease the tension a little and lift through", go: "Find the pin that resists, lift it to the gold line and let go" },
    wafer: { light: "Nothing catches: more tension on the wrench", stiff: "Too stiff: ease the tension", go: "Lift each wafer to the gold line and let go (any order)" },
  };
  const lock = C.define({
    id: "lockpick",
    tip: "Tension on the wrench, then lift each pin to the gold line and let go. Only the binding pin sets",
    tipPC: "Wheel or Q / E: tension. Hold the mouse on a pin and move up (or W / S), let go (Space) on the gold line",
    setup(ctx) {
      const g = ctx.g || {}, cfg = Object.assign({}, g.cfg || lockCfg(g));
      cfg.tolMul = (cfg.tolMul || 1) * (ctx.w || 1);
      const seed = g.seed != null ? g.seed >>> 0 : Math.floor(ctx.rnd() * 2147483647);
      return { st: lockMake(seed, cfg), g, seed, vb: [0, 0, 100, 100] };
    },
    score(pz, ans) {
      if (!ans || !ans.opened) return { score: 0, parts: { broken: ans ? ans.broken | 0 : 0 } };
      return { score: clamp(1 - 0.2 * (ans.broken | 0), 0.4, 1), parts: { broken: ans.broken | 0 } };
    },
    sim(pz, skill, rnd) { const st = simLock(pz.st, skill, rnd); return { opened: st.opened, broken: st.broken }; },
    demo(pz, pc) {
      const st = pz.st;
      if (st.mech === "warded") { const W = st.wards; return pc ? { keys: ["A", "W", "S"], taps: [[wx(0.05), wy(0.5)]], line: "Steer the tip through each gap, then lift the bolt" } : { strokes: [[[wx(0.02), wy(0.5)], ...W.map((w) => [wx(w.at), wy(w.g)]), [wx(0.97), wy(0.5)], [wx(0.97), wy(1)]]], line: "Steer the tip through each gap, then lift the bolt" }; }
      if (st.mech === "rune") { const r = ringR(st, 0) + 4; return pc ? { keys: ["A", "D", "Space"], line: "Turn the ring until the rune glows, then press" } : { strokes: [range(9).map((k) => [RC[0] + Math.cos((-150 + k * 15) * Math.PI / 180) * r, RC[1] + Math.sin((-150 + k * 15) * Math.PI / 180) * r])], taps: [[12, 86]], line: "Turn the ring until the rune glows, then press" }; }
      const b = st.mech === "wafer" ? 0 : st.order[0], x = pinX(st, b);
      return pc ? { keys: ["E", "W", "Space"], taps: [[x, 70]], line: "Tension, then lift the pin that resists to the gold line" }
        : { strokes: [[[8, 86], [8, 64]], [[x, 88], [x, 60]]], line: "Tension on the left, then lift the pin that resists to the gold line" };
    },
    view: (api, pz) => lockView(api, pz, false),
    viewPC: (api, pz) => lockView(api, pz, true),
  });
  function lockView(api, pz, pc) {
    const st = pz.st, g = pz.g || {};
    api.leaveAnswer = () => ({ opened: false, broken: st.broken, left: true });
    api.el._lock = st;   // party watchers and screen tests read the live lock here (lockgame.js: IMM.lock)
    api.el._feed = (ev) => { lockInput(st, ev); };
    const face = g.face ? `<g class="mgt-face"><image href="lock-${esc(g.face)}.webp" x="2.5" y="2" width="11" height="11"/></g>` : "";
    const last = {};
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      const ans = { opened: st.opened, broken: st.broken };
      if (st.opened) {
        api.el.classList.add("mgt-open");
        api.sfx("lock-open"); api.haptic("perfect");
        api.fx.bloom(56, 60, { r: 46, a: 0.6 }); api.fx.burst(56, 60, { n: 34, kind: "mote", speed: 70, life: 900 });
        setTimeout(() => api.done(ans), api.reduced ? 120 : 650);
      } else setTimeout(() => api.done(ans), api.reduced ? 100 : 450);
    };
    if (st.mech === "warded") wardedView(api, pz, pc, face, last, finish);
    else if (st.mech === "rune") runeView(api, pz, pc, face, last, finish);
    else pinView(api, pz, pc, face, last, finish);
  }

  // ---- pins and wafers
  function pinView(api, pz, pc, face, last, finish) {
    const st = pz.st, wafer = st.mech === "wafer", mark = !!st.cfg.mark;
    const pins = st.pins.map((P, i) => {
      const x = pinX(st, i);
      return `<g class="mgt-pin${P.spool ? " spool" : ""}" data-i="${i}"><rect class="mgt-ch" x="${R1(x - 3.6)}" y="15" width="7.2" height="${wafer ? 51 : 51}" rx="1.2"/>`
        + (wafer ? `<path class="mgt-wafer" d=""/><path class="mgt-notch" d=""/>` : `<path class="mgt-spring" d=""/><path class="mgt-drv" d=""/><path class="mgt-keyp" d=""/>`)
        + `<path class="mgt-split" d=""/><path class="mgt-mark" d="M${R1(x - 4.6)} 13.6h9.2"/></g>`;
    }).join("");
    api.draw(`${DEFS}${backdrop(pz.g || {})}`
      + `<rect class="mgt-body" x="17" y="11" width="81" height="68" rx="4"/>`
      + `<g class="mgt-plugg"><rect class="mgt-plug" x="19" y="${SHEAR}" width="78" height="24" rx="1.5"/><rect class="mgt-way" x="19" y="66.5" width="78" height="6" rx="1"/></g>`
      + pins
      + `<path class="mgt-shear" d="M18 ${SHEAR}H97"/>`
      + `<g class="mgt-track"><rect class="mgt-trk" x="4.5" y="${T_TOP - 2}" width="7" height="${T_BOT - T_TOP + 4}" rx="3.5"/><path class="mgt-trkfill" d=""/><g class="mgt-wrench"><path class="mgt-wr" d="M8 0H17V5"/><circle class="mgt-knob" cx="8" cy="0" r="4.6"/><path class="mgt-grip" d="M5.6 -1.4h4.8M5.6 0h4.8M5.6 1.4h4.8"/></g><text class="mgt-tl" x="8" y="${T_BOT + 8}">${esc(tr("Tension"))}</text></g>`
      + pickSVG() + face + hudSVG(st));
    const sv = api.svg, plugG = sv.querySelector(".mgt-plugg"), pick = sv.querySelector(".mgt-pick"), wr = sv.querySelector(".mgt-wrench"), fill = sv.querySelector(".mgt-trkfill");
    const pinEls = [...sv.querySelectorAll(".mgt-pin")];
    let pickX = pinX(st, st.cur), shown = st.pins.map(() => 0), plugShift = 0, kick = 0;
    const at = (e) => { const i = e.i ?? st.cur; return [pinX(st, i), e.k === "set" ? SHEAR : REST - TRAVEL * (st.pins[i] ? st.pins[i].lift : 0) - 8]; };
    function hint() {
      const H = HINTS[wafer ? "wafer" : "pin"], P = st.pins[st.cur];
      let key = "go";
      if (st.tension < st.tLo) key = st.tension > 0.02 || st.pins.some((p) => p.lift > 0.05) ? "light" : "go";
      else if (st.tension > st.tHi) key = "stiff";
      else if (!wafer && st.pins.some((p) => p.state === "jam")) key = "jam";
      else if (!wafer && st.pins.some((p) => p.state === "false")) key = "false";
      const k = `${key}|${pc}`;
      if (last.hint === k) return; last.hint = k;
      const keys = pc ? ` · ${api.cap("Wheel")} ${api.cap("Q")}${api.cap("E")} ${esc(tr("tension"))} · ${api.cap("LMB")} ${api.cap("W")}${api.cap("S")} ${esc(tr("lift the pin"))} · ${api.cap("Space")} ${esc(tr("let go"))}` : "";
      api.setHint(`<span class="mgt-h ${key}">${esc(tr(H[key] || H.go))}</span>${keys}`);
    }
    function render(dt) {
      const k = clamp(dt / 70);
      const x = pinX(st, st.cur); pickX += (x - pickX) * clamp(dt / 60);
      const bound = bindIdx(st);
      st.pins.forEach((P, i) => {
        shown[i] += (P.lift - shown[i]) * (P.state === "set" || P.lift < shown[i] ? clamp(dt / 45) : 1);
        const el = pinEls[i], xi = pinX(st, i), keyLen = TRAVEL * (1 - P.h), bot = REST - TRAVEL * shown[i], split = bot - keyLen;
        el.classList.toggle("set", P.state === "set"); el.classList.toggle("jam", P.state === "jam"); el.classList.toggle("false", P.state === "false");
        el.classList.toggle("near", !!P.near); el.classList.toggle("cur", i === st.cur);
        el.classList.toggle("binding", mark && (wafer ? st.tension >= st.tLo && P.state !== "set" : i === bound));
        if (wafer) {
          const top = P.state === "set" ? SHEAR - 2 - keyLen * 0 : split - 9;
          const y0 = P.state === "set" ? SHEAR - 1 : split - 1, y1 = P.state === "set" ? REST - 3 : bot;
          el.querySelector(".mgt-wafer").setAttribute("d", `M${R1(xi - 2.6)} ${R1(Math.min(y0, top))}H${R1(xi + 2.6)}V${R1(y1)}H${R1(xi - 2.6)}Z`);
          const ny = P.state === "set" ? SHEAR : split;
          el.querySelector(".mgt-notch").setAttribute("d", `M${R1(xi - 3.4)} ${R1(ny)}H${R1(xi + 3.4)}`);
          el.querySelector(".mgt-split").setAttribute("d", `M${R1(xi - 4.4)} ${R1(ny)}H${R1(xi + 4.4)}`);
        } else {
          const dTop = (P.state === "set" ? SHEAR : split) - 11, dBot = P.state === "set" ? SHEAR : split;
          const waist = P.spool ? `M${R1(xi - 2.7)} ${R1(dTop)}H${R1(xi + 2.7)}V${R1(dTop + 3.5)}H${R1(xi + 1.4)}V${R1(dBot - 3.5)}H${R1(xi + 2.7)}V${R1(dBot)}H${R1(xi - 2.7)}V${R1(dBot - 3.5)}H${R1(xi - 1.4)}V${R1(dTop + 3.5)}H${R1(xi - 2.7)}Z` : `M${R1(xi - 2.7)} ${R1(dTop)}H${R1(xi + 2.7)}V${R1(dBot)}H${R1(xi - 2.7)}Z`;
          el.querySelector(".mgt-drv").setAttribute("d", waist);
          el.querySelector(".mgt-spring").setAttribute("d", springD(xi, 15.5, dTop));
          const kt = P.state === "set" ? REST - keyLen : split, kb = P.state === "set" ? REST : bot;
          el.querySelector(".mgt-keyp").setAttribute("d", `M${R1(xi - 2.7)} ${R1(kt)}H${R1(xi + 2.7)}V${R1(kb - 1.6)}L${R1(xi)} ${R1(kb)}L${R1(xi - 2.7)} ${R1(kb - 1.6)}Z`);
          el.querySelector(".mgt-split").setAttribute("d", `M${R1(xi - 4.4)} ${R1(dBot)}H${R1(xi + 4.4)}`);
        }
      });
      // the plug turns a hair with tension and with every set pin; a false set kicks it back
      const want = (st.tension >= st.tLo ? 0.35 + 0.25 * st.pins.filter((p) => p.state === "set").length : 0) - (st.pins.some((p) => p.state === "false") ? 1.1 : 0);
      plugShift += (want - plugShift) * k; kick = Math.max(0, kick - dt / 300);
      plugG.setAttribute("transform", `translate(${R2(plugShift)} 0)`);
      const ty = tensionY(st.tension);
      wr.setAttribute("transform", `translate(0 ${R2(ty)})`);
      fill.setAttribute("d", `M8 ${T_BOT}V${R2(ty)}`);
      sv.querySelector(".mgt-track").classList.toggle("stiff", st.tension > st.tHi);
      const tipY = REST + 1 - TRAVEL * st.lift, shake = (st.tension > st.tHi && st.lift > 0.14) || st.pins.some((p) => p.state === "jam" && st.lift > p.lift) ? (Math.random() - 0.5) * (api.reduced ? 0 : 0.8) : 0;
      placePick(pick, pickX + shake, tipY, 112, 72);
      hudUpdate(api, st, last);
      hint();
    }
    // ---- input
    let tId = null, pId = null, y0 = 0, base = 0, moved = 0;
    const nearest = (x) => { let b = 0, bd = 1e9; for (let i = 0; i < st.n; i++) { const d = Math.abs(pinX(st, i) - x); if (d < bd) { bd = d; b = i; } } return b; };
    const send = (ev) => { if (st.over) return; lockInput(st, ev); lockFeel(api, st, at); api.progress(progress(st)); if (st.over) finish(); };
    api.pointer({
      down(p, id) {
        if (st.over) return;
        if (p[0] < 16 && p[1] > T_TOP - 10) { tId = id; send(["t", clamp((T_BOT - p[1]) / (T_BOT - T_TOP))]); api.haptic("tap"); return; }
        pId = id; moved = 0;
        const i = nearest(p[0]); if (i !== st.cur) send(["x", i]);
        y0 = p[1]; base = st.lift;
      },
      move(p, id) {
        if (st.over) return;
        if (id === tId) { send(["t", clamp((T_BOT - p[1]) / (T_BOT - T_TOP))]); return; }
        if (id !== pId) return;
        const i = nearest(p[0]);
        if (i !== st.cur && Math.abs(p[0] - pinX(st, st.cur)) > (PIN_X1 - PIN_X0) / Math.max(1, st.n - 1) * 0.62) { send(["x", i]); y0 = p[1]; base = 0; return; }
        moved++;
        send(["l", clamp(base + (y0 - p[1]) / LIFT_DRAG)]);
      },
      up(s, id) {
        if (id === tId) { tId = null; return; }
        if (id === pId) { pId = null; send(["r"]); }
      },
      hover(p) { if (pc && !st.over && pId == null && p[0] >= 16) { const i = nearest(p[0]); if (i !== st.cur) send(["x", i]); } },
      wheel(dir, ev) { if (st.over) return; send(["t", clamp(st.tension - dir * (ev && ev.shiftKey ? 0.01 : 0.03))]); api.sfx("mg-dial"); },
    });
    if (pc) api.keys((k, ev, down) => {
      if (!down) { api.press(k, false); return; }
      api.press(k, true);
      const fine = ev && ev.shiftKey;
      if (k === "Q") send(["t", clamp(st.tension - (fine ? 0.01 : 0.03))]);
      else if (k === "E") send(["t", clamp(st.tension + (fine ? 0.01 : 0.03))]);
      else if (k === "W" || k === "Up") send(["l", clamp(st.lift + (fine ? 0.006 : 0.025))]);
      else if (k === "S" || k === "Down") send(["l", clamp(st.lift - (fine ? 0.006 : 0.025))]);
      else if (k === "A" || k === "Left") send(["x", Math.max(0, st.cur - 1)]);
      else if (k === "D" || k === "Right") send(["x", Math.min(st.n - 1, st.cur + 1)]);
      else if (k === "Space" || k === "Enter") send(["r"]);
    }, (k) => ["Q", "E", "W", "S", "A", "D", "Up", "Down", "Left", "Right", "Space", "Enter"].includes(k));
    api.frame((t, dt) => {
      if (!st.over && pId == null && !(pc && st.lift > 0)) lockInput(st, ["z", dt]);   // a resting pick straightens
      if (st.fx.length) { lockFeel(api, st, at); if (st.over) finish(); }
      render(dt);
    });
    render(16);
  }

  // ---- warded
  function wardedView(api, pz, pc, face, last, finish) {
    const st = pz.st, mark = !!st.cfg.mark;
    const wards = st.wards.map((W, i) => {
      const x = wx(W.at), gT = wy(W.g + st.tol), gB = wy(W.g - st.tol);
      return `<g class="mgt-wardg" data-i="${i}"><path class="mgt-ward" d="M${R1(x - 1.2)} ${WD.y1 - 2}H${R1(x + 1.2)}V${R2(gT)}H${R1(x - 1.2)}ZM${R1(x - 1.2)} ${R2(gB)}H${R1(x + 1.2)}V${WD.y0 + 2}H${R1(x - 1.2)}Z"/>`
        + `<path class="mgt-gap" d="M${R1(x)} ${R2(gT)}V${R2(gB)}"/>${mark ? `<circle class="mgt-gapc" cx="${R1(x)}" cy="${R2(wy(W.g))}" r=".8"/>` : ""}</g>`;
    }).join("");
    const lx = wx(0.97);
    api.draw(`${DEFS}${backdrop(pz.g || {})}`
      + `<rect class="mgt-body" x="12" y="${WD.y1 - 8}" width="88" height="${WD.y0 - WD.y1 + 16}" rx="4"/><rect class="mgt-wardway" x="${WD.x1 - 4}" y="${WD.y1 - 2}" width="${WD.x0 - WD.x1 + 6}" height="${WD.y0 - WD.y1 + 4}" rx="2"/>`
      + wards
      + `<g class="mgt-lever"><path class="mgt-lv" d="M${R1(lx - 3)} ${WD.y0}V${WD.y1 + 6}"/><path class="mgt-bolt" d="M${R1(lx - 9)} ${WD.y1 - 4}h12"/></g>`
      + `<text class="mgt-tl" x="${R1(lx)}" y="${WD.y0 + 9}">${esc(tr("bolt"))}</text>`
      + pickSVG() + face + hudSVG(st));
    const sv = api.svg, pick = sv.querySelector(".mgt-pick"), lev = sv.querySelector(".mgt-lever");
    const at = (e) => [wx(e.at ?? st.d), wy(e.y ?? st.y)];
    function render() {
      placePick(pick, wx(st.d), wy(st.y), 112, wy(st.y) * 0.3 + 52 * 0.7);
      sv.querySelectorAll(".mgt-wardg").forEach((el, i) => el.classList.toggle("passed", st.d > st.wards[i].at));
      lev.setAttribute("transform", `translate(0 ${R2(-st.lever * 12)})`);
      lev.classList.toggle("on", st.d >= st.wards[st.wards.length - 1].at + 0.05);
      hudUpdate(api, st, last);
      const reach = st.d >= st.wards[st.wards.length - 1].at + 0.05, k = `${reach}|${pc}`;
      if (last.hint !== k) { last.hint = k; api.setHint(esc(tr(reach ? "Now lift the bolt: drag up" : "Steer the tip through each gap in the wards")) + (pc ? ` · ${api.cap("LMB")} ${esc(tr("drag the pick"))} · ${api.cap("W")}${api.cap("A")}${api.cap("S")}${api.cap("D")} ${esc(tr("nudge the pick"))}` : "")); }
    }
    const send = (ev) => { if (st.over) return; lockInput(st, ev); lockFeel(api, st, at); api.progress(progress(st)); if (st.over) finish(); };
    let last2 = null, held = null;
    api.pointer({
      down(p, id) { if (st.over || held != null) return; held = id; last2 = p; },
      move(p, id) {
        if (id !== held || st.over) return;
        const dd = -(p[0] - last2[0]) / (WD.x0 - WD.x1), dy = -(p[1] - last2[1]) / (WD.y0 - WD.y1);
        last2 = p; send(["m", st.d + dd, st.y + dy]);
      },
      up(s, id) { if (id === held) held = null; },
    });
    if (pc) api.keys((k, ev, down) => {
      if (!down) { api.press(k, false); return; }
      api.press(k, true);
      const f = ev && ev.shiftKey ? 0.006 : 0.025;
      if (k === "A" || k === "Left") send(["m", st.d + f, st.y]);
      else if (k === "D" || k === "Right") send(["m", st.d - f, st.y]);
      else if (k === "W" || k === "Up") send(["m", st.d, st.y + f * 1.6]);
      else if (k === "S" || k === "Down") send(["m", st.d, st.y - f * 1.6]);
    }, (k) => ["W", "A", "S", "D", "Up", "Down", "Left", "Right"].includes(k));
    api.frame((t, dt) => { if (!st.over && held == null) lockInput(st, ["z", dt]); if (st.fx.length) { lockFeel(api, st, at); if (st.over) finish(); } render(); });
    render();
  }

  // ---- rune rings (Master locks, old Nordic and Dwemer locks, heist vaults)
  /* small rune glyphs (Elder-Futhark-like ink strokes, ±2.2 units) */
  const GLYPHS = ["M0 -2.2V2.2M0 -2.2L1.6 -0.6", "M-1.2 -2.2V2.2M-1.2 -0.4L1.2 -2.2", "M0 -2.2V2.2M-1.4 -1L1.4 1", "M-1.3 -2.2V2.2M-1.3 -2.2L1.3 -0.2L-1.3 1.6", "M-1.4 2.2L0 -2.2L1.4 2.2", "M0 -2.2V2.2M-1.4 -2.2L1.4 0", "M-1.4 -2.2V2.2M1.4 -2.2V2.2M-1.4 -1.2L1.4 1.2", "M0 -2.2L1.5 0L0 2.2L-1.5 0Z", "M-1.3 -2.2L1.3 2.2M1.3 -2.2L-1.3 2.2", "M0 -2.2V2.2M-1.5 -0.8L0 -2.2L1.5 -0.8"];
  function runeView(api, pz, pc, face, last, finish) {
    const st = pz.st;
    const ring = (R, i) => {
      const r = ringR(st, i), glyphs = range(12).map((k) => { const a = k * 30, rad = (a - 90) * Math.PI / 180; return `<g class="mgt-gl${k === 0 ? " g0" : ""}" transform="translate(${R1(Math.cos(rad) * r)} ${R1(Math.sin(rad) * r)}) rotate(${a})"><path d="${GLYPHS[(k + i * 3) % GLYPHS.length]}"/></g>`; }).join("");
      const notch = (() => { const a = -R.gate - 90, rad = a * Math.PI / 180; return `<path class="mgt-gate" d="M${R1(Math.cos(rad) * (r - 3.6))} ${R1(Math.sin(rad) * (r - 3.6))}L${R1(Math.cos(rad) * (r + 3.6))} ${R1(Math.sin(rad) * (r + 3.6))}"/>`; })();
      return `<g class="mgt-ring" data-i="${i}"><circle class="mgt-rband" r="${r}"/><circle class="mgt-rin" r="${r - 3.4}"/><circle class="mgt-rout" r="${r + 3.4}"/>${glyphs}${notch}</g>`;
    };
    api.draw(`${DEFS}${backdrop(pz.g || {})}`
      + `<circle class="mgt-dial" cx="${RC[0]}" cy="${RC[1]}" r="43.5"/><g transform="translate(${RC[0]} ${RC[1]})">${st.rings.map(ring).join("")}<circle class="mgt-hub" r="${ringR(st, st.n - 1) - 5}"/></g>`
      + `<g class="mgt-fence"><circle class="mgt-warm" cx="${RC[0]}" cy="${RC[1] - ringR(st, 0)}" r="7" fill="url(#mgtWarm)" opacity="0"/><path class="mgt-sty" d="M${RC[0]} ${RC[1] - 46}V${RC[1] - ringR(st, 0) + 2}"/><path class="mgt-styh" d="M${RC[0] - 3} ${RC[1] - 47.5}h6"/></g>`
      + `<g class="mgt-press"><circle cx="12" cy="86" r="8.5"/><path d="${GLYPHS[7]}" transform="translate(12 84) scale(1.3)"/><text x="12" y="92.4">${esc(tr("Press"))}</text></g>`
      + face + hudSVG(st));
    const sv = api.svg, rings = [...sv.querySelectorAll(".mgt-ring")], warm = sv.querySelector(".mgt-warm"), sty = sv.querySelector(".mgt-fence");
    const at = () => [RC[0], RC[1] - ringR(st, Math.min(st.cur, st.n - 1))];
    let shown = st.rings.map((R) => R.a), jig = 0;
    function render(dt) {
      st.rings.forEach((R, i) => {
        shown[i] += ((((R.a - shown[i] + 540) % 360) - 180)) * clamp(dt / 50);
        rings[i].setAttribute("transform", `rotate(${R2(shown[i])})`);
        rings[i].classList.toggle("cur", i === st.cur); rings[i].classList.toggle("set", R.set);
        rings[i].classList.toggle("mark", !!st.cfg.mark && i === st.cur);
      });
      const p = st.cur < st.n ? runeFeel(st) : 0;
      warm.setAttribute("cy", R1(RC[1] - ringR(st, Math.min(st.cur, st.n - 1))));
      warm.setAttribute("opacity", R2(p * p));
      jig = api.reduced ? 0 : p > 0.6 ? (Math.random() - 0.5) * p * 0.7 : 0;
      sty.setAttribute("transform", `translate(${R2(jig)} 0)`);
      hudUpdate(api, st, last);
      const k = `${st.cur}|${pc}`;
      if (last.hint !== k) { last.hint = k; api.setHint(`${esc(tr("Turn the ring until the rune under the pin glows hot, then press"))} (${Math.min(st.cur + 1, st.n)}/${st.n})` + (pc ? ` · ${api.cap("Wheel")} ${api.cap("A")}${api.cap("D")} ${esc(tr("turn the ring"))} · ${api.cap("Space")} ${esc(tr("press it"))}` : "")); }
    }
    const send = (ev) => { if (st.over) return; lockInput(st, ev); lockFeel(api, st, at); api.progress(progress(st)); if (st.over) finish(); };
    const turn = (d) => { const R = st.rings[st.cur]; if (R) send(["a", R.a + d]); };
    let held = null, lastA = null, travel = 0, downP = null;
    const angAt = (p) => angOf(p[0] - RC[0], p[1] - RC[1]);
    const onPress = (p) => Math.hypot(p[0] - 12, p[1] - 86) < 10 || Math.hypot(p[0] - RC[0], p[1] - (RC[1] - ringR(st, Math.min(st.cur, st.n - 1)))) < 6;
    api.pointer({
      down(p, id) { if (st.over || held != null) return; held = id; lastA = angAt(p); travel = 0; downP = p; },
      move(p, id) {
        if (id !== held || st.over) return;
        if (Math.hypot(p[0] - RC[0], p[1] - RC[1]) < 3) return;
        if (Math.hypot(p[0] - downP[0], p[1] - downP[1]) <= 1.6 && !travel) return;   // a tap on the stone or the pin, not a turn
        const a = angAt(p), d = ((a - lastA + 540) % 360) - 180; lastA = a; travel += Math.abs(d) + 1e-6;
        turn(d);
      },
      up(s, id) {
        if (id !== held) return; held = null;
        const p = s[s.length - 1];
        if (Math.hypot(p[0] - downP[0], p[1] - downP[1]) <= 1.6 && onPress(downP)) { api.haptic("tap"); send(["s"]); }
      },
      wheel(dir, ev) { turn(dir * (ev && ev.shiftKey ? 0.5 : 3)); },
    });
    if (pc) api.keys((k, ev, down) => {
      if (!down) { api.press(k, false); return; }
      api.press(k, true);
      const f = ev && ev.shiftKey ? 0.5 : 2;
      if (k === "A" || k === "Left") turn(-f); else if (k === "D" || k === "Right") turn(f);
      else if (k === "Q") turn(-10); else if (k === "E") turn(10);
      else if (k === "Space" || k === "Enter") send(["s"]);
    }, (k) => ["A", "D", "Q", "E", "Left", "Right", "Space", "Enter"].includes(k));
    api.frame((t, dt) => { if (!st.over && held == null) lockInput(st, ["z", dt]); if (st.fx.length) { lockFeel(api, st, at); if (st.over) finish(); } render(dt); });
    render(16);
  }

  // ================================================================== POCKETS: the game (mgcore def)
  const pocket = C.define({
    id: "pickpocket",
    tip: "Slow hands are quiet hands. Into the pocket through its mouth, take the purse, back to your sleeve. Freeze when they look",
    tipPC: "Hold the mouse and move your hand (Shift: careful hand, W A S D: nudge). Through the mouth, take the purse, back to your sleeve",
    setup(ctx) {
      const g = ctx.g || {}, cfg = Object.assign({}, g.cfg || { w: calPocket(g.chance ?? 0.5, g.weight ?? 0.5), weight: g.weight ?? 0.5 });
      cfg.w = (cfg.w || 1) * (ctx.w || 1);
      const seed = g.seed != null ? g.seed >>> 0 : Math.floor(ctx.rnd() * 2147483647);
      return { st: ppMake(seed, cfg), g, seed, vb: [0, 0, 100, 100] };
    },
    score(pz, ans) {
      if (!ans || !ans.hit) return { score: 0, parts: { caught: !!(ans && ans.caught) } };
      return { score: clamp(1 - 0.55 * (ans.peak || 0), 0.36, 1), parts: { peak: Math.round((ans.peak || 0) * 100) } };
    },
    sim(pz, skill, rnd) { const st = simPocket(pz.st, skill, rnd); return { hit: st.hit, caught: st.caught, peak: st.peak }; },
    demo(pz, pc) {
      const st = pz.st, pk = st.pk, path = [st.sleeve, pk.via, [pk.mouth[0], pk.mouth[1] - 7], [pk.mouth[0], pk.mouth[1] + 1], pk.purse, [pk.mouth[0], pk.mouth[1] - 7], pk.via, st.sleeve];
      return pc ? { keys: ["LMB", "Shift"], strokes: [path], line: "Hold and move slowly: through the mouth, take the purse, back to your sleeve" } : { strokes: [path], line: "Drag slowly: through the mouth, take the purse, back to your sleeve" };
    },
    view: (api, pz) => pocketView(api, pz, false),
    viewPC: (api, pz) => pocketView(api, pz, true),
  });
  /* the mark is drawn in ink for now (a figure from behind); the market behind is the real shop-market painting */
  if (typeof ARTTODO !== "undefined") ARTTODO.add("mg-pickpocket-mark", { size: "1024×1024, transparent", file: "mg-pickpocket-mark.webp", what: "A townsperson seen from behind, three-quarter view, standing: hooded wool coat, a belt with a leather pouch on the left hip, a side coat pocket on the right, a satchel on the back; hand-drawn, warm muted colours (to replace)", where: "The pickpocket mini-game (mg_thief.js pocketView): drawn in ink as a stand-in" });
  const polyD = (pts) => "M" + pts.map((p) => R1(p[0]) + " " + R1(p[1])).join("L") + "Z";
  function pocketView(api, pz, pc) {
    const st = pz.st, pk = st.pk, g = pz.g || {};
    api.leaveAnswer = () => ({ hit: false, left: true });
    api.el._pocket = st; api.el._feed = (ev) => ppInput(st, ev);
    const pockets = Object.entries(POCKETS).map(([id, P]) => {
      const [x0, y0, x1, y1] = P.box, tgt = id === st.pid;
      const shape = id === "pouch" ? `M${x0} ${y0}H${x1}L${x1 + 1} ${y1 - 5}Q${(x0 + x1) / 2} ${y1 + 3} ${x0 - 1} ${y1 - 5}Z` : id === "pocket" ? `M${x0} ${y0}H${x1}V${y1}H${x0}Z` : `M${x0} ${y0}H${x1}V${y1 - 2}Q${(x0 + x1) / 2} ${y1 + 2} ${x0} ${y1 - 2}Z`;
      const extra = id === "pouch" ? `<path class="mgq-tie" d="M${P.mouth[0] - 3} ${y0 - 2.5}L${P.mouth[0]} ${y0 + 1}L${P.mouth[0] + 3} ${y0 - 2.5}"/>` : id === "satchel" ? `<path class="mgq-strap" d="M${x0 + 2} ${y0}L60 22M${x1 - 1} ${y0}L64 24"/>` : `<path class="mgq-flap" d="M${x0 - 0.5} ${y0}H${x1 + 0.5}"/>`;
      return `<g class="mgq-pk ${id}${tgt ? " tgt" : ""}"><path class="mgq-leather" d="${shape}"/>${extra}`
        + (tgt ? `<path class="mgq-mouth" d="M${R1(P.mouth[0] - st.slot)} ${P.mouth[1]}H${R1(P.mouth[0] + st.slot)}"/><g class="mgq-purse"><ellipse cx="${P.purse[0]}" cy="${P.purse[1]}" rx="3.2" ry="2.5"/><path d="M${P.purse[0] - 1.6} ${P.purse[1] - 2.2}l1.6 -1.2l1.6 1.2"/></g>` : "")
        + `</g>`;
    }).join("");
    api.draw(`${DEFS}<image href="shop-market.webp" x="-40" y="-12" width="180" height="124" preserveAspectRatio="xMidYMid slice" opacity=".38"/><rect x="-10" y="-10" width="120" height="120" fill="url(#mgtVig)"/>`
      + `<path class="mgq-cone" d=""/><path class="mgq-cone-e" d=""/>`
      + `<g class="mgq-mark"><path class="mgq-coat" d="${polyD(BODY)}"/><path class="mgq-fold" d="M44 30Q47 60 43 98M57 32Q54 62 58 98M30 58H70"/><path class="mgq-belt" d="M29 58.5H71"/>`
      + `<path class="mgq-arm" d="M27 33Q20 52 22 64M73 33Q80 52 78 64"/><circle class="mgq-head" cx="${HEAD[0]}" cy="${HEAD[1]}" r="8"/><path class="mgq-hair" d="M42.6 12Q50 3 57.4 12Q55 17 50 17.6Q45 17 42.6 12Z"/><path class="mgq-ear" d=""/></g>`
      + pockets
      + `<g class="mgq-sleeve"><circle cx="${st.sleeve[0]}" cy="${st.sleeve[1]}" r="${SLEEVE_R}"/><text x="${st.sleeve[0]}" y="${st.sleeve[1] + 1.4}">${esc(tr("sleeve"))}</text></g>`
      + `<g class="mgq-eye" transform="translate(12 9)"><path class="mgq-eyeo" d="M-7 0Q0 -5 7 0Q0 5 -7 0Z"/><path class="mgq-lid" d=""/><circle class="mgq-iris" r="1.8"/><path class="mgq-sus" d=""/></g><text class="mgq-word" x="22" y="10.4"></text>`
      + `<g class="mgq-hand"><path class="mgq-glove" d="M-3 3.6Q-4.4 -1 -2.4 -3.4L-2 -6.2Q-1.4 -7 -0.8 -6.2L-0.5 -3.6L0 -7.2Q0.6 -8 1.2 -7.2L1.3 -3.4L2.2 -6Q2.9 -6.6 3.3 -5.8L3 -2Q4.6 -1.2 3.6 1.4Q2.6 4.2 -3 3.6Z"/><g class="mgq-held"><ellipse cx="0" cy="-1" rx="2.6" ry="2"/></g></g>`
      + (g.face ? "" : ""));
    const sv = api.svg, hand = sv.querySelector(".mgq-hand"), cone = sv.querySelector(".mgq-cone"), coneE = sv.querySelector(".mgq-cone-e"), lid = sv.querySelector(".mgq-lid"), iris = sv.querySelector(".mgq-iris"), sus = sv.querySelector(".mgq-sus"), word = sv.querySelector(".mgq-word"), ear = sv.querySelector(".mgq-ear");
    let pend = null, held = null, lastP = null, finished = false, seen = false, shownA = 0, lastMoveT = 0;
    const finish = () => {
      if (finished) return; finished = true;
      const ans = { hit: st.hit, caught: st.caught, peak: st.peak };
      if (st.hit) { api.impact(st.hand[0], st.hand[1], { power: 0.9, kind: "mote", col: [255, 226, 150], sound: "coin", haptic: "good", n: 18 }); }
      else { api.el.classList.add("mgq-caught"); api.impact(HEAD[0], HEAD[1] + 4, { power: 1.1, kind: "fleck", col: [213, 94, 0], sound: "mg-caught", haptic: "poor" }); }
      setTimeout(() => api.done(ans), api.reduced ? 100 : 520);
    };
    const feel = () => {
      for (const e of st.fx.splice(0)) {
        if (e.k === "rustle" || e.k === "brush" || e.k === "fast" || e.k === "clink") {
          const big = e.n > 0.06, col = big ? [213, 94, 0] : [230, 159, 0];
          if (e.n > 0.008) { api.fx.bloom(e.x, e.y, { r: 6 + 40 * Math.min(0.5, e.n), c: col, a: 0.5, ring: true }); api.sfx(e.k === "clink" ? "mg-clink" : e.k === "fast" ? "mg-rustle" : "mg-rustle"); api.haptic(big ? "step" : "tick"); }
        } else if (e.k === "grab") { api.impact(st.hand[0], st.hand[1], { power: 0.5, kind: "mote", col: [240, 200, 110], sound: "mg-clink", haptic: "good", n: 8, shake: 0 }); api.el.classList.add("mgq-got"); }
        else if (e.k === "in" || e.k === "out") { api.sfx("mg-pin"); api.haptic("tick"); }
      }
    };
    function hint() {
      const look = C.angDiff(st.gaze, st.gaze0) > 20, k = `${st.got}|${look}|${pc}`;
      if (look !== seen) { seen = look; if (look) api.haptic("step"); }
      if (k === hint.k) return; hint.k = k;
      const t = look ? "They're looking round: hold still" : st.got ? "Got it. Back to your sleeve, slowly" : "Slowly to the pocket's mouth (the gold slot), then take the purse";
      api.setHint(`<span class="mgq-h${look ? " look" : ""}">${esc(tr(t))}</span>` + (pc ? ` · ${api.cap("LMB")} ${esc(tr("move your hand"))} · ${api.cap("Shift")} ${esc(tr("careful hand"))}` : ""));
    }
    function render(dt) {
      const L = 140, a0 = st.gaze - CONE, a1 = st.gaze + CONE, P = (a) => [HEAD[0] + Math.cos(a * Math.PI / 180) * L, HEAD[1] + Math.sin(a * Math.PI / 180) * L];
      const p0 = P(a0), p1 = P(a1), d = `M${HEAD[0]} ${HEAD[1]}L${R1(p0[0])} ${R1(p0[1])}L${R1(p1[0])} ${R1(p1[1])}Z`;
      cone.setAttribute("d", d); coneE.setAttribute("d", `M${R1(p0[0])} ${R1(p0[1])}L${HEAD[0]} ${HEAD[1]}L${R1(p1[0])} ${R1(p1[1])}`);
      const inside = inCone(st, st.hand); cone.classList.toggle("on", inside); coneE.classList.toggle("on", inside);
      // the head turns: an ear shows on the side they're looking
      const ga = st.gaze * Math.PI / 180, ex = HEAD[0] + Math.cos(ga) * 7.4, ey = HEAD[1] + 1 + Math.sin(ga) * 2;
      ear.setAttribute("d", `M${R1(ex)} ${R1(ey - 1.6)}q${R1(Math.cos(ga) * 1.8)} 1.6 0 3.2`);
      hand.setAttribute("transform", `translate(${R2(st.hand[0])} ${R2(st.hand[1])}) rotate(${st.pk.side === "L" ? 25 : -25})`);
      hand.classList.toggle("in", st.inside);
      shownA += (st.A - shownA) * clamp(dt / 90);
      const o = 0.6 + 3.4 * clamp(shownA);
      lid.setAttribute("d", `M-7 0Q0 ${R1(-o)} 7 0Q0 ${R1(o)} -7 0Z`);
      iris.setAttribute("r", R2(0.6 + 1.6 * clamp(shownA))); iris.classList.toggle("hot", shownA > 0.66);
      const su = clamp(st.sus); sus.setAttribute("d", su > 0.02 ? `M${R1(-7 + 14 * su)} -4.4v8.8` : "");
      word.textContent = tr(shownA > 0.75 ? "Suspicious!" : shownA > 0.4 ? "Uneasy" : "Unaware");
      word.setAttribute("class", "mgq-word" + (shownA > 0.75 ? " hot" : shownA > 0.4 ? " warm" : ""));
      hint();
    }
    api.pointer({
      down(p, id) { if (st.over || held != null) return; held = id; lastP = p; },
      move(p, id, s, ev) {
        if (id !== held || st.over) return;
        const k = pc && ev && ev.shiftKey ? 0.4 : 1, dx = (p[0] - lastP[0]) * k, dy = (p[1] - lastP[1]) * k; lastP = p;
        const from = pend || st.hand; pend = [clamp(from[0] + dx, 0, 100), clamp(from[1] + dy, 0, 100)];
      },
      up(s, id) { if (id === held) held = null; },
    });
    if (pc) api.keys((k, ev, down) => {
      if (!down) { api.press(k, false); return; }
      api.press(k, true);
      const f = ev && ev.shiftKey ? 0.5 : 1.2, from = pend || st.hand, dir = { W: [0, -1], Up: [0, -1], S: [0, 1], Down: [0, 1], A: [-1, 0], Left: [-1, 0], D: [1, 0], Right: [1, 0] }[k];
      if (dir) { ppMove(st, from[0] + dir[0] * f, from[1] + dir[1] * f, 160); pend = null; }
    }, (k) => ["W", "A", "S", "D", "Up", "Down", "Left", "Right"].includes(k));
    api.frame((t, dt) => {
      // speed is measured on the real clock between moves (a slow, busy phone's frames must not make a hand "fast")
      const nowT = performance.now(), real = Math.min(2000, nowT - (lastMoveT || nowT - dt)); lastMoveT = nowT;
      if (!st.over && pend) { ppMove(st, pend[0], pend[1], Math.max(8, real)); pend = null; }
      if (!st.over) ppRest(st, real);
      if (st.fx.length) feel();
      api.progress(st.got ? 0.6 + 0.4 * clamp(1 - Math.hypot(st.hand[0] - st.sleeve[0], st.hand[1] - st.sleeve[1]) / 80) : 0.6 * clamp(1 - Math.hypot(st.hand[0] - pk.purse[0], st.hand[1] - pk.purse[1]) / 90));
      if (st.over) finish();
      render(dt);
    });
    render(16);
  }

  // ================================================================== perks: real effects on old perk ids
  const PERK_FX = [
    ["quick_hands", [["lockmark", 1, {}]], "In the lockpicking game the binding pin, the ring to turn and the middle of each ward gap are marked."],
    ["dwemer_lore", [["lockwide", 1, {}]], "Rune locks warm up from twice as far."],
    ["cutpurse", [["pickclink", 1, {}]], "In the pickpocket game the coins you lift don't clink."],
    ["misdirection", [["pickturn", 0.5, {}]], "In the pickpocket game a noise turns the mark's head only half as far."],
  ];
  if ((typeof PFX !== "undefined") && PFX.FX) for (const [id, fxl] of PERK_FX) { const cur = PFX.FX[id] || []; if (!cur.some(([k]) => k === fxl[0][0])) PFX.FX[id] = cur.concat(fxl); }
  const PERK_PL = {
    "In the lockpicking game the binding pin, the ring to turn and the middle of each ward gap are marked.": "W minigrze otwierania zamków zablokowany bolec, pierścień do obrócenia i środek każdej szczeliny w zapadkach są zaznaczone.",
    "Rune locks warm up from twice as far.": "Zamki runiczne nagrzewają się z dwa razy większej odległości.",
    "In the pickpocket game the coins you lift don't clink.": "W minigrze kradzieży kieszonkowej monety, które wyciągasz, nie brzęczą.",
    "In the pickpocket game a noise turns the mark's head only half as far.": "W minigrze kradzieży kieszonkowej hałas obraca głowę ofiary tylko o połowę mniej.",
    "In the lockpicking game every set band and ward gap is 15/30% wider, and a pick bends 25/50% longer before it snaps.": "W minigrze otwierania zamków każde pasmo i szczelina są o 15/30% szersze, a wytrych wygina się o 25/50% dłużej, zanim pęknie.",
  };
  function addLine(id, line) {
    const p = (typeof PERKS !== "undefined") && PERKS.BY_ID ? PERKS.BY_ID[id] : null; if (!p || String(p.desc).includes(line)) return;
    const m = String(p.desc).match(/^(.*?)\s*(\[[^\]]*\])?\s*$/), body = m[1], tag = m[2] || "";
    p.desc = `${body} ${line}${tag ? " " + tag : ""}`;
    try { for (const tree of Object.values(PERKS.TREES || {})) for (const row of tree) if (row[0] === id) row[5] = p.desc; } catch (e) { /* tree layout differs */ }
    if (typeof PERKDESC_PL !== "undefined" && PERKDESC_PL[body] && PERK_PL[line]) PERKDESC_PL[`${body} ${line}`] = `${PERKDESC_PL[body]} ${PERK_PL[line]}`;
  }
  for (const [id, , line] of PERK_FX) addLine(id, line);
  /* Steady Pick's words follow the new game (same id, same numbers: lockfeel 0.15 a rank) */
  try {
    const sp = (typeof PERKS !== "undefined") && PERKS.BY_ID ? PERKS.BY_ID.steady_pick : null;
    const NEW = "In the lockpicking game every set band and ward gap is 15/30% wider, and a pick bends 25/50% longer before it snaps.";
    if (sp && /sweet spot/.test(String(sp.desc))) { sp.desc = String(sp.desc).replace(/In the lockpicking game the sweet spot is 15\/30% wider, and a pick bends 25\/50% longer before it snaps\./, NEW); if (typeof PERKDESC_PL !== "undefined") PERKDESC_PL[NEW] = PERK_PL[NEW]; }
  } catch (e) { /* no perks here */ }
  /* what a save's perks do to the games (lockgame.js / pickgame.js ask) */
  const pfx = (s, k) => { try { return s && typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0; } catch (e) { return 0; } };
  const lockPerks = (s) => ({ feel: clamp(pfx(s, "lockfeel"), 0, 0.6), mark: pfx(s, "lockmark") > 0, wide: pfx(s, "lockwide") > 0 || pfx(s, "dwlore") > 0 });
  const pickPerks = (s) => ({ clink: !(pfx(s, "pickclink") > 0), turn: pfx(s, "pickturn") > 0 ? 0.5 : 1 });

  // ================================================================== Polish
  if (typeof I18N_EXTRA === "undefined" && typeof globalThis !== "undefined") globalThis.I18N_EXTRA = { words: {}, pat: [] };
  const PL = {
    // locks
    "Warded lock": "Zamek zapadkowy", "Wafer lock": "Zamek płytkowy", "Pin lock": "Zamek bębenkowy", "Spool-pin lock": "Zamek z bolcami szpulowymi", "Rune lock": "Zamek runiczny",
    "Novice level": "poziom nowicjusza", "Apprentice level": "poziom ucznia", "Adept level": "poziom adepta", "Expert level": "poziom eksperta", "Master level": "poziom mistrza",
    "Tension": "Napięcie", "tension": "napięcie", "lift the pin": "podnieś bolec", "let go": "puść", "bolt": "rygiel", "drag the pick": "przeciągnij wytrych", "nudge the pick": "popchnij wytrych", "Press": "Wciśnij", "turn the ring": "obróć pierścień", "press it": "wciśnij",
    "Unbreakable pick": "Niezniszczalny wytrych", "Leave it": "Zostaw", "Open!": "Otwarte!", "Locked": "Zamknięte", "Wheel": "Kółko",
    "Nothing binds: more tension on the wrench": "Nic nie stawia oporu: mocniej napnij napinacz",
    "Too stiff: ease the tension": "Za sztywno: zmniejsz napięcie",
    "Overset! Let the tension off to reset the pins": "Za wysoko! Puść napięcie, by bolce opadły od nowa",
    "False set: ease the tension a little and lift through": "Fałszywe osadzenie: odrobinę zmniejsz napięcie i podnieś dalej",
    "Find the pin that resists, lift it to the gold line and let go": "Znajdź bolec, który stawia opór, podnieś go do złotej linii i puść",
    "Nothing catches: more tension on the wrench": "Nic nie łapie: mocniej napnij napinacz",
    "Lift each wafer to the gold line and let go (any order)": "Podnieś każdą płytkę do złotej linii i puść (w dowolnej kolejności)",
    "Now lift the bolt: drag up": "Teraz podnieś rygiel: przeciągnij w górę",
    "Steer the tip through each gap in the wards": "Przeprowadź końcówkę przez każdą szczelinę w zapadkach",
    "Turn the ring until the rune under the pin glows hot, then press": "Obracaj pierścień, aż runa pod trzpieniem rozżarzy się, potem wciśnij",
    "Tension on the wrench, then lift each pin to the gold line and let go. Only the binding pin sets": "Napnij napinacz, potem podnoś każdy bolec do złotej linii i puszczaj. Osadza się tylko bolec, który stawia opór",
    "Wheel or Q / E: tension. Hold the mouse on a pin and move up (or W / S), let go (Space) on the gold line": "Kółko albo Q / E: napięcie. Przytrzymaj mysz na bolcu i przesuń w górę (albo W / S), puść (Spacja) na złotej linii",
    "Steer the tip through each gap, then lift the bolt": "Przeprowadź końcówkę przez każdą szczelinę, potem podnieś rygiel",
    "Turn the ring until the rune glows, then press": "Obracaj pierścień, aż runa się rozżarzy, potem wciśnij",
    "Tension, then lift the pin that resists to the gold line": "Napięcie, potem podnieś do złotej linii bolec, który stawia opór",
    "Tension on the left, then lift the pin that resists to the gold line": "Napięcie po lewej, potem podnieś do złotej linii bolec, który stawia opór",
    // pockets
    "Slow hands are quiet hands. Into the pocket through its mouth, take the purse, back to your sleeve. Freeze when they look": "Wolne ręce to ciche ręce. Do kieszeni przez jej otwór, weź sakiewkę, z powrotem do rękawa. Zamrzyj, gdy się oglądają",
    "Hold the mouse and move your hand (Shift: careful hand, W A S D: nudge). Through the mouth, take the purse, back to your sleeve": "Przytrzymaj mysz i ruszaj ręką (Shift: ostrożna ręka, W A S D: po trochu). Przez otwór, weź sakiewkę, z powrotem do rękawa",
    "Hold and move slowly: through the mouth, take the purse, back to your sleeve": "Przytrzymaj i ruszaj powoli: przez otwór, weź sakiewkę, z powrotem do rękawa",
    "Drag slowly: through the mouth, take the purse, back to your sleeve": "Przeciągaj powoli: przez otwór, weź sakiewkę, z powrotem do rękawa",
    "sleeve": "rękaw", "They're looking round: hold still": "Oglądają się: nie ruszaj się",
    "Got it. Back to your sleeve, slowly": "Mam ją. Z powrotem do rękawa, powoli",
    "Slowly to the pocket's mouth (the gold slot), then take the purse": "Powoli do otworu kieszeni (złota szczelina), potem weź sakiewkę",
    "move your hand": "rusz ręką", "careful hand": "ostrożna ręka", "Suspicious!": "Podejrzliwy!", "Uneasy": "Niespokojny", "Unaware": "Nieświadomy",
    "Walk away": "Odejdź", "Got it!": "Mam!", "Caught!": "Złapany!", "Pickpocketing": "Kradzież kieszonkowa",
    "You leave the gate for now.": "Na razie zostawiasz kratę.",
    "belt pouch": "sakiewka przy pasie", "coat pocket": "kieszeń płaszcza", "shoulder satchel": "torba na ramieniu",
  };
  if (typeof I18N_EXTRA !== "undefined") {
    for (const k in PL) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = PL[k];
    for (const k in PERK_PL) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = PERK_PL[k];
  }

  return { MECHS, MECH_NAME, COUNT, BASE, mechFor, lockMake, lockInput, lockReplay, simLock, calLock, lockCfg, oldOdds, bindIdx, bandOf, progress, runeFeel,
    POCKETS, BODY, HEAD, SLEEVE, V_SAFE, CONE, ppMake, ppInput, ppMove, ppRest, simPocket, calPocket, inCone,
    lock, pocket, PERK_FX, PERK_PL, PL, lockPerks, pickPerks, pinX, ringR, wx, wy, T_TOP, T_BOT, LIFT_DRAG, SHEAR, REST, TRAVEL };
})();
if (typeof module !== "undefined") module.exports = MGTHIEF;
