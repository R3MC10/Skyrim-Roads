/* nc_side_act3.js: Act III side quests (CAMPAIGN2.md §10.3 #79 Shor's Stone Spiders, #87 The Blind Painter, plus a Vigil
   keeper's secret at Vigil's Landing). [OURS] Hidden behind CAMPAIGN2.
   Rules (§10.1): one surprise minimum, no fetch quests, rewards that matter, short lines, English and Polish side by side.
   - Shor's Stone Spiders (Shor's Stone; from level 15): giant spiders in the mine are weaving a map. Of the Deepvault.
     They came up from below and want to go home. Reward: the Markarth and Alftand lifts open early + a silk map.
   - The Lamp-Keeper's Book (Vigil's Landing; after you meet Asgerd): as a girl she hid one book from the Vigil's fire and
     buried it under First Sight. Hush Hounds have dug it up. The flyleaf is in her own grandmother's hand: the Vigil's own
     families kept the Warm One's book.
   - The Blind Painter (the Painted Hollow; after the midpoint): Veyla's grandmother wants to paint the Warm One's face from
     the Ember's description. The finished mural has a second figure beside Hjarta: you. Her great-grandmother painted it
     four hundred years ago; she only copied. */
(() => {
  const t = NCQ.t, F = NCQ.foe;
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title) => ({ name, title });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const go = (id) => ({ fn: (S) => NCQ.start(S, id) });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";

  // ---------------------------------------------------------------- items and trinkets
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_silk_map: { name: "Spider-Silk Map", slot: "misc", weight: 0.2, value: 900, unique: true, desc: "Frostbite silk, folded twelve times. Unfold it in the dark and it shows the Deepvault's roads in faint silver threads." },
    nc_unburned_book: { name: "The Unburned Book", slot: "misc", weight: 1, value: 500, unique: true, desc: "A children's book of hearth-rhymes, scorched at one corner. The flyleaf says: For Asgerd, so you'll know her. — Grandmother." },
    nc_hollow_murals: { name: "Painted Hollow Mural Set", slot: "misc", weight: 3, value: 1200, unique: true, desc: "Rubbings of the Falmer murals on tanned chaurus hide. The clearest pictures of Hjarta in the world. Also, somehow, of you." },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_spider_thread", name: "Keepsake: A Thread Home", cat: "keepsake", value: 340,
      desc: "One silver thread from the spiders' map. It always points down.", pfx: [["travel", 0.05, {}]], on: [{ ev: "turn", ch: 0.2, do: { sp: 5 }, say: "the thread tugs gently" }] });
    TRINKETS.define({ id: "tk_nc_hearth_rhyme", name: "Keepsake: A Hearth-Rhyme", cat: "keepsake", value: 360,
      desc: "Asgerd tore out one page for you: a counting rhyme for children, about a lady who keeps the fire. You catch yourself humming it.",
      pfx: [["enctalk", 0.06, {}]], on: [{ ev: "heal", do: { healPct: 0.04 }, say: "you hum the rhyme" }] });
    TRINKETS.define({ id: "tk_nc_blind_brush", name: "Keepsake: The Blind Painter's Brush", cat: "keepsake", value: 420,
      desc: "Grandmother Ysk's brush, worn to a stub. She says your face was easy to paint. She had a lot of practice.",
      pfx: [["ember", 0.06, {}]], on: [{ ev: "cast", ch: 0.3, do: { mp: 6 }, say: "the brush remembers" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Spider-Silk Map": "Mapa z pajęczego jedwabiu", "Frostbite silk, folded twelve times. Unfold it in the dark and it shows the Deepvault's roads in faint silver threads.": "Jedwab mroźnych pająków, złożony dwanaście razy. Rozłóż go w ciemności, a pokaże drogi Głębin bladymi srebrnymi nićmi.",
    "The Unburned Book": "Niespalona księga", "A children's book of hearth-rhymes, scorched at one corner. The flyleaf says: For Asgerd, so you'll know her. — Grandmother.": "Dziecięca książeczka z rymowankami o palenisku, nadpalona w jednym rogu. Na wyklejce: Dla Asgerd, żebyś ją znała. — Babcia.",
    "Painted Hollow Mural Set": "Zestaw malowideł z Malowanej Groty", "Rubbings of the Falmer murals on tanned chaurus hide. The clearest pictures of Hjarta in the world. Also, somehow, of you.": "Odbitki falmerskich malowideł na wyprawionej skórze chaurusa. Najwyraźniejsze wizerunki Hjarty na świecie. A także, jakimś cudem, twoje.",
    "Keepsake: A Thread Home": "Pamiątka: Nić do domu", "One silver thread from the spiders' map. It always points down.": "Jedna srebrna nić z pajęczej mapy. Zawsze wskazuje w dół.", "the thread tugs gently": "nić delikatnie ciągnie",
    "Keepsake: A Hearth-Rhyme": "Pamiątka: Rymowanka o palenisku", "Asgerd tore out one page for you: a counting rhyme for children, about a lady who keeps the fire. You catch yourself humming it.": "Asgerd wyrwała dla ciebie jedną stronę: dziecięcą wyliczankę o pani, która pilnuje ognia. Łapiesz się na tym, że ją nucisz.", "you hum the rhyme": "nucisz rymowankę",
    "Keepsake: The Blind Painter's Brush": "Pamiątka: Pędzel ślepej malarki", "Grandmother Ysk's brush, worn to a stub. She says your face was easy to paint. She had a lot of practice.": "Pędzel babci Ysk, zdarty do kikuta. Mówi, że twoją twarz łatwo było namalować. Miała dużo wprawy.", "the brush remembers": "pędzel pamięta",
  });

  // ---------------------------------------------------------------- 1. Shor's Stone Spiders (#79)
  R("nc_sqsp_hook", { who: who(t("Filnjar", "Filnjar"), t("blacksmith and mine owner, Shor's Stone", "kowal i właściciel kopalni, Skała Shora")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("Spiders in my mine. Big ones. Not attacking, mind. Just... weaving. All night. You can hear them counting.", "Pająki w mojej kopalni. Wielkie. Nie atakują, uwaga. Tylko... tkają. Całą noc. Słychać, jak liczą."), opts: [
      end("I'll take a look.", "Zajrzę tam.", { do: [go("nc_sq_spiders")] }), end("Not my problem.", "To nie mój problem.") ] },
  } });
  R("nc_sqsp_1", { who: who(t("The web", "Sieć"), t("Shor's Stone mine", "kopalnia w Skale Shora")), party: true, tags: ["beast", "careful"], start: "a", nodes: {
    a: { say: t("The web fills the whole gallery, floor to roof. It isn't a trap. It's a drawing: roads, rivers, a huge round room, a city on a mushroom. Silver threads going down, and down.", "Sieć wypełnia całą sztolnię, od podłogi po strop. To nie pułapka. To rysunek: drogi, rzeki, ogromna okrągła sala, miasto na grzybie. Srebrne nici biegną w dół, i w dół."), opts: [
      { text: t("[Alteration] Read the pattern.", "[Przemiana] Odczytaj wzór."), check: { skill: "Alteration", dc: 30 }, ok: "read", fail: "mother" },
      { text: t("Burn it.", "Spal to."), go: "burn" } ] },
    read: { say: t("It's a map of somewhere under the north. The spiders came up from there by mistake, and they're drawing the way home. They just can't find the door.", "To mapa czegoś pod północą. Pająki przyszły stamtąd przez pomyłkę i rysują drogę do domu. Tylko nie mogą znaleźć drzwi."), do: [{ flag: "nc_sqsp_read" }], opts: [{ text: t("Then let's find them a door.", "To znajdźmy im drzwi."), go: "mother" }] },
    burn: { say: t("You lift the torch. Something enormous comes down from the dark on a single thread and stops a foot from your face. It's not angry. It looks tired.", "Unosisz pochodnię. Coś ogromnego zjeżdża z ciemności na jednej nici i zatrzymuje się stopę od twojej twarzy. Nie jest wściekłe. Wygląda na zmęczone."), opts: [{ text: t("Lower the torch.", "Opuść pochodnię."), go: "mother" }] },
    mother: { say: t("The spider-mother taps one long leg on the web, on one spot: a drawing of a Dwemer lift. Then she points the leg west, toward Markarth.", "Pajęcza matka stuka długą nogą w sieć, w jedno miejsce: rysunek dwemerskiej windy. Potem wskazuje nogą na zachód, w stronę Markartu."), opts: [
      end("A lift. Under Markarth. I'll open it.", "Winda. Pod Markartem. Otworzę ją.", { do: [{ flag: "nc_sqsp_lift" }] }) ] },
  } });
  R("nc_sqsp_2", { who: who(t("Filnjar", "Filnjar"), t("Shor's Stone", "Skała Shora")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("They left. All of them, in a line, like a funeral, down toward the lift you opened. And they left this rolled up on my anvil.", "Odeszły. Wszystkie, gęsiego, jak kondukt, w stronę windy, którą otworzono. I zostawiły to zwinięte na moim kowadle."), opts: [
      end("A map.", "Mapa.", { do: [{ flag: "nc_sqsp_end" }] }) ] },
  } });
  NCQ.add("nc_sq_spiders", {
    name: t("Shor's Stone Spiders", "Pająki ze Skały Shora"), giver: t("Filnjar, Shor's Stone", "Filnjar, Skała Shora"), rec: [15, 16, 16],
    hook: { place: "Shor's Stone", dlg: "nc_sqsp_hook", need: { level: 15 }, lead: t("Filnjar at Shor's Stone says giant spiders in his mine aren't attacking anyone. They're weaving, and counting.", "Filnjar ze Skały Shora mówi, że wielkie pająki w jego kopalni nikogo nie atakują. Tkają i liczą.") },
    stages: [
      { title: t("The Weaving", "Tkanie"), text: t("Go into the mine at Shor's Stone and see what the spiders are making.", "Wejdź do kopalni w Skale Shora i zobacz, co tkają pająki."),
        obj: { talk: "Shor's Stone", label: t("Look at the web", "Obejrzyj sieć"), dlg: "nc_sqsp_1", done: "nc_sqsp_lift" }, reward: { gold: 40 } },
      { title: t("A Door for Spiders", "Drzwi dla pająków"), text: t("Something on the road doesn't want the spiders going home: the web hums with Hollow hunger. Clear the way at the mine mouth.", "Coś na drodze nie chce, żeby pająki wróciły do domu: sieć brzęczy głodem Pustki. Oczyść drogę przy wejściu do kopalni."),
        obj: { talk: "Shor's Stone", label: t("Clear the mine mouth", "Oczyść wejście do kopalni"), fight: F(t("Rot-Swarm in the Web", "Rój zgnilizny w sieci"), 190, 14, ["demon", "beast"], { hollow: "rot_swarm" }),
          win: t("The swarm burns off the web like dew. Behind you, the spider-mother starts down the road with her children in a long silent line.", "Rój spala się z sieci jak rosa. Za tobą pajęcza matka rusza drogą z dziećmi w długim, cichym szeregu.") },
        reward: { gold: 160, run: (S) => { try { if (typeof NCREG !== "undefined" && NCREG.unlock) NCREG.unlock(S, "lifts"); } catch (e) { /* later */ } return pl() ? "Windy pod Markartem i Alftandem są otwarte." : "The lifts under Markarth and Alftand are open."; } } },
      { title: t("Something Left on the Anvil", "Coś na kowadle"), text: t("Filnjar has something for you at his forge in Shor's Stone.", "Filnjar ma coś dla ciebie w swojej kuźni w Skale Shora."),
        obj: { talk: "Shor's Stone", label: t("Talk to Filnjar", "Porozmawiaj z Filnjarem"), dlg: "nc_sqsp_2", done: "nc_sqsp_end" }, reward: { gold: 120, items: ["nc_silk_map", "tk_nc_spider_thread"] } },
    ],
  });

  // ---------------------------------------------------------------- 2. The Lamp-Keeper's Book
  R("nc_sqlk_hook", { who: who(t("Asgerd Lamp-Keeper", "Asgerd Strażniczka Lamp"), t("Vigil's Landing", "Przystań Czuwania")), party: true, tags: ["careful"], start: "a", nodes: {
    a: { say: t("Can I tell you something I've never told anyone in a grey hood? When I was nine, I carried books to the fire like everyone. I kept one. I buried it under the big rock at First Sight.", "Mogę ci powiedzieć coś, czego nigdy nie powiedziałam nikomu w szarym kapturze? Kiedy miałam dziewięć lat, nosiłam księgi do ognia jak wszyscy. Jedną zatrzymałam. Zakopałam ją pod wielkim kamieniem przy Pierwszym Widoku."), opts: [
      { text: t("Why tell me?", "Czemu mi to mówisz?"), go: "why" }, end("Keep your secret.", "Zachowaj swój sekret.") ] },
    why: { say: t("Because the hounds that don't bark have been digging there all week. And I'd like it to still exist, if anything does.", "Bo psy, które nie szczekają, kopią tam od tygodnia. A chciałabym, żeby ona wciąż istniała, jeśli cokolwiek ma istnieć."), opts: [
      end("I'll get it before they do.", "Zdobędę ją przed nimi.", { do: [go("nc_sq_lampbook")] }) ] },
  } });
  R("nc_sqlk_2", { who: who(t("Asgerd Lamp-Keeper", "Asgerd Strażniczka Lamp"), t("Vigil's Landing", "Przystań Czuwania")), party: true, tags: ["kind", "pious"], start: "a", nodes: {
    a: { say: t("She takes the book in both hands. A children's book: rhymes about a lady who keeps the fire. She opens the flyleaf and stops breathing for a moment.", "Bierze książkę w obie ręce. Dziecięca książeczka: rymowanki o pani, która pilnuje ognia. Otwiera wyklejkę i na moment przestaje oddychać."), opts: [
      { text: t("What is it?", "Co tam jest?"), go: "b" } ] },
    b: { say: t("\"For Asgerd, so you'll know her. — Grandmother.\" My grandmother was Vigil. Forty years Vigil. She burned books every winter. And she wrote this for me.", "„Dla Asgerd, żebyś ją znała. — Babcia.” Moja babcia była z Czuwania. Czterdzieści lat w Czuwaniu. Paliła księgi każdej zimy. I napisała to dla mnie."), opts: [
      { text: t("[Speech] Then the Vigil never really forgot her.", "[Retoryka] Czyli Czuwanie nigdy tak naprawdę o niej nie zapomniało."), check: { skill: "Speech", dc: 30 }, ok: "c", fail: "c" } ] },
    c: { say: t("\"They burned her so nobody else would have to remember,\" Asgerd says slowly. \"And then they couldn't stop remembering.\" She tears out one page and gives it to you. \"Keep a rhyme. I'll keep the rest.\"", "„Palili ją, żeby nikt inny nie musiał pamiętać” — mówi powoli Asgerd. — „A potem sami nie umieli przestać.” Wyrywa jedną stronę i ci ją daje. „Zatrzymaj rymowankę. Ja zatrzymam resztę.”"), opts: [
      end("Thank you.", "Dziękuję.", { do: [{ flag: "nc_sqlk_end" }] }) ] },
  } });
  NCQ.add("nc_sq_lampbook", {
    name: t("The Lamp-Keeper's Book", "Księga strażniczki lamp"), giver: t("Asgerd Lamp-Keeper, Vigil's Landing", "Asgerd Strażniczka Lamp, Przystań Czuwania"), rec: [20, 21],
    hook: { place: "Vigil's Landing", dlg: "nc_sqlk_hook", need: { flag: "nc3_landing" }, lead: t("Asgerd, the last lamp-keeper at Vigil's Landing, looks like someone who wants to confess something.", "Asgerd, ostatnia strażniczka lamp w Przystani Czuwania, wygląda, jakby chciała się z czegoś zwierzyć.") },
    stages: [
      { title: t("Hounds That Don't Bark", "Psy, które nie szczekają"), text: t("Hush Hounds are digging under the great rock at First Sight. Get there first.", "Ogary Ciszy kopią pod wielkim kamieniem przy Pierwszym Widoku. Bądź tam {g:pierwszy|pierwsza}."),
        obj: { talk: "First Sight", label: t("Drive off the hounds", "Przegoń ogary"), fight: F(t("Hush Hounds at First Sight", "Ogary Ciszy przy Pierwszym Widoku"), 210, 15, ["demon", "beast"], { hollow: "hush_hound" }),
          win: t("Under the rock, wrapped in oilcloth: a small book, scorched at one corner. The hounds had nearly reached it. They hadn't touched a page.", "Pod kamieniem, zawinięta w ceratę: mała książka, nadpalona w jednym rogu. Ogary prawie się do niej dokopały. Nie tknęły ani strony.") },
        reward: { gold: 180, items: ["nc_unburned_book"] } },
      { title: t("For Asgerd", "Dla Asgerd"), text: t("Bring the book back to Asgerd at Vigil's Landing.", "Zanieś książkę Asgerd do Przystani Czuwania."),
        obj: { talk: "Vigil's Landing", label: t("Give Asgerd her book", "Oddaj Asgerd jej książkę"), dlg: "nc_sqlk_2", done: "nc_sqlk_end" }, reward: { gold: 140, items: ["tk_nc_hearth_rhyme"] } },
    ],
  });

  // ---------------------------------------------------------------- 3. The Blind Painter (#87, after the midpoint)
  R("nc_sqbp_hook", { who: who(t("Grandmother Ysk", "Babcia Ysk"), t("Falmer painter, the Painted Hollow", "falmerska malarka, Malowana Grota")), party: true, tags: ["pious", "kind"], start: "a", nodes: {
    a: { say: t("Veyla says you carry her now. The Warm One. Come here, Ember. I'm blind, and I've painted her four thousand times, and I have never once been sure of her nose.", "Veyla mówi, że teraz ją nosisz. Ciepłą. Chodź tu, Żarzewie. Jestem ślepa, namalowałam ją cztery tysiące razy i ani razu nie byłam pewna jej nosa."), opts: [
      end("Then let me describe her.", "To pozwól, że ją opiszę.", { do: [go("nc_sq_painter")] }), end("Later, grandmother.", "Później, babciu.") ] },
  } });
  R("nc_sqbp_1", { who: who(t("Grandmother Ysk", "Babcia Ysk"), t("the Painted Hollow", "Malowana Grota")), party: true, tags: ["pious"], start: "a", nodes: {
    a: { say: t("Tell me her face. Slowly. I'll paint while you talk.", "Opowiedz mi jej twarz. Powoli. Będę malować, kiedy mówisz."), opts: [
      { text: t("[Illusion] Paint the vision straight into her mind.", "[Iluzja] Przelej wizję prosto do jej umysłu."), check: { skill: "Illusion", dc: 35 }, ok: "vision", fail: "words" },
      { text: t("Describe her in words.", "Opisz ją słowami."), go: "words" } ] },
    vision: { say: t("The old woman gasps and laughs at the same time. Her hands fly. \"Oh, that nose. Oh, I had it wrong for sixty years.\"", "Staruszka jednocześnie łapie oddech i się śmieje. Jej dłonie fruwają. „Och, ten nos. Och, sześćdziesiąt lat malowałam go źle.”"), do: [{ flag: "nc_sqbp_vision" }], opts: [{ text: t("Keep going.", "Maluj dalej."), go: "done" }] },
    words: { say: t("You talk for an hour: warmth, not fire; every face in the north in hers; the way she said \"little spark\". Ysk paints the whole time, humming.", "Mówisz przez godzinę: ciepło, nie ogień; każda twarz północy w jej twarzy; jak powiedziała „mała iskro”. Ysk maluje cały czas, nucąc."), opts: [{ text: t("Is it done?", "Skończone?"), go: "done" }] },
    done: { say: t("The mural glows. Hjarta, clearer than any picture in the world. And beside her, holding her hand, a smaller figure. You.", "Malowidło świeci. Hjarta, wyraźniejsza niż jakikolwiek obraz na świecie. A obok niej, trzymając ją za rękę, mniejsza postać. Ty."), opts: [
      { text: t("You painted me?", "Namalowałaś mnie?"), go: "twist" } ] },
    twist: { say: t("\"Not me. My great-grandmother painted that one, four hundred years ago, on the wall behind. I only copied it. We always wondered who the little one was.\"", "„Nie ja. Tę namalowała moja prababka, czterysta lat temu, na ścianie z tyłu. Ja tylko przerysowałam. Zawsze się zastanawiałyśmy, kim jest ta mała postać.”"), opts: [
      end("Now you know.", "Teraz już wiecie.", { do: [{ flag: "nc_sqbp_end" }] }) ] },
  } });
  NCQ.add("nc_sq_painter", {
    name: t("The Blind Painter", "Ślepa malarka"), giver: t("Grandmother Ysk, the Painted Hollow", "Babcia Ysk, Malowana Grota"), rec: [25],
    hook: { place: "The Painted Hollow", dlg: "nc_sqbp_hook", need: { flag: "midpoint" }, lead: t("Veyla's grandmother wants the Ember to describe the Warm One's face, so she can finally paint it right.", "Babcia Veyli chce, żeby Żarzewie opisało twarz Ciepłej, by mogła wreszcie namalować ją dobrze.") },
    stages: [
      { title: t("Her Face", "Jej twarz"), text: t("Describe Hjarta to Grandmother Ysk while she paints.", "Opisz Hjartę babci Ysk, kiedy maluje."),
        obj: { talk: "The Painted Hollow", label: t("Sit with Grandmother Ysk", "Usiądź z babcią Ysk"), dlg: "nc_sqbp_1", done: "nc_sqbp_end" }, reward: { gold: 200, items: ["nc_hollow_murals", "tk_nc_blind_brush"] } },
    ],
  });

  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("npc-asgerd", { size: "512×512", file: "npc-asgerd.webp", what: "Asgerd Lamp-Keeper: young Nord woman in a grey Vigil hood, soot on her cheek, holding a brass lamp", where: "nc_act3.js / nc_side_act3.js talks" });
    ARTTODO.add("npc-ysk", { size: "512×512", file: "npc-ysk.webp", what: "Grandmother Ysk: an ancient blind Falmer woman with paint-stained hands and a worn brush, smiling", where: "nc_side_act3.js The Blind Painter" });
    ARTTODO.add("nc3-spider-web", { size: "1600×900", file: "nc3-spider-web.webp", what: "A mine gallery filled floor to roof with a giant silver spider-web that is a map of an underground world; a huge tired spider-mother hanging above", where: "nc_side_act3.js Shor's Stone Spiders" });
  }
})();
