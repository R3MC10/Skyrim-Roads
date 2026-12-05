/* gearmod_ench.js: GMENCH, the gear mod's 36 new enchantments ("north runes"). [OURS]
   14 weapon effects and 22 worn effects, each doing something real in a fight. They join the enchanting tables
   (enchanting.js) the same way enchants2.js does: learning by breaking gear down, the arcane enchanter, item names,
   prices, tooltips and loot all work through the code that's already there. Old ids are untouched.
   - Worn effects go through ENCH.PFXMAP into PFX (perkfx.js): armour rating, damage taken/dealt under conditions,
     staggers, second strikes, armour piercing, counters, spell reflection, magic absorption, kill recharge, a last
     breath heal, travel speed, sneaking and spell cost. Each is capped when several pieces are worn.
   - Weapon effects: ENCH.onHit is wrapped (new effects here, the rest go to the old code); G.Fight's enemyTurn and apply
     are wrapped for the softer blows after Rime Bite / Hexing, Momentum resetting, and Plunder's fuller purses.
   - Perk class "mg" for all of them: the Wayrunes perk (gearmod.js) makes new ones 25% stronger.
   - No one-shots: a share of a blow, a small flat number or a chance with a rest after it; the turn-based fight's 40% cap
     on one action still applies on top. tests/test_gear_mod.js checks every effect and runs a short sim. */
