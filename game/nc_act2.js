/* nc_act2.js: ACT II of the new campaign, "The Hungry Holds" (CAMPAIGN2.md §6.4). [OURS] Hidden behind CAMPAIGN2.
   One main path, 15 stages: the Reach (Ourgrim's rot), Hjaalmarch (Morthal swings to the Accord), the Pale (trolls keep
   memories in jars, first word of "the Quiet"), the Rift (a hooded order burns books), Morrowane's counting table (your page is
   blank) and the Larder Below under Markarth (Ourgrim's Steward, Mother Mawl). Act-end twist: the hooded order is the Ash
   Vigil; they open small gates on purpose, and Torvar, your guide out of Helgen, wears their ring.
   Starts when Act I ends (nc_act1's last stage starts "nc_act2").
   Built on nc_story.js (NCQ), talks through dialogue2.js, scenes through scenes.js, bosses through nc_bossphases.js.
   Flags other content reads: nc2_matron_deal (Prison Sisters opens), nc2_morthal_* (how Morthal swung), nc2_kaskar_spared
   (Kaskar can join), nc2_jars (Memory Jars opens), nc2_ottar_met (Ottar can join after the act), nc2_nilsa_free (Nilsa can
   join), nc2_lodge / nc2_trail_won / nc2_trail_collar (the hunters' lodge contract on the troll trail, story round 2), nc2_page_blank, nc2_mawl_won, nc2_vigil_named, nc2_torvar_ring, nc_act2_done. */
