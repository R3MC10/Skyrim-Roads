/* nc_side_b3_falkreath.js: side quests in Falkreath Hold, batch 3. Theme: the dead and what they leave behind.
   [OURS, new campaign, HIDDEN] Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #11, #12, #13, #14, #15 (+ sequel), #18. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_b3_falkreath.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const ADOPT = (id, fx) => { try { if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) NCGEARDATA.ADOPT[id] = ["side quest (batch 3, Falkreath Hold)", fx || null]; } catch (e) { /* registry optional */ } };
  const B = 3;

  // ---------------------------------------------------------------- #11 Dig Them Back
  A("npc-sq3-maskmaker", "Ysolde the mask-maker, a thin grieving woman in a workshop hung with plaster death masks, one still wet");
  NCSIDE.add("sq:falkreath:dig_them_back", {
    batch: B, region: "falkreath", level: 6, place: "Falkreath", art: "npc-sq3-maskmaker",
    giver: t("Runil, the priest of Arkay", "Runil, kapłan Arkaya"),
    name: t("Dig Them Back", "Wykopać ich z powrotem"),
    surprise: "the grave-robber isn't stealing bodies: she takes death masks of the faces before they rot, so someone will still remember them",
    stages: [
      { title: t("Opened Graves", "Rozkopane groby"), text: t("Graves in Falkreath are dug open at night. The bodies are put back, untouched, but faceless dust is everywhere.", "Groby w Falkrecie są nocą rozkopywane. Ciała wracają nietknięte, ale wszędzie pełno gipsowego pyłu."),
        talk: "start", nodes: {
          a: { say: t("Nothing's stolen. Just... plaster dust on their faces. As if someone kissed them goodbye with a trowel.", "Nic nie zginęło. Tylko... gipsowy pył na twarzach. Jakby ktoś pożegnał ich kielnią."),
            opts: [
              { text: t("[Sneak] I'll follow the dust.", "[Skradanie] Pójdę za pyłem."), check: { skill: "Sneak", dc: 30 }, ok: "trail", fail: "watch" },
              { text: t("I'll watch the graveyard tonight.", "Popilnuję dziś cmentarza."), go: "watch" },
            ] },
          trail: { say: t("White footprints lead to a workshop by the lumber mill. Inside, dozens of faces hang from the ceiling.", "Białe ślady prowadzą do warsztatu przy tartaku. W środku z sufitu zwisają dziesiątki twarzy."),
            opts: [{ text: t("Go in.", "Wejdź."), adv: true }] },
          watch: { say: t("At midnight a woman with a bucket of plaster kneels by a fresh grave and starts to cry.", "O północy kobieta z wiadrem gipsu klęka przy świeżym grobie i zaczyna płakać."),
            opts: [{ text: t("Follow her home.", "Idź za nią do domu."), adv: true }] },
        } },
      { title: t("The Mask Workshop", "Warsztat masek"), text: t("Confront the mask-maker in Falkreath.", "Rozmów się z twórczynią masek w Falkrecie."),
        talk: "shop", who: { name: t("Ysolde", "Ysolde") }, nodes: {
          a: { say: t("\"The Hollow eats the forgotten. I'm making sure nobody here is forgotten. Every face, every name, written on the back.\"", "„Pustka pożera zapomnianych. Pilnuję, żeby nikt tu nie został zapomniany. Każda twarz, każde imię, zapisane z tyłu”."),
            opts: [
              { text: t("[Speech] Ask the families first. Then nobody minds.", "[Retoryka] Najpierw zapytaj rodziny. Wtedy nikt nie będzie miał żalu."), check: { skill: "Speech", dc: 35 }, okFin: "talk", fail: "b" },
              { text: t("You're robbing graves. Stop.", "Okradasz groby. Przestań."), go: "b" },
              { text: t("Let me help you carry the masks.", "Pomogę ci nosić maski."), fin: "help" },
            ] },
          b: { say: t("\"Then they'll vanish, and you'll have helped.\" She clutches a mask of a little boy to her chest.", "„To znikną, a ty w tym pomożesz”. Przyciska do piersi maskę małego chłopca."),
            opts: [{ text: t("...Whose is that one?", "...Czyja to maska?"), go: "c" }] },
          c: { say: t("\"Mine. My son. I couldn't remember his face anymore, so I started.\"", "„Moja. Mojego syna. Przestałam pamiętać jego twarz, więc zaczęłam”."),
            opts: [{ text: t("Then keep going. Gently.", "To rób to dalej. Delikatnie."), fin: "help" }, { text: t("[Speech] I'll speak to Runil for you.", "[Retoryka] Porozmawiam za ciebie z Runilem."), check: { skill: "Speech", dc: 20 }, okFin: "talk", failFin: "help" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_plaster_face", name: t("A Plaster Face, Named", "Gipsowa twarz z imieniem"), cat: "keepsake", value: 300, weight: 0.5,
      desc: t("Ysolde made one of you, \"just in case\". The Lantern Road knows your face now.", "Ysolde zrobiła jedną z ciebie, „na wszelki wypadek”. Szlak Latarni zna teraz twoją twarz."),
      pfx: [["curseres", 0.1, {}]] }],
    reward: { gold: 60, items: ["tk_sq3_plaster_face"], xp: ["Speech", 25] },
    ways: { talk: { flag: "nc_lantern_favour" }, help: { flag: "nc_lantern_favour", xp: ["Restoration", 20] } },
  });

  // ---------------------------------------------------------------- #12 The Undertaker's Debt
  A("npc-sq3-undertaker", "Ulf Coffinwright, a big gentle undertaker measuring himself for a coffin with a knotted string");
  NCSIDE.add("sq:falkreath:undertakers_debt", {
    batch: B, region: "falkreath", level: 10, place: "Falkreath", art: "npc-sq3-undertaker",
    giver: t("Ulf Coffinwright, the undertaker", "Ulf Trumniarz, grabarz"),
    name: t("The Undertaker's Debt", "Dług grabarza"),
    surprise: "he owes Morrowane a coffin, and the coffin is for himself, due today: the debt-collector arrives at sundown",
    stages: [
      { title: t("A Coffin Due", "Trumna na termin"), text: t("Falkreath's undertaker is building a coffin his own size.", "Grabarz z Falkretu zbija trumnę na swój rozmiar."),
        talk: "start", nodes: {
          a: { say: t("Years ago I promised a stranger \"the next coffin I make\" for a loan. Today a letter came. It says the coffin is due. Filled.", "Lata temu obiecałem obcemu „następną trumnę, jaką zrobię” za pożyczkę. Dziś przyszedł list. Że trumna jest wymagalna. Pełna."),
            opts: [
              { text: t("Who comes to collect?", "Kto przyjdzie ją odebrać?"), go: "b" },
              { text: t("[Speech] Read me the exact words.", "[Retoryka] Przeczytaj mi dokładne słowa."), check: { skill: "Speech", dc: 35 }, ok: "loophole", fail: "b" },
            ] },
          loophole: { say: t("\"The next coffin I make.\" Not \"a coffin with me in it\". You see Ulf realise it at the same moment you do.", "„Następna trumna, jaką zrobię”. Nie „trumna ze mną w środku”. Widzisz, że Ulf zrozumiał to w tej samej chwili co ty."),
            opts: [{ text: t("Then we give him exactly that.", "To dajmy mu dokładnie to."), adv: true }] },
          b: { say: t("\"A Tallyman. At sundown, by the graveyard gate.\"", "„Rachmistrz. O zachodzie, przy bramie cmentarza”."),
            opts: [{ text: t("I'll be there.", "Będę tam."), adv: true }] },
        } },
      { title: t("Sundown", "Zachód słońca"), text: t("Meet the Tallyman at Falkreath's graveyard gate.", "Spotkaj Rachmistrza przy bramie cmentarza w Falkrecie."),
        talk: "collect", who: { name: t("The Tallyman", "Rachmistrz") }, nodes: {
          a: { say: t("A thin grey man with an abacus. \"One coffin. Filled. Debts are debts.\"", "Chudy szary człowiek z liczydłem. „Jedna trumna. Pełna. Dług to dług”."),
            opts: [
              { text: t("[Speech] The contract says the next coffin he makes. Here it is. Empty, as written.", "[Retoryka] Umowa mówi o następnej trumnie, jaką zrobi. Proszę. Pusta, jak napisano."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "angry" },
              { text: t("[Alchemy] Give him a coffin filled with a sleeping-draught Ulf. A fake.", "[Alchemia] Daj mu trumnę z Ulfem po wywarze nasennym. Na niby."), check: { skill: "Alchemy", dc: 40 }, okFin: "trick", fail: "angry" },
              { text: t("He's not dying today.", "On dziś nie umrze."), go: "angry" },
            ] },
          angry: { say: t("The abacus clicks. Graves crack. The dead climb out to pay what's owed.", "Liczydło stuka. Groby pękają. Umarli wychodzą spłacić dług."),
            opts: [{ text: t("Fight.", "Walcz."), adv: true }] },
        } },
      { title: t("The Dead Pay Up", "Umarli płacą"), text: t("Break the Tallyman's claim in Bloated Man's Grotto, where his ledger hides.", "Złam roszczenie Rachmistrza w Grocie Opuchlaka, gdzie ukrył księgę."), clear: "Bloated Man's Grotto" },
      { title: t("Alive", "Żywy"), text: t("Tell Ulf he's free.", "Powiedz Ulfowi, że jest wolny."),
        talk: "end", at: "Falkreath", nodes: {
          a: { say: t("Ulf burns the coffin in the town square and hands you the spade he's dug three hundred graves with.", "Ulf pali trumnę na rynku i daje ci łopatę, którą wykopał trzysta grobów."),
            opts: [{ text: t("Take it.", "Weź ją."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_gravedigger_spade: { name: t("Gravedigger's Spade", "Łopata grabarza"), slot: "weapon", hands: 2, skill: "Two-Handed", damage: 15, weight: 9, value: 800,
      desc: t("Three hundred graves, and not one dug in anger. Treasure comes up faster for it.", "Trzysta grobów i żaden wykopany w gniewie. Dzięki niej skarby szybciej wychodzą na wierzch.") } },
    reward: { gold: 120, items: ["nc_sq3_gravedigger_spade"], xp: ["Speech", 30] },
    ways: { talk: { gold: 80 }, trick: { xp: ["Alchemy", 40] } },
  });
  ADOPT("nc_sq3_gravedigger_spade", { p: [["digloot", 0.25, {}]] });

  // ---------------------------------------------------------------- #13 Wolf at the Door
  A("npc-sq3-wolfwife", "Dagny, a farmwife holding a lantern at her door, a grey wolf sitting politely on the step");
  NCSIDE.add("sq:falkreath:wolf_at_the_door", {
    batch: B, region: "falkreath", level: 9, place: "Half-Moon Mill", art: "npc-sq3-wolfwife",
    giver: t("Dagny, a miller's wife", "Dagny, żona młynarza"),
    name: t("Wolf at the Door", "Wilk pod drzwiami"),
    surprise: "the wolf that knocks every night is her husband, cursed, and he has forgotten he was ever a man: he only remembers the door",
    stages: [
      { title: t("Knock, Knock", "Puk, puk"), text: t("A wolf knocks on Dagny's door every night at Half-Moon Mill.", "Co noc wilk puka do drzwi Dagny w Młynie Półksiężyca."),
        talk: "start", nodes: {
          a: { say: t("Three knocks. Every night since my Hakon went hunting and didn't come back. It's a wolf. It knocks like him.", "Trzy puknięcia. Co noc, odkąd mój Hakon poszedł na polowanie i nie wrócił. To wilk. Puka jak on."),
            opts: [{ text: t("I'll open the door tonight.", "Dziś w nocy otworzę drzwi."), adv: true }] },
        } },
      { title: t("Open the Door", "Otwórz drzwi"), text: t("Wait for the knock at Half-Moon Mill.", "Zaczekaj na pukanie w Młynie Półksiężyca."),
        talk: "door", who: { name: t("The wolf", "Wilk") }, nodes: {
          a: { say: t("Three knocks. A grey wolf with a wedding band on a leather cord round its neck. It looks past you, at Dagny.", "Trzy puknięcia. Szary wilk z obrączką na rzemyku na szyi. Patrzy obok ciebie, na Dagny."),
            opts: [
              { text: t("[Restoration] Try to see what's inside it.", "[Przywracanie] Spróbuj zobaczyć, co jest w środku."), check: { skill: "Restoration", dc: 40 }, ok: "man", fail: "b" },
              { text: t("Let it in.", "Wpuść go."), go: "b" },
            ] },
          b: { say: t("It walks to the fireplace and lies where Hakon's chair used to be. Dagny sobs once. She knows.", "Podchodzi do kominka i kładzie się tam, gdzie stało krzesło Hakona. Dagny raz łka. Wie."),
            opts: [{ text: t("It's him. There might be a cure.", "To on. Może jest lekarstwo."), go: "man" }] },
          man: { say: t("A hunter's curse, old and simple. Glenmoril's witches sell the cure, or a collar to keep the man in charge of the wolf.", "Klątwa łowcy, stara i prosta. Wiedźmy z Glenmoril sprzedają lek albo obrożę, dzięki której człowiek panuje nad wilkiem."),
            opts: [{ text: t("I'll go to Glenmoril.", "Pójdę do Glenmoril."), adv: true }] },
        } },
      { title: t("The Witches' Price", "Cena wiedźm"), text: t("Get the cure or the collar from Glenmoril Coven.", "Zdobądź lek albo obrożę w Sabacie Mrocznej Doliny."), clear: "Glenmoril Coven" },
      { title: t("Hakon's Choice", "Wybór dla Hakona"), text: t("Return to Half-Moon Mill.", "Wróć do Młyna Półksiężyca."),
        talk: "end", nodes: {
          a: { say: t("Dagny holds the cure in one hand and the collar in the other. \"As a man he'll remember the war. As a wolf he's... happy.\"", "Dagny trzyma lek w jednej ręce, a obrożę w drugiej. „Jako człowiek będzie pamiętał wojnę. Jako wilk jest... szczęśliwy”."),
            opts: [
              { text: t("Give him the cure.", "Daj mu lek."), fin: "cure" },
              { text: t("The collar. Let him choose each night.", "Obroża. Niech co noc sam wybiera."), fin: "collar" },
            ] },
        } },
    ],
    items: { nc_sq3_wolf_band: { name: t("Hakon's Wolf-Band", "Wilcza obrączka Hakona"), slot: "ring", value: 700, weight: 0.1,
      desc: t("A wedding band worn on a wolf's neck for a year. It smells of rain and remembers its way home.", "Obrączka, którą przez rok nosił wilk na szyi. Pachnie deszczem i pamięta drogę do domu.") } },
    reward: { gold: 80, items: ["nc_sq3_wolf_band"], xp: ["Restoration", 30] },
    ways: { cure: { flag: "nc_hakon_man" }, collar: { flag: "nc_hakon_wolf", xp: ["Speech", 30] } },
  });
  ADOPT("nc_sq3_wolf_band", { p: [["travel", 0.06, {}], ["out", 0.05, { tag: ["animal"] }]] });

  // ---------------------------------------------------------------- #14 Hunter's Last Arrow
  A("npc-sq3-oldhunter", "Old Bjarni, a white-bearded hunter stringing a bow with trembling hands, one arrow fletched with a white feather");
  NCSIDE.add("sq:falkreath:last_arrow", {
    batch: B, region: "falkreath", level: 12, place: "Falkreath", art: "npc-sq3-oldhunter",
    giver: t("Old Bjarni, a hunter", "Stary Bjarni, myśliwy"),
    name: t("Hunter's Last Arrow", "Ostatnia strzała myśliwego"),
    surprise: "the prey he wants to hunt is his own ghost from a few weeks in the future, standing at the spot where he will die",
    stages: [
      { title: t("One Last Hunt", "Ostatnie polowanie"), text: t("An old hunter in Falkreath wants a companion for one last hunt.", "Stary myśliwy w Falkrecie szuka towarzysza na ostatnie polowanie."),
        talk: "start", nodes: {
          a: { say: t("There's a white stag in the pines I've seen every night for a month. Nobody else sees it. Come with me. I've one arrow left in me.", "W sośninie jest biały jeleń. Widzę go co noc od miesiąca. Nikt inny go nie widzi. Chodź ze mną. Została mi jedna strzała."),
            opts: [{ text: t("Lead the way.", "Prowadź."), adv: true }] },
        } },
      { title: t("The White Stag", "Biały jeleń"), text: t("Track the white stag near Pinewatch.", "Wytrop białego jelenia w pobliżu Sosnowej Strażnicy."), go: "Pinewatch" },
      { title: t("What Waits in the Pines", "Co czeka w sośninie"), text: t("Face what Bjarni has been seeing.", "Stań przed tym, co widywał Bjarni."),
        talk: "ghost", at: "Pinewatch", who: { name: t("A pale hunter", "Blady myśliwy") }, nodes: {
          a: { say: t("It isn't a stag. It's a pale old hunter, exactly Bjarni, with an arrow in his chest and a date carved on the arrow. Next month.", "To nie jeleń. To blady stary myśliwy, cały Bjarni, ze strzałą w piersi i datą wyrytą na strzale. Za miesiąc."),
            opts: [
              { text: t("[Archery] Shoot the arrow out of the ghost's hand.", "[Łucznictwo] Zestrzel strzałę z ręki ducha."), check: { skill: "Archery", dc: 45 }, ok: "changed", fail: "b" },
              { text: t("[Speech] Bjarni, talk to him. To yourself.", "[Retoryka] Bjarni, porozmawiaj z nim. Ze sobą."), check: { skill: "Speech", dc: 40 }, ok: "peace", fail: "b" },
              { text: t("Get Bjarni out of here.", "Zabierz stąd Bjarniego."), go: "b" },
            ] },
          b: { say: t("Bjarni raises his bow at his own ghost. His hands stop shaking. \"So that's how. Well. Not today.\"", "Bjarni unosi łuk na własnego ducha. Ręce przestają mu drżeć. „Więc to tak. No cóż. Nie dziś”."),
            opts: [{ text: t("Not today.", "Nie dziś."), fin: "fight" }] },
          changed: { say: t("Your arrow knocks the ghost's arrow away. The date on it blurs. The ghost nods and fades, younger.", "Twoja strzała wytrąca duchowi strzałę. Data się rozmywa. Duch kiwa głową i blednie, młodszy."),
            opts: [{ text: t("Fate can miss too.", "Los też potrafi chybić."), fin: "fate" }] },
          peace: { say: t("The two old men look at each other a long time. \"Was it a good hunt?\" \"The best.\" The ghost goes. Bjarni smiles.", "Dwaj starcy długo na siebie patrzą. „Udane było polowanie?” „Najlepsze”. Duch odchodzi. Bjarni się uśmiecha."),
            opts: [{ text: t("Let's go home.", "Wracajmy do domu."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_last_arrow: { name: t("Bjarni's Last Arrow", "Ostatnia strzała Bjarniego"), slot: "misc", value: 600, weight: 0.1,
      desc: t("White-fletched. He never shot it. Kept in your quiver, it steadies your aim.", "Z białą lotką. Nigdy jej nie wypuścił. Trzymana w kołczanie uspokaja ci rękę.") } },
    reward: { gold: 70, items: ["nc_sq3_last_arrow"], xp: ["Archery", 40] },
    ways: { fate: { flag: "nc_bjarni_lives" }, talk: { flag: "nc_bjarni_lives" } },
  });
  ADOPT("nc_sq3_last_arrow", { p: [["hit", 0.04, { sk: "Archery" }], ["crit", 0.03, { sk: "Archery" }]] });

  // ---------------------------------------------------------------- #15 The Lake of Lanterns (+ sequel)
  A("npc-sq3-lanternlake", "Fisherman Sven on a jetty at night, paper lanterns drifting on Lake Ilinalta behind him");
  NCSIDE.add("sq:falkreath:lake_of_lanterns", {
    batch: B, region: "falkreath", level: 8, place: "Falkreath", art: "npc-sq3-lanternlake",
    giver: t("Sven Nightnet, a fisherman", "Sven Nocna Sieć, rybak"),
    name: t("The Lake of Lanterns", "Jezioro latarni"),
    surprise: "the lanterns floating on Lake Ilinalta at night are messages from the drowned, each addressed to someone still alive",
    stages: [
      { title: t("Lights on the Water", "Światła na wodzie"), text: t("Paper lanterns float on Lake Ilinalta every night. Nobody lights them.", "Co noc po Jeziorze Ilinalty płyną papierowe latarnie. Nikt ich nie zapala."),
        talk: "start", nodes: {
          a: { say: t("I fished one out. There's writing inside the paper. \"Tell Signy I found the ring.\" Signy's my sister. Her husband drowned in '02.", "Wyłowiłem jedną. Na papierze w środku jest pismo. „Powiedz Signy, że znalazłem pierścień”. Signy to moja siostra. Jej mąż utonął w drugim roku."),
            opts: [{ text: t("Let's find where they come from.", "Sprawdźmy, skąd przypływają."), adv: true }] },
        } },
      { title: t("Ilinalta's Deep", "Głębia Ilinalty"), text: t("Dive the ruin under the lake where the lanterns rise.", "Zanurz się w ruinach pod jeziorem, skąd wypływają latarnie."), clear: "Ilinalta's Deep" },
      { title: t("A Lantern for Signy", "Latarnia dla Signy"), text: t("Bring the message to Signy in Falkreath.", "Zanieś wiadomość Signy w Falkrecie."),
        talk: "end", at: "Falkreath", who: { name: t("Signy", "Signy") }, nodes: {
          a: { say: t("At the bottom, a drowned man had been writing on lantern paper with lake-ink. His last one is a map, folded small. And the ring.", "Na dnie utopiony pisał jeziornym atramentem na papierze latarni. Ostatnia kartka to mapa, mocno złożona. I pierścień."),
            opts: [
              { text: t("Give Signy the ring and the message.", "Daj Signy pierścień i wiadomość."), fin: "talk" },
              { text: t("[Speech] Read it to her. Gently.", "[Retoryka] Przeczytaj jej to. Delikatnie."), check: { skill: "Speech", dc: 25 }, okFin: "kind", failFin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_drowned_map: { name: t("A Drowned Man's Map", "Mapa topielca"), slot: "misc", value: 100, weight: 0.1,
      desc: t("Lake-ink on lantern paper. An X near Bloated Man's Grotto, and \"for Signy's girl\".", "Jeziorny atrament na papierze latarni. Krzyżyk przy Grocie Opuchlaka i dopisek „dla córki Signy”.") } },
    reward: { gold: 50, items: ["nc_sq3_drowned_map"], xp: ["Speech", 20] },
    ways: { kind: { xp: ["Speech", 30] } },
  });
  NCSIDE.add("sq:falkreath:drowned_treasure", {
    batch: B, region: "falkreath", level: 9, place: "Falkreath", art: "npc-sq3-lanternlake",
    after: { q: "sq:falkreath:lake_of_lanterns", wait: 7200 },
    giver: t("Signy's daughter, Asta", "Asta, córka Signy"),
    name: t("For Signy's Girl", "Dla córki Signy"),
    surprise: "the treasure is a dowry the drowned man saved for a niece he never met: Asta wants you to spend half of it on the lake's other lanterns",
    stages: [
      { title: t("The X", "Krzyżyk"), text: t("Asta wants to dig up what the drowned man left her.", "Asta chce wykopać to, co zostawił jej topielec."),
        talk: "start", nodes: {
          a: { say: t("Mother says Uncle Torsten drew it for me. He drowned before I was born. Will you come?", "Mama mówi, że wujek Torsten narysował to dla mnie. Utonął, zanim się urodziłam. Pójdziesz ze mną?"),
            opts: [{ text: t("Let's dig.", "Kopiemy."), adv: true }] },
        } },
      { title: t("Under the Grotto", "Pod grotą"), text: t("Dig near Bloated Man's Grotto.", "Kop przy Grocie Opuchlaka."), go: "Bloated Man's Grotto" },
      { title: t("The Dowry", "Posag"), text: t("Open the box with Asta.", "Otwórz skrzynkę z Astą."),
        talk: "end", at: "Bloated Man's Grotto", nodes: {
          a: { say: t("Silver, a lot of it, and a note: \"For the girl. Be braver than me.\" Asta counts it, then splits it. \"Half for the other lanterns. Everyone should get their letter.\"", "Srebro, dużo, i liścik: „Dla dziewczynki. Bądź odważniejsza niż ja”. Asta liczy, potem dzieli. „Połowa na inne latarnie. Każdy powinien dostać swój list”."),
            opts: [{ text: t("I'll help deliver them.", "Pomogę je rozdać."), fin: "talk" }, { text: t("Keep it all, Asta. He wanted that.", "Zatrzymaj wszystko, Asto. Tak chciał."), fin: "keep" }] },
        } },
    ],
    reward: { gold: 200, xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_lanterns_delivered", xp: ["Speech", 30] }, keep: { gold: 100 } },
  });

  // ---------------------------------------------------------------- #18 Mother Moon
  A("npc-sq3-alpha", "Hjordis, a werewolf alpha in half-human form, heavily pregnant, sitting on a rock under the moon with a torch for a flag of truce");
  NCSIDE.add("sq:falkreath:mother_moon", {
    batch: B, region: "falkreath", level: 14, place: "Falkreath", art: "npc-sq3-alpha",
    giver: t("A wolf-pack messenger", "Posłaniec wilczej watahy"),
    name: t("Mother Moon", "Matka Księżyc"),
    surprise: "the werewolf pack offering a truce isn't scheming: the alpha is pregnant and the Hollow hounds have been hunting her pups' scent",
    stages: [
      { title: t("A Truce Offered", "Propozycja rozejmu"), text: t("A werewolf messenger brings a torch and a request to parley.", "Wilkołaczy posłaniec przynosi pochodnię i prośbę o rozmowę."),
        talk: "start", nodes: {
          a: { say: t("\"The alpha will speak to the one who isn't afraid. Moss Mother Cavern. Come alone. Come before the moon is full.\"", "„Alfa porozmawia z kimś, kto się nie boi. Grota Porostowej Matki. Przyjdź {g:sam|sama}. Przyjdź przed pełnią”."),
            opts: [
              { text: t("I'll come.", "Przyjdę."), adv: true },
              { text: t("[Speech] Why should I trust a wolf?", "[Retoryka] Czemu {g:miałbym|miałabym} ufać wilkowi?"), check: { skill: "Speech", dc: 30 }, ok: "b", fail: "b" },
            ] },
          b: { say: t("\"Because wolves who want to kill you don't send torches.\"", "„Bo wilki, które chcą cię zabić, nie wysyłają pochodni”."),
            opts: [{ text: t("Fair. I'll come.", "Słusznie. Przyjdę."), adv: true }] },
        } },
      { title: t("The Alpha", "Alfa"), text: t("Meet the alpha at Moss Mother Cavern.", "Spotkaj alfę w Grocie Porostowej Matki."),
        talk: "alpha", at: "Moss Mother Cavern", who: { name: t("Hjordis", "Hjordis") }, nodes: {
          a: { say: t("She's huge and very pregnant. \"Grey hounds with no smell hunt us. My pups will be born in three nights. I need somewhere with walls.\"", "Jest ogromna i w zaawansowanej ciąży. „Szare psy bez zapachu na nas polują. Moje szczenięta urodzą się za trzy noce. Potrzebuję miejsca z murami”."),
            opts: [
              { text: t("The Companions take in wolves. Jorrvaskr.", "Towarzysze przyjmują wilki. Jorrvaskr."), go: "comp" },
              { text: t("The Lodge at Kynesgrove knows monsters. They'll guard you.", "Leśnicza Chata w Kynesgrove zna potwory. Będą cię pilnować."), go: "lodge" },
              { text: t("Then we fight the hounds here.", "To walczmy z psami tutaj."), go: "hounds" },
            ] },
          comp: { say: t("\"Ysgramor's people? They'll want something.\" She thinks. \"Fine. They can have the pups' oath when they're grown.\"", "„Ludzie Ysgramora? Będą czegoś chcieli”. Zastanawia się. „Dobrze. Dostaną przysięgę szczeniąt, gdy dorosną”."),
            opts: [{ text: t("Then we go, now.", "To idziemy, już."), fin: "companions" }] },
          lodge: { say: t("\"The hunters? They'll study my children.\" A long pause. \"Better studied than eaten.\"", "„Myśliwi? Będą badać moje dzieci”. Długa pauza. „Lepiej badane niż zjedzone”."),
            opts: [{ text: t("Then we go, now.", "To idziemy, już."), fin: "lodge" }] },
          hounds: { say: t("The cave goes silent. The hounds are already here.", "W jaskini zapada cisza. Psy już tu są."),
            opts: [{ text: t("Hold the entrance.", "Utrzymaj wejście."), adv: true }] },
        } },
      { title: t("Hold the Cave", "Utrzymaj jaskinię"), text: t("Clear the Hollow hounds from Moss Mother Cavern.", "Wybij psy Pustki z Jaskini Matki Mchu."), clear: "Moss Mother Cavern" },
      { title: t("Three Pups", "Trzy szczenięta"), text: t("See the alpha one last time.", "Zobacz się z alfą ostatni raz."),
        talk: "end", at: "Moss Mother Cavern", nodes: {
          a: { say: t("Three pups, eyes still shut. Hjordis presses a moonstone claw into your hand. \"If you ever need a pack, howl.\"", "Trzy szczenięta, jeszcze ślepe. Hjordis wciska ci w dłoń księżycowy pazur. „Jeśli kiedyś będziesz potrzebować watahy, zawyj”."),
            opts: [{ text: t("Look after them.", "Dbaj o nie."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_moon_claw", name: t("Hjordis's Moon Claw", "Księżycowy pazur Hjordis"), cat: "trophy", value: 900, weight: 0.2,
      desc: t("A moonstone claw from a mother wolf. Beasts flinch from you, and sometimes the pack answers.", "Księżycowy pazur matki-wilczycy. Zwierzęta się ciebie boją, a czasem odpowiada wataha."),
      pfx: [["in", -0.05, { tag: ["animal"] }]], on: [{ ev: "turn", ch: 0.08, do: { dmg: 14 }, say: t("a wolf howls back from the dark", "z ciemności odpowiada wycie") }] }],
    reward: { gold: 100, items: ["tk_sq3_moon_claw"], xp: ["Speech", 30] },
    ways: { companions: { flag: "nc_pack_companions" }, lodge: { flag: "nc_pack_lodge" }, fight: { xp: ["One-Handed", 40] } },
  });
})();
