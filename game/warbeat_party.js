/* warbeat_party.js: party fights on the Warbeat, in real time, run from the leader's phone. [OURS] (warbeat stage 4)
   Design: COMBAT2.md §4. Built on the shared fight plumbing that already exists (tbfight.js remoteFor = the leader's
   record tbf/<id>, sharedfight.js Mirror = a teammate's view that plays its own turns and sends them back).

   THE LEADER'S PHONE (host-authoritative): its Drive (warbeat.js) runs the one clock for everyone. Every real player in
   the party has a whole bar (3 beats) on it, filled from their speed. When a player's bar is full, their turn opens in
   the record (turns: [{pid, tid}], as the shared turns did) and the bar is spent at once; their phone answers with the
   whole turn (sharedfight.js reply, applied by Session.applyRemote). Nobody waits for anyone: the rest of the fight goes
   on while the answer travels. Only that player's next bar holds when it's full and the last answer still hasn't come
   (a slow network); a phone that dropped (stun.js-style rules of the shared turns: 20 s unanswered and offline, or 90 s
   silent after picking up) guards instead, every bar, until it's back. The record carries every bar (wb) a few times a
   second, so every phone shows the same bars.
   A TEAMMATE'S PHONE: an MDrive (below) stands in for the Drive on the fight screen (warbeat_ui.js uses either). The
   bars come from the leader's record and are moved on smoothly between records. You line up moves into your own bar
   while it fills (on your phone); when the leader's clock says it's full, your phone plays the line-up at once and
   sends the turn. Nothing lined up: after CFG.idle your role's Auto plays it, or you just guard (Settings → Fights →
   When I'm idle). A mini-game you start while the bar fills is quick and has the time left in your bar: if the bar
   fills first, the move goes as a normal (Good) one.
   ROLES: the leader's banner gives every member a role; a member can pick their own within the banner's kind (Wolf:
   Hewer / Emberhand; Bear: Shieldwall / Bonesetter / Hewer; Raven: Bonesetter / Hexweaver / Skald). The pick rides
   with their turns, so the leader's phone applies it (Shieldwall, Skald, strain).
   DROPPED LEADER (#529 handover): the member who takes over carries the clock on (their own bar and line-up, everyone's
   bars by player, the foes' strain) into the fight their phone picks up (sharedfight.js handOver → TB.carry).
   Pure where it can be (tests/test_warbeat_party.js plays 2 and 8 simulated phones over a bad network). */
