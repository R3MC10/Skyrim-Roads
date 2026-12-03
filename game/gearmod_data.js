/* gearmod_data.js: the data behind the gear mod (gearmod.js reads it). [OURS]
   Owner's mod-style request (3 Dec 2026): "hundreds of armours and weapons, new enchantments, a museum".
   Everything is our own: families named after the north's holds, the new regions and the new factions, never Skyrim names.

   FAMILIES: one coherent set per hold / region / faction. Each family makes 5 armour pieces (head, chest, hands, feet,
   shield) and 4-5 weapons from the tier tables below, so every number sits in its tier's band (tests/test_gear_mod.js).
     key: [en name, pl genitive, tier 1-5, armour type, weapons, where, set bonus]
       where: { holds: [hold ids where its outlaws/guards drop it], foe: regex source (foes that carry it), town (sells
               tiers 1-2 there; shopcap.js: traders only sell basic gear), fac (faction members find it 3× more often) }
       set: [[PFX key, value, condition], ...] with 3 pieces worn (2 with the Setwright perk), { en, pl } plain words
   TIERS: weapons and armour by tier (1 = iron-ish, 2 = steel-ish, 3 = the finer metals, 4 = frostsilver-ish, 5 = top).
   Power stays at the game's existing top (frostsilver / the named uniques): no power creep. */
