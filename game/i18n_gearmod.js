/* i18n_gearmod.js: Polish for the gear mod's enchantments (gearmod_ench.js): effect names, the "of <suffix>" item names,
   what each effect does ({m} is the number), the fight log bits and the patch note. Item names, family set bonuses,
   perks and the museum carry their Polish next to the English (gearmod_data.js, gearmod.js, museum.js).
   Loaded before i18n.js: exact lines in I18N_EXTRA.words, sentences with numbers in I18N_STORY.pats, log bits in I18N_EXTRA.pat. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    // weapon effects
    "Ember Brand": "Żarowe Piętno", "Rime Bite": "Szronowe Ukąszenie", "Storm Lash": "Bicz Burzy", Hollowbane: "Zguba Pustki", Beastbane: "Zguba Bestii",
    Leeching: "Pijawka", Rending: "Rozdarcie", Plunder: "Łup", Harvest: "Plon", Momentum: "Rozpęd", Hexing: "Urok", "Last Stand": "Ostatnia Reduta",
    "First Blood": "Pierwsza Krew", Starfall: "Spadająca Gwiazda",
    // worn effects
    Ironhide: "Żelazna Skóra", Bulwark: "Bastion", Grit: "Hart ducha", "Hollow Ward": "Osłona przed Pustką", Beastward: "Osłona przed bestiami",
    Bladeward: "Osłona przed ostrzami", Arrowcatch: "Łapacz strzał", Giantslayer: "Pogromca olbrzymów", Hollowslayer: "Pogromca Pustki", Staggering: "Zachwianie",
    Twinstrike: "Podwójny cios", Piercing: "Przebicie", Wayfarer: "Wędrowiec", Shadowstep: "Krok cienia", Spellthrift: "Oszczędność magii", "Night-Eye": "Nocne oko",
    Berserker: "Szał", Counterblow: "Kontra", "Spell Mirror": "Lustro zaklęć", "Ward-Drinker": "Pijący osłony", Soulreaper: "Żniwiarz dusz", "Last Breath": "Ostatni oddech",
    // forge groups
    "North: road gear": "Północ: sprzęt na drogę", "North: hold smiths": "Północ: kowale twierdz", "North: orders & deeps": "Północ: zakony i głębie",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;

  /* "<item> of <suffix>" for gear carrying the new runes (enchanting.js names it) */
  const OF = {
    Embers: "żaru", Rime: "szronu", "the Squall": "nawałnicy", Hollowbane: "zguby Pustki", "the Hunt": "łowów", Leeching: "pijawki", Rending: "rozdarcia",
    Plunder: "łupu", "the Harvest": "plonu", Momentum: "rozpędu", Hexes: "uroków", "the Last Stand": "ostatniej reduty", "First Blood": "pierwszej krwi",
    Starlight: "gwiezdnego światła", Ironhide: "żelaznej skóry", "the Bulwark": "bastionu", Grit: "hartu", "the Hollow Ward": "osłony przed Pustką",
    Beastward: "osłony przed bestiami", Bladeward: "osłony przed ostrzami", Arrowcatch: "łapacza strzał", "the Giantslayer": "pogromcy olbrzymów",
    "the Hollowslayer": "pogromcy Pustki", Staggering: "zachwiania", Twinstrikes: "podwójnych ciosów", Piercing: "przebicia", "the Wayfarer": "wędrowca",
    Shadowsteps: "kroków cienia", Spellthrift: "oszczędności magii", "the Night-Eye": "nocnego oka", "the Berserker": "szału", Counterblows: "kontr",
    "the Mirror": "lustra", "the Ward-Drinker": "pijącego osłony", "the Soulreaper": "żniwiarza dusz", "the Last Breath": "ostatniego oddechu",
  };
  // what each effect does: one sentence each, {m} is the number
  const PATS = [
    ...Object.entries(OF).map(([en, pl]) => [`{item} of ${en}`, `{item} ${pl}`]),
    ["{m} fire damage on a hit, half as much again if the foe is already burning.", "{m} obrażeń od ognia przy trafieniu, o połowę więcej, jeśli wróg już płonie."],
    ["{m} frost damage on a hit, and the foe's next blow lands 20% softer.", "{m} obrażeń od mrozu przy trafieniu, a następny cios wroga jest o 20% słabszy."],
    ["{m} shock damage on a hit.", "{m} obrażeń od porażenia przy trafieniu."],
    ["Spellcasters take half as much again.", "Czarujący dostają o połowę więcej."],
    ["{m} extra damage to creatures of the Hollow.", "{m} dodatkowych obrażeń stworom Pustki."],
    ["{m} extra damage to beasts: wolves, bears, cats, spiders and trolls.", "{m} dodatkowych obrażeń zwierzętom: wilkom, niedźwiedziom, kotom, pająkom i trollom."],
    ["You heal for {m}% of the damage each hit does.", "Leczysz się o {m}% obrażeń z każdego trafienia."],
    ["Your hits go through {m}% of the foe's armour.", "Twoje trafienia przebijają {m}% pancerza wroga."],
    ["Foes you beat with it drop {m}% more gold.", "Wrogowie pokonani tą bronią zostawiają o {m}% więcej złota."],
    ["When a hit kills, you get back {m} health and half that in stamina.", "Gdy trafienie zabija, odzyskujesz {m} zdrowia i połowę tego kondycji."],
    ["Each hit in a row adds {m}% to the next one (up to 5 times).", "Każde kolejne trafienie z rzędu dodaje {m}% do następnego (do 5 razy)."],
    ["Taking a blow resets it.", "Otrzymany cios to zeruje."],
    ["{m}% chance a hit hexes the foe: its blows do 25% less for 2 turns (it needs a turn's rest after).", "{m}% szans, że trafienie rzuci urok na wroga: przez 2 tury jego ciosy są o 25% słabsze (potem tura przerwy)."],
    ["{m} extra damage on a hit while you're below half health.", "{m} dodatkowych obrażeń przy trafieniu, gdy masz mniej niż połowę zdrowia."],
    ["Your first enchanted hit in a fight does three times {m} extra damage, later hits a third of {m}.", "Twoje pierwsze zaklęte trafienie w walce zadaje trzy razy {m} dodatkowych obrażeń, kolejne jedną trzecią {m}."],
    ["{m} damage on a hit, twice that in the dark (at night, in caves and ruins).", "{m} obrażeń przy trafieniu, dwa razy tyle w ciemności (nocą, w jaskiniach i ruinach)."],
    ["Your armour rating is {m}% higher.", "Twój pancerz jest o {m}% mocniejszy."],
    ["Big blows (over a fifth of your health) hurt you {m}% less.", "Wielkie ciosy (ponad jedna piąta twojego zdrowia) ranią cię o {m}% słabiej."],
    ["Below 30% health, you take {m}% less damage.", "Poniżej 30% zdrowia otrzymujesz o {m}% mniej obrażeń."],
    ["Creatures of the Hollow hurt you {m}% less.", "Stwory Pustki ranią cię o {m}% słabiej."],
    ["Beasts (wolves, bears, cats, spiders, trolls) hurt you {m}% less.", "Zwierzęta (wilki, niedźwiedzie, koty, pająki, trolle) ranią cię o {m}% słabiej."],
    ["People (outlaws, soldiers, cultists, mages) hurt you {m}% less.", "Ludzie (banici, żołnierze, kultyści, magowie) ranią cię o {m}% słabiej."],
    ["Archers' arrows hurt you {m}% less.", "Strzały łuczników ranią cię o {m}% słabiej."],
    ["You hit giants, trolls, mammoths and dragons {m}% harder.", "Bijesz olbrzymy, trolle, mamuty i smoki o {m}% mocniej."],
    ["You hit creatures of the Hollow {m}% harder.", "Bijesz stwory Pustki o {m}% mocniej."],
    ["{m}% chance a weapon hit staggers the foe.", "{m}% szans, że trafienie bronią zachwieje wrogiem."],
    ["{m}% chance of a quick second strike for half damage.", "{m}% szans na szybki drugi cios za połowę obrażeń."],
    ["Your weapon blows ignore {m}% of the foe's armour.", "Twoje ciosy bronią pomijają {m}% pancerza wroga."],
    ["You travel {m}% faster.", "Podróżujesz o {m}% szybciej."],
    ["You're {m}% harder to spot.", "Trudniej cię dostrzec o {m}%."],
    ["Spells cost {m}% less magicka.", "Zaklęcia kosztują o {m}% mniej magii."],
    ["In the dark (at night, in caves and ruins) you hit {m}% harder.", "W ciemności (nocą, w jaskiniach i ruinach) bijesz o {m}% mocniej."],
    ["Below half health, you hit {m}% harder.", "Poniżej połowy zdrowia bijesz o {m}% mocniej."],
    ["When a foe misses you, {m}% chance you strike back for half a blow.", "Gdy wróg chybi, masz {m}% szans na kontrę za pół ciosu."],
    ["{m}% chance a mage's or dragon's blow is thrown back at them.", "{m}% szans, że cios maga albo smoka odbije się w niego samego."],
    ["You soak up {m}% of the damage mages and dragons do to you, as magicka.", "Pochłaniasz {m}% obrażeń od magów i smoków jako magię."],
    ["Every kill recharges your enchanted weapon by {m}%.", "Każde zabójstwo ładuje twoją zaklętą broń o {m}%."],
    ["Once a fight, when you drop below a tenth of your health, you heal {m}.", "Raz na walkę, gdy spadniesz poniżej jednej dziesiątej zdrowia, leczysz się o {m}."],
  ];
  if (typeof I18N_STORY !== "undefined") { I18N_STORY.pats = I18N_STORY.pats || []; I18N_STORY.pats.push(...PATS); }

  // ---- fight log: bits our runes add inside an attack line, and after a foe's blow
  const INLINE = [
    [/  embers flare/, "  żar buzuje"], [/ \+embers/, " +żar"], [/ \+rime\b/, " +szron"], [/  the squall bites the caster/, "  nawałnica gryzie maga"],
    [/ \+squall/, " +nawałnica"], [/ \+hollowbane/, " +zguba Pustki"], [/ \+beastbane/, " +zguba bestii"], [/  leeches (\d+)/, "  wysysa $1"],
    [/ \+rends armour/, " +rozdziera pancerz"], [/  the harvest gives back (\d+)/, "  plon oddaje $1"], [/ \+momentum ×(\d)/, " +rozpęd ×$1"],
    [/, hexed/, ", urok"], [/ \+last stand/, " +ostatnia reduta"], [/  first blood/, "  pierwsza krew"], [/ ✧ starfall/, " ✧ spadająca gwiazda"],
    [/ \+starlight/, " +gwiezdne światło"], [/ · the rime dulls the blow/, " · szron tłumi cios"], [/ · the hex weakens the blow/, " · urok osłabia cios"],
  ];
  const ANY = new RegExp(INLINE.map(([re]) => re.source).join("|"));
  const tr0 = (x) => { try { return typeof I18N !== "undefined" ? I18N.tr(x) : null; } catch (e) { return null; } };
  function inline(m) {
    let rest = m.input; const bits = [];
    for (const [re, pl] of INLINE) { const g = rest.match(re); if (g) { bits.push(g[0].replace(re, pl)); rest = rest.replace(re, ""); } }
    if (!bits.length || rest === m.input) return null;
    const base = tr0(rest) ?? rest, at = base.search(/: \d/);
    return at < 0 ? base + bits.join("") : base.slice(0, at) + bits.join("") + base.slice(at);
  }
  I18N_EXTRA.pat.push([ANY, inline]);
})();
