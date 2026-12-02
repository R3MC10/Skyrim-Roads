/* nc_side_ashfold.js: hand-written side quests in the Ashfold. Theme: erased things. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). EN + PL side by side. CAMPAIGN2.md §10.3 #104, #106 (+ sequel), #107, #109, #110.
   (#105 and #108 are companion recruits, written with the companions.) The Ashfold's rim camps exist from Act I; its places
   only exist with the campaign switch on. The Ashfold has no dungeons of its own: its fights are on the road and in the Rim. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_ashfold.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #104 The Door Without a House
  NCSIDE.add("sq:ashfold:door_without_house", {
    region: "ashfold", level: 14, place: "Ashfold Rim Camp",
    giver: t("Rim-warden Kjell", "Strażnik Krawędzi Kjell"),
    name: t("The Door Without a House", "Drzwi bez domu"),
    surprise: "behind the lone door is the erased house, with its family still at dinner; they don't know they were forgotten, and the youngest asks you to tell them who they are",
    stages: [
      { title: t("A Door in the Ash", "Drzwi w popiele"), text: t("A door stands alone in the grey. Light shows under it.", "W szarości stoją samotne drzwi. Spod nich prześwituje światło."),
        talk: "start", nodes: {
          a: { say: t("No walls. No roof. Just a door, with a lamp burning behind it. I knocked once. Somebody said \"come in\".", "Żadnych ścian. Żadnego dachu. Same drzwi, a za nimi pali się lampa. Raz zapukałem. Ktoś powiedział „proszę”."),
            opts: [{ text: t("Then I'll go in.", "To wejdę."), adv: true }, { text: t("Nope.", "O nie."), end: true }] },
        } },
      { title: t("Knock", "Zapukaj"), text: t("Go to the Door Without a House.", "Idź do Drzwi bez domu."), go: "The Door Without a House" },
      { title: t("Dinner Behind the Door", "Kolacja za drzwiami"), text: t("A family sits at supper in a room that isn't there.", "Rodzina je kolację w pokoju, którego nie ma."),
        talk: "family", at: "The Door Without a House", who: { name: t("A family at supper", "Rodzina przy kolacji") }, nodes: {
          a: { say: t("A little girl tugs your sleeve. \"Mama can't remember our name. Can you? It's on the door, but the door forgot too.\"", "Mała dziewczynka ciągnie cię za rękaw. „Mama nie pamięta, jak się nazywamy. A ty? Było na drzwiach, ale drzwi też zapomniały.”"),
            opts: [
              { text: t("[Speech] Ask around the Rim camp. Someone remembers.", "[Retoryka] Popytam w obozie na Krawędzi. Ktoś pamięta."), check: { skill: "Speech", dc: 40 }, ok: "b", fail: "c" },
              { text: t("[Enchanting] Read the ghost of the letters on the door.", "[Zaklinanie] Odczytaj ducha liter na drzwiach."), check: { skill: "Enchanting", dc: 45 }, ok: "b", fail: "c" },
              { text: t("I'm sorry. I don't know.", "Przykro mi. Nie wiem."), go: "c" },
            ] },
          b: { say: t("\"Haldorsson.\" The moment you say it, walls rise out of the ash, a roof, a chimney with smoke. The girl laughs.", "„Haldorsson.” Gdy tylko to mówisz, z popiołu wyrastają ściany, dach, komin z dymem. Dziewczynka się śmieje."),
            opts: [{ text: t("Welcome back.", "Witajcie z powrotem."), fin: "named" }] },
          c: { say: t("The lamp flickers. The family keeps eating, smiling politely, fading a little. The door stays.", "Lampa migocze. Rodzina dalej je, uprzejmie się uśmiechając, trochę bledsza. Drzwi zostają."),
            opts: [{ text: t("I'll come back when I know.", "Wrócę, kiedy się dowiem."), to: 2 }, { text: t("I'll mark the door so nobody forgets it.", "Oznaczę drzwi, żeby nikt o nich nie zapomniał."), fin: "marked" }] },
        } },
    ],
    reward: { gold: 70, xp: ["Speech", 30] },
    ways: { named: { flag: "nc_rem_haldorsson", items: ["tk_sq_ashkey"] }, marked: { gold: 40 } },
    trinkets: [{ id: "tk_sq_ashkey", name: t("Haldorsson House Key", "Klucz do domu Haldorssonów"), cat: "keepsake", value: 650, weight: 0.1,
      desc: t("The key to a house that came back. In the grey, it keeps you from fading.", "Klucz do domu, który wrócił. W szarości chroni cię przed blednięciem."),
      pfx: [["regenmp", 0.08, {}]], on: [{ ev: "turn", ch: 0.15, do: { guard: 1 } }] }],
  });

  // ---------------------------------------------------------------- #106 The Town With No Name (+ sequel)
  A("npc-sq-no-name-mayor", "A bewildered town reeve holding a blank signboard, standing in a grey town where every sign is empty");
  NCSIDE.add("sq:ashfold:no_name_town", {
    region: "ashfold", level: 16, place: "The Town With No Name", art: "npc-sq-no-name-mayor",
    giver: t("The reeve of… somewhere", "Sołtys… jakiejś wsi"),
    name: t("The Town With No Name", "Miasto bez nazwy"),
    surprise: "the only place the town's name survives is in a child's crayon drawing pinned in the Rim camp, made by a refugee girl who left before the ash came",
    stages: [
      { title: t("Blank Signs", "Puste szyldy"), text: t("Every sign in this town is blank. Nobody can remember what the town is called.", "Każdy szyld w tym mieście jest pusty. Nikt nie pamięta, jak się nazywa to miasto."),
        talk: "start", nodes: {
          a: { say: t("We had a name. A good one. Two syllables, I think. Things are getting very light around here, if you follow me.", "Mieliśmy nazwę. Dobrą. Chyba dwie sylaby. Robi się tu coraz lżej, jeśli rozumiesz, o co mi chodzi."),
            opts: [{ text: t("I'll find it.", "Znajdę ją."), adv: true }] },
        } },
      { title: t("Ask the Refugees", "Zapytaj uchodźców"), text: t("Someone who left before the ash may remember. Try the Rim camp.", "Ktoś, kto wyjechał przed popiołem, może pamiętać. Spróbuj w obozie na Krawędzi."),
        talk: "camp", at: "Ashfold Rim Camp", who: { name: t("A refugee girl", "Dziewczynka uchodźczyni") }, nodes: {
          a: { say: t("I drew my house before we left. Mama said to. See? That's the sign. I wrote it big.", "Narysowałam swój dom, zanim wyjechaliśmy. Mama kazała. Widzisz? To szyld. Napisałam dużymi literami."),
            opts: [
              { text: t("[Speech] Can I borrow it? It could save your town.", "[Retoryka] Mogę pożyczyć? To może uratować twoje miasto."), check: { skill: "Speech", dc: 30 }, okAdv: true, fail: "b" },
              { text: t("Trade her a sweet roll for it.", "Wymień rysunek na słodką bułkę."), adv: true },
            ] },
          b: { say: t("She hides the drawing behind her back. \"It's MINE.\" Then, after a while: \"…You can look. Only look.\"", "Chowa rysunek za plecami. „Jest MÓJ.” A po chwili: „…Możesz popatrzeć. Tylko popatrzeć.”"),
            opts: [{ text: t("Looking is enough.", "Wystarczy popatrzeć."), adv: true }] },
        } },
      { title: t("Say It Aloud", "Powiedz to na głos"), text: t("Bring the name back to the town.", "Zanieś nazwę z powrotem do miasta."),
        talk: "end", nodes: {
          a: { say: t("The reeve holds his breath. You read it out: \"Hrafnvik.\" Every sign fills in at once, crooked letters, like a child wrote them.", "Sołtys wstrzymuje oddech. Odczytujesz: „Hrafnvik”. Wszystkie szyldy wypełniają się naraz, krzywymi literami, jakby napisało je dziecko."),
            opts: [{ text: t("Welcome back, Hrafnvik.", "Witaj z powrotem, Hrafnvik."), fin: "named" }] },
        } },
    ],
    reward: { gold: 150, xp: ["Speech", 40], flag: "nc_rem_hrafnvik" },
  });
  NCSIDE.add("sq:ashfold:crooked_letters", {
    region: "ashfold", level: 16, place: "The Town With No Name",
    after: { q: "sq:ashfold:no_name_town", wait: 6 * 3600 },
    giver: t("The reeve of Hrafnvik", "Sołtys Hrafnviku"),
    name: t("Crooked Letters", "Krzywe litery"),
    surprise: "the town now looks exactly like the child's drawing: purple sky, a smiling sun, a house with legs; the reeve wants you to fetch the artist home to fix it, and she adds a dragon",
    stages: [
      { title: t("A Slight Problem", "Mały problem"), text: t("Hrafnvik has its name back. And a purple sky.", "Hrafnvik odzyskał nazwę. I fioletowe niebo."),
        talk: "start", nodes: {
          a: { say: t("Look up. Purple. And the smithy has legs now. It walked off this morning. The town's become the drawing!", "Spójrz w górę. Fioletowe. A kuźnia ma teraz nogi. Rano sobie poszła. Miasto stało się rysunkiem!"),
            opts: [{ text: t("I'll bring the artist home.", "Sprowadzę artystkę do domu."), adv: true }] },
        } },
      { title: t("Fetch the Artist", "Przyprowadź artystkę"), text: t("Find the refugee girl at the Rim camp.", "Znajdź dziewczynkę w obozie na Krawędzi."),
        talk: "girl", at: "Ashfold Rim Camp", who: { name: t("The refugee girl", "Dziewczynka uchodźczyni") }, nodes: {
          a: { say: t("My town's back? Can I draw more? I want to add a dragon. A nice one.", "Moje miasto wróciło? Mogę dorysować więcej? Chcę dodać smoka. Miłego."),
            opts: [
              { text: t("[Speech] Draw the sky blue first. Then the dragon.", "[Retoryka] Najpierw narysuj niebieskie niebo. Potem smoka."), check: { skill: "Speech", dc: 25 }, okFin: "blue", failFin: "dragon" },
              { text: t("Draw whatever you want.", "Rysuj, co chcesz."), fin: "dragon" },
            ] },
        } },
    ],
    items: { nc_sq_crayon_dragon: { name: t("Crayon Dragon Shield", "Tarcza z kredkowym smokiem"), slot: "shield", type: "light", armor: 18, weight: 5, value: 700,
      desc: t("A shield with a very nice dragon on it, drawn by a child. In Hrafnvik, it's real.", "Tarcza z bardzo miłym smokiem, narysowanym przez dziecko. W Hrafnviku jest prawdziwy.") } },
    reward: { gold: 60 },
    ways: { blue: { xp: ["Speech", 30], items: ["nc_sq_crayon_dragon"] }, dragon: { items: ["nc_sq_crayon_dragon"] } },
  });

  // ---------------------------------------------------------------- #107 Sounds That Stop
  A("npc-sq-ash-bard", "A desperate bard with a lute missing half its strings, mouth open mid-word, the word visibly crumbling into ash");
  NCSIDE.add("sq:ashfold:sounds_stop", {
    region: "ashfold", level: 16, place: "Ashfold Rim Camp", art: "npc-sq-ash-bard",
    giver: t("Lyrr the bard", "Lyrr, bard"),
    name: t("Sounds That Stop", "Dźwięki, które gasną"),
    surprise: "the bard's song is being eaten word by word; to finish it you have to sing it faster than the Ashfold can swallow, at the White Horizon, where the silence is loudest",
    stages: [
      { title: t("Half a Song", "Pół pieśni"), text: t("A bard's song loses words as he sings it.", "Pieśń barda gubi słowa, kiedy ją śpiewa."),
        talk: "start", nodes: {
          a: { say: t("It's the last song of my village. Every time I sing it, another word goes. Listen: \"Under the… and over the…\"", "To ostatnia pieśń mojej wioski. Za każdym razem, gdy ją śpiewam, znika kolejne słowo. Posłuchaj: „Pod… i nad…”"),
            opts: [{ text: t("How do we save it?", "Jak ją uratować?"), go: "b" }] },
          b: { say: t("Sing it all the way through, once, where the quiet lives. If it survives that, it survives anything.", "Zaśpiewać ją od początku do końca, raz, tam, gdzie mieszka cisza. Jeśli to przetrwa, przetrwa wszystko."),
            opts: [{ text: t("Then we go to the White Horizon.", "To idziemy do Białego Horyzontu."), adv: true }] },
        } },
      { title: t("Where the Quiet Lives", "Gdzie mieszka cisza"), text: t("Walk to the White Horizon with Lyrr.", "Idź z Lyrrem do Białego Horyzontu."), go: "The White Horizon" },
      { title: t("Sing It Through", "Zaśpiewaj do końca"), text: t("Help Lyrr finish the song before the silence eats it.", "Pomóż Lyrrowi dokończyć pieśń, zanim cisza ją zje."),
        talk: "sing", at: "The White Horizon", who: { name: t("Lyrr the bard", "Lyrr, bard") }, nodes: {
          a: { say: t("The silence leans in like a hungry dog. Lyrr starts to sing. The first word is already wobbling.", "Cisza nachyla się jak głodny pies. Lyrr zaczyna śpiewać. Pierwsze słowo już się chwieje."),
            opts: [
              { text: t("[Speech] Sing with him, louder.", "[Retoryka] Śpiewaj z nim, głośniej."), check: { skill: "Speech", dc: 45 }, okFin: "sung", fail: "b" },
              { text: t("[Illusion] Wrap the song in a ward of noise.", "[Iluzja] Owiń pieśń osłoną z hałasu."), check: { skill: "Illusion", dc: 45 }, okFin: "sung", fail: "b" },
              { text: t("Write it down instead, fast.", "Zamiast tego zapisz ją, szybko."), go: "b" },
            ] },
          b: { say: t("Words fall away. The song ends with three missing. Lyrr laughs anyway: \"Then we'll make new ones.\"", "Słowa odpadają. Pieśń kończy się bez trzech słów. Lyrr i tak się śmieje: „To wymyślimy nowe.”"),
            opts: [{ text: t("Good ones.", "Dobre."), fin: "new" }] },
        } },
    ],
    reward: { gold: 80, xp: ["Speech", 40] },
    ways: { sung: { flag: "nc_song_lyrr", items: ["gem_flawless_amethyst"] }, new: { flag: "nc_song_lyrr_new" } },
  });

  // ---------------------------------------------------------------- #109 The Last Signpost
  NCSIDE.add("sq:ashfold:last_signpost", {
    region: "ashfold", level: 18, place: "The Last Signpost",
    giver: t("The Last Signpost", "Ostatni Drogowskaz"),
    name: t("The Last Signpost", "Ostatni Drogowskaz"),
    surprise: "the signpost that points everywhere is the ghost of a Lantern Road guide; it can't rest until one traveller takes the road it points, and it points everywhere because it's lost too",
    stages: [
      { title: t("A Signpost That Talks", "Drogowskaz, który mówi"), text: t("The only signpost left in the Ashfold points in every direction, and talks.", "Jedyny drogowskaz, który ostał się w Popielisku, wskazuje we wszystkie strony. I mówi."),
        talk: "start", nodes: {
          a: { say: t("This way! No, that way. Every way, traveller! I guided walkers for three hundred years. I don't remember where to.", "Tędy! Nie, tamtędy. Wszędzie, wędrowcze! Prowadziłem wędrowców przez trzysta lat. Nie pamiętam dokąd."),
            opts: [
              { text: t("[Speech] Where did your last traveller want to go?", "[Retoryka] Dokąd chciał iść twój ostatni wędrowiec?"), check: { skill: "Speech", dc: 40 }, ok: "b", fail: "c" },
              { text: t("Point at Whiterun, and I'll walk it with you.", "Pokaż Białą Grań, a przejdę tę drogę z tobą."), go: "c" },
            ] },
          b: { say: t("…Home. She wanted to go home. To the Rim camp. I sent her the long way. She never arrived.", "…Do domu. Chciała wrócić do domu. Do obozu na Krawędzi. Wysłałem ją dłuższą drogą. Nigdy nie dotarła."),
            opts: [{ text: t("Then I'll walk her road for her.", "To przejdę jej drogę za nią."), adv: true }] },
          c: { say: t("All the arms spin and point at the Rim camp. \"There. Probably. Take it slowly.\"", "Wszystkie ramiona kręcą się i wskazują obóz na Krawędzi. „Tam. Chyba. Idź powoli.”"),
            opts: [{ text: t("Slowly it is.", "Powoli, jasne."), adv: true }] },
        } },
      { title: t("The Last Road", "Ostatnia droga"), text: t("Walk to the Ashfold Rim Camp along the signpost's road.", "Dojdź do obozu na Krawędzi Popieliska drogą drogowskazu."), go: "Ashfold Rim Camp" },
      { title: t("Someone Arrived", "Ktoś dotarł"), text: t("Return to the signpost and tell it someone arrived.", "Wróć do drogowskazu i powiedz mu, że ktoś dotarł."),
        talk: "end", at: "The Last Signpost", nodes: {
          a: { say: t("Someone arrived? Truly? Then I did one thing right. Here, take my lantern. It always knows the way back.", "Ktoś dotarł? Naprawdę? To jedno zrobiłem dobrze. Weź moją latarnię. Ona zawsze zna drogę powrotną."),
            opts: [{ text: t("Rest now.", "Odpocznij teraz."), fin: "rested" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_signlantern", name: t("Signpost Lantern", "Latarnia drogowskazu"), cat: "artifact", value: 1300, weight: 0.5,
      desc: t("A guide's lantern that always knows the way back. Roads feel shorter and fights end on your feet.", "Latarnia przewodnika, która zawsze zna drogę powrotną. Drogi wydają się krótsze, a walki kończysz na nogach."),
      pfx: [["travel", 0.08, {}]], on: [{ ev: "kill", ch: 0.5, do: { healPct: 0.05 } }] }],
    reward: { gold: 60, items: ["tk_sq_signlantern"], flag: "nc_lantern_stone" },
  });

  // ---------------------------------------------------------------- #110 Ash Pilgrims
  A("npc-sq-ash-pilgrim", "A calm pilgrim in grey robes with an ash-smudged face, walking barefoot into a grey wasteland with a line of followers");
  NCSIDE.add("sq:ashfold:ash_pilgrims", {
    region: "ashfold", level: 18, place: "Ashfold Rim Camp", art: "npc-sq-ash-pilgrim",
    giver: t("Mother Grey, a pilgrim", "Matka Szara, pielgrzymka"),
    name: t("Ash Pilgrims", "Pielgrzymi popiołu"),
    surprise: "the cult walks into the Ashfold to be forgotten on purpose, to escape debts and grief; their leader is the Coin collector's widow, and she's the one who most wants to be remembered",
    stages: [
      { title: t("The Grey Walk", "Szary marsz"), text: t("A line of pilgrims walks barefoot into the Ashfold, singing.", "Szereg pielgrzymów idzie boso w głąb Popieliska, śpiewając."),
        talk: "start", nodes: {
          a: { say: t("We go to be forgotten. No debts, no griefs, no names. Walk with us, or step aside.", "Idziemy, żeby zostać zapomnianymi. Bez długów, bez żalów, bez imion. Chodź z nami albo zejdź z drogi."),
            opts: [{ text: t("Walk with them, for now.", "Na razie idź z nimi."), adv: true }, { text: t("Step aside.", "Zejdź z drogi."), end: true }] },
        } },
      { title: t("Into the Grey", "W szarość"), text: t("Walk with the pilgrims to the Chalk Fields.", "Idź z pielgrzymami na Kredowe Pola."), go: "Chalk Fields" },
      { title: t("The Last Step", "Ostatni krok"), text: t("At the Chalk Fields, the pilgrims prepare to walk on into nothing.", "Na Kredowych Polach pielgrzymi szykują się, by wejść w nicość."),
        talk: "end", at: "Chalk Fields", who: { name: t("Mother Grey", "Matka Szara") }, nodes: {
          a: { say: t("Here. One more step and the world lets go of us. Why are you still holding my sleeve?", "Tutaj. Jeszcze jeden krok i świat nas puści. Czemu wciąż trzymasz mnie za rękaw?"),
            opts: [
              { text: t("[Speech] Your husband's name is Ottar. I remember him. Do you?", "[Retoryka] Twój mąż miał na imię Ottar. Ja go pamiętam. A ty?"), check: { skill: "Speech", dc: 55 }, okFin: "talk", fail: "b" },
              { text: t("[Restoration] Ease their grief, just enough to turn back.", "[Przywracanie] Ukój ich żal, na tyle, żeby zawrócili."), check: { skill: "Restoration", dc: 50 }, okFin: "calm", fail: "b" },
              { text: t("Then go. It's your choice.", "To idźcie. To wasz wybór."), fin: "gone" },
            ] },
          b: { say: t("She pulls free. Half the pilgrims follow her into the white. The other half sit down in the chalk and cry.", "Wyrywa się. Połowa pielgrzymów idzie za nią w biel. Druga połowa siada w kredzie i płacze."),
            opts: [{ text: t("Lead the ones who stayed back to camp.", "Zaprowadź tych, którzy zostali, do obozu."), fin: "half" }] },
        } },
    ],
    items: { nc_sq_pilgrim_staff: { name: t("Pilgrim's Grey Staff", "Szary kostur pielgrzyma"), slot: "weapon", hands: 2, skill: "Two-Handed", damage: 17, weight: 10, value: 900,
      desc: t("Carried into the Ashfold and carried back out. It remembers the way home.", "Zaniesiony w głąb Popieliska i wyniesiony z powrotem. Pamięta drogę do domu.") } },
    reward: { gold: 90 },
    ways: { talk: { items: ["nc_sq_pilgrim_staff"], flag: "nc_rem_pilgrims" }, calm: { items: ["nc_sq_pilgrim_staff"] }, half: { gold: 60 }, gone: { gold: 30 } },
  });
})();
