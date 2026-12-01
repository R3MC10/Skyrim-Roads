/* i18n_quests.js: Polish translations (full-translation batch). Owned by one translator batch; see the guide at the top of i18n.js.
   Quests and story: dungeons and their mini-games, deep delves, Civil War, Daedric quests, curses (werewolf / vampire), heists,
   Solstheim, dragons, legendary skills, sides. Loaded before i18n.js: adds exact lines to I18N_STORY.ex and sentence patterns
   ({0}, {1}… are filled from the English) to I18N_STORY.pats. Place, item and NPC names come from the names batches. */
(() => {
  if (typeof I18N_STORY === "undefined") return;
  const EX = {
    // ---- dungeon rooms and traps (dungeons.js)
    "Ignore it": "Zostaw to",
    "Clean blows!": "Czyste ciosy!", "It gives way.": "Ustępuje.", "Not enough cracks.": "Za mało pęknięć.",
    // ---- dungeon events (dunevents.js)
    "Sealed passage": "Zapieczętowane przejście", "Collapsed tunnel": "Zawalony tunel", "Wounded traveller": "Ranny podróżny", "Patrol": "Patrol",
    "Cursed offering": "Przeklęta ofiara", "Unstable bridge": "Chwiejny most",
    "An iron-bound door blocks a side passage. Cold air seeps under it: it leads deeper, past the next stretch of rooms.":
      "Okute żelazem drzwi zagradzają boczne przejście. Spod nich ciągnie zimne powietrze: prowadzi głębiej, za kolejne komnaty.",
    "Half the ceiling has come down. Over the rubble, or through a narrow gap at the bottom, the tunnel runs on.":
      "Połowa stropu runęła. Tunel biegnie dalej: przez gruz albo wąską szczeliną przy ziemi.",
    "A man sits against the wall, pressing a rag to a bloody side. \"Please, they left me here.\"":
      "Pod ścianą siedzi mężczyzna i przyciska szmatę do zakrwawionego boku. „Proszę, zostawili mnie tutaj”.",
    "On a stained altar lies a pile of coins and a silver cup, wrapped in a faint, sickly glow.":
      "Na poplamionym ołtarzu leży stos monet i srebrny kielich, otulone słabą, chorobliwą poświatą.",
    "A rope bridge sags over a dark drop. Half its planks are missing, but on the far side the way runs on past the next rooms.":
      "Nad ciemną przepaścią zwisa linowy most. Brakuje połowy desek, ale po drugiej stronie droga biegnie dalej, za kolejne komnaty.",
    "Pick the old lock": "Otwórz stary zamek wytrychem", "Force it open": "Wyważ je", "Leave it": "Zostaw to",
    "Climb over the rubble": "Przejdź po gruzie", "Squeeze through the gap": "Przeciśnij się przez szczelinę", "Take the long way round": "Idź naokoło",
    "Tend his wounds": "Opatrz mu rany", "Talk to him": "Porozmawiaj z nim", "Leave him": "Zostaw go",
    "Sneak past": "Przemknij obok", "Set an ambush": "Urządź zasadzkę", "Fight them": "Walcz z nimi",
    "Purify it": "Oczyść ją", "Just take it": "Po prostu weź", "Run across": "Przebiegnij", "Tread light": "Stąpaj lekko", "Go round": "Obejdź",
    "a shortcut and what's stored behind it": "skrót i to, co za nim schowano", "a shortcut": "skrót",
    "you come out behind the next foe": "wychodzisz za plecami następnego wroga", "his thanks: gold and a potion": "jego wdzięczność: złoto i mikstura",
    "he knows a way past the next rooms": "zna drogę obok kolejnych komnat", "no fight": "bez walki", "you strike first": "uderzasz pierwszy",
    "a blessing for the rest of this dungeon": "błogosławieństwo do końca tego lochu", "gold, maybe a curse": "złoto, może klątwa",
    "it works.": "działa.", "it doesn't.": "nie działa.",
    // ---- dungeon mini-games (dungeongames.js)
    "Dash through": "Przebiegnij", "Find the trigger": "Znajdź spust", "Smash it open": "Rozbij to", "Run for it": "Uciekaj", "Search the place": "Przeszukaj miejsce",
    "Hold <b>Run</b> to move. Let go before a blade swings across your path.": "Przytrzymaj <b>Biegnij</b>, by iść. Puść, zanim ostrze przetnie ci drogę.",
    "Watch the floor. One stone sits a little low and glints in a steady beat. Tap it.": "Patrz na podłogę. Jeden kamień leży nieco niżej i miga w równym rytmie. Dotknij go.",
    "Tap <b>Swing</b> when the needle is in the bright zone. Five swings.": "Dotknij <b>Zamach</b>, gdy wskazówka jest w jasnym polu. Pięć zamachów.",
    "Hold <b>Creep</b> to move. When the <b>!</b> shows, stop. Wait in the shadows if you can.": "Przytrzymaj <b>Skradaj</b>, by iść. Gdy pojawi się <b>!</b>, stój. Jeśli możesz, czekaj w cieniu.",
    "Tap <b>Left</b> and <b>Right</b> in turn, fast. The same foot twice trips you up.": "Dotykaj na zmianę <b>Lewa</b> i <b>Prawa</b>, szybko. Dwa razy ta sama noga i się przewracasz.",
    "Rub the dust away with your finger. If something rustles, leave that spot alone.": "Zetrzyj kurz palcem. Jeśli coś zaszeleści, zostaw to miejsce w spokoju.",
    "Hold to run": "Trzymaj, by biec", "Hold to creep": "Trzymaj, by się skradać", "Swing!": "Zamach!",
    "Out of time.": "Koniec czasu.", "There it is!": "Jest!", "Clean through!": "Czysto!", "Through, with a scratch.": "Przeszedłeś, z zadrapaniem.",
    "Through, but cut up.": "Przeszedłeś, ale cały pocięty.", "It caught up.": "Dogoniło cię.", "You got away!": "Udało ci się uciec!",
    "Past it, unseen.": "Przemknąłeś niezauważony.", "Spotted!": "Zauważono cię!", "Too slow: it notices you.": "Za wolno: zauważa cię.",
    "Something in the nest bites!": "Coś w gnieździe gryzie!", "Picking the lock": "Otwieranie zamka", "The rings": "Pierścienie",
    "perks help": "atuty pomagają", "· perks help": "· atuty pomagają",
    "Watching the leader": "Patrzysz na przywódcę", "The leader": "Przywódca", "Waiting for what happens…": "Czekasz, co się stanie…",
    " Your party is watching": " Drużyna patrzy",
    // ---- deep delve (deepdelve.js)
    "Deep down you always know the way out: leave a deep expedition from any level and keep what you found, and Ancient Darkness can't hide foes from you.":
      "W głębinach zawsze znasz drogę do wyjścia: opuść głęboką wyprawę z dowolnego poziomu i zachowaj, co znalazłeś, a Prastara Ciemność nie ukryje przed tobą wrogów.",
    "Pathfinder: you can also walk out from any room and keep it all.": "Tropiciel: możesz też wyjść z dowolnej komnaty i zachować wszystko.",
    "The stairs down": "Schody w dół", "You leave the stairs for another day.": "Zostawiasz schody na inny dzień.",
    "Behind the master's throne, worn stairs lead further down.": "Za tronem pana wytarte schody prowadzą dalej w dół.",
    "Cold air rises from below.": "Od dołu ciągnie zimne powietrze.", "Stairs lead down into the dark.": "Schody prowadzą w ciemność.",
    "It's dead now.": "Już nie żyje.",
    // ---- dragons (dragons.js)
    "It dives and rakes you with its claws": "Pikuje i rozdziera cię pazurami", "It climbs high and circles, out of reach": "Wzbija się wysoko i krąży poza zasięgiem",
    "It snaps at you with its jaws": "Kłapie na ciebie szczękami", "Tail swipe": "Cios ogonem", "Wing buffet knocks the wind out of you": "Uderzenie skrzydłem wybija ci dech",
    "A short blast of frost": "Krótki podmuch mrozu", "A short blast of fire": "Krótki podmuch ognia",
    "(it's in the air: only a graze)": "(jest w powietrzu: tylko draśnięcie)",
    "Badly hurt, the dragon crashes to the ground and fights on its feet!": "Ciężko ranny smok spada na ziemię i walczy dalej na nogach!",
    "Dragonrend tears it out of the sky! It crashes to the ground.": "Smocza Zguba wyrywa go z nieba! Smok rozbija się o ziemię.",
    "Dragonrend tears it out of the sky!": "Smocza Zguba wyrywa go z nieba!", "It crashes to the ground.": "Rozbija się o ziemię.",
    "While it flies, melee blows only graze it and arrows can miss their mark; spells and shouts hit fully.":
      "Póki leci, ciosy wręcz tylko go drasną, a strzały mogą chybić; zaklęcia i okrzyki trafiają w pełni.",
    // ---- the Voice (thuum.js)
    "Outside a fight: breathe a fire to warm up.": "Poza walką: rozpal ogień oddechem, by się ogrzać.",
    "You can't shout that yet.": "Jeszcze nie możesz tego wykrzyczeć.",
    "You breathe fire into a heap of deadwood and warm your hands at it.": "Zionisz ogniem na stos suchych gałęzi i grzejesz przy nim dłonie.",
    // ---- legendary skills (legendary.js)
    "No such skill.": "Nie ma takiej umiejętności.", "(the most stars can give)": "(najwięcej, ile dają gwiazdy)",
    "Raising it again raises your level again.": "Ponowne rozwijanie znów podnosi twój poziom.",
    // ---- quests (quests.js, sidequest.js)
    "Not this way.": "Nie tędy.", "You're spotted!": "Zauważono cię!", "(you put it on)": "(zakładasz to)",
    // ---- Civil War (civilwar.js, sides.js)
    "Imperials": "Cesarscy", "the Empire": "Cesarstwo", "Legionnaire": "Legionista", "For the Empire!": "Za Cesarstwo!",
    "your side": "twoja strona", "enemy hold": "wroga kraina", "· your side": "· twoja strona", "· enemy hold": "· wroga kraina",
    "Hail, soldier. The Legion's glad of you.": "Witaj, żołnierzu. Legion się z ciebie cieszy.",
    "Keep your sword sharp. The Stormcloaks won't quit easy.": "Trzymaj miecz naostrzony. Gromowładni łatwo nie odpuszczą.",
    "Elisif the Fair": "Elisif Piękna", "Sorli the Builder": "Sorli Budowniczy", "Skald the Elder": "Skald Starszy", "Dengeir of Stuhn": "Dengeir ze Stuhn",
    "The Serpent Stone": "Kamień Węża",
    // ---- Daedric quests (daedric.js)
    "Path of Might": "Ścieżka Siły", "Path of Magic": "Ścieżka Magii", "Path of Shadow": "Ścieżka Cienia",
    "Poison cloak": "Płaszcz trucizny", "Fortify Speechcraft": "Wzmocnienie Elokwencji", "+sun fire": "+ogień słońca", "drains them": "wysysa ich", "· drains them": "· wysysa ich",
    "the Razor bites deep": "Brzytwa tnie głęboko", "Meridia's light bursts": "rozbłyska światło Meridii", "Volendrung drinks their strength": "Volendrung wypija ich siły",
    "Mehrunes' Razor slays them outright": "Brzytwa Mehrunesa zabija na miejscu",
    "Boethiah's Calling": "Wezwanie Boethiah", "Vile's Bargain": "Targ z Vile'em", "Falion's Ritual": "Rytuał Faliona", "Whispers": "Szepty",
    "Harbinger of the Companions": "Zwiastun Towarzyszy", "Arch-Mage of the College": "Arcymag Akademii", "Guild Master of the Thieves Guild": "Mistrz Gildii Złodziei",
    "Listener of the Dark Brotherhood": "Słuchacz Mrocznego Bractwa", "Legate of the Imperial Legion": "Legat Legionu Cesarskiego", "Dragonborn of Solstheim": "Smocze Dziecię Solstheim",
    // ---- werewolf and vampire (curses.js, beastpaths.js)
    "Werewolf brother": "Brat wilkołak", "Hircine's hunter": "Łowca Hircyna", "Ice wolf": "Lodowy wilk", "You're not a vampire.": "Nie jesteś wampirem.", "You're not a werewolf.": "Nie jesteś wilkołakiem.",
    "No such perk.": "Nie ma takiego atutu.", "Feed to earn more": "Żeruj, by zdobyć więcej", "Kill as a Vampire Lord to earn more": "Zabijaj jako Wampirzy Lord, by zdobyć więcej",
    "Only werewolves can take this.": "Tylko wilkołaki mogą to wziąć.", "Only vampires can take this.": "Tylko wampiry mogą to wziąć.", "You have it.": "Już to masz.",
    "Bestial Strength": "Bestialna siła", "Totem of Terror": "Totem grozy", "Animal Vigor": "Zwierzęcy wigor", "Totem of the Predator": "Totem drapieżnika",
    "Gorging": "Obżarstwo", "Savage Feeding": "Dzikie żerowanie", "Totem of Ice Brothers": "Totem lodowych braci", "Totem of the Moon": "Totem księżyca",
    "Power of the Grave": "Moc grobu", "Detect All Creatures": "Wykrycie wszystkich istot", "Vampiric Grip": "Wampirzy uścisk", "Mist Form": "Postać mgły",
    "Blood Healing": "Krwawe leczenie", "Night Cloak": "Płaszcz nocy", "Supernatural Reflexes": "Nadnaturalny refleks", "Unearthly Will": "Nieziemska wola",
    "Corpse Curse": "Klątwa trupa", "Summon Gargoyle": "Przywołanie gargulca", "Nothing happens": "Nic się nie dzieje",
    "and a Potion of Cure Disease, kept for the servants": "i mikstura leczenia chorób, trzymana dla służby",
    // ---- heists (heists.js, heistscene.js)
    "You're not on a heist.": "Nie jesteś na skoku.", "You can't do that now.": "Teraz nie możesz tego zrobić.",
    "Heists you can see": "Skoki, które widać", "Close (carry on later from the town)": "Zamknij (dokończysz później w mieście)",
    "Every heist now shows a painting of the house you're robbing: Battle-Born's farm, the Shatter-Shield house on the icy docks, Erikur's townhouse, the Silver-Blood stone house and Maven's manor on the canal.":
      "Każdy skok pokazuje teraz obraz domu, który okradasz: farmę Battle-Bornów, dom Shatter-Shieldów na oblodzonych dokach, kamienicę Erikura, kamienny dom Srebrnokrwistych i dwór Maven nad kanałem.",
    "On phones the heist takes the whole screen. The house sits at the top and your choices at the bottom, within thumb reach. The X in the corner closes it, and you carry on later from the town.":
      "Na telefonie skok zajmuje cały ekran. Dom jest na górze, a twoje wybory na dole, w zasięgu kciuka. X w rogu zamyka okno, a skok dokończysz później z poziomu miasta.",
    "The picture changes mood with each step: cold and quiet while you look around, darker while you sneak, amber at the edges when people grow suspicious, and cold and grey on the way out.":
      "Obraz zmienia nastrój z każdym krokiem: zimny i cichy, gdy się rozglądasz, ciemniejszy, gdy się skradasz, bursztynowy na brzegach, gdy ludzie nabierają podejrzeń, i zimny, szary podczas ucieczki.",
    "When the alarm goes up, the edges glow red and pulse, and the picture gives a short jolt. Your buttons stay put.":
      "Gdy podniesie się alarm, brzegi świecą na czerwono i pulsują, a obraz krótko drga. Przyciski zostają na miejscu.",
    "Lanterns flicker, the lit window glows softly and a few snowflakes drift by on phones. If your phone is set to reduce motion, all of that stays still.":
      "Latarnie migoczą, oświetlone okno delikatnie się żarzy, a na telefonie przelatuje kilka płatków śniegu. Jeśli telefon ma ustawione ograniczenie ruchu, wszystko stoi w miejscu.",
    "The heist loot and tools have new painted icons: the signet ring, gold compass, jewelled goblet, torc, ruby brooch, forged papers and the Draught of Shadows.":
      "Łupy i narzędzia ze skoków mają nowe malowane ikony: sygnet, złoty kompas, puchar z klejnotami, naszyjnik, rubinowa brosza, fałszywe dokumenty i Wywar cieni.",
    // ---- treasure maps (treasure.js)
    "Old treasure map": "Stara mapa skarbu", "Torn map piece": "Podarty kawałek mapy",
    "a barrow of the old Nords": "kurhanu dawnych Nordów", "the bones of a dragon's roost": "kości na smoczym legowisku",
    // ---- Solstheim (solstheim.js, solworld.js)
    "the Northern Maiden": "Północna Panna", "A bent dragon": "Ujarzmiony smok", "Bend Will": "Nagięcie Woli", "temple of Miraak": "świątynia Miraaka",
    "Earth Stone": "Kamień Ziemi", "Wind Stone": "Kamień Wiatru", "Water Stone": "Kamień Wody", "Sun Stone": "Kamień Słońca", "Tree Stone": "Kamień Drzewa", "Beast Stone": "Kamień Bestii",
    "☆ Track": "☆ Śledź",
    "Skaal creek": "Strumień Skaalów", "Sail": "Płyń", "Chitin & bonemold": "Chityna i kościana forma",
    "Staggers the foe / turns a beast or person to your side for a while / bends even a dragon to your will.":
      "Ogłusza wroga / na jakiś czas przeciąga zwierzę lub człowieka na twoją stronę / nagina nawet smoka do twojej woli.",
    "You know how to mine stalhrim (Kolbjorn Barrow, Benkongerike).": "Wiesz, jak wydobywać stalhrim (Kurhan Kolbjorna, Benkongerike).",
    "Glover Mallory shows you Chitin, Bonemold and Stalhrim at this forge only. Stalhrim needs the Advanced Armors perk and ore from the Skaal's deposits.":
      "Glover Mallory pokazuje ci chitynę, kościaną formę i stalhrim tylko przy tej kuźni. Stalhrim wymaga atutu Zaawansowane pancerze i rudy ze złóż Skaalów.",
    "A young netch drifts low over the ash, tendrils trailing.": "Młody netch dryfuje nisko nad popiołem, ciągnąc za sobą macki.",
    "An ash hopper springs out of a drift, chittering.": "Z zaspy wyskakuje popielny skoczek i cyka.",
    "Three ash hoppers bound across the grey dunes at you.": "Trzy popielne skoczki pędzą ku tobie przez szare wydmy.",
    "The wind uncovers a satchel half buried in the ash.": "Wiatr odsłania torbę na wpół zakopaną w popiele.",
    "You pass through a grove of giant mushrooms, glowing faintly.": "Przechodzisz przez gaj olbrzymich grzybów, które lekko świecą.",
    "Rieklings! Little blue faces under bone helmets, spears raised.": "Rieklingi! Małe niebieskie twarze pod kościanymi hełmami, włócznie w górze.",
    "Rieklings!": "Rieklingi!", "Little blue faces under bone helmets, spears raised.": "Małe niebieskie twarze pod kościanymi hełmami, włócznie w górze.",
    "The ash heaves, and an ash spawn claws its way out, embers in its eyes.": "Popiół faluje i wygrzebuje się z niego popielny pomiot z żarem w oczach.",
    "A bull netch hovers over the road, its stinging tendrils dripping poison.": "Nad drogą unosi się netch-byk, a z jego parzących macek kapie trucizna.",
    "A spriggan blackened by ash steps out of a dead tree, sparks for eyes.": "Z martwego drzewa wychodzi poczerniały od popiołu spriggan z iskrami zamiast oczu.",
    "A reaver in chitin armour steps out of the ash. \"Your purse, outlander.\"": "Z popiołu wychodzi rabuś w chitynowym pancerzu. „Sakiewka, cudzoziemcze”.",
    "A riekling charges you on the back of a tusked boar.": "Riekling szarżuje na ciebie na grzbiecie kłowego dzika.",
    "Tentacles burst from the earth: a lurker of Apocrypha, here in the waking world.": "Z ziemi wystrzeliwują macki: czyhacz z Apokryfu, tutaj, w świecie jawy.",
    // ---- NPC tasks in the Journal (npctasks.js) and rumours / leads (rumours.js)
    "Rumours": "Plotki", "Tasks": "Zadania", "New": "Nowe", "A black shrine on the road": "Czarna kapliczka przy drodze",
    "The innkeeper (company commission)": "Karczmarz (zlecenie kompanii)", "The innkeeper": "Karczmarz", "The locals": "Miejscowi", "The innkeeper has nothing new.": "Karczmarz nie ma nic nowego.", "The locals have nothing new.": "Miejscowi nie mają nic nowego.",
    "Task given up.": "Zadanie porzucone.", "That task is already over.": "To zadanie już się skończyło.", "This one can't be given up.": "Tego nie można porzucić.",
    "They haven't heard anything worth telling.": "Nie słyszeli nic, o czym warto mówić.", "Nothing much is going on that way.": "W tamtą stronę nic się nie dzieje.",
    "Hero of the hold": "Bohater krainy", "Friend of the hold": "Przyjaciel krainy", "Familiar face": "Znajoma twarz", "Stranger": "Obcy", "Trouble": "Kłopot", "Thane": "Tan",
    "Over a drink": "Przy kuflu", "Word on the street": "Wieści z ulicy", "Just talk": "Tylko gadanie", "The rumour was true": "Plotka była prawdziwa",
    "Closed. Back in the morning (08:00).": "Zamknięte. Wracamy rano (08:00).", "Knock": "Zapukaj", "You knocked, and they let you in.": "Zapukałeś i cię wpuścili.",
    "Night Owl: no extra charge.": "Nocny Marek: bez dopłaty.",
    "\ue101 Find the camp": "\ue101 Znajdź obóz", "\ue10e Search for them": "\ue10e Szukaj ich", "\ue15a Word around Skyrim": "\ue15a Wieści ze Skyrim",
    "Find the camp": "Znajdź obóz", "Search for them": "Szukaj ich", "Search for the cart": "Szukaj wozu", "Wait for the lights": "Czekaj na światła", "Track it down": "Wytrop to",
    "Word around Skyrim": "Wieści ze Skyrim",
    "Ask innkeepers what's new, or chat with the locals in the streets. Rumours put a mark on your map and last about a day and a half. Most are true. Some aren't.":
      "Pytaj karczmarzy, co słychać, albo zagaduj miejscowych na ulicach. Plotki stawiają znacznik na mapie i trwają około półtora dnia. Większość jest prawdziwa. Niektóre nie.",
    "Red Hilda": "Czerwona Hilda", "Ulf Two-Knives": "Ulf Dwa Noże", "Sorli the Grim": "Sorli Ponury", "Bjartur Half-Ear": "Bjartur Półucho", "Mjoll the Black": "Mjoll Czarna",
    "Agnar Crow-Feet": "Agnar Wronia Stopa", "Old Thrynn": "Stary Thrynn", "Old Scar": "Stara Blizna", "Grandmother Bear": "Babka Niedźwiedzica", "the Grey Pack": "Szara Wataha",
    "the Restless Wight": "Niespokojny Upiór", "the Lantern Draugr": "Draugr z Latarnią", "a Barrow Lord": "Pan kurhanu", "the Pale Watcher": "Blady Strażnik",
    "Forsworn raiders": "najeźdźcy Krzywoprzysięzców", "kidnappers": "porywacze", "a pack of wolves": "wataha wilków",
    "the miller's boy": "syn młynarza", "a young hunter": "młody myśliwy", "the farmer's daughter": "córka rolnika", "an old priest of Arkay": "stary kapłan Arkaya",
    "the innkeeper's cousin": "kuzyn karczmarza", "a courier from the Jarl": "goniec od jarla",
    "a Khajiit trader": "kupiec Khajiitów", "an Imperial merchant": "cesarski kupiec", "a Nord fur trader": "nordycki handlarz futrami", "a pedlar from Cyrodiil": "domokrążca z Cyrodiil",
    "A farmhand": "Parobek", "An old woman by the well": "Staruszka przy studni", "A guard off duty": "Strażnik po służbie", "A kid with a wooden sword": "Dzieciak z drewnianym mieczem",
    "A beggar": "Żebrak", "A hunter selling pelts": "Myśliwy sprzedający skóry", "A drunk outside the inn": "Pijak przed karczmą",
    "Bandits about": "Bandyci w okolicy", "A lost shipment": "Zgubiony ładunek", "Strange lights": "Dziwne światła", "Someone's missing": "Ktoś zaginął", "A beast on the prowl": "Bestia na łowach",
    // ---- misc story bits
    "Expedition": "Wyprawa", "The Jarl's contracts": "Kontrakty jarla", "(needs meat)": "(potrzeba mięsa)",
  };
  const PATS = [
    // dungeons.js
    ["The {0} falls.", "{0} pada."], ["{0}The {1} falls.", "{0}{1} pada."],
    ["The {0} catches up with you.", "{0} cię dogania."],
    ["You turn and run.", "Odwracasz się i uciekasz."],
    ["The {0} can't keep up, and you slip past into the next passage.", "{0} nie nadąża, a ty wymykasz się do następnego korytarza."],
    ["{0} catches you.", "{0} cię dopada."],
    ["Behind it stands a chest full of treasure: {0} gold.", "Za nim stoi skrzynia pełna skarbów: {0} złota."],
    ["Behind it stands a chest full of treasure: {0} gold, {1}.", "Za nim stoi skrzynia pełna skarbów: {0} złota, {1}."],
    ["It belongs to the whole party... for now.", "Należy do całej drużyny… na razie."],
    ["It belongs to the whole party... for now.{0}", "Należy do całej drużyny… na razie.{0}"],
    ["Clean blows: the lid splits and little is ruined.", "Czyste ciosy: wieko pęka i niewiele się psuje."],
    ["You salvage {0} gold.", "Odzyskujesz {0} złota."],
    ["You find the trigger by stepping on it (−{0} health).", "Znajdujesz spust, nadeptując na niego (−{0} zdrowia)."],
    ["You find the trigger by stepping on it (−{0} health).{1}", "Znajdujesz spust, nadeptując na niego (−{0} zdrowia).{1}"],
    ["You grit your teeth and push through (−{0} health).", "Zaciskasz zęby i przepychasz się dalej (−{0} zdrowia)."],
    ["You grit your teeth and push through (−{0} health).{1}", "Zaciskasz zęby i przepychasz się dalej (−{0} zdrowia).{1}"],
    ["You climb back into daylight with {0}.", "Wychodzisz z powrotem na światło dnia: {0}."],
    ["You climb back into daylight with {0}.{1}", "Wychodzisz z powrotem na światło dnia: {0}.{1}"],
    ["Set them to {0}", "Ustaw je: {0}"],
    // dunevents.js: "{0} The {1} falls." is covered by the sentence split
    // dungeongames.js
    ["Found {0} of {1}.", "Znaleziono {0} z {1}."],
    ["{0} is playing. What happens, happens to you too.", "{0} gra. Co się stanie, stanie się też tobie."],
    // dundropout.js
    ["{0} is back online.", "{0} wraca do gry."], ["{0} are back online.", "{0} wracają do gry."],
    // deepdelve.js
    ["Veteran, Legendary and Mythic open at level {0}.", "Weteran, Legendarny i Mityczny otwierają się na poziomie {0}."],
    ["Descend to level {0}: {1}", "Zejdź na poziom {0}: {1}"],
    ["Camp on level {0}", "Obóz na poziomie {0}"],
    ["You make camp in a quiet corner of level {0}.", "Rozbijasz obóz w cichym kącie poziomu {0}."],
    ["You go down to level {0}: {1}.", "Schodzisz na poziom {0}: {1}."],
    ["You go down to level {0}: {1}.{2}", "Schodzisz na poziom {0}: {1}.{2}"],
    ["They found your camp: a {0} came out of the dark.", "Znaleźli twój obóz: z ciemności wyszedł {0}."],
    ["You climb all the way back up and out.", "Wspinasz się aż na górę i wychodzisz."],
    ["Everything you found down there is yours now.", "Wszystko, co tam znalazłeś, jest teraz twoje."],
    ["Everything you found down there is yours now ({0}).", "Wszystko, co tam znalazłeś, jest teraz twoje ({0})."],
    ["You ran for it and dropped the expedition's finds ({0}) on the way up.", "Uciekłeś i po drodze na górę zgubiłeś łupy wyprawy ({0})."],
    ["You took an injury in that fight ({0} of {1}): you hit a little softer and take a little more, until you rest or climb out.",
      "Odniosłeś w tej walce ranę ({0} z {1}): bijesz trochę słabiej i obrywasz trochę mocniej, dopóki nie odpoczniesz albo nie wyjdziesz."],
    ["You eat {0} and rest ({1} → {2} health, {3} injury left).", "Jesz: {0} i odpoczywasz ({1} → {2} zdrowia, została {3} rana)."],
    ["You eat {0} and rest ({1} → {2} health, {3} injuries left).", "Jesz: {0} i odpoczywasz ({1} → {2} zdrowia, ran zostało: {3})."],
    ["{0}You eat {1} and rest ({2} → {3} health, {4} injury left).", "{0}Jesz: {1} i odpoczywasz ({2} → {3} zdrowia, została {4} rana)."],
    ["{0}You eat {1} and rest ({2} → {3} health, {4} injuries left).", "{0}Jesz: {1} i odpoczywasz ({2} → {3} zdrowia, ran zostało: {4})."],
    // dragons.js
    ["The {0} circles overhead.", "{0} krąży nad głową."],
    // dwemer.js
    ["Dwemer Tinkerer: +{0} Dwarven Metal Ingot.", "Majsterkowicz Dwemerów: +{0} sztaba krasnoludzkiego metalu."],
    // legendary.js
    ["{0} must reach 100 before it can be made Legendary (it is {1}).", "{0}: musi dojść do 100, zanim stanie się legendarna (teraz {1})."],
    ["{0} is Legendary ({1}★).", "{0} jest legendarna ({1}★)."],
    ["It starts again from {0} and keeps your perks; it gives +{1} to {2} for good.", "Zaczyna od nowa od {0} i zachowuje twoje atuty; daje na stałe +{1} do: {2}."],
    ["It starts again from {0} and keeps your perks; it gives +{1} to {2} for good (the most stars can give).", "Zaczyna od nowa od {0} i zachowuje twoje atuty; daje na stałe +{1} do: {2} (najwięcej, ile dają gwiazdy)."],
    // thuum.js
    ["Your voice needs {0} more seconds.", "Twój głos potrzebuje jeszcze {0} s."],
    ["YOL{0}! You breathe fire into a heap of deadwood and warm your hands at it.", "YOL{0}! Zionisz ogniem na stos suchych gałęzi i grzejesz przy nim dłonie."],
    // Journal: stealth checks on quest stages (ui.js)
    ["{0} check: {1}% chance (a fight if you're seen)", "test: {0}, {1}% szans (walka, jeśli cię zobaczą)"],
    ["{0} check: {1}% chance (a bounty if you're seen)", "test: {0}, {1}% szans (nagroda za głowę, jeśli cię zobaczą)"],
    ["{0} check: {1}% chance", "test: {0}, {1}% szans"],
    ["lie low {0} more min", "przyczaj się jeszcze {0} min"],
    ["the title “{0}”", "tytuł „{0}”"],
    ["Pays {0} gold.", "Płaci {0} złota."], ["{0} check: {1}%.", "Test: {0}, {1}%."],
    // npctasks.js / rumours.js
    ["Someone at {0}", "Ktoś w: {0}"], ["{0}, the innkeeper", "{0}, karczmarz"],
    ["Clear {0} to its end.", "Oczyść {0} do końca."], ["You're paid the moment you're back on the road.", "Zapłatę dostajesz, gdy tylko wrócisz na drogę."],
    ["Bring {0} {1} to any town's notice board.", "Przynieś {1} ×{0} do tablicy ogłoszeń w dowolnym mieście."],
    ["Find signs of it near {0}: tracks, witnesses, victims.", "Szukaj jej śladów w okolicy: {0}. Tropy, świadkowie, ofiary."],
    ["You know where it'll be.", "Wiesz, gdzie będzie."], ["Track it down near {0}.", "Wytrop ją w okolicy: {0}."],
    ["Ride with the caravan to {0}.", "Jedź z karawaną do: {0}."],
    ["{0} has nothing new.", "{0} nie ma nic nowego."], ["{0} have nothing new.", "{0} nie mają nic nowego."],
    ["Try again in about {0}.", "Spróbuj znowu za mniej więcej {0}."], ["Nothing new yet.", "Na razie nic nowego."], ["Ask again in about {0}.", "Zapytaj znowu za mniej więcej {0}."],
    ["{0} is marked on your map.", "{0}: zaznaczone na mapie."], ["({0} gold for the drink.)", "({0} złota za kolejkę.)"],
    ["“{0}” {1} is marked on your map.", "„{0}” {1}: zaznaczone na mapie."],
    ["Heard in {0}.", "Słyszane w: {0}."], ["It might be true.", "Może to prawda."], ["Gone in about {0}.", "Zniknie za mniej więcej {0}."],
    ["The shops here will serve you until morning.", "Sklepy tutaj obsłużą cię do rana."],
    ["The shops here will serve you until morning, at {0}% over the usual price (and {1}% less for what you sell).", "Sklepy tutaj obsłużą cię do rana, o {0}% drożej niż zwykle (i {1}% mniej za to, co sprzedajesz)."],
    ["Night prices until 08:00: {0}% more to buy, {1}% less for what you sell.", "Ceny nocne do 08:00: kupno o {0}% drożej, sprzedaż o {1}% taniej."],
    ["Knock anyway?", "Zapukać mimo to?"], ["They'll grumble and charge about {0}% more.", "Pomarudzą i policzą jakieś {0}% więcej."],
    ["Hero of {0}", "Bohater: {0}"], ["Rumours heard: {0} · just talk: {1}", "Usłyszane plotki: {0} · samo gadanie: {1}"],
    ["Loot: {0}.", "Łup: {0}."],
    // quests.js
    ["You're spotted and have to run.", "Zauważają cię i musisz uciekać."],
    ["Bounty in {0}: +100 gold.", "Nagroda za twoją głowę w: {0}: +100 złota."],
    ["Try again later, or train {0} ({1}% chance now).", "Spróbuj później albo poćwicz: {0} (teraz {1}% szans)."],
    // sides.js / civilwar.js
    ["{0} of the {1} attacked you in {2} and lost.", "{0} ({1}) zaatakował cię w krainie {2} i przegrał."],
    ["{0} of the {1} attacked you in {2} and lost.{3}", "{0} ({1}) zaatakował cię w krainie {2} i przegrał.{3}"],
    ["+{0} gold; your side gets war points in {1}.", "+{0} złota; twoja strona dostaje punkty wojenne w krainie {1}."],
    ["+{0} gold and a {1}; your side gets war points in {2}.", "+{0} złota i {1}; twoja strona dostaje punkty wojenne w krainie {2}."],
    ["You tear off the colours of the {0} and swear yourself to the {1} for {2} gold.", "Zrywasz barwy strony {0} i przysięgasz wierność stronie {1} za {2} złota."],
    ["You start again as {0}.", "Zaczynasz od nowa jako {0}."],
    ["Your old side's perks are gone; {0} perk point came back.", "Atuty dawnej strony przepadły; wrócił {0} punkt atutu."],
    ["Your old side's perks are gone; {0} perk points came back.", "Atuty dawnej strony przepadły; wróciło punktów atutów: {0}."],
    ["You've sworn yourself to the {0}.", "Przysięgałeś wierność: {0}."],
    ["{0} won't talk to you.", "{0} nie chce z tobą rozmawiać."],
    // daedric.js
    ["You read the Oghma Infinium and walk the {0}.", "Czytasz Oghmę Infinium i wkraczasz na {0}."],
    ["the Ebony Blade drinks (+{0})", "Hebanowe Ostrze pije (+{0})"],
    // curses.js / beastpaths.js
    ["Needs {0}", "Wymaga: {0}"], ["drain life {0}", "wysysanie życia {0}"],
    ["{0} · you feed on it (+{1} health)", "{0} · żywisz się nim (+{1} zdrowia)"],
    ["Ready in {0} round", "Gotowe za {0} rundę"], ["Ready in {0} rounds", "Gotowe za {0} {0:pl:rundę|rundy|rund}"],
    ["In the carriage: {0} gold.", "W powozie: {0} złota."],
    ["In the carriage: {0} gold and a Potion of Cure Disease, kept for the servants.", "W powozie: {0} złota i mikstura leczenia chorób, trzymana dla służby."],
    ["Stage {0}", "Etap {0}"],
    // blackreach.js
    ["You pick {0} Glowing Mushroom and {1} Crimson Nirnroot.", "Zbierasz: świecący grzyb ×{0} i szkarłatny nirnroot ×{1}."],
    // solstheim.js
    ["How the Skaal mine stalhrim. Needs Smithing {0}.", "Jak Skaalowie wydobywają stalhrim. Wymaga Kowalstwa {0}."],
    ["Sail to {0}", "Płyń do: {0}"], [" Sail to {0}", " Płyń do: {0}"],
    ["{0} Bend Will: the dragon bows its head and turns on its own kind", "{0} Nagięcie Woli: smok pochyla łeb i zwraca się przeciw swoim"],
    // treasure.js (English source of the Polish lines the module adds itself)
    ["It lies {0} of {1}, {2} away.", "Leży {0} od {1}, {2} stąd."],
    // heists.js
    ["Corruption in {0}", "Korupcja: {0}"],
  ];
  // reward lines in the Journal say: the title “Harbinger of the Companions”
  for (const t of ["Harbinger of the Companions", "Arch-Mage of the College", "Guild Master of the Thieves Guild", "Listener of the Dark Brotherhood", "Legate of the Imperial Legion", "Dragonborn of Solstheim"])
    EX[`the title “${t}”`] = `tytuł „${EX[t]}”`;
  for (const [t, pl] of [["Stormblade", "Ostrze Burzy"], ["Hero of the Dawnguard", "Bohater Straży Świtu"], ["Lord of Volkihar", "Pan Volkihar"]]) EX[`the title “${t}”`] = `tytuł „${pl}”`;
  Object.assign(I18N_STORY.ex, EX);
  I18N_STORY.pats.push(...PATS);
})();
