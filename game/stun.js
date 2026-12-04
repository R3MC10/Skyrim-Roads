/* Stun: a stunned fighter really loses turns. [OURS] (stun)
   Remigiusz (3 Dec 2026): "In combat, stun should be a stun, not a temporary effect right now. If someone gets stunned
   then they don't get a turn for X (time)."
   - Anyone can be stunned: you, your followers and pets, the other players in a party fight, every foe and boss.
     A stunned fighter SKIPS their next N turns (one turn = one slot in the turn order, initiative.js). N comes from
     what stunned them (CFG.src): a shield bash 1, a power-attack stagger 1, paralysis 2-3, shouts 1-3, traps, poisons.
     Paralysis (f.eParalyzed) is the same hold with a frost look: it now holds its full count too (it used to thaw after
     one lost slot).
   - Fair play: nobody is stun-locked. When a stun ends the fighter is braced for one turn (CFG.imm; a boss 3, it has
     two turns a round): a new stun in
     between is shrugged off. A stun never stacks on a stun (the longer one stays). At most CFG.max turns at once.
   - Bosses and dragons resist: a stun on them holds 1 turn at most, and they shake it off CFG.res.boss of the time;
     elites and tough foes hold 2 at most and shake it off CFG.res.elite of the time. A boss changing phase breaks the
     stun (bossfight.js). foecap.js still caps a boss's paralysis over a whole fight. The 40% hit cap is untouched.
   - Where it lives: foes keep it on their state (f.tbStunLeft / f.eParalyzed, field foes on x.st, both shared with the
     party's phones through tbfight.js FOE_KEYS); you on f.meStun, allies on al.stun (BUFF_KEYS, so every phone sees it).
     initiative.js marks the stunned fighter's next slot "skip" and spends a turn of the stun when that slot comes up.
   ONE PLACE FOR A STUN (for the turn order today, and the time-bar combat being built on claude/atb):
     a stun is always "a duration in turns" on a target, read and changed only through these:
       STUN.apply(target, turns, src, ctx)  → { ok, n, why }   stun a foe state or a hero (ctx.f = the fight for heroes,
                                                               ctx.hero = true; ctx.sure, ctx.shake for foes)
       STUN.tick(target, ctx)               → turns left       one of its turns went by while stunned (a lost turn)
       STUN.isStunned(target, ctx)          → bool             it loses its next turn
       STUN.left(target, ctx)               → turns left
       STUN.immune(target, ctx)             → bool             braced: a new stun won't land
       STUN.acted(target, ctx)                                 it took a real turn: the brace wears off
       STUN.seconds(turns, secPerTurn)      → seconds          a time-bar system maps turns to time (freeze/drain the bar
                                                               for that long; CFG.secPerTurn is the default)
     initiative.js (skipping slots) and everything else go through the lower-level helpers below, which these wrap.
   Pure (works in node). Checked by tests/test_stun.js. */