(() => {
  const t = NCQ.t;
  const F = NCQ.foe;
  const BRENNA = t("Brenna Oakhollow", "Brenna Dębowa Dziupla"), ODALYS = t("Odalys Varn", "Odalys Varn");
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title, comp) => ({ name, title, comp });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";

  // ---------------------------------------------------------------- foes
  const FOES = {
    gluttons: F(t("Miners Who Won't Stop Eating", "Górnicy, którzy nie przestają jeść"), 190, 15, ["demon", "humanoid"], { hollow: "glutton",
      text: t("Six miners at a table of raw silver ore. They're chewing it. Their bellies are empty.", "Sześciu górników przy stole z surową srebrną rudą. Żują ją. Ich brzuchy są puste.") }),
    councillor: F(t("The Councillor's Other Face", "Druga twarz radnego"), 230, 18, ["demon", "humanoid", "elite"], { hollow: "smiler",
      text: t("Councillor Hroki takes off his hat. Under it is the face of the Jarl's dead husband, smiling.", "Radny Hroki zdejmuje kapelusz. Pod nim jest twarz zmarłego męża jarlini, uśmiechnięta.") }),
    jarguards: F(t("Troll Jar-Keepers", "Trolle, strażnicy dzbanów"), 380, 22, ["beast", "troll"], {
      text: t("Two trolls stand in front of a wall of clay jars, arms spread, like parents in front of children.", "Dwa trolle stoją przed ścianą glinianych dzbanów z rozłożonymi ramionami, jak rodzice przed dziećmi.") }),
    burners: F(t("Hooded Book-Burners", "Zakapturzeni palacze ksiąg"), 170, 14, ["humanoid", "mage"], {
      text: t("Grey hoods, iron rings, a cart of books. They're not angry. They're careful. That's worse.", "Szare kaptury, żelazne pierścienie, wóz pełen ksiąg. Nie są wściekli. Są staranni. To gorzej.") }),
    tallymen: F(t("Tallymen of the Counting House", "Rachmistrze Domu Rachunków"), 225, 16, ["demon", "humanoid"], { hollow: "tallyman",
      text: t("Clerks without eyes look up from their ledgers. \"You're overdue,\" they say, all together.", "Urzędnicy bez oczu podnoszą wzrok znad ksiąg. „Zalegasz” — mówią wszyscy naraz.") }),
    mawl: F(t("Mother Mawl", "Matka Mawl"), 380, 22, ["demon", "humanoid", "elite"], { hollow: "glutton", boss: true, bossProf: "ncb_herald_ourgrim", epithet: "Steward of Ourgrim",
      text: t("\"Sit, sit, you look starved,\" says the vast woman at the head of the table. \"Everyone does. That's the nice thing about me.\"", "„Siadaj, siadaj, wyglądasz na {g:zagłodzonego|zagłodzoną}” — mówi ogromna kobieta u szczytu stołu. — „Wszyscy wyglądają. To we mnie najmilsze.”") }),
  };

  // ---------------------------------------------------------------- rewards
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_mawl_ladle: { name: "Mother Mawl's Ladle", slot: "weapon", hands: 1, skill: "One-Handed", damage: 15, weight: 12, value: 1800, unique: true,
      desc: "Iron, the size of a mace. Everything it hits feels a little hungrier afterwards.", enchant: { effect: "absorb", magnitude: 9, max_magnitude: 22, base_cost: 12, capacity: 1500 } },
    nc_vigil_ring: { name: "Grey Vigil Ring", slot: "misc", weight: 0, value: 50, quest: true, desc: "Iron, plain, warm. The inside is engraved with one word: WATCH." },
    nc_vigil_collar: { name: "Iron Collar from the Troll Trail", slot: "misc", weight: 0.5, value: 0, noTrade: true, quest: true, desc: "Off a grey wolf that was following Hob's Fall's trolls. Plain iron, warm, one word stamped inside: WATCH." },
    nc_blank_page: { name: "Your Own Page", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true, desc: "Torn from a ledger in the Counting House. Your name at the top. Nothing underneath." },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_gnawing_ring", name: "Artifact: Gnawing Ring", cat: "artifact", owner: "ourgrim", value: 2800,
      desc: "Mother Mawl wore it on her smallest finger. Each bite on the same foe goes a little deeper.",
      on: [{ ev: "hit", do: { dmgPct: 0.08 }, say: "the ring gnaws deeper" }] });
    TRINKETS.define({ id: "tk_nc_ever_plate", name: "Artifact: The Ever-Plate", cat: "artifact", owner: "ourgrim", value: 2400,
      desc: "A pewter plate from the Larder Below. Whatever you eat from it counts twice. It is never quite clean.",
      pfx: [["alch", 0.2, {}]], on: [{ ev: "heal", do: { healPct: 0.06 }, say: "the plate fills itself" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Mother Mawl's Ladle": "Chochla Matki Mawl", "Iron, the size of a mace. Everything it hits feels a little hungrier afterwards.": "Żelazo wielkości buzdyganu. Wszystko, w co trafi, robi się potem trochę głodniejsze.",
    "Grey Vigil Ring": "Szary pierścień Czuwania", "Iron, plain, warm. The inside is engraved with one word: WATCH.": "Żelazo, zwykłe, ciepłe. Od środka wygrawerowano jedno słowo: PILNUJ.",
    "Iron Collar from the Troll Trail": "Żelazna obroża z trollego tropu", "Off a grey wolf that was following Hob's Fall's trolls. Plain iron, warm, one word stamped inside: WATCH.": "Z szarego wilka, który szedł za trollami z Jaskini Hoba. Zwykłe żelazo, ciepłe, w środku wybite jedno słowo: PILNUJ.",
    "Grey wolf pack": "Wataha szarych wilków",
    "Your Own Page": "Twoja własna strona", "Torn from a ledger in the Counting House. Your name at the top. Nothing underneath.": "Wyrwana z księgi w Domu Rachunków. Twoje imię na górze. Pod spodem nic.",
    "Artifact: Gnawing Ring": "Artefakt: Gryzący Pierścień", "Mother Mawl wore it on her smallest finger. Each bite on the same foe goes a little deeper.": "Matka Mawl nosiła go na najmniejszym palcu. Każde ugryzienie tego samego wroga sięga trochę głębiej.",
    "the ring gnaws deeper": "pierścień gryzie głębiej",
    "Artifact: The Ever-Plate": "Artefakt: Wieczny Talerz", "A pewter plate from the Larder Below. Whatever you eat from it counts twice. It is never quite clean.": "Cynowy talerz ze Spiżarni w Dole. Co z niego zjesz, liczy się podwójnie. Nigdy nie jest całkiem czysty.",
    "the plate fills itself": "talerz sam się napełnia",
  });

  // ---------------------------------------------------------------- scenes (scenes.js shape)
  const SC = (def) => SCENEHOOK.define({ nc2: true, resume: true, ...def });
  SC({ id: "nc2_open", title: t("The Hungry Holds", "Głodne władztwa"), mood: "night", shots: [
    { kind: "still", art: "nc2-hand", paint: "fire", pan: "in", what: "Odalys's desk at night: the mask map beside a stack of ash-reports from every hold, the same careful Nordic hand on both",
      lines: [t("Odalys has laid the mask's map beside every gate report the Wardens ever filed.", "Odalys położyła mapę z maski obok każdego raportu o wyrwach, jaki Strażnicy kiedykolwiek złożyli."),
        t("The same careful hand wrote three of them. All three came from the Reach.", "Trzy z nich napisała ta sama staranna ręka. Wszystkie trzy przyszły z Turni.")] },
    { kind: "card", title: t("Act II: The Hungry Holds", "Akt II: Głodne władztwa"), text: t("Rot in the silver. Lights in the marsh. Jars in the snow.", "Zgnilizna w srebrze. Światła na bagnach. Dzbany w śniegu.") },
  ] });
  SC({ id: "nc2_jars", title: t("The Jar Wall", "Ściana dzbanów"), mood: "dungeon", shots: [
    { kind: "still", art: "nc2-jars", paint: "cave", pan: "left", what: "A troll cave lined floor to ceiling with sealed clay jars, each faintly glowing, a troll in a cooking pot helmet standing guard",
      lines: [t("Hundreds of clay jars, stacked to the cave roof. Each one hums, very quietly, like someone humming to themselves.", "Setki glinianych dzbanów ułożonych aż po strop jaskini. Każdy cicho brzęczy, jakby ktoś nucił pod nosem."),
        t("Put your ear to one and you can hear a mother calling a child in for supper.", "Przyłóż ucho do jednego, a usłyszysz matkę wołającą dziecko na kolację.")] },
  ] });
  SC({ id: "nc2_table", title: t("The Counting Table", "Stół rachunkowy"), mood: "night", shots: [
    { kind: "still", art: "gate-morrowane", paint: "snow", pan: "in", what: "A clerk's counting table alone on an empty snowy road, coins stacked in neat columns, a ledger open, no one sitting there",
      lines: [t("A counting table in the middle of the road. Coins in neat columns. Shor's Stone has forty-one people; there are forty-one coins.", "Stół rachunkowy na środku drogi. Monety w równych słupkach. Skała Shora ma czterdzieści jeden mieszkańców; monet jest czterdzieści jeden."),
        t("The ledger is open at a page with your name on it.", "Księga jest otwarta na stronie z twoim imieniem.")] },
    { kind: "card", title: t("The Counting House", "Dom Rachunków"), text: t("Realm of Morrowane, Keeper of the Thousand Debts", "Królestwo Morrowane, Strażnika Tysiąca Długów") },
  ] });
  SC({ id: "nc2_larder", title: t("The Larder Below", "Spiżarnia w Dole"), mood: "dungeon", shots: [
    { kind: "still", art: "realm-larder", paint: "cave", pan: "out", sfx: "page", what: "Cellar below cellar below cellar, hooks and jars in shadow, a long banquet hall lit by tallow where the guests' chairs are empty and waiting",
      lines: [t("Under Markarth's lowest mine is a cellar. Under that, another. Under that, a banquet hall with a thousand empty chairs.", "Pod najniższą kopalnią Markartu jest piwnica. Pod nią następna. Pod nią sala bankietowa z tysiącem pustych krzeseł."),
        t("Every chair has a place card. One of them has your name.", "Każde krzesło ma wizytówkę. Na jednej jest twoje imię.")] },
    { kind: "card", title: t("The Larder Below", "Spiżarnia w Dole"), text: t("Realm of Ourgrim, the Gnawing King", "Królestwo Ourgrima, Gryzącego Króla") },
  ] });
  SC({ id: "nc2_end", title: t("End of Act II", "Koniec aktu II"), mood: "night", shots: [
    { kind: "rig", paint: "night", ground: 0.86, actors: [{ who: "party", x: 0.24 }, { who: "npc", name: t("Torvar", "Torvar"), x: 0.74, flip: true, moves: [{ at: 400, dur: 1400, to: 0.6, pose: "walk" }] }],
      lines: [t("The door of Fort Greymoor opens. A broad man with a notched ear stands in the snow, the man who walked you out of Helgen.", "Drzwi Fortu Szara Przystań otwierają się. W śniegu stoi barczysty mężczyzna z naciętym uchem, ten, który wyprowadził cię z Helgen."),
        t("On his hand: a plain iron ring. WATCH.", "Na jego dłoni: zwykły żelazny pierścień. PILNUJ.")] },
    { kind: "map", cam: [{ at: 0, x: 0.5, y: 0.5, z: 1.2 }, { at: 3200, x: 0.5, y: 0.55, z: 1.6 }], land: true,
      fx: [{ type: "tint", color: "70,70,80", a: [0, 0.3], at: 0, to: 3200 },
        { type: "pin", at: [0.0629, 0.5], label: t("Markarth", "Markart"), t0: 400 },
        { type: "pin", at: [0.3931, 0.2858], label: t("Morthal", "Morthal"), t0: 900 },
        { type: "pin", at: [0.5655, 0.1464], label: t("Dawnstar", "Gwiazda Zaranna"), t0: 1400 },
        { type: "pin", at: [0.9102, 0.8548], label: t("Riften", "Pęknina"), t0: 1900 }],
      lines: [t("Small gates, opened on purpose. Villages fed to the Princes, to keep them away from something buried.", "Małe wyrwy, otwierane celowo. Wioski rzucane Książętom na pożarcie, żeby trzymać ich z dala od czegoś zakopanego."),
        t("The Ash Vigil has been watching the north for a thousand years. One of them has been watching you.", "Popielne Czuwanie pilnuje północy od tysiąca lat. Jeden z nich pilnował ciebie.")] },
    { kind: "card", title: t("End of Act II: The Hungry Holds", "Koniec aktu II: Głodne władztwa"), text: t("Something is buried under the north. Someone wants it to stay that way.", "Coś jest zakopane pod północą. Ktoś chce, żeby tak zostało.") },
  ] });

  // ---------------------------------------------------------------- talks
  // 0 · a hand you know: Odalys compares the handwriting
  R("nc2_hand", { who: who(ODALYS, t("court wizard of Whiterun", "nadworna czarodziejka Białej Grani")), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: t("Three gate reports in the same hand as the mask's map. All from the Reach. All signed by a mine foreman in Markarth.", "Trzy raporty o wyrwach tym samym pismem co mapa z maski. Wszystkie z Turni. Wszystkie podpisane przez sztygara z Markartu."), opts: [
      { text: t("So the foreman opens the gates?", "Więc to sztygar otwiera wyrwy?"), go: "no" },
      { text: t("[Illusion] Check the ink. Was it written by the same hand, or made to look it?", "[Iluzja] Sprawdź atrament. Pisała to ta sama ręka, czy ktoś to podrobił?"), check: { skill: "Illusion", dc: 35 }, ok: "ink", fail: "no" } ] },
    ink: { say: t("...Clever. Someone traced the foreman's signature. The reports are real; the name is borrowed. Like a face.", "...Sprytne. Ktoś odrysował podpis sztygara. Raporty są prawdziwe; nazwisko pożyczone. Jak twarz."), do: [{ flag: "nc2_ink_clue" }, { loyal: ["nc_odalys", 5] }], opts: [{ text: t("Then who?", "To kto?"), go: "no" }] },
    no: { say: t("The foreman's been dead a month. Starved, they say, at a full table. Markarth's mines are rotting from the inside. Go and see.", "Sztygar nie żyje od miesiąca. Zagłodził się, mówią, przy pełnym stole. Kopalnie Markartu gniją od środka. Idź i zobacz."), opts: [
      end("I'm going to the Reach.", "Jadę w Turnie.", { do: [{ flag: "nc2_hand" }] }) ] },
  } });
  // 1 · the rot in Markarth
  R("nc2_miners", { who: who(t("Nana Ildene", "Babcia Ildene"), t("miners' widow, Markarth", "wdowa po górniku, Markart")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("My Kolfinn eats from dawn to dark. Bread, salt, candle-ends. He's thinner every day. So are all the men in Left Hand Mine.", "Mój Kolfinn je od świtu do zmroku. Chleb, sól, ogarki świec. Codziennie jest chudszy. Jak każdy chłop z Kopalni Lewej Ręki."), opts: [
      { text: t("When did it start?", "Kiedy to się zaczęło?"), go: "when" },
      { text: t("[Alchemy] Let me smell his bread.", "[Alchemia] Daj mi powąchać jego chleb."), check: { skill: "Alchemy", dc: 30 }, ok: "bread", fail: "when" } ] },
    bread: { say: t("You sniff it and gag. Under the yeast: something sweet and rotten, like fruit left in a cellar for a hundred years.", "Wąchasz i robi ci się niedobrze. Pod drożdżami: coś słodkiego i zgniłego, jak owoce zostawione w piwnicy na sto lat."), do: [{ flag: "nc2_rot_clue" }], opts: [{ text: t("When did it start?", "Kiedy to się zaczęło?"), go: "when" }] },
    when: { say: t("When they broke into an old tunnel under the silver seam. The men say it smells like a feast down there.", "Kiedy przebili się do starego tunelu pod żyłą srebra. Górnicy mówią, że pachnie tam jak na uczcie."), opts: [
      end("I'll go down.", "Zejdę tam.", { do: [{ flag: "nc2_miners" }] }) ] },
  } });
  // 3 · the hagraven matron's price
  R("nc2_matron", { who: who(t("Old Nettle", "Stara Pokrzywa"), t("hagraven matron, Hag Rock", "matrona wroniobab, Reduta Babiej Skały")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("Oh, it's the little door-closer. Sit. Don't eat anything. You'll have noticed the Gnawing King has guests in your mines.", "O, to ten mały zamykacz drzwi. Siadaj. Niczego nie jedz. Pewnie już zauważyłeś, że Gryzący Król ma gości w waszych kopalniach."), opts: [
      { text: t("You serve him.", "Służysz mu."), go: "serve" },
      { text: t("[Intimidate] Talk, or I burn your feathers.", "[Zastraszanie] Gadaj, albo spalę ci pióra."), check: { skill: "Speech", dc: 40, kind: "intimidate" }, ok: "truth", fail: "serve" } ] },
    serve: { say: t("Serve? I feed him. Feeding is not serving, any more than a fisherman serves his worms.", "Służę? Ja go karmię. Karmienie to nie służba, tak jak rybak nie służy robakom."), opts: [{ text: t("What are you fishing for?", "Na co łowisz?"), go: "truth" }] },
    truth: { say: t("My three sisters rot in Cidhna Mine under Markarth. Ourgrim's rot eats stone. Give it a month and the prison walls go soft as bread.", "Moje trzy siostry gniją w Kopalni Cidhna pod Markartem. Zgnilizna Ourgrima zjada kamień. Daj jej miesiąc, a mury więzienia zmiękną jak chleb."), opts: [
      { text: t("And the miners starve for it.", "A górnicy głodują przez to."), go: "deal" } ] },
    deal: { say: t("Then shut his larder, door-closer, and I'll find another way. Promise to get my sisters out, and I'll tell you where his door is.", "To zamknij jego spiżarnię, zamykaczu drzwi, a znajdę inny sposób. Obiecaj, że wyciągniesz moje siostry, a powiem ci, gdzie są jego drzwi."), opts: [
      end("I promise to look into it. Where's the door?", "Obiecuję, że się tym zajmę. Gdzie są drzwi?", { do: [{ flag: "nc2_matron_deal" }, { flag: "nc2_matron" }] }),
      end("No deals. I'll find it myself.", "Żadnych umów. {g:Sam|Sama} to znajdę.", { do: [{ flag: "nc2_matron" }, { flag: "nc2_matron_no" }] }) ] },
  } });
  // 4 · the swing of Morthal
  R("nc2_morthal", { who: who(t("Jarl Idgrod", "Jarlini Idgrod"), t("Morthal", "Morthal")), party: true, tags: ["story", "law", "war"], start: "a", nodes: {
    a: { say: t("The League wants Morthal's roads shut. The Accord wants them open. My council votes tonight, and I've had a dream about it I don't like.", "Liga chce zamknąć drogi Morthalu. Porozumienie chce je otworzyć. Moja rada głosuje dziś w nocy, a miałam o tym sen, który mi się nie podoba."), opts: [
      { text: t("What did you dream?", "Co ci się śniło?"), go: "dream" } ] },
    dream: { say: t("My husband, dead nine years, casting the deciding vote. Laughing a beat after the others.", "Mój mąż, nieżyjący od dziewięciu lat, oddaje decydujący głos. Śmieje się chwilę po innych."), opts: [
      { text: t("[Speech] Let me talk to the council before they vote.", "[Retoryka] Pozwól mi porozmawiać z radą przed głosowaniem."), check: { skill: "Speech", dc: 40 }, ok: "talk", fail: "watch" },
      { text: t("[Bribe] A purse for every undecided councillor. 300 gold.", "[Przekupstwo] Sakiewka dla każdego niezdecydowanego radnego. 300 sztuk złota."), need: { gold: 300 }, do: [{ gold: -300 }], check: { skill: "Speech", dc: 20, kind: "bribe" }, ok: "bribed", fail: "watch" },
      { text: t("[Sneak] Watch the council from the rafters.", "[Skradanie] Obserwuj radę z belek pod dachem."), check: { skill: "Sneak", dc: 35 }, ok: "smiler", fail: "watch" } ] },
    talk: { say: t("You speak of walls that didn't stop the Long Dark. Four hands go up for the Accord. Councillor Hroki's goes up last, a beat late.", "Mówisz o murach, które nie zatrzymały Długiej Ciemności. Cztery ręce idą w górę za Porozumieniem. Ręka radnego Hrokiego unosi się ostatnia, o chwilę za późno."), do: [{ flag: "nc2_morthal_words" }, { flag: "nc2_morthal" }], opts: [end("Hroki.", "Hroki.")] },
    bribed: { say: t("Gold is a language Morthal understands. The vote goes to the Accord, and Councillor Hroki pockets his purse a beat after the others.", "Złoto to język, który Morthal rozumie. Głosowanie wygrywa Porozumienie, a radny Hroki chowa sakiewkę chwilę po innych."), do: [{ flag: "nc2_morthal_gold" }, { flag: "nc2_morthal" }], opts: [end("Hroki.", "Hroki.")] },
    smiler: { say: t("From the rafters you see what nobody below can: Councillor Hroki's shadow has a different hat. A widower's hat, nine years out of fashion.", "Z belek widać to, czego nikt na dole nie widzi: cień radnego Hrokiego ma inny kapelusz. Kapelusz wdowca, od dziewięciu lat niemodny."), do: [{ flag: "nc2_morthal_exposed" }, { flag: "nc2_morthal" }], opts: [end("Got you.", "Mam cię.")] },
    watch: { say: t("The vote is a shouting match. In the end Morthal goes to the Accord by one hand: Councillor Hroki's, raised a beat after the rest.", "Głosowanie to wrzaski. W końcu Morthal przechodzi do Porozumienia jedną ręką: ręką radnego Hrokiego, uniesioną chwilę po innych."), do: [{ flag: "nc2_morthal" }], opts: [end("Hroki.", "Hroki.")] },
  } });
  // 6 · the Pale's hunger: a woman nobody remembers
  R("nc2_pale", { who: who(t("Sigvor", "Sigvor"), t("from a village in the Pale", "z wioski na Szronnych Wzgórzach")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("I went home to Stonehollow and nobody knew me. My mother asked my name. My son asked my name.", "Wróciłam do domu, do Kamiennej Jamy, i nikt mnie nie znał. Matka zapytała, jak mam na imię. Syn zapytał, jak mam na imię."), opts: [
      { text: t("A Smiler?", "Uśmiechacz?"), go: "not" } ] },
    not: { say: t("No. They're themselves. They just don't remember anything older than a month. The trolls came down from Hob's Fall carrying jars.", "Nie. To oni. Po prostu nie pamiętają niczego starszego niż miesiąc. Trolle zeszły z Jaskini Hoba z dzbanami."), opts: [
      { text: t("[Speech] Tell me about your son.", "[Retoryka] Opowiedz mi o synu."), check: { skill: "Speech", dc: 25 }, ok: "son", fail: "go" },
      { text: t("I'll go to Hob's Fall.", "Pójdę do Jaskini Hoba."), go: "go" } ] },
    son: { say: t("He's seven. He sings off-key on purpose so I'll laugh. He doesn't sing at all now.", "Ma siedem lat. Fałszuje celowo, żebym się śmiała. Teraz w ogóle nie śpiewa."), do: [{ flag: "nc2_sigvor_son" }], opts: [{ text: t("I'll bring his songs back.", "Przyniosę mu z powrotem jego piosenki."), go: "go" }] },
    go: { say: t("Be careful. People who go up there come back fine. That's what frightens me.", "Uważaj. Ludzie, którzy tam idą, wracają cali. To mnie właśnie przeraża."), opts: [end("I'll be careful.", "Będę uważać.", { do: [{ flag: "nc2_pale" }] })] },
  } });
  // 7 · [story2] the hunters' lodge in Dawnstar: a contract on the troll trail (huntmod.js tracking, nc_story2.js)
  const ASLAUG = t("Aslaug Longstride", "Aslaug Długi Krok");
  R("nc2_lodge", { who: who(ASLAUG, t("master of the hunters' lodge, Dawnstar", "mistrzyni chaty myśliwych, Gwiazda Zaranna")), party: true, tags: ["story", "beast", "nature"], start: "a",
    interject: {
      nc_brenna: t("Trolls walking in a line, carrying things? In eight years of closing gates I've never seen that. I want to see it.", "Trolle idące gęsiego i niosące rzeczy? Przez osiem lat zamykania wyrw czegoś takiego nie widziałam. Chcę to zobaczyć."),
      nc_odalys: t("Someone sweeping tracks behind trolls is someone who knows exactly where the trolls are going. Find the broom, find the hand.", "Ktoś, kto zamiata ślady za trollami, wie dokładnie, dokąd trolle idą. Znajdź miotłę, a znajdziesz rękę."),
      nc_saska: t("Hunting trolls for a lodge. My mother would be so proud. She'd also say: aim for the knees.", "Polowanie na trolle dla chaty myśliwych. Matka byłaby dumna. Powiedziałaby też: celuj w kolana."),
      nc_torb: t("Tracks swept behind them, aye? That's not an animal's work. Animals don't tidy up.", "Ślady zamiecione za nimi, co? To nie robota zwierzęcia. Zwierzęta po sobie nie sprzątają."),
      nc_kaskar: t("Kaskar know these feet. Big feet. Careful feet. Not Kaskar's feet, Kaskar's feet small.", "Kaskar znać te stopy. Duże stopy. Ostrożne stopy. Nie stopy Kaskara, stopy Kaskara małe."),
    },
    nodes: {
    a: { say: t("You're asking about Hob's Fall. Sit. Every hunter in this lodge has lost that troll trail this month. Not lost it: had it taken. Somebody sweeps the snow behind those trolls, neat as a maid sweeps a floor.", "Pytasz o Jaskinię Hoba. Siadaj. W tym miesiącu każdy myśliwy z tej chaty zgubił trop tych trolli. Nie zgubił: ktoś mu go zabrał. Ktoś zamiata śnieg za tymi trollami, starannie, jak służąca podłogę."), opts: [
      { text: t("Who sweeps a troll's tracks?", "Kto zamiata ślady trolla?"), go: "who" },
      { text: t("[Sneak] Show me one of the swept prints.", "[Skradanie] Pokaż mi któryś z zamiecionych śladów."), check: { skill: "Sneak", dc: 30 }, ok: "boot", fail: "who" } ] },
    boot: { say: t("She takes you to the edge of town. Under the swept snow you find what the broom missed: a boot heel. Narrow, iron-shod. Not a hunter's, and not a troll's.", "Prowadzi cię na skraj miasta. Pod zamiecionym śniegiem znajdujesz to, co ominęła miotła: obcas buta. Wąski, podkuty żelazem. Nie myśliwego i nie trolla."), do: [{ flag: "nc2_bootprint" }], opts: [{ text: t("Then someone's following the trolls.", "Czyli ktoś idzie za trollami."), go: "who" }] },
    who: { say: t("That's what the contract's for. Follow the jar-carriers from the hills to wherever they're going and come back to tell me who else is on that trail. The lodge pays, and I come with you when you go in after them.", "Po to jest to zlecenie. Idź za nosicielami dzbanów od wzgórz, dokądkolwiek idą, i wróć mi powiedzieć, kto jeszcze jest na tym tropie. Chata płaci, a kiedy pójdziesz za nimi do środka, idę z tobą."), opts: [
      end("I'll take the contract.", "Biorę to zlecenie.", { do: [{ flag: "nc2_lodge" }] }),
      { text: t("[Speech] The lodge can pay more for trolls than that.", "[Retoryka] Za trolle chata może zapłacić więcej."), check: { skill: "Speech", dc: 35, kind: "persuade" }, ok: "more", fail: "less" } ] },
    more: { say: t("Ha. Fine. Another hundred, and you skin anything that bites you on the way. The pelts are yours.", "Ha. Niech będzie. Jeszcze sto, a wszystko, co cię po drodze ugryzie, oskórujesz. Skóry są twoje."), do: [{ gold: 100 }], opts: [end("Deal.", "Umowa stoi.", { do: [{ flag: "nc2_lodge" }] })] },
    less: { say: t("The lodge pays what it pays. Trolls don't pay at all. Take it or leave it to someone who will.", "Chata płaci, ile płaci. Trolle nie płacą wcale. Bierz albo zostaw komuś, kto weźmie."), opts: [end("I'll take it.", "Biorę.", { do: [{ flag: "nc2_lodge" }] })] },
  } });
  // 8 · Kaskar and the jars: the first word of the Quiet
  R("nc2_kaskar", { who: who(t("A troll in a cooking pot", "Troll w garnku"), t("Hob's Fall Cave", "Jaskinia Hoba")), party: true, tags: ["story", "kind", "beast"], start: "a", nodes: {
    a: { say: t("Not eat. Keep.", "Nie jeść. Trzymać."), opts: [
      { text: t("You speak?", "Ty mówisz?"), go: "speak" },
      { text: t("Then why take them?", "To czemu je zabieracie?"), go: "why" } ] },
    speak: { say: t("Hermit teach. Kaskar. Hermit dead. Kaskar keep his talk in jar too.", "Pustelnik uczyć. Kaskar. Pustelnik martwy. Kaskar trzymać jego gadanie w dzbanie też."), opts: [{ text: t("Why take the village's memories?", "Czemu zabraliście wspomnienia wioski?"), go: "why" }] },
    why: { say: t("Quiet coming. Quiet eat what nobody hold. Kaskar hold. Jars hold.", "Cisza idzie. Cisza zjada, czego nikt nie trzyma. Kaskar trzymać. Dzbany trzymać."), opts: [
      { text: t("The Quiet? What is it?", "Cisza? Co to jest?"), go: "quiet" },
      { text: t("[Restoration] Let me listen to a jar.", "[Przywracanie] Daj mi posłuchać dzbana."), check: { skill: "Restoration", dc: 30 }, ok: "listen", fail: "quiet" } ] },
    listen: { say: t("The jar hums a lullaby, off-key on purpose. A boy laughing. You put it down very gently.", "Dzban nuci kołysankę, celowo fałszując. Chłopiec się śmieje. Odstawiasz go bardzo delikatnie."), do: [{ flag: "nc2_heard_jar" }], opts: [{ text: t("What is the Quiet?", "Czym jest Cisza?"), go: "quiet" }] },
    quiet: { say: t("No name. No sound. Things go white. Kaskar not know more. Kaskar only troll.", "Bez imienia. Bez dźwięku. Rzeczy robią się białe. Kaskar nie wiedzieć więcej. Kaskar tylko troll."), opts: [
      end("Then let the village keep its own memories. I'll help guard them.", "To niech wioska sama trzyma swoje wspomnienia. Pomogę ich pilnować.", { do: [{ flag: "nc2_kaskar_spared" }, { flag: "nc2_jars" }, { flag: "nc2_quiet_named" }] }),
      end("You're coming with me to explain this to them.", "Pójdziesz ze mną i im to wytłumaczysz.", { do: [{ flag: "nc2_kaskar_spared" }, { flag: "nc2_jars" }, { flag: "nc2_quiet_named" }, { flag: "nc2_kaskar_firm" }] }) ] },
  } });
  // 9 · the Vigil's fire: a witness in Riften
  R("nc2_ottar", { who: who(t("Brother Ottar", "Brat Ottar"), t("priest of Arkay, Riften", "kapłan Arkaya, Pęknina")), party: true, tags: ["story", "pious"], start: "a", nodes: {
    a: { say: t("You're the one asking about the burned archive. Shh. Not in the temple. The walls have... well, they have me, and I talk too much.", "To ty pytasz o spalone archiwum. Ciii. Nie w świątyni. Ściany mają uszy... no, mają mnie, a ja za dużo gadam."), opts: [
      { text: t("You saw who burned it.", "{m:Widziałeś}, kto je spalił."), go: "saw" } ] },
    saw: { say: t("Grey hoods. Iron rings. They burned every book with a mural in it. One of them hummed a hymn while he did it. I knew the hymn.", "Szare kaptury. Żelazne pierścienie. Spalili każdą księgę, w której był jakiś malunek. Jeden nucił przy tym hymn. Znałem ten hymn."), opts: [
      { text: t("How?", "Skąd?"), go: "how" },
      { text: t("[Speech] You've done this before, haven't you?", "[Retoryka] {m:Robiłeś} to już kiedyś, prawda?"), check: { skill: "Speech", dc: 35 }, ok: "boy", fail: "how" } ] },
    boy: { say: t("...When I was eleven. They paid me in honey cakes to carry books to a fire. I didn't ask why. I've been asking ever since. That's why they took my robe.", "...Kiedy miałem jedenaście lat. Płacili mi miodowymi ciastkami za noszenie ksiąg do ognia. Nie pytałem po co. Od tamtej pory pytam bez przerwy. Dlatego zabrali mi habit."), do: [{ flag: "nc2_ottar_boy" }], opts: [{ text: t("Where do they burn them now?", "Gdzie je teraz palą?"), go: "how" }] },
    how: { say: t("They go down to the Ratway at night. Tonight, too, I'd wager. I'd come, but I'd only pray loudly at the wrong moment.", "Nocą schodzą do Rynsztokowych Przejść. Dziś też, założę się. Poszedłbym, ale tylko modliłbym się głośno w złym momencie."), opts: [
      end("Stay here. I'll go down tonight.", "Zostań tu. Zejdę tam dziś w nocy.", { do: [{ flag: "nc2_ottar_met" }, { flag: "nc2_vigil_trail" }] }) ] },
  } });
  // 12 · the Counting House: your page
  R("nc2_page", { who: who(t("A clerk without eyes", "Urzędnik bez oczu"), t("the Counting House", "Dom Rachunków")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("Ah. The overdue one. Every soul in the north has a page. Every page has a sum. Would you like to see yours?", "Ach. {g:Zalegający|Zalegająca}. Każda dusza na północy ma swoją stronę. Każda strona ma swoją sumę. Chcesz zobaczyć swoją?"), opts: [
      { text: t("Show me.", "Pokaż."), go: "page" },
      { text: t("[Speech] First tell me who you work for.", "[Retoryka] Najpierw powiedz, dla kogo pracujesz."), check: { skill: "Speech", dc: 40 }, ok: "who", fail: "page" } ] },
    who: { say: t("For the Keeper of the Thousand Debts. Morrowane never takes. Only collects. Now, your page.", "Dla Strażnika Tysiąca Długów. Morrowane nigdy nie bierze. Tylko pobiera. A teraz twoja strona."), do: [{ flag: "nc2_morrowane_named" }], opts: [{ text: t("Show me.", "Pokaż."), go: "page" }] },
    page: { say: t("Your name at the top. Under it: nothing. No birth, no debts, no deeds. The clerk frowns for the first time in a thousand years.", "Twoje imię na górze. Pod nim: nic. Żadnych narodzin, długów ani czynów. Urzędnik marszczy brwi po raz pierwszy od tysiąca lat."), opts: [
      { text: t("What does a blank page mean?", "Co znaczy pusta strona?"), go: "blank" } ] },
    blank: { say: t("\"Blank pages,\" the clerk says slowly, \"are only for the ones not born.\" He tears it out and hands it to you, as if it were dirty.", "„Puste strony” — mówi powoli urzędnik — „są tylko dla tych, którzy się nie urodzili.” Wyrywa ją i podaje ci, jakby była brudna."), opts: [
      end("Take the page and leave.", "Weź stronę i wyjdź.", { do: [{ flag: "nc2_page_blank" }, { item: "nc_blank_page" }] }) ] },
  } });
  // 15 · act end: the Vigil named, Torvar's ring
  R("nc2_vigil", { who: who(BRENNA, t("Gate Warden", "Strażniczka Wyrw")), party: true, tags: ["story", "gate"], start: "a", nodes: {
    a: { say: t("The burner from the Ratway finally talked. They call themselves the Ash Vigil. They open small gates. On purpose.", "Palacz z Rynsztokowych Przejść w końcu przemówił. Nazywają siebie Popielnym Czuwaniem. Otwierają małe wyrwy. Celowo."), opts: [
      { text: t("Why would anyone do that?", "Po co ktokolwiek miałby to robić?"), go: "why" } ] },
    why: { say: t("To feed the Princes a village now and then. Keep them busy. Keep them away from \"the buried one\". He wouldn't say what that is.", "Żeby co jakiś czas rzucić Książętom wioskę. Zająć ich. Trzymać z dala od „zakopanego”. Nie chciał powiedzieć, co to jest."), opts: [
      { text: t("[Speech] Brenna. Greenspring Hollow was one of theirs.", "[Retoryka] Brenno. Jar Zielone Źródło to była ich robota."), check: { skill: "Speech", dc: 30 }, ok: "green", fail: "door" },
      { text: t("[The collar] The wolves on the troll trail wore this. Same word.", "[Obroża] Wilki z trollego tropu nosiły to. To samo słowo."), if: { flag: "nc2_trail_collar" }, go: "collar" },
      { text: t("Someone's at the door.", "Ktoś jest pod drzwiami."), go: "door" } ] },
    collar: { say: t("Brenna turns the collar over. \"WATCH. They weren't hunting the trolls. They were hunting the jars. Whatever the Vigil buries, it starts with what people remember.\"", "Brenna obraca obrożę w dłoniach. „PILNUJ. Nie polowali na trolle. Polowali na dzbany. Cokolwiek Czuwanie zakopuje, zaczyna od tego, co ludzie pamiętają.”"), do: [{ flag: "nc2_jars_hunted" }], opts: [{ text: t("Someone's at the door.", "Ktoś jest pod drzwiami."), go: "door" }] },
    green: { say: t("Brenna goes very still. \"Eight years I've blamed myself for holding that door. Somebody opened it for me.\"", "Brenna nieruchomieje. „Osiem lat obwiniam się, że trzymałam te drzwi. Ktoś mi je otworzył.”"), do: [{ loyal: ["nc_brenna", 10] }, { flag: "nc2_brenna_green" }], opts: [{ text: t("Someone's at the door.", "Ktoś jest pod drzwiami."), go: "door" }] },
    door: { say: t("Torvar, from the Helgen cells, stamping snow off his boots. On his hand, an iron ring. \"I was told to watch you,\" he says. \"I was never told why.\"", "Torvar, którego znasz z cel w Helgen, otrzepuje śnieg z butów. Na dłoni żelazny pierścień. „Kazano mi cię pilnować” — mówi. — „Nigdy mi nie powiedziano, czemu.”"), opts: [
      end("Then we'll find out together.", "To dowiemy się razem.", { do: [{ flag: "nc2_vigil_named" }, { flag: "nc2_torvar_ring" }, { item: "nc_vigil_ring" }] }),
      end("Get out before I forget you helped me.", "Wynoś się, zanim zapomnę, że mi pomogłeś.", { do: [{ flag: "nc2_vigil_named" }, { flag: "nc2_torvar_ring" }, { flag: "nc2_torvar_cold" }, { item: "nc_vigil_ring" }] }) ] },
  } });

  // ---------------------------------------------------------------- the act
  const BR = [BRENNA, 9], OD = [ODALYS, 8], AS = [ASLAUG, 6];
  NCQ.add("nc_act2", {
    main: true, story: "claw",
    added: [{ at: 7, flag: "nc2_lodge" }, { at: 8, flag: "nc2_trail_done" }],   // the lodge contract + the troll trail came in build 482 (NCQ.relayout moves older heroes on)
    name: t("The Hungry Holds", "Głodne władztwa"), giver: t("The map in the mask", "Mapa z maski"),
    rec: [12, 12, 13, 13, 14, 14, 15, 15, 15, 15, 15, 16, 16, 17, 17, 18, 19],
    stages: [
      { title: t("A Hand You Know", "Pismo, które znasz"), scene: "nc2_open",
        text: t("Odalys has been comparing the mask's map with old gate reports. She's found the same hand. Talk to her in Whiterun.", "Odalys porównuje mapę z maski ze starymi raportami o wyrwach. Znalazła to samo pismo. Porozmawiaj z nią w Białej Grani."),
        obj: { talk: "Whiterun", label: t("Talk to Odalys", "Porozmawiaj z Odalys"), dlg: "nc2_hand", done: "nc2_hand" }, reward: { gold: 60 } },
      { title: t("The Rot in Markarth", "Zgnilizna w Markarcie"),
        text: t("Markarth's miners eat and eat and starve anyway. Ask in the city what happened in Left Hand Mine.", "Górnicy Markartu jedzą i jedzą, a mimo to głodują. Popytaj w mieście, co się stało w Kopalni Lewej Ręki."),
        obj: { talk: "Markarth", label: t("Ask about the miners", "Popytaj o górników"), dlg: "nc2_miners", done: "nc2_miners" }, reward: { gold: 60 } },
      { title: t("A Feast in the Dark", "Uczta w ciemności"),
        text: t("Go down Left Hand Mine to the old tunnel that smells like a feast.", "Zejdź do Kopalni Lewej Ręki, do starego tunelu, który pachnie jak uczta."),
        obj: { talk: "Left Hand Mine", label: t("Go down the old tunnel", "Zejdź starym tunelem"), fight: FOES.gluttons,
          win: t("The miners fall asleep where they stand, full for the first time in weeks. Under the table: hagraven feathers, and a trail of them leading out to the hills.", "Górnicy zasypiają na stojąco, najedzeni po raz pierwszy od tygodni. Pod stołem: pióra wroniobaby, a ich ślad prowadzi na wzgórza.") },
        reward: { gold: 120 } },
      { title: t("The Matron's Price", "Cena matrony"),
        text: t("The feathers lead to Hag Rock Redoubt. The coven's matron wants to talk, which is never a good sign.", "Pióra prowadzą do Reduty Wiedźmiej Skały. Matrona sabatu chce rozmawiać, a to nigdy nie jest dobry znak."),
        obj: { talk: "Hag Rock Redoubt", label: t("Talk to the matron", "Porozmawiaj z matroną"), dlg: "nc2_matron", done: "nc2_matron" },
        reward: { gold: 80, run: (S) => { if (NCQ.flag(S, "nc2_matron_deal")) { const m = NCQ.start(S, "nc_sq_sisters"); return m; } return ""; } } },
      { title: t("The Swing of Morthal", "Przechył Morthalu"),
        text: t("Morthal hasn't chosen between the League and the Accord. Its Jarl dreams of her dead husband voting. Go before the council meets.", "Rada Morthalu wciąż nie wybrała między Ligą a Porozumieniem. Jarlini śni o zmarłym mężu, który głosuje. Idź, zanim zbierze się rada."),
        obj: { talk: "Morthal", label: t("Speak with Jarl Idgrod", "Porozmawiaj z jarlinią Idgrod"), dlg: "nc2_morthal", done: "nc2_morthal" },
        reward: { gold: 100, run: (S) => {
          if (NCQ.flag(S, "nc2_morthal_exposed")) { S.gold = (S.gold || 0) + 150; return pl() ? "Jarlini dziękuje ci złotem i tytułem: Tan Morthalu." : "The Jarl thanks you with gold and a title: Thane of Morthal."; }
          if (NCQ.flag(S, "nc2_morthal_words")) return pl() ? "Ludzie Porozumienia kłaniają ci się na ulicy." : "Accord folk nod to you in the street.";
          return ""; },
          flags: ["nc_rep_accord"] } },
      { title: t("The Councillor's Other Face", "Druga twarz radnego"), night: true,
        text: t("Councillor Hroki votes a beat late, laughs a beat late, and walks home a beat late. Follow him after dark.", "Radny Hroki głosuje o chwilę za późno, śmieje się o chwilę za późno i wraca do domu o chwilę za późno. Idź za nim po zmroku."),
        obj: { talk: "Morthal", label: t("Follow Councillor Hroki", "Idź za radnym Hrokim"), fight: FOES.councillor, allies: [OD],
          win: t("The face slides off. Under it, nothing. The Jarl, at her window, says only: \"He always did vote a beat late. I married him for it.\"", "Twarz się zsuwa. Pod nią nic. Jarlini, w oknie, mówi tylko: „Zawsze głosował o chwilę za późno. Za to go poślubiłam.”") },
        reward: { gold: 160 } },
      { title: t("The Pale's Hunger", "Głód Szronnych Wzgórz"),
        text: t("In Dawnstar, a woman from the Pale says her whole village has forgotten her. Find her by the docks.", "W Gwieździe Zarannej kobieta ze Szronnych Wzgórz mówi, że cała wioska o niej zapomniała. Znajdź ją przy przystani."),
        obj: { talk: "Dawnstar", label: t("Find the forgotten woman", "Znajdź zapomnianą kobietę"), dlg: "nc2_pale", done: "nc2_pale" }, reward: { gold: 80 } },
      { title: t("The Lodge's Contract", "Zlecenie chaty myśliwych"),
        text: t("Dawnstar's hunters keep losing the trail of the jar-carrying trolls: somebody sweeps it away behind them. Talk to the master of the hunters' lodge in Dawnstar.", "Myśliwi z Gwiazdy Zarannej wciąż gubią trop trolli z dzbanami: ktoś go za nimi zamiata. Porozmawiaj z mistrzynią chaty myśliwych w Gwieździe Zarannej."),
        obj: { talk: "Dawnstar", label: t("Talk to the lodge master", "Porozmawiaj z mistrzynią chaty"), dlg: "nc2_lodge", done: "nc2_lodge" },
        reward: { gold: 150, run: (S) => (typeof NCSTORY2 !== "undefined" ? NCSTORY2.openLodge(S) : "") } },
      { title: t("The Troll Trail", "Trop trolli"),
        text: t("Walk out to the hills between Dawnstar and Hob's Fall Cave and stop there. Troll prints will turn up near you (Area tab, Tracking): Follow them to the end and see who else walks that trail.", "Wyjdź na wzgórza między Gwiazdą Zaranną a Jaskinią Hoba i zatrzymaj się tam. W pobliżu pojawią się ślady trolli (zakładka Okolica, Tropienie): idź nimi do końca i zobacz, kto jeszcze chodzi tym tropem."),
        obj: { test: (S) => NCQ.flag(S, "nc2_trail_won"), at: "Hob's Fall Cave",
          prog: (S) => (typeof NCSTORY2 !== "undefined" ? NCSTORY2.trailProg(S) : null) },
        reward: { gold: 250, flags: ["nc2_trail_done"], run: (S) => (pl() ? "Aslaug czeka na ciebie pod Jaskinią Hoba z łukiem. „Wchodzimy razem” — mówi." : "Aslaug meets you outside Hob's Fall Cave with her bow. \"We go in together,\" she says.") } },
      { title: t("The Jar-Keepers", "Strażnicy dzbanów"), scene: "nc2_jars",
        text: t("The trail ends at Hob's Fall Cave, and the trolls inside are guarding something very carefully. Go in with Aslaug.", "Trop kończy się przy Jaskini Hoba, a trolle w środku czegoś bardzo starannie pilnują. Wejdź tam z Aslaug."),
        obj: { talk: "Hob's Fall Cave", label: t("Enter the troll cave", "Wejdź do jaskini trolli"), fight: FOES.jarguards, allies: [BR, AS],
          win: t("The trolls go down without a single swing at the jars. Behind them, a smaller troll in a cooking pot raises both hands. \"Not eat,\" it says. \"Keep.\"", "Trolle padają, ani razu nie zahaczając o dzbany. Za nimi mniejszy troll w garnku na głowie unosi obie ręce. „Nie jeść” — mówi. — „Trzymać.”") },
        reward: { gold: 140 } },
      { title: t("Not Eat. Keep.", "Nie jeść. Trzymać."),
        text: t("A troll in a cooking pot is speaking to you. Listen.", "Troll w garnku do ciebie mówi. Posłuchaj."),
        obj: { talk: "Hob's Fall Cave", label: t("Listen to the troll", "Posłuchaj trolla"), dlg: "nc2_kaskar", done: "nc2_kaskar_spared" },
        reward: { gold: 60, start: "nc_sq_jars" } },
      { title: t("The Vigil's Fire", "Ogień Czuwania"),
        text: t("Archives are burning across the north. Riften lost its whole temple library in a night. A defrocked priest saw who did it. Find him in Riften.", "Na północy płoną archiwa. Pęknina straciła w jedną noc całą bibliotekę świątynną. Pewien wyklęty kapłan widział, kto to zrobił. Znajdź go w Pękninie."),
        obj: { talk: "Riften", label: t("Find the defrocked priest", "Znajdź wyklętego kapłana"), dlg: "nc2_ottar", done: "nc2_vigil_trail" }, reward: { gold: 80 } },
      { title: t("Ashes in the Ratway", "Popioły w Rynsztokowych Przejściach"), night: true,
        text: t("The hooded burners go down to Riften's Ratway at night. Go down after them.", "Zakapturzeni palacze schodzą nocą do Rynsztokowych Przejść pod Pękniną. Zejdź za nimi."),
        obj: { talk: "Riften", label: t("Go down into the Ratway", "Zejdź do Rynsztokowych Przejść"), fight: FOES.burners,
          win: t("One burner surrenders, coughing. In the cart: books with murals scratched out. All of them show the same thing: a woman by a fire, her face scraped away.", "Jeden palacz się poddaje, kaszląc. Na wozie: księgi z wydrapanymi malunkami. Wszystkie pokazują to samo: kobietę przy ogniu, z zeskrobaną twarzą.") },
        reward: { gold: 180, flags: ["nc2_burner_caught"] } },
      { title: t("The Counting Table", "Stół rachunkowy"), scene: "nc2_table",
        text: t("The burner talks about \"the collector's road\": a counting table that appears near Shor's Stone. Go and see.", "Palacz mówi o „drodze poborcy”: stole rachunkowym, który pojawia się koło Skały Shora. Idź i zobacz."),
        obj: { talk: "Shor's Stone", label: t("Sit at the counting table", "Usiądź przy stole rachunkowym"), fight: FOES.tallymen, allies: [OD],
          win: t("The clerks put down their quills, one by one, and stare at you without eyes. Behind the last desk a woman in ink-stained sleeves is chained to a ledger. \"Please,\" she says. \"I've written enough.\"", "Urzędnicy odkładają pióra, jeden po drugim, i patrzą na ciebie bez oczu. Za ostatnim biurkiem kobieta w poplamionych atramentem rękawach jest przykuta do księgi. „Proszę” — mówi. — „Napisałam już dość.”") },
        reward: { gold: 160, flags: ["nc2_nilsa_free"] } },
      { title: t("A Blank Page", "Pusta strona"),
        text: t("Inside the Counting House every soul in the north has a page. A clerk without eyes is holding yours. Ask to read it.", "W Domu Rachunków każda dusza północy ma swoją stronę. Urzędnik bez oczu trzyma twoją. Poproś, żeby dał ci ją przeczytać."),
        obj: { talk: "Shor's Stone", label: t("Read your page", "Przeczytaj swoją stronę"), dlg: "nc2_page", done: "nc2_page_blank" }, reward: { gold: 120 } },
      { title: t("The Larder Below", "Spiżarnia w Dole"), scene: "nc2_larder",
        text: t("The rot under Markarth has opened a door to Ourgrim's realm. Shut his larder for good.", "Zgnilizna pod Markartem otworzyła drzwi do królestwa Ourgrima. Zamknij jego spiżarnię na dobre."),
        obj: { talk: "Left Hand Mine", label: t("Walk into the Larder", "Wejdź do Spiżarni"), fight: FOES.mawl, allies: [BR, OD],
          win: t("Mother Mawl sits down heavily at her own table. \"Still hungry,\" she sighs, and is gone, and a thousand empty chairs topple over. Far above, Markarth's miners sit down to supper and taste it.", "Matka Mawl siada ciężko przy własnym stole. „Wciąż głodna” — wzdycha i znika, a tysiąc pustych krzeseł się przewraca. Wysoko w górze górnicy Markartu siadają do kolacji i czują smak.") },
        reward: { gold: 400, items: ["nc_mawl_ladle"], flags: ["nc2_mawl_won"] } },
      { title: t("What the Burner Said", "Co powiedział palacz"),
        text: t("The Wardens have been questioning the burner from the Ratway at Fort Greymoor. Brenna says he's ready to talk.", "Strażnicy przesłuchują palacza z Rynsztokowych Przejść w Forcie Szara Przystań. Brenna mówi, że jest gotów mówić."),
        obj: { talk: "Fort Greymoor", label: t("Hear the burner out", "Wysłuchaj palacza"), dlg: "nc2_vigil", done: "nc2_vigil_named" },
        reward: { gold: 500, items: ["tk_nc_gnawing_ring"], flags: ["nc_act2_done"], start: "nc_act3", run: (S) => { NCSTORY.queueScene(S, "nc2_end"); return ""; } } },
    ],
    done: (S) => (pl() ? "Koniec aktu II. Popielne Czuwanie otwiera wyrwy, a Torvar nosi ich pierścień." : "End of Act II. The Ash Vigil opens the gates, and Torvar wears their ring."),
  });
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("nc2-hand", { size: "1600×900", file: "nc2-hand.webp", what: "Odalys's desk at night: the mask map beside a stack of ash-reports, the same careful Nordic hand on both", where: "nc_act2.js scene nc2_open" });
    ARTTODO.add("nc2-jars", { size: "1600×900", file: "nc2-jars.webp", what: "A troll cave lined floor to ceiling with sealed glowing clay jars; a small troll with a cooking pot helmet stands guard", where: "nc_act2.js scene nc2_jars" });
    ARTTODO.add("realm-larder", { size: "1600×900", file: "realm-larder.webp", what: "The Larder Below: cellars under cellars, hooks and jars in shadow, a long tallow-lit banquet hall with a thousand empty chairs (grim, never gory)", where: "nc_act2.js scene nc2_larder" });
    ARTTODO.add("npc-mother-mawl", { size: "512×512", file: "npc-mother-mawl.webp", what: "Mother Mawl, Steward of Ourgrim: a vast smiling woman in a stained apron, iron ladle, flies in the candlelight", where: "nc_act2.js boss" });
  }
})();
