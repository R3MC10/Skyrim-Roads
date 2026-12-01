/* i18n_sweep3.js: final Polish sweep (pl-sweep). English that was still on screen after every translator batch was merged:
   inns, houses, shops and mines, townsfolk with titles ("Erik the Slayer"), the town header clock, the Jarl line of each city,
   world events ("… · in 3 days"), lists of things with counts ("1 Leg of Goat", "Lavender ×2"), the fight log summary,
   jail and Arena lines, the hero page's level bar and a few more. Loaded BEFORE i18n.js: exact lines go in I18N_EXTRA.words,
   short text with numbers in I18N_EXTRA.pat, sentences inside longer text in I18N_STORY.pats.
   Overrides of older lines that were wrong (an English "translation") are in I18N_SWEEP3_FIX, applied after i18n.js loads.
   Official Polish Skyrim names where the game has them; the others are translated in the same style. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
var I18N_SWEEP3 = (() => {
  const W = {
    // ---- inns, taverns, halls
    "The Bannered Mare": "Gospoda pod Chorągwianą Klaczą", "Bannered Mare": "Gospoda pod Chorągwianą Klaczą",
    "The Winking Skeever": "Pod Mrugającym Skeeverem", "The Bee and Barb": "Pszczoła i Żądło", "The Frozen Hearth": "Zamarznięte Palenisko",
    "The Retching Netch": "Wymiotujący Netch", "Dead Man's Drink": "Trunek Umarlaka", "Candlehearth Hall": "Sala Świecznego Paleniska",
    "Braidwood Inn": "Gospoda Plecionego Drzewa", "Four Shields Tavern": "Tawerna Cztery Tarcze", "Frostfruit Inn": "Gospoda Mroźny Owoc",
    "Moorside Inn": "Gospoda na Wrzosowisku", "Old Hroldan Inn": "Gospoda Stary Hroldan", "Silver-Blood Inn": "Gospoda Srebrnokrwistych",
    "Sleeping Giant Inn": "Gospoda pod Śpiącym Olbrzymem", "Vilemyr Inn": "Gospoda Vilemyr", "Windpeak Inn": "Gospoda Wietrzny Szczyt",
    // ---- houses
    Breezehome: "Wietrzny Dom", Honeyside: "Miodowy Stok", "Proudspire Manor": "Dwór Dumnej Iglicy", "Vlindrel Hall": "Sala Vlindrel", Hjerim: "Hjerim",
    // ---- shops and places in town
    "Arnleif and Sons": "Arnleif i Synowie", "Birna's Oddments": "Osobliwości Birny", "Bits and Pieces": "Drobiazgi",
    "Lami's Thaumaturgist's Hut": "Chata taumaturga Lami", "Sadri's Used Wares": "Używane towary Sadriego", "the Mortar and Pestle": "Moździerz i Tłuczek",
    "The Mortar and Pestle": "Moździerz i Tłuczek", "the Pawned Prawn": "Zastawiona Krewetka", "The Pawned Prawn": "Zastawiona Krewetka",
    "the Riverwood Trader": "Kupiec z Rzecznej Puszczy", "The Riverwood Trader": "Kupiec z Rzecznej Puszczy", "Riverwood Trader": "Kupiec z Rzecznej Puszczy",
    "Zaria's Grave Concoctions": "Grobowe mikstury Zarii", "Warmaiden's": "Wojownicza Panna", "Arcadia's Cauldron": "Kocioł Arkadii",
    "Belethor's General Goods": "Sklep wielobranżowy Belethora", "the Drunken Huntsman": "Pijany Myśliwy", "The Drunken Huntsman": "Pijany Myśliwy",
    "Blue Palace": "Błękitny Pałac", "Whiterun Stables": "Stajnie Białej Grani",
    // ---- mines
    "Cidhna Mine": "Kopalnia Cidhna", "Goldenrock Mine": "Kopalnia Złota Skała", "Iron-Breaker Mine": "Kopalnia Łamacz Żelaza",
    "Redbelly Mine": "Kopalnia Czerwony Brzuch", "Sanuarach Mine": "Kopalnia Sanuarach", "Steamscorch Mine": "Kopalnia Parzący Żar",
    // ---- townsfolk with a title (personal names stay)
    "Erik the Slayer": "Erik Pogromca", "Kesh the Leaper": "Kesh Skoczek", "Ogmund the Skald": "Ogmund Skald", "Silda the Unseen": "Silda Niewidzialna",
    "Vipir the Fleet": "Vipir Chyży", "Brother Tarn": "Brat Tarn", "Captain Hrolf": "Kapitan Hrolf", "Lord Harkon": "Lord Harkon",
    "Behind the Shieldwarden": "Za Tarczownikiem",
    // ---- book titles
    "2920, Hearth Fire": "2920, Ogień Paleniska", "A Dance in Fire": "Taniec w ogniu", "Enchanter's Primer": "Elementarz zaklinacza",
    "Fire and Darkness": "Ogień i ciemność", "Hallgerd's Tale": "Opowieść Hallgerda", "Ice and Chitin": "Lód i chityna", "Mystery of Talara": "Tajemnica Talary",
    "Sacred Witness": "Święty świadek", "The Black Arrow": "Czarna strzała", "The Buying Game": "Gra w kupowanie", "The Locked Room": "Zamknięty pokój",
    "The Wolf Queen, Book I": "Wilcza królowa, tom I", Withershins: "Na opak",
    // ---- enchantment effects
    "Absorb Health": "Pochłonięcie zdrowia", "Absorb Stamina": "Pochłonięcie wytrzymałości", "Absorb Magicka": "Pochłonięcie magii",
    "Fortify Alteration": "Wzmocnienie przemiany", "Fortify Critical": "Wzmocnienie ciosów krytycznych", "Fortify Pickpocket": "Wzmocnienie kradzieży",
    "Carry Weight": "Udźwig", Exhaustion: "Wyczerpanie",
    // ---- screen words
    "Fight scene": "Scena walki", "Something's hidden here": "Coś tu jest ukryte", "Search the area": "Przeszukaj okolicę",
    "Wrong guesses left": "Pomyłki do wykorzystania", "Picks left": "Wytrychy", "Deep shadows help you hide.": "Głębokie cienie pomagają się ukryć.",
    "[AI] = Smart AI's move": "[SI] = ruch Sprytnej SI", "[n] = your rule fired · [AI] = Smart AI": "[n] = twoja reguła · [SI] = Sprytna SI",
    "[n] is the tactic rule that fired": "[n] to reguła taktyki, która zadziałała", "Coming up:": "Wkrótce:", "Coming up": "Wkrótce",
    "Watch…": "Patrz…", "Get the fire going…": "Rozpal ogień…", "keeps out of the war": "trzyma się z dala od wojny",
    "From the wings": "Z bocznych skrzydeł", "New here?": "Nowy tutaj?",
    "Skyrim celebrates the new year.": "Skyrim świętuje nowy rok.", "Inn rooms are free, and every innkeeper has a gift for you once a day.": "Pokoje w karczmach są za darmo, a każdy karczmarz raz dziennie ma dla ciebie prezent.", "Nothing worth picking after all.": "Jednak nic nie warto zrywać.",
  };
  /* "Lavender ×2", "1 Leg of Goat", "3 days", "Pouring… 4 s": a known name with a count, and time spans */
  const known = (x) => (typeof I18N !== "undefined" && I18N.PL ? I18N.PL[x] : null) ?? W[x] ?? null;
  const pl = (n, a, b, c) => (typeof I18N !== "undefined" && I18N.plural ? I18N.plural(n, a, b, c) : c);
  const P = [
    [/^(.+?) ×(\d+)$/, (m) => { const k = known(m[1]); return k ? `${k} ×${m[2]}` : null; }],
    [/^(\d+) (.+)$/, (m) => { const k = known(m[2]); return k && !/^\d/.test(m[2]) ? `${m[1]} ${k}` : null; }],
    [/^(\d+) days?$/, (m) => `${m[1]} ${pl(m[1], "dzień", "dni", "dni")}`],
    [/^in (\d+) days?$/, (m) => `za ${m[1]} ${pl(m[1], "dzień", "dni", "dni")}`],
    [/^za (\d+) days?$/, (m) => `za ${m[1]} ${pl(m[1], "dzień", "dni", "dni")}`],
    [/^Day (\d+), (\d\d?:\d\d)$/, (m) => `Dzień ${m[1]}, ${m[2]}`],
    [/^Pouring… (\d+) s$/, (m) => `Lanie… ${m[1]} s`],
    [/^Point (\d) of 5$/, (m) => `Punkt ${m[1]} z 5`],
    [/^(.+) guards$/, (m) => { const k = known(m[1]) ?? known("The " + m[1]); return k ? `Straż: ${k}` : null; }],
  ];
  const S = [
    ["Jarl {name} holds {hold} for {side} · your side.", "Jarl {name} trzyma krainę {hold} po stronie: {side} · twoja strona."],
    ["Jarl {name} holds {hold} for {side} · enemy hold.", "Jarl {name} trzyma krainę {hold} po stronie: {side} · kraina wroga."],
    ["Jarl {name} holds {hold} for {side}.", "Jarl {name} trzyma krainę {hold} po stronie: {side}."],
    ["Jarl {name} keeps out of the war.", "Jarl {name} trzyma się z dala od wojny."],
    ["{name} starts in 1 day.", "{name}: początek za 1 dzień."],
    ["{name} starts in {n} days.", "{name}: początek za {n} {n:pl:dzień|dni|dni}."],
    ["Clear night: magicka comes back {n}% faster in fights.", "Bezchmurna noc: w walce magia wraca o {n}% szybciej."],
    ["Clear night: magicka comes back {n}% faster in fights", "Bezchmurna noc: w walce magia wraca o {n}% szybciej"],
    ["Clear night: magicka comes back {n}% faster.", "Bezchmurna noc: magia wraca o {n}% szybciej."],
    ["{p}% to level {n}.", "{p}% do poziomu {n}."],
    ["Fight log ({n} turns) — {rest}", "Przebieg walki (tury: {n}) — {rest}"],
    ["Fight log ({n} turns) · {wx} — {rest}", "Przebieg walki (tury: {n}) · {wx} — {rest}"],
    ["New here? {a} of {b} first steps done.", "Nowy tutaj? Zrobione: {a} z {b} pierwszych kroków."],
    ["{a} of {b} first steps done.", "Zrobione: {a} z {b} pierwszych kroków."],
    ["Goods pile up for {n} in-game day.", "Towary zbierają się przez {n} dzień w grze."],
    ["Goods pile up for {n} in-game days.", "Towary zbierają się przez {n} {n:pl:dzień|dni|dni} w grze."],
    ["Goods pile up for {n} in-game day (your steward keeps them).", "Towary zbierają się przez {n} dzień w grze (zarządca ich pilnuje)."],
    ["Goods pile up for {n} in-game days (your steward keeps them).", "Towary zbierają się przez {n} {n:pl:dzień|dni|dni} w grze (zarządca ich pilnuje)."],
    ["You have a feeling {place} isn't telling you everything.", "Masz wrażenie, że {place} nie zdradza wszystkiego."],
    ["Getting to it may take some {what}.", "Dotarcie tam może wymagać: {what}."],
    ["+{g} gold; your side gets war points in {hold}.", "+{g} złota; twoja strona zdobywa punkty wojenne w krainie {hold}."],
    ["+{g} gold and a {item}; your side gets war points in {hold}.", "+{g} złota i {item}; twoja strona zdobywa punkty wojenne w krainie {hold}."],
    ["{name} beat you in the Arena. Rating {d}.", "{name} pokonuje cię na Arenie. Ranking {d}."],
    ["{name} beat you in the Arena and took your {g} gold. Rating {d}.", "{name} pokonuje cię na Arenie i zabiera twoje {g} złota. Ranking {d}."],
    ["You beat {name} in the Arena. Rating {d}.", "Pokonujesz {name} na Arenie. Ranking {d}."],
    ["You beat {name} in the Arena: +{g} gold. Rating {d}.", "Pokonujesz {name} na Arenie: +{g} złota. Ranking {d}."],
    ["Armor from {type} pieces", "Pancerz z części: {type}"],
    ["A short blast of fire", "Krótki podmuch ognia"], ["A short blast of frost", "Krótki podmuch mrozu"],
    ["Corruption in {hold} goes up.", "Korupcja w krainie {hold} rośnie."],
    ["Corruption in {hold}", "Korupcja: {hold}"],
  ];
  for (const [k, v] of Object.entries(W)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  I18N_EXTRA.pat.push(...P);
  /* in front: among patterns with the same lead the first one wins, and some older ones were too loose ("{a} of {b}") */
  if (typeof I18N_STORY !== "undefined") I18N_STORY.pats.unshift(...S.filter((p) => !I18N_STORY.pats.some(([en]) => en === p[0])));
  return { WORDS: W, PATS: P, STORY: S };
})();
/* older lines that mapped to English or were wrong: these win (applied once i18n.js has loaded) */
var I18N_SWEEP3_FIX = {
  "[AI] = Smart AI's move": "[SI] = ruch Sprytnej SI", "[n] = your rule fired · [AI] = Smart AI": "[n] = twoja reguła · [SI] = Sprytna SI",
  "the Bannered Mare": "Gospoda pod Chorągwianą Klaczą", "Bannered Mare": "Gospoda pod Chorągwianą Klaczą", "The Bannered Mare": "Gospoda pod Chorągwianą Klaczą",
};
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => { try { I18N.add(null, I18N_SWEEP3_FIX); } catch (e) { /* no Polish */ } });
