/* nc_bossphases.js: a reusable BOSS-PHASE framework for the turn-based fights, and the NEW CAMPAIGN's Hollow bosses
   (CAMPAIGN2.md §4.2, §6.4 final boss, §12.1 gate heralds, §15). [OURS] Hidden: only foes made by nc_hollow.js (gates,
   story) use these profiles, and those only appear with CAMPAIGN2.on(S).

   It builds on bossfight.js (intro card, big health bar with phase marks, big attacks shown a turn ahead, "one blow can't
   skip a phase", no fall before the last phase, slow finisher, loot reveal) and adds data-driven bosses:

     NCBOSS.def("ncb_my_boss", {
       ep: ["epithet", ...],                 // a title under the name (one is picked by name)
       th: [0.7, 0.4, 0.15],                 // health marks where a new phase begins (phases = marks + 1)
       tele: [["slam"], ["slam", "unwrite"], ...],   // big attacks per phase (bossfight.js TELE keys, or new ones: NCBOSS.tele)
       ph: [null,                            // phase 1 needs no entry
            { fx: ["adds", "arena"], say: "{0} ...", add: "Masked guests", adds: 2, hz: "Falling chandeliers", el: "shock",
              arena: "masquerade",           // a picture key for the fight backdrop (fightart.js reads f.bf.arena)
              party: ["enrageTimer"],        // one more mechanic when 4+ players fight it (CAMPAIGN2.md §6.6)
              scene: "nc_scene_id",          // a scene to play when the phase begins (nc_scenes.js, via BOSSFIGHT.onPhase)
              enrageAt: 6, turns: 2 }, ...] })
   Phase effects (fx; built-in: enrage, add, element, hazard):
     adds        — helpers that soak some of your blows (bigger the more: d.adds, default 2)
     arena       — the ground changes: a named hazard every round (d.hz, d.el) + b.arena for the backdrop
     hush        — Hushed: no spells for d.turns (2)                         (nc_hush.js)
     veil        — its intents turn into blank shapes, every round of the phase (Nhal's Hush)
     erase       — it erases one of your actions each round; each comes back after 2 turns (Nhal's Unwriting)
     mirror      — it takes your shape: hits as hard as your own weapon (Nhal's Mirror Page)
     hearthlight — warmth floods in: it takes more from you (+3% per Remembered, max +45%) and you heal a little each round
     enrageTimer — after d.enrageAt rounds (default 6) it hits 8% harder every round (max +60%): don't drag it out
     stillness   — it steals a turn now and then: Winded every other round (Ithrael)
   Rules kept for every boss: no one-shots (the fight's hit cap and bossfight.js's phase floors), scales with party size
   (tbfight.js health per player, + the `party` effects at 4+), deterministic in party fights (everything lives on f.bf,
   one of TB.FOE_KEYS; names of per-round effects in f.bf.rfx). */
