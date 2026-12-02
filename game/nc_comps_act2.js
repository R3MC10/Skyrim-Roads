/* nc_comps_act2.js: the companions Act II introduces (CAMPAIGN2.md §7.1, roster 5, 9, 16, 17). [OURS] Hidden behind CAMPAIGN2.
   One at a time, real followers (followers2.js), knocked down never killed. Each has a meeting talk, banter, pair lines
   with the others for co-op, a personal saga with a signature move, saga gear and a keepsake trinket.
   Polish lines aimed at the hero avoid gendered past forms.
   - Nilsa Two-Coins (ex-Tallyman's clerk; freed at the Counting Table, Act II step 12) · saga "The Burned Ledger" (redemption)
   - Kaskar (troll raised by a hermit; spared at Hob's Fall Cave, Act II step 9) · saga "The Jar Tribe" (family)
   - Hessa the Unpaid (Argonian mercenary; rival first, won over in "The Bounty Twice Claimed") · saga "Collect" (revenge → redemption)
   - Brother Ottar (defrocked priest of Arkay; met in Riften, joins after Act II) · saga "Honey Cakes" (redemption) */
(() => {
  if (typeof COMPANIONS === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const NILSA = t("Nilsa Two-Coins", "Nilsa Dwa Grosze"), KASKAR = t("Kaskar", "Kaskar"), HESSA = t("Hessa the Unpaid", "Hessa Niezapłacona"), OTTAR = t("Brother Ottar", "Brat Ottar");

  // ---------------------------------------------------------------- meeting talks
  R("nc_nilsa_meet", { who: { name: NILSA, comp: "nc_nilsa" }, tags: ["meet"], start: "a", nodes: {
    a: { say: t("Sorry. Sorry. I apologise to doors now, it's a habit. You got me out of the Counting House. I counted: that's the first thing anyone's ever done for me for free.", "Przepraszam. Przepraszam. Teraz przepraszam drzwi, to taki nawyk. Wyciągnięto mnie z Domu Rachunków. Policzyłam: to pierwsza rzecz, jaką ktoś dla mnie zrobił za darmo."), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_nilsa" }], end: true },
      { text: t("What did you do in there?", "Co tam robiłaś?"), go: "what" }, end("Rest first.", "Najpierw odpocznij.") ] },
    what: { say: t("Wrote debts. Whole villages, in neat columns. I was very good at it. I'd like to be bad at something else now.", "Wpisywałam długi. Całe wioski, w równych kolumnach. Byłam w tym bardzo dobra. Teraz chciałabym być kiepska w czymś innym."), opts: [{ text: t("Come and be bad at adventuring.", "Chodź być kiepska w przygodach."), do: [{ recruit: "nc_nilsa" }], end: true }, end("Rest first.", "Najpierw odpocznij.")] },
  } });
  R("nc_kaskar_meet", { who: { name: KASKAR, comp: "nc_kaskar" }, tags: ["meet", "beast"], start: "a", nodes: {
    a: { say: t("Kaskar come? Kaskar carry. Kaskar not eat people. Cheese, yes.", "Kaskar iść? Kaskar nieść. Kaskar nie jeść ludzi. Ser, tak."), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_kaskar" }], end: true },
      { text: t("Why the cooking pot?", "Czemu garnek?"), go: "pot" }, end("Not now.", "Nie teraz.") ] },
    pot: { say: t("Hermit say: head important. Pot strong. Pot also soup.", "Pustelnik mówić: głowa ważna. Garnek mocny. Garnek też zupa."), opts: [{ text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_kaskar" }], end: true }, end("Not now.", "Nie teraz.")] },
  } });
  R("nc_hessa_meet", { who: { name: HESSA, comp: "nc_hessa" }, tags: ["meet", "greed"], start: "a", nodes: {
    a: { say: t("I work for pay. Nobody pays me. So I may as well work with someone who hits the right people.", "Pracuję za zapłatę. Nikt mi nie płaci. To równie dobrze mogę pracować z kimś, kto bije właściwych ludzi."), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_hessa" }], end: true },
      { text: t("I'll pay you.", "Zapłacę ci."), go: "pay" }, end("Not now.", "Nie teraz.") ] },
    pay: { say: t("Ha. Everyone says that. Put it on the list.", "Ha. Wszyscy tak mówią. Dopiszę do listy."), opts: [{ text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_hessa" }], end: true }] },
  } });
  R("nc_ottar_meet", { who: { name: OTTAR, comp: "nc_ottar" }, tags: ["meet", "pious"], start: "a", nodes: {
    a: { say: t("They've taken my robe, my temple and my key to the bakery. I still have my prayers and a very good bread knife. May I come?", "Zabrali mi habit, świątynię i klucz do piekarni. Wciąż mam modlitwy i bardzo dobry nóż do chleba. Mogę iść z tobą?"), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_ottar" }], end: true }, end("Not now.", "Nie teraz.") ] },
  } });

  // ---------------------------------------------------------------- saga talks
  R("nc_nilsa_s1", { who: { name: NILSA, comp: "nc_nilsa" }, party: true, tags: ["saga"], start: "a", nodes: {
    a: { say: t("I kept a copy. Of course I kept a copy. Ivarstead owes Morrowane forty-one years of good harvests. I wrote that. I want to burn it in front of them.", "Zatrzymałam kopię. Oczywiście, że zatrzymałam. Ivarstead jest winne Morrowane czterdzieści jeden lat dobrych zbiorów. Ja to wpisałam. Chcę to spalić na ich oczach."), opts: [
      end("Then we go to Ivarstead.", "To idziemy do Ivarstead.", { do: [{ saga: ["nc_nilsa", 1] }, { loyal: ["nc_nilsa", 5] }] }), end("Later.", "Później.") ] },
  } });
  R("nc_nilsa_s2", { who: { name: t("Klimmek", "Klimmek"), title: t("Ivarstead", "Ivarstead") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("A clerk wants to burn a page in front of the inn? For our harvests? ...Can I hold the match?", "Urzędniczka chce spalić kartkę przed karczmą? Za nasze zbiory? ...Mogę potrzymać zapałkę?"), opts: [{ text: t("Nilsa?", "Nilso?"), go: "b" }] },
    b: { say: t("The page goes up blue. Nilsa doesn't apologise to anyone for a whole hour. Then she apologises to the fire.", "Kartka płonie na niebiesko. Nilsa przez całą godzinę nikogo nie przeprasza. Potem przeprasza ogień."), opts: [end("Good fire.", "Dobry ogień.", { do: [{ saga: ["nc_nilsa", 2] }, { loyal: ["nc_nilsa", 10] }] })] },
  } });
  R("nc_kaskar_s1", { who: { name: KASKAR, comp: "nc_kaskar" }, party: true, tags: ["saga", "beast"], start: "a", nodes: {
    a: { say: t("Kaskar tribe still take jars. Not keep: trade. Quiet pay them. Kaskar go stop. You come? Kaskar bring cheese.", "Plemię Kaskara wciąż zabierać dzbany. Nie trzymać: handlować. Cisza im płacić. Kaskar iść zatrzymać. Ty iść? Kaskar wziąć ser."), opts: [
      end("I'll come. Bring the cheese.", "Pójdę. Weź ser.", { do: [{ saga: ["nc_kaskar", 1] }, { loyal: ["nc_kaskar", 5] }] }), end("Later.", "Później.") ] },
  } });
  R("nc_kaskar_s2", { who: { name: t("Grandmother Moss", "Babcia Mech"), title: t("troll elder, Red Road Pass", "starsza trolli, Przełęcz Czerwonej Drogi") }, party: true, tags: ["saga", "beast"], start: "a", nodes: {
    a: { say: t("A huge grey troll sniffs Kaskar's pot for a long time. Then she cuffs him, gently, and roars something the others repeat.", "Ogromna szara trollica długo wącha garnek Kaskara. Potem trzepie go łapą, delikatnie, i ryczy coś, co inne powtarzają."), opts: [{ text: t("Kaskar, what did she say?", "Kaskar, co powiedziała?"), go: "b" }] },
    b: { say: t("\"Pot head come home. Tribe keep jars. Not sell.\" Kaskar's voice is very small. \"She is mother. Kaskar not know before.\"", "„Głowa-garnek wrócić. Plemię trzymać dzbany. Nie sprzedawać.” Głos Kaskara jest bardzo cichy. „Ona matka. Kaskar nie wiedzieć wcześniej.”"), opts: [end("Stay as long as you like.", "Zostań, ile chcesz.", { do: [{ saga: ["nc_kaskar", 2] }, { loyal: ["nc_kaskar", 10] }] })] },
  } });
  R("nc_hessa_s1", { who: { name: HESSA, comp: "nc_hessa" }, party: true, tags: ["saga", "law"], start: "a", nodes: {
    a: { say: t("Mister Dues was a clerk. Clerks have a boss. The boss signed my name away. He drinks in Kynesgrove. Top of my list.", "Pan Należność był urzędnikiem. Urzędnicy mają szefa. Szef podpisał oddanie mojego imienia. Pije w Kynesgrove. Pierwszy na mojej liście."), opts: [
      end("Let's collect.", "Chodźmy pobrać.", { do: [{ saga: ["nc_hessa", 1] }] }), end("Later.", "Później.") ] },
  } });
  R("nc_hessa_s2", { who: { name: t("Old Ledgerman Brisk", "Stary Księgowy Brisk"), title: t("Kynesgrove", "Kynesgrove") }, party: true, tags: ["saga", "law"], start: "a", nodes: {
    a: { say: t("An old man with ink on his fingers and nothing in his eyes. \"I only signed. I was owed a favour. Morrowane collects, I don't.\"", "Stary człowiek z atramentem na palcach i niczym w oczach. „Ja tylko podpisałem. Należała mi się przysługa. To Morrowane pobiera, nie ja.”"), opts: [{ text: t("Hessa?", "Hesso?"), go: "b" }] },
    b: { say: t("Hessa looks at him for a long time. Then she writes his name on her list, under 'paid', and walks out. \"Revenge costs more than he's worth.\"", "Hessa długo na niego patrzy. Potem wpisuje jego imię na listę, w rubrykę »zapłacone«, i wychodzi. „Zemsta kosztuje więcej, niż on jest wart.”"), opts: [end("Good call.", "Dobra decyzja.", { do: [{ saga: ["nc_hessa", 2] }, { loyal: ["nc_hessa", 10] }] })] },
  } });
  R("nc_ottar_s1", { who: { name: OTTAR, comp: "nc_ottar" }, party: true, tags: ["saga", "pious"], start: "a", nodes: {
    a: { say: t("The man who paid me in honey cakes is still alive. Retired, near Forelhost. I'd like to ask him why. Politely. With a loaf.", "Człowiek, który płacił mi miodowymi ciastkami, wciąż żyje. Na emeryturze, koło Forelhost. Chciałbym go zapytać, czemu. Grzecznie. Z bochenkiem."), opts: [
      end("Bring the loaf.", "Weź bochenek.", { do: [{ saga: ["nc_ottar", 1] }] }), end("Later.", "Później.") ] },
  } });
  R("nc_ottar_s2", { who: { name: t("Grey Aldous", "Szary Aldous"), title: t("retired Vigil burner", "emerytowany palacz Czuwania") }, party: true, tags: ["saga", "pious"], start: "a", nodes: {
    a: { say: t("Little Ottar! Still asking questions? I burned books so that something old would stay forgotten. Forgetting was the kindness, boy.", "Mały Ottar! Wciąż zadajesz pytania? Paliłem księgi, żeby coś starego pozostało zapomniane. Zapomnienie było łaską, chłopcze."), opts: [{ text: t("Ottar?", "Ottarze?"), go: "b" }] },
    b: { say: t("Ottar puts the loaf on the table. \"Then I'll remember for both of us,\" he says, and for once he doesn't apologise.", "Ottar kładzie bochenek na stole. „To ja zapamiętam za nas obu” — mówi i raz w życiu nie przeprasza."), opts: [end("Let's go, Ottar.", "Chodźmy, Ottarze.", { do: [{ saga: ["nc_ottar", 2] }, { loyal: ["nc_ottar", 10] }] })] },
  } });

  // ---------------------------------------------------------------- the companions
  COMPANIONS.def("nc_nilsa", {
    name: NILSA, short: t("Nilsa", "Nilsa"), race: "imperial", sex: "f", arch: "thief", cap: 60, hp: 125, dmg: 10, kit: ["iron_dagger", "leather_armor"],
    personality: t("An Imperial clerk who escaped the Counting House. Nervous, funny, counts everything, apologises to doors.", "Cesarska urzędniczka, która uciekła z Domu Rachunków. Nerwowa, zabawna, wszystko liczy, przeprasza drzwi."),
    humour: [t("That's the ninth door I've apologised to today. A new record.", "To dziewiąte drzwi, które dziś przeprosiłam. Nowy rekord."), t("Your pack weighs forty-two pounds. I'm not snooping. I just know.", "Twój plecak waży czterdzieści dwa funty. Nie węszę. Po prostu wiem.")],
    likes: { kind: 2, careful: 1 }, hates: { greed: 2, daedra: 1 },
    yes: [t("Oh, good. That adds up.", "O, dobrze. To się zgadza.")], no: [t("That doesn't add up. At all.", "To się w ogóle nie zgadza.")],
    recruit: { how: "quest", place: "Shor's Stone", need: { flag: "nc2_nilsa_free" }, dlg: "nc_nilsa_meet", hint: t("The clerk freed from the Counting Table is apologising to the road near Shor's Stone.", "Urzędniczka uwolniona przy stole rachunkowym przeprasza drogę koło Skały Shora.") },
    banter: {
      road: [t("Forty steps since you last spoke. Not that I'm counting. Forty-one.", "Czterdzieści kroków, odkąd ostatnio coś powiedziano. Nie żebym liczyła. Czterdzieści jeden."), t("Every farm we pass, I know what it owes. I'd rather not.", "Przy każdym gospodarstwie, które mijamy, wiem, ile jest winne. Wolałabym nie wiedzieć."),
        t("Sorry, tree.", "Przepraszam, drzewo."), t("Do you think a debt can be forgiven if nobody remembers it?", "Myślisz, że dług można darować, jeśli nikt go nie pamięta?")],
      town: [t("Thirty-two windows. Two of them are watching us.", "Trzydzieści dwa okna. Z dwóch ktoś nas obserwuje.")], inn: [t("I'll pay for my own mead. I insist. I've seen what happens otherwise.", "Za swój miód zapłacę sama. Nalegam. Widziałam, co się dzieje w przeciwnym razie.")],
      win: [t("Tallied. In our favour, for once.", "Podliczone. Dla odmiany na naszą korzyść.")], lose: [t("Sorry. Sorry, floor.", "Przepraszam. Przepraszam, podłogo.")],
      gold: [t("Count it twice. Then once more.", "Policz dwa razy. Potem jeszcze raz.")], kill: { demon: [t("One less clerk.", "O jednego urzędnika mniej.")] },
      place: { "Shor's Stone": [t("There's no table there now. I checked. Twice.", "Teraz nie ma tam stołu. Sprawdziłam. Dwa razy.")] },
      choice: { kind: [t("That one goes in the good column.", "To idzie do dobrej kolumny.")], greed: [t("I wrote people like you down for a living.", "Zawodowo wpisywałam takich jak ty.")] },
    },
    interject: [{ tags: ["daedra"], line: t("Check the small print. There's always small print.", "Sprawdź drobny druk. Zawsze jest drobny druk.") }, { tags: ["bribe"], line: t("That's three percent over the going rate.", "To trzy procent powyżej stawki.") }],
    pairs: {
      nc_hessa: [[t("You never got paid? Who owes you? I can work out the interest.", "Nigdy ci nie zapłacono? Kto ci jest winien? Mogę wyliczyć odsetki."), t("Don't. I'll cry, and I don't cry.", "Nie. Rozpłaczę się, a ja nie płaczę.")]],
      nc_saska: [[t("You have ten bracelets. Three are mine.", "Masz dziesięć bransoletek. Trzy są moje."), t("Saska found them. Finders keepers.", "Saska je znalazła. Znalezione nie kradzione.")]],
      nc_odalys: [[t("You keep notes on everyone too?", "Ty też robisz o wszystkich notatki?"), t("Finally, a colleague.", "Nareszcie ktoś z branży.")]],
    },
    saga: { title: t("The Burned Ledger", "Spalona księga"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_nilsa_s1", obj: t("Ask Nilsa about the page she won't let go of.", "Zapytaj Nilsę o kartkę, której nie wypuszcza z rąk."), text: t("She keeps folding and unfolding it.", "Wciąż ją składa i rozkłada.") },
        { kind: "go", place: "Ivarstead", obj: t("Go with Nilsa to Ivarstead.", "Idź z Nilsą do Ivarstead."), text: t("She wrote this village's debt.", "To ona wpisała dług tej wioski.") },
        { kind: "talk", dlg: "nc_nilsa_s2", obj: t("Talk to the innkeeper.", "Porozmawiaj z karczmarzem."), text: t("Someone should hold the match.", "Ktoś powinien potrzymać zapałkę.") },
      ],
      ability: { name: t("Audit", "Audyt"), type: "strike", val: 0.2, desc: t("finds the flaw in a foe's sums and takes one of its blessings away", "znajduje błąd w rachunkach wroga i odbiera mu jedno błogosławieństwo") },
      gear: { id: "nc_nilsa_quill", item: { name: "Nilsa's Steel Quill", pl: "Stalowe pióro Nilsy", slot: "weapon", hands: 1, skill: "One-Handed", damage: 8, weight: 1, value: 650 } } },
    keepsake: { id: "tk_nc_burned_page", name: t("Keepsake: Burned Ledger Page", "Pamiątka: Spalona strona księgi"), desc: t("Ash and a corner of numbers. Forty-one years, forgiven.", "Popiół i róg z liczbami. Czterdzieści jeden lat, darowane."), value: 320,
      pfx: [["bribe", 0.06, {}], ["gold", 0.04, {}]] },
  });

  COMPANIONS.def("nc_kaskar", {
    name: KASKAR, short: t("Kaskar", "Kaskar"), race: "nord", sex: "m", arch: "warrior", cap: 60, hp: 230, dmg: 13, kit: [],
    personality: t("A troll raised by a hermit, wearing a cooking pot as a helmet. Says ten words, means all of them. Loves cheese.", "Troll wychowany przez pustelnika, nosi garnek zamiast hełmu. Mówi dziesięć słów i każde ma na myśli. Kocha ser."),
    humour: [t("Kaskar not fat. Kaskar warm.", "Kaskar nie gruby. Kaskar ciepły."), t("Cheese good. Cheese better than gold. Gold not cheese.", "Ser dobry. Ser lepszy niż złoto. Złoto nie ser.")],
    likes: { kind: 2, brave: 1 }, hates: { cruel: 2, greed: 1 },
    yes: [t("Good. Kaskar happy.", "Dobrze. Kaskar zadowolony.")], no: [t("No. Bad.", "Nie. Źle.")],
    recruit: { how: "quest", place: "Hob's Fall Cave", need: { flag: "nc2_kaskar_spared" }, dlg: "nc_kaskar_meet", hint: t("A troll in a cooking pot waits at Hob's Fall Cave. It wants to carry things for you.", "Troll w garnku czeka w Jaskini Hoba. Chce coś dla ciebie nosić.") },
    banter: {
      road: [t("Snow. Snow good. Snow keep.", "Śnieg. Śnieg dobry. Śnieg trzymać."), t("Kaskar hear Quiet sometimes. Like snow falling inside.", "Kaskar czasem słyszeć Ciszę. Jak śnieg padający w środku."),
        t("Hermit say: big troll, small voice. Small voice better.", "Pustelnik mówić: duży troll, mały głos. Mały głos lepszy."), t("You smell like cheese? No. Sad.", "Ty pachnieć serem? Nie. Smutne.")],
      town: [t("People look. Kaskar wave. People run.", "Ludzie patrzeć. Kaskar machać. Ludzie uciekać.")], inn: [t("Cheese. All cheese.", "Ser. Cały ser.")],
      win: [t("Kaskar win! Kaskar gentle win.", "Kaskar wygrać! Kaskar delikatnie wygrać.")], lose: [t("Kaskar sleep now. Wake later.", "Kaskar teraz spać. Obudzić potem.")],
      loot: [t("Shiny. Kaskar not eat shiny.", "Błyszczy. Kaskar nie jeść błyszczy.")], kill: { troll: [t("Sorry, cousin.", "Przepraszam, kuzynie.")], demon: [t("Hungry thing. Go.", "Głodna rzecz. Idź.")] },
      weather: { snow: [t("Good snow.", "Dobry śnieg.")], rain: [t("Pot ring like bell.", "Garnek dzwonić jak dzwon.")] },
      place: { "Hob's Fall Cave": [t("Home. Jars gone. Good.", "Dom. Dzbany odeszły. Dobrze.")] },
      choice: { kind: [t("Kaskar like you.", "Kaskar cię lubić.")], cruel: [t("Hermit not like that.", "Pustelnik tego nie lubić.")] },
    },
    interject: [{ tags: ["beast"], line: t("Kaskar talk to it. Maybe.", "Kaskar z tym gadać. Może.") }, { tags: ["kind"], line: t("Be kind. Kind is strong.", "Bądź {g:dobry|dobra}. Dobroć jest silna.") }],
    pairs: {
      nc_brenna: [[t("Brenna cook stew?", "Brenna gotować gulasz?"), t("Not for you, Kaskar. I like you too much.", "Nie dla ciebie, Kaskar. Za bardzo cię lubię.")]],
      nc_torb: [[t("Small man scared of doors. Kaskar carry door away.", "Mały człowiek bać się drzwi. Kaskar zabrać drzwi."), t("That's... honestly the kindest thing anyone's offered.", "To... szczerze mówiąc, najmilsza rzecz, jaką mi zaproponowano.")]],
      nc_ottar: [[t("Priest make bread?", "Kapłan robić chleb?"), t("And you'll bring the cheese. A partnership.", "A ty przyniesiesz ser. Spółka.")]],
    },
    saga: { title: t("The Jar Tribe", "Plemię dzbanów"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_kaskar_s1", obj: t("Ask Kaskar why he keeps sniffing the north wind.", "Zapytaj Kaskara, czemu ciągle wącha północny wiatr."), text: t("His tribe is up there.", "Tam jest jego plemię.") },
        { kind: "go", place: "Red Road Pass", obj: t("Go with Kaskar to Red Road Pass.", "Idź z Kaskarem na Przełęcz Czerwonej Drogi."), text: t("Bring cheese.", "Weź ser.") },
        { kind: "talk", dlg: "nc_kaskar_s2", obj: t("Meet the tribe's elder.", "Poznaj starszą plemienia."), text: t("She's very large, and very old.", "Jest bardzo duża i bardzo stara.") },
      ],
      ability: { name: t("Troll Hug", "Uścisk trolla"), type: "guard", val: 0.25, desc: t("grabs a foe in a hug they can't escape and heals while he squeezes", "łapie wroga w uścisk bez wyjścia i leczy się, ściskając") },
      gear: { id: "nc_kaskar_pot", item: { name: "Kaskar's Spare Pot", pl: "Zapasowy garnek Kaskara", slot: "head", type: "heavy", armor: 17, weight: 6, value: 600, aenchant: { key: "max:health", mag: 30, name: "Fortify Health" } } } },
    keepsake: { id: "tk_nc_the_pot", name: t("Keepsake: The Pot", "Pamiątka: Garnek"), desc: t("Dented. Still smells of soup. Kaskar says it's for luck, and for soup.", "Wgnieciony. Wciąż pachnie zupą. Kaskar mówi, że na szczęście i na zupę."), value: 260,
      on: [{ ev: "block", do: { heal: 6 }, say: "the pot rings like a bell" }] },
  });

  COMPANIONS.def("nc_hessa", {
    name: HESSA, short: t("Hessa", "Hessa"), race: "argonian", sex: "f", arch: "warrior", cap: 60, hp: 165, dmg: 12, kit: ["steel_sword", "leather_armor", "iron_shield"],
    personality: t("An Argonian mercenary who never gets paid and works anyway. Deadpan, practical, keeps a list of who owes her.", "Argoniańska najemniczka, której nigdy nie płacą, a i tak pracuje. Kamienna twarz, praktyczna, prowadzi listę dłużników."),
    humour: [t("Adding the weather to my list. It owes me a dry day.", "Dopisuję pogodę do listy. Wisi mi suchy dzień."), t("I've been paid exactly once. In fish. It was a good fish.", "Zapłacono mi dokładnie raz. Rybą. To była dobra ryba.")],
    likes: { law: 1, brave: 1, greed: 1 }, hates: { cruel: 1, daedra: 2 },
    yes: [t("Efficient.", "Skuteczne.")], no: [t("Going on the list.", "Idzie na listę.")],
    recruit: { how: "quest", place: "Riften", need: { flag: "nc2_hessa_won" }, dlg: "nc_hessa_meet", hint: t("Hessa the Unpaid drinks alone at the Bee and Barb. She might work with you. For free, probably.", "Hessa Niezapłacona pije sama w Pszczole i Żądle. Może z tobą popracować. Za darmo, pewnie.") },
    banter: {
      road: [t("Bandits on this road owe me three hundred gold and a hat.", "Bandyci z tej drogi wiszą mi trzysta sztuk złota i kapelusz."), t("I don't sleep much. Somebody might pay me while I'm out.", "Mało śpię. Ktoś mógłby mi zapłacić, kiedy mnie nie ma."),
        t("Count your fingers after every handshake. Habit.", "Po każdym uścisku dłoni policz palce. Nawyk."), t("My name itched for six years. Doesn't now.", "Moje imię swędziało przez sześć lat. Już nie.")],
      town: [t("Guards. Owe me. All of them.", "Strażnicy. Wiszą mi. Wszyscy.")], inn: [t("I'll drink. You pay. Put it on your list.", "Ja piję. Ty płacisz. Dopisz do swojej listy.")],
      win: [t("Done. Unpaid. As usual.", "Załatwione. Niezapłacone. Jak zwykle.")], lose: [t("Getting up. Charging extra.", "Wstaję. Liczę dodatkowo.")],
      gold: [t("Is any of that mine?", "Coś z tego jest moje?")], kill: { demon: [t("Collected.", "Pobrane.")], bandit: [t("That one owed me.", "Ten mi wisiał.")] },
      weather: { rain: [t("Finally. Weather I like.", "Nareszcie. Pogoda, którą lubię.")], snow: [t("Cold blood. Literally.", "Zimna krew. Dosłownie.")] },
      place: { Riften: [t("Home of my creditors.", "Dom moich dłużników.")] },
      choice: { greed: [t("Respect.", "Szacunek.")], kind: [t("Unpaid kindness. Welcome to my life.", "Niezapłacona dobroć. Witaj w moim życiu.")] },
    },
    interject: [{ tags: ["law"], line: t("Ask what it pays first.", "Najpierw zapytaj, ile płacą.") }, { tags: ["greed"], line: t("Get it in writing.", "Weź to na piśmie.") }],
    pairs: {
      nc_nilsa: [[t("You wrote debts for a living.", "Zawodowo wpisywałaś długi."), t("And you're owed them all. We're a set.", "A tobie wszyscy je winni. Jesteśmy kompletem.")]],
      nc_saska: [[t("You stole my coin purse.", "Ukradłaś mi sakiewkę."), t("It was empty! Saska was doing Hessa a favour.", "Była pusta! Saska wyświadczyła Hessie przysługę.")]],
      nc_brenna: [[t("How much do the Wardens pay?", "Ile płacą Strażnicy?"), t("Nothing.", "Nic."), t("Finally, an honest employer.", "Nareszcie uczciwy pracodawca.")]],
    },
    saga: { title: t("Collect", "Pobór"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_hessa_s1", obj: t("Ask Hessa about the top name on her list.", "Zapytaj Hessę o pierwsze imię na jej liście."), text: t("She's sharpening the same dagger for the third time.", "Ostrzy ten sam sztylet po raz trzeci.") },
        { kind: "go", place: "Kynesgrove", obj: t("Go with Hessa to Kynesgrove.", "Idź z Hessą do Kynesgrove."), text: t("The man who signed her name away drinks here.", "Tu pije człowiek, który podpisał oddanie jej imienia.") },
        { kind: "talk", dlg: "nc_hessa_s2", obj: t("Find the old ledgerman.", "Znajdź starego księgowego."), text: t("Ink on his fingers, nothing in his eyes.", "Atrament na palcach, nic w oczach.") },
      ],
      ability: { name: t("Collect", "Pobór"), type: "strike", val: 0.25, desc: t("takes what a foe owes: a heavy blow and a little gold off its belt", "odbiera, co wróg jest winien: ciężki cios i trochę złota zza pasa") },
      gear: { id: "nc_hessa_blade", item: { name: "Overdue", pl: "Zaległość", slot: "weapon", hands: 1, skill: "One-Handed", damage: 12, weight: 10, value: 900 } } },
    keepsake: { id: "tk_nc_hessas_list", name: t("Keepsake: Hessa's List", "Pamiątka: Lista Hessy"), desc: t("Your name is near the bottom, under 'friends'. It's a short column.", "Twoje imię jest prawie na dole, w rubryce »przyjaciele«. To krótka kolumna."), value: 300,
      pfx: [["gold", 0.08, {}]], on: [{ ev: "kill", ch: 0.3, do: { sp: 8 }, say: "another name crossed off" }] },
  });

  COMPANIONS.def("nc_ottar", {
    name: OTTAR, short: t("Ottar", "Ottar"), race: "nord", sex: "m", arch: "healer", cap: 60, hp: 140, dmg: 9, kit: ["mage_robes", "steel_mace"],
    personality: t("A defrocked priest of Arkay who asked too many questions about scratched-out murals. Kind, earnest, a terrible liar, bakes bread.", "Wyklęty kapłan Arkaya, który zadawał za dużo pytań o wydrapane malunki. Dobry, szczery, fatalny kłamca, piecze chleb."),
    humour: [t("I tried to lie once. The bread burned. Coincidence? I think not.", "Raz spróbowałem skłamać. Chleb się spalił. Przypadek? Nie sądzę."), t("Arkay forgives everything. My bishop, less so.", "Arkay wszystko wybacza. Mój biskup trochę mniej.")],
    likes: { kind: 2, pious: 1, careful: 1 }, hates: { cruel: 2, theft: 1 },
    yes: [t("Arkay smiles. So do I.", "Arkay się uśmiecha. Ja też.")], no: [t("I'll pray for that one. Twice.", "Pomodlę się za to. Dwa razy.")],
    recruit: { how: "quest", place: "Riften", need: { all: [{ flag: "nc2_ottar_met" }, { flag: "nc_act2_done" }] }, dlg: "nc_ottar_meet", hint: t("Brother Ottar, out of his robe, is baking bread for the beggars of Riften. He'd like to be useful.", "Brat Ottar, bez habitu, piecze chleb dla żebraków Pękniny. Chciałby się do czegoś przydać.") },
    banter: {
      road: [t("Every shrine we pass has a scratched-out mural. Every one. Somebody worked very hard.", "Każda kapliczka, którą mijamy, ma wydrapany malunek. Każda. Ktoś się bardzo napracował."), t("Bread keeps better than prayers on the road. Don't tell Arkay.", "W drodze chleb trzyma się lepiej niż modlitwy. Nie mów Arkayowi."),
        t("I keep a list of questions. It's longer than Hessa's.", "Prowadzę listę pytań. Dłuższą niż lista Hessy."), t("When I was a boy I carried books to a fire. I still smell it some nights.", "Jako chłopiec nosiłem księgi do ognia. Niektórymi nocami wciąż to czuję.")],
      town: [t("Someone here is hungry. I'll find them.", "Ktoś tu jest głodny. Znajdę go.")], inn: [t("I'll just have bread. My own. Don't tell the cook.", "Zjem tylko chleb. Swój. Nie mów kucharzowi.")],
      win: [t("Arkay keeps them now. Gently.", "Teraz trzyma ich Arkay. Delikatnie.")], lose: [t("I'm up. I'm praying. Both at once.", "Wstaję. Modlę się. Jedno i drugie naraz.")],
      kill: { undead: [t("Rest. Properly this time.", "Odpocznij. Tym razem porządnie.")], demon: [t("Not one of Arkay's.", "Nie należy do Arkaya.")] },
      place: { Riften: [t("My old temple. They've repainted my door. Grey.", "Moja stara świątynia. Przemalowali moje drzwi. Na szaro.")] },
      choice: { kind: [t("Bless you.", "Błogosławię.")], cruel: [t("I'll bake you something. You need it.", "Upiekę ci coś. Przyda ci się.")] },
    },
    interject: [{ tags: ["pious"], line: t("Ask about the murals. Please.", "Zapytaj o malunki. Proszę.") }, { tags: ["undead"], line: t("Let me say the rites first.", "Pozwól mi najpierw odmówić obrzędy.") }],
    pairs: {
      nc_odalys: [[t("You study the Hollow. I study what was erased. We should compare notes.", "Ty badasz Pustkę. Ja badam to, co wymazano. Powinniśmy porównać notatki."), t("Only if you bring the bread.", "Tylko jeśli przyniesiesz chleb.")]],
      nc_kaskar: [[t("Cheese and bread, Kaskar?", "Ser i chleb, Kaskar?"), t("Best friends.", "Najlepsi przyjaciele.")]],
      nc_hessa: [[t("I'll pay you in bread.", "Zapłacę ci chlebem."), t("...Deal. That's the most I've ever been offered.", "...Umowa. To najwięcej, co mi kiedykolwiek zaproponowano.")]],
    },
    saga: { title: t("Honey Cakes", "Miodowe ciastka"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_ottar_s1", obj: t("Ask Ottar about the honey cakes.", "Zapytaj Ottara o miodowe ciastka."), text: t("He won't eat anything with honey in it.", "Nie je niczego z miodem.") },
        { kind: "go", place: "Forelhost", obj: t("Go with Ottar to Forelhost.", "Idź z Ottarem do Forelhost."), text: t("An old Vigil burner lives nearby.", "Niedaleko mieszka stary palacz Czuwania.") },
        { kind: "talk", dlg: "nc_ottar_s2", obj: t("Meet the man who paid him.", "Poznaj człowieka, który mu płacił."), text: t("Ottar brought a loaf.", "Ottar przyniósł bochenek.") },
      ],
      ability: { name: t("Last Rites", "Ostatnie namaszczenie"), type: "guard", val: 0.4, desc: t("says the rites over you, and you get back up with your strength restored", "odmawia nad tobą obrzędy, a ty wstajesz z odzyskanymi siłami") },
      gear: { id: "nc_ottar_mace", item: { name: "The Baker's Mace", pl: "Buzdygan Piekarza", slot: "weapon", hands: 1, skill: "One-Handed", damage: 12, weight: 14, value: 700 } } },
    keepsake: { id: "tk_nc_chiselled_shard", name: t("Keepsake: Chiselled Shard", "Pamiątka: Wykuty odłamek"), desc: t("A piece of a scratched-out mural. Under the scratches, a warm colour nobody could scrape away.", "Kawałek wydrapanego malunku. Pod rysami ciepły kolor, którego nikt nie zdołał zeskrobać."), value: 300,
      pfx: [["alch", 0.05, {}]], on: [{ ev: "heal", do: { healPct: 0.05 }, say: "a warm colour under the scratches" }] },
  });

  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Nilsa's Steel Quill": "Stalowe pióro Nilsy", "Kaskar's Spare Pot": "Zapasowy garnek Kaskara", "Overdue": "Zaległość", "The Baker's Mace": "Buzdygan Piekarza",
    "the pot rings like a bell": "garnek dzwoni jak dzwon", "another name crossed off": "kolejne imię skreślone", "a warm colour under the scratches": "ciepły kolor pod rysami",
  });
})();