const GMENCH = (() => {
  if (typeof ENCH === "undefined" || typeof D === "undefined") return null;
  const J = ENCH.JEWEL_SLOTS || ["ring", "amulet"];
  /* weapon effects: [name, max magnitude, base cost, kind, item-name suffix, what it does ({m}), perk class] */
  const WEAPON = {
    mg_ember: ["Ember Brand", 22, 14, "mg_ember", "Embers", "{m} fire damage on a hit, half as much again if the foe is already burning.", "mg"],
    mg_rime: ["Rime Bite", 22, 14, "mg_rime", "Rime", "{m} frost damage on a hit, and the foe's next blow lands 20% softer.", "mg"],
    mg_storm: ["Storm Lash", 24, 15, "mg_storm", "the Squall", "{m} shock damage on a hit. Spellcasters take half as much again.", "mg"],
    mg_hollowbane: ["Hollowbane", 36, 16, "mg_hbane", "Hollowbane", "{m} extra damage to creatures of the Hollow.", "mg"],
    mg_beastbane: ["Beastbane", 30, 14, "mg_bbane", "the Hunt", "{m} extra damage to beasts: wolves, bears, cats, spiders and trolls.", "mg"],
    mg_leech: ["Leeching", 20, 22, "mg_leech", "Leeching", "You heal for {m}% of the damage each hit does.", "mg"],
    mg_rend: ["Rending", 40, 16, "mg_rend", "Rending", "Your hits go through {m}% of the foe's armour.", "mg"],
    mg_plunder: ["Plunder", 40, 10, "mg_plunder", "Plunder", "Foes you beat with it drop {m}% more gold.", "mg"],
    mg_harvest: ["Harvest", 30, 18, "mg_harvest", "the Harvest", "When a hit kills, you get back {m} health and half that in stamina.", "mg"],
    mg_momentum: ["Momentum", 15, 15, "mg_mom", "Momentum", "Each hit in a row adds {m}% to the next one (up to 5 times). Taking a blow resets it.", "mg"],
    mg_hex: ["Hexing", 25, 18, "mg_hex", "Hexes", "{m}% chance a hit hexes the foe: its blows do 25% less for 2 turns (it needs a turn's rest after).", "mg"],
    mg_desperate: ["Last Stand", 30, 14, "mg_desp", "the Last Stand", "{m} extra damage on a hit while you're below half health.", "mg"],
    mg_firstblood: ["First Blood", 20, 12, "mg_first", "First Blood", "Your first enchanted hit in a fight does three times {m} extra damage, later hits a third of {m}.", "mg"],
    mg_starfall: ["Starfall", 22, 14, "mg_star", "Starlight", "{m} damage on a hit, twice that in the dark (at night, in caves and ruins).", "mg"],
  };
  /* worn effects: [name, key, magnitude at full strength, slots, cap, perk class, suffix, what it does] */
  const ARMOR = {
    mg_ironhide: ["Ironhide", "pfx:mg_ironhide", 10, ["chest", "shield", "head"], 15, "mg", "Ironhide", "Your armour rating is {m}% higher."],
    mg_bulwark: ["Bulwark", "pfx:mg_bulwark", 20, ["chest", "shield"], 30, "mg", "the Bulwark", "Big blows (over a fifth of your health) hurt you {m}% less."],
    mg_secondwind: ["Grit", "pfx:mg_secondwind", 20, ["chest", ...J], 30, "mg", "Grit", "Below 30% health, you take {m}% less damage."],
    mg_hollowward: ["Hollow Ward", "pfx:mg_hollowward", 25, ["shield", "chest", "head", ...J], 40, "mg", "the Hollow Ward", "Creatures of the Hollow hurt you {m}% less."],
    mg_beastward: ["Beastward", "pfx:mg_beastward", 25, ["shield", "chest", "head", ...J], 40, "mg", "Beastward", "Beasts (wolves, bears, cats, spiders, trolls) hurt you {m}% less."],
    mg_bladeward: ["Bladeward", "pfx:mg_bladeward", 15, ["chest", "shield", "head"], 25, "mg", "Bladeward", "People (outlaws, soldiers, cultists, mages) hurt you {m}% less."],
    mg_arrowward: ["Arrowcatch", "pfx:mg_arrowward", 30, ["shield", "chest"], 50, "mg", "Arrowcatch", "Archers' arrows hurt you {m}% less."],
    mg_giantslayer: ["Giantslayer", "pfx:mg_giantslayer", 15, ["hands", "ring"], 25, "mg", "the Giantslayer", "You hit giants, trolls, mammoths and dragons {m}% harder."],
    mg_hollowslayer: ["Hollowslayer", "pfx:mg_hollowslayer", 15, ["hands", "ring", "amulet"], 25, "mg", "the Hollowslayer", "You hit creatures of the Hollow {m}% harder."],
    mg_stonefoot: ["Staggering", "pfx:mg_stonefoot", 8, ["hands", "feet", "ring"], 12, "mg", "Staggering", "{m}% chance a weapon hit staggers the foe."],
    mg_twinstrike: ["Twinstrike", "pfx:mg_twinstrike", 8, ["hands", "ring"], 12, "mg", "Twinstrikes", "{m}% chance of a quick second strike for half damage."],
    mg_piercing: ["Piercing", "pfx:mg_piercing", 15, ["hands", "ring"], 25, "mg", "Piercing", "Your weapon blows ignore {m}% of the foe's armour."],
    mg_wayfarer: ["Wayfarer", "pfx:mg_wayfarer", 10, ["feet", "amulet", "ring"], 15, "mg", "the Wayfarer", "You travel {m}% faster."],
    mg_shadowstep: ["Shadowstep", "pfx:mg_shadowstep", 10, ["feet", "head", "hands"], 15, "mg", "Shadowsteps", "You're {m}% harder to spot."],
    mg_spellthrift: ["Spellthrift", "pfx:mg_spellthrift", 12, ["head", "chest", "amulet"], 20, "mg", "Spellthrift", "Spells cost {m}% less magicka."],
    mg_nighteye: ["Night-Eye", "pfx:mg_nighteye", 15, ["head", "ring"], 25, "mg", "the Night-Eye", "In the dark (at night, in caves and ruins) you hit {m}% harder."],
    mg_berserk: ["Berserker", "pfx:mg_berserk", 15, ["hands", "amulet", "ring"], 25, "mg", "the Berserker", "Below half health, you hit {m}% harder."],
    mg_counter: ["Counterblow", "pfx:mg_counter", 15, ["shield", "hands"], 25, "mg", "Counterblows", "When a foe misses you, {m}% chance you strike back for half a blow."],
    mg_mirror: ["Spell Mirror", "pfx:mg_mirror", 8, ["shield", "amulet"], 12, "mg", "the Mirror", "{m}% chance a mage's or dragon's blow is thrown back at them."],
    mg_warddrink: ["Ward-Drinker", "pfx:mg_warddrink", 15, ["shield", "chest", "amulet"], 25, "mg", "the Ward-Drinker", "You soak up {m}% of the damage mages and dragons do to you, as magicka."],
    mg_soulreap: ["Soulreaper", "pfx:mg_soulreap", 10, ["ring", "amulet", "hands"], 15, "mg", "the Soulreaper", "Every kill recharges your enchanted weapon by {m}%."],
    mg_lastbreath: ["Last Breath", "pfx:mg_lastbreath", 40, ["chest", "amulet", "ring"], 60, "mg", "the Last Breath", "Once a fight, when you drop below a tenth of your health, you heal {m}."],
  };
  /* how a worn effect reaches the fight code (perkfx.js keys): [pfx key, value per magnitude, condition] */
  const PFXMAP = {
    mg_ironhide: [["armorpct", 0.01, {}]], mg_bulwark: [["in", -0.01, { bigHit: 0.2 }]], mg_secondwind: [["in", -0.01, { hpBelow: 30 }]],
    mg_hollowward: [["in", -0.01, { tag: ["hollow"] }]], mg_beastward: [["in", -0.01, { tag: ["beast"] }]], mg_bladeward: [["in", -0.01, { tag: ["humanoid"] }]],
    mg_arrowward: [["in", -0.01, { archerFoe: 1 }]], mg_giantslayer: [["out", 0.01, { big: 1 }]], mg_hollowslayer: [["out", 0.01, { tag: ["hollow"] }]],
    mg_stonefoot: [["stag", 0.01, {}]], mg_twinstrike: [["extra", 0.01, {}]], mg_piercing: [["pierce", 0.01, {}]], mg_wayfarer: [["travel", 0.01, {}]],
    mg_shadowstep: [["hide", 1, {}]], mg_spellthrift: [["scost", 0.01, {}]], mg_nighteye: [["out", 0.01, { dark: 1 }]], mg_berserk: [["out", 0.01, { hpBelow: 50 }]],
    mg_counter: [["counter", 0.01, {}]], mg_mirror: [["reflect", 0.01, { magic: 1 }]], mg_warddrink: [["absorb", 0.01, { magic: 1 }]], mg_soulreap: [["siphon", 0.01, {}]],
    mg_lastbreath: [["avoiddeath", 1, {}]],
  };
  for (const [k, v] of Object.entries(WEAPON)) if (!ENCH.WEAPON[k]) ENCH.WEAPON[k] = v;
  for (const [k, v] of Object.entries(ARMOR)) if (!ENCH.ARMOR[k]) { ENCH.ARMOR[k] = v; if (v[4] && ENCH.CAP) ENCH.CAP[v[1]] = v[4]; }
  for (const [k, v] of Object.entries(PFXMAP)) if (ENCH.PFXMAP && !ENCH.PFXMAP[k]) ENCH.PFXMAP[k] = v;
  const isMine = (eff) => !!(WEAPON[eff] || ARMOR[eff]);
  const short0 = ENCH.short;
  ENCH.short = (eff) => (WEAPON[eff] ? WEAPON[eff][0].toLowerCase() : short0 ? short0(eff) : eff);

  /* ---- found pieces: loot tables and the court wizards' shelves (only weak ones there: shopcap.js) */
  const has = (b) => !!D.ITEMS[b];
  const FOUND_W = [   // [base, effect, magnitude, charge]
    ["steel_sword", "mg_ember", 8, 900], ["iron_war_axe", "mg_rime", 8, 900], ["steel_mace", "mg_storm", 8, 900], ["iron_sword", "mg_beastbane", 10, 900],
    ["steel_sword", "mg_hollowbane", 12, 900], ["iron_dagger", "mg_leech", 6, 800], ["steel_battleaxe", "mg_rend", 12, 800], ["iron_dagger", "mg_plunder", 15, 900],
    ["iron_greatsword", "mg_harvest", 10, 800], ["steel_sword", "mg_momentum", 5, 900], ["iron_war_axe", "mg_hex", 8, 800], ["steel_mace", "mg_desperate", 10, 900],
    ["hunting_bow", "mg_firstblood", 7, 900], ["long_bow", "mg_starfall", 8, 900],
  ].filter(([b]) => has(b));
  const FOUND_A = [   // [base, effect, magnitude]
    ["steel_armor", "mg_ironhide", 4], ["iron_shield", "mg_bulwark", 8], ["leather_armor", "mg_secondwind", 8], ["iron_helmet", "mg_hollowward", 10],
    ["hide_shield", "mg_beastward", 10], ["iron_armor", "mg_bladeward", 6], ["steel_shield", "mg_arrowward", 12], ["iron_gauntlets", "mg_giantslayer", 6],
    ["leather_bracers", "mg_hollowslayer", 6], ["hide_bracers", "mg_stonefoot", 3], ["leather_bracers", "mg_twinstrike", 3], ["iron_gauntlets", "mg_piercing", 6],
    ["hide_boots", "mg_wayfarer", 4], ["leather_boots", "mg_shadowstep", 4], ["hide_helmet", "mg_spellthrift", 5], ["leather_helmet", "mg_nighteye", 6],
    ["iron_gauntlets", "mg_berserk", 6], ["iron_shield", "mg_counter", 6], ["steel_shield", "mg_mirror", 3], ["hide_armor", "mg_warddrink", 6],
    ["silver_ring", "mg_soulreap", 4], ["gold_necklace", "mg_lastbreath", 16],
  ].filter(([b]) => has(b));
  const STRONG = new Set(["mg_leech", "mg_rend", "mg_harvest", "mg_momentum", "mg_hex", "mg_twinstrike", "mg_mirror", "mg_lastbreath", "mg_counter"]);
  const idW = ([b, e, m, c]) => `ench|${b}|${e}|${m}|${c}`, idA = ([b, e, m]) => `ench|${b}|${e}|${m}|0`;
  const found = [...FOUND_W.map((r) => [idW(r), r[1]]), ...FOUND_A.map((r) => [idA(r), r[1]])];
  if (D.LOOT?.humanoid) D.LOOT.humanoid.push(...found.filter(([, e]) => !STRONG.has(e)).map(([id]) => [id, 0.002]));
  if (D.LOOT?.elite) D.LOOT.elite.push(...found.map(([id, e]) => [id, STRONG.has(e) ? 0.006 : 0.012]));
  if (D.SHOP_STOCK?.wizard) D.SHOP_STOCK.wizard.push(...found.filter(([, e]) => !STRONG.has(e)).filter((_, i) => i % 3 === 0).map(([id]) => id));

  /* ---- fight helpers */
  const rnd = () => Math.random();
  const BIG = (f) => !!(f.e?.boss || f.e?.priest || f.bf || f.tags?.has("dragon") || f.tags?.has("boss"));
  const maxE = (f) => f.e?.health || f.ehp0 || Math.max(1, f.ehp);
  const name = (f) => String(f.e?.name || "foe");
  const isHollow = (f) => !!(f.tags?.has("hollow") || f.e?.nc || /hollow|hush|erased|blank/i.test(name(f)));
  const isBeast = (f) => !!(f.tags?.has("beast") || /wolf|bear|sabre|cat|spider|troll|skeever|mudcrab|horker|chaurus/i.test(name(f)));
  const isCaster = (f) => (typeof ENCH2 !== "undefined" && ENCH2 && ENCH2.isCaster ? ENCH2.isCaster(f) : f.tags?.has("mage") || /mage|wizard|witch|warlock|necromancer|priest|conjurer|sorcer/i.test(name(f)));
  const dark = (f) => !!(f.dark || f.wx?.dark);   // engine.js: night, fog, rain; dungeons set it too
  const myMax = (f) => (typeof G !== "undefined" && G.maxHealth ? G.maxHealth(f.s) : 100);

  /* a hit with one of our weapon effects. f = fight, en = the weapon's enchant, em = magnitude this hit, ctx = { label, dmg } */
  function hit(f, en, em, ctx = {}) {
    const kind = WEAPON[en.effect][3];
    if (kind === "mg_ember") { const burning = !!(f.foeSt?.burn || f._wild); f.pendingEl = ["fire", em, "weapon"]; return { dmg: burning ? em * 1.5 : em, label: burning ? "  embers flare" : " +embers" }; }
    if (kind === "mg_rime") { f._mgRime = (f.turn || 0) + 1; f.pendingEl = ["frost", em, "weapon"]; return { dmg: em, label: " +rime" }; }
    if (kind === "mg_storm") { const k = isCaster(f) ? 1.5 : 1; f.pendingEl = ["shock", em, "weapon"]; return { dmg: em * k, label: k > 1 ? "  the squall bites the caster" : " +squall" }; }
    if (kind === "mg_hbane") return isHollow(f) ? { dmg: em, label: " +hollowbane" } : { dmg: 0, label: "" };
    if (kind === "mg_bbane") return isBeast(f) ? { dmg: em, label: " +beastbane" } : { dmg: 0, label: "" };
    if (kind === "mg_leech") {
      const heal = Math.max(0, Math.round((ctx.dmg || 0) * em / 100)), got = Math.max(0, Math.min(myMax(f) - f.hp, heal));
      if (got > 0) f.hp += got;
      return { dmg: 0, label: got > 0 ? `  leeches ${got}` : "" };
    }
    if (kind === "mg_rend") {
      const red = Math.max(0, Math.min(0.8, f.e?.red || 0)); if (!red || !(ctx.dmg > 0)) return { dmg: 0, label: "" };
      const d = ctx.dmg / (1 - red) * red * Math.min(1, em / 100);
      return { dmg: d, label: " +rends armour" };
    }
    if (kind === "mg_plunder") { f._mgPlunder = Math.max(f._mgPlunder || 0, em); return { dmg: 0, label: "" }; }
    if (kind === "mg_harvest") {
      if (!(f.ehp - (ctx.dmg || 0) <= 0)) return { dmg: 0, label: "" };
      const h = Math.max(0, Math.min(myMax(f) - f.hp, Math.round(em)));
      f.hp += h; if (typeof G !== "undefined" && G.maxStamina) f.sp = Math.min(G.maxStamina(f.s), (f.sp || 0) + Math.round(em / 2));
      return { dmg: 0, label: h > 0 ? `  the harvest gives back ${h}` : "" };
    }
    if (kind === "mg_mom") {
      const st = f._mgMom || 0, d = (ctx.dmg || 0) * em / 100 * st;
      f._mgMom = Math.min(5, st + 1);
      return { dmg: d, label: st ? ` +momentum ×${st}` : "" };
    }
    if (kind === "mg_hex") {
      if ((f._mgHexCd || 0) > (f.turn || 0) || rnd() >= Math.min(0.3, em / 100) * (BIG(f) ? 0.5 : 1)) return { dmg: 0, label: "" };
      f._mgHex = (f.turn || 0) + 2; f._mgHexCd = (f.turn || 0) + 3;
      return { dmg: 0, label: ", hexed" };
    }
    if (kind === "mg_desp") return f.hp < myMax(f) / 2 ? { dmg: em, label: " +last stand" } : { dmg: 0, label: "" };
    if (kind === "mg_first") { if (!f._mgFirst) { f._mgFirst = true; return { dmg: em * 3, label: "  first blood" }; } return { dmg: em / 3, label: "" }; }
    if (kind === "mg_star") { const k = dark(f) ? 2 : 1; return { dmg: em * k, label: k > 1 ? " ✧ starfall" : " +starlight" }; }
    return { dmg: 0, label: "" };
  }
  /* [bal3] hit()'s extra damage on average, with no dice and no side effects (COMBATAI.swing reads it through ENCH.hitExpect).
     d = the blow before the rune, as hit() gets it in ctx.dmg */
  function expect(f, en, em, d, rounds) {
    const kind = WEAPON[en.effect][3];
    if (kind === "mg_ember") {
      if (f.foeSt?.burn || f._wild) return em * 1.5;
      // The first round has to ignite the target; the rune then refreshes its own burn.
      const selfIgnites = rounds > 1 && typeof PFX !== "undefined" && PFX.hitFoe && !PFX.foeImmune?.(f, "burn");
      return em * (selfIgnites ? 1 + 0.5 * (1 - 1 / rounds) : 1);
    }
    if (kind === "mg_rime") return em;
    if (kind === "mg_storm") return em * (isCaster(f) ? 1.5 : 1);
    if (kind === "mg_hbane") return isHollow(f) ? em : 0;
    if (kind === "mg_bbane") return isBeast(f) ? em : 0;
    if (kind === "mg_rend") { const red = Math.max(0, Math.min(0.8, f.e?.red || 0)); return red && d > 0 ? d / (1 - red) * red * Math.min(1, em / 100) : 0; }
    if (kind === "mg_mom") return (d || 0) * em / 100 * Math.min(5, f._mgMom || 0.7);   // stacks build between the foe's blows (about 0.7 on average)
    if (kind === "mg_desp") return f.hp < myMax(f) / 2 ? em : 0;
    if (kind === "mg_first") return f._mgFirst ? em / 3 : em;   // three times once, a third after: about one more over a fight
    if (kind === "mg_star") return em * (dark(f) ? 2 : 1);
    return 0;   // leech, plunder, harvest, hex: no damage
  }
  const baseExp = ENCH.hitExpect;
  ENCH.hitExpect = function (f, en, em, d, rounds) { return WEAPON[en && en.effect] ? expect(f, en, em, d, rounds) : baseExp ? baseExp.apply(this, arguments) : em; };
  const baseHit = ENCH.onHit;
  ENCH.onHit = function (f, en, em, ctx) { return WEAPON[en && en.effect] ? hit(f, en, em, ctx) : baseHit.apply(this, arguments); };

  /* ---- after a foe's turn: softer blows (Rime Bite, Hexing), Momentum resets when you're hit */
  function after(f, loss) {
    let back = 0, txt = "";
    const t = f.turn || 0;
    if (f._mgRime != null && f._mgRime >= t) { back += loss * 0.2; f._mgRime = null; txt += " · the rime dulls the blow"; }
    if (f._mgHex != null && f._mgHex >= t) { back += loss * 0.25; txt += " · the hex weakens the blow"; }
    if (f._mgMom) f._mgMom = 0;
    if (back > 0) f.hp += back;
    return txt;
  }
  if (typeof G !== "undefined" && G.Fight) {
    const FP = G.Fight.prototype, baseTurn = FP.enemyTurn, baseApply = FP.apply;
    FP.enemyTurn = function (...a) {
      const hp0 = this.hp;
      let out = baseTurn.apply(this, a);
      try { const loss = hp0 - this.hp; if (loss > 0 && this.s && typeof out === "string") out += after(this, loss); } catch (e) { /* never break a fight */ }
      return out;
    };
    FP.apply = function (...a) {   // Plunder: the fallen foe's purse is fuller (gold is rolled right after this)
      try {
        const k = this.won && this.e && !this.e._mgPlunder && Array.isArray(this.e.gold) ? this._mgPlunder || 0 : 0;
        if (k > 0) { this.e.gold = this.e.gold.map((g) => Math.round(g * (1 + k / 100))); this.e._mgPlunder = true; }
      } catch (e) { /* gold as usual */ }
      return baseApply.apply(this, a);
    };
  }
  /* party fights: what our effects left on the foe travels with it to every phone (sharedfight.js) */
  if (typeof TB !== "undefined" && Array.isArray(TB.FOE_KEYS)) for (const k of ["_mgRime", "_mgHex", "_mgHexCd"]) if (!TB.FOE_KEYS.includes(k)) TB.FOE_KEYS.push(k);
  /* glows on the fight screen (combatfx.js) */
  if (typeof COMBATFX !== "undefined" && COMBATFX.GLOW) Object.assign(COMBATFX.GLOW, {
    mg_ember: ["#ff7a2a", "#ffd27a"], mg_rime: ["#b8ecff", "#ffffff"], mg_storm: ["#a89aff", "#f0ecff"], mg_hollowbane: ["#c0a0ff", "#6a4aa0"],
    mg_beastbane: ["#9ac06a", "#e0f0b0"], mg_leech: ["#b02040", "#ff8a9a"], mg_rend: ["#c08a5a", "#ffe0b0"], mg_plunder: ["#e0c050", "#fff0a0"],
    mg_harvest: ["#a0b04a", "#f0f0a0"], mg_momentum: ["#ffb04a", "#ffffff"], mg_hex: ["#7a3aa0", "#d0a0ff"], mg_desperate: ["#d03a2a", "#ffb0a0"],
    mg_firstblood: ["#e02a2a", "#ffd0d0"], mg_starfall: ["#c0d8ff", "#ffffff"],
  });
  return { WEAPON, ARMOR, PFXMAP, FOUND_W, FOUND_A, STRONG, isMine, hit, after, isHollow, isBeast };
})();
if (typeof module !== "undefined") module.exports = GMENCH;
