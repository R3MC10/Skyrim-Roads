/* nc_side_reach.js: hand-written side quests in the Reach. Theme: hunger, old grudges, stone. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). EN + PL written side by side. CAMPAIGN2.md §10.3 #19, #20, #23, #24 (+ sequel), #25. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_reach.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #19 Silver Hunger
  A("npc-sq-enmon", "Enmon, a Karthwasten miner: grey dust round his mouth, a guilty grin, a chewed silver nugget in hand");
  NCSIDE.add("sq:reach:silver_hunger", {
    region: "reach", level: 6, place: "Karthwasten", art: "npc-sq-enmon",
    giver: { en: "Enmon, a miner", pl: "Enmon, górnik" },
    name: { en: "Silver Hunger", pl: "Srebrny głód" },
    surprise: "the miners eat ore dust from the rot; if you let them, they start coughing up gems",
    stages: [
      { title: { en: "A Strange Diet", pl: "Dziwna dieta" }, text: { en: "Enmon in Karthwasten says the miners can't stop eating ore dust.", pl: "Enmon z Karthwasten mówi, że górnicy nie mogą przestać jeść pyłu z rudy." },
        talk: "start", nodes: {
          a: { say: { en: "Don't look at my teeth. We all do it now. The dust tastes like bread.", pl: "Nie patrz mi na zęby. Wszyscy to teraz robimy. Ten pył smakuje jak chleb." },
            opts: [
              { text: { en: "Since when?", pl: "Od kiedy?" }, go: "b" },
              { text: { en: "[Alchemy] That grey crust is rot, not dust.", pl: "[Alchemia] Ten szary nalot to zgnilizna, nie pył." }, if: { skill: ["Alchemy", 20] }, go: "b" },
            ] },
          b: { say: { en: "Since the rock in Left Hand Mine started humming. Go see. Just don't lick anything.", pl: "Odkąd skała w kopalni Lewej Ręki zaczęła brzęczeć. Idź zobacz. Tylko niczego nie liż." },
            opts: [{ text: { en: "I'll look into it.", pl: "Zajrzę tam." }, adv: true }] },
        } },
      { title: { en: "The Humming Rock", pl: "Brzęcząca skała" }, text: { en: "Go to Left Hand Mine.", pl: "Idź do kopalni Lewej Ręki." }, go: "Left Hand Mine" },
      { title: { en: "Hungry Miners", pl: "Głodni górnicy" }, text: { en: "Deal with the miners chewing at the walls.", pl: "Zajmij się górnikami, którzy gryzą ściany." },
        talk: "mine", at: "Left Hand Mine", who: { name: { en: "The miners", pl: "Górnicy" } }, nodes: {
          a: { say: { en: "Shh. Can you hear it? The wall wants to be eaten.", pl: "Ciii. Słyszysz? Ściana chce zostać zjedzona." },
            opts: [
              { text: { en: "[Alchemy] Drink this. It'll settle your stomachs.", pl: "[Alchemia] Wypijcie to. Uspokoi wam żołądki." }, check: { skill: "Alchemy", dc: 35 }, ok: "cured", fail: "spat" },
              { text: { en: "[Speech] You're eating your own mine. Think about it.", pl: "[Retoryka] Zjadacie własną kopalnię. Pomyślcie chwilę." }, check: { skill: "Speech", dc: 45 }, ok: "talked", fail: "spat" },
              { text: { en: "Fine. Eat. What's the worst that can happen?", pl: "Dobra. Jedzcie. Co najgorszego może się stać?" }, go: "gems" },
            ] },
          spat: { say: { en: "They spit grey at your boots and go back to chewing. The humming gets louder, deep in the shaft.", pl: "Plują ci szarym pod nogi i gryzą dalej. Brzęczenie w głębi szybu robi się głośniejsze." },
            opts: [{ text: { en: "Then I'll go down and shut it up.", pl: "To zejdę na dół i je uciszę." }, to: 3 }] },
          cured: { say: { en: "Enmon coughs, blinks, and stares at the wall like he's never seen it. \"Why is my mouth full of rock?\"", pl: "Enmon kaszle, mruga i patrzy na ścianę, jakby widział ją pierwszy raz. „Czemu mam usta pełne skały?”" },
            opts: [{ text: { en: "Long story. Go home and eat bread.", pl: "Długa historia. Idźcie do domu i zjedzcie chleb." }, fin: "talk" }] },
          talked: { say: { en: "One by one they put the rocks down, ashamed, like boys caught stealing sweets.", pl: "Jeden po drugim odkładają kamienie, zawstydzeni jak chłopcy przyłapani na kradzieży słodyczy." },
            opts: [{ text: { en: "Good. Now nobody licks the walls.", pl: "Dobrze. A teraz nikt nie liże ścian." }, fin: "talk" }] },
          gems: { say: { en: "Enmon chokes, coughs, and spits out a garnet the size of a thumb. The whole crew cheers. Nobody stops eating.", pl: "Enmon się krztusi, kaszle i wypluwa granat wielkości kciuka. Cała ekipa wiwatuje. Nikt nie przestaje jeść." },
            opts: [{ text: { en: "…I'll take my cut.", pl: "…Biorę swoją działkę." }, fin: "gems" }] },
        } },
      { title: { en: "The Mouth Below", pl: "Paszcza w dole" }, text: { en: "Something deep in Bthardamz feeds the rot. Clear it.", pl: "Coś głęboko w Bthardamz karmi zgniliznę. Oczyść to miejsce." }, clear: "Bthardamz" },
      { title: { en: "Back to Karthwasten", pl: "Powrót do Karthwasten" }, text: { en: "Tell Enmon the humming has stopped.", pl: "Powiedz Enmonowi, że brzęczenie ucichło." },
        talk: "end", nodes: {
          a: { say: { en: "The rock's quiet. My teeth still hurt, but the bread tastes like bread again.", pl: "Skała ucichła. Zęby dalej bolą, ale chleb znowu smakuje jak chleb." },
            opts: [{ text: { en: "Glad to hear it.", pl: "Cieszę się." }, fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_gnawproof", name: { en: "Gnaw-Proof Band", pl: "Obrączka nie do pogryzienia" }, cat: "keepsake", value: 450, weight: 0.2,
      desc: { en: "A miner's ring with tooth marks all over it. Rot and poison find less to bite.", pl: "Górnicza obrączka cała w śladach zębów. Zgnilizna i trucizna mają mniej do gryzienia." },
      pfx: [["in", -0.06, {}]], on: [{ ev: "turn", ch: 0.15, do: { healPct: 0.03 } }] }],
    reward: { gold: 120, xp: ["Alchemy", 30] },
    ways: { talk: { items: ["tk_sq_gnawproof"] }, fight: { items: ["tk_sq_gnawproof"], gold: 80 }, gems: { items: ["gem_garnet", "gem_garnet", "gem_amethyst"] } },
  });

  // ---------------------------------------------------------------- #20 Briar Bargain
  A("npc-sq-briarheart", "Kaeric, a Forsworn Briarheart with an empty chest cavity stitched shut with briar, calm and polite");
  NCSIDE.add("sq:reach:briar_bargain", {
    region: "reach", level: 12, place: "Markarth", art: "npc-sq-briarheart",
    giver: { en: "Kaeric, a Briarheart", pl: "Kaeric, Cierniste Serce" },
    name: { en: "Briar Bargain", pl: "Cierniowa umowa" },
    surprise: "his heart sits in a jar on the Gnawing King's banquet table, as a dish nobody dares to eat",
    stages: [
      { title: { en: "A Polite Forsworn", pl: "Uprzejmy Wiarołomny" }, text: { en: "A Briarheart waits outside Markarth's gate, unarmed. He wants his heart back.", pl: "Przed bramą Markartu czeka Cierniste Serce, bez broni. Chce odzyskać swoje serce." },
        talk: "start", nodes: {
          a: { say: { en: "Don't reach for your sword. A man without a heart is very bad at fighting. I need help.", pl: "Nie sięgaj po miecz. Człowiek bez serca bardzo słabo walczy. Potrzebuję pomocy." },
            opts: [{ text: { en: "Where's your heart?", pl: "Gdzie jest twoje serce?" }, go: "b" }] },
          b: { say: { en: "In a jar. On a table. In Bthardamz, where something fat and hungry holds a feast that never ends.", pl: "W słoju. Na stole. W Bthardamz, gdzie coś tłustego i głodnego wyprawia ucztę, która się nie kończy." },
            opts: [{ text: { en: "I'll bring it back.", pl: "Przyniosę je." }, adv: true }, { text: { en: "Not my problem.", pl: "To nie mój problem." }, end: true }] },
        } },
      { title: { en: "The Endless Table", pl: "Niekończący się stół" }, text: { en: "Get into the feast hall below Bthardamz.", pl: "Dostań się do sali uczty pod Bthardamz." }, go: "Bthardamz" },
      { title: { en: "A Dish Nobody Eats", pl: "Danie, którego nikt nie je" }, text: { en: "The jar sits at the head of the table. Guests stare at it.", pl: "Słój stoi u szczytu stołu. Goście się na niego gapią." },
        talk: "feast", at: "Bthardamz", who: { name: { en: "The feasting guests", pl: "Ucztujący goście" } }, nodes: {
          a: { say: { en: "Nobody touches the heart. The host is saving it. For a special guest. Are you the special guest?", pl: "Nikt nie rusza serca. Gospodarz je oszczędza. Dla wyjątkowego gościa. Czy to ty jesteś wyjątkowym gościem?" },
            opts: [
              { text: { en: "[Speech] Yes. The host sent me to carve it.", pl: "[Retoryka] Tak. Gospodarz przysłał mnie, żebym je pokroił." }, check: { skill: "Speech", dc: 50, kind: "persuade" }, okFin: "talk", fail: "noticed" },
              { text: { en: "[Sneak] Wait until they all reach for the gravy.", pl: "[Skradanie] Poczekaj, aż wszyscy sięgną po sos." }, check: { skill: "Sneak", dc: 45 }, okFin: "sneak", fail: "noticed" },
              { text: { en: "Knock the table over.", pl: "Przewróć stół." }, to: 3 },
            ] },
          noticed: { say: { en: "Every head turns to you at once. Forks rise like spears.", pl: "Wszystkie głowy naraz odwracają się w twoją stronę. Widelce unoszą się jak włócznie." },
            opts: [{ text: { en: "So be it.", pl: "Niech będzie." }, to: 3 }] },
        } },
      { title: { en: "Clear the Feast", pl: "Rozpędź ucztę" }, text: { en: "Fight your way through Bthardamz and take the jar.", pl: "Przebij się przez Bthardamz i zabierz słój." }, clear: "Bthardamz" },
    ],
    items: { nc_sq_briar_cuirass: { name: { en: "Briarheart Cuirass", pl: "Napierśnik Ciernistego Serca" }, slot: "chest", type: "light", armor: 32, weight: 7, value: 900,
      desc: { en: "Kaeric's gift. Briar grows through the leather where a heart would beat.", pl: "Dar od Kaerica. Ciernie przerastają skórę tam, gdzie biłoby serce." } } },
    reward: { gold: 100, items: ["nc_sq_briar_cuirass"], xp: ["Speech", 30] },
  });

  // ---------------------------------------------------------------- #23 The Taxed Dead
  A("npc-sq-ingrid-widow", "Thonnir's widow-sister, a Markarth mourner holding a tax notice addressed to a dead man");
  NCSIDE.add("sq:reach:taxed_dead", {
    region: "reach", level: 5, place: "Markarth", art: "npc-sq-ingrid-widow",
    giver: { en: "Sigrun, a mourner", pl: "Sigrun, żałobniczka" },
    name: { en: "The Taxed Dead", pl: "Opodatkowani zmarli" },
    surprise: "the dead have started paying, with coins from their own graves",
    stages: [
      { title: { en: "A Bill for a Dead Man", pl: "Rachunek dla nieboszczyka" }, text: { en: "Markarth's steward taxes the dead. Sigrun's late brother got a bill.", pl: "Zarządca Markartu nałożył podatek na zmarłych. Zmarły brat Sigrun dostał rachunek." },
        talk: "start", nodes: {
          a: { say: { en: "Forty gold. For a man who's been in the Hall of the Dead since spring.", pl: "Czterdzieści sztuk złota. Dla człowieka, który od wiosny leży w Sali Zmarłych." },
            opts: [{ text: { en: "Did you pay it?", pl: "Zapłaciłaś?" }, go: "b" }] },
          b: { say: { en: "No. And yesterday the steward wrote 'paid in full'. With grave dirt on the coins.", pl: "Nie. A wczoraj zarządca dopisał „zapłacono w całości”. Na monetach była ziemia z grobu." },
            opts: [{ text: { en: "I'll look at the Hall of the Dead.", pl: "Zajrzę do Sali Zmarłych." }, adv: true }] },
        } },
      { title: { en: "Who Pays for the Dead?", pl: "Kto płaci za zmarłych?" }, text: { en: "Find out who is paying, at night, in the Hall of the Dead.", pl: "Sprawdź, kto nocą płaci w Sali Zmarłych." },
        talk: "hall", nodes: {
          a: { say: { en: "A coffin lid slides open. A thin hand drops three coins in the tax box, then waves at you.", pl: "Wieko trumny się przesuwa. Chuda ręka wrzuca trzy monety do skrzynki podatkowej i macha do ciebie." },
            opts: [
              { text: { en: "[Restoration] Ask the dead to rest.", pl: "[Przywracanie] Poproś zmarłych o spokój." }, check: { skill: "Restoration", dc: 35 }, ok: "rest", fail: "who" },
              { text: { en: "Follow the coins to the steward.", pl: "Pójdź za monetami do zarządcy." }, go: "who" },
            ] },
          rest: { say: { en: "The hand stops, as if relieved. The coins go back into the coffin. The bill, though, stays on the steward's desk.", pl: "Ręka zastyga, jakby jej ulżyło. Monety wracają do trumny. Rachunek jednak dalej leży na biurku zarządcy." },
            opts: [{ text: { en: "Then the steward and I need to talk.", pl: "W takim razie muszę pogadać z zarządcą." }, adv: true }] },
          who: { say: { en: "The tax box has a false bottom. It leads to the steward's study.", pl: "Skrzynka podatkowa ma podwójne dno. Prowadzi prosto do gabinetu zarządcy." },
            opts: [{ text: { en: "Of course it does.", pl: "No jasne." }, adv: true }] },
        } },
      { title: { en: "The Steward's Ledger", pl: "Księga zarządcy" }, text: { en: "Expose the steward who taxes the dead.", pl: "Zdemaskuj zarządcę, który opodatkował zmarłych." },
        talk: "steward", who: { name: { en: "The steward", pl: "Zarządca" } }, nodes: {
          a: { say: { en: "The dead own graves. Graves are property. Property is taxed. It's all very legal.", pl: "Zmarli mają groby. Groby to własność. Własność się opodatkowuje. Wszystko jest zgodne z prawem." },
            opts: [
              { text: { en: "[Speech] And who taught the dead to pay?", pl: "[Retoryka] A kto nauczył zmarłych płacić?" }, check: { skill: "Speech", dc: 40 }, okFin: "talk", fail: "deny" },
              { text: { en: "[Pickpocket] Lift the ledger off his desk.", pl: "[Kieszonkowstwo] Zwiń księgę z jego biurka." }, check: { skill: "Pickpocket", dc: 40 }, okFin: "sneak", fail: "deny" },
              { text: { en: "Hand me the ledger. Now.", pl: "Dawaj księgę. Już." }, go: "deny" },
            ] },
          deny: { say: { en: "He laughs. Then a thin, dusty hand closes on his shoulder from behind. He signs a confession on the spot.", pl: "Śmieje się. Wtedy chuda, zakurzona ręka łapie go od tyłu za ramię. Podpisuje przyznanie się do winy na miejscu." },
            opts: [{ text: { en: "The dead don't like debts either.", pl: "Zmarli też nie lubią długów." }, fin: "fight" }] },
        } },
    ],
    items: { nc_sq_steward_seal: { name: { en: "Steward's Seal", pl: "Pieczęć zarządcy" }, slot: "ring", value: 600, weight: 0.2,
      desc: { en: "A ring that once stamped bills for the dead. Merchants still flinch at it.", pl: "Pierścień, którym pieczętowano rachunki dla zmarłych. Kupcy dalej się na jego widok krzywią." } } },
    reward: { gold: 150, items: ["nc_sq_steward_seal"], xp: ["Speech", 25] },
  });

  // ---------------------------------------------------------------- #24 The Dwemer Doorbell (+ ↺ Service Bell)
  A("npc-sq-butler", "Tick-Tock, a dusty Dwemer automaton butler in a bow tie made of brass, holding a tray");
  NCSIDE.add("sq:reach:dwemer_doorbell", {
    region: "reach", level: 10, place: "Markarth", art: "npc-sq-butler",
    giver: { en: "Calcelmo's assistant", pl: "Asystent Calcelma" },
    name: { en: "The Dwemer Doorbell", pl: "Dwemerski dzwonek" },
    surprise: "someone has waited behind a sealed door for 3,000 years: a butler who still expects his masters",
    stages: [
      { title: { en: "Ding-Dong", pl: "Bim-bam" }, text: { en: "A Dwemer door in Nchuand-Zel rings every hour. The scholars are going mad.", pl: "Dwemerskie drzwi w Nchuand-Zel dzwonią co godzinę. Uczeni wariują." },
        talk: "start", nodes: {
          a: { say: { en: "Every hour, on the hour, for a month. Calcelmo hasn't slept. Please make it stop.", pl: "Co godzinę, punktualnie, od miesiąca. Calcelmo nie śpi. Błagam, zrób coś z tym." },
            opts: [{ text: { en: "Where's the door?", pl: "Gdzie są te drzwi?" }, adv: true }] },
        } },
      { title: { en: "The Ringing Door", pl: "Dzwoniące drzwi" }, text: { en: "Find the door in Mzinchaleft, the old ruin it was moved from.", pl: "Znajdź drzwi w Mzinchaleft, starej ruinie, z której je przeniesiono." }, go: "Mzinchaleft" },
      { title: { en: "Someone Answers", pl: "Ktoś otwiera" }, text: { en: "Open the door.", pl: "Otwórz drzwi." },
        talk: "door", at: "Mzinchaleft", who: { name: { en: "Tick-Tock, a butler", pl: "Tik-Tak, lokaj" } }, nodes: {
          a: { say: { en: "*click* Welcome home, masters. Dinner was served three thousand years ago. It has gone cold.", pl: "*klik* Witajcie w domu, panowie. Kolację podano trzy tysiące lat temu. Wystygła." },
            opts: [
              { text: { en: "Your masters are gone. All of them.", pl: "Twoich panów już nie ma. Żadnego." }, go: "sad" },
              { text: { en: "[Lockpicking] Open his back panel and switch off the bell.", pl: "[Otwieranie zamków] Otwórz mu klapkę na plecach i wyłącz dzwonek." }, check: { skill: "Lockpicking", dc: 40 }, ok: "off", fail: "sad" },
            ] },
          sad: { say: { en: "*whirr* Then who will I serve? A butler with no house is just a heap of brass.", pl: "*wrrr* To komu mam służyć? Lokaj bez domu to tylko kupa mosiądzu." },
            opts: [
              { text: { en: "Serve me. I have a house. Mostly.", pl: "Służ mnie. Mam dom. Prawie." }, fin: "hire" },
              { text: { en: "Rest. You've earned it.", pl: "Odpocznij. Zasłużyłeś." }, fin: "rest" },
            ] },
          off: { say: { en: "The bell stops. The butler doesn't. He bows and asks, politely, who he should serve now.", pl: "Dzwonek milknie. Lokaj nie. Kłania się i grzecznie pyta, komu ma teraz służyć." },
            opts: [{ text: { en: "Me. Come along.", pl: "Mnie. Chodź za mną." }, fin: "hire" }, { text: { en: "Nobody. Sleep.", pl: "Nikomu. Śpij." }, fin: "rest" }] },
        } },
    ],
    items: { nc_sq_brass_tray: { name: { en: "Tick-Tock's Tray", pl: "Taca Tik-Taka" }, slot: "shield", type: "heavy", armor: 22, weight: 6, value: 500,
      desc: { en: "A Dwemer serving tray. It has stopped arrows, soup and one very angry centurion.", pl: "Dwemerska taca. Zatrzymała strzały, zupę i jednego bardzo wściekłego centuriona." } } },
    reward: { gold: 200, xp: ["Lockpicking", 20] },
    ways: { hire: { flag: "ncsq_butler_hired" }, rest: { items: ["nc_sq_brass_tray"] } },
  });
  NCSIDE.add("sq:reach:service_bell", {
    region: "reach", level: 10, place: "Markarth", after: { q: "sq:reach:dwemer_doorbell", wait: 7200 }, art: "npc-sq-butler",
    need: (S) => !!(S.nc2f && S.nc2f.ncsq_butler_hired),
    giver: { en: "Tick-Tock, a butler", pl: "Tik-Tak, lokaj" },
    name: { en: "Service Bell", pl: "Dzwonek na służbę" },
    surprise: "the butler has 'tidied up' Markarth: he polished the Jarl's throne and arrested a guard for bad posture",
    stages: [
      { title: { en: "A Butler at Large", pl: "Lokaj na wolności" }, text: { en: "Tick-Tock has been 'helping' all over Markarth.", pl: "Tik-Tak „pomaga” w całym Markarcie." },
        talk: "start", nodes: {
          a: { say: { en: "*click* Master! I have polished the throne, sorted the guards by height and arrested one for slouching.", pl: "*klik* Panie! Wypolerowałem tron, ustawiłem strażników według wzrostu i aresztowałem jednego za garbienie się." },
            opts: [
              { text: { en: "[Speech] Tick-Tock, a good butler serves one house.", pl: "[Retoryka] Tik-Tak, dobry lokaj służy jednemu domowi." }, check: { skill: "Speech", dc: 35 }, okFin: "talk", fail: "b" },
              { text: { en: "Let the guard go. Then come home.", pl: "Wypuść strażnika. A potem wracaj do domu." }, go: "b" },
            ] },
          b: { say: { en: "*whirr* Very good, master. The guard may go. His posture remains a disgrace.", pl: "*wrrr* Bardzo dobrze, panie. Strażnik może iść. Jego postawa nadal jest hańbą." },
            opts: [{ text: { en: "Noted.", pl: "Przyjęto do wiadomości." }, fin: "talk" }] },
        } },
    ],
    items: { nc_sq_butler_bell: { name: { en: "Butler's Bell", pl: "Dzwonek na lokaja" }, slot: "amulet", value: 700, weight: 0.3,
      desc: { en: "Ring it and, somewhere, a brass butler sighs. Shopkeepers treat you like nobility.", pl: "Zadzwoń, a gdzieś mosiężny lokaj westchnie. Sklepikarze traktują cię jak szlachtę." } } },
    reward: { gold: 100, items: ["nc_sq_butler_bell"], xp: ["Speech", 20] },
  });

  // ---------------------------------------------------------------- #25 Goat Oracle
  A("npc-sq-goat", "Hilda the oracle goat: a scruffy Reach goat with one white eye, wearing a tiny wreath");
  NCSIDE.add("sq:reach:goat_oracle", {
    region: "reach", level: 4, place: "Karthwasten", art: "npc-sq-goat",
    giver: { en: "Hilda, a goat", pl: "Hilda, koza" },
    name: { en: "Goat Oracle", pl: "Kozia wyrocznia" },
    surprise: "the goat is always right, the next death is yours, and the 'death' is a nap",
    stages: [
      { title: { en: "The Goat Stares", pl: "Koza się gapi" }, text: { en: "A goat in Karthwasten bleats at whoever will die next. It's bleating at you.", pl: "Koza w Karthwasten beczy na tego, kto umrze następny. Beczy na ciebie." },
        talk: "start", who: { name: { en: "Hilda, a goat", pl: "Hilda, koza" } }, nodes: {
          a: { say: { en: "\"Meeeh.\" A farmer whispers: she was right about old Bothvar, and about the chickens.", pl: "„Meeee.” Rolnik szepcze: miała rację co do starego Bothvara i co do kurczaków." },
            opts: [
              { text: { en: "[Illusion] Calm her down.", pl: "[Iluzja] Uspokój ją." }, check: { skill: "Illusion", dc: 25 }, ok: "calm", fail: "stare" },
              { text: { en: "Stare back.", pl: "Odwzajemnij spojrzenie." }, go: "stare" },
            ] },
          calm: { say: { en: "The goat sighs, lies down at your feet, and falls fast asleep. So, a moment later, do you.", pl: "Koza wzdycha, kładzie się u twoich stóp i zasypia jak kamień. Chwilę później ty też." },
            opts: [{ text: { en: "Zzz…", pl: "Chrrr…" }, adv: true }] },
          stare: { say: { en: "You stare. The goat stares. Your eyes get heavy. Very heavy.", pl: "Gapisz się. Koza się gapi. Powieki ci ciążą. Bardzo ciążą." },
            opts: [{ text: { en: "Zzz…", pl: "Chrrr…" }, adv: true }] },
        } },
      { title: { en: "A Little Death", pl: "Mała śmierć" }, text: { en: "You're asleep in a hay pile. Time passes.", pl: "Śpisz w stogu siana. Czas mija." }, wait: 60 },
      { title: { en: "Wake Up", pl: "Pobudka" }, text: { en: "You wake up. The goat is curled on your chest.", pl: "Budzisz się. Koza leży zwinięta na twojej piersi." },
        talk: "end", who: { name: { en: "Hilda, a goat", pl: "Hilda, koza" } }, nodes: {
          a: { say: { en: "The farmer laughs: \"She calls naps too. Looks like she's chosen you.\"", pl: "Rolnik się śmieje: „Drzemki też przepowiada. Wygląda na to, że cię wybrała”." },
            opts: [{ text: { en: "Come on then, goat.", pl: "No to chodź, kozo." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_goat_bell", name: { en: "Hilda's Bell", pl: "Dzwonek Hildy" }, cat: "keepsake", value: 250, weight: 0.3,
      desc: { en: "The oracle goat's bell. When it rings, something bad just missed you.", pl: "Dzwonek kozy-wyroczni. Kiedy dzwoni, właśnie coś złego cię minęło." },
      pfx: [["dodge", 0.03, {}]] }],
    reward: { gold: 40, items: ["tk_sq_goat_bell"] },
  });
})();
