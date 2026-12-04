/* dyndun.js: the dungeons mod, part 1: dungeons that change between visits. [OURS design, after "dynamic dungeon" mods]
   Builds on dungeons.js (rooms, foes, traps, chests, puzzles), dunevents.js (Unknown rooms), deepdelve.js (difficulty
   tiers and their gold/trap/heal multipliers), explore.js (the pillar ring mini-game), coop.js / partyplay.js (party runs).
   1. Each visit to an ordinary dungeon rolls a fresh map from room templates: rows of 2-4 rooms, branches, a dead end or
      two (solo: you double back to the fork), secret doors you may notice after a room (a vault, a lever or rune puzzle
      played with the pillar ring game, or a hidden shrine), a gate that opens a shortcut back to the entrance (leave and
      come back within two days and you can start from there), and hazards on some passages, shown on the room card
      before you pick it (fair warning: in the dark you only get a vaguer warning).
   2. Who lives there changes: the dungeon's usual crowd, or bandits, beasts, the risen dead, a necromancer's cult,
      vampires or Forsworn move in, weighted by the region, your level, night, the season and the hold's crisis.
   3. A twist on most visits: flooded, collapsed, cursed (a hidden shrine lifts it) or pitch dark (needs light: a torch,
      Candlelight/Magelight, or eyes made for the dark). The master gets a variant too (scarred, frenzied, ancient...).
   4. Cleared dungeons fill up again on the usual timer (dungeons.js), always with a different crowd or twist.
   5. Story dungeons stay hand-made: places with claw doors or dragon priests, the main story's barrows, any dungeon an
      active quest sends you to, faction and campaign bosses, deep levels, realm runs and gates.
   Perks (perkfx.js): Trap Sense (hazards and twist traps hurt less, secret doors noticed more), Delver's Luck (more gold
   in changing dungeons, secret rooms are vaults more often), Lamplighter (you never need a torch).
   Party runs: the leader rolls the visit once (coop.js puts it on the run as run.dyn) and everyone walks the same map;
   every roll that must match is seeded by the run. Choices in rooms are party votes as usual (partyvote.js).
   Pure logic up top (node-testable); bannerHTML / cardTag for the screens. Every line comes in English and Polish (W). */
