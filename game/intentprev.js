/* Intents and damage previews you can read at a glance, on every foe and every hero. [OURS]
   Remigiusz (1 Dec 2026): "Enemy intentions should be like in Slay the Spire 2 but better. Damage dealt prediction on
   enemies should update properly. Damage received prediction should also show up on the life bar on everyone. These
   effects should be visible to everyone in combat."
   - INTENTS on every foe plate (group fights): a drawn icon for the kind of move (strike, heavy blow, shot, spell, block,
     buff, debuff, heal, call for help, charging up, cowering, can't act, unknown), the number it will do after your
     armour, guard, wards and its own buffs (the middle of the dice; the tooltip has the range), "9×2" for a foe that
     hits twice this round, who it goes for ("→ you", "→ Lydia") and its place in the foe turn order. Hold or hover it for
     the plain words. When something you do changes a foe's plan mid-round (a stagger breaks a wind-up, fear makes it
     cower, a follower steps in front), its badge flashes so you see it changed.
   - DAMAGE DEALT: while you rest on a move (mouse) or hold it (finger), the foe you aim at shows the health it would
     lose (solid: sure, striped: maybe), and an area move shows the share every other foe it reaches would lose; a skull
     when it would finish them. The numbers come from the fight's own preview (TB.preview), worked out for the foe you
     really aim at (before, a teammate's phone used the leader's loaded foe, and a retarget left the old numbers up).
   - DAMAGE RECEIVED: every hero's health bar (you, teammates, followers, summons, pets) shows what this round's foe moves
     aimed at them will take, with a skull when it would knock them down.
   - EVERYONE in a party fight sees the same intents and the same red marks: the leader's phone packs each foe's moves
     into the shared record (foefield.js view() → x.it) and every phone draws them from there, with "you" being whoever
     is looking. Your own move preview stays on your own screen.
   Pure helpers (kindOf, compact, all, incoming, dealt) work in node; decorate() and paintDealt() need a page. */
