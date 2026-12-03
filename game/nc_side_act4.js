/* nc_side_act4.js: Act IV side quests (CAMPAIGN2.md §10.3 #60 Shalidor's Index, #73 The Orphan Who Remembers, #111 the
   300-year-old letter). [OURS] Hidden behind CAMPAIGN2. Post-midpoint payoffs: each one is about the Remembering.
   Rules (§10.1): one surprise minimum, no fetch quests, rewards that matter, short lines, English and Polish side by side.
   - Shalidor's Index (Winterhold; after the midpoint): a lost index to every book in the College lists one that doesn't
     exist, "The Hearth Before the Nine". An Eraser is eating the index. ✦ The book isn't missing: it's blank, and it fills
     itself in while the Ember reads it, in the Ember's own handwriting.
   - The Orphan Who Remembers (Riften; after Act IV begins): little Runa remembers everyone's forgotten birthdays. The
     Vigil wants her. ✦ She's a Hearthkeeper's last descendant: the birthdays are a hearth-rite her family never stopped,
     and the shrine in Riften relights itself when she sings. ↺ Later she runs the Hearthkeeper shrine.
   - A Letter Three Hundred Years Late (Riverwood; after you sit in Vaalheim's chair): a courier's grandson hands you a
     letter with your name on it, sealed three hundred years ago. ✦ It's from a previous Ember, who gave up the spark to
     live an ordinary life in Vaalheim. Her grave is in Hearth Grove. Her advice: "When it's over, let them forget you a
     little. It's lovely." (A quiet seed of the ending.) */