const DYNDUN = (() => {
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch { return false; } };
  const PAIRS = [];   // every EN/PL pair shown (tests check none is missing)
  const W = (en, pl) => { if (PAIRS.length < 600 && !PAIRS.some((p) => p[0] === en)) PAIRS.push([en, pl]); return PL() ? FIN(pl) : en; };
  const FIN = (s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } };   // [qatext4] woman-hero forms ({g:…|…}, -łeś → -łaś)
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const DAY = 24 * 3600 / ((typeof G !== "undefined" && G.GAME_SPEED) || 12);   // one in-game day in real seconds
  const KEEP_DAYS = 2;   // a half-walked visit (and its shortcut) waits this long
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pfx = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
  function rng(seed) { let a = hash(String(seed)) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickR = (R, a) => a[Math.floor(R() * a.length) % a.length];
  const wpick = (R, list) => { const tot = list.reduce((a, [, w]) => a + Math.max(0, w), 0); let r = R() * tot; for (const [k, w] of list) if ((r -= Math.max(0, w)) < 0) return k; return list[list.length - 1][0]; };
  /* a roll that is the same on every phone of a party run (solo: still deterministic per visit) */
  const roll = (d, tag) => (hash(`${d.dyn?.seed || ""}|${d.run || ""}|${tag}`) % 100000) / 100000;

  // ---------------------------------------------------------------- who lives there
  // foes: [ENEMY key, weight]; elite: keys; boss: by tier 1..3 (dungeons.js picks T.boss[tier - 1])
  const OCC = {
    native: { name: () => W("The usual crowd", "Ci co zwykle") },
    bandits: { name: () => W("Bandits", "Bandyci"), line: () => W("Bandits have moved in: cookfires, bedrolls, a lookout's whistle.", "Wprowadzili się bandyci: ogniska, posłania, gwizd czujki."),
      foes: [["bandit", 5], ["thug", 1], ["wolf", 1]], elite: ["thug"], boss: ["thug", "chief", "chief"] },
    beasts: { name: () => W("Beasts", "Bestie"), line: () => W("Beasts have taken it over: gnawed bones and a smell of wet fur.", "Zajęły to miejsce bestie: obgryzione kości i zapach mokrej sierści."),
      foes: [["wolf", 3], ["wolves", 2], ["skeever", 2], ["spider", 2], ["bear", 1], ["sabre", 1]], elite: ["giantSpider", "troll"], boss: ["bear", "troll", "giantSpider"] },
    undead: { name: () => W("The risen dead", "Powstali umarli"), line: () => W("The dead have risen here. Cold air, and scratching behind the walls.", "Umarli tu powstali. Zimne powietrze i drapanie za ścianami."),
      foes: [["restless", 4], ["draugr", 3], ["skeleton", 3]], elite: ["wight"], boss: ["wight", "scourge", "deathlord"] },
    cult: { name: () => W("A necromancer's cult", "Kult nekromantów"), line: () => W("A necromancer's cult works down here. Candles, chalk circles, fresh graves.", "Na dole działa kult nekromantów. Świece, kręgi z kredy, świeże groby."),
      foes: [["necro", 3], ["skeleton", 3], ["restless", 1]], elite: ["necro"], boss: ["necro", "necroMaster", "necroMaster"] },
    vampires: { name: () => W("Vampires", "Wampiry"), line: () => W("Vampires nest here now. Drained animals, and no light anywhere.", "Gnieżdżą się tu teraz wampiry. Wyssane zwierzęta i ani jednego światła."),
      foes: [["thrall", 4], ["skeever", 1], ["vampire", 1]], elite: ["vampire"], boss: ["vampire", "elder", "master"] },
    forsworn: { name: () => W("Forsworn", "Wyklęci"), line: () => W("Forsworn hold it now: briar charms on the walls, a hagraven's feathers.", "Teraz trzymają to Wyklęci: ciernie na ścianach, pióra kruczej wiedźmy."),
      foes: [["forsworn", 5], ["wolf", 1]], elite: ["briarheart"], boss: ["briarheart", "hagraven", "hagraven"] },
  };
  // which crowds fit each kind of dungeon (the native one always does)
  const FITS = {
    cave: ["bandits", "beasts", "vampires", "cult", "forsworn"], mine: ["bandits", "beasts", "undead", "vampires"],
    barrow: ["bandits", "cult", "vampires"], temple: ["undead", "vampires", "bandits"], dwemer: ["bandits", "beasts"],
    forsworn: ["bandits", "beasts", "undead"], vampire: ["beasts", "cult", "bandits"], fort: ["forsworn", "undead", "cult", "vampires"],
    banditcamp: ["forsworn", "beasts", "undead"],
  };
  const DYN_THEMES = new Set(Object.keys(FITS));
  const REGION = {   // hold → crowd weight multipliers
    "The Reach": { forsworn: 3 }, "The Pale": { undead: 1.5, vampires: 1.3 }, Winterhold: { undead: 1.5, vampires: 1.3 },
    Hjaalmarch: { undead: 1.6, cult: 1.6 }, Falkreath: { undead: 1.4, beasts: 1.3 }, "The Rift": { bandits: 1.4, beasts: 1.2 },
    Eastmarch: { vampires: 1.2, bandits: 1.2 }, Whiterun: { bandits: 1.3, beasts: 1.3 }, Haafingar: { bandits: 1.3, cult: 1.2 },
  };

  // ---------------------------------------------------------------- twists
  const TW = {
    flooded: { name: () => W("Flooded", "Zalane"), icon: "≈",
      line: () => W("Water has risen into the halls. Wading is slow and slippery: dashing and running away are harder, traps catch you more easily, but the water washed a lost chest into reach.", "Woda wdarła się do korytarzy. Brodzi się powoli i ślisko: trudniej przebiec i uciec, pułapki łatwiej cię łapią, ale woda przyniosła w zasięg zgubioną skrzynię."),
      short: () => W("Dashing and running harder, traps +15%", "Trudniej przebiec i uciec, pułapki +15%"),
      fits: ["cave", "mine", "barrow", "dwemer", "vampire", "forsworn"], trap: [1.15, 1.1], odds: -0.1, gold: 1,
      traps: () => [W("a sluice gate that bursts open", "śluzę, która nagle puszcza"), W("a sunken pressure plate under black water", "zatopioną płytę naciskową pod czarną wodą")] },
    collapsed: { name: () => W("Collapsed", "Zawalone"), icon: "▲",
      line: () => W("Part of the place has caved in. Fewer ways through, falling rock in the traps, but the collapse broke open an old stash.", "Część miejsca się zawaliła. Mniej przejść, w pułapkach lecą kamienie, ale zawał odsłonił starą skrytkę."),
      short: () => W("Fewer ways, more dead ends, traps +25%, an extra chest", "Mniej przejść, więcej ślepych zaułków, pułapki +25%, dodatkowa skrzynia"),
      fits: ["cave", "mine", "fort", "banditcamp", "barrow", "dwemer", "temple"], trap: [1.25, 1.25], gold: 1,
      traps: () => [W("a cracked ceiling ready to come down", "pęknięte sklepienie gotowe runąć"), W("a slope of loose scree over a drop", "zbocze luźnego żwiru nad przepaścią")] },
    cursed: { name: () => W("Cursed", "Przeklęte"), icon: "\uE12E",
      line: () => W("A curse hangs over the place. Foes are tougher and healing works worse until you find the hidden shrine that lifts it. Cursed gold is still gold, and there's more of it.", "Nad tym miejscem wisi klątwa. Wrogowie są twardsi, a leczenie działa słabiej, dopóki nie znajdziesz ukrytej kapliczki, która ją zdejmuje. Przeklęte złoto to wciąż złoto, i jest go więcej."),
      short: () => W("Foes +12% health, healing −25% until the shrine, gold +10%", "Wrogowie +12% zdrowia, leczenie −25% (aż znajdziesz kapliczkę), złoto +10%"),
      fits: ["barrow", "temple", "vampire", "fort", "cave", "banditcamp"], trap: [1.1, 1], foeHp: 1.12, heal: 0.75, gold: 1.1,
      traps: () => [W("a rune that wakes when you cross it", "runę, która budzi się, gdy ją przekroczysz")] },
    dark: { name: () => W("Pitch dark", "Ciemno choć oko wykol"), icon: "◑",
      line: () => W("Not a single torch burns down here. Without a light, traps hurt more and foes can catch you first. Fewer people dare to come, so more is left to find.", "Nie płonie tu ani jedna pochodnia. Bez światła pułapki ranią mocniej, a wrogowie mogą zaskoczyć cię pierwsi. Mało kto tu zagląda, więc więcej zostało do znalezienia."),
      short: () => W("Needs light: without it traps +40% and foes may strike first; gold +5%", "Potrzeba światła: bez niego pułapki +40%, a wrogowie mogą uderzyć pierwsi; złoto +5%"),
      fits: ["cave", "mine", "barrow", "dwemer", "temple", "vampire", "forsworn", "fort"], trap: [1, 1.4], gold: 1.05,
      traps: () => [W("a pit you can barely see", "dół, którego prawie nie widać")] },
  };
  const TWISTS = Object.keys(TW);

  // ---------------------------------------------------------------- the master's variant
  const AFF = {
    scarred: { name: () => W("Scarred", "Pokryty bliznami"), hp: 1.12, dmg: 1, gold: 1.2, line: () => W("This one is covered in old scars and won't go down easily.", "Ten jest pokryty starymi bliznami i nie padnie łatwo.") },
    frenzied: { name: () => W("Frenzied", "W szale"), hp: 0.95, dmg: 1.12, gold: 1.2, line: () => W("Its eyes are wild. It hits harder than it should, but it's careless.", "Ma dzikie oczy. Bije mocniej, niż powinien, ale jest nieostrożny.") },
    ancient: { name: () => W("Ancient", "Prastary"), hp: 1.08, dmg: 1.05, gold: 1.5, line: () => W("Old beyond counting, and so is the treasure it guards.", "Stary ponad wszelką miarę, tak jak skarb, którego strzeże.") },
    armoured: { name: () => W("Armoured", "Opancerzony"), hp: 1.1, dmg: 1, gold: 1.3, line: () => W("It wears armour patched from the last people who came in here.", "Nosi pancerz połatany z resztek tych, którzy przyszli tu ostatni.") },
    usurper: { name: () => W("Usurper", "Uzurpator"), hp: 1.08, dmg: 1.06, gold: 1.25, line: () => W("It took this place from the last master. It means to keep it.", "Odebrał to miejsce poprzedniemu panu. Zamierza go zatrzymać.") },
  };
  const AFFS = Object.keys(AFF);

  // ---------------------------------------------------------------- hazards on the way into a room (fair warning on the room card)
  const HZ = {
    floor: { name: () => W("Cracked floor", "Popękana posadzka"), sk: "Acrobatics", line: () => W("The floor gives way under you", "Posadzka zapada się pod tobą") },
    rocks: { name: () => W("Loose ceiling", "Luźne sklepienie"), sk: "Acrobatics", line: () => W("Rocks rain down from the ceiling", "Ze sklepienia sypią się kamienie") },
    spikes: { name: () => W("Hidden spikes", "Ukryte kolce"), sk: "Sneak", line: () => W("Spikes jab up from a loose stone", "Z luźnego kamienia wyskakują kolce") },
    gas: { name: () => W("Bad air", "Złe powietrze"), sk: "Restoration", line: () => W("A pocket of foul air makes your head spin", "Kieszeń zgniłego powietrza przyprawia cię o zawrót głowy") },
    water: { name: () => W("Deep water", "Głęboka woda"), sk: "Athletics", line: () => W("The water is deeper than it looked and drags at you", "Woda jest głębsza, niż wyglądała, i ciągnie cię w dół") },
    rune: { name: () => W("Frost rune", "Runa mrozu"), sk: "Alteration", line: () => W("A faded rune flares and frost bites you", "Wyblakła runa rozbłyska i kąsa cię mróz") },
  };
  const hzFor = (theme, tw) => tw === "flooded" ? ["water", "water", "floor"] : tw === "collapsed" ? ["rocks", "rocks", "floor"] : tw === "cursed" ? ["rune", "gas", "spikes"]
    : ["barrow", "temple"].includes(theme) ? ["spikes", "rune", "floor", "gas"] : theme === "dwemer" ? ["floor", "gas", "spikes"] : ["floor", "rocks", "spikes", "gas"];

  // ---------------------------------------------------------------- items
  if (typeof D !== "undefined" && D.ITEMS && !D.ITEMS.dd_torch) {
    D.ITEMS.dd_torch = { name: "Torch", slot: "misc", weight: 1, value: 3, desc: "Pitch and rag on a stick. Lights a dark dungeon for one visit." };
    if (D.SHOP_STOCK?.general && !D.SHOP_STOCK.general.includes("dd_torch")) D.SHOP_STOCK.general.push("dd_torch");
  }
  // two foes the beasts bring along (road foes, same numbers)
  if (typeof DUNGEONS !== "undefined" && DUNGEONS.ENEMY && typeof D !== "undefined") {
    if (!DUNGEONS.ENEMY.sabre) { const e = D.ENCOUNTERS.find((x) => x.name === "Sabre cat"); if (e) DUNGEONS.ENEMY.sabre = e; }
    if (!DUNGEONS.ENEMY.troll) { const e = D.ENCOUNTERS.find((x) => x.name === "Frost troll"); if (e) DUNGEONS.ENEMY.troll = e; }
  }
  const has = (k) => typeof DUNGEONS !== "undefined" && !!DUNGEONS.ENEMY?.[k];

  // ---------------------------------------------------------------- which dungeons change
  const STORY = new Set(["Bleak Falls Barrow", "Ustengrav", "Ysgramor's Tomb", "Labyrinthian", "Saarthal", "Snow Veil Sanctum", "Mzulft", "Alftand",
    "Northwatch Keep", "Blackreach", "Sky Haven Temple", "Skuldafn", "Forelhost", "Volunruud"]);
  function isStory(s, place) {
    if (!place || STORY.has(place)) return true;
    try { if (typeof EXPLORE !== "undefined" && EXPLORE.CLAWS?.[place]) return true; } catch { /* fine */ }
    try { if (typeof PRIESTS !== "undefined" && PRIESTS.BY_LAIR?.[place]) return true; } catch { /* fine */ }
    try { if (typeof QUESTS !== "undefined" && QUESTS.active(s).some((a) => a?.st?.obj?.clear === place)) return true; } catch { /* fine */ }
    try {
      if (typeof NCSIDE !== "undefined" && NCSIDE.Q) for (const [id, x] of Object.entries(s.ncsq || {})) { if (x?.done != null) continue; const g = NCSIDE.Q[id]?.stages?.[x.st]; if (g?.clear === place) return true; }
    } catch { /* fine */ }
    try { if (typeof NCFAC !== "undefined" && NCFAC.bossFor(s, place)) return true; } catch { /* fine */ }
    return false;
  }
  function eligible(s, d) {
    if (!d || !s) return false;
    if (!DYN_THEMES.has(d.theme)) return false;
    if (d.boss || d.deep?.level || d.realmRun || d.gate || d.ncRun) return false;
    if (stage(s) < 1) return false;   // a brand-new hero: the plain dungeons first
    return !isStory(s, d.place);
  }
  /* pacing (owner: content arrives gradually): new heroes (FEATLOCK-gated, S.flk) start with the old hand-made-style dungeons.
     stage 0 (level 1-3): no changes at all · 1 (4-5): new crowds, branches, dead ends, hazards with warning ·
     2 (6-8): twists (not curses), secret rooms and puzzles, the shortcut gate, milder masters · 3 (9+): everything.
     Old saves and "Show all features" get stage 3. */
  const STAGE_LV = [4, 6, 9];
  function stage(s) {
    try { if (!s || !s.flk || typeof s.flk !== "object" || (typeof FEATLOCK !== "undefined" && FEATLOCK.showAll())) return 3; } catch { return 3; }
    const lv = s.level || 1;
    return lv >= STAGE_LV[2] ? 3 : lv >= STAGE_LV[1] ? 2 : lv >= STAGE_LV[0] ? 1 : 0;
  }
  const CARDS = [null, () => [W("Changing dungeons", "Zmienne podziemia"), W("Ordinary dungeons now change between visits: new crowds move in, the ways through shift, and some passages have hazards (the room card warns you).", "Zwykłe podziemia zmieniają się teraz między wizytami: wprowadzają się nowi lokatorzy, przejścia się przesuwają, a na niektórych korytarzach czyhają zagrożenia (karta komnaty cię ostrzeże).")],
    () => [W("Dungeon twists and secrets", "Odmiany i sekrety podziemi"), W("Dungeons can now be flooded, collapsed or pitch dark (bring a torch), hide secret doors with vaults and puzzles, and some have a gate that opens a shortcut back.", "Podziemia mogą być teraz zalane, zawalone albo ciemne choć oko wykol (weź pochodnię), kryją ukryte drzwi ze skarbcami i zagadkami, a w niektórych jest krata otwierająca skrót z powrotem.")],
    () => [W("Cursed places and fierce masters", "Przeklęte miejsca i groźni panowie"), W("Some dungeons are now cursed until you find their hidden shrine, and their masters come in fiercer kinds.", "Niektóre podziemia są teraz przeklęte, dopóki nie znajdziesz ich ukrytej kapliczki, a ich panowie bywają groźniejsi.")]];
  /* one short "New:" card the first time a stage shows up for a gated hero (queued by rewards.js, never twice) */
  function newCard(s, st) {
    try {
      if (!s?.flk || !CARDS[st] || (typeof FEATLOCK !== "undefined" && FEATLOCK.showAll())) return false;
      s.flk.seen = s.flk.seen || {};
      if (s.flk.seen["dyn" + st]) return false;
      s.flk.seen["dyn" + st] = 1;
      const [title, line] = CARDS[st]();
      if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push({ kind: "unlock", key: "fl:dyn" + st, kicker: W("New", "Nowość"), title, line });
      return true;
    } catch { return false; }
  }
  const mem = (s, place) => { s.dyndun = s.dyndun && typeof s.dyndun === "object" ? s.dyndun : {}; return (s.dyndun[place] = s.dyndun[place] || { n: 0 }); };

  // ---------------------------------------------------------------- rolling a visit
  function holdOf(place) { try { return G.holdAt(WORLD.places[place]); } catch { return ""; } }
  function occWeights(s, place, theme, last, t) {
    const hold = holdOf(place), lv = s?.level || 1, reg = REGION[hold] || {};
    let night = false; try { night = G.isNight(t); } catch { night = false; }
    let fest = false; try { fest = typeof FEST !== "undefined" && FEST.undeadNight(t); } catch { fest = false; }
    let crisis = ""; try { const c = typeof CRISES !== "undefined" ? CRISES.crisisIn(hold, t) : null; crisis = String(c?.kind || c?.id || c?.key || ""); } catch { crisis = ""; }
    const out = [["native", 2]];
    for (const k of FITS[theme] || []) {
      if (!OCC[k].foes.every(([f]) => has(f)) || !OCC[k].boss.every(has)) continue;
      let w = 1 * (reg[k] || 1);
      if (k === "forsworn" && hold !== "The Reach") w *= 0.35;
      if (lv < 8) w *= { beasts: 1.5, bandits: 1.3, vampires: 0.4, cult: 0.6 }[k] || 1;
      if (lv >= 20) w *= { vampires: 1.3, undead: 1.2, cult: 1.2 }[k] || 1;
      if (night) w *= { vampires: 1.6, undead: 1.2 }[k] || 1;
      if (fest) w *= k === "undead" ? 2 : 1;
      if (/bandit/i.test(crisis) && k === "bandits") w *= 2;
      if (/beast/i.test(crisis) && k === "beasts") w *= 2;
      out.push([k, w]);
    }
    return out.map(([k, w]) => [k, k === last ? w * 0.2 : w]);
  }
  function twistWeights(theme, lastTw, repop, st = 3) {
    if (st < 2) return [["none", 1]];
    const out = [["none", repop ? 0 : 1.2]];
    for (const k of TWISTS) if (TW[k].fits.includes(theme) && (st >= 3 || k !== "cursed")) out.push([k, k === lastTw ? (repop ? 0 : 0.25) : 1]);
    if (out.every(([, w]) => w <= 0)) out[0][1] = 1;
    return out;
  }

  /* the map: rows of 2-4 rooms, branches, dead ends, secret doors, a shortcut gate and hazards, then the boss */
  function layout(theme, tier, tw, R, st = 3) {
    const n = 4 + tier + (R() < 0.5 ? 1 : 0), rows = [];
    const puzzle = true;   // levers and runes turn up anywhere in a changing dungeon
    for (let r = 0; r < n; r++) {
      const w = r === 0 ? 2 : clamp(2 + Math.floor(R() * (tw === "collapsed" ? 2 : 3)), 2, 4), row = [];
      for (let c = 0; c < w; c++) {
        const x = R();
        let type;
        if (r === 0) type = x < 0.7 ? "fight" : "trap";
        else if (r === n - 1) type = x < 0.6 ? "rest" : x < 0.8 ? "treasure" : "mystery";   // a breather before the boss
        else type = x < 0.36 ? "fight" : x < 0.48 ? "elite" : x < 0.6 ? "trap" : x < 0.72 ? "treasure" : x < 0.83 ? "mystery" : x < 0.92 ? "rest" : x < 0.95 && puzzle ? "puzzle" : "mystery";
        row.push({ type, links: [] });
      }
      rows.push(row);
    }
    rows.push([{ type: "boss", links: [] }]);
    // links: each room leads to 1-2 rooms in the next row, and every room has a way in
    for (let r = 0; r < rows.length - 1; r++) {
      const a = rows[r], b = rows[r + 1];
      a.forEach((node, i) => {
        const pos = a.length === 1 ? 0 : i / (a.length - 1) * (b.length - 1);
        node.links = [...new Set([Math.floor(pos), Math.ceil(pos)])];
        if (node.links.length === 1 && b.length > 1 && R() < (tw === "collapsed" ? 0.25 : 0.55)) node.links.push(clamp(node.links[0] + (R() < 0.5 ? -1 : 1), 0, b.length - 1));
        node.links = [...new Set(node.links)].sort((x, y) => x - y);
      });
      b.forEach((_, j) => { if (!a.some((nd) => nd.links.includes(j))) { const k = Math.min(a.length - 1, Math.round(j / Math.max(1, b.length - 1) * (a.length - 1))); a[k].links = [...new Set([...a[k].links, j])].sort((x, y) => x - y); } });
    }
    const mid = [];   // [row, col] of rooms in the middle rows (not the first, not the breather, not the boss)
    for (let r = 1; r < n - 1; r++) rows[r].forEach((_, c) => mid.push([r, c]));
    const free = () => mid.filter(([r, c]) => { const nd = rows[r][c]; return !nd.dead && !nd.sec && !nd.exit && !nd.shrine; });
    const take = (list) => (list.length ? list.splice(Math.floor(R() * list.length), 1)[0] : null);
    // dead ends: a side pocket; every way into it also leads somewhere else
    const wantDead = st < 1 ? 0 : tw === "collapsed" ? 2 : R() < 0.75 ? 1 : 0;
    for (let k = 0; k < wantDead; k++) {
      const cand = free().filter(([r]) => rows[r].length >= 2);
      const at = take(cand); if (!at) break;
      const [r, c] = at, nd = rows[r][c];
      if (rows[r].filter((x) => !x.dead).length < 2) continue;
      nd.dead = 1; nd.type = pickR(R, ["treasure", "mystery", "rest", "fight", "treasure"]);
      for (const p of rows[r - 1]) if (p.links.includes(c) && !p.links.some((j) => j !== c && !rows[r][j].dead)) {
        const alt = rows[r].findIndex((x, j) => j !== c && !x.dead);
        p.links = [...new Set([...p.links, alt])].sort((x, y) => x - y);
      }
      // (its own links stay: in a party run it doesn't send you back, since everyone walks the same record; it leads on)
    }
    // secret doors (noticed after you clear that room)
    const nSec = st < 2 ? 0 : 1 + (tier >= 3 && R() < 0.5 ? 1 : 0);
    for (let k = 0; k < nSec; k++) { const at = take(free()); if (!at) break; rows[at[0]][at[1]].sec = pickR(R, ["vault", "puzzle", "shrine", "shrine"]); }
    // the shortcut gate back to the entrance, past the halfway mark
    if (st >= 2) { const cand = free().filter(([r]) => r >= Math.floor(n / 2)); const at = take(cand) || take(free()); if (at) rows[at[0]][at[1]].exit = 1; }
    // a cursed place hides the shrine that lifts the curse
    if (tw === "cursed") { const at = take(free()); if (at) { const nd = rows[at[0]][at[1]]; nd.type = "mystery"; nd.shrine = 1; } }
    // a flood or a cave-in uncovers one more chest
    if (tw === "flooded" || tw === "collapsed") { const at = take(free().filter(([r, c]) => rows[r][c].type === "fight")); if (at) { rows[at[0]][at[1]].type = "treasure"; rows[at[0]][at[1]].bonus = 1; } }
    // hazards on some passages
    const kinds = hzFor(theme, tw), nHz = st < 1 ? -1 : 1 + (tier >= 2 ? 1 : 0) + (["collapsed", "flooded", "dark"].includes(tw) ? 1 : 0);
    const hzSpots = [];
    for (let r = 1; r < n; r++) rows[r].forEach((nd, c) => { if (!nd.dead) hzSpots.push([r, c]); });
    for (let k = 0; k < nHz; k++) { const at = take(hzSpots); if (!at) break; rows[at[0]][at[1]].hz = pickR(R, kinds); }
    return rows;
  }

  /* can the boss be reached from the entrance, whatever way you pick (dead ends send you back on solo runs)? */
  function completable(rows, solo = true) {
    if (!Array.isArray(rows) || !rows.length) return false;
    const last = rows.length - 1;
    if (rows[last].length !== 1 || rows[last][0].type !== "boss") return false;
    for (let r = 0; r < last; r++) for (const [c, nd] of rows[r].entries()) {
      if (!nd.links?.length || nd.links.some((j) => !rows[r + 1][j])) return false;
      if (r > 0 && !rows[r - 1].some((p) => p.links.includes(c))) return false;   // a room with no way in
      if (solo && !nd.dead && r + 1 < last && !nd.links.some((j) => !rows[r + 1][j].dead) && rows[r + 1].some((x) => !x.dead)) return false;   // every way on can't be a dead end
    }
    return true;
  }

  /* a fresh visit: who, what twist, which master, which map. place may be in a party run (seed: the run) */
  function rollVisit(s, place, info, t = now(), seedExtra = "") {
    const st = stage(s), m = mem(s, place), last = m.last || {}, repop = !!(s.cleared && s.cleared[place]) || m.n > 0;
    const seed = `${s.id || "?"}|${place}|${m.n}|${Math.floor(t)}|${seedExtra}`, R = rng(seed);
    const occ = wpick(R, occWeights(s, place, info.theme, last.occ, t));   // (stage 1+: new crowds can move in)
    let tw = wpick(R, twistWeights(info.theme, last.tw, repop && !!m.last, st));   // filled up again after a clear: always a different twist
    if (repop && occ === last.occ && tw === last.tw) { const alt = twistWeights(info.theme, last.tw, true, st).filter(([k, w]) => w > 0 && k !== last.tw); if (alt.length) tw = wpick(R, alt); }
    const aff = st < 2 ? null : st < 3 ? pickR(R, ["scarred", "armoured"]) : pickR(R, AFFS);
    let rows = layout(info.theme, info.tier, tw, R, st);
    for (let k = 0; k < 6 && !completable(rows); k++) rows = layout(info.theme, info.tier, tw, R, st);
    const dyn = { v: 1, st, seed, occ, tw, aff, n: m.n + 1, repop: repop ? 1 : 0, prevOcc: last.occ || null, prevTw: last.tw || null };
    return { rows, dyn };
  }

  /* the merged theme for a room roll (dungeons.js buildRoom asks; null = the dungeon's own) */
  function themeFor(d) {
    if (!d?.dyn || d.deep?.level || typeof DUNGEONS === "undefined") return null;
    const base = DUNGEONS.THEMES[d.theme]; if (!base) return null;
    const o = OCC[d.dyn.occ], tw = TW[d.dyn.tw];
    const out = { ...base, puzzle: true };
    if (o && o.foes) {
      out.foes = o.foes.filter(([k]) => has(k)); out.elite = o.elite.filter(has);
      out.boss = o.boss.map((k, i) => (d.dyn.occ === "cult" && i === 2 && ["temple", "barrow"].includes(d.theme) && has("lich") ? "lich" : k));
      if (!out.foes.length) out.foes = base.foes; if (!out.elite.length) out.elite = base.elite;
    }
    if (tw) out.traps = [...tw.traps(), ...(base.traps || [])];
    return out;
  }

  // ---------------------------------------------------------------- light
  const LIGHT_SPELLS = ["candlelight", "magelight"];
  /* light a dark dungeon if you can: night eyes, a light spell, or a torch from your pack -> a line, or "" */
  function lightUp(s) {
    const d = s.dungeon;
    if (!d?.dyn || d.dyn.tw !== "dark" || d.dyn.lit != null) return "";
    if (pfx(s, "dynlight") > 0) { d.dyn.lit = "perk"; return W("You don't need a torch: your eyes find their way in the dark (Lamplighter).", "Nie potrzebujesz pochodni: twoje oczy same znajdują drogę w ciemności (Latarnik)."); }
    if (s.race === "khajiit" || s.vampire) { d.dyn.lit = "eyes"; return W("Your eyes are made for the dark. You see well enough.", "Twoje oczy są stworzone do ciemności. Widzisz wystarczająco."); }
    if ((s.spells || []).some((x) => LIGHT_SPELLS.includes(x))) { d.dyn.lit = "spell"; return W("You call up a ball of light. It bobs along over your shoulder.", "Przywołujesz kulę światła. Płynie nad twoim ramieniem."); }
    const row = (s.inv || []).find((x) => x.item === "dd_torch");
    if (row) { G.take(s, row.id, 1); d.dyn.lit = "torch"; return W("You light a torch. It will last the whole way.", "Zapalasz pochodnię. Wystarczy na całą drogę."); }
    d.dyn.lit = false;
    return W("You have no light. Every step is a guess. (General stores sell torches.)", "Nie masz światła. Każdy krok to zgadywanka. (Pochodnie kupisz w sklepach z różnościami).");
  }
  const dark = (d) => !!(d?.dyn && d.dyn.tw === "dark" && !d.dyn.lit);

  // ---------------------------------------------------------------- multipliers (deepdelve.js hooks)
  const live = (s) => { const d = s?.dungeon; return d?.dyn && !d.deep?.level ? d : null; };
  function trapMult(s) {
    const d = live(s); if (!d) return 1;
    const tw = TW[d.dyn.tw];
    let m = tw ? tw.trap[dark(d) ? 1 : 0] : 1;
    if (d.dyn.tw === "dark") m = dark(d) ? 1.4 : 1;
    return m * (1 - Math.min(0.5, pfx(s, "dyntrap")));
  }
  function healMult(s) { const d = live(s); return d && d.dyn.tw === "cursed" && !d.dyn.lifted ? TW.cursed.heal : 1; }
  function goldMult(s) { const d = live(s); if (!d) return 1; return (TW[d.dyn.tw]?.gold || 1) * (1 + Math.min(0.4, pfx(s, "dynluck"))); }
  function scaleFoe(s, e, boss) {
    const d = live(s); if (!d || !e) return e;
    let hp = d.dyn.tw === "cursed" && !d.dyn.lifted ? TW.cursed.foeHp : 1, dm = 1;
    if (boss && AFF[d.dyn.aff]) { hp *= AFF[d.dyn.aff].hp; dm *= AFF[d.dyn.aff].dmg; e.dynAff = d.dyn.aff; }
    if (hp !== 1) { e.health = Math.round(e.health * hp); e.hp = e.health; }
    if (dm !== 1) e.damage = Math.round(e.damage * dm * 10) / 10;
    return e;
  }
  /* a room's foe in the dark: it may hit first (seeded, the same for the party) */
  function opening(s, e) {
    const d = live(s); if (!d || !e || !dark(d)) return null;
    if (roll(d, `dark|${d.row}|${d.col}|${e.name}`) >= 0.5) return null;
    return { enemyFirst: true, line: W(`The ${String(e.name).toLowerCase()} comes at you out of the dark.`, "Coś rzuca się na ciebie z ciemności.") };
  }
  function oddsAdj(s, choice) {
    const d = live(s); if (!d) return 0;
    let a = 0;
    if (d.dyn.tw === "flooded" && (choice === "dash" || choice === "flee")) a -= 0.1;
    if (dark(d) && choice === "sneak") a += 0.1;
    if (dark(d) && choice === "trigger") a -= 0.1;
    return a;
  }

  // ---------------------------------------------------------------- rooms
  /* hazard on the way in: a skill check, a small hit on a miss (never knocks you down) */
  function hazard(s, nd) {
    const d = s.dungeon, h = HZ[nd.hz];
    if (!h || nd.hzDone) return "";
    nd.hzDone = 1;
    let sk = 15; try { sk = G.skill(s, h.sk); } catch { sk = 15; }
    const ch = clamp(0.45 + sk / 180 + Math.min(0.25, pfx(s, "dyntrap")) - (dark(d) ? 0.15 : 0), 0.15, 0.95);
    const r = d.run ? roll(d, `hz|${d.row}|${d.col}|${s.id}`) : Math.random();
    if (r < ch) { try { G.useSkill(s, h.sk, 2); } catch { /* fine */ } return W(`${h.name()}: you saw it coming and got past.`, `${h.name()}: widzisz to w porę i przechodzisz bokiem.`); }
    const hp = G.curHealth(s), x = Math.max(1, Math.round(G.maxHealth(s) * (0.06 + 0.06 * (r - ch) / Math.max(0.05, 1 - ch)) * [0, 0.8, 1, 1.2][d.tier || 2] * trapMult(s)));
    const lost = Math.min(x, Math.max(0, Math.floor(hp - 1)));
    G.setHealth(s, hp - lost);
    return W(`${h.line()} (−${lost} health).`, `${h.line()} (−${lost} zdrowia).`);
  }
  const LEVERS = ["Up", "Down", "Middle"];
  const RUNES = ["Eagle", "Snake", "Wolf", "Owl", "Hawk", "Fox"];
  function dressPuzzle(d, r) {
    const R = rng(`${d.dyn.seed}|pz|${d.row}|${d.col}`);
    if (R() < 0.34) return r;   // the old pillars
    const lever = R() < 0.5, toks = lever ? LEVERS : RUNES;
    const order = [0, 1, 2].map(() => pickR(R, toks));
    const opts = new Set([order.join("-")]);
    for (let k = 0; opts.size < 3 && k < 30; k++) opts.add([0, 1, 2].map(() => pickR(R, toks)).join("-"));
    const options = [...opts].sort(() => R() - 0.5);
    const RPL = { Eagle: "Orzeł", Snake: "Wąż", Wolf: "Wilk", Owl: "Sowa", Hawk: "Jastrząb", Fox: "Lis" };
    const say = (x) => (lever ? { Up: W("up", "w górę"), Down: W("down", "w dół"), Middle: W("middle", "w środek") }[x] : W(x, RPL[x] || x));
    const text = lever
      ? W(`Three rusted levers stand by a sealed door. Someone scratched a note on the wall: "${order.map(say).join(", ")}. Not the other way."`, `Przy zamkniętych drzwiach stoją trzy zardzewiałe dźwignie. Ktoś wydrapał na ścianie: „${order.map(say).join(", ")}. Nie inaczej”.`)
      : W(`Three rune stones turn in a wall. The floor mosaic shows them in order: ${order.join(", ")}.`, `W ścianie obracają się trzy kamienie z runami. Mozaika na posadzce pokazuje kolejność: ${order.map(say).join(", ")}.`);
    return { ...r, order: order.join("-"), options, text, dynPz: lever ? "lever" : "rune", title: lever ? W("Lever puzzle", "Zagadka z dźwigniami") : W("Rune stones", "Kamienie z runami") };
  }
  function secretRoom(s, kind) {
    const d = s.dungeon, R = rng(`${d.dyn.seed}|sec|${d.row}|${d.col}`);
    if (kind === "vault" || (kind !== "shrine" && R() < Math.min(0.5, pfx(s, "dynluck") * 2))) {
      const tier = clamp((d.tier || 1) + 1, 1, 4);
      return { type: "treasure", tier, tries: 3, title: W("Hidden vault", "Ukryty skarbiec"), dynVault: 1,
        text: W(`Behind the door: a dusty vault and an iron chest nobody has touched in years. ${typeof lockLooks === "function" ? lockLooks(tier) : ""}`, `Za drzwiami: zakurzony skarbiec i żelazna skrzynia, której nikt nie ruszał od lat. ${typeof lockLooks === "function" ? lockLooks(tier) : ""}`).trim() };
    }
    if (kind === "puzzle") {
      const r = dressPuzzle({ ...d, dyn: { ...d.dyn, seed: d.dyn.seed + "x" } }, { type: "puzzle" });
      if (r.order) return { ...r, title: W("Hidden puzzle", "Ukryta zagadka") };
      return { type: "puzzle", order: "Up-Down-Up", options: ["Up-Down-Up", "Down-Up-Up", "Up-Up-Down"], text: W("Three levers in a hidden alcove. Chalked above them: up, down, up.", "Trzy dźwignie w ukrytej wnęce. Nad nimi kredą: w górę, w dół, w górę."), title: W("Hidden puzzle", "Ukryta zagadka") };
    }
    return { type: "mystery", m: "shrine", dynShrine: 1, title: W("Hidden shrine", "Ukryta kapliczka"), text: W("A forgotten shrine glows in a hidden niche. Whatever curse lies on this place can't reach in here.", "W ukrytej niszy jarzy się zapomniana kapliczka. Klątwa tego miejsca nie sięga tutaj.") };
  }
  /* noticing a secret door after a room: seeded; a party has more eyes */
  function notices(s, d) {
    let ch;
    if (d.run) ch = 0.75;
    else { let sn = 15; try { sn = G.skill(s, "Sneak"); } catch { sn = 15; } ch = clamp(0.4 + sn / 200 + Math.min(0.2, pfx(s, "dyntrap") * 0.6) + Math.min(0.2, pfx(s, "dynluck")) - (dark(d) ? 0.2 : 0), 0.15, 0.95); }
    return roll(d, `sec|${d.row}|${d.col}`) < ch;
  }

  // ---------------------------------------------------------------- the visit's banner and the room card tag
  function bannerHTML(s) {
    const d = s?.dungeon;
    if (!d?.dyn) return "";
    const o = OCC[d.dyn.occ], tw = TW[d.dyn.tw], a = AFF[d.dyn.aff];
    const chips = [`<span class="ddchip ddocc">${esc(o.name())}</span>`];
    if (tw) chips.push(`<span class="ddchip ddtw ddtw-${esc(d.dyn.tw)}"><b aria-hidden="true">${tw.icon}</b> ${esc(tw.name())}${d.dyn.tw === "cursed" && d.dyn.lifted ? " · " + esc(W("lifted", "zdjęta")) : ""}</span>`);
    if (d.dyn.tw === "dark") chips.push(`<span class="ddchip lt ${d.dyn.lit ? "on" : "off"}">${esc(d.dyn.lit ? W("Lit", "Oświetlone") : W("No light", "Brak światła"))}</span>`);
    if (d.dyn.short) chips.push(`<span class="ddchip ddsc">${esc(W("Shortcut open", "Skrót otwarty"))}</span>`);
    if (a) chips.push(`<span class="ddchip ddaf">${esc(W("Master", "Pan"))}: ${esc(a.name())}</span>`);
    const lines = [];
    if (d.dyn.n > 1 && d.dyn.repop && !d.dyn.resumed) lines.push(W(`Visit ${d.dyn.n}: it has changed since you were last here.`, `Wizyta nr ${d.dyn.n}: sporo się tu zmieniło od ostatniego razu.`));
    if (o.line && d.row < 1) lines.push(o.line());
    if (tw && d.row < 1) lines.push(tw.line()); else if (tw) lines.push(tw.short());
    if (d.dyn.note) lines.push(d.dyn.note);
    return `<div class="ddban" data-occ="${esc(d.dyn.occ)}" data-tw="${esc(d.dyn.tw)}"><div class="ddchips">${chips.join("")}</div>${lines.length ? `<p class="sub ddline">${lines.map(esc).join(" ")}</p>` : ""}</div>`;
  }
  /* a hint on a room card at a fork: hazards (fair warning), dead ends, the shortcut gate */
  function cardTag(d, row, col) {
    const nd = d?.dyn ? d.rows?.[row]?.[col] : null;
    if (!nd) return "";
    const out = [];
    if (nd.hz && !nd.hzDone) out.push(dark(d) ? W("\uE123 Something about the floor feels wrong", "\uE123 Coś jest nie tak z posadzką") : `\uE123 ${HZ[nd.hz].name()} (${skPl(HZ[nd.hz].sk)})`);
    if (nd.dead && !d.run && !dark(d)) out.push(W("Narrow side passage", "Wąskie boczne przejście"));
    if (nd.exit && !dark(d)) out.push(W("Daylight somewhere beyond", "Gdzieś dalej widać światło dnia"));
    return out.length ? `<span class="dcwarn">${out.map(esc).join(" · ")}</span>` : "";
  }
  const skPl = (k) => (PL() ? { Acrobatics: "Akrobatyka", Sneak: "Skradanie", Restoration: "Przywracanie", Athletics: "Atletyka", Alteration: "Przemiana" }[k] || k : k);

  // ---------------------------------------------------------------- party runs (coop.js / partyplay.js)
  /* the leader rolls the visit for a run: { rows, dyn } or null for a story or lone-boss place */
  function forRun(s, place, info, t = now()) {
    const probe = { place, theme: info.theme, tier: info.tier };
    if (!eligible(s, probe)) return null;
    const v = rollVisit(s, place, info, t, "run");
    mem(s, place).n += 1;
    return v;
  }
  /* partyplay.js grows a party's map: the first call hands back the run's own rows, later ones roll more of the same */
  function layoutFn(doc) {
    let first = true;
    return (theme, tier) => {
      if (first) { first = false; return doc.rows.map((row) => row.map((n) => ({ ...n, links: [...n.links] }))); }
      const R = rng(`${doc.dyn?.seed}|grow|${Math.random()}`);
      return layout(theme, tier, doc.dyn?.tw || "none", R, doc.dyn?.st ?? 3);
    };
  }

  // ---------------------------------------------------------------- hooks
  function install() {
    if (typeof DUNGEONS === "undefined" || DUNGEONS._dyn) return;
    DUNGEONS._dyn = true;
    const enter0 = DUNGEONS.enter, enterRoom0 = DUNGEONS.enterRoom, choices0 = DUNGEONS.roomChoices, act0 = DUNGEONS.act, leave0 = DUNGEONS.leave, next0 = DUNGEONS.nextChoices, odds0 = DUNGEONS.odds;
    DUNGEONS.enter = function (s, t = now()) {
      const err = enter0.apply(this, arguments);
      if (err || !s?.dungeon) return err;
      try { prepare(s, t); } catch (e) { if (s.dungeon) delete s.dungeon.dyn; }
      return err;
    };
    DUNGEONS.nextChoices = function (s) {
      const out = next0.apply(this, arguments), d = s?.dungeon;
      if (!d?.dyn || d.run) return out;
      const row = d.rows[d.row + 1] || [];
      const keep = out.filter((c) => !row[c]?.gone);
      return keep.length ? keep : out;
    };
    DUNGEONS.enterRoom = function (s, col) {
      const d = s?.dungeon;
      if (d?.dyn && !d.run && !d.room && d.rows[d.row + 1]?.[col]?.gone) return W("You've been down there already: it's a dead end.", "Już tam byłeś: to ślepy zaułek.");
      const from = d ? [d.row, d.col] : null;
      const err = enterRoom0.apply(this, arguments);
      if (err || !d?.dyn || s.dungeon !== d || !d.room) return err;
      try { dress(s, from); } catch (e) { /* the room as it was rolled */ }
      return err;
    };
    DUNGEONS.roomChoices = function (s) {
      const r = s?.dungeon?.room;
      if (r?.dyn === "door") return [["dyn:open", W("Open the hidden door", "Otwórz ukryte drzwi")], ["skip", W("Leave it shut", "Zostaw zamknięte")]];
      return choices0.apply(this, arguments);
    };
    DUNGEONS.act = function (s, choice, t = now()) {
      const d = s?.dungeon, r = d?.room;
      if (r?.dyn === "door") {
        const c = String(choice).replace(/@.*$/, "");
        if (c === "dyn:open") { d.room = secretRoom(s, r.sec); return { text: d.room.text, stay: true, rec: "dyn:open" }; }
        if (c === "potion") return act0.apply(this, arguments);
        d.room = null; return { text: W("You leave the hidden door alone.", "Zostawiasz ukryte drzwi w spokoju.") };
      }
      const wasShrine = r?.m === "shrine", c0 = String(choice).replace(/@.*$/, "");
      const res = act0.apply(this, arguments);
      try { if (d?.dyn && s.dungeon === d) after(s, d, r, c0, res, t, wasShrine); } catch (e) { /* the result as it was */ }
      return res;
    };
    DUNGEONS.leave = function (s, t = now()) {
      const d = s?.dungeon;
      try { if (d?.dyn && !d.run) onLeave(s, d, t); } catch (e) { /* fine */ }
      return leave0.apply(this, arguments);
    };
    DUNGEONS.odds = function (s, choice, t) { const o = odds0.apply(this, arguments); const a = oddsAdj(s, choice); return a ? clamp(o + a, 0.05, 0.95) : o; };
    DUNGEONS.themeFor = themeFor;
    if (typeof DEEPDELVE !== "undefined" && !DEEPDELVE._dyn) {
      DEEPDELVE._dyn = true;
      const sf = DEEPDELVE.scaleFoe, tm = DEEPDELVE.trapMult, hm = DEEPDELVE.healMult, gm = DEEPDELVE.goldMult;
      DEEPDELVE.scaleFoe = function (s, e, major) { const out = sf.apply(this, arguments); scaleFoe(s, out || e, major); return out; };
      DEEPDELVE.trapMult = (s) => tm(s) * trapMult(s);
      DEEPDELVE.healMult = (s) => hm(s) * healMult(s);
      DEEPDELVE.goldMult = (s) => gm(s) * goldMult(s);
    }
    if (typeof DUNEVENTS !== "undefined" && !DUNEVENTS._dyn) {
      DUNEVENTS._dyn = true;
      const op = DUNEVENTS.opening;
      DUNEVENTS.opening = function (s, e) { return op.apply(this, arguments) || opening(s, e); };
    }
  }
  /* a solo visit begins: a half-walked map that's still fresh, or a new roll */
  function prepare(s, t) {
    const d = s.dungeon;
    if (!eligible(s, d)) return;
    const m = mem(s, d.place);
    if (m.keep && (s.cleared?.[d.place] || 0) > (m.keep.at || 0)) delete m.keep;   // cleared since: the old map is gone
    if (m.keep && m.keep.until > t && m.keep.rows) {
      d.rows = m.keep.rows; d.dyn = { ...m.keep.dyn, note: "", resumed: 1 };   // [qa5] the same map: no "it has changed since last time"
      if (m.keep.short) {
        const [r, c] = m.keep.short;
        if (d.rows[r]?.[c]) { d.row = r; d.col = c; d.dyn.short = [r, c]; d.dyn.note = W("You take the shortcut you opened last time and start where you left off.", "Idziesz skrótem, który ostatnio otworzyłeś, i zaczynasz tam, gdzie skończyłeś."); }
      } else d.dyn.note = W("It's just as you left it.", "Wszystko jest tak, jak to zostawiłeś.");
      delete m.keep;
    } else {
      const info = { theme: d.theme, tier: d.tier };
      const v = rollVisit(s, d.place, info, t);
      d.rows = v.rows; d.dyn = v.dyn; m.n += 1;
    }
    if (d.dyn.tw === "dark" && d.dyn.lit == null) { const lt = lightUp(s); if (lt) d.dyn.note = `${d.dyn.note || ""} ${lt}`.trim(); }   // light up at the door, so the room cards are honest
    for (let k = 1; k <= d.dyn.st; k++) if (newCard(s, k)) break;   // one card at a time; the next one waits for the next visit
    try { G.note(s, ` ${W("Inside", "W środku")}: ${OCC[d.dyn.occ].name()}${TW[d.dyn.tw] ? ", " + TW[d.dyn.tw].name().toLowerCase() : ""}`); } catch { /* fine */ }
  }
  /* a room was just rolled: its hazard, light, puzzles, the cursed shrine, the master's variant */
  function dress(s, from) {
    const d = s.dungeon, r = d.room, nd = d.rows[d.row]?.[d.col];
    d.dyn.prev = from;
    const pre = [];
    const lt = lightUp(s); if (lt) pre.push(lt);
    if (nd?.hz) { const h = hazard(s, nd); if (h) pre.push(h); }
    if (r.type === "puzzle" && !r.x) Object.assign(r, dressPuzzle(d, r));
    if (nd?.shrine && r.type === "mystery" && !r.ev) Object.assign(r, { m: "shrine", ev: undefined, dynShrine: 1, title: W("Hidden shrine", "Ukryta kapliczka"),
      text: W("A cracked shrine stands half buried in a side chamber. The curse on this place feels weaker near it.", "W bocznej komnacie stoi na wpół zasypana, pęknięta kapliczka. Przy niej klątwa tego miejsca słabnie.") });
    if (nd?.bonus && r.type === "treasure") r.text = `${W("The flood (or the cave-in) uncovered this one.", "Tę odsłoniła woda (albo zawał).")} ${r.text}`;
    if (r.type === "boss" && r.enemy?.dynAff && AFF[r.enemy.dynAff]) r.text = `${r.text} ${AFF[r.enemy.dynAff].name()}: ${AFF[r.enemy.dynAff].line()}`;
    if (r.type === "boss" && d.dyn.repop && d.dyn.prevOcc && d.dyn.prevOcc !== d.dyn.occ) r.text = `${r.text} ${W("Whatever ruled here before you came last time is gone; this one took its place.", "Ktokolwiek rządził tu podczas twojej ostatniej wizyty, już go nie ma; ten zajął jego miejsce.")}`;
    if (pre.length) r.text = `${pre.join(" ")} ${r.text}`;
    if (nd?.hz && G.curHealth(s) < 1) G.setHealth(s, 1);
  }
  /* after a room: the curse lifted, the boss's gold, a secret door, the shortcut gate, a dead end, the clear */
  function after(s, d, r, choice, res, t, wasShrine) {
    if (!res || res.died) return;
    const add = [];
    if (wasShrine && choice === "pray" && d.dyn.tw === "cursed" && !d.dyn.lifted) { d.dyn.lifted = 1; add.push(W("The curse on this place breaks. The air feels lighter.", "Klątwa tego miejsca pęka. Powietrze robi się lżejsze.")); }
    if (res.cleared) {
      const m = mem(s, d.place);
      m.last = { occ: d.dyn.occ, tw: d.dyn.tw }; m.clearedAt = t; delete m.keep;
      const a = AFF[d.dyn.aff];
      if (a && a.gold > 1 && !res.partyChest) { const g = Math.round(40 * (d.tier || 1) * (a.gold - 1) * (1 + Math.min(0.4, pfx(s, "dynluck")))); s.gold += g; d.gold += g; add.push(W(`The ${a.name().toLowerCase()} master kept a purse of its own: ${g} gold.`, `Ten pan miał też własną sakiewkę: ${g} złota.`)); }
      add.push(W("It will fill up again in a few days, and not with the same crowd.", "Za kilka dni znów się zapełni, i to nie tymi samymi."));
    }
    if (!d.room && !d.done && d.row >= 0 && s.dungeon === d) {
      const nd = d.rows[d.row]?.[d.col];
      if (nd?.sec && !nd.secDone) {
        nd.secDone = 1;
        if (notices(s, d)) { d.room = { type: "mystery", dyn: "door", sec: nd.sec, title: W("A hidden door", "Ukryte drzwi"), text: W("A cold draught from behind a loose stone. There's a hidden door here.", "Zimny przeciąg zza luźnego kamienia. Są tu ukryte drzwi.") }; add.push(W("You notice a hidden door!", "Zauważasz ukryte drzwi!")); res.stay = true; }
      }
      if (!d.room && nd?.exit && !nd.exitDone) { nd.exitDone = 1; d.dyn.short = [d.row, d.col]; add.push(W("A rusted gate here opens onto the entrance hall. You lift the bar: a shortcut back. Leave now and you can start from here within two days.", "Zardzewiała krata otwiera się tu na przedsionek. Podnosisz sztabę: skrót z powrotem. Wyjdź teraz, a przez dwa dni możesz zacząć stąd.")); }
      if (!d.room && nd?.dead && !d.run && !nd.gone && d.dyn.prev && d.dyn.prev[0] >= 0) {
        nd.gone = 1; d.row = d.dyn.prev[0]; d.col = d.dyn.prev[1];
        add.push(W("Dead end. You go back to the fork.", "Ślepy zaułek. Wracasz do rozwidlenia."));
      }
    }
    if (add.length) res.text = `${res.text || ""} ${add.join(" ")}`.trim();
  }
  /* walking out halfway: the map waits (with your shortcut) for a couple of days */
  function onLeave(s, d, t) {
    if (d.done) return;
    const m = mem(s, d.place);
    const rows = d.rows.map((row) => row.map((n) => ({ ...n, links: [...n.links] })));
    m.keep = { rows, dyn: { ...d.dyn, note: "", prev: null, lit: null }, short: d.dyn.short || null, at: t, until: t + KEEP_DAYS * DAY };
  }

  install();
  return { OCC, TW, AFF, HZ, FITS, STORY, PAIRS, W, DAY, STAGE_LV, stage, newCard, KEEP_DAYS, isStory, eligible, mem, occWeights, twistWeights, layout, completable, rollVisit, themeFor, lightUp, dark,
    trapMult, healMult, goldMult, scaleFoe, opening, oddsAdj, hazard, dressPuzzle, secretRoom, notices, bannerHTML, cardTag, forRun, layoutFn, install, rng, hash };
})();