const STUN = (() => {
  const CFG = {
    max: 3,                        // turns at most, whatever stunned you
    imm: 1,                        // turns braced after a stun ends: no stun-lock
    immBoss: 2,                    // a boss (two slots a round) stays braced 2 more of its turns: about the old "through the next round"
    secPerTurn: 3,                 // a time-bar combat (claude/atb) can map a turn of stun to this many seconds
    res: { boss: 0.35, elite: 0.15 },   // the chance a boss / an elite shrugs a stun off
    cap: { boss: 1, elite: 2 },    // turns at most on a boss / an elite
    src: {                         // turns a source stuns for (perks may add)
      bash: 1, stagger: 1, power: 1, paralysis: 2, mass_paralysis: 3, shout: 2, trap: 1, poison: 1, foe_bash: 1, foe_smash: 1, foe_perk: 1,
    },
    // a foe's shield bash / huge blow stuns the one it hits this often (else it only winds them); perk: the share of a
    // paralysing foe's procs (foeperks.js fp.paralyze) that stun you (the rest knock the wind out of you, as before).
    // Tuned with tests/test_bal_stack.js: a lost turn costs a hero 3 AP, so these stay low (archers felt it most).
    foe: { bash: 0.25, smash: 0.2, perk: 0.5 },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tagsOf = (f) => f?.tags || new Set(f?.e?.tags || []);
  const has = (f, t) => { const g = tagsOf(f); return g && g.has ? g.has(t) : false; };

  // ------------------------------------------------------------------ who resists
  /* "boss", "elite" or "": bosses, quest bosses, priests and dragons; elites and tough foes */
  function tier(f, sess) {
    const e = (f && f.e) || {};
    if (e.player || e.pvp) return "";
    if (e.boss || e.qboss || e.priest || (f && f.bf) || has(f, "boss") || has(f, "dragon") || (sess && sess.kind === "boss")) return "boss";
    if (has(f, "elite") || has(f, "tough") || (sess && sess.kind === "tough")) return "elite";
    return "";
  }
  /* the hold on a foe's state right now: turns left and the kind ("stun" or "freeze") */
  const foeLeft = (s0) => Math.max(s0 && s0.tbStunLeft > 0 ? s0.tbStunLeft : 0, s0 && s0.eParalyzed > 0 ? s0.eParalyzed : 0);
  const foeKind = (s0) => (s0 && s0.tbStunLeft > 0 ? "stun" : s0 && s0.eParalyzed > 0 ? "freeze" : null);
  /* can a stun land on this foe now? false while it's held or braced (the AI won't waste a stun on it) */
  const foeOpen = (s0) => !!s0 && !(foeLeft(s0) > 0) && !(s0.stunImm > 0);

  /* a new hold on a foe is first seen (initiative.js refresh): braced → shrugged off; a boss or an elite may shake it
     off, and holds fewer turns. Returns { ok, n, line } and fixes the state. f: the fight's foe (for its tags). */
  function take(s0, f, sess, rnd = Math.random) {
    if (!s0) return { ok: false, n: 0, line: "" };
    const n0 = foeLeft(s0), nm = String(name(f, s0)).toLowerCase();
    if (!(n0 > 0)) return { ok: false, n: 0, line: "" };
    s0.stunTook = true;
    if (s0.stunImm > 0) { clear(s0); return { ok: false, n: 0, why: "braced", line: `The ${nm} is still braced from the last stun and shrugs it off` }; }
    const t = tier(f, sess); s0.stunT = t;
    if (t && !s0.stunSure && !s0.stunRolled && rnd() < CFG.res[t]) { clear(s0); s0.stunImm = bracedFor(s0); return { ok: false, n: 0, why: "resist", line: `The ${nm} shakes off the stun` }; }
    const cap = Math.min(CFG.max, t ? CFG.cap[t] : CFG.max);
    if (s0.tbStunLeft > cap) s0.tbStunLeft = cap;
    if (s0.eParalyzed > cap) s0.eParalyzed = cap;
    s0.stunSure = false; s0.stunRolled = false;
    return { ok: true, n: foeLeft(s0), why: "", line: "" };
  }
  const bracedFor = (s0) => CFG.imm + (s0 && s0.stunT === "boss" ? CFG.immBoss : 0);   // turns braced after a stun (a boss longer)
  const name = (f, s0) => (s0 && s0.nm) || (f && f.e && f.e.name) || "foe";
  function clear(s0) { s0.tbStunLeft = 0; s0.tbStunRound = null; s0.eParalyzed = 0; s0.stunTook = false; s0.stunSure = false; s0.stunRolled = false; }
  /* one of its turns went by while held: one turn of the stun is spent; the last one leaves it braced */
  function spendFoe(s0) {
    if (!s0) return 0;
    if (s0.tbStunLeft > 0) s0.tbStunLeft--;
    if (s0.eParalyzed > 0) s0.eParalyzed--;
    if (!(s0.tbStunLeft > 0)) s0.tbStunRound = null;
    const left = foeLeft(s0);
    if (!left) { s0.stunTook = false; s0.stunImm = bracedFor(s0); }
    return left;
  }
  /* it played a real turn: its brace wears off */
  function actedFoe(s0) { if (s0 && s0.stunImm > 0 && !(foeLeft(s0) > 0)) s0.stunImm--; }

  /* stun a foe from a source (shield bash...). o: { n, sure (Shield Charge: can't be shaken off), shake (the chance it
     shakes it off; default by tier), f, sess }. Returns { ok, n, why: "held" | "braced" | "resist" | "" } */
  function foe(s0, n, o = {}, rnd = Math.random) {
    if (!s0) return { ok: false, n: 0, why: "none" };
    const f = o.f || s0;
    if (foeLeft(s0) > 0) return { ok: false, n: foeLeft(s0), why: "held" };
    if (s0.stunImm > 0 && !o.sure) return { ok: false, n: 0, why: "braced" };
    const t = tier(f, o.sess); s0.stunT = t;
    const shake = o.shake != null ? o.shake : t ? CFG.res[t] : 0;
    if (!o.sure && shake > 0 && rnd() < shake) { s0.stunImm = Math.max(s0.stunImm || 0, bracedFor(s0)); return { ok: false, n: 0, why: "resist" }; }
    const cap = Math.min(CFG.max, t ? CFG.cap[t] : CFG.max);
    s0.tbStunLeft = clamp(Math.round(n || 1), 1, cap); s0.stunImm = 0;
    s0.stunRolled = true; s0.stunSure = !!o.sure; s0.stunTook = false;   // its resist roll is done: initiative.js doesn't roll it again
    return { ok: true, n: s0.tbStunLeft, why: "" };
  }

  // ------------------------------------------------------------------ heroes (you, followers, pets, other players)
  /* who: null = you (the hero of the phone running the fight), or an ally object */
  const heroLeft = (f, who) => (who ? who.stun || 0 : (f && f.meStun) || 0);
  const heroImm = (f, who) => (who ? who.stunImm || 0 : (f && f.meStunImm) || 0);
  const heroOpen = (f, who) => !(heroLeft(f, who) > 0) && !(heroImm(f, who) > 0);
  function setHero(f, who, k, v) { if (who) who[k === "n" ? "stun" : "stunImm"] = v; else if (f) f[k === "n" ? "meStun" : "meStunImm"] = v; }
  /* a foe (or a trap, a poison) stuns a hero for n turns. Returns the words for the log (" · you're stunned (1 turn)")
     or "" when it doesn't land (already stunned, braced, knocked down). */
  function hero(f, who, n, src) {
    if (who && (who.down || who.gone || who.hp <= 0)) return "";
    if (!who && f && f.hp <= 0) return "";
    if (heroLeft(f, who) > 0) return "";
    const nm = who ? String(who.name || "Ally") : "you";
    if (heroImm(f, who) > 0) return who ? ` · ${nm} keeps their footing` : " · you keep your footing";
    const k = clamp(Math.round(n || CFG.src[src] || 1), 1, CFG.max);
    setHero(f, who, "n", k); setHero(f, who, "imm", 0);
    return who ? ` · ${nm} is stunned (skips ${k} turn${k === 1 ? "" : "s"})` : ` · you're stunned (you skip ${k} turn${k === 1 ? "" : "s"})`;
  }
  /* a hero's slot was lost to the stun */
  function spendHero(f, who) {
    const left = Math.max(0, heroLeft(f, who) - 1);
    setHero(f, who, "n", left);
    if (!left) setHero(f, who, "imm", CFG.imm);
    return left;
  }
  function actedHero(f, who) { if (heroImm(f, who) > 0 && !(heroLeft(f, who) > 0)) setHero(f, who, "imm", heroImm(f, who) - 1); }

  // ------------------------------------------------------------------ the AI
  /* is a stun worth it on this foe? (combatai.js, followerai.js): 0 when it's held or braced, less on a boss */
  function worth(f, sess) { if (!foeOpen(f)) return 0; const t = tier(f, sess); return t ? (1 - CFG.res[t]) * CFG.cap[t] / CFG.max : 1; }
  /* a stunned hero can't strike back: Smart foes like them as a target (combatmod.js) */
  const helpless = (f, who) => heroLeft(f, who) > 0;

  // ------------------------------------------------------------------ the words
  const turns = (n) => `${n} turn${n === 1 ? "" : "s"}`;
  const skipLine = (nm, me, kind) => (kind === "freeze" ? `${nm} is frozen solid — skips this turn` : me ? "You're stunned — you skip this turn" : `${nm} is stunned — skips this turn`);

  // ------------------------------------------------------------------ the one API (see the top of the file)
  const isHero = (t, ctx) => !!(ctx && (ctx.hero || ctx.me)) || !!(t && (t.pid || t.follower || t.fid || t.player || t.summon || t.pet));
  const heroArgs = (t, ctx) => (ctx && ctx.me ? [ctx.f || t, null] : [ctx && ctx.f, t]);
  function apply(t, turns, src, ctx = {}) {
    if (isHero(t, ctx)) { const [f, who] = heroArgs(t, ctx); const line = hero(f, who, turns, src); return { ok: heroLeft(f, who) > 0 && !!line && !/footing/.test(line), n: heroLeft(f, who), why: line ? "" : "held", line }; }
    return foe(t, turns || CFG.src[src] || 1, { ...ctx, f: ctx.f || t });
  }
  function tick(t, ctx = {}) { if (isHero(t, ctx)) { const [f, who] = heroArgs(t, ctx); return spendHero(f, who); } return spendFoe(t); }
  function left(t, ctx = {}) { if (isHero(t, ctx)) { const [f, who] = heroArgs(t, ctx); return heroLeft(f, who); } return foeLeft(t); }
  const isStunned = (t, ctx) => left(t, ctx) > 0;
  function immune(t, ctx = {}) { if (isHero(t, ctx)) { const [f, who] = heroArgs(t, ctx); return heroImm(f, who) > 0; } return (t && t.stunImm) > 0; }
  function acted(t, ctx = {}) { if (isHero(t, ctx)) { const [f, who] = heroArgs(t, ctx); return actedHero(f, who); } return actedFoe(t); }
  const seconds = (turns, secPerTurn = CFG.secPerTurn) => Math.max(0, turns || 0) * secPerTurn;

  return { apply, tick, left, isStunned, immune, acted, seconds, CFG, tier, foeLeft, foeKind, foeOpen, take, clear, spendFoe, actedFoe, foe, heroLeft, heroImm, heroOpen, hero, spendHero, actedHero, worth, helpless, turns, skipLine };
})();
if (typeof module !== "undefined") module.exports = STUN;
