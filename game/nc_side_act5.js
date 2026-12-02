/* nc_side_act5.js: Act V side quests (CAMPAIGN2.md §10.3 #29 The Pirate Moot, #34 The Lighthouse Keeper's Wife, #47 The
   Icebreaker). [OURS] Hidden behind CAMPAIGN2. Rules (§10.1): one surprise minimum, no fetch quests, rewards that matter,
   short lines, English and Polish side by side.
   - The Pirate Moot (Solitude; after Act III): pirates in Brinewater Grotto demand a seat at the Moot. ✦ They aren't
     pirates: they're the whole town of old Rime Landing, who sailed out of the Far-North forty years ago when the sea
     stopped, and have been "raiding" for seed and timber ever since. A hold without land. Win them a seat: early chart of
     the Far-North (NCREG farnorth). ↺ In Act V, Captain Hrefna sails you north (nc_act5 talk nc5_ship, flag nc_sqpm_seat).
   - The Lighthouse Keeper's Wife (Solitude; after Act II): Agnes rows out every night. ✦ To a frozen moment off the coast
     where her husband is still laughing, mid-wave; and he can hear her — he's been asking her to stop coming, because a
     Moment Thief feeds on every visit. Help her let go. ↺ In Act V you see him again inside the Glass Wave (nc5_moments).
   - The Icebreaker (the Far-North; after you sail north in Act V): a ship stuck in the ice since winter whose crew aged
     forty years in a week. ✦ The captain did it: he sold his crew's years to Ithrael's frost to stop the ship from
     sinking, and she's the only one who didn't age. Moment Thieves are still collecting. */
