/* towndistricts.js: TDIST, the quarters of the big towns. [OURS, world mod]
   Owner's request (mod-style): "more detailed towns: each major town gets more districts to visit, each with a reason
   to go; keep navigation simple (players were overwhelmed by menus)".
   - Each hold capital and Riverwood gets 3-5 districts that fit it (a market square, docks, a temple, a guild yard,
     back alleys, the noble quarter, a mine, a mill, a graveyard...). Every district has:
       a person with a task (registered with NPCTASKS, so it shows in the Journal and can be tracked),
       a rumour (changes with day and night; some point at a place you haven't found and mark it on your map),
       a small event once a day (a different one at night), and shortcuts to the town's shops that stand there.
   - Districts are ordinary Area sections ("d_<town>_<kind>"): on the town's painted scene they are signposts under
     "Districts", in the list mode they are tiles in their own group. Tapping one opens it (one level deep, ‹ back).
   - Town life by the hour: every district keeps its own hours (the alleys wake up at night, the temple never shuts);
     shops keep the game's hours (08:00-20:00), inns never close. TDIST.openText(id, hour) gives the line for any of them.
   - Sound: the town crowd swells by day and thins at night, the tavern is heard from the street in the evening, the
     docks bring the water closer (SOUND.ambience is wrapped, the recorded town/tavern loops play if present).
   Names: districts and people are our own; places are shown with NAMES.place (the north's own names).
   Saved per hero: S.tdist = { t: { id: task }, n: { id: tasks done }, cd: { id: next task time }, ev: { id: day }, ru: { id: day } }.
   Tests: tests/test_world_mod.js. */
