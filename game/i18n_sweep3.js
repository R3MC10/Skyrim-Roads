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
    "out of fights": "poza walką", "in fights": "w walce", "fights only": "tylko w walce",
    "Wrong guesses left": "Pomyłki do wykorzystania", "Picks left": "Wytrychy", "Deep shadows help you hide.": "Głębokie cienie pomagają się ukryć.",
    "[AI] = Smart AI's move": "[SI] = ruch Sprytnej SI", "[n] = your rule fired · [AI] = Smart AI": "[n] = twoja reguła · [SI] = Sprytna SI",
    "[n] is the tactic rule that fired": "[n] to reguła taktyki, która zadziałała", "Coming up:": "Wkrótce:", "Coming up": "Wkrótce",
    "Watch…": "Patrz…", "Get the fire going…": "Rozpal ogień…", "keeps out of the war": "trzyma się z dala od wojny",

    // ---- townsfolk greetings (npcart.js)
    "Everything's for sale, my friend. Everything!": "Wszystko jest na sprzedaż, przyjacielu. Wszystko!", "Take a look. Fair prices, mostly.": "Rozejrzyj się. Ceny uczciwe, przeważnie.",
    "Gold first, questions later.": "Najpierw złoto, pytania później.", "If you've got coin, I've got wares.": "Masz monety, ja mam towar.",
    "Fare first. The sea doesn't take credit.": "Najpierw opłata. Morze nie daje na kredyt.",
    "I've heard about you. Make it quick, and keep your hands where I can see them.": "Słyszałem o tobie. Załatw to szybko i trzymaj ręce tak, żebym je widział.",
    "Dragonborn. The Greybeards called for you, didn't they?": "Smocze Dziecię. Siwobrodzi cię wzywali, prawda?",
    "You're the one who killed the dragon? By Ysmir, I'm honoured.": "To ty zabiłeś smoka? Na Ysmira, to dla mnie zaszczyt.",
    "Morning! Sweetroll and a mug of something warm?": "Dzień dobry! Słodka bułka i kubek czegoś ciepłego?", "Early start? Good. The best stock goes first.": "Wcześnie wstajesz? Dobrze. Najlepszy towar schodzi pierwszy.",
    // ---- weather lines
    "Fine weather: nothing in your way": "Ładna pogoda: nic ci nie przeszkadza", "Fine weather: nothing in your way.": "Ładna pogoda: nic ci nie przeszkadza.",
    "Warm clothes (hide, fur, a fur cloak) or hot soup would keep your stamina up.": "Ciepłe ubranie (skóry, futro, futrzany płaszcz) albo gorąca zupa utrzymają twoją wytrzymałość.",
    // ---- menus, search, hints
    "Where is…?": "Gdzie jest…?", "Play together": "Graj razem", "Item list": "Lista przedmiotów", "Here in…": "Tutaj w…", "Here you sell junk": "Tu sprzedajesz rupiecie",
    "No more hints": "Bez podpowiedzi", "Music volume": "Głośność muzyki", "Sound effects volume": "Głośność efektów", "Ambience volume": "Głośność otoczenia",
    "All sound on or off": "Cały dźwięk wł./wył.", "Back up your character": "Kopia zapasowa postaci", "Motion and animations": "Ruch i animacje", "Foe turn speed": "Szybkość tur wrogów",
    "Fight controls": "Sterowanie w walce", "Crafting mini-games or quick craft": "Minigry rzemiosła albo szybkie tworzenie", "Map opens close up or all Skyrim": "Mapa otwiera się z bliska albo na cały Skyrim",
    "Phone notifications": "Powiadomienia na telefonie", "Guide for new players": "Poradnik dla nowych graczy", "Any fish": "Dowolna ryba",
    "Alchemists sell ingredients, and they grow in the wild.": "Alchemicy sprzedają składniki, a w dziczy rosną same.",
    "Found as loot on the road and in dungeons, or bought in towns.": "Znajdziesz to jako łup w drodze i w lochach albo kupisz w miastach.",
    "How to forge it": "Jak to wykuć", "Open the forge": "Otwórz kuźnię", "Open it in your pack": "Otwórz to w plecaku", "Hirelings in town": "Najemnicy w mieście",
    "Every court wizard sells Novice tomes, and general stores keep a few that change every two in-game days.": "Każdy nadworny mag sprzedaje księgi Nowicjusza, a sklepy wielobranżowe mają kilka, które zmieniają się co dwa dni w grze.",
    "Message history": "Historia wiadomości", "New objective": "Nowy cel", "Current objective": "Obecny cel", "Your favourites": "Twoje ulubione",
    "Tap to hide": "Dotknij, by ukryć", "Story so far. Tap to skip.": "Dotychczasowa historia. Dotknij, by pominąć.",
    "The dragons have returned to Skyrim, and the old roads are dangerous again.": "Smoki wróciły do Skyrim, a stare drogi znów są niebezpieczne.",
    "This is what your foe does next. Plan around it.": "Tak wygląda następny ruch wroga. Zaplanuj coś pod to.", "Done? End turn. AP you don't spend become guard.": "Gotowe? Zakończ turę. Niewydane PA stają się gardą.",
    // ---- fights and the road
    "Target first": "Najpierw cel", "Fighting beside": "Walczysz u boku", "Your summon": "Twój przyzwaniec", "Loot all": "Zabierz wszystko", "Run away": "Uciekaj",
    "Creep closer": "Podkradnij się bliżej", "Stalk it": "Śledź", "Bandit archer": "Bandyta łucznik", "Draugr mage": "Draugr mag", "Calm now": "Już spokojnie",
    "Pleasure doing business.": "Miło robić z tobą interesy.", "Hold on, the party is still syncing": "Chwila, drużyna jeszcze się synchronizuje",
    "Warrior skills": "Umiejętności wojownika", "Mage skills": "Umiejętności maga", "Thief skills": "Umiejętności złodzieja",
    "Werewolf perks grow by feeding: win a fight in Beast Form against a person.": "Atuty wilkołaka rosną od żerowania: wygraj walkę w zwierzęcej postaci z człowiekiem.",
    "Vampire Lord perks grow with every fight you win as a Vampire Lord.": "Atuty Wampirzego Lorda rosną z każdą walką wygraną w jego postaci.", "Lord kills": "Zabójstwa Lorda",
    "The staff is spent. Recharge it with a filled soul gem.": "Laska jest wyczerpana. Naładuj ją wypełnionym klejnotem dusz.",
    "Choose health, magicka or stamina": "Wybierz zdrowie, magię albo wytrzymałość", "Dig here?": "Kopać tutaj?",
    "He's wanted in Whiterun, I'll take him": "Jest poszukiwany w Białej Grani, zabiorę go", "Talos guide you.": "Niech Talos cię prowadzi.", "For the cause.": "Za sprawę.",
    "The Brotherhood has accepted a contract on your life.": "Bractwo przyjęło kontrakt na twoje życie.", "Move aside.": "Zejdź z drogi.",
    "Again, when you're ready.": "Jeszcze raz, gdy będziesz {g:gotów|gotowa}.", "It's too close for comfort. I can't pay what the Jarl pays, but I'll pay.": "To za blisko, jak na mój gust. Nie zapłacę tyle co jarl, ale zapłacę.",
    "Mind the bandits on the way.": "Uważaj na bandytów po drodze.", "Come back when you know your way around a forge": "Wróć, gdy będziesz umiał obchodzić się z kuźnią",
    "Whatever's in there has been taking our people.": "Cokolwiek tam siedzi, porywa naszych ludzi.", "Don't open it. Seriously.": "Nie otwieraj tego. Serio.", "Lead the way.": "Prowadź.",
    "Walk in the shadows of Masser and Secunda, friend.": "Chodź w cieniu Massera i Secundy, przyjacielu.", "Arm wrestling": "Siłowanie na rękę",
    "You're playing on X. Play here instead?": "Grasz na X. Grać zamiast tego tutaj?",
    "Skyrim fares: 20 gold to a big city, 50 to a small hold capital. The carriage goes as fast as a horse, and nothing attacks you on the way.": "Ceny jak w Skyrim: 20 złota do dużego miasta, 50 do małej stolicy krainy. Powóz jedzie tak szybko jak koń i nic cię po drodze nie napada.",
    "That doesn't look like a Roads of the North backup code. Make sure you copied all of it.": "To nie wygląda na kod kopii Roads of the North. Upewnij się, że skopiowano całość.",
    "The code is damaged. Part of it may be missing.": "Kod jest uszkodzony. Może brakować jego części.", "The code is damaged (the check doesn't match). Part of it may be missing or changed.": "Kod jest uszkodzony (suma kontrolna się nie zgadza). Może brakować jego części albo coś zmieniono.",
    "The code is damaged.": "Kod jest uszkodzony.", "The code doesn't contain a character.": "W kodzie nie ma postaci.",
    "The Area tab opens when you arrive": "Zakładka Okolica otwiera się po przybyciu",
    // ---- deep expedition modifiers, dungeons, road, towns
    "Undead get up once more at a third of their health, unless you finish them with fire or Restoration magic.": "Nieumarli wstają jeszcze raz z jedną trzecią zdrowia, chyba że dobijesz ich ogniem albo magią Przywracania.",
    "Dwarven machines discharge every third turn: a shock that ignores armor and drains magicka.": "Krasnoludzkie maszyny co trzecią turę wyładowują się: wstrząs, który ignoruje pancerz i wysysa magię.",
    "Bleeding is stronger for both sides: your bleeds hit 50% harder, and blows that land make you bleed too.": "Krwawienie jest silniejsze dla obu stron: twoje krwawienia biją o 50% mocniej, a ciosy, które cię trafiają, też powodują krwawienie.",
    "One spell in four has a side effect: a surge, a backlash, a magicka drain or a little healing.": "Co czwarty czar ma efekt uboczny: przypływ mocy, odrzut, utratę magii albo trochę leczenia.",
    "Foes are hidden until revealed: they strike first and your first two turns hit 30% softer. Candlelight, Detect Life or Pathfinder reveal them.": "Wrogowie są ukryci, dopóki ich nie odkryjesz: atakują pierwsi, a twoje dwie pierwsze tury biją o 30% słabiej. Odkryją ich Światło świecy, Wykrycie życia albo Tropiciel.",
    "All healing is 40% weaker: potions, spells, rest spots and shrines.": "Całe leczenie jest o 40% słabsze: mikstury, czary, miejsca odpoczynku i kapliczki.",
    "Resting can bring an ambush (1 in 3): you fight first, then rest.": "Odpoczynek może skończyć się zasadzką (1 na 3): najpierw walczysz, potem odpoczywasz.",
    "Masked figures bar the road. \"The false Dragonborn! Miraak will have your soul!\"": "Zamaskowane postacie zagradzają drogę. „Fałszywe Smocze Dziecię! Miraak weźmie twoją duszę!”",
    "I owe you my life.": "Zawdzięczam ci życie.", "Take this. And tell no one at the College.": "Weź to. I nikomu w Kolegium ani słowa.",
    "Solstheim is across the sea. Take the Northern Maiden from the Windhelm docks (Area tab).": "Solstheim leży za morzem. Popłyń Północną Panną z doków Wichrowego Tronu (zakładka Okolica).",
    "Travel to a dungeon (the list shows how far) and press Go inside. Pick your way room by room down to the boss. You can leave between rooms.": "Podróżuj do lochu (lista pokazuje, jak daleko) i naciśnij Wejdź. Przechodź komnata po komnacie aż do bossa. Między komnatami możesz wyjść.",
    "Go to Windhelm and open Area →  Docks. The Northern Maiden sails to Raven Rock for 250 gold (about 10 in-game hours at sea, safe). The map switches to the island while you're there, and you only see other players on the same map. The boat back leaves from the Raven Rock docks.": "Idź do Wichrowego Tronu i otwórz Okolica →  Doki. Północna Panna płynie do Kruczej Skały za 250 złota (około 10 godzin w grze na morzu, bezpiecznie). Na miejscu mapa przełącza się na wyspę i widzisz tylko graczy na tej samej mapie. Łódź powrotna odpływa z doków Kruczej Skały.",
    "Glowing: your next potion with it is 25% stronger": "Świecący: twoja następna mikstura z tym składnikiem będzie o 25% silniejsza",
    "Perfect: your next potion with it is 15% stronger": "Idealny: twoja następna mikstura z tym składnikiem będzie o 15% silniejsza",
    "Telvanni master wizard": "Mistrz czarodziejów Telvanni", "Northern Maiden": "Północna Panna", "The Northern Maiden": "Północna Panna", "The Northern Maiden's the fastest ship on the Sea of Ghosts. Mostly.": "Północna Panna to najszybszy statek na Morzu Duchów. Przeważnie.",
    "Ash on the wind. We'll be at Raven Rock soon enough.": "Popiół na wietrze. Niedługo będziemy w Kruczej Skale.",
    "You? At this hour? ...Fine. But you pay extra.": "Ty? O tej porze? ...Niech będzie. Ale płacisz więcej.", "This better be worth it.": "Oby było warto.",
    "Cooked at an inn's pot or your own campfire.": "Gotowane w kotle w karczmie albo przy własnym ognisku.", "Expert tomes are sold at the College of Winterhold.": "Księgi Eksperta sprzedaje Akademia w Zimowej Twierdzy.",
    "No shop you know has it for you right now.": "Żaden znany ci sklep nie ma tego teraz dla ciebie.",
    "You arrive at the border of Skyrim, in the back of a cart, with nothing but the road ahead.": "Docierasz do granicy Skyrim na pace wozu, a przed tobą tylko droga.",
    "Your road begins at Riverwood. Where it goes from here is up to you.": "Twoja droga zaczyna się w Rzecznej Puszczy. Dokąd poprowadzi, zależy od ciebie.",
    "Earned from loot, quests, jobs and selling. Spent in shops, on trainers, horses and homes. In a party, gold is split evenly.": "Zdobywasz je z łupów, zadań, zleceń i sprzedaży. Wydajesz w sklepach, u trenerów, na konie i domy. W drużynie złoto dzieli się po równo.",
    "I don't know you. Never saw you.": "Nie znam cię. Nigdy cię nie widziałem.", "Easy. Wait a moment before the next message.": "Spokojnie. Odczekaj chwilę przed następną wiadomością.",
    "Thunderstorm: shock spells 25% stronger and may call down lightning, fire 20% weaker, arrows less sure.": "Burza: czary porażające o 25% silniejsze i mogą ściągnąć piorun, ogień o 20% słabszy, strzały mniej pewne.",
    "Blizzard: frost 20% stronger, fire weaker, arrows fly wild. Without warm clothes you start with less stamina and travel slower.": "Zamieć: mróz o 20% silniejszy, ogień słabszy, strzały latają na oślep. Bez ciepłego ubrania zaczynasz z mniejszą wytrzymałością i podróżujesz wolniej.",
    "Ash storm: fire burns 10% hotter, arrows miss more, and the ash saps stamina unless you're covered up.": "Burza popiołu: ogień pali o 10% mocniej, strzały częściej chybiają, a popiół wysysa wytrzymałość, jeśli nie jesteś {g:okryty|okryta}.",
    "You're freezing: 10% less stamina and shakier aim. Warm up at an inn or in town.": "Marzniesz: o 10% mniej wytrzymałości i mniej pewny cel. Ogrzej się w karczmie albo w mieście.",
    "Plants you can gather nearby also show at the top of the Area tab.": "Rośliny do zebrania w pobliżu widać też na górze zakładki Okolica.",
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
    ["You gather {item} ×{n} (Green Thumb).", "Zbierasz: {item} ×{n} (Zielona Ręka)."],
    ["You gather {item} ×{n} (Green Thumb). One is {what}!", "Zbierasz: {item} ×{n} (Zielona Ręka). Jeden jest {what}!"],
    ["You gather {item} ×{n}. One is {what}!", "Zbierasz: {item} ×{n}. Jeden jest {what}!"],
    ["You gather {item} ×{n}.", "Zbierasz: {item} ×{n}."],
    ["You gather {n} {item}. Ingredients will be used for alchemy; for now you can sell them.", "Zbierasz: {item} ×{n}. Składniki przydadzą się w alchemii; na razie możesz je sprzedać."],
    ["You gather {list}.", "Zbierasz: {list}."],
  ];
  for (const [k, v] of Object.entries(W)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  /* new perks since the perk batch (perks.js reads PERKDESC_PL by the description without its [note]) */
  const PD = {
    "On the road, outrunning trouble, dodging avalanches and taming wild horses is 15% easier.": "W drodze ucieczka przed kłopotami, unikanie lawin i oswajanie dzikich koni są o 15% łatwiejsze.",
    "On the road, outrunning trouble, dodging avalanches and taming wild horses is 15% easier. Deep down you always know the way out: leave a deep expedition from any level and keep what you found, and Ancient Darkness can't hide foes from you.":
      "W drodze ucieczka przed kłopotami, unikanie lawin i oswajanie dzikich koni są o 15% łatwiejsze. W głębinach zawsze znasz drogę wyjścia: opuść głęboką wyprawę z dowolnego poziomu i zatrzymaj, co znalazłeś, a Pradawna Ciemność nie ukryje przed tobą wrogów.",
    "In a group fight, the other foes your area spells, shouts, runes and cloaks catch take 20/40% more.": "W walce z grupą pozostali wrogowie trafieni twoimi czarami obszarowymi, krzykami, runami i płaszczami dostają o 20/40% więcej.",
    "Your follower runs errands 25% quicker and gets 10% better prices when they sell or shop for you.": "Twój towarzysz załatwia sprawunki o 25% szybciej i dostaje o 10% lepsze ceny, gdy sprzedaje albo kupuje dla ciebie.",
  };
  if (typeof PERKDESC_PL !== "undefined") for (const [k, v] of Object.entries(PD)) if (!PERKDESC_PL[k]) PERKDESC_PL[k] = v;
  for (const [k, v] of Object.entries(PD)) { if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v; if (!((k + " [OURS]") in I18N_EXTRA.words)) I18N_EXTRA.words[k + " [OURS]"] = v; }
  /* gather toasts: in front of the other modules' patterns, which kept the plant's name in English */
  const nm = (x) => known(x) ?? x;
  const G = [
    [/^You gather (.+?) ×(\d+)( \(Green Thumb\))?\.( One is (\w+)!)?$/, (m) => `Zbierasz: ${nm(m[1])} ×${m[2]}${m[3] ? " (Zielona Ręka)" : ""}.${m[4] ? ` Jeden jest ${({ glowing: "świecący", perfect: "idealny" })[m[5].toLowerCase()] || m[5]}!` : ""}`],
    [/^You gather (\d+) (.+?)\. Ingredients will be used for alchemy; for now you can sell them\.$/, (m) => `Zbierasz: ${nm(m[2])} ×${m[1]}. Składniki przydadzą się w alchemii; na razie możesz je sprzedać.`],
  ];
  I18N_EXTRA.pat.unshift(...G);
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
if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("DOMContentLoaded", () => { try { I18N.add(null, I18N_SWEEP3_FIX); } catch (e) { /* no Polish */ } });
