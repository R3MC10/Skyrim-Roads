/* spellsmod.js: the big spells mod. [OURS: owner's mod survey, "Apocalypse/Mysticism-style", our own names and ideas]
   1. More spells: 40 new ones across the six schools (Novice → Master), so the spellbook holds 160+. Most reuse the
      effects the fights already know (damage, burning ground, cloaks, wards, flesh, summons, fear, bound weapons...);
      four small new effects use the fight's status stacks (stacks.js):
        hex      the foe is Weak: its blows land softer (4% a stack)
        expose   the foe is Vulnerable: it takes more damage from everything (3% a stack)
        empower  you (and your allies) gain Might: you hit harder (4% a stack)
        drain    damage that you drink back as health (half, less from the undead and machines)
      They unlock over the campaign like any other spell: tomes in shops (by tier, spellbook.js rotation), in loot, and
      the effects can be researched (spellresearch.js).
   2. School combos: cast one spell, then a fitting second one at the same foe within a round, and a combo goes off
      (Steam Burst = fire then frost, Brittle Spark = frost then shock, Soul Mend = a summon and a heal...). Each one is
      a line in the fight log ("Combo! Steam Burst +23") and a short floating banner over the fight (reactions.js).
      Extra damage is capped at 6% of the foe's full health (3.5% on bosses): no one-shots.
   3. Rituals: six big, slow spells. Each needs a reagent (salts, bone meal, a soul gem...) or the right place (a
      dungeon, a town, the night), works once a fight, and takes your turn and the next one to channel; the foe can
      still hit you while you chant. Then it lands: a rain of fire, a freezing hoarfrost, a full mend for the whole
      party, a drowned choir that fights for you, a hall of mirrors, the unmaking of the foe's guard.
   4. Perks (perkfx.js PFX keys, added as new entries; old perk ids untouched): Elemental Weave, Hexwright, Rousing Chant,
      Patient Rite, Circle of Binding, Deep Hunger, Arcane Scholar (spell research, spellresearch.js).
   Loaded after spellbook.js, spellcraft.js, spellfx.js, tbfight.js, reactions.js, stacks.js and partyspells.js. Pure
   rules work in node (tests/test_spells_mod.js). */