(() => {
  const t = NCQ.t, F = NCQ.foe;
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title) => ({ name, title });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const go = (id) => ({ fn: (S) => NCQ.start(S, id) });

  // ---------------------------------------------------------------- items and trinkets
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_hearth_before_nine: { name: "The Hearth Before the Nine", slot: "misc", weight: 1, value: 1500, unique: true, desc: "A book that was blank when you opened it. Now it's full, in your handwriting, and you don't remember writing a word. It's about her." },
    nc_runa_cake: { name: "Runa's Birthday Bun", slot: "misc", weight: 0.2, value: 5, unique: true, rarity: "rare", desc: "Lopsided, honey-glazed, with a single candle stub. 'For the day you were born. You don't know it, so I picked one.'" },
    nc_old_ember_letter: { name: "A Letter, Three Hundred Years Late", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true, desc: "Wax the colour of embers. Your name on the front in a stranger's hand. Inside: 'From one spark to the next.'" },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_index_slip", name: "Keepsake: Shalidor's Bookmark", cat: "keepsake", value: 460,
      desc: "A strip of vellum from the index. It always opens a book at the page you need.", pfx: [["mp", 10, {}], ["ench", 0.05, {}]],
      on: [{ ev: "cast", ch: 0.25, do: { mp: 8 }, say: "the bookmark finds the page" }] });
    TRINKETS.define({ id: "tk_nc_birthday_candle", name: "Keepsake: A Birthday Candle", cat: "keepsake", value: 380,
      desc: "Runa says everyone deserves a birthday, even an Ember. She picked yours. Light it and you feel a year younger.",
      pfx: [["ember", 0.05, {}]], on: [{ ev: "turn", if: { hpBelow: 35 }, ch: 0.35, do: { healPct: 0.05 }, say: "the candle flickers: happy birthday" }] });
    TRINKETS.define({ id: "tk_nc_old_ember", name: "Keepsake: The Last Ember's Ring", cat: "keepsake", value: 520,
      desc: "A plain copper ring from a grave in Hearth Grove. She gave the spark back and kept the ring. 'It's lovely, being forgotten a little.'",
      pfx: [["sneak", 0.06, {}], ["ember", 0.05, {}]], on: [{ ev: "heal", do: { healPct: 0.03 }, say: "the copper ring warms" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "The Hearth Before the Nine": "Ognisko przed Dziewiątką", "A book that was blank when you opened it. Now it's full, in your handwriting, and you don't remember writing a word. It's about her.": "Księga, która była pusta, kiedy ją otworzyłeś. Teraz jest pełna, twoim pismem, a nie pamiętasz, żebyś napisał choć słowo. Jest o niej.",
    "Runa's Birthday Bun": "Urodzinowa bułeczka Runy", "Lopsided, honey-glazed, with a single candle stub. 'For the day you were born. You don't know it, so I picked one.'": "Krzywa, polana miodem, z jednym ogarkiem świeczki. „Na dzień, w którym się urodziłeś. Nie wiesz, który to, więc sama wybrałam.”",
    "A Letter, Three Hundred Years Late": "List spóźniony o trzysta lat", "Wax the colour of embers. Your name on the front in a stranger's hand. Inside: 'From one spark to the next.'": "Wosk koloru żaru. Twoje imię z przodu, obcym pismem. W środku: „Od jednej iskry do następnej”.",
    "Keepsake: Shalidor's Bookmark": "Pamiątka: Zakładka Shalidora", "A strip of vellum from the index. It always opens a book at the page you need.": "Pasek welinu z indeksu. Zawsze otwiera księgę na stronie, której potrzebujesz.", "the bookmark finds the page": "zakładka odnajduje stronę",
    "Keepsake: A Birthday Candle": "Pamiątka: Urodzinowa świeczka", "Runa says everyone deserves a birthday, even an Ember. She picked yours. Light it and you feel a year younger.": "Runa mówi, że każdemu należą się urodziny, nawet Żarzewiu. Wybrała ci dzień. Zapal ją, a poczujesz się o rok młodszy.", "the candle flickers: happy birthday": "świeczka migocze: wszystkiego najlepszego",
    "Keepsake: The Last Ember's Ring": "Pamiątka: Pierścień poprzedniego Żarzewia", "A plain copper ring from a grave in Hearth Grove. She gave the spark back and kept the ring. 'It's lovely, being forgotten a little.'": "Zwykły miedziany pierścień z grobu w Gaju Ogniska. Oddała iskrę, a pierścień zatrzymała. „To piękne, być trochę zapomnianą”.", "the copper ring warms": "miedziany pierścień się ogrzewa",
  });

  // ---------------------------------------------------------------- 1. Shalidor's Index (#60)
  R("nc_sqsi_hook", { who: who(t("Librarian Urtha", "Bibliotekarka Urtha"), t("the Arcanaeum, Winterhold", "Arcanaeum, Zimowa Twierdza")), party: true, tags: ["magic"], start: "a", nodes: {
    a: { say: t("We found Shalidor's Index in a wall. Every book ever written, listed. Lovely. Except something is eating it, a page a night, and one entry it won't touch: a book we don't have. Nobody has.", "Znaleźliśmy w ścianie Indeks Shalidora. Każda księga, jaką kiedykolwiek napisano, w spisie. Cudownie. Tylko że coś go zjada, stronę na noc, a jednego wpisu nie rusza: księgi, której nie mamy. Nikt nie ma."), opts: [
      end("Which book?", "Jakiej księgi?", { do: [go("nc_sq_index")] }), end("Libraries aren't my thing.", "Biblioteki to nie moja działka.") ] },
  } });
  R("nc_sqsi_end", { who: who(t("The Hearth Before the Nine", "Ognisko przed Dziewiątką"), t("the Midden", "Gnojownik")), party: true, tags: ["magic", "pious"], start: "a", nodes: {
    a: { say: t("The book the index was guarding is on a shelf in the Midden, under the Eraser's nest. Its pages are white. Every one. Then you touch the first page, and a word appears. Then another. In your handwriting.", "Księga, której pilnował indeks, leży na półce w Mętach, pod gniazdem Wymazywacza. Jej strony są białe. Wszystkie. Potem dotykasz pierwszej strony i pojawia się słowo. Potem następne. Twoim pismem."), opts: [
      { text: t("Read on.", "Czytaj dalej."), go: "read" },
      { text: t("[Enchanting] Is it enchanted?", "[Zaklinanie] Czy jest zaklęta?"), check: { skill: "Enchanting", dc: 45 }, ok: "ench", fail: "read" } ] },
    ench: { say: t("No. That's the strange part. It isn't magic at all. It's just remembering, the way paper remembers a hand that pressed on it a thousand years ago. Your hand. Hers.", "Nie. I to jest dziwne. To w ogóle nie jest magia. To po prostu pamiętanie, tak jak papier pamięta dłoń, która nacisnęła na niego tysiąc lat temu. Twoją dłoń. Jej."), opts: [ { text: t("Read on.", "Czytaj dalej."), go: "read" } ] },
    read: { say: t("'Before the Nine were prayed to here, there was a hearth, and a woman who kept it.' It goes on for three hundred pages. By the end your fingers are warm and the book is full.", "„Zanim modlono się tu do Dziewiątki, było palenisko i kobieta, która go strzegła.” Ciągnie się to przez trzysta stron. Pod koniec palce masz ciepłe, a księga jest pełna."), opts: [
      end("Take it to Urtha.", "Zanieś ją do Urthy.", { do: [{ flag: "nc_sqsi_read" }] }) ] },
  } });
  NCQ.add("nc_sq_index", {
    name: t("Shalidor's Index", "Indeks Shalidora"), giver: t("Librarian Urtha, Winterhold", "Bibliotekarka Urtha, Zimowa Twierdza"), rec: [24, 25, 25],
    hook: { place: "Winterhold", dlg: "nc_sqsi_hook", need: { flag: "midpoint" }, lead: t("The College has found Shalidor's lost index to every book ever written. Something is eating it, and one entry is for a book nobody has.", "Akademia odnalazła zaginiony Indeks Shalidora, spis wszystkich ksiąg. Coś go zjada, a jeden wpis dotyczy księgi, której nikt nie ma.") },
    stages: [
      { title: t("The Index-Eater", "Zjadacz indeksu"), text: t("Follow the chewed pages down into the Midden, under the College.", "Idź za nadgryzionymi stronami w dół, do Mętów pod Akademią."),
        obj: { talk: "The Midden", label: t("Find what's eating the index", "Znajdź to, co zjada indeks"), fight: F(t("The Eraser in the Midden", "Wymazywacz w Mętach"), 150, 13, ["demon", "humanoid"], { hollow: "eraser",
          text: t("A faceless thing curled up in a nest of white pages, chewing slowly, like a cow.", "Bezwłosa, bezimienna rzecz zwinięta w gnieździe z białych kartek, żuje powoli jak krowa.") }),
          win: t("The Eraser comes apart into blank paper. Behind its nest, on a shelf nobody has dusted in a thousand years, is a single book.", "Wymazywacz rozpada się na czysty papier. Za jego gniazdem, na półce, której nikt nie odkurzał od tysiąca lat, stoi jedna księga.") },
        reward: { gold: 160 } },
      { title: t("The Book That Isn't", "Księga, której nie ma"), text: t("Open the book the index was guarding.", "Otwórz księgę, której pilnował indeks."),
        obj: { talk: "The Midden", label: t("Open the book", "Otwórz księgę"), dlg: "nc_sqsi_end", done: "nc_sqsi_read" }, reward: { gold: 120 } },
      { title: t("Return to Urtha", "Powrót do Urthy"), text: t("Bring the book back to the Arcanaeum.", "Przynieś księgę do Arcanaeum."), obj: { go: "Winterhold" },
        reward: { gold: 300, items: ["nc_hearth_before_nine", "tk_nc_index_slip"] } },
    ],
    done: () => (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "Urtha kładzie księgę na honorowym miejscu. „Pierwsza nowa książka od stu lat” — mówi. — „I to napisana przez czytelnika.”" : "Urtha puts the book in the place of honour. \"First new book in a hundred years,\" she says. \"Written by the reader, too.\""),
  });

  // ---------------------------------------------------------------- 2. The Orphan Who Remembers (#73)
  R("nc_sqor_hook", { who: who(t("Runa", "Runa"), t("Honorhall orphan, Riften", "sierota z Sierocińca, Pęknina")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("You're the one lighting fires. Happy birthday! No, I know it isn't. I don't know when it is. Nobody does. I remember everybody else's, though. Every single one. And there's grey hoods asking about me.", "To ty rozpalasz ognie. Wszystkiego najlepszego! Nie, wiem, że to nie dzisiaj. Nie wiem, kiedy. Nikt nie wie. Ale pamiętam urodziny wszystkich innych. Każdego. I są szare kaptury, które o mnie wypytują."), opts: [
      end("I'll deal with the hoods.", "Zajmę się kapturami.", { do: [go("nc_sq_orphan")] }), end("Be careful, Runa.", "Uważaj na siebie, Runa.") ] },
  } });
  R("nc_sqor_shrine", { who: who(t("Runa", "Runa"), t("the old shrine, Riften", "stara kapliczka, Pęknina")), party: true, tags: ["kind", "pious"], start: "a", nodes: {
    a: { say: t("Runa has dragged you to a dusty niche behind the temple: a cold hearth nobody uses, a scraped mural above it. \"Gran used to sing here on everyone's birthday. It's a song for remembering. She made me promise to keep doing it.\"", "Runa zaciągnęła cię do zakurzonej wnęki za świątynią: zimne palenisko, którego nikt nie używa, nad nim zdrapany malunek. „Babcia śpiewała tu w urodziny każdego. To pieśń na pamiętanie. Kazała mi obiecać, że będę to robić dalej.”"), opts: [
      { text: t("Sing it, Runa.", "Zaśpiewaj, Runa."), go: "sing" },
      { text: t("[Speech] Your gran was a Hearthkeeper, wasn't she?", "[Retoryka] Twoja babcia była Strażniczką Ogniska, prawda?"), check: { skill: "Speech", dc: 40 }, ok: "keeper", fail: "sing" } ] },
    keeper: { say: t("\"A what? She was a laundress.\" Runa thinks. \"Who sang to a cold fire every day and remembered everyone's birthday and made me promise.\" She thinks some more. \"Oh.\"", "„Kim? Była praczką.” Runa myśli. „Która codziennie śpiewała do zimnego ognia, pamiętała urodziny wszystkich i kazała mi obiecać.” Myśli dalej. „Aha.”"), opts: [ { text: t("Sing it.", "Zaśpiewaj."), go: "sing" } ] },
    sing: { say: t("She sings, badly and sweetly, a counting song with everyone's birthday in it. On the last line the cold hearth catches by itself, and above it the scraped mural gets a face again. A woman by a fire, smiling at a small girl.", "Śpiewa, fałszywie i słodko, wyliczankę z urodzinami wszystkich. Przy ostatnim wersie zimne palenisko zapala się samo, a zdrapany malunek nad nim znów ma twarz. Kobieta przy ogniu, uśmiechnięta do małej dziewczynki."), opts: [
      end("Happy birthday, Runa.", "Wszystkiego najlepszego, Runa.", { do: [{ flag: "nc_sqor_sang" }] }) ] },
  } });
  NCQ.add("nc_sq_orphan", {
    name: t("The Orphan Who Remembers", "Sierota, która pamięta"), giver: t("Runa, Riften", "Runa, Pęknina"), rec: [26, 26, 27],
    hook: { place: "Riften", dlg: "nc_sqor_hook", need: { flag: "nc4_open" }, lead: t("A little orphan in Riften remembers everybody's forgotten birthday. The Ash Vigil has started asking about her.", "Mała sierota z Pękniny pamięta zapomniane urodziny wszystkich. Popielne Czuwanie zaczęło o nią wypytywać.") },
    stages: [
      { title: t("Grey Hoods at Honorhall", "Szare kaptury w sierocińcu"), night: true, text: t("The Vigil means to take Runa tonight and make her forget. Be there first.", "Czuwanie chce dziś w nocy zabrać Runę i sprawić, żeby zapomniała. Bądź tam {g:pierwszy|pierwsza}."),
        obj: { talk: "Riften", label: t("Wait for the hoods", "Zaczekaj na kaptury"), fight: F(t("Vigil Forgetters", "Zapominacze Czuwania"), 115, 11, ["humanoid", "mage"],
          { text: t("Two grey hoods at the orphanage door with a lamp and a little silver bowl of something that smells of nothing at all.", "Dwa szare kaptury przy drzwiach sierocińca, z lampą i srebrną miseczką czegoś, co nie pachnie zupełnie niczym.") }), nonlethal: true,
          win: t("The hoods run. One drops the silver bowl. Runa picks it up, sniffs it, and pours it into the canal. \"Rude,\" she says.", "Kaptury uciekają. Jeden upuszcza srebrną miseczkę. Runa ją podnosi, wącha i wylewa do kanału. „Niegrzeczni” — mówi.") },
        reward: { gold: 180 } },
      { title: t("Gran's Song", "Pieśń babci"), text: t("Runa wants to show you where her gran used to sing.", "Runa chce ci pokazać, gdzie śpiewała jej babcia."),
        obj: { talk: "Riften", label: t("Follow Runa", "Idź za Runą"), dlg: "nc_sqor_shrine", done: "nc_sqor_sang" }, reward: { gold: 120 } },
      { title: t("A Keeper Again", "Znów Strażniczka"), text: t("The Hearthkeepers in Vaalheim will want to know there's one of theirs in Riften. Tell Sigrún.", "Strażnicy Ogniska w Vaalheimie będą chcieli wiedzieć, że w Pękninie jest jedna z nich. Powiedz Sigrún."),
        obj: { go: "Vaalheim" }, reward: { gold: 260, items: ["tk_nc_birthday_candle", "nc_runa_cake"], flags: ["nc_runa_keeper"] } },
    ],
    done: () => (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "Sigrún wysyła do Pękniny dwie kobiety z mąką na rękach. Odtąd kapliczką za świątynią opiekuje się Runa." : "Sigrún sends two women with flour on their hands to Riften. From now on, Runa keeps the shrine behind the temple."),
  });

  // ---------------------------------------------------------------- 3. A Letter Three Hundred Years Late (#111)
  R("nc_sqlt_hook", { who: who(t("Arnulf the Courier's Grandson", "Arnulf, wnuk kuriera"), t("Riverwood", "Rzeczna Puszcza")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("My grandfather's grandfather's grandfather was a courier. He took one letter he could never deliver: the name on it didn't exist yet. Every son swore to keep it. Then this morning, I heard your name in the inn.", "Dziadek mojego dziadka mojego dziadka był kurierem. Wziął jeden list, którego nigdy nie mógł doręczyć: imię na nim jeszcze nie istniało. Każdy syn przysięgał go strzec. A dziś rano usłyszałem w karczmie twoje imię."), opts: [
      end("Let me see it.", "Pokaż mi go.", { do: [{ item: "nc_old_ember_letter" }, go("nc_sq_oldletter")] }), end("Keep it a while longer.", "Zatrzymaj go jeszcze trochę.") ] },
  } });
  R("nc_sqlt_grave", { who: who(t("A grave in Hearth Grove", "Grób w Gaju Ogniska"), t("Vaalheim", "Vaalheim")), party: true, tags: ["pious", "kind"], start: "a", nodes: {
    a: { say: t("A small stone under an apple tree, warm in the sun. 'Asta. She kept the fire. Then she let it keep her.' Someone has left flowers, today.", "Mały kamień pod jabłonią, ciepły od słońca. „Asta. Pilnowała ognia. Potem pozwoliła, żeby ogień pilnował jej.” Ktoś zostawił dziś kwiaty."), opts: [
      { text: t("Read the rest of the letter here.", "Doczytaj tu list do końca."), go: "letter" } ] },
    letter: { say: t("'To the next one. I was the Ember before you. It got too heavy, so I gave the spark back to her and came here, and married a shepherd, and the whole north forgot me a little. It's lovely, being forgotten a little. When it's over, don't be afraid of it. — Asta.'", "„Do następnego. Byłam Żarzewiem przed tobą. Zrobiło się za ciężko, więc oddałam jej iskrę, przyszłam tutaj, wyszłam za pasterza, a cała północ trochę o mnie zapomniała. To piękne, być trochę zapomnianą. Kiedy to się skończy, nie bój się tego. — Asta”."), opts: [
      end("Leave a flower too.", "Zostaw też kwiat.", { do: [{ flag: "nc_sqlt_read" }] }),
      end("Say her name out loud.", "Wypowiedz na głos jej imię.", { do: [{ flag: "nc_sqlt_read" }, { flag: "nc_sqlt_named" }] }) ] },
  } });
  NCQ.add("nc_sq_oldletter", {
    name: t("A Letter Three Hundred Years Late", "List spóźniony o trzysta lat"), giver: t("Arnulf, Riverwood", "Arnulf, Rzeczna Puszcza"), rec: [27, 27],
    hook: { place: "Riverwood", dlg: "nc_sqlt_hook", need: { flag: "nc4_sigrun" }, lead: t("A young man in Riverwood says his family has kept a letter for three hundred years, waiting for a name that didn't exist yet. Yours.", "Młody człowiek z Rzecznej Puszczy mówi, że jego rodzina od trzystu lat strzeże listu, czekając na imię, które jeszcze nie istniało. Twoje.") },
    stages: [
      { title: t("From One Spark to the Next", "Od jednej iskry do następnej"), text: t("The letter is signed 'Asta, Hearth Grove'. Hearth Grove is in Vaalheim, the hidden valley. Take the letter there.", "List jest podpisany „Asta, Gaj Ogniska”. Gaj Ogniska leży w Vaalheimie, ukrytej dolinie. Zanieś tam list."),
        obj: { talk: "Hearth Grove", label: t("Find Asta", "Znajdź Astę"), dlg: "nc_sqlt_grave", done: "nc_sqlt_read" }, reward: { gold: 120 } },
      { title: t("Back to Riverwood", "Powrót do Rzecznej Puszczy"), text: t("Tell Arnulf his family's oath is kept.", "Powiedz Arnulfowi, że przysięga jego rodziny została dotrzymana."), obj: { go: "Riverwood" },
        reward: { gold: 220, items: ["tk_nc_old_ember"] } },
    ],
    done: () => (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "Arnulf przybija pusty futerał na list nad drzwiami. „Doręczony” — mówi. — „Po trzystu latach.”" : "Arnulf nails the empty letter-case over his door. \"Delivered,\" he says. \"Three hundred years late.\""),
  });

  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("npc-urtha", { size: "512×512", file: "npc-urtha.webp", what: "Urtha, Orc librarian of the Arcanaeum: spectacles on a chain, ink on her tusks, a stack of books under one arm", where: "nc_side_act4.js Shalidor's Index" });
    ARTTODO.add("npc-runa", { size: "512×512", file: "npc-runa.webp", what: "Runa, a small Nord orphan girl from Riften: freckles, a gap-toothed grin, an oversized shawl, a candle stub tucked behind her ear", where: "nc_side_act4.js The Orphan Who Remembers" });
    ARTTODO.add("npc-arnulf", { size: "512×512", file: "npc-arnulf.webp", what: "Arnulf, a young Nord courier's grandson in Riverwood: travel cloak, a leather letter-case worn smooth over generations", where: "nc_side_act4.js A Letter Three Hundred Years Late" });
  }
})();
