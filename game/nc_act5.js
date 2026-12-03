/* nc_act5.js: ACT V of the new campaign, "The Sea of Ice" (CAMPAIGN2.md §6.4). [OURS] Hidden behind CAMPAIGN2.
   One main path, 15 stages. Morrowane's Tallymen have opened an account in your name: the debt hunt. Odalys reads the
   ledger page they left behind (✦ the interest isn't paid in gold: every day someone who knows you forgets you a little —
   Riverwood's innkeeper has already stopped saying your name); Debt-Hounds run you down on the road; the College finds
   the only witness to the old bargain that was never forgotten, because it was never remembered at all: Ithrael's frozen
   moments in the Stilled Sea; a ship north from Dawnstar (Sela Brightwater, or Captain Hrefna if you gave the pirates
   their seat at the Moot); wow: the Far-North, waves standing like glass mountains; Rimehaven (✦ its elder stopped in the
   middle of a sentence forty winters ago and the town still finishes it for him, a different ending every night); the
   Stilled Sea; the frozen moments: drowned sailors, a dragon caught mid-fall (endgame seed) and Valdemar at the moment he
   signed: ✦ the lie: Morrowane came to him dressed as Stendarr, and the contract was written as a Divine's blessing; the
   Stillkeeper of the Ice Library (boss) guards the moment; the Held Breath; home across the ice; the Long Truce cracks over
   a massacre blamed on the Accord (the Moot's own quest "Two Banners, One Face" unmasks the Smiler; the story asks you to
   hold the march); back to the Counting Table at Shor's Stone: ✦ Valdemar isn't dust — the Tallymen took him as
   collateral, and the dust was only his borrowed years; the Breaking of the Debt: Morrowane's Collector (siege horror boss);
   Valdemar's last debt: he ages twelve hundred years in a breath, and his last words name the Ashfold; the act end: the
   Ashfold is the Unwritten, Nhal's realm leaking into the world, and it is crawling toward Whiterun (the border starts to
   move: nc_regions.js crawl clock).
   Starts when Act IV ends (nc_act4's last stage starts "nc_act5"). At the end: nc_act5_done, the Ashfold crawl starts
   (NCREG.setAct again after the flag), nc_act6 starts if it exists.
   Built on nc_story.js (NCQ), dialogue2.js, scenes.js, nc_bossphases.js (Stillkeeper + the Collector), nc_regions.js
   (the Far-North opens at stage 3), nc_remember.js / nc_ember.js (Hearthlight strength reads the Remembering), nc_fac_moot.js.
   Flags other content reads: nc5_open, nc5_hounds, nc5_proof, nc5_ship, nc5_ship_hrefna, nc5_town, nc5_lie_seen,
   nc5_dragon_seen (endgame seed), nc5_signature, nc5_home, nc5_truce_held, nc5_valdemar_found, nc5_debt_void,
   nc5_valdemar_end, nc_act5_done. */