const SPELLSMOD = (() => {
  const has = (x) => typeof x !== "undefined";
  const TOME_VALUE = { Novice: 50, Apprentice: 96, Adept: 340, Expert: 1200, Master: 2000 };
  const RITE_VALUE = 2400;

  //  id                   name                     school         level        cost kind       amount extra
  const NEW = [
    // ---- Destruction
    ["ember_needle", "Ember Needle", "Destruction", "Novice", 22, "damage", 10, { element: "fire" }],
    ["rime_dart", "Rime Dart", "Destruction", "Novice", 23, "damage", 10, { element: "frost" }],
    ["arc_whip", "Arc Whip", "Destruction", "Apprentice", 58, "damage", 20, { element: "shock", area: true }],
    ["cinderfall", "Cinderfall", "Destruction", "Adept", 140, "damage", 44, { element: "fire", area: true }],
    ["glacier_lance", "Glacier Lance", "Destruction", "Expert", 150, "damage", 66, { element: "frost" }],
    ["thunderhead", "Thunderhead", "Destruction", "Expert", 210, "dot", 24, { element: "shock", turns: 5 }],
    ["ashen_mantle", "Ashen Mantle", "Destruction", "Expert", 220, "cloak", 12, { element: "fire", turns: 10 }],
    ["winters_maw", "Winter's Maw", "Destruction", "Master", 480, "damage", 120, { element: "frost", area: true }],
    // ---- Restoration
    ["mending_breath", "Mending Breath", "Restoration", "Novice", 20, "heal", 16, {}],
    ["dawn_lance", "Dawn Lance", "Restoration", "Apprentice", 60, "damage", 34, { element: "sun" }],
    ["kindled_vigor", "Kindled Vigor", "Restoration", "Apprentice", 60, "empower", 2, {}],
    ["lifebloom", "Lifebloom", "Restoration", "Adept", 140, "regen", 10, { turns: 6 }],
    ["hallowed_aegis", "Hallowed Aegis", "Restoration", "Expert", 200, "ward", 110, {}],
    ["mercys_tide", "Mercy's Tide", "Restoration", "Master", 360, "healally", 220, {}],
    // ---- Alteration
    ["brittle_touch", "Brittle Touch", "Alteration", "Novice", 28, "expose", 2, {}],
    ["leaden_limbs", "Leaden Limbs", "Alteration", "Apprentice", 55, "hex", 3, {}],
    ["granite_hide", "Granite Hide", "Alteration", "Apprentice", 150, "armor", 50, {}],
    ["crack_the_shell", "Crack the Shell", "Alteration", "Adept", 130, "expose", 4, {}],
    ["quickening", "Quickening", "Alteration", "Adept", 130, "empower", 3, {}],
    ["mirrorskin", "Mirrorskin", "Alteration", "Expert", 190, "ward", 100, {}],
    ["amber_prison", "Amber Prison", "Alteration", "Master", 400, "paralyze", 3, {}],   // [stun] 3 turns at most (stun.js)
    // ---- Conjuration
    ["bone_hound", "Bone Hound", "Conjuration", "Novice", 60, "summon", 7, { turns: 30 }],
    ["ash_wisp", "Ash Wisp", "Conjuration", "Apprentice", 95, "summon", 12, { turns: 30 }],
    ["gloam_blade", "Gloam Blade", "Conjuration", "Adept", 120, "bound", 22, { skill: "Two-Handed", wt: "greatsword" }],
    ["phantom_pack", "Phantom Pack", "Conjuration", "Adept", 155, "summon", 20, { turns: 40 }],
    ["barrow_warden", "Barrow Warden", "Conjuration", "Expert", 280, "summon", 34, { turns: 50 }],
    ["hollow_knight", "Hollow Knight", "Conjuration", "Master", 450, "summon", 48, { turns: 60 }],
    // ---- Illusion
    ["unnerve", "Unnerve", "Illusion", "Novice", 20, "hex", 2, {}],
    ["war_chant", "War Chant", "Illusion", "Apprentice", 50, "empower", 2, {}],
    ["dazzle", "Dazzle", "Illusion", "Apprentice", 75, "fear", 3, { max_level: 12 }],
    ["dread_mask", "Dread Mask", "Illusion", "Adept", 120, "hex", 4, {}],
    ["glamour_veil", "Glamour Veil", "Illusion", "Expert", 230, "invisibility", 0, {}],
    ["waking_nightmare", "Waking Nightmare", "Illusion", "Master", 380, "hex", 6, {}],
    // ---- Mysticism
    ["soul_leech", "Soul Leech", "Mysticism", "Novice", 24, "drain", 8, {}],
    ["echo_ward", "Echo Ward", "Mysticism", "Apprentice", 60, "ward", 55, {}],
    ["spirit_tithe", "Spirit Tithe", "Mysticism", "Apprentice", 50, "drain", 22, {}],
    ["void_brand", "Void Brand", "Mysticism", "Adept", 110, "expose", 3, {}],
    ["mana_rift", "Mana Rift", "Mysticism", "Adept", 150, "absorb", 36, {}],
    ["starless_hunger", "Starless Hunger", "Mysticism", "Expert", 160, "drain", 50, {}],
    ["abyssal_communion", "Abyssal Communion", "Mysticism", "Master", 400, "drain", 80, {}],
  ];
  /* rituals: [id, name, school, cost, amount, reagent item, how many, place (or null)] */
  const RITES = [
    ["rite_emberfall", "Emberfall Rite", "Destruction", 300, 260, "ing_fire_salts", 1, null],
    ["rite_hoarfrost", "Hoarfrost Rite", "Alteration", 280, 120, "ing_frost_salts", 1, null],
    ["rite_hearthwake", "Hearthwake Vigil", "Restoration", 260, 0, "soul_gem_common", 1, "town"],
    ["rite_drowned_choir", "Choir of the Drowned", "Conjuration", 300, 45, "ing_bone_meal", 2, "dungeon"],
    ["rite_mirrors", "Hall of Mirrors", "Illusion", 260, 3, "ing_glowing_mushroom", 2, "night"],
    ["rite_unmaking", "Rite of Unmaking", "Mysticism", 280, 6, "ing_void_salts", 1, null],
  ];
  const RITE_ROUNDS = 2;
  const KINDS_NEW = new Set(["hex", "expose", "empower", "drain", "ritual"]);
  const added = [];
  if ((typeof D !== "undefined")) {
    for (const [id, name, school, level, cost, kind, amount, extra] of NEW) {
      if (D.SPELLS[id]) continue;   // never overwrite (save compatibility)
      D.SPELLS[id] = { name, school, cost, xp: Math.max(8, Math.round(cost * 0.5)), kind, amount, ...extra, level, mod: true };
      D.ITEMS[`tome_${id}`] = { name: `Spell Tome: ${name}`, slot: "tome", spell: id, weight: 1, value: TOME_VALUE[level] };
      added.push(id);
    }
    for (const [id, name, school, cost, amount, item, n, place] of RITES) {
      if (D.SPELLS[id]) continue;
      D.SPELLS[id] = { name, school, cost, xp: Math.round(cost * 0.6), kind: "ritual", amount, level: "Expert", ritual: { item, n, place }, mod: true };
      D.ITEMS[`tome_${id}`] = { name: `Ritual Tome: ${name}`, slot: "tome", spell: id, weight: 1, value: RITE_VALUE };
      added.push(id);
    }
    // loot: like spellbook.js, Novice on mages and bandits, better ones and the rituals on tough foes (rare)
    for (const id of added) {
      const sp = D.SPELLS[id], it = `tome_${id}`;
      if (sp.kind === "ritual") D.LOOT.elite.push([it, 0.0012]);
      else if (sp.level === "Novice") D.LOOT.humanoid.push([it, 0.0025]);
      else if (sp.level === "Apprentice") D.LOOT.elite.push([it, 0.004]);
      else if (sp.level === "Adept") D.LOOT.elite.push([it, 0.0015]);
      else if (sp.level === "Expert") D.LOOT.elite.push([it, 0.0006]);
    }
  }
  if ((typeof SPELLFX !== "undefined")) for (const id of added) if (D.SPELLS[id].area && !SPELLFX.AREA.includes(id)) SPELLFX.AREA.push(id);

  // ------------------------------------------------------------------ helpers
  const pf = (s, key, f, x = {}) => ((typeof PFX !== "undefined") && s ? PFX.sum(s, key, f || null, x) : 0);
  const pot = (f, sp) => 1 + ((typeof G !== "undefined") ? G.fxSum(f.s, "spell:" + sp.school) / 100 : 0);
  const big = (f) => ((typeof STACKS !== "undefined") ? STACKS.big(f) : !!(f.e && f.e.boss));
  const foeMax = (f) => Math.max(1, f.ehp0 || (f.e && (f.e.tbHp || f.e.health)) || f.ehp || 1);
  const foeName = (f) => String((f.e && f.e.name) || "foe").toLowerCase();
  const R = (x) => Math.round(x);
  const stk = (f, side, kind, n, o) => ((typeof STACKS !== "undefined") ? STACKS.add(f, side, kind, n, o || { src: "me" }) : 0);

  // ------------------------------------------------------------------ the new fight effects
  const KINDS = {
    hex(f, sp) {
      const n = Math.round(sp.amount + pf(f.s, "hexstk", f));
      const k = stk(f, "foe", "weak", n);
      return `${sp.name}: the ${foeName(f)}'s strength ebbs (Weak ×${k})`;
    },
    expose(f, sp) {
      const n = Math.round(sp.amount + pf(f.s, "hexstk", f));
      const k = stk(f, "foe", "vuln", n);
      return `${sp.name}: the ${foeName(f)}'s guard cracks (Vulnerable ×${k})`;
    },
    empower(f, sp) {
      const n = Math.round(sp.amount + pf(f.s, "chantstk", f));
      const k = stk(f, "me", "might", n);
      const al = (f.allies || []).filter((a) => !a.down);
      if ((typeof STACKS !== "undefined")) for (const a of al) STACKS.add(f, a, "might", n);
      return `${sp.name}: power surges through you${al.length ? " and your allies" : ""} (Might ×${k})`;
    },
    drain(f, sp) {
      const dead = f.tags && (f.tags.has("undead") || f.tags.has("construct"));
      let d = sp.amount * pot(f, sp) * ((typeof DIFF !== "undefined") && DIFF.ward ? 1 - DIFF.ward(f) : 1);
      if (f.fp && f.fp.ward) d *= 1 - f.fp.ward;
      f.ehp -= d;
      const back = d * (dead ? 0.2 : 0.5) * (1 + pf(f.s, "drainheal", f)), before = f.hp;
      f.hp = Math.min(G.maxHealth(f.s), f.hp + back);
      return `${sp.name}: ${R(d)}, and you drink back ${R(f.hp - before)} health${dead ? " (little life in it)" : ""}`;
    },
    ritual(f, sp, id) {
      const why = riteWhy(f, id);
      if (why) return `${sp.name}: ${why}`;
      const r = sp.ritual, s = f.s;
      let paid = "";
      if (!placeOk(f, r.place)) {
        const keep = Math.random() < pf(s, "ritekeep", f);
        if (!keep) { takeItem(s, r.item, r.n); paid = ` (${r.n}× ${itemName(r.item)} used)`; } else paid = " (your reagents survive the rite)";
      } else paid = ` (${PLACE_TXT[r.place]})`;
      const rounds = Math.max(1, RITE_ROUNDS - Math.round(pf(s, "ritefast", f)));
      f.smChannel = { id, left: rounds, name: sp.name.replace(/ \(dual\)$/, ""), amount: sp.amount };
      f.smRiteUsed = true; f.smChanStart = true;
      return `${f.smChannel.name}: you begin the rite${paid}. It lands in ${rounds} round${rounds > 1 ? "s" : ""}, keep chanting!`;
    },
  };
  if ((typeof MAGIC !== "undefined")) Object.assign(MAGIC.KINDS, KINDS);

  // ------------------------------------------------------------------ rituals: reagents, places, channelling
  const PLACE_TXT = { town: "a town gives it strength", dungeon: "the deep dark gives it strength", night: "the night gives it strength" };
  const PLACE_NEED = { town: "in a town", dungeon: "in a dungeon", night: "at night" };
  function placeOk(f, place) {
    if (!place) return false;
    const s = f.s || f;
    if (place === "dungeon") return s.dungeon != null;
    if (place === "town") return !!s.location && s.dungeon == null && !!((typeof D !== "undefined") && D.SHOPS && D.SHOPS[s.location]);
    if (place === "night") { try { return (typeof G !== "undefined") && G.isNight ? G.isNight() : false; } catch (e) { return false; } }
    return false;
  }
  const count = (s, item) => (s.inv || []).filter((r) => r.item === item).reduce((a, r) => a + (r.qty || 1), 0);
  function takeItem(s, item, n) {
    let left = n;
    for (const r of [...(s.inv || [])]) { if (r.item !== item || left <= 0) continue; const k = Math.min(left, r.qty || 1); G.take(s, r.id, k); left -= k; }
  }
  const itemName = (item) => ((typeof D !== "undefined") && D.ITEMS[item] ? D.ITEMS[item].name : item);
  /* why this rite can't be started right now ("" = it can) */
  function riteWhy(f, id) {
    const sp = D.SPELLS[id]; if (!sp || sp.kind !== "ritual") return "";
    if (f.smChannel) return "you're already chanting a rite";
    if (f.smRiteUsed) return "one rite a fight";
    const r = sp.ritual;
    if (placeOk(f, r.place) || count(f.s, r.item) >= r.n) return "";
    return `needs ${r.n}× ${itemName(r.item)}${r.place ? ` (or cast it ${PLACE_NEED[r.place]})` : ""}`;
  }
  /* the rite lands: what each one does. Strong, but never more than a share of the foe's health */
  const RESOLVE = {
    rite_emberfall(f, c) {
      const p = 1 + pf(f.s, "ritepow", f), frac = big(f) ? 0.12 : 0.22;
      let d = Math.min(c.amount * pot(f, D.SPELLS.rite_emberfall) * p, frac * foeMax(f) * p) * ((typeof MAGIC !== "undefined") ? MAGIC.elem(f, "fire") : 1);
      f.ehp -= d; const k = stk(f, "foe", "burn", 4);
      return `Emberfall: fire rains from the sky (${R(d)}), the ground keeps burning (Burn ×${k})`;
    },
    rite_hoarfrost(f, c) {
      const p = 1 + pf(f.s, "ritepow", f);
      const d = Math.min(c.amount * pot(f, D.SPELLS.rite_hoarfrost) * p, (big(f) ? 0.06 : 0.1) * foeMax(f) * p);
      f.ehp -= d; stk(f, "foe", "chill", 4); stk(f, "foe", "weak", 4);
      let held = "";
      if (!(f.tags && f.tags.has("dragon"))) { f.eParalyzed = Math.max(f.eParalyzed || 0, big(f) ? 1 : 2); held = `, frozen solid for ${big(f) ? 1 : 2} turn${big(f) ? "" : "s"}`; }
      return `Hoarfrost: ice locks the ${foeName(f)} (${R(d)})${held}`;
    },
    rite_hearthwake(f) {
      const mh = G.maxHealth(f.s), before = f.hp, p = 1 + pf(f.s, "ritepow", f);
      f.hp = mh; const w = 0.25 * mh * p; f.ward = Math.max(f.ward || 0, w); f.wardMax = Math.max(f.wardMax || 0, f.ward);
      let back = 0;
      for (const a of f.allies || []) if (!a.down && a.hp != null) a.hp = Math.max(a.hp, a.maxHp || a._max || a.hp);
      for (const a of [...(f._downed || [])]) {
        f._downed = f._downed.filter((x) => x !== a); a.down = false; a.hp = Math.round((a.maxHp || a._max || 60) * 0.5); if (!f.allies.includes(a)) f.allies.push(a); if (f.followerDown === a.name) f.followerDown = null; back++;
      }
      return `Hearthwake: warm light fills everyone (+${R(mh - before)} health, a ward of ${R(f.ward)})${back ? `, ${back} fallen friend${back > 1 ? "s" : ""} stand${back > 1 ? "" : "s"} again` : ""}`;
    },
    rite_drowned_choir(f, c) {
      const p = 1 + pf(f.s, "ritepow", f);
      const dmg = Math.round(Math.min(c.amount * pot(f, D.SPELLS.rite_drowned_choir) * p, (big(f) ? 0.03 : 0.05) * foeMax(f) * p) * 10) / 10;
      f.summonTurns = Math.max(f.summonTurns || 0, 30); f.summonDmg = Math.max(f.summonDmg || 0, dmg); f.summonName = "drowned choir"; f.summonId = "rite_drowned_choir";
      return `Choir of the Drowned: pale singers rise from the floor and fight for you (${R(f.summonDmg)} a turn)`;
    },
    rite_mirrors(f, c) {
      f.unseen = Math.max(f.unseen || 0, 2); f.sneakNext = true;
      if (!(f.tags && (f.tags.has("undead") || f.tags.has("construct")))) { f.calmTurns = Math.max(f.calmTurns || 0, big(f) ? 1 : c.amount); f.calmFrenzy = true; }
      return `Hall of Mirrors: a hundred of you surround the ${foeName(f)}; it lashes at reflections`;
    },
    rite_unmaking(f, c) {
      const p = 1 + pf(f.s, "ritepow", f);
      const v = stk(f, "foe", "vuln", Math.round(c.amount * p)); stk(f, "foe", "weak", 3);
      let ward = "";
      if (f.fp && f.fp.ward) { f.fp.ward *= 0.5; ward = ", its magic ward torn in half"; }
      const before = f.mp; f.mp = Math.min(G.maxMagicka(f.s), f.mp + 0.4 * G.maxMagicka(f.s));
      return `Unmaking: the ${foeName(f)} comes apart at the seams (Vulnerable ×${v})${ward}, +${R(f.mp - before)} magicka`;
    },
  };
  /* end of every round (MAGIC.tick): the rite counts down and lands */
  function riteTick(f, line) {
    const c = f.smChannel; if (!c) return;
    if (f.hp <= 0) { f.smChannel = null; return; }
    if (--c.left > 0) { line.me += ` · ${c.name}: the chant goes on (${c.left} more round${c.left > 1 ? "s" : ""})`; return; }
    f.smChannel = null;
    if (f.ehp <= 0 && c.id !== "rite_hearthwake") return;
    const t = (RESOLVE[c.id] || (() => `${c.name} lands`))(f, c);
    line.me += " · " + t;
    f._rxPend = c.id;   // the banner (reactions.js)
    if ((typeof G !== "undefined") && f.addXp) f.addXp(D.SPELLS[c.id]?.school || "Mysticism", 40);
  }
  if ((typeof MAGIC !== "undefined")) { const tick0 = MAGIC.tick; MAGIC.tick = (f, line) => { tick0(f, line); riteTick(f, line); }; }

  // the engine: a rite you can't start is not affordable; the turn-based fight says why
  if ((typeof G !== "undefined") && G.Fight) {
    const aff0 = G.Fight.prototype.affordable;
    G.Fight.prototype.affordable = function (a) {
      const ok = aff0.call(this, a);
      if (!ok) return ok;
      const [k, id] = String(a).split(":");
      if ((k === "spell" || k === "dual") && D.SPELLS[id] && D.SPELLS[id].kind === "ritual") return !riteWhy(this, id) && k === "spell";
      return ok;
    };
  }
  if ((typeof TB !== "undefined") && TB.Session) {
    const P = TB.Session.prototype, why0 = P.why, act0 = P.act, begin0 = P.beginTurn;
    P.why = function (a) {
      if (this.f.smChannel && a !== "end" && a !== "flee") return `Chanting ${this.f.smChannel.name}`;
      const w = why0.call(this, a); if (w) return w;
      const [k, id] = String(a).split(":");
      if ((k === "spell" || k === "dual") && D.SPELLS[id] && D.SPELLS[id].kind === "ritual") { if (k === "dual") return "A rite can't be dual cast"; const r = riteWhy(this.f, id); if (r) return r.charAt(0).toUpperCase() + r.slice(1); }
      return "";
    };
    /* starting a rite takes the rest of your turn */
    P.act = function (a, ...rest) {
      const f = this.f; f.smChanStart = false;
      const res = act0.call(this, a, ...rest);
      if (f.smChanStart && this.cur?.id === "me" && res && res.turn === "me") { f.smChanStart = false; this.myActs = this.st.acts; return this.endTurn(true); }
      f.smChanStart = false;
      return res;
    };
    /* while you chant, your turn goes into the rite */
    P.beginTurn = function () {
      begin0.call(this);
      const c = this.f.smChannel;
      if (c && this.cur?.id === "me") { this.myActs = this.st.acts; this.emit("tick", `You keep chanting ${c.name}: end your turn (it lands at the end of this round)`, "tick"); }
    };
  }

  // ------------------------------------------------------------------ school combos
  /* what a cast was: elements, kinds and schools (a crafted or researched spell counts all its parts) */
  function tagOf(sp) {
    const ps = sp.parts ? sp.parts.map((p) => D.SPELLS[p]).filter(Boolean) : [sp];
    return { el: new Set(ps.map((p) => p.element).filter(Boolean)), k: new Set(ps.map((p) => p.kind)), sc: new Set(ps.map((p) => p.school)) };
  }
  const HEALS = ["heal", "regen", "healally"], SUMMONS = ["summon", "reanimate"], DMG = ["damage", "dot", "drain", "absorb", "cloak", "rune"];
  const any = (set, list) => list.some((x) => set.has(x));
  const CAP = [0.06, 0.035];
  /* extra damage from a combo: a share of what this cast did (or of the foe's health), capped */
  function extra(f, amt) {
    const cap = (big(f) ? CAP[1] : CAP[0]) * foeMax(f) * (1 + Math.min(0.5, pf(f.s, "smcombocap", f)));
    const d = Math.max(0, Math.min(amt * (1 + pf(f.s, "smcombo", f)), cap, Math.max(0, f.ehp - 1)));
    f.ehp -= d; return d;
  }
  /* [key, name, icon, when(prev, cur, f), effect(f, ctx) -> "+N ..." text] */
  const COMBOS = [
    ["sm_steam", "Steam Burst", "\uE194", (p, c) => (p.el.has("fire") && c.el.has("frost")) || (p.el.has("frost") && c.el.has("fire")),
      (f, x) => `+${R(extra(f, Math.max(x.dealt * 0.4, foeMax(f) * 0.03)))}`],
    ["sm_brittle", "Brittle Spark", "\uE125", (p, c) => p.el.has("frost") && c.el.has("shock"),
      (f, x) => { const d = extra(f, x.dealt * 0.25); const v = stk(f, "foe", "vuln", 3); return `+${R(d)}, Vulnerable ×${v}`; }],
    ["sm_arc", "Arc Flash", "\uE129", (p, c) => p.el.has("shock") && c.el.has("fire"),
      (f, x) => { const d = extra(f, x.dealt * 0.2); const b = stk(f, "foe", "burn", 3); return `+${R(d)}, Burn ×${b}`; }],
    ["sm_mend", "Soul Mend", "✚", (p, c) => (any(p.k, SUMMONS) && any(c.k, HEALS)) || (any(p.k, HEALS) && any(c.k, SUMMONS)),
      (f) => { const before = f.hp; f.hp = Math.min(G.maxHealth(f.s), f.hp + G.maxHealth(f.s) * 0.06); if (f.summonTurns > 0) f.summonTurns += 3; return `+${R(f.hp - before)} health${f.summonTurns > 0 ? ", your summon stays 3 turns longer" : ""}`; }],
    ["sm_panic", "Panic Strike", "\uE12E", (p, c) => any(p.k, ["fear", "hex"]) && c.sc.has("Destruction") && any(c.k, DMG),
      (f, x) => `+${R(extra(f, x.dealt * 0.35))}`],
    ["sm_bloom", "Stone Bloom", "❀", (p, c) => any(p.k, ["armor", "ward"]) && any(c.k, HEALS),
      (f) => { const w = G.maxHealth(f.s) * 0.08; f.ward = (f.ward > 0 ? f.ward : 0) + w; f.wardMax = Math.max(f.wardMax || 0, f.ward); return `+${R(w)} ward`; }],
    ["sm_leash", "Soul Leash", "\uE117", (p, c) => p.sc.has("Mysticism") && any(p.k, ["drain", "absorb", "soultrap", "expose"]) && (any(c.k, SUMMONS) || c.k.has("bound")),
      (f) => { if (f.summonTurns > 0) { f.summonDmg *= 1.25; return `+25% summon damage (${R(f.summonDmg)})`; } if (f.bound) { f.bound.dmg *= 1.25; return `+25% bound weapon damage`; } return "+25% to your next summon"; }],
    ["sm_hallow", "Hallowed Flame", "\uE153", (p, c, f) => f.tags && f.tags.has("undead") && ((p.el.has("sun") || p.k.has("turn")) && c.el.has("fire") || (p.el.has("fire") && c.el.has("sun"))),
      (f, x) => `+${R(extra(f, Math.max(x.dealt * 0.4, foeMax(f) * 0.03)))}`],
    ["sm_shatterpoint", "Shatterpoint", "✸", (p, c, f) => p.k.has("paralyze") && f.eParalyzed > 0 && any(c.k, DMG),
      (f, x) => `+${R(extra(f, x.dealt * 0.3))}`],
    ["sm_feast", "Dread Feast", "☾", (p, c) => any(p.k, ["hex", "fear"]) && c.k.has("drain"),
      (f, x) => { const before = f.hp; f.hp = Math.min(G.maxHealth(f.s), f.hp + x.dealt * 0.5); return `+${R(f.hp - before)} health`; }],
  ];
  const roundOf = (f) => (f._tbs ? f._tbs.round || 0 : f.turn || 0);
  const MISS = /fizzles|misses|no effect|too strong|shrugs it off|resists|nothing|no one|no ally|can't|already|needs |one rite/;
  /* after one of your casts: a combo with the cast before it? */
  function comboAfter(f, sp, id, before, out) {
    if (typeof out !== "string" || MISS.test(out)) return out;
    if (f.cActor && f.cActor !== "me") return out;   // followers' casts aren't yours
    const cur = tagOf(sp), r = roundOf(f), prev = f.smLast;
    f.smLast = { ...cur, r, e: f.e, id };
    if (!prev || prev.e !== f.e || prev.r < r - 1 || f.ehp <= 0 || prev.id === id) return out;
    if (f.s && typeof FEATLOCK !== "undefined" && FEATLOCK.gate && !FEATLOCK.gate(f.s, "spl_combo", { discover: true })) return out;   // [pacing] your first two different spells in a row teach combos
    const hit = COMBOS.find(([, , , when]) => { try { return when(prev, cur, f); } catch (e) { return false; } });
    if (!hit) return out;
    const [key, name, , , fx] = hit;
    const t = fx(f, { dealt: Math.max(0, before - f.ehp), id, sp });
    f.smLast = null;   // a combo needs a fresh setup
    f.smCombos = (f.smCombos || 0) + 1;
    f._rxPend = key;   // the banner over the fight (reactions.js)
    if (f.addXp) f.addXp(sp.school, 8);
    return `${out} · Combo! ${name} ${t}`;
  }
  if ((typeof G !== "undefined") && G.Fight) {
    const cast0 = G.Fight.prototype.cast;
    G.Fight.prototype.cast = function (id, free, dual) {
      const sp = D.SPELLS[id];
      if (!sp || sp.hidden) return cast0.call(this, id, free, dual);
      const before = this.ehp;
      const out = cast0.call(this, id, free, dual);
      try { return comboAfter(this, sp, id, before, out); } catch (e) { return out; }
    };
  }
  // the cast effect of each new spell and rite (movefx.js draws spell:<id>; without a recipe the cast played no effect at all)
  if (typeof MOVEFX !== "undefined" && MOVEFX.SPELL) {
    const R = (p, c, d, i, g = 0, z = 1, k = 0) => ({ p, c, d, i, g, z, k });
    const FX = {
      ember_needle: R("fire", "flame", "shard", "embers", 0, 0.7, 2), rime_dart: R("frost", "frost", "comet", "shatter", 0, 0.7, 2),
      arc_whip: R("shock", "crackle", "arc", "flash", 0, 0.9, 3), cinderfall: R("fire", "flame", "sky", "blast", "char", 1.3, 3),
      glacier_lance: R("frost", "frost", "lance", "impale", "frost", 1.4, 2), thunderhead: R("shock", "crackle", "storm", "flash", "char", 1.3, 3),
      ashen_mantle: R("fire", "smoke", "none", "cloak", "char", 1.1, 3), winters_maw: R("frost", "frost", "vortex", "engulf", "frost", 1.5, 3),
      mending_breath: R("heal", "motes", "none", "motes", "ring", 0.9, 5), dawn_lance: R("sun", "rays", "lance", "sear", "burn", 1.2, 2),
      kindled_vigor: R("gold", "rays", "none", "ring", 0, 1, 5), lifebloom: R("nature", "motes", "none", "orb", "glyph", 1, 2),
      hallowed_aegis: R("sun", "hex", "none", "hex", "glyph", 1.2, 4), mercys_tide: R("heal", "ripple", "thread", "pillar", 0, 1.2, 5),
      brittle_touch: R("stone", "flakes", "thread", "shatter", 0, 0.9, 5), leaden_limbs: R("iron", "flakes", "arc", "chains", 0, 1, 3),
      granite_hide: R("stone", "flakes", "none", "plates", "ring", 1.1, 5), crack_the_shell: R("stone", "crackle", "snap", "shatter", 0, 1, 6),
      quickening: R("voice", "wisps", "none", "feathers", "ring", 1, 7), mirrorskin: R("illu", "hex", "none", "hex", 0, 1, 8),
      amber_prison: R("gold", "flakes", "arc", "chains", "ring", 1.2, 9), bone_hound: R("necro", "swirl", "rift", "rift", 0, 0.9, 6),
      ash_wisp: R("dust", "swirl", "rift", "rift", 0, 0.8, 7), gloam_blade: R("shadow", "swirl", "none", "weapon", 0, 0.9, 5),
      phantom_pack: R("illu", "swirl", "rift", "rift", 0, 1.2, 8), barrow_warden: R("necro", "smoke", "rift", "rift", "glyph", 1.3, 9),
      hollow_knight: R("steel", "swirl", "rift", "rift", "char", 1.3, 10), unnerve: R("dread", "smoke", "wave", "ripple", 0, 0.9, 11),
      war_chant: R("rage", "ripple", "none", "ring", "ring", 1.2, 4), dazzle: R("gold", "rays", "wave", "flash", 0, 1, 6),
      dread_mask: R("dread", "smoke", "thread", "hex", 0, 1, 12), glamour_veil: R("illu", "wisps", "none", "shimmer", "ring", 1.1, 3),
      waking_nightmare: R("shadow", "smoke", "aura", "ripple", "ring", 1.3, 13), soul_leech: R("soul", "wisps", "pull", "drainin", 0, 0.9, 2),
      echo_ward: R("voice", "hex", "none", "hex", "ring", 1, 9), spirit_tithe: R("soul", "wisps", "thread", "drainin", 0, 1, 3),
      void_brand: R("shadow", "hex", "brand", "sigil", "sigil", 1, 4), mana_rift: R("myst", "swirl", "rift", "drainin", 0, 1.1, 4),
      starless_hunger: R("shadow", "wisps", "pull", "drainin", "char", 1.2, 5), abyssal_communion: R("blood", "smoke", "vortex", "drainin", "glyph", 1.4, 6),
      rite_emberfall: R("fire", "flame", "meteor", "engulf", "char", 1.7, 5), rite_hoarfrost: R("frost", "frost", "storm", "shatter", "frost", 1.7, 5),
      rite_hearthwake: R("heal", "rays", "none", "pillar", "glyph", 1.7, 6), rite_drowned_choir: R("water", "swirl", "rift", "rift", "ring", 1.6, 11),
      rite_mirrors: R("illu", "ripple", "aura", "shimmer", "glyph", 1.6, 4), rite_unmaking: R("myst", "hex", "vortex", "banish", "sigil", 1.7, 7),
    };
    for (const [id, r] of Object.entries(FX)) if (!MOVEFX.SPELL[id]) MOVEFX.SPELL[id] = r;
  }
  // the banner and its icon (reactions.js shows any combo key the fight hands it)
  if ((typeof REACT !== "undefined")) {
    for (const [key, name, ic] of COMBOS) { REACT.NAME[key] = name; REACT.IC[key] = ic; }
    for (const [id, name] of RITES) { REACT.NAME[id] = name; REACT.IC[id] = "✺"; }
  }

  // ------------------------------------------------------------------ words for the Magic menu
  const PLACE_OR = { town: "or cast it in a town", dungeon: "or cast it in a dungeon", night: "or cast it at night" };
  const RITE_DESC = {
    rite_emberfall: "Fire rains on the foe and the ground keeps burning",
    rite_hoarfrost: "Ice locks the foe in place: frozen, chilled and weakened",
    rite_hearthwake: "You and your friends heal fully, the fallen stand again, and a ward rises",
    rite_drowned_choir: "Drowned singers rise and fight for you for the rest of the fight",
    rite_mirrors: "You vanish among reflections, and the foe attacks them instead of you",
    rite_unmaking: "The foe takes much more damage, hits softer, and you regain magicka",
  };
  function describe(sp) {
    const a = R(sp.amount || 0);
    switch (sp.kind) {
      case "hex": return `The foe is Weak: its blows land softer (Weak ×${a})`;
      case "expose": return `The foe is Vulnerable: it takes more damage from everything (Vulnerable ×${a})`;
      case "empower": return `You and your allies hit harder (Might ×${a})`;
      case "drain": return `${a} damage, and you drink back half of it as health`;
      case "ritual": { const r = sp.ritual, id = Object.keys(D.SPELLS).find((k) => D.SPELLS[k] === sp) || ""; return `Ritual: ${RITE_DESC[id] || "a great rite"}. Needs ${r.n}× ${itemName(r.item)}${r.place ? ` (${PLACE_OR[r.place]})` : ""}. Takes ${RITE_ROUNDS} rounds of chanting, once a fight`; }
    }
    return null;
  }
  if ((typeof MAGIC !== "undefined")) {
    const d0 = MAGIC.describe;
    MAGIC.describe = (sp) => describe(sp) || d0(sp);
    const n0 = MAGIC.nums;
    MAGIC.nums = (s, id, dual) => {
      const sp0 = D.SPELLS[id]; if (!sp0 || !KINDS_NEW.has(sp0.kind)) return n0(s, id, dual);
      const sp = dual ? { ...sp0, amount: (sp0.amount || 0) * MAGIC.DUAL_POWER } : sp0, out = [], add = (t, c) => out.push({ t, c });
      const po = 1 + G.fxSum(s, "spell:" + sp.school) / 100;
      if (sp.kind === "hex") { add(`Weak ×${R(sp.amount + pf(s, "hexstk"))}`, "debuff"); add("its blows land 4% softer a stack", "dur"); }
      if (sp.kind === "expose") { add(`Vulnerable ×${R(sp.amount + pf(s, "hexstk"))}`, "debuff"); add("+3% damage taken a stack", "dur"); }
      if (sp.kind === "empower") { add(`Might ×${R(sp.amount + pf(s, "chantstk"))}`, "buff"); add("+4% damage a stack, allies too", "dur"); }
      if (sp.kind === "drain") { add(`${R(sp.amount * po)} damage`, "fire"); add(`+${R(sp.amount * po * 0.5 * (1 + pf(s, "drainheal")))} health back`, "heal"); }
      if (sp.kind === "ritual") { add(RITE_DESC[id] || "a great rite", "buff"); add(`needs ${sp.ritual.n}× ${itemName(sp.ritual.item)}${sp.ritual.place ? ` (${PLACE_OR[sp.ritual.place]})` : ""}`, "dur"); add(`${Math.max(1, RITE_ROUNDS - R(pf(s, "ritefast")))} rounds of chanting · once a fight`, "dur"); }
      return out;
    };
    const dual0 = MAGIC.dualable;
    MAGIC.dualable = (sp) => (sp && sp.kind === "ritual" ? false : sp && sp.kind === "drain" ? true : dual0(sp));
  }

  // ------------------------------------------------------------------ Smart AI: what the new kinds are worth
  const AI_KINDS = new Set(KINDS_NEW);
  function aiValue(f, p, sp, id, o) {
    const eff = (n) => ((typeof STACKS !== "undefined") ? STACKS.eff(n) : n);
    const remT = o.remT, n0 = Math.max(1, Math.round(sp.amount || 1)), span = Math.min(n0, Math.ceil(remT) + 1);
    let k = 0; for (let i = 0; i < span; i++) k += eff(n0 - i) / Math.max(1, eff(n0));   // stacks drop by one a round: what's left of them, round by round
    switch (sp.kind) {
      case "hex": { const cur = (typeof STACKS !== "undefined") ? STACKS.get(f, "foe", "weak") : 0; if (cur >= 4) return { v: -1 }; return { v: 0.04 * eff(sp.amount) * k * (p.incNow / Math.max(1, p.inc)) * o.wDef * o.ok - o.mpV, why: "weakens its blows" }; }
      case "expose": { const cur = (typeof STACKS !== "undefined") ? STACKS.get(f, "foe", "vuln") : 0; if (cur >= 4 || remT < 2) return { v: -1 }; return { v: 0.03 * eff(sp.amount) * k * 0.9 * o.ok - o.mpV, why: "opens its guard" }; }
      case "empower": { const cur = (typeof STACKS !== "undefined") ? STACKS.get(f, "me", "might") : 0; if (cur >= 3 || remT < 2) return { v: -1 }; return { v: 0.04 * eff(sp.amount) * k * 0.9 * o.ok - o.mpV, why: "might" }; }
      case "drain": { const d = o.amt; return { v: (o.dmgV(d) + o.healV(d * 0.5)) * 0.9 * o.ok - o.mpV, why: "drinks its life" }; }
      case "ritual": {
        if (riteWhy(f, id) || !o.tough || remT < 3 || p.margin < 1.5) return { v: -1 };
        if (id === "rite_hearthwake") return p.missing > G.maxHealth(f.s) * 0.5 ? { v: 1.2 - o.mpV, why: "a great rite to mend everyone" } : { v: -1 };
        return { v: 1.1 - o.mpV, why: "a great rite" };
      }
    }
    return { v: -1 };
  }

  // ------------------------------------------------------------------ perks (new entries; old ids untouched)
  const PERK_ADD = [
    ["Destruction", "elemental_weave", "Elemental Weave", 1, [50], ["augmented_flames"], "School combos (Steam Burst, Brittle Spark, Arc Flash...) hit 40% harder and can take a bit more of a foe's health. [OURS · spells mod]", [["smcombo", 0.4, {}], ["smcombocap", 0.25, {}]]],
    ["Alteration", "hexwright", "Hexwright", 1, [40], ["mage_armor"], "Hex and Expose spells (Brittle Touch, Leaden Limbs, Void Brand...) add one more stack. [OURS · spells mod]", [["hexstk", 1, {}]]],
    ["Illusion", "rousing_chant", "Rousing Chant", 1, [40], ["animage"], "Empower spells (War Chant, Kindled Vigor, Quickening) add one more stack of Might. [OURS · spells mod]", [["chantstk", 1, {}]]],
    ["Restoration", "patient_rite", "Patient Rite", 1, [60], ["regeneration"], "Rites land one round sooner, and a third of the time your reagents survive. [OURS · spells mod]", [["ritefast", 1, {}], ["ritekeep", 0.33, {}]]],
    ["Conjuration", "circle_of_binding", "Circle of Binding", 1, [60], ["summoner"], "Rites are 25% stronger: more fire, deeper ice, a bigger ward, stronger drowned singers. [OURS · spells mod]", [["ritepow", 0.25, {}]]],
    ["Mysticism", "deep_hunger", "Deep Hunger", 1, [40], ["spell_absorption"], "Drain spells (Soul Leech, Spirit Tithe, Starless Hunger...) give back 50% more health. [OURS · spells mod]", [["drainheal", 0.5, {}]]],
    ["Mysticism", "arcane_scholar", "Arcane Scholar", 1, [30], ["spell_absorption"], "Spell research at the College takes half the time and 25% less gold. [OURS · spells mod]", [["researchcut", 1, {}]]],
  ];
  if ((typeof PERKS !== "undefined") && (typeof PFX !== "undefined")) for (const [sk, id, name, ranks, req, needs, desc, fx] of PERK_ADD) {
    const tree = PERKS.TREES[sk]; if (!tree || PERKS.BY_ID[id] || !needs.every((n) => PERKS.BY_ID[n])) continue;
    tree.push([id, name, ranks, req, needs, desc]); PERKS.BY_ID[id] = { id, name, ranks, req, needs, desc, skill: sk }; PFX.FX[id] = fx;
  }

  /* for the Magic menu: is this one of the mod's spells, a rite, and which combos does it start or finish */
  const isRite = (id) => D.SPELLS[id]?.kind === "ritual";
  function combosFor(id) {
    const sp = D.SPELLS[id]; if (!sp) return [];
    const me = tagOf(sp), blank = { el: new Set(), k: new Set(), sc: new Set() }, fk = { tags: new Set(["undead"]), eParalyzed: 1 };
    const pool = Object.values(D.SPELLS).filter((x) => !x.hidden && !x.custom).map(tagOf);
    return COMBOS.filter(([, , , when]) => pool.some((o) => { try { return when(me, o, fk) || when(o, me, fk); } catch (e) { return false; } }) && !when(blank, blank, fk)).map(([key, name]) => name);
  }
  return { NEW, RITES, RITE_ROUNDS, COMBOS, KINDS, KINDS_NEW, aiKinds: AI_KINDS, aiValue, added, riteWhy, placeOk, comboAfter, tagOf, extra, CAP, PERK_ADD, isRite, combosFor, describe, RESOLVE };
})();
