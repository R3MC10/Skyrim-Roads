/* minigame.js: which mini-game a move you make yourself in a turn-by-turn fight gets, and what its result does. [OURS]
   [mgfight] Owner (3 Dec 2026): "The minigames should be more unique, they shouldn't be timed, they should be mechanical
   to perform." The old timing bars, rings and beat games are gone; the games themselves live in mg_fight.js on the
   shared core mgcore.js (aim & position for blows, a drag-aim bow with drop, wind and sway, traced runes, a shield you
   turn to face the blow, a dodge to safe ground). This file keeps what the rest of the fight relies on:
   - kindFor(f, a): which game a move gets ({ kind: strike | power | aim | rune | parry | shout | dodge, id, ... }); null
     for potions, poisons, food, Breathe, End turn and fleeing.
   - grade(score, g): the result tiers, unchanged: Good = today's normal hit; Perfect = 25% more (40% for a power attack)
     and +1 stack of the move's effect (stacks.js); Miss = 20% less (25% for a power attack). Score 0.75+ Perfect, 0.35+
     Good. simGrade() is the old average player (a quarter Perfect, a fifth Miss) the balance sims use; every new game is
     calibrated to it (tests/test_mg_fight.js).
   - width(f, a, g): how forgiving the game is: skill, "timing" perks (perkfx.js) and difficulty (difficulty.js).
   - perfect() / itemFx(): what a Perfect adds; an oil flask thrown well soaks longer; a dodge roll read well is safer.
   - play(host, f, a, o): runs the game, resolves to a grade. Settings → Fights: Minigames On/Off, Style Mechanical or
     Auto (an average result, no game), Mini-game controls Auto/Phone/PC, Vibration in mini-games.
   Auto (the fight's autoplay) and the AI never play them (normal damage). In a party fight each player plays on their
   own phone in their own turn; only the grade is shared (sharedfight.js / channel.js), never the puzzle.
   [channel] o.onProgress(0..1) reports how far the game got: channel.js fills the bar teammates see over your hero. */
