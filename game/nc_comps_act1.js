/* nc_comps_act1.js: the companions Act I introduces (CAMPAIGN2.md §7.1, roster 1, 3, 7, 13). [OURS] Hidden behind CAMPAIGN2.
   One at a time, real followers (followers2.js), knocked down never killed. Each has a meeting talk, banter (road, town,
   inn, fights, places, weather), pair lines with the others for co-op, a personal saga with a signature move, saga gear and
   a keepsake trinket. Polish is written for the companion's own voice; lines aimed at the hero avoid gendered forms.
   - Brenna Oakhollow (Gate Warden; joins after Act I step 3) · saga "The Door She Left Open" (redemption)
   - Odalys Varn (court wizard; joins after Act I step 7) · saga "Letters to Nobody" (love)
   - Saska Whitepaw (Khajiit caravan rider; rival first: robs you in Whiterun) · saga "The Pawned Caravan" (love)
   - Torbjorn Half-Mad (scholar, twenty years inside a gate; found after the Masquerade) · saga "A Daughter Grown" (family) */
(() => {
  if (typeof COMPANIONS === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const BRENNA = t("Brenna Oakhollow", "Brenna Dębowa Dziupla"), ODALYS = t("Odalys Varn", "Odalys Varn"), SASKA = t("Saska Whitepaw", "Saska Białołapa"), TORB = t("Torbjorn Half-Mad", "Torbjorn Półszalony");

  // ---------------------------------------------------------------- meeting talks (registered before def, so they're kept)
  R("nc_brenna_meet", { who: { name: BRENNA, comp: "nc_brenna" }, tags: ["meet"], start: "a", nodes: {
    a: { say: t("Gates don't close themselves. I could use someone who doesn't scream.", "Wyrwy same się nie zamkną. Przyda mi się ktoś, kto nie krzyczy."), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_brenna" }], end: true },
      { text: t("Why do you do this?", "Czemu to robisz?"), go: "why" }, end("Not now.", "Nie teraz.") ] },
    why: { say: t("Because I once didn't. Ask me again when you've earned the answer.", "Bo kiedyś tego nie zrobiłam. Zapytaj znowu, kiedy zasłużysz na odpowiedź."), opts: [{ text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_brenna" }], end: true }, end("Not now.", "Nie teraz.")] },
  } });
  R("nc_odalys_meet", { who: { name: ODALYS, comp: "nc_odalys" }, tags: ["meet", "magic"], start: "a", nodes: {
    a: { say: t("The Jarl says I need fresh air. I say I need a subject. You'll do for both.", "Jarl mówi, że potrzebuję świeżego powietrza. Ja mówię, że potrzebuję obiektu badań. Nadajesz się do obu."), opts: [
      { text: t("A subject?", "Obiektu badań?"), go: "sub" }, { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_odalys" }], end: true }, end("Not now.", "Nie teraz.") ] },
    sub: { say: t("You walked into a gate and came out the same shape. Do you know how rare that is? I'm taking notes.", "{g:Wszedłeś|Weszłaś} w wyrwę i {g:wyszedłeś|wyszłaś} w tym samym kształcie. Wiesz, jakie to rzadkie? Robię notatki."), opts: [{ text: t("Fine. Come along.", "Dobra. Chodź."), do: [{ recruit: "nc_odalys" }], end: true }, end("Not now.", "Nie teraz.")] },
  } });
  R("nc_saska_meet", { who: { name: SASKA, comp: "nc_saska" }, tags: ["meet", "theft"], start: "a", nodes: {
    a: { say: t("Nice purse. Well. It was.", "Ładna sakiewka. No. Była."), opts: [
      { text: t("[Pickpocket] Lift it back while she gloats.", "[Kieszonkostwo] Odbierz ją, gdy się chełpi."), check: { skill: "Pickpocket", dc: 30 }, ok: "won", fail: "lost" },
      { text: t("[Speech] You're bad at this. You stopped to talk.", "[Retoryka] Kiepsko ci to idzie. Zatrzymujesz się, żeby gadać."), check: { skill: "Speech", dc: 30 }, ok: "won", fail: "lost" },
      { text: t("Keep it. You look like you need it more.", "Zatrzymaj ją. Wyglądasz, jakby ci była bardziej potrzebna."), go: "need" } ] },
    won: { say: t("Ha! Saska likes you. Saska also needs a friend with quick hands. Long story. A sad one, with a wagon.", "Ha! Saska cię lubi. Saska potrzebuje też przyjaciela o szybkich rękach. Długa historia. Smutna, z wozem."), opts: [{ text: t("Tell me on the road.", "Opowiesz w drodze."), do: [{ recruit: "nc_saska" }, { loyal: ["nc_saska", 5] }], end: true }, end("Not now.", "Nie teraz.")] },
    lost: { say: t("Too slow! Saska keeps the purse... and you, if you want. Saska needs someone to watch her back.", "Za wolno! Saska zatrzymuje sakiewkę... i ciebie, jeśli chcesz. Saska potrzebuje kogoś, kto popilnuje jej pleców."), do: [{ gold: -25 }], opts: [{ text: t("Fine. Come along.", "Dobra. Chodź."), do: [{ recruit: "nc_saska" }], end: true }, end("Not now.", "Nie teraz.")] },
    need: { say: t("...Saska did not expect that. Saska is sorry. A little. Her caravan was sold out from under her.", "...Tego Saska się nie spodziewała. Saskę to trochę gryzie. Sprzedano jej karawanę spod łap."), do: [{ loyal: ["nc_saska", 10] }], opts: [{ text: t("Then come with me.", "To chodź ze mną."), do: [{ recruit: "nc_saska" }], end: true }, end("Not now.", "Nie teraz.")] },
  } });
  R("nc_torb_meet", { who: { name: TORB, comp: "nc_torb" }, tags: ["meet", "magic"], start: "a", nodes: {
    a: { say: t("Is it still the year of the long rains? No? How many years? ...Don't tell me. Don't open that door either.", "Czy to wciąż rok długich deszczów? Nie? Ile lat minęło? ...Nie mów. I nie otwieraj tych drzwi."), opts: [
      { text: t("You were in the Masquerade.", "Byłeś na Maskaradzie."), go: "masq" } ] },
    masq: { say: t("Twenty years of one dance. My shoes are older than some of your friends. I know doors now. All of them.", "Dwadzieścia lat jednego tańca. Moje buty są starsze niż niektórzy twoi znajomi. Znam teraz drzwi. Wszystkie."), opts: [
      { text: t("Come with me. I could use someone who knows doors.", "Chodź ze mną. Przyda mi się ktoś, kto zna drzwi."), do: [{ recruit: "nc_torb" }], end: true }, end("Rest first.", "Najpierw odpocznij.") ] },
  } });

  // ---------------------------------------------------------------- saga talks
  R("nc_brenna_s1", { who: { name: BRENNA, comp: "nc_brenna" }, party: true, tags: ["saga"], start: "a", nodes: {
    a: { say: t("Eight years ago a gate opened above Greenspring Hollow. My boy was inside. I held it open to get him out.", "Osiem lat temu nad Jarem Zielone Źródło otworzyła się wyrwa. Mój chłopak był w środku. Trzymałam ją otwartą, żeby go wyciągnąć."), opts: [{ text: t("And?", "I?"), go: "b" }] },
    b: { say: t("He came out. The village didn't. Nineteen houses. I'd like to see the place. With someone.", "On wyszedł. Wioska nie. Dziewiętnaście domów. Chciałabym zobaczyć to miejsce. Z kimś."), opts: [end("Let's go together.", "Chodźmy razem.", { do: [{ saga: ["nc_brenna", 1] }, { loyal: ["nc_brenna", 5] }] }), end("Not yet.", "Jeszcze nie.")] },
  } });
  R("nc_brenna_s2", { who: { name: t("A young Warden", "Młody Strażnik"), title: t("Greenspring Hollow", "Jar Zielone Źródło") }, party: true, tags: ["saga"], start: "a", nodes: {
    a: { say: t("You're Oakhollow? The one who held the gate? My captain says you're a legend. I'm from here, you know. Was.", "To ty jesteś Dębowa Dziupla? Ta, która trzymała wyrwę? Mój kapitan mówi, że jesteś legendą. Jestem stąd, wiesz. Byłem."), opts: [{ text: t("Brenna, look at him.", "Brenno, spójrz na niego."), go: "b" }] },
    b: { say: t("\"That's my son,\" Brenna whispers. \"He doesn't know it was me who chose. And I won't tell him today.\"", "„To mój syn” — szepcze Brenna. — „Nie wie, że to ja wybrałam. I dziś mu nie powiem.”"), opts: [end("Then tell him when you're ready.", "To powiesz mu, gdy będziesz gotowa.", { do: [{ saga: ["nc_brenna", 3] }, { loyal: ["nc_brenna", 10] }] })] },
  } });
  R("nc_odalys_s1", { who: { name: ODALYS, comp: "nc_odalys" }, party: true, tags: ["saga", "magic"], start: "a", nodes: {
    a: { say: t("I write to a man in Riverwood every week. He doesn't answer. A Smiler wore his face for a year, and when it left, I left with it.", "Co tydzień piszę do mężczyzny z Rzecznej Puszczy. Nie odpisuje. Przez rok jego twarz nosił Uśmiechacz, a kiedy odszedł, zabrał też mnie."), opts: [{ text: t("Out of his memory.", "Z jego pamięci."), go: "b" }] },
    b: { say: t("Out of his memory. I'd like to see him once. From far away. For science.", "Z jego pamięci. Chciałabym go raz zobaczyć. Z daleka. Dla nauki."), opts: [end("For science. Let's go.", "Dla nauki. Chodźmy.", { do: [{ saga: ["nc_odalys", 1] }, { loyal: ["nc_odalys", 5] }] }), end("Later.", "Później.")] },
  } });
  R("nc_odalys_s2", { who: { name: t("Joran", "Joran"), title: t("carpenter, Riverwood", "cieśla, Rzeczna Puszcza") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("Can I help you, miss? You look like someone I... no. Sorry. I have a box of letters I never sent. To a woman I keep dreaming about.", "Mogę w czymś pomóc, pani? Wygląda pani jak ktoś, kogo... nie. Przepraszam. Mam skrzynkę listów, których nigdy nie wysłałem. Do kobiety, która mi się śni."), opts: [{ text: t("Odalys?", "Odalys?"), go: "b" }] },
    b: { say: t("Odalys takes one letter, reads the first line, and laughs and cries at once. \"He spells my name wrong. He always did.\"", "Odalys bierze jeden list, czyta pierwszą linijkę i śmieje się i płacze naraz. „Źle pisze moje imię. Zawsze pisał.”"), opts: [end("Stay a while.", "Zostań na chwilę.", { do: [{ saga: ["nc_odalys", 3] }, { loyal: ["nc_odalys", 10] }] })] },
  } });
  R("nc_saska_s1", { who: { name: SASKA, comp: "nc_saska" }, party: true, tags: ["saga", "greed"], start: "a", nodes: {
    a: { say: t("Saska's betrothed sold her caravan to men who pay in burning gold. The wagons are at Darkwater Crossing. Saska wants them back. And maybe him. Maybe.", "Narzeczony Saski sprzedał jej karawanę ludziom, którzy płacą płonącym złotem. Wozy stoją w Czarnym Ruczaju. Saska chce je odzyskać. I może jego. Może."), opts: [end("Let's get your wagons.", "Odzyskajmy twoje wozy.", { do: [{ saga: ["nc_saska", 1] }] }), end("Later.", "Później.")] },
  } });
  R("nc_saska_s2", { who: { name: t("Rhazir", "Rhazir"), title: t("Saska's betrothed", "narzeczony Saski") }, party: true, tags: ["saga", "greed"], start: "a", nodes: {
    a: { say: t("Saska! I sold the wagons to pay your debts. You never knew you had debts, did you? The men with the gold made sure.", "Saska! Sprzedałem wozy, żeby spłacić twoje długi. Nie wiedziałaś, że je masz, prawda? Ludzie od złota tego dopilnowali."), opts: [{ text: t("Saska?", "Saska?"), go: "b" }] },
    b: { say: t("\"Saska is a fool,\" she says, and kisses him, and then takes back the lead wagon anyway.", "„Saska jest głupia” — mówi, całuje go, a potem i tak zabiera pierwszy wóz."), opts: [end("Of course she does.", "No jasne.", { do: [{ saga: ["nc_saska", 3] }, { loyal: ["nc_saska", 10] }] })] },
  } });
  R("nc_torb_s1", { who: { name: TORB, comp: "nc_torb" }, party: true, tags: ["saga"], start: "a", nodes: {
    a: { say: t("My daughter was six when I walked through that door. She'd be twenty-six. She lives in Rorikstead, they say. I'm too old-fashioned to knock.", "Moja córka miała sześć lat, kiedy przeszedłem przez te drzwi. Teraz miałaby dwadzieścia sześć. Podobno mieszka w Rorikstead. Jestem zbyt staromodny, żeby zapukać."), opts: [end("I'll knock for you.", "Zapukam za ciebie.", { do: [{ saga: ["nc_torb", 1] }] }), end("Later.", "Później.")] },
  } });
  R("nc_torb_s2", { who: { name: t("Ingeborg", "Ingeborg"), title: t("Rorikstead", "Rorikstead") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("A man in a twenty-year-old hat keeps staring at my door. Is he lost? He has my drawing. The one I made for my father.", "Mężczyzna w kapeluszu sprzed dwudziestu lat gapi się na moje drzwi. Zgubił się? Ma mój rysunek. Ten, który zrobiłam dla taty."), opts: [{ text: t("He is your father.", "To jest twój ojciec."), go: "b" }] },
    b: { say: t("...Then he's late for supper. Twenty years late. Come in, both of you, before it gets cold.", "...To spóźnił się na kolację. Dwadzieścia lat. Wejdźcie obaj, zanim wystygnie."), opts: [end("We'll come in.", "Wejdziemy.", { do: [{ saga: ["nc_torb", 3] }, { loyal: ["nc_torb", 10] }] })] },
  } });

  // ---------------------------------------------------------------- the companions
  COMPANIONS.def("nc_brenna", {
    name: BRENNA, short: t("Brenna", "Brenna"), race: "nord", sex: "f", arch: "warrior", cap: 60, hp: 175, dmg: 12, kit: ["iron_war_axe", "iron_shield", "steel_armor"],
    personality: t("A Gate Warden in her forties with burn-scarred hands. Stubborn and dry; counts gates closed out loud.", "Strażniczka Wyrw po czterdziestce, z poparzonymi dłońmi. Uparta i oschła; liczy zamknięte wyrwy na głos."),
    humour: [t("I made stew once. The Wardens still call it the Fourth Gate.", "Raz ugotowałam gulasz. Strażnicy do dziś nazywają go Czwartą Wyrwą."), t("Nine gates closed. Ten, if you count my cooking.", "Dziewięć zamkniętych wyrw. Dziesięć, jeśli liczyć moje gotowanie.")],
    likes: { brave: 2, law: 1, kind: 1 }, hates: { daedra: 2, cruel: 2, greed: 1 },
    yes: [t("Good. That's how a Warden does it.", "Dobrze. Tak robi Strażnik."), t("Huh. Not bad.", "Hm. Nieźle.")], no: [t("We don't do that. Not on my watch.", "Tak się nie robi. Nie na mojej warcie."), t("I'll pretend I didn't see that.", "Udam, że tego nie widziałam.")],
    recruit: { how: "quest", place: "Riverwood", need: { flag: "nc1_brenna_open" }, dlg: "nc_brenna_meet", hint: t("Brenna Oakhollow waits in Riverwood. She could use someone who doesn't scream.", "Brenna Dębowa Dziupla czeka w Rzecznej Puszczy. Przyda jej się ktoś, kto nie krzyczy.") },
    banter: {
      road: [t("Ten gates this year. Ten. It used to be one a decade.", "Dziesięć wyrw w tym roku. Dziesięć. Kiedyś była jedna na dekadę."), t("Hear that music? No? Good.", "Słyszysz tę muzykę? Nie? To dobrze."),
        t("Keep your eyes on faces. Anyone who smiles a beat late, you tell me.", "Patrz ludziom w twarze. Kto się uśmiecha o chwilę za późno, mówisz mi."), t("My hands? A door that was hotter than it looked.", "Moje ręce? Drzwi, które były gorętsze, niż wyglądały."),
        t("The lantern doesn't lie. People do. Doors do.", "Latarnia nie kłamie. Ludzie kłamią. Drzwi kłamią."), t("Walk faster. Ash snow means something's open nearby.", "Szybciej. Popielaty śnieg znaczy, że coś w pobliżu jest otwarte.")],
      town: [t("Count the exits. Always count the exits.", "Policz wyjścia. Zawsze licz wyjścia.")], inn: [t("One mead. Then I'm watching the door.", "Jeden miód. Potem pilnuję drzwi.")],
      camp: [t("I'll take first watch. I don't dream much anymore.", "Wezmę pierwszą wartę. Mało już śnię.")], win: [t("Still standing. Good.", "Wciąż stoimy. Dobrze.")], lose: [t("Up. Doors don't wait.", "Wstawaj. Drzwi nie czekają.")],
      loot: [t("Check it for ash before you pocket it.", "Sprawdź, czy nie ma na tym popiołu, zanim schowasz.")], gold: [t("Gold won't close a gate.", "Złoto nie zamknie wyrwy.")],
      kill: { demon: [t("Back where you came from.", "Wracaj, skąd przyszedłeś.")], undead: [t("Stay down.", "Leż.")], bandit: [t("Amateurs.", "Amatorzy.")] },
      weather: { snow: [t("If it turns grey, run.", "Jeśli zrobi się szary, uciekaj.")], fog: [t("Fog's when they come through. Stay close.", "We mgle przechodzą. Trzymaj się blisko.")] },
      place: { Riverwood: [t("Hilde's still setting two cups. I checked.", "Hilde wciąż stawia dwa kubki. Sprawdziłam.")], "Fort Greymoor": [t("Home, more or less. Mind the cellar.", "Dom, mniej więcej. Uważaj na piwnicę.")] },
      choice: { kind: [t("Soft heart. Keep it.", "Miękkie serce. Nie zgub go.")], cruel: [t("That's how gates get opened.", "Tak się otwiera wyrwy.")] },
    },
    interject: [{ tags: ["gate"], line: t("Gate-ash. I'd know it anywhere.", "Popiół z wyrwy. Poznam go wszędzie.") }, { tags: ["bribe"], line: t("Don't pay. Let the lantern do the talking.", "Nie płać. Niech latarnia przemówi.") }],
    pairs: {
      nc_odalys: [[t("You keep a jar with a smile in it.", "Trzymasz w słoju uśmiech."), t("And you keep a lantern that judges people. We all have hobbies.", "A ty latarnię, która ocenia ludzi. Każdy ma swoje hobby.")]],
      nc_saska: [[t("Your hand is in my pouch.", "Masz łapę w mojej sakwie."), t("Saska was checking it for ash. Very thorough.", "Saska sprawdzała, czy nie ma popiołu. Bardzo dokładnie.")]],
      nc_torb: [[t("You flinch at every door.", "Wzdrygasz się przy każdych drzwiach."), t("And you walk into them. Which of us is mad?", "A ty w nie wchodzisz. Kto z nas jest szalony?")]],
    },
    saga: { title: t("The Door She Left Open", "Drzwi, które zostawiła otwarte"), at: 55,
      stages: [
        { kind: "talk", dlg: "nc_brenna_s1", obj: t("Ask Brenna about her hands.", "Zapytaj Brennę o jej ręce."), text: t("She's been staring east all day.", "Cały dzień patrzy na wschód.") },
        { kind: "go", place: "Greenspring Hollow", obj: t("Go with Brenna to Greenspring Hollow.", "Idź z Brenną do Jaru Zielone Źródło."), text: t("Nineteen houses stood here once.", "Kiedyś stało tu dziewiętnaście domów.") },
        { kind: "talk", dlg: "nc_brenna_s2", obj: t("Talk to the young Warden at the ruins.", "Porozmawiaj z młodym Strażnikiem przy ruinach."), text: t("Someone is laying flowers on the stones.", "Ktoś kładzie kwiaty na kamieniach.") },
      ],
      ability: { name: t("Lantern Stand", "Postawa z Latarnią"), type: "guard", val: 0.2, desc: t("lifts her lantern: nothing catches you off guard, and you heal a fifth of your health", "unosi latarnię: nic cię nie zaskoczy, a ty leczysz piątą część zdrowia") },
      gear: { id: "nc_brenna_axe", item: { name: "Oakhollow's Lantern-Axe", pl: "Topór-Latarnia Dębowej Dziupli", slot: "weapon", hands: 1, skill: "One-Handed", damage: 13, weight: 13, value: 900 } } },
    keepsake: { id: "tk_nc_brennas_lantern", name: t("Keepsake: Brenna's Lantern", "Pamiątka: Latarnia Brenny"), desc: t("It never lies about doors, or faces.", "Nigdy nie kłamie w sprawie drzwi ani twarzy."), value: 400,
      pfx: [["dodge", 0.04, {}]], on: [{ ev: "intent", ch: 0.15, do: { stagger: true }, say: "the lantern catches its face" }] },
  });

  COMPANIONS.def("nc_odalys", {
    name: ODALYS, short: t("Odalys", "Odalys"), race: "breton", sex: "f", arch: "mage", cap: 60, hp: 120, dmg: 10, kit: ["mage_robes", "iron_dagger"],
    personality: t("Whiterun's ink-stained court wizard, with too many rings. Brilliant, rude, curious about everything Hollow. Keeps notes on you.", "Nadworna czarodziejka Białej Grani, poplamiona atramentem, z za dużą liczbą pierścieni. Błyskotliwa, niegrzeczna, ciekawa wszystkiego, co z Pustki. Robi o tobie notatki."),
    humour: [t("I've named the smile in my jar Ulf. He's a better listener than the Jarl.", "Nazwałam uśmiech w słoju Ulf. Słucha lepiej niż jarl."), t("Note to self: the subject walks into doors on purpose. Fascinating.", "Notatka: obiekt badań wchodzi w drzwi celowo. Fascynujące.")],
    likes: { magic: 2, careful: 1, kind: 1 }, hates: { cruel: 1, pious: 1, theft: 1 },
    yes: [t("Interesting choice. Writing it down.", "Ciekawy wybór. Zapisuję."), t("Good. Correct, even.", "Dobrze. Wręcz poprawnie.")], no: [t("That was stupid. I'm writing that down too.", "To było głupie. To też zapisuję."), t("Ugh.", "Fuj.")],
    recruit: { how: "quest", place: "Whiterun", need: { flag: "nc1_odalys_open" }, dlg: "nc_odalys_meet", hint: t("Odalys Varn says she needs fresh air, and a subject to study.", "Odalys Varn mówi, że potrzebuje świeżego powietrza i obiektu badań.") },
    banter: {
      road: [t("Did you know gates open more often near forgotten things? Old shrines, empty houses. I have charts.", "Wiedziałeś, że wyrwy częściej otwierają się przy zapomnianych rzeczach? Stare kapliczki, puste domy. Mam wykresy."),
        t("Walk on my left. My right side has the notebook.", "Idź po mojej lewej. Po prawej mam notatnik."), t("If I start humming a waltz, slap me.", "Jak zacznę nucić walca, daj mi w twarz."),
        t("The Hollow isn't a place. It's a hunger with a door.", "Pustka to nie miejsce. To głód z drzwiami."), t("Smilers can't do maths. Ask them to count, it's hilarious.", "Uśmiechacze nie umieją liczyć. Każ im liczyć, to jest przezabawne.")],
      town: [t("Too many faces. I'm checking them all.", "Za dużo twarzy. Sprawdzam wszystkie.")], inn: [t("Wine. And quiet. Mostly wine.", "Wino. I cisza. Głównie wino.")],
      camp: [t("Sit still, I'm sketching you. For science.", "Siedź spokojnie, szkicuję cię. Dla nauki.")], win: [t("Recorded. Splendid.", "Zapisane. Wspaniale.")], lose: [t("Ow. That goes in the margin.", "Au. To idzie na margines.")],
      loot: [t("Anything glowing is mine. For study.", "Wszystko, co świeci, jest moje. Do badań.")], gold: [t("Buy ink.", "Kup atrament.")],
      kill: { demon: [t("I'll want a sample of that.", "Poproszę próbkę.")], dwemer: [t("Gears! Bring me gears!", "Zębatki! Przynieś mi zębatki!")] },
      weather: { storm: [t("Lightning's just angry arithmetic.", "Błyskawica to po prostu zła arytmetyka.")], rain: [t("My notes!", "Moje notatki!")] },
      place: { Whiterun: [t("Home. The Jarl will want a report. He won't get one.", "Dom. Jarl będzie chciał raport. Nie dostanie.")], Riverwood: [t("...Let's not stop here long.", "...Nie zatrzymujmy się tu długo.")] },
      choice: { magic: [t("Finally, someone sensible.", "Nareszcie ktoś rozsądny.")] },
    },
    interject: [{ tags: ["magic"], line: t("Let me look. Don't touch anything.", "Daj mi spojrzeć. Niczego nie dotykaj.") }, { tags: ["story"], line: t("Write down exactly what they say. Exactly.", "Zapisz dokładnie, co mówią. Dokładnie.") }],
    pairs: {
      nc_brenna: [[t("Your lantern isn't magic, you know. I checked.", "Twoja latarnia nie jest magiczna. Sprawdziłam."), t("And yet it's been right every time.", "A jednak zawsze miała rację.")]],
      nc_torb: [[t("Twenty years inside a gate. May I interview you?", "Dwadzieścia lat w wyrwie. Mogę przeprowadzić z tobą wywiad?"), t("Only if you don't open any doors.", "Tylko jeśli nie otworzysz żadnych drzwi.")]],
      nc_saska: [[t("Give back my ring.", "Oddaj mój pierścień."), t("Which one? The mage has eleven.", "Który? Czarodziejka ma jedenaście.")]],
    },
    saga: { title: t("Letters to Nobody", "Listy do nikogo"), at: 55,
      stages: [
        { kind: "talk", dlg: "nc_odalys_s1", obj: t("Ask Odalys who she keeps writing to.", "Zapytaj Odalys, do kogo wciąż pisze."), text: t("She's sealing another letter she'll never send.", "Pieczętuje kolejny list, którego nie wyśle.") },
        { kind: "go", place: "Riverwood", obj: t("Go with Odalys to Riverwood.", "Idź z Odalys do Rzecznej Puszczy."), text: t("A carpenter named Joran lives by the mill.", "Przy młynie mieszka cieśla imieniem Joran.") },
        { kind: "talk", dlg: "nc_odalys_s2", obj: t("Talk to Joran.", "Porozmawiaj z Joranem."), text: t("He's carving a box. It's full of paper.", "Rzeźbi skrzynkę. Pełną papieru.") },
      ],
      ability: { name: t("Hollow Lens", "Soczewka Pustki"), type: "volley", val: 0.25, desc: t("reads the Hollow in your foes and burns it out of all of them at once", "odczytuje Pustkę we wrogach i wypala ją ze wszystkich naraz") },
      gear: { id: "nc_odalys_gloves", item: { name: "Varn's Ink-Stained Gloves", pl: "Poplamione atramentem rękawiczki Varn", slot: "hands", type: "light", armor: 4, weight: 1, value: 700, aenchant: { key: "spell:Destruction", mag: 12, name: "Fortify Destruction" } } } },
    keepsake: { id: "tk_nc_notebook_gates", name: t("Keepsake: Notebook of Gates", "Pamiątka: Notatnik wyrw"), desc: t("Odalys's notes. Half of them are about you.", "Notatki Odalys. Połowa jest o tobie."), value: 380,
      pfx: [["splash", 0.15, {}]], on: [{ ev: "cast", do: { mp: 6 }, say: "a margin note helps" }] },
  });

  COMPANIONS.def("nc_saska", {
    name: SASKA, short: t("Saska", "Saska"), race: "khajiit", sex: "f", arch: "thief", cap: 60, hp: 135, dmg: 11, kit: ["hunting_bow", "leather_armor", "iron_dagger"],
    personality: t("A Khajiit caravan rider with gold teeth and ten bracelets. A charming liar who sings, loses at cards, and gets too honest when drunk.", "Khajiitka z karawany, ze złotymi zębami i dziesięcioma bransoletami. Czarująca kłamczucha, śpiewa, przegrywa w karty i po alkoholu robi się zbyt szczera."),
    humour: [t("Saska is not a thief. Saska is an early inheritor.", "Saska nie jest złodziejką. Saska to wczesna spadkobierczyni."), t("Saska lost at cards again. On purpose. Strategy.", "Saska znowu przegrała w karty. Celowo. Strategia.")],
    likes: { theft: 1, greed: 1, kind: 1 }, hates: { law: 1, cruel: 2 },
    yes: [t("Saska approves!", "Saska pochwala!"), t("Ooh, clever.", "Ooo, sprytnie.")], no: [t("Saska is disappointed. Briefly.", "Saska jest rozczarowana. Na krótko."), t("Hmph.", "Hmf.")],
    recruit: { how: "quest", place: "Whiterun", need: { flag: "nc_act1:4" }, dlg: "nc_saska_meet", hint: t("A Khajiit with gold teeth has been eyeing purses in Whiterun. Yours, mostly.", "Khajiitka ze złotymi zębami przygląda się sakiewkom w Białej Grani. Głównie twojej.") },
    banter: {
      road: [t("Saska knows a song about this road. It has nine verses and they are all rude.", "Saska zna piosenkę o tej drodze. Ma dziewięć zwrotek i wszystkie są nieprzyzwoite."), t("This one counts bracelets when nervous. Saska is at seven.", "Ta tu liczy bransoletki, kiedy się denerwuje. Saska jest przy siódmej."),
        t("Caravans used to sing on this road. Now they whisper.", "Kiedyś karawany śpiewały na tej drodze. Teraz szepczą."), t("Burning gold is bad gold. Saska knows. Saska touched some.", "Płonące złoto to złe złoto. Saska wie. Saska dotknęła.")],
      town: [t("So many pockets, so little time.", "Tyle kieszeni, tak mało czasu.")], inn: [t("Cards? Saska will lose, of course. Ha. Ha.", "Karty? Saska oczywiście przegra. Ha. Ha.")],
      win: [t("Saska is magnificent!", "Saska jest wspaniała!")], lose: [t("Saska meant to fall. Tactical nap.", "Saska chciała upaść. Taktyczna drzemka.")], loot: [t("Shiny! Mine? Ours. Fine, yours.", "Błyszczy! Moje? Nasze. Dobra, twoje.")], gold: [t("Gold! Saska's tail is happy.", "Złoto! Ogon Saski się cieszy.")],
      kill: { demon: [t("Go back to your burning gold.", "Wracaj do swojego płonącego złota.")] },
      weather: { snow: [t("Saska's fur was not made for this.", "Futro Saski nie zostało do tego stworzone.")] },
      place: { Whiterun: [t("Saska knows a guard here. He owes Saska a song.", "Saska zna tu strażnika. Jest jej winien piosenkę.")] },
      choice: { theft: [t("Ha! Saska taught you that.", "Ha! Tego nauczyła cię Saska.")] },
    },
    interject: [{ tags: ["bribe"], line: t("Saska could just take it, you know.", "Saska mogłaby to po prostu zabrać.") }, { tags: ["greed"], line: t("Burning gold. Don't touch it.", "Płonące złoto. Nie dotykaj.") }],
    pairs: {
      nc_odalys: [[t("Saska returns the mage's ring. This one found it in Saska's pocket.", "Saska oddaje pierścień czarodziejki. Ta tu znalazła go w kieszeni Saski."), t("How generous of it to wander in there.", "Jak miło z jego strony, że tam zabłądził.")]],
      nc_torb: [[t("Your hat is very old. Saska could sell it as an antique.", "Twój kapelusz jest bardzo stary. Saska sprzedałaby go jako antyk."), t("I am the antique.", "To ja jestem antykiem.")]],
    },
    saga: { title: t("The Pawned Caravan", "Zastawiona karawana"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_saska_s1", obj: t("Ask Saska about the wagon in her story.", "Zapytaj Saskę o wóz z jej historii."), text: t("She's counting bracelets again.", "Znowu liczy bransoletki.") },
        { kind: "go", place: "Darkwater Crossing", obj: t("Go with Saska to Darkwater Crossing.", "Idź z Saską do Czarnego Ruczaju."), text: t("The wagons are there, painted gold.", "Wozy tam są, pomalowane na złoto.") },
        { kind: "talk", dlg: "nc_saska_s2", obj: t("Talk to the man by the wagons.", "Porozmawiaj z mężczyzną przy wozach."), text: t("He looks like he's been waiting for her.", "Wygląda, jakby na nią czekał.") },
      ],
      ability: { name: t("Quick Paws", "Szybkie Łapy"), type: "strike", val: 0.3, desc: t("darts in before anyone moves and strikes twice", "doskakuje, zanim ktokolwiek się ruszy, i uderza dwa razy") },
      gear: { id: "nc_saska_dagger", item: { name: "Pawnbroker's Kiss", pl: "Pocałunek Lichwiarza", slot: "weapon", hands: 1, skill: "One-Handed", damage: 9, weight: 3, value: 700 } } },
    keepsake: { id: "tk_nc_pawn_ticket", name: t("Keepsake: Pawn Ticket", "Pamiątka: Kwit zastawny"), desc: t("For one caravan, redeemed. Saska signed it with a paw print.", "Na jedną karawanę, wykupioną. Saska podpisała go odciskiem łapy."), value: 300,
      pfx: [["gold", 0.08, {}], ["bribe", 0.05, {}]] },
  });

  COMPANIONS.def("nc_torb", {
    name: TORB, short: t("Torbjorn", "Torbjorn"), race: "imperial", sex: "m", arch: "mage", cap: 60, hp: 115, dmg: 9, kit: ["mage_robes", "iron_dagger"],
    personality: t("An Imperial scholar who spent twenty years inside a gate, still in twenty-year-old fashion. Talks to himself, brilliant, terrified of doors.", "Cesarski uczony, który spędził dwadzieścia lat w wyrwie, wciąż w modzie sprzed dwudziestu lat. Mówi do siebie, genialny, panicznie boi się drzwi."),
    humour: [t("In my day, doors stayed where you put them.", "Za moich czasów drzwi zostawały tam, gdzie się je postawiło."), t("Is that what people wear now? Brave.", "Tak się teraz ubierają? Odważnie.")],
    likes: { careful: 2, magic: 1, kind: 1 }, hates: { daedra: 2, brave: 1 },
    yes: [t("Sensible. Very sensible.", "Rozsądnie. Bardzo rozsądnie.")], no: [t("Oh no. Oh no no.", "O nie. O nie, nie.")],
    recruit: { how: "quest", place: "Falkreath", need: { flag: "nc1_masq_won" }, dlg: "nc_torb_meet", hint: t("A man in twenty-year-old clothes stumbled out of the Masquerade near Falkreath.", "Mężczyzna w ubraniu sprzed dwudziestu lat wytoczył się z Maskarady koło Falkretu.") },
    banter: {
      road: [t("Twenty years of one waltz. I still count the steps when I walk.", "Dwadzieścia lat jednego walca. Wciąż liczę kroki, kiedy idę."), t("Don't knock. Never knock. Doors hear you.", "Nie pukaj. Nigdy nie pukaj. Drzwi cię słyszą."),
        t("They've moved the road. Or I've moved. Someone moved.", "Przesunęli drogę. Albo ja się przesunąłem. Ktoś się przesunął."), t("Bread costs how much now? Thieves. All of them.", "Ile teraz kosztuje chleb? Złodzieje. Wszyscy.")],
      town: [t("So many doors. Must we?", "Tyle drzwi. Musimy?")], inn: [t("I'll sit by the window. Windows are honest.", "Usiądę przy oknie. Okna są uczciwe.")],
      win: [t("Splendid! I didn't hide at all. Much.", "Wspaniale! Wcale się nie chowałem. Za bardzo.")], lose: [t("I'm fine. I've been worse. I've been a guest.", "Nic mi nie jest. Bywało gorzej. Bywałem gościem.")],
      kill: { demon: [t("That one danced with me for a year. Good riddance.", "Ten tańczył ze mną przez rok. Dobrze, że go nie ma.")] },
      place: { Falkreath: [t("I came out here. I'd rather not go back in.", "Tu wyszedłem. Wolałbym nie wracać do środka.")] },
    },
    interject: [{ tags: ["gate"], line: t("That door is wrong. Trust me. I know doors.", "Te drzwi są nie takie. Zaufaj mi. Znam drzwi.") }],
    pairs: {
      nc_brenna: [[t("You close doors for a living? I'd like to shake your hand.", "Zamykasz drzwi zawodowo? Chciałbym uścisnąć ci dłoń."), t("Careful. It's been in a lot of fires.", "Ostrożnie. Była w wielu pożarach.")]],
      nc_saska: [[t("Your bracelets are very loud.", "Twoje bransolety są bardzo głośne."), t("So are your trousers.", "Twoje spodnie też.")]],
    },
    saga: { title: t("A Daughter Grown", "Dorosła córka"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_torb_s1", obj: t("Ask Torbjorn about the drawing he keeps.", "Zapytaj Torbjorna o rysunek, który nosi przy sobie."), text: t("A child's drawing of a man in a big hat.", "Dziecięcy rysunek mężczyzny w wielkim kapeluszu.") },
        { kind: "go", place: "Rorikstead", obj: t("Go with Torbjorn to Rorikstead.", "Idź z Torbjornem do Rorikstead."), text: t("His daughter lives here now.", "Mieszka tu teraz jego córka.") },
        { kind: "talk", dlg: "nc_torb_s2", obj: t("Knock on her door for him.", "Zapukaj za niego do jej drzwi."), text: t("He won't touch the door.", "On nie dotknie drzwi.") },
      ],
      ability: { name: t("Door Sense", "Zmysł Drzwi"), type: "guard", val: 0.15, desc: t("knows where every way out is: he pulls you clear and you catch your breath", "wie, gdzie jest każde wyjście: odciąga cię na bok, a ty łapiesz oddech") },
      gear: { id: "nc_torb_hat", item: { name: "Twenty-Year-Old Hat", pl: "Kapelusz sprzed dwudziestu lat", slot: "head", type: "light", armor: 3, weight: 1, value: 500, aenchant: { key: "max:magicka", mag: 25, name: "Fortify Magicka" } } } },
    keepsake: { id: "tk_nc_daughters_drawing", name: t("Keepsake: Daughter's Drawing", "Pamiątka: Rysunek córki"), desc: t("A man in a big hat. Underneath, in a grown-up hand: \"Late, but home.\"", "Mężczyzna w wielkim kapeluszu. Pod spodem dorosłym pismem: „Spóźniony, ale w domu”."), value: 280,
      on: [{ ev: "turn", if: { hpBelow: 40 }, ch: 0.3, do: { healPct: 0.05 }, say: "you think of supper waiting" }] },
  });

  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Oakhollow's Lantern-Axe": "Topór-Latarnia Dębowej Dziupli", "Varn's Ink-Stained Gloves": "Poplamione atramentem rękawiczki Varn",
    "Pawnbroker's Kiss": "Pocałunek Lichwiarza", "Twenty-Year-Old Hat": "Kapelusz sprzed dwudziestu lat",
    "the lantern catches its face": "latarnia wyłapuje jego twarz", "a margin note helps": "pomaga notatka na marginesie", "you think of supper waiting": "myślisz o czekającej kolacji",
  });
})();