const WBPARTY = (() => {
  const CFG = {
    idle: 3000,          // ms a teammate's full bar waits for a line-up before Auto / guard plays it
    push: 300,           // fight-time ms between two records at least (the record's own debounce is 600 ms real time)
    beat: 1500,          // a record at least this often (fight time) so bars stay in step
    soft: 2,             // after this many lost turns in a row, a player's bar doesn't hold for them any more
    lost: 12000,         // ms (real time) a turn nobody picked up waits once their next bar is full, then they guard
    mgMin: 1200, mgMax: 6000,   // a quick mini-game gets the time left in the bar, within these
  };
  const THEME = { wolf: ["hewer", "emberhand"], bear: ["shieldwall", "bonesetter", "hewer"], raven: ["bonesetter", "hexweaver", "skald"] };
  const prefs = () => { try { return JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); } catch (e) { return {}; } };
  const idleMode = () => (prefs().wbIdleGuard === true ? "guard" : "auto");   // Settings → Fights → In a party, when I'm idle
  const W = () => (typeof WBROLES !== "undefined" ? WBROLES : null);
  const now = () => Date.now();

  // ------------------------------------------------------------------ the leader's phone
  /* may this party fight run on the bar? The leader's phone (it owns the fight), or a sim / test */
  const fits = (sess) => !!sess && !sess.mirror && sess.players > 0 && (!!sess.remote || !!(sess.opts && sess.opts.auto) || !!(sess.opts && sess.opts.wbParty));
  const live = (sess, al) => !!(al && al.player && al.pid && sess.remote && !al.down && (!sess.remote.live || sess.remote.live()));
  function plug(d) {
    const sess = d.sess, f = sess.f;
    if (sess.mirror) return;
    // the old leader dropped out: carry on from where their clock was (once the bars are set up)
    if (sess.carried && sess.carried.wb) { const c = sess.carried.wb; d.on((k) => { if (k === "start") restore(d, c); }); }
    if (!(sess.players > 0)) return;
    d.party = true;
    d.pRoles = {};   // pid → the role that player picked (their turns say it)
    const gr = sess.gr = { waits: [], members: [], me: null, party: true, start: 0, end: 0, skips: [] };
    d.roleOfPid = (pid) => d.pRoles[pid] || bannerRole(d, pid) || "hewer";
    /* a player's bar is full: their turn opens (or, offline, they guard) */
    d.actors.push((x) => {
      if (x.kind !== "pl") return false;
      const al = x.al;
      if (!live(sess, al)) return false;   // a sim plays them as an ally; no network: they guard (tbfight.js autoActor)
      const slot = d.claim((o) => o.al === al), o = slot || { id: "al", al, side: "hero", name: al.name };
      d.played(slot);   // their slot of the order is played (its moves are on their way)
      const old = x.wait && !x.wait.fin ? x.wait : null;
      if (old) settle(d, x, old, "lost");   // a soft hold: the last one never came
      const t0 = now();
      const w = { pid: al.pid, name: al.name, until: 0, t0, seen: t0, al, o, x, tid: `${d.t}.${al.pid}`, at: d.t };
      gr.waits.push(w); x.wait = w;
      x.g = 0;                     // the bar is spent now: their moves are on their way
      d.turns = (d.turns || 0) + 1;
      try { sess.remote.ask(sess, al); } catch (e) { /* the heartbeat sends it again */ }
      return true;
    });
    /* hold a full bar while its last turn is still on the way (not when that phone has dropped) */
    d.gates.push((x) => x.kind === "pl" && !!x.wait && !x.wait.fin && !x.wait.soft && x.g >= x.cap - 1e-9);
    /* answers come in; dropped phones guard; the record goes out */
    d.ticks.push(() => {
      for (const w of gr.waits.slice()) {
        const x = w.x, al = w.al;
        if (w.fin) continue;
        if (al.down || al.gone || !sess.f.allies.includes(al)) { finish(d, w); continue; }
        if (w.reply) { settle(d, x, w, "reply"); continue; }
        if (w.move) { settle(d, x, w, "move"); continue; }
        if (x.g < x.cap - 1e-9) continue;   // their next bar isn't full yet: nothing's late
        // the next bar is full and the last turn hasn't come back. Picked up (they're mid-turn, a mini-game): it waits,
        // until the shared turns' rule says they dropped (90 s offline). Never picked up: offline now, or nothing for
        // CFG.lost: they guard this one and their bar goes on.
        const on = sess.remote && sess.remote.online ? sess.remote.online(w.pid) : null;
        if (w.skip || (!w.ack && (on === false || now() - w.t0 >= CFG.lost)) || sess.dropped(w, now())) settle(d, x, w, "lost");
      }
      if (sess.remote && (d.t - (d.pushT || -1e9) >= CFG.beat)) push(d);
    });
    d.on((kind) => { if (kind !== "queue" && sess.remote && d.t - (d.pushT || -1e9) >= CFG.push) push(d); if (kind === "end" && sess.remote) push(d, true); });
    // a member's turn says which role they hold now
    const rem0 = sess.applyRemote.bind(sess);
    sess.applyRemote = (al, r) => {
      if (r && r.wbRole && W() && W().ROLES[r.wbRole] && al && al.pid) { d.pRoles[al.pid] = r.wbRole; if (d.roles && d.roles.by) d.roles.by.set(al, r.wbRole); }
      return rem0(al, r);
    };
  }
  function push(d, force) { const s = d.sess; d.pushT = d.t; try { s.remote.sync(s); if (force) s.remote.ask(s); } catch (e) { /* offline: the heartbeat */ } }
  /* a player's turn is settled: their whole turn lands, a simple move, or (dropped) a guard */
  function settle(d, x, w, how) {
    const sess = d.sess, al = w.al;
    w.fin = true;
    const keep = sess.cur;
    sess.cur = w.o;
    try {
      if (how === "reply") { al.late = 0; al.heardAt = now(); sess.applyRemote(al, w.reply); }
      else if (how === "move") { al.late = 0; sess.allyMove(al, w.move); }
      else { al.late = (al.late || 0) + 1; sess.allyMove(al, "guard", w.skip ? "skip" : "lost"); }
    } finally { sess.cur = keep; }
    if (al.late >= CFG.soft) w.soft = true;
    if (typeof STUN !== "undefined" && STUN.acted) STUN.acted(al, { hero: true, f: sess.f });
    finish(d, w);
    d.after(x ? x.id : "pl");
  }
  function finish(d, w) { w.fin = true; const g = d.sess.gr; if (g) g.waits = g.waits.filter((y) => y !== w); if (w.x && w.x.wait === w) w.x.wait = null; }
  /* the leader's banner: the role it gives a player (their pick comes with their turns) */
  function bannerRole(d, pid) {
    const w = W(); if (!w) return null;
    const b = w.banners(d.sess.f.s, d.sess.f).list[(d.roles && d.roles.bi) || 0];
    return (b && b.roles && b.roles["p:" + pid]) || null;
  }
  /* what every phone needs of the clock (tbfight.js shared → the record) */
  function forRecord(sess) {
    const d = sess.wb; if (!d || d.member || !d.F) return {};
    const w = W(), B = w && d.roles ? w.banners(sess.f.s, sess.f) : null, ban = B ? B.list[d.roles.bi] : null;
    const bars = [];
    for (const x of d.F.values()) {
      const o = { id: x.kind === "me" ? "host" : x.id, k: x.kind === "me" ? "pl" : x.kind, s: x.side, n: x.kind === "me" ? (sess.f.s.name || "Leader") : String(x.name || ""), g: +x.g.toFixed(3), c: x.cap, ms: Math.round(x.ms) };
      if (x.kind === "me") o.pid = sess.f.s.id || "host";
      else if (x.pid) o.pid = x.pid;
      if (x.fi != null) o.fi = x.fi;
      if (x.hold > 0) { o.h = Math.round(x.hold); o.hk = x.holdK || "stun"; }
      if (x.wait && !x.wait.fin) o.w = 1;
      if (x.side === "foe" && d.strain) { o.st = +(x.str || 0).toFixed(3); if (x.crack > 0) { o.cr = Math.round(x.crack); o.cm = x.crackMax; } }
      const r = x.kind === "me" ? d.roles && d.roles.me : x.kind === "pl" ? d.roleOfPid(x.pid) : x.al && d.roles && d.roles.by ? d.roles.by.get(x.al) : null;
      if (r) o.r = r;
      bars.push(o);
    }
    return { wb: { v: 1, t: d.t, bars, strain: !!d.strain, ban: ban ? { id: ban.id, roles: Object.fromEntries(Object.entries(ban.roles).filter(([k]) => k.startsWith("p:")).map(([k, r]) => [k.slice(2), r])) } : null, cracks: d.cracks || 0 } };
  }
  /* the new leader's Drive picks up the old leader's clock (sharedfight.js handOver carried it) */
  function restore(d, c) {
    const me = d.me;
    if (me && c.me) { me.g = Math.max(0, Math.min(me.cap, +c.me.g || 0)); for (const q of c.me.q || []) d.add({ a: q.a, tgt: q.tgt }); }
    for (const x of d.F.values()) {
      if (x.kind === "pl" && c.bars && c.bars[x.pid] != null) x.g = Math.max(0, Math.min(x.cap, +c.bars[x.pid]));
      if (x.side === "foe" && c.foes) { const k = x.fi != null ? String(x.fi) : "foe", s = c.foes[k]; if (s) { x.str = Math.max(0, Math.min(1, +s.st || 0)); if (s.cr > 0) { x.crack = +s.cr; x.crackMax = +s.cm || s.cr; } } }
    }
    if (c.ban && W()) { const B = W().banners(d.sess.f.s, d.sess.f), i = B.list.findIndex((b) => b.id === c.ban); if (i >= 0 && d.roles && i !== d.roles.bi) W().apply(d, i, true); }
    d.restored = true;
  }

  // ------------------------------------------------------------------ a teammate's phone
  /* the leader's record has the clock: this teammate's fight runs on bars too */
  const mirrorWants = (sess) => !!(sess && sess.mirror && sess.wbRec && sess.wbRec.v >= 1);
  /* a record came in (sharedfight.js Mirror.sync) */
  function fromHost(sess, d) {
    if (!d || !d.wb) return;
    sess.wbRec = d.wb;
    if (sess.wb && sess.wb.member) sess.wb.take(d.wb);
  }
  class MDrive {
    constructor(sess) {
      this.sess = sess; this.member = true; this.t = 0; this.F = new Map(); this.seq = 0; this.big = 0; this.hooks = [];
      this.cycle = 0; this.carry = null; this.strain = false; this.log = [];
      this.me0 = { id: "me", side: "hero", kind: "me", cap: 3, g: 0, ms: 2000, hold: 0, holdK: null, q: [], autoQ: false, acts: 0 };
      this.roles = { me: "hewer", by: new Map(), bi: 0 };
      this.pick = null;   // a role you picked yourself (within the banner)
      sess.wb = this;
      // the screen asks the Drive, not the old shared turns, what to show: always your bar and your moves
      sess.advance = () => this.state();
      // your turn opens on the leader's clock: your line-up goes at once (a moment later: after the record is taken in)
      const st0 = sess.startTurn.bind(sess);
      sess.startTurn = (t) => { st0(t); this.turnAt = now(); this.fire("turn"); setTimeout(() => this.onTurn(), 0); };
      // your turns say which role you hold (the leader's phone applies it)
      const rp0 = sess.reply.bind(sess);
      sess.reply = () => { const r = rp0(); r.wbRole = this.roles.me; return r; };
      this.roleBonus();
      if (sess.wbRec) this.take(sess.wbRec);
    }
    get me() { return this.me0; }
    get done() { return !!this.sess.done; }
    on(fn) { this.hooks.push(fn); return this; }
    fire(kind, info) { this.seq++; if (kind !== "queue") this.big++; for (const h of this.hooks) { try { h(kind, info || {}, this); } catch (e) { console.warn("warbeat member hook", e); } } }
    state() { const s = this.sess; return s.done ? { turn: "done", won: s.f.won } : { turn: "me", wb: true }; }
    /* a record from the leader: every bar as it is there */
    take(rec) {
      const s = this.sess, myId = s.me;
      this.strain = !!rec.strain;
      this.cracks = rec.cracks || 0;
      const seen = new Set();
      let changed = false;
      for (const b of rec.bars || []) {
        const mine = b.pid && b.pid === myId;
        const id = mine ? "me" : b.id;
        seen.add(id);
        let x = mine ? this.me0 : this.F.get(id);
        if (!x) { x = { id, side: b.s, kind: b.k, name: b.n, cap: b.c || 1, g: b.g, ms: b.ms, hold: 0, q: null }; changed = true; }
        // smooth: a small difference is eased in, a big one (a new bar, a stun) snaps
        const dg = b.g - x.g;
        x.g = Math.abs(dg) < 0.35 * (b.c || 1) ? x.g + dg * 0.5 : b.g;
        Object.assign(x, { side: b.s, kind: mine ? "me" : b.k, name: b.n, cap: b.c || 1, ms: Math.max(50, b.ms || 2000), hold: b.h || 0, holdK: b.h ? b.hk || "stun" : null, fi: b.fi != null ? b.fi : null, pid: b.pid || null, wait: !!b.w, str: b.st || 0, crack: b.cr || 0, crackMax: b.cm || 0, role: b.r || null });
        if (!mine) this.F.set(id, x);
      }
      for (const id of [...this.F.keys()]) if (!seen.has(id)) { this.F.delete(id); changed = true; }
      if (!this.F.has("me")) this.F.set("me", this.me0);
      this.t = rec.t || this.t;
      // roles: the banner's for you, or your own pick within it
      const ban = rec.ban || null;
      this.ban = ban;
      const r0 = this.roles.me;
      this.roles.me = this.roleFor(ban);
      this.roles.bi = ban ? ["wolf", "bear", "raven"].indexOf(ban.id) : 0;
      for (const x of this.F.values()) if (x.cracked0 !== x.crack > 0) { if (x.crack > 0 && x.cracked0 === false) this.fire("crack", { id: x.id, fi: x.fi }); x.cracked0 = x.crack > 0; }
      if (changed || r0 !== this.roles.me) this.fire("bars");
    }
    /* the roles a banner lets you pick, that your kit can hold */
    choices(ban) {
      const w = W(), s = this.sess;
      const can = w ? w.canHold("me", s.f.s, s.f) : ["hewer"];
      const th = ban && THEME[ban.id] ? THEME[ban.id] : w ? w.ORDER : ["hewer"];
      const out = th.filter((r) => can.includes(r));
      return out.length ? out : ["hewer"];
    }
    roleFor(ban) {
      const ch = this.choices(ban);
      if (this.pick && ch.includes(this.pick)) return this.pick;
      const given = ban && ban.roles ? ban.roles[this.sess.me] : null;
      return given && ch.includes(given) ? given : ch[0];
    }
    /* you pick a role within the leader's banner (warbeat_ui.js role chips) */
    choose(r) { if (!this.choices(this.ban).includes(r)) return "That role isn't in this banner"; this.pick = r; this.roles.me = r; this.fire("banner", { pick: r }); return ""; }
    /* your role's bonus on your own moves (as warbeat_roles.js does on the leader's phone) */
    roleBonus() {
      const w = W(), sess = this.sess, f = sess.f; if (!w) return;
      const act0 = sess.act.bind(sess);
      sess.act = (a, tgt, mult, grade) => {
        const role = this.roles.me, mr = w.moveRole(a), e0 = f.ehp, h0 = f.hp;
        const r = act0(a, tgt, mult, grade);
        if (!r || r.err || role !== mr) return r;
        const dealt = e0 - f.ehp, healed = f.hp - h0;
        if ((role === "hewer" || role === "emberhand") && dealt > 0 && f.ehp > 0) { f.ehp -= dealt * (w.CFG.dmg + w.CFG.perk.dmg * w.perkOf(f.s, role, f)); sess.capFoe(e0); }
        else if (role === "bonesetter" && healed > 0) f.hp = Math.min(G.maxHealth(f.s), f.hp + healed * (w.CFG.heal + w.CFG.perk.heal * w.perkOf(f.s, "bonesetter", f)));
        return r;
      };
    }
    // ---- the line-up (as the Drive's, on your phone)
    costOf(a) { try { return a === "flee" ? 3 : Math.max(1, TB.cost(this.sess.f, a, this.sess).acts || 1); } catch (e) { return 1; } }
    queued() { return this.me0.q.reduce((t, x) => t + x.c, 0); }
    plan() {
      const s = this.sess; if (s.done || s.myTurn) return;
      s.used = {}; s.pots = 0;
      for (const x of this.me0.q) { s.used[x.a] = (s.used[x.a] || 0) + 1; if (/^potion:/.test(x.a)) s.pots++; }
      s.myActs = this.queued(); s.held = null;
    }
    add(m) {
      const me = this.me0; if (this.sess.done) return "The fight is over";
      if (me.autoQ) me.autoQ = false;
      const c = this.costOf(m.a);
      if (this.queued() + c > me.cap) return c > 1 ? `Needs ${c} beats` : "Your bar is full";
      this.plan();
      if (!this.sess.myTurn) { const w = m.a === "flee" ? "" : this.sess.why(m.a); if (w && !/AP/.test(w)) return w; }
      me.q.push({ a: m.a, tgt: m.tgt != null ? m.tgt : null, mult: m.mult || 1, grade: m.grade || null, c, k: ++this.seq });
      this.plan();
      this.fire("queue", { a: m.a });
      if (this.sess.myTurn) setTimeout(() => this.onTurn(), 0);   // your turn is open: it goes now
      return "";
    }
    drop(k) { const q = this.me0.q, i = q.findIndex((x) => x.k === k || x === k); if (i >= 0) q.splice(i, 1); this.plan(); this.fire("queue"); }
    clear() { this.me0.q.length = 0; this.me0.autoQ = false; this.plan(); this.fire("queue"); }
    autoNext(v = true) { this.me0.q.length = 0; this.me0.autoQ = !!v; this.plan(); this.fire("queue"); if (v && this.sess.myTurn) setTimeout(() => this.onTurn(), 0); }
    get waiting() { return false; }   // party fights never stop the clock
    /* Unleash on a teammate's phone: your turn is open → your line-up goes now; else it goes when your bar fills */
    unleash() { if (this.sess.myTurn) { this.onTurn(true); return true; } return false; }
    fireMe() { if (this.sess.myTurn) this.onTurn(true); }
    /* your turn is open on the leader's clock: play the line-up, or Auto, or (after CFG.idle with nothing) Auto / guard */
    onTurn(force) {
      const s = this.sess, me = this.me0;
      if (!s.myTurn || s.done) return false;
      if (!me.q.length && !me.autoQ && !force) return false;   // waits for you (tick() runs the idle rule)
      if (me.autoQ || (!me.q.length && force === "idle" && idleMode() === "auto")) this.autoPlay();
      else {
        const items = me.q.splice(0);
        for (const x of items) {
          if (!s.myTurn || s.over || !s.apSet) break;
          let r = null;
          try { r = s.act(x.a, x.tgt, x.mult, x.grade); } catch (e) { r = { err: "That move didn't work" }; console.warn("warbeat member move", x.a, e); }
          if (r && r.err) s.emit("me", `${typeof WARBEAT !== "undefined" ? WARBEAT.label(x.a) : x.a}: ${r.err}`, "tick", { wbMiss: x.a });
          this.fire("move", { a: x.a, r });
          if (r && r.turn === "next") break;
        }
      }
      if (s.myTurn) { if (s.apSet && !s.over) s.endTurn(true); if (s.myTurn) s.sendTurn(); }
      me.acts++; this.log.push({ t: this.t, id: "me" });
      this.plan();
      this.fire("act", { id: "me" });
      return true;
    }
    /* your role's Auto plays your turn (warbeat_roles.js heroTurn on this phone) */
    autoPlay() {
      const s = this.sess, w = W();
      try { if (w) w.heroTurn(this); else s.autoTurn(); } catch (e) { console.warn("warbeat member auto", e); if (s.myTurn && s.apSet) s.endTurn(true); }
    }
    /* every frame / tick: bars move on between records; a turn left waiting plays itself after CFG.idle */
    run(ms) {
      ms = Math.max(0, ms || 0);
      this.t += ms;
      for (const x of [this.me0, ...this.F.values()]) {
        if (x === this.me0 && this.F.get("me") !== x) continue;
        if (x.hold > 0) { x.hold = Math.max(0, x.hold - ms); continue; }
        if (x.crack > 0) { x.crack = Math.max(0, x.crack - ms); continue; }
        if (x.wait && x.g >= x.cap) continue;
        x.g = Math.min(x.cap, x.g + ms / Math.max(50, x.ms));
      }
      this.tick();
      return 0;
    }
    tick() {
      const s = this.sess, me = this.me0;
      if (!s.myTurn || s.done) return;
      if (me.q.length || me.autoQ) { this.onTurn(); return; }
      if (now() - (this.turnAt || now()) >= CFG.idle) this.onTurn("idle");
    }
    view() {
      const out = [];
      for (const x of this.F.values()) {
        const eta = Math.max(0, (x.cap - x.g) * x.ms) + (x.hold || 0);
        out.push({ id: x.id, side: x.side, kind: x.kind, name: x.name, g: x.g, cap: x.cap, ms: x.ms, hold: x.hold, holdK: x.holdK, fi: x.fi, pid: x.pid, al: null, str: x.str || 0, crack: x.crack || 0, crackMax: x.crackMax || 0, role: x.role,
          q: x.kind === "me" ? x.q.map((y) => ({ a: y.a, c: y.c, k: y.k, grade: y.grade ? y.grade.cls : null, short: !!y.short })) : null, auto: !!x.autoQ, eta, knock: false });
      }
      return out;
    }
    /* ms until your bar is full (a quick mini-game gets this much) */
    eta() { const me = this.me0; return Math.max(0, (me.cap - me.g) * me.ms); }
    /* the new leader carries the clock on (sharedfight.js handOver) */
    carryOut() {
      const bars = {}, foes = {};
      for (const x of this.F.values()) {
        if (x.pid && x.kind === "pl") bars[x.pid] = +x.g.toFixed(3);
        if (x.side === "foe") foes[x.fi != null ? String(x.fi) : "foe"] = { st: +(x.str || 0).toFixed(3), cr: Math.round(x.crack || 0), cm: x.crackMax || 0 };
      }
      return { me: { g: +this.me0.g.toFixed(3), q: this.me0.q.map((y) => ({ a: y.a, tgt: y.tgt })) }, bars, foes, ban: this.ban ? this.ban.id : null, t: this.t };
    }
  }
  function mirror(sess) { return mirrorWants(sess) ? new MDrive(sess) : null; }

  // ------------------------------------------------------------------ quick mini-games in real time
  /* opts for a mini-game started while the bar fills in a party fight: quick, the time left in the bar, and a signal
     that calls it off when your turn opens first (mgcore.js reads them; older games ignore them) */
  function mgOpts(d) {
    const ms = d.member ? d.eta() : d.me ? Math.max(0, (d.me.cap - d.me.g) * d.me.ms) : CFG.mgMax;
    const limit = Math.max(CFG.mgMin, Math.min(CFG.mgMax, ms));
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    return { quick: true, limit, signal: ac ? ac.signal : null, ac };
  }

  if (typeof WARBEAT !== "undefined") WARBEAT.plug(plug);
  return { CFG, THEME, fits, plug, settle, forRecord, restore, mirrorWants, fromHost, MDrive, mirror, mgOpts, bannerRole };
})();
if (typeof module !== "undefined") module.exports = WBPARTY;
