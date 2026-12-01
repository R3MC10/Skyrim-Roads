/* i18n_glossary.js: the Polish word list for Skyrim names. Translators: use these, so the same thing is called the same
   everywhere. English → Polish. Names come from the official Polish Skyrim release (as used in the gry-online.pl guide);
   ones marked in _unsure are our best guess, check them before a big batch relies on them.
   i18n.js copies every section into the on-screen dictionary (when the word isn't there yet), except the sections listed in
   _noDict: those are reference only for now (see the notes on each).
   Where the game already says something else, the audit lists it under "glossary_conflicts" (tests/out_i18n/untranslated.json):
   the glossary is the target; fixing a conflict means changing the game's line, in the batch that owns it. */
const I18N_GLOSSARY = {
  _noDict: ["places", "skills", "materials"],
  _unsure: ["Riften", "Blackreach", "Throat of the World", "Riverwood", "Dawnstar", "Bleak Falls Barrow", "Forsworn", "Nine Divines", "Hagraven", "Spriggan", "Frost Troll", "Unrelenting Force", "Whirlwind Sprint",
    "Fire Breath", "Frost Breath", "Become Ethereal", "Clear Skies", "Dragonrend", "Throw Voice", "Aura Whisper", "Marked for Death", "Ice Form", "Slow Time", "Storm Call", "Disarm", "Elemental Fury", "Kyne's Peace", "Animal Allegiance", "Call Dragon", "Dismay", "Call of Valor"],

  /* Places. The Polish release translated the big towns. The game's existing Polish text still says "Whiterun", "Riverwood"…,
     so switching is one batch for the places_map area: add these to the dictionary AND fix the Polish lines that name a town. */
  places: {
    Skyrim: "Skyrim", Whiterun: "Biała Grań", Solitude: "Samotnia", Windhelm: "Wichrowy Tron", Markarth: "Markart", Falkreath: "Falkret",
    Winterhold: "Zimowa Twierdza", Riften: "Riften", Dawnstar: "Gwiazda Zaranna", Morthal: "Morthal", Riverwood: "Rzeczna Puszcza", Helgen: "Helgen",
    Ivarstead: "Ivarstead", Rorikstead: "Rorikstead", "Dragon Bridge": "Smoczymost", "Shor's Stone": "Skała Shora", Dragonsreach: "Smocza Przystań",
    "Blue Palace": "Błękitny Pałac", "High Hrothgar": "Wysoki Hrothgar", "Sky Haven Temple": "Świątynia Niebios", Ustengrav: "Ustengrav",
    "College of Winterhold": "Akademia w Zimowej Twierdzy", "Bleak Falls Barrow": "Bleak Falls Barrow", Solstheim: "Solstheim", Blackreach: "Czarna Otchłań",
    "Throat of the World": "Gardziel Świata", Sovngarde: "Sovngarde", Cyrodiil: "Cyrodiil", Tamriel: "Tamriel", Morrowind: "Morrowind",
    "Thalmor Embassy": "Ambasada Thalmoru",
  },
  factions: {
    Stormcloaks: "Gromowładni", Stormcloak: "Gromowładny", "Imperial Legion": "Legion Cesarski", Greybeards: "Siwobrodzi", Companions: "Towarzysze",
    "Thieves Guild": "Gildia Złodziei", "Dark Brotherhood": "Mroczne Bractwo", Blades: "Ostrza", Dawnguard: "Straż Świtu", "Silver Hand": "Srebrna Dłoń",
    Forsworn: "Krzywoprzysięzcy", Thalmor: "Thalmor", "Volkihar Clan": "Klan Volkihar", "Bards College": "Kolegium Bardów", "East Empire Company": "Kompania Wschodniocesarska",
  },
  /* Skills: the official names. The game shows its own older set (SKILLS in i18n.js: Kieszonkostwo, Elokwencja, Przywrócenie,
     Skradanie się); switching is one small batch (ui area) that also fixes perk lines naming the skill. */
  skills: {
    "One-Handed": "Broń jednoręczna", "Two-Handed": "Broń dwuręczna", Archery: "Łucznictwo", Block: "Blokowanie", Smithing: "Kowalstwo", "Heavy Armor": "Ciężki pancerz",
    "Light Armor": "Lekki pancerz", Pickpocket: "Kradzież", Lockpicking: "Otwieranie zamków", Sneak: "Skradanie", Alchemy: "Alchemia", Speech: "Retoryka",
    Alteration: "Przemiana", Conjuration: "Przywołanie", Destruction: "Zniszczenie", Enchanting: "Zaklinanie", Illusion: "Iluzja", Restoration: "Przywracanie",
  },
  races: {
    Nord: "Nord", Nords: "Nordowie", Imperial: "Cesarski", Breton: "Bretończyk", Redguard: "Redgard", Redguards: "Redgardowie", "High Elf": "Wysoki elf", "Wood Elf": "Leśny elf",
    "Dark Elf": "Mroczny elf", "Dark Elves": "Mroczne elfy", Orc: "Ork", Orcs: "Orkowie", Khajiit: "Khajiit", Argonian: "Argonianin", Falmer: "Falmer", Dwemer: "Dwemerowie",
  },
  /* Gods keep their names; only the groups and titles are Polish */
  gods: {
    Akatosh: "Akatosh", Arkay: "Arkay", Dibella: "Dibella", Julianos: "Julianos", Kynareth: "Kynareth", Mara: "Mara", Stendarr: "Stendarr", Talos: "Talos", Zenithar: "Zenithar",
    "Nine Divines": "Dziewięć Bóstw", "Eight Divines": "Osiem Bóstw", "Daedric Prince": "Książę Daedr", "Daedric Princes": "Książęta Daedr", Alduin: "Alduin",
    Azura: "Azura", Boethiah: "Boethiah", Hircine: "Hircyn", Malacath: "Malacath", Mehrunes: "Mehrunes", "Mehrunes Dagon": "Mehrunes Dagon", Mephala: "Mephala",
    Meridia: "Meridia", "Molag Bal": "Molag Bal", Namira: "Namira", Nocturnal: "Nocturnal", Peryite: "Peryite", Sanguine: "Sanguine", Sheogorath: "Sheogorath", Vaermina: "Vaermina",
    "Hermaeus Mora": "Hermaeus Mora", "Clavicus Vile": "Clavicus Vile",
  },
  /* Materials: adjectives agree with the noun (żelazny miecz, żelazna zbroja), so these are the masculine forms; reference only */
  materials: {
    Iron: "Żelazny", Steel: "Stalowy", Orcish: "Orkowy", Dwarven: "Krasnoludzki", Elven: "Elfi", Glass: "Szklany", Ebony: "Hebanowy", Daedric: "Daedryczny",
    Dragonbone: "Ze smoczej kości", Dragonscale: "Ze smoczych łusek", Leather: "Skórzany", Hide: "Futrzany", "Steel Plate": "Stalowy płytowy", Stalhrim: "Stalhrimowy",
    Nordic: "Nordycki", Falmer: "Falmerski", Imperial: "Cesarski", Silver: "Srebrny", Gold: "Złoty", "Iron Ingot": "Sztaba żelaza", "Steel Ingot": "Sztaba stali",
    Moonstone: "Kamień księżycowy", Quicksilver: "Żywe srebro", Corundum: "Korund", Malachite: "Malachit", "Ebony Ingot": "Sztaba hebanu", "Dwarven Metal Ingot": "Sztaba metalu krasnoludów",
  },
  spells: {
    Flames: "Płomienie", Frostbite: "Odmrożenie", Sparks: "Iskry", Firebolt: "Ognisty pocisk", "Ice Spike": "Lodowy kolec", "Lightning Bolt": "Błyskawica",
    Fireball: "Kula ognia", "Ice Storm": "Burza lodowa", "Chain Lightning": "Łańcuch błyskawic", Healing: "Leczenie", "Fast Healing": "Szybkie leczenie",
    "Healing Hands": "Uzdrawiający dotyk", "Close Wounds": "Zasklepienie ran", "Grand Healing": "Potężne leczenie", "Heal Other": "Uzdrowienie przyjaciela",
    "Lesser Ward": "Mniejsza ochrona", "Steadfast Ward": "Niezłomna ochrona", "Greater Ward": "Większa ochrona", "Turn Undead": "Odpędzanie nieumarłych",
    "Bane of the Undead": "Zguba nieumarłych", "Circle of Protection": "Krąg ochronny", "Guardian Circle": "Krąg strażniczy", "Vampiric Drain": "Wampiryczne wyssanie",
    "Arniel's Convection": "Konwekcja Arniela", "Conjure Familiar": "Przywołanie chowańca", "Conjure Flame Atronach": "Przywołanie ognistego atronacha",
    "Bound Sword": "Przyzwany miecz", "Bound Bow": "Przyzwany łuk", Candlelight: "Blask świecy", Oakflesh: "Dębowa skóra", Stoneflesh: "Kamienna skóra",
    Ironflesh: "Żelazna skóra", Ebonyflesh: "Hebanowa skóra", Clairvoyance: "Jasnowidzenie", Courage: "Odwaga", Calm: "Spokój", Fury: "Furia", Muffle: "Wyciszenie",
    Invisibility: "Niewidzialność", Paralyze: "Paraliż", Telekinesis: "Telekineza", Transmute: "Transmutacja", Detect: "Wykrycie",
  },
  /* Shouts: the dragon words stay as they are (Fus Ro Dah); the names are Polish */
  shouts: {
    "Unrelenting Force": "Nieustępliwa siła", "Whirlwind Sprint": "Wirujący sprint", "Fire Breath": "Ognisty oddech", "Frost Breath": "Mroźny oddech",
    "Become Ethereal": "Eteryczność", "Clear Skies": "Czyste niebo", Dragonrend: "Smoczy rozpruwacz", "Throw Voice": "Rzut głosem", "Aura Whisper": "Szept aury",
    "Marked for Death": "Naznaczony śmiercią", "Ice Form": "Lodowa postać", "Slow Time": "Spowolnienie czasu", "Storm Call": "Wezwanie burzy", Disarm: "Rozbrojenie",
    "Elemental Fury": "Furia żywiołów", "Kyne's Peace": "Pokój Kyne", "Animal Allegiance": "Zwierzęca lojalność", "Call Dragon": "Wezwanie smoka", Dismay: "Przerażenie",
    "Call of Valor": "Zew męstwa", Shout: "Okrzyk", Shouts: "Okrzyki", "Word of Power": "Słowo Mocy", "Words of Power": "Słowa Mocy", Dragonborn: "Smocze Dziecię",
  },
  creatures: {
    Draugr: "Draugr", "Draugr Deathlord": "Draugr władca śmierci", Dragon: "Smok", "Sabre Cat": "Kot szablozębny", "Frostbite Spider": "Mroźny pająk",
    Troll: "Troll", "Frost Troll": "Troll lodowy", Giant: "Gigant", Mammoth: "Mamut", Chaurus: "Chaurus", Spriggan: "Spriggan", Wolf: "Wilk", Bear: "Niedźwiedź",
    "Cave Bear": "Niedźwiedź jaskiniowy", Skeever: "Skeever", Mudcrab: "Krab błotny", Horker: "Horker", Wispmother: "Matka ogników", "Ice Wraith": "Lodowy upiór",
    "Flame Atronach": "Ognisty atronach", "Frost Atronach": "Mroźny atronach", "Storm Atronach": "Burzowy atronach", Dremora: "Dremora", Hagraven: "Wiedźmokruczyca",
    "Dwarven Sphere": "Krasnoludzka sfera", "Dwarven Spider": "Krasnoludzki pająk", "Dwarven Centurion": "Krasnoludzki centurion", Werewolf: "Wilkołak", Vampire: "Wampir",
    Skeleton: "Szkielet", Ghost: "Duch", Bandit: "Bandyta", Necromancer: "Nekromanta", Slaughterfish: "Rzeźnicza ryba", Elk: "Łoś", Deer: "Jeleń", Goat: "Koza", "Ice Wolf": "Lodowy wilk",
  },
};
