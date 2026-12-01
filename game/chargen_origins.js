/* chargen_origins.js: where your hero comes from (Origin) and how they fight (Calling), picked in character creation
   (chargen.js), Baldur's Gate 3 style. [OURS]
   Origin: a short past with +5 to two skills, starting gold, a few things in your pack, one free starting perk (a real
     perk from the trees, paid for by an extra perk point: s.perkGift, read by PERKS.pointsEarned; a perk reset gives it
     back like any other point) and a story flag (s.origin, s.hook) other parts of the game can read later.
   Calling: +5 to three skills, the fight plan (D.PRESETS rules) and a small change to what you wear.
     "Custom" lets you pick your own three skills.
   Everything stacks with the race's skills (newSave), so a Nord Stormcloak veteran with the Warrior calling starts with
   Two-Handed 30: like a tagged skill in the old games.
     CGORIGIN.apply(s, { origin, calling, custom })   → changes a fresh save (G.newSave) in place
     CGORIGIN.preview(race, origin, calling, custom)  → a throwaway save wearing that start's gear (for the preview figure)
     CGORIGIN.summary(s)                              → [[skill, level]] top skills */
const CGORIGIN = (() => {
  const ORDER = ["prisoner", "hunter", "legion", "stormcloak", "college", "cutpurse", "miner", "bard", "acolyte"];
  const ORIGINS = {
    prisoner: { name: "Prisoner from Helgen", icon: "⛓", scene: "helgen", hook: "helgen", gold: 40, perk: "armsman", skills: ["One-Handed", "Athletics"],
      blurb: "You were on the cart to the headsman's block when the dragon came. In the smoke and screaming you ran, and didn't stop until Riverwood.",
      items: [["iron_dagger", 1], ["potion_health_minor", 1]], note: "You escaped Helgen when the dragon attacked. Nobody is looking for you… yet." },
    hunter: { name: "Hunter of the pines", icon: "🏹", scene: "forest", hook: "hunter", gold: 70, perk: "overdraw", skills: ["Archery", "Sneak"],
      blurb: "You grew up tracking elk through the pine forests of the Rift. You know which way the wind blows and which berries kill.",
      items: [["hunting_bow", 1], ["arrow_iron", 24], ["skin_knife", 1], ["pelt_wolf", 2]], note: "You came down from the pine forests with your bow and a pack of pelts." },
    legion: { name: "Legion deserter", icon: "🦅", scene: "fort", banner: "#8a2a24", hook: "legion", gold: 80, perk: "shield_wall", skills: ["Blocking", "Medium Armor"],
      blurb: "You marched under the Imperial dragon until you saw what the war really was. One night you left your post and walked north.",
      items: [["chainmail_boots", 1], ["potion_health_minor", 2]], note: "You left the Imperial Legion without asking. Keep your head down near their forts." },
    stormcloak: { name: "Stormcloak veteran", icon: "🐻", scene: "fort", banner: "#2d4a78", hook: "stormcloak", gold: 60, perk: "barbarian", skills: ["Two-Handed", "Heavy Armor"],
      blurb: "You fought for Ulfric in the snow outside Windhelm. The scars still ache when the wind turns cold, and it always does.",
      items: [["iron_greatsword", 1], ["fur_cloak", 1]], note: "You fought for the Stormcloaks. Some in Skyrim will thank you for it; some won't." },
    college: { name: "College apprentice", icon: "✦", scene: "college", hook: "college", gold: 60, perk: "novice_destruction", skills: ["Destruction", "Alteration"],
      blurb: "You studied at the College of Winterhold until your teachers sent you out to learn what books can't teach.",
      items: [["mage_robes", 1], ["potion_magicka", 2], ["tome_sparks", 1]], note: "The College of Winterhold sent you out into the world to learn by doing." },
    cutpurse: { name: "Riften cutpurse", icon: "🗝", scene: "docks", hook: "thieves", gold: 160, perk: "light_fingers", skills: ["Pickpocket", "Lockpicking"],
      blurb: "You grew up on the canals of Riften, lifting purses for the Thieves' Guild. Then a job went wrong and you had to leave town fast.",
      items: [["iron_dagger", 1], ["leather_boots", 1]], note: "You left Riften after a job went wrong. The Guild remembers its own." },
    miner: { name: "Dawnstar miner", icon: "⛏", scene: "mine", hook: "miner", gold: 90, perk: "iron_fists", skills: ["Smithing", "Hand-to-Hand"],
      blurb: "Years in the iron mines of Dawnstar made you strong and stubborn. The nightmares in that town made you leave.",
      items: [["pickaxe", 1], ["ore_iron", 4]], note: "You left the mines of Dawnstar with a pickaxe and strong arms." },
    bard: { name: "Wandering bard", icon: "♪", scene: "tavern", hook: "bard", gold: 180, perk: "haggling", skills: ["Speechcraft", "Etiquette"],
      blurb: "You've sung for jarls and for drunks, and the drunks paid better. Every inn in Skyrim knows your face, for good or bad.",
      items: [["food_venison", 2], ["potion_stamina", 1]], note: "You travel from inn to inn with songs and stories. Bards' College would love to hear you." },
    acolyte: { name: "Temple acolyte", icon: "☀", scene: "temple", hook: "temple", gold: 60, perk: "novice_restoration", skills: ["Restoration", "Alchemy"],
      blurb: "You tended the sick at the Temple of Kynareth in Whiterun. Now the priestess has asked you to carry her care out onto the roads.",
      items: [["potion_health", 2], ["scroll_healing", 1]], note: "The Temple of Kynareth sent you out to help those on the roads." },
  };
  const CORDER = ["warrior", "mage", "battlemage", "thief", "ranger", "custom"];
  const CALLINGS = {
    warrior: { name: "Warrior", icon: "⚔", skills: ["One-Handed", "Blocking", "Heavy Armor"], preset: "warrior", desc: "Sword and shield, front of the line. Simple and tough." },
    mage: { name: "Mage", icon: "✦", skills: ["Destruction", "Restoration", "Conjuration"], preset: "mage", spells: ["frostbite"], wear: ["mage_robes"], noShield: true, desc: "Fire, frost and healing from both hands. Fragile up close." },
    battlemage: { name: "Battlemage", icon: "⚡", skills: ["One-Handed", "Destruction", "Alteration"], preset: "battlemage", spells: ["oakflesh"], noShield: true, desc: "A blade in one hand and flames in the other." },
    thief: { name: "Thief", icon: "🗡", skills: ["Sneak", "Lockpicking", "Pickpocket"], preset: "thief", wear: ["iron_dagger"], desc: "Quiet feet, quick fingers, a dagger in the back." },
    ranger: { name: "Ranger", icon: "🏹", skills: ["Archery", "Light Armor", "Sneak"], preset: "thief", wear: ["hunting_bow"], ammo: ["arrow_iron", 30], desc: "Shoots first from far away, then runs." },
    custom: { name: "Custom", icon: "✎", skills: [], preset: "warrior", desc: "Pick any three skills to start 5 higher." },
  };
  const CUSTOM_N = 3;
  /* the Origin cards are code-drawn little scenes for now (CGSCENE.thumb), listed as "to replace" (CLAUDE.md);
     a painted origin-<id>.webp (800×450) is used once its ARTTODO entry is removed */
  if (typeof ARTTODO !== "undefined") {   // one line per card, written out so tests/test_arttodo.js can list them
    ARTTODO.add("origin-prisoner", { size: "800×450", file: "origin-prisoner.webp", what: "Painted Origin card, Prisoner from Helgen: You were on the cart to the headsman's block when the dragon came. In the smoke and screaming you ran, and didn't stop until Riverwood.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-hunter", { size: "800×450", file: "origin-hunter.webp", what: "Painted Origin card, Hunter of the pines: You grew up tracking elk through the pine forests of the Rift. You know which way the wind blows and which berries kill.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-legion", { size: "800×450", file: "origin-legion.webp", what: "Painted Origin card, Legion deserter: You marched under the Imperial dragon until you saw what the war really was. One night you left your post and walked north.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-stormcloak", { size: "800×450", file: "origin-stormcloak.webp", what: "Painted Origin card, Stormcloak veteran: You fought for Ulfric in the snow outside Windhelm. The scars still ache when the wind turns cold, and it always does.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-college", { size: "800×450", file: "origin-college.webp", what: "Painted Origin card, College apprentice: You studied at the College of Winterhold until your teachers sent you out to learn what books can't teach.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-cutpurse", { size: "800×450", file: "origin-cutpurse.webp", what: "Painted Origin card, Riften cutpurse: You grew up on the canals of Riften, lifting purses for the Thieves' Guild. Then a job went wrong and you had to leave town fast.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-miner", { size: "800×450", file: "origin-miner.webp", what: "Painted Origin card, Dawnstar miner: Years in the iron mines of Dawnstar made you strong and stubborn. The nightmares in that town made you leave.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-bard", { size: "800×450", file: "origin-bard.webp", what: "Painted Origin card, Wandering bard: You've sung for jarls and for drunks, and the drunks paid better. Every inn in Skyrim knows your face, for good or bad.", where: "chargen_origins.js (character creation → Origin cards)" });
    ARTTODO.add("origin-acolyte", { size: "800×450", file: "origin-acolyte.webp", what: "Painted Origin card, Temple acolyte: You tended the sick at the Temple of Kynareth in Whiterun. Now the priestess has asked you to carry her care out onto the roads.", where: "chargen_origins.js (character creation → Origin cards)" });
  }
  const cardArt = (id) => (typeof ARTTODO === "undefined" || ARTTODO.has("origin-" + id) ? null : "origin-" + id + ".webp");
  const has = (id) => !!ORIGINS[id];
  const okCalling = (id) => !!CALLINGS[id];
  /* the custom skills: three different real skills */
  function cleanCustom(list) {
    const out = [];
    for (const k of list || []) if (D.ALL_SKILLS.includes(k) && !out.includes(k) && out.length < CUSTOM_N) out.push(k);
    return out;
  }
  const skillsOf = (calling, custom) => (calling === "custom" ? cleanCustom(custom) : (CALLINGS[calling] || {}).skills || []);
  function eqOf(s) { s.loadouts = s.loadouts || {}; s.loadouts.Main = s.loadouts.Main || { rules: [], equipment: {} }; return s.loadouts.Main.equipment; }
  function rowOf(s, item) { return s.inv.find((r) => r.item === item); }
  function giveTo(s, item, qty) {
    if (!D.ITEMS[item]) return null;
    const it = D.ITEMS[item], one = !["ammo", "potion", "food", "material", "scroll", "ingredient"].includes(it.slot);
    if (one) { const r = rowOf(s, item); if (r) return r.id; }   // no second bow or robe
    return G.give(s, item, qty);
  }
  function wear(s, item) {
    const id = giveTo(s, item, 1), it = D.ITEMS[item]; if (id == null) return;
    const eq = eqOf(s); eq[it.slot] = id;
    if (it.slot === "weapon" && it.hands === 2) delete eq.shield;
  }
  function apply(s, o = {}) {
    if (!s || !s.skills) return s;
    const ori = ORIGINS[o.origin] || null, cal = CALLINGS[o.calling] || null;
    if (ori) {
      for (const k of ori.skills) if (s.skills[k]) s.skills[k].lvl += 5;
      s.gold = ori.gold;
      for (const [item, qty] of ori.items) giveTo(s, item, qty);
      if (ori.perk && typeof PERKS !== "undefined" && PERKS.BY_ID?.[ori.perk] && !(s.perks && s.perks[ori.perk])) {
        s.perks = s.perks || {}; s.perks[ori.perk] = 1; s.perkGift = (s.perkGift || 0) + 1;
      }
      s.origin = o.origin; s.hook = ori.hook;
      if (s.journal) s.journal.unshift({ t: s.created || Date.now(), text: ori.note });
    }
    if (cal) {
      for (const k of skillsOf(o.calling, o.custom)) if (s.skills[k]) s.skills[k].lvl += 5;
      s.calling = o.calling;
      if (o.calling === "custom") s.callingSkills = cleanCustom(o.custom);
      if (D.PRESETS[cal.preset]) eqOf(s) && (s.loadouts.Main.rules = JSON.parse(JSON.stringify(D.PRESETS[cal.preset].rules)));
      for (const sp of cal.spells || []) if (s.spells && !s.spells.includes(sp)) s.spells.push(sp);
      if (cal.noShield) delete eqOf(s).shield;
      for (const item of cal.wear || []) wear(s, item);
      if (cal.ammo) giveTo(s, cal.ammo[0], cal.ammo[1]);
    }
    return s;
  }
  const pcache = new Map();
  function preview(race, origin, calling, custom) {
    const key = [race, origin || "", calling || "", (custom || []).join(",")].join("|");
    if (!pcache.has(key)) {
      let s;
      try { s = apply(G.newSave("preview-" + race, "", race), { origin, calling, custom }); } catch { s = { race, id: "preview-" + race }; }
      if (pcache.size > 40) pcache.clear();
      pcache.set(key, s);
    }
    return pcache.get(key);
  }
  /* the best skills of a save, highest first */
  function summary(s, n = 6) {
    return Object.entries(s.skills || {}).filter(([, v]) => v.lvl > D.BASE_SKILL).sort((a, b) => b[1].lvl - a[1].lvl).slice(0, n).map(([k, v]) => [k, v.lvl]);
  }
  /* what an origin or calling adds, as short lines for the cards */
  function gearLines(ori, nm = (id, en) => en) { return ori.items.map(([item, qty]) => (D.ITEMS[item] ? (qty > 1 ? qty + "× " : "") + nm(item, D.ITEMS[item].name) : "")).filter(Boolean); }
  return { cardArt, ORDER, ORIGINS, CORDER, CALLINGS, CUSTOM_N, has, okCalling, apply, preview, summary, skillsOf, cleanCustom, gearLines };
})();