(() => {
  const t = NCQ.t, F = NCQ.foe;
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title) => ({ name, title });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const go = (id) => ({ fn: (S) => NCQ.start(S, id) });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";
  const HREFNA = t("Captain Hrefna Saltjaw", "Kapitan Hrefna Słonoszczęka");

  // ---------------------------------------------------------------- items and trinkets
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_rime_chart: { name: "Hrefna's Chart of the Far-North", slot: "misc", weight: 0.2, value: 900, unique: true, desc: "Forty years of memory drawn on sealskin: every island, every lead in the ice, and a note in the corner: 'Home. We'll go back when it moves again.'" },
    nc_icebreaker_log: { name: "The Icebreaker's Log", slot: "misc", weight: 1, value: 0, noTrade: true, quest: true, desc: "The last entry is in a young man's hand: 'Sold. Ship saved.' Every entry after it is in an old man's." },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_saltjaw_bead", name: "Keepsake: Hrefna's Moot Bead", cat: "keepsake", value: 440,
      desc: "A blue glass bead from Hrefna's councillor's chain. She bit it so often there's a tooth mark. 'For the one who found us a seat.'",
      pfx: [["travel", 0.08, {}], ["price", 0.04, {}]], on: [{ ev: "turn", if: { hpBelow: 30 }, ch: 0.3, do: { sp: 12 }, say: "you bite the bead, like Hrefna does" }] });
    TRINKETS.define({ id: "tk_nc_keeper_lamp", name: "Keepsake: The Lighthouse Wick", cat: "keepsake", value: 480,
      desc: "The last wick from Solitude's lighthouse, which Agnes stopped lighting the night she let him go. It still smells of whale oil and of somebody laughing.",
      pfx: [["statusshort", 1, {}], ["ember", 0.04, {}]], on: [{ ev: "heal", ch: 0.5, do: { healPct: 0.03 }, say: "the wick glows for a moment" }] });
    TRINKETS.define({ id: "tk_nc_icebreaker_compass", name: "Keepsake: The Icebreaker's Compass", cat: "keepsake", value: 520,
      desc: "Its needle points not north but at the nearest thing that's stopped moving. On the Stilled Sea it spins. Everywhere else it's oddly useful.",
      pfx: [["travel", 0.06, {}], ["dodge", 0.03, {}]], on: [{ ev: "intent", ch: 0.2, do: { guard: 1 }, say: "the compass needle twitches toward the blow" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Hrefna's Chart of the Far-North": "Mapa Dalekiej Północy Hrefny", "Forty years of memory drawn on sealskin: every island, every lead in the ice, and a note in the corner: 'Home. We'll go back when it moves again.'": "Czterdzieści lat pamięci narysowane na foczej skórze: każda wyspa, każda szczelina w lodzie, a w rogu dopisek: „Dom. Wrócimy, kiedy znów ruszy”.",
    "The Icebreaker's Log": "Dziennik Lodołamacza", "The last entry is in a young man's hand: 'Sold. Ship saved.' Every entry after it is in an old man's.": "Ostatni wpis jest ręką młodego człowieka: „Sprzedane. Statek uratowany”. Każdy następny jest ręką starca.",
    "Keepsake: Hrefna's Moot Bead": "Pamiątka: Koralik Hrefny z Mootu", "A blue glass bead from Hrefna's councillor's chain. She bit it so often there's a tooth mark. 'For the one who found us a seat.'": "Niebieski szklany koralik z łańcucha radnej Hrefny. Gryzła go tak często, że został ślad zęba. „Dla tego, kto znalazł nam miejsce”.",
    "you bite the bead, like Hrefna does": "przygryzasz koralik, jak Hrefna",
    "Keepsake: The Lighthouse Wick": "Pamiątka: Knot z latarni", "The last wick from Solitude's lighthouse, which Agnes stopped lighting the night she let him go. It still smells of whale oil and of somebody laughing.": "Ostatni knot z latarni w Samotni, której Agnes przestała zapalać tej nocy, gdy pozwoliła mu odejść. Wciąż pachnie tranem i czyimś śmiechem.",
    "the wick glows for a moment": "knot żarzy się przez chwilę",
    "Keepsake: The Icebreaker's Compass": "Pamiątka: Kompas Lodołamacza", "Its needle points not north but at the nearest thing that's stopped moving. On the Stilled Sea it spins. Everywhere else it's oddly useful.": "Jego igła wskazuje nie północ, tylko najbliższą rzecz, która przestała się ruszać. Na Zastygłym Morzu kręci się w kółko. Wszędzie indziej jest dziwnie przydatny.",
    "the compass needle twitches toward the blow": "igła kompasu drga w stronę ciosu",
  });

  // ---------------------------------------------------------------- 1. The Pirate Moot (#29)
  R("nc_sqpm_hook", { who: who(t("Erikur's clerk", "Skryba Erikura"), t("the Blue Palace, Solitude", "Błękitny Pałac, Samotnia")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("Pirates. In Brinewater Grotto. They sent a letter to the Moot, with a seal and everything, demanding a seat. A seat! The Thane wants someone to go down there and explain to them, firmly, what a Moot is.", "Piraci. W Grocie Słonych Wód. Wysłali do Mootu list, z pieczęcią i wszystkim, i żądają miejsca. Miejsca! Tan chce, żeby ktoś tam zszedł i wytłumaczył im, stanowczo, czym jest Moot."), opts: [
      end("I'll go and explain.", "Pójdę i wytłumaczę.", { do: [go("nc_sq_piratemoot")] }), end("Not my business.", "To nie moja sprawa.") ] },
  } });
  R("nc_sqpm_camp", { who: who(HREFNA, t("Brinewater Grotto", "Grota Słonych Wód")), party: true, tags: ["crime", "kind"], start: "a", nodes: {
    a: { say: t("The grotto isn't a pirate den. It's a village: washing lines between the masts, children fishing off the stern, an old woman mending a sail with a baby asleep in it. A broad woman with a councillor's chain she clearly made herself bites it and sizes you up. \"You're the Moot's answer? You're small.\"", "Grota to nie pirackie gniazdo. To wioska: sznury z praniem między masztami, dzieci łowiące ryby z rufy, stara kobieta cerująca żagiel, w którym śpi niemowlę. Postawna kobieta z łańcuchem radnej, który najwyraźniej zrobiła sama, przygryza go i mierzy cię wzrokiem. „To ty jesteś odpowiedzią Mootu? {g:Mały|Mała} jesteś.”"), opts: [
      { text: t("Pirates with washing lines?", "Piraci z praniem?"), go: "who" },
      { text: t("[Speech] Where did you really come from?", "[Retoryka] Skąd naprawdę przybyliście?"), check: { skill: "Speech", dc: 40 }, ok: "home", fail: "who" } ] },
    home: { say: t("She stops biting the chain. \"Rime Landing. Up past the edge of every chart. Forty years ago the sea stopped. Just stopped, mid-wave. We put everything we owned in the boats and rowed until the water moved again.\" She nods at the old woman with the sail. \"She was a girl.\"", "Przestaje gryźć łańcuch. „Szronowe Nabrzeże. Za krawędzią każdej mapy. Czterdzieści lat temu morze się zatrzymało. Po prostu stanęło, w pół fali. Załadowaliśmy do łodzi wszystko, co mieliśmy, i wiosłowaliśmy, aż woda znów się ruszyła.” Kiwa głową w stronę staruszki z żaglem. „Ona była wtedy dziewczynką.”"), opts: [
      { text: t("And the raids?", "A napady?"), go: "raids" } ] },
    who: { say: t("\"Pirates, raiders, sea-thieves, the jarls have lots of names. We trade seed for fish and timber for furs. Sometimes the other side doesn't agree to the trade first.\" She shrugs. \"We're a hold without land. Holds get a seat.\"", "„Piraci, łupieżcy, morscy złodzieje, jarlowie mają na nas dużo nazw. Wymieniamy ziarno na ryby, drewno na futra. Czasem druga strona najpierw się na tę wymianę nie zgadza.” Wzrusza ramionami. „Jesteśmy krainą bez ziemi. Krainy dostają miejsce.”"), opts: [
      { text: t("And the raids?", "A napady?"), go: "raids" } ] },
    raids: { say: t("\"Seed. Timber. Nails. You can't grow anything on a boat.\" A horn sounds from the cliff. Hrefna's face goes hard. \"League iron. They've come to burn the boats before the Moot can vote. Funny, that.\"", "„Ziarno. Drewno. Gwoździe. Na łodzi nic nie wyhodujesz.” Na klifie rozlega się róg. Twarz Hrefny tężeje. „Żelazo Ligi. Przyszli spalić łodzie, zanim Moot zagłosuje. Zabawne.”"), opts: [
      end("Nobody's burning anything.", "Nikt niczego nie spali.", { do: [{ flag: "nc_sqpm_truth" }] }) ] },
  } });
  R("nc_sqpm_moot", { who: who(t("Thane Erikur", "Tan Erikur"), t("the Blue Palace, Solitude", "Błękitny Pałac, Samotnia")), party: true, tags: ["law", "war"], start: "a", nodes: {
    a: { say: t("Erikur steeples his fingers. \"So. You went to explain what a Moot is, and you came back with their captain. Explain to me why I shouldn't hang her.\"", "Erikur składa palce w piramidkę. „No więc. Poszedłeś wytłumaczyć im, czym jest Moot, a wróciłeś z ich kapitan. Wytłumacz mi, czemu nie powinienem jej powiesić.”"), opts: [
      { text: t("She's the only person in Skyrim who's seen the Far-North.", "Jest jedyną osobą w Skyrim, która widziała Daleką Północ."), go: "north" },
      { text: t("[Speech] A hold is its people, not its dirt.", "[Retoryka] Kraina to jej ludzie, nie jej ziemia."), check: { skill: "Speech", dc: 50 }, ok: "seat", fail: "north" },
      { text: t("[Pay 500 gold] Consider it their first tax.", "[Zapłać 500 sztuk złota] Uznaj to za ich pierwszy podatek."), if: { gold: 500 }, go: "tax", do: [{ gold: -500 }] } ] },
    north: { say: t("\"The Far-North,\" Erikur repeats. \"Where the gates of the Last Frost are. Where nobody comes back from.\" He looks at Hrefna. She grins at him with too many teeth. \"...Fine. A seat. At the end of the table. Near the draught.\"", "„Daleka Północ” — powtarza Erikur. — „Gdzie są wyrwy Ostatniego Mrozu. Skąd nikt nie wraca.” Patrzy na Hrefnę. Ona szczerzy się do niego, za dużo zębów. „...Dobrze. Miejsce. Na końcu stołu. Przy przeciągu.”"), opts: [
      end("She'll take it.", "Weźmie je.", { do: [{ flag: "nc_sqpm_seat" }] }) ] },
    tax: { say: t("Erikur weighs the purse, then laughs despite himself. \"The first pirates in history to pay tax before they were a hold. All right. A seat.\" Hrefna snatches the purse back out of his hand on the way out and gives it to you. \"Councillors don't let other people pay their taxes.\"", "Erikur waży sakiewkę, potem mimo woli się śmieje. „Pierwsi piraci w historii, którzy zapłacili podatek, zanim zostali krainą. Dobrze. Miejsce.” Wychodząc, Hrefna wyrywa mu sakiewkę z ręki i oddaje ją tobie. „Radne nie pozwalają, żeby inni płacili za nie podatki.”"), opts: [
      end("Welcome to the Moot, councillor.", "Witaj w Moocie, radna.", { do: [{ flag: "nc_sqpm_seat" }, { gold: 500 }] }) ] },
    seat: { say: t("The hall goes quiet. Erikur looks at the old woman Hrefna brought with her, still mending the sail. \"...A hold is its people,\" he says slowly. \"Then we have a tenth hold. Get her a chair. A good one.\"", "W sali zapada cisza. Erikur patrzy na staruszkę, którą Hrefna przyprowadziła ze sobą, wciąż cerującą żagiel. „...Kraina to jej ludzie” — mówi powoli. — „To mamy dziesiątą krainę. Przynieście jej krzesło. Dobre.”"), opts: [
      end("Welcome to the Moot, councillor.", "Witaj w Moocie, radna.", { do: [{ flag: "nc_sqpm_seat" }] }) ] },
  } });
  NCQ.add("nc_sq_piratemoot", {
    name: t("The Pirate Moot", "Piracki Wiec"), giver: t("Erikur's clerk, Solitude", "Skryba Erikura, Samotnia"), rec: [24, 25, 25],
    hook: { place: "Solitude", dlg: "nc_sqpm_hook", need: { flag: "nc_act3_done" }, lead: t("Pirates in Brinewater Grotto have sent the Moot a letter demanding a seat. Solitude wants somebody to go and say no, firmly.", "Piraci z Groty Słonych Wód wysłali do Mootu list z żądaniem miejsca. Samotnia chce, żeby ktoś poszedł i stanowczo odmówił.") },
    stages: [
      { title: t("A Hold Without Land", "Kraina bez ziemi"), text: t("Go down to Brinewater Grotto and meet the 'pirates'.", "Zejdź do Groty Słonych Wód i poznaj „piratów”."),
        obj: { talk: "Brinewater Grotto", label: t("Meet the pirate captain", "Poznaj piracką kapitan"), dlg: "nc_sqpm_camp", done: "nc_sqpm_truth" }, reward: { gold: 120 } },
      { title: t("League Iron", "Żelazo Ligi"), text: t("League soldiers have come to burn the boats before the Moot can vote. Stop them without killing anyone: Hrefna asks.", "Żołnierze Ligi przyszli spalić łodzie, zanim Moot zagłosuje. Powstrzymaj ich, nikogo nie zabijając: Hrefna prosi."),
        obj: { talk: "Brinewater Grotto", label: t("Hold the beach", "Utrzymaj plażę"), fight: F(t("League Boat-Burners", "Podpalacze łodzi z Ligi"), 255, 19, ["humanoid"], {
          text: t("Six grey shields and three torches coming down the cliff path. The sergeant doesn't look happy about it.", "Sześć szarych tarcz i trzy pochodnie schodzą ścieżką z klifu. Sierżant nie wygląda na zadowolonego.") }),
          allies: [[HREFNA, 10]], nonlethal: true,
          win: t("The last torch hisses out in the surf. The sergeant sits down on a rock. \"Orders were to burn pirate ships,\" he says. \"Nobody said there'd be babies in the sails.\"", "Ostatnia pochodnia gaśnie z sykiem w przyboju. Sierżant siada na kamieniu. „Rozkaz był: spalić pirackie statki” — mówi. — „Nikt nie mówił, że w żaglach będą niemowlęta.”") },
        reward: { gold: 260 } },
      { title: t("A Seat at the Moot", "Miejsce w Moocie"), text: t("Take Captain Hrefna to the Blue Palace and argue for her seat.", "Zabierz kapitan Hrefnę do Błękitnego Pałacu i wywalcz dla niej miejsce."),
        obj: { talk: "Solitude", label: t("Speak before Thane Erikur", "Przemów przed tanem Erikurem"), dlg: "nc_sqpm_moot", done: "nc_sqpm_seat" },
        reward: { gold: 300, items: ["nc_rime_chart", "tk_nc_saltjaw_bead"], run: (S) => { try { if (typeof NCREG !== "undefined" && NCREG.unlock) NCREG.unlock(S, "farnorth"); } catch (e) { /* the chart still works as a keepsake */ } return pl() ? "Mapa Hrefny pokazuje Daleką Północ. Kiedy będziesz jej potrzebować, „Dziewiąta Fala” czeka w Gwieździe Zarannej." : "Hrefna's chart shows the Far-North. When you need it, the Ninth Wave will be waiting at Dawnstar."; } } },
    ],
    done: () => (pl() ? "Hrefna zajmuje miejsce na końcu stołu Mootu, przy przeciągu, i gryzie swój łańcuch tak głośno, że wszyscy to słyszą." : "Hrefna takes her seat at the end of the Moot's table, by the draught, and bites her chain loudly enough for everyone to hear."),
  });

  // ---------------------------------------------------------------- 2. The Lighthouse Keeper's Wife (#34)
  R("nc_sqlh_hook", { who: who(t("A dockhand", "Dokers"), t("Solitude's harbour", "port w Samotni")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("See that rowing boat? Old Agnes, the lighthouse keeper's widow. Every night she rows out past the point, and every morning she rows back, and she's colder every time. Last week her hair went white overnight. Somebody should ask her where she goes.", "Widzisz tę łódkę? Stara Agnes, wdowa po latarniku. Co noc wypływa za cypel i co rano wraca, i za każdym razem jest bardziej zmarznięta. W zeszłym tygodniu w jedną noc posiwiała. Ktoś powinien ją zapytać, dokąd pływa."), opts: [
      end("I'll ask her.", "Zapytam ją.", { do: [go("nc_sq_lighthouse")] }), end("Let her row.", "Niech sobie wiosłuje.") ] },
  } });
  R("nc_sqlh_boat", { who: who(t("Agnes", "Agnes"), t("a rowing boat past the point", "łódka za cyplem")), party: true, tags: ["kind", "pious"], start: "a", nodes: {
    a: { say: t("She lets you row. Past the point the water goes still and thick, and then there's a patch of sea that isn't moving at all: a wave standing up out of the black water like glass. Inside it, a man in a keeper's coat, mid-laugh, one hand raised to wave. \"Hello, love,\" Agnes says to him. \"I brought someone.\"", "Pozwala ci wiosłować. Za cyplem woda robi się nieruchoma i gęsta, a potem jest kawałek morza, który w ogóle się nie rusza: fala sterczy z czarnej wody jak szkło. W środku mężczyzna w płaszczu latarnika, w pół śmiechu, z ręką uniesioną do machania. „Cześć, kochany” — mówi do niego Agnes. — „Przyprowadziłam kogoś.”"), opts: [
      { text: t("How long has he been there?", "Jak długo on tam jest?"), go: "long" },
      { text: t("[Alteration] He's not just frozen. He can hear you.", "[Przemiana] On nie jest tylko zamarznięty. On cię słyszy."), check: { skill: "Alteration", dc: 45 }, ok: "hears", fail: "long" } ] },
    hears: { say: t("You press your palm to the ice and feel it: words, very slow, very far away. Not to you. To her. 'Stop. Coming. Agnes. Something. Eats. Every. Time.' Agnes takes her hand off the ice as if it were hot.", "Przykładasz dłoń do lodu i to czujesz: słowa, bardzo powolne, bardzo dalekie. Nie do ciebie. Do niej. „Przestań. Przychodzić. Agnes. Coś. Je. Za każdym. Razem.” Agnes odrywa rękę od lodu, jakby był gorący."), opts: [
      { text: t("Something is feeding on your visits.", "Coś żeruje na twoich wizytach."), go: "thief" } ] },
    long: { say: t("\"Six years. The night of the storm he rowed out to fix the lamp on the point, and the sea just... stopped. With him in it.\" She smiles at the glass. \"He's laughing at something I said. I said it six years ago. I come to hear the end of the joke.\"", "„Sześć lat. W noc sztormu popłynął naprawić lampę na cyplu, a morze po prostu... stanęło. Z nim w środku.” Uśmiecha się do szkła. „Śmieje się z czegoś, co powiedziałam. Powiedziałam to sześć lat temu. Przychodzę usłyszeć koniec dowcipu.”"), opts: [
      { text: t("Agnes, your hair. What happens each time you come?", "Agnes, twoje włosy. Co się dzieje za każdym razem, gdy przychodzisz?"), go: "thief" } ] },
    thief: { say: t("Something grey moves behind the glass, behind him, the shape of a man with nothing in its face. It's been leaning close to the wave every night she sits here, drinking in the moments she spends. Agnes's breath smokes. \"It's been here all along,\" she whispers. \"Hasn't it.\"", "Coś szarego rusza się za szkłem, za nim, kształt człowieka bez niczego w twarzy. Co noc, gdy ona tu siedzi, nachyla się do fali i spija chwile, które ona tu spędza. Oddech Agnes paruje. „Było tu cały czas” — szepcze. — „Prawda?”"), opts: [
      end("Row back. I'll deal with it tonight.", "Wiosłuj z powrotem. Zajmę się tym dziś w nocy.", { do: [{ flag: "nc_sqlh_seen" }] }) ] },
  } });
  R("nc_sqlh_letgo", { who: who(t("Agnes", "Agnes"), t("the lighthouse, Solitude", "latarnia, Samotnia")), party: true, tags: ["kind", "pious"], start: "a", nodes: {
    a: { say: t("Agnes is sitting at the top of the dark lighthouse, the lamp unlit. \"He told me to stop coming. Six years he's been telling me, and I couldn't hear it over the joke.\" She turns the wick over in her fingers. \"If I stop lighting the lamp, I stop rowing out. That's how it'll work.\"", "Agnes siedzi na szczycie ciemnej latarni, lampa niezapalona. „Kazał mi przestać przychodzić. Sześć lat mi to mówił, a ja nie słyszałam przez ten dowcip.” Obraca knot w palcach. „Jeśli przestanę zapalać lampę, przestanę wypływać. Tak to zadziała.”"), opts: [
      { text: t("Do you want to hear the end of the joke first?", "Chcesz najpierw usłyszeć koniec dowcipu?"), go: "joke" },
      { text: t("[Restoration] Let me take some of the cold out of you.", "[Przywracanie] Pozwól, że wyciągnę z ciebie trochę zimna."), check: { skill: "Restoration", dc: 40 }, ok: "warm", fail: "joke" } ] },
    warm: { say: t("Your hands warm her hands. A little colour comes back into her face, and with it, a little of the woman who said something so funny six years ago that her husband is still laughing. \"I told him,\" she says, \"that if he fell in, I'd marry the lamp.\"", "Twoje dłonie rozgrzewają jej dłonie. Na jej twarz wraca trochę koloru, a z nim trochę kobiety, która sześć lat temu powiedziała coś tak zabawnego, że mąż wciąż się śmieje. „Powiedziałam mu” — mówi — „że jak wpadnie do wody, to wyjdę za lampę.”"), opts: [
      { text: t("...That's terrible.", "...To okropne."), go: "joke" } ] },
    joke: { say: t("\"It was a terrible joke. He laughed anyway. He always laughed anyway.\" She laughs too, for the first time, and gives you the wick. \"Keep it. I'm going to sleep through a whole night. I'd forgotten you could.\"", "„To był okropny dowcip. I tak się śmiał. Zawsze się i tak śmiał.” Ona też się śmieje, pierwszy raz, i daje ci knot. „Zatrzymaj go. Prześpię całą noc. Zapomniałam, że tak można.”"), opts: [
      end("Sleep well, Agnes.", "Śpij dobrze, Agnes.", { do: [{ flag: "nc_sqlh_letgo" }] }) ] },
  } });
  NCQ.add("nc_sq_lighthouse", {
    name: t("The Lighthouse Keeper's Wife", "Żona latarnika"), giver: t("A dockhand, Solitude", "Dokers, Samotnia"), rec: [20, 21, 21],
    hook: { place: "Solitude", dlg: "nc_sqlh_hook", need: { flag: "nc_act2_done" }, lead: t("The lighthouse keeper's widow in Solitude rows out past the point every night and comes back colder each time.", "Wdowa po latarniku z Samotni co noc wypływa za cypel i za każdym razem wraca bardziej zmarznięta.") },
    stages: [
      { title: t("Past the Point", "Za cyplem"), night: true, text: t("Row out with Agnes after dark and see where she goes.", "Popłyń z Agnes po zmroku i zobacz, dokąd pływa."),
        obj: { talk: "Solitude", label: t("Row out with Agnes", "Popłyń z Agnes"), dlg: "nc_sqlh_boat", done: "nc_sqlh_seen" }, reward: { gold: 100 } },
      { title: t("The Thing Behind the Glass", "Coś za szkłem"), night: true, text: t("A Moment Thief has been feeding on every night Agnes spends with her frozen husband. Row out alone and end it.", "Złodziej Chwil żeruje na każdej nocy, którą Agnes spędza z zamarzniętym mężem. Popłyń {g:sam|sama} i skończ z tym."),
        obj: { talk: "Solitude", label: t("Row out alone", "Popłyń {g:sam|sama}"), fight: F(t("The Moment Thief of the Point", "Złodziej Chwil z cypla"), 205, 17, ["demon", "humanoid"], { hollow: "moment_thief",
          text: t("A grey shape with nothing in its face steps out of the glass wave and onto the water, which holds it.", "Szary kształt bez niczego w twarzy wychodzi ze szklanej fali na wodę, a woda go utrzymuje.") }),
          win: t("The Moment Thief comes apart like breath on a cold window. Behind it, inside the wave, the keeper's raised hand is finally, very slowly, finishing its wave.", "Złodziej Chwil rozpływa się jak oddech na zimnej szybie. Za nim, w fali, uniesiona ręka latarnika w końcu, bardzo powoli, kończy machać.") },
        reward: { gold: 280 } },
      { title: t("The End of the Joke", "Koniec dowcipu"), text: t("Climb the lighthouse and tell Agnes.", "Wejdź na latarnię i powiedz Agnes."),
        obj: { talk: "Solitude", label: t("Climb the lighthouse", "Wejdź na latarnię"), dlg: "nc_sqlh_letgo", done: "nc_sqlh_letgo" },
        reward: { gold: 200, items: ["tk_nc_keeper_lamp"] } },
    ],
    done: () => (pl() ? "Latarnia w Samotni zostaje ciemna. Nikt w porcie się nie skarży. Agnes śpi do południa." : "Solitude's lighthouse stays dark. Nobody in the harbour complains. Agnes sleeps until noon."),
  });

  // ---------------------------------------------------------------- 3. The Icebreaker (#47)
  const VIG = t("Captain Vigdis Ormsdottir", "Kapitan Vigdis Ormsdottir");
  R("nc_sqib_hook", { who: who(t("A whaler", "Wielorybnik"), t("Rime Landing", "Szronowe Nabrzeże")), party: true, tags: ["sea"], start: "a", nodes: {
    a: { say: t("You came in on a ship? Lucky. There's one out past the Candle that's been stuck in the ice since first snow. We rowed out with bread. The crew were boys when they sailed. They're grandfathers now. A week. One week.", "Przypłynąłeś statkiem? {g:Szczęściarz|Szczęściara}. Za Świecą jest jeden, który tkwi w lodzie od pierwszego śniegu. Popłynęliśmy z chlebem. Załoga to byli chłopcy, kiedy wypływali. Teraz to dziadkowie. Tydzień. Jeden tydzień."), opts: [
      end("I'll go and look.", "Pójdę zobaczyć.", { do: [go("nc_sq_icebreaker")] }), end("Not now.", "Nie teraz.") ] },
  } });
  R("nc_sqib_crew", { who: who(VIG, t("the Icebreaker", "Lodołamacz")), party: true, tags: ["sea", "crime"], start: "a", nodes: {
    a: { say: t("The deck is full of old men in young men's clothes, sleeves too short, belts too loose. They move slowly and don't talk. The captain is the only young face aboard: a woman of thirty with ice in her eyebrows. \"Welcome to the Icebreaker,\" she says. \"Don't stay long.\"", "Pokład jest pełen starców w ubraniach młodzieńców, rękawy za krótkie, pasy za luźne. Poruszają się powoli i nie rozmawiają. Kapitan to jedyna młoda twarz na pokładzie: kobieta koło trzydziestki ze szronem na brwiach. „Witaj na Lodołamaczu” — mówi. — „Nie zostawaj długo.”"), opts: [
      { text: t("Why are you the only one who didn't age?", "Czemu ty jedna się nie zestarzałaś?"), go: "why" },
      { text: t("[Speech] Show me the ship's log.", "[Retoryka] Pokaż mi dziennik okrętowy."), check: { skill: "Speech", dc: 50 }, ok: "log", fail: "why" } ] },
    log: { say: t("She hands it over without a word. The last entry in her young hand: 'The ice took the stern. I made a deal with the cold. Sold. Ship saved.' Every entry after it is in an old man's handwriting. Her first mate's.", "Podaje go bez słowa. Ostatni wpis jej młodą ręką: „Lód wziął rufę. Zawarłam układ z zimnem. Sprzedane. Statek uratowany”. Każdy wpis potem jest pismem starca. Jej pierwszego oficera."), opts: [
      { text: t("You sold their years.", "Sprzedałaś ich lata."), go: "sold" } ] },
    why: { say: t("\"Because I'm the captain.\" She won't look at her crew. Behind her, the old first mate keeps writing in the ship's log with a shaking hand. \"Because it was my deal.\"", "„Bo jestem kapitanem.” Nie patrzy na załogę. Za nią stary pierwszy oficer pisze drżącą ręką w dzienniku okrętowym. „Bo to był mój układ.”"), opts: [
      { text: t("What deal?", "Jaki układ?"), go: "sold" } ] },
    sold: { say: t("\"The ship was going down. Forty lives. A voice in the frost offered me a trade: their years for the ship. Forty years each, and nobody drowns.\" Her voice cracks. \"I thought it meant later. I thought it meant at the end. And there are still grey things coming every night to collect what's left.\"", "„Statek szedł na dno. Czterdzieści żyć. Głos w mrozie zaproponował mi wymianę: ich lata za statek. Po czterdzieści lat każdy, i nikt nie tonie.” Głos jej się łamie. „Myślałam, że to znaczy później. Myślałam, że to znaczy na końcu. A co noc wciąż przychodzą szare rzeczy, żeby zebrać resztę.”"), opts: [
      end("Then tonight they meet me.", "To dziś w nocy spotkają mnie.", { do: [{ flag: "nc_sqib_truth" }, { item: "nc_icebreaker_log" }] }) ] },
  } });
  R("nc_sqib_end", { who: who(VIG, t("the Icebreaker", "Lodołamacz")), party: true, tags: ["sea", "law"], start: "a", nodes: {
    a: { say: t("Dawn on the ice. The crew are still old: what's been taken stays taken. But nobody's coming to collect any more. They're standing around their captain in a ring, very quiet, waiting to hear what you'll say.", "Świt na lodzie. Załoga wciąż jest stara: co zabrane, to zabrane. Ale nikt już nie przyjdzie niczego zbierać. Stoją w kręgu wokół swojej kapitan, bardzo cicho, czekając, co powiesz."), opts: [
      { text: t("She saved your lives. It cost too much. Both are true.", "Uratowała wam życie. Kosztowało to za dużo. Jedno i drugie jest prawdą."), go: "both" },
      { text: t("This is between her and you. Decide together.", "To sprawa między nią a wami. Zdecydujcie razem."), go: "crew" } ] },
    both: { say: t("The old first mate laughs, a cracked, young man's laugh. \"Forty years older in a week, and alive. My grandmother only lived to forty and called it a long life.\" He takes the captain's hand. \"Sail us home, girl. Slowly. We're old.\"", "Stary pierwszy oficer się śmieje, pękniętym śmiechem młodego człowieka. „O czterdzieści lat starszy w tydzień, i żyję. Moja babka dożyła ledwie czterdziestki i mówiła, że to długie życie.” Bierze kapitan za rękę. „Zabierz nas do domu, dziewczyno. Powoli. Jesteśmy starzy.”"), opts: [
      end("Fair winds.", "Pomyślnych wiatrów.", { do: [{ flag: "nc_sqib_done" }] }) ] },
    crew: { say: t("They talk for an hour in low voices. At the end, the captain takes off her captain's coat and puts it on the first mate's shoulders. \"He gives the orders now,\" she says. \"I'll scrub the deck. For forty years, if that's what it takes.\"", "Rozmawiają przez godzinę ściszonymi głosami. Na koniec kapitan zdejmuje płaszcz kapitański i zarzuca go na ramiona pierwszego oficera. „Teraz on wydaje rozkazy” — mówi. — „Ja będę szorować pokład. Przez czterdzieści lat, jeśli trzeba.”"), opts: [
      end("Fair winds.", "Pomyślnych wiatrów.", { do: [{ flag: "nc_sqib_done" }] }) ] },
  } });
  NCQ.add("nc_sq_icebreaker", {
    name: t("The Icebreaker", "Lodołamacz"), giver: t("A whaler, Rime Landing", "Wielorybnik, Szronowe Nabrzeże"), rec: [34, 35, 35],
    hook: { place: "Rime Landing", dlg: "nc_sqib_hook", need: { flag: "nc5_ship" }, lead: t("A ship has been stuck in the ice past Candle Isle since first snow. Its crew of boys are grandfathers now. It took a week.", "Za Wyspą Świecy od pierwszego śniegu w lodzie tkwi statek. Jego załoga chłopców to teraz dziadkowie. Zajęło to tydzień.") },
    stages: [
      { title: t("Forty Years in a Week", "Czterdzieści lat w tydzień"), text: t("Cross the ice to the Icebreaker and find out what happened to its crew.", "Przejdź po lodzie do Lodołamacza i dowiedz się, co stało się z załogą."),
        obj: { talk: "The Icebreaker", label: t("Board the Icebreaker", "Wejdź na pokład Lodołamacza"), dlg: "nc_sqib_crew", done: "nc_sqib_truth" }, reward: { gold: 140 } },
      { title: t("The Collectors of Years", "Zbieracze lat"), night: true, text: t("Moment Thieves come every night to take what's left of the crew's years. Be on deck when they come.", "Złodzieje Chwil przychodzą co noc po to, co zostało z lat załogi. Bądź na pokładzie, kiedy przyjdą."),
        obj: { talk: "The Icebreaker", label: t("Stand watch on deck", "Pełnij wachtę na pokładzie"), fight: F(t("Moment Thieves", "Złodzieje Chwil"), 295, 21.5, ["demon", "humanoid"], { hollow: "moment_thief",
          text: t("Grey shapes climb over the rail without making a sound, each carrying an hourglass with the sand running upward.", "Szare kształty bezgłośnie przełażą przez reling, każdy niesie klepsydrę, w której piasek sypie się w górę.") }),
          allies: [[VIG, 9]],
          win: t("The last hourglass shatters on the deck. Sand runs out of it across the ice: forty years of somebody's time, and nobody to give it back to. It blows away.", "Ostatnia klepsydra roztrzaskuje się na pokładzie. Piasek wysypuje się na lód: czterdzieści lat czyjegoś czasu, i nie ma komu go oddać. Wiatr go rozwiewa.") },
        reward: { gold: 360 } },
      { title: t("The Captain's Due", "Należność kapitan"), text: t("The crew want to hear what you think should happen to their captain.", "Załoga chce usłyszeć, co według ciebie powinno spotkać ich kapitan."),
        obj: { talk: "The Icebreaker", label: t("Speak to the crew", "Przemów do załogi"), dlg: "nc_sqib_end", done: "nc_sqib_done" },
        reward: { gold: 300, items: ["tk_nc_icebreaker_compass"] } },
    ],
    done: () => (pl() ? "Lodołamacz wyrywa się z lodu i powoli, bardzo powoli, płynie na południe. Ktoś na pokładzie fałszywie śpiewa szantę." : "The Icebreaker breaks out of the ice and sails south, slowly, very slowly. Somebody on deck is singing a shanty off-key."),
  });

  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("npc-hrefna", { size: "512×512", file: "npc-hrefna.webp", what: "Captain Hrefna Saltjaw: broad Nord sea-captain woman, a homemade councillor's chain she bites, weathered grin, washing lines and masts behind", where: "nc_side_act5.js talks nc_sqpm_*" });
    ARTTODO.add("npc-agnes", { size: "512×512", file: "npc-agnes.webp", what: "Agnes, the lighthouse keeper's widow: small old woman with hair gone white overnight, rowing boat, a glass wave in the dark behind her with a laughing man inside", where: "nc_side_act5.js talks nc_sqlh_*" });
    ARTTODO.add("npc-vigdis", { size: "512×512", file: "npc-vigdis.webp", what: "Captain Vigdis Ormsdottir: young Nord captain with frost in her eyebrows, surrounded by an aged crew in boys' clothes on an ice-locked ship", where: "nc_side_act5.js talks nc_sqib_*" });
  }
})();
