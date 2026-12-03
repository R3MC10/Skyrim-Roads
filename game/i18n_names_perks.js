/* i18n_names_perks.js: Polish names of perks (perks.js) and of foe archetypes (foeperks.js). Short, like a perk star's
   label; skill names inside are the official ones (Przywracanie, Retoryka, Skradanie, Kradzież). Loaded after i18n.js. */
(() => {
  if (typeof I18N === "undefined") return;
  const P = {
    // One-Handed
    Armsman: "Zbrojny", "Fighting Stance": "Postawa bojowa", Bladesman: "Szermierz", "Bone Breaker": "Łamacz kości", "Hack and Slash": "Siekanina",
    "Savage Strike": "Dziki cios", "Paralyzing Strike": "Paraliżujący cios", "Critical Charge": "Krytyczna szarża", "Dual Flurry": "Podwójny grad ciosów",
    "Twin Blades": "Bliźniacze ostrza", "Dual Savagery": "Podwójna dzikość", Duelist: "Pojedynkowicz",
    // Two-Handed
    "Champion's Stance": "Postawa czempiona", "Deep Wounds": "Głębokie rany", Skullcrusher: "Łamacz czaszek", Limbsplitter: "Rozłupywacz", "Devastating Blow": "Niszczycielski cios",
    Warmaster: "Mistrz wojny", "Great Critical Charge": "Wielka krytyczna szarża", Sweep: "Zamach", "Brute Force": "Brutalna siła", Headsman: "Kat", Unstoppable: "Niepowstrzymany",
    "Lid Breaker": "Łamacz wieka",
    // Archery
    Overdraw: "Mocny naciąg", "Critical Shot": "Krytyczny strzał", "Power Shot": "Potężny strzał", "Quick Shot": "Szybki strzał", Bullseye: "W dziesiątkę", "Eagle Eye": "Orle oko",
    "Steady Hand": "Pewna dłoń", "Hunter's Discipline": "Dyscyplina łowcy", Ranger: "Zwiadowca", "Hunter's Eye": "Oko łowcy", "Clean Kill": "Czyste zabicie",
    "Wind Reader": "Czytający wiatr", Skinner: "Skórnik", "Sky Hunter": "Łowca nieba", "Far Sight": "Dalekowidz",
    // Blocking
    "Quick Reflexes": "Szybki refleks", "Power Bash": "Potężne uderzenie tarczą", "Deadly Bash": "Zabójcze uderzenie tarczą", "Elemental Protection": "Ochrona przed żywiołami",
    "Deflect Arrows": "Odbijanie strzał", "Block Runner": "Taran", "Disarming Bash": "Rozbrajające uderzenie", "Shield Charge": "Szarża z tarczą", Guardian: "Strażnik",
    "Watch Drills": "Musztra straży",
    // Heavy Armor
    Juggernaut: "Kolos", "Well Fitted": "Dobrze dopasowany", Conditioning: "Zaprawa", "Reflect Blows": "Odbijanie ciosów", "Fists of Steel": "Stalowe pięści",
    Cushioned: "Amortyzacja", Unbowed: "Niezłomny", "Tower of Strength": "Wieża siły", Fortress: "Twierdza", "Drilled in Steel": "Wyćwiczony w stali",
    // Light Armor
    "Agile Defender": "Zwinny obrońca", "Custom Fit": "Szyte na miarę", Unhindered: "Bez przeszkód", "Wind Walker": "Wędrowiec wiatru", "Deft Movement": "Zręczne ruchy",
    "Light Step": "Lekki krok", "Fleet Foot": "Chyży", Riposte: "Riposta", "Ward Weave": "Tkanina ochronna",
    // Medium Armor
    "Chain Drills": "Musztra w kolczudze", Layered: "Warstwy", "Balanced Load": "Wyważony ciężar", "Steady Stance": "Pewna postawa", "Quick Buckles": "Szybkie sprzączki",
    Riveted: "Nitowany", "Glancing Blows": "Ciosy po skosie", "Ranger's Mail": "Kolczuga zwiadowcy", "Battle Hardened": "Zahartowany w boju",
    // Spear
    "Long Reach": "Długi zasięg", Impale: "Nadzianie", Phalanx: "Falanga", "Keep Away": "Trzymaj dystans", "Spear Wall": "Ściana włóczni", Skewer: "Na rożen", Lance: "Kopia",
    "Pinning Strike": "Przyszpilenie", "Dragon Spear": "Smocza włócznia",
    // Hand-to-Hand
    "Iron Fists": "Żelazne pięści", Knockout: "Nokaut", Flurry: "Grad ciosów", Brawler: "Zabijaka", "Iron Body": "Żelazny korpus", Uppercut: "Podbródkowy",
    "Pressure Points": "Punkty nacisku", Counterpunch: "Kontra", "Dragon Fist": "Smocza pięść",
    // Unarmored
    "Monk's Grace": "Gracja mnicha", Dodge: "Unik", "Iron Skin": "Żelazna skóra", "Light Body": "Lekkie ciało", Deflection: "Odbicie", "Flowing Water": "Płynąca woda",
    "Empty Mind": "Pusty umysł", "Shadow Robe": "Szata cienia", "Perfect Form": "Doskonała forma",
    // Destruction
    "Novice Destruction": "Zniszczenie: nowicjusz", "Apprentice Destruction": "Zniszczenie: uczeń", "Adept Destruction": "Zniszczenie: adept", "Expert Destruction": "Zniszczenie: ekspert",
    "Master Destruction": "Zniszczenie: mistrz", "Augmented Flames": "Wzmocnione płomienie", "Augmented Frost": "Wzmocniony mróz", "Augmented Shock": "Wzmocnione porażenie",
    Impact: "Uderzenie", "Intense Flames": "Intensywne płomienie", "Deep Freeze": "Głęboki mróz", Disintegrate: "Dezintegracja", "Rune Master": "Mistrz run",
    "Destruction Dual Casting": "Zniszczenie: podwójne rzucanie", "Storm Walls": "Ściany burzy", "Kindle Ally": "Rozpalenie sojusznika", "Searing Aegis": "Palący puklerz",
    // Restoration
    "Novice Restoration": "Przywracanie: nowicjusz", "Apprentice Restoration": "Przywracanie: uczeń", "Adept Restoration": "Przywracanie: adept", "Expert Restoration": "Przywracanie: ekspert",
    "Master Restoration": "Przywracanie: mistrz", Regeneration: "Regeneracja", Recovery: "Powrót do sił", Respite: "Wytchnienie", Necromage: "Nekromag",
    "Ward Absorb": "Pochłanianie osłoną", "Ward Mender": "Naprawa osłony", "Avoid Death": "Uniknięcie śmierci", "Restoration Dual Casting": "Przywracanie: podwójne rzucanie",
    Pilgrim: "Pielgrzym", "Town Regular": "Bywalec miasta", "Guardian's Light": "Światło strażnika", "Selfless Healer": "Bezinteresowny uzdrowiciel", "Ward Bearer": "Nosiciel osłony",
    // Alteration
    "Novice Alteration": "Przemiana: nowicjusz", "Apprentice Alteration": "Przemiana: uczeń", "Adept Alteration": "Przemiana: adept", "Expert Alteration": "Przemiana: ekspert",
    "Master Alteration": "Przemiana: mistrz", "Mage Armor": "Pancerz maga", "Magic Resistance": "Odporność na magię", Stability: "Stabilność", Atronach: "Atronach",
    "Alteration Dual Casting": "Przemiana: podwójne rzucanie", "Elemental Skin": "Skóra żywiołów", "Quickened Casting": "Przyspieszone rzucanie", "Stone Within": "Kamień w sercu",
    Shieldbearer: "Tarczownik",
    // Conjuration
    "Novice Conjuration": "Przywołanie: nowicjusz", "Apprentice Conjuration": "Przywołanie: uczeń", "Adept Conjuration": "Przywołanie: adept", "Expert Conjuration": "Przywołanie: ekspert",
    "Master Conjuration": "Przywołanie: mistrz", Summoner: "Przywoływacz", "Elemental Potency": "Moc żywiołów", "Twin Souls": "Bliźniacze dusze", Atromancy: "Atromancja",
    Necromancy: "Nekromancja", "Dark Souls": "Mroczne dusze", "Soul Stealer": "Złodziej dusz", "Gate Breaker": "Łamacz bram", "Oblivion Binding": "Więź z Otchłanią",
    "Summoner's Bond": "Więź przywoływacza", "Bound Brothers": "Spętani bracia",
    // Illusion
    "Novice Illusion": "Iluzja: nowicjusz", "Apprentice Illusion": "Iluzja: uczeń", "Adept Illusion": "Iluzja: adept", "Expert Illusion": "Iluzja: ekspert", "Master Illusion": "Iluzja: mistrz",
    Animage: "Animag", "Kindred Mage": "Pokrewny mag", "Quiet Casting": "Ciche rzucanie", "Master of the Mind": "Mistrz umysłu", "Hypnotic Gaze": "Hipnotyczne spojrzenie",
    "Aspect of Terror": "Oblicze grozy", Rage: "Wściekłość", "Voice of Command": "Głos rozkazu", "Inspiring Presence": "Inspirująca obecność",
    // Sneak
    Stealth: "Ukrycie", Backstab: "Cios w plecy", "Deadly Aim": "Zabójczy cel", "Assassin's Blade": "Ostrze skrytobójcy", "Light Foot": "Lekka stopa", "Shadow Warrior": "Wojownik cienia",
    "Muffled Movement": "Stłumione ruchy", "Silent Roll": "Cichy przewrót", Silence: "Cisza", "Shadow Dancer": "Tancerz cieni", "Assassin's Mark": "Znak skrytobójcy",
    Vanish: "Zniknięcie", Stalker: "Tropiciel", "Silent Roads": "Ciche drogi", "Shadow Paths": "Ścieżki cienia", "Owl Eyes": "Sowie oczy", "First Move": "Pierwszy ruch",
    "Trap Sense": "Wyczucie pułapek", "Patient Shadow": "Cierpliwy cień",
    // Lockpicking
    "Novice Locks": "Zamki: nowicjusz", "Apprentice Locks": "Zamki: uczeń", "Adept Locks": "Zamki: adept", "Expert Locks": "Zamki: ekspert", "Master Locks": "Zamki: mistrz",
    "Golden Touch": "Złoty dotyk", "Treasure Hunter": "Łowca skarbów", Unbreakable: "Niezniszczalny", "Quick Hands": "Szybkie ręce", "Wax Key": "Woskowy klucz",
    "Lucky Draw": "Szczęśliwy traf", "Wayfarer's Nose": "Nos wędrowca", "Keen Searcher": "Bystry poszukiwacz",
    // Pickpocket
    "Light Fingers": "Lekkie palce", "Night Thief": "Nocny złodziej", Cutpurse: "Rzezimieszek", "Extra Pockets": "Dodatkowe kieszenie", Misdirection: "Odwrócenie uwagi",
    Keymaster: "Klucznik", "Perfect Touch": "Doskonały dotyk", Nimble: "Zwinne palce",
    // Mercantile
    Haggling: "Targowanie się", "Master Trader": "Mistrz handlu", Investor: "Inwestor", Allure: "Urok", "Bargain Hunter": "Łowca okazji", "Trade Routes": "Szlaki handlowe",
    "Horse Trader": "Handlarz koni", "Deep Pockets": "Głębokie kieszenie", "Estate Income": "Dochód z majątku",
    // Speech
    Persuasion: "Perswazja", Intimidation: "Zastraszanie", Bribery: "Przekupstwo", "Silver Tongue": "Srebrny język", "Commanding Voice": "Rozkazujący głos", Inspiring: "Natchnienie",
    Leadership: "Przywództwo", "Battle Tutor": "Nauczyciel walki", "Shield-Brother": "Brat tarczy", "Talk Down": "Uspokajająca mowa", Orator: "Mówca", "Smooth Talker": "Gładkie słówka",
    "Good Ear": "Dobry słuch",
    // Etiquette
    "Courtly Manners": "Dworskie maniery", "Noble Friends": "Szlachetni przyjaciele", Diplomat: "Dyplomata", "Good Host": "Dobry gospodarz", "Favour of the Court": "Łaska dworu",
    Pardon: "Ułaskawienie", "Thane's Guard": "Straż tana", Noblesse: "Szlachectwo", "Court Wizard": "Nadworny mag", "Local Hero": "Miejscowy bohater", "Landed Thane": "Tan z ziemią",
    // Streetwise
    "Rumour Monger": "Plotkarz", "Underworld Contacts": "Kontakty w półświatku", "Alley Cat": "Uliczny kocur", "Dirty Fighting": "Nieczysta walka", "Fence Network": "Sieć paserów",
    Lookout: "Czujka", "Gutter Luck": "Rynsztokowe szczęście", Kingpin: "Herszt", "Night Owl": "Nocny marek", "Road Wise": "Obeznany z drogą",
    // Athletics
    "Long Strider": "Długi krok", "Second Wind": "Drugi oddech", Marathon: "Maraton", Endurance: "Wytrzymałość", "Pack Mule": "Juczny muł", "Runner's High": "Euforia biegacza",
    Trailblazer: "Pionier", "Iron Lungs": "Żelazne płuca", Tireless: "Niestrudzony", Woodsman: "Leśnik", "Battle Rhythm": "Rytm bitwy", Sprinter: "Sprinter",
    // Acrobatics
    "Sure-Footed": "Pewny krok", Evasion: "Unikanie", Roll: "Przewrót", "Cat Fall": "Koci upadek", Tumbler: "Akrobata", "Leap Attack": "Atak z wyskoku", "Wall Runner": "Biegacz po murach",
    Untouchable: "Nietykalny", "Feather Step": "Piórkowy krok", "Quick Start": "Szybki start", "Blade Dancer": "Tancerz ostrzy",
    // Smithing
    "Steel Smithing": "Kowalstwo stali", "Arcane Blacksmith": "Tajemny kowal", "Elven Smithing": "Kowalstwo elfie", "Dwarven Smithing": "Kowalstwo krasnoludzkie",
    "Advanced Armors": "Zaawansowane pancerze", Prospector: "Poszukiwacz rud", "Orcish Smithing": "Kowalstwo orkowe", "Ebony Smithing": "Kowalstwo ebonowe",
    "Daedric Smithing": "Kowalstwo daedryczne", "Glass Smithing": "Kowalstwo szklane", "Dragon Armor": "Smoczy pancerz", "Whetstone Master": "Mistrz osełki", Carpenter: "Cieśla",
    // Enchanting
    Enchanter: "Zaklinacz", "Soul Squeezer": "Wyciskacz dusz", "Soul Siphon": "Syfon dusz", "Fire Enchanter": "Zaklinacz ognia", "Frost Enchanter": "Zaklinacz mrozu",
    "Storm Enchanter": "Zaklinacz burzy", "Insightful Enchanter": "Wnikliwy zaklinacz", "Corpus Enchanter": "Zaklinacz ciała", "Extra Effect": "Dodatkowy efekt",
    "Deep Charge": "Głęboki ładunek", Jeweller: "Jubiler", "Warding Enchanter": "Zaklinacz osłon", "Hex Enchanter": "Zaklinacz klątw", "Rune Smith": "Kowal run",
    // Alchemy
    Physician: "Lekarz", Benefactor: "Dobroczyńca", Experimenter: "Eksperymentator", Poisoner: "Truciciel", "Concentrated Poison": "Skoncentrowana trucizna", Purity: "Czystość",
    Angler: "Wędkarz", "Line Sense": "Czucie żyłki", "Deep Waters": "Głębokie wody", Snakeblood: "Wężowa krew", "Field Medic": "Polowy medyk", Forager: "Zbieracz",
    Wildcrafter: "Znawca dziczy", "Master Alchemist": "Mistrz alchemii",
    // Mysticism
    "Telekinetic Ward": "Telekinetyczna osłona", "Spell Reflection": "Odbicie zaklęć", "Dispel Aura": "Aura rozproszenia", "Mystic Focus": "Mistyczne skupienie",
    "Soul Harvest": "Żniwo dusz", "Astral Sight": "Astralny wzrok", "Spirit Link": "Więź duchowa", "Soul Tether": "Uwięź duszy", "Magicka Siphon": "Syfon magii",
    // foe archetypes (foeperks.js)
    Warrior: "Wojownik", "Two-hander": "Dwuręczny", Archer: "Łucznik", Assassin: "Skrytobójca", "Fire mage": "Mag ognia", "Frost mage": "Mag mrozu", "Storm mage": "Mag burzy",
    Necromancer: "Nekromanta", "Battle healer": "Uzdrowiciel bitewny",
  };
  const src = {};
  if (typeof PERKS !== "undefined" && PERKS.BY_ID) for (const [id, p] of Object.entries(PERKS.BY_ID)) if (p && p.name) src[id] = p.name;
  I18N_NAMES_PUT("perk", P, { src });
  // every perk under its id, whoever translated it
  const m = {}; for (const [id, en] of Object.entries(src)) { const pl = (I18N.trLoad || I18N.tr)(en); if (pl) m[id] = pl; } I18N.names("perk", m);
})();
