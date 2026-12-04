/* Crafting grades and the crafting mini-games [OURS]. The games themselves are mg_craft.js (+ mg_craftview.js) on the
   shared core mgcore.js [mgcraft]: forge (heat by colour, fold, hammer the outline, quench), smelt (skim the slag), cut,
   facet, brew (grind, drops, order), enchant (glyphs, link, soul charge), whet (improving) and carve (the Rune table).
   Fairness: "Quick craft" (no game) always gives the plain, average result (grade Good = exactly what crafting gave before).
   Better play gives a small bonus on top (a point or two of temper, a few % strength). Skill still matters most: it sets the
   item itself, and it also makes the games easier (wider zones). Bonuses never add XP, and they fade after the first few
   bonus crafts of each kind in an in-game day. Only very bad play (Botched) can fail, and it gives part of the materials back. */
const CG = (() => {
  const DOM = typeof document !== "undefined";
  const params = () => (DOM ? new URLSearchParams(location.search) : new URLSearchParams(""));
  const automated = () => DOM && (navigator.webdriver || params().has("notut"));
  const PREFS = "rotn_prefs";
  const pref = (k, d) => { try { const v = JSON.parse(localStorage.getItem(PREFS) || "{}")[k]; return v === undefined ? d : v; } catch { return d; } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sfx = (n) => { try { if (typeof SOUND !== "undefined") SOUND.fx(n); } catch { /* no audio */ } };

  // ====================================================================== grades and bonuses (pure, tested in Node)
  const GRADES = [["botched", "Botched", 0], ["rough", "Rough", 0.12], ["good", "Good", 0.35], ["great", "Great", 0.62], ["masterful", "Masterful", 0.82], ["perfect", "Perfect", 0.95]];
  const QUICK = "good";
  const NAMES = Object.fromEntries(GRADES.map(([k, n]) => [k, n]));
  function grade(score) { let g = GRADES[0][0]; for (const [k, , min] of GRADES) if (score >= min) g = k; return g; }
  const label = (g) => NAMES[g] || "";
  // what each grade adds (Botched/Rough/Good add nothing)
  const TEMPER_W = { great: 1, masterful: 1, perfect: 2 };      // weapons: +damage (one temper step is +1)
  const TEMPER_A = { great: 1, masterful: 2, perfect: 3 };      // armor: +armor (one temper step is +2)
  const ALCH = { great: 1.04, masterful: 1.07, perfect: 1.10 };  // potion strength
  const ENCHM = { great: 1.03, masterful: 1.06, perfect: 1.10 }; // enchantment magnitude
  const REFINE_EXTRA = { masterful: 1, perfect: 1 };              // one extra ingot or leather per batch
  const FULL = 8, HALF = 16;                                      // bonus crafts per kind per in-game day at full / half strength; then a quarter
  const DAY = 24 * 3600;
  const dayOf = (t) => Math.floor(t * (typeof G !== "undefined" ? G.GAME_SPEED : 12) / DAY);
  const tnow = () => (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
  function used(s, kind, t = tnow()) { const c = s.cg; return c && c.d === dayOf(t) ? (c.n[kind] || 0) : 0; }
  function factor(s, kind, t = tnow()) { const n = used(s, kind, t); return n < FULL ? 1 : n < HALF ? 0.5 : 0.25; }
  function count(s, kind, t = tnow()) { const d = dayOf(t); if (!s.cg || s.cg.d !== d) s.cg = { d, n: {} }; s.cg.n[kind] = (s.cg.n[kind] || 0) + 1; }
  /* the bonus a grade gives right now: kind smith|alch|ench|refine, sub "weapon"|"armor" for smithing */
  function bonus(s, kind, g, sub, t = tnow()) {
    const f = factor(s, kind, t);
    if (kind === "smith") return Math.floor(((sub === "weapon" ? TEMPER_W : sub === "armor" ? TEMPER_A : {})[g] || 0) * f);
    if (kind === "alch") return 1 + ((ALCH[g] || 1) - 1) * f;
    if (kind === "ench") return 1 + ((ENCHM[g] || 1) - 1) * f;
    if (kind === "refine") return Math.floor((REFINE_EXTRA[g] || 0) * f);
    return 0;
  }
  const flavour = { rough: "Rough work, but it holds.", great: "Great work.", masterful: "Masterful work!", perfect: "Perfect work!" };
  const note = (g, extra) => (g && g !== QUICK && flavour[g] ? ` ${flavour[g]}${extra ? " " + extra : ""}` : "");

  // ====================================================================== crafting with a grade (wrap the real crafting code)
  const smithSub = (id) => { const it = D.ITEMS[id]; return it.slot === "weapon" ? "weapon" : G.ARMOR_SLOTS.includes(it.slot) ? "armor" : "other"; };
  function smithMake(s, id, g = QUICK) {
    if (g !== "botched") {
      const before = s.nextInv, m = SMITH.make(s, id);
      if (!/^You make/.test(m)) return m;
      const sub = smithSub(id), b = g === QUICK ? 0 : bonus(s, "smith", g, sub);
      const row = s.inv.find((r) => r.id >= before && r.item === id && !STACK(id));
      if (row && sub !== "other" && g !== QUICK && g !== "rough") { row.mw = g; if (b > 0) { row.temper = (row.temper || 0) + b; count(s, "smith"); } }
      return m + note(g, b > 0 ? `+${b} ${sub === "weapon" ? "damage" : "armor"}.` : "");
    }
    if (!SMITH.atForge(s)) return "You need a forge. Every blacksmith has one.";
    const i = SMITH.info(s, id); if (!i) return "You can't make that."; if (i.block) return i.block;
    SMITH.use(s, i.mats);
    const back = i.mats.map(([m, n]) => [m, Math.floor(n / 2)]).filter(([, n]) => n > 0);
    for (const [m, n] of back) G.give(s, m, n);
    const sk = G.useSkill(s, "Smithing", SMITH.xpFor(Math.min(400, D.ITEMS[id].value)) * 0.25);
    return `Botched! The ${D.ITEMS[id].name} cracks on the anvil.${back.length ? ` You save ${SMITH.matText(back)}.` : ""}` + (sk.length ? " " + sk.join(". ") : "");
  }
  const STACK = (id) => { const sl = D.ITEMS[id]?.slot; return !(sl === "weapon" || (typeof G !== "undefined" && G.ARMOR_SLOTS.includes(sl))); };
  function refine(s, k, all = false, g = QUICK) {
    const r = SMITH.REFINE[k]; if (!r) return "Nothing to do.";
    if (!SMITH.atForge(s)) return SMITH.refine(s, k, all);
    const inf = SMITH.refineInfo(s, k);
    if (!inf.times) return SMITH.refine(s, k, all);
    if (g === "botched") {
      const reps = all ? inf.times : 1, out = [];
      if (reps > 1) for (let i = 0; i < reps - 1; i++) out.push(SMITH.refine(s, k, false));
      SMITH.use(s, inf.mats);
      const back = inf.mats.map(([m, n]) => [m, Math.floor(n / 2)]).filter(([, n]) => n > 0);
      for (const [m, n] of back) G.give(s, m, n);
      const what = inf.kind === "smelt" ? "The heat runs wild and the ore turns to slag" : "Your knife slips and the hide tears";
      return (reps > 1 ? `You work ${reps - 1} batch${reps > 2 ? "es" : ""}, but on the last one: ` : "") + `${what}.${back.length ? ` You save ${SMITH.matText(back)}.` : ""}`;
    }
    const m = SMITH.refine(s, k, all);
    if (!/^You (smelt|tan)/.test(m) || g === QUICK) return m;
    const b = bonus(s, "refine", g);
    if (b > 0) { G.give(s, inf.out, b); count(s, "refine"); }
    return m + note(g, b > 0 ? `You get ${b} extra ${D.ITEMS[inf.out].name}.` : "");
  }
  function brew(s, rowIds, g = QUICK) {
    if (g === "botched") return TOWNS.brew(s, rowIds, { botch: true });
    const boost = g === QUICK ? 1 : bonus(s, "alch", g);
    const r = TOWNS.brew(s, rowIds, { boost });
    if (/^You brew/.test(r.text) && boost > 1) { count(s, "alch"); r.text += note(g, `+${Math.round((boost - 1) * 100)}% strength.`); }
    else if (/^You brew/.test(r.text)) r.text += note(g);
    return r;
  }
  function enchant(s, rowId, eff, gemRowId, g = QUICK) {
    if (g === "botched") return ENCH.enchant(s, rowId, eff, gemRowId, { botch: true });
    const boost = g === QUICK ? 1 : bonus(s, "ench", g);
    const m = ENCH.enchant(s, rowId, eff, gemRowId, { boost });
    if (/^The soul pours/.test(m) && boost > 1) { count(s, "ench"); return m + note(g, `+${Math.round((boost - 1) * 100)}% magnitude.`); }
    return /^The soul pours/.test(m) ? m + note(g) : m;
  }

  // ====================================================================== the games (mg_craft.js on mgcore.js) [mgcraft]
  /* The old timing games (a swinging marker, a closing ring that failed you by itself if you didn't press, a stir bar, a
     watch-and-tap rune) are gone. Every crafting job now plays a mechanical mini-game with no clock (mg_craft.js):
       hammer → FORGE (metal) or CUT (leather, hide, wooden bows) · bellows → SMELT (skim the slag) · precise → FACET
       (jewellery) or CUT (tanning, contests) · mix → BREW · rune → ENCHANT · temper → WHET · carve → CARVE.
     The overlay is #craftgame (the back button presses its Auto). Auto = Quick craft = Good. */
  const wantsGame = () => DOM && (params().has("craftgame") || (!automated() && pref("craftGame", true)));
  const TITLE = { hammer: "At the anvil", forge: "At the forge", bellows: "At the smelter", smelt: "At the smelter", precise: "At the workbench", tan: "At the tanning rack", facet: "At the jeweller's bench",
    mix: "At the alchemy lab", brew: "At the alchemy lab", rune: "At the arcane enchanter", enchant: "At the arcane enchanter", temper: "At the grindstone", whet: "At the grindstone", carve: "At the Rune table" };
  const ICON = { forge: "⚒", smelt: "♨", tan: "✂", facet: "◆", brew: "⚗", enchant: "✦", carve: "ᛟ", whet: "⚔" };
  /* the mini-game for a job (old names stay: tourney.js, ui.js and tests pass them) */
  function pick(game, o = {}) {
    const rc = typeof SMITH !== "undefined" && o.id ? SMITH.RECIPES[o.id] : null, m0 = rc && rc.mats && rc.mats[0] ? rc.mats[0][0] : "";
    if (game === "hammer") return rc && (rc.group === "leather" || m0 === "mat_leather" || m0 === "mat_firewood" || /^(hide|leather)/.test(o.id)) ? "tan" : "forge";
    if (game === "bellows") return "smelt";
    if (game === "precise") return rc && rc.group === "jewel" ? "facet" : "tan";
    if (game === "mix") return "brew";
    if (game === "rune") return "enchant";
    if (game === "temper") return "whet";
    if (typeof MGCRAFT !== "undefined" && MGCRAFT.GAMES && MGCRAFT.GAMES[game]) return game;
    return "forge";
  }
  /* how forgiving: skill (×0.75 at 0 … ×1.25 at 100) and the perks for that craft (perkfx.js, real effects) */
  const pfx = (s, k) => { try { return s && typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  const PERK_W = { forge: "forgeheat", smelt: "forgeheat", whet: "forgeheat", facet: "forgeheat", tan: "forgeheat", brew: "brewtol", enchant: "enchtol", carve: "carvetol" };
  function widen(s, id, skill) { return (0.75 + 0.5 * clamp(skill, 0, 100) / 100) * (1 + Math.min(0.6, pfx(s, PERK_W[id]))); }
  const STAMP = { botched: "Botched!", rough: "Rough work", good: "Good work", great: "Great work", masterful: "Masterful!", perfect: "Perfect!" };
  let cur = null;
  /* run(game, {skill, skillName, what, id, s, ...}, done(grade)). done gets QUICK when skipped or on Auto. */
  function run(game, o, done) {
    o = o || {};
    if (!wantsGame() || typeof MGCRAFT === "undefined" || !MGCRAFT.GAMES || typeof MGCORE === "undefined") return done(QUICK);
    close();
    /* festival contests with no recipe (tourney.js "precise"): archery and the hunt shoot the bow game, ring-tilting
       thrusts a lance (the fight's strike game with a spear). Both are mgcore games from mg_fight.js. */
    const contest = game === "precise" && !o.id && typeof MGFIGHT !== "undefined" && MGFIGHT.bow ? (/Archery/.test(o.skillName || "") ? "bow" : /One-Handed/.test(o.skillName || "") ? "lance" : null) : null;
    const id = contest || pick(game, o), def = contest === "bow" ? MGFIGHT.bow : contest === "lance" ? MGFIGHT.strike : MGCRAFT.GAMES[id];
    if (contest) o = Object.assign({}, o, contest === "bow" ? { kind: "aim", id: "bow", spFrac: 1 } : { kind: "strike", id: "spear" });
    const s = o.s || (typeof window !== "undefined" && window.__dbg?.save?.()) || null, sk = clamp(o.skill ?? 15, 0, 100);
    const g = Object.assign({}, o, { s, skill: sk });
    const lbl = contest === "bow" ? "At the butts" : contest === "lance" ? "At the rings" : TITLE[id] || TITLE[game] || "", sub = `${o.what || ""}${o.skillName ? ` · ${o.skillName} ${Math.round(sk)}` : ""}`;
    const run0 = MGCORE.play(def, document.body, g, { label: lbl, icon: ICON[id] || "", hint: sub, w: widen(s, id, sk), id: "craftgame", cls: "mcg-ov mcg-craft", hold: false,
      labelOf: (r) => (r.auto ? "" : STAMP[MGCRAFT.gradeOf(r.score)]) });
    cur = { run: run0, game: id, o };
    run0.then((r) => {
      if (cur && cur.run === run0) cur = null;
      if (!r || r.cancelled) return;
      const gr = r.auto ? QUICK : MGCRAFT.gradeOf(r.score);
      if (!r.auto && (gr === "perfect" || gr === "masterful")) sfx("coin");
      if (id === "forge" && o.id && typeof SMITHGAME !== "undefined" && SMITHGAME._pend) SMITHGAME._pend(r.auto ? null : { id: o.id, grade: gr, q: r.score });
      done(gr);
    });
  }
  function close() { if (cur) { const c = cur; cur = null; try { c.run.cancel("close"); } catch (e) { /* gone */ } } if (DOM) document.querySelector("#craftgame")?.remove(); }

  // which game goes with which job
  const gameFor = (kind, id) => kind === "smith" ? (SMITH.RECIPES[id]?.group === "jewel" ? "precise" : "hammer") : kind === "refine" ? (SMITH.REFINE[id]?.[3] === "smelt" ? "bellows" : "precise") : kind === "alch" ? "mix" : kind === "temper" ? "temper" : kind === "carve" ? "carve" : "rune";
  /* improving gear at the forge with a grade [mgcraft]: Great and better add the forging bonus on top of the usual step
     (the same small, capped, fading temper bonus as making it); Botched: the ingot is used up and nothing changes */
  function temper(s, rowId, g = QUICK) {
    const r = G.invRow(s, rowId);
    if (!r || g === QUICK || g === "good" || g === "rough") return TOWNS.temper(s, rowId);
    const info = TOWNS.temperInfo ? TOWNS.temperInfo(s, r) : null;
    if (g === "botched") {
      const forge = s.location && (G.shopTypes(s.location).includes("blacksmith") || (typeof HSROOMS !== "undefined" && HSROOMS.station(s, "forge")));
      if (!forge || !info || info.block || info.mw) return TOWNS.temper(s, rowId);
      const ing = s.inv.find((x) => x.item === info.ingot); if (!ing) return TOWNS.temper(s, rowId);
      G.take(s, ing.id);
      return `The stone skips and the edge rolls: the ${D.ITEMS[info.ingot].name} is spent and ${D.ITEMS[r.item].name} is no better.`;
    }
    const m = TOWNS.temper(s, rowId);
    if (!/^You hammer/.test(m)) return m;
    const sub = smithSub(r.item), b = bonus(s, "smith", g, sub);
    if (b > 0) { r.temper = (r.temper || 0) + b; count(s, "smith"); }
    return m + note(g, b > 0 ? `+${b} ${sub === "weapon" ? "damage" : "armor"}.` : "");
  }
  return { GRADES, QUICK, grade, label, bonus, factor, used, count, smithMake, refine, brew, enchant, temper, run, close, gameFor, pick, widen, wantsGame, state: () => cur && { game: cur.game, o: cur.o, el: DOM ? document.querySelector("#craftgame") : null } };
})();
