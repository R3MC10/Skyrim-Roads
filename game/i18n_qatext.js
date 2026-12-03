/* i18n_qatext.js: Polish for lines a player still saw in English on the released build (QA text pass, 3 Dec 2026):
   the perk tree zoom buttons, the paper doll's slot sheet, world event progress, hunting grounds, "from <town>" under a
   follower, enchanted gear with the newer enchantments, ticks after item names and a few more.
   Loaded after i18n_plfinal.js, so its exact lines win (I18N.add). Checked by tests/test_qatext.js. */
(() => {
  if (typeof I18N === "undefined") return;
  const W = {
    // perk tree (skyui.js): the zoom buttons' labels, read out and shown on long-press
    "Zoom the stars": "Przybliżanie gwiazd", "Zoom out": "Oddal", "Zoom in": "Przybliż", "Show the whole tree": "Pokaż całe drzewko",
    // paper doll slot sheet (dollart.js)
    "Tap one to put it on.": "Stuknij, żeby założyć.", "Nothing in this slot.": "Nic tu nie masz.", "Nothing here.": "Nic tu nie ma.",
    "Take it off": "Zdejmij", "(second hand)": "(druga ręka)", "(first hand)": "(pierwsza ręka)", "No enchantment yet": "Jeszcze bez zaklęcia",
    "You have nothing for this slot. Blacksmiths and the forge can help.": "Nie masz nic na to miejsce. Pomogą kowale i kuźnia.",
    "You can wear one amulet and two rings. Their magic is what counts: enchant plain ones at an arcane enchanter.":
      "Możesz nosić jeden amulet i dwa pierścienie. Liczy się ich magia: zwykłe zaklnij przy magicznym zaklinaczu.",
    // the town page (fishhunt.js puts the hunting grounds into the Area tab)
    "Hunting grounds": "Tereny łowieckie", " Hunting grounds": " Tereny łowieckie",
    // the Area tab out in the wilds (standing still, maybe at your own cabin): it said "You're out on the road."
    "You're out in the wilds.": "Jesteś w dziczy.",
  };
  const P = [
    ["Wearing {item} ({n} armor).", "Masz na sobie: {item} ({n} pancerza)."],
    ["Wearing {item} ({n} damage).", "W ręku: {item} ({n} obrażeń)."],
    ["Wearing {item}.", "Masz na sobie: {item}."],
    ["Your {item} needs both hands: it comes off if you put on a shield.", "{item} wymaga obu rąk: zdejmiesz to, jeśli założysz tarczę."],
    ["{item} ✓", "{item} ✓"],
    // world events (worldevents.js): the dragon flight's progress line
    ["{n}/{m} dragons down", "Strącone smoki: {n}/{m}"],
    ["{n}/{m} dragons down · {k} hunting", "Strącone smoki: {n}/{m} · polujących: {k}"],
    ["{what} · in {n} days", "{what} · za {n} {n:pl:dzień|dni|dni}"], ["{what} · in {n} day", "{what} · za {n} dzień"],
    // a follower's card (tooltip.js): "Follower · from Whiterun"
    ["from {place}", "z {place}"],
    // a jarl's or townsperson's greeting to their Thane (npcart.js): only "My Thane." was translated
    ["My Thane. It's good to see you in {place}.", "Mój tanie. Dobrze cię widzieć w {place}."], ["It's good to see you in {place}.", "Dobrze cię widzieć w {place}."],
    ["My Thane. It’s good to see you in {place}.", "Mój tanie. Dobrze cię widzieć w {place}."], ["It’s good to see you in {place}.", "Dobrze cię widzieć w {place}."],
    ["Follower · from {place}", "Towarzysz · z {place}"],
  ];
  /* enchanted gear (enchants2.js): "<item> of <suffix>" with the newer enchantments → "<przedmiot> <dopełniacz>" */
  const OF = {
    Storms: "burz", Bloodthirst: "żądzy krwi", Numbing: "odrętwienia", Wildfire: "pożogi", "the Wyrm": "pogromcy smoków", Banishing: "wygnania",
    Thunder: "gromu", Reaping: "żniwa", Sundering: "skruszenia", Silence: "ciszy", Echoes: "echa", Venom: "jadu",
    Thorns: "cierni", "the Last Ward": "ostatniej osłony", Fortune: "fortuny", "the Mana Shield": "magicznej tarczy", Swiftness: "chyżości",
    Dragonward: "smoczej osłony", "the Gravewarden": "strażnika grobów", "the Executioner": "kata", "the Huntsman": "łowcy", "the Ambush": "zasadzki",
  };
  // ---- round 3 (3 Dec 2026): foes of the new campaign that still introduced themselves in English, boss titles,
  //      endgame hunt notes and the short lines enchanted gear says in the fight log
  Object.assign(W, {
    "Keeper of the First Gate": "Strażnik Pierwszej Wyrwy", "Seasonal villain": "Złoczyńca sezonu", "Ash-wyrmlings": "Popielne smoczęta",
    "The realms are still sealed. Finish the story first.": "Królestwa wciąż są zapieczętowane. Najpierw dokończ opowieść.",
    "No dragon is awake right now.": "Żaden smok teraz nie czuwa.", "Get to its lair first.": "Najpierw dotrzyj do jego legowiska.",
    "It's done: there's nothing more to hunt.": "Koniec: nie ma już na co polować.", "It's out of reach for now. Try again soon.": "Na razie jest poza zasięgiem. Spróbuj niedługo.",
    "The dragon is gone from its perch.": "Smoka nie ma już na jego grani.",
    "{0} shows what is under every mask: nothing": "{0} pokazuje, co jest pod każdą maską: nic",
    "A figure of folded blank pages turns towards you. Where it looks, words fall off the walls.": "Postać z poskładanych pustych kartek odwraca się do ciebie. Gdzie spojrzy, ze ścian spadają słowa.",
    "A cloak of sewn faces turns. One of them is yours, smiling.": "Płaszcz ze zszytych twarzy się odwraca. Jedna z nich jest twoja i się uśmiecha.",
    "A conductor of grey ash raises its baton. Every sound in the hall stops, including your heartbeat, for a moment.": "Dyrygent z szarego popiołu unosi batutę. Na chwilę milknie każdy dźwięk w sali, nawet bicie twojego serca.",
    "A draugr in a founder's mail turns to you. Its jaw is nailed shut. It still tries to say something.": "Draugr w kolczudze założyciela odwraca się do ciebie. Szczękę ma przybitą gwoździem. Wciąż próbuje coś powiedzieć.",
    "Ink climbs off the walls and stands up. Where its face should be, a sentence crosses itself out.": "Atrament schodzi ze ścian i wstaje. Tam, gdzie powinna być twarz, jakieś zdanie samo się skreśla.",
    "A centurion plated in warm gold steps out of the dark. Coins slide off it like sweat, and every one of them wants you.": "Z ciemności wychodzi centurion w zbroi z ciepłego złota. Monety spływają z niego jak pot i każda z nich cię pragnie.",
    "A choirmaster lifts his baton. Behind him, a choir of the dead opens mouths that have been sewn shut.": "Kantor unosi batutę. Za nim chór umarłych otwiera zaszyte usta.",
    "It wears a League captain's face on the left and an Accord marshal's on the right. Both smile.": "Z lewej ma twarz kapitana Ligi, z prawej marszałka Przymierza. Obie się uśmiechają.",
    "Something built from a hundred stolen gates grinds towards you, its hinges chewing.": "Coś zbudowanego ze stu skradzionych wyrw sunie ku tobie ze zgrzytem, a jego zawiasy przeżuwają powietrze.",
    "A Warden in rusted plate turns from the door he's been pounding for twenty years. Half of him is grey, and that half is smiling.": "Strażnik w zardzewiałej zbroi odwraca się od drzwi, w które wali od dwudziestu lat. Połowa jego ciała jest szara i ta połowa się uśmiecha.",
    "Something in the dark tries on a shape, doesn't like it, and tries another. It likes yours.": "Coś w ciemności przymierza jakiś kształt, nie podoba mu się, więc próbuje innego. Twój mu się podoba.",
    "Someone you know steps out of the crowd, smiling a beat too late.": "Ktoś, kogo znasz, wychodzi z tłumu i uśmiecha się o chwilę za późno.",
    "A knight in a porcelain mask bows, and the mask's smile changes.": "Rycerz w porcelanowej masce się kłania, a uśmiech maski się zmienia.",
    "A palace front forty metres tall walks out of the fog. Its doors open.": "Z mgły wychodzi fasada pałacu wysoka na czterdzieści metrów. Jej drzwi się otwierają.",
    "A hound with too many teeth gnaws on the snow itself, then on you.": "Ogar z za dużą liczbą zębów gryzie sam śnieg, a potem ciebie.",
    "It eats, and eats, and is still hungry. It turns to you.": "Je i je, a wciąż jest głodny. Odwraca się do ciebie.",
    "A cloud of fat winter flies hums out of a cracked grain store.": "Z pękniętego spichlerza wylatuje z brzęczeniem chmara tłustych zimowych much.",
    "A banquet table the size of a longhouse crawls toward you on a hundred legs.": "Stół biesiadny wielkości długiego domu pełznie ku tobie na stu nogach.",
    "A clerk without eyes opens a ledger and finds your name.": "Urzędnik bez oczu otwiera księgę i znajduje twoje imię.",
    "A knight in chains of broken promises. Every link is someone's word.": "Rycerz w łańcuchach z niedotrzymanych obietnic. Każde ogniwo to czyjeś słowo.",
    "It always goes for whoever is bleeding most.": "Zawsze rzuca się na tego, kto najbardziej krwawi.",
    "A giant with a sack full of stolen villages counts you twice.": "Olbrzym z workiem pełnym skradzionych wiosek liczy cię dwa razy.",
    "A brute of cooling slag. Where it steps, the snow hisses.": "Osiłek ze stygnącego żużlu. Gdzie stąpnie, śnieg syczy.",
    "A walking furnace. Its belly door glows white.": "Chodzący piec. Drzwiczki w jego brzuchu żarzą się do białości.",
    "It doesn't move. Then it has moved.": "Nie rusza się. A potem już jest gdzie indziej.",
    "Its breath freezes mid-air and hangs there.": "Jego oddech zamarza w powietrzu i tak wisi.",
    "A grey shape steals the second you just lived and keeps it.": "Szary kształt kradnie sekundę, którą właśnie przeżyłeś, i ją zatrzymuje.",
    "A cliff of blue ice takes one step a minute. It is closer than it was.": "Urwisko z błękitnego lodu robi jeden krok na minutę. Jest bliżej niż przed chwilą.",
    "A figure with no face, no sound and no name.": "Postać bez twarzy, bez dźwięku i bez imienia.",
    "Its fingers leave white gaps in the air.": "Jego palce zostawiają w powietrzu białe dziury.",
    "A moving hole in the world. The names on your map flicker where it walks.": "Wędrująca dziura w świecie. Tam, gdzie idzie, nazwy na twojej mapie migoczą.",
    "Mother of the Laughing Hounds": "Matka Śmiejących się Ogarów", "Keeper of the Unwritten Shelf": "Strażnik Niezapisanej Półki", "Agent of the Burning Want": "Agent Płonącego Pragnienia",
    "Voice-Thief of the Hollow Smile": "Złodziej Głosów Pustego Uśmiechu", "Echo of the Quiet That Eats": "Echo Ciszy, Która Pożera", "The Sixth Founder": "Szósty Założyciel",
    "Corrector of the Unwritten": "Korektor Niezapisanego", "Weigher of Wants": "Ważący Pragnienia", "Tailor of the Many-Faced": "Krawiec Wielolicego", "Master of the Silent Choir": "Mistrz Milczącego Chóru",
    "Inkling": "Atramentnik", "Gate-spawn": "Pomiot wyrw", "What Should Stay Forgotten": "To, co powinno pozostać zapomniane",
    "Herd-Taker of the Thousand Debts": "Poborca Stad Tysiąca Długów", "Matron of the Briar Feast": "Matrona Cierniowej Uczty", "Clerk of the Moon-Debt": "Urzędnik Księżycowego Długu",
    "Count of the Unpaid Court": "Hrabia Niezapłaconego Dworu", "Moon-debtors": "Księżycowi dłużnicy", "The Engine That Owes": "Maszyna, Która Jest Winna", "Chancellor of Smiles": "Kanclerz Uśmiechów",
    "Keeper of the Unforgotten": "Strażnik Niezapomnianych", "Mother of the Laughing Pack": "Matka Śmiejącej się Sfory", "Debt-spheres": "Kule długu",
    "The Quiet in the Unspeaking": "Cisza w Niemówiącym", "Whelp of the Unmaking": "Szczenię Odczynienia",
    // what enchanted gear and artifacts say in the fight log when they kick in
    "you wear their face for a heartbeat": "przez jedno uderzenie serca nosisz ich twarz", "the audience roars": "publiczność ryczy", "the world holds its breath for you": "świat wstrzymuje dla ciebie oddech",
    "you unwrite its next move": "wymazujesz jego następny ruch", "the dream bites": "sen gryzie", "warmth holds": "ciepło trzyma", "a silent note": "cicha nuta", "it stands": "stoi", "the chord holds": "akord trwa",
    "a warm hand": "ciepła dłoń", "the bracer tightens": "karwasz się zaciska", "the seal glows": "pieczęć się żarzy", "a silent cut": "ciche cięcie", "the thread pulls tight": "nić się napina",
    "an old tune": "stara melodia", "the coal glows": "węgielek się żarzy", "the oar takes its fare": "wiosło pobiera opłatę", "the wick flares": "knot rozbłyska", "something smells like home": "coś pachnie domem",
    "the bell almost rings": "dzwon prawie dzwoni", "you hear a howl": "słyszysz wycie", "salt water steadies you": "słona woda dodaje ci pewności", "the string sings": "struna śpiewa", "the choir hums": "chór nuci",
    "thorns bite back": "ciernie odgryzają się", "warm light": "ciepłe światło", "they see two of you": "widzą cię podwójnie", "a sour note": "fałszywa nuta", "light floods the dark": "światło zalewa mrok",
    "the moment holds": "chwila trwa", "a wide swing": "szeroki zamach", "knock, knock": "puk, puk", "the dead hold you up": "umarli cię podtrzymują", "a friendly face, a sharp edge": "przyjazna twarz, ostre ostrze",
    "a far-off hymn": "daleki hymn", "warmth runs up your arm": "ciepło biegnie ci po ramieniu", "frost cracks": "szron pęka", "you read the gate": "czytasz wyrwę", "a Warden's due": "należność Strażnika",
    "the glow answers": "blask odpowiada", "the valley remembers you": "dolina cię pamięta", "a held breath": "wstrzymany oddech", "they can't find you in the ash": "nie mogą cię znaleźć w popiele",
    "a mask turns them around": "maska ich odwraca", "you take a bite of their strength": "odgryzasz kawałek ich siły", "a debt repaid": "dług spłacony", "kiln burst": "wybuch pieca",
    "time skips a beat": "czas gubi jedno uderzenie", "a page turns blank": "strona robi się pusta",
  });
  // ---- round 4 (3 Dec 2026): three perks of the new campaign had no Polish at all (name and description)
  Object.assign(W, { "Ember Warmth": "Ciepło Żaru", "Hunter's Oils": "Oleje łowcy", "Hired Hand": "Najemna ręka" });
  const PD4 = {
    "Your Ember powers heal and burn 15/30% more.": "Twoje moce Żaru leczą i parzą o 15/30% mocniej.",
    "The right oil on a named monster hunt bites 15/30% deeper (and Hush-Ward dulls Hollow blows more).":
      "Właściwy olej na łowach na znanego potwora wgryza się o 15/30% głębiej (a Ciszochron mocniej tłumi ciosy Pustki).",
    "Jobs from the work boards (bounty, courier, guard, caravan, monster hunter) pay 10/20% more.":
      "Roboty z tablic ogłoszeń (nagrody za głowy, poczta, straż, karawany, łowy na potwory) płacą o 10/20% więcej.",
  };
  if (typeof PERKDESC_PL !== "undefined") for (const [k, v] of Object.entries(PD4)) if (!PERKDESC_PL[k]) PERKDESC_PL[k] = v;
  Object.assign(W, PD4);
  for (const [en, pl] of Object.entries(OF)) P.push([`{item} of ${en}`, `{item} ${pl}`]);
  I18N.add(null, W, P);
  if (typeof globalThis !== "undefined") globalThis.I18N_QATEXT = { W, P, OF, PD4 };
})();
