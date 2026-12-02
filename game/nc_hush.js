/* nc_hush.js: the Hollow's two signature fight effects for the NEW CAMPAIGN (CAMPAIGN2.md §4.2 Nhal, §6.4 final boss). [OURS]
   Hidden: nothing here does anything unless a Hollow foe (nc_hollow.js) or a boss phase (nc_bossphases.js) uses it, and
   those only appear when CAMPAIGN2.on(S) is true.

   HUSH (silence): f.ncHush = turns left. While hushed you can't cast spells, read scrolls or use staves ("Hushed").
     It also has a VEIL form for bosses: f.ncVeil = rounds left; while it holds, the foe's intents show as blank shapes
     ("???"): you read its moves from its body, not the chips (Nhal phase 1).
   ERASE: f.ncErased = { a: actionId, n: turns left }. One of your actions is wiped off your bar for a few turns
     (the one you leaned on most this fight; never the plain attack, end or flee). An Eraser can also wipe a buff off you
     (your ward, an imbue, a cloak) instead.
   Both tick down at the start of each round (tbfight.js startRound → NCHUSH.tick) and live on the fight (TB.FOE_KEYS),
   so every phone in a party fight sees the same thing.

   Data for content (moves any Hollow foe can carry in its ncKit, see nc_hollow.js):
     hush_howl  — a Hush Hound's howl: a light blow, Hushed 2 turns.
     erase      — an Eraser's touch: a light blow, erases your most-used action for 2 turns (or a buff when you have one).
     veil       — a boss-only move: veils its intents for 2 rounds.
   API: hush(f, turns) · erase(f, sess?, turns) · veil(f, rounds) · why(f, a) → "" | reason · tick(sess) → [log lines]
        veilIntents(f, its) (fightread.js) · chips(f) → [[cls, ic, tip]] · MOVES / INTENTS (registered into FOEKIT / FIGHTREAD) */
