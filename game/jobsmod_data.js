/* jobsmod_data.js: the tables behind the jobs mod (jobsmod.js): songs, instruments, venues, trade goods and what each
   town makes and wants, the cart path, rank ladders and the pools that career jobs are built from. [OURS]
   Every line a player reads is here in English and Polish ({en, pl}). Song titles are our own, short and in-world
   (no real-world songs or lyrics). Places are stored by their id (the old English name); the screen shows the north's
   own names (worldnames.js / NAMES.place). */
const JOBSDATA = (() => {
  const P = (en, pl) => ({ en, pl });

  // ====================================================================== careers and their rank ladders
  /* at: points needed (bard: fame, merchant: trade standing, hunter: lodge renown) */
  const RANKS = {
    bard: [
      { at: 0, name: P("Street Busker", "Grajek uliczny") },
      { at: 40, name: P("Inn Singer", "Śpiewak karczemny") },
      { at: 120, name: P("Hall Bard", "Bard sali") },
      { at: 300, name: P("Court Bard", "Bard dworski") },
      { at: 650, name: P("Master Skald", "Mistrz skaldów") },
    ],
    merchant: [
      { at: 0, name: P("Peddler", "Domokrążca") },
      { at: 20, name: P("Trader", "Handlarz") },
      { at: 60, name: P("Merchant", "Kupiec") },
      { at: 140, name: P("Trade Master", "Mistrz handlu") },
      { at: 260, name: P("Merchant Prince", "Książę kupców") },
    ],
    hunter: [
      { at: 0, name: P("Trapper", "Traper") },
      { at: 12, name: P("Tracker", "Tropiciel") },
      { at: 40, name: P("Huntsman", "Łowczy") },
      { at: 90, name: P("Master Huntsman", "Mistrz łowów") },
      { at: 170, name: P("Lodge Elder", "Starszy chaty") },
    ],
  };
  /* what each rank gives (shown on the career card; jobsmod.js pfx() and the rules read the numbers) */
  const RANK_GIFTS = {
    bard: [
      P("Play at any inn in a village or town.", "Grasz w każdej karczmie na wsi i w mieście."),
      P("City inns open to you. Innkeepers know your face: rooms cost 10% less.", "Otwierają się karczmy w wielkich miastach. Karczmarze cię znają: pokoje o 10% taniej."),
      P("The Hall of Voices lets you on its own stage. People like you: prices 3% better.", "Sala Głosów wpuszcza cię na swoją scenę. Ludzie cię lubią: ceny o 3% lepsze."),
      P("The Festival of Voices (once a week). After a great show, fans tell you rumours.", "Festiwal Głosów (raz w tygodniu). Po świetnym występie fani zdradzają ci plotki."),
      P("The title Master Skald. Prices another 3% better, and tips grow by a fifth.", "Tytuł: Mistrz skaldów. Ceny o kolejne 3% lepsze, a napiwki rosną o jedną piątą."),
    ],
    merchant: [
      P("Buy and sell crates of trade goods. A backpack frame holds 3.", "Kupujesz i sprzedajesz skrzynie towarów. Stelaż na plecy mieści 3."),
      P("Caravan contracts open. A handcart and a mule cart can be bought.", "Otwierają się kontrakty karawanowe. Można kupić wózek ręczny i wóz z mułem."),
      P("Risky contracts (more pay, more ambushes). The covered wagon.", "Ryzykowne kontrakty (więcej zapłaty, więcej zasadzek). Kryty wóz."),
      P("The merchant's wagon. Trading posts give you 3% better prices on crates.", "Wóz kupiecki. Faktorie dają ci o 3% lepsze ceny za skrzynie."),
      P("The title Merchant Prince, and you can buy a share in a trading house.", "Tytuł: Książę kupców. Możesz kupić udział w domu handlowym."),
    ],
    hunter: [
      P("Lodge bounties and the trophy wall.", "Zlecenia chaty i ściana trofeów."),
      P("Tracks turn up a quarter more often.", "Tropy pojawiają się o jedną czwartą częściej."),
      P("The lodge pays 10% more for pelts, and its bounties pay 10% more.", "Chata płaci o 10% więcej za futra i za swoje zlecenia."),
      P("You hit beasts 5% harder. The lodge sends you after legendary beasts.", "Bijesz bestie o 5% mocniej. Chata wysyła cię na legendarne bestie."),
      P("The title Lodge Elder, and one more spot on your trophy wall.", "Tytuł: Starszy chaty i jedno miejsce więcej na ścianie trofeów."),
    ],
  };
  const TITLES = { bard: "Master Skald", merchant: "Merchant Prince", hunter: "Lodge Elder" };

  // ====================================================================== the bard
  const HALL_TOWN = "Solitude";   // the Hall of Voices, where bards join
  const HALL = P("the Hall of Voices", "Sala Głosów");
  const JOIN_FEE = 25;
  /* instruments: tier = the hardest songs it can play */
  const INSTR = {
    jm_drum: { tier: 1, cost: 40, name: P("Hand Drum", "Bębenek"), desc: P("A small drum with a goat-hide head. Enough for simple songs.", "Mały bębenek z kozią skórą. Wystarczy do prostych pieśni.") },
    jm_lute: { tier: 2, cost: 180, name: P("Lute", "Lutnia"), desc: P("Eight strings and a belly of spruce. Plays harder songs.", "Osiem strun i pudło ze świerku. Zagrasz na niej trudniejsze pieśni.") },
    jm_flute: { tier: 3, cost: 420, name: P("Bone Flute", "Kościany flet"), desc: P("Carved from an elk's shin bone. Clear and loud enough for a great hall.", "Wyrzeźbiony z goleni łosia. Czysty i dość głośny na wielką salę.") },
    jm_fiddle: { tier: 4, cost: 900, name: P("Fiddle", "Skrzypki"), desc: P("A master's fiddle. Plays every song there is.", "Skrzypki mistrza. Zagrasz na nich każdą pieśń.") },
  };
  /* songs: our own titles; tier 1-4, beats a minute, a line about it */
  const SONGS = {
    ford: { tier: 1, bpm: 88, title: P("Seven Winters at the Ford", "Siedem zim przy brodzie"), about: P("A slow one about waiting.", "Powolna, o czekaniu.") },
    ashmare: { tier: 1, bpm: 92, title: P("The Ash-Grey Mare", "Popielata klacz"), about: P("A horse that always found the way home.", "O koniu, który zawsze trafiał do domu.") },
    salt: { tier: 1, bpm: 96, title: P("Salt on the Wind", "Sól na wietrze"), about: P("A sailors' song, everybody stamps along.", "Pieśń żeglarzy, wszyscy tupią do rytmu.") },
    kettle: { tier: 1, bpm: 100, title: P("The Kettle and the Crow", "Kocioł i wrona"), about: P("A silly one. Children love it.", "Głupiutka. Dzieci ją uwielbiają.") },
    lantern: { tier: 2, bpm: 104, title: P("The Ferryman's Lantern", "Latarnia przewoźnika"), about: P("A ghost story, sung low.", "Opowieść o duchach, śpiewana nisko.") },
    lostshield: { tier: 2, bpm: 108, title: P("Mead for the Lost Shield", "Miód dla zgubionej tarczy"), about: P("A drinking song for fallen friends.", "Pieśń przy kuflu, za poległych przyjaciół.") },
    shepherd: { tier: 2, bpm: 110, title: P("The Shepherd Who Fought the Storm", "Pasterz, który walczył z burzą"), about: P("A boastful one. The crowd shouts the last line.", "Chełpliwa. Tłum wykrzykuje ostatni wers.") },
    coldboots: { tier: 2, bpm: 112, title: P("Long Road, Cold Boots", "Długa droga, zimne buty"), about: P("Every traveller knows the words.", "Każdy wędrowiec zna słowa.") },
    frostbride: { tier: 3, bpm: 116, title: P("The Frost Bride's Ring", "Pierścień mroźnej panny młodej"), about: P("A sad love song. Someone always cries.", "Smutna pieśń o miłości. Ktoś zawsze płacze.") },
    ironhill: { tier: 3, bpm: 118, title: P("Oath of the Iron Hill", "Przysięga Żelaznego Wzgórza"), about: P("Old soldiers stand up for this one.", "Starzy żołnierze wstają przy tej pieśni.") },
    lastlight: { tier: 3, bpm: 120, title: P("The Keeper of the Last Light", "Strażniczka ostatniego światła"), about: P("About a lighthouse at the end of the world.", "O latarni na końcu świata.") },
    moonless: { tier: 3, bpm: 122, title: P("A Moonless Night in the Pines", "Bezksiężycowa noc w sosnach"), about: P("Quick fingers, quiet voice.", "Szybkie palce, cichy głos.") },
    hearthking: { tier: 4, bpm: 126, title: P("The King Who Sold His Hearth", "Król, który sprzedał swoje ognisko"), about: P("A long, clever tale. Only masters try it.", "Długa, sprytna opowieść. Próbują jej tylko mistrzowie.") },
    ninebells: { tier: 4, bpm: 128, title: P("Nine Bells Under the Ice", "Dziewięć dzwonów pod lodem"), about: P("You can hear the bells in the strings.", "W strunach słychać dzwony.") },
    wolfsong: { tier: 4, bpm: 130, title: P("When the Wolves Sang Back", "Kiedy wilki odśpiewały"), about: P("Wild and fast. The hall howls with you.", "Dzika i szybka. Sala wyje razem z tobą.") },
    unwritten: { tier: 4, bpm: 132, title: P("Ballad of the Unwritten Dawn", "Ballada o niezapisanym świcie"), about: P("The hardest song in the north.", "Najtrudniejsza pieśń północy.") },
  };
  const STARTER = "ford";
  /* venue tiers: 1 village inn, 2 town inn, 3 city inn, 4 the Hall's stage, 5 the festival */
  const CITIES = ["Whiterun", "Solitude", "Windhelm", "Riften", "Markarth", "Falkreath", "Morthal", "Dawnstar", "Winterhold"];
  const VILLAGES = ["Riverwood", "Ivarstead", "Rorikstead", "Dragon Bridge", "Kynesgrove", "Old Hroldan"];
  const VENUE = {
    1: { rank: 1, tips: 16, fame: 3, name: P("Village inn", "Wiejska karczma") },
    2: { rank: 1, tips: 24, fame: 4, name: P("Town inn", "Karczma miejska") },
    3: { rank: 2, tips: 38, fame: 6, name: P("City inn", "Karczma w wielkim mieście") },
    4: { rank: 3, tips: 58, fame: 9, name: P("The Hall's stage", "Scena Sali") },
    5: { rank: 4, tips: 150, fame: 30, name: P("The Festival of Voices", "Festiwal Głosów") },
  };

  // ====================================================================== the merchant
  /* trade goods, sold by the crate. base = a fair price anywhere */
  const GOODS = {
    grain: { base: 14, name: P("Grain sacks", "Worki zboża") },
    fish: { base: 16, name: P("Salted fish", "Solone ryby") },
    salt: { base: 12, name: P("Rock salt", "Sól kamienna") },
    timber: { base: 18, name: P("Timber", "Drewno") },
    honey: { base: 24, name: P("Honey jars", "Słoje miodu") },
    herbs: { base: 22, name: P("Dried herbs", "Suszone zioła") },
    cloth: { base: 28, name: P("Wool cloth", "Sukno wełniane") },
    mead: { base: 30, name: P("Mead casks", "Beczki miodu pitnego") },
    tools: { base: 38, name: P("Iron tools", "Żelazne narzędzia") },
    furs: { base: 42, name: P("Fur bundles", "Bele futer") },
    wine: { base: 48, name: P("Wine casks", "Beczki wina") },
    silver: { base: 64, name: P("Silver bars", "Sztabki srebra") },
  };
  /* what each town makes (cheap, sold there) and wants (dear) */
  const TOWNS = {
    Whiterun: { makes: ["grain", "cloth"], wants: ["timber", "salt", "silver"] },
    Solitude: { makes: ["wine", "cloth"], wants: ["furs", "grain", "fish"] },
    Windhelm: { makes: ["fish", "salt"], wants: ["wine", "herbs", "timber"] },
    Riften: { makes: ["mead", "honey", "fish"], wants: ["tools", "silver", "salt"] },
    Markarth: { makes: ["silver", "tools"], wants: ["grain", "mead", "cloth"] },
    Falkreath: { makes: ["timber", "furs"], wants: ["cloth", "salt", "wine"] },
    Morthal: { makes: ["herbs", "timber"], wants: ["tools", "honey"] },
    Dawnstar: { makes: ["tools", "fish"], wants: ["grain", "wine", "honey"] },
    Winterhold: { makes: ["salt", "herbs"], wants: ["timber", "mead", "furs"] },
    Riverwood: { makes: ["timber"], wants: ["tools", "mead"] },
    Rorikstead: { makes: ["grain", "honey"], wants: ["tools", "cloth"] },
    Ivarstead: { makes: ["furs", "honey"], wants: ["salt", "wine"] },
    "Dragon Bridge": { makes: ["timber", "fish"], wants: ["silver", "cloth"] },
    Kynesgrove: { makes: ["silver"], wants: ["grain", "furs"] },
  };
  /* the cart path: crates it holds, cost, rank needed */
  const CARTS = [
    { cap: 3, cost: 0, rank: 1, name: P("Backpack frame", "Stelaż na plecy") },
    { cap: 5, cost: 250, rank: 2, name: P("Handcart", "Wózek ręczny") },
    { cap: 8, cost: 900, rank: 2, name: P("Mule cart", "Wóz z mułem") },
    { cap: 12, cost: 2400, rank: 3, name: P("Covered wagon", "Kryty wóz") },
    { cap: 16, cost: 5000, rank: 4, name: P("Merchant's wagon", "Wóz kupiecki") },
  ];
  const SHARE = { cost: 6000, perDay: 110, keepDays: 7, max: 3 };   // a share in a town's trading house (rank 5)

  // ====================================================================== career jobs: giver × task × twist
  /* {n} amount, {t} town, {g} good, {s} song. Tasks: id, kind (how progress is counted), rank (lowest rank), pay, pts */
  const JOBS = {
    bard: {
      givers: [P("Hulda the innkeeper", "Hulda, karczmarka"), P("A nervous groom", "Zdenerwowany pan młody"), P("Old Brannoc of the Hall", "Stary Brannoc z Sali"),
        P("The Jarl's steward", "Zarządca jarla"), P("A widow in black", "Wdowa w czerni"), P("Two drunk sailors", "Dwóch pijanych marynarzy"),
        P("A travelling priest", "Wędrowny kapłan"), P("The miller's daughter", "Córka młynarza"), P("A retired captain", "Kapitan w stanie spoczynku"), P("A rival bard", "Konkurencyjny bard")],
      tasks: [
        { id: "gigs", kind: "c:gigs", rank: 1, n: [2, 3, 4], pay: 55, pts: 8, text: P("Play {n} shows at any inns.", "Zagraj {n} występy w dowolnych karczmach.") },
        { id: "great", kind: "c:greats", rank: 1, n: [1, 1, 2], pay: 80, pts: 10, text: P("Give a great show ({n}× 80% or better).", "Daj świetny występ ({n}× 80% lub lepiej).") },
        { id: "tour", kind: "town:venue", rank: 1, n: [1, 1, 1], pay: 70, pts: 10, text: P("Play a show at the inn in {t}.", "Zagraj występ w karczmie: {t}.") },
        { id: "learn", kind: "c:learned", rank: 1, n: [1, 1, 1], pay: 60, pts: 6, text: P("Learn a song you don't know yet.", "Naucz się pieśni, której jeszcze nie znasz.") },
        { id: "tips", kind: "c:tips", rank: 2, n: [120, 200, 320], pay: 50, pts: 8, text: P("Earn {n} gold in tips.", "Zarób {n} złota z napiwków.") },
        { id: "band", kind: "c:band", rank: 2, n: [1, 1, 2], pay: 90, pts: 12, text: P("Play a show with your party in the room ({n}×).", "Zagraj występ z drużyną na sali ({n}×).") },
        { id: "hard", kind: "c:hard", rank: 3, n: [1, 2, 2], pay: 110, pts: 14, text: P("Play a song of the third circle or harder ({n}×).", "Zagraj pieśń z trzeciego kręgu lub trudniejszą ({n}×).") },
      ],
      twists: [
        { pay: 1, pts: 0, text: P("They want it done before the snow comes.", "Chcą, żeby to się stało przed śniegiem.") },
        { pay: 1.2, pts: 0, text: P("It's for a wedding, and the families are rich.", "To na wesele, a rodziny są bogate.") },
        { pay: 0.8, pts: 4, text: P("They can't pay much, but they'll tell everyone about you.", "Nie zapłacą wiele, ale wszystkim o tobie opowiedzą.") },
        { pay: 1, pts: 2, text: P("A rival swore you couldn't do it.", "Rywal przysięgał, że nie dasz rady.") },
        { pay: 1.1, pts: 0, item: "sheet", text: P("They'll add an old song sheet from their attic.", "Dorzucą starą kartę z pieśnią ze strychu.") },
        { pay: 0.9, pts: 3, text: P("It's for an old soldier who has a week left.", "To dla starego żołnierza, który ma przed sobą tydzień.") },
        { pay: 1.3, pts: -2, text: P("They pay well, but nobody must know who hired you.", "Płacą dobrze, ale nikt nie może wiedzieć, kto cię wynajął.") },
        { pay: 1, pts: 1, text: P("The innkeeper bet a barrel of mead on you.", "Karczmarz postawił na ciebie beczkę miodu.") },
      ],
    },
    merchant: {
      givers: [P("Gundar the factor", "Gundar, faktor"), P("A shipwright's wife", "Żona szkutnika"), P("The temple's quartermaster", "Kwatermistrz świątyni"),
        P("A one-eyed caravan master", "Jednooki karawaniarz"), P("A brewer with big plans", "Piwowar z wielkimi planami"), P("The Jarl's purse-keeper", "Skarbnik jarla"),
        P("A widowed farmer", "Owdowiała rolniczka"), P("Two quarrelling brothers", "Dwaj skłóceni bracia"), P("A smith short of iron", "Kowal, któremu brakuje żelaza"), P("A pale scholar", "Blady uczony")],
      tasks: [
        { id: "sellg", kind: "good:sold", rank: 1, n: [3, 4, 6], pay: 40, pts: 4, text: P("Sell {n} crates of {g} anywhere.", "Sprzedaj gdziekolwiek skrzynie z towarem: {g} (sztuk: {n}).") },
        { id: "bring", kind: "goodtown:sold", rank: 1, n: [2, 3, 4], pay: 60, pts: 5, text: P("Bring {n} crates of {g} to {t} and sell them there.", "Przywieź do {t} skrzynie z towarem: {g} (sztuk: {n}) i tam je sprzedaj.") },
        { id: "profit", kind: "c:profit", rank: 1, n: [80, 150, 260], pay: 45, pts: 5, text: P("Make {n} gold of profit trading crates.", "Zarób {n} złota czystego zysku na skrzyniach.") },
        { id: "contract", kind: "c:cons", rank: 2, n: [1, 1, 2], pay: 70, pts: 7, text: P("Finish {n} caravan contract(s).", "Wykonaj kontrakty karawanowe ({n}).") },
        { id: "towns", kind: "c:towns", rank: 2, n: [2, 3, 3], pay: 65, pts: 6, text: P("Sell crates in {n} different towns.", "Sprzedaj skrzynie w {n} różnych miastach.") },
        { id: "risky", kind: "c:risky", rank: 3, n: [1, 1, 1], pay: 120, pts: 10, text: P("Finish a risky caravan contract.", "Wykonaj ryzykowny kontrakt karawanowy.") },
      ],
      twists: [
        { pay: 1, pts: 0, text: P("Quick, before the prices turn.", "Szybko, zanim ceny się odwrócą.") },
        { pay: 1.25, pts: 0, text: P("They're desperate, and they pay like it.", "Są zdesperowani i tak też płacą.") },
        { pay: 0.85, pts: 3, text: P("They'll put in a good word at every trading post.", "Szepną o tobie dobre słowo w każdej faktorii.") },
        { pay: 1, pts: 1, text: P("A rival house is trying the same thing.", "Konkurencyjny dom próbuje tego samego.") },
        { pay: 1.1, pts: 0, gold: 30, text: P("They'll throw in a purse for the road.", "Dorzucą sakiewkę na drogę.") },
        { pay: 0.9, pts: 2, text: P("It's to feed a village that lost its harvest.", "To, żeby wykarmić wioskę, która straciła plony.") },
        { pay: 1.3, pts: -1, text: P("Don't ask where the money comes from.", "Nie pytaj, skąd są pieniądze.") },
        { pay: 1, pts: 1, text: P("Their grandfather did this run forty years ago.", "Ich dziadek jeździł tą trasą czterdzieści lat temu.") },
      ],
    },
    hunter: {
      givers: [P("Asvarr, the lodge's tanner", "Asvarr, garbarz chaty"), P("A furrier from the city", "Kuśnierz z miasta"), P("A shepherd who lost three goats", "Pasterz, który stracił trzy kozy"),
        P("The Jarl's huntmaster", "Łowczy jarla"), P("An old trapper with one hand", "Stary traper z jedną ręką"), P("A noble collector", "Szlachecki kolekcjoner"),
        P("The lodge's cook", "Kucharz chaty"), P("A frightened woodcutter", "Przestraszony drwal"), P("A healer who needs fat and bone", "Uzdrowicielka, która potrzebuje tłuszczu i kości"), P("A young hunter's mother", "Matka młodego myśliwego")],
      tasks: [
        { id: "skin", kind: "x:skins", rank: 1, n: [3, 4, 6], pay: 45, pts: 3, text: P("Skin {n} animals.", "Oskóruj zwierzęta (sztuk: {n}).") },
        { id: "bounty", kind: "x:bounties", rank: 1, n: [1, 2, 2], pay: 50, pts: 4, text: P("Finish {n} lodge bounties.", "Wykonaj zlecenia chaty ({n}).") },
        { id: "prime", kind: "hand:prime", rank: 2, n: [1, 1, 2], pay: 70, pts: 5, text: P("Bring {n} prime pelt(s), any animal.", "Przynieś wyborne skóry dowolnych zwierząt (sztuk: {n}).") },
        { id: "wall", kind: "x:wall", rank: 2, n: [1, 2, 3], pay: 55, pts: 4, text: P("Have {n} trophies hanging on your wall.", "Powieś na swojej ścianie trofea (sztuk: {n}).") },
        { id: "white", kind: "hand:white", rank: 3, n: [1, 1, 1], pay: 120, pts: 9, text: P("Bring a white pelt.", "Przynieś białą skórę.") },
        { id: "legend", kind: "x:legend", rank: 3, n: [1, 1, 1], pay: 140, pts: 12, text: P("Slay a legendary beast (a Jarl's hunt contract).", "Zabij legendarną bestię (kontrakt łowiecki jarla).") },
      ],
      twists: [
        { pay: 1, pts: 0, text: P("Before the thaw, they say.", "Przed odwilżą, tak mówią.") },
        { pay: 1.2, pts: 0, text: P("A rich buyer is waiting in the city.", "W mieście czeka bogaty kupiec.") },
        { pay: 0.85, pts: 3, text: P("The lodge will remember who helped.", "Chata zapamięta, kto pomógł.") },
        { pay: 1, pts: 1, text: P("Another hunter laughed and said you'd fail.", "Inny myśliwy się zaśmiał i powiedział, że ci się nie uda.") },
        { pay: 1.1, pts: 0, item: "trophy_foxtail", text: P("They'll add a lucky fox tail.", "Dorzucą szczęśliwy lisi ogon.") },
        { pay: 0.9, pts: 2, text: P("A child's coat for the winter depends on it.", "Od tego zależy dziecięcy kożuch na zimę.") },
        { pay: 1.25, pts: -1, text: P("They want it quiet: no questions at the lodge.", "Chcą, żeby było cicho: żadnych pytań w chacie.") },
        { pay: 1, pts: 1, text: P("It's the first job the lodge ever gave, done again.", "To powtórka pierwszej roboty, jaką chata kiedykolwiek zleciła.") },
      ],
    },
  };

  // ====================================================================== caravan contracts
  const CON_GIVERS = [P("The Riverside merchants' house", "Dom kupiecki Nadrzeczny"), P("Old Merrit's trading company", "Kompania handlowa starego Merrita"),
    P("The salt-road guild", "Cech solnego szlaku"), P("A brewery in need", "Browar w potrzebie"), P("The temple's almoner", "Jałmużnik świątyni"),
    P("A smith's cooperative", "Cech kowali"), P("The Jarl's quartermaster", "Kwatermistrz jarla"), P("A family of furriers", "Rodzina kuśnierzy")];
  const AMBUSH = [
    P("Wagon robbers jump out of the ditch and grab the lead mule.", "Rabusie wozów wyskakują z rowu i chwytają pierwszego muła."),
    P("A log across the road, and men with axes behind it. \"The crates. Now.\"", "Kłoda w poprzek drogi, a za nią ludzie z toporami. „Skrzynie. Już.”"),
    P("Arrows thud into the side of the wagon. Bandits come out of the trees.", "Strzały wbijają się w burtę wozu. Z lasu wychodzą bandyci."),
  ];

  return { P, RANKS, RANK_GIFTS, TITLES, HALL_TOWN, HALL, JOIN_FEE, INSTR, SONGS, STARTER, CITIES, VILLAGES, VENUE, GOODS, TOWNS, CARTS, SHARE, JOBS, CON_GIVERS, AMBUSH };
})();
if (typeof module !== "undefined") module.exports = JOBSDATA;
