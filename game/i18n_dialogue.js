/* i18n_dialogue.js: Polish translations (full-translation batch). Owned by one translator batch; see the guide at the top of i18n.js.
   NPC talk and the living world: followers (gear, tactics, spells, styles), rumours and the inn, town events and festivals,
   great world events (dragons, Daedric gates, fairs), the tourney, halls and visits, dragon priests, NPC tasks, encounters,
   guards and greetings. Place names are left to the places batch (i18n_places.js), item and book names to theirs.
   Loaded BEFORE i18n.js: exact lines go in I18N_EXTRA.words, sentences with names/numbers in I18N_STORY.pats. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
I18N_EXTRA.words = I18N_EXTRA.words || {};
(() => {
  const W = I18N_EXTRA.words;
  /* names that read the same in Polish (people, gods, Daedric princes, dragon priests): listed so the audit knows they're done */
  for (const n of ["Akatosh", "Arkay", "Dibella", "Julianos", "Kynareth", "Mara", "Stendarr", "Talos", "Zenithar", "Malacath", "Mephala", "Molag Bal", "Namira",
    "Peryite", "Sanguine", "Sheogorath", "Vaermina", "Clavicus Vile", "Hermaeus Mora", "Konahrik", "Krosis", "Hevnoraak", "Morokei", "Nahkriin", "Otar", "Rahgot",
    "Vokun", "Volsung", "Valthume", "Faendal", "Meeko", "Sven", "Adrianne", "Aela", "Athis", "Benor", "Bolli", "Brina", "Camilla", "Dravynea", "Eorlund", "Erik",
    "Farkas", "Gerdur", "Giraud", "Hroki", "Hrolfdir", "Hulda", "Karita", "Lami", "Lisette", "Lurbuk", "Mikael", "Mjoll", "Nilsine", "Njada", "Onmund", "Ragnvald",
    "Talsgar", "Torvar", "Uthgerd", "Ysolda", "Brelyna Maryon", "Teldryn Sero", "Vals Veran", "Volkihar", "Agnar Crow-Feet", "Annekke Crag-Jumper", "Dremora Kynreeve"])
    if (!(n in W)) W[n] = n;

  Object.assign(W, {
    // ---- followers: styles (followers2.js), tactics (followerai.js), the follower tab
    "Sword and shield, heavy armor.": "Miecz i tarcza, ciężki pancerz.", "Big two-handed weapons, heavy armor.": "Wielka broń dwuręczna, ciężki pancerz.",
    "Bow first, light armor, quiet feet.": "Najpierw łuk, lekki pancerz, ciche kroki.", "A blade in one hand, fire in the other.": "Ostrze w jednej ręce, ogień w drugiej.",
    "Daggers, sneak attacks, light armor.": "Sztylety, ataki z ukrycia, lekki pancerz.", "Destruction spells, wards and healing.": "Czary Zniszczenia, osłony i leczenie.",
    "Summons and the dead, a little fire.": "Przywołańce i umarli, trochę ognia.", "Keeps you standing: heals and wards.": "Trzyma cię na nogach: leczy i osłania.",
    "They fight their own way, by their style.": "Walczą po swojemu, w swoim stylu.", "Let them decide": "Niech sami zdecydują", Aggressive: "Agresywnie", Defensive: "Obronnie", Ranged: "Z dystansu",
    "Front row. Power attacks and damage spells first, heal only when it's bad.": "Pierwszy rząd. Najpierw potężne ataki i czary bojowe, leczenie tylko, gdy jest źle.",
    "Front row and draws blows. Guards, steps in front of you when you're hurt, armor spells.": "Pierwszy rząd, ściąga na siebie ciosy. Trzyma gardę, zasłania cię, gdy jesteś ranny, rzuca czary pancerza.",
    "Back row. Heals and wards you and the party first, then fights.": "Tylny rząd. Najpierw leczy i osłania ciebie i drużynę, potem walczy.",
    "Back row. Bow or spells from a distance, never steps in front of you.": "Tylny rząd. Łuk albo czary z daleka, nigdy nie staje przed tobą.",
    "Front row: takes blows meant for you": "Pierwszy rząd: przyjmuje ciosy wymierzone w ciebie", "Back row: draws fewer blows": "Tylny rząd: ściąga mniej ciosów",
    "Save potions for emergencies": "Zostawiaj mikstury na czarną godzinę", "No follower.": "Brak towarzysza.", "Not with a two-handed weapon.": "Nie z bronią dwuręczną.",
    "Only one-handed weapons fit in the left hand.": "W lewej ręce mieści się tylko broń jednoręczna.", "They can't wear that.": "Nie mogą tego nosić.", "They don't have that.": "Nie mają tego.",
    "They only have one of those.": "Mają tylko jeden taki.", "Taken off.": "Zdjęte.", "Keep quest items yourself.": "Przedmioty z zadań zatrzymaj u siebie.",
    "Their pack is empty. Give them gear from yours.": "Ich plecak jest pusty. Daj im coś ze swojego.", "Nothing in your pack they could use.": "W twoim plecaku nie ma nic, czego mogliby użyć.",
    "Join the College of Winterhold first.": "Najpierw wstąp do Akademii w Zimowej Twierdzy.", "Join the Companions in Jorrvaskr first.": "Najpierw dołącz do Towarzyszy w Jorrvaskr.",
    "No such style.": "Nie ma takiego stylu.", "Whose pack": "Czyj plecak", "Spells they know": "Czary, które znają", "Teach": "Naucz", "Teach from your pack": "Naucz z twojego plecaka",
    "They don't know any spells. Teach them from a spell tome below.": "Nie znają żadnych czarów. Naucz ich z księgi czarów poniżej.",
    "No spell tomes in your pack. Court wizards sell them.": "W plecaku nie masz ksiąg czarów. Sprzedają je nadworni magowie.",
    "That's not a spell.": "To nie jest czar.", "That's not a spell tome.": "To nie jest księga czarów.", "won't cast": "nie rzuci", Use: "Używaj", "Don't use": "Nie używaj",
    "· not used in fights": "· nieużywany w walce", "(They won't use it in fights.)": "(Nie użyją tego w walce.)", "(sneak attack)": "(atak z ukrycia)", ", staggers it": ", ogłusza go",
    // ---- rumours and the inn (rumours.js, livingworld.js)
    Rumours: "Plotki", Tasks: "Zadania", New: "Nowe", "Word around Skyrim": "Wieści ze Skyrim", "Hero of the hold": "Bohater krainy", "Familiar face": "Znajoma twarz", Thane: "Tan",
    "Ask innkeepers what's new, or chat with the locals in the streets. Rumours put a mark on your map and last about a day and a half. Most are true. Some aren't.":
      "Pytaj karczmarzy, co słychać, albo zagaduj mieszkańców na ulicach. Plotka stawia znacznik na mapie i trwa około półtora dnia. Większość jest prawdziwa. Niektóre nie.",
    "What you've done gets around. Friends of a hold get 3% off in its shops, heroes 6%. Crimes drag your name down.":
      "Wieści o twoich czynach się rozchodzą. Przyjaciele krainy mają 3% zniżki w jej sklepach, bohaterowie 6%. Przestępstwa psują ci opinię.",
    "A guard off duty": "Strażnik po służbie", "The locals": "Miejscowi", "Someone's missing": "Ktoś zaginął", "Over a drink": "Przy kuflu", "Just talk": "Zwykła pogawędka",
    "They haven't heard anything worth telling.": "Nie słyszeli nic, co warto powtórzyć.", "Nothing much is going on that way.": "W tamtą stronę niewiele się dzieje.",
    "Closed. Back in the morning (08:00).": "Zamknięte. Wracamy rano (8:00).", Knock: "Zapukaj", "You knocked, and they let you in.": "Zapukałeś i cię wpuścili.",
    "Night Owl: no extra charge.": "Nocny Marek: bez dopłaty.", "Shutters close as you pass": "Okiennice zamykają się, gdy przechodzisz",
    "Settle your bounty first, then make amends.": "Najpierw spłać nagrodę za głowę, potem napraw krzywdy.", Whispered: "Szeptane", "Find the camp": "Znajdź obóz", "Search for them": "Szukaj ich",
    "a Barrow Lord": "władca kurhanu", "a Khajiit trader": "khajiicki kupiec", "a Nord fur trader": "nordycki handlarz futrami", "Forsworn raiders": "napastnicy Wiarołomców",
    "the Grey Pack": "Szara Wataha", "the Lantern Draugr": "Draugr z Latarnią", "the miller's boy": "syn młynarza", "the Pale Watcher": "Blady Strażnik", "the Restless Wight": "Niespokojna Zjawa",
    "Bjartur Half-Ear": "Bjartur Półucho", "Grandmother Bear": "Babcia Niedźwiedzica", "Old Scar": "Stara Blizna", "Old Thrynn": "Stary Thrynn", "Red Hilda": "Ruda Hilda",
    "Mjoll the Black": "Mjoll Czarna", "Sorli the Grim": "Sorli Ponury", "Sorli the Black": "Sorli Czarny", "Ulf Two-Knives": "Ulf Dwa Noże", "Grisvar One-Eye": "Grisvar Jednooki",
    "Hjorunn Iron-Tooth": "Hjorunn Żelazny Ząb", "Kematu the Raider": "Kematu Najeźdźca", "Mad Hroki": "Szalony Hroki", "Red Ulfgar": "Rudy Ulfgar",
    "Aela the Huntress": "Aela Łowczyni", "Mjoll the Lioness": "Mjoll Lwica", "Borgakh the Steel Heart": "Borgakh Stalowe Serce",
    // ---- NPC tasks (npctasks.js)
    "A black shrine on the road": "Czarna kapliczka przy drodze", "The innkeeper (company commission)": "Karczmarz (zlecenie kompanii)", "Task given up.": "Porzucono zadanie.",
    "That task is already over.": "To zadanie już się skończyło.", "This one can't be given up.": "Tego nie da się porzucić.", "The innkeeper": "Karczmarz", "Travellers on the road": "Podróżni na drodze",
    Townsfolk: "Mieszkańcy", "The Jarl's steward": "Zarządca jarla", "A worried local": "Zmartwiony mieszkaniec", "Escort a caravan": "Eskortuj karawanę", "its haunts": "jego kryjówek",
    // ---- guards and town life (immerse.js)
    "Citizen.": "Obywatelu.", "Everything's in order.": "Wszystko w porządku.", "No lollygaggin'.": "Bez obijania się.", "Shor's bones, it's cold.": "Na kości Shora, ale zimno.",
    General: "Ogólne", "Gold now": "Złoto teraz", "Move the pick, then hold": "Ustaw wytrych, potem przytrzymaj", Turn: "Obróć",
    ". If the lock stops turning, let go before the pick snaps.": ". Jeśli zamek przestanie się obracać, puść, zanim wytrych pęknie.",
    // ---- encounters (encounters.js)
    "Ragnar the Red, perhaps?": "Może „Ragnar Rudy”?", "Tale of the Tongues?": "„Opowieść o Językach”?", "The Age of Aggression?": "„Era agresji”?",
    "The Dragonborn Comes, if you're brave enough": "„Smocze Dziecię nadchodzi”, jeśli masz odwagę", "Someone in": "Ktoś z", "wants a word. With our fists.": "chce zamienić słowo. Na pięści.",
    "You've made the wrong people angry.": "Wkurzyłeś nie tych ludzi, co trzeba.", "They give you a": "Dają ci", "You get a": "Dostajesz", "You take a": "Bierzesz", Wildmane: "Dzika Grzywa",
    "Stand and fight": "Stań do walki", "Shelter behind a boulder": "Schowaj się za głazem", "Shout it apart": "Rozbij to okrzykiem",
    // ---- festivals and the calendar (festivals.js, wevents.js)
    "The dead walk thicker at night. Undead on the roads after dark, and they carry more gold.": "Nocą umarli chodzą gęściej. Po zmroku na drogach są nieumarli i noszą więcej złota.",
    "Snow and blizzards sweep all of Skyrim, even the south. Hot Fish Soup helps; carriages don't care.": "Śnieg i zamiecie obejmują cały Skyrim, nawet południe. Pomaga gorąca zupa rybna; wozom to nie przeszkadza.",
    "Skyrim celebrates the new year. Inn rooms are free, and every innkeeper has a gift for you once a day.": "Skyrim świętuje nowy rok. Pokoje w karczmach są darmowe, a każdy karczmarz raz dziennie ma dla ciebie prezent.",
    "Long days and fairs. Shops sell 10% cheaper, and the Arena is packed.": "Długie dni i jarmarki. Sklepy sprzedają o 10% taniej, a Arena pęka w szwach.",
    "The innkeeper hands you a steaming bowl of Vegetable Soup and 50 gold. Happy New Life!": "Karczmarz podaje ci parującą miskę zupy warzywnej i 50 złota. Szczęśliwego Nowego Życia!",
    Frostwalker: "Mrozochodzący", Reveler: "Biesiadnik",
    // ---- world events (worldevents.js, greatevents.js, wevents.js)
    "Archery contest": "Zawody łucznicze", "Haggling contest": "Zawody w targowaniu się", "Lead the songs": "Prowadź śpiewy", "Harvest's End": "Koniec Żniw", "Heart's Day": "Dzień Serca",
    "Second Planting": "Drugie Sadzenie", "The Merchants' Festival": "Święto Kupców", "Daedric invasion": "Inwazja daedr", "Dragon migration": "Wędrówka smoków",
    "Nothing is happening right now.": "Na razie nic się nie dzieje.", "No such contest.": "Nie ma takich zawodów.", Browse: "Przeglądaj", "Join in": "Dołącz", Sold: "Sprzedane",
    "Hunt a dragon": "Zapoluj na smoka", "· the young ones come for heroes under level 22": "· młode przylatują do bohaterów poniżej 22. poziomu",
    "Blood dragon": "Smok krwi", "Frost dragon": "Smok mrozu", "Elder dragon": "Starszy smok", "Young dragon": "Młody smok", "Migrating dragon": "Wędrowny smok",
    Dragonwatcher: "Smoczy Strażnik", "Festival Favourite": "Ulubieniec Festynu", Gatecloser: "Zamykacz Bram", "and the title Dragonwatcher": "i tytuł Smoczy Strażnik",
    "and the title Festival Favourite": "i tytuł Ulubieniec Festynu", "(the whole North cheered!)": "(cała Północ wiwatowała!)", "Sigil Stone": "Kamień pieczęci", "Your points:": "Twoje punkty:",
    "Dragon Bone": "Smocza kość", "Dragon Scales": "Smocze łuski", "an extra dragon soul": "dodatkowa smocza dusza",
    "Morning Star": "Gwiazda Poranna", "Sun's Dawn": "Wschód Słońca", "First Seed": "Pierwszy Siew", "Rain's Hand": "Ręka Deszczu", "Second Seed": "Drugi Siew", Midyear: "Połowa Roku",
    "Sun's Height": "Szczyt Słońca", "Last Seed": "Ostatni Siew", Hearthfire: "Domowe Ognisko", Frostfall: "Pierwsze Mrozy", "Sun's Dusk": "Zmierzch Słońca", "Evening Star": "Gwiazda Wieczorna",
    // ---- the tourney (tourney.js, tourneyui.js)
    "The Grand Arena week": "Tydzień Wielkiej Areny", "Archery / Sneak": "Łucznictwo / Skradanie", "· got away ·": "· uciekł ·", ", a new best this week": ", nowy rekord tygodnia",
    "Jarl's housecarl": "Huskarl jarla", "Sellsword champion": "Czempion najemników", "Tourney knight": "Rycerz turniejowy", "Your best:": "Twój najlepszy wynik:",
    "A gilded hilt and a blunt parade edge. For processions, not battles.": "Złocona rękojeść i tępe paradne ostrze. Na procesje, nie na bitwy.",
    "A wreath of wheat and snowberries, woven by the fair's judges.": "Wieniec z pszenicy i śnieżnych jagód, upleciony przez sędziów jarmarku.",
    "Waxed against the spray of Lake Honrich. The hook on the brim is real.": "Woskowany przed bryzgami jeziora Honrich. Haczyk na rondzie jest prawdziwy.",
    "Carved with stags and pine. Shoots no better than a hunting bow, but looks far better doing it.": "Rzeźbiony w jelenie i sosny. Strzela nie lepiej niż łuk myśliwski, ale wygląda przy tym o wiele lepiej.",
    "Silver-banded and too pretty to hit anything with.": "Okuty srebrem i zbyt ładny, żeby czymkolwiek nim uderzyć.",
    "Straw and painted leather. Everyone in Solitude knows the face.": "Słoma i malowana skóra. Każdy w Samotni zna tę twarz.",
    "Pale silver set with a chip of ice-blue glass.": "Blade srebro z odpryskiem lodowobłękitnego szkła.",
    "Notched by a hundred Pit fights. The crowd chants your name when you carry it.": "Wyszczerbiony w stu walkach w Jamie. Tłum skanduje twoje imię, gdy go nosisz.",
    // ---- the crafting fair and recipe scrolls (craftfair.js)
    "Ancient Nord Smithing": "Kowalstwo starożytnych Nordów", "Forsworn Crafts": "Rzemiosło Wiarołomców", "Skyforge Steel": "Stal z Niebiańskiej Kuźni", "Dragon Smithing": "Kowalstwo smocze",
    "Found in old Nordic barrows.": "Znajdziesz je w starych nordyckich kurhanach.", "Carried by Forsworn in the Reach.": "Noszą je Wiarołomcy w Pasmie.",
    "Eorlund Gray-Mane sells it at the Skyforge in Whiterun.": "Sprzedaje je Eorlund Szara Grzywa w Niebiańskiej Kuźni w Białej Grani.", "Very rare. Only the strongest foes carry it.": "Bardzo rzadkie. Noszą je tylko najsilniejsi wrogowie.",
    "Special recipes come from recipe scrolls found in the world. Read one from your pack to learn it.": "Specjalne przepisy pochodzą ze zwojów znalezionych w świecie. Przeczytaj taki zwój z plecaka, żeby się nauczyć.",
    "That isn't a recipe.": "To nie jest przepis.", "Only gear you forged yourself can carry your name for it.": "Twoje imię na przedmiocie może nosić tylko to, co sam wykułeś.",
    // ---- halls and the clan hall (halls.js, hall.js), visits (visits.js), bounties (bounty.js)
    "Hall shrine": "Kapliczka w siedzibie", "Hall trophies": "Trofea siedziby", "Bear-fur rug": "Dywan z niedźwiedziej skóry", "Carved high seat": "Rzeźbiony tron", "Hold banners": "Sztandary krain",
    "Iron candelabras": "Żelazne kandelabry", "Weapon rack": "Stojak na broń", "Woven tapestry": "Tkany gobelin", "Shop counter": "Lada sklepowa", Shopkeeper: "Sklepikarz", Storage: "Magazyn",
    Built: "Zbudowane", Improved: "Ulepszone", "No such thing.": "Nie ma czegoś takiego.", "Not working here.": "Tu nie pracuje.", "Hall Builder": "Budowniczy Siedziby",
    "Rested: skills improve 5%": "Wypoczęty: umiejętności rosną o 5%", "Well Rested: skills improve 10%": "Dobrze wypoczęty: umiejętności rosną o 10%",
    "You warm yourself by the fire and patch your wounds. Fully healed.": "Grzejesz się przy ogniu i opatrujesz rany. W pełni uleczony.",
    "The builders only take building materials.": "Budowniczowie przyjmują tylko materiały budowlane.", "The shared chest opens when the hall becomes a Mead Hall.": "Wspólna skrzynia otworzy się, gdy siedziba stanie się Miodosalą.",
    "That can't go in the chest (stolen or improved things stay with you).": "Tego nie da się włożyć do skrzyni (rzeczy kradzione i ulepszone zostają przy tobie).",
    "Choose how much to give.": "Wybierz, ile dać.", "Choose how much gold.": "Wybierz, ile złota.", "Carved over the door.": "Wyryte nad drzwiami.", "You scrape the words off the door.": "Zeskrobujesz napis z drzwi.",
    "That's bound to you.": "To jest z tobą związane.", "You can't give stolen goods. The guards check deliveries.": "Nie możesz dawać kradzionych rzeczy. Straż sprawdza dostawy.",
    "That gift isn't for you.": "Ten prezent nie jest dla ciebie.", "Write something first.": "Najpierw coś napisz.", "It's in your chest.": "Leży w twojej skrzyni.", "a note": "liścik",
    Roadwarden: "Strażnik Traktu", Delver: "Grotołaz", "Master Brewer": "Mistrz Piwowar", "Jarl's Hand": "Ręka Jarla",
    // ---- dragon priests (priests.js)
    "Cheaper Alteration": "Tańsza Przemiana", "Cheaper Conjuration": "Tańsze Przywołanie", "Cheaper Destruction": "Tańsze Zniszczenie", "Cheaper Illusion": "Tańsza Iluzja",
    "Cheaper Restoration": "Tańsze Przywrócenie", "Fortify Alchemy": "Wzmocnienie alchemii", "Fortify Archery": "Wzmocnienie łucznictwa", "Fortify Magicka Regen": "Wzmocnienie odnowy magii",
    "Immune to disease and poison": "Odporność na choroby i trucizny", "Resist Fire, Frost and Shock": "Odporność na ogień, mróz i porażenie", "Konahrik's wrath": "Gniew Konahrika",
    "Wooden Mask": "Drewniana maska", "the Wooden Mask": "Drewniana maska",
    // ---- foes' roles in a group (names.js), already Polish in the game's list
    Siepacz: "Siepacz", Strzelec: "Strzelec", Tarczownik: "Tarczownik", Czarownik: "Czarownik", Uzdrowiciel: "Uzdrowiciel", Odrastacz: "Odrastacz",
  });
})();