const INTENTPREV = (() => {
  const DOM = typeof document !== "undefined";
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const r0 = (v) => Math.round(v || 0);
  const tr = (t) => (typeof I18N !== "undefined" && I18N.tr && I18N.lang?.() === "pl" ? I18N.tr(t) ?? t : t);
  const fmt = (t, ...a) => String(tr(t)).replace(/\{(\d)\}/g, (m, i) => a[+i]);
  const FF = () => (typeof FOEFIELD !== "undefined" ? FOEFIELD : null);
  const FI = () => (typeof FOEINTENT !== "undefined" ? FOEINTENT : null);

  // ------------------------------------------------------------------ the icons (code-drawn, see ARTTODO)
  /* 16x16, drawn with currentColor: hand-drawn feel from slightly uneven strokes */
  const SVG = {
    strike: '<path d="M2.5 13.5l8.6-8.7M9.2 2.8l4 4M11.6 1.6l2.8 2.8-1.4 1.2-2.6-2.7zM3.4 10.6l2 2M1.8 14.2l1.6-1.6" stroke-width="1.7"/>',
    heavy: '<path d="M3 13.4l7.6-7.7" stroke-width="2"/><path d="M8.6 2.2c3 .2 5.4 2.6 5.6 5.4-1.6-.4-3.2-1.6-4.4-2.8C8.6 3.6 8.4 2.9 8.6 2.2z" fill="currentColor" stroke-width="1"/><path d="M2 14.6l1.4-1.6" stroke-width="2"/>',
    shot: '<path d="M3 13C3 7 7 3 13 3" stroke-width="1.5"/><path d="M3 13l9.5-9.5M10 3.2h3v3" stroke-width="1.6"/><path d="M2.4 11.2l1 1.2M4.6 13.4l-1.2-1" stroke-width="1.2"/>',
    spell: '<path d="M8 1.6l1.5 4.3 4.6.3-3.6 2.8 1.3 4.5L8 10.9l-3.8 2.6 1.3-4.5L1.9 6.2l4.6-.3z" stroke-width="1.4" stroke-linejoin="round"/>',
    block: '<path d="M8 1.8l5.6 1.9v3.8c0 3.6-2.6 5.9-5.6 7.2-3-1.3-5.6-3.6-5.6-7.2V3.7z" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 4.2v8" stroke-width="1.2"/>',
    buff: '<path d="M3 8.6L8 3.6l5 5M3 13.2l5-5 5 5" stroke-width="1.9" stroke-linejoin="round"/>',
    debuff: '<path d="M3 3.4l5 5 5-5M3 8l5 5 5-5" stroke-width="1.9" stroke-linejoin="round"/>',
    heal: '<path d="M6.2 2.2h3.6v4h4v3.6h-4v4H6.2v-4h-4V6.2h4z" stroke-width="1.5" stroke-linejoin="round"/>',
    summon: '<circle cx="6" cy="4.6" r="2.2" stroke-width="1.4"/><path d="M1.8 14c.2-3.2 2-5 4.2-5s4 1.8 4.2 5" stroke-width="1.5"/><path d="M12.6 4.4v5M10.1 6.9h5" stroke-width="1.6"/>',
    charge: '<path d="M9.4 1.4L3.8 9h4l-1.4 5.6L12.4 7h-4z" stroke-width="1.5" stroke-linejoin="round"/>',
    flee: '<path d="M14 8H3.4M7 4.2L3.2 8 7 11.8" stroke-width="1.9" stroke-linejoin="round"/>',
    skip: '<path d="M3 3l10 10M13 3L3 13" stroke-width="2"/>',
    unknown: '<path d="M5.4 5.6c0-1.8 1.2-3 2.8-3s2.8 1.1 2.8 2.6c0 2.2-2.8 2.4-2.8 4.6" stroke-width="1.8"/><circle cx="8.2" cy="13" r="1.1" fill="currentColor"/>',
    skull: '<path d="M8 1.8c-3.3 0-5.6 2.3-5.6 5.3 0 1.8.9 3.1 2.2 3.9V13h6.8v-2c1.3-.8 2.2-2.1 2.2-3.9 0-3-2.3-5.3-5.6-5.3z" fill="currentColor" stroke-width="1"/><circle cx="5.8" cy="7.4" r="1.3" fill="#1a1410"/><circle cx="10.2" cy="7.4" r="1.3" fill="#1a1410"/><path d="M6.6 13v1.6M9.4 13v1.6" stroke="#1a1410" stroke-width="1"/>',
  };
  const icon = (k, cls = "ipic") => `<svg class="${cls} ik-${k}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">${SVG[k] || SVG.unknown}</svg>`;
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("intent-icons", { size: "64×64 each, transparent", file: "intent-<kind>.webp (strike heavy shot spell block buff debuff heal summon charge flee skip unknown skull)",
      what: "Painted intent icons for foe moves (hand-drawn ink style, readable at 16px on a dark plate)", where: "intentprev.js SVG (fight: foe plates, health-bar skull)" });
  }

  // ------------------------------------------------------------------ what kind of move
  const BLOCKS = new Set(["raise_shield", "foe_ward", "cover"]);
  const BUFFS = new Set(["war_cry", "howl", "rally", "shadowstep"]);
  const SPELLS = new Set(["bolt", "frost_breath", "chan", "life_drain", "force", "venom"]);
  const SHOTS = new Set(["aimed", "poison_arrow"]);
  /* one intent → its icon kind */
  function kindOf(it) {
    if (!it) return "unknown";
    if (it.flee) return "flee";
    if (it.skip) return "skip";
    if (it.unknown) return "unknown";
    if (it.heal) return "heal";
    if (it.summon || it.id === "summon" || it.id === "call") return "summon";
    if (it.tele) return "charge";
    if (BLOCKS.has(it.id)) return "block";
    if (BUFFS.has(it.id) || it.buff) return "buff";
    if (!(it.lo || it.hi) && (it.stk || it.st)) return "debuff";
    if (SHOTS.has(it.id) || /Shoot/.test(it.label || "")) return "shot";
    if (SPELLS.has(it.id) || it.ic === "✦" || /Spell/.test(it.label || "")) return "spell";
    if (it.big) return "heavy";
    return "strike";
  }
  /* a small plain copy of an intent (what goes into the shared record and what the plates draw) */
  function compact(it, o, fi) {
    const t = it.tgt ? { k: it.tgt.k, n: it.tgt.n, kind: it.tgt.kind, why: it.tgt.why || null, from: it.tgt.from || null } : null;
    const c = { o, fi: fi ?? null, id: it.id || "", l: it.label || "", kd: kindOf(it), lo: r0(it.lo), hi: r0(it.hi), mid: r0(it.mid), t };
    for (const k of ["heal", "big", "tele", "buff", "skip", "aoe", "stk", "st", "dot", "dotDmg", "note", "unknown", "flee", "row"]) if (it[k]) c[k] = it[k];
    return c;
  }

  // ------------------------------------------------------------------ the foes' moves this round, from any phone
  let busy = false;
  /* the leader's phone: every foe's moves, by foe (foefield.js view() puts them in the shared record) */
  function packAll(sess) {
    const fd = sess && sess.field;
    if (busy || !fd || fd.view || sess.mirror || sess.done || typeof FIGHTREAD === "undefined") return null;
    busy = true;
    try {
      const its = FIGHTREAD.intents(sess), out = {};
      its.forEach((it, o) => {
        const fi = it.fi != null ? it.fi : fd.cur;
        const c = compact(it, o, fi);
        if (c.aoe && FF()) { const x = fd.foes[fi]; const nx = x ? FF().nextOf(sess, x) : null; if (nx && nx.row) c.row = nx.row; }
        (out[fi] = out[fi] || []).push(c);
      });
      return out;
    } catch (e) { return null; } finally { busy = false; }
  }
  const myKey = (sess) => (FI() ? FI().myKey(sess) : "host");
  /* every foe move still to come this round, in order: [{ o, fi, kd, l, lo, hi, mid, t: { k, n }, me, ... }] */
  function all(sess) {
    if (!sess || sess.done || typeof FIGHTREAD === "undefined") return [];
    const fd = sess.field, me = myKey(sess);
    let list;
    if (fd && fd.view) {   // a teammate's phone: what the leader's phone packed
      list = []; for (const x of fd.foes || []) if (!x.down && Array.isArray(x.it)) for (const c of x.it) list.push({ ...c, fi: x.i });
      if (!list.length && fd.foes && fd.foes.some((x) => x.it !== undefined)) return [];
      if (!list.length) list = FIGHTREAD.intents(sess).map((it, o) => compact(it, o, fd.cur));   // an older leader's phone: its loaded foe only
      list.sort((a, b) => a.o - b.o);
    } else {
      if (busy) return [];
      busy = true;
      try { list = FIGHTREAD.intents(sess).map((it, o) => compact(it, o, it.fi != null ? it.fi : fd ? fd.cur : 0)); } catch (e) { list = []; } finally { busy = false; }
      if (fd) for (const c of list) if (c.aoe && FF()) { const x = fd.foes[c.fi]; const nx = x ? FF().nextOf(sess, x) : null; if (nx && nx.row) c.row = nx.row; }
    }
    for (const c of list) {
      if (!c.t && !c.skip && (c.lo || c.hi) && !(c.aoe && c.row)) c.t = { k: me, n: "you", kind: "you" };   // no one else on our side: it comes for you
      if (c.t) { c.me = c.t.k === me; c.lb = c.me ? "you" : String(c.t.n || "").split(" ")[0]; }
    }
    return list;
  }
  /* who's standing on our side, keyed like the targets: [{ k, a (null = you), row }] */
  function heroes(sess) {
    const f = sess.f, me = myKey(sess), out = [{ k: me, a: null, row: FF() ? FF().myRow(f) : "front" }];
    for (const a of f.allies || []) if (a && !a.down && !(a.hp != null && a.hp <= 0)) out.push({ k: FI() ? FI().keyOf(a) : a.tbk, a, row: FF() ? FF().allyRow(a) : "front" });
    return out;
  }
  /* what's coming at each hero this round: Map key → { lo, hi, mid, n, list } */
  function incoming(sess, list = all(sess)) {
    const by = new Map();
    const add = (k, it) => { const r = by.get(k) || { lo: 0, hi: 0, mid: 0, n: 0, list: [] }; r.lo += it.lo; r.hi += it.hi; r.mid += it.mid; r.n++; r.list.push(it); by.set(k, r); };
    const hs = heroes(sess);
    for (const it of list) {
      if (it.skip || !(it.lo || it.hi)) continue;
      if (it.aoe && it.row) { for (const h of hs) if (h.row === it.row) add(h.k, it); continue; }   // a Fireball lands on everyone in that row
      if (it.t) add(it.t.k, it);
    }
    return by;
  }

  // ------------------------------------------------------------------ what your move would do
  /* the foe you'd hit with move a (field: the one you aim at, as tbfight.js act() would pick it) */
  function aimOf(sess, a) {
    const fd = sess.field; if (!fd || !FF()) return null;
    let i = fd.tgt != null && fd.foes[fd.tgt] && !fd.foes[fd.tgt].down ? fd.tgt : fd.cur;
    const r = FF().reachOf(sess.f, a);
    if (r === "self") return null;
    if (fd.view) { const live = fd.foes.filter((x) => !x.down && !x.w); const fr = live.filter((x) => x.row === "front"); if (r === "melee" && fd.foes[i] && fd.foes[i].row === "back" && fr.length) i = fr[0].i; return i; }
    if (!FF().canReach(sess, i, r)) { const j = FF().pick(sess, null); if (j != null) i = j; }
    return i;
  }
  /* run fn with foe i loaded (the leader's phone swaps its numbers in and back; a teammate's phone borrows the plate's) */
  function withFoe(sess, i, fn) {
    const fd = sess.field, f = sess.f;
    if (!fd || i == null || i === fd.cur) return fn();
    if (fd.view) {
      const x = fd.foes[i]; if (!x) return fn();
      const keep = { ehp: f.ehp, max: sess.ehpMax, red: f.e ? f.e.red : undefined };
      f.ehp = x.hp; sess.ehpMax = x.max; if (f.e && x.rd != null) f.e.red = x.rd;
      try { return fn(); } finally { f.ehp = keep.ehp; sess.ehpMax = keep.max; if (f.e) f.e.red = keep.red; }
    }
    const back = fd.cur, ehp = f.ehp;
    FF().save(sess); FF().put(sess, i);
    try { return fn(); } finally { FF().save(sess); FF().put(sess, back); f.ehp = ehp; }
  }
  const hpOfFoe = (sess, x) => (x.i === sess.field.cur && !sess.field.view ? sess.f.ehp : x.hp);
  /* what move a would take off each foe: [{ i (null: a lone foe), lo, hi, hp, max, kill: 0 none | 1 maybe | 2 sure, aim }] */
  function dealt(sess, a) {
    if (!sess || !sess.f || typeof TB === "undefined" || !TB.preview || !a) return [];
    const fd = sess.field, f = sess.f;
    const one = (i) => withFoe(sess, i, () => { const p = TB.preview(f, a, sess); return { p, hp: Math.max(0, f.ehp || 0), max: sess.ehpMax || f.ehp || 1 }; });
    const kill = (lo, hi, hp) => (hp > 0 && lo >= hp ? 2 : hp > 0 && hi >= hp ? 1 : 0);
    if (!fd || !FF()) {
      const { p, hp, max } = one(null); if (!(p.hi > 0)) return [];
      return [{ i: null, lo: p.lo, hi: p.hi, hp, max, kill: kill(p.lo, p.hi, hp), aim: true }];
    }
    const i = aimOf(sess, a); if (i == null || !fd.foes[i]) return [];
    const { p, hp, max } = one(i);
    if (!(p.hi > 0)) return [];
    const out = [{ i, lo: p.lo, hi: p.hi, hp, max, kill: kill(p.lo, p.hi, hp), aim: true }];
    const ar = FF().areaOf(sess, a), aim = fd.foes[i];
    if (ar) {
      const others = fd.foes.filter((x) => !x.down && !x.wait && !x.w && x.i !== i && hpOfFoe(sess, x) > 0 && (ar.rows === "both" || (ar.rows === "front" ? x.row === "front" && aim.row === "front" : x.row === aim.row)));
      for (const x of others) {
        const red = Math.min(0.8, (x.e && x.e.red) || x.rd || 0) * 0.5, k = ar.k * (1 - red), h = hpOfFoe(sess, x);
        const lo = Math.min(h, r0(p.raw ? p.raw[0] * k : p.lo * k)), hi = Math.min(h, r0(p.raw ? p.raw[1] * k : p.hi * k));
        if (hi >= 1) out.push({ i: x.i, lo, hi, hp: h, max: x.max || h, kill: kill(lo, hi, h), aim: false });
      }
    }
    return out;
  }

  // ------------------------------------------------------------------ on screen
  const pc = (v, m) => Math.max(0, Math.min(100, (100 * v) / Math.max(1, m)));
  const ord = (n) => (typeof I18N !== "undefined" && I18N.lang?.() === "pl" ? `${n}.` : n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);
  const rng = (it) => (it.lo === it.hi ? `${it.hi}` : `${it.lo}–${it.hi}`);
  /* the plain words for one intent (tooltip) */
  function words(it, who) {
    const tgt = it.t ? (it.me ? (I18N?.lang?.() === "pl" ? "ciebie" : "you") : it.t.n) : "";
    const why = it.t && it.t.why === "cover" ? " " + fmt("({0} stepped in front)", it.t.n) : it.t && it.t.why === "down" ? " " + fmt("({0} is down, so it turns to {1})", it.t.from || tr("its target"), it.t.n) : "";
    switch (it.kd) {
      case "skip": return fmt("{0} can't act this turn ({1}).", who, tr(it.l).toLowerCase());
      case "flee": return fmt("{0} is afraid and cowers instead of attacking.", who);
      case "heal": return fmt("{0} heals about {1}.", who, it.heal);
      case "block": return fmt("{0}: {1} ({2}).", who, tr(it.l), tr(it.note || "defends"));
      case "buff": return fmt("{0}: {1} ({2}).", who, tr(it.l), tr(it.note || "gets stronger"));
      case "charge": return fmt("{0} is charging up: {1}. Stagger, bash or stun it to break it.", who, tr(it.note || it.l));
      case "unknown": return fmt("{0} attacks for about {1}.", who, rng(it));
      default: {
        const st = it.stk && (it.st || it.dot) ? " " + fmt("and puts {0} {1} on", it.stk, tr(it.st || it.dot)) : "";
        return fmt("{0}: {1} for {2} damage (dice {3}){4}{5}.", who, tr(it.l), it.mid, rng(it), it.aoe ? " " + tr("on the whole row") : tgt ? " → " + tgt : "", st) + why;
      }
    }
  }
  /* the badge on one foe plate */
  function badge(list, who, round) {
    if (!list.length) return "";
    const first = list[0], hits = list.filter((it) => it.lo || it.hi), same = hits.length > 1 && hits.every((it) => it.mid === hits[0].mid && it.kd === hits[0].kd);
    let num = "";
    if (first.kd === "heal") num = `+${first.heal}`;
    else if (same) num = `${hits[0].mid}×${hits.length}`;
    else if (first.lo || first.hi) num = `${first.mid}`;
    const extra = !same && list.length > 1 ? `<i class="ipmore" aria-hidden="true">+${list.length - 1}</i>` : "";
    const t = first.aoe && first.row ? tr(first.row === "back" ? "Back row" : "Front row") : first.t ? first.lb : "";
    const kill = list.some((it) => it.kill) ? " kill" : "";
    const tip = list.map((it) => words(it, who)).join(" ");
    return `<span class="ipv k-${first.kd}${first.big ? " big" : ""}${first.me ? " me" : ""}${kill}" data-tip="${esc(tip)}" role="img" aria-label="${esc(tip)}">`
      + `<sup class="ipo" aria-hidden="true">${esc(ord(first.o + 1))}</sup>${icon(first.kd)}${num ? `<b class="ipn">${esc(num)}</b>` : `<b class="ipw">${esc(tr(first.l))}</b>`}${extra}${t ? `<em class="ipt${first.me ? " me" : ""}">→${esc(t === "you" ? (typeof I18N !== "undefined" && I18N.lang?.() === "pl" ? "ciebie" : "you") : t)}</em>` : ""}</span>`;
  }
  /* what each foe's badge said last time this round (so a change mid-round flashes) */
  const sigOf = (list) => list.map((it) => `${it.kd}:${it.mid}:${it.t ? it.t.k : ""}:${it.skip ? 1 : 0}`).join("|");
  function decorate(el, sess) {
    if (!DOM || !el || !sess || !sess.f) return;
    el.querySelectorAll(".ipv, .ipr, .ipr-n, .ipskull").forEach((x) => x.remove());
    if (el.classList.contains("tbplay") || sess.done) { again(el); return; }
    const list = all(sess);
    const fd = sess.field;
    // foe plates
    if (fd) {
      const by = {}; for (const it of list) (by[it.fi] = by[it.fi] || []).push(it);
      const mem = (sess._ipSig = sess._ipSig || { round: -1, sig: {} });
      if (mem.round !== sess.round) { mem.round = sess.round; mem.sig = {}; }
      for (const p of el.querySelectorAll(".rowfield .rfp[data-rf]")) {
        const i = +p.dataset.rf, l = by[i] || [];
        if (!l.length || p.classList.contains("down")) continue;
        const x = fd.foes[i], who = x ? x.lb || (FF() ? FF().label(x) : tr("foe")) : tr("foe");
        p.querySelector(".rfnx")?.remove();   // the badge says it all now (and better)
        p.insertAdjacentHTML("beforeend", badge(l, who, sess.round));
        const sg = sigOf(l), was = mem.sig[i];
        if (was && was !== sg) { const b = p.querySelector(".ipv"); if (b) b.classList.add("chg"); }
        mem.sig[i] = sg;
      }
    }
    // the red marks on every hero's bar
    const inc = incoming(sess, list), me = myKey(sess), f = sess.f;
    const paint = (bar, now, max, r) => {
      if (!bar || !r || !(r.mid >= 1) || now <= 0) return;
      const lo = Math.min(now, r.lo), hi = Math.min(now, r.hi), mid = Math.min(now, r.mid);
      const s = document.createElement("b");
      s.className = "ipr" + (r.mid >= now ? " ko" : ""); s.setAttribute("aria-hidden", "true");
      s.style.left = pc(now - mid, max).toFixed(1) + "%"; s.style.width = pc(mid, max).toFixed(1) + "%";
      bar.appendChild(s);
      if (hi > mid) { const m = document.createElement("b"); m.className = "ipr maybe"; m.setAttribute("aria-hidden", "true"); m.style.left = pc(now - hi, max).toFixed(1) + "%"; m.style.width = pc(hi - mid, max).toFixed(1) + "%"; bar.appendChild(m); }
      const n = document.createElement("em"); n.className = "ipr-n" + (r.mid >= now ? " ko" : ""); n.setAttribute("aria-hidden", "true");
      n.innerHTML = (r.mid >= now ? icon("skull", "ipsk") : "") + `−${r.mid}`;
      bar.appendChild(n);
      bar.dataset.tipIn = fmt("Coming this round: about {0} ({1}) from {2} foe moves{3}.", r.mid, lo === hi ? hi : `${lo}–${hi}`, r.n, r.mid >= now ? " — " + tr("enough to knock them down") : "");
      if (!bar.title) bar.title = bar.dataset.tipIn;
    };
    // you: the leader's phone already marks your bar (fightread.js forecast, same numbers); a teammate's phone marks it here
    const meBar = el.querySelector(".tbu.me .tbbar.big.hp") || el.querySelector(".tbu.me .tbbar.hp");
    if (meBar && (sess.mirror || !meBar.querySelector(".tbfc.hit"))) {
      if (sess.mirror) meBar.querySelectorAll(".tbfc.hit").forEach((x) => x.remove());   // that one counted only the leader's loaded foe
      const mx = typeof G !== "undefined" && G.maxHealth ? G.maxHealth(f.s) : f.hp;
      paint(meBar, Math.max(0, f.hp), mx, inc.get(me));
    } else if (meBar) {
      const r = inc.get(me); if (r && r.mid >= Math.max(1, f.hp)) meBar.classList.add("ipko");   // the skull still shows when it would knock you down
      if (r && r.mid >= Math.max(1, f.hp) && !meBar.querySelector(".ipskull")) meBar.insertAdjacentHTML("beforeend", `<em class="ipskull" aria-hidden="true">${icon("skull", "ipsk")}</em>`);
    }
    for (const card of el.querySelectorAll(".tbu.ally[data-ally]")) {
      const i = +card.dataset.ally; if (!(i < 1000)) continue;
      const a = (f.allies || [])[i]; if (!a) continue;
      const k = FI() ? FI().keyOf(a) : a.tbk, mx = Math.round(a.maxHp || a.hpMax || a._max || Math.max(a.hp || 0, 1));
      paint(card.querySelector(".tbbar.hp"), Math.max(0, a.hp || 0), mx, inc.get(k));
    }
    again(el);
  }
  /* the screen was drawn again while you held a move: show its preview again on the new screen (new target, new numbers) */
  function again(el) { if (typeof MOVEPREVIEW !== "undefined" && MOVEPREVIEW.again) { try { MOVEPREVIEW.again(el); } catch (e) { /* only a preview */ } } }
  /* MOVEPREVIEW.show(): the plates' bars for move a (the one you aim at, and the others an area move reaches) */
  function paintDealt(el, sess, a) {
    if (!DOM || !el || !sess) return [];
    el.querySelectorAll(".ipd, .ipd-n").forEach((x) => x.remove());
    const res = dealt(sess, a);
    for (const d of res) {
      const bar = d.i != null ? el.querySelector(`.rowfield .rfp[data-rf="${d.i}"] .rfb`) : null;
      if (!bar) continue;
      const now = d.hp, max = d.max;
      const sure = pc(Math.min(now, d.lo), max), maybe = pc(Math.min(now, d.hi) - Math.min(now, d.lo), max), x = pc(now - Math.min(now, d.hi), max);
      const seg = (l, w, cls) => { if (w <= 0) return; const s = document.createElement("b"); s.className = "ipd " + cls; s.setAttribute("aria-hidden", "true"); s.style.left = l.toFixed(1) + "%"; s.style.width = w.toFixed(1) + "%"; bar.appendChild(s); };
      seg(x, maybe, "maybe"); seg(x + maybe, sure, "sure");
      const n = document.createElement("em");
      n.className = "ipd-n" + (d.kill ? " kill" : "") + (d.aim ? " aim" : "");
      n.setAttribute("aria-hidden", "true");
      n.innerHTML = (d.kill ? icon("skull", "ipsk") : "") + `−${d.lo === d.hi ? d.hi : `${d.lo}–${d.hi}`}`;
      bar.appendChild(n);
      bar.closest(".rfp")?.classList.add("ipd-on");
    }
    return res;
  }
  function clearDealt(el) {
    if (!DOM || !el) return;
    el.querySelectorAll(".ipd, .ipd-n").forEach((x) => x.remove());
    el.querySelectorAll(".ipd-on").forEach((x) => x.classList.remove("ipd-on"));
  }

  return { SVG, icon, kindOf, compact, packAll, all, heroes, incoming, aimOf, withFoe, dealt, words, badge, decorate, paintDealt, clearDealt };
})();
if (typeof module !== "undefined") module.exports = INTENTPREV;
