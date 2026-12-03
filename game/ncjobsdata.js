/* ncjobsdata.js: the words behind jobs, ranks and monster contracts (ncjobs.js). [OURS, new campaign, HIDDEN]
   CAMPAIGN2.md §11. Every text is { en, pl } (Polish written natively, informal "ty"). Data only, no code.
   A generated job = GIVER × PLACE × TASK (per job line and rank) × TWIST (always one, revealed when the job is done) × REWARD.
   Placeholders: {place} target place, {town} the town you took it in, {chief} a made-up name, {hold} the hold. */
var NCJOBSDATA = (() => {
  // ---------------------------------------------------------------- 40 givers (archetypes; the hold adds the flavour)
  const GIVERS = [
    ["mother", "A worried mother", "Zmartwiona matka"], ["steward", "A greedy steward", "Chciwy zarządca"], ["priest", "A scared priest", "Przestraszony kapłan"],
    ["elder", "A refugee elder", "Starszy uchodźców"], ["smith", "A blacksmith with burnt hands", "Kowal z poparzonymi dłońmi"], ["widow", "A widow in a red shawl", "Wdowa w czerwonej chuście"],
    ["innkeep", "The innkeeper's daughter", "Córka karczmarza"], ["guardcap", "A tired guard captain", "Zmęczony kapitan straży"], ["merchant", "A Khajiit merchant", "Khajiicki kupiec"],
    ["farmer", "A farmer with a limp", "Kulejący rolnik"], ["bard", "A bard who owes money", "Bard, który ma długi"], ["scholar", "A College scholar", "Uczony z Akademii"],
    ["hunter", "An old hunter", "Stary myśliwy"], ["miner", "A miner covered in soot", "Górnik w sadzy"], ["fisher", "A fisherwoman", "Rybaczka"],
    ["noble", "A nervous noble", "Nerwowy szlachcic"], ["child", "A child with a very serious face", "Dziecko z bardzo poważną miną"], ["courier", "A courier with a broken leg", "Kurier ze złamaną nogą"],
    ["healer", "A village healer", "Wiejska uzdrowicielka"], ["drunk", "A drunk who swears it's true", "Pijak, który przysięga, że to prawda"], ["twins", "Two brothers who never agree", "Dwaj bracia, którzy nigdy się nie zgadzają"],
    ["carter", "A carter with a lame horse", "Woźnica z kulawym koniem"], ["shrine", "A shrine keeper", "Strażniczka kapliczki"], ["veteran", "A one-eyed veteran", "Jednooki weteran"],
    ["cook", "A cook from the Jarl's kitchen", "Kucharz z kuchni jarla"], ["thief", "A thief who wants to go straight", "Złodziej, który chce zacząć uczciwie"], ["alch", "A jumpy alchemist", "Roztrzęsiony alchemik"],
    ["orc", "An Orc trader", "Ork handlarz"], ["argonian", "An Argonian dockhand", "Argoniański doker"], ["mage", "A hedge mage", "Wiejski magik"],
    ["mourner", "A man in mourning", "Mężczyzna w żałobie"], ["bride", "A bride a day before her wedding", "Panna młoda dzień przed ślubem"], ["herder", "A goat herder", "Pasterz kóz"],
    ["miller", "The miller's wife", "Żona młynarza"], ["jarlguard", "A housecarl on a secret errand", "Huskarl z tajną misją"], ["pilgrim", "A pilgrim who lost her way", "Pielgrzymka, która zgubiła drogę"],
    ["dog", "A dog with a note in its collar", "Pies z liścikiem za obrożą"], ["gravedig", "A gravedigger", "Grabarz"], ["tax", "A tax collector nobody likes", "Poborca podatkowy, którego nikt nie lubi"],
    ["ghostly", "A pale woman nobody else seems to see", "Blada kobieta, której nikt poza tobą chyba nie widzi"],
  ].map(([id, en, pl]) => ({ id, en, pl }));

  // ---------------------------------------------------------------- tasks per job line and rank (type: clear a place | deliver to a town)
  //  pick: which places fit (camp, lair, cave, ruin, any dungeon, town)
  const LINES = {
    bounty: { name: { en: "Bounty hunter", pl: "Łowca nagród" }, icon: "", ranks: [
      { en: "Outlaw bounties", pl: "Listy gończe", tasks: [
        { type: "clear", pick: "camp", en: "Outlaws hole up at {place}. The hold pays for every one of them.", pl: "Banici zaszyli się w {place}. Twierdza płaci za każdego z nich." },
        { type: "clear", pick: "camp", en: "Somebody's been robbing the road by {place}. Find them, end it.", pl: "Ktoś napada na drodze koło {place}. Znajdź ich i skończ z tym." }] },
      { en: "Named bandit chiefs", pl: "Herszt z imieniem", tasks: [
        { type: "clear", pick: "camp", en: "{chief} runs {place} like a little kingdom. Bring the kingdom down.", pl: "{chief} rządzi w {place} jak w małym królestwie. Obal to królestwo." },
        { type: "clear", pick: "fort", en: "{chief} took {place} and calls it a tax post. It isn't.", pl: "{chief} zajął {place} i nazywa to komorą celną. To nią nie jest." }] },
      { en: "Smiler hunts", pl: "Polowania na Uśmiechniętych", tasks: [
        { type: "clear", pick: "cave", en: "A face that isn't a face was seen at {place}. Find what wears it.", pl: "W {place} widziano twarz, która nie jest twarzą. Znajdź to, co ją nosi." }] },
      { en: "Tallyman bounties", pl: "Nagrody za Rachmistrzów", tasks: [
        { type: "clear", pick: "ruin", en: "A Tallyman is counting debts at {place}. Nobody wants to be on his list.", pl: "Rachmistrz liczy długi w {place}. Nikt nie chce trafić na jego listę." }] },
      { en: "Headtaker", pl: "Łowca Głów", tasks: [
        { type: "clear", pick: "any", tier: 3, en: "A Prince's herald nests in {place}. Take its head, and the hold will sing.", pl: "Herold jednego z Książąt zagnieździł się w {place}. Zdobądź jego głowę, a twierdza będzie śpiewać." }] }] },
    courier: { name: { en: "Courier", pl: "Kurier" }, icon: "", ranks: [
      { en: "Letters", pl: "Listy", tasks: [
        { type: "deliver", pick: "town", en: "A letter for someone in {place}. It smells of lavender.", pl: "List do kogoś w {place}. Pachnie lawendą." },
        { type: "deliver", pick: "town", en: "Three letters, one address: {place}. Don't ask why.", pl: "Trzy listy, jeden adres: {place}. Nie pytaj dlaczego." }] },
      { en: "Parcels that matter", pl: "Paczki, które się liczą", tasks: [
        { type: "deliver", pick: "town", en: "A parcel for {place}. It's heavier than it looks and it ticks.", pl: "Paczka do {place}. Jest cięższa, niż wygląda, i tyka." }] },
      { en: "Secret messages", pl: "Tajne wiadomości", tasks: [
        { type: "deliver", pick: "town", en: "A sealed note for a contact in {place}. Memorise the password, burn the rest.", pl: "Zapieczętowana wiadomość dla kontaktu w {place}. Zapamiętaj hasło, resztę spal." }] },
      { en: "Sealed Vigil post", pl: "Zaplombowana poczta Straży", tasks: [
        { type: "deliver", pick: "town", far: true, en: "Vigil post for {place}. The seal must not break.", pl: "Poczta Straży do {place}. Pieczęć nie może pęknąć." }] },
      { en: "Swiftroad", pl: "Chyża Droga", tasks: [
        { type: "deliver", pick: "town", far: true, due: true, en: "Urgent, to {place}, before the day turns. Run.", pl: "Pilne, do {place}, zanim minie dzień. Biegnij." }] }] },
    guard: { name: { en: "Guard", pl: "Straż" }, icon: "", ranks: [
      { en: "Night watch", pl: "Nocna warta", tasks: [
        { type: "clear", pick: "lair", en: "Something comes from {place} at night. Make the nights quiet again.", pl: "Coś przychodzi nocą od strony {place}. Spraw, żeby noce znów były ciche." }] },
      { en: "Caravan guard", pl: "Straż karawany", tasks: [
        { type: "deliver", pick: "town", en: "Walk the wagon to {place}. Keep your eyes on the trees.", pl: "Odprowadź wóz do {place}. Miej oczy na drzewa." }] },
      { en: "Refugee camp defence", pl: "Obrona obozu uchodźców", tasks: [
        { type: "clear", pick: "camp", en: "Raiders from {place} keep hitting the refugee camp. Hit back first.", pl: "Napastnicy z {place} wciąż napadają na obóz uchodźców. Uderz pierwszy." }] },
      { en: "Gate perimeter", pl: "Pierścień wokół bram", tasks: [
        { type: "clear", pick: "any", tier: 2, en: "Hollow things crawl out near {place}. Hold the line there.", pl: "Pustkowe stwory wypełzają koło {place}. Utrzymaj tam linię." }] },
      { en: "Shield of the Hold", pl: "Tarcza Twierdzy", tasks: [
        { type: "clear", pick: "any", tier: 3, en: "{place} is the hold's weak spot. Make it the strongest.", pl: "{place} to słaby punkt twierdzy. Zrób z niego najmocniejszy." }] }] },
    caravan: { name: { en: "Caravan", pl: "Karawana" }, icon: "", ranks: [
      { en: "Ride along", pl: "Jazda z karawaną", tasks: [
        { type: "deliver", pick: "town", en: "The caravan to {place} needs one more pair of hands. And eyes.", pl: "Karawanie do {place} brakuje jeszcze jednej pary rąk. I oczu." }] },
      { en: "Merchant partner", pl: "Wspólnik kupiecki", tasks: [
        { type: "deliver", pick: "town", en: "Take a crate of goods to {place} and haggle well. We split the profit.", pl: "Zawieź skrzynię towaru do {place} i dobrze się potargaj. Dzielimy zysk." }] },
      { en: "Own wagon", pl: "Własny wóz", tasks: [
        { type: "deliver", pick: "town", far: true, en: "Your own wagon, your own cargo, a buyer in {place}. Don't tip it over.", pl: "Własny wóz, własny ładunek, kupiec w {place}. Nie wywróć go." }] },
      { en: "Your own trade route", pl: "Własny szlak", tasks: [
        { type: "deliver", pick: "town", far: true, en: "Open a route to {place}. First run pays, the rest pay better.", pl: "Otwórz szlak do {place}. Pierwszy kurs się opłaci, kolejne jeszcze bardziej." }] },
      { en: "Road-Lord", pl: "Pan Dróg", tasks: [
        { type: "deliver", pick: "town", far: true, en: "Your caravan line runs to {place}. Ride it once and make it famous.", pl: "Twoja linia karawan biegnie do {place}. Przejedź nią raz i rozsław ją." }] }] },
    monster: { name: { en: "Monster hunter", pl: "Łowca potworów" }, icon: "", lodge: true, ranks: [
      { en: "Pests", pl: "Szkodniki", tasks: [
        { type: "clear", pick: "cave", en: "Skeevers, spiders, something with too many legs at {place}. Clean it out.", pl: "Gryzoszczury, pająki, coś z za dużą liczbą nóg w {place}. Wyczyść to." }] },
      { en: "Packs", pl: "Watahy", tasks: [
        { type: "clear", pick: "lair", en: "A pack has made {place} its den. Break the pack.", pl: "Wataha zrobiła sobie legowisko w {place}. Rozbij watahę." }] },
      { en: "Named monster contracts", pl: "Zlecenia na potwory z imieniem", tasks: [
        { type: "clear", pick: "lair", en: "The Lodge wants {place} quiet before the big hunt. Practice on what lives there.", pl: "Loża chce ciszy w {place} przed wielkim polowaniem. Poćwicz na tym, co tam żyje." }] },
      { en: "Demon-touched variants", pl: "Odmiany tknięte przez demony", tasks: [
        { type: "clear", pick: "lair", tier: 2, en: "The beasts at {place} came back wrong. Gnawed, hollow-eyed. Put them down.", pl: "Zwierzęta w {place} wróciły odmienione. Nadgryzione, z pustymi oczami. Skróć ich męki." }] },
      { en: "Lodge Master", pl: "Mistrz Loży", tasks: [
        { type: "clear", pick: "any", tier: 3, en: "A siege horror's young was seen near {place}. Kill it before it grows.", pl: "Młode grozy oblężniczej widziano koło {place}. Zabij je, zanim urośnie." }] }] },
  };
  const LINE_IDS = Object.keys(LINES);

  // ---------------------------------------------------------------- 60 twists (always one; revealed when the job is done)
  //  fx: gold (pay multiplier), item (a local trade item), favour (someone owes you), rumour (a lead), rep (Lodge rep), keep (cargo stays with you)
  //  lines: which job lines it fits (omitted = any)
  const T = (id, lines, fx, en, pl) => ({ id, lines, fx, en, pl });
  const TWISTS = [
    T("alive", ["courier", "caravan"], { gold: 1.3 }, "The cargo was alive: a fox kit in a box with air holes. The buyer cries and pays double.", "Ładunek żył: lisiątko w pudle z dziurkami. Odbiorca płacze i płaci podwójnie."),
    T("target", ["courier", "bounty"], { favour: 1 }, "The client was the target all along. The real one thanks you for the warning.", "Zleceniodawca od początku był celem. Prawdziwy adresat dziękuje ci za ostrzeżenie."),
    T("crew", null, { gold: 0.8, item: 1 }, "A second crew wanted the same job. You split the pay and they throw in a gift.", "Druga ekipa chciała tej samej roboty. Dzielicie się zapłatą, a oni dorzucają prezent."),
    T("innocent", ["bounty"], { favour: 1, gold: 0.7 }, "The bounty was innocent. You let one go and someone powerful owes you.", "Ścigany był niewinny. Puszczasz jednego wolno, a ktoś wpływowy jest ci winien przysługę."),
    T("coin", null, { item: 1, gold: 0.6 }, "Payment comes in a currency nobody accepts. Luckily they also have this.", "Zapłata przychodzi w walucie, której nikt nie przyjmuje. Na szczęście mają też to."),
    T("weather", ["courier", "caravan", "guard"], { gold: 1.2 }, "The weather turned halfway and you made it anyway. They pay for the frostbite.", "W połowie drogi zmieniła się pogoda, a i tak dałeś radę. Płacą za odmrożenia."),
    T("smiler", null, { rumour: 1 }, "Halfway through, the client's smile stopped moving. Then the client was gone. Somebody saw where.", "W połowie roboty uśmiech zleceniodawcy przestał się ruszać. Potem zleceniodawca zniknął. Ktoś widział dokąd."),
    T("letter", ["courier"], { gold: 1.5 }, "The letter was a proposal. She said yes. Everyone pays for drinks, including you, out of their tip.", "List był oświadczynami. Powiedziała tak. Wszyscy stawiają, łącznie z tobą, ale z ich napiwku."),
    T("map", null, { rumour: 1, gold: 1.1 }, "Among the loot: a map with one place circled twice.", "Wśród łupów: mapa z jednym miejscem zakreślonym dwa razy."),
    T("debt", null, { favour: 1 }, "It turns out your giver owed the dead man money. Now they owe you instead.", "Okazuje się, że zleceniodawca był winien zmarłemu pieniądze. Teraz jest winien tobie."),
    T("brother", ["bounty"], { gold: 1.2, item: 1 }, "The chief's brother pays you more to say it was quick.", "Brat herszta płaci ci więcej, żebyś powiedział, że to było szybkie."),
    T("cat", null, { item: 1 }, "A cat followed you the whole way. It leaves you a 'gift' on the step.", "Kot szedł za tobą całą drogę. Zostawia ci na progu 'prezent'."),
    T("song", null, { gold: 1.1, rumour: 1 }, "A bard was watching. By evening there's a song about it. It's mostly wrong.", "Patrzył bard. Wieczorem jest już o tym piosenka. Prawie wszystko w niej się nie zgadza."),
    T("bridge", ["courier", "caravan", "guard"], { gold: 1.25 }, "The bridge was out. You found another way, and they pay for the long one.", "Most był zerwany. Znalazłeś inną drogę, a oni płacą za tę dłuższą."),
    T("forged", ["courier"], { rep: 1, gold: 0.8 }, "The seal was forged. You hand the real sender the fake. They remember you.", "Pieczęć była podrobiona. Oddajesz fałszywkę prawdziwemu nadawcy. Zapamiętają cię."),
    T("ghost", null, { item: 1, gold: 1.1 }, "A ghost stood by the door the whole time. When you finished, it nodded and was gone. Something stayed behind.", "Przy drzwiach cały czas stał duch. Gdy skończyłeś, skinął głową i zniknął. Coś po sobie zostawił."),
    T("kid", ["guard", "bounty", "monster"], { favour: 1 }, "A child was hiding in there. You bring her home. Her father knows people.", "W środku ukrywało się dziecko. Odprowadzasz ją do domu. Jej ojciec zna ważnych ludzi."),
    T("rival", null, { gold: 1.3 }, "A rival hunter claims the job was theirs. The giver pays you extra to never meet them again.", "Rywal twierdzi, że ta robota była jego. Zleceniodawca dopłaca ci, żeby nigdy więcej go nie spotkać."),
    T("double", ["caravan"], { gold: 1.4 }, "The buyer wanted twice as much and paid three times the price.", "Kupiec chciał dwa razy więcej i zapłacił potrójnie."),
    T("empty", ["courier", "caravan"], { gold: 0.9, rumour: 1 }, "The crate was empty. The weight was a decoy. Someone wanted you on that road. Why?", "Skrzynia była pusta. Ciężar był przynętą. Ktoś chciał cię na tej drodze. Po co?"),
    T("hollow", null, { item: 1 }, "Ash fell from a clear sky when you finished. You pocket a piece that won't melt.", "Kiedy skończyłeś, z czystego nieba spadł popiół. Chowasz kawałek, który się nie topi."),
    T("recipe", null, { item: 1 }, "The giver pays partly in a family recipe page. It's for something strong.", "Zleceniodawca płaci po części stroną z rodzinnej receptury. Na coś mocnego."),
    T("mistake", null, { gold: 1.2, favour: 1 }, "They sent you to the wrong {place}. You fixed it anyway. They're very embarrassed.", "Wysłali cię do złego miejsca. I tak to naprawiłeś. Są bardzo zawstydzeni."),
    T("wedding", ["guard", "caravan", "courier"], { gold: 1.1, item: 1 }, "You walk into a wedding on the way back. Somebody hands you cake and a gift meant for someone else.", "W drodze powrotnej trafiasz na wesele. Ktoś wciska ci ciasto i prezent dla kogoś innego."),
    T("deserter", ["bounty", "guard"], { rumour: 1 }, "One of them was a deserter who just wanted to go home. He tells you where the others went.", "Jeden z nich był dezerterem, który chciał tylko wrócić do domu. Mówi ci, dokąd poszła reszta."),
    T("scholar", null, { rep: 1, gold: 1.1 }, "A Lodge scholar takes notes on how you did it and pays for the privilege.", "Uczony z Loży notuje, jak to zrobiłeś, i płaci za ten zaszczyt."),
    T("wrongname", null, { gold: 1.0, favour: 1 }, "Nobody remembers who hired you. Not even the one who did. They pay twice to be safe.", "Nikt nie pamięta, kto cię wynajął. Nawet ten, kto to zrobił. Na wszelki wypadek płacą dwa razy... prawie."),
    T("goat", null, { gold: 1.15 }, "A goat was involved. Nobody wants to talk about the goat. They pay extra so you won't either.", "W sprawę była zamieszana koza. Nikt nie chce rozmawiać o kozie. Płacą więcej, żebyś ty też nie rozmawiał."),
    T("storm", ["courier", "caravan"], { item: 1 }, "Lightning split a tree right behind you. You keep a piece of the scorched wood. It hums.", "Piorun rozłupał drzewo tuż za tobą. Zabierasz kawałek osmalonego drewna. Brzęczy."),
    T("thanks", null, { favour: 1, gold: 0.9 }, "The whole village comes out to say thank you. It's slow. It's lovely. The pay is a bit short.", "Cała wioska wychodzi podziękować. Trwa to długo. Jest pięknie. Zapłata jest trochę za mała."),
    T("bigger", ["bounty", "monster", "guard"], { gold: 1.5 }, "There were more of them than anyone said. The pay grows to match.", "Było ich więcej, niż ktokolwiek mówił. Zapłata rośnie razem z nimi."),
    T("trap", ["courier", "caravan"], { gold: 1.2 }, "The 'shortcut' on the giver's map was a trap. You took the long road. They didn't know.", "'Skrót' na mapie zleceniodawcy był pułapką. Wybrałeś długą drogę. Oni nie wiedzieli."),
    T("journal", null, { rumour: 1 }, "A torn journal. The last page names a place and a time.", "Podarty dziennik. Ostatnia strona wymienia miejsce i godzinę."),
    T("ring", null, { item: 1 }, "A ring was on the floor. The giver says keep it: 'it was never lucky for us'.", "Na podłodze leżał pierścień. Zleceniodawca mówi: zatrzymaj go, 'nam nigdy nie przyniósł szczęścia'."),
    T("dog", null, { gold: 1.1 }, "A dog led you the last mile. It belongs to the giver. It gets a treat, you get a bonus.", "Ostatnią milę prowadził cię pies. Należy do zleceniodawcy. On dostaje smakołyk, ty premię."),
    T("forgot", null, { rumour: 1, gold: 1.0 }, "The giver forgot their own grandson's name while paying you. Something is wrong in the north.", "Płacąc ci, zleceniodawca zapomniał imienia własnego wnuka. Coś jest nie tak na północy."),
    T("thief", ["courier", "caravan"], { gold: 1.2 }, "A pickpocket tried you on the road and lost. You return his loot to its owners. They tip.", "Na drodze próbował cię okraść kieszonkowiec i przegrał. Oddajesz jego łup właścicielom. Dają napiwek."),
    T("rain", null, { gold: 1.05 }, "It rained the whole time. You're paid a little more for the smell.", "Cały czas padało. Dostajesz trochę więcej za ten zapach."),
    T("shrine", null, { item: 1 }, "You find a forgotten shrine on the way. An offering sits there, still warm.", "Po drodze znajdujesz zapomnianą kapliczkę. Leży na niej ofiara, jeszcze ciepła."),
    T("witness", ["bounty", "guard"], { rep: 1, favour: 1 }, "A guard saw the whole thing and tells everyone. You're known now.", "Strażnik widział wszystko i opowiada każdemu. Teraz cię znają."),
    T("cheap", null, { gold: 0.75, item: 1 }, "The giver tries to pay less. You find something worth more lying around.", "Zleceniodawca próbuje zapłacić mniej. Znajdujesz coś cenniejszego, co leży bez właściciela."),
    T("second", null, { gold: 1.2 }, "The same thing happened twice. You fixed it twice. You're paid for both.", "To samo zdarzyło się dwa razy. Naprawiłeś to dwa razy. Płacą za oba."),
    T("bard2", null, { gold: 1.0, rumour: 1 }, "A drunk at the inn heard your story and tells you a better one, with directions.", "Pijak w karczmie usłyszał twoją historię i opowiada ci lepszą, ze wskazówkami."),
    T("lost", ["courier", "caravan"], { gold: 1.15, favour: 1 }, "You found a lost pilgrim on the way and brought her along.", "Po drodze znalazłeś zagubioną pielgrzymkę i zabrałeś ją ze sobą."),
    T("bones", ["monster"], { item: 1, rep: 1 }, "Under the nest: old bones and a Lodge badge. Someone tried before you.", "Pod gniazdem: stare kości i odznaka Loży. Ktoś próbował przed tobą."),
    T("mother", ["monster"], { rep: 1, gold: 1.2 }, "It was protecting young. You let them go. The Lodge approves.", "Chroniło młode. Puszczasz je wolno. Loża to pochwala."),
    T("hungry", ["monster"], { rumour: 1 }, "The beasts weren't hunting. They were running from something bigger.", "Zwierzęta nie polowały. Uciekały przed czymś większym."),
    T("ash", ["monster", "guard"], { item: 1 }, "Their blood turned to ash on your blade. The Lodge pays for samples.", "Ich krew obróciła się w popiół na twoim ostrzu. Loża płaci za próbki."),
    T("wrongway", ["courier"], { gold: 0.9, favour: 1 }, "The address was a house that burned years ago. A neighbour takes it and promises to pass it on.", "Adres prowadził do domu, który spłonął lata temu. Sąsiadka bierze list i obiecuje go przekazać."),
    T("heir", ["courier", "caravan"], { gold: 1.6 }, "The parcel held a will. The heir is very, very grateful.", "W paczce był testament. Spadkobierca jest bardzo, bardzo wdzięczny."),
    T("spy", ["courier"], { rep: 1, gold: 1.1 }, "The recipient was a spy. Now you're a little bit of one too.", "Odbiorca był szpiegiem. Teraz ty też trochę nim jesteś."),
    T("salt", ["caravan"], { item: 1, gold: 0.9 }, "Half the cargo got wet. The salt survived. You keep a sack.", "Połowa ładunku zamokła. Sól przetrwała. Zatrzymujesz worek."),
    T("bear", ["caravan", "guard", "courier"], { gold: 1.3 }, "A bear sat in the road for an hour. You talked it out of there. Somehow.", "Niedźwiedź siedział na drodze przez godzinę. Jakoś go przekonałeś, żeby poszedł."),
    T("oldfriend", null, { favour: 1 }, "The giver turns out to know your face. They won't say from where. They owe you, they say.", "Okazuje się, że zleceniodawca zna twoją twarz. Nie powie skąd. Mówi, że jest ci winien."),
    T("quiet", null, { gold: 1.0, rumour: 1 }, "For a moment everything went silent: birds, wind, your own heartbeat. Then it came back.", "Przez chwilę wszystko ucichło: ptaki, wiatr, bicie twojego serca. Potem wróciło."),
    T("pay2", null, { gold: 1.35 }, "Two people hired you for the same job without knowing. Both pay.", "Dwie osoby wynajęły cię do tej samej roboty, nie wiedząc o sobie. Płacą obie."),
    T("loot", ["bounty", "monster", "guard"], { item: 1, gold: 1.1 }, "They had a stash nobody knew about.", "Mieli schowek, o którym nikt nie wiedział."),
    T("feast", ["guard"], { gold: 1.1 }, "The hold throws a small feast in your name. Small, but the mead is good.", "Twierdza wyprawia małą ucztę na twoją cześć. Małą, ale miód jest dobry."),
    T("horse", ["courier", "caravan"], { favour: 1 }, "Your path crossed a stablemaster with a runaway mare. You brought her back.", "Na twojej drodze był stajenny ze zbiegłą klaczą. Przyprowadziłeś ją z powrotem."),
    T("echo", null, { rumour: 1, item: 1 }, "In the ruins a ghost replayed a moment from long ago. When it faded, something was left on the floor.", "W ruinach duch odegrał chwilę sprzed wieków. Gdy zniknął, na podłodze coś zostało."),
  ];

  // ---------------------------------------------------------------- hand-written rank-up jobs (5 lines × ranks 2–5)
  const R = (type, pick, title, text, done, extra) => ({ type, pick, title, text, done, ...(extra || {}) });
  const RANKUP = {
    bounty: [
      R("clear", "camp", { en: "The Chief Who Wasn't There", pl: "Herszt, którego nie było" }, { en: "The steward hands you a bounty with no face on it. 'He signs his letters as a ghost. Prove he's flesh.' The camp is at {place}.", pl: "Zarządca podaje ci list gończy bez twarzy. „Podpisuje się jak duch. Udowodnij, że jest z krwi i kości.” Obóz jest w {place}." }, { en: "He was flesh. He was also three men in one coat. The hold names you a real bounty hunter.", pl: "Był z krwi i kości. Był też trzema facetami w jednym płaszczu. Twierdza uznaje cię za prawdziwego łowcę nagród." }),
      R("clear", "cave", { en: "A Face in the Water", pl: "Twarz w wodzie" }, { en: "Fishermen saw a smile under the ice at {place}. Not a reflection. Go and look it in the eye.", pl: "Rybacy widzieli uśmiech pod lodem w {place}. To nie odbicie. Idź i spójrz mu w oczy." }, { en: "It wore a dead man's smile. You took it off. Now the hold sends you after the things that wear faces.", pl: "Nosiło uśmiech zmarłego. Zdjąłeś go. Teraz twierdza posyła cię za tym, co nosi cudze twarze." }),
      R("clear", "ruin", { en: "The Ledger Page", pl: "Strona z księgi" }, { en: "A page from a debt ledger was nailed to the Jarl's door. Your name is on it, crossed out. The ink is from {place}.", pl: "Do drzwi jarla przybito stronę z księgi długów. Twoje imię jest na niej, przekreślone. Atrament pochodzi z {place}." }, { en: "You burned the ledger. Someone, somewhere, lost count. The Tallymen will know your name now.", pl: "Spaliłeś księgę. Ktoś, gdzieś, stracił rachubę. Rachmistrzowie poznają teraz twoje imię." }),
      R("clear", "any", { en: "Headtaker's Oath", pl: "Przysięga Łowcy Głów" }, { en: "The oldest bounty hunter in the north hands you her blade. 'One last name on my list. {place}. I'm too slow now.'", pl: "Najstarsza łowczyni nagród na północy podaje ci swoje ostrze. „Ostatnie imię na mojej liście. {place}. Jestem już za wolna.”" }, { en: "Her list is finished. She cries, laughs, and calls you Headtaker.", pl: "Jej lista jest zamknięta. Płacze, śmieje się i nazywa cię Łowcą Głów." }, { tier: 3 })],
    courier: [
      R("deliver", "town", { en: "The Parcel That Hummed", pl: "Paczka, która nuciła" }, { en: "A parcel hums a lullaby. 'Don't open it, don't sing along.' To {place}.", pl: "Paczka nuci kołysankę. „Nie otwieraj, nie śpiewaj razem z nią.” Do {place}." }, { en: "The buyer opened it and a music box played for the first time in fifty years. They hire you for the important ones now.", pl: "Odbiorca ją otworzył i pozytywka zagrała pierwszy raz od pięćdziesięciu lat. Teraz dają ci te ważne przesyłki." }),
      R("deliver", "town", { en: "Words Without Ink", pl: "Słowa bez atramentu" }, { en: "A message you must carry in your head, not your bag. Password: 'the hearth is cold'. Deliver it in {place}.", pl: "Wiadomość, którą musisz nieść w głowie, nie w torbie. Hasło: „palenisko jest zimne”. Przekaż ją w {place}." }, { en: "The contact answered 'then light it'. You don't know what it means. You're trusted with secrets now.", pl: "Kontakt odpowiedział: „to je rozpal”. Nie wiesz, co to znaczy. Teraz powierzają ci sekrety." }),
      R("deliver", "town", { en: "The Unbroken Seal", pl: "Nienaruszona pieczęć" }, { en: "Vigil post, sealed in wax that bleeds if touched. To {place}, far from here.", pl: "Poczta Straży, zapieczętowana woskiem, który krwawi, gdy go dotkniesz. Do {place}, daleko stąd." }, { en: "The seal held. So did you. The Vigil adds your name to its post road.", pl: "Pieczęć wytrzymała. Ty też. Straż dopisuje twoje imię do swojego szlaku pocztowego." }, { far: true }),
      R("deliver", "town", { en: "Before the Bell", pl: "Przed dzwonem" }, { en: "A pardon for a man hanged at the next bell in {place}. You have one day.", pl: "Ułaskawienie dla człowieka, którego powieszą przy następnym dzwonie w {place}. Masz jeden dzień." }, { en: "You made it. He lives. The whole north calls you Swiftroad now.", pl: "Zdążyłeś. Żyje. Cała północ nazywa cię teraz Chyżą Drogą." }, { far: true, due: true })],
    guard: [
      R("deliver", "town", { en: "The Long Wagon", pl: "Długi wóz" }, { en: "The longest wagon in the hold, the slowest horses in the north, and a lot of eyes in the trees. To {place}.", pl: "Najdłuższy wóz w twierdzy, najwolniejsze konie na północy i mnóstwo oczu między drzewami. Do {place}." }, { en: "Not a single crate lost. The caravan masters ask for you by name.", pl: "Ani jednej straconej skrzyni. Karawaniarze proszą o ciebie po imieniu." }),
      R("clear", "camp", { en: "Tents in the Snow", pl: "Namioty w śniegu" }, { en: "Refugees from the east, and raiders who think they're easy prey. The raiders sleep at {place}.", pl: "Uchodźcy ze wschodu i napastnicy, którzy myślą, że to łatwa zdobycz. Napastnicy śpią w {place}." }, { en: "The camp sings for you that night. You're asked to stand guard where it's worst.", pl: "Tej nocy obóz śpiewa dla ciebie. Proszą, żebyś stał na straży tam, gdzie jest najgorzej." }),
      R("clear", "any", { en: "Where the Ash Falls", pl: "Tam, gdzie spada popiół" }, { en: "Ash falls from a clear sky over {place}. Something opened there once. Make sure nothing comes through.", pl: "Nad {place} z czystego nieba spada popiół. Kiedyś coś się tam otworzyło. Dopilnuj, żeby nic nie przeszło." }, { en: "Nothing came through. You're given the gate perimeter, the worst post in the north, and the most honoured.", pl: "Nic nie przeszło. Dostajesz pierścień wokół bram: najgorszy posterunek na północy i najbardziej zaszczytny." }, { tier: 2 }),
      R("clear", "any", { en: "The Last Wall", pl: "Ostatni mur" }, { en: "If {place} falls, the hold falls. The Jarl gives you the keys and walks away so nobody sees him shake.", pl: "Jeśli {place} padnie, padnie twierdza. Jarl daje ci klucze i odchodzi, żeby nikt nie widział, jak drży." }, { en: "It didn't fall. You're the Shield of the Hold now. The guards salute when you pass.", pl: "Nie padło. Jesteś teraz Tarczą Twierdzy. Strażnicy salutują, gdy przechodzisz." }, { tier: 3 })],
    caravan: [
      R("deliver", "town", { en: "Half the Profit", pl: "Połowa zysku" }, { en: "A Khajiit merchant offers half her profit if you sell her silks in {place} at her price. 'Not a coin less, friend.'", pl: "Kupczyni z ludu Mharra oferuje połowę zysku, jeśli sprzedasz jej jedwabie w {place} po jej cenie. „Ani monety mniej, {g:przyjacielu|przyjaciółko}.”" }, { en: "Not a coin less. She calls you partner and means it.", pl: "Ani monety mniej. Nazywa cię wspólnikiem i mówi to poważnie." }),
      R("deliver", "town", { en: "A Wagon of Your Own", pl: "Własny wóz" }, { en: "A wainwright has an old wagon nobody wants. Fix it, fill it, sell it all in {place}.", pl: "Kołodziej ma stary wóz, którego nikt nie chce. Napraw go, załaduj i sprzedaj wszystko w {place}." }, { en: "The wagon made it in one piece. It's yours now, and it has a name. You'll think of one.", pl: "Wóz dojechał w jednym kawałku. Jest teraz twój i ma imię. Wymyślisz jakieś." }, { far: true }),
      R("deliver", "town", { en: "First Run", pl: "Pierwszy kurs" }, { en: "Nobody runs wagons to {place}: too far, too cold, too many wolves. Be the first.", pl: "Nikt nie jeździ wozami do {place}: za daleko, za zimno, za dużo wilków. Bądź pierwszy." }, { en: "You were the first. The route has your name on the milestones.", pl: "Byłeś {g:pierwszy|pierwsza}. Kamienie milowe na tym szlaku noszą twoje imię." }, { far: true }),
      R("deliver", "town", { en: "The Road-Lord's Ride", pl: "Przejazd Pana Dróg" }, { en: "Every merchant in the hold rides with you to {place}. If you arrive, they'll follow you anywhere.", pl: "Każdy kupiec w twierdzy jedzie z tobą do {place}. Jeśli dojedziesz, pójdą za tobą wszędzie." }, { en: "You arrived. The north's roads have a lord now. It's you.", pl: "Dojechałeś. Drogi północy mają teraz pana. To ty." }, { far: true })],
    monster: [
      R("clear", "lair", { en: "The Pack With No Alpha", pl: "Wataha bez przewodnika" }, { en: "Grima at the Lodge wants a pack at {place} broken, 'and bring me the alpha's ear'. There's no alpha. Find out why.", pl: "Grima z Loży chce, żebyś rozbił watahę w {place}, „i przynieś mi ucho przewodnika”. Nie ma przewodnika. Dowiedz się dlaczego." }, { en: "The alpha was eaten by something bigger. The Lodge gives you a real badge.", pl: "Przewodnika zjadło coś większego. Loża daje ci prawdziwą odznakę." }),
      R("clear", "lair", { en: "The Lodge Trial", pl: "Próba Loży" }, { en: "Before the Lodge trusts you with a named beast: clear {place} using only what you prepared. Oils, potions, the right steel.", pl: "Zanim Loża powierzy ci bestię z imieniem: oczyść {place}, używając tylko tego, co przygotowałeś. Olejów, mikstur, właściwej stali." }, { en: "You were ready. The Lodge opens its book of names to you.", pl: "{g:Byłeś gotowy|Byłaś gotowa}. Loża otwiera przed tobą swoją księgę imion." }),
      R("clear", "lair", { en: "Gnawed", pl: "Nadgryzione" }, { en: "Wolves at {place} came back from the ash with holes where their eyes should be. The Lodge needs to know what did this.", pl: "Wilki w {place} wróciły z popiołu z dziurami tam, gdzie powinny być oczy. Loża musi wiedzieć, co to zrobiło." }, { en: "Something hollow touched them. You bring back the proof. The Lodge sends you after the touched ones now.", pl: "Dotknęło ich coś pustego. Przynosisz dowód. Teraz Loża posyła cię za tymi tkniętymi." }, { tier: 2 }),
      R("clear", "any", { en: "The Young One", pl: "Młode" }, { en: "Something the size of a cart, and it's only a child. Its mother is a siege horror. It sleeps at {place}.", pl: "Coś wielkości wozu, a to dopiero dziecko. Jego matka jest grozą oblężniczą. Śpi w {place}." }, { en: "It won't grow up. The Lodge rings its old bell for you: Lodge Master.", pl: "Nie dorośnie. Loża bije w swój stary dzwon na twoją cześć: Mistrz Loży." }, { tier: 3 })],
  };
  const NEED = [0, 3, 6, 10, 15];   // jobs done in a line before its rank-up job appears (rank 2 after 3 jobs, …)
  const TITLES = { bounty: { en: "Headtaker", pl: "Łowca Głów" }, courier: { en: "Swiftroad", pl: "Chyża Droga" }, guard: { en: "Shield of the Hold", pl: "Tarcza Twierdzy" },
    caravan: { en: "Road-Lord", pl: "Pan Dróg" }, monster: { en: "Lodge Master", pl: "Mistrz Loży" } };
  const CHIEFS = ["Hjorn Saltjaw", "Ulfa the Quiet", "Brennik Two-Coats", "Sigga Ironteeth", "Old Toke", "Vald the Polite", "Marrow Jan", "Ingrid Ninefingers", "Kettle Bjorn", "Asta the Late"];
  const CHIEFS_PL = { "Hjorn Saltjaw": "Hjorn Słonoszczęki", "Ulfa the Quiet": "Ulfa Cicha", "Brennik Two-Coats": "Brennik Dwa Płaszcze", "Sigga Ironteeth": "Sigga Żelazne Zęby", "Old Toke": "Stary Toke",
    "Vald the Polite": "Vald Uprzejmy", "Marrow Jan": "Szpik Jan", "Ingrid Ninefingers": "Ingrid Dziewięciopalca", "Kettle Bjorn": "Kocioł Bjorn", "Asta the Late": "Asta Spóźniona" };

  // ---------------------------------------------------------------- oils (new alchemy outputs; the Lodge sells them too)
  const OILS = {
    nc_oil_silver: { en: "Silver Oil", pl: "Srebrny olej", desc: { en: "Coat a blade before a hunt. Bites into the undead, the cursed and the moon-touched.", pl: "Posmaruj ostrze przed polowaniem. Wgryza się w nieumarłych, przeklętych i tkniętych księżycem." }, value: 60 },
    nc_oil_ember: { en: "Ember Oil", pl: "Żarowy olej", desc: { en: "Smells of a forge. Burns what cold and rot keep alive: trolls, spiders, beasts of the snow.", pl: "Pachnie kuźnią. Pali to, co trzyma przy życiu zimno i zgnilizna: trolle, pająki, bestie śniegu." }, value: 60 },
    nc_oil_hush: { en: "Hush-Ward Oil", pl: "Olej Ciszochronu", desc: { en: "Bitter, grey, and it hums very quietly. Hurts things touched by the Hollow and keeps their whispers off you.", pl: "Gorzki, szary i bardzo cicho brzęczy. Rani to, czego dotknęła Pustka, i trzyma jej szepty z dala od ciebie." }, value: 90 },
  };

  // ---------------------------------------------------------------- the 12 named monsters (CAMPAIGN2.md §11.4)
  //  Each plugs into LEGHUNT (clues, ambush/lair/prep, boss fight) and adds: an oil, a witness talk, a bestiary page,
  //  a backstory twist told after the kill, and a named-monster trophy that is a TRINKET.
  const B = (o) => o;
  const BEASTS = [
    B({ id: "nc_hunger", lvl: 12, hold: "The Pale", town: "Kynesgrove", weak: "fire", resist: "archery", el: null, oil: "nc_oil_ember", tags: ["beast", "big"],
      haunts: ["Nightcaller Temple", "Windward Ruins", "Duskglow Crevice", "Red Road Pass", "Frostmere Crypt"], look: { color: "#6a7a50", scale: 1.35 },
      name: { en: "Old Mother Hunger, Troll", pl: "Stara Matka Głód, troll" }, ep: { en: "She who ate Grima's mentor", pl: "Ta, która zjadła mistrza Grimy" },
      desc: { en: "A troll so old her fur has gone white at the roots. She always carries something under one arm.", pl: "Trollica tak stara, że futro posiwiało jej u nasady. Zawsze nosi coś pod pachą." },
      meet: { en: "A shape in the snow, hunched over a clay jar, rocking it like a baby. Then she sees you.", pl: "Kształt w śniegu, pochylony nad glinianym dzbanem, kołysze go jak dziecko. Potem cię dostrzega." },
      track: { en: "Huge prints, one side always deeper: she's carrying something heavy, and never puts it down.", pl: "Ogromne ślady, z jednej strony zawsze głębsze: niesie coś ciężkiego i nigdy tego nie odkłada." },
      victim: { en: "A Lodge hunter's camp, torn apart. The food wasn't touched. Only a jar is missing.", pl: "Obóz łowcy z Loży, rozszarpany. Jedzenia nikt nie tknął. Zniknął tylko dzban." },
      sigLine: { en: "The Lodge says she lunges with a hunger that doesn't stop until she's fed.", pl: "Loża mówi, że rzuca się z głodem, który nie ustaje, dopóki się nie nasyci." },
      witness: { en: "Grima taps her missing fingers on the table. 'She took my teacher. And my fingers. Ask me anything.'", pl: "Grima stuka kikutami palców w stół. „Zabrała mi nauczyciela. I palce. Pytaj o wszystko.”" },
      truth: { en: "In the jar: tiny bones and dried flowers. Her cubs. Grima's mentor broke the jar years ago, looking for treasure. She's been gluing it back ever since.", pl: "W dzbanie: drobne kostki i zasuszone kwiaty. Jej młode. Mistrz Grimy rozbił ten dzban lata temu, szukając skarbu. Od tamtej pory skleja go z powrotem." },
      sig: { id: "nc_gnaw", ic: "", en: "Gnawing Lunge", pl: "Wygłodzony skok", mul: 2.0, ans: ["block", "dodge"], cut: 0.45 },
      ph: [{ fx: ["enrage"], en: "{0} clutches the jar and howls", pl: "{0} ściska dzban i wyje" }, { fx: ["add"], add: "Her hungry kin", en: "{0}'s hungry kin come down from the rocks", pl: "Wygłodzeni krewni {0} schodzą ze skał" }],
      trophy: { id: "tk_nc_mothers_jar", en: "Mother's Jar", pl: "Dzban Matki", desc: { en: "Cracked, glued, warm to the touch. It mends what's broken: you heal a little every turn.", pl: "Pęknięty, sklejony, ciepły w dotyku. Naprawia to, co złamane: co turę trochę cię leczy." }, value: 520,
        on: [{ ev: "turn", do: { healPct: 0.03 } }] },
      mat: { id: "nc_mat_hunger", en: "White-Root Troll Hide", pl: "Skóra trolla o siwych korzeniach", desc: { en: "Thick, pale hide. It closes its own cuts for a while.", pl: "Gruba, blada skóra. Przez chwilę sama zasklepia nacięcia." }, value: 70 },
      item: { id: "nc_hunger_armor", en: "Hungerhide Armor", pl: "Zbroja z Głodnej Skóry", slot: "chest", type: "light", armor: 30, weight: 8, value: 980, aenchant: { key: "max:health", mag: 30, name: "Fortify Health" }, desc: { en: "Patched and patched again. Never hungry, never cold.", pl: "Łatana i łatana od nowa. Nigdy głodna, nigdy zimna." } } }),
    B({ id: "nc_bride", ph0: ["veil"], lvl: 14, hold: "Falkreath", town: "Kynesgrove", weak: "fire", resist: "frost", el: "frost", oil: "nc_oil_silver", tags: ["undead", "magic"],
      haunts: ["Ilinalta's Deep", "Knifepoint Ridge", "Bloated Man's Grotto", "Half-Moon Mill", "Evergreen Grove"], look: { glowC: "#bfe8ff", scale: 1.25 },
      name: { en: "The Bride of Lake Ilinalta, Wispmother", pl: "Panna Młoda z Jeziora Ilinalta, matka ogników" }, ep: { en: "Still waiting at the water", pl: "Wciąż czeka nad wodą" },
      desc: { en: "A wispmother in a wedding veil of mist. Fishermen say she asks every man she meets if he's the one.", pl: "Matka ogników w welonie z mgły. Rybacy mówią, że każdego spotkanego mężczyznę pyta, czy to on." },
      meet: { en: "Fog rises off the lake and takes the shape of a woman in a veil. 'Is it you? Finally?'", pl: "Z jeziora podnosi się mgła i przybiera kształt kobiety w welonie. „To ty? Nareszcie?”" },
      track: { en: "No prints. Only frost flowers, in a line, walking from the water and back.", pl: "Żadnych śladów. Tylko kwiaty szronu, w linii, idące od wody i z powrotem." },
      victim: { en: "A fisherman, frozen solid, holding a ring he'd just bought for his own girl.", pl: "Rybak, zamarznięty na kość, ściskający pierścionek, który właśnie kupił dla swojej dziewczyny." },
      sigLine: { en: "The mill folk say her veil drowns you without a drop of water.", pl: "Ludzie z młyna mówią, że jej welon topi bez kropli wody." },
      witness: { en: "The miller's wife wrings her apron. 'She was a girl from here, a hundred years back. Her groom drowned the night before.'", pl: "Żona młynarza mnie fartuch. „Była dziewczyną stąd, sto lat temu. Jej narzeczony utonął noc przed ślubem.”" },
      truth: { en: "As she fades she whispers a name and finally looks past you. A gate opened under the lake; it's what kept her waiting. It's closed now. So is her wait.", pl: "Znikając, szepcze imię i wreszcie patrzy gdzieś obok ciebie. Pod jeziorem otworzyła się brama; to ona kazała jej czekać. Teraz jest zamknięta. Tak jak jej czekanie." },
      sig: { id: "nc_veil", ic: "", en: "Drowning Veil", pl: "Topiący welon", mul: 1.9, ans: ["ward"], cut: 0.4, magic: true },
      ph: [{ fx: ["add"], add: "Her bridesmaids", en: "{0} calls her bridesmaids out of the fog", pl: "{0} wzywa druhny z mgły" }, { fx: ["hazard"], hz: "Wedding frost", en: "{0} weeps and the lake freezes", pl: "{0} płacze, a jezioro zamarza" }],
      trophy: { id: "tk_nc_veil_waiting", en: "Veil of Waiting", pl: "Welon Oczekiwania", desc: { en: "Light as breath. Blows tend to pass through where you were a moment ago.", pl: "Lekki jak oddech. Ciosy często przechodzą tam, gdzie byłeś przed chwilą." }, value: 560,
        pfx: [["dodge", 0.12, {}]] },
      mat: { id: "nc_mat_bride", en: "Bridal Mist Essence", pl: "Esencja ślubnej mgły", desc: { en: "A vial of cold fog. It whispers 'yes'.", pl: "Fiolka zimnej mgły. Szepcze „tak”." }, value: 80 },
      item: { id: "nc_bride_circlet", en: "Lake-Bride's Circlet", pl: "Diadem Jeziornej Panny", slot: "head", type: "light", armor: 9, weight: 1, value: 1020, aenchant: { key: "max:magicka", mag: 35, name: "Fortify Magicka" }, desc: { en: "Silver and frost. It never warms on your brow.", pl: "Srebro i szron. Nigdy nie ogrzewa się na czole." } } }),
    B({ id: "nc_skarr", lvl: 16, hold: "Whiterun", town: "Kynesgrove", weak: "archery", resist: "blunt", el: null, oil: "nc_oil_ember", tags: ["giant", "big"],
      haunts: ["Bleakwind Basin", "Halted Stream Camp", "Gjukar's Monument", "Dustman's Cairn", "Talking Stone Camp"], look: { color: "#8a7a62", scale: 1.15 },
      name: { en: "Skarr the Unshorn, Giant", pl: "Skarr Nieostrzyżony, olbrzym" }, ep: { en: "The last one who remembers the herd songs", pl: "Ostatni, który pamięta pieśni stad" },
      desc: { en: "A giant with a beard down to his knees, braided with mammoth hair. He hums while he walks, and the ground hums back.", pl: "Olbrzym z brodą do kolan, zaplecioną mamucią sierścią. Nuci, gdy idzie, a ziemia nuci mu w odpowiedzi." },
      meet: { en: "A low song rolls over the tundra. Then a shadow the size of a house turns to see who's interrupting.", pl: "Nad tundrą toczy się niska pieśń. Potem cień wielkości domu odwraca się, żeby zobaczyć, kto przeszkadza." },
      track: { en: "Footprints you could bathe in, and next to them, a mammoth's, always side by side.", pl: "Ślady stóp, w których dałoby się kąpać, a obok nich mamucie, zawsze ramię w ramię." },
      victim: { en: "A hunting party's camp, flattened. The mammoth they'd killed is gone, carried off and buried properly.", pl: "Obóz myśliwych, zrównany z ziemią. Mamuta, którego zabili, nie ma: zabrany i porządnie pochowany." },
      sigLine: { en: "The farmers say when he stamps, the whole field jumps.", pl: "Rolnicy mówią, że kiedy tupnie, podskakuje całe pole." },
      witness: { en: "A herder spits. 'Hunters killed his herd for the tusks. Every one. He's been taking it out on everybody since.'", pl: "Pasterz spluwa. „Myśliwi wybili mu stado dla kłów. Wszystkie co do jednego. Od tamtej pory odbija to sobie na każdym.”" },
      truth: { en: "His last breath is a song. Somewhere far away, a single mammoth answers. He wasn't the last of his herd after all.", pl: "Jego ostatni oddech to pieśń. Gdzieś daleko odpowiada mu jeden mamut. Jednak nie był ostatni ze swojego stada." },
      sig: { id: "nc_stomp", ic: "", en: "Herd Stomp", pl: "Tupot stada", mul: 2.1, ans: ["dodge"], cut: 0.35 },
      ph: [{ fx: ["enrage"], en: "{0} sings louder and the ground shakes", pl: "{0} śpiewa głośniej, a ziemia drży" }, { fx: ["add"], add: "An old mammoth", en: "An old mammoth answers {0}'s song", pl: "Stary mamut odpowiada na pieśń {0}" }],
      trophy: { id: "tk_nc_herdsong_bell", en: "Herdsong Bell", pl: "Dzwon Pieśni Stada", desc: { en: "A bell made from a mammoth's tooth. Ring it in a fight and something big remembers you.", pl: "Dzwon z mamuciego zęba. Zadzwoń nim w walce, a coś wielkiego cię sobie przypomni." }, value: 580,
        on: [{ ev: "turn", ch: 0.15, do: { dmg: 28, stagger: 1 }, say: { en: "a mammoth tramples through", pl: "przetacza się mamut" } }] },
      mat: { id: "nc_mat_skarr", en: "Braided Giant Beard", pl: "Pleciona broda olbrzyma", desc: { en: "Stronger than rope. Smells of mammoth.", pl: "Mocniejsza niż lina. Pachnie mamutem." }, value: 75 },
      item: { id: "nc_skarr_maul", en: "Unshorn Maul", pl: "Młot Nieostrzyżonego", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 24, weight: 26, value: 1100, desc: { en: "A giant's club, cut down to something a person can swing. Barely.", pl: "Maczuga olbrzyma, przycięta do czegoś, czym człowiek da radę machnąć. Ledwo." } } }),
    B({ id: "nc_ninefold", lvl: 18, hold: "The Reach", town: "Kynesgrove", weak: "blade", resist: "fire", el: "fire", oil: "nc_oil_silver", tags: ["magic"],
      haunts: ["Hag Rock Redoubt", "Dragontooth Crater", "Reachwater Rock", "Karthspire", "Red Eagle Redoubt"], look: { color: "#5a3a5a", scale: 1.2 },
      name: { en: "Ninefold the Hagraven", pl: "Dziewięciokrotna, wiedźmokruczyca" }, ep: { en: "Nine sisters, one body", pl: "Dziewięć sióstr, jedno ciało" },
      desc: { en: "A hagraven who talks with nine voices and argues with herself. The Forsworn leave her offerings and run.", pl: "Wiedźmokruczyca, która mówi dziewięcioma głosami i kłóci się sama ze sobą. Wiarołomni zostawiają jej ofiary i uciekają." },
      meet: { en: "Nine voices laugh at once, then argue about whether to kill you. Most of them vote yes.", pl: "Dziewięć głosów śmieje się naraz, potem kłóci się, czy cię zabić. Większość głosuje za." },
      track: { en: "Feathers, nine different colours, and claw marks that don't match each other.", pl: "Pióra w dziewięciu kolorach i ślady szponów, które do siebie nie pasują." },
      victim: { en: "A Forsworn shaman, burned in a perfect circle, with nine different curses written around him.", pl: "Szaman Wiarołomnych, spalony w idealnym kręgu, a wokół niego dziewięć różnych klątw." },
      sigLine: { en: "The Forsworn say she screams with all nine throats and fire answers.", pl: "Wiarołomni mówią, że krzyczy wszystkimi dziewięcioma gardłami, a ogień odpowiada." },
      witness: { en: "A Forsworn boy, half-starved. 'They were nine sisters. They wanted to live forever. They only got one body.'", pl: "Chłopiec z Wiarołomnych, na wpół zagłodzony. „Było dziewięć sióstr. Chciały żyć wiecznie. Dostały tylko jedno ciało.”" },
      truth: { en: "When she falls, eight voices go quiet one by one. The ninth just says 'thank you'. She was the youngest, and she never agreed.", pl: "Gdy pada, osiem głosów milknie jeden po drugim. Dziewiąty mówi tylko „dziękuję”. Była najmłodsza i nigdy się nie zgadzała." },
      sig: { id: "nc_ninecry", ic: "", en: "Ninefold Cry", pl: "Dziewięciokrotny wrzask", mul: 1.9, ans: ["ward"], cut: 0.4, magic: true },
      ph: [{ fx: ["hazard"], hz: "Nine fires", en: "{0} lights nine fires with nine voices", pl: "{0} rozpala dziewięć ogni dziewięcioma głosami" }, { fx: ["add"], add: "Briarheart thralls", en: "{0} calls her Briarheart thralls", pl: "{0} wzywa swoich niewolników o cierniowych sercach" }],
      trophy: { id: "tk_nc_nine_feathers", en: "Nine Feathers", pl: "Dziewięć Piór", desc: { en: "Nine feathers on a cord. Sometimes a spell you cast comes out twice, in a different voice.", pl: "Dziewięć piór na sznurku. Czasem czar, który rzucasz, wychodzi dwa razy, innym głosem." }, value: 640,
        on: [{ ev: "cast", ch: 0.09, do: { dmgPct: 1.0 }, say: { en: "a second voice casts it again", pl: "drugi głos rzuca go jeszcze raz" } }] },
      mat: { id: "nc_mat_ninefold", en: "Ninefold Plume", pl: "Pióro Dziewięciokrotnej", desc: { en: "It changes colour when you're not looking.", pl: "Zmienia kolor, kiedy nie patrzysz." }, value: 90 },
      item: { id: "nc_ninefold_staffring", en: "Ring of Nine Voices", pl: "Pierścień Dziewięciu Głosów", slot: "ring", weight: 0.2, value: 1200, aenchant: { key: "max:magicka", mag: 45, name: "Fortify Magicka" }, desc: { en: "When you speak a spell, other voices join in. Quietly.", pl: "Kiedy wypowiadasz czar, dołączają inne głosy. Cicho." } } }),
    B({ id: "nc_wyrm", lvl: 20, hold: "Eastmarch", town: "Kynesgrove", weak: "frost", resist: "fire", el: "fire", oil: "nc_oil_hush", tags: ["beast", "big", "dragon"],
      haunts: ["Cragwallow Slope", "Lost Knife Hideout", "Bronze Water Cave", "Mzulft", "Witchmist Grove", "Morvunskar"], look: { color: "#d4a83a", scale: 0.7 },
      name: { en: "The Gilded Wyrm of Kynesgrove", pl: "Złocony Smoczek z Kynesgrove" }, ep: { en: "It ate a whole treasury. It's still hungry.", pl: "Zjadł cały skarbiec. Wciąż jest głodny." },
      desc: { en: "A coin-wyrm, a Hollow thing that eats wealth. Its scales are minted coins, and it clinks when it breathes.", pl: "Monetowy smoczek, stwór Pustki, który pożera bogactwo. Jego łuski to wybite monety, a gdy oddycha, brzęczy." },
      meet: { en: "Gold coins rain from a clear sky. Then the thing that dropped them lands, and it's smiling.", pl: "Z czystego nieba sypią się złote monety. Potem ląduje to, co je zgubiło, i się uśmiecha." },
      track: { en: "A trail of melted coin, still warm, and every purse on the road torn open.", pl: "Ślad stopionych monet, wciąż ciepłych, a każda sakiewka na drodze rozdarta." },
      victim: { en: "A tax collector, robbed of every coin, the coins in his teeth included. He's alive. He's furious.", pl: "Poborca podatkowy, ograbiony z każdej monety, łącznie z tymi w zębach. Żyje. Jest wściekły." },
      sigLine: { en: "Kynesgrove's miners say it breathes molten gold.", pl: "Górnicy z Kynesgrove mówią, że zieje roztopionym złotem." },
      witness: { en: "The tax collector shakes his empty purse. 'Kaelhurn's pet, the priest says. It eats wanting. And this town wants a lot.'", pl: "Poborca potrząsa pustą sakiewką. „Pupil Kaelhurna, mówi kapłan. Żywi się pragnieniem. A to miasto pragnie bardzo wiele.”" },
      truth: { en: "It splits open and the treasury pours out: coins from every century, and a child's tin toy it had kept somewhere near its heart.", pl: "Pęka, a skarbiec wysypuje się na ziemię: monety z każdego stulecia i dziecięca blaszana zabawka, którą trzymał gdzieś blisko serca." },
      sig: { id: "nc_coinbreath", ic: "", en: "Molten Coin Breath", pl: "Oddech roztopionych monet", mul: 2.0, ans: ["ward", "block"], cut: 0.45, magic: true },
      ph: [{ fx: ["hazard"], hz: "Molten gold", en: "{0} spits molten gold across the ground", pl: "{0} pluje roztopionym złotem po ziemi" }, { fx: ["enrage"], en: "{0} swallows its own scales and grows", pl: "{0} połyka własne łuski i rośnie" }],
      trophy: { id: "tk_nc_wyrm_purse", en: "Wyrm-Scale Purse", pl: "Sakiewka ze Smoczych Łusek", desc: { en: "It never feels full. Fights pay you a bit more gold.", pl: "Nigdy nie wydaje się pełna. Walki płacą ci trochę więcej złota." }, value: 600,
        pfx: [["gold", 0.25, {}]] },
      mat: { id: "nc_mat_wyrm", en: "Minted Wyrm Scale", pl: "Wybita łuska smoczka", desc: { en: "A coin with a face no king ever had.", pl: "Moneta z twarzą, której nie miał żaden król." }, value: 120 },
      item: { id: "nc_wyrm_shield", en: "Treasury Shield", pl: "Tarcza Skarbca", slot: "shield", type: "heavy", armor: 30, weight: 12, value: 1400, desc: { en: "Coins hammered flat into a shield. Expensive to hit.", pl: "Monety rozklepane w tarczę. Drogo w nią uderzyć." } } }),
    B({ id: "nc_hrafn", lvl: 22, hold: "Falkreath", town: "Kynesgrove", weak: "blade", resist: "frost", el: null, oil: "nc_oil_silver", tags: ["beast"],
      haunts: ["Glenmoril Coven", "Sunderstone Gorge", "Brittleshin Pass", "Cracked Tusk Keep", "Bloodlet Throne"], look: { color: "#8a2a1a", scale: 1.25 },
      name: { en: "Red Hrafn, Werewolf", pl: "Czerwony Hrafn, wilkołak" }, ep: { en: "The Companion who left forty years ago", pl: "Towarzysz, który odszedł czterdzieści lat temu" },
      desc: { en: "A huge red werewolf with a Companions' braid still tied in its mane.", pl: "Ogromny rudy wilkołak, wciąż z warkoczem Towarzyszy wplecionym w grzywę." },
      meet: { en: "A red shape stands in the road, waiting. It looks at your weapon, then at you, and almost nods.", pl: "Rudy kształt stoi na drodze i czeka. Patrzy na twoją broń, potem na ciebie, i prawie kiwa głową." },
      track: { en: "Wolf prints that turn into boot prints, then back again, all in one night.", pl: "Wilcze ślady, które zamieniają się w ślady butów i z powrotem, wszystko jednej nocy." },
      victim: { en: "A bandit camp. Every bandit dead. Every prisoner untied and gone.", pl: "Obóz bandytów. Wszyscy bandyci martwi. Wszyscy więźniowie rozwiązani i zniknęli." },
      sigLine: { en: "The Companions' old songs say Hrafn fought 'like the moon was angry at you'.", pl: "Stare pieśni Towarzyszy mówią, że Hrafn walczył „jakby księżyc był na ciebie wściekły”." },
      witness: { en: "An old Companion at the inn lowers his voice. 'He chose the beast so he wouldn't have to choose the Hall. Or Sovngarde.'", pl: "Stary Towarzysz w karczmie zniża głos. „Wybrał bestię, żeby nie musieć wybierać między Halą a Sovngarde.”" },
      truth: { en: "He changes back as he dies: an old man with a braid. 'Tell them I kept the oath,' he says. You find out later he hunted Hollow things alone for forty years.", pl: "Umierając, wraca do ludzkiej postaci: stary człowiek z warkoczem. „Powiedz im, że dotrzymałem przysięgi” — mówi. Później dowiadujesz się, że przez czterdzieści lat sam polował na stwory Pustki." },
      sig: { id: "nc_moonrend", ic: "", en: "Moon-Torn Rend", pl: "Rozdarcie księżyca", mul: 2.1, ans: ["block"], cut: 0.5 },
      ph: [{ fx: ["enrage"], en: "{0} howls at a moon that isn't up yet", pl: "{0} wyje do księżyca, którego jeszcze nie ma" }, { fx: ["add"], add: "Red wolves", en: "Red wolves answer {0}'s howl", pl: "Rude wilki odpowiadają na wycie {0}" }],
      trophy: { id: "tk_nc_moon_pelt", en: "Moon-Torn Pelt", pl: "Futro Rozdarte przez Księżyc", desc: { en: "Red fur with a braid in it. You walk faster and you're harder to pin down.", pl: "Rude futro z wplecionym warkoczem. Idziesz szybciej i trudniej cię przyszpilić." }, value: 620,
        pfx: [["travel", 0.1, {}], ["dodge", 0.06, {}]] },
      mat: { id: "nc_mat_hrafn", en: "Red Werewolf Mane", pl: "Ruda grzywa wilkołaka", desc: { en: "Coarse and warm. A braid is still in it.", pl: "Szorstka i ciepła. Wciąż jest w niej warkocz." }, value: 95 },
      item: { id: "nc_hrafn_axe", en: "Hrafn's Oath", pl: "Przysięga Hrafna", slot: "weapon", hands: 1, skill: "One-Handed", damage: 13, weight: 12, value: 1300, enchant: { effect: "frost", magnitude: 12, max_magnitude: 26, base_cost: 12, capacity: 1500 }, desc: { en: "A Companion's war axe, kept sharp for forty years by someone without hands.", pl: "Topór Towarzysza, przez czterdzieści lat ostrzony przez kogoś, kto nie miał rąk." } } }),
    B({ id: "nc_lamplighter", lvl: 24, hold: "Hjaalmarch", town: "Kynesgrove", weak: "fire", resist: "frost", el: null, oil: "nc_oil_silver", tags: ["undead"],
      haunts: ["Movarth's Lair", "Kjenstag Ruins", "Robber's Cove", "Meeko's Shack", "Steepfall Burrow"], look: { glowC: "#ffd27a", scale: 1.1 },
      name: { en: "The Lamplighter, Vampire", pl: "Latarnik, wampir" }, ep: { en: "Keeps the marsh lights burning", pl: "Pilnuje, by bagienne światła płonęły" },
      desc: { en: "A vampire who lights lamps on the marsh paths every night, so travellers don't get lost. Once a month, one of them does.", pl: "Wampir, który co noc zapala lampy na bagiennych ścieżkach, żeby podróżni nie błądzili. Raz w miesiącu jeden z nich jednak znika." },
      meet: { en: "A row of lamps lights up, one by one, leading to a figure with a long pole. 'You're out late,' it says kindly.", pl: "Rząd lamp zapala się po kolei, prowadząc do postaci z długim drągiem. „Późno chodzisz” — mówi łagodnie." },
      track: { en: "Lamp oil drips on the boardwalk, and fresh wicks in every lamp for a mile.", pl: "Olej z lamp kapie na pomost, a w każdej lampie przez milę są świeże knoty." },
      victim: { en: "A traveller asleep in the reeds, pale, two marks on his neck, and a lamp left beside him so he won't wake in the dark.", pl: "Podróżny śpi w trzcinach, blady, z dwoma śladami na szyi i lampą postawioną obok, żeby nie obudził się w ciemności." },
      sigLine: { en: "Morthal's guards say his lamps flare and blind you before he bites.", pl: "Strażnicy z Morthal mówią, że jego lampy rozbłyskują i oślepiają, zanim ugryzie." },
      witness: { en: "The innkeeper refills your cup without asking. 'Before him the Tallymen took a dozen a month on that marsh. Now it's one. Do the sums.'", pl: "Karczmarz dolewa ci bez pytania. „Zanim przyszedł, Rachmistrzowie brali na tych bagnach tuzin ludzi miesięcznie. Teraz jednego. Policz sobie.”" },
      truth: { en: "His last lamp goes out. That night the marsh is dark, and three Tallymen walk out of it. You'll have to keep the lights now, in your own way.", pl: "Gaśnie jego ostatnia lampa. Tej nocy bagna są ciemne i wychodzi z nich trzech Rachmistrzów. Teraz to ty musisz pilnować świateł, na swój sposób." },
      sig: { id: "nc_lampflare", ic: "", en: "Lamp Flare", pl: "Rozbłysk latarni", mul: 1.9, ans: ["ward", "dodge"], cut: 0.4, magic: true },
      ph: [{ fx: ["hazard"], hz: "Marsh lights", en: "{0} lights every lamp at once", pl: "{0} zapala wszystkie lampy naraz" }, { fx: ["add"], add: "Thralls with lanterns", en: "{0}'s thralls come with lanterns", pl: "Słudzy {0} nadchodzą z latarniami" }],
      trophy: { id: "tk_nc_last_lamp", en: "Last Lamp", pl: "Ostatnia Lampa", desc: { en: "It never goes out. When the dark presses in, its light holds it back.", pl: "Nigdy nie gaśnie. Kiedy napiera ciemność, jej światło ją powstrzymuje." }, value: 640,
        pfx: [["in", -0.06, {}]], on: [{ ev: "intent", ch: 0.25, do: { guard: 0.2 }, say: { en: "the lamp flares", pl: "lampa rozbłyska" } }] },
      mat: { id: "nc_mat_lamplighter", en: "Never-Out Wick", pl: "Niegasnący knot", desc: { en: "It burns without oil. Nobody knows how.", pl: "Płonie bez oleju. Nikt nie wie jak." }, value: 100 },
      item: { id: "nc_lamp_cloak", en: "Lamplighter's Coat", pl: "Płaszcz Latarnika", slot: "chest", type: "light", armor: 31, weight: 6, value: 1350, aenchant: { key: "skill:Sneak", mag: 15, name: "Fortify Sneak" }, desc: { en: "Long, dark, and every pocket has a candle stub.", pl: "Długi, ciemny, a w każdej kieszeni jest ogarek." } } }),
    B({ id: "nc_frosteye", lvl: 26, hold: "Winterhold", town: "Kynesgrove", weak: "fire", resist: "frost", el: "frost", oil: "nc_oil_ember", tags: ["beast", "big"],
      haunts: ["Hob's Fall Cave", "Stillborn Cave", "Wayward Pass", "Sightless Pit", "The Midden"], look: { color: "#cfe6f2", scale: 1.4 },
      name: { en: "Grandfather Frost-Eye, Frost Troll", pl: "Dziadek Mroźne Oko, mroźny troll" }, ep: { en: "He carved the College's oldest statue", pl: "Wyrzeźbił najstarszy posąg Akademii" },
      desc: { en: "An ancient frost troll with one eye of clear blue ice. The College has a statue he carved, and a lot of questions.", pl: "Pradawny mroźny troll z jednym okiem z czystego lodu. Akademia ma posąg, który wyrzeźbił, i mnóstwo pytań." },
      meet: { en: "A troll sits on a rock, carving ice with his claws. He finishes a line before he looks up.", pl: "Troll siedzi na skale i rzeźbi w lodzie pazurami. Kończy linię, zanim podniesie wzrok." },
      track: { en: "Ice carvings along the trail: birds, faces, a ship. All beautiful. All very old.", pl: "Lodowe rzeźby wzdłuż szlaku: ptaki, twarze, statek. Wszystkie piękne. Wszystkie bardzo stare." },
      victim: { en: "A College apprentice, frozen mid-sketch, his drawing of the troll half finished. Very good, actually.", pl: "Uczeń z Akademii, zamrożony w trakcie szkicowania, rysunek trolla w połowie gotowy. Właściwie bardzo dobry." },
      sigLine: { en: "The College says his ice eye freezes whatever it stares at.", pl: "Akademia mówi, że jego lodowe oko zamraża wszystko, na co spojrzy." },
      witness: { en: "A College librarian pushes a book across the desk. 'The statue's signed. In troll. We think he was a person once. We think the Hollow made him forget.'", pl: "Bibliotekarka z Akademii podsuwa ci księgę. „Posąg jest podpisany. Po trollowemu. Sądzimy, że kiedyś był człowiekiem. Że Pustka kazała mu zapomnieć.”" },
      truth: { en: "His ice eye cracks and inside it: a tiny carved figure of a woman. He made it before he forgot who he was. The College puts it next to the statue.", pl: "Jego lodowe oko pęka, a w środku: maleńka wyrzeźbiona postać kobiety. Zrobił ją, zanim zapomniał, kim jest. Akademia stawia ją obok posągu." },
      sig: { id: "nc_frostgaze", ic: "", en: "Frost-Eye Glare", pl: "Spojrzenie Mroźnego Oka", mul: 2.0, ans: ["ward", "block"], cut: 0.5, magic: true },
      ph: [{ fx: ["hazard"], hz: "Carved ice", en: "{0} carves walls of ice around you", pl: "{0} wycina wokół ciebie ściany z lodu" }, { fx: ["enrage"], en: "{0} forgets who you are and gets angrier", pl: "{0} zapomina, kim jesteś, i wpada w gniew" }],
      trophy: { id: "tk_nc_frosteye_stone", en: "Frost-Eye Stone", pl: "Kamień Mroźnego Oka", desc: { en: "Cold as the north wind. The cold hurts you less, and sometimes it freezes your foe mid-swing.", pl: "Zimny jak północny wiatr. Chłód mniej cię rani, a czasem zamraża wroga w pół zamachu." }, value: 660,
        pfx: [["in", -0.08, {}]], on: [{ ev: "turn", ch: 0.2, do: { stagger: 1 }, say: { en: "frost bites the foe", pl: "mróz kąsa wroga" } }] },
      mat: { id: "nc_mat_frosteye", en: "Ancient Ice Shard", pl: "Odłamek pradawnego lodu", desc: { en: "It doesn't melt, not even in a forge.", pl: "Nie topi się, nawet w kuźni." }, value: 110 },
      item: { id: "nc_frosteye_dagger", en: "Sculptor's Chisel", pl: "Dłuto Rzeźbiarza", slot: "weapon", hands: 1, skill: "One-Handed", damage: 11, weight: 3, value: 1250, enchant: { effect: "frost", magnitude: 14, max_magnitude: 28, base_cost: 12, capacity: 1500 }, desc: { en: "A dagger shaped like a chisel. It cuts ice like butter and people like ice.", pl: "Sztylet w kształcie dłuta. Tnie lód jak masło, a ludzi jak lód." } } }),
    B({ id: "nc_weaver", lvl: 28, hold: "The Rift", town: "Kynesgrove", weak: "fire", resist: "archery", el: "frost", oil: "nc_oil_ember", tags: ["beast", "big"],
      haunts: ["Crystaldrift Cave", "Faldar's Tooth", "Broken Helm Hollow", "Honeystrand Cave", "Snow-Shod Farm"], look: { color: "#e8eef2", scale: 1.5 },
      name: { en: "The Weaver Below, Spider Queen", pl: "Tkaczka z Głębin, pajęcza królowa" }, ep: { en: "Weaving a map of the Deepvault", pl: "Tka mapę Głębiskarbca" },
      desc: { en: "A frostbite spider queen whose webs are maps: of caves, of roads, of places nobody living has seen.", pl: "Królowa mroźnych pająków, której sieci są mapami: jaskiń, dróg i miejsc, których nie widział nikt żywy." },
      meet: { en: "The web in front of you is a map of the Rift, perfect down to your own footprints. Something pale climbs down the middle of it.", pl: "Sieć przed tobą to mapa Rift, dokładna aż po twoje własne ślady. Środkiem schodzi coś bladego." },
      track: { en: "Web threads stretched between trees in straight lines, like roads on a map.", pl: "Nici sieci rozpięte między drzewami w prostych liniach, jak drogi na mapie." },
      victim: { en: "A cartographer wrapped in silk, alive, his maps taken. 'She corrected them,' he croaks.", pl: "Kartograf owinięty jedwabiem, żywy, mapy mu zabrano. „Poprawiła je” — chrypi." },
      sigLine: { en: "The miners say she throws a web that pins you like a page in a book.", pl: "Górnicy mówią, że rzuca sieć, która przyszpila cię jak kartkę w księdze." },
      witness: { en: "The cartographer, still picking silk from his hair. 'She's weaving the Deepvault. All of it. Somebody down there asked her to.'", pl: "Kartograf, wciąż wyskubujący jedwab z włosów. „Tka Głębiskarbiec. Cały. Ktoś tam na dole ją o to poprosił.”" },
      truth: { en: "Her last web is unfinished. It shows a door under the Rift, and a name written in silk that you can't read yet.", pl: "Jej ostatnia sieć jest niedokończona. Pokazuje drzwi pod Rift i imię zapisane jedwabiem, którego jeszcze nie umiesz przeczytać." },
      sig: { id: "nc_pageweb", ic: "", en: "Page-Pin Web", pl: "Sieć Przyszpilająca", mul: 1.9, ans: ["dodge", "ward"], cut: 0.35, magic: true },
      ph: [{ fx: ["add"], add: "Map-weaver brood", en: "{0}'s brood climbs down the map", pl: "Potomstwo {0} schodzi po mapie" }, { fx: ["hazard", "enrage"], hz: "Freezing silk", en: "{0} rewrites the ground under you", pl: "{0} przerysowuje ziemię pod tobą" }],
      trophy: { id: "tk_nc_silk_map", en: "Silk Map", pl: "Jedwabna Mapa", desc: { en: "A map woven in spider silk. It shows you the quiet ways: you travel faster and stay hidden longer.", pl: "Mapa utkana z pajęczego jedwabiu. Pokazuje ciche ścieżki: podróżujesz szybciej i dłużej pozostajesz niewidoczny." }, value: 680,
        pfx: [["travel", 0.08, {}], ["hide", 0.1, {}]] },
      mat: { id: "nc_mat_weaver", en: "Cartographer's Silk", pl: "Jedwab Kartografki", desc: { en: "Every strand is a road.", pl: "Każda nić to droga." }, value: 120 },
      item: { id: "nc_weaver_boots", en: "Web-Walker Boots", pl: "Buty Chodzącego po Sieci", slot: "feet", type: "light", armor: 13, weight: 2, value: 1300, aenchant: { key: "skill:Sneak", mag: 18, name: "Fortify Sneak" }, desc: { en: "Your steps never break a thread.", pl: "Twoje kroki nigdy nie zrywają nici." } } }),
    B({ id: "nc_bellows", lvl: 30, hold: "The Reach", town: "Kynesgrove", weak: "shock", resist: "blade", el: null, oil: "nc_oil_hush", tags: ["construct", "big"],
      haunts: ["Kolskeggr Mine", "Left Hand Mine", "Salvius Farm", "Broken Tower Redoubt", "Rebel's Cairn"], look: { color: "#b8862a", scale: 1.1 },
      name: { en: "Brass Bellows, Dwarven Centurion", pl: "Mosiężny Miech, krasnoludzki centurion" }, ep: { en: "Still collecting a Dwemer debt", pl: "Wciąż ściąga dług Dwemerów" },
      desc: { en: "A centurion that walked out of the ground with a contract stamped on its chest. It's collecting what was owed three thousand years ago.", pl: "Centurion, który wyszedł spod ziemi z umową wybitą na piersi. Ściąga to, co należało się trzy tysiące lat temu." },
      meet: { en: "Steam hisses and a brass voice reads out a list of names. Yours isn't on it. It decides that doesn't matter.", pl: "Syczy para, a mosiężny głos odczytuje listę imion. Twojego na niej nie ma. Uznaje, że to bez znaczenia." },
      track: { en: "Square footprints, deep and perfectly even, and steam vents left behind like breadcrumbs.", pl: "Kwadratowe ślady, głębokie i idealnie równe, a za nimi kominy pary jak okruszki chleba." },
      victim: { en: "A mine owner's office, the safe torn open, the deeds taken, and a receipt left in Dwemer script.", pl: "Biuro właściciela kopalni, sejf rozerwany, akty własności zabrane, a na miejscu pokwitowanie w piśmie Dwemerów." },
      sigLine: { en: "The miners say it opens its chest and breathes the steam of a whole forge.", pl: "Górnicy mówią, że otwiera pierś i zieje parą całej kuźni." },
      witness: { en: "A Dwemer scholar adjusts his spectacles. 'The debt is to Morrowane, the Keeper of Debts. The Dwemer never paid. Somebody has to.'", pl: "Uczony od Dwemerów poprawia okulary. „Dług zaciągnięto u Morrowane, Strażniczki Długów. Dwemerowie nigdy nie zapłacili. Ktoś musi.”" },
      truth: { en: "As its fires die it stamps one last receipt: 'PAID IN FULL'. It's addressed to you. You don't remember owing anything. That's what worries you.", pl: "Gdy gasną jego paleniska, wybija ostatnie pokwitowanie: „SPŁACONO W CAŁOŚCI”. Jest zaadresowane do ciebie. Nie pamiętasz, żebyś {g:był coś winien|była coś winna}. I to cię martwi." },
      sig: { id: "nc_steamchest", ic: "", en: "Forge-Breath Bellows", pl: "Kuźniany oddech miecha", mul: 2.1, ans: ["ward", "block"], cut: 0.5, magic: true },
      ph: [{ fx: ["add"], add: "Debt-collector spheres", en: "{0} calls its debt-collector spheres", pl: "{0} wzywa swoje kule-windykatorki" }, { fx: ["enrage", "hazard"], hz: "Scalding steam", en: "{0} opens every valve", pl: "{0} otwiera wszystkie zawory" }],
      trophy: { id: "tk_nc_brass_heart", en: "Brass Heart", pl: "Mosiężne Serce", desc: { en: "It ticks. When you raise your guard, it locks your armour tighter.", pl: "Tyka. Kiedy podnosisz gardę, mocniej zaciska twój pancerz." }, value: 700,
        pfx: [["block", 0.12, {}]], on: [{ ev: "block", do: { guard: 0.15 } }] },
      mat: { id: "nc_mat_bellows", en: "Contract-Stamped Plate", pl: "Płyta z wybitą umową", desc: { en: "A brass plate with a debt written on it. The numbers keep changing.", pl: "Mosiężna płyta z wypisanym długiem. Liczby wciąż się zmieniają." }, value: 140 },
      item: { id: "nc_bellows_helm", en: "Debt-Collector's Helm", pl: "Hełm Windykatora", slot: "head", type: "heavy", armor: 22, weight: 6, value: 1450, aenchant: { key: "max:health", mag: 35, name: "Fortify Health" }, desc: { en: "Brass, steam-pressed, and it hums a counting song.", pl: "Mosiądz, prasowany parą, nuci piosenkę o liczeniu." } } }),
    B({ id: "nc_hushhound", ph0: ["hush"], lvl: 32, hold: "The Rift", town: "Kynesgrove", weak: "shock", resist: "blunt", el: null, oil: "nc_oil_hush", tags: ["beast", "undead"],
      haunts: ["Northwind Summit", "Tolvald's Cave", "Fort Greenwall", "Crystaldrift Cave", "Faldar's Tooth"], look: { color: "#cfcfcf", scale: 1.3 },
      name: { en: "The Hush Hound, Hollow Wolf", pl: "Pies Ciszy, wilk Pustki" }, ep: { en: "A dog that nobody named", pl: "Pies, któremu nikt nie dał imienia" },
      desc: { en: "A grey hound that makes no sound at all. Where it walks, people forget words, then names, then each other.", pl: "Szary ogar, który nie wydaje żadnego dźwięku. Tam, gdzie przejdzie, ludzie zapominają słowa, potem imiona, potem siebie nawzajem." },
      meet: { en: "Everything goes quiet: wind, birds, your own breath. A grey dog sits in the road, tail wagging, and it's the most frightening thing you've ever seen.", pl: "Wszystko cichnie: wiatr, ptaki, twój własny oddech. Na drodze siedzi szary pies, macha ogonem, i to najstraszniejsza rzecz, jaką kiedykolwiek widziałeś." },
      track: { en: "Paw prints in the snow, and around them a circle where the snow doesn't crunch.", pl: "Ślady łap w śniegu, a wokół nich krąg, w którym śnieg nie skrzypi." },
      victim: { en: "A shepherd who can't remember his own name. His sheep are fine. They don't remember him either.", pl: "Pasterz, który nie pamięta własnego imienia. Jego owce mają się dobrze. Też go nie pamiętają." },
      sigLine: { en: "The Rift's hunters say it howls without a sound, and your spells forget how to work.", pl: "Myśliwi z Rift mówią, że wyje bez dźwięku, a twoje czary zapominają, jak działać." },
      witness: { en: "A little girl draws you a picture of a dog. 'He used to be ours. We never gave him a name. Then the quiet came and took him.'", pl: "Mała dziewczynka rysuje ci psa. „Kiedyś był nasz. Nigdy nie daliśmy mu imienia. Potem przyszła cisza i go zabrała.”" },
      truth: { en: "It lies down and puts its head on your boot. The girl's drawing is in your pack; you say a name, any name, out loud. Its tail thumps once. Then the sound of the world comes back.", pl: "Kładzie się i opiera głowę na twoim bucie. Rysunek dziewczynki masz w plecaku; mówisz na głos imię, jakiekolwiek. Ogon uderza raz. Potem wraca dźwięk świata." },
      sig: { id: "nc_silenthowl", ic: "", en: "Silent Howl", pl: "Bezgłośne wycie", mul: 2.0, ans: ["ward"], cut: 0.45, magic: true },
      ph: [{ fx: ["hazard"], hz: "The Hush", en: "{0} swallows every sound", pl: "{0} połyka każdy dźwięk" }, { fx: ["add"], add: "Nameless hounds", en: "Nameless hounds come out of the quiet around {0}", pl: "Z ciszy wokół {0} wychodzą bezimienne psy" }],
      trophy: { id: "tk_nc_name_tag", en: "Name Tag", pl: "Plakietka z Imieniem", desc: { en: "A dog's tag with a name scratched in. Spells hurt you less and the quiet can't take your words.", pl: "Psia plakietka z wydrapanym imieniem. Czary mniej cię ranią, a cisza nie odbierze ci słów." }, value: 720,
        pfx: [["in", -0.08, {}]], on: [{ ev: "intent", ch: 0.2, do: { mp: 15 }, say: { en: "you remember a name", pl: "przypominasz sobie imię" } }] },
      mat: { id: "nc_mat_hushhound", en: "Soundless Fur", pl: "Bezdźwięczna sierść", desc: { en: "Rub it between your fingers. Nothing.", pl: "Potrzyj ją w palcach. Nic." }, value: 150 },
      item: { id: "nc_hush_amulet", en: "Collar of the Remembered", pl: "Obroża Zapamiętanych", slot: "neck", weight: 0.5, value: 1500, aenchant: { key: "max:magicka", mag: 40, name: "Fortify Magicka" }, desc: { en: "A dog collar remade as a necklace. It's heavier when someone forgets you.", pl: "Psia obroża przerobiona na naszyjnik. Ciąży bardziej, gdy ktoś o tobie zapomina." } } }),
    B({ id: "nc_glacierback", lvl: 34, hold: "Winterhold", town: "Kynesgrove", weak: "blade", resist: "blunt", el: "frost", oil: "nc_oil_ember", tags: ["beast", "big"],
      haunts: ["Frostflow Lighthouse", "Yngvild", "Shrine of Azura", "Snow Veil Sanctum", "The Serpent Stone"], look: { color: "#8aa0b0", scale: 1.8 },
      name: { en: "Glacierback, Horker King", pl: "Lodowy Grzbiet, król kłofok" }, ep: { en: "The size of a longship, mostly harmless, very angry", pl: "Wielki jak łódź wikingów, w większości nieszkodliwy, bardzo zły" },
      desc: { en: "A horker as long as a longship, with tusks you could hang a sail from. Usually he just sleeps. Usually.", pl: "Mors długi jak łódź, z kłami, na których dałoby się zawiesić żagiel. Zwykle po prostu śpi. Zwykle." },
      meet: { en: "The ice cracks. A whiskered face the size of a door rises out of the sea and stares at you, deeply offended.", pl: "Lód pęka. Z morza wynurza się wąsata morda wielkości drzwi i gapi się na ciebie, głęboko urażona." },
      track: { en: "A trench in the snow like a ship was dragged up the beach. It was not a ship.", pl: "Rów w śniegu, jakby ktoś wyciągnął statek na plażę. To nie był statek." },
      victim: { en: "A fishing hut, sat on. Just sat on. The fishermen are fine, but very flat in spirit.", pl: "Chata rybacka, na której ktoś usiadł. Po prostu usiadł. Rybacy mają się dobrze, ale są bardzo przygnieceni na duchu." },
      sigLine: { en: "The lighthouse keeper says when he flops, the sea comes with him.", pl: "Latarnik mówi, że kiedy on się kładzie, morze kładzie się razem z nim." },
      witness: { en: "The lighthouse keeper sighs. 'Someone's been taking his calves for the Far-North trade. He's not angry at us. He's angry at boats.'", pl: "Latarnik wzdycha. „Ktoś zabiera mu młode na handel z Daleką Północą. Nie jest zły na nas. Jest zły na łodzie.”" },
      truth: { en: "Under him, frozen in the ice: a smuggler's cage, empty, door bent open. He'd been freeing his calves himself. The Far-North traders will have to find another trade.", pl: "Pod nim, zamarznięta w lodzie: klatka przemytnika, pusta, drzwi wygięte. Sam uwalniał swoje młode. Handlarze z Dalekiej Północy będą musieli znaleźć inny interes." },
      sig: { id: "nc_bellyflop", ic: "", en: "Belly Flop", pl: "Plaskacz brzuchem", mul: 2.2, ans: ["dodge"], cut: 0.3 },
      ph: [{ fx: ["hazard"], hz: "Breaking ice", en: "{0} cracks the ice under everyone", pl: "{0} łamie lód pod wszystkimi" }, { fx: ["add"], add: "Angry horkers", en: "{0}'s family waddles in, furious", pl: "Rodzina {0} wtacza się, wściekła" }],
      trophy: { id: "tk_nc_tusk_deep", en: "Tusk of the Deep", pl: "Kieł z Głębin", desc: { en: "A tusk tip, heavy as a stone. You don't get knocked around: you hold your ground and blocks hold better.", pl: "Czubek kła, ciężki jak kamień. Nie dajesz się przepychać: stoisz twardo, a bloki trzymają lepiej." }, value: 740,
        pfx: [["block", 0.1, {}], ["in", -0.05, {}]] },
      mat: { id: "nc_mat_glacierback", en: "King Horker Ivory", pl: "Kość słoniowa króla kłofok", desc: { en: "Enormous, yellowed, and smells of the sea forever.", pl: "Ogromna, pożółkła i na zawsze pachnie morzem." }, value: 160 },
      item: { id: "nc_glacier_hammer", en: "Glacierback Tusk Hammer", pl: "Młot z Kła Lodowego Grzbietu", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 27, weight: 25, value: 1600, enchant: { effect: "frost", magnitude: 16, max_magnitude: 32, base_cost: 14, capacity: 1800 }, desc: { en: "A tusk on a pole. Subtle, it is not.", pl: "Kieł na drzewcu. Subtelny to on nie jest." } } }),
  ];

  // the Lodge's own token (faction token trinket, given at monster-hunter rank 3)
  const LODGE_FANG = { id: "tk_nc_lodge_fang", en: "Lodge Fang", pl: "Kieł Loży", desc: { en: "The Lodge's badge. Named monsters' weak points are easier to see: you hit legendary beasts harder.", pl: "Odznaka Loży. Łatwiej dostrzec słabe punkty potworów z imieniem: mocniej trafiasz legendarne bestie." }, value: 300 };

  return { GIVERS, LINES, LINE_IDS, TWISTS, RANKUP, NEED, TITLES, CHIEFS, CHIEFS_PL, OILS, BEASTS, LODGE_FANG };
})();
if (typeof module !== "undefined") module.exports = NCJOBSDATA;