const MINIGAME = (() => {
  const DOM = typeof document !== "undefined";
  const prefs = () => { try { return JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); } catch { return {}; } };
  const GRADES = {
    normal: { perfect: 1.25, good: 1, miss: 0.8 },
    power: { perfect: 1.4, good: 1, miss: 0.75 },
  };
  const SCHOOLS = {
    Destruction: { pts: [[50, 18], [80, 74], [20, 74]], time: 2300, col: "#ff8a3d", drift: 0 },
    Restoration: { pts: [[50, 15], [83, 39], [71, 79], [29, 79], [17, 39]], time: 3400, col: "#ffe58a", drift: 0, circle: true },
    Alteration: { pts: [[22, 22], [78, 22], [78, 78], [22, 78]], time: 3000, col: "#8ad1ff", drift: 0 },
    Illusion: { pts: [[30, 25], [72, 35], [60, 75], [25, 68]], time: 3200, col: "#c99bff", drift: 1 },
    Conjuration: { pts: [[50, 12], [72, 82], [14, 38], [86, 38], [28, 82]], time: 3600, col: "#9dffb5", drift: 0 },
    Mysticism: { pts: [[30, 30], [70, 30], [50, 75]], time: 3000, col: "#7fe0d6", drift: 0 },
  };
  function pref(k, v) {   // Settings → Fights → Mini-game controls (ui.js settingsAction)
    if (k !== "tbGamesCtl") return false;
    try { const p = prefs(); p.tbGamesCtl = v === "pc" || v === "phone" ? v : "auto"; localStorage.setItem("rotn_prefs", JSON.stringify(p)); } catch (e) { /* storage blocked */ }
    return true;
  }
  function controls() { const v = prefs().tbGamesCtl; return v === "pc" || v === "phone" ? v : "auto"; }
  function pcOn() {
    const v = controls(); if (v !== "auto") return v === "pc";
    if (DOM && typeof location !== "undefined" && /[?&]mgpc=1\b/.test(location.search)) return true;
    try { return !!(DOM && typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches); } catch (e) { return false; }
  }
  const simple = () => { const p = prefs(); return p.tbGamesSimple === true; };   // Settings → Fights → Minigame style: Auto (an average result, no game)
  const WEAPON_IDS = { dagger: "dagger", sword: "sword", axe: "axe", mace: "mace", greatsword: "greatsword", battleaxe: "battleaxe", warhammer: "warhammer", spear: "spear", bow: "bow", crossbow: "crossbow", fist: "fist", staff: "staff", claw: "claw" };
  /* what kind of blow is coming at your guard: an arrow, a claw, a spell or a blade */
  function incoming(f) {
    const e = f && f.e; if (!e) return "blade";
    const fp = e.fp || null, n = String(e.name || "");
    if ((fp && fp.caster) || /mage|wizard|necromancer|sorcer|witch|shaman|priest|atronach|wisp|hagraven|lich/i.test(n)) return "spell";
    if (/archer|hunter|ranger|marksman|bow|scout/i.test(n)) return "arrow";
    const tags = new Set(e.tags || []);
    if (tags.has("spirit")) return "spell";
    if (tags.has("beast") || tags.has("animal") || tags.has("dragon") || /wolf|bear|cat|troll|skeever|spider|chaurus|mudcrab|horker|mammoth|sabre/i.test(n)) return "claw";
    return "blade";
  }
  function on() {
    const p = prefs();
    if (p.tbGames === false) return false;
    if (DOM && typeof location !== "undefined" && /[?&]games\b/.test(location.search)) return true;
    if (p.tbGames === true) return true;
    return !(typeof navigator !== "undefined" && navigator.webdriver);   // older screen tests click straight through
  }
  const isBow = (f) => f.wt === "bow" || f.wt === "crossbow";
  const spellOf = (a) => {
    const [k, arg] = String(a).split(":");
    if ((k === "spell" || k === "dual") && typeof D !== "undefined") return D.SPELLS[arg] || null;
    if (k === "scroll" && typeof D !== "undefined") return D.SPELLS[D.ITEMS[arg]?.spell] || null;
    return null;
  };
  /* a staff in your hand casts its spell instead of swinging (magic.js staffAttack): it draws that spell's rune */
  const staffSpell = (f) => (f && f.weapon && f.weapon.staff && !f.bound && typeof D !== "undefined" ? D.SPELLS[f.weapon.staff.spell] || null : null);
  /* which game a move gets (null: none, e.g. potions, poisons, Breathe, End turn) */
  function kindFor(f, a) {
    const g = kindBase(f, a);
    if (!g) return null;
    if (!g.id) {
      if (g.kind === "rune") g.id = g.staff ? "staff" : String(g.school).toLowerCase() + (g.school === "Destruction" ? "-" + ((g.spell && g.spell.element) || "fire") : "") ;
      else if (g.kind === "parry") { g.id = g.shove ? "bash" : "guard"; if (!g.shove) g.foe = incoming(f); }
      else if (g.toss) g.id = "toss";
      else if (g.kind === "shout") g.id = "shout";
      else if (a === "beast:claw" || a === "lord:claw" || a === "beast:maul") g.id = "claw";
      else if ((((f.turn || 0) <= 1 && f.hidden) || f.sneakNext) && !(f.mount && f.mount.up) && (a === "attack" || a === "power_attack") && g.kind !== "aim") g.id = "sneak";   // your first strike from hiding
      else if (f.off && (a === "attack" || a === "power_attack") && g.kind !== "aim") g.id = "dual";   // two blades: two lanes
      else g.id = WEAPON_IDS[f.wt] || (g.kind === "aim" ? "bow" : "sword");
    }
    if (String(a).startsWith("dual:") && g.kind === "rune") g.dual = true;   // a dual cast: both thumbs
    return g;
  }
  function kindBase(f, a) {
    if (!f || !a) return null;
    if (a === "attack" || a === "power_attack") {   // [itemgames] a staff: the rune of its spell's school
      const st = staffSpell(f);
      if (st && st.kind !== "utility") return { kind: "rune", school: SCHOOLS[st.school] ? st.school : "Destruction", spell: st, staff: true, label: f.weapon.name };
    }
    if (a === "bash") return { kind: "parry", shove: true, label: "Shield bash" };   // [itemgames] your shield meets the foe
    if (a === "rx:oil") return { kind: "strike", toss: true, label: "Oil flask" };   // [itemgames] throw it true: the foe stays soaked longer
    if (a === "attack" || a === "beast:claw" || a === "lord:claw") return isBow(f) && a === "attack" ? { kind: "aim" } : { kind: "strike" };
    if (a === "power_attack" || a === "beast:maul") return isBow(f) && a === "power_attack" ? { kind: "aim", hard: true } : { kind: "power" };
    if (a === "block") return { kind: "parry" };
    if (a === "rx:dodge") return { kind: "dodge", id: "dodge", label: "Dodge roll" };   // [mgfight] combat mod: roll to safe ground
    if (/^shout:/.test(a)) { let words = 1; try { const k = a.split(":")[1]; words = Math.max(1, Math.min(3, (typeof POWERS !== "undefined" && POWERS.level && f.s ? POWERS.level(f.s, k) : 1) || 1)); } catch (e) { words = 1; } return { kind: "shout", words, label: "Shout" }; }   // [mgunique] shouts get a game too
    const sp = spellOf(a);
    if (sp && sp.kind !== "utility") return { kind: "rune", school: SCHOOLS[sp.school] ? sp.school : "Destruction", spell: sp };
    return null;
  }
  /* how wide the sweet spot is: skill and "timing" perks (perkfx.js) widen it */
  function width(f, a, g) {
    const s = f.s, sk = (n) => { try { const v = typeof G !== "undefined" && G.skill && s ? G.skill(s, n) : 15; return Number.isFinite(v) ? v : 15; } catch (e) { return 15; } };   // an unknown skill name must never break the game (hotfix: "Block" used to throw, so guards and shield bashes never got one)
    const skill = g.kind === "rune" ? sk(g.school) : g.kind === "dodge" ? sk("Acrobatics") : a === "block" || a === "bash" ? sk("Blocking") : a === "rx:oil" ? sk("Archery") : sk(f.weapon?.skill || (isBow(f) ? "Archery" : "One-Handed"));
    const perk = typeof PFX !== "undefined" && s ? PFX.num(s, "timing") : 0;
    return Math.min(1.9, (1 + Math.max(0, skill - 15) / 100) * (1 + (perk || 0))) * (typeof DIFF !== "undefined" ? DIFF.window(f) : 1);   // Story wider, Hard tighter (difficulty.js)
  }
  /* [mgfight] the mechanical games' tolerance: a third of the widening of the old timing zones (a careful hand already does
     a lot; at full width the games would hand out Perfects). Skill 65 + a timing perk: about 1.27x. */
  const tolOf = (f, a, g) => 1 + (width(f, a, g) - 1) * 0.3;
  /* turn a score (0..1, 1 = dead centre) into a grade */
  function grade(score, g) {
    const t = GRADES[g.kind === "power" || g.hard ? "power" : "normal"];
    if (score >= 0.75) return { mult: t.perfect, label: "Perfect!", cls: "perfect", kind: g.kind };
    if (score >= 0.35) return { mult: t.good, label: "Good", cls: "good", kind: g.kind };
    return { mult: t.miss, label: g.kind === "rune" ? "Fizzled" : g.kind === "parry" ? "Off guard" : g.kind === "dodge" ? "Stumbled" : "Miss", cls: "poor", kind: g.kind };
  }
  /* balance sims: what an average player rolls (a quarter Perfect, a fifth Miss) */
  function simGrade(g, rnd = Math.random) { const r = rnd(); return grade(r < 0.25 ? 0.9 : r < 0.8 ? 0.5 : 0.1, g || { kind: "strike" }); }

  // ------------------------------------------------------------------ what a Perfect adds (+1 stack, stacks.js)
  const BLADE = new Set(["dagger", "sword", "axe", "greatsword", "battleaxe", "spear", "claw"]);
  function perfect(f, a, before) {
    if (typeof STACKS === "undefined" || !f) return "";
    const g = kindFor(f, a); if (!g) return "";
    const tr = (t) => (typeof I18N !== "undefined" && I18N.tr && I18N.lang?.() === "pl" ? I18N.tr(t) ?? t : t);
    const say = (n, what) => ` · ${tr("Perfect")}: +${n} ${tr(what)}`;
    if (g.toss || g.kind === "dodge") return "";   // the oil flask and the dodge roll: itemFx below
    if (g.kind === "shout") { STACKS.add(f, "me", "might", 1); return say(1, "Might"); }   // [mgunique] a shout in rhythm
    if (g.kind === "parry") { STACKS.add(f, "me", "might", 1); STACKS.add(f, "me", "haste", 1); return say(1, "Might, +1 Haste"); }
    if (g.kind === "rune") {
      const sp = g.spell, el = sp.element;
      if (sp.school === "Destruction" && (el === "fire" || el === "frost" || el === "shock") && f.ehp > 0) { const k = { fire: "burn", frost: "chill", shock: "shock" }[el]; STACKS.add(f, "foe", k, 1, { src: "me" }); return say(1, { burn: "Burn", chill: "Chill", shock: "Shock" }[k]); }
      if (sp.school === "Restoration") { STACKS.add(f, "me", "regen", 1); return say(1, "Regen"); }
      if (sp.school === "Alteration") { STACKS.add(f, "me", "ward", 1); return say(1, "Ward"); }
      if (sp.school === "Illusion" && f.ehp > 0) { STACKS.add(f, "foe", "weak", 1, { src: "me" }); return say(1, "Weak"); }
      if (sp.school === "Conjuration") { if (f.summonTurns > 0) f.summonTurns++; STACKS.add(f, "me", "might", 1); return say(1, "Might"); }
      STACKS.add(f, "me", "might", 1); return say(1, "Might");
    }
    if (!(f.ehp > 0) || !(f.ehp < before)) return "";
    const n = g.kind === "power" || g.hard ? 2 : 1;
    if (isBow(f)) { STACKS.add(f, "foe", "vuln", n, { src: "me" }); return say(n, "Vulnerable"); }
    if (BLADE.has(f.wt) || a.startsWith("beast:") || a.startsWith("lord:")) { STACKS.add(f, "foe", "bleed", n, { src: "me" }); return say(n, "Bleed"); }
    STACKS.add(f, "foe", "sunder", n, { src: "me" }); return say(n, "Sunder");
  }

  /* [itemgames] what the grade does to a move that comes from an item, beyond its damage (tbfight.js act). Returns text.
     Oil flask: Perfect soaks the foe a round longer, a Miss splashes most of it on the ground (a round shorter). */
  function itemFx(f, a, gr) {
    if (!f || !gr) return "";
    if (a === "rx:dodge") {   // [mgfight] a roll read well: +8% to roll clear; a stumble: -8% (never below 10%, never above 78%)
      if (!(f.cmDodge > 0) || gr.cls === "good") return "";
      const was = f.cmDodge; f.cmDodge = Math.max(0.1, Math.min(0.78, f.cmDodge + (gr.cls === "perfect" ? 0.08 : -0.08)));
      return gr.cls === "perfect" ? ` · ${tr("Perfect")}: ${Math.round(f.cmDodge * 100)}% ${tr("to roll clear")}` : ` · ${tr("Stumbled")}: ${Math.round(f.cmDodge * 100)}% ${tr("to roll clear")}`;
    }
    if (a !== "rx:oil") return "";
    const o = f.rx && f.rx.oil; if (!o) return "";
    if (gr.cls === "perfect") { o.until += 1; return ` · ${tr("Perfect")}: ${tr("soaked a round longer")}`; }
    if (gr.cls === "poor") { o.until -= 1; return ` · ${tr("Miss")}: ${tr("most of it splashes on the ground")}`; }
    return "";
  }

  // ------------------------------------------------------------------ playing one (mg_fight.js on mgcore.js)
  const tr = (t) => (typeof I18N !== "undefined" && I18N.tr && I18N.lang?.() === "pl" ? I18N.tr(t) ?? t : t);
  /* play the game for move a. Resolves to { mult, label, cls, kind } (Good with no screen, with Auto, or if a game breaks) */
  function play(host, f, a, o = {}) {
    const g = kindFor(f, a);
    if (!g) return Promise.resolve(null);
    if (!DOM || !host) return Promise.resolve(grade(0.5, g));
    if (simple()) return Promise.resolve(Object.assign(grade(0.5, g), { auto: true }));   // Settings: Auto, an average result
    if (typeof MGFIGHT === "undefined" || !MGFIGHT.describe || typeof MGCORE === "undefined") return Promise.resolve(grade(0.5, g));
    let d = null; try { d = MGFIGHT.describe(f, a, g, o); } catch (e) { console.error("minigame", a, e); }
    if (!d) return Promise.resolve(grade(0.5, g));
    const w = tolOf(f, a, g);
    return MGCORE.play(d.def, host, d.g, { cls: `tbtime mg mcg-fight mg-${g.kind}${g.id ? " mg-id-" + g.id : ""}${g.hard || g.kind === "power" ? " hard" : ""}${g.dual ? " dual" : ""}`, label: o.label, icon: o.icon, w, onProgress: o.onProgress, labelOf: (r) => grade(r.score, g).label })
      .then((r) => (r && r.auto ? Object.assign(grade(0.5, g), { auto: true }) : Object.assign(grade(r ? r.score : 0.5, g), { score: r ? r.score : 0.5, parts: r ? r.parts : {} })), (e) => { console.error("minigame", a, e); return grade(0.5, g); });
  }
  /* Settings → Fights */
  function settingsHTML(seg) {
    if (typeof seg !== "function") return "";
    return `<div class="setrow"><span>${tr("Minigames")}</span>${seg("tbGames", [[true, tr("On")], [false, tr("Off")]], prefs().tbGames !== false)}</div>`
      + `<div class="setrow"><span>${tr("Minigame style")}</span>${seg("tbGamesSimple", [[false, tr("Mechanical")], [true, tr("Auto (average result)")]], prefs().tbGamesSimple === true)}</div>`
      + `<div class="setrow"><span>${tr("Mini-game controls")}</span>${seg("tbGamesCtl", [["auto", tr("Auto")], ["phone", tr("Phone (touch)")], ["pc", tr("PC (mouse + keys)")]], controls())}</div>`
      + `<div class="setrow"><span>${tr("Vibration in mini-games")}</span>${seg("mgHaptics", [[true, tr("On")], [false, tr("Off")]], prefs().mgHaptics !== false)}</div>`;
  }
  return { on, kindFor, width, tolOf, grade, simGrade, perfect, itemFx, play, settingsHTML, GRADES, SCHOOLS, pcOn, controls, pref, incoming, simple };
})();
if (typeof module !== "undefined") module.exports = MINIGAME;
