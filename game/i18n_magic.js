/* i18n_magic.js: Polish translations (full-translation batch "magicitems"). Owned by one translator batch; see the guide at the top of i18n.js.
   Covers magic, perks, skills, powers and shouts: perk descriptions (perks.js reads PERKDESC_PL), standing stones and racial
   powers (powers.js), shout descriptions and Word Wall lines (shouts2.js), out-of-fight spells and spell lines (magic.js),
   Smart AI presets and conditions (aiset.js), spell crafting (spellcraft.js), afflictions' fight lines, perk reset lines.
   Loaded BEFORE i18n.js, so: exact lines → I18N_EXTRA.words, number lines → I18N_EXTRA.pat, sentences with values →
   I18N_STORY.pats (each sentence on its own; {markers} are filled back in and translated when known). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const pl = (n, a, b, c) => { n = Math.abs(+n); if (n !== Math.floor(n)) return b; if (n === 1) return a; const d = n % 10, h = n % 100; return d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
  const tur = (n) => `${n} ${pl(n, "turę", "tury", "tur")}`;

  /* ------------------------------------------------------------------ perk descriptions perks.js didn't have yet.
     Same "10/15/20%" ladders as the English, "na rangę" for "per rank". Official skill names (Retoryka, Skradanie…). */
  const PD = {
    "Merchants buy stolen goods. On a heist the fence takes 15% less of the loot.": "Kupcy skupują kradzione rzeczy. Podczas skoku paser zabiera o 15% mniej łupu.",
    "Your race's gifts (resistances, Imperial luck, Orc forge-blood...) are 25% stronger.": "Dary twojej rasy (odporności, szczęście Cesarskich, kuźnicza krew Orków...) są o 25% silniejsze.",
    "Fishing: you feel the bite. You have half again as long to hook it, and a slack line takes longer to lose the fish.": "Wędkarstwo: czujesz branie. Masz o połowę więcej czasu na zacięcie, a przy luźnej żyłce ryba dłużej nie ucieka.",
    "Your enchanted weapons and staffs use 20% less charge per hit or cast, and every kill puts 3% back into your enchanted weapon.": "Twoja zaklęta broń i kostury zużywają o 20% mniej ładunku na cios lub czar, a każde zabójstwo oddaje 3% ładunku twojej zaklętej broni.",
    "When you harvest by hand, perfect and glowing specimens turn up half again as often.": "Gdy zbierasz ręcznie, idealne i świecące okazy trafiają się o połowę częściej.",
    "Hand harvesting is easier and quicker: wider sweet spots, less work, a second more on the clock, and Quick Gather opens after two harvests instead of three.": "Ręczne zbieranie jest łatwiejsze i szybsze: szersze dobre pola, mniej pracy, sekunda więcej na zegarze, a Szybkie zbieranie otwiera się po dwóch zbiorach zamiast trzech.",
    "Beasts you kill give one extra part 30% of the time.": "Zwierzęta, które zabijesz, w 30% przypadków dają jedną część więcej.",
    "Every garden bed gives one more ingredient each harvest.": "Każda grządka daje przy każdym zbiorze o jeden składnik więcej.",
    "Restore Health, Magicka and Stamina potions work faster: everything comes in one round sooner per rank (a second sooner on the road), never in under two, and 5% more lands the moment you drink.": "Mikstury przywracające zdrowie, magię i wytrzymałość działają szybciej: wszystko wchodzi o jedną rundę wcześniej na rangę (w drodze o sekundę), nigdy w mniej niż dwie, a o 5% więcej działa od razu po wypiciu.",
    "Whispers of things to come you hear in inns come true 20% more often and sooner, and the Jarl's bounty for dealing with them pays 25% more.": "Pogłoski o tym, co nadchodzi, które słyszysz w karczmach, sprawdzają się o 20% częściej i szybciej, a nagroda jarla za uporanie się z nimi jest o 25% wyższa.",
    "Crimes and robbed caravans hurt your name 40% less, and people forget them twice as fast.": "Przestępstwa i obrabowane karawany szkodzą twojemu imieniu o 40% mniej, a ludzie zapominają o nich dwa razy szybciej.",
    "Doors open sooner: the inn's back room, the steward's storeroom and the Jarl's guest room need 25% less standing, and making amends costs 40% less.": "Drzwi otwierają się szybciej: tylna izba w karczmie, spiżarnia zarządcy i komnata gościnna jarla wymagają o 25% mniej poważania, a zadośćuczynienie kosztuje o 40% mniej.",
    "On the road, outrunning trouble, dodging avalanches and taming wild horses is 15% easier. Deep down you always know the way out: leave a deep expedition from any level and keep what you found, and Ancient Darkness can't hide foes from you.": "W drodze ucieczka przed kłopotami, unikanie lawin i oswajanie dzikich koni są o 15% łatwiejsze. W głębinach zawsze znasz wyjście: możesz opuścić głęboką wyprawę z każdego poziomu i zatrzymać znaleziska, a Pradawna Ciemność nie ukryje przed tobą wrogów.",
    "The Khajiit's grand caravan sells to you 15% cheaper and sets aside one more rare item for you. Caravans you meet on the road pay you 25% more to guard their wagons and sell to you 10% cheaper.": "Wielka karawana Khajiitów sprzedaje ci o 15% taniej i odkłada dla ciebie o jeden rzadki przedmiot więcej. Karawany spotkane w drodze płacą ci o 25% więcej za ochronę wozów i sprzedają ci o 10% taniej.",
    "You've learned to take a dragon's charge: dragons hit you 10% softer, and your charges against a dragon attacking a town count 20% more.": "Wiesz, jak przyjąć szarżę smoka: smoki biją cię o 10% słabiej, a twoje szarże na smoka atakującego miasto liczą się o 20% bardziej.",
    "After every charge in a great world event you catch your breath and heal 20% of your health, and your charges at a Daedric rift count 20% more.": "Po każdej szarży w wielkim wydarzeniu świata łapiesz oddech i odzyskujesz 20% zdrowia, a twoje szarże przy daedrycznej szczelinie liczą się o 20% bardziej.",
    "Bandit raiders, ram crews and warlords take 15% more damage from you, and your charges against a siege count 20% more.": "Bandyccy najeźdźcy, obsługa taranów i watażkowie dostają od ciebie o 15% więcej obrażeń, a twoje szarże przeciw oblężeniu liczą się o 20% bardziej.",
    "At a town fair the shops sell to you another 10% cheaper, and every fair game gives you 1 more point.": "Na miejskim jarmarku sklepy sprzedają ci o kolejne 10% taniej, a każda jarmarczna gra daje ci 1 punkt więcej.",
    "Rewards from great world events and fair prizes pay you 20% more gold.": "Nagrody z wielkich wydarzeń świata i jarmarczne wygrane dają ci o 20% więcej złota.",
    "When a hold runs short of food, trade or honesty, its shops raise their prices on you only half as much.": "Gdy w krainie brakuje żywności, handlu albo uczciwości, tamtejsze sklepy podnoszą ci ceny tylko o połowę tego.",
    "The Jarl trusts you: your contracts in a hold crisis count 25% more, exposing crooked guards is easier, and crisis rewards pay 25% more gold.": "Jarl ci ufa: twoje zlecenia w kryzysie krainy liczą się o 25% bardziej, łatwiej zdemaskować skorumpowanych strażników, a nagrody za kryzys dają o 25% więcej złota.",
    "Your homesteads have room for a fourth wing.": "W twoich domostwach jest miejsce na czwarte skrzydło.",
    "At your homestead's armory, improving gear adds 1 more, and the armory makes 6 more arrows a day.": "W zbrojowni twojego domostwa ulepszanie sprzętu dodaje 1 więcej, a zbrojownia robi 6 strzał dziennie więcej.",
    "Your display cases earn twice as much from visitors, and party members who stay over at your homestead always wake Well Rested.": "Twoje gabloty zarabiają na gościach dwa razy więcej, a członkowie drużyny nocujący w twoim domostwie zawsze budzą się Wypoczęci.",
    "When raiders come for your homestead, talking them down works 25% more often, and your steward and the followers living there hit 25% harder and hold the house better while you're away.": "Gdy najeźdźcy przychodzą po twoje domostwo, ugadanie ich udaje się o 25% częściej, a twój zarządca i mieszkający tam towarzysze biją o 25% mocniej i lepiej bronią domu pod twoją nieobecność.",
    "Sneaking past a foe in a dungeon: you're noticed a third slower, the shadows are wider and you hear it turn sooner. Odd things in Unknown rooms (sealed doors, patrols, rope bridges...) go 10% better for you.": "Skradanie się obok wroga w lochu: zauważa cię o jedną trzecią wolniej, cienie są szersze i szybciej słyszysz, że się odwraca. Dziwne rzeczy w Nieznanych komnatach (zapieczętowane drzwi, patrole, mosty linowe...) idą ci o 10% lepiej.",
    "Vampires and werewolves take 20% more from your blows and hit you 10% softer.": "Wampiry i wilkołaki dostają od twoich ciosów o 20% więcej i biją cię o 10% słabiej.",
    "You chew wolfsbane and garlic on the road: half as likely to catch a vampire's or a werewolf's curse.": "W drodze żujesz tojad i czosnek: o połowę rzadziej łapiesz klątwę wampira albo wilkołaka.",
    "Your follower warms to you 50% faster when you do things they like, and cools 25% slower when you don't.": "Twój towarzysz przekonuje się do ciebie o 50% szybciej, gdy robisz to, co lubi, i zraża się o 25% wolniej, gdy nie robisz.",
    "Talking with your follower does twice as much for their loyalty, and they never refuse your orders, however unhappy.": "Rozmowa z towarzyszem daje jego lojalności dwa razy więcej, a on nigdy nie odmawia twoich rozkazów, choćby był niezadowolony.",
    "In a party dungeon vote, your vote counts twice.": "W głosowaniu drużyny w lochu twój głos liczy się podwójnie.",
    "Followers ask you for their personal quest at loyalty 65 instead of 80, and their signature move is 25% stronger.": "Towarzysze proszą cię o swoje osobiste zadanie przy lojalności 65 zamiast 80, a ich popisowy ruch jest o 25% silniejszy.",
    "Your pet bites 15/30% harder, shrugs off 10/20% of the blows it takes and has 10/20% more health. When it's knocked down it gets back up with more health after the fight.": "Twój zwierzak gryzie o 15/30% mocniej, otrząsa się z 10/20% otrzymanych ciosów i ma o 10/20% więcej zdrowia. Powalony wstaje po walce z większym zdrowiem.",
    "Dawnguard only. Bows and crossbows do 25% more damage to vampires and the undead.": "Tylko Straż Świtu. Łuki i kusze zadają wampirom i nieumarłym o 25% więcej obrażeń.",
    "Dawnguard only. In heavy armor, vampires and the undead hit you 15% softer.": "Tylko Straż Świtu. W ciężkim pancerzu wampiry i nieumarli biją cię o 15% słabiej.",
    "Dawnguard only. Gunmar's training: your follower fights 15% harder and shrugs off 10% of the blows they take.": "Tylko Straż Świtu. Szkolenie Gunmara: twój towarzysz walczy o 15% mocniej i otrząsa się z 10% otrzymanych ciosów.",
    "Volkihar only. Your Vampire Lord form lasts 3 turns longer, and changing heals a tenth of your health.": "Tylko Volkihar. Postać Wampirzego Lorda trwa o 3 tury dłużej, a przemiana leczy jedną dziesiątą twojego zdrowia.",
    "Volkihar only. As a Vampire Lord your drain life is 30% stronger.": "Tylko Volkihar. Jako Wampirzy Lord wysysasz życie o 30% mocniej.",
    "Volkihar only. As a Vampire Lord you hit 20% harder and take 10% less damage.": "Tylko Volkihar. Jako Wampirzy Lord bijesz o 20% mocniej i dostajesz o 10% mniej obrażeń.",
    "Stormcloaks only. One-handed blows hit 10% harder in the northern holds (Haafingar, Hjaalmarch, the Pale, Winterhold, Eastmarch).": "Tylko Gromowładni. Ciosy bronią jednoręczną są o 10% mocniejsze w północnych krainach (Haafingar, Hjaalmarch, Blada Kraina, Zimowa Twierdza, Wschodnia Marchia).",
    "Stormcloaks only. Frost hurts you 15% less.": "Tylko Gromowładni. Mróz rani cię o 15% słabiej.",
    "Stormcloaks only. You hit soldiers of the other sides 10% harder.": "Tylko Gromowładni. Żołnierzy innych stron bijesz o 10% mocniej.",
    "Imperial Legion only. With a shield up, blocking stops 8% more.": "Tylko Legion Cesarski. Z uniesioną tarczą blok zatrzymuje o 8% więcej.",
    "Imperial Legion only. Fines and bribes cost 25% less.": "Tylko Legion Cesarski. Grzywny i łapówki kosztują o 25% mniej.",
    "Imperial Legion only. Soldiers of the other sides hit you 10% softer.": "Tylko Legion Cesarski. Żołnierze innych stron biją cię o 10% słabiej.",
    "Aldmeri Dominion only. Destruction spells cost 10% less.": "Tylko Dominium Aldmerów. Zaklęcia Zniszczenia kosztują o 10% mniej.",
    "Aldmeri Dominion only. Magicka comes back 25% faster in fights.": "Tylko Dominium Aldmerów. Magia wraca w walce o 25% szybciej.",
    "Aldmeri Dominion only. You soak up 10% of the magic that soldiers of the other sides throw at you.": "Tylko Dominium Aldmerów. Pochłaniasz 10% magii, którą rzucają w ciebie żołnierze innych stron.",
    "Each piece of Dwemer scrap smelts into one more Dwarven ingot, and you know where to hit a machine: 10% more damage to Dwarven constructs.": "Każdy kawałek dwemerskiego złomu daje po przetopieniu jedną sztabę krasnoludzkiego metalu więcej, a ty wiesz, gdzie uderzyć maszynę: o 10% więcej obrażeń dla krasnoludzkich konstruktów.",
    "In the lockpicking game the sweet spot is 15/30% wider, and a pick bends 25/50% longer before it snaps.": "W grze w otwieranie zamków dobre pole jest o 15/30% szersze, a wytrych gnie się o 25/50% dłużej, zanim pęknie.",
    "Dwemer puzzles show you the next valve or ring to turn, valves hold three more turns before they blow, and half the time a beaten foe in a Dwemer ruin leaves extra scrap.": "Dwemerskie zagadki pokazują ci następny zawór albo pierścień do obrócenia, zawory wytrzymują trzy obroty dłużej, zanim wybuchną, a w połowie przypadków pokonany wróg w dwemerskich ruinach zostawia dodatkowy złom.",
    "The Falmer can't see you, so you learn to hunt them: they hit you 15% softer and take 10% more damage from you.": "Falmerowie cię nie widzą, więc uczysz się na nich polować: biją cię o 15% słabiej i dostają od ciebie o 10% więcej obrażeń.",
    "In heavy armor, Dwarven machines hit you 15% softer.": "W ciężkim pancerzu krasnoludzkie maszyny biją cię o 15% słabiej.",
    "Bosses take 10% more damage from you, and 20% more once they reach their last phase.": "Bossowie dostają od ciebie o 10% więcej obrażeń, a o 20% więcej, gdy dojdą do ostatniej fazy.",
    "A boss's big attacks (the ones it shows a turn ahead) hurt you 25% less.": "Wielkie ataki bossa (te, które zapowiada turę wcześniej) ranią cię o 25% słabiej.",
    "Shatter (a power attack on a chilled foe) hits 40% harder, and it can take a bigger bite out of the foe.": "Roztrzaskanie (potężny atak na zmrożonego wroga) bije o 40% mocniej i może wyrwać wrogowi większy kawałek zdrowia.",
    "Combo setups last a round longer: oil, a mark, a bash or a shout leave the foe open one more round, and burning ground burns one round more.": "Przygotowania do kombinacji trwają rundę dłużej: olej, znak, uderzenie tarczą albo okrzyk zostawiają wroga odsłoniętego o rundę dłużej, a płonąca ziemia płonie rundę dłużej.",
    "When you cover your allies, the blows you take for them hit another 25% softer (60% in all).": "Gdy osłaniasz sojuszników, ciosy, które za nich przyjmujesz, są o kolejne 25% słabsze (razem o 60%).",
    "A hold's tax costs you half as much when you shop there (rank 2: you pay none).": "Podatek krainy kosztuje cię połowę, gdy tam kupujesz (ranga 2: nie płacisz go wcale).",
    "In hold challenges and raids, the champion and the defenders have 10% less health and hit 10% softer.": "W wyzwaniach i najazdach krain czempion i obrońcy mają o 10% mniej zdrowia i biją o 10% słabiej.",
    "Any blow that takes a tenth of a boss's health breaks the big attack it's getting ready, and it reels: its next turn comes later.": "Każdy cios, który zabiera bossowi jedną dziesiątą zdrowia, przerywa wielki atak, który szykuje, a boss się zatacza: jego następna tura przychodzi później.",
    "In festival duels and the Grand Arena, your foes have 10% less health and hit 10% softer, and your Grand Arena score is 10% higher.": "W pojedynkach na festynach i na Wielkiej Arenie twoi przeciwnicy mają o 10% mniej zdrowia i biją o 10% słabiej, a twój wynik na Wielkiej Arenie jest o 10% wyższy.",
    "Festival contests score 8/16% more, and you hold your mead better in the drinking contest.": "Konkursy na festynach dają o 8/16% więcej punktów, a w konkursie picia lepiej trzymasz miód.",
    "The crowd loves you: festival and Grand Arena prize gold is 50% higher, and 4th and 5th place also win a ribbon.": "Tłum cię kocha: złoto z nagród na festynach i Wielkiej Arenie jest o 50% wyższe, a 4. i 5. miejsce też dostają wstęgę.",
    "Treasure maps come clearer: one more landmark, firm roads and a full compass, and you know the hold at once.": "Mapy skarbów są wyraźniejsze: jeden punkt orientacyjny więcej, pewne drogi i pełny kompas, a krainę rozpoznajesz od razu.",
    "You restore relics yourself, anywhere, from one fragment fewer, and collectors pay half again as much for them.": "Sam odnawiasz relikwie, gdziekolwiek, z jednego fragmentu mniej, a kolekcjonerzy płacą za nie o połowę więcej.",
    "Buried treasure holds 25%/50% more gold and an extra gem or relic fragment, and a wrong dig tires you half as long.": "Zakopany skarb ma o 25%/50% więcej złota i dodatkowy klejnot albo fragment relikwii, a kopanie w złym miejscu męczy cię o połowę krócej.",
    "On a legendary hunt every clue counts twice, you read one extra secret from every sign, and tracks and ambushes are easier.": "Na legendarnym polowaniu każdy trop liczy się podwójnie, z każdego śladu odczytujesz jeden sekret więcej, a tropienie i zasadzki są łatwiejsze.",
    "You have read every bestiary in the College: you know what a legendary beast resists before you meet it, and you hit legendary beasts 10% harder.": "Znasz każdy bestiariusz w Akademii: wiesz, na co jest odporna legendarna bestia, zanim ją spotkasz, i bijesz legendarne bestie o 10% mocniej.",
    "When you skin a legendary beast you take 1/2 more pieces of its rare hide, and you are 10/20% more likely to find its unique piece.": "Gdy oprawiasz legendarną bestię, bierzesz 1/2 więcej kawałków jej rzadkiej skóry i masz o 10/20% większą szansę znaleźć jej wyjątkowy łup.",
    "You stop fighting what's in your blood: every affliction's upsides are 50% stronger.": "Przestajesz walczyć z tym, co masz we krwi: dobre strony każdej przypadłości są o 50% silniejsze.",
    "Old prayers and salt lines keep the worst at bay: every affliction's downsides are 40% weaker.": "Stare modlitwy i linie z soli trzymają najgorsze z dala: złe strony każdej przypadłości są o 40% słabsze.",
    "Daedric princes see the old arts in you: deeds for their contracts and for your pact artifact count 50% more.": "Książęta Daedr widzą w tobie stare sztuki: czyny dla ich zleceń i dla twojego artefaktu paktu liczą się o 50% bardziej.",
    "You keep your own mind: an Ascendant artifact's curse is half as strong.": "Zachowujesz własny umysł: klątwa Wzniesionego artefaktu jest o połowę słabsza.",
    "You understand what sleeps in a Daedric artifact: your pact artifact's powers are 25% stronger.": "Rozumiesz, co śpi w daedrycznym artefakcie: moce twojego artefaktu paktu są o 25% silniejsze.",
    "You drive a hard bargain with builders: founding a longhouse and building its rooms cost 20% less when you pay.": "Twardo targujesz się z budowniczymi: założenie długiego domu i budowa jego izb kosztują o 20% mniej, gdy płacisz ty.",
    "You know how to read a plan aloud: the company's battle plan is 50% stronger for you.": "Umiesz odczytać plan na głos: plan bitwy kompanii jest dla ciebie o 50% silniejszy.",
    "You mount the company's trophies properly: their bonuses against each kind of foe count double for you.": "Porządnie wieszasz trofea kompanii: ich premie przeciw każdemu rodzajowi wroga liczą się dla ciebie podwójnie.",
    "The company listens when you plan: once a day (twice at rank 2) you can ask the Expedition Table for three fresh offers, for the whole company.": "Kompania słucha, gdy planujesz: raz dziennie (dwa razy przy randze 2) możesz poprosić Stół Wypraw o trzy świeże oferty dla całej kompanii.",
    "You read the road: an expedition's road event shows you how each choice will turn out, and its choices go 10% better for you.": "Czytasz drogę: wydarzenie w drodze na wyprawie pokazuje ci, jak skończy się każdy wybór, a jego wybory idą ci o 10% lepiej.",
    "You talk the towns up: your share of commission gold is 15/30% bigger.": "Zachwalasz miasta: twój udział w złocie ze zleceń jest o 15/30% większy.",
    "Once a fight, a power attack costs only 1 AP instead of 2.": "Raz na walkę potężny atak kosztuje tylko 1 AP zamiast 2.",
    "Once a fight, a power attack (or a two-blade flurry) costs only 1 AP instead of 2.": "Raz na walkę potężny atak (albo grad ciosów dwiema broniami) kosztuje tylko 1 AP zamiast 2.",
    "Once a fight, a fully drawn aimed shot costs only 1 AP instead of 2.": "Raz na walkę w pełni naciągnięty, wycelowany strzał kosztuje tylko 1 AP zamiast 2.",
    "Once a fight, a big spell (Adept or higher, or a dual cast) costs only 1 AP instead of 2.": "Raz na walkę wielkie zaklęcie (od Adepta w górę albo rzucone oburącz) kosztuje tylko 1 AP zamiast 2.",
    "Every AP you don't spend on your turn gives 5% more guard (up to 10% more, so 40% at most).": "Każdy AP, którego nie wydasz w swojej turze, daje 5% więcej osłony (do 10% więcej, czyli najwyżej 40%).",
    "Once a fight, a melee move reaches a foe in the back row even while their front row stands.": "Raz na walkę ruch wręcz sięga wroga w tylnym szeregu, nawet gdy jego przedni szereg jeszcze stoi.",
    "When you break a foe's channelled spell (a bash, a shock spell, a stun or a stagger), it also staggers.": "Gdy przerwiesz wrogowi podtrzymywane zaklęcie (uderzeniem tarczą, zaklęciem porażenia, ogłuszeniem albo zachwianiem), wróg też się zatacza.",
    "Your arrows and direct spells slip past a Shieldwarden's Cover: they always hit the foe you aim at.": "Twoje strzały i zaklęcia wymierzone prosto omijają Osłonę Tarczownika: zawsze trafiają wroga, w którego celujesz.",
    "Towns trust your maker's mark: orders for crafted goods you finish give the company half again the materials, and a better chance of an extra item.": "Miasta ufają twojemu znakowi rzemieślnika: ukończone przez ciebie zamówienia na wyroby dają kompanii o połowę więcej materiałów i większą szansę na dodatkowy przedmiot.",
    "On a deep expedition, injuries and curses hurt 30/60% less, and you bring one more ration per rank.": "Na głębokiej wyprawie rany i klątwy szkodzą o 30/60% mniej, a ty bierzesz o jedną rację więcej na rangę.",
    "Better finds deeper down: +10/20% gold per depth level, and better odds for gear and gems in the camp chest.": "Głębiej lepsze znaleziska: +10/20% złota za każdy poziom głębokości i lepsze szanse na sprzęt i klejnoty w skrzyni obozowej.",
    "On a heist every lock counts one grade easier per rank, and you bring two spare picks.": "Podczas skoku każdy zamek liczy się o jeden stopień łatwiej na rangę, a ty bierzesz dwa zapasowe wytrychy.",
    "On a heist: +10%/+20% to forged papers, slipping past unseen and walking out calmly, and a failed try raises less suspicion.": "Podczas skoku: +10%/+20% do podrobionych papierów, przemykania niezauważenie i spokojnego wychodzenia, a nieudana próba budzi mniej podejrzeń.",
    "+20% to every heist escape, heist bounties are halved, and once per heist a capture turns into a narrow escape.": "+20% do każdej ucieczki ze skoku, nagrody za skoki są o połowę niższe, a raz na skok schwytanie zamienia się w ucieczkę o włos.",
  };
  if (typeof PERKDESC_PL !== "undefined") { for (const [k, v] of Object.entries(PD)) if (!PERKDESC_PL[k]) PERKDESC_PL[k] = v; }
  /* perk descriptions as they sit in perks.js (with their [Skyrim]/[OURS] note) also translate on screen as they are */
  const W = {};
  {
    const book = typeof PERKDESC_PL !== "undefined" ? PERKDESC_PL : PD;
    try {
      const all = typeof globalThis !== "undefined" && globalThis.PERKS && globalThis.PERKS.BY_ID ? globalThis.PERKS.BY_ID : (typeof window !== "undefined" && window.PERKS ? window.PERKS.BY_ID : null);
      for (const p of Object.values(all || {})) {
        const en = String(p.desc || "").replace(/\s*\[[^\]]*\]\s*$/, ""), v = book[en] || PD[en];
        if (v) { W[p.desc] = v; W[en] = v; }
      }
    } catch (e) { /* no perks table */ }
  }

  Object.assign(W, {
    // ------------------------------------------------------------- perks.js messages
    "You already know this spell": "Już znasz to zaklęcie", "✓ You already know this spell": "✓ Już znasz to zaklęcie",
    "Already maxed.": "Już na maksimum.", "No perk points left. You get one each level.": "Brak punktów atutów. Dostajesz jeden co poziom.",
    "Merchants buy stolen goods.": "Kupcy skupują kradzione rzeczy.", "Merchants buy stolen goods. [Skyrim]": "Kupcy skupują kradzione rzeczy.",
    "not learned": "nie znasz", "Two-Handed perk stars": "Gwiazdy atutów Broni dwuręcznej",

    // ------------------------------------------------------------- standing stones and powers (powers.js)
    "Guardian Stones": "Kamienie Strażnicze", "The Warrior Stone": "Kamień Wojownika", "The Mage Stone": "Kamień Maga", "The Thief Stone": "Kamień Złodzieja",
    "The Lady Stone": "Kamień Damy", "The Lord Stone": "Kamień Lorda", "The Steed Stone": "Kamień Rumaka", "The Apprentice Stone": "Kamień Ucznia",
    "The Atronach Stone": "Kamień Atronacha", "The Lover Stone": "Kamień Kochanka", "The Ritual Stone": "Kamień Rytuału", "The Serpent Stone": "Kamień Węża",
    "The Shadow Stone": "Kamień Cienia", "The Tower Stone": "Kamień Wieży",
    "Combat skills improve 20% faster.": "Umiejętności bojowe rosną o 20% szybciej.",
    "Magic skills improve 20% faster.": "Umiejętności magiczne rosną o 20% szybciej.",
    "Stealth skills improve 20% faster.": "Umiejętności złodziejskie rosną o 20% szybciej.",
    "Healing effects and stamina regenerate 25% faster.": "Zdrowie i wytrzymałość odnawiają się o 25% szybciej.",
    "+50 armor rating and 25% less damage from magic.": "+50 do pancerza i o 25% mniej obrażeń od magii.",
    "+100 carry weight; worn armor weighs nothing.": "+100 do udźwigu; noszony pancerz nic nie waży.",
    "Magicka regenerates twice as fast, but you take double damage from magic.": "Magia odnawia się dwa razy szybciej, ale dostajesz podwójne obrażenia od magii.",
    "+50 magicka, but magicka regenerates 50% slower.": "+50 do magii, ale magia odnawia się o 50% wolniej.",
    "Every skill improves 15% faster.": "Każda umiejętność rośnie o 15% szybciej.",
    "Once a day: the dead rise and fight beside you for the rest of a fight.": "Raz dziennie: umarli powstają i walczą u twego boku do końca walki.",
    "Once a day: paralyze your foe for 5 turns and poison it for 25 damage.": "Raz dziennie: sparaliżuj wroga na 5 tur i zatruj go za 25 obrażeń.",
    "Once a day: turn invisible: your next hit is a sneak attack and the foe misses for 2 turns.": "Raz dziennie: stań się niewidzialny: twój następny cios to atak z ukrycia, a wróg chybia przez 2 tury.",
    "Once a day: open any lock up to Expert without picking it.": "Raz dziennie: otwórz bez wytrycha każdy zamek do poziomu Ekspert.",
    "That stone isn't here.": "Tego kamienia tu nie ma.",
    // racial powers
    "Voice of the Emperor": "Głos Cesarza", "People stop fighting for 8 turns.": "Ludzie przestają walczyć na 8 tur.",
    "Half damage from mages and dragons for 10 turns.": "Połowa obrażeń od magów i smoków przez 10 tur.",
    "Stamina regenerates ten times faster for 10 turns.": "Wytrzymałość odnawia się dziesięć razy szybciej przez 10 tur.",
    "Magicka regenerates 25 times faster for 10 turns.": "Magia odnawia się 25 razy szybciej przez 10 tur.",
    "Command Animal": "Rozkaz dla zwierzęcia", "A beast stops fighting you for 10 turns.": "Zwierzę przestaje z tobą walczyć na 10 tur.",
    "A cloak of fire burns the foe for 8 damage a turn for 10 turns.": "Płaszcz ognia pali wroga za 8 obrażeń na turę przez 10 tur.",
    "Double damage dealt and half damage taken for 10 turns.": "Podwójne zadawane obrażenia i połowa otrzymywanych przez 10 tur.",
    "Night Eye": "Nocne oko", "You fade into the dark: your next hit is a sneak attack.": "Znikasz w mroku: twój następny cios to atak z ukrycia.",
    "Health regenerates ten times faster for 10 turns.": "Zdrowie odnawia się dziesięć razy szybciej przez 10 tur.",
    // shout descriptions (powers.js)
    "Staggers the foe for 1/2/3 turns and hits for 10/20/35.": "Zatacza wroga na 1/2/3 tury i zadaje 10/20/35.",
    "Fire for 50/70/90 damage.": "Ogień za 50/70/90 obrażeń.", "Frost for 50/70/90 damage, and the foe is slowed.": "Mróz za 50/70/90 obrażeń, a wróg zostaje spowolniony.",
    "Freezes the foe solid for 3/5/8 turns.": "Zamraża wroga na kość na 3/5/8 tur.", "Nothing can hurt you for 3/5/8 turns.": "Nic nie może cię zranić przez 3/5/8 tur.",
    "The foe's blows land 30/45/60% softer for the rest of the fight.": "Ciosy wroga są o 30/45/60% słabsze do końca walki.",
    "A beast stops fighting for 5/8/12 turns.": "Zwierzę przestaje walczyć na 5/8/12 tur.",
    "For the rest of the fight: +20/35/50% damage, 15/25/35% less taken.": "Do końca walki: +20/35/50% obrażeń, o 15/25/35% mniej otrzymanych.",
    "On the road: dash ahead 30/60/90 seconds of travel.": "W drodze: skocz naprzód o 30/60/90 sekund podróży.",
    "On the road: sense places within 80/120/160 paces.": "W drodze: wyczuj miejsca w promieniu 80/120/160 kroków.",
    // powers.js messages
    "You don't know that word yet.": "Jeszcze nie znasz tego słowa.", "Already unlocked.": "Już odblokowane.",
    "The Greybeards live at High Hrothgar.": "Siwobrodzi mieszkają w Wysokim Hrothgarze.",
    "The Greybeards nod. They have taught you what they will, for now.": "Siwobrodzi kiwają głowami. Na razie nauczyli cię tego, co chcieli.",
    "You can't shout that yet.": "Jeszcze nie umiesz wykrzyczeć tego okrzyku.", "Shout it while travelling.": "Wykrzycz to w podróży.",
    "You whisper. Nothing new nearby.": "Szepczesz. W pobliżu nic nowego.",
    "Serpent: paralyzed and poisoned for 25": "Wąż: paraliż i trucizna za 25", "Ritual: the dead rise to fight for you": "Rytuał: umarli powstają, by walczyć dla ciebie",
    "Shadow: you turn invisible": "Cień: stajesz się niewidzialny", "Risen dead": "Wskrzeszeni umarli", "Nothing happens": "Nic się nie dzieje",
    "· fire cloak 8": "· płaszcz ognia 8", "fire cloak 8": "płaszcz ognia 8", "· you change back": "· wracasz do swojej postaci", "you change back": "wracasz do swojej postaci",
    "Turn into the beast (werewolf, once a day)": "Zmień się w bestię (wilkołak, raz dziennie)",
    "Become a Vampire Lord (vampire, once a day)": "Stań się Wampirzym Lordem (wampir, raz dziennie)",
    "Use my racial power (once a day)": "Użyj mocy rasowej (raz dziennie)", "Use my standing stone's power (once a day)": "Użyj mocy kamienia strażniczego (raz dziennie)",
    "High Hrothgar": "Wysoki Hrothgar",

    // ------------------------------------------------------------- shouts (shouts2.js)
    "The foe's armor crumbles: your blows hit 15/25/35% harder for the rest of the fight, and it loses 4/6/8 health a turn.": "Pancerz wroga się kruszy: twoje ciosy są o 15/25/35% mocniejsze do końca walki, a wróg traci 4/6/8 zdrowia na turę.",
    "Time crawls for the foe: its blows land half as hard for 3/5/8 turns.": "Czas wlecze się dla wroga: jego ciosy są o połowę słabsze przez 3/5/8 tur.",
    "Forces a dragon to land: it can't fight back for 2/3/4 turns and takes 15/25/35% more damage for the rest of the fight. Does nothing to anything else.": "Zmusza smoka do lądowania: nie może się bronić przez 2/3/4 tury i do końca walki dostaje o 15/25/35% więcej obrażeń. Na nic innego nie działa.",
    "Lightning strikes the foe for 15/20/25 every turn for 4/6/8 turns. Needs open sky.": "Piorun uderza wroga za 15/20/25 co turę przez 4/6/8 tur. Wymaga otwartego nieba.",
    "Your weapons swing with the speed of the wind: +20/35/50% weapon damage for 4/6/8 turns.": "Twoja broń śmiga z prędkością wiatru: +20/35/50% obrażeń od broni przez 4/6/8 tur.",
    "On the road: the sky clears around you for 1/2/4 hours, so snow, fog and storms stop slowing you.": "W drodze: niebo wokół ciebie się przejaśnia na 1/2/4 godziny, więc śnieg, mgła i burze przestają cię spowalniać.",
    "Your voice calls from somewhere else: the foe turns, and your next blow is a sneak attack.": "Twój głos woła z innego miejsca: wróg się odwraca, a twój następny cios to atak z ukrycia.",
    "Beasts fight for you: a beast foe stops fighting for 6/10/14 turns, and a wild animal joins you (6/9/12 damage a turn).": "Zwierzęta walczą dla ciebie: zwierzęcy wróg przestaje walczyć na 6/10/14 tur, a dołącza do ciebie dzikie zwierzę (6/9/12 obrażeń na turę).",
    "A hero of Sovngarde fights at your side for the rest of the fight (14/20/28 damage a turn).": "Bohater z Sovngarde walczy u twego boku do końca walki (14/20/28 obrażeń na turę).",
    "Odahviing answers: under open sky he fights for you (35 damage a turn) for the rest of the fight.": "Odahviing odpowiada: pod otwartym niebem walczy dla ciebie (35 obrażeń na turę) do końca walki.",
    "The Greybeards teach it at High Hrothgar (level 10).": "Siwobrodzi uczą go w Wysokim Hrothgarze (poziom 10).",
    "The Greybeards teach it at High Hrothgar (level 15, after a dragon).": "Siwobrodzi uczą go w Wysokim Hrothgarze (poziom 15, po zabiciu smoka).",
    "Paarthurnax teaches it at High Hrothgar once you have slain 3 dragons.": "Paarthurnax uczy go w Wysokim Hrothgarze, gdy zabijesz 3 smoki.",
    "It comes to you after your fifth dragon.": "Przychodzi do ciebie po piątym smoku.", "It comes to you after your tenth dragon.": "Przychodzi do ciebie po dziesiątym smoku.",
    "The Greybeards at High Hrothgar, and the wall in Bleak Falls Barrow.": "Siwobrodzi w Wysokim Hrothgarze i ściana w Bleak Falls Barrow.",
    "The Greybeards teach WULD.": "Siwobrodzi uczą WULD.", "You have read every wall for it.": "Przeczytałeś już każdą ścianę z tym okrzykiem.",
    "Borri teaches you WULD: Whirlwind Sprint": "Borri uczy cię WULD: Wirujący sprint",
    "Arngeir teaches you Throw Voice (ZUL MEY GUT); ZUL is yours already": "Arngeir uczy cię Rzutu głosem (ZUL MEY GUT); ZUL jest już twoje",
    "the four masters shout Clear Skies into you: LOK VAH KOOR": "czterej mistrzowie wykrzykują w ciebie Czyste niebo: LOK VAH KOOR",
    "on the summit, Paarthurnax gives you Dragonrend: JOOR ZAH FRUL, the shout made to bring dragons down": "na szczycie Paarthurnax daje ci Smoczy rozpruwacz: JOOR ZAH FRUL, okrzyk stworzony, by strącać smoki",
    "A name burns in your mind: OD AH VIING. Call Dragon is yours.": "Imię płonie w twoim umyśle: OD AH VIING. Wezwanie smoka jest twoje.",
    "The heroes of Sovngarde hear of you: HUN KAAL ZOOR. Call of Valor is yours.": "Bohaterowie Sovngarde słyszą o tobie: HUN KAAL ZOOR. Zew męstwa jest twój.",
    "Wild animal": "Dzikie zwierzę", "Word Wall": "Ściana Słów", "the beast turns to your side, and": "zwierzę przechodzi na twoją stronę, a",
    "Ysgramor": "Ysgramor", "Gormlaith Golden-Hilt": "Gormlaith Złotorękojeść", "Felldir the Old": "Felldir Stary", "Hakon One-Eye": "Hakon Jednooki", "Odahviing": "Odahviing",

    // ------------------------------------------------------------- spells out of a fight (magic.js)
    "You don't know that spell.": "Nie znasz tego zaklęcia.", "Not now: you're in a fight.": "Nie teraz: walczysz.",
    "Candlelight: a floating light shows you the way. Better odds against dungeon traps for 6 in-game hours.": "Blask świecy: unoszące się światło wskazuje ci drogę. Lepsze szanse z pułapkami w lochach przez 6 godzin w grze.",
    "Detect Life: you sense everything that breathes around you. +15% to stay hidden for 3 in-game hours.": "Wykrycie życia: wyczuwasz wszystko, co oddycha wokół ciebie. +15% do pozostania w ukryciu przez 3 godziny w grze.",
    "Soft Step: your steps go quiet. +10% to stay hidden for 6 in-game hours.": "Cichy krok: twoje kroki cichną. +10% do pozostania w ukryciu przez 6 godzin w grze.",
    "Transmute needs iron or silver ore in your pack.": "Transmutacja wymaga rudy żelaza albo srebra w plecaku.",
    "Unweave: there's nothing on you to unweave.": "Rozsupłanie: nie ma na tobie nic do rozsupłania.",
    "Waystone needs open sky. Step outside first.": "Kamień drogi wymaga otwartego nieba. Najpierw wyjdź na zewnątrz.",
    "Stand still to set a Waystone.": "Zatrzymaj się, żeby postawić Kamień drogi.", "Waystone Return needs a Waystone. Cast Waystone somewhere first.": "Powrót do kamienia wymaga Kamienia drogi. Najpierw gdzieś rzuć Kamień drogi.",
    " The soul slips away: you had no empty soul gem.": " Dusza się wymyka: nie masz pustego klejnotu duszy.", "The soul slips away: you had no empty soul gem.": "Dusza się wymyka: nie masz pustego klejnotu duszy.",
    "Common Soul Gem (empty)": "Zwykły klejnot duszy (pusty)", "Greater Soul Gem (empty)": "Większy klejnot duszy (pusty)", "Greater Soul Gem (filled)": "Większy klejnot duszy (pełny)",
    ", and slows": " i spowalnia", "bow (no arrows needed)": "łuk (bez strzał)", "sun damage (undead only)": "obrażeń od słońca (tylko nieumarli)",

    // ------------------------------------------------------------- spell crafting (spellcraft.js)
    Heal: "Leczenie", "Heal over time": "Leczenie z czasem", Ward: "Ochrona", Armor: "Pancerz", Paralyze: "Paraliż", Fear: "Strach", Calm: "Spokój",
    "Turn undead": "Odpędzanie nieumarłych", Courage: "Odwaga", "Soul trap": "Pułapka dusz", "burning ground": "płonąca ziemia", cloak: "płaszcz", rune: "runa",
    "Pick at least one effect.": "Wybierz co najmniej jeden efekt.", "Pick two different effects.": "Wybierz dwa różne efekty.",
    "You can only use effects from spells you know.": "Możesz użyć tylko efektów zaklęć, które znasz.",
    "Stillbind, Fright, Hush and Turn Undead can't be combined with each other.": "Bezruchu, Popłochu, Uciszenia i Zgromienia umarłych nie da się ze sobą łączyć.",
    "Spells are crafted at the College of Winterhold.": "Zaklęcia tworzy się w Akademii w Zimowej Twierdzy.",

    // ------------------------------------------------------------- afflictions and perk reset (temples)
    "the Temple of Kynareth": "świątynia Kynareth", "the Temple of Mara": "świątynia Mary", "the Temple of the Divines": "Świątynia Bóstw",
    "the Temple of Dibella": "świątynia Dibelli", "the Temple of Talos": "świątynia Talosa", "the Hall of the Dead": "Sala Zmarłych",
    "The Temple of Kynareth": "Świątynia Kynareth", "The Temple of Mara": "Świątynia Mary", "The Temple of the Divines": "Świątynia Bóstw",
    "The Temple of Dibella": "Świątynia Dibelli", "The Temple of Talos": "Świątynia Talosa", "The Hall of the Dead": "Sala Zmarłych",
    " · bad omen: you stumble (−{n} stamina)": " · zły omen: potykasz się (−{n} wytrzymałości)", " · the hum drains {n} magicka": " · brzęczenie wysysa {n} magii",
    " · the hum drains {n} stamina": " · brzęczenie wysysa {n} wytrzymałości", "Word Walls": "Ściany Słów",
    "· bad omen: you stumble (−{n} stamina)": "· zły omen: potykasz się (−{n} wytrzymałości)", "· the hum drains {n} magicka": "· brzęczenie wysysa {n} magii", "· the hum drains {n} stamina": "· brzęczenie wysysa {n} wytrzymałości",
    "Hall of the Vigilant": "Sala Czujnych", "Weynon Stones": "Kamienie Weynon", " (drops again a week after each reset)": " (spada znowu tydzień po każdym resecie)",
    "(drops again a week after each reset)": "(spada znowu tydzień po każdym resecie)",

    // ------------------------------------------------------------- Smart AI presets and rule conditions (aiset.js)
    Balanced: "Zrównoważony", Aggressive: "Agresywny", Careful: "Ostrożny",
    "Potions when hurt, power attacks while you have the stamina and on a staggered foe.": "Mikstury, gdy jesteś ranny, potężne ataki, póki masz wytrzymałość, i na zataczającego się wroga.",
    "Opens with a power shot, keeps shooting, drinks when hurt.": "Zaczyna od potężnego strzału, strzela dalej, pije, gdy jest ranny.",
    "The right element for the foe's weakness, a sword when magicka runs low.": "Żywioł dobrany do słabości wroga, miecz, gdy kończy się magia.",
    "Keeps friends and yourself standing; wards against casters.": "Utrzymuje przyjaciół i ciebie na nogach; ochrony przeciw magom.",
    "A summon or a raised corpse first, then curses and spells from behind it.": "Najpierw przywołaniec albo wskrzeszony trup, potem klątwy i zaklęcia zza jego pleców.",
    "Heals when hurt, drinks magicka when low, and casts your strongest spell; the staff or sword only when magicka runs dry.": "Leczy się, gdy jest ranny, pije magię, gdy jej mało, i rzuca twoje najsilniejsze zaklęcie; kostur albo miecz dopiero, gdy magia się skończy.",
    "Always tries to sneak up first, opens with a power attack, drinks early.": "Zawsze najpierw próbuje się podkraść, zaczyna od potężnego ataku, pije wcześnie.",
    "Hybrid + Spread practice: in easy fights it rotates weapons, blocks and every school you know, so all your skills grow. Dangerous fights it plays to win.": "Hybryda + rozłożony trening: w łatwych walkach zmienia broń, bloki i każdą znaną ci szkołę, więc rosną wszystkie twoje umiejętności. Niebezpieczne walki gra na wygraną.",
    "Turn number is at most": "Numer tury najwyżej", "Enemy is staggered": "Wróg się zatacza", "Enemy is paralyzed, calmed or scared": "Wróg jest sparaliżowany, uspokojony lub przestraszony",
    "Enemy casts spells": "Wróg rzuca zaklęcia", "Enemy shoots arrows": "Wróg strzela z łuku", "Enemy is weak to fire": "Wróg jest słaby na ogień",
    "Enemy is weak to frost": "Wróg jest słaby na mróz", "Enemy is weak to shock": "Wróg jest słaby na porażenie", "Enemy is burning": "Wróg się pali",
    "I'm burning": "Palę się", "I'm chilled": "Jestem zmrożony", "Friends fight beside me": "Przyjaciele walczą obok mnie", "Rain, snow, fog or storm": "Deszcz, śnieg, mgła lub burza",
    "Run away (road and crisis fights, not in dungeons)": "Uciekaj (walki w drodze i w kryzysach, nie w lochach)",

    // ------------------------------------------------------------- skill-up banner: already Polish in skillup.js (kept as is)
    "Nowy poziom": "Nowy poziom", "Dotknij, aby pominąć": "Dotknij, aby pominąć", "Wybierz zdrowie, magię lub wytrzymałość": "Wybierz zdrowie, magię lub wytrzymałość",
    "Wzrost umiejętności jak w Skyrim": "Wzrost umiejętności jak w Skyrim",
    "Kilka umiejętności pokazuje się po kolei, szybko. Dotknij napisu, żeby przewinąć dalej.": "Kilka umiejętności pokazuje się po kolei, szybko. Dotknij napisu, żeby przewinąć dalej.",
    "Po walce umiejętności, które urosły trochę bez nowego poziomu, na chwilę pokazują pełznący pasek.": "Po walce umiejętności, które urosły trochę bez nowego poziomu, na chwilę pokazują pełznący pasek.",
    "Nowy poziom postaci ma własny, większy baner Nowy poziom z paskiem poziomu.": "Nowy poziom postaci ma własny, większy baner Nowy poziom z paskiem poziomu.",
    "Wynik walki nie wypisuje już wzrostu umiejętności w jednej długiej linii; słowa towarzysza po walce mają własną linię.": "Wynik walki nie wypisuje już wzrostu umiejętności w jednej długiej linii; słowa towarzysza po walce mają własną linię.",
    "Gdy umiejętność rośnie, na górze ekranu pojawia się napis (\"Broń jednoręczna wzrasta do 31\") nad cienkim paskiem, który się napełnia. Po przekroczeniu poziomu pasek dobiega do końca, błyska, cicho dzwoni i rusza od zera.":
      "Gdy umiejętność rośnie, na górze ekranu pojawia się napis (\"Broń jednoręczna wzrasta do 31\") nad cienkim paskiem, który się napełnia. Po przekroczeniu poziomu pasek dobiega do końca, błyska, cicho dzwoni i rusza od zera.",
    "Every skill point you gain moves this bar (higher skills move it more), so every skill counts.": "Każdy zdobyty punkt umiejętności przesuwa ten pasek (wyższe umiejętności bardziej), więc liczy się każda umiejętność.",
  });
  Object.assign(I18N_EXTRA.words, W, { "Heals you at the end of each round": "Leczy cię na koniec każdej rundy" });

  /* ------------------------------------------------------------------ lines with numbers and names (regex on the whole text) */
  const EL = { fire: "od ognia", frost: "od mrozu", shock: "od porażenia", poison: "od trucizny", sun: "od słońca" };
  const N = (t) => { try { if (typeof I18N !== "undefined") { const r = I18N.tr(t); if (r != null) return r; } } catch (e) { /* English */ } return t; };
  I18N_EXTRA.pat.push(
    // Magic menu: "Firebolt · not learned" (the name half is translated elsewhere)
    [/^(.+) · not learned$/, (m) => `${N(m[1])} · nie znasz`],
    [/^Your voice needs (\d+) more seconds?\.$/, (m) => `Twój głos potrzebuje jeszcze ${m[1]} ${pl(m[1], "sekundy", "sekund", "sekund")}.`],
    [/^(WULD[A-Z0-9 ]*)! You blur down the road\.$/, (m) => `${m[1]}! Rozmywasz się na drodze.`],
    [/^(LOK[A-Z0-9 ]*)! The clouds tear open and the sky clears\.$/, (m) => `${m[1]}! Chmury się rozdzierają i niebo się przejaśnia.`],
    [/^Word Walls(?: in (.+?))?(?: \((\d+) left\))?\.$/, (m) => `Ściany Słów${m[1] ? `: ${m[1].split(", ").map(N).join(", ")}` : ""}${m[2] ? ` (zostało: ${m[2]})` : ""}.`],
    // fight lines from shouts: "<cry> Ice Form: frozen solid"
    [/^(.*?) ?(.+?) knocks it flat \((\d+)\)$/, (m) => `${m[1] ? m[1] + " " : ""}${N(m[2])} powala go (${m[3]})`],
    [/^(.*?) ?Fire Breath: (\d+)(.*)$/, (m) => `${m[1] ? m[1] + " " : ""}Ognisty oddech: ${m[2]}${m[3]}`],
    [/^(.*?) ?Frost Breath: (\d+), slowed(.*)$/, (m) => `${m[1] ? m[1] + " " : ""}Mroźny oddech: ${m[2]}, spowolniony${m[3]}`],
    [/^(.*?) ?Ice Form: frozen solid$/, (m) => `${m[1] ? m[1] + " " : ""}Lodowa postać: zamrożony na kość`],
    [/^(.*?) ?Kyne's Peace: no beast here$/, (m) => `${m[1] ? m[1] + " " : ""}Pokój Kyne: nie ma tu zwierzęcia`],
    [/^(.*?) ?the beast calms$/, (m) => `${m[1] ? m[1] + " " : ""}zwierzę się uspokaja`],
    [/^(.*?) ?Marked for Death: its armor crumbles$/, (m) => `${m[1] ? m[1] + " " : ""}Naznaczony śmiercią: jego pancerz się kruszy`],
    [/^(.*?) ?Dragonrend: there's no dragon to bring down$/, (m) => `${m[1] ? m[1] + " " : ""}Smoczy rozpruwacz: nie ma tu smoka do strącenia`],
    [/^(.*?) ?Dismay: it feels no fear$/, (m) => `${m[1] ? m[1] + " " : ""}Przerażenie: ono nie czuje strachu`],
    [/^(.*?) ?(?:the beast turns to your side, and )? ?a wild animal answers the call$/, (m) => `${m[1] ? m[1] + " " : ""}${/the beast turns/.test(m[0]) ? "zwierzę przechodzi na twoją stronę, a " : ""}dzikie zwierzę odpowiada na wezwanie`],
    [/^(.*?) ?a hero of Sovngarde steps out of the light$/, (m) => `${m[1] ? m[1] + " " : ""}bohater z Sovngarde wychodzi ze światła`],
    [/^(.*?) ?Odahviing answers from the sky$/, (m) => `${m[1] ? m[1] + " " : ""}Odahviing odpowiada z nieba`],
    // spells: wards, thralls, soul trap, failure
    [/^(.+): your ward flares back to full \((\d+) → (\d+)\)$/, (m) => `${N(m[1])}: twoja ochrona znów rozbłyska w pełni (${m[2]} → ${m[3]})`],
    [/^(.+): a shimmering ward rises \((\d+)\)\. It soaks magic until it breaks$/, (m) => `${N(m[1])}: wznosi się migocząca ochrona (${m[2]}). Pochłania magię, dopóki nie pęknie`],
    [/^(.+) can't find you$/, (m) => `${N(m[1])}: nie może cię znaleźć`],
    [/^Risen (.+)$/, (m) => `Wskrzeszony: ${N(m[1])}`],
    [/^ ?The (.+) rises again to serve you \((\d+) fights?\)\.$/, (m) => ` ${N(m[1][0].toUpperCase() + m[1].slice(1))} powstaje znowu, by ci służyć (${m[2]} ${pl(m[2], "walka", "walki", "walk")}).`],
    [/^ ?You trap its soul: (.+)\.$/, (m) => ` Więzisz jego duszę: ${N(m[1])}.`],
    [/^(.+) crumbles to dust\.$/, (m) => `${N(m[1])} rozsypuje się w proch.`],
    [/^(.+) fizzles\. It's beyond your (.+) for now\.$/, (m) => `${N(m[1])} gaśnie. Na razie to ponad twoje umiejętności (${N(m[2])}).`],
    [/^The College only teaches (.+) to someone with (.+) 90 \(you have (\d+)\)\.$/, (m) => `Akademia uczy zaklęcia ${N(m[1])} tylko kogoś z umiejętnością ${N(m[2])} 90 (masz ${m[3]}).`],
    [/^Waystone: you fix (.+) in your mind\. Cast Waystone Return to come back here from anywhere\.$/, (m) => `Kamień drogi: zapamiętujesz miejsce ${N(m[1])}. Rzuć Powrót do kamienia, żeby wrócić tu z dowolnego miejsca.`],
    [/^Waystone Return: the world folds, and you stand in (.+) again\.$/, (m) => `Powrót do kamienia: świat się składa i znów stoisz w miejscu ${N(m[1])}.`],
    [/^Unweave: the magic unravels\.(?: (.+?))?(?: Gone: (.+)\.)?$/, (m) => `Rozsupłanie: magia się rozplata.${m[1] ? " " + N(m[1]) : ""}${m[2] ? ` Znika: ${m[2].split(", ").map(N).join(", ")}.` : ""}`],
    [/^Clairvoyance: a glowing trail leads (.+?)(?:, about (\d+) min away)?, toward (.+)\.$/, (m) => `Jasnowidzenie: świecący ślad prowadzi ${DIR[m[1]] || m[1]}${m[2] ? `, około ${m[2]} min drogi` : ""}, ku: ${N(m[3])}.`],
    // spell info lines in the Magic menu and on tomes
    [/^A fresh cast grants ((?:\+\d+)(?: → \+\d+)*) health$/, (m) => `Bez aktywnej regeneracji przywraca ${m[1]} pkt. zdrowia`],
    [/^Heals at round end for (\d+) rounds$/, (m) => `Leczy na koniec rundy przez ${m[1]} ${pl(m[1], "rundę", "rundy", "rund")}`],
    [/^Recasting adds to the remaining stacks \(max (\d+)\)\. Extra stacks heal less after the fourth$/, (m) => `Ponowne rzucenie dodaje stosy do pozostałych (maks. ${m[1]}). Po czwartym każdy kolejny stos leczy słabiej`],
    [/^At round end: \+(\d+) health \((\d+) rounds left\)$/, (m) => `Na koniec rundy: +${m[1]} pkt. zdrowia (pozostało ${m[2]} ${pl(m[2], "runda", "rundy", "rund")})`],
    [/^A trap rune: (\d+) (\S+) damage when the foe attacks you$/, (m) => `Runa-pułapka: ${m[1]} obrażeń ${EL[m[2]] || ""}, gdy wróg cię zaatakuje`.replace("  ", " ")],
    // perk requirements and the Polish "next rank" line perks.js writes itself
    [/^Needs (.+?) (\d+)(?: and (.+?))?(\.?)$/, (m) => `Wymaga: ${N(m[1])} ${m[2]}${m[3] ? ` oraz: ${m[3].split(" or ").map(N).join(" lub ")}` : ""}${m[4]}`],
    [/^Needs (.+) first\.$/, (m) => `Najpierw potrzebujesz: ${m[1].split(" or ").map(N).join(" lub ")}.`],
    [/^(.+?)(?: \(rank (\d+)\))? learned\.$/, (m) => `Poznajesz atut: ${N(m[1])}${m[2] ? ` (ranga ${m[2]})` : ""}.`],
    [/^Następna ranga: (.+)\.$/, (m) => m[0]],
    [/^(\d+) (fire|frost|shock|poison) damage every turn for (\d+) turns?(, and slows)?$/, (m) => `${m[1]} obrażeń ${EL[m[2]]} co turę przez ${tur(m[3])}${m[4] ? " i spowalnia" : ""}`],
    [/^A (.+?) of light: (\d+) base damage, using (.+)$/, (m) => `${BOUND[m[1]] || N(m[1])} ze światła: ${m[2]} obrażeń bazowych, umiejętność: ${N(m[3])}`],
    [/^(\d+(?:\.\d+)?) base damage \((.+)\)$/, (m) => `${m[1]} obrażeń bazowych (${N(m[2])})`],
    [/^(\d+(?:\.\d+)?) sun damage \(undead only\)$/, (m) => `${m[1]} obrażeń od słońca (tylko nieumarli)`],
    [/^Spell Tome: (.+)$/, (m) => `Księga zaklęć: ${N(m[1])}`],
    [/^The dragon soul burns through you\. You understand (.+)\.$/, (m) => `Smocza dusza przepala cię na wskroś. Rozumiesz ${m[1]}.`],
    [/^You whisper, and the land answers: (.+)\.$/, (m) => `Szepczesz, a ziemia odpowiada: ${m[1].split(", ").map(N).join(", ")}.`],
    [/^The Greybeards receive you\. (.+)\.$/, (m) => `Siwobrodzi cię przyjmują. ${m[1].split(". ").map((x) => { const r = N(x[0].toLowerCase() + x.slice(1)); return r[0].toUpperCase() + r.slice(1); }).join(". ")}.`],
    [/^You can keep (\d+) crafted spells\. Forget one first\.$/, (m) => `Możesz mieć ${m[1]} ${pl(m[1], "stworzone zaklęcie", "stworzone zaklęcia", "stworzonych zaklęć")}. Najpierw zapomnij jedno.`],
    // afflictions' fight-line tails
    [/^· bad omen: you stumble \(−(\d+) stamina\)$/, (m) => `· zły omen: potykasz się (−${m[1]} wytrzymałości)`],
    [/^· the hum drains (\d+) (magicka|stamina)$/, (m) => `· brzęczenie wysysa ${m[1]} ${m[2] === "magicka" ? "magii" : "wytrzymałości"}`],
    // level-up prompt
    [/^(\d+) level-ups waiting · Choose Health, Magicka or Stamina$/, (m) => `${m[1]} ${pl(m[1], "nowy poziom czeka", "nowe poziomy czekają", "nowych poziomów czeka")} · Wybierz Zdrowie, Magię lub Wytrzymałość`],
    [/^(\d+) level-ups waiting ·$/, (m) => `${m[1]} ${pl(m[1], "nowy poziom czeka", "nowe poziomy czekają", "nowych poziomów czeka")} ·`],
    // the Items header: "Poziom 12 · 0% to level 13. Every skill point…"
    [/^(Poziom|Level) (\d+) · (\d+)% to level (\d+)\. Every skill point you gain moves this bar \(higher skills move it more\), so every skill counts\.$/,
      (m) => `Poziom ${m[2]} · ${m[3]}% do poziomu ${m[4]}. Każdy zdobyty punkt umiejętności przesuwa ten pasek (wyższe umiejętności bardziej), więc liczy się każda umiejętność.`],
    // spell tome verdicts (tomeinfo.js)
    [/^Needs (.+?) (\d+) to learn \(you have (\d+)\)$/, (m) => `Do nauki potrzeba: ${N(m[1])} ${m[2]} (masz ${m[3]})`],
    [/^Your (.+?) (\d+) is enough$/, (m) => `${N(m[1])} ${m[2]}: wystarczy`],
    [/^Your (.+?) (\d+) is under (\d+): it costs more and fizzles (\d+)% of the time$/, (m) => `${N(m[1])} ${m[2]} to mniej niż ${m[3]}: kosztuje więcej i w ${m[4]}% przypadków gaśnie`],
    [/^Words known (\d+) · unlocked (\d+)$/, (m) => `Znane słowa: ${m[1]} · odblokowane: ${m[2]}`],
    [/^(.+) perk stars$/, (m) => `Gwiazdy atutów: ${N(m[1])}`],
  );
  const DIR = { north: "na północ", south: "na południe", east: "na wschód", west: "na zachód", northeast: "na północny wschód", northwest: "na północny zachód",
    southeast: "na południowy wschód", southwest: "na południowy zachód", "north-east": "na północny wschód", "north-west": "na północny zachód", "south-east": "na południowy wschód", "south-west": "na południowy zachód" };
  const BOUND = { sword: "Miecz", battleaxe: "Topór bojowy", "bow (no arrows needed)": "Łuk (bez strzał)", bow: "Łuk", dagger: "Sztylet", greatsword: "Wielki miecz", mace: "Buzdygan", "war axe": "Topór", warhammer: "Młot bojowy" };

  /* afflictions.js translates its own fight lines with I18N.t(): hand it the templates (it loads after this file) */
  if (typeof I18N_AFFL !== "undefined" && I18N_AFFL.tpl) Object.assign(I18N_AFFL.tpl, {
    " · bad omen: you stumble (−{n} stamina)": " · zły omen: potykasz się (−{n} wytrzymałości)",
    " · the hum drains {n} magicka": " · brzęczenie wysysa {n} magii",
    " · the hum drains {n} stamina": " · brzęczenie wysysa {n} wytrzymałości",
  });
})();
