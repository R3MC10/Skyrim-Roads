/* i18n_names_spells.js: Polish names of spells, shouts and powers. Spells take the official Polish Skyrim names (gry-online.pl
   spell lists: Kula ognista, Dębowe ciało, Spętany miecz, Wyładowanie łańcuchowe…); these win over older lines. Spells the
   Polish release doesn't have keep the game's own Polish. Loaded after i18n.js. */
(() => {
  if (typeof I18N === "undefined") return;
  // official names, replacing older guesses ("Kulę ognia", "Magiczny miecz", "Dębowa skóra", "Słaba osłona"…)
  const OFFICIAL = {
    Fireball: "Kula ognista", Oakflesh: "Dębowe ciało", Stoneflesh: "Kamienne ciało", Ironflesh: "Żelazne ciało", Ebonyflesh: "Ebonowe ciało",
    "Conjure Familiar": "Przywołanie chowańca", "Chain Lightning": "Wyładowanie łańcuchowe", Incinerate: "Spalenie", Thunderbolt: "Piorun",
    "Icy Spear": "Lodowa włócznia", "Close Wounds": "Zasklepienie ran", "Conjure Flame Atronach": "Przywołanie atronacha ognia",
    "Conjure Frost Atronach": "Przywołanie atronacha mrozu", "Conjure Storm Atronach": "Przywołanie atronacha burzy", Pacify: "Uspokojenie",
    "Flame Cloak": "Płaszcz płomieni", "Wall of Flames": "Ściana płomieni", "Wall of Storms": "Ściana burzy", "Fire Storm": "Burza ognista",
    "Lightning Storm": "Burza z piorunami", "Lesser Ward": "Mniejsza ochrona", "Steadfast Ward": "Niezłomna ochrona", "Greater Ward": "Większa ochrona",
    "Turn Lesser Undead": "Odpędzanie mniejszych nieumarłych", "Turn Undead": "Odpędzanie nieumarłych", "Repel Undead": "Odrzucanie nieumarłych",
    "Grand Healing": "Potężne leczenie", "Guardian Circle": "Krąg strażniczy", Candlelight: "Płomień świecy", "Transmute Mineral Ore": "Transmutacja",
    "Mass Paralysis": "Grupowy paraliż", "Bound Sword": "Spętany miecz", "Bound Battleaxe": "Spętany topór bojowy", "Bound Bow": "Spętany łuk",
    "Bound Dagger": "Spętany sztylet", "Bound Arms": "Spętany oręż", Revenant: "Ożywieniec", "Conjure Dremora Lord": "Przywołanie władcy dremor",
    "Soul Trap": "Pułapka duszy", "Detect Dead": "Wykrycie śmierci", "Healing Hands": "Uzdrawiający dotyk", "Heal Other": "Uzdrowienie przyjaciela",
    "Grand Heal Other": "Potężne uzdrowienie przyjaciela", "Circle of Protection": "Krąg ochronny", "Call to Arms": "Wezwanie do walki",
    Mayhem: "Zamęt", "Banish Daedra": "Wypędzenie daedry", "Command Daedra": "Kontrola nad daedrą", "Conjure Spectral Archer": "Przywołanie widmowego łucznika",
    "Conjure Seeker": "Przywołanie poszukiwacza", "Conjure Dremora": "Przywołanie dremory", Dragonhide: "Smocza łuska", "Raise Zombie": "Wskrzeszenie zombie",
    "Fire Rune": "Runa ognia", "Frost Rune": "Runa mrozu", "Lightning Rune": "Runa błyskawicy", "Frost Cloak": "Płaszcz mrozu", "Lightning Cloak": "Płaszcz błyskawic",
    "Ice Storm": "Lodowa burza", Blizzard: "Zamieć", Waterbreathing: "Oddychanie pod wodą", "Detect Life": "Wykrycie życia", Magelight: "Magiczne światło",
    Equilibrium: "Równowaga", Frenzy: "Szał", Fear: "Strach", Rout: "Rozgromienie", Harmony: "Harmonia", Hysteria: "Histeria",
    // shouts: the game's names, plus the official word for a shout
    Shout: "Okrzyk", "Bend Will": "Nagięcie woli", "Dragon Aspect": "Aspekt smoka",
    // powers: standing stones and race powers
    "The Warrior Stone": "Kamień Wojownika", "The Mage Stone": "Kamień Maga", "The Thief Stone": "Kamień Złodzieja", "Voice of the Emperor": "Głos Cesarza",
    "Command Animal": "Władza nad zwierzętami", "Night Eye": "Nocne oko", "Battle Cry": "Okrzyk bojowy", Dragonskin: "Smocza skóra", "Adrenaline Rush": "Przypływ adrenaliny",
    Highborn: "Wysoko urodzony", "Ancestor's Wrath": "Gniew przodków", "Berserker Rage": "Szał berserkera", Histskin: "Skóra Hista",
  };
  // "Calm" and "Rally" stay as the game has them: the same words are a camera setting ("Spokojna") and a foe move ("Okrzyk")
  const D0 = typeof D !== "undefined" ? D : null;
  const src = {};
  if (D0 && D0.SPELLS) for (const [k, s] of Object.entries(D0.SPELLS)) if (s && s.name) src[s.id || s.name || k] = s.name;
  I18N_NAMES_PUT("spell", OFFICIAL, { force: true, src });
  // every spell, shout and power the game has, under its id (names in Polish from the dictionary)
  const reg = (kind, list) => { const m = {}; for (const [id, en] of list) { const pl = (I18N.trLoad || I18N.tr)(en); if (pl) m[id] = pl; } I18N.names(kind, m); };
  if (D0 && D0.SPELLS) reg("spell", Object.values(D0.SPELLS).filter((s) => s && s.name).map((s) => [s.name, s.name]));
  if (typeof POWERS !== "undefined") {
    reg("shout", Object.entries(POWERS.SHOUTS || {}).map(([id, x]) => [id, x[0]]));
    reg("power", [...Object.entries(POWERS.STONES || {}), ...Object.entries(POWERS.RACE || {})].map(([id, x]) => [id, x[0]]));
  }
})();