const NCHUSH = (() => {
  const T = (x) => { try { if (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl") { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const fmt = (tpl, ...a) => String(T(tpl)).replace(/\{(\d)\}/g, (m, i) => (a[+i] ?? ""));
  const SPELLY = /^(spell|dual|scroll|staff):/;
  const NEVER = new Set(["attack", "end", "flee", "block", "guard"]);

  function hush(f, turns = 2) { if (!f) return 0; f.ncHush = Math.max(f.ncHush || 0, turns); return f.ncHush; }
  function veil(f, rounds = 2) { if (!f) return 0; f.ncVeil = Math.max(f.ncVeil || 0, rounds); return f.ncVeil; }
  /* the action you leaned on most this fight (a spell, a power attack, a potion...), never the plain attack */
  function pickAction(f, sess) {
    const used = { ...(f.ncUse || {}) };
    for (const [a, n] of Object.entries((sess && sess.used) || {})) used[a] = (used[a] || 0) + n;
    let best = null, bn = 0;
    for (const [a, n] of Object.entries(used)) if (!NEVER.has(a) && n > bn) { best = a; bn = n; }
    if (best) return best;
    const sp = (f.s && f.s.spells || [])[0];
    if (sp) return "spell:" + sp;
    return "power_attack";
  }
  const BUFFS = [["ward", "your ward"], ["imbue", "your weapon's glow"], ["thorns", "your cloak"], ["reflect", "your reflecting ward"]];
  function erase(f, sess, turns = 2) {
    if (!f) return "";
    for (const [k, name] of BUFFS) if (f[k] && (typeof f[k] !== "number" || f[k] > 0)) { f[k] = typeof f[k] === "number" ? 0 : null; return fmt("erases {0}", T(name)); }
    const a = pickAction(f, sess);
    f.ncErased = { a, n: turns };
    return fmt("erases {0} from your bar for {1} turns", label(a), turns);
  }
  function label(a) {
    const [k, arg] = String(a).split(":");
    try { if ((k === "spell" || k === "dual") && typeof D !== "undefined" && D.SPELLS[arg]) return T(D.SPELLS[arg].name); } catch (e) { /* fall through */ }
    try { if (k === "potion" && typeof D !== "undefined" && D.ITEMS[arg]) return T(D.ITEMS[arg].name); } catch (e) { /* fall through */ }
    return T({ power_attack: "Power Attack", bash: "Shield Bash", block: "Block" }[a] || String(a).replace(/^\w+:/, "").replace(/_/g, " "));
  }
  /* tbfight.js Session.why: the reason a move can't be used now ("" = fine) */
  function why(f, a) {
    if (!f || !a || a === "end" || a === "flee") return "";
    if (f.ncHush > 0 && SPELLY.test(a)) return fmt("Hushed: no spells ({0})", f.ncHush);
    if (f.ncErased && f.ncErased.n > 0 && f.ncErased.a === a) return fmt("Erased ({0})", f.ncErased.n);
    return "";
  }
  /* tbfight.js beginTurn, just before your per-turn counts reset: keep a running tally for the whole fight */
  function note(sess) {
    const f = sess && sess.f; if (!f || !sess.used) return;
    const u = f.ncUse || (f.ncUse = {});
    for (const [a, n] of Object.entries(sess.used)) if (!NEVER.has(a)) u[a] = (u[a] || 0) + n;
  }
  /* the start of every round: everything counts down one; lines for the log when something comes back */
  function tick(sess) {
    const f = sess && sess.f; if (!f) return [];
    const out = [];
    if (f.ncHush > 0 && --f.ncHush <= 0) { f.ncHush = 0; out.push(T("Your voice comes back: you can cast again")); }
    if (f.ncErased && --f.ncErased.n <= 0) { out.push(fmt("{0} comes back to your bar", label(f.ncErased.a))); f.ncErased = null; }
    if (f.ncVeil > 0 && --f.ncVeil <= 0) { f.ncVeil = 0; out.push(T("The silence lifts: you can read its moves again")); }
    return out;
  }
  /* fightread.js intents: a veiled foe's moves read as blank shapes (the numbers are still there for the red marks) */
  function veilIntents(f, its) {
    if (!f || !(f.ncVeil > 0) || !Array.isArray(its)) return its;
    for (const it of its) { if (it.skip) continue; it.unknown = true; it.label = "???"; it.note = T("veiled by the Hush: read it from its body"); }
    return its;
  }
  /* status chips on the fight frame (FOEKIT.chips is wrapped below) */
  function chips(f) {
    const out = [];
    if (f && f.ncHush > 0) out.push(["nchush", "" + f.ncHush, fmt("Hushed: you can't cast spells, read scrolls or use staves for {0} more turns.", f.ncHush)]);
    if (f && f.ncErased && f.ncErased.n > 0) out.push(["ncerase", "" + f.ncErased.n, fmt("Erased: {0} is gone from your bar for {1} more turns.", label(f.ncErased.a), f.ncErased.n)]);
    if (f && f.ncVeil > 0) out.push(["ncveil", "" + f.ncVeil, fmt("Veiled: its next moves show as blank shapes for {0} more rounds.", f.ncVeil)]);
    return out;
  }

  // ------------------------------------------------------------------ foe moves (FOEKIT) and their intent chips (FIGHTREAD)
  const hitWith = (f, et, mul, o) => {   // a blow through the normal engine (like FOEKIT.hit), scaled
    const hpB = f.hp; f.eMagic = !!(o && o.magic);
    let t; try { t = et(); } finally { f.eMagic = false; }
    const nm = String(f.e.name || ""); if (nm && t.startsWith(nm + " ")) t = t.slice(nm.length + 1);
    const loss = hpB - f.hp; if (loss > 0) f.hp = hpB - loss * mul;
    return { t, loss: hpB - f.hp };
  };
  const MOVES = {
    hush_howl: { label: "Hush", cd: 4, w: 3, run(f, et, n) { const r = hitWith(f, et, 0.6, { magic: true }); hush(f, 2); return `${n} howls without a sound: ${r.t} (you're Hushed: no spells for 2 turns)`; } },
    erase: { label: "Erase", cd: 4, w: 3, run(f, et, n) { const r = hitWith(f, et, 0.7, { magic: true }); const x = erase(f, null, 2); return `${n} reaches into you and ${x}: ${r.t}`; } },
    veil: { label: "Veil", cd: 6, w: 2, buff: true, when: (f) => !(f.ncVeil > 0), run(f, et, n) { veil(f, 2); return `${n} goes quiet. You can't read its moves any more`; } },
  };
  const INTENTS = {
    hush_howl: { ic: "", label: "Hush", mul: 0.6, note: "and silences your spells for 2 turns", st: "Hushed" },
    erase: { ic: "", label: "Erase", mul: 0.7, note: "and wipes an action or a buff off you", st: "Erased" },
    veil: { ic: "", label: "Veil", buff: true, note: "its moves turn into blank shapes" },
  };
  function register() {
    if (typeof FOEKIT !== "undefined") for (const [k, m] of Object.entries(MOVES)) if (!FOEKIT.MOVES[k]) FOEKIT.MOVES[k] = m;
    if (typeof FIGHTREAD !== "undefined" && FIGHTREAD.INTENT) for (const [k, it] of Object.entries(INTENTS)) if (!FIGHTREAD.INTENT[k]) FIGHTREAD.INTENT[k] = it;
    if (typeof FOEKIT !== "undefined" && !FOEKIT._ncChips) {   // the chips on the frame
      const base = FOEKIT.chips; FOEKIT._ncChips = true;
      FOEKIT.chips = (f) => base(f).concat(chips(f));
    }
    if (typeof TB !== "undefined" && Array.isArray(TB.FOE_KEYS)) for (const k of ["ncHush", "ncErased", "ncVeil", "ncUse"]) if (!TB.FOE_KEYS.includes(k)) TB.FOE_KEYS.push(k);   // party fights: every phone the same
  }
  register();
  return { hush, erase, veil, why, tick, note, veilIntents, chips, label, pickAction, MOVES, INTENTS, register };
})();
if (typeof module !== "undefined") module.exports = NCHUSH;