/* sentences with names and numbers in them */
if (typeof I18N_STORY !== "undefined") I18N_STORY.pats.push(
  // followers
  ["{name} · {hp}/{mx} health · hits ~{d} · armor {a} · goes down instead of dying", "{name} · {hp}/{mx} zdrowia · zadaje ~{d} · pancerz {a} · pada zamiast ginąć"],
  ["{name} can't carry that much ({w}/{c}).", "{name} nie uniesie tyle ({w}/{c})."], ["{name} can't learn {spell} yet: {why}.", "{name} nie może jeszcze nauczyć się czaru {spell}: {why}."],
  ["needs {school} {n} for a {tier} spell (has {have})", "potrzeba: {school} {n} do czaru poziomu {tier} (ma {have})"],
  ["{name} casts {spell} (blows hurt them {n}% less)", "{name} rzuca {spell} (ciosy ranią ich o {n}% słabiej)"], ["{name} casts {spell} on you: +{n} armor", "{name} rzuca na ciebie {spell}: +{n} pancerza"],
  ["{name} raises {spell} around you (soaks {n} magic)", "{name} wznosi wokół ciebie {spell} (pochłania {n} magii)"], ["{name} heals you +{n}", "{name} leczy cię +{n}"],
  ["Main skills: {list}.", "Główne umiejętności: {list}."], ["They pick perks from these trees by themselves.", "Sami wybierają atuty z tych drzew."],
  ["{n} perks taken · {k} waiting (they spend them themselves as soon as they can)", "Wzięte atuty: {n} · czeka: {k} (wydają je sami, gdy tylko mogą)"],
  ["{name} puts on their best kit.", "{name} zakłada najlepszy sprzęt."], ["{name} wears this now.", "{name} teraz to nosi."], ["{name} has nothing in that slot", "{name} nie ma nic w tym miejscu"],
  ["{name} will drink potions when needed.", "{name} będzie pić mikstury, gdy trzeba."], ["{name} will keep potions for emergencies.", "{name} zachowa mikstury na czarną godzinę."],
  ["{name} will fight as a {style} now and rethinks their perks.", "{name} walczy teraz jako {style} i przemyśla swoje atuty."],
  ["{n}/{m} XP to level {l}", "{n}/{m} PD do poziomu {l}"], ["Compared with {item} (worn now)", "W porównaniu z: {item} (noszone teraz)"], ["Give all ({n})", "Daj wszystko ({n})"],
  ["Here in {place}:", "Tutaj, w: {place}:"], ["Lv {n}", "Poz. {n}"],
  ["Their load: {w}/{c} · potions they carry are drunk when they're badly hurt · archers never run out of arrows", "Ich ładunek: {w}/{c} · mikstury piją, gdy są mocno ranni · łucznikom nigdy nie kończą się strzały"],
  ["Their pack: {w}/{c} weight · potions they carry are drunk when they're badly hurt · archers shoot their best arrows (they never run out)", "Ich plecak: {w}/{c} wagi · mikstury piją, gdy są mocno ranni · łucznicy strzelają najlepszymi strzałami (nigdy się nie kończą)"],
  ["{n} magicka · they learn a tome if their skill in its school is high enough (Apprentice 25, Adept 50, Expert 75, Master 90)", "{n} magii · uczą się z księgi, jeśli ich umiejętność w tej szkole jest dość wysoka (Uczeń 25, Adept 50, Ekspert 75, Mistrz 90)"],
  ["{n} magicka · they learn a tome if their skill in its school is high enough (Apprentice 25, Adept 50, Expert 75, Master 90, {k} less with Battle Tutor)", "{n} magii · uczą się z księgi, jeśli ich umiejętność w tej szkole jest dość wysoka (Uczeń 25, Adept 50, Ekspert 75, Mistrz 90, o {k} mniej z Nauczycielem Boju)"],
  // rumours, the inn, the town's mood
  ["{who}: “{say}” {place} is marked on your map.", "{who}: „{say}” {place}: zaznaczono na mapie."], ["({n} gold for the drink.)", "({n} złota za kufel.)"],
  ["“{say}” Heard in {town}.", "„{say}” Słyszane w: {town}."], ["It might be true.", "Może to prawda."], ["“{say}” Gone in about {t}.", "„{say}” Zniknie za około {t}."],
  ["“{say}” We'll know in about {t}.", "„{say}” Przekonamy się za około {t}."], ["It's real.", "To prawda."], ["Gone in about {t}.", "Zniknie za około {t}."],
  ["Rumours heard: {n} · just talk: {k}", "Usłyszane plotki: {n} · zwykłe gadanie: {k}"], ["Nothing new yet.", "Na razie nic nowego."], ["Ask again in about {t}.", "Zapytaj znowu za około {t}."],
  ["Knock anyway?", "Zapukać mimo to?"], ["They'll grumble and charge about {n}% more.", "Pomarudzą i policzą około {n}% więcej."],
  ["Night prices until 08:00: {n}% more to buy, {k}% less for what you sell.", "Nocne ceny do 8:00: kupujesz o {n}% drożej, sprzedajesz o {k}% taniej."],
  ["The shops here will serve you until morning.", "Tutejsze sklepy obsłużą cię do rana."],
  ["The shops here will serve you until morning, at {n}% over the usual price (and {k}% less for what you sell).", "Tutejsze sklepy obsłużą cię do rana, za {n}% ponad zwykłą cenę (i o {k}% taniej za to, co sprzedajesz)."],
  ["No knocking at night and no whispers at the inn.", "Nocą nikt ci nie otworzy, a w karczmie nikt nic nie szepnie."],
  ["No knocking at night and no whispers at the inn, and shops charge you {n}% more.", "Nocą nikt ci nie otworzy, w karczmie nikt nic nie szepnie, a sklepy liczą ci o {n}% więcej."],
  ["Hero of {hold}", "Bohater krainy: {hold}"],
  // NPC tasks
  ["Someone at {place}", "Ktoś z: {place}"], ["{name}, the innkeeper", "{name}, karczmarz"], ["Clear {place} to its end.", "Oczyść {place} do samego końca."],
  ["You're paid the moment you're back on the road.", "Zapłatę dostaniesz, gdy tylko wrócisz na drogę."], ["Take the parcel to {who}.", "Zanieś paczkę: {who}."],
  ["Bring {n} {item} to any town's notice board.", "Przynieś {n}× {item} na tablicę ogłoszeń w dowolnym mieście."],
  ["Find signs of it near {place}: tracks, witnesses, victims.", "Szukaj śladów w okolicy: {place}: tropy, świadkowie, ofiary."], ["You know where it'll be.", "Wiesz, gdzie będzie."],
  ["Track it down near {place}.", "Wytrop to w okolicy: {place}."], ["Ride with the caravan to {place}.", "Jedź z karawaną do: {place}."],
  // encounters
  ["Run for it ({p})", "Uciekaj ({p})"], ["Pull your hood up and keep low ({p})", "Naciągnij kaptur i trzymaj się nisko ({p})"],
  // world events, dragons over towns, gates
  ["{n}/3 gates closed", "Zamknięte bramy: {n}/3"], ["{n}/3 gates closed · {k} fighting", "Zamknięte bramy: {n}/3 · walczy: {k}"], ["{name} Gate at {place}", "Brama ({name}) w: {place}"],
  ["Dragons over {place}", "Smoki nad: {place}"], ["Daedra in {place}", "Daedry w: {place}"], ["Khajiit caravan, {place}", "Karawana khajiitów, {place}"],
  ["{n}/{m} dragons down · you: {k}/{l}", "Zestrzelone smoki: {n}/{m} · ty: {k}/{l}"],
  ["The {dragon} has flown off.", "{dragon} odleciał."], ["The {dragon} is still circling {town}.", "{dragon} wciąż krąży nad: {town}."], ["It attacks in {n} min.", "Zaatakuje za {n} min."],
  ["You land the killing blow!", "Zadajesz śmiertelny cios!"], ["The {dragon} crashes into {town}.", "{dragon} spada na: {town}."],
  ["The {dragon}'s frost takes you.", "Dopada cię mróz: {dragon}."], ["The {dragon}'s fire takes you.", "Dopada cię ogień: {dragon}."],
  ["You break away and hide in the streets.", "Wyrywasz się i chowasz w uliczkach."], ["You break away and hide in the streets after hitting it for {n}.", "Trafiasz go za {n}, wyrywasz się i chowasz w uliczkach."],
  ["It's still up there...", "Wciąż tam jest…"], ["You hit it for {n} before it climbs out of reach.", "Trafiasz go za {n}, zanim wzbije się poza zasięg."], ["It circles back...", "Zatacza koło i wraca…"],
  ["Dragon Bone ×{n}", "Smocza kość ×{n}"],
  // the tourney
  ["{n} round: {p} points.", "{n} runda: {p} punktów."], ["{n} rounds: {p} points.", "{n} {n:pl:runda|rundy|rund}: {p} pkt."], ["{n} rounds: {p} points, a new best this week.", "{n} {n:pl:runda|rundy|rund}: {p} pkt, nowy rekord tygodnia."],
  ["{n} rounds: {p} points (your best this week is {b}).", "{n} {n:pl:runda|rundy|rund}: {p} pkt (twój rekord tygodnia to {b})."], ["(your best this week is {b})", "(twój rekord tygodnia to {b})"],
  ["This week's board closes in {t}.", "Tablica tego tygodnia zamyka się za {t}."], ["Walk out with {n} {what}", "Wyjdź z: {n} {what}"],
  ["{what}: {g} gold.", "{what}: {g} złota."], ["{what}: {g} gold, and the title {title}.", "{what}: {g} złota i tytuł {title}."],
  // crafting fair
  ["You already know {name}.", "Już znasz: {name}."], ["You study the {item}.", "Studiujesz: {item}."], ["New forge recipes: {list}.", "Nowe przepisy kuźni: {list}."],
  ["(Needs the {perk} perk.)", "(Wymaga atutu: {perk}.)"], ["It's just a {item} again.", "To znowu zwykły {item}."], ["You carve “{name}” into your {item}.", "Wyrzynasz „{name}” na: {item}."],
  ["(Making the same thing again teaches you less: {n}% XP.)", "(Robienie tego samego znowu uczy mniej: {n}% PD.)"], ["(The same brew again teaches you less: {n}% XP.)", "(Ten sam wywar znowu uczy mniej: {n}% PD.)"],
  ["(The same enchantment again teaches you less: {n}% XP.)", "(To samo zaklęcie znowu uczy mniej: {n}% PD.)"],
  // halls, the clan hall, visits
  ["Hall of {clan}", "Siedziba: {clan}"], ["It's full ({n}).", "Pełne ({n})."], ["Put up the {thing}.", "Zawieszono: {thing}."], ["The {staff} left, unpaid.", "Odszedł nieopłacony: {staff}."],
  ["Your {staff} wasn't paid and left the hall.", "Nieopłacony pracownik ({staff}) odszedł z siedziby."], ["You give {n} gold to the hall.", "Dajesz {n} złota na siedzibę."],
  ["You hand over {n} {item} ({p} towards the hall).", "Przekazujesz {n}× {item} ({p} na siedzibę)."], ["The builders call you {title} now.", "Budowniczowie mówią teraz na ciebie: {title}."],
  ["The hall grows: it's a {tier} now!", "Siedziba rośnie: to teraz {tier}!"], ["You put {item} in the shared chest.", "Wkładasz do wspólnej skrzyni: {item}."],
  ["You sleep in the {tier}.", "Śpisz w: {tier}."], ["Fully healed and {bonus} faster for 40 minutes.", "W pełni uleczony; {bonus} szybciej przez 40 minut."],
  ["You only have {n} gold.", "Masz tylko {n} złota."], ["{item} goes in the display case.", "{item} trafia do gabloty."], ["Visitors can see it.", "Goście mogą to oglądać."],
  ["{item} goes back in the chest.", "{item} wraca do skrzyni."], ["Your display case holds {n} things.", "W gablocie mieści się {n} rzeczy."], ["Take one out first.", "Najpierw jedną wyjmij."],
  ["You leave {n} gold for {name}.", "Zostawiasz {n} złota dla: {name}."], ["You leave {item} for {name}.", "Zostawiasz {item} dla: {name}."], ["You pin a note to {name}'s door.", "Przypinasz liścik do drzwi: {name}."],
  ["From {name}: {what}.", "Od: {name}: {what}."], ["From {name}: {what} — “{note}”.", "Od: {name}: {what} — „{note}”."],
  // bounties and jarls' goals
  ["The steward pays you {g} gold for helping with “{title}”.", "Zarządca płaci ci {g} złota za pomoc przy „{title}”."],
  ["The steward pays you {g} gold and {n} {item} for helping with “{title}”.", "Zarządca płaci ci {g} złota i {n}× {item} za pomoc przy „{title}”."],
  ["You did the most, so the Jarl names you {title}.", "Zrobiłeś najwięcej, więc jarl nadaje ci tytuł: {title}."],
  // dragon priests
  ["Mask of {name}", "Maska: {name}"], ["{name}'s mask is yours ({n}/{m}).", "Maska: {name} jest twoja ({n}/{m})."],
  ["Something sleeps behind a sealed sarcophagus in {place}.", "Coś śpi za zapieczętowanym sarkofagiem w: {place}."], ["Come back stronger (level {n}).", "Wróć silniejszy (poziom {n})."],
  ["Konahrik flares: a spectral dragon priest heals you (+{h}) and strikes the {foe} ({d})", "Konahrik rozbłyska: widmowy smoczy kapłan leczy cię (+{h}) i uderza: {foe} ({d})"],
  ["(ward soaks {n})", "(osłona pochłania {n})"],
);
