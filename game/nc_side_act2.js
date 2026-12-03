/* nc_side_act2.js: Act II side quests tied to the story (CAMPAIGN2.md §10.3: #22 Prison Sisters, #44 Memory Jars) plus
   Hessa's competing bounty (§7.1 #17, rival first). [OURS] Hidden behind CAMPAIGN2.
   Rules (§10.1): one surprise minimum, no fetch quests, rewards that matter, short lines, English and Polish side by side.
   - Prison Sisters (Markarth; from Act II step 4 if you promised the matron): the "sisters" in Cidhna Mine stopped being
     hagravens years ago. They run the prison kitchen and don't want to leave. ↺ they open a shop.
   - Memory Jars (Dawnstar; from Act II step 9): carry the village's memories home. One jar holds a song nobody remembers
     teaching a boy: the hermit's, who raised Kaskar.
   - The Bounty Twice Claimed (Riften lead): an Argonian got to your bounty first. The bounty-giver is a Tallyman collecting
     hunters' names, and he already has hers. Hessa can join after. */
(() => {
  const t = NCQ.t, F = NCQ.foe;
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title) => ({ name, title });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const go = (id) => ({ fn: (S) => NCQ.start(S, id) });

  // ---------------------------------------------------------------- items and trinkets
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_cidhna_apron: { name: "Cidhna Kitchen Apron", slot: "chest", type: "light", armor: 18, weight: 3, value: 700, unique: true,
      desc: "Three old women embroidered it with feathers. It smells of thyme and, faintly, of hagraven.", aenchant: { key: "skill:Alchemy", mag: 15, name: "Fortify Alchemy" } },
    nc_hermit_flute: { name: "The Hermit's Bone Flute", slot: "misc", weight: 0.5, value: 450, unique: true, desc: "A troll taught to talk kept this in a jar. It plays one lullaby, slightly off-key." },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_sisters_spoon", name: "Keepsake: The Sisters' Spoon", cat: "keepsake", value: 320,
      desc: "Carved from hagraven bone by three women who chose soup over sorcery.", pfx: [["alch", 0.1, {}]], on: [{ ev: "heal", do: { heal: 5 }, say: "it tastes like a kitchen" }] });
    TRINKETS.define({ id: "tk_nc_village_song", name: "Keepsake: A Village's Song", cat: "keepsake", value: 340,
      desc: "A clay shard from a memory jar. Hold it to your ear: a whole village singing, badly, on purpose.",
      pfx: [["enctalk", 0.05, {}]], on: [{ ev: "turn", if: { hpBelow: 35 }, ch: 0.3, do: { healPct: 0.05 }, say: "you hear them singing" }] });
    TRINKETS.define({ id: "tk_nc_name_bead", name: "Trophy: A Tallyman's Abacus Bead", cat: "trophy", value: 450,
      desc: "Every bead on his abacus was a hunter's name. This one was Hessa's. She let you keep the frame.",
      pfx: [["gold", 0.06, {}]], on: [{ ev: "kill", do: { mp: 8 }, say: "the abacus clicks" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Cidhna Kitchen Apron": "Fartuch z kuchni Cidhny", "Three old women embroidered it with feathers. It smells of thyme and, faintly, of hagraven.": "Trzy staruszki wyszyły go piórami. Pachnie tymiankiem i, lekko, wiedźmokrukiem.",
    "The Hermit's Bone Flute": "Kościany flet pustelnika", "A troll taught to talk kept this in a jar. It plays one lullaby, slightly off-key.": "Troll, którego nauczono mówić, trzymał go w dzbanie. Gra jedną kołysankę, trochę fałszywie.",
    "Keepsake: The Sisters' Spoon": "Pamiątka: Łyżka sióstr", "Carved from hagraven bone by three women who chose soup over sorcery.": "Wyrzeźbiona z kości wiedźmokruka przez trzy kobiety, które wybrały zupę zamiast czarów.", "it tastes like a kitchen": "smakuje jak kuchnia",
    "Keepsake: A Village's Song": "Pamiątka: Pieśń wioski", "A clay shard from a memory jar. Hold it to your ear: a whole village singing, badly, on purpose.": "Gliniana skorupa z dzbana wspomnień. Przyłóż do ucha: cała wioska śpiewa, źle, celowo.", "you hear them singing": "słyszysz, jak śpiewają",
    "Trophy: A Tallyman's Abacus Bead": "Trofeum: Koralik z liczydła rachmistrza", "Every bead on his abacus was a hunter's name. This one was Hessa's. She let you keep the frame.": "Każdy koralik na jego liczydle był imieniem łowcy. Ten był imieniem Hessy. Pozwoliła ci zatrzymać ramkę.", "the abacus clicks": "liczydło stuka",
  });

  // ---------------------------------------------------------------- 1. Prison Sisters
  R("nc_sqs_1", { who: who(t("Urzoga", "Urzoga"), t("Cidhna Mine warden", "strażniczka Kopalni Cidhna")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("Hagravens? In my mine? We had three, years ago. Now we have three old cooks. Same cell, mind.", "Wroniobaby? W mojej kopalni? Były trzy, lata temu. Teraz mamy trzy stare kucharki. W tej samej celi, uwaga."), opts: [
      { text: t("I need to see them.", "Muszę je zobaczyć."), go: "b" },
      { text: t("[Bribe] Fifty gold says you'll let me in the kitchen.", "[Przekupstwo] Pięćdziesiąt złotych za wpuszczenie do kuchni."), need: { gold: 50 }, do: [{ gold: -50 }], check: { skill: "Speech", dc: 15, kind: "bribe" }, ok: "in", fail: "b" } ] },
    b: { say: t("Visiting hours are at supper. You'll eat what they cook. Everyone does. Nobody complains.", "Odwiedziny są przy kolacji. Zjesz, co ugotują. Wszyscy jedzą. Nikt się nie skarży."), opts: [end("Then I'll come for supper.", "To przyjdę na kolację.", { do: [{ flag: "nc_sqs_in" }] })] },
    in: { say: t("She pockets the coin. \"Kitchen's through there. Don't touch the third pot. It moved once.\"", "Chowa monetę. „Kuchnia jest tam. Nie dotykaj trzeciego garnka. Raz się ruszył.”"), opts: [end("Noted.", "Przyjęte.", { do: [{ flag: "nc_sqs_in" }] })] },
  } });
  R("nc_sqs_2", { who: who(t("The three sisters", "Trzy siostry"), t("cooks of Cidhna Mine", "kucharki Kopalni Cidhna")), party: true, tags: ["kind", "daedra"], start: "a", nodes: {
    a: { say: t("Nettle sent you? Oh, bless her. Still flapping about. Sit, sit. The stew's nearly done.", "Pokrzywa cię przysłała? O, niech ją. Wciąż macha skrzydłami. Siadaj, siadaj. Gulasz zaraz będzie."), opts: [
      { text: t("She wants you out. She's been feeding Ourgrim to soften the walls.", "Chce was stąd wyciągnąć. Karmiła Ourgrima, żeby zmiękły mury."), go: "b" } ] },
    b: { say: t("Feeding the Gnawing King? For us? The silly bird. We gave up the feathers twenty years ago. It itched.", "Karmiła Gryzącego Króla? Dla nas? Głupi ptak. Oddałyśmy pióra dwadzieścia lat temu. Swędziały."), opts: [
      { text: t("[Speech] Freedom's waiting, if you want it.", "[Retoryka] Wolność czeka, jeśli jej chcecie."), check: { skill: "Speech", dc: 30 }, ok: "free", fail: "stay" },
      { text: t("Then I'll tell her you're staying.", "To powiem jej, że zostajecie."), go: "stay" } ] },
    free: { say: t("\"A shop,\" says the eldest slowly. \"With a window. And soup on Tuesdays.\" The other two are already packing the pots.", "„Sklep” — mówi powoli najstarsza. — „Z oknem. I zupą we wtorki.” Dwie pozostałe już pakują garnki."),
      do: [{ flag: "nc_sqs_free" }, { flag: "nc_sqs_end" }, { flag: "nc_sisters_shop" }], opts: [end("I'll have a word with the Jarl.", "Porozmawiam z jarlem.")] },
    stay: { say: t("\"Tell Nettle we're fine,\" says the eldest, and wraps you a spoon and a bowl for her. \"And tell her to stop eating miners.\"", "„Powiedz Pokrzywie, że nic nam nie jest” — mówi najstarsza i pakuje dla niej łyżkę i miskę. — „I powiedz jej, żeby przestała zjadać górników.”"),
      do: [{ flag: "nc_sqs_stay" }, { flag: "nc_sqs_end" }], opts: [end("I'll tell her.", "Powiem jej.")] },
  } });
  NCQ.add("nc_sq_sisters", {
    name: t("Prison Sisters", "Siostry z więzienia"), giver: t("Old Nettle, Hag Rock Redoubt", "Stara Pokrzywa, Reduta Wiedźmiej Skały"), rec: [13, 13],
    stages: [
      { title: t("Visiting Hours", "Godziny odwiedzin"), text: t("Get into Cidhna Mine under Markarth and find the matron's three sisters.", "Dostań się do Kopalni Cidhna pod Markartem i znajdź trzy siostry matrony."),
        obj: { talk: "Markarth", label: t("Talk to the mine's warden", "Porozmawiaj ze strażniczką kopalni"), dlg: "nc_sqs_1", done: "nc_sqs_in" }, reward: { gold: 30 } },
      { title: t("Supper in Cidhna", "Kolacja w Cidhnie"), text: t("Eat with the sisters. Then ask what they want.", "Zjedz z siostrami. Potem zapytaj, czego chcą."),
        obj: { talk: "Markarth", label: t("Sit down for supper", "Usiądź do kolacji"), dlg: "nc_sqs_2", done: "nc_sqs_end" }, reward: { gold: 90, items: ["nc_cidhna_apron", "tk_nc_sisters_spoon"] } },
    ],
  });

  // ---------------------------------------------------------------- 2. Memory Jars
  R("nc_sqj_1", { who: who(t("Kaskar", "Kaskar"), t("troll, jar-keeper", "troll, strażnik dzbanów")), party: true, tags: ["kind", "beast"], start: "a", nodes: {
    a: { say: t("Jars heavy. Village far. Things on road smell jars. Hungry things.", "Dzbany ciężkie. Wioska daleko. Rzeczy na drodze czują dzbany. Głodne rzeczy."), opts: [
      { text: t("Then we carry them together.", "To poniesiemy je razem."), go: "b" },
      { text: t("[Alchemy] I can mask the smell with frost salts.", "[Alchemia] Zamaskuję zapach solą mrozu."), check: { skill: "Alchemy", dc: 30 }, ok: "salt", fail: "b" } ] },
    salt: { say: t("Kaskar sniffs a jar. \"Smell like nothing. Good.\" The hungry things will still come, but fewer.", "Kaskar wącha dzban. „Pachnie jak nic. Dobrze.” Głodne rzeczy i tak przyjdą, ale mniej."), do: [{ flag: "nc_sqj_salt" }, { flag: "nc_sqj_go" }], opts: [end("Let's go.", "Chodźmy.")] },
    b: { say: t("Kaskar carry twelve. You carry one. One careful.", "Kaskar nieść dwanaście. Ty nieść jeden. Jeden ostrożnie."), do: [{ flag: "nc_sqj_go" }], opts: [end("One. Careful.", "Jeden. Ostrożnie.")] },
  } });
  R("nc_sqj_2", { who: who(t("Sigvor", "Sigvor"), t("Dawnstar", "Gwiazda Zaranna")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("One jar each, they said. My mother opened hers and called me by my name. My son opened his and sang.", "Każdy po jednym dzbanie, powiedzieli. Matka otworzyła swój i zawołała mnie po imieniu. Syn otworzył swój i zaśpiewał."), opts: [
      { text: t("Off-key?", "Fałszując?"), go: "b" } ] },
    b: { say: t("Off-key. But not my song. A lullaby nobody here knows. He says a man in a fur hat taught it to him. There's no man in a fur hat.", "Fałszując. Ale nie moją piosenkę. Kołysankę, której nikt tu nie zna. Mówi, że nauczył go jej mężczyzna w futrzanej czapie. Nie ma żadnego mężczyzny w futrzanej czapie."), opts: [
      { text: t("Kaskar, does that song mean anything to you?", "Kaskar, znasz tę piosenkę?"), go: "c" } ] },
    c: { say: t("The troll sits down in the snow. \"Hermit song. Kaskar keep hermit in jar. Jar break on road. Hermit go in boy.\" He doesn't sound sad. He sounds glad.", "Troll siada w śniegu. „Piosenka pustelnika. Kaskar trzymał pustelnika w dzbanie. Dzban pęknąć na drodze. Pustelnik pójść w chłopca.” Nie brzmi na smutnego. Brzmi na zadowolonego."), opts: [
      end("Then the hermit has a home again.", "To pustelnik znowu ma dom.", { do: [{ flag: "nc_sqj_end" }, { loyal: ["nc_kaskar", 10] }] }) ] },
  } });
  NCQ.add("nc_sq_jars", {
    name: t("Memory Jars", "Dzbany wspomnień"), giver: t("Kaskar, Hob's Fall Cave", "Kaskar, Jaskinia Hoba"), rec: [15, 15, 16],
    stages: [
      { title: t("Twelve Jars and One", "Dwanaście dzbanów i jeden"), text: t("The village's memories are in Kaskar's jars. Help him carry them home.", "Wspomnienia wioski są w dzbanach Kaskara. Pomóż mu zanieść je do domu."),
        obj: { talk: "Hob's Fall Cave", label: t("Talk to Kaskar", "Porozmawiaj z Kaskarem"), dlg: "nc_sqj_1", done: "nc_sqj_go" }, reward: { gold: 20 } },
      { title: t("Hungry Road", "Głodna droga"), night: true, text: t("Something hungry follows the jars down to Dawnstar after dark.", "Coś głodnego idzie po zmroku za dzbanami w stronę Gwiazdy Zarannej."),
        obj: { talk: "Dawnstar", label: t("Guard the jars on the road", "Pilnuj dzbanów na drodze"), fight: F(t("Gnawhounds on the scent", "Ogary Gryzienia na tropie"), 330, 21, ["demon", "beast"], { hollow: "gnawhound" }), allies: [[t("Kaskar", "Kaskar"), 9]],
          win: t("One jar cracks in the fight. A thin tune leaks out of it into the snow and drifts away toward the village, as if it knows the way.", "Jeden dzban pęka w walce. Cienka melodia wycieka z niego w śnieg i dryfuje w stronę wioski, jakby znała drogę.") }, reward: { gold: 90 } },
      { title: t("A Song Nobody Taught", "Piosenka, której nikt nie uczył"), text: t("The village opens its jars. Ask Sigvor how it went.", "Wioska otwiera swoje dzbany. Zapytaj Sigvor, jak poszło."),
        obj: { talk: "Dawnstar", label: t("Talk to Sigvor", "Porozmawiaj z Sigvor"), dlg: "nc_sqj_2", done: "nc_sqj_end" }, reward: { gold: 120, items: ["nc_hermit_flute", "tk_nc_village_song"] } },
    ],
  });

  // ---------------------------------------------------------------- 3. The Bounty Twice Claimed
  R("nc_sqb_hook", { who: who(t("A bounty poster", "List gończy"), t("Riften, by the gate", "Pęknina, przy bramie")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("WANTED: \"Red Ulla\", Broken Helm Hollow. 600 gold. Payment on proof. Ask for Mister Dues at the Bee and Barb. Someone has already scrawled \"MINE — H.\" across it.", "POSZUKIWANA: „Czerwona Ulla”, Jar Strzaskanego Hełmu. 600 sztuk złota. Zapłata za dowód. Pytać o pana Należność w Ulu i Haczyku. Ktoś już nabazgrał na nim „MOJE — H.”"), opts: [
      end("Six hundred is six hundred.", "Sześćset to sześćset.", { do: [go("nc_sq_bounty")] }), end("Let H. have it.", "Niech H. go sobie weźmie.") ] },
  } });
  R("nc_sqb_1", { who: who(t("Hessa", "Hessa"), t("Argonian mercenary", "bagniańska najemniczka")), party: true, tags: ["law", "greed"], start: "a", nodes: {
    a: { say: t("You're late. Ulla's tied up behind me. The bounty is mine. You can watch me collect, if you like watching.", "Spóźnienie. Ulla jest związana za mną. Nagroda jest moja. Możesz popatrzeć, jak ją odbieram, jeśli lubisz patrzeć."), opts: [
      { text: t("[Intimidate] Or I take her off you.", "[Zastraszanie] Albo ci ją odbiorę."), check: { skill: "Speech", dc: 40, kind: "intimidate" }, ok: "list", fail: "list" },
      { text: t("Who is Mister Dues?", "Kim jest pan Należność?"), go: "list" } ] },
    list: { say: t("Hessa pulls out a long list. \"Never met him. Never got paid. He's on my list, under 'owes'. So are you, now.\"", "Hessa wyciąga długą listę. „Nigdy go nie spotkałam. Nigdy mi nie zapłacono. Jest na mojej liście, w rubryce »winien«. Ty też, od teraz.”"), opts: [
      { text: t("Ulla, who put the bounty on you?", "Ullo, kto wyznaczył za ciebie nagrodę?"), go: "ulla" } ] },
    ulla: { say: t("\"A clerk with no eyes,\" Ulla spits. \"He paid me to rob the road and pays them to catch me. Then he writes their names in a book.\"", "„Urzędnik bez oczu” — spluwa Ulla. — „Płacił mi, żebym rabowała na drodze, a im płaci, żeby mnie złapali. Potem wpisuje ich imiona do księgi.”"), opts: [
      end("Hessa. We're going to the Bee and Barb. Together.", "Hesso. Idziemy do Ula i Haczyka. Razem.", { do: [{ flag: "nc_sqb_met" }] }) ] },
  } });
  R("nc_sqb_2", { who: who(t("Hessa", "Hessa"), t("Argonian mercenary", "bagniańska najemniczka")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("His abacus. Every bead a name. ...This one's mine. Hessa. I've been working under a nickname for six years and didn't know why it itched.", "Jego liczydło. Każdy koralik to imię. ...Ten jest mój. Hessa. Sześć lat pracuję pod przezwiskiem i nie wiedziałam, czemu swędzi."), opts: [
      { text: t("Take it back.", "Weź je z powrotem."), go: "b" } ] },
    b: { say: t("She closes her fist on the bead, and for the first time something like a smile. \"Crossing you off the list. Under 'owes', anyway. You're under 'maybe' now.\"", "Zaciska pięść na koraliku i po raz pierwszy coś w rodzaju uśmiechu. „Skreślam cię z listy. Z rubryki »winien« w każdym razie. Teraz jesteś pod »może«.”"), opts: [
      end("I'll take 'maybe'.", "Biorę „może”.", { do: [{ flag: "nc_sqb_end" }, { flag: "nc2_hessa_won" }] }) ] },
  } });
  NCQ.add("nc_sq_bounty", {
    name: t("The Bounty Twice Claimed", "Nagroda odebrana dwa razy"), giver: t("A bounty poster, Riften", "List gończy, Pęknina"), rec: [14, 14, 15],
    hook: { place: "Riften", dlg: "nc_sqb_hook", need: { flag: "nc_act2:11" }, lead: t("Someone has scrawled \"MINE — H.\" across a 600-gold bounty poster by Riften's gate.", "Ktoś nabazgrał „MOJE — H.” na liście gończym za 600 sztuk złota przy bramie Pękniny.") },
    stages: [
      { title: t("Red Ulla", "Czerwona Ulla"), text: t("Find Red Ulla at Broken Helm Hollow before \"H.\" does.", "Znajdź Czerwoną Ullę w Jarze Pękniętego Hełmu przed „H.”."),
        obj: { talk: "Broken Helm Hollow", label: t("Find Red Ulla", "Znajdź Czerwoną Ullę"), dlg: "nc_sqb_1", done: "nc_sqb_met" }, reward: { gold: 40 } },
      { title: t("Mister Dues", "Pan Należność"), text: t("The man who posts the bounties waits at the Bee and Barb. Bring Hessa.", "Człowiek, który wywiesza listy gończe, czeka w Ulu i Haczyku. Weź Hessę."),
        obj: { talk: "Riften", label: t("Find Mister Dues", "Znajdź pana Należność"), fight: F(t("Mister Dues, Tallyman", "Pan Należność, rachmistrz"), 280, 19, ["demon", "humanoid", "elite"], { hollow: "tallyman" }), allies: [[t("Hessa", "Hessa"), 10]],
          win: t("Mister Dues comes apart like a wet ledger. On the table: an abacus with a hundred beads, each warm, each a hunter's name.", "Pan Należność rozpada się jak zamoczona księga. Na stole: liczydło ze stoma koralikami, każdy ciepły, każdy to imię łowcy.") }, reward: { gold: 600 } },
      { title: t("Under 'Maybe'", "Pod »może«"), text: t("Hessa is staring at one bead on the abacus. Ask her what it means.", "Hessa wpatruje się w jeden koralik na liczydle. Zapytaj, co on znaczy."),
        obj: { talk: "Riften", label: t("Talk to Hessa", "Porozmawiaj z Hessą"), dlg: "nc_sqb_2", done: "nc_sqb_end" }, reward: { gold: 60, items: ["tk_nc_name_bead"] } },
    ],
  });
})();
