/* warbeat.js: the Warbeat — fights on a time bar. [OURS] (warbeat)
   Owner (3 Dec 2026): turn-based combat should feel fast and big: every fighter has a bar that fills over time; you
   line up several moves in its segments and they all go off when it's full. Solo it runs at your pace (it stops or
   slows while you choose: "Focus"); in a party it runs for everyone at once. Design and term list: COMBAT2.md.
   Behind a switch until it is finished and balanced: Settings → Fights → New combat (beta), or ?atb in the address.

   HOW IT WORKS
   - Fight time moves in fixed ticks (CFG.tick ms). Everyone's bar fills from their speed. One old round = CFG.round ms
     of fight time: in that time a hero fills one whole bar (3 beats = the old 3 AP), a follower or a summon acts once,
     and a foe makes as many moves as its old round gave it (each move fills its own bar). Every CFG.round the round
     still "ends" (regen, bleeding, statuses, stacks: Session.endRound / startRound), so every old system keeps working.
   - Your bar has CFG.beats beats. You line up moves (a move costs its AP in beats). When the bar is full the moves go
     off one after another, through the very same Session.act the old turns used (costs, minigame grades, combos,
     perks, caps). Beats you don't use become guard, as before. "Unleash" fires what fits in the beats filled so far.
     Per-turn limits (1 potion, 1 power attack, the repeat surcharge) last a whole bar, however you split it.
   - Foes, followers and summons act when their bar fills (Session.autoActor: the same AI and foe kits).
   - Stun and freeze: the bar stops (frozen) for as many of its turns as the stun holds, and loses half of what it had.
     A stagger knocks a foe's bar back. Haste and slow change how fast it fills.
   - Deterministic: the same dice give the same fight at any frame rate (the clock only ever moves in whole ticks).
   Pure: works in node (tests/test_warbeat.js, tests/test_bal_sim_warbeat.js). The screen part is warbeat_ui.js. */
