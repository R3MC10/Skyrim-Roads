/* warbeat_strain.js: strain and cracking for the Warbeat. [OURS] (warbeat stage 3) Design and terms: COMBAT2.md §3.
   Every foe has a STRAIN gauge (under its health). Hits raise it; it drains when no one has hit it for a moment.
     - Emberhands raise it fast (their spells, more still when the element changes from the last hit).
     - Hewers raise it a little, but a Hewer's blow keeps it from draining for a few seconds.
     - A shield bash pushes it up a chunk; everyone else's hits raise it a bit.
   When it's full the foe CRACKS for a few seconds:
     - its bar stops (it reels), its wind-up / channelled spell / a boss's big attack coming is broken;
     - it takes more damage: +50% at first, +10% more for every hit in the chain, up to +150% (the 40% hit cap stays:
       no one-shots, even cracked);
     - a power attack or a shield bash knocks it down (a stun of 1 turn through stun.js, so bosses can shake it off).
   Then the gauge empties. Bosses fill slower and crack shorter, elites in between; a boss changing phase shakes off half of it (a crack ends).
   Every foe on the field has its own gauge. Role perks (warbeat_roles.js PERK) add strain effects.
   Pure (works in node: tests/test_warbeat_strain.js). The screen part is in warbeat_ui.js (gauge, flash, cut-in). */