(() => {
  const t = NCQ.t;
  const F = NCQ.foe;
  const TORVAR = t("Torvar Ashring", "Torvar Popielny Pierścień"), ODALYS = t("Odalys Varn", "Odalys Varn"), SELA = t("Sela Brightwater", "Sela Jasnowoda");
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title, comp) => ({ name, title, comp });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";
  const sqDone = (id) => (S) => { try { const x = (S.ncsq || {})[id]; return !!(x && x.done != null) || !!(S.quests && S.quests[id] && S.quests[id].done); } catch (e) { return false; } };

  // ---------------------------------------------------------------- bosses
  if (typeof NCBOSS !== "undefined" && NCBOSS.def) {
    try {
      NCBOSS.def("ncb_stillkeeper", { ep: ["Keeper of the Last Moment"], th: [0.66, 0.33], tele: [["slam"], ["stillfall"], ["stillfall", "sweep"]],
        ph: [null,
          { fx: ["adds", "stillness"], say: "{0} opens a drawer of the library. Moment Thieves climb out of it", add: "Moment Thieves", adds: 2, party: ["enrageTimer"] },
          { fx: ["arena"], say: "{0} stops the moment you're standing in", hz: "Glass-ice", el: "frost", arena: "stilledsea", party: ["veil"] }] });
    } catch (e) { /* the fight still works as a plain elite */ }
  }

  // ---------------------------------------------------------------- foes
  const FOES = {
    hounds: F(t("Morrowane's Debt-Hounds", "Ogary Długów Morrowane"), 315, 22, ["demon", "beast"], { hollow: "debt_hound",
      text: t("Three grey dogs come down the road in step, noses to the ground, following your footprints back to every place you've ever slept.", "Trzy szare psy idą drogą równym krokiem, nosy przy ziemi, idąc twoimi śladami z powrotem do każdego miejsca, gdzie kiedykolwiek spałeś.") }),
    stilled: F(t("The Stilled", "Zastygli"), 420, 28, ["demon", "undead"], { hollow: "stillwraith",
      text: t("Sailors stand on the ice in a ring, half a step into a dance, frost in their beards. When you come close, they finish the step.", "Marynarze stoją na lodzie w kręgu, w pół kroku tańca, ze szronem w brodach. Kiedy podchodzisz, kończą ten krok.") }),
    keeper: F(t("The Stillkeeper", "Strażnik Bezruchu"), 590, 37, ["demon", "undead", "elite"], { hollow: "stillwraith", boss: true, bossProf: "ncb_stillkeeper", epithet: "Keeper of the Last Moment",
      text: t("A librarian of white ice, very tall, very thin, with a drawer for a chest. Inside the drawer, a moment: a man in a priest's robe, holding a pen.", "Bibliotekarz z białego lodu, bardzo wysoki, bardzo chudy, z szufladą zamiast piersi. W szufladzie chwila: człowiek w szacie kapłana, z piórem w dłoni.") }),
    collector: F(t("Morrowane's Collector", "Poborca Morrowane"), 280, 18.5, ["demon", "giant", "elite"], { hollow: "the_collector", boss: true, bossProf: "ncb_the_collector", epithet: "Siege horror of the Thousand Debts",
      text: t("A giant made of signed paper, folded and folded again, with a sack over its shoulder. The sack moves. Something inside it is counting.", "Olbrzym z podpisanego papieru, złożony i złożony jeszcze raz, z workiem na ramieniu. Worek się rusza. Coś w środku liczy.") }),
  };

  // ---------------------------------------------------------------- rewards
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_frozen_signature: { name: "The Frozen Signature", slot: "misc", weight: 1, value: 0, noTrade: true, quest: true,
      desc: "A shard of clear ice the size of a book. Inside it, a priest's hand is signing a contract under a blessing that isn't one. It never melts." },
    nc_tally_page: { name: "Account Page: The Ember", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true,
      desc: "Debt-silver paper. Your name at the top. Under it, a column of names that grows every morning: the people who have started to forget you." },
    nc_rime_harpoon: { name: "Rimehaven Harpoon", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 26, weight: 16, value: 2300, unique: true,
      desc: "Whale-bone shaft, rime-iron head. Rimehaven's whalers say it was made for 'the one who finishes the sentence'. It is always slightly colder than the air.",
      enchant: { effect: "frost", magnitude: 14, max_magnitude: 30, base_cost: 12, capacity: 1600 } },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_held_breath", name: "Artifact: The Held Breath", cat: "artifact", owner: "ithrael", value: 3400,
      desc: "A bead of air frozen solid. Hold it in your mouth and the world waits for you, just for a moment. Ithrael gave it to no one: you took it from his library.",
      pfx: [["tbinit", 2, {}], ["statusshort", 1, {}]], on: [{ ev: "turn", ch: 0.15, do: { ap: 1 }, say: "the Held Breath stops the world for one heartbeat" }] });
    TRINKETS.define({ id: "tk_nc_unpaid_coin", name: "Artifact: The Unpaid Coin", cat: "artifact", owner: "morrowane", value: 3200,
      desc: "The coin the Collector was carrying when it fell, stamped with your face. Borrowed strength: you hit harder, and the bill is always a little more than you expected.",
      pfx: [["out", 0.14, {}], ["in", 0.05, {}], ["gold", 0.05, {}]], on: [{ ev: "kill", ch: 0.5, do: { healPct: 0.04 }, say: "the Unpaid Coin collects a little back" }] });
    TRINKETS.define({ id: "tk_nc_small_mercies", name: "Artifact: Ledger of Small Mercies", cat: "artifact", owner: "morrowane", value: 3000,
      desc: "Valdemar's last ledger. Every page is a kindness somebody never paid back. He gave it to you with his last breath: 'Collect these instead.'",
      pfx: [["enctalk", 0.08, {}], ["allies", 0.06, {}]], on: [{ ev: "heal", do: { healPct: 0.05 }, say: "a page of small mercies turns" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "The Frozen Signature": "Zamrożony podpis", "A shard of clear ice the size of a book. Inside it, a priest's hand is signing a contract under a blessing that isn't one. It never melts.": "Odłamek przejrzystego lodu wielkości księgi. W środku dłoń kapłana podpisuje umowę pod błogosławieństwem, które nim nie jest. Nigdy się nie topi.",
    "Account Page: The Ember": "Strona rachunku: Żarzewie", "Debt-silver paper. Your name at the top. Under it, a column of names that grows every morning: the people who have started to forget you.": "Papier ze srebra długu. Twoje imię na górze. Pod nim kolumna imion, która rośnie każdego ranka: ludzie, którzy zaczęli o tobie zapominać.",
    "Rimehaven Harpoon": "Harpun ze Szronowej Przystani", "Whale-bone shaft, rime-iron head. Rimehaven's whalers say it was made for 'the one who finishes the sentence'. It is always slightly colder than the air.": "Drzewce z wielorybiej kości, grot ze szronożelaza. Wielorybnicy ze Szronowej Przystani mówią, że zrobiono go „dla tego, kto dokończy zdanie”. Zawsze jest odrobinę zimniejszy od powietrza.",
    "Artifact: The Held Breath": "Artefakt: Wstrzymany Oddech", "A bead of air frozen solid. Hold it in your mouth and the world waits for you, just for a moment. Ithrael gave it to no one: you took it from his library.": "Kropla powietrza zamrożona na kamień. Weź ją do ust, a świat na ciebie zaczeka, tylko przez chwilę. Ithrael nikomu jej nie dał: zabrałeś ją z jego biblioteki.",
    "the Held Breath stops the world for one heartbeat": "Wstrzymany Oddech zatrzymuje świat na jedno uderzenie serca",
    "Artifact: The Unpaid Coin": "Artefakt: Niezapłacona Moneta", "The coin the Collector was carrying when it fell, stamped with your face. Borrowed strength: you hit harder, and the bill is always a little more than you expected.": "Moneta, którą Poborca niósł, kiedy upadł, z twoją twarzą. Pożyczona siła: uderzasz mocniej, a rachunek zawsze jest trochę wyższy, niż się spodziewałeś.",
    "the Unpaid Coin collects a little back": "Niezapłacona Moneta ściąga trochę z powrotem",
    "Artifact: Ledger of Small Mercies": "Artefakt: Księga Drobnych Łask", "Valdemar's last ledger. Every page is a kindness somebody never paid back. He gave it to you with his last breath: 'Collect these instead.'": "Ostatnia księga Valdemara. Każda strona to dobroć, której ktoś nigdy nie oddał. Dał ci ją z ostatnim tchnieniem: „Ściągaj lepiej te”.",
    "a page of small mercies turns": "przewraca się strona drobnych łask",
    "Moment Thieves": "Złodzieje Chwil", "Keeper of the Last Moment": "Strażnik Ostatniej Chwili", "Glass-ice": "Szklany lód",
    "{0} opens a drawer of the library. Moment Thieves climb out of it": "{0} otwiera szufladę biblioteki. Wychodzą z niej Złodzieje Chwil",
    "{0} stops the moment you're standing in": "{0} zatrzymuje chwilę, w której stoisz",
    "Siege horror of the Thousand Debts": "Oblężnicza groza Tysiąca Długów",
  });

  // ---------------------------------------------------------------- scenes (scenes.js shape)
  const SC = (def) => SCENEHOOK.define({ nc2: true, resume: true, ...def });
  SC({ id: "nc5_open", title: t("The Sea of Ice", "Morze Lodu"), mood: "night", shots: [
    { kind: "still", art: "nc5-ledger", paint: "night", pan: "in", what: "Night road outside Riverwood: a Tallyman (eyeless clerk in grey) sitting at a small table in the snow, writing in a ledger by lantern light; the ledger's page has the hero's name at the top and a growing column of names under it",
      lines: [t("Every night, somewhere on the road behind you, there's a little table in the snow. A clerk without eyes sits at it and writes.", "Każdej nocy, gdzieś na drodze za tobą, stoi w śniegu mały stolik. Siedzi przy nim urzędnik bez oczu i pisze."),
        t("He never looks up. He doesn't have to. He knows exactly where you are. You're in his book.", "Nigdy nie podnosi wzroku. Nie musi. Wie dokładnie, gdzie jesteś. Jesteś w jego księdze.")] },
    { kind: "card", title: t("Act V: The Sea of Ice", "Akt V: Morze Lodu"), text: t("Every debt has a witness. This one is frozen.", "Każdy dług ma świadka. Ten jest zamarznięty.") },
  ] });
  SC({ id: "nc5_north", title: t("North of North", "Na północ od północy"), mood: "dawn", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.5, y: 0.3, z: 1.1 }, { at: 3800, x: 0.42, y: 0.08, z: 2.6 }], land: true,
      fx: [{ type: "tint", color: "210,226,240", a: [0, 0.25], t0: 0, t1: 3800 }, { type: "reveal", at: [0.42, 0.06], r: [0.0, 0.06], t0: 900, t1: 3600 }, { type: "pin", at: [0.42, 0.06], label: t("The Far-North", "Daleka Północ"), t0: 2400, t1: 3800 }],
      lines: [t("Past the last lighthouse, past the last chart, where every map in the north simply stops drawing: a coast nobody has sailed back from.", "Za ostatnią latarnią, za ostatnią mapą, tam gdzie każda mapa na północy po prostu przestaje rysować: wybrzeże, z którego nikt nie wrócił.")] },
  ] });
  SC({ id: "nc5_ice", title: t("The Far-North", "Daleka Północ"), mood: "dawn", shots: [
    { kind: "still", art: "nc5-glass-sea", paint: "snow", pan: "out", sfx: "page", what: "WOW reveal: a frozen ocean under a pale sun, waves standing still like glass mountains hundreds of feet high, a ship hanging mid-sinking inside one wave, snow hanging motionless in the air, tiny figures of the hero's party on the ice",
      lines: [t("The ship scrapes to a stop. Sela throws a ladder over the side. \"End of the sea,\" she says. \"Walk from here.\"", "Statek zgrzyta i staje. Sela przerzuca drabinkę przez burtę. „Koniec morza” — mówi. — „Dalej pieszo.”"),
        t("The ocean has stopped. Waves stand up out of the ice like glass mountains, mid-break, hundreds of feet high. Snowflakes hang in the air around you and don't fall.", "Ocean się zatrzymał. Fale sterczą z lodu jak szklane góry, w pół załamania, na setki stóp. Płatki śniegu wiszą wokół ciebie w powietrzu i nie spadają."),
        t("Inside the nearest wave, a whole ship is sinking. It has been sinking for a hundred years.", "W najbliższej fali tonie cały statek. Tonie od stu lat.")] },
    { kind: "card", title: t("The Stilled Sea", "Zastygłe Morze"), text: t("Realm of Ithrael, the Last Frost", "Królestwo Ithraela, Ostatniego Mrozu") },
  ] });
  SC({ id: "nc5_moment", title: t("The Moment He Signed", "Chwila podpisu"), mood: "dungeon", shots: [
    { kind: "still", art: "nc5-signing", paint: "snow", pan: "in", what: "Inside a pillar of clear ice: a young priest (Valdemar, 1200 years ago) at a candlelit table signing a contract; behind him a tall radiant figure in Stendarr's robes whose shadow on the wall is a clerk without eyes holding a ledger",
      lines: [t("In the ice, a young priest sits at a candlelit table. Twelve hundred years younger, but you know that face: Valdemar.", "W lodzie przy stole oświetlonym świecą siedzi młody kapłan. Młodszy o tysiąc dwieście lat, ale znasz tę twarz: Valdemar."),
        t("Behind him stands Stendarr, merciful, radiant, a hand on his shoulder. Blessing him.", "Za nim stoi Stendarr, miłosierny, promienisty, z ręką na jego ramieniu. Błogosławi mu."),
        t("But on the wall behind them, the candle throws a different shadow. A clerk without eyes. Holding a ledger.", "Ale na ścianie za nimi świeca rzuca inny cień. Urzędnik bez oczu. Z księgą w ręku.")] },
  ] });
  SC({ id: "nc5_massacre", title: t("The Truce Cracks", "Rozejm pęka"), mood: "fight", shots: [
    { kind: "still", art: "nc5-massacre", paint: "snow", pan: "right", what: "A snowy road near Windhelm at dawn: a broken League patrol, grey iron shields in the snow, a torn green-and-gold Accord banner left on purpose on top of the bodies (shown with restraint: shapes in snow, no gore)",
      lines: [t("Twelve grey shields in the snow outside Windhelm. On top of them, folded neatly, as if somebody wanted it found: a green and gold banner.", "Dwanaście szarych tarcz w śniegu pod Wichrowym Tronem. Na nich, starannie złożona, jakby ktoś chciał, żeby ją znaleziono: zielono-złota chorągiew."),
        t("By noon the League is sharpening swords. By evening the Long Truce has a crack in it you could drive a cart through.", "Do południa Liga ostrzy miecze. Do wieczora w Długim Rozejmie jest pęknięcie, przez które przejechałby wóz.")] },
  ] });
  SC({ id: "nc5_valdemar", title: t("His Last Debt", "Jego ostatni dług"), mood: "night", shots: [
    { kind: "rig", paint: "hall", ground: 0.86, actors: [{ who: "party", x: 0.3 }, { who: "npc", name: t("Valdemar", "Valdemar"), x: 0.7, flip: true, pose: "down" }],
      lines: [t("The debt breaks with a sound like a ledger slammed shut. Twelve hundred years arrive all at once.", "Dług pęka z dźwiękiem zatrzaśniętej księgi. Tysiąc dwieście lat przychodzi naraz."),
        t("Valdemar's hair goes white, then thin, then nothing. He's smiling. \"Light,\" he says. \"I'd forgotten what it feels like to owe nothing.\"", "Włosy Valdemara bieleją, potem rzedną, potem znikają. Uśmiecha się. „Lekko” — mówi. — „Zapomniałem, jak to jest nic nie być winnym.”"),
        t("\"One more,\" he whispers. \"The Ashfold. I opened the first door to it, to hide her. It's my last debt. And it's coming for Whiterun.\"", "„Jeszcze jeden” — szepcze. — „Popielisko. To ja otworzyłem do niego pierwsze drzwi, żeby ją ukryć. To mój ostatni dług. I idzie na Białą Grań.”")] },
  ] });
  const ring = (cx, cy, r, n = 12) => Array.from({ length: n }, (_, i) => [+(cx + Math.cos((i / n) * Math.PI * 2) * r).toFixed(4), +(cy + Math.sin((i / n) * Math.PI * 2) * r * 0.8).toFixed(4)]);
  // [story round 2] a breath on the long sail home (the act is mostly travel), and the Collector's own scene before its fight
  SC({ id: "nc5_deck", title: t("The Sea Breathes Out", "Morze robi wydech"), mood: "dawn", shots: [
    { kind: "rig", paint: "dawn", ground: 0.86, actors: [{ who: "party", x: 0.26 }, { who: "npc", name: SELA, x: 0.72, flip: true, pose: "idle" }],
      lines: [t("Halfway home the sails fill with a wind that smells of thawed earth. Behind the ship, the Stilled Sea creaks, the way ice does in spring.", "W połowie drogi do domu żagle łapią wiatr, który pachnie odmarzniętą ziemią. Za statkiem Zastygłe Morze trzeszczy, jak lód na wiosnę."),
        t("\"Forty times I've sailed this water,\" Sela says, \"and it never once breathed out behind me. Whatever you took from that library, it was holding a lot of air.\"", "„Czterdzieści razy pływałam po tej wodzie” — mówi Sela — „i ani razu nie zrobiła za mną wydechu. Cokolwiek zabrałeś z tej biblioteki, trzymało w sobie mnóstwo powietrza.”")] },
    { kind: "card", title: t("Home Across the Ice", "Do domu przez lód"), text: t("The proof is in your pack. The debt doesn't know it yet.", "Dowód jest w twoim plecaku. Dług jeszcze o tym nie wie.") },
  ] });
  SC({ id: "nc5_collector", title: t("The Collector Stands Up", "Poborca wstaje"), mood: "fight", shots: [
    { kind: "still", art: "realm-morrowane", paint: "hall", pan: "in", sfx: "page",
      lines: [t("The counting table at Shor's Stone has grown. Its legs go down through the road and the rock, into the Counting House, and every coin you ever spent is stacked on it. Each one has your face.", "Stół rachunkowy przy Skale Shora urósł. Jego nogi schodzą przez drogę i skałę aż do Domu Rachunków, a na blacie leży każda moneta, jaką kiedykolwiek {g:wydałeś|wydałaś}. Na każdej jest twoja twarz."),
        t("Across the table, something made of signed paper unfolds, and unfolds, and keeps unfolding, until it has to stoop under the sky.", "Po drugiej stronie stołu coś z podpisanego papieru rozkłada się, i rozkłada, i wciąż się rozkłada, aż musi się garbić pod niebem.")] },
    { kind: "rig", paint: "hall", ground: 0.86, actors: [{ who: "party", x: 0.24 }, { who: "npc", name: t("Morrowane's Collector", "Poborca Morrowane"), x: 0.8, h: 0.5, flip: true, moves: [{ at: 600, dur: 1600, to: 0.66, pose: "walk" }] }],
      lines: [t("\"A blank page,\" the Collector says, in the voice of every clerk who ever smiled at a debtor. \"Do you know what a blank page is, to me? Room.\"", "„Pusta strona” — mówi Poborca głosem każdego urzędnika, który kiedykolwiek uśmiechnął się do dłużnika. — „Wiesz, czym jest dla mnie pusta strona? Miejscem.”"),
        t("\"Everything in the north is owed to someone. You were never born, so nobody ever owned you. I'll take you anyway. At a loss.\"", "„Wszystko na północy jest komuś winne. Ty się nie {g:urodziłeś|urodziłaś}, więc nikt cię nigdy nie miał. I tak cię wezmę. Ze stratą.”")] },
    { kind: "card", title: t("Morrowane's Collector", "Poborca Morrowane"), text: t("Siege horror of the Thousand Debts", "Oblężnicza groza Tysiąca Długów") },
  ] });
  SC({ id: "nc5_end", title: t("End of Act V", "Koniec aktu V"), mood: "night", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.6, y: 0.57, z: 1.6 }, { at: 4200, x: 0.57, y: 0.56, z: 2.2 }], land: true,
      fx: [{ type: "border", from: ring(0.652, 0.588, 0.05), to: ring(0.6, 0.57, 0.08), color: "#3a3532", edge: "#d8d4cc", t0: 400, t1: 4000 },
        { type: "pin", at: [0.5357, 0.5441], label: t("Whiterun", "Biała Grań"), t0: 2600, t1: 4200 }],
      lines: [t("From the walls of Dragonsreach you watch the grey edge of the Ashfold. Yesterday it was a day's ride away. This morning it's closer.", "Z murów Smoczej Przystani patrzysz na szarą krawędź Popieliska. Wczoraj było dzień drogi stąd. Dziś rano jest bliżej."),
        t("It isn't a wasteland. It never was. It's a library with no words in it, leaking into the world one page at a time. And it's walking.", "To nie jest pustkowie. Nigdy nie było. To biblioteka bez słów, która przecieka do świata strona po stronie. I idzie.")] },
    { kind: "card", title: t("End of Act V: The Sea of Ice", "Koniec aktu V: Morze Lodu"), text: t("The debt is paid. The Quiet is coming to collect what's left.", "Dług spłacony. Cisza idzie po to, co zostało.") },
  ] });

  // ---------------------------------------------------------------- talks
  const joined = (id) => (S) => { try { return typeof NCFAC !== "undefined" && NCFAC.joined && NCFAC.joined(S, id); } catch (e) { return false; } };
  // 0 · Odalys reads the account page
  R("nc5_odalys", { who: who(ODALYS, t("court wizard of Whiterun", "nadworna czarodziejka Białej Grani"), "nc_odalys"), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: t("Odalys holds the page the Tallymen left at Fort Kastav up to the candle. \"It's an account. Yours. Opened in Morrowane's house. And under your name...\" She stops. \"Under your name, a list. It's longer than it was an hour ago.\"", "Odalys podnosi do świecy stronę, którą Rachmistrze zostawili w Forcie Kastav. „To rachunek. Twój. Otwarty w domu Morrowane'a. A pod twoim imieniem...” Milknie. „Pod twoim imieniem lista. Jest dłuższa niż godzinę temu.”"), opts: [
      { text: t("A list of what?", "Lista czego?"), go: "list" },
      { text: t("[Illusion] Let me see it with my own eyes.", "[Iluzja] Pozwól mi to zobaczyć na własne oczy."), check: { skill: "Illusion", dc: 50 }, ok: "see", fail: "list" } ] },
    see: { say: t("The ink moves while you watch. A name writes itself at the bottom: Delphine, the innkeeper of the Sleeping Giant. You saved her inn from a Smiler in the spring. Across Whiterun's plain, at this moment, she is looking at a stranger's face where yours used to be.", "Atrament rusza się, gdy patrzysz. Na dole wypisuje się imię: Delphine, karczmarka Śpiącego Olbrzyma. Wiosną ocaliłeś jej karczmę przed Uśmiechaczem. Po drugiej stronie równiny Białej Grani, w tej chwili, patrzy na twarz obcego tam, gdzie była twoja."), opts: [
      { text: t("He's collecting the people who know me.", "On ściąga ludzi, którzy mnie znają."), go: "interest" } ] },
    list: { say: t("\"People who know you. One a day. They don't die, nothing so tidy. They just... stop knowing you.\" She taps the page. \"That's the interest. The principal is you, and he'll come for that himself.\"", "„Ludzi, którzy cię znają. Jednego dziennie. Nie umierają, to nie byłoby takie schludne. Po prostu... przestają cię znać.” Stuka w stronę. „To są odsetki. Kapitał to ty, i po niego przyjdzie sam.”"), opts: [
      { text: t("How do I stop it?", "Jak to powstrzymać?"), go: "interest" } ] },
    interest: { say: t("\"A debt is a contract. A contract signed under a lie is void. Valdemar was a frightened young priest; I'd wager my rings somebody lied to him.\" She folds the page. \"We need proof. And the only witness to something that happened twelve hundred years ago would have to be something that never moved since.\"", "„Dług to umowa. Umowa podpisana pod fałszem jest nieważna. Valdemar był przestraszonym młodym kapłanem; założę się o moje pierścienie, że ktoś go okłamał.” Składa stronę. „Potrzebujemy dowodu. A jedynym świadkiem czegoś, co wydarzyło się tysiąc dwieście lat temu, musiałoby być coś, co od tamtej pory się nie poruszyło.”"), opts: [
      end("Then we find it.", "To go znajdziemy.", { do: [{ flag: "nc5_open" }, { item: "nc_tally_page" }] }),
      end("[Torvar] Torvar, did the Vigil keep anything?", "[Torvar] Torvar, czy Czuwanie coś przechowało?", { if: { comp: "nc_torvar" }, do: [{ flag: "nc5_open" }, { item: "nc_tally_page" }, { flag: "nc5_torvar_hint" }] }) ] },
  } });
  // 2 · the College: a witness that never moved
  R("nc5_college", { who: who(t("Master-Archivist Ingjald", "Mistrz-archiwista Ingjald"), t("the Arcanaeum, Winterhold", "Arcanaeum, Zimowa Twierdza")), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: t("A witness that hasn't moved in twelve hundred years. Ha! You want the Stilled Sea. Ithrael doesn't eat moments, he keeps them. Every last breath on the northern sea, frozen, filed. A library of endings.", "Świadek, który nie ruszył się od tysiąca dwustu lat. Ha! Chcesz Zastygłego Morza. Ithrael nie zjada chwil, on je trzyma. Każdy ostatni oddech na północnym morzu, zamrożony, odłożony. Biblioteka końców."), opts: [
      { text: t("Why would the signing be there?", "Czemu podpisanie miałoby tam być?"), go: "why" },
      { text: t("[Alteration] Can a moment really be kept?", "[Przemiana] Czy chwilę naprawdę da się zatrzymać?"), check: { skill: "Alteration", dc: 50 }, ok: "kept", fail: "why" } ] },
    kept: { say: t("He takes a snowflake from a jar on his desk. It sits in his palm, perfect, not melting. \"Picked this up on the ice forty years ago. It still thinks it's falling.\" He puts it back very carefully. \"Yes. They can be kept.\"", "Wyjmuje płatek śniegu ze słoika na biurku. Leży mu na dłoni, idealny, nie topnieje. „Podniosłem go na lodzie czterdzieści lat temu. Wciąż myśli, że spada.” Odkłada go bardzo ostrożnie. „Tak. Da się je zatrzymać.”"), opts: [
      { text: t("And the signing?", "A podpisanie?"), go: "why" } ] },
    why: { say: t("\"Because Morrowane never signs anything himself. He borrows a witness. And the only witness that can't be bribed, can't forget and can't die is Ithrael's frost.\" He grins. \"Somewhere in that sea there's a priest with a pen, still writing. Go and read over his shoulder.\"", "„Bo Morrowane sam nigdy niczego nie podpisuje. Pożycza świadka. A jedyny świadek, którego nie da się przekupić, który nie może zapomnieć ani umrzeć, to mróz Ithraela.” Szczerzy się. „Gdzieś na tym morzu jest kapłan z piórem, który wciąż pisze. Idź i poczytaj mu przez ramię.”"), opts: [
      end("How do I get there?", "Jak się tam dostać?", { do: [{ flag: "nc5_proof" }] }) ] },
  } });
  // 3 · a ship north
  R("nc5_ship", { who: who(SELA, t("captain without a ship, Dawnstar", "kapitan bez statku, Gwiazda Zaranna"), "nc_sela"), party: true, tags: ["story", "sea"], start: "a", nodes: {
    a: { say: t("Dawnstar's harbour is full of ships nobody will sail north. On the end of the pier, a Redguard woman with charts tattooed down both arms is drinking out of a kettle. \"The Stilled Sea? Sure. I've been. Once. I lost forty men there.\"", "Port Gwiazdy Zarannej jest pełen statków, którymi nikt nie popłynie na północ. Na końcu mola Redgardka z mapami wytatuowanymi na obu rękach pije z czajnika. „Zastygłe Morze? Jasne. Byłam. Raz. Straciłam tam czterdziestu ludzi.”"), opts: [
      { text: t("I need someone who's been.", "Potrzebuję kogoś, kto tam był."), go: "deal" },
      { text: t("[Hrefna] Captain Hrefna offered me her ship.", "[Hrefna] Kapitan Hrefna zaproponowała mi swój statek."), if: { flag: "nc_sqpm_seat" }, go: "hrefna" },
      { text: t("[Speech] You didn't lose them. They're still there.", "[Retoryka] Nie straciłaś ich. Oni wciąż tam są."), check: { skill: "Speech", dc: 45 }, ok: "crew", fail: "deal" } ] },
    crew: { say: t("She puts the kettle down. \"...Frozen. Mid-sinking. Forty men who don't know it's been nine years.\" Long pause. \"If I take you, I'm going to look for them. You understand? I'm not promising to come back.\"", "Odstawia czajnik. „...Zamarznięci. W trakcie tonięcia. Czterdziestu ludzi, którzy nie wiedzą, że minęło dziewięć lat.” Długa pauza. „Jeśli cię zabiorę, będę ich szukać. Rozumiesz? Nie obiecuję, że wrócę.”"), opts: [
      { text: t("Then we both have business up there.", "To oboje mamy tam sprawy."), go: "deal" } ] },
    hrefna: { say: t("Behind you a whistle. Captain Hrefna Saltjaw, now a Moot councillor with a chain round her neck she keeps biting, is waving from the deck of the Ninth Wave. \"Rime Landing's people sailed out of that sea once! We know the way back. Get on.\" Sela squints at her. \"...I'll navigate. She'll get you lost.\"", "Za tobą gwizd. Kapitan Hrefna Słonoszczęka, teraz radna Wiecu z łańcuchem na szyi, który ciągle przygryza, macha z pokładu „Dziewiątej Fali”. „Ludzie z Szronowego Nabrzeża wypłynęli kiedyś z tego morza! Znamy drogę z powrotem. Wsiadaj.” Sela mruży oczy. „...Ja będę nawigować. Ona cię zgubi.”"), opts: [
      end("Both of you, then. North.", "To obie. Ruszamy na północ.", { do: [{ flag: "nc5_ship" }, { flag: "nc5_ship_hrefna" }] }) ] },
    deal: { say: t("\"There's an old whaler nobody wants, the Sólskin's little sister. I'll take you to where the sea stops. After that you walk.\" She holds out a tattooed hand. \"Don't play cards with me on the way.\"", "„Jest stary wielorybnik, którego nikt nie chce, młodsza siostra »Sólskina«. Zabiorę cię tam, gdzie kończy się morze. Dalej idziesz pieszo.” Wyciąga wytatuowaną dłoń. „Nie graj ze mną w karty po drodze.”"), opts: [
      end("North, then.", "To na północ.", { do: [{ flag: "nc5_ship" }] }) ] },
  } });
  // 5 · Rimehaven: the sentence that never ends
  R("nc5_rimehaven", { who: who(t("Ingunn the Net-Mender", "Ingunn Łataczka Sieci"), t("Rimehaven", "Rimehaven")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("Rimehaven's long hall is warm, loud and full of whalers. In the middle of it, by the fire, an old man stands frozen with one hand raised and his mouth open, frost on his eyebrows. Nobody looks at him. Everybody walks around him.", "Długa sala Szronowej Przystani jest ciepła, głośna i pełna wielorybników. Pośrodku, przy ogniu, stoi zamarznięty stary człowiek z uniesioną ręką i otwartymi ustami, ze szronem na brwiach. Nikt na niego nie patrzy. Wszyscy go obchodzą."), opts: [
      { text: t("Who's that?", "Kto to?"), go: "elder" },
      { text: t("[Restoration] Is he alive?", "[Przywracanie] Czy on żyje?"), check: { skill: "Restoration", dc: 45 }, ok: "alive", fail: "elder" } ] },
    alive: { say: t("You touch his wrist. A pulse: one beat. You wait. Long after you've given up, another. \"Forty winters,\" says the net-mender beside you, \"and his heart's beaten maybe four hundred times. He's in no hurry, our Elder.\"", "Dotykasz jego nadgarstka. Puls: jedno uderzenie. Czekasz. Długo po tym, jak przestałeś czekać, drugie. „Czterdzieści zim” — mówi łataczka sieci obok ciebie — „a jego serce uderzyło może czterysta razy. Nasz Starszy się nie spieszy.”"), opts: [
      { text: t("What happened to him?", "Co mu się stało?"), go: "elder" } ] },
    elder: { say: t("\"Elder Hauk. Forty winters ago the frost came in through that door in the middle of his speech. He'd just said: 'And so, my friends, the reason we stay is...' And then he stopped.\" She grins. \"So every night somebody finishes it for him. Different every night. Tonight's your turn.\"", "„Starszy Hauk. Czterdzieści zim temu mróz wszedł tymi drzwiami w środku jego przemowy. Akurat powiedział: »I dlatego, przyjaciele, zostajemy, bo...« I zamarł.” Szczerzy się. „Więc co wieczór ktoś kończy za niego. Co wieczór inaczej. Dziś twoja kolej.”"), opts: [
      { text: t("\"...because somebody has to remember the sea when it moved.\"", "„...bo ktoś musi pamiętać morze, kiedy się ruszało.”"), go: "cheer" },
      { text: t("\"...because the fish are terrible everywhere else.\"", "„...bo wszędzie indziej ryby są okropne.”"), go: "laugh" },
      { text: t("[Hjarta] \"...because a fire is warmest where it's hardest to keep.\"", "[Hjarta] „...bo ogień grzeje najmocniej tam, gdzie najtrudniej go utrzymać.”"), if: { flag: "midpoint" }, go: "fire" } ] },
    cheer: { say: t("The hall goes quiet, then roars. Somebody bangs a tankard on the table until it breaks. Ingunn wipes her eyes. \"That's a good one. We'll use that one again.\"", "Sala cichnie, potem ryczy. Ktoś wali kuflem w stół, aż kufel pęka. Ingunn ociera oczy. „Dobre. To jeszcze kiedyś wykorzystamy.”"), opts: [
      { text: t("Where is the Stilled Sea from here?", "Gdzie stąd jest Zastygłe Morze?"), go: "way" } ] },
    laugh: { say: t("The whole hall laughs so hard that a whaler falls off a bench. Ingunn slaps your back. \"True, though! True!\" Behind her, very slowly, over about an hour, Elder Hauk's mouth begins to curl at one corner.", "Cała sala śmieje się tak, że jeden wielorybnik spada z ławy. Ingunn klepie cię w plecy. „Ale prawda! Prawda!” Za nią, bardzo powoli, przez mniej więcej godzinę, kącik ust Starszego Hauka zaczyna się unosić."), opts: [
      { text: t("Where is the Stilled Sea from here?", "Gdzie stąd jest Zastygłe Morze?"), go: "way" } ] },
    fire: { say: t("You say it, and the fire in the middle of the hall leans toward the old man as if it's listening. A drop of water runs down his frozen cheek. One. Ingunn stares. \"He's never... In forty years he's never...\"", "Mówisz to, a ogień pośrodku sali pochyla się ku staremu człowiekowi, jakby słuchał. Po jego zamarzniętym policzku spływa kropla wody. Jedna. Ingunn się wpatruje. „On nigdy... Przez czterdzieści lat nigdy...”"), opts: [
      { text: t("Where is the Stilled Sea from here?", "Gdzie stąd jest Zastygłe Morze?"), go: "way" } ] },
    way: { say: t("\"Past the Mirror Floes, where the ice shows you yourself a second too late. Something's been coming out of there lately. Dancers. Sailors who finish their steps.\" She hands you a harpoon from the wall. \"Elder's. He'd want it used.\"", "„Za Lustrzanymi Krami, gdzie lód pokazuje cię {g:samego|samą} o sekundę za późno. Coś stamtąd ostatnio wychodzi. Tancerze. Marynarze, którzy kończą swoje kroki.” Podaje ci harpun ze ściany. „Starszego. Chciałby, żeby ktoś go używał.”"), opts: [
      end("I'll bring it back.", "Przyniosę go z powrotem.", { do: [{ flag: "nc5_town" }] }) ] },
  } });
  // 7 · the frozen moments
  R("nc5_moments", { who: who(t("The Glass Wave", "Szklana Fala"), t("the Stilled Sea", "Zastygłe Morze")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("Inside the Glass Wave, moments hang in the ice like flies in amber, thousands of them, filed in rows. A sailor reaching for a rope. A child dropping a cup. Every last moment of everyone the northern sea ever took.", "Wewnątrz Szklanej Fali chwile wiszą w lodzie jak muchy w bursztynie, tysiące, ułożone w rzędy. Marynarz sięgający po linę. Dziecko upuszczające kubek. Każda ostatnia chwila każdego, kogo kiedykolwiek wzięło północne morze."), opts: [
      { text: t("Look for the sailors.", "Szukaj marynarzy."), go: "sailors" },
      { text: t("Look up.", "Spójrz w górę."), go: "dragon" },
      { text: t("Look for the priest.", "Szukaj kapłana."), go: "priest" } ] },
    sailors: { say: t("Forty men in a long row, all reaching for the same rope at the same moment. On the side of their sinking ship: SÓLSKIN. Sela puts her hand flat on the ice and doesn't say anything for a long time.", "Czterdziestu mężczyzn w długim rzędzie, wszyscy sięgają po tę samą linę w tej samej chwili. Na burcie tonącego statku: SÓLSKIN. Sela kładzie dłoń płasko na lodzie i długo nic nie mówi."), opts: [
      { text: t("We'll come back for them, Sela.", "Wrócimy po nich, Sela."), go: "a2" },
      { text: t("[Lighthouse] There's a lighthouse keeper here too.", "[Latarnia] Jest tu też latarnik."), if: { flag: "nc_sqlh_letgo" }, go: "keeper" } ] },
    keeper: { say: t("In the next row, a man in a lighthouse keeper's coat, laughing at something, one hand raised to wave. You know his wife: she rowed out every night to see him. She let him go. He's still waving. You wave back, because somebody should.", "W następnym rzędzie mężczyzna w płaszczu latarnika, śmieje się z czegoś, z jedną ręką uniesioną do machania. Znasz jego żonę: co noc wypływała, żeby go zobaczyć. Pozwoliła mu odejść. On wciąż macha. Machasz mu, bo ktoś powinien."), opts: [
      { text: t("Keep looking.", "Szukaj dalej."), go: "a2" } ] },
    dragon: { say: t("High up, near the crest of the wave, something enormous is caught falling. Black scales. A wing torn half away. A dragon, frozen a hundred feet above the sea, its eyes open. Watching you. Torvar takes a step back. \"Those are supposed to be dead,\" he says. \"All of them.\"", "Wysoko, blisko grzbietu fali, coś ogromnego zamarło w spadaniu. Czarne łuski. Skrzydło w połowie wyrwane. Smok, zamrożony sto stóp nad morzem, z otwartymi oczami. Patrzy na ciebie. Torvar robi krok w tył. „One miały nie żyć” — mówi. — „Wszystkie.”"), opts: [
      { text: t("It's not going anywhere. Keep looking.", "Nigdzie się nie wybiera. Szukaj dalej."), go: "a2", do: [{ flag: "nc5_dragon_seen" }] } ] },
    a2: { say: t("Deeper in, the rows get older. The ice gets clearer. Somewhere at the bottom there's a candle that has been burning for twelve hundred years without getting any shorter.", "Głębiej rzędy są coraz starsze. Lód jest coraz przejrzystszy. Gdzieś na dnie świeca, która pali się od tysiąca dwustu lat i ani trochę się nie skraca."), opts: [
      { text: t("Go down to the candle.", "Zejdź do świecy."), go: "priest" } ] },
    priest: { say: t("A young priest at a table, pen to paper. Stendarr behind him, radiant, one hand on his shoulder. And on the wall behind them, the candle throws the wrong shadow: a clerk without eyes, holding a ledger.", "Młody kapłan przy stole, pióro przy papierze. Za nim Stendarr, promienisty, z ręką na jego ramieniu. A na ścianie za nimi świeca rzuca niewłaściwy cień: urzędnik bez oczu, z księgą w ręku."), opts: [
      { text: t("Morrowane came to him as a god.", "Morrowane przyszedł do niego jako bóg."), go: "lie" },
      { text: t("[Enchanting] Read the contract through the ice.", "[Zaklinanie] Odczytaj umowę przez lód."), check: { skill: "Enchanting", dc: 55 }, ok: "read", fail: "lie" } ] },
    read: { say: t("The words swim up through the ice: 'In the name of Stendarr the Merciful, I accept this blessing, and its price, to be named later.' Not a bargain with a Prince at all. A prayer. Valdemar thought he was praying.", "Słowa wypływają przez lód: „W imię Stendarra Miłosiernego przyjmuję to błogosławieństwo i jego cenę, do nazwania później.” To wcale nie była umowa z Księciem. To była modlitwa. Valdemar myślał, że się modli."), opts: [
      { text: t("That's the lie. That's our proof.", "To jest to kłamstwo. To nasz dowód."), go: "lie" } ] },
    lie: { say: t("A contract signed under a false god's blessing is no contract at all. All you need is to cut this moment out of the ice and carry it home. Behind you, in the library of endings, something very tall and very thin closes a drawer.", "Umowa podpisana pod błogosławieństwem fałszywego boga nie jest żadną umową. Wystarczy wyciąć tę chwilę z lodu i zanieść do domu. Za tobą, w bibliotece końców, coś bardzo wysokiego i bardzo chudego zamyka szufladę."), opts: [
      end("Let it come.", "Niech przyjdzie.", { do: [{ flag: "nc5_lie_seen" }] }) ] },
  } });
  // 10 · the truce cracks
  R("nc5_crack", { who: who(t("Captain Ironclasp", "Kapitan Żelaznoklamra"), t("the Stonehold League, Windhelm", "Liga Kamiennych Twierdz, Wichrowy Tron")), party: true, tags: ["story", "war"], start: "a", nodes: {
    a: { say: t("Twelve of mine. Accord colours folded on top of them. My men want to march on Whiterun tonight, and I can't think of a reason to tell them no. Can you?", "Dwunastu moich. Barwy Przymierza złożone na nich. Moi ludzie chcą dziś w nocy maszerować na Białą Grań, a ja nie umiem wymyślić powodu, żeby im odmówić. A ty?"), opts: [
      { text: t("Folded neatly? Somebody wanted it found.", "Starannie złożone? Ktoś chciał, żeby to znaleziono."), go: "neat" },
      { text: t("[Show the Frozen Signature] Here's what a lie looks like.", "[Pokaż Zamrożony podpis] Tak wygląda kłamstwo."), if: { flag: "nc5_signature" }, go: "ice" },
      { text: t("[Speech] March tonight, and the Hollow wins without lifting a finger.", "[Retoryka] Wymaszerujcie dziś, a Pustka wygra bez kiwnięcia palcem."), check: { skill: "Speech", dc: 55 }, ok: "hold", fail: "neat" } ] },
    ice: { say: t("You put the shard of ice on his map table. He watches the priest sign under a god whose shadow is a clerk. \"A prayer turned into a debt,\" he says slowly. \"And twelve dead men turned into a war.\" He looks up. \"Same trick?\"", "Kładziesz odłamek lodu na jego stole z mapą. Patrzy, jak kapłan podpisuje pod bogiem, którego cień jest urzędnikiem. „Modlitwa zamieniona w dług” — mówi powoli. — „I dwunastu martwych zamienionych w wojnę.” Podnosi wzrok. „Ta sama sztuczka?”"), opts: [
      { text: t("Same family of tricks. Hold the march.", "Ta sama rodzina sztuczek. Wstrzymaj marsz."), go: "hold" } ] },
    neat: { say: t("He frowns. \"Soldiers don't fold flags after a massacre. They burn them or they wave them.\" He turns the banner over in his hands. \"Somebody wore Accord colours who didn't care about them.\"", "Marszczy brwi. „Żołnierze nie składają flag po rzezi. Palą je albo nimi machają.” Obraca chorągiew w dłoniach. „Te barwy nosił ktoś, komu na nich nie zależało.”"), opts: [
      { text: t("Someone with a borrowed face. Hold the march.", "Ktoś z pożyczoną twarzą. Wstrzymaj marsz."), go: "hold" } ] },
    hold: { say: t("\"Three days. That's what I can give you. If you can show me whose face it really was, I'll ride beside the Accord to the end of the world.\" He hesitates. \"The survivor said they went toward Fort Dunstad after.\"", "„Trzy dni. Tyle mogę ci dać. Jeśli pokażesz mi, czyja to naprawdę była twarz, pojadę obok Przymierza na koniec świata.” Waha się. „Ocalały mówi, że potem poszli w stronę Fortu Dunstad.”"), opts: [
      end("Three days. Hold them.", "Trzy dni. Zatrzymaj ich.", { do: [{ flag: "nc5_truce_held" }] }),
      end("[Gate Wardens] Brenna's lanterns will stand on the road tonight.", "[Strażnicy Wyrw] Latarnie Brenny staną dziś na drodze.", { if: joined("wardens"), do: [{ flag: "nc5_truce_held" }, { flag: "nc5_wardens_line" }] }) ] },
  } });
  // 11 · back to the Counting Table
  R("nc5_counting", { who: who(t("A clerk without eyes", "Urzędnik bez oczu"), t("the Counting House", "Dom Rachunków")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("The counting table is back on the road at Shor's Stone, coins stacked to the exact number of people in Riften. Behind it the Counting House goes on forever, and in the middle of the endless desks there's a cage made of ledgers. Somebody is in it.", "Stół rachunkowy znów stoi na drodze przy Skale Shora, monety ułożone dokładnie według liczby mieszkańców Pękniny. Za nim Dom Rachunków ciągnie się w nieskończoność, a pośrodku niekończących się biurek stoi klatka z ksiąg. Ktoś w niej jest."), opts: [
      { text: t("Look in the cage.", "Zajrzyj do klatki."), go: "cage" } ] },
    cage: { say: t("Valdemar. Not dust: whole, thin, alive, sitting cross-legged in a cell of stacked ledgers. \"Ah,\" he says. \"You thought the dust was me. That was only the years I'd borrowed. They took me as collateral. A man who owes as much as I do is worth keeping.\"", "Valdemar. Nie pył: cały, chudy, żywy, siedzi po turecku w celi z poukładanych ksiąg. „Ach” — mówi. — „Myślałeś, że ten pył to ja. To były tylko lata, które pożyczyłem. Wzięli mnie w zastaw. Człowiek, który jest winien tyle co ja, jest wart przechowania.”"), opts: [
      { text: t("I have the proof. You signed under a lie.", "Mam dowód. {m:Podpisałeś} pod fałszem."), go: "proof" },
      { text: t("Give me one reason to let you out.", "Daj mi jeden powód, żebym cię {g:wypuścił|wypuściła}."), go: "reason" } ] },
    reason: { say: t("\"Because when the debt breaks, I'll age twelve hundred years in a breath, and someone ought to be there to hear the last thing I know.\" He smiles. \"And because she would.\"", "„Bo kiedy dług pęknie, zestarzeję się o tysiąc dwieście lat w jednym oddechu, a ktoś powinien być przy tym, żeby usłyszeć ostatnią rzecz, jaką wiem.” Uśmiecha się. „I dlatego, że ona by mnie wypuściła.”"), opts: [
      { text: t("Then let's break it.", "To go złammy."), go: "proof" } ] },
    proof: { say: t("You set the shard of ice on the nearest desk. Every clerk in the house stops writing at once. The silence goes on for a long time. Then, very far away, something huge stands up, and every coin on every desk begins to slide toward you.", "Kładziesz odłamek lodu na najbliższym biurku. Wszyscy urzędnicy w domu naraz przestają pisać. Cisza trwa długo. Potem, bardzo daleko, coś ogromnego wstaje, a każda moneta na każdym biurku zaczyna się zsuwać w twoją stronę."), opts: [
      end("Here it comes.", "Idzie.", { do: [{ flag: "nc5_valdemar_found" }] }) ] },
  } });
  // 13 · Valdemar's last debt
  R("nc5_valdemar", { who: who(t("Valdemar", "Valdemar"), t("formerly High Vigilant", "dawniej Najwyższy Czuwający")), party: true, tags: ["story", "pious"], start: "a", nodes: {
    a: { say: t("The Collector is paper again, drifting down like snow. The cage of ledgers falls open. Valdemar steps out and the years catch up with him with every step: grey, white, bent, light as a leaf. \"Don't,\" he says, when you reach for him. \"It's the first honest thing to happen to me in twelve centuries.\"", "Poborca znów jest papierem, opada jak śnieg. Klatka z ksiąg się otwiera. Valdemar wychodzi, a lata doganiają go z każdym krokiem: siwy, biały, zgięty, lekki jak liść. „Nie” — mówi, gdy po niego sięgasz. — „To pierwsza uczciwa rzecz, jaka mi się przydarzyła od dwunastu wieków.”"), opts: [
      { text: t("Is there anything you want me to tell her?", "Czy chcesz, żebym jej coś {g:przekazał|przekazała}?"), go: "her" },
      { text: t("You said you had one more debt.", "{m:Mówiłeś}, że masz jeszcze jeden dług."), go: "ash" } ] },
    her: { say: t("\"Tell her I was frightened. Not that I'm sorry. She'll know that. Tell her I was frightened, and young, and that a god put his hand on my shoulder and I wanted so badly for it to be true.\"", "„Powiedz jej, że się bałem. Nie to, że żałuję. To akurat wie. Powiedz jej, że się bałem i byłem młody, i że bóg położył mi rękę na ramieniu, a ja tak bardzo chciałem, żeby to była prawda.”"), opts: [
      { text: t("And your other debt?", "A twój drugi dług?"), go: "ash" } ] },
    ash: { say: t("\"The Ashfold.\" His voice is a whisper now. \"It isn't a wasteland. To hide her, I opened a door into the place where forgotten things go, and threw her name through it. The door never closed. It's his house leaking out. Nhal's.\" He presses a thin ledger into your hands. \"And it's walking. Toward Whiterun. Collect these instead.\"", "„Popielisko.” Jego głos to już szept. „To nie jest pustkowie. Żeby ją ukryć, otworzyłem drzwi do miejsca, gdzie trafiają zapomniane rzeczy, i wrzuciłem przez nie jej imię. Drzwi nigdy się nie zamknęły. To jego dom przecieka na zewnątrz. Nhala.” Wciska ci w dłonie cienką księgę. „I idzie. Na Białą Grań. Ściągaj lepiej te.”"), opts: [
      end("Rest, Valdemar.", "Odpocznij, Valdemarze.", { do: [{ flag: "nc5_valdemar_end" }] }),
      end("[Torvar] Torvar, say goodbye.", "[Torvar] Torvar, pożegnaj się.", { if: { comp: "nc_torvar" }, do: [{ flag: "nc5_valdemar_end" }, { flag: "nc5_torvar_goodbye" }] }) ] },
  } });

  // ---------------------------------------------------------------- the act
  const TV = [TORVAR, 11], OD = [ODALYS, 10], SL = [SELA, 10];
  const reg = (S, id) => { try { if (typeof NCREG !== "undefined" && NCREG.unlock) NCREG.unlock(S, id); } catch (e) { /* the map catches up */ } };
  const act = (S, n) => { try { if (typeof NCREG !== "undefined" && NCREG.setAct) NCREG.setAct(S, n); } catch (e) { /* fine */ } };
  NCQ.add("nc_act5", {
    main: true, story: "claw",
    name: t("The Sea of Ice", "Morze Lodu"), giver: ODALYS,
    rec: [33, 33, 34, 34, 34, 35, 35, 35, 36, 36, 36, 37, 37, 38, 38],
    stages: [
      { title: t("Interest Accrues", "Odsetki narastają"), scene: "nc5_open",
        text: t("The Tallymen left a page behind at Fort Kastav: an account in your name. Take it to Odalys in Whiterun.", "Rachmistrze zostawili w Forcie Kastav stronę: rachunek na twoje imię. Zanieś ją do Odalys w Białej Grani."),
        obj: { talk: "Whiterun", label: t("Show Odalys the page", "Pokaż Odalys stronę"), dlg: "nc5_odalys", done: "nc5_open" }, reward: { gold: 160 } },
      { title: t("Collectors on the Road", "Poborcy na drodze"), night: true,
        text: t("Something is following your footprints back to every place you've slept. Wait for it on the road at Riverwood after dark.", "Coś idzie twoimi śladami z powrotem do każdego miejsca, gdzie spałeś. Zaczekaj na to na drodze w Rzecznej Puszczy po zmroku."),
        obj: { talk: "Riverwood", label: t("Wait on the road", "Czekaj na drodze"), fight: FOES.hounds, allies: [TV],
          win: t("The last Debt-Hound lies down in the snow like a dog that has finished a job. Inside the Sleeping Giant, Delphine looks up at you, frowns, and asks if you're new in town.", "Ostatni Ogar Długów kładzie się w śniegu jak pies, który skończył robotę. W Śpiącym Olbrzymie Delphine podnosi na ciebie wzrok, marszczy brwi i pyta, czy {g:jesteś tu nowy|jesteś tu nowa}.") },
        reward: { gold: 340, flags: ["nc5_hounds"] } },
      { title: t("A Witness That Never Moved", "Świadek, który się nie ruszył"),
        text: t("Proof of a twelve-hundred-year-old lie needs a witness that hasn't moved since. Ask at the College in Winterhold.", "Dowód kłamstwa sprzed tysiąca dwustu lat wymaga świadka, który od tamtej pory się nie poruszył. Zapytaj w Akademii w Zimowej Twierdzy."),
        obj: { talk: "Winterhold", label: t("Ask the College's archivist", "Zapytaj archiwistę Akademii"), dlg: "nc5_college", done: "nc5_proof" }, reward: { gold: 180 } },
      { title: t("A Ship North", "Statek na północ"),
        text: t("Nobody will sail to the Stilled Sea. Find somebody in Dawnstar's harbour who has been and came back.", "Nikt nie chce płynąć na Zastygłe Morze. Znajdź w porcie Gwiazdy Zarannej kogoś, kto tam był i wrócił."),
        obj: { talk: "Dawnstar", label: t("Find a captain", "Znajdź kapitana"), dlg: "nc5_ship", done: "nc5_ship" },
        reward: { gold: 150, run: (S) => { reg(S, "farnorth"); NCSTORY.queueScene(S, "nc5_north"); return pl() ? "Na mapie pojawia się Daleka Północ." : "The Far-North appears on your map."; } } },
      { title: t("The Sea of Ice", "Morze Lodu"),
        text: t("Sail north to the whalers at Rimehaven. The Ice Hawk leaves from Dawnstar's docks (Area tab) and lands right there; the Grey Gull from Winterhold lands at Rime Landing, a walk away.", "Płyń na północ, do wielorybników ze Szronowej Przystani. Lodowy Jastrząb odpływa z przystani w Gwieździe Zarannej (zakładka Okolica) i przybija prosto tam; Szara Mewa z Zimowej Twierdzy przybija do Szronowego Nabrzeża, kawałek drogi dalej."),
        obj: { go: "Rimehaven" }, reward: { gold: 200, run: (S) => { NCSTORY.queueScene(S, "nc5_ice"); return ""; } } },
      { title: t("Rimehaven", "Rimehaven"),
        text: t("The whalers of Rimehaven live closest to the Stilled Sea. Somebody there knows the way in.", "Wielorybnicy ze Szronowej Przystani mieszkają najbliżej Zastygłego Morza. Ktoś tam zna drogę."),
        obj: { talk: "Rimehaven", label: t("Go into the long hall", "Wejdź do długiej sali"), dlg: "nc5_rimehaven", done: "nc5_town" },
        reward: { gold: 220, items: ["nc_rime_harpoon"] } },
      { title: t("The Stilled", "Zastygli"),
        text: t("Something is coming out of the Mirror Floes: dancers, sailors who finish their steps. Go through them.", "Coś wychodzi z Lustrzanych Kier: tancerze, marynarze, którzy kończą swoje kroki. Przejdź przez nich."),
        obj: { talk: "Mirror Floes", label: t("Cross the Mirror Floes", "Przejdź przez Lustrzane Kry"), fight: FOES.stilled, allies: [SL],
          win: t("The last sailor finishes his dance step, bows to you, and lies down on the ice, smiling. Beyond the floes the Glass Wave stands up out of the sea, and you can see things inside it.", "Ostatni marynarz kończy krok tańca, kłania ci się i kładzie na lodzie, uśmiechnięty. Za krami Szklana Fala wyrasta z morza i widać w niej różne rzeczy.") },
        reward: { gold: 380 } },
      { title: t("Frozen Moments", "Zamrożone chwile"), scene: "nc5_moment",
        text: t("The Glass Wave is a library of last moments. Somewhere inside it, a priest is still signing. Look into the ice until you find him.", "Szklana Fala to biblioteka ostatnich chwil. Gdzieś w środku kapłan wciąż podpisuje. Wpatruj się w lód, aż go znajdziesz."),
        obj: { talk: "The Glass Wave", label: t("Look into the ice", "Zajrzyj w lód"), dlg: "nc5_moments", done: "nc5_lie_seen" }, reward: { gold: 200 } },
      { title: t("The Held Breath", "Wstrzymany Oddech"),
        text: t("The keeper of Ithrael's library has taken the moment of the signing into its drawer. Follow it into the Ice Library and take it back.", "Strażnik biblioteki Ithraela zabrał chwilę podpisu do swojej szuflady. Idź za nim do Lodowej Biblioteki i odbierz ją."),
        obj: { talk: "The Ice Library", label: t("Face the Stillkeeper", "Stań przed Strażnikiem Bezruchu"), fight: FOES.keeper, allies: [TV, SL],
          win: t("The Stillkeeper cracks from top to bottom like a frozen lake in spring. Its drawer slides open by itself. Inside, the moment of the signing, and next to it, a bead of frozen air: the breath Ithrael was holding.", "Strażnik Bezruchu pęka od góry do dołu jak zamarznięte jezioro na wiosnę. Jego szuflada sama się wysuwa. W środku chwila podpisu, a obok kropla zamrożonego powietrza: oddech, który wstrzymywał Ithrael.") },
        reward: { gold: 700, items: ["nc_frozen_signature", "tk_nc_held_breath"], flags: ["nc5_signature"] } },
      { title: t("Home Across the Ice", "Do domu przez lód"), scene: "nc5_deck",
        text: t("You have the proof. Sail home to Dawnstar: the Ice Hawk waits at Rimehaven's pier. Sela says the sea feels different behind you, as if it's breathing.", "Masz dowód. Płyń do domu, do Gwiazdy Zarannej: Lodowy Jastrząb czeka przy molo w Szronowej Przystani. Sela mówi, że morze za wami jest jakieś inne, jakby oddychało."),
        obj: { go: "Dawnstar" }, reward: { gold: 160, flags: ["nc5_home"] } },
      { title: t("The Truce Cracks", "Rozejm pęka"), scene: "nc5_massacre",
        text: t("A League patrol has been slaughtered outside Windhelm, with Accord colours left on the bodies. The Long Truce is breaking. Talk to Captain Ironclasp in Windhelm before the League marches. It's a long road east from Dawnstar: ride if you have a horse.", "Patrol Ligi wyrżnięto pod Wichrowym Tronem, a na ciałach zostawiono barwy Przymierza. Długi Rozejm się łamie. Porozmawiaj z kapitanem Żelaznoklamrą w Wichrowym Tronie, zanim Liga wyruszy. Z Gwiazdy Zarannej to daleka droga na wschód: jeśli masz konia, jedź konno."),
        obj: { talk: "Windhelm", label: t("Talk to Captain Ironclasp", "Porozmawiaj z kapitanem Żelaznoklamrą"), dlg: "nc5_crack", done: "nc5_truce_held" },
        reward: { gold: 260, run: (S) => (pl() ? "Ironclasp daje ci trzy dni. Kto naprawdę nosił twarz marszałka, możesz ustalić w zadaniu „Dwie chorągwie, jedna twarz”." : "Ironclasp gives you three days. Who really wore the marshal's face can be found out in \"Two Banners, One Face\".") } },
      { title: t("Back to the Counting Table", "Z powrotem przy stole rachunkowym"),
        text: t("Take the proof to where the debt was written. The counting table has appeared again on the road at Shor's Stone. Quickest way: a carriage from Windhelm's stables to Riften, then a short walk north.", "Zanieś dowód tam, gdzie spisano dług. Stół rachunkowy znów pojawił się na drodze przy Skale Shora. Najszybciej: powozem ze stajni w Wichrowym Tronie do Pękniny, a stamtąd kawałek pieszo na północ."),
        obj: { talk: "Shor's Stone", label: t("Sit at the counting table", "Usiądź przy stole rachunkowym"), dlg: "nc5_counting", done: "nc5_valdemar_found" }, reward: { gold: 200 } },
      { title: t("The Breaking of the Debt", "Zerwanie długu"), scene: "nc5_collector",
        text: t("Morrowane's Collector has stood up to collect you in person. Break the debt.", "Poborca Morrowane wstał, żeby ściągnąć cię osobiście. Zerwij dług."),
        obj: { talk: "Shor's Stone", label: t("Face the Collector", "Stań przed Poborcą"), fight: FOES.collector, allies: [TV],
          win: t("The Collector unfolds, page by page, until it's just paper drifting through the Counting House like snow. Every page is a debt. Every one of them is blank now. On the floor where it stood, a single coin with your face on it.", "Poborca rozkłada się, strona po stronie, aż zostaje tylko papier, który sypie się przez Dom Rachunków jak śnieg. Każda strona to dług. Każda jest teraz pusta. Na podłodze, gdzie stał, jedna moneta z twoją twarzą.") },
        reward: { gold: 900, items: ["tk_nc_unpaid_coin"], flags: ["nc5_debt_void"], run: (S) => (pl() ? "Dług jest nieważny. W Rzecznej Puszczy Delphine nagle sobie przypomina, jak masz na imię, i wylewa piwo." : "The debt is void. In Riverwood, Delphine suddenly remembers your name and spills a mug.") } },
      { title: t("His Last Debt", "Jego ostatni dług"), scene: "nc5_valdemar",
        text: t("The cage of ledgers is open. Valdemar has something left to say, and not much time to say it. Hear him out.", "Klatka z ksiąg jest otwarta. Valdemar ma jeszcze coś do powiedzenia i niewiele czasu. Wysłuchaj go."),
        obj: { talk: "Shor's Stone", label: t("Hear Valdemar out", "Wysłuchaj Valdemara"), dlg: "nc5_valdemar", done: "nc5_valdemar_end" },
        reward: { gold: 250, items: ["tk_nc_small_mercies"] } },
      { title: t("The Ash Moves", "Popiół rusza"),
        text: t("Valdemar's last words named the Ashfold. Go to Whiterun and look south-east from the walls. A carriage from Riften's stables gets you there fastest.", "Ostatnie słowa Valdemara nazwały Popielisko. Idź do Białej Grani i spójrz z murów na południowy wschód. Najszybciej dojedziesz powozem ze stajni w Pękninie."),
        obj: { go: "Whiterun" },
        reward: { gold: 1000, flags: ["nc_act5_done"], run: (S) => { act(S, 5); act(S, 6); NCSTORY.queueScene(S, "nc5_end"); return NCQ.DEFS.nc_act6 ? NCQ.start(S, "nc_act6") : ""; } } },   // Act VI (when written) starts here
    ],
    done: (S) => (pl() ? "Koniec aktu V. Dług zerwany, Valdemar odpoczywa. Popielisko to Niezapisane, dom Nhala, i rusza na Białą Grań." : "End of Act V. The debt is broken and Valdemar is at rest. The Ashfold is the Unwritten, Nhal's house, and it is moving on Whiterun."),
  });
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("nc5-ledger", { size: "1600×900", file: "nc5-ledger.webp", what: "Night road outside Riverwood: an eyeless clerk in grey writing in a ledger at a little table in the snow by lantern light; the page shows the hero's name and a growing column of names", where: "nc_act5.js scene nc5_open" });
    ARTTODO.add("nc5-glass-sea", { size: "1600×900", file: "nc5-glass-sea.webp", what: "WOW reveal: frozen ocean, waves standing still like glass mountains, a whole ship hanging mid-sinking inside a wave, snowflakes motionless in the air, tiny party figures on the ice", where: "nc_act5.js scene nc5_ice" });
    ARTTODO.add("nc5-signing", { size: "1600×900", file: "nc5-signing.webp", what: "Inside clear ice: young Valdemar signing a contract by candlelight, a radiant figure in Stendarr's robes behind him whose shadow on the wall is an eyeless clerk with a ledger", where: "nc_act5.js scene nc5_moment" });
    ARTTODO.add("nc5-massacre", { size: "1600×900", file: "nc5-massacre.webp", what: "Snowy road by Windhelm at dawn: twelve grey League shields half buried in snow, a green-and-gold Accord banner folded neatly on top (no gore)", where: "nc_act5.js scene nc5_massacre" });
    ARTTODO.add("npc-sela-captain", { size: "512×512", file: "npc-sela-captain.webp", what: "Sela Brightwater on Dawnstar's pier drinking from a kettle: Redguard sailor, sea-charts tattooed down both arms, frost-white streak in her hair", where: "nc_act5.js talk nc5_ship" });
    ARTTODO.add("npc-ingunn", { size: "512×512", file: "npc-ingunn.webp", what: "Ingunn the Net-Mender of Rimehaven: broad whaler woman, net needle behind her ear, laughing; behind her a frozen old man mid-speech by the fire", where: "nc_act5.js talk nc5_rimehaven" });
    ARTTODO.add("npc-stillkeeper", { size: "512×512", file: "npc-stillkeeper.webp", what: "The Stillkeeper: a very tall, very thin librarian of white ice with a drawer for a chest", where: "nc_act5.js boss" });
    ARTTODO.add("npc-collector", { size: "512×512", file: "npc-collector.webp", what: "Morrowane's Collector: a giant made of folded signed paper with a moving sack over its shoulder", where: "nc_act5.js boss" });
    ARTTODO.add("npc-ingjald", { size: "512×512", file: "npc-ingjald.webp", what: "Master-Archivist Ingjald of the College: cheerful old mage holding an unmelting snowflake on his palm", where: "nc_act5.js talk nc5_college" });
  }
})();
