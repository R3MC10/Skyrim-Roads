/* i18n_glossary.js: the Polish word list for Skyrim names. Translators: use these, so the same thing is called the same
   everywhere. English → Polish. Names come from the official Polish Skyrim release (as used in the gry-online.pl guide:
   location list, spells, skills, alchemy ingredients); ones marked in _unsure are our best guess.
   ACTIVE: i18n.js copies every section into the on-screen dictionary (when the word isn't there yet); the name files
   (i18n_names_*.js) then make the official names win over older lines (places, skills, spells, holds…).
   Sections starting with "_" are reference only: _materialAdj builds gear names ("Żelazny miecz", "Futrzane buty") in
   i18n_names_items.js, so a bare word like "Hide" (a button: "Ukryj") or "Iron" (the metal: "Żelazo") keeps its own meaning.
   Case forms of the towns (w Białej Grani, do Samotni) are in i18n_names_places.js. */
const I18N_GLOSSARY = {
  _noDict: [],
  _unsure: ["Blackreach", "Forsworn", "Nine Divines", "Hagraven", "Spriggan", "Frost Troll", "Unrelenting Force", "Whirlwind Sprint",
    "Fire Breath", "Frost Breath", "Become Ethereal", "Clear Skies", "Dragonrend", "Throw Voice", "Aura Whisper", "Marked for Death", "Ice Form", "Slow Time", "Storm Call", "Disarm", "Elemental Fury", "Kyne's Peace", "Animal Allegiance", "Call Dragon", "Dismay", "Call of Valor",
    "Bonemold", "Stalhrim", "Skyforge"],

  /* Places: the official names (more, with dungeons and landmarks, in i18n_names_places.js) */
  places: {
    Skyrim: "Skyrim", Whiterun: "Biała Grań", Solitude: "Samotnia", Windhelm: "Wichrowy Tron", Markarth: "Markart", Falkreath: "Falkret",
    Winterhold: "Zimowa Twierdza", Riften: "Pęknina", Dawnstar: "Gwiazda Zaranna", Morthal: "Morthal", Riverwood: "Rzeczna Puszcza", Helgen: "Helgen",
    Ivarstead: "Ivarstead", Rorikstead: "Rorikstead", "Dragon Bridge": "Smoczymost", "Shor's Stone": "Skała Shora", Dragonsreach: "Smocza Przystań",
    "Blue Palace": "Błękitny Pałac", "High Hrothgar": "Wysoki Hrothgar", "Sky Haven Temple": "Niebiańska Przystań", Ustengrav: "Ustengrav",
    "College of Winterhold": "Akademia w Zimowej Twierdzy", "Bleak Falls Barrow": "Kurhan pod Urwiskiem", Solstheim: "Solstheim", Blackreach: "Czarna Otchłań",
    "Throat of the World": "Gardło Świata", Sovngarde: "Sovngarde", Cyrodiil: "Cyrodiil", Tamriel: "Tamriel", Morrowind: "Morrowind",
    "Thalmor Embassy": "Ambasada Thalmoru", Karthwasten: "Kartwasten", Kynesgrove: "Gajkyne", "Raven Rock": "Krucza Skała", "Old Hroldan": "Stary Hroldan",
    Stonehills: "Kamieniogórze", "Darkwater Crossing": "Czarny Ruczaj", "Soljund's Sinkhole": "Jama Soljunda", Labyrinthian: "Labiryntian",
    Haafingar: "Haafingar", Hjaalmarch: "Hjaalmarch", "The Pale": "Biel", Eastmarch: "Wschodnia Marchia", "The Rift": "Rift", "The Reach": "Pogranicze",
    "Sea of Ghosts": "Morze Duchów", "High Rock": "Wysoka Skała", Hammerfell: "Hammerfell",
  },
  factions: {
    Stormcloaks: "Gromowładni", Stormcloak: "Gromowładny", "Imperial Legion": "Legion Cesarski", Greybeards: "Siwobrodzi", Companions: "Towarzysze",
    "Thieves Guild": "Gildia Złodziei", "Dark Brotherhood": "Mroczne Bractwo", Blades: "Ostrza", Dawnguard: "Straż Świtu", "Silver Hand": "Srebrna Dłoń",
    Forsworn: "Krzywoprzysięzcy", Thalmor: "Thalmor", "Volkihar Clan": "Klan Volkihar", "Bards College": "Kolegium Bardów", "East Empire Company": "Kompania Wschodniocesarska",
  },
  /* Skills: the official names (SKILLS in i18n.js uses them too; Speechcraft is the game's word for Speech) */
  skills: {
    "One-Handed": "Broń jednoręczna", "Two-Handed": "Broń dwuręczna", Archery: "Łucznictwo", Block: "Blokowanie", Smithing: "Kowalstwo", "Heavy Armor": "Ciężki pancerz",
    "Light Armor": "Lekki pancerz", Pickpocket: "Kradzież", Lockpicking: "Otwieranie zamków", Sneak: "Skradanie", Alchemy: "Alchemia", Speech: "Retoryka",
    Alteration: "Przemiana", Conjuration: "Przywołanie", Destruction: "Zniszczenie", Enchanting: "Zaklinanie", Illusion: "Iluzja", Restoration: "Przywracanie", Speechcraft: "Retoryka", Blocking: "Blokowanie",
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
  /* Materials as words of their own (the metal, the leather). Gear names use _materialAdj below. */
  materials: {
    Iron: "Żelazo", Steel: "Stal", Silver: "Srebro", Gold: "Złoto", Leather: "Skóra", Ebony: "Ebon", Glass: "Szkło", Dragonbone: "Smocza kość",
    Dragonscale: "Smocze łuski", "Iron Ingot": "Sztaba żelaza", "Steel Ingot": "Sztaba stali", "Silver Ingot": "Sztaba srebra", "Gold Ingot": "Sztaba złota",
    Moonstone: "Kamień księżycowy", Quicksilver: "Żywe srebro", Corundum: "Korund", Malachite: "Malachit", "Ebony Ingot": "Sztaba ebonu",
    "Dwarven Metal Ingot": "Sztaba krasnoludzkiego metalu", "Orichalcum Ingot": "Sztaba orichalcum", Stalhrim: "Stalhrim", "Chitin Plate": "Płyta chitynowa",
  },
  /* Materials in gear names: [masculine, feminine, neuter, plural] adjective, or { post } for a phrase after the noun.
     The noun decides the ending: żelazny miecz, żelazna zbroja, żelazne buty. Hide armour is "futrzana", not "ukryj". */
  _materialAdj: {
    Iron: ["Żelazny", "Żelazna", "Żelazne", "Żelazne"], Steel: ["Stalowy", "Stalowa", "Stalowe", "Stalowe"], Orcish: ["Orkowy", "Orkowa", "Orkowe", "Orkowe"],
    Dwarven: ["Krasnoludzki", "Krasnoludzka", "Krasnoludzkie", "Krasnoludzkie"], Elven: ["Elfi", "Elfia", "Elfie", "Elfie"], Glass: ["Szklany", "Szklana", "Szklane", "Szklane"],
    Ebony: ["Ebonowy", "Ebonowa", "Ebonowe", "Ebonowe"], Daedric: ["Daedryczny", "Daedryczna", "Daedryczne", "Daedryczne"],
    Hide: ["Futrzany", "Futrzana", "Futrzane", "Futrzane"], Fur: ["Futrzany", "Futrzana", "Futrzane", "Futrzane"], Leather: ["Skórzany", "Skórzana", "Skórzane", "Skórzane"],
    Studded: ["Ćwiekowany", "Ćwiekowana", "Ćwiekowane", "Ćwiekowane"], Scaled: ["Łuskowy", "Łuskowa", "Łuskowe", "Łuskowe"], Chainmail: ["Kolczy", "Kolcza", "Kolcze", "Kolcze"],
    "Steel Plate": ["Stalowy płytowy", "Stalowa płytowa", "Stalowe płytowe", "Stalowe płytowe"], Imperial: ["Cesarski", "Cesarska", "Cesarskie", "Cesarskie"],
    Stormcloak: ["Gromowładny", "Gromowładna", "Gromowładne", "Gromowładne"], Nordic: ["Nordycki", "Nordycka", "Nordyckie", "Nordyckie"],
    "Ancient Nord": ["Starożytny nordycki", "Starożytna nordycka", "Starożytne nordyckie", "Starożytne nordyckie"], Falmer: ["Falmerski", "Falmerska", "Falmerskie", "Falmerskie"],
    Silver: ["Srebrny", "Srebrna", "Srebrne", "Srebrne"], Gold: ["Złoty", "Złota", "Złote", "Złote"], Chitin: ["Chitynowy", "Chitynowa", "Chitynowe", "Chitynowe"],
    Bonemold: ["Kościany", "Kościana", "Kościane", "Kościane"], Stalhrim: ["Stalhrimowy", "Stalhrimowa", "Stalhrimowe", "Stalhrimowe"],
    Dragonbone: { post: "ze smoczej kości" }, Dragonscale: { post: "ze smoczych łusek" }, Moonstone: { post: "z kamienia księżycowego" },
    Forsworn: { post: "Krzywoprzysięzców" }, Skyforge: { post: "z Podniebnej Kuźni" }, Dawnguard: { post: "Straży Świtu" }, Nightingale: { post: "Słowika" },
  },
  spells: {
    Flames: "Płomienie", Frostbite: "Odmrożenie", Sparks: "Iskry", Firebolt: "Ognisty pocisk", "Ice Spike": "Lodowy kolec", "Lightning Bolt": "Błyskawica",
    Fireball: "Kula ognista", "Ice Storm": "Lodowa burza", "Chain Lightning": "Wyładowanie łańcuchowe", Healing: "Leczenie", "Fast Healing": "Szybkie leczenie",
    "Healing Hands": "Uzdrawiający dotyk", "Close Wounds": "Zasklepienie ran", "Grand Healing": "Potężne leczenie", "Heal Other": "Uzdrowienie przyjaciela",
    "Lesser Ward": "Mniejsza ochrona", "Steadfast Ward": "Niezłomna ochrona", "Greater Ward": "Większa ochrona", "Turn Undead": "Odpędzanie nieumarłych",
    "Bane of the Undead": "Zguba nieumarłych", "Circle of Protection": "Krąg ochronny", "Guardian Circle": "Krąg strażniczy", "Vampiric Drain": "Wampiryczne wyssanie",
    "Arniel's Convection": "Konwekcja Arniela", "Conjure Familiar": "Przywołanie chowańca", "Conjure Flame Atronach": "Przywołanie atronacha ognia",
    "Bound Sword": "Spętany miecz", "Bound Bow": "Spętany łuk", Candlelight: "Płomień świecy", Oakflesh: "Dębowe ciało", Stoneflesh: "Kamienne ciało",
    Ironflesh: "Żelazne ciało", Ebonyflesh: "Ebonowe ciało", Clairvoyance: "Jasnowidzenie", Courage: "Odwaga", Calm: "Spokój", Fury: "Furia", Muffle: "Wyciszenie",
    Invisibility: "Niewidzialność", Paralyze: "Paraliż", Telekinesis: "Telekineza", Transmute: "Transmutacja", Detect: "Wykrycie", "Detect Life": "Wykrycie życia",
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
    Troll: "Troll", "Frost Troll": "Troll lodowy", Giant: "Olbrzym", Mammoth: "Mamut", Chaurus: "Chaurus", Spriggan: "Spriggan", Wolf: "Wilk", Bear: "Niedźwiedź",
    "Cave Bear": "Niedźwiedź jaskiniowy", Skeever: "Skeever", Mudcrab: "Błotny krab", Horker: "Horker", Wispmother: "Matka ogników", "Ice Wraith": "Lodowy upiór",
    "Flame Atronach": "Ognisty atronach", "Frost Atronach": "Mroźny atronach", "Storm Atronach": "Burzowy atronach", Dremora: "Dremora", Hagraven: "Wiedźmokruczyca",
    "Dwarven Sphere": "Krasnoludzka sfera", "Dwarven Spider": "Krasnoludzki pająk", "Dwarven Centurion": "Krasnoludzki centurion", Werewolf: "Wilkołak", Vampire: "Wampir",
    Skeleton: "Szkielet", Ghost: "Duch", Bandit: "Bandyta", Necromancer: "Nekromanta", Slaughterfish: "Rzeźnicza ryba", Elk: "Łoś", Deer: "Jeleń", Goat: "Koza", "Ice Wolf": "Lodowy wilk",
  },
};