const WBSTRAIN = (() => {
  const has = (x) => typeof x !== "undefined";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CFG = {
    perHit: 0.08,          // every hit that lands
    perShare: 1.6,         // + this × the share of its health the hit took
    maxHit: 0.35,          // one hit fills at most this much
    role: { emberhand: 1.9, hewer: 1.0, hexweaver: 1.0, shieldwall: 0.9, skald: 0.8, bonesetter: 0.7, none: 0.9 },
    mixed: 1.3,            // an Emberhand's spell of another element than the last hit
    bash: 0.14,            // a shield bash adds this on top
    keep: 4000,            // ms a Hewer's blow keeps the gauge from draining
    idle: 2000,            // ms after a hit before it drains
    drain: 0.04,           // per second of fight time
    crack: { "": 5000, elite: 4000, boss: 3000 },   // how long a crack lasts
    gain: { "": 1, elite: 0.9, boss: 0.8 },           // how fast it fills
    bonus0: 0.5, bonusStep: 0.1, bonusMax: 1.5,       // more damage taken while cracked
    party: 0.35,           // a party's many blows: each fills it 1 / (1 + this × the other players) as much (4 heroes ≈ twice solo's pace, not four times)
    phase: 0.5,            // a boss changing phase shakes off this share of its strain (a crack ends)
    foeHp: 1.12,           // foes in a fight with strain are this much tougher (sims: tests/test_bal_sim_warbeat.js)
    perk: { keep: 2000, ember: 0.25, bashDown: 2, hexLonger: 1000, skaldPush: 0.1 },
  };
  const R = () => ((typeof WBROLES !== "undefined") ? WBROLES : null);
  const spellOf = (a) => { const [k, id] = String(a || "").split(":"); return (k === "spell" || k === "dual" || k === "scroll") && (typeof D !== "undefined") && D.SPELLS ? D.SPELLS[id] || null : null; };
  const elOf = (a) => { const sp = spellOf(a); return sp ? sp.element || null : null; };
  const tierOf = (sess) => { try { return (typeof STUN !== "undefined") && STUN.tier ? STUN.tier(sess.f, sess) : sess.f.e.boss ? "boss" : ""; } catch (e) { return ""; } };
  const perk = (d, role) => { try { const W = R(); return W ? W.perkOf(d.sess.f.s, role, d.sess.f) : 0; } catch (e) { return 0; } };

  // ------------------------------------------------------------------ which foe, its gauge
  /* the foe fighter on the clock that's loaded now (the one a move hits) */
  function cur(d) {
    const s = d.sess, fi = s.field && !s.field.view ? s.field.cur : null;
    for (const x of d.F.values()) if (x.side === "foe" && (fi == null || x.fi === fi)) return x;
    return null;
  }
  const maxOf = (d, x) => { const s = d.sess; if (x && x.fi != null && s.field && s.field.foes && s.field.foes[x.fi]) return Math.max(1, s.field.foes[x.fi].max || 1); return Math.max(1, s.ehpMax || s.f.ehp0 || 1); };
  /* the statuses of a foe (the loaded one's are on the fight) */
  const stOf = (d, x) => (d.foeState ? d.foeState(x) : d.sess.f);
  const open = (x) => !!x && x.crack > 0;

  // ------------------------------------------------------------------ the gauge
  /* a hit landed on foe x: dealt damage, by a fighter holding `role` with move `a` */
  function hit(d, x, dealt, role, a, o = {}) {
    if (!x || d.done || !(dealt > 0 || a === "bash")) return 0;
    x.hits = (x.hits || 0) + 1;
    if (open(x)) { x.chain = (x.chain || 0) + 1; return 0; }
    const t = tierOf(d.sess), share = clamp(dealt / maxOf(d, x), 0, 1);
    let g = (CFG.perHit + CFG.perShare * share) * (CFG.role[role] || CFG.role.none);
    const el = elOf(a);
    if (role === "emberhand" && el) {
      if (x.lastEl && x.lastEl !== el) g *= CFG.mixed;
      if (o.me) g *= 1 + CFG.perk.ember * perk(d, "emberhand");
    }
    if (el) x.lastEl = el;
    g = Math.min(CFG.maxHit, g) * (CFG.gain[t] != null ? CFG.gain[t] : 1) / (1 + CFG.party * Math.max(0, d.sess.players || 0));
    if (a === "bash") g += CFG.bash * (CFG.gain[t] || 1);
    x.str = clamp((x.str || 0) + g, 0, 1);
    x.last = d.t;
    if (role === "hewer") x.keep = Math.max(x.keep || 0, d.t + CFG.keep + (o.me ? CFG.perk.keep * perk(d, "hewer") : 0));
    if (x.str >= 1 - 1e-9) crack(d, x);
    return g;
  }
  /* the gauge is full: the foe cracks */
  function crack(d, x) {
    const s = d.sess, t = tierOf(s);
    x.str = 1; x.crackMax = x.crack = CFG.crack[t] || CFG.crack[""]; x.chain = 0; x.cracks = (x.cracks || 0) + 1; x.downed = false; x.hexed = false;
    d.cracks = (d.cracks || 0) + 1;
    const s0 = stOf(d, x), nm = String(x.name || (s.f.e && s.f.e.name) || "foe");
    let broke = "";
    if (s0 && s0.kit && s0.kit.windup) { s0.kit.windup = null; broke = " Its wind-up is broken."; }
    if (s.f.bf && s.f.bf.tele && (x.fi == null || !s.field || s.field.cur === x.fi)) { s.f.bf.tele = null; s.f.bf.teleCd = 1; s.f.bf.broke = (s.f.bf.broke || 0) + 1; broke = " Its big attack is broken."; }
    s.emit("foe", `${nm} cracks! It reels, wide open.${broke}`, "tick", { wbCrack: x.id });
    // Skald's Verse: a crack pushes your side's bars on
    const W = R();
    if (W && d.roles && d.roles.me === "skald" && perk(d, "skald")) for (const y of d.F.values()) if (y.side === "hero" && !y.hold) y.g = Math.min(y.cap, y.g + CFG.perk.skaldPush * y.cap);
    d.fire("crack", { id: x.id, fi: x.fi, tier: t });
  }
  function mend(d, x) {
    x.crack = 0; x.str = 0; x.chain = 0; x.keep = 0; x.lastEl = null;
    d.fire("mend", { id: x.id });
  }
  /* how much more a cracked foe takes now (0 when it isn't cracked) */
  const bonus = (x) => (open(x) ? Math.min(CFG.bonusMax, CFG.bonus0 + CFG.bonusStep * (x.chain || 0)) : 0);
  /* a power attack or a shield bash on a cracked foe knocks it down (once a crack): stun.js decides if it holds */
  function knockDown(d, x, a, o = {}) {
    if (!open(x) || x.downed || !(a === "power_attack" || a === "bash" || a === "power")) return "";
    x.downed = true;
    const s = d.sess, s0 = stOf(d, x); if (!s0) return "";
    const n = a === "bash" && o.me && perk(d, "shieldwall") ? CFG.perk.bashDown : 1;
    let ok = true;
    if ((typeof STUN !== "undefined") && STUN.apply) { const r = STUN.apply(s0, n, "stagger", { f: x.fi == null ? s.f : { e: s.f.e, tags: s.f.tags }, sess: s }); ok = !!(r && r.ok); }
    else s0.tbStunLeft = Math.max(s0.tbStunLeft || 0, n);
    x.g = 0;
    const nm = String(x.name || "foe");
    s.emit("foe", ok ? `${nm} is knocked down!` : `${nm} staggers but keeps its feet`, "tick", { wbDown: x.id });
    d.fire("down", { id: x.id, ok });
    return ok ? " (knocked down!)" : "";
  }

  // ------------------------------------------------------------------ plug into every bar fight
  /* the gauge's own clock: it drains after a quiet moment; a crack runs out */
  function tick(d, dt) {
    const s = d.sess, bf = s.f.bf;
    if (bf && bf.phase !== d._phase) {   // a boss changing phase shakes off half its strain, and a crack ends
      if (d._phase != null) for (const x of d.F.values()) if (x.side === "foe" && (x.str > 0 || x.crack > 0)) { if (x.crack > 0) mend(d, x); else x.str *= CFG.phase; }
      d._phase = bf.phase;
    }
    if (s.wave !== d._wave) {   // the next foe of a wave steps in: a fresh gauge
      if (d._wave != null) for (const x of d.F.values()) if (x.side === "foe" && x.fi == null) { x.str = 0; x.crack = 0; x.chain = 0; x.lastEl = null; }
      d._wave = s.wave;
    }
    for (const x of d.F.values()) {
      if (x.side !== "foe") continue;
      if (x.crack > 0) { x.crack -= dt; if (x.crack <= 0) mend(d, x); continue; }
      if (x.str > 0 && d.t - (x.last || 0) > CFG.idle && d.t >= (x.keep || 0)) x.str = Math.max(0, x.str - CFG.drain * dt / 1000);
    }
  }
  /* a move landed: strain from it, more damage on a cracked foe (within the hit cap), a knock-down */
  function landed(d, x, e0, role, a, o = {}) {
    const s = d.sess, f = s.f;
    if (!x) return;
    let dealt = Math.max(0, e0 - f.ehp);
    if (dealt > 0 && open(x) && f.ehp > 0) {
      const extra = dealt * bonus(x);
      f.ehp -= extra; s.capFoe(e0);
      dealt = Math.max(0, e0 - f.ehp);
      x.dealtCracked = (x.dealtCracked || 0) + dealt;
      // Hexweaver's Knot: a cracked foe you hinder stays cracked a little longer (once a crack)
      if (role === "hexweaver" && o.me && !x.hexed && perk(d, "hexweaver")) { x.hexed = true; x.crack += CFG.perk.hexLonger; }
    }
    if (f.ehp > 0) knockDown(d, x, a, o);
    hit(d, x, dealt, role, a, o);
  }
  const roleMe = (d) => (d.roles && d.roles.me) || "none";
  const roleAl = (d, al) => (d.roles && d.roles.by && d.roles.by.get(al)) || (d.roleOfPid && al && al.pid ? d.roleOfPid(al.pid) : null) || (al && al.pet ? "hewer" : "none");

  function plug(d) {
    const sess = d.sess, f = sess.f;
    if (!f || !f.s) return;
    if (!on(f.s)) return;
    d.strain = true;
    if (!f.e.player && !f.e.pool && R() && tierOf(sess) !== "boss") R().toughen(sess, CFG.foeHp);   // bosses crack rarely: their health stays (sims)
    d.gates.push((x) => x.side === "foe" && x.crack > 0);   // a cracked foe's bar stops
    d.ticks.push((dt) => tick(d, dt));
    const same = (w0, c0) => sess.wave === w0 && (!sess.field || sess.field.cur === c0);
    // your moves
    const act0 = sess.act.bind(sess);
    sess.act = (a, tgt, mult, grade) => {
      const x = cur(d), e0 = f.ehp, w0 = sess.wave, c0 = sess.field && sess.field.cur;
      const r = act0(a, tgt, mult, grade);
      if (!r || r.err) return r;
      if (same(w0, c0)) landed(d, x, e0, roleMe(d), a, { me: true });
      else if (x) hit(d, x, 1, roleMe(d), a, { me: true });   // it fell (or the next one stepped in)
      return r;
    };
    // a follower's, a pet's or (in sims) a teammate's move
    const ally0 = sess.allyMove.bind(sess);
    sess.allyMove = (al, move, timedOut) => {
      const x = cur(d), e0 = f.ehp, w0 = sess.wave, c0 = sess.field && sess.field.cur;
      ally0(al, move, timedOut);
      if (same(w0, c0)) landed(d, x, e0, roleAl(d, al), move === "power" ? "power" : "attack");
    };
    // a teammate's whole turn from their own phone (party fights)
    const rem0 = sess.applyRemote.bind(sess);
    sess.applyRemote = (al, r) => {
      const x = cur(d), e0 = f.ehp, w0 = sess.wave, c0 = sess.field && sess.field.cur;
      rem0(al, r);
      if (!same(w0, c0) || !x) return;
      const moves = ((r && r.ev) || []).map((e) => e && e.a).filter(Boolean);
      const big = moves.find((a) => a === "power_attack" || a === "bash") || moves.find((a) => elOf(a)) || moves[0] || "attack";
      landed(d, x, e0, roleAl(d, al), big);
    };
    // your summon
    const auto0 = sess.autoActor.bind(sess);
    sess.autoActor = (o) => {
      if (!o || o.id !== "sum") return auto0(o);
      const x = cur(d), e0 = f.ehp, w0 = sess.wave, c0 = sess.field && sess.field.cur;
      const r = auto0(o);
      if (same(w0, c0)) landed(d, x, e0, "none", "attack");
      return r;
    };
  }

  // ------------------------------------------------------------------ pacing: strain opens from level 8 (PACING.md)
  /* on for this hero? The switch, then the level gate (old heroes and "Show all features" see it at once) */
  function on(s) {
    if (!(typeof WARBEAT !== "undefined")) return false;
    if ((typeof WBPACE !== "undefined") && WBPACE.open) return WBPACE.open(s, "strain");
    return true;
  }

  if ((typeof WARBEAT !== "undefined")) WARBEAT.plug(plug);
  return { CFG, plug, hit, crack, mend, bonus, knockDown, tick, cur, on, elOf };
})();
if (typeof module !== "undefined") module.exports = WBSTRAIN;
