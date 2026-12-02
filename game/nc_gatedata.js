/* nc_gatedata.js: the data behind demon gates (nc_gates.js). [OURS] New campaign, hidden behind CAMPAIGN2.
   Follows CAMPAIGN2.md §4 (the six Hollow Princes) and §12.1 (gates): each Prince has its own gate style, realm kit,
   Hollowborn (soldier / knight / hound / trickster), heralds as gate bosses, a young siege horror for its fortresses,
   anchors (the stolen thing that holds a gate open) and a shard material. Text is EN + PL side by side; the Polish is
   handed to the translator (I18N_EXTRA) when this file loads, so names in fights and lists show in Polish too.

   KINDS[prince] = { id, prince {en,pl}, title, realm, gate/outpost/fortress names, style (gate style line), enter (realm line),
     tint "r,g,b", glow, touched (prefix for demon-touched road foes), creatures {soldier,knight,hound,trickster},
     boss [gate herald, outpost herald, fortress siege horror (young)], mat (shard item), anchors [{id, en, pl}], traps,
     late: true = not on the timetable until the story lets it out (Nhal: after the midpoint) }
   CREATURES[key] = a foe on the dungeon scale (dungeons.js ENEMY). STAGES = gate → outpost (24 h) → fortress (72 h). */
const GATEDATA = (() => {
  const C = (en, pl, health, damage, tags, gold, text, textPl, level, danger, extra) => ({ name: en, pl, health, damage, tags, gold, text, textPl, level, danger, demon: true, ...(extra || {}) });
  const CREATURES = {
    // 1. Vaskareth, the Hollow Smile — lies, masks, stolen faces · the Masquerade of Ash
    vask_soldier: C("Masked reveller", "Zamaskowany biesiadnik", 70, 14, ["demon", "humanoid"], [5, 20], "A dancer in a grey mask waltzes out of nowhere. The music follows it.", "Tancerz w szarej masce wypływa z nicości w walcu. Muzyka idzie za nim.", 6, "medium"),
    vask_knight: C("Masked Knight", "Zamaskowany Rycerz", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "A knight whose mask turns with a click: a new face, a new stance.", "Rycerz, którego maska obraca się z kliknięciem: nowa twarz, nowa postawa.", 12, "high"),
    vask_hound: C("Laughing Hound", "Śmiejący się Ogar", 60, 13, ["demon", "beast"], [0, 0], "Somewhere in the dark a friend calls your name. Then it laughs, and it isn't a friend.", "Gdzieś w ciemności przyjaciel woła cię po imieniu. Potem się śmieje, i to nie jest przyjaciel.", 6, "medium"),
    vask_trickster: C("Smiler", "Uśmiechacz", 80, 15, ["demon", "humanoid"], [5, 25], "Someone you know steps out, smiling a beat too late. It's wearing their face.", "Wychodzi ktoś, kogo znasz, uśmiechając się o chwilę za późno. Nosi jego twarz.", 9, "medium"),
    vask_boss0: C("Masked Herald", "Zamaskowany Herold", 210, 19, ["demon", "humanoid", "elite"], [60, 140], "The herald bows deeply. Behind the mask, nothing breathes.", "Herold kłania się nisko. Pod maską nic nie oddycha.", 18, "high", { epithet: "Herald of the Hollow Smile", epPl: "Herold Pustego Uśmiechu" }),
    vask_boss1: C("Lady Never", "Pani Nigdy", 300, 27, ["demon", "humanoid", "mage", "elite"], [90, 200], "\"You were never invited,\" says the lady in the mirror mask. \"And yet, here you are. Dance.\"", "„Nigdy cię nie zaproszono” — mówi dama w lustrzanej masce. — „A jednak jesteś. Tańcz.”", 24, "high", { epithet: "Herald of Vaskareth", epPl: "Heroldka Vaskaretha" }),
    vask_boss2: C("The Grand Façade (young)", "Wielka Fasada (młoda)", 305, 28, ["demon", "elite", "big"], [140, 300], "A palace front stands up on legs of stone. Its doors open, and something inside wants you.", "Fasada pałacu wstaje na kamiennych nogach. Jej drzwi się otwierają i coś w środku cię chce.", 30, "high", { epithet: "Siege horror of the Masquerade", epPl: "Groza oblężeń Maskarady" }),
    // 2. Ourgrim, the Gnawing King — hunger, rot · the Larder Below
    our_soldier: C("Glutton", "Żarłok", 70, 14, ["demon", "humanoid"], [5, 20], "A swollen thing in an apron licks its fingers and looks at your potions.", "Opuchnięte coś w fartuchu oblizuje palce i patrzy na twoje mikstury.", 6, "medium"),
    our_knight: C("Rot-Swarm", "Rój Zgnilizny", 130, 19, ["demon", "beast", "elite"], [20, 55], "A cloud of fat winter flies takes the shape of a man and comes at you.", "Chmura tłustych zimowych much przybiera kształt człowieka i rusza na ciebie.", 12, "high"),
    our_hound: C("Gnawhound", "Gryzogar", 60, 13, ["demon", "beast"], [0, 0], "A hound all teeth and ribs. Every bite seems to make it bigger.", "Ogar z samych zębów i żeber. Każde ugryzienie zdaje się go powiększać.", 6, "medium"),
    our_trickster: C("Kind Host", "Uprzejmy Gospodarz", 80, 15, ["demon", "humanoid"], [5, 25], "\"Sit, eat, you look hungry.\" The table is set for one. You.", "„Siadaj, jedz, wyglądasz na głodnego.” Stół nakryty dla jednej osoby. Dla ciebie.", 9, "medium"),
    our_boss0: C("The Carver", "Krajczy", 210, 20, ["demon", "humanoid", "elite"], [60, 140], "A butcher as tall as the cellar door sharpens a knife on its own arm.", "Rzeźnik wysoki jak drzwi piwnicy ostrzy nóż o własne ramię.", 18, "high", { epithet: "Herald of the Gnawing King", epPl: "Herold Gryzącego Króla" }),
    our_boss1: C("Mother Mawl", "Matka Mawl", 300, 27, ["demon", "beast", "elite"], [90, 200], "Ourgrim's steward waddles out of the larder, humming, wiping her mouth.", "Zarządczyni Ourgrima wytacza się ze spiżarni, nucąc i wycierając usta.", 24, "high", { epithet: "Steward of Ourgrim", epPl: "Zarządczyni Ourgrima" }),
    our_boss2: C("The Swollen Feast (young)", "Napuchła Uczta (młoda)", 305, 28, ["demon", "beast", "elite", "big"], [140, 300], "A banquet table the size of a longhouse crawls towards you on its legs.", "Stół biesiadny wielkości długiego domu pełznie ku tobie na własnych nogach.", 30, "high", { epithet: "Siege horror of the Larder", epPl: "Groza oblężeń Spiżarni" }),
    // 3. Morrowane, Keeper of the Thousand Debts — bargains, what is owed · the Counting House
    mor_soldier: C("Eyeless clerk", "Bezoki skryba", 70, 14, ["demon", "humanoid"], [5, 20], "A clerk without eyes looks up from its ledger anyway. \"You're overdue.\"", "Skryba bez oczu i tak podnosi wzrok znad księgi. „Zalegasz.”", 6, "medium"),
    mor_knight: C("Oathbound", "Zaprzysiężony", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "A knight wrapped in chains of promises. Every broken one makes it stronger.", "Rycerz owinięty łańcuchami obietnic. Każda złamana czyni go silniejszym.", 12, "high"),
    mor_hound: C("Debt-Hound", "Ogar Długów", 60, 13, ["demon", "beast"], [0, 0], "It sniffs the air for whoever is weakest, and finds them.", "Węszy za najsłabszym i zawsze go znajduje.", 6, "medium"),
    mor_trickster: C("Tallyman", "Rachmistrz", 80, 15, ["demon", "humanoid"], [5, 25], "A polite man with an abacus. \"Just collecting. You won't miss it.\"", "Uprzejmy pan z liczydłem. „Tylko pobieram. Nie zauważysz braku.”", 9, "medium"),
    mor_boss0: C("The Supervisor", "Nadzorca", 210, 23, ["demon", "humanoid", "mage", "elite"], [60, 140], "\"Your account is in arrears,\" says the supervisor, closing the book with a thud.", "„Twoje konto ma zaległości” — mówi nadzorca, zamykając księgę z hukiem.", 18, "high", { epithet: "Herald of the Thousand Debts", epPl: "Herold Tysiąca Długów" }),
    mor_boss1: C("The Auditor", "Audytor", 300, 23, ["demon", "humanoid", "mage", "elite"], [90, 200], "The Auditor reads your whole life aloud in one breath, and adds it up wrong on purpose.", "Audytor czyta całe twoje życie na jednym oddechu i celowo źle je podsumowuje.", 24, "high", { epithet: "Herald of Morrowane", epPl: "Herold Morrowane" }),
    mor_boss2: C("The Collector (young)", "Poborca (młody)", 305, 28, ["demon", "elite", "big"], [140, 300], "A giant with a sack. The sack is full of villages. It wants yours.", "Olbrzym z workiem. W worku są wioski. Chce twojej.", 30, "high", { epithet: "Siege horror of the Counting House", epPl: "Groza oblężeń Domu Rachunków" }),
    // 4. Kaelhurn, the Burning Want — fire, envy, gold-lust · the Gilded Kiln
    kael_soldier: C("Cinder Brute", "Żużlowy Osiłek", 70, 14, ["demon", "humanoid"], [5, 20], "A brute of cracked slag swings a fist still glowing from the furnace.", "Osiłek z popękanego żużlu macha pięścią wciąż żarzącą się z pieca.", 6, "medium"),
    kael_knight: C("Gilded enforcer", "Złocony egzekutor", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "Armour of molten gold that drips and hardens with every step.", "Zbroja z płynnego złota, które kapie i twardnieje z każdym krokiem.", 12, "high"),
    kael_hound: C("Coin-Wyrm", "Monetowy Czerw", 60, 13, ["demon", "beast"], [0, 0], "A long thing of coins and teeth. It grows when gold hits the floor.", "Długie coś z monet i zębów. Rośnie, gdy złoto upada na podłogę.", 6, "medium"),
    kael_trickster: C("Envy Flame", "Płomień Zawiści", 80, 15, ["demon"], [5, 25], "A flame looks at your weapon and grows a copy of it.", "Płomień patrzy na twoją broń i wyrasta mu jej kopia.", 9, "medium"),
    kael_boss0: C("Kiln-Keeper", "Strażnik Pieca", 210, 16, ["demon", "humanoid", "elite"], [60, 140], "The keeper opens its chest like a furnace door. Heat pours out.", "Strażnik otwiera pierś jak drzwi pieca. Wylewa się żar.", 18, "high", { epithet: "Herald of the Burning Want", epPl: "Herold Płonącego Pożądania" }),
    kael_boss1: C("Gold-Tongue", "Złotousty", 300, 27, ["demon", "humanoid", "mage", "elite"], [90, 200], "\"Everything you have,\" it purrs, \"I want more of.\" Fire licks its golden teeth.", "„Wszystkiego, co masz” — mruczy — „chcę więcej.” Ogień liże jego złote zęby.", 24, "high", { epithet: "Herald of Kaelhurn", epPl: "Herold Kaelhurna" }),
    kael_boss2: C("The Kiln Colossus (young)", "Kolos Pieca (młody)", 305, 28, ["demon", "elite", "big"], [140, 300], "A walking furnace, its belly full of melted crowns.", "Chodzący piec, z brzuchem pełnym stopionych koron.", 30, "high", { epithet: "Siege horror of the Kiln", epPl: "Groza oblężeń Pieca" }),
    // 5. Ithrael, the Last Frost — endings, time stopped · the Stilled Sea
    ith_soldier: C("Stillwraith", "Zastygła Zjawa", 70, 14, ["demon", "undead"], [5, 20], "It stands perfectly still. Then it's next to you, and you never saw it move.", "Stoi zupełnie nieruchomo. A potem jest obok ciebie i nie widziałeś, jak się rusza.", 6, "medium"),
    ith_knight: C("Frozen sentinel", "Zamarznięty wartownik", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "A guard frozen mid-shout a thousand years ago finishes the shout.", "Strażnik zamarznięty w pół krzyku tysiąc lat temu kończy krzyk.", 12, "high"),
    ith_hound: C("Rime Hound", "Szronowy Ogar", 60, 13, ["demon", "beast"], [0, 0], "Its breath freezes the moment in front of you.", "Jego oddech zamraża chwilę tuż przed tobą.", 6, "medium"),
    ith_trickster: C("Moment Thief", "Złodziej Chwil", 80, 15, ["demon"], [5, 25], "You swing, and then you haven't swung yet. Something giggles.", "Zamachujesz się, a potem jeszcze się nie zamachnąłeś. Coś chichocze.", 9, "medium"),
    ith_boss0: C("Captain of Stillness", "Kapitan Bezruchu", 210, 23, ["demon", "undead", "elite"], [60, 140], "A sea captain walks out of the ice, his ship still sinking behind him.", "Z lodu wychodzi kapitan, a za nim wciąż tonie jego statek.", 18, "high", { epithet: "Herald of the Last Frost", epPl: "Herold Ostatniego Mrozu" }),
    ith_boss1: C("The Frozen Bride", "Zamarznięta Panna Młoda", 300, 27, ["demon", "undead", "mage", "elite"], [90, 200], "She has waited at the altar for six hundred years. She would like you to wait with her.", "Czeka przy ołtarzu od sześciuset lat. Chciałaby, żebyś poczekał z nią.", 24, "high", { epithet: "Herald of Ithrael", epPl: "Heroldka Ithraela" }),
    ith_boss2: C("The Glacier That Walks (young)", "Idący Lodowiec (młody)", 305, 28, ["demon", "elite", "big"], [140, 300], "The ice wall moves. It's taking its time. It has all of it.", "Ściana lodu się rusza. Nie spieszy się. Ma całą wieczność.", 30, "high", { epithet: "Siege horror of the Stilled Sea", epPl: "Groza oblężeń Zastygłego Morza" }),
    // 6. Nhal, the Quiet That Eats — silence, forgetting · the Unwritten (late: after the midpoint)
    nhal_soldier: C("Blank", "Pustolicy", 70, 14, ["demon", "humanoid"], [5, 20], "A figure without a face. The air around it has no sound.", "Postać bez twarzy. Powietrze wokół niej nie ma dźwięku.", 6, "medium"),
    nhal_knight: C("Unwritten warden", "Niezapisany strażnik", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "A knight in plain white armour. You forget it between blows.", "Rycerz w gładkiej białej zbroi. Zapominasz o nim między ciosami.", 12, "high"),
    nhal_hound: C("Hush Hound", "Ogar Ciszy", 60, 13, ["demon", "beast"], [0, 0], "Your spell dies in your mouth when it looks at you.", "Zaklęcie zamiera ci w ustach, gdy na ciebie patrzy.", 6, "medium"),
    nhal_trickster: C("Eraser", "Wymazywacz", 80, 15, ["demon"], [5, 25], "It touches the air and something you know how to do is gone.", "Dotyka powietrza i coś, co umiesz, znika.", 9, "medium"),
    nhal_boss0: C("The Librarian", "Bibliotekarz", 210, 23, ["demon", "humanoid", "mage", "elite"], [60, 140], "\"Shh.\" The library goes quiet. So do you.", "„Ciii.” Biblioteka milknie. Ty też.", 18, "high", { epithet: "Herald of the Quiet", epPl: "Herold Ciszy" }),
    nhal_boss1: C("The Unnamed", "Bezimienny", 300, 27, ["demon", "humanoid", "mage", "elite"], [90, 200], "It has no name. When it's gone, you won't remember fighting it.", "Nie ma imienia. Gdy zniknie, nie będziesz pamiętać tej walki.", 24, "high", { epithet: "Herald of Nhal", epPl: "Herold Nhala" }),
    nhal_boss2: C("The Unmaking (young)", "Odczynienie (młode)", 305, 28, ["demon", "elite", "big"], [140, 300], "A hole in the world walks towards you. The names on your map go out one by one.", "Dziura w świecie idzie w twoją stronę. Nazwy na twojej mapie gasną jedna po drugiej.", 30, "high", { epithet: "Siege horror of the Unwritten", epPl: "Groza oblężeń Niezapisanego" }),
  };

  // shards (from inside and from demon-touched foes) and a fortress/outpost heart
  const ITEMS = {
    mat_hollow_vaskareth: { name: "Mask Lacquer", pl: "Lakier z Masek", slot: "material", weight: 0.5, value: 60 },
    mat_hollow_ourgrim: { name: "Rot Tallow", pl: "Łój Zgnilizny", slot: "material", weight: 0.5, value: 60 },
    mat_hollow_morrowane: { name: "Debt Coin", pl: "Moneta Długu", slot: "material", weight: 0.1, value: 60 },
    mat_hollow_kaelhurn: { name: "Kiln Gold", pl: "Złoto z Pieca", slot: "material", weight: 0.5, value: 60 },
    mat_hollow_ithrael: { name: "Stillwater Ice", pl: "Lód Martwej Wody", slot: "material", weight: 0.5, value: 60 },
    mat_hollow_nhal: { name: "Blank Page", pl: "Pusta Karta", slot: "material", weight: 0.1, value: 60 },
    mat_gate_heart: { name: "Gate Heart", pl: "Serce Bramy", slot: "material", weight: 2, value: 450, desc: "What held a gate open: still warm, still beating faintly. Smiths and enchanters pay well for it." },   // [nc-final] outposts/fortresses give it on claim; it went missing in the rename
    mat_hollow_heart: { name: "Hollow Heart", pl: "Serce Pustki", slot: "material", weight: 2, value: 450 },
  };

  const K = (id, short, o) => ({ id, ...o, creatures: { soldier: `${short}_soldier`, knight: `${short}_knight`, hound: `${short}_hound`, trickster: `${short}_trickster` }, boss: [`${short}_boss0`, `${short}_boss1`, `${short}_boss2`], mat: `mat_hollow_${id}` });
  const KINDS = {
    vaskareth: K("vaskareth", "vask", { prince: { en: "Vaskareth", pl: "Vaskareth" }, title: { en: "the Hollow Smile", pl: "Pusty Uśmiech" }, realm: { en: "the Masquerade of Ash", pl: "Maskarada Popiołu" },
      gate: { en: "Masquerade Gate", pl: "Wyrwa Maskarady" }, outpost: { en: "Masquerade Outpost", pl: "Placówka Maskarady" }, fortress: { en: "Masquerade Fortress", pl: "Twierdza Maskarady" },
      style: { en: "A door where no door should be, slightly ajar. Warm light and music spill out.", pl: "Drzwi tam, gdzie drzwi być nie powinno, lekko uchylone. Wylewa się ciepłe światło i muzyka." },
      enter: { en: "An endless ballroom under grey chandeliers. The masks on the walls whisper names.", pl: "Bezkresna sala balowa pod szarymi żyrandolami. Maski na ścianach szepczą imiona." },
      tint: "170,160,150", glow: "#f2e6c8", touched: { en: "Masked", pl: "w masce" },
      anchors: [{ id: "widow_ring", en: "a wedding ring stolen from a widow who doesn't remember being married", pl: "obrączka skradziona wdowie, która nie pamięta, że była mężatką" },
        { id: "child_name", en: "a child's name, scratched off a cradle", pl: "imię dziecka zdrapane z kołyski" }, { id: "bard_voice", en: "a bard's singing voice, kept in a music box", pl: "głos barda zamknięty w pozytywce" }],
      traps: ["a floor that shuffles when you blink", "a waltz you can't stop dancing", "a mirror that steps out to block you"] }),
    ourgrim: K("ourgrim", "our", { prince: { en: "Ourgrim", pl: "Ourgrim" }, title: { en: "the Gnawing King", pl: "Gryzący Król" }, realm: { en: "the Larder Below", pl: "Spiżarnia w Dole" },
      gate: { en: "Larder Gate", pl: "Wyrwa Spiżarni" }, outpost: { en: "Larder Outpost", pl: "Placówka Spiżarni" }, fortress: { en: "Larder Fortress", pl: "Twierdza Spiżarni" },
      style: { en: "A split in the ground that smells of bread and fat. The fruit nearby rots as you watch.", pl: "Szczelina w ziemi pachnąca chlebem i tłuszczem. Owoce obok gniją na twoich oczach." },
      enter: { en: "Cellar on cellar on cellar. Hooks, jars, and somewhere below, chewing.", pl: "Piwnica pod piwnicą pod piwnicą. Haki, słoje, a gdzieś niżej mlaskanie." },
      tint: "120,140,60", glow: "#c9d97a", touched: { en: "Gnawed", pl: "nadgryziony" },
      anchors: [{ id: "harvest_bread", en: "the first loaf of a village's harvest", pl: "pierwszy bochen z wiejskich żniw" }, { id: "mothers_spoon", en: "a mother's wooden spoon", pl: "drewniana łyżka matki" }, { id: "feast_toast", en: "the toast from a wedding feast nobody ate", pl: "toast z wesela, na którym nikt nie jadł" }],
      traps: ["a carpet of spore pods", "hooks that swing out of the dark", "a floor of jars that pop underfoot"] }),
    morrowane: K("morrowane", "mor", { prince: { en: "Morrowane", pl: "Morrowane" }, title: { en: "Keeper of the Thousand Debts", pl: "Strażnik Tysiąca Długów" }, realm: { en: "the Counting House", pl: "Dom Rachunków" },
      gate: { en: "Counting Gate", pl: "Wyrwa Rachunków" }, outpost: { en: "Counting Outpost", pl: "Placówka Rachunków" }, fortress: { en: "Counting Fortress", pl: "Twierdza Rachunków" },
      style: { en: "A counting table on an empty road. The coins are stacked to the number of people in the nearest town.", pl: "Stół rachmistrza na pustej drodze. Monety ułożone w stosy na liczbę mieszkańców najbliższego miasta." },
      enter: { en: "Endless ledgers, scales, clerks without eyes. Somewhere, a page with your name.", pl: "Nieskończone księgi, wagi, skrybowie bez oczu. Gdzieś strona z twoim imieniem." },
      tint: "180,150,80", glow: "#f0d890", touched: { en: "Indebted", pl: "zadłużony" },
      anchors: [{ id: "promise", en: "a promise a farmer made to his dying wife", pl: "obietnica, którą rolnik złożył umierającej żonie" }, { id: "iou", en: "an old IOU, signed in blood", pl: "stary weksel podpisany krwią" }, { id: "dowry", en: "a dowry that was never paid", pl: "posag, którego nigdy nie wypłacono" }],
      traps: ["scales that weigh your steps", "a toll gate that bites", "a ledger that writes you down as dead"] }),
    kaelhurn: K("kaelhurn", "kael", { prince: { en: "Kaelhurn", pl: "Kaelhurn" }, title: { en: "the Burning Want", pl: "Płonące Pożądanie" }, realm: { en: "the Gilded Kiln", pl: "Złocony Piec" },
      gate: { en: "Kiln Gate", pl: "Wyrwa Pieca" }, outpost: { en: "Kiln Outpost", pl: "Placówka Pieca" }, fortress: { en: "Kiln Fortress", pl: "Twierdza Pieca" },
      style: { en: "A ring of fire on snow that doesn't melt it. Gold coins rain down inside.", pl: "Pierścień ognia na śniegu, który go nie topi. W środku pada deszcz złotych monet." },
      enter: { en: "A furnace-city where the streets are rivers of molten gold and everything is for sale.", pl: "Miasto-piec, gdzie ulice są rzekami płynnego złota, a wszystko jest na sprzedaż." },
      tint: "220,120,40", glow: "#ffcf6a", touched: { en: "Kiln-scorched", pl: "osmalony w piecu" },
      anchors: [{ id: "jarl_crown", en: "a jarl's crown, half melted", pl: "na wpół stopiona korona jarla" }, { id: "miners_lamp", en: "the lamp of a miner who won't come up", pl: "lampa górnika, który nie chce wyjść na powierzchnię" }, { id: "sisters_locket", en: "a locket one sister stole from the other", pl: "medalion, który jedna siostra ukradła drugiej" }],
      traps: ["a floor of glowing cinders", "a river of gold that pulls you in", "a jet of fire from a crack in the wall"] }),
    ithrael: K("ithrael", "ith", { prince: { en: "Ithrael", pl: "Ithrael" }, title: { en: "the Last Frost", pl: "Ostatni Mróz" }, realm: { en: "the Stilled Sea", pl: "Zastygłe Morze" },
      gate: { en: "Stillwater Gate", pl: "Wyrwa Martwej Wody" }, outpost: { en: "Stillwater Outpost", pl: "Placówka Martwej Wody" }, fortress: { en: "Stillwater Fortress", pl: "Twierdza Martwej Wody" },
      style: { en: "A perfect circle where time has stopped: snow hangs in the air, a bird hangs mid-flight.", pl: "Idealny krąg, w którym stanął czas: śnieg wisi w powietrzu, ptak zawisł w locie." },
      enter: { en: "A frozen ocean. Waves stand like glass mountains, ships hang mid-sinking.", pl: "Zamarznięty ocean. Fale stoją jak szklane góry, statki zawisły w pół tonięcia." },
      tint: "140,190,230", glow: "#dff3ff", touched: { en: "Stilled", pl: "zastygły" },
      anchors: [{ id: "last_breath", en: "a fisherman's last breath, frozen in a bottle", pl: "ostatni oddech rybaka zamrożony w butelce" }, { id: "stopped_clock", en: "a clock stopped at the hour a child was lost", pl: "zegar zatrzymany o godzinie, gdy zaginęło dziecko" }, { id: "unsent_letter", en: "a letter that was never sent", pl: "list, którego nigdy nie wysłano" }],
      traps: ["ice so thin you hear water under it", "a moment that repeats", "a wind that freezes the breath in your chest"] }),
    nhal: K("nhal", "nhal", { prince: { en: "Nhal", pl: "Nhal" }, title: { en: "the Quiet That Eats", pl: "Cisza, Która Pożera" }, realm: { en: "the Unwritten", pl: "Niezapisane" }, late: true,
      gate: { en: "Quiet Gate", pl: "Cicha Wyrwa" }, outpost: { en: "Quiet Outpost", pl: "Cicha Placówka" }, fortress: { en: "Quiet Fortress", pl: "Cicha Twierdza" },
      style: { en: "Nothing. A place that looks normal, but has no name on your map and no sound.", pl: "Nic. Miejsce, które wygląda zwyczajnie, ale nie ma nazwy na mapie i nie wydaje dźwięku." },
      enter: { en: "A white library without end. The books are blank. The shelves hum.", pl: "Biała biblioteka bez końca. Księgi są puste. Półki buczą." },
      tint: "225,225,215", glow: "#ffffff", touched: { en: "Faceless", pl: "bez twarzy" },
      anchors: [{ id: "lost_name", en: "the name of a town nobody can remember", pl: "nazwa miasta, której nikt nie pamięta" }, { id: "blank_portrait", en: "a portrait whose face has worn away", pl: "portret, z którego starła się twarz" }, { id: "silent_bell", en: "a temple bell that makes no sound", pl: "świątynny dzwon, który nie wydaje dźwięku" }],
      traps: ["a corridor that forgets where it leads", "a silence that steals your spell", "shelves that close in"] }),
  };

  /* growth (CAMPAIGN2.md §12.1): a gate for 24 real hours, an outpost until 72, a fortress until it burns out at 120.
     need = points to close (more per extra player); rows = rooms before the boss; radius = corruption (map units, Skyrim ≈ 1 wide);
     foe = toughness on top of dungeons.js tiers; heat = how much it adds to its hold's corruption (0..5) */
  const STAGES = [
    { id: 0, key: "gate", from: 0, rows: 3, dtier: 1, need: 14, per: 8, radius: [0.03, 0.06], foe: 1, gold: 150, shards: 2, heart: 0, heat: 1 },
    { id: 1, key: "outpost", from: 24, rows: 5, dtier: 2, need: 34, per: 12, radius: [0.06, 0.1], foe: 1.08, gold: 350, shards: 4, heart: 1, heat: 2 },
    { id: 2, key: "fortress", from: 72, rows: 6, dtier: 3, need: 60, per: 16, radius: [0.1, 0.15], foe: 1.16, gold: 700, shards: 6, heart: 2, heat: 3 },
  ];
  const LIFE = 120;         // hours: a fortress nobody closed collapses on its own after 5 days (the corruption fades)
  const PTS = { fight: 2, elite: 4, boss: [12, 20, 30] };

  // hand the Polish to the translator (fights, lists and the dungeon chart use the English names)
  if (typeof I18N_EXTRA !== "undefined" || typeof window !== "undefined") {
    const X = (typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : (globalThis.I18N_EXTRA = { words: {}, pat: [] }));
    const add = (en, pl) => { if (en && pl && !(en in X.words)) X.words[en] = pl; };
    for (const c of Object.values(CREATURES)) { add(c.name, c.pl); add(c.text, c.textPl); add(c.epithet, c.epPl); }
    for (const it of Object.values(ITEMS)) add(it.name, it.pl);
    for (const k of Object.values(KINDS)) { for (const f of ["prince", "title", "realm", "gate", "outpost", "fortress", "style", "enter"]) add(k[f].en, k[f].pl); for (const a of k.anchors) add(a.en, a.pl); }
  }
  return { CREATURES, ITEMS, KINDS, STAGES, LIFE, PTS };
})();
if (typeof module !== "undefined") module.exports = GATEDATA;