const NCBOSS = (() => {
  const T = (x) => { try { if (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl") { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const fmt = (tpl, ...a) => String(T(tpl)).replace(/\{(\d)\}/g, (m, i) => (a[+i] ?? ""));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const B = () => (typeof BOSSFIGHT !== "undefined" ? BOSSFIGHT : null);
  const H = () => (typeof NCHUSH !== "undefined" ? NCHUSH : null);
  const addR = (b, k) => { b.rfx = b.rfx || []; if (!b.rfx.includes(k)) b.rfx.push(k); };
  const dropR = (b, k) => { if (b.rfx) b.rfx = b.rfx.filter((x) => x !== k); };
  /* how many things the world remembers (CAMPAIGN2.md Act IV: murals, tales, hearths) — read from the save when the story has them */
  const remembered = (s) => { const r = s && s.nc2 && s.nc2.remembered; return Array.isArray(r) ? r.length : +r || 0; };
  const heroSwing = (f) => { try { return typeof COMBATAI !== "undefined" && COMBATAI.swing ? COMBATAI.swing(f, false) : f.weaponDamage(); } catch (e) { return f.e.damage || 5; } };

  // ------------------------------------------------------------------ phase effects
  const FX = {
    adds(sess, b, d) {
      const f = sess.f, mx = Math.max(1, sess.ehpMax || f.ehp0 || 1), n = clamp(d.adds || 2, 1, 4);
      const hp = Math.round(mx * 0.08 * n);
      b.add = { name: d.add || "Hollow servants", hp, max: hp, dmg: Math.max(1, (f.e.damage || 5) * 0.18 * n) };
      return fmt("{0} join in", T(b.add.name));
    },
    arena(sess, b, d) {
      const f = sess.f;
      b.hazard = { name: d.hz || "The ground turns against you", el: d.el || f.e.element || "frost", dmg: Math.max(1, (f.e.damage || 5) * 0.1) };
      if (d.arena) b.arena = d.arena;
      return fmt("{0}: you take damage every round", T(b.hazard.name));
    },
    hush(sess, b, d) { const h = H(); if (!h) return ""; h.hush(sess.f, d.turns || 2); return fmt("you are Hushed for {0} turns: no spells", d.turns || 2); },
    veil(sess, b) { const h = H(); if (!h) return ""; h.veil(sess.f, 2); addR(b, "veilPulse"); return T("its moves turn into blank shapes"); },
    erase(sess, b) { dropR(b, "veilPulse"); if (sess.f) sess.f.ncVeil = 0; addR(b, "erasePulse"); return T("it erases one of your actions every round"); },
    mirror(sess, b) {
      const f = sess.f; dropR(b, "erasePulse");
      b.rage = Math.max(b.rage || 1, clamp(heroSwing(f) / Math.max(1, f.e.damage || 5), 1, 1.5));
      b.mirror = true;
      return T("it takes your shape and hits as hard as you do");
    },
    hearthlight(sess, b) {
      const f = sess.f, n = remembered(f.s);
      b.vuln = Math.min(0.45, 0.15 + 0.03 * n); b.rage = 1; b.mirror = false; b.hazard = null;
      dropR(b, "erasePulse"); addR(b, "hearth");
      return fmt("warmth floods in: it takes {0}% more from you", Math.round(b.vuln * 100));
    },
    enrageTimer(sess, b, d) { b.enrageAt = (sess.round || 0) + (d.enrageAt || 6); addR(b, "enrageTimer"); return fmt("it grows angrier after {0} rounds", d.enrageAt || 6); },
    stillness(sess, b) { addR(b, "stillness"); return T("time stutters: it steals your breath every other round"); },
  };
  const ROUNDFX = {
    veilPulse(sess) { const h = H(); if (h) h.veil(sess.f, 2); return ""; },
    erasePulse(sess) {
      const f = sess.f, h = H(); if (!h || f.hp <= 0) return "";
      if (f.ncErased && f.ncErased.n > 0) return "";   // one at a time: the last one comes back first
      return fmt("{0} {1}", T("The page turns:"), h.erase(f, sess, 2));
    },
    hearth(sess) {
      const f = sess.f; if (!(f.hp > 0) || typeof G === "undefined") return "";
      const mh = G.maxHealth(f.s), h = Math.min(mh - f.hp, mh * 0.04);
      if (h < 1) return "";
      f.hp += h; return fmt("Hearthlight warms you (+{0})", Math.round(h));
    },
    enrageTimer(sess, b) {
      if ((sess.round || 0) < (b.enrageAt || 0)) return "";
      b.rage = Math.min(1.6, (b.rage || 1) + 0.08);
      return fmt("it grows angrier (+{0}% damage)", Math.round((b.rage - 1) * 100));
    },
    stillness(sess) {
      if ((sess.round || 0) % 2) return "";
      if (typeof STACKS !== "undefined") STACKS.add(sess.f, "me", "winded", 1); else sess.f.sp = Math.max(0, sess.f.sp - (typeof G !== "undefined" ? G.maxStamina(sess.f.s) : 100) * 0.05);
      return T("time stutters around you (winded)");
    },
  };

  // ------------------------------------------------------------------ new big attacks (shown a turn ahead; bossfight.js TELE)
  const TELE = {
    unwrite: { ic: "", name: "Unwriting", mul: 2.0, ans: ["ward"], cut: 0.5, magic: true },
    devour: { ic: "", name: "Devour", mul: 2.1, ans: ["block", "dodge"], cut: 0.4 },
    collect: { ic: "", name: "The Collection", mul: 2.0, ans: ["cover"], cut: 0.5, doom: true },
    kiln: { ic: "", name: "Kiln Breath", mul: 2.1, ans: ["ward", "dodge"], cut: 0.45, magic: true },
    stillfall: { ic: "", name: "Stillfall", mul: 2.0, ans: ["dodge"], cut: 0.3, magic: true },
    curtain: { ic: "", name: "Final Curtain", mul: 2.0, ans: ["block"], cut: 0.5 },
  };
  function tele(k, d) { const b = B(); if (b && !b.TELE[k]) b.TELE[k] = d; }

  // ------------------------------------------------------------------ define a boss
  function def(id, spec) {
    const b = B(); if (!b || !spec) return null;
    const th = (spec.th || [0.6, 0.3]).slice().sort((x, y) => y - x);
    const ph = (spec.ph || []).slice(); while (ph.length < th.length + 1) ph.push({ fx: ["enrage"], say: "{0} fights harder" });
    const tl = (spec.tele || [["slam"]]).slice(); while (tl.length < ph.length) tl.push(tl[tl.length - 1]);
    for (const L of tl) for (const k of L) if (!b.TELE[k]) throw new Error("NCBOSS: unknown big attack " + k);
    for (const p of ph) if (p) for (const fx of [...(p.fx || []), ...(p.party || [])]) if (!FX[fx] && !["enrage", "add", "element", "hazard"].includes(fx)) throw new Error("NCBOSS: unknown phase effect " + fx);
    b.PROF[id] = { custom: true, th, ep: spec.ep && spec.ep.length ? spec.ep : ["A Hollow thing"], tele: tl, ph };
    return b.PROF[id];
  }
  function install() {
    const b = B(); if (!b) return false;
    Object.assign(b.FX, FX); Object.assign(b.ROUNDFX, ROUNDFX);
    for (const [k, d] of Object.entries(TELE)) tele(k, d);
    // gate heralds: one profile per prince (3 phases; the 3rd brings the prince's signature)
    const HER = {
      vaskareth: ["Herald of the Hollow Smile", [["slam"], ["slam", "curtain"], ["curtain", "doom"]], { fx: ["adds"], say: "{0}'s mask cracks and masked guests step out of the walls", add: "Masked guests" }, { fx: ["enrage", "arena"], say: "{0} tears off the mask. There's another under it", hz: "Laughter that cuts", el: "shock", arena: "masquerade" }],
      ourgrim: ["Herald of the Gnawing King", [["slam"], ["devour"], ["devour", "slam"]], { fx: ["adds"], say: "{0} calls its hungry kin to the table", add: "Gnawing kin" }, { fx: ["enrage", "arena"], say: "{0} splits open with hunger", hz: "Rot underfoot", el: "frost", arena: "larder" }],
      morrowane: ["Herald of the Thousand Debts", [["slam"], ["slam", "collect"], ["collect", "storm"]], { fx: ["adds"], say: "{0} sends its clerks to collect", add: "Eyeless clerks" }, { fx: ["arena", "enrageTimer"], say: "{0} opens the ledger to your page", hz: "Interest owed", el: "shock", arena: "countinghouse" }],
      kaelhurn: ["Herald of the Burning Want", [["slam"], ["kiln"], ["kiln", "sweep"]], { fx: ["element", "arena"], say: "{0} melts the coins at its feet into a burning floor", hz: "Molten gold", el: "fire", arena: "kiln" }, { fx: ["enrage"], say: "{0} wants everything you have" }],
      ithrael: ["Herald of the Last Frost", [["slam"], ["stillfall"], ["stillfall", "slam"]], { fx: ["stillness"], say: "{0} stops the moment around you", el: "frost" }, { fx: ["enrage", "arena"], say: "{0} freezes the air itself", hz: "Frozen moment", el: "frost", arena: "stilledsea" }],
      nhal: ["Herald of the Quiet That Eats", [["slam"], ["unwrite"], ["unwrite", "slam"]], { fx: ["veil"], say: "{0} goes silent. So does everything else" }, { fx: ["erase", "hush"], say: "{0} starts erasing you", turns: 2 }],
    };
    for (const [pr, [ep, tl, p2, p3]] of Object.entries(HER)) def("ncb_herald_" + pr, { ep: [ep], th: [0.6, 0.3], tele: tl, ph: [null, { ...p2, party: ["enrageTimer"] }, p3] });
    // siege horrors (world bosses: 4 phases, a party of 4+ gets one more mechanic per phase)
    def("ncb_grand_facade", { ep: ["Siege horror of the Hollow Smile"], th: [0.75, 0.5, 0.25], tele: [["slam"], ["curtain"], ["curtain", "sweep"], ["curtain", "doom", "sweep"]],
      ph: [null, { fx: ["adds"], say: "{0}'s doors open and the ball spills out", add: "Masked dancers", adds: 3, party: ["enrageTimer"] },
        { fx: ["arena"], say: "{0}'s chandeliers come down", hz: "Falling chandeliers", el: "shock", arena: "masquerade", party: ["hush"] },
        { fx: ["enrage", "element"], say: "{0} shows its true face: there isn't one", el: "shock" }] });
    def("ncb_swollen_feast", { ep: ["Siege horror of the Gnawing King"], th: [0.75, 0.5, 0.25], tele: [["slam"], ["devour"], ["devour", "slam"], ["devour", "sweep"]],
      ph: [null, { fx: ["adds"], say: "{0} sets places at the table: for its guests, and for you", add: "Starving guests", adds: 3, party: ["enrageTimer"] },
        { fx: ["arena"], say: "{0} spills rot over the ground", hz: "Spreading rot", el: "frost", arena: "larder", party: ["adds"] },
        { fx: ["enrage", "enrageTimer"], say: "{0} eats its own guests and grows", enrageAt: 3 }] });
    def("ncb_the_collector", { ep: ["Siege horror of the Thousand Debts"], th: [0.75, 0.5, 0.25], tele: [["slam"], ["collect"], ["collect", "slam"], ["collect", "storm"]],
      ph: [null, { fx: ["adds"], say: "{0} opens its sack. Stolen villagers stumble out, fighting for it", add: "The collected", adds: 3, party: ["enrageTimer"] },
        { fx: ["arena", "enrageTimer"], say: "{0} starts counting what you owe", hz: "Every debt, all at once", el: "shock", arena: "countinghouse", party: ["hush"] },
        { fx: ["enrage"], say: "{0} has decided to collect you" }] });
    def("ncb_kiln_colossus", { ep: ["Siege horror of the Burning Want"], th: [0.75, 0.5, 0.25], tele: [["slam"], ["kiln"], ["kiln", "slam"], ["kiln", "sweep"]],
      ph: [null, { fx: ["element", "arena"], say: "{0}'s belly door opens", hz: "Molten gold", el: "fire", arena: "kiln", party: ["enrageTimer"] },
        { fx: ["adds"], say: "{0} pours out burning servants", add: "Cinder servants", adds: 2, party: ["adds"] },
        { fx: ["enrage"], say: "{0} burns white hot" }] });
    def("ncb_glacier", { ep: ["Siege horror of the Last Frost"], th: [0.75, 0.5, 0.25], tele: [["slam"], ["stillfall"], ["stillfall", "slam"], ["stillfall", "sweep"]],
      ph: [null, { fx: ["stillness"], say: "{0} stops the moment you're standing in", party: ["enrageTimer"] },
        { fx: ["arena"], say: "{0} freezes the battlefield", hz: "Glass-ice", el: "frost", arena: "stilledsea", party: ["hush"] },
        { fx: ["enrage", "adds"], say: "{0} cracks open: frozen moments climb out", add: "Frozen moments", adds: 2 }] });
    def("ncb_the_unmaking", { ep: ["Siege horror of the Quiet That Eats"], th: [0.75, 0.5, 0.25], tele: [["slam"], ["unwrite"], ["unwrite", "slam"], ["unwrite", "storm"]],
      ph: [null, { fx: ["veil"], say: "{0} swallows every sound", party: ["enrageTimer"] },
        { fx: ["erase"], say: "{0} starts unwriting you", party: ["hush"] },
        { fx: ["enrage", "hush"], say: "{0} opens wide", turns: 2 }] });
    // the final boss (CAMPAIGN2.md §6.4 Act VI): Nhal, four phases — The Hush, Unwriting, The Mirror Page, Hearthlight
    def("ncb_nhal", { ep: ["The Quiet That Eats"], th: [0.75, 0.5, 0.25], tele: [["unwrite"], ["unwrite", "slam"], ["curtain", "unwrite"], ["unwrite", "storm"]],
      ph: [{ fx: ["veil"] },
        { fx: ["erase"], say: "Phase of Unwriting: {0} erases what you can do", scene: "nc_nhal_unwriting", party: ["adds"], add: "Blanks", adds: 2 },
        { fx: ["mirror"], say: "The Mirror Page: {0} takes your face, your gear, your shape", scene: "nc_nhal_mirror", party: ["enrageTimer"] },
        { fx: ["hearthlight"], say: "Hearthlight: everything the north remembered comes back to you", scene: "nc_nhal_hearthlight" }] });
    return true;
  }
  install();
  return { FX, ROUNDFX, TELE, def, install, remembered };
})();
if (typeof module !== "undefined") module.exports = NCBOSS;