const TDIST = (() => {
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const FIN = (s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } };   // [qatext4] woman-hero forms ({g:…|…}, -łeś → -łaś)
  const L = (b) => (b && typeof b === "object" ? (PL() && b.pl ? FIN(b.pl) : b.en) : b || "");
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  const esc0 = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const hourNow = (t) => safe(() => G.clock(t ?? now()).hour, 12);
  const dayNow = (t) => safe(() => G.clock(t ?? now()).day, 1);
  const DAY = 2 * 3600;   // one in-game day = 2 real hours
  const PN = (n) => safe(() => (typeof NAMES !== "undefined" ? NAMES.place(n) : n), n);
  const itemName = (id) => {
    const it = typeof D !== "undefined" && D.ITEMS[id]; if (!it) return id;
    if (PL()) { const p = safe(() => I18N.tr(it.name), null); if (p && p !== it.name) return p; }
    return safe(() => (typeof NM !== "undefined" && NM.item ? NM.item(id) : it.name), it.name);
  };
  const hasItem = (id) => typeof D !== "undefined" && !!D.ITEMS[id];

  // ------------------------------------------------------------ words used by the screens (English, Polish)
  const TX = {
    districts: ["Districts", "Dzielnice"],
    open: ["Open", "Otwarte"], openTill: ["Open till {h}", "Otwarte do {h}"], closedTill: ["Closed till {h}", "Zamknięte do {h}"],
    always: ["Open day and night", "Otwarte dzień i noc"], allNight: ["Open all night", "Otwarte całą noc"],
    hours: ["Hours: {a}–{b}", "Godziny: {a}–{b}"], hoursAlways: ["Never closes", "Nigdy nie zamyka"],
    here: ["Here", "Tutaj"], go: ["Go", "Idź"], shut: ["shut", "zamknięte"],
    task: ["Task", "Zadanie"], take: ["Take it", "Przyjmij"], handIn: ["Hand in", "Oddaj"], taken: ["In your Journal", "W twoim dzienniku"],
    have: ["You have {h} of {n}", "Masz {h} z {n}"], reached: ["Been there. Come back here.", "Byłeś tam. Wróć tutaj."], goThere: ["Go to: {p}", "Idź do: {p}"],
    reward: ["Reward: {g} gold", "Nagroda: {g} złota"], noTask: ["Nothing more for you today. Come back tomorrow.", "Na dziś nic więcej. Wróć jutro."],
    away: ["{n} has gone home for the night. Back at {h}.", "{n}: już w domu, na noc. Wraca o {h}."],
    rumour: ["Rumour", "Plotka"], mark: ["Mark it on the map", "Zaznacz na mapie"], marked: ["Marked on your map: {p}.", "Zaznaczono na mapie: {p}."],
    lead: ["Folk talk about {p}, not far from here. Nobody you know has been there.", "Ludzie gadają o miejscu: {p}, niedaleko stąd. Nikt znajomy tam nie był."],
    event: ["Today", "Dziś"], tonight: ["Tonight", "Dziś w nocy"], doneToday: ["Done for today. Something new tomorrow.", "Na dziś koniec. Jutro coś nowego."],
    gotGold: ["+{g} gold", "+{g} złota"], wanted: ["You're wanted here. Nobody wants to deal with you.", "Jesteś tu poszukiwany. Nikt nie chce z tobą gadać."],
    notHere: ["You need to be in town.", "Musisz być w mieście."], full: ["Finish one of your district tasks first ({n} at once).", "Najpierw skończ jedno z zadań w dzielnicach (najwyżej {n} naraz)."],
    noItems: ["You have {h} of {n} {i}.", "Masz {h} z {n}: {i}."], thanks: ["{n} pays you {g} gold. \"Thanks, friend.\"", "{n} płaci ci {g} złota. „Dzięki, przyjacielu.”"],
    tookTask: ["Task taken: {t}", "Przyjęto zadanie: {t}"], notYet: ["Go there first: {p}.", "Najpierw idź tam: {p}."],
    lost: ["You lose {g} gold.", "Tracisz {g} złota."], won: ["You win {g} gold!", "Wygrywasz {g} złota!"], broke: ["You need at least {g} gold to play.", "Potrzebujesz co najmniej {g} złota, by zagrać."],
    note: ["A part of town: who's here, what they need, what folk say, and what's on today. Districts keep their own hours.", "Część miasta: kto tu jest, czego potrzebuje, co mówią ludzie i co się dziś dzieje. Dzielnice mają własne godziny."],
    giverAt: ["{n}, {d}", "{n}, {d}"], dtask: ["District task", "Zadanie w dzielnicy"],
    newK: ["New", "Nowość"], newMany: ["{n} new districts", "Nowe dzielnice: {n}"],
    newLine: ["{d} in {t} is open to you now: someone there needs a hand, and folk talk.", "{d} ({t}) stoi teraz dla ciebie otworem: ktoś tam potrzebuje pomocy, a ludzie gadają."],
    newWhere: ["Find them in the Area tab under Districts.", "Znajdziesz je w zakładce Okolica, w części Dzielnice."],
  };
  const tx = (k, v) => { const p = TX[k]; return p ? fill(PL() ? FIN(p[1]) : p[0], v) : k; };
  const hh = (h) => String(((h % 24) + 24) % 24).padStart(2, "0") + ":00";

  // ------------------------------------------------------------ kinds of district: hours, shops that stand there, rumours, events, tasks
  /* hours: [open, close] in game hours (close < open = through the night), null = never closes
     links: Area sections that live in this part of town (shown as shortcuts when the town has them)
     crowd: how busy it sounds by day (0..1); night is quieter except where noted */
  const KINDS = {
    market: { icon: "", hours: [7, 19], links: ["general", "market", "blacksmith", "stables", "caravans"], crowd: 1, night: 0.15, sea: false,
      rumour: [{ en: "A hawker swears the price of salt will double before the month is out.", pl: "Przekupka przysięga, że sól zdrożeje dwa razy przed końcem miesiąca." },
        { en: "The night watch found a stall picked clean, and no lock broken.", pl: "Nocna straż znalazła ograbiony stragan, a żaden zamek nie był wyłamany." }],
      ev: { day: { t: { en: "Haggle with a hawker", pl: "Potarguj się z przekupką" }, x: { en: "You talk her down to nothing and walk off with a bargain.", pl: "Zbijasz cenę do zera i odchodzisz z okazją." }, give: [["food_cabbage", 1], ["food_potato", 2]], gold: 0 },
        night: { t: { en: "Help pack up the last stall", pl: "Pomóż zwinąć ostatni stragan" }, x: { en: "The trader is grateful and tips you.", pl: "Kupiec jest wdzięczny i daje ci napiwek." }, give: [], gold: 8 } },
      tasks: [{ type: "bring", item: "food_cabbage", n: 3, t: { en: "Fresh greens for the stalls", pl: "Świeża zielenina na stragany" } },
        { type: "bring", item: "food_salt", n: 2, t: { en: "Salt for the butcher", pl: "Sól dla rzeźnika" } },
        { type: "visit", to: "farm", t: { en: "Count the carts at a farm", pl: "Policz wozy w zagrodzie" } }] },
    docks: { icon: "", hours: [5, 21], links: ["docks", "fish", "caravans", "carriage"], crowd: 0.7, night: 0.25, sea: true,
      rumour: [{ en: "A crew back from the north says the ice is moving earlier this year.", pl: "Załoga z północy mówi, że lód rusza w tym roku wcześniej." },
        { en: "Someone rows out after dark and comes back with no fish. Every night.", pl: "Ktoś wypływa po zmroku i wraca bez ryb. Co noc." }],
      ev: { day: { t: { en: "Haul in the nets", pl: "Wyciągnij sieci" }, x: { en: "Wet hands, sore back, and a fish for your trouble.", pl: "Mokre ręce, obolałe plecy i ryba za fatygę." }, give: [["fish_salmon", 1]], gold: 5 },
        night: { t: { en: "Sit by the night fishers' fire", pl: "Usiądź przy ognisku nocnych rybaków" }, x: { en: "They share their soup and a story or two.", pl: "Dzielą się zupą i paroma opowieściami." }, give: [["dish_fish_soup", 1]], gold: 0 } },
      tasks: [{ type: "bring", item: "fish_salmon", n: 2, t: { en: "Salmon for the smokehouse", pl: "Łosoś do wędzarni" } },
        { type: "bring", item: "mat_firewood", n: 3, t: { en: "Wood to mend a hull", pl: "Drewno do łatania kadłuba" } },
        { type: "visit", to: "town", t: { en: "Carry a ship's letter", pl: "Zanieś list z okrętu" } }] },
    temple: { icon: "", hours: null, links: ["temple", "alchemy"], crowd: 0.25, night: 0.1, sea: false,
      rumour: [{ en: "The priests say the candles burn blue near the old graves lately.", pl: "Kapłani mówią, że ostatnio świece płoną na niebiesko przy starych grobach." },
        { en: "A pilgrim came in at midnight, prayed, and left without a word.", pl: "O północy przyszedł pielgrzym, pomodlił się i wyszedł bez słowa." }],
      ev: { day: { t: { en: "Help the healers", pl: "Pomóż uzdrowicielom" }, x: { en: "You fetch water and bandages. They give you a potion for the road.", pl: "Nosisz wodę i bandaże. Dają ci miksturę na drogę." }, give: [["potion_health_minor", 1]], gold: 0 },
        night: { t: { en: "Keep the night vigil", pl: "Czuwaj nocą" }, x: { en: "A quiet hour by the candles. A priest presses a coin into your hand for the company.", pl: "Cicha godzina przy świecach. Kapłan wciska ci monetę za towarzystwo." }, give: [], gold: 6 } },
      tasks: [{ type: "bring", item: "ing_lavender", n: 2, t: { en: "Lavender for the sick room", pl: "Lawenda do izby chorych" } },
        { type: "visit", to: "shrine", t: { en: "Leave an offering at a shrine", pl: "Złóż ofiarę w kapliczce" } },
        { type: "bring", item: "ing_blue_flower", n: 3, t: { en: "Mountain flowers for the altar", pl: "Górskie kwiaty na ołtarz" } }] },
    guild: { icon: "", hours: [8, 23], links: ["train", "hire", "arena", "pit"], crowd: 0.6, night: 0.45, sea: false,
      rumour: [{ en: "The yard master is looking for someone who doesn't flinch.", pl: "Mistrz placu szuka kogoś, kto się nie wzdryga." },
        { en: "Two shield-sisters came back from the hills with half a shield and no story.", pl: "Dwie towarzyszki broni wróciły ze wzgórz z połową tarczy i bez opowieści." }],
      ev: { day: { t: { en: "Spar in the yard", pl: "Sparing na placu" }, x: { en: "You hold your own. The onlookers throw a few coins.", pl: "Dajesz radę. Gapie rzucają kilka monet." }, give: [], gold: 12 },
        night: { t: { en: "Join the drinking songs", pl: "Dołącz do pieśni przy kuflu" }, x: { en: "Loud, off-key, and someone buys you a bottle.", pl: "Głośno, fałszywie, a ktoś stawia ci butelkę." }, give: [["potion_stamina", 1]], gold: 0 } },
      tasks: [{ type: "visit", to: "dungeon", t: { en: "Scout a dark place", pl: "Zbadaj mroczne miejsce" } },
        { type: "bring", item: "pelt_wolf", n: 1, t: { en: "A wolf pelt for a new recruit", pl: "Wilcza skóra dla rekruta" } },
        { type: "visit", to: "camp", t: { en: "Count the fires at a camp", pl: "Policz ogniska w obozie" } }] },
    mage: { icon: "", hours: null, links: ["wizard", "enchanter", "craft", "alchemy"], crowd: 0.2, night: 0.15, sea: false,
      rumour: [{ en: "An apprentice says the stars over the bay were in the wrong places last night.", pl: "Uczeń mówi, że gwiazdy nad zatoką stały zeszłej nocy nie tam, gdzie trzeba." },
        { en: "Something hums in the cellar after midnight. Nobody admits to owning it.", pl: "Po północy coś brzęczy w piwnicy. Nikt się nie przyznaje, że to jego." }],
      ev: { day: { t: { en: "Sort an untidy library", pl: "Uporządkuj bałagan w bibliotece" }, x: { en: "Dusty work. A scholar lets you keep a spare scroll.", pl: "Zakurzona robota. Uczony pozwala ci zatrzymać zapasowy zwój." }, give: [["scroll_healing", 1]], gold: 0 },
        night: { t: { en: "Watch the sky with a stargazer", pl: "Obserwuj niebo z astronomem" }, x: { en: "Cold hours, clear sky. He pays you for holding the lamp.", pl: "Zimne godziny, czyste niebo. Płaci ci za trzymanie lampy." }, give: [], gold: 10 } },
      tasks: [{ type: "bring", item: "ing_frost_mirriam", n: 2, t: { en: "Frost herbs for an experiment", pl: "Mroźne zioła do eksperymentu" } },
        { type: "visit", to: "dungeon", t: { en: "Take readings at an old ruin", pl: "Zrób pomiary w starej ruinie" } },
        { type: "bring", item: "soul_gem_common", n: 1, t: { en: "A soul gem, any soul gem", pl: "Klejnot dusz, jakikolwiek" } }] },
    noble: { icon: "", hours: [9, 19], links: ["hire", "notice", "home", "halls", "homes", "museum"], crowd: 0.35, night: 0.08, sea: false,
      rumour: [{ en: "The steward's ledgers don't add up, and the steward knows it.", pl: "Księgi zarządcy się nie zgadzają i zarządca o tym wie." },
        { en: "A carriage with no crest left the upper street before dawn.", pl: "Powóz bez herbu odjechał z górnej ulicy przed świtem." }],
      ev: { day: { t: { en: "Give a lost courier directions", pl: "Wskaż drogę zagubionemu gońcowi" }, x: { en: "He tips well. Somebody important is waiting for that letter.", pl: "Daje dobry napiwek. Ktoś ważny czeka na ten list." }, give: [], gold: 15 },
        night: { t: { en: "Walk the quiet terrace", pl: "Przejdź się cichym tarasem" }, x: { en: "A guard nods, a window glows, someone drops a ring and doesn't come back for it.", pl: "Strażnik kiwa głową, okno się świeci, ktoś gubi pierścień i po niego nie wraca." }, give: [["silver_ring", 1]], gold: 0 } },
      tasks: [{ type: "visit", to: "town", t: { en: "Deliver a sealed letter", pl: "Doręcz zapieczętowany list" } },
        { type: "bring", item: "gem_garnet", n: 1, t: { en: "A garnet for a lady's brooch", pl: "Granat do broszy damy" } },
        { type: "visit", to: "fort", t: { en: "Check on the old fort", pl: "Sprawdź stary fort" } }] },
    alley: { icon: "", hours: [18, 6], links: ["streets", "fence", "heist", "jobs"], crowd: 0.2, night: 0.5, sea: false, nightOwl: true,
      rumour: [{ en: "By day it's just a lane. Come back after dark if you want to hear anything.", pl: "Za dnia to tylko zaułek. Wróć po zmroku, jeśli chcesz coś usłyszeć." },
        { en: "Somebody's paying good coin to know when the guard changes.", pl: "Ktoś płaci dobrą monetą, żeby wiedzieć, kiedy zmienia się straż." }],
      ev: { day: { t: { en: "Nothing doing", pl: "Nic się nie dzieje" }, x: { en: "", pl: "" }, give: [], gold: 0, none: true },
        night: { t: { en: "Dice behind the tannery", pl: "Kości za garbarnią" }, x: { en: "Ten gold a throw. Feeling lucky?", pl: "Dziesięć złota za rzut. Masz szczęście?" }, dice: 10 } },
      tasks: [{ type: "bring", item: "ing_skeever_tail", n: 2, t: { en: "Rat tails for the rat-catcher's bet", pl: "Szczurze ogony do zakładu szczurołapa" } },
        { type: "visit", to: "camp", t: { en: "Find out who's camping on the road", pl: "Dowiedz się, kto obozuje przy drodze" } },
        { type: "bring", item: "ing_nightshade", n: 1, t: { en: "Nightshade, no questions asked", pl: "Wilcza jagoda, bez pytań" } }] },
    mine: { icon: "", hours: [6, 18], links: ["mine", "forge", "blacksmith"], crowd: 0.55, night: 0.05, sea: false,
      rumour: [{ en: "The deep shaft is singing again. The foreman says it's the wind.", pl: "Głęboki szyb znów śpiewa. Brygadzista mówi, że to wiatr." },
        { en: "Lamps went out in the lower gallery and the miners came up running.", pl: "W dolnej sztolni zgasły lampy, a górnicy wybiegli na górę." }],
      ev: { day: { t: { en: "Pick through the spoil heap", pl: "Przeszukaj hałdę" }, x: { en: "Mostly rock. Not all of it.", pl: "Głównie kamień. Nie wszystko." }, give: [["mat_iron", 1]], gold: 0 },
        night: { t: { en: "Share a pipe with the night guard", pl: "Zapal fajkę ze strażnikiem nocnym" }, x: { en: "He's bored, and pays you to keep him awake.", pl: "Nudzi się i płaci ci, żebyś nie dał mu zasnąć." }, give: [], gold: 6 } },
      tasks: [{ type: "bring", item: "mat_firewood", n: 4, t: { en: "Props for the new gallery", pl: "Stemple do nowej sztolni" } },
        { type: "visit", to: "dungeon", t: { en: "See what's in the old workings", pl: "Zobacz, co jest w starych wyrobiskach" } },
        { type: "bring", item: "potion_health_minor", n: 1, t: { en: "A potion for a hurt miner", pl: "Mikstura dla rannego górnika" } }] },
    mill: { icon: "", hours: [6, 19], links: ["general", "jobs", "fish"], crowd: 0.5, night: 0.08, sea: false, water: true,
      rumour: [{ en: "The wheel stopped for an hour yesterday. Nothing in the race, they say.", pl: "Koło stanęło wczoraj na godzinę. W korycie nic nie było, mówią." },
        { en: "Wolves came down to the river at night. Close.", pl: "Nocą wilki zeszły nad rzekę. Blisko." }],
      ev: { day: { t: { en: "Stack logs at the mill", pl: "Układaj kłody przy młynie" }, x: { en: "Honest work. They pay in wood and coin.", pl: "Uczciwa praca. Płacą drewnem i monetą." }, give: [["mat_firewood", 2]], gold: 5 },
        night: { t: { en: "Mind the wheel for the miller", pl: "Popilnuj koła za młynarza" }, x: { en: "He sleeps, you listen to the water. He pays in bread and a coin.", pl: "On śpi, ty słuchasz wody. Płaci chlebem i monetą." }, give: [["food_potato", 1]], gold: 4 } },
      tasks: [{ type: "bring", item: "ing_wheat", n: 3, t: { en: "Wheat for the millstones", pl: "Pszenica na żarna" } },
        { type: "visit", to: "farm", t: { en: "Ask a farm when the harvest is in", pl: "Zapytaj w zagrodzie o żniwa" } }] },
    graveyard: { icon: "", hours: null, links: ["temple", "jobs"], crowd: 0.1, night: 0.05, sea: false,
      rumour: [{ en: "The gravekeeper counts the stones every morning. Lately the count is one short.", pl: "Grabarz co rano liczy kamienie. Ostatnio jednego brakuje." },
        { en: "Lights between the graves at midnight. Not lanterns.", pl: "Światła między grobami o północy. To nie latarnie." }],
      ev: { day: { t: { en: "Tidy the old graves", pl: "Uporządkuj stare groby" }, x: { en: "Moss and quiet. The gravekeeper pays a little.", pl: "Mech i cisza. Grabarz trochę płaci." }, give: [], gold: 7 },
        night: { t: { en: "Keep watch with the gravekeeper", pl: "Czuwaj z grabarzem" }, x: { en: "Nothing comes. He gives you what he dug up last week.", pl: "Nic się nie zjawia. Daje ci to, co wykopał w zeszłym tygodniu." }, give: [["ing_bone_meal", 1]], gold: 8 } },
      tasks: [{ type: "bring", item: "ing_bone_meal", n: 2, t: { en: "Bone meal for the grave-salt", pl: "Mączka kostna do soli grobowej" } },
        { type: "visit", to: "dungeon", t: { en: "Lay a restless barrow to sleep", pl: "Uśpij niespokojny kurhan" } }] },
    smithy: { icon: "", hours: [7, 20], links: ["blacksmith", "forge"], crowd: 0.45, night: 0.05, sea: false,
      rumour: [{ en: "The smith's apprentice is sweet on someone in the next town over.", pl: "Czeladnik kowala wzdycha do kogoś z sąsiedniego miasta." },
        { en: "Someone tried the forge door last night. It's barred now.", pl: "Ktoś próbował wczoraj otworzyć drzwi kuźni. Teraz są zaryglowane." }],
      ev: { day: { t: { en: "Work the bellows", pl: "Pracuj miechem" }, x: { en: "Hot, loud, and you get to keep the offcuts.", pl: "Gorąco, głośno, a ścinki są twoje." }, give: [["mat_strips", 2]], gold: 0 },
        night: { t: { en: "Bank the forge fire", pl: "Przysyp ogień w kuźni" }, x: { en: "The embers glow all night. The smith leaves you a coin on the anvil.", pl: "Żar świeci całą noc. Kowal zostawia ci monetę na kowadle." }, give: [], gold: 5 } },
      tasks: [{ type: "bring", item: "mat_iron", n: 2, t: { en: "Iron for a farmer's ploughshare", pl: "Żelazo na lemiesz dla rolnika" } },
        { type: "bring", item: "mat_firewood", n: 3, t: { en: "Charcoal wood for the forge", pl: "Drewno na węgiel do kuźni" } }] },
  };

  // ------------------------------------------------------------ the districts of each town (our own names and people)
  /* [kind, name, person [name, race, sex, art role, title], what it's like by day, by night, focus [x%, y%] on the town's painting] */
  const P = (name, race, sex, role, title) => ({ name, race, sex, role, title });
  /* [qatext4] a title in front of a name is Polish on the Polish screen (the name itself stays: it's the portrait's seed) */
  const NPL = { "Sister Ylva": "Siostra Ylva", "Lady Aurelie Venn": "Lady Aurelie Venn", "Pell the Lute": "Pell Lutnista", "Brother Orric": "Brat Orric",
    "Old Hrefna": "Stara Hrefna", "Thane Ivar Coldhand": "Tan Ivar Coldhand", "Mother Sanna": "Matka Sanna", "Priestess Aldra": "Kapłanka Aldra",
    "Lord Casrin Aubry": "Lord Casrin Aubry", "Old Gisli": "Stary Gisli", "Brother Ennick": "Brat Ennick", "Gravekeeper Orm": "Grabarz Orm",
    "Steward Arnlief": "Zarządczyni Arnlief", "Old Sefa": "Stara Sefa", "Housecarl Svarta": "Przyboczna Svarta", "Master Ilvaine": "Mistrzyni Ilvaine",
    "Rolf the Scavenger": "Rolf Szperacz", "Steward Gerdir": "Zarządca Gerdir",
    "Edda Quill": "Edda Pióro", "Asta Whalebone": "Asta Fiszbin", "Dagny Frostfinger": "Dagny Mroźna Dłoń" };   // [plitems] nicknames in Polish too
  if (typeof I18N !== "undefined" && I18N.add) try { I18N.add(null, Object.fromEntries(Object.entries(NPL).filter(([a, b]) => a !== b))); } catch (e) { /* fine */ }   // [plitems] the same names wherever they're written
  const NN = (d) => (PL() && NPL[d.npc.name]) || d.npc.name;
  const TOWNS_D = {
    Whiterun: [
      ["market", { en: "Market square", pl: "Rynek" }, P("Hallvor Penny-Wise", "nord", "f", "merchant", { en: "Market warden", pl: "Strażniczka targu" }),
        { en: "Stalls under striped awnings, a well in the middle, and everybody shouting prices.", pl: "Stragany pod pasiastymi daszkami, studnia pośrodku i wszyscy wykrzykują ceny." },
        { en: "The stalls are covered for the night. Only the well and a stray cat remain.", pl: "Stragany przykryte na noc. Zostały tylko studnia i bezpański kot." }, [45, 55]],
      ["temple", { en: "Temple steps", pl: "Schody świątyni" }, P("Sister Ylva", "imperial", "f", "alchemist", { en: "Healer of the temple", pl: "Uzdrowicielka świątyni" }),
        { en: "Wide stone steps under an old tree. The sick wait in the sun.", pl: "Szerokie kamienne schody pod starym drzewem. Chorzy czekają w słońcu." },
        { en: "Candles in every window of the temple, and a priest humming inside.", pl: "Świece w każdym oknie świątyni i kapłan nucący w środku." }, [55, 35]],
      ["guild", { en: "Shield-hall yard", pl: "Dziedziniec Sali Tarcz" }, P("Bram Oakshield", "nord", "m", "warrior", { en: "Yard master", pl: "Mistrz placu" }),
        { en: "Practice dummies, a rack of blunt swords and a crowd betting on bruises.", pl: "Manekiny, stojak tępych mieczy i tłum obstawiający siniaki." },
        { en: "The yard is dark, but the hall roars with songs.", pl: "Plac jest ciemny, ale sala huczy od pieśni." }, [35, 45]],
      ["noble", { en: "Cloud terrace", pl: "Taras Chmur" }, P("Edda Quill", "breton", "f", "noble", { en: "Steward's clerk", pl: "Pisarka zarządcy" }),
        { en: "Fine houses up the hill, banners, and guards who look at your boots.", pl: "Piękne domy na wzgórzu, chorągwie i strażnicy patrzący na twoje buty." },
        { en: "Lamps in the windows of the great hall. The terrace is very quiet.", pl: "Lampy w oknach wielkiej sali. Na tarasie jest bardzo cicho." }, [60, 25]],
      ["alley", { en: "Drunkard's lane", pl: "Zaułek Pijaków" }, P("Snig Two-Cups", "dunmer", "m", "thief", { en: "Knows a fellow", pl: "Zna kogoś, kto zna kogoś" }),
        { en: "A narrow lane behind the inn. Shutters closed, nobody home.", pl: "Wąski zaułek za karczmą. Okiennice zamknięte, nikogo nie ma." },
        { en: "Torches, dice, and voices that go quiet when you walk past.", pl: "Pochodnie, kości i głosy, które milkną, gdy przechodzisz." }, [25, 60]],
    ],
    Solitude: [
      ["market", { en: "Arch market", pl: "Targ pod Łukiem" }, P("Corva Silk-Tongue", "redguard", "f", "merchant", { en: "Cloth trader", pl: "Kupcowa sukna" }),
        { en: "Silk, spice and southern wine, sold under the great arch.", pl: "Jedwab, przyprawy i wino z południa sprzedawane pod wielkim łukiem." },
        { en: "Lanterns swing over empty stalls. The arch echoes your steps.", pl: "Latarnie kołyszą się nad pustymi straganami. Łuk niesie echo twoich kroków." }, [45, 40]],
      ["docks", { en: "Bay docks", pl: "Doki w zatoce" }, P("Gunnar Tar-Hand", "nord", "m", "sailor", { en: "Harbour master", pl: "Kapitan portu" }),
        { en: "Ships from every coast, gulls, tar and shouting.", pl: "Statki ze wszystkich wybrzeży, mewy, smoła i krzyki." },
        { en: "Riding lights on the masts, and the slap of water on the piles.", pl: "Światła pozycyjne na masztach i plusk wody o pale." }, [40, 80]],
      ["noble", { en: "Palace quarter", pl: "Dzielnica pałacowa" }, P("Lady Aurelie Venn", "breton", "f", "noble", { en: "Lady of the court", pl: "Dama dworu" }),
        { en: "White stone, blue banners, and courtiers pretending not to stare.", pl: "Biały kamień, niebieskie chorągwie i dworzanie udający, że się nie gapią." },
        { en: "The palace glows on its rock. A feast, by the sound of it.", pl: "Pałac świeci na skale. Uczta, sądząc po odgłosach." }, [70, 25]],
      ["guild", { en: "Hall of Voices", pl: "Sala Głosów" }, P("Pell the Lute", "imperial", "m", "runner", { en: "Teacher of songs", pl: "Nauczyciel pieśni" }),
        { en: "Students practising drums, lutes and long speeches on the stairs.", pl: "Uczniowie ćwiczą na bębnach, lutniach i w długich przemowach na schodach." },
        { en: "Someone is still playing. Badly, but with feeling.", pl: "Ktoś wciąż gra. Kiepsko, ale z uczuciem." }, [25, 60]],
      ["temple", { en: "High temple", pl: "Wysoka świątynia" }, P("Brother Orric", "nord", "m", "monk", { en: "Keeper of the altars", pl: "Opiekun ołtarzy" }),
        { en: "Nine altars and a long nave full of incense.", pl: "Dziewięć ołtarzy i długa nawa pełna kadzidła." },
        { en: "The nave is dark but for the altar lamps.", pl: "Nawa jest ciemna, tylko lampy przy ołtarzach się palą." }, [62, 30]],
    ],
    Windhelm: [
      ["market", { en: "Stone market", pl: "Kamienny targ" }, P("Hjordis Grey-Mitten", "nord", "f", "merchant", { en: "Fur trader", pl: "Handlarka futrami" }),
        { en: "Furs, salted fish and hot cider between the grey walls.", pl: "Futra, solone ryby i gorący cydr między szarymi murami." },
        { en: "Snow on the empty stalls and a brazier burning low.", pl: "Śnieg na pustych straganach i dogasający kosz z żarem." }, [40, 45]],
      ["docks", { en: "Ice docks", pl: "Lodowe doki" }, P("Varro Saltmark", "imperial", "m", "sailor", { en: "Dock boss", pl: "Szef doków" }),
        { en: "Icebreakers, cranes and Argonian dockhands who never seem cold.", pl: "Lodołamacze, dźwigi i dokerzy, którym chyba nigdy nie jest zimno." },
        { en: "Lanterns along the quay, and ice groaning under the hulls.", pl: "Latarnie wzdłuż nabrzeża i lód jęczący pod kadłubami." }, [80, 60]],
      ["alley", { en: "Ash quarter", pl: "Dzielnica Popiołu" }, P("Dravis Ulen", "dunmer", "m", "thief", { en: "Speaks for the quarter", pl: "Mówi w imieniu dzielnicy" }),
        { en: "Crowded houses where the Cindran live. Shutters stay closed by day.", pl: "Ciasne domy, w których mieszkają Cindranie. Za dnia okiennice zamknięte." },
        { en: "Music, spiced smoke and a lot of people who don't like the guard.", pl: "Muzyka, korzenny dym i mnóstwo ludzi, którzy nie lubią straży." }, [30, 40]],
      ["temple", { en: "Hall of the dead", pl: "Sala Umarłych" }, P("Old Hrefna", "nord", "f", "monk", { en: "Keeper of the dead", pl: "Strażniczka zmarłych" }),
        { en: "Cold stone, old names, and a keeper who speaks softly.", pl: "Zimny kamień, stare imiona i strażniczka, która mówi cicho." },
        { en: "A single lamp burns among the sleeping dead.", pl: "Jedna lampa płonie wśród śpiących zmarłych." }, [55, 35]],
      ["noble", { en: "Palace steps", pl: "Schody pałacu" }, P("Thane Ivar Coldhand", "nord", "m", "noble", { en: "Thane of the hold", pl: "Tan twierdzy" }),
        { en: "Banners and guards before the old palace of kings.", pl: "Chorągwie i straże przed starym pałacem królów." },
        { en: "The palace windows glow. Someone is arguing loudly inside.", pl: "Okna pałacu świecą. Ktoś głośno się w środku kłóci." }, [45, 20]],
    ],
    Riften: [
      ["market", { en: "Canal market", pl: "Targ nad kanałem" }, P("Brynja Honeycomb", "nord", "f", "merchant", { en: "Honey seller", pl: "Sprzedawczyni miodu" }),
        { en: "Honey, fish and stolen-looking jewellery on the canal bridge.", pl: "Miód, ryby i podejrzanie wyglądająca biżuteria na moście nad kanałem." },
        { en: "Empty stalls and someone watching from a doorway.", pl: "Puste stragany i ktoś obserwujący z bramy." }, [45, 50]],
      ["docks", { en: "Lake docks", pl: "Doki nad jeziorem" }, P("Fenric Wetboot", "breton", "m", "fisher", { en: "Fisherman", pl: "Rybak" }),
        { en: "Little boats on a big lake, and mist that never quite lifts.", pl: "Małe łódki na wielkim jeziorze i mgła, która nigdy całkiem nie opada." },
        { en: "Lanterns on the boardwalk, and fish jumping in the dark.", pl: "Latarnie na pomoście i ryby skaczące w ciemności." }, [30, 70]],
      ["alley", { en: "The rat-run", pl: "Szczurze przejście" }, P("Mouse", "bosmer", "f", "thief", { en: "Finds things", pl: "Znajduje rzeczy" }),
        { en: "Walkways under the town, by the water. Damp and deserted by day.", pl: "Kładki pod miastem, przy wodzie. Za dnia wilgotne i puste." },
        { en: "Whispers, candles and a door that opens if you knock right.", pl: "Szepty, świece i drzwi, które się otwierają, jeśli dobrze zapukasz." }, [20, 55]],
      ["temple", { en: "Hearth temple", pl: "Świątynia Ogniska" }, P("Mother Sanna", "nord", "f", "monk", { en: "Priestess of the hearth", pl: "Kapłanka ogniska" }),
        { en: "Warm, quiet, and full of lovers asking for blessings.", pl: "Ciepło, cicho i pełno zakochanych proszących o błogosławieństwo." },
        { en: "The hearth-fire burns all night, and so do the candles.", pl: "Ogień w palenisku płonie całą noc, świece też." }, [65, 40]],
      ["noble", { en: "Honey manors", pl: "Miodowe dwory" }, P("Ottar Black-Brier", "nord", "m", "noble", { en: "A rich man's nephew", pl: "Bratanek bogacza" }),
        { en: "Big houses, bigger fences, and dogs.", pl: "Duże domy, większe płoty i psy." },
        { en: "Every window lit and a guard at every gate.", pl: "Każde okno oświetlone i strażnik przy każdej bramie." }, [80, 40]],
    ],
    Markarth: [
      ["market", { en: "Stone bazaar", pl: "Kamienny bazar" }, P("Idra Silverbell", "breton", "f", "merchant", { en: "Jewel trader", pl: "Handlarka klejnotami" }),
        { en: "Stalls carved into the rock, silver everywhere, and water running through it all.", pl: "Stragany wykute w skale, wszędzie srebro i woda płynąca przez to wszystko." },
        { en: "The stone keeps the day's heat. Stalls shut, water still running.", pl: "Kamień trzyma ciepło dnia. Stragany zamknięte, woda wciąż płynie." }, [45, 55]],
      ["mine", { en: "Silver pits", pl: "Srebrne szyby" }, P("Kel Rockhand", "orc", "m", "miner", { en: "Pit foreman", pl: "Brygadzista szybu" }),
        { en: "Hammers, carts and tired miners coming up for air.", pl: "Młoty, wózki i zmęczeni górnicy wychodzący zaczerpnąć powietrza." },
        { en: "The pit is shut. A guard and a lamp at the gate.", pl: "Szyb zamknięty. Strażnik i lampa przy bramie." }, [30, 70]],
      ["temple", { en: "Cliff temple", pl: "Świątynia w skale" }, P("Priestess Aldra", "breton", "f", "monk", { en: "Priestess", pl: "Kapłanka" }),
        { en: "A temple cut deep into the cliff, cool and echoing.", pl: "Świątynia wykuta głęboko w skale, chłodna i pełna echa." },
        { en: "Braziers on the steps light the whole cliff face.", pl: "Kosze z żarem na schodach oświetlają całe urwisko." }, [55, 30]],
      ["noble", { en: "Upper terraces", pl: "Górne tarasy" }, P("Lord Casrin Aubry", "breton", "m", "noble", { en: "Silver baron", pl: "Srebrny baron" }),
        { en: "Bridges, waterfalls and houses of people who own the mine.", pl: "Mosty, wodospady i domy ludzi, do których należy kopalnia." },
        { en: "Golden lamps in high windows, and guards on every bridge.", pl: "Złote lampy w wysokich oknach i straże na każdym moście." }, [60, 15]],
      ["alley", { en: "The warrens", pl: "Nory" }, P("Nim", "breton", "m", "thief", { en: "Warren boy", pl: "Chłopak z Nor" }),
        { en: "Low tunnels where the poor sleep. Quiet by day.", pl: "Niskie tunele, w których śpią biedni. Za dnia cicho." },
        { en: "Small fires and smaller voices. Someone always needs a favour.", pl: "Małe ogniska i jeszcze cichsze głosy. Ktoś zawsze potrzebuje przysługi." }, [15, 75]],
    ],
    Dawnstar: [
      ["docks", { en: "Harbour", pl: "Port" }, P("Asta Whalebone", "nord", "f", "sailor", { en: "Whaler", pl: "Wielorybniczka" }),
        { en: "Black sand, fishing boats and nets hung to dry.", pl: "Czarny piasek, łodzie rybackie i sieci rozwieszone do suszenia." },
        { en: "Lamps on the pier, and the sea very loud in the dark.", pl: "Lampy na molo i bardzo głośne morze w ciemności." }, [55, 65]],
      ["mine", { en: "Iron pits", pl: "Żelazne szyby" }, P("Torgen Dustbeard", "nord", "m", "miner", { en: "Mine boss", pl: "Szef kopalni" }),
        { en: "Two mines in the cliff and a wheel that never stops.", pl: "Dwie kopalnie w urwisku i koło, które nigdy nie staje." },
        { en: "Lights at the mine mouth. Nobody goes in after dark.", pl: "Światła przy wejściu do kopalni. Po zmroku nikt nie wchodzi." }, [65, 30]],
      ["market", { en: "Fish market", pl: "Targ rybny" }, P("Old Gisli", "nord", "m", "fisher", { en: "Fishmonger", pl: "Handlarz rybami" }),
        { en: "Herring, salt and very strong opinions.", pl: "Śledzie, sól i bardzo mocne zdania." },
        { en: "Barrels covered, gulls asleep. It still smells of fish.", pl: "Beczki przykryte, mewy śpią. Wciąż czuć ryby." }, [25, 50]],
      ["temple", { en: "Night-watch shrine", pl: "Kapliczka nocnej straży" }, P("Brother Ennick", "breton", "m", "monk", { en: "Keeps the night watch", pl: "Pełni nocną straż" }),
        { en: "A small shrine on the hill for those who sleep badly. That's everyone here.", pl: "Mała kapliczka na wzgórzu dla tych, co źle śpią. Czyli dla wszystkich tutaj." },
        { en: "A fire on the watchtower and a priest awake beside it.", pl: "Ogień na wieży strażniczej i czuwający przy nim kapłan." }, [90, 40]],
    ],
    Falkreath: [
      ["market", { en: "Village square", pl: "Plac" }, P("Maren Pinecone", "nord", "f", "merchant", { en: "Pedlar", pl: "Handlarka obnośna" }),
        { en: "A muddy square among the pines, a well and a gossip at every corner.", pl: "Błotnisty plac wśród sosen, studnia i plotkara na każdym rogu." },
        { en: "Rain on the square and a lantern over the well.", pl: "Deszcz na placu i latarnia nad studnią." }, [55, 55]],
      ["graveyard", { en: "The great graveyard", pl: "Wielki cmentarz" }, P("Gravekeeper Orm", "nord", "m", "farmer", { en: "Gravekeeper", pl: "Grabarz" }),
        { en: "More graves than living people, and moss on all of them.", pl: "Więcej grobów niż żywych ludzi, a na wszystkich mech." },
        { en: "Mist between the stones and a lantern on the gate.", pl: "Mgła między kamieniami i latarnia na bramie." }, [25, 70]],
      ["mill", { en: "Sawmill", pl: "Tartak" }, P("Hakon Splitlog", "nord", "m", "farmer", { en: "Sawyer", pl: "Tracz" }),
        { en: "The saw screams, the logs pile up, and everybody smells of pine.", pl: "Piła wyje, kłody się piętrzą, a wszyscy pachną sosną." },
        { en: "The saw is still. Owls in the woodpile.", pl: "Piła stoi. Sowy w stosie drewna." }, [65, 50]],
      ["noble", { en: "Jarl's longhouse", pl: "Długi dom jarla" }, P("Steward Arnlief", "nord", "f", "steward", { en: "Steward", pl: "Zarządczyni" }),
        { en: "A long hall with a young jarl and a lot of paperwork.", pl: "Długa sala z młodym jarlem i stertą papierów." },
        { en: "The hall's fire glows through the shutters.", pl: "Ogień w sali świeci przez okiennice." }, [78, 30]],
    ],
    Morthal: [
      ["market", { en: "The boardwalk", pl: "Pomost" }, P("Wenna Reedcutter", "breton", "f", "merchant", { en: "Trader", pl: "Kupcowa" }),
        { en: "Planks over the marsh, a few stalls and a lot of fog.", pl: "Deski nad mokradłem, kilka straganów i dużo mgły." },
        { en: "Lanterns on poles, fog between them. Watch your step.", pl: "Latarnie na słupach, mgła między nimi. Uważaj, gdzie stąpasz." }, [40, 60]],
      ["docks", { en: "Marsh landing", pl: "Przystań na mokradłach" }, P("Ulf Mudwader", "nord", "m", "fisher", { en: "Boatman", pl: "Przewoźnik" }),
        { en: "Flat boats, frogs and a man who knows every channel.", pl: "Płaskie łodzie, żaby i człowiek, który zna każdy kanał." },
        { en: "Will-o'-the-wisps out on the water. Don't follow them.", pl: "Błędne ogniki na wodzie. Nie idź za nimi." }, [80, 60]],
      ["mage", { en: "Seer's hut", pl: "Chata wieszczki" }, P("Old Sefa", "breton", "f", "wizard", { en: "Seer", pl: "Wieszczka" }),
        { en: "Smoke, bones on strings and a woman who knew you'd come.", pl: "Dym, kości na sznurkach i kobieta, która wiedziała, że przyjdziesz." },
        { en: "A green light under the door.", pl: "Zielone światło pod drzwiami." }, [25, 50]],
      ["noble", { en: "Jarl's hall", pl: "Sala jarla" }, P("Housecarl Svarta", "nord", "f", "warrior", { en: "Housecarl", pl: "Przyboczna" }),
        { en: "A hall on stilts, a worried jarl and a fire that never goes out.", pl: "Sala na palach, zmartwiona jarlina i ogień, który nigdy nie gaśnie." },
        { en: "Every window lit. The jarl doesn't sleep much.", pl: "Każde okno oświetlone. Jarlina mało śpi." }, [65, 40]],
    ],
    Winterhold: [
      ["mage", { en: "College bridge", pl: "Most Akademii" }, P("Master Ilvaine", "altmer", "f", "wizard", { en: "College master", pl: "Mistrzyni Akademii" }),
        { en: "A narrow bridge over the sea to the college. Wind, spray and magic.", pl: "Wąski most nad morzem do Akademii. Wiatr, bryzgi i magia." },
        { en: "The towers glow blue and gold. Somebody is reading late.", pl: "Wieże świecą na niebiesko i złoto. Ktoś czyta do późna." }, [60, 45]],
      ["alley", { en: "Fallen streets", pl: "Zapadłe ulice" }, P("Rolf the Scavenger", "nord", "m", "thief", { en: "Scavenger", pl: "Szperacz" }),
        { en: "What's left of the old city, half fallen into the sea.", pl: "To, co zostało ze starego miasta, w połowie w morzu." },
        { en: "Somebody's fire in a broken house, and the sea below.", pl: "Czyjeś ognisko w zrujnowanym domu i morze poniżej." }, [20, 55]],
      ["market", { en: "Last stall", pl: "Ostatni stragan" }, P("Dagny Frostfinger", "nord", "f", "merchant", { en: "Trader", pl: "Kupcowa" }),
        { en: "One stall, one trader, and whatever came in on the last cart.", pl: "Jeden stragan, jedna kupcowa i to, co przywiózł ostatni wóz." },
        { en: "The stall is boarded up for the night.", pl: "Stragan zabity deskami na noc." }, [35, 45]],
      ["noble", { en: "Jarl's longhouse", pl: "Długi dom jarla" }, P("Steward Gerdir", "nord", "m", "steward", { en: "Steward", pl: "Zarządca" }),
        { en: "A proud jarl in a small hall, remembering better days.", pl: "Dumny jarl w małej sali, wspominający lepsze dni." },
        { en: "Smoke from the roof and a lamp in the doorway.", pl: "Dym z dachu i lampa w drzwiach." }, [45, 35]],
    ],
    Riverwood: [
      ["mill", { en: "The mill", pl: "Młyn" }, P("Hilde Millstone", "nord", "f", "farmer", { en: "Miller", pl: "Młynarka" }),
        { en: "The big wheel turns, logs float down, and the river never stops talking.", pl: "Wielkie koło się kręci, kłody płyną, a rzeka nigdy nie milknie." },
        { en: "The wheel creaks in the dark. A lamp in the mill window.", pl: "Koło skrzypi w ciemności. Lampa w oknie młyna." }, [80, 55]],
      ["docks", { en: "Riverbank", pl: "Brzeg rzeki" }, P("Tavi Quickhook", "bosmer", "m", "fisher", { en: "Fisher", pl: "Rybak" }),
        { en: "Flat stones, cold water and fish if you're patient.", pl: "Płaskie kamienie, zimna woda i ryby, jeśli masz cierpliwość." },
        { en: "Fireflies over the water and an owl somewhere.", pl: "Świetliki nad wodą i gdzieś sowa." }, [60, 75]],
      ["smithy", { en: "Smithy yard", pl: "Podwórze kuźni" }, P("Gerd Ironpalm", "nord", "m", "smith", { en: "Smith", pl: "Kowal" }),
        { en: "The forge roars, the anvil rings, and sparks fly into the lane.", pl: "Kuźnia huczy, kowadło dzwoni, a iskry lecą na drogę." },
        { en: "The forge is banked. Red embers in the dark.", pl: "Kuźnia przysypana. Czerwony żar w ciemności." }, [15, 55]],
    ],
  };

  // ------------------------------------------------------------ the districts as one list
  const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const LIST = [], BY_ID = {}, BY_TOWN = {};
  for (const [town, rows] of Object.entries(TOWNS_D)) {
    BY_TOWN[town] = [];
    for (const [kind, name, npc, day, night, focus] of rows) {
      const id = `d_${slug(town)}_${kind}`, K = KINDS[kind];
      const d = { id, town, kind, name, npc, day, night, focus, icon: K.icon, hours: K.hours, links: K.links };
      LIST.push(d); BY_ID[id] = d; BY_TOWN[town].push(id);
    }
  }
  if (typeof AREAUI !== "undefined" && AREAUI.ICON) for (const d of LIST) AREAUI.ICON[d.id] = d.icon;   // the tile / signpost icon
  const isSection = (id) => typeof id === "string" && !!BY_ID[id];
  const get = (id) => BY_ID[id] || null;
  const of = (town) => (BY_TOWN[town] || []).map((id) => BY_ID[id]);

  // ------------------------------------------------------------ pacing: districts open as the hero grows (owner: "content should arrive gradually")
  /* A hero made with the guided start (FEATLOCK: S.flk set) first sees STARTER districts per town (the first two listed).
     One more opens per step, whichever comes first:
       - the hero's level: 4, 8 and 12 (LEVEL_STEPS)
       - that town's folk getting to know you: every district task you finish in the town opens the next one there.
     Old saves and Settings → Show all features ("Everything") see every district. Lighting is a look, always on.
     When a district opens in a town you've been to, one "New: …" card (rewards.js queue, never stacked) names it. */
  const STARTER = 2, LEVEL_STEPS = [4, 8, 12];
  const gated = (S) => !!(S && S.flk && typeof S.flk === "object") && !(typeof FEATLOCK !== "undefined" && safe(() => FEATLOCK.showAll(), false));
  function openCount(S, town) {
    const n = (BY_TOWN[town] || []).length;
    if (!gated(S)) return n;
    const lvl = Math.max(1, +(S.level || 1)), byLvl = LEVEL_STEPS.filter((x) => lvl >= x).length;
    const done = (BY_TOWN[town] || []).reduce((a, id) => a + ((S.tdist && S.tdist.n && S.tdist.n[id]) || 0), 0);
    return Math.min(n, STARTER + Math.max(byLvl, done));
  }
  /* is this district open for this hero? (no hero: everything, for the menus that only list) */
  const unlocked = (S, id) => { const d = BY_ID[id]; if (!d || !S) return !!d; return BY_TOWN[d.town].indexOf(id) < openCount(S, d.town); };
  /* note newly opened districts and queue one card for them (called from the Journal poll, cheap) */
  function pace(S) {
    if (!S || !gated(S)) return [];
    const m = st(S); m.seen = m.seen || null;
    const open = LIST.filter((d) => unlocked(S, d.id)).map((d) => d.id);
    if (!m.seen) { m.seen = open; return []; }   // the hero's first look: the starters need no card
    if (typeof FEATLOCK !== "undefined" && safe(() => FEATLOCK.inIntro(S), false)) return [];   // never during the escape
    const fresh = open.filter((id) => !m.seen.includes(id));
    if (!fresh.length) return [];
    m.seen = [...m.seen, ...fresh];
    const shown = fresh.filter((id) => (S.discovered || []).includes(BY_ID[id].town));
    const push = (c) => (typeof FEATLOCK !== "undefined" && FEATLOCK.card ? FEATLOCK.card(S, c) : REWARDS.push(c));   // [qa4] waits in the pacing queue
    if (shown.length && typeof REWARDS !== "undefined" && REWARDS.push) safe(() => push({ kind: "unlock", key: "td:new:" + shown.join("+"), kicker: tx("newK"),
      title: shown.length === 1 ? `${L(BY_ID[shown[0]].name)} · ${PN(BY_ID[shown[0]].town)}` : tx("newMany", { n: shown.length }),
      line: shown.length === 1 ? tx("newLine", { d: L(BY_ID[shown[0]].name), t: PN(BY_ID[shown[0]].town) }) : shown.map((id) => `${L(BY_ID[id].name)} (${PN(BY_ID[id].town)})`).join(", ") + ". " + tx("newWhere") }), null);   // [qa4] the card says where to look
    return fresh;
  }

  // ------------------------------------------------------------ hours
  /* is a place with these hours open at this hour? null = always */
  function openAt(hours, h) {
    if (!hours) return true;
    const [a, b] = hours, x = ((h % 24) + 24) % 24;
    return a < b ? x >= a && x < b : x >= a || x < b;
  }
  /* the game's own shop hours, read from engine.js (G.shopsOpen, by the hour; 06:00-20:00 today), inns and temples never close */
  let shopH = null;
  function shopHours() {
    if (shopH) return shopH;
    const t0 = safe(() => G.now(), 0), h0 = safe(() => G.clock(t0).hour, 0), per = 3600 / (safe(() => G.GAME_SPEED, 12) || 12);
    const open = []; for (let h = 0; h < 24; h++) open.push(safe(() => G.shopsOpen(t0 + (((h + 0.5 - h0) % 24) + 24) % 24 * per), h >= 6 && h < 20));
    const a = open.findIndex((o, h) => o && !open[(h + 23) % 24]), b = open.findIndex((o, h) => !o && open[(h + 23) % 24]);
    return (shopH = a >= 0 && b >= 0 ? [a, b] : [6, 20]);
  }
  const SHOP_HOURS = { general: "shop", blacksmith: "shop", wizard: "shop", fence: "shop", inn: null, cook: null, temple: null };
  const hoursOf = (id) => (isSection(id) ? BY_ID[id].hours : id in SHOP_HOURS ? (SHOP_HOURS[id] === "shop" ? shopHours() : SHOP_HOURS[id]) : undefined);
  /* a short line for a place: "Open till 19:00", "Closed till 07:00", "Open day and night" ("" when it keeps no hours) */
  function openText(id, h = hourNow()) {
    const hrs = hoursOf(id);
    if (hrs === undefined) return "";
    if (hrs === null) return id === "inn" || id === "cook" ? (h >= 20 || h < 6 ? tx("allNight") : "") : tx("always");
    return openAt(hrs, h) ? tx("openTill", { h: hh(hrs[1]) }) : tx("closedTill", { h: hh(hrs[0]) });
  }
  const isOpen = (id, h = hourNow()) => { const hrs = hoursOf(id); return hrs === undefined || openAt(hrs, h); };
  const hoursText = (id) => { const hrs = hoursOf(id); return hrs ? tx("hours", { a: hh(hrs[0]), b: hh(hrs[1]) }) : tx("hoursAlways"); };

  // ------------------------------------------------------------ hooks for the Area tab (ui.js) and the board (areaui.js)
  /* the town's district sections (in the order they show) */
  const sections = (l, S) => (BY_TOWN[l] || []).filter((id) => unlocked(S, id));   // only the ones this hero has opened
  /* shown names, already in the player's language */
  function names(l) { const o = {}; for (const d of of(l)) o[d.id] = L(d.name); return o; }
  /* the tile/signpost line: what's on right now */
  function status(S, l, id) {
    const d = BY_ID[id]; if (!d) return null;
    const h = hourNow(), open = openAt(d.hours, h), t = S && S.tdist && S.tdist.t && S.tdist.t[id];
    if (t && open) { const r = progress(S, d, t); if (r.ready) return { text: tx("handIn"), hot: true }; }
    if (!open) return { text: tx("closedTill", { h: hh(d.hours[0]) }), dim: true, closed: true };
    if (KINDS[d.kind].nightOwl && (h >= 18 || h < 6)) return { text: L({ en: "Busy tonight", pl: "Tłoczno dziś w nocy" }), hot: !evDone(S, id) };
    return { text: d.hours ? tx("openTill", { h: hh(d.hours[1]) }) : L(KINDS[d.kind].tag || { en: "Always open", pl: "Zawsze otwarte" }) };
  }

  // ------------------------------------------------------------ hero state
  function st(S) { const m = (S.tdist = S.tdist || {}); m.t = m.t || {}; m.n = m.n || {}; m.cd = m.cd || {}; m.ev = m.ev || {}; m.ru = m.ru || {}; return m; }
  const evDone = (S, id) => !!(S && S.tdist && S.tdist.ev && S.tdist.ev[id] === dayNow());

  // ------------------------------------------------------------ tasks
  const posOf = (n) => (typeof WORLD !== "undefined" ? WORLD.places[n] : null);
  const dist = (a, b) => (typeof G !== "undefined" && G.pxDist ? G.pxDist(a, b) : Math.hypot(a[0] - b[0], a[1] - b[1]) * 1000);
  const onMain = (n, p) => !!p && !(WORLD.hidden && WORLD.hidden.has && WORLD.hidden.has(n)) && (!WORLD.layerOf || WORLD.layerOf(p) === "skyrim") && !(WORLD.isSol && WORLD.isSol(p)) && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1;
  const KIND_OK = { dungeon: ["dungeon"], farm: ["farm"], shrine: ["shrine", "stone"], camp: ["camp", "dungeon"], fort: ["fort", "dungeon"], town: ["town", "city"] };
  /* a place of this kind near the town for a "go there" task (k-th nearest, so the next task points somewhere else) */
  function nearPlace(town, to, k = 0) {
    const p0 = posOf(town); if (!p0) return null;
    const kinds = KIND_OK[to] || [to];
    const c = Object.entries(WORLD.places).filter(([n, p]) => n !== town && kinds.includes(p[2]) && onMain(n, p)).map(([n, p]) => [n, dist(p0, p)]).filter(([, d]) => d > 8 && d < 700).sort((a, b) => a[1] - b[1]);
    if (!c.length) return null;
    const [n, d] = c[k % Math.min(c.length, 3)];
    return { n, d };
  }
  const pfx = (S, k) => (typeof PFX !== "undefined" && S ? safe(() => PFX.num(S, k), 0) : 0);
  const boost = (S) => 1 + pfx(S, "tdgold");   // Town Regular (Speechcraft): +25% pay
  /* the task this district's person offers next (or null) */
  function offer(S, id) {
    const d = BY_ID[id]; if (!d) return null;
    const m = S ? st(S) : { n: {}, cd: {} }, done = m.n[id] || 0;
    if (m.cd[id] && now() < m.cd[id]) return null;
    const T = KINDS[d.kind].tasks, k = done % T.length, spec = T[k];
    if (spec.type === "bring") {
      if (!hasItem(spec.item)) return null;
      const v = (D.ITEMS[spec.item].value || 5);
      return { id, k, type: "bring", item: spec.item, n: spec.n, gold: Math.round(Math.max(25, Math.min(150, Math.round(spec.n * v * 1.6 + 20))) * boost(S)), t: spec.t };
    }
    const tg = nearPlace(d.town, spec.to, done);
    if (!tg) return null;
    return { id, k, type: "visit", to: tg.n, gold: Math.round(Math.max(35, Math.min(130, Math.round(35 + tg.d / 6))) * boost(S)), t: spec.t };
  }
  const countOf = (S, item) => (S.inv || []).filter((r) => r.item === item && !r.stolen).reduce((a, r) => a + r.qty, 0);
  function progress(S, d, t) {
    if (t.type === "bring") { const have = countOf(S, t.item); return { have: Math.min(have, t.n), need: t.n, ready: have >= t.n }; }
    return { have: t.reached ? 1 : 0, need: 1, ready: !!t.reached };
  }
  const taskTitle = (t) => L(t.t);
  function objective(d, t, S) {
    if (t.type === "bring") return fill(L({ en: "Bring {n} {i} to {who} ({d}, {town}).", pl: "Przynieś {n}× {i}. Odbiorca: {who} ({d}, {town})." }), { n: t.n, i: itemName(t.item), who: NN(d), d: L(d.name), town: PN(d.town) });
    if (!t.reached) return fill(L({ en: "Go to {p}, have a look around, then come back to {who} in {town}.", pl: "Idź tam: {p}. Rozejrzyj się i wróć z wieściami. Czeka: {who} ({town})." }), { p: PN(t.to), who: NN(d), town: PN(d.town) });
    return fill(L({ en: "You've been to {p}. Tell {who} in {town} what you saw.", pl: "Byłeś tam: {p}. Wróć i opowiedz, co widziałeś. Czeka: {who} ({town})." }), { p: PN(t.to), who: NN(d), town: PN(d.town) });
  }
  const MAX_TASKS = Infinity;   // [journal] no cap: take a task from every district person you like (owner: jobs unlimited)
  const maxTasks = () => MAX_TASKS;
  /* Town Regular (Speechcraft): district folk know your face, so the next task from the same person is ready at once (no half-day wait) */
  const nextWait = (S) => (pfx(S, "tdsoon") > 0 ? 0 : DAY / 2);
  function take(S, id) {
    const d = BY_ID[id]; if (!d) return { err: "?" };
    if (!S.location || S.location !== d.town || S.trip) return { err: tx("notHere") };
    if (!unlocked(S, id)) return { err: tx("noTask") };
    if (safe(() => TOWNS.wanted(S), false)) return { err: tx("wanted") };
    if (!openAt(d.hours, hourNow())) return { err: tx("away", { n: NN(d), h: hh(d.hours[0]) }) };
    const m = st(S);
    if (m.t[id]) return { err: tx("taken") };
    const o = offer(S, id); if (!o) return { err: tx("noTask") };
    m.t[id] = { type: o.type, item: o.item, n: o.n, to: o.to, gold: o.gold, k: o.k, at: now(), reached: false };   // Town Regular: +25%
    return { ok: true, msg: tx("tookTask", { t: L(o.t) }) };
  }
  function handIn(S, id) {
    const d = BY_ID[id], m = st(S), t = m.t[id];
    if (!d || !t) return { err: "?" };
    if (!S.location || S.location !== d.town || S.trip) return { err: tx("notHere") };
    if (!openAt(d.hours, hourNow())) return { err: tx("away", { n: NN(d), h: hh(d.hours[0]) }) };
    const r = progress(S, d, t);
    if (!r.ready) return { err: t.type === "bring" ? tx("noItems", { h: r.have, n: t.n, i: itemName(t.item) }) : tx("notYet", { p: PN(t.to) }) };
    if (t.type === "bring") {
      let left = t.n;
      for (const row of [...S.inv]) if (row.item === t.item && !row.stolen && left > 0) { const k = Math.min(left, row.qty); G.take(S, row.id, k); left -= k; }
    }
    S.gold += t.gold;
    delete m.t[id]; m.n[id] = (m.n[id] || 0) + 1; m.cd[id] = now() + nextWait(S);   // the next one after half a day (at once with Town Regular)
    (S.taskLog = S.taskLog || []).unshift({ key: "td:" + id, title: L(KINDS[d.kind].tasks[t.k % KINDS[d.kind].tasks.length].t), giver: NN(d), at: now(), how: "done" });
    if (S.taskLog.length > 40) S.taskLog.length = 40;
    safe(() => G.note(S, ` ${tx("thanks", { n: NN(d), g: t.gold })}`), null);
    return { ok: true, msg: tx("thanks", { n: NN(d), g: t.gold }) };
  }
  function abandon(S, id) { const m = st(S); if (!m.t[id]) return null; delete m.t[id]; return L({ en: "Task dropped.", pl: "Porzucono zadanie." }); }
  /* walking into the place you were sent to counts (checked whenever the Journal or the tick asks) */
  function sync(S) {
    if (!S || !S.tdist || !S.tdist.t) return;
    for (const t of Object.values(S.tdist.t)) if (t.type === "visit" && !t.reached && S.location === t.to && !S.trip) t.reached = true;
  }
  /* Journal: one entry per task taken from a district's person */
  function journal(S) {
    safe(() => pace(S), null);
    if (!S || !S.tdist || !S.tdist.t) return [];
    sync(S);
    return Object.entries(S.tdist.t).filter(([id]) => BY_ID[id]).map(([id, t]) => {
      const d = BY_ID[id], r = progress(S, d, t), atGiver = S.location === d.town && !S.trip;
      const spec = KINDS[d.kind].tasks[t.k % KINDS[d.kind].tasks.length];
      return {
        key: "td:" + id, title: L(spec.t), giver: tx("giverAt", { n: NN(d), d: L(d.name) }), giverPic: (sz) => portrait(d, sz), from: d.town,
        objective: objective(d, t, S), text: L(d.day), cat: tx("dtask"),
        prog: t.type === "bring" ? { have: r.have, need: r.need } : null, ready: !!r.ready, giverAt: d.town,
        reward: tx("reward", { g: t.gold }), place: t.type === "visit" && !t.reached ? t.to : d.town, tab: "active",
        abandon: (s) => abandon(s, id),
        act: atGiver && r.ready ? { label: tx("handIn"), run: (s) => { const x = handIn(s, id); return x.err || x.msg; } } : null,
      };
    });
  }
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("districts", journal);

  // ------------------------------------------------------------ rumours and events
  /* a place near the town you haven't found yet (for a rumour that marks it on your map) */
  function lead(S, d) {
    if (!S || !S.discovered) return null;
    const p0 = posOf(d.town); if (!p0) return null;
    const c = Object.entries(WORLD.places).filter(([n, p]) => !S.discovered.includes(n) && ["dungeon", "camp", "shrine", "stone", "landmark", "lair"].includes(p[2]) && onMain(n, p)).map(([n, p]) => [n, dist(p0, p)]).filter(([, x]) => x < 420).sort((a, b) => a[1] - b[1]);
    return c.length ? c[0][0] : null;
  }
  function rumour(S, d, h = hourNow()) {
    const R = KINDS[d.kind].rumour, night = h >= 20 || h < 6;
    const used = S && S.tdist && S.tdist.ru && S.tdist.ru[d.id] === dayNow();
    const ld = !used ? lead(S, d) : null;
    return { text: L(R[night ? 1 : 0]), lead: ld };
  }
  function markLead(S, id) {
    const d = BY_ID[id]; if (!d) return { err: "?" };
    const m = st(S); if (m.ru[id] === dayNow()) return { err: tx("doneToday") };
    const n = lead(S, d); if (!n) return { err: tx("doneToday") };
    S.discovered.push(n); m.ru[id] = dayNow();
    return { ok: true, msg: tx("marked", { p: PN(n) }), place: n };
  }
  function eventOf(d, h = hourNow()) { const E = KINDS[d.kind].ev; return h >= 20 || h < 6 ? E.night : E.day; }
  function doEvent(S, id, rnd = Math.random) {
    const d = BY_ID[id]; if (!d) return { err: "?" };
    if (!S.location || S.location !== d.town || S.trip) return { err: tx("notHere") };
    if (!openAt(d.hours, hourNow())) return { err: tx("closedTill", { h: hh(d.hours[0]) }) };
    const m = st(S); if (m.ev[id] === dayNow()) return { err: tx("doneToday") };
    const e = eventOf(d); if (e.none) return { err: tx("doneToday") };
    if (e.dice) {
      if (S.gold < e.dice) return { err: tx("broke", { g: e.dice }) };
      m.ev[id] = dayNow();
      const win = rnd() < 0.5;
      S.gold += win ? e.dice * 2 : -e.dice;
      return { ok: true, msg: win ? tx("won", { g: e.dice * 2 }) : tx("lost", { g: e.dice }) };
    }
    m.ev[id] = dayNow();
    const got = [];
    for (const [it, n] of e.give || []) if (hasItem(it)) { G.give(S, it, n); got.push(`${itemName(it)}${n > 1 ? " ×" + n : ""}`); }
    if (e.gold) { S.gold += e.gold; got.push(tx("gotGold", { g: e.gold })); }
    return { ok: true, msg: `${L(e.x)}${got.length ? " (" + got.join(", ") + ")" : ""}` };
  }

  // ------------------------------------------------------------ the district screen (Area → a district)
  const portrait = (d, size) => safe(() => (typeof NPCART !== "undefined" ? NPCART.portrait({ ...d.npc, title: L(d.npc.title), hold: safe(() => G.holdAt(WORLD.places[d.town]), ""), town: d.town }, size) : ""), "");
  /* the town's own painting, framed on this part of town (real art, never a stand-in) */
  function picture(d) {
    const pics = safe(() => (typeof LOCSCREEN !== "undefined" ? LOCSCREEN.backdrop(d.town) : ["bs-town"]), ["bs-town"]);
    const key = (pics.find((p) => /^place-/.test(p)) || pics[0] || "bs-town");
    return { key, url: /^data:|\//.test(key) ? key : key + ".webp" };   // the same file the town's scene shows
  }
  function townHTML(S, id, ctx = {}, esc = esc0) {
    const d = BY_ID[id]; if (!d) return { note: "", body: "" };
    const h = hourNow(), open = openAt(d.hours, h), night = h >= 20 || h < 6, m = S ? st(S) : { t: {} }, wanted = !!ctx.wanted;
    const sec = ctx.sections || [], names = ctx.names || {};
    const pic = picture(d), ph = typeof DAYLIGHT !== "undefined" ? DAYLIGHT.phaseAt(h, ctx.wx) : (night ? "night" : "day");
    const head = `<div class="td-pic tod-${esc(ph)}" style="background-image:url('${esc(pic.url)}');background-position:${d.focus[0]}% ${d.focus[1]}%" role="img" aria-label="${esc(L(d.name))}"><i class="td-glow" aria-hidden="true"></i>
      <div class="td-cap"><b>${esc(L(d.name))}</b><small>${esc(open ? (d.hours ? tx("openTill", { h: hh(d.hours[1]) }) : tx("always")) : tx("closedTill", { h: hh(d.hours[0]) }))} · ${esc(hoursText(id))}</small></div></div>
      <p class="td-line">${esc(L(night ? d.night : d.day))}</p>`;
    // the town's places that stand in this part of town
    const links = d.links.filter((s) => sec.includes(s));
    const linkRow = links.length ? `<div class="td-h">${esc(tx("here"))}</div><div class="td-links">${links.map((s) => { const ot = openText(s, h), shut = !isOpen(s, h);
      return `<button class="td-link${shut ? " dim" : ""}" data-act="shop" data-id="${esc(s)}"><span class="td-li" aria-hidden="true">${(typeof AREAUI !== "undefined" && AREAUI.ICON[s]) || "•"}</span><span class="td-lt"><b>${esc(typeof AREAUI !== "undefined" ? AREAUI.label(s, names) : names[s] || s)}</b>${ot ? `<small>${esc(ot)}</small>` : ""}</span></button>`; }).join("")}</div>` : "";
    // the person and their task
    let who;
    const t = m.t[id];
    if (!open) who = `<div class="td-who td-away">${portrait(d, 56)}<div class="t"><b>${esc(NN(d))}</b><small>${esc(L(d.npc.title))}</small><span>${esc(tx("away", { n: NN(d), h: hh(d.hours[0]) }))}</span></div></div>`;
    else {
      let row;
      if (t) {
        const r = progress(S, d, t);
        row = `<div class="td-task"><b>${esc(taskTitle(KINDS[d.kind].tasks[t.k % KINDS[d.kind].tasks.length]))}</b><span>${esc(objective(d, t, S))}</span>
          <small>${esc(t.type === "bring" ? tx("have", { h: r.have, n: t.n }) : t.reached ? tx("reached") : tx("goThere", { p: PN(t.to) }))} · ${esc(tx("reward", { g: t.gold }))}</small>
          <button class="btn sm${r.ready ? " pri" : ""}" data-act="tdist" data-op="handin" data-id="${esc(id)}" ${r.ready && !wanted ? "" : "disabled"}>${esc(tx("handIn"))}</button></div>`;
      } else {
        const o = S ? offer(S, id) : null;
        row = o ? `<div class="td-task"><b>${esc(L(o.t))}</b><span>${esc(objective(d, { ...o, reached: false }, S))}</span><small>${esc(tx("reward", { g: o.gold }))}</small>
          <button class="btn sm pri" data-act="tdist" data-op="take" data-id="${esc(id)}" ${wanted ? "disabled" : ""}>${esc(tx("take"))}</button></div>`
          : `<div class="td-task"><span>${esc(tx("noTask"))}</span></div>`;
      }
      who = `<div class="td-who">${portrait(d, 56)}<div class="t"><b>${esc(NN(d))}</b><small>${esc(L(d.npc.title))}</small></div></div>${wanted ? `<p class="sub danger-high">${esc(tx("wanted"))}</p>` : row}`;
    }
    // what folk say
    const ru = rumour(S, d, h);
    const ruRow = `<div class="td-h">${esc(tx("rumour"))}</div><div class="td-ru"><q>${esc(ru.text)}</q>${ru.lead ? `<p>${esc(tx("lead", { p: PN(ru.lead) }))}</p><button class="btn sm" data-act="tdist" data-op="lead" data-id="${esc(id)}">${esc(tx("mark"))}</button>` : ""}</div>`;
    // today's (or tonight's) small event
    const e = eventOf(d, h), done = evDone(S, id);
    const evRow = e.none || !open ? "" : `<div class="td-h">${esc(tx(night ? "tonight" : "event"))}</div><div class="td-ev${done ? " done" : ""}"><b>${esc(L(e.t))}</b><span>${esc(done ? tx("doneToday") : L(e.x))}</span>${done ? "" : `<button class="btn sm" data-act="tdist" data-op="event" data-id="${esc(id)}" ${wanted ? "disabled" : ""}>${esc(L(e.t))}</button>`}</div>`;
    return { note: tx("note"), body: `<div class="td-card" data-district="${esc(id)}" data-kind="${esc(d.kind)}">${head}${who}${linkRow}${evRow}${ruRow}</div>` };
  }
  /* clicks on data-act="tdist" (ui.js) */
  function onClick(b, S, h = {}) {
    const op = b.dataset.op, id = b.dataset.id;
    const r = op === "take" ? take(S, id) : op === "handin" ? handIn(S, id) : op === "event" ? doEvent(S, id) : op === "lead" ? markLead(S, id) : { err: "?" };
    if (h.toast) h.toast(r.err || r.msg);
    if (!r.err) { if (h.persist) h.persist(true); if (typeof SOUND !== "undefined" && SOUND.fx) safe(() => SOUND.fx(op === "handin" ? "gold" : "click"), null); }
    if (h.renderPanel) h.renderPanel(true);
    return r;
  }

  // ------------------------------------------------------------ sound: the town by the hour
  /* how busy a town sounds: crowd 0..1 (by hour and district), tavern 0..1 heard from the street */
  function crowdAt(h, kind) {
    const K = kind ? KINDS[kind] : null;
    const day = h >= 8 && h < 18 ? 1 : h >= 6 && h < 8 ? 0.6 : h >= 18 && h < 21 ? 0.7 : 0.2;
    if (!K) return Math.round(day * 100) / 100;
    const nightLv = h >= 20 || h < 6;
    return Math.round((nightLv ? K.night : K.crowd * day) * 100) / 100;
  }
  const tavernAt = (h) => (h >= 18 || h < 1 ? 0.5 : h >= 1 && h < 6 ? 0.2 : h >= 11 && h < 14 ? 0.2 : 0.08);
  const openDistrict = () => safe(() => { const c = document.querySelector("#side .td-card"); return c && c.offsetParent !== null ? c.dataset.kind : null; }, null);
  if (typeof SOUND !== "undefined" && SOUND.ambience) {
    const amb0 = SOUND.ambience.bind(SOUND);
    SOUND.ambience = (w) => {
      if (!w || w.scene !== "town") return amb0(w);
      const h = Math.floor(hourNow()), kind = openDistrict(), K = kind ? KINDS[kind] : null;
      const extra = { crowd: crowdAt(h, kind), tavern: kind && kind !== "alley" && kind !== "guild" ? 0 : tavernAt(h) * (kind ? 1.3 : 1), district: kind || "" };
      if (K && (K.sea || K.water)) Object.assign(extra, { water: true, sea: !!K.sea });
      return amb0({ ...w, ...extra });
    };
  }

  return { KINDS, TOWNS_D, LIST, STARTER, LEVEL_STEPS, openCount, unlocked, pace, BY_TOWN, isSection, get, of, sections, names, status, openAt, openText, isOpen, hoursText, SHOP_HOURS, shopHours, offer, take, handIn, abandon, sync, journal,
    nearPlace, lead, rumour, markLead, eventOf, doEvent, townHTML, onClick, crowdAt, tavernAt, picture, TX, tx, MAX_TASKS, maxTasks };
})();
if (typeof module !== "undefined") module.exports = TDIST;