const WARBEAT = (() => {
  const CFG = {
    tick: 50,            // ms of fight time per step (every phone steps the same way)
    round: 6000,         // fight time of one old round (a hero's full bar at speed 5)
    beats: 3,            // a hero's bar (the old 3 AP)
    spd: 0.03,           // each point of speed above / below 5 fills the bar 3% faster / slower (speed matters a bit more than in the old order)
    start: 0.34,         // share of a bar everyone starts with, ±10% a point of the initiative roll + speed over 6
    startMin: 0.05, startMax: 0.7,
    stunDrain: 0.5,      // a stun or freeze takes this share of what the bar had
    stagger: 0.4,        // a staggered foe loses this much of a move's bar
    answer: 6000,        // a foe winding up a big blow waits (at most this long) until your side has had a turn to answer it
    maxTicks: 40 * 6000 / 50 + 400,
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const has = (x) => typeof x !== "undefined";
  const T0 = () => (has(TB) ? TB : null);
  const prefs = () => { try { return JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); } catch (e) { return {}; } };
  const DOM = typeof document !== "undefined";

  // ------------------------------------------------------------------ the switch
  /* on for players who turned it on (Settings → Fights → New combat (beta)), or with ?atb in the address; ?noatb wins */
  function on() {
    if (DOM && typeof location !== "undefined") {
      if (/[?&]noatb\b/.test(location.search)) return false;
      if (/[?&]atb\b/.test(location.search)) return true;
    }
    return prefs().wbOn === true;
  }
  /* this fight can run on the bar: solo with followers, pets and summons (party fights come with stage 4); never a
     teammate's view of the leader's fight */
  function fits(sess) {
    if (!sess || sess.mirror || !sess.f) return false;
    if (sess.players > 0) return typeof WBPARTY !== "undefined" && WBPARTY.fits(sess);   // party fights: real time from the leader's phone (warbeat_party.js)
    return true;
  }
  const wants = (sess) => on() && fits(sess);

  // ------------------------------------------------------------------ bar maths (pure)
  const spdF = (spd) => clamp(1 + CFG.spd * ((+spd || 5) - 5), 0.5, 1.6);
  /* ms for one beat of a hero's bar at this speed */
  const heroBeatMs = (spd) => CFG.round / CFG.beats / spdF(spd);
  /* ms for one move of a foe that makes n moves a round */
  const foeMoveMs = (n, f = 1) => CFG.round / Math.max(0.5, n) / f;
  /* where a bar starts: initiative roll (1-4) + speed */
  const startOf = (roll, spd) => clamp(CFG.start + 0.1 * ((+roll || 2) + (+spd || 5) - 7), CFG.startMin, CFG.startMax);

  // ------------------------------------------------------------------ a fighter on the clock
  /* { id, side: "hero" | "foe", kind: "me" | "ally" | "sum" | "foe", al, fi, name, cap (beats), g (beats filled),
       ms (ms a beat), hold (ms frozen left), holdN (turns of hold left), holdK ("stun" | "freeze"), q (your moves) } */
  function mk(id, side, kind, extra) { return Object.assign({ id, side, kind, cap: 1, g: 0, ms: CFG.round, hold: 0, holdAcc: 0, holdN: 0, holdK: null, q: [], acts: 0 }, extra || {}); }

  // ------------------------------------------------------------------ the driver: a Session on the clock
  class Drive {
    /* o: { auto (the AI plays you: sims, tests), rnd } */
    constructor(sess, o = {}) {
      this.sess = sess; this.o = o; this.t = 0; this.next = CFG.round; this.done = false;
      this.F = new Map(); this.auto = !!o.auto; this.cycle = 0; this.carry = null;
      this.seq = 0;            // goes up every time something happened (the screen redraws on it)
      this.log = [];           // [{t, id, kind}] who acted when (tests, the victory screen)
      this.hooks = [];         // fn(kind, info) after every action: roles, the strain gauge, the screen
      this.ticks = [];         // fn(dt) every tick of fight time (the strain gauge drains, a party's turns come in)
      this.gates = [];         // fn(x) → true: this bar neither fills nor acts now (a cracked foe reels: warbeat_strain.js)
      this.actors = [];        // fn(x) → true: it took this fighter's turn itself (a party member's phone: warbeat_party.js)
      sess.wb = this;
      // the old turn loop must never run under the bar: anything that asks the Session to go on asks us
      sess.advance = () => this.state();
      sess.tidy = () => {};    // the old roster's stun / stagger bookkeeping: the bar does it (holds, knock-backs)
      // a big blow you see coming (a wind-up, a channelled spell, a boss's big attack) waits for your side's answer:
      // in the turn order you always got a turn between the warning and the blow; on the bar it keeps that promise
      // (its bar keeps filling meanwhile, up to a second move's worth, so it loses no time: it only waits its turn)
      this.waits = [(x) => x.side === "foe" && x.teleAt != null && this.heroActs() <= x.teleAt && this.t - x.teleT < CFG.answer && !(this.me && this.me.hold > 0)];
      if (!o.bare) for (const fn of plugins) { try { fn(this); } catch (e) { if (typeof console !== "undefined") console.warn("warbeat plugin", e); } }   // roles, strain...
    }
    state() { const s = this.sess; return s.done ? { turn: "done", won: s.f.won } : { turn: "me", wb: true }; }
    on(fn) { this.hooks.push(fn); return this; }
    fire(kind, info) { this.seq++; if (kind !== "queue") this.big = (this.big || 0) + 1; for (const h of this.hooks) { try { h(kind, info || {}, this); } catch (e) { if (typeof console !== "undefined") console.warn("warbeat hook", e); } } }

    /* the fight begins: an ambush gives the foe its free move (Session.begin), round 1 starts, bars are set */
    start() {
      const s = this.sess, adv = s.advance;
      s.advance = () => null;
      try { s.begin(); } finally { s.advance = adv; }
      this.sync(true);
      this.plan();
      this.checkOver();
      this.fire("start");
      return this.state();
    }
    get me() { return this.F.get("me"); }

    // ---- who is on the clock
    keyAl(al, i) { return "al:" + (al.pid ? "p" + al.pid : al.fid ? "f" + al.fid : (al.name || "ally") + "#" + i); }
    roll(key) { try { return typeof INIT !== "undefined" ? INIT.rollOf(this.sess, key) : 2; } catch (e) { return 2; } }
    speed(o) { try { return typeof INIT !== "undefined" ? INIT.speedOf(this.sess, o) : 5; } catch (e) { return 5; } }
    /* fighters come and go: summons, downed allies, reinforcements, the next foe of a wave */
    sync(first) {
      const s = this.sess, f = s.f, seen = new Set();
      const add = (id, side, kind, extra, initKey, spdO) => {
        seen.add(id);
        let x = this.F.get(id);
        if (!x) {
          x = mk(id, side, kind, extra);
          const spd = this.speed(spdO);
          x.g = startOf(this.roll(initKey), spd) * (kind === "me" ? CFG.beats : 1);
          if (kind === "me" && first && f.hidden) x.g = CFG.beats;     // unseen: you strike first
          if (side === "foe" && first && s.opts && s.opts.enemyFirst) x.g = Math.max(x.g, 0.5);
          this.F.set(id, x);
        } else Object.assign(x, extra);
        return x;
      };
      add("me", "hero", "me", { cap: CFG.beats, name: (f.s && f.s.name) || "You" }, "me", { id: "me", side: "hero" });
      f.allies.forEach((al, i) => {
        if (al.down || al.gone || al.hp === 0) return;
        const pl = !!(al.player && al.pid && !al.follower && al.kind !== "follower");   // a real player: a whole bar of 3 beats, like yours
        add(this.keyAl(al, i), "hero", pl ? "pl" : "ally", pl ? { al, name: al.name, pid: al.pid, cap: CFG.beats } : { al, name: al.name }, null, { id: "al" + i, al, side: "hero" });
      });
      if (f.summonTurns > 0) add("sum", "hero", "sum", { name: f.summonName || "Summon" }, "sum", { id: "sum", side: "hero" });
      if (this.field()) {
        for (const x of FOEFIELD.alive(s)) add("foe:f" + x.i, "foe", "foe", { fi: x.i, name: FOEFIELD.label(x) }, "foe:f" + x.i, { side: "foe", fi: x.i });
      } else if (f.ehp > 0 && !f.endWon) add("foe", "foe", "foe", { fi: null, name: f.e.name }, "foe:" + (s.wave || 1), { side: "foe" });
      for (const id of [...this.F.keys()]) if (!seen.has(id)) this.F.delete(id);
      this.rates();
    }
    field() { const s = this.sess; return !!(s.field && !s.field.view && typeof FOEFIELD !== "undefined" && FOEFIELD.alive); }
    /* how fast every bar fills now (speed, haste, slow; a foe's moves this round) */
    rates() {
      const s = this.sess;
      const foeN = (x) => {
        if (x.fi != null && s._mv) return Math.max(1, s._mv[x.fi] || 1);
        const n = (s.order || []).filter((o) => o.side === "foe" || String(o.id).startsWith("foe")).length;
        return Math.max(1, n || 1);
      };
      for (const x of this.F.values()) {
        if (x.kind === "me") x.ms = heroBeatMs(this.speed({ id: "me", side: "hero" }));
        else if (x.kind === "pl") x.ms = heroBeatMs(this.speed({ id: "al", al: x.al, side: "hero" }));
        else if (x.kind === "ally") x.ms = CFG.round / spdF(this.speed({ id: "al", al: x.al, side: "hero" }));
        else if (x.kind === "sum") x.ms = CFG.round / spdF(this.speed({ id: "sum", side: "hero" }));
        else {
          const o = { side: "foe", fi: x.fi }, now = this.speed(o);
          if (x.base == null) x.base = now;
          x.n = foeN(x);
          x.ms = foeMoveMs(x.n, spdF(5 + now - x.base));
        }
        if (this.mods) x.ms /= this.mods(x) || 1;   // roles (warbeat_roles.js) may speed a bar up
      }
    }

    // ---- your moves
    /* AP a move costs (beats) */
    costOf(a) { try { return a === "flee" ? CFG.beats : Math.max(1, T0().cost(this.sess.f, a, this.sess).acts || 1); } catch (e) { return 1; } }
    queued() { return this.me ? this.me.q.reduce((t, x) => t + x.c, 0) : 0; }
    /* line up a move: { a, tgt, mult, grade }. Returns "" or why not. */
    add(m) {
      const me = this.me; if (!me || this.done) return "The fight is over";
      if (me.autoQ) me.autoQ = false;
      const c = this.costOf(m.a);
      if (this.queued() + c > me.cap) return c > 1 ? `Needs ${c} beats` : "Your bar is full";
      this.plan();
      const w = m.a === "flee" ? "" : this.sess.why(m.a);
      if (w && !/AP/.test(w)) return w;
      me.q.push({ a: m.a, tgt: m.tgt != null ? m.tgt : null, mult: m.mult || 1, grade: m.grade || null, c, k: ++this.seq });
      this.short();
      this.plan();
      this.fire("queue", { a: m.a });
      return "";
    }
    /* moves further down the line-up than your stamina / magicka reach are marked (they'd fizzle if nothing comes back first) */
    short() {
      const s = this.sess, f = s.f, me = this.me; let sp = 0, mp = 0;
      for (const x of me.q) {
        let c = null; try { c = T0().cost(f, x.a, s); } catch (e) { c = null; }
        sp += (c && c.sp) || 0; mp += (c && c.mp) || 0;
        const breathless = x === me.q[0] && x.a === "attack";   // out of breath you can still swing once a turn
        x.short = (!breathless && sp > f.sp + 0.5) || mp > f.mp + 0.5;
      }
    }
    drop(k) { const me = this.me; if (!me) return; const i = me.q.findIndex((x) => x.k === k || x === k); if (i >= 0) me.q.splice(i, 1); this.plan(); this.short(); this.fire("queue"); }
    clear() { const me = this.me; if (me) { me.q.length = 0; me.autoQ = false; } this.plan(); this.fire("queue"); }
    /* let the AI (your setup's role) play your next bar */
    autoNext(v = true) { const me = this.me; if (!me) return; me.q.length = 0; me.autoQ = !!v; this.plan(); this.fire("queue"); }
    /* between your turns the Session sits on "your turn, planning": the buttons show what still fits in the bar */
    plan() {
      const s = this.sess; if (s.done) return;
      const me = this.me; if (!me) return;
      s.cur = this.meCur || (this.meCur = { id: "me", side: "hero", name: me.name });
      s.apSet = true; s.held = null;
      if (!this.carry) { s.used = {}; s.pots = 0; } else { s.used = { ...this.carry.used }; s.pots = this.carry.pots; }
      for (const x of me.q) { s.used[x.a] = (s.used[x.a] || 0) + 1; if (/^potion:/.test(x.a)) s.pots++; }
      s.myActs = this.queued();
    }
    /* fire your lined-up moves now with the beats filled so far ("Unleash"); the full bar does it by itself */
    unleash() {
      const me = this.me; if (!me || this.done) return false;
      const n = Math.floor(me.g + 1e-9);
      if (n < 1) return false;
      if (!me.q.length && !me.autoQ) return false;
      let c = 0; const go = [];
      for (const x of me.q) { if (c + x.c > n) break; c += x.c; go.push(x); }
      if (!go.length && !me.autoQ) return false;
      me.q = me.q.slice(go.length);
      this.fireMe(me.autoQ ? Math.min(n, CFG.beats) : c, go);
      return true;
    }
    fireMe(ap, items) {
      const s = this.sess, me = this.me, f = s.f;
      const fresh = this.cycle <= 0 || this.cycle >= CFG.beats;
      if (fresh) { this.cycle = 0; this.carry = null; }
      const slot = this.claim((o) => o.id === "me");
      s.cur = slot || this.meCur;
      const acts0 = s.st.acts; s.st.acts = ap;
      const n0 = s.ev.length;
      try {
        if (fresh) { s.apSet = false; s.beginTurn(); }
        else { s.apSet = true; s.myActs = 0; s.used = { ...this.carry.used }; s.pots = this.carry.pots; s.held = null; }
        if (me.autoQ) { if (this.autoFn) this.autoFn(); else s.autoTurn(); }
        else {
          for (const x of items) {
            if (s.over || !s.apSet) break;
            let r;
            try { r = s.act(x.a, x.tgt, x.mult, x.grade); } catch (e) { r = { err: "That move didn't work" }; if (typeof console !== "undefined") console.warn("warbeat move", x.a, e); }
            if (r && r.err) s.emit("me", `${label(x.a)}: ${r.err}`, "tick", { wbMiss: x.a });
            this.fire("move", { a: x.a, r });
            if (r && r.turn === "next") break;
          }
          if (s.apSet && !s.over) s.endTurn(true);
        }
      } finally { s.st.acts = acts0; this.played(slot); }
      this.cycle += ap; this.carry = { used: { ...s.used }, pots: s.pots };
      me.g = Math.max(0, me.g - ap); me.acts++;
      if (typeof STUN !== "undefined" && STUN.acted) STUN.acted(f, { me: true, f });   // a real turn: the brace after a stun wears off
      this.log.push({ t: this.t, id: "me", n: s.ev.length - n0 });
      if (f.hp > 0) this.plan();
      this.after("me");
    }
    // ---- everyone else
    /* the round's turn-order slot this fighter uses (the roster, the foe's intents and the log keep their bookkeeping) */
    claim(pred) {
      const s = this.sess, ord = s.order || [];
      for (let i = 0; i < ord.length; i++) { const o = ord[i]; if (!o.done && !o.out && pred(o)) { s.idx = i; return o; } }   // while it plays, the order points at its slot (as the old turns did: intents, plans and boss telegraphs read it)
      this.reidx(); return null;
    }
    /* its slot is played: mark it and point the order at the next one still open */
    played(o) { if (o) o.done = true; this.reidx(); }
    reidx() { const s = this.sess, ord = s.order || []; let i = 0; while (i < ord.length && (ord[i].done || ord[i].out)) i++; s.idx = i; }
    act(x) {
      const s = this.sess;
      for (const fn of this.actors) if (fn(x)) { x.acts++; this.log.push({ t: this.t, id: x.id }); this.after(x.id); return; }
      if (x.kind === "foe") {
        const slot = this.claim((o) => (o.side === "foe" || String(o.id).startsWith("foe")) && (x.fi == null || o.fi === x.fi)), o = slot || { id: "foe", side: "foe", fi: x.fi, name: x.name, moves: 1, mv: 1 };
        s.cur = o; try { s.autoActor(o); } finally { this.played(slot); }
        if (typeof STUN !== "undefined" && STUN.acted) STUN.acted(this.foeState(x));   // a real turn: its brace wears off
      } else if (x.kind === "sum") {
        const slot = this.claim((o) => o.id === "sum"), o = slot || { id: "sum", side: "hero", name: x.name };
        s.cur = o; try { s.autoActor(o); } finally { this.played(slot); }
      } else {
        const slot = this.claim((o) => o.al === x.al), o = slot || { id: "al", al: x.al, side: "hero", name: x.name };
        s.cur = o; try { s.autoActor(o); } finally { this.played(slot); }
        if (typeof STUN !== "undefined" && STUN.acted && x.al) STUN.acted(x.al, { hero: true, f: s.f });
      }
      x.g = Math.max(0, x.g - x.cap); x.acts++;
      this.log.push({ t: this.t, id: x.id });
      this.after(x.id);
    }
    /* turns your side has played (you and the party's players): a foe's big blow waits for one of them */
    heroActs() { let n = 0; for (const x of this.F.values()) if (x.kind === "me" || x.kind === "pl") n += x.acts || 0; return n; }
    /* a foe showed a big blow coming: it lands after your side's next turn (see the gate in the constructor) */
    teles() {
      const f = this.sess.f, fd = this.sess.field;
      for (const x of this.F.values()) {
        if (x.side !== "foe") continue;
        const s0 = this.foeState(x), loaded = x.fi == null || !fd || fd.view || fd.cur === x.fi;
        const on = !!((s0 && s0.kit && s0.kit.windup) || (loaded && f.bf && f.bf.tele));
        if (on && x.teleAt == null) { x.teleAt = this.heroActs(); x.teleT = this.t; }
        else if (!on) x.teleAt = null;
      }
    }
    /* after anything: new holds (stun, freeze), staggers, who's still standing, the end */
    after(id) {
      const s = this.sess;
      if (!this.checkOver()) { this.sync(); this.holds(); this.plan(); this.teles(); }
      this.fire("act", { id });
    }
    checkOver() {
      const s = this.sess;
      if (this.done) return true;
      if (s.over) { s.finish(); this.done = true; this.fire("end", { won: !!s.f.won }); return true; }
      return false;
    }
    /* a foe's statuses: the loaded one's are on the fight, the others' on their field slot */
    foeState(x) {
      const s = this.sess, f = s.f;
      if (x.fi == null || !this.field() || s.field.cur === x.fi) return f;
      const fx = s.field.foes[x.fi]; return fx ? (fx.st = fx.st || {}) : null;
    }
    /* a hero's stun (stun.js: you on the fight, a follower / pet / player on its ally object) */
    heroCtx(x) { const f = this.sess.f; return x.kind === "me" ? [f, { me: true, f }] : x.al ? [x.al, { hero: true, f }] : [null, null]; }
    heroState(x) {
      const [t, ctx] = this.heroCtx(x); if (!t) return { left: 0 };
      if (typeof STUN !== "undefined" && STUN.left) return { left: STUN.left(t, ctx), k: "stun" };
      return { left: x.kind === "me" ? this.sess.f.meStun || 0 : x.al.stun || 0, k: "stun" };
    }
    holds() {
      const s = this.sess, f = s.f;
      for (const x of this.F.values()) {
        if (x.kind === "foe") {
          const s0 = this.foeState(x); if (!s0) continue;
          // a stagger knocks the bar back (spent when it next acts: foeAct clears it)
          if (s0.stagger && !s0._stagUsed) { s0._stagUsed = true; x.g = Math.max(0, x.g - CFG.stagger); x.knock = this.t; }
          const left = typeof STUN !== "undefined" && STUN.left ? STUN.left(s0) : Math.max(s0.tbStunLeft > 0 ? s0.tbStunLeft : 0, s0.eParalyzed > 0 ? s0.eParalyzed : 0);
          if (left > 0 && !x.hold) {
            let n = left;
            if (typeof STUN !== "undefined" && STUN.take) { const r = STUN.take(s0, x.fi == null ? f : { e: f.e, tags: f.tags }, s); if (!r.ok) { if (r.line) s.emit("foe", r.line, "tick"); continue; } n = r.n; }   // first seen: braced / a boss shakes it off (stun.js)
            else if (x.imm > this.t) { s0.tbStunLeft = 0; s0.tbStunRound = null; s0.eParalyzed = 0; s.emit("foe", `The ${String(x.name).toLowerCase()} is still bracing from the last one and shrugs it off`, "tick"); continue; }
            this.freeze(x, n, s0.eParalyzed > 0 && !(s0.tbStunLeft > 0) ? "freeze" : "stun");
          }
        } else {
          const h = this.heroState(x);
          if (h.left > 0 && !x.hold) this.freeze(x, h.left, "stun");
        }
      }
    }
    /* the bar stops for n of its turns and loses part of what it had */
    freeze(x, n, k) {
      const turn = x.ms * x.cap;   // one of ITS turns: a hero's whole bar, one move of a foe
      x.hold = typeof STUN !== "undefined" && STUN.seconds ? STUN.seconds(n, turn / 1000) * 1000 : n * turn; x.holdN = n; x.holdAcc = 0; x.holdK = k; x.holdMs = turn;
      x.g = x.g * (1 - CFG.stunDrain);
      const nm = x.kind === "me" ? "Your" : `${x.name}'s`;
      this.sess.emit(x.side === "foe" ? "foe" : "me", `${nm} bar ${k === "freeze" ? "freezes" : "stops"} (${n} turn${n === 1 ? "" : "s"})`, "tick", { wbHold: x.id, n });
      this.fire("hold", { id: x.id, n, k });
    }
    /* one turn of a hold went by */
    thaw(x) {
      const s = this.sess, f = s.f;
      x.holdN--;
      if (x.kind === "foe") {
        const s0 = this.foeState(x);
        if (s0) {
          if (typeof STUN !== "undefined" && STUN.tick) STUN.tick(s0);
          else { if (s0.tbStunLeft > 0) s0.tbStunLeft--; if (s0.eParalyzed > 0) s0.eParalyzed--; if (!(s0.tbStunLeft > 0)) s0.tbStunRound = null; }
        }
      } else if (typeof STUN !== "undefined" && STUN.tick) { const [t, ctx] = this.heroCtx(x); if (t) STUN.tick(t, ctx); }
      else if (x.kind === "me") f.meStun = Math.max(0, (f.meStun || 0) - 1);
      else if (x.al) x.al.stun = Math.max(0, (x.al.stun || 0) - 1);
      if (x.holdN <= 0) { x.hold = 0; x.holdK = null; x.imm = this.t + x.ms * x.cap; }
    }

    // ---- the clock
    /* is your bar full and waiting for you? (Focus stops the clock then) */
    get waiting() { const me = this.me; return !!(me && !this.done && !me.hold && me.g >= me.cap - 1e-9 && !me.q.length && !me.autoQ && !this.auto); }
    /* one tick of fight time */
    step() {
      if (this.done) return;
      const dt = CFG.tick;
      this.t += dt;
      for (const fn of this.ticks) fn(dt);
      if (this.done) return;
      for (const x of this.F.values()) {
        if (this.gated(x)) continue;
        if (x.hold > 0) {
          x.hold -= dt; x.holdAcc += dt;
          while (x.holdAcc >= x.holdMs && x.holdN > 0) { x.holdAcc -= x.holdMs; this.thaw(x); }
          if (x.hold <= 0 && x.holdN > 0) { while (x.holdN > 0) this.thaw(x); }
          continue;
        }
        x.g = Math.min(this.waiting2(x) ? x.cap * 2 : x.cap, x.g + dt / x.ms);
      }
      // whoever is ready acts, the one that's been full longest first (a tie: heroes, then by id: the same on every phone)
      const ready = [];
      for (const x of this.F.values()) {
        if (x.hold > 0 || this.gated(x) || this.waiting2(x)) continue;
        if (x.kind === "me") {
          if (x.g >= x.cap - 1e-9 && (x.q.length || x.autoQ || this.auto)) ready.push(x);
        } else if (x.g >= x.cap - 1e-9) ready.push(x);
      }
      ready.sort((a, b) => b.g - a.g || (a.side === b.side ? 0 : a.side === "hero" ? -1 : 1) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      for (const x of ready) {
        if (this.done) return;
        if (!this.F.has(x.id)) continue;
        if (x.kind === "me") {
          if (this.auto && !x.q.length) x.autoQ = true;
          const items = x.q.splice(0);
          this.fireMe(x.autoQ ? CFG.beats : Math.min(CFG.beats, items.reduce((t, y) => t + y.c, 0)) || CFG.beats, items);
          if (this.auto) x.autoQ = false;
        } else this.act(x);
      }
      if (!this.done && this.t >= this.next) this.pulse();
    }
    gated(x) { for (const fn of this.gates) if (fn(x)) return true; return false; }
    /* it may fill but not act yet (a big blow waiting for your answer) */
    waiting2(x) { for (const fn of this.waits) if (fn(x)) return true; return false; }
    /* a round's worth of fight time went by: the old end of round (regen, bleeding, statuses) and a new one */
    pulse() {
      const s = this.sess;
      this.next += CFG.round;
      s.endRound();
      if (this.checkOver()) return;
      s.startRound();
      this.sync(); this.holds(); this.plan(); this.teles();
      this.checkOver();
      this.fire("round", { round: s.round });
    }
    /* run fight time forward by ms (the screen calls it every frame with real time × the Focus rate) */
    run(ms) {
      this.acc = (this.acc || 0) + Math.max(0, ms);
      let n = 0;
      while (this.acc >= CFG.tick && !this.done && n < 200) { this.acc -= CFG.tick; this.step(); n++; }
      return n;
    }
    /* what the screen shows for each bar: [{ id, side, kind, name, g, cap, ms, hold, holdK, q, eta }] */
    view() {
      const out = [];
      for (const x of this.F.values()) {
        const eta = x.hold > 0 ? x.hold + (x.cap - x.g) * x.ms : Math.max(0, (x.cap - x.g) * x.ms);
        out.push({ id: x.id, side: x.side, kind: x.kind, name: x.name, g: x.g, cap: x.cap, ms: x.ms, hold: x.hold, holdK: x.holdK, fi: x.fi, pid: x.pid || null, al: x.al || null, str: x.str || 0, crack: x.crack || 0, crackMax: x.crackMax || 0, q: x.kind === "me" ? x.q.map((y) => ({ a: y.a, c: y.c, k: y.k, grade: y.grade ? y.grade.cls : null, short: !!y.short })) : null, auto: !!x.autoQ, eta, knock: x.knock && this.t - x.knock < 600 });
      }
      return out;
    }
  }

  /* a move's short name for the log ("Power attack", a spell's name) */
  function label(a) {
    a = String(a || "");
    const [k, id] = a.split(":");
    if (k === "spell" || k === "dual") { const sp = typeof D !== "undefined" && D.SPELLS ? D.SPELLS[id] : null; return (sp && sp.name) || id; }
    if (k === "potion") return "Potion";
    if (k === "shout") return "Shout";
    return { attack: "Attack", power_attack: "Power attack", block: "Guard", bash: "Shield bash", flee: "Flee", end: "Hold" }[a] || a;
  }

  /* play a whole fight on the bar with the AI on every side (sims, tests) */
  function simulate(f, opts = {}) {
    const ss = new TB.Session(f, { ...opts, auto: true });
    const d = new Drive(ss, { auto: true, bare: !!opts.bare });
    if (opts.setup) opts.setup(d);
    d.start();
    let k = 0;
    while (!d.done && k++ < CFG.maxTicks) d.step();
    if (!d.done) { ss.finish(); d.done = true; }
    return ss;
  }
  /* start the bar on a Session the fight screen is about to show (tbfight.js play) */
  function attach(sess, o = {}) {
    if (!wants(sess) && !o.force) return null;
    return new Drive(sess, o);
  }
  /* other parts (roles, the strain gauge, the screen) add themselves to every new bar fight */
  const plugins = [];
  function plug(fn) { plugins.push(fn); }

  return { CFG, on, fits, wants, spdF, heroBeatMs, foeMoveMs, startOf, Drive, simulate, attach, plug, plugins, label };
})();
if (typeof module !== "undefined") module.exports = WARBEAT;