var GEARMOD_DATA = (() => {
  const B = (en, pl) => ({ en, pl });
  // ------------------------------------------------------------------ tier tables (index 0 = tier 1)
  /* weapon kinds: [hands, skill, damage[5], weight[5], value[5], en, pl] */
  const WK = {
    dagger:     [1, "One-Handed", [5, 6, 8, 10, 11], [2.5, 3, 4, 4.5, 5], [15, 40, 150, 450, 700], "Dagger", "Sztylet"],
    sword:      [1, "One-Handed", [7, 8, 11, 12, 13], [9, 10, 12, 13, 14], [30, 60, 240, 800, 1200], "Sword", "Miecz"],
    war_axe:    [1, "One-Handed", [8, 9, 12, 13, 14], [11, 12, 14, 15, 16], [35, 70, 260, 850, 1250], "War Axe", "Topór bojowy"],
    mace:       [1, "One-Handed", [9, 10, 12, 14, 15], [13, 14, 16, 17, 18], [40, 80, 280, 900, 1300], "Mace", "Buława"],
    greatsword: [2, "Two-Handed", [15, 17, 19, 22, 23], [16, 18, 20, 21, 22], [55, 110, 320, 1300, 1900], "Greatsword", "Miecz dwuręczny"],
    battleaxe:  [2, "Two-Handed", [16, 18, 20, 23, 24], [20, 22, 24, 25, 26], [60, 120, 340, 1400, 2000], "Battleaxe", "Topór dwuręczny"],
    warhammer:  [2, "Two-Handed", [17, 19, 21, 24, 25], [22, 24, 26, 27, 28], [65, 130, 360, 1450, 2050], "Warhammer", "Młot bojowy"],
    bow:        [2, "Archery", [7, 9, 12, 15, 17], [7, 8, 10, 12, 13], [50, 100, 300, 1200, 1800], "Bow", "Łuk"],
    spear:      [2, "Spear", [13, 16, 18, 20, 22], [14, 16, 17, 18, 19], [45, 90, 300, 1100, 1700], "Spear", "Włócznia"],
  };
  /* armour: AR[type][slot] = [armour[5], weight[5]]; value by slot (× 0.9 medium, × 0.85 light) */
  const AR = {
    heavy: { chest: [[25, 31, 35, 42, 46], [30, 32, 30, 34, 36]], head: [[15, 17, 19, 21, 22], [5, 5, 6, 7, 7]], hands: [[10, 12, 13, 15, 16], [5, 4, 4, 5, 5]],
      feet: [[10, 12, 13, 15, 16], [6, 7, 6, 7, 8]], shield: [[20, 24, 26, 29, 31], [12, 12, 11, 12, 12]] },
    medium: { chest: [[27, 30, 33, 38, 42], [18, 16, 14, 14, 15]], head: [[14, 16, 17, 19, 20], [4, 4, 4, 4, 4]], hands: [[9, 11, 12, 13, 14], [3, 3, 3, 3, 3]],
      feet: [[9, 11, 12, 13, 14], [4, 4, 4, 4, 4]], shield: [[18, 21, 23, 26, 28], [9, 9, 9, 9, 9]] },
    light: { chest: [[20, 26, 30, 35, 39], [5, 6, 6, 7, 7]], head: [[10, 12, 15, 17, 18], [2, 2, 2, 2, 2]], hands: [[6, 8, 10, 12, 13], [1.5, 1.5, 1.5, 1.5, 1.5]],
      feet: [[6, 8, 10, 12, 13], [1.5, 1.5, 1.5, 1.5, 1.5]], shield: [[15, 18, 20, 22, 24], [5, 5, 5, 5, 5]] },
  };
  const AV = { chest: [125, 275, 600, 1800, 2600], head: [55, 120, 250, 700, 1000], hands: [25, 55, 120, 450, 650], feet: [25, 55, 120, 450, 650], shield: [50, 140, 300, 800, 1200] };
  const TYPE_MUL = { heavy: 1, medium: 0.9, light: 0.85 };
  /* piece names by type: [en, pl] */
  const PIECE = {
    head: { heavy: ["Helm", "Hełm"], medium: ["Coif", "Czepiec"], light: ["Hood", "Kaptur"] },
    chest: { heavy: ["Cuirass", "Kirys"], medium: ["Hauberk", "Kolczuga"], light: ["Jerkin", "Kaftan"] },
    hands: { heavy: ["Gauntlets", "Rękawice"], medium: ["Gloves", "Rękawice"], light: ["Bracers", "Karwasze"] },
    feet: { heavy: ["Boots", "Buty"], medium: ["Boots", "Buty"], light: ["Shoes", "Trzewiki"] },
    shield: { heavy: ["Shield", "Tarcza"], medium: ["Shield", "Tarcza"], light: ["Buckler", "Puklerz"] },
  };
  /* the level a tier starts dropping at, and the levels where it's the best you'll find */
  const TIER_LVL = [1, 8, 16, 26, 36];
  /* look on the paper doll (gearlook.js sets) and icon colours (iconart.js: body, light, shade) */
  const LOOK = {
    roadreaver: ["hide", ["#7d6248", "#a8896a", "#4e3a28"]], wheatguard: ["iron", ["#9a8a5a", "#cdb98a", "#5e5232"]], fenwalker: ["leather", ["#5e6a48", "#8c9870", "#38402a"]],
    gravewood: ["chain", ["#6a6e60", "#9a9e8c", "#40443a"]], harbourwatch: ["chain", ["#5a7a8e", "#8eb0c4", "#344a58"]], stonehold: ["steel", ["#7c8288", "#b0b6bc", "#4a5056"]],
    amberleaf: ["leather", ["#b07a2c", "#e0aa5a", "#6e4a18"]], copperclad: ["steel", ["#b0683a", "#e09a6a", "#6e3e20"]], saltwake: ["chain", ["#7a8e94", "#b4c6ca", "#46585c"]],
    rimeweave: ["leather", ["#8aa6c4", "#c4d8ec", "#506a86"]], lanternward: ["leather", ["#c49a3a", "#f0d08a", "#7a5a1a"]], hearthsworn: ["chain", ["#a0523a", "#d08a6a", "#62301e"]],
    monsterhide: ["fur", ["#6e5a44", "#a08a70", "#42342a"]], barrowborn: ["nord", ["#6e7f86", "#9fb0b6", "#46545a"]], gloamshell: ["chitin", ["#5e6a3a", "#909e62", "#383f22"]],
    vaultglow: ["dwarven", ["#b07a3c", "#e0b070", "#76501f"]], cinderborn: ["chain", ["#5a4a44", "#8e7a70", "#342a26"]], tuskbone: ["dragonscale", ["#d8ccb0", "#f4ecd8", "#9a8e74"]],
    valleyborn: ["scaled", ["#6a8a4a", "#a0c07a", "#405a2a"]], gatewarden: ["steelplate", ["#8a8ea8", "#c0c4dc", "#565a72"]], nightcourt: ["nightingale", ["#3a2a3e", "#6a5272", "#1e1622"]],
    ashvigil: ["scaled", ["#8a7a6a", "#c0b0a0", "#56483c"]], hollowbound: ["ebony", ["#3a3440", "#7a6e8a", "#1d1a21"]], starwrought: ["glass", ["#9ab4e0", "#dce8ff", "#5a6e9a"]],
  };
  const P = (k, v, c = {}) => [k, v, c];
  // ------------------------------------------------------------------ the 24 families
  const FAMILIES = {
    // tier 1: the first roads
    roadreaver: ["Roadreaver", "Drogowych Łupieżców", 1, "light", ["dagger", "sword", "war_axe", "bow"],
      { holds: [], foe: "bandit|outlaw|highwaym|brigand|marauder|thug" }, [P("gold", 0.08)], B("Foes and chests give 8% more gold.", "Wrogowie i skrzynie dają 8% więcej złota.")],
    wheatguard: ["Wheatguard", "Straży Łanów", 1, "heavy", ["sword", "mace", "spear", "greatsword"],
      { holds: ["Whiterun"], foe: "guard|militia", town: "Whiterun" }, [P("block", 0.05)], B("Blocking takes another 5% off a blow.", "Blok zdejmuje z ciosu kolejne 5%.")],
    fenwalker: ["Fenwalker", "Wędrowców Moczarów", 1, "light", ["dagger", "spear", "bow", "war_axe"],
      { holds: ["Hjaalmarch"], town: "Morthal" }, [P("in", -0.08, { venom: 1 })], B("Poisonous foes hurt you 8% less.", "Jadowici wrogowie ranią cię o 8% mniej.")],
    gravewood: ["Gravewood", "Grobowego Lasu", 1, "medium", ["war_axe", "bow", "battleaxe", "dagger"],
      { holds: ["Falkreath"], town: "Falkreath" }, [P("out", 0.06, { tag: ["beast"] })], B("You hit beasts 6% harder.", "Bijesz zwierzęta o 6% mocniej.")],
    // tier 2: the holds' own smiths
    harbourwatch: ["Harbourwatch", "Straży Portowej", 2, "medium", ["sword", "spear", "bow", "mace"],
      { holds: ["Haafingar"], town: "Solitude" }, [P("dodge", 0.03)], B("3% chance to dodge a blow completely.", "3% szansy, że całkiem unikniesz ciosu.")],
    stonehold: ["Stonehold", "Kamiennych Twierdz", 2, "heavy", ["war_axe", "battleaxe", "warhammer", "sword"],
      { holds: ["Eastmarch"], town: "Windhelm", fac: "league" }, [P("in", -0.04)], B("You take 4% less damage.", "Otrzymujesz o 4% mniej obrażeń.")],
    amberleaf: ["Amberleaf", "Bursztynowego Liścia", 2, "light", ["dagger", "sword", "bow", "war_axe"],
      { holds: ["The Rift"], town: "Riften", fac: "thieves" }, [P("crit", 0.04)], B("4% more critical hits.", "4% więcej trafień krytycznych.")],
    copperclad: ["Copperclad", "Miedzianych Zbroi", 2, "heavy", ["mace", "warhammer", "sword", "greatsword"],
      { holds: ["The Reach"], foe: "forsworn", town: "Markarth" }, [P("armorpct", 0.05)], B("Your armour rating is 5% higher.", "Twój pancerz jest o 5% mocniejszy.")],
    saltwake: ["Saltwake", "Słonego Szlaku", 2, "medium", ["war_axe", "spear", "battleaxe", "dagger"],
      { holds: ["The Pale"], town: "Dawnstar", fac: "brotherhood" }, [P("in", -0.1, { foeEl: "frost" })], B("Frost hurts you 10% less.", "Mróz rani cię o 10% mniej.")],
    rimeweave: ["Rimeweave", "Szronowego Splotu", 2, "light", ["dagger", "sword", "bow", "mace"],
      { holds: ["Winterhold"], town: "Winterhold", fac: "college" }, [P("regenmp", 0.15)], B("Magicka comes back 15% faster.", "Magia wraca o 15% szybciej.")],
    // tier 3: the orders and the deep places
    lanternward: ["Lanternward", "Strażników Latarni", 3, "light", ["sword", "dagger", "bow", "spear"],
      { holds: ["Haafingar", "Hjaalmarch"], fac: "lantern" }, [P("out", 0.06, { dark: 1 })], B("In the dark you hit 6% harder.", "W ciemności bijesz o 6% mocniej.")],
    hearthsworn: ["Hearthsworn", "Zaprzysiężonych Ognisku", 3, "medium", ["sword", "mace", "spear", "greatsword"],
      { holds: ["Whiterun", "Falkreath"], fac: "hearth" }, [P("regenhp", 0.02)], B("You heal a little every turn in a fight.", "W walce co turę odzyskujesz trochę zdrowia.")],
    monsterhide: ["Monsterhide", "Łowców z Loży", 3, "light", ["bow", "spear", "war_axe", "battleaxe"],
      { holds: ["Eastmarch", "The Pale"], foe: "troll|giant|sabre|bear", fac: "lodge" }, [P("out", 0.08, { big: 1 })], B("You hit giants, trolls and dragons 8% harder.", "Bijesz olbrzymy, trolle i smoki o 8% mocniej.")],
    barrowborn: ["Barrowborn", "Kurhanowych Wojów", 3, "heavy", ["sword", "war_axe", "greatsword", "battleaxe"],
      { holds: [], foe: "draugr|skeleton|haugbui|barrow|wight" }, [P("in", -0.08, { tag: ["undead"] })], B("The undead hurt you 8% less.", "Nieumarli ranią cię o 8% mniej.")],
    gloamshell: ["Gloamshell", "Mrocznej Skorupy", 3, "light", ["dagger", "sword", "bow", "war_axe"],
      { holds: ["Deepvault"], foe: "falmer|gloam|chaurus" }, [P("crit", 0.03), P("hide", 3)], B("3% more critical hits, and you're 3% harder to spot.", "3% więcej trafień krytycznych i 3% trudniej cię dostrzec.")],
    vaultglow: ["Vaultglow", "Blasku Krypt", 3, "heavy", ["mace", "warhammer", "sword", "war_axe"],
      { holds: ["Deepvault"], foe: "dwarven|dwemer|centurion|sphere|automaton|construct" }, [P("in", -0.1, { foeEl: "shock" })], B("Shock hurts you 10% less.", "Prąd rani cię o 10% mniej.")],
    cinderborn: ["Cinderborn", "Zrodzonych w Popiele", 3, "medium", ["sword", "war_axe", "spear", "battleaxe"],
      { holds: ["Solstheim", "Ashfold"], foe: "reaver|cultist|ash spawn|ash wraith" }, [P("in", -0.1, { foeEl: "fire" })], B("Fire hurts you 10% less.", "Ogień rani cię o 10% mniej.")],
    // tier 4: the far places and the great orders
    tuskbone: ["Tuskbone", "Kościanych Kłów", 4, "light", ["spear", "war_axe", "bow", "dagger"],
      { holds: ["Far-North"], foe: "riekling|horker|ice wraith|rime wol" }, [P("in", -0.08, { foeEl: "frost" }), P("regensp", 0.1)], B("Frost hurts you 8% less and stamina comes back 10% faster.", "Mróz rani cię o 8% mniej, a kondycja wraca o 10% szybciej.")],
    valleyborn: ["Valleyborn", "Ludu z Doliny", 4, "medium", ["greatsword", "sword", "bow", "spear"],
      { holds: ["Vaalheim"] }, [P("regenhp", 0.02), P("travel", 0.04)], B("You heal a little every turn in a fight and travel 4% faster.", "W walce co turę odzyskujesz trochę zdrowia i podróżujesz o 4% szybciej.")],
    gatewarden: ["Gatewarden", "Strażników Wyrw", 4, "heavy", ["sword", "warhammer", "war_axe", "greatsword"],
      { holds: [], foe: "dremora|herald|abyss|atronach|gate", fac: "wardens" }, [P("in", -0.06, { tag: ["daedra", "hollow"] })], B("Abyssal and Hollow foes hurt you 6% less.", "Otchłanni wrogowie i stwory Pustki ranią cię o 6% mniej.")],
    nightcourt: ["Nightcourt", "Nocnego Dworu", 4, "light", ["dagger", "sword", "bow", "mace"],
      { holds: [], foe: "vampire|nightkin|thrall" }, [P("crit", 0.05)], B("5% more critical hits.", "5% więcej trafień krytycznych.")],
    ashvigil: ["Ashvigil", "Popielnej Straży", 4, "medium", ["sword", "spear", "battleaxe", "war_axe"],
      { holds: [], foe: "cult|priest", fac: "vigil" }, [P("in", -0.08, { tag: ["dragon"] })], B("Dragons hurt you 8% less.", "Smoki ranią cię o 8% mniej.")],
    // tier 5: from the Hollow and the very top
    hollowbound: ["Hollowbound", "Spętanych Pustką", 5, "heavy", ["greatsword", "sword", "warhammer", "war_axe", "mace"],
      { holds: [], foe: "hollow|hush|erased|faded|blank" }, [P("out", 0.08, { tag: ["hollow"] })], B("You hit creatures of the Hollow 8% harder.", "Bijesz stwory Pustki o 8% mocniej.")],
    starwrought: ["Starwrought", "Kutych w Gwiazdach", 5, "light", ["dagger", "sword", "bow", "spear"],
      { holds: [] }, [P("tbinit", 2), P("dodge", 0.03)], B("You act sooner in turn-by-turn fights and dodge 3% of blows.", "W walce turowej działasz wcześniej i unikasz 3% ciosów.")],
  };
  /* the forge: which families you can make, and from what (tier 4-5 are found only) */
  const CRAFT = {
    1: { heavy: "mat_iron", medium: "mat_iron", light: "mat_leather", perk: null, group: "north1" },
    2: { heavy: "mat_steel", medium: "mat_steel", light: "mat_leather", extra: "mat_iron", perk: "steel_smithing", group: "north2" },
    3: { heavy: "mat_moonstone", medium: "mat_moonstone", light: "mat_moonstone", extra: "mat_steel", perk: "elven_smithing", group: "north3" },
  };
  const CRAFT_OVER = { vaultglow: { main: "mat_dwarven", perk: "dwarven_smithing" }, gloamshell: { main: "mat_moonstone", perk: "elven_smithing" } };
  const GROUPS = [["north1", B("North: road gear", "Północ: sprzęt na drogę")], ["north2", B("North: hold smiths", "Północ: kowale twierdz")], ["north3", B("North: orders & deeps", "Północ: zakony i głębie")]];
  /* the ingot that improves each family at the grindstone */
  const INGOT = (tier, type) => (tier <= 1 ? (type === "light" ? "mat_leather" : "mat_iron") : tier === 2 ? (type === "light" ? "mat_leather" : "mat_steel") : "mat_moonstone");

  // ------------------------------------------------------------------ named uniques (each with a real enchantment from gearmod_ench.js)
  /* [id, base stats, name, story, enchant: weapon {eff, mag, cap} | worn [[eff, mag], ...], src]
     src: { lvl, foe? (regex), boss? (bosses only), craft?: { mats, skill, perk } , reward? (museum) } */
  const W = (kind, tier, x = {}) => { const k = WK[kind]; return { slot: "weapon", hands: k[0], skill: k[1], damage: k[2][tier - 1], weight: k[3][tier - 1], value: Math.round(k[4][tier - 1] * 1.6), ...x }; };
  const A = (slot, type, tier) => ({ slot, type, armor: AR[type][slot][0][tier - 1], weight: AR[type][slot][1][tier - 1], value: Math.round(AV[slot][tier - 1] * TYPE_MUL[type] * 1.6) });
  const J = (slot, value) => ({ slot, weight: slot === "ring" ? 0.25 : 0.5, value });
  const UNIQUES = [
    ["mgu_harrowsong_sword", W("sword", 4), B("Harrowsong", "Pieśń Brony"),
      B("A ploughman's sword from the Kornhald wars. Every swing follows the last like furrows in a field.", "Miecz oracza z wojen o Kornhald. Każdy zamach idzie za poprzednim jak bruzdy na polu."),
      { eff: "mg_momentum", mag: 12, cap: 1600 }, { lvl: 26, boss: true }],
    ["mgu_kettlebreaker_warhammer", W("warhammer", 4), B("Kettlebreaker", "Łamacz Kotłów"),
      B("A smith's hammer that once broke a siege by breaking the gate. The gate was iron. The hammer still isn't bent.", "Młot kowala, który kiedyś przerwał oblężenie, rozbijając bramę. Brama była z żelaza. Młot wciąż nie jest wygięty."),
      { eff: "mg_rend", mag: 30, cap: 1500 }, { lvl: 26, foe: "giant|troll|ogre" }],
    ["mgu_widows_wake_bow", W("bow", 4), B("Widow's Wake", "Czuwanie Wdowy"),
      B("Strung by a widow who kept watch on the cliffs every night. Its arrows find their mark better when the stars are out.", "Naciągnięty przez wdowę, która co noc czuwała na klifach. Jego strzały lepiej trafiają, gdy świecą gwiazdy."),
      { eff: "mg_starfall", mag: 14, cap: 1600 }, { lvl: 26, foe: "vampire|nightkin" }],
    ["mgu_tollkeeper_war_axe", W("war_axe", 3), B("The Tollkeeper", "Poborca Myta"),
      B("Taken off a bridge-troll who charged a coin a crossing. It still asks for its share.", "Odebrany trollowi z mostu, który brał monetę za przejście. Wciąż upomina się o swoją dolę."),
      { eff: "mg_plunder", mag: 30, cap: 1400 }, { lvl: 16, craft: { mats: [["mat_steel", 3], ["mat_gold", 1], ["mat_strips", 1]], skill: 50, perk: "mg_kinforge" } }],
    ["mgu_saltfang_dagger", W("dagger", 4), B("Saltfang", "Solny Kieł"),
      B("Carved from a sea-wolf's tooth by the Rimefolk. It's always cold, even in a fire.", "Wyrzeźbiony z kła morskiego wilka przez Szronian. Zawsze jest zimny, nawet w ogniu."),
      { eff: "mg_rime", mag: 14, cap: 1500 }, { lvl: 26, foe: "riekling|horker|ice wraith" }],
    ["mgu_emberwife_greatsword", W("greatsword", 5), B("Emberwife", "Żona Żaru"),
      B("Forged for a bride who wanted no ring. She wanted a sword that kept the house warm. It does.", "Wykuty dla panny młodej, która nie chciała pierścienia. Chciała miecza, który ogrzeje dom. Ogrzewa."),
      { eff: "mg_ember", mag: 18, cap: 1800 }, { lvl: 36, boss: true }],
    ["mgu_last_word_spear", W("spear", 4), B("The Last Word", "Ostatnie Słowo"),
      B("A herald's spear. It always speaks first, and it always settles the argument.", "Włócznia herolda. Zawsze odzywa się pierwsza i zawsze kończy kłótnię."),
      { eff: "mg_firstblood", mag: 16, cap: 1500 }, { lvl: 26, foe: "bandit|outlaw|marauder|reaver" }],
    ["mgu_hollowthorn_sword", W("sword", 5), B("Hollowthorn", "Cierń Pustki"),
      B("Grown, not forged, from a thorn that pierced the Hollow and came back. Things from the other side fear it.", "Wyhodowany, nie wykuty, z ciernia, który przebił Pustkę i wrócił. Rzeczy z tamtej strony się go boją."),
      { eff: "mg_hollowbane", mag: 26, cap: 1800 }, { lvl: 36, foe: "hollow|hush|erased|blank" }],
    ["mgu_shepherds_coat", A("chest", "medium", 4), B("The Shepherd's Coat", "Płaszcz Pasterza"),
      B("A shepherd wore it through three wolf winters and never lost a lamb. It's patched in forty places and holds in all of them.", "Pasterz nosił go przez trzy wilcze zimy i nie stracił ani jednego jagnięcia. Łatany w czterdziestu miejscach, trzyma się we wszystkich."),
      [["mg_bulwark", 16], ["mg_secondwind", 14]], { lvl: 26, boss: true }],
    ["mgu_kingless_crown", A("head", "heavy", 5), B("The Kingless Crown", "Korona bez Króla"),
      B("Nobody has worn it and been king since. Plenty have worn it and lived.", "Odtąd nikt, kto ją nosił, nie był królem. Wielu ją nosiło i przeżyło."),
      [["mg_mirror", 8], ["mg_berserk", 12]], { lvl: 36, boss: true }],
    ["mgu_bridgekeeper_shield", A("shield", "heavy", 4), B("Bridgekeeper's Wall", "Mur Mostowego"),
      B("The old bridgekeeper held his bridge alone for a night with this. In the morning there was no bridge, but he was still there.", "Stary mostowy bronił z nią swojego mostu sam przez całą noc. Rano mostu nie było, ale on wciąż stał."),
      [["mg_ironhide", 10], ["mg_counter", 12]], { lvl: 26, foe: "guard|soldier|legion|warden" }],
    ["mgu_quietfoot_shoes", A("feet", "light", 4), B("Quietfoot Shoes", "Ciche Trzewiki"),
      B("A cat burglar's shoes, soled with owl down. The stairs never told on her.", "Trzewiki włamywaczki, podbite sowim puchem. Schody nigdy na nią nie doniosły."),
      [["mg_shadowstep", 10], ["mg_wayfarer", 8]], { lvl: 26, craft: { mats: [["mat_leather", 3], ["gem_amethyst", 1], ["mat_strips", 2]], skill: 60, perk: "mg_setwright" } }],
    ["mgu_tinkers_bracers", A("hands", "light", 3), B("The Tinker's Lucky Bracers", "Szczęśliwe Karwasze Druciarza"),
      B("A travelling tinker swore they made his hands quicker. He was a terrible tinker. He was very hard to hit.", "Wędrowny druciarz przysięgał, że przyspieszają mu ręce. Był fatalnym druciarzem. Bardzo trudno było go trafić."),
      [["mg_twinstrike", 6]], { lvl: 16, craft: { mats: [["mat_leather", 2], ["mat_silver", 1], ["mat_strips", 1]], skill: 40, perk: "mg_kinforge" } }],
    ["mgu_wolfwinter_coif", A("head", "medium", 4), B("Wolfwinter Coif", "Czepiec Wilczej Zimy"),
      B("Lined with the fur of the last wolf of a very long winter. It still hears the pack, and so do you.", "Podszyty futrem ostatniego wilka bardzo długiej zimy. Wciąż słyszy watahę, a ty razem z nim."),
      [["mg_beastward", 16], ["mg_nighteye", 10]], { lvl: 26, foe: "wolf|werewolf|sabre" }],
    ["mgu_oathring", J("ring", 1600), B("Oath-Ring of the Holds", "Pierścień Przysięgi Twierdz"),
      B("Nine hold-lords swore peace on it, one after another. The peace didn't last. The ring did, and it remembers every oath.", "Dziewięciu władców twierdz przysięgło na niego pokój, jeden po drugim. Pokój nie przetrwał. Pierścień tak i pamięta każdą przysięgę."),
      [["mg_lastbreath", 40], ["mg_soulreap", 8]], { lvl: 26, boss: true }],
    ["mgu_curators_lantern", J("amulet", 2400), B("The Curator's Lantern", "Latarnia Kustosza"),
      B("Given to whoever fills every wing of the Hall of Finds. Its light shows the way to the next thing worth keeping.", "Dostaje ją ten, kto zapełni każde skrzydło Sali Znalezisk. Jej światło wskazuje drogę do następnej rzeczy wartej zachowania."),
      [["mg_wayfarer", 10], ["mg_spellthrift", 12]], { lvl: 1, reward: true }],
  ];

  // ------------------------------------------------------------------ the museum (museum.js): six wings, slots, rewards
  /* wing: [id, en, pl, slots (item ids; ones that don't exist in this build are left out), reward { gold, title, perk }] */
  const WINGS = [
    ["blades", B("Weapons of Renown", "Bronie Sławy"),
      ["mgu_harrowsong_sword", "mgu_kettlebreaker_warhammer", "mgu_widows_wake_bow", "mgu_tollkeeper_war_axe", "mgu_saltfang_dagger", "mgu_emberwife_greatsword", "mgu_last_word_spear", "mgu_hollowthorn_sword",
        "ncu_ferrymans_oar", "ncu_candlewick_dagger", "ncu_hollowpiercer", "ncu_salt_eater"],
      { gold: 1000, title: B("Keeper of Blades", "Strażnik Ostrzy"), perk: 1 }],
    ["armour", B("Armour of Renown", "Zbroje Sławy"),
      ["mgu_shepherds_coat", "mgu_kingless_crown", "mgu_bridgekeeper_shield", "mgu_quietfoot_shoes", "mgu_tinkers_bracers", "mgu_wolfwinter_coif",
        "ncu_wolf_mothers_hood", "ncu_sunken_crown_helm", "ncu_mournful_mail", "ncu_lantern_shield", "ncu_bonfire_boots", "ncu_ledger_gloves"],
      { gold: 1000, title: B("Keeper of Armour", "Strażnik Zbroi"), perk: 1 }],
    ["jewels", B("Jewels & Keepsakes", "Klejnoty i pamiątki"),
      ["mgu_oathring", "ncu_quiet_bell", "ncu_iron_wedding_ring", "ncu_rime_heart", "ncu_white_page", "ncu_stone_mothers_belt", "ncu_last_letter", "ncu_huntmasters_horn", "u_lucky_fox_ring"],
      { gold: 600, title: B("Jewel-Warden", "Strażnik Klejnotów"), perk: 0 }],
    ["hunt", B("Trophies of the Hunt", "Trofea łowów"),
      ["lh_mudking_shield", "lh_whiteghost_boots", "lh_briar_bow", "lh_vyrthax_dagger", "lh_grimfang_gauntlets", "lh_whitefang_armor", "lh_ashtusk_warhammer", "lh_palelady_circlet", "lh_grimscale_sword", "lh_hircine_helmet"],
      { gold: 800, title: B("Trophy-Keeper", "Strażnik Trofeów"), perk: 1 }],
    ["abyss", B("Relics of the Abyss", "Relikwie Otchłani"),
      ["ncr_masq_mask", "ncr_larder_hook", "ncr_count_abacus", "ncr_kiln_crown", "ncr_kiln_blade", "ncr_still_staff", "ncr_unwr_cowl", "ncr_count_spectacles", "ncr_still_robe"],
      { gold: 800, title: B("Relic-Warden", "Strażnik Relikwii"), perk: 0 }],
    ["regalia", B("Regalia of the Holds", "Insygnia Twierdz"),
      ["ncs_warden_coat", "ncs_glow_cuirass", "ncs_wool_tunic", "ncs_rime_plate", "ncs_ash_coat", "ncs_glow_ring", "ncs_ash_ring", "ncs_wool_scarf"],
      { gold: 600, title: B("Regalia-Keeper", "Strażnik Insygniów"), perk: 0 }],
  ];
  const ALL_DONE = { gold: 1500, title: B("Curator of the North", "Kustosz Północy"), perk: 1, item: "mgu_curators_lantern" };

  return { WK, AR, AV, TYPE_MUL, PIECE, TIER_LVL, LOOK, FAMILIES, CRAFT, CRAFT_OVER, GROUPS, INGOT, UNIQUES, WINGS, ALL_DONE };
})();
if (typeof module !== "undefined") module.exports = GEARMOD_DATA;
