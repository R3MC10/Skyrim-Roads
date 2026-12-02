/* nc_fac_orders2.js: more quests for the new orders and the Moot (CAMPAIGN2.md §5, §8.2). [OURS, HIDDEN]
   Two each for the Gate Wardens, the Lantern Road, the Hearthkeepers, the reformed Ash Vigil and the Moot Divided,
   placed before each line's finale with NCFAC2.insertBefore (nc_fac_extra.js). Same rules as nc_fac_orders.js: a
   surprise in each, several endings, EN + PL. The Moot's endings raise League / Accord reputation (ncrep:* flags). */
(function () {
  if (typeof NCFAC === "undefined" || typeof NCSIDE === "undefined" || typeof NCFAC2 === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const o = (en, pl, x = {}) => ({ text: t(en, pl), ...x });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_fac_orders2.js (faction quest talk portrait)" }); } catch (e) { /* list only */ } };
  const Q = NCFAC.quest;
  const rep = (side, id) => ({ flag: `ncrep:${side}:${id}` });
  const ASG = t("Warden-Captain Asgeir, the Gate Wardens", "Kapitan Strażników Asgeir, Strażnicy Wyrw");
  const YS = t("Ysolde Farwalker, the Lantern Road", "Ysolde Dalekonoga, Szlak Latarni");
  const GUN = t("Old Gunnhild, the Hearthkeepers", "Stara Gunnhilda, Strażnicy Ogniska");
  const ASH = t("Mother Ash, the Ash Vigil", "Matka Popiół, Popielna Straż");
  const BRUN = t("Captain Ironclasp, the Stonehold League", "Kapitan Żelaznoklamra, Liga Kamiennych Twierdz");
  const HALLA = t("Reeve Halla, the refugee camp", "Sołtyska Halla, obóz uchodźców");

  // ================================================================ THE GATE WARDENS
  A("boss-fac-knocker", "The Knocking Warden: a Warden in rusted plate, half his body grey Hollow-stuff, still holding a door-ram");
  NCFAC.boss("ncfb2_knocker", { base: "deathlord", name: "The Knocking Warden", namePl: "Pukający Strażnik", health: 380, damage: 27, tags: ["hollow", "elite"],
    text: "A Warden in rusted plate turns from the door he's been pounding for twenty years. Half of him is grey, and that half is smiling." },
    { ep: ["Twenty Years at the Door"], th: [0.5], tele: [["slam"], ["doom", "slam"]],
      ph: [null, { fx: ["veil", "enrage"], say: "{0} forgets which side of the door he's on" }] });
  Q("wardens", "sq:wardens:gate_that_knocks", {
    level: 14, place: "Fort Greymoor", art: "npc-fac-asgeir", giver: ASG,
    name: t("The Gate That Knocks", "Wyrwa, która puka"),
    surprise: "the gate at Fort Snowhawk was closed twenty years ago by a Warden who walked in to shut it from inside, and the knocking every night is him, still trying to come home",
    stages: [
      { title: t("Knock, Knock", "Puk, puk"), text: t("A gate closed twenty years ago at Fort Snowhawk has started knocking from the other side.", "Wyrwa zamknięta dwadzieścia lat temu w Forcie Śnieżnego Jastrzębia zaczęła pukać od drugiej strony."),
        talk: "start", nodes: {
          a: { say: t("Three knocks, every night, same rhythm. Old Warden signal: 'friend at the door'. Nobody's used it since Sigvald went in to close that gate himself.", "Trzy uderzenia, co noc, ten sam rytm. Stary sygnał Strażników: „przyjaciel u drzwi”. Nikt go nie używał, odkąd Sigvald sam wszedł zamknąć tę wyrwę."),
            opts: [o("Then someone should answer.", "To ktoś powinien odpowiedzieć.", { adv: true }), o("[Speech] You knew Sigvald.", "[Retoryka] Znałeś Sigvalda.", { check: { skill: "Speech", dc: 30 }, ok: "knew", fail: "go" })] },
          knew: { say: t("He was my captain. He shoved me back through the gate and shut it on himself. I was nineteen. Go. I can't.", "Był moim kapitanem. Wepchnął mnie z powrotem przez wyrwę i zamknął ją za sobą. Miałem dziewiętnaście lat. Idź. Ja nie dam rady."), opts: [o("I'll answer the door.", "Otworzę drzwi.", { adv: true })] },
          go: { say: t("Fort Snowhawk. Take a lantern. Don't knock back unless you mean it.", "Fort Śnieżnego Jastrzębia. Weź latarnię. Nie odpukuj, chyba że tak myślisz."), opts: [o("Going.", "Idę.", { adv: true })] },
        } },
      { title: t("Fort Snowhawk", "Fort Śnieżnego Jastrzębia"), text: t("Answer the knocking at Fort Snowhawk.", "Odpowiedz na pukanie w Forcie Śnieżnego Jastrzębia."), clear: "Fort Snowhawk", boss: "ncfb2_knocker" },
      { title: t("Friend at the Door", "Przyjaciel u drzwi"), text: t("Tell Asgeir what was knocking.", "Powiedz Asgeirowi, co pukało."),
        talk: "end", interject: { nc_brenna: t("Brenna: \"Twenty years holding a door shut with your back. That's a Warden. That's what we're supposed to be.\"", "Brenna: „Dwadzieścia lat trzymać drzwi plecami. To jest Strażnik. Tacy mamy być.”") }, nodes: {
          a: { say: t("At the end, half of him remembered. He gave you this? His badge. Asgeir holds it a long time. \"What do I write in the book?\"", "Na koniec połowa niego pamiętała. Dał ci to? Swoją odznakę. Asgeir długo ją trzyma. „Co mam wpisać do księgi?”"),
            opts: [
              o("'Came home.'", "„Wrócił do domu.”", { fin: "home" }),
              o("'Held the door.' Hang the badge over the gate.", "„Trzymał drzwi.” Powieś odznakę nad bramą.", { fin: "honor" }) ] },
        } },
    ],
    scene: { paint: "snow", pan: "in", lines: [t("At Fort Greymoor, Asgeir knocks three times on the gate, and waits, and smiles.", "W Forcie Szara Przystań Asgeir puka trzy razy w bramę, czeka i się uśmiecha."), t("Nobody knocks back. For once, that's good news.", "Nikt nie odpukuje. Choć raz to dobra wiadomość.")] },
    reward: { gold: 240, xp: ["Blocking", 40] },
    ways: { home: { xp: ["Speechcraft", 30] }, honor: { items: ["nc_fac_sigvald_badge"] } },
    items: { nc_fac_sigvald_badge: { name: t("Sigvald's Door-Badge", "Odznaka Sigvalda"), slot: "misc", weight: 0.2, value: 650, unique: true,
      desc: t("A Warden's badge worn smooth by twenty years of knocking. Hold it to a door and you know which side the friends are on.", "Odznaka Strażnika wytarta przez dwadzieścia lat pukania. Przyłóż ją do drzwi, a wiesz, po której stronie są przyjaciele.") } },
  });

  Q("wardens", "sq:wardens:three_recruits", {
    level: 16, place: "Fort Greymoor", art: "npc-fac-asgeir", giver: ASG,
    name: t("Three Recruits", "Trzech rekrutów"),
    surprise: "of the three recruits, the one who is secretly a Smiler is the best of them: he wants to close gates to make up for the face he stole, and he's the only one who'll walk into one",
    stages: [
      { title: t("New Blood", "Świeża krew"), text: t("Asgeir wants you to judge three volunteers for the Wardens.", "Asgeir chce, żebyś ocenił trzech ochotników do Strażników."),
        talk: "start", nodes: {
          a: { say: t("A farmer's daughter, a sellsword, a quiet lad who smiles too much. Take them through the old drill at Fort Hraggstad. Tell me who stays.", "Córka rolnika, najemnik i cichy chłopak, który za dużo się uśmiecha. Przeprowadź ich przez starą musztrę w Forcie Hraggstad. Powiedz mi, kto zostaje."),
            opts: [o("Off to Hraggstad.", "Ruszam do Hraggstad.", { adv: true })] },
        } },
      { title: t("The Drill", "Musztra"), text: t("Lead the recruits through the drill at Fort Hraggstad.", "Przeprowadź rekrutów przez musztrę w Forcie Hraggstad."), clear: "Fort Hraggstad" },
      { title: t("Verdict", "Werdykt"), text: t("Tell Asgeir who stays.", "Powiedz Asgeirowi, kto zostaje."),
        talk: "end", nodes: {
          a: { say: t("Well? The farmer's girl ran. The sellsword wanted double pay. The lad walked into the drill-gate first, and his face slipped when he did. You saw it. I can tell.", "No i? Dziewczyna od rolnika uciekła. Najemnik chciał podwójnej zapłaty. Chłopak pierwszy wszedł w ćwiczebną wyrwę i spadła mu przy tym twarz. Widziałeś to. Poznaję."),
            opts: [
              o("He stays. Anyone who walks in first is a Warden.", "Zostaje. Kto wchodzi pierwszy, ten jest Strażnikiem.", { fin: "accept" }),
              o("[Speech] He stays, and the others give him a second chance too.", "[Retoryka] Zostaje, a pozostali też dostają drugą szansę.", { check: { skill: "Speech", dc: 40 }, okFin: "all", failFin: "accept" }),
              o("A Smiler can't wear our badge. Send him away.", "Uśmiechacz nie może nosić naszej odznaki. Odeślij go.", { fin: "refuse" }) ] },
        } },
    ],
    reward: { gold: 220, xp: ["One-Handed", 35] },
    ways: { accept: { xp: ["Speechcraft", 30] }, all: { gold: 200 }, refuse: { gold: 80 } },
  });
  NCFAC2.insertBefore("wardens", "sq:wardens:hold_the_fort", ["sq:wardens:gate_that_knocks", "sq:wardens:three_recruits"]);

  // ================================================================ THE LANTERN ROAD
  Q("lantern", "sq:lantern:moving_hill", {
    level: 12, place: "Dragon Bridge", art: "npc-fac-ysolde", giver: YS,
    name: t("The Hill That Moves", "Wzgórze, które się przesuwa"),
    surprise: "the hill that's on a different spot in every map is the back of a sleeping giant, older than the holds, and every cartographer who drew it right was drawing him rolling over in his sleep",
    stages: [
      { title: t("Seven Maps, Seven Hills", "Siedem map, siedem wzgórz"), text: t("Ysolde has seven maps of the same valley. The hill is in a different place on each.", "Ysolde ma siedem map tej samej doliny. Na każdej wzgórze jest gdzie indziej."),
        talk: "start", nodes: {
          a: { say: t("Seven mappers, seven hills, all honest. One of them is lying, or the hill is. I'd rather it's the hill. Go and stand on it.", "Siedmiu kartografów, siedem wzgórz, wszyscy uczciwi. Ktoś z nich kłamie albo kłamie wzgórze. Wolę, żeby to było wzgórze. Idź i na nim stań."),
            opts: [o("Lost Tongue Overlook should see it all.", "Z Punktu Widokowego Zagubionego Języka widać wszystko.", { adv: true })] },
        } },
      { title: t("The Overlook", "Punkt widokowy"), text: t("Climb to Lost Tongue Overlook and watch the hill.", "Wespnij się na Punkt Widokowy Zagubionego Języka i obserwuj wzgórze."), go: "Lost Tongue Overlook" },
      { title: t("It Breathes", "Ono oddycha"), text: t("Decide what to do about the hill.", "Zdecyduj, co zrobić ze wzgórzem."),
        talk: "hill", at: "Lost Tongue Overlook", who: { name: t("The hill", "Wzgórze") }, nodes: {
          a: { say: t("From up here you see it: the hill rises and falls, slowly, every few minutes. Grass for hair. A boulder for an ear. A giant, asleep since before Skyrim had a name.", "Stąd to widać: wzgórze unosi się i opada, powoli, co kilka minut. Trawa zamiast włosów. Głaz zamiast ucha. Olbrzym, który śpi, odkąd Skyrim nie miało jeszcze nazwy."),
            opts: [
              o("Map him as he is. A giant, sleeping, here, today.", "Zaznacz go takim, jaki jest. Olbrzym, śpi, tutaj, dziś.", { fin: "map" }),
              o("[Speech] Whisper to him. Ask him to keep still for the maps.", "[Retoryka] Szepnij mu. Poproś, żeby leżał spokojnie dla map.", { check: { skill: "Speech", dc: 40 }, okFin: "ask", failFin: "map" }),
              o("Leave him off the maps. Some things should be left asleep.", "Nie umieszczaj go na mapach. Niektóre rzeczy powinny spać.", { fin: "leave" }) ] },
        } },
    ],
    reward: { gold: 160, xp: ["Athletics", 35] },
    ways: { map: { items: ["nc_fac_giant_map"] }, ask: { xp: ["Speechcraft", 40] }, leave: { gold: 120 } },
    items: { nc_fac_giant_map: { name: t("Map of a Sleeping Giant", "Mapa śpiącego olbrzyma"), slot: "misc", weight: 0.2, value: 450,
      desc: t("A valley with a hill drawn in pencil, so it can be rubbed out and drawn again when he turns over.", "Dolina ze wzgórzem narysowanym ołówkiem, żeby można je było zetrzeć i narysować na nowo, gdy olbrzym się przewróci na bok.") } },
  });

  A("npc-fac-mapghost", "A cartographer's ghost in ink-stained gloves, correcting a map with a quill that drips light");
  Q("lantern", "sq:lantern:the_correcting_ghost", {
    level: 14, place: "Dragon Bridge", art: "npc-fac-ysolde", giver: YS,
    name: t("The Correcting Ghost", "Duch, który poprawia"),
    surprise: "the ghost redrawing the Lantern Road's maps at night isn't vandalising them: he's adding back villages the Quiet erased, so somewhere on paper they still exist",
    stages: [
      { title: t("Night Edits", "Nocne poprawki"), text: t("Someone is redrawing the Lantern Road's maps at night, adding villages nobody has heard of.", "Ktoś nocami przerysowuje mapy Szlaku Latarni i dodaje wioski, o których nikt nie słyszał."),
        talk: "start", nodes: {
          a: { say: t("Every morning, a new village on our maps. Tiny, neat, in a hand I know: Old Hrafn, our founder's partner. He's been dead ninety years. His ink is still wet.", "Co rano nowa wioska na naszych mapach. Malutka, staranna, ręką, którą znam: stary Hrafn, wspólnik naszej założycielki. Nie żyje od dziewięćdziesięciu lat. Jego atrament jest wciąż mokry."),
            opts: [o("He drew where he's buried, too?", "Narysował też, gdzie leży?", { adv: true })] },
        } },
      { title: t("Mount Anthor", "Góra Anthor"), text: t("Old Hrafn's grave is a cairn on Mount Anthor. Climb it.", "Grób starego Hrafna to kurhan na Górze Anthor. Wespnij się."), clear: "Mount Anthor" },
      { title: t("Ninety Years of Edits", "Dziewięćdziesiąt lat poprawek"), text: t("Tell Ysolde what the ghost is doing.", "Powiedz Ysolde, co robi duch."),
        talk: "end", nodes: {
          a: { say: t("Villages that were erased. He's drawing them back, one a night, so they exist somewhere. Ysolde sits down on the floor. \"How many?\" Hundreds, you say.", "Wioski, które zostały wymazane. Rysuje je z powrotem, jedną na noc, żeby gdzieś istniały. Ysolde siada na podłodze. „Ile?” Setki, mówisz."),
            opts: [
              o("Copy every one of his villages onto every map we sell.", "Przerysuj każdą jego wioskę na każdą mapę, którą sprzedajemy.", { fin: "copy" }),
              o("Give him a desk and a lamp here, at the waystation. Let him work in the warm.", "Daj mu biurko i lampę tutaj, w stacji. Niech pracuje w cieple.", { fin: "desk" }) ] },
        } },
    ],
    reward: { gold: 200, xp: ["Speechcraft", 35] },
    ways: { copy: { gold: 150 }, desk: { items: ["nc_fac_wet_quill"] } },
    items: { nc_fac_wet_quill: { name: t("Hrafn's Ever-Wet Quill", "Wiecznie mokre pióro Hrafna"), slot: "misc", weight: 0.1, value: 700, unique: true,
      desc: t("The ghost's own quill. Its ink never dries, and anything you write with it is a little harder to forget.", "Własne pióro ducha. Jego atrament nigdy nie wysycha, a cokolwiek nim napiszesz, trochę trudniej zapomnieć.") } },
  });
  NCFAC2.insertBefore("lantern", "sq:lantern:road_to_under", ["sq:lantern:moving_hill", "sq:lantern:the_correcting_ghost"]);

  // ================================================================ THE HEARTHKEEPERS
  Q("hearth", "sq:hearth:village_gone_cold", {
    level: 21, place: "Riverwood", art: "npc-fac-gunnhild", giver: GUN,
    name: t("The Village That Went Cold", "Wioska, która wystygła"),
    surprise: "nobody stole Ivarstead's fire: the villagers put out every hearth themselves, because warmth draws the Hollow, and they'd rather freeze than be remembered by something hungry",
    stages: [
      { title: t("No Smoke", "Ani dymu"), text: t("No smoke rises from Ivarstead's chimneys. Gunnhild is worried.", "Nad kominami Ivarstead nie unosi się dym. Gunnhilda się martwi."),
        talk: "start", nodes: {
          a: { say: t("Ivarstead. No smoke for nine days. In this cold. Either they're dead or they're hiding from something, and both are my business now.", "Ivarstead. Od dziewięciu dni ani dymu. W taki mróz. Albo nie żyją, albo przed czymś się chowają, a jedno i drugie to teraz moja sprawa."),
            opts: [o("I'll go to Ivarstead.", "Pójdę do Ivarstead.", { adv: true })] },
        } },
      { title: t("Ivarstead", "Ivarstead"), text: t("Go to Ivarstead.", "Idź do Ivarstead."), go: "Ivarstead" },
      { title: t("Cold by Choice", "Zimno z wyboru"), text: t("Talk to the villagers.", "Porozmawiaj z mieszkańcami."),
        talk: "village", at: "Ivarstead", who: { name: t("Ivarstead's headwoman, wrapped in three cloaks", "Sołtyska Ivarstead, w trzech płaszczach") }, nodes: {
          a: { say: t("We put them out. Every hearth. A grey thing came down the mountain following the warm windows, and took the Fellstar boy right out of his bed. Cold houses, it walks past.", "Zgasiliśmy je. Każde palenisko. Z góry zeszło coś szarego, szło za ciepłymi oknami i zabrało chłopaka Fellstarów prosto z łóżka. Obok zimnych domów przechodzi."),
            opts: [
              o("[Restoration] Light one hearth with a ward on it. Show them it holds.", "[Przywracanie] Rozpal jedno palenisko z osłoną. Pokaż im, że wytrzyma.", { check: { skill: "Restoration", dc: 45 }, okFin: "ward", failAdv: true }),
              o("Then let's hunt the grey thing. Light the fires behind me.", "To zapolujmy na szarą istotę. Rozpalcie ogień za mną.", { adv: true }),
              o("Bring them blankets and food. It's their choice to make.", "Przynieś im koce i jedzenie. To ich wybór.", { fin: "respect" }) ] },
        } },
      { title: t("The Grey Thing", "Szara istota"), text: t("Hunt down the grey thing at Hamvir's Rest.", "Wytrop szarą istotę w Spoczynku Hamvira."), clear: "Hamvir's Rest" },
      { title: t("Smoke Again", "Znów dym"), text: t("Go back to Gunnhild.", "Wróć do Gunnhildy."),
        talk: "end", nodes: {
          a: { say: t("Smoke over Ivarstead again. I saw it from here, and I cried like a girl. Thank you. The Fellstar boy?", "Znów dym nad Ivarstead. Widziałam go stąd i płakałam jak dziewczynka. Dziękuję. A chłopak Fellstarów?"),
            opts: [o("Asleep in the grey thing's den, cold but alive.", "Spał w legowisku szarej istoty, zmarznięty, ale żywy.", { fin: "fight" }), o("He walked home by himself, following the smoke.", "Wrócił sam, idąc za dymem.", { fin: "smoke" })] },
        } },
    ],
    reward: { gold: 260, xp: ["Restoration", 40] },
    ways: { ward: { items: ["nc_fac_ward_coal"] }, respect: { gold: 150 }, fight: { xp: ["One-Handed", 30] }, smoke: { xp: ["Speechcraft", 30] } },
    items: { nc_fac_ward_coal: { name: t("A Warded Coal", "Osłonięty węgielek"), slot: "misc", weight: 0.3, value: 500,
      desc: t("A coal with a Restoration ward scratched into it. It keeps a house warm and makes the house hard to find for anything hungry.", "Węgielek z wydrapaną osłoną Przywracania. Grzeje dom, a wszystkiemu, co głodne, trudno ten dom znaleźć.") } },
  });

  Q("hearth", "sq:hearth:ember_thief", {
    level: 22, place: "Riverwood", art: "npc-fac-gunnhild", giver: GUN,
    name: t("The Ember Thief", "Złodziejka żaru"),
    surprise: "the thief stealing embers from every hearth in Falkreath hold is a little girl keeping her dead mother's ghost warm in a cave, because a cold ghost fades and she isn't ready",
    stages: [
      { title: t("Missing Embers", "Brakujący żar"), text: t("Someone steals a single ember from hearths across the hold every night.", "Ktoś co noc kradnie po jednym węgielku z palenisk w całej twierdzy."),
        talk: "start", nodes: {
          a: { say: t("One coal. Every night, every village. Tiny footprints in the ash. Whoever it is, they're careful, and they're cold.", "Jeden węgielek. Co noc, z każdej wioski. Malutkie ślady stóp w popiele. Ktokolwiek to jest, jest ostrożny i jest mu zimno."),
            opts: [o("I'll follow the footprints.", "Pójdę za śladami.", { adv: true }), o("[Sneak] I'll wait by a hearth and catch them.", "[Skradanie] Zaczekam przy palenisku i ich złapię.", { check: { skill: "Sneak", dc: 35 }, okTo: 2, failAdv: true })] },
        } },
      { title: t("Ilinalta's Deep", "Głębia Ilinalty"), text: t("The footprints lead under the lake to Ilinalta's Deep.", "Ślady prowadzą pod jezioro, do Głębi Ilinalty."), clear: "Ilinalta's Deep" },
      { title: t("A Fire for Mama", "Ogień dla mamy"), text: t("Talk to the thief.", "Porozmawiaj ze złodziejką."),
        talk: "girl", at: "Falkreath", who: { name: t("A girl with sooty hands", "Dziewczynka z umorusanymi rękami") }, nodes: {
          a: { say: t("Every ember goes into a ring of stones, and in the middle, very faint, a woman made of warm air, smiling at the girl. \"If she gets cold she goes away,\" the girl says. \"I'm not done saying things.\"", "Każdy węgielek trafia do kręgu z kamieni, a w środku, bardzo blada, stoi kobieta z ciepłego powietrza i uśmiecha się do dziewczynki. „Jak jej będzie zimno, to odejdzie”, mówi dziewczynka. „Jeszcze nie skończyłam mówić.”"),
            opts: [
              o("Then say them. All of them. I'll keep the fire going till you're done.", "To powiedz wszystko. Będę pilnować ognia, aż skończysz.", { fin: "farewell" }),
              o("Give her a Hearthkeeper's coal. It never goes out.", "Daj jej węgielek Strażników Ogniska. On nigdy nie gaśnie.", { fin: "coal" }),
              o("[Restoration] Help her mother rest. Gently.", "[Przywracanie] Pomóż jej mamie odpocząć. Delikatnie.", { check: { skill: "Restoration", dc: 40 }, okFin: "rest", failFin: "farewell" }) ] },
        } },
    ],
    reward: { gold: 240, xp: ["Sneak", 35] },
    ways: { farewell: { xp: ["Speechcraft", 40] }, coal: { gold: 100 }, rest: { items: ["tk_fac_warm_stone"] } },
    trinkets: [{ id: "tk_fac_warm_stone", name: t("A Stone From Mama's Ring", "Kamień z kręgu mamy"), cat: "keepsake", value: 650, weight: 0.4,
      desc: t("The girl gave it to you when it was over. It stays warm, and when you're hurt it warms a little more.", "Dziewczynka dała ci go, gdy było po wszystkim. Jest wciąż ciepły, a kiedy jesteś {g:ranny|ranna}, robi się odrobinę cieplejszy."),
      pfx: [["regenhp", 0.01, {}]], on: [{ ev: "turn", ch: 0.15, do: { healPct: 0.03 }, say: "a warm hand" }] }],
  });
  NCFAC2.insertBefore("hearth", "sq:hearth:first_hearth", ["sq:hearth:village_gone_cold", "sq:hearth:ember_thief"]);

  // ================================================================ THE ASH VIGIL (reformed)
  A("boss-fac-pitthing", "The Thing in the Sightless Pit: a lich that has forgotten its own shape and keeps trying new ones");
  NCFAC.boss("ncfb2_pitthing", { base: "lich", name: "The Thing in the Pit", namePl: "To, co w Studni", health: 440, damage: 29, tags: ["undead", "hollow", "elite", "big"],
    text: "Something in the dark tries on a shape, doesn't like it, and tries another. It likes yours." },
    { ep: ["What Should Stay Forgotten"], th: [0.66, 0.33], tele: [["slam"], ["unwrite", "slam"], ["doom", "unwrite"]],
      ph: [null, { fx: ["erase"], say: "{0} forgets you were ever there, and you almost agree" }, { fx: ["mirror", "enrage"], say: "{0} wears your shape and fights like you" }] });
  Q("vigil", "sq:vigil:pit_that_remembers", {
    level: 29, place: "Shearpoint", art: "npc-fac-mother-ash", giver: ASH,
    name: t("The Pit That Remembers", "Studnia, która pamięta"),
    surprise: "the horror the old Vigil buried in the Sightless Pit is waking because the Remembering is working: every name the north gets back makes the pit's prisoner remember itself a little more",
    stages: [
      { title: t("A Shape in the Dark", "Kształt w ciemności"), text: t("Something the old Vigil buried on purpose is waking in the Sightless Pit.", "W Ślepej Studni budzi się coś, co dawna Straż zakopała celowo."),
        talk: "start", nodes: {
          a: { say: t("We forgot it on purpose. Three hundred of us, a whole generation, unsaying its name. And now the north remembers, and it remembers too. That's the price of what you've been doing. I'm not angry. I'm afraid.", "Zapomniałyśmy o nim celowo. Trzysta nas, całe pokolenie, odmawiało jego imię. A teraz północ pamięta i ono też pamięta. Taka jest cena tego, co robisz. Nie jestem zła. Boję się."),
            opts: [o("Then I'll make it forget again.", "To sprawię, że znowu zapomni.", { adv: true }), o("[Speech] What was its name?", "[Retoryka] Jak brzmiało jego imię?", { check: { skill: "Speech", dc: 50 }, ok: "name", fail: "go" })] },
          name: { say: t("She almost says it. Her mouth makes the first shape and she clamps it shut so hard her lip bleeds. \"No. That's how it gets out.\"", "Prawie je wypowiada. Jej usta układają pierwszą głoskę i zaciska je tak mocno, że krwawi jej warga. „Nie. Tak właśnie się wydostaje.”"), opts: [o("Understood. The pit, then.", "Rozumiem. Zatem studnia.", { adv: true })] },
          go: { say: t("The Sightless Pit. Don't let it learn your name.", "Ślepa Studnia. Nie pozwól mu poznać twojego imienia."), opts: [o("Going.", "Idę.", { adv: true })] },
        } },
      { title: t("The Sightless Pit", "Ślepa Studnia"), text: t("Put the thing in the Sightless Pit back to sleep.", "Uśpij z powrotem to, co jest w Ślepej Studni."), clear: "Sightless Pit", boss: "ncfb2_pitthing" },
      { title: t("Unsaying", "Odmawianie"), text: t("Report to Mother Ash.", "Zdaj raport Matce Popiół."),
        talk: "end", nodes: {
          a: { say: t("It's still. Not dead. Still. The Vigil will unsay it again, every night, for a generation. Will you sit with us the first night?", "Jest nieruchome. Nie martwe. Nieruchome. Straż znowu będzie je odmawiać, co noc, przez pokolenie. Posiedzisz z nami pierwszej nocy?"),
            opts: [o("I'll sit with you.", "Posiedzę z wami.", { fin: "vigil" }), o("No. Some things are worth remembering, even the bad ones. Write it down, lock it away.", "Nie. Niektóre rzeczy warto pamiętać, nawet te złe. Spisz to i zamknij.", { fin: "record" })] },
        } },
    ],
    scene: { paint: "ash", pan: "in", lines: [t("In the cloister at Shearpoint, a circle of grey-robed women whisper a name backwards until dawn.", "W klasztorze na Shearpoint krąg kobiet w szarych szatach do świtu szepcze czyjeś imię od tyłu."), t("Far below, in the dark, something stops trying on shapes.", "Głęboko w dole, w ciemności, coś przestaje przymierzać kształty.")] },
    reward: { gold: 400, xp: ["Restoration", 50] },
    ways: { vigil: { xp: ["Illusion", 40] }, record: { items: ["nc_fac_locked_page"] } },
    items: { nc_fac_locked_page: { name: t("A Page in a Locked Iron Book", "Strona w zamkniętej żelaznej księdze"), slot: "misc", weight: 2, value: 900, unique: true,
      desc: t("The thing's name, written down once and locked away. The book is heavy and cold. You never open it, and you never lose it.", "Imię tej istoty, zapisane raz i zamknięte. Księga jest ciężka i zimna. Nigdy jej nie otwierasz i nigdy jej nie gubisz.") } },
  });

  Q("vigil", "sq:vigil:a_name_too_many", {
    level: 30, place: "Shearpoint", art: "npc-fac-mother-ash", giver: ASH,
    name: t("A Name Too Many", "O jedno imię za dużo"),
    surprise: "the man everyone in Rorikstead remembers growing up with never existed: the Hollow made him from leftover memories, and he's the kindest person in the village",
    stages: [
      { title: t("Someone Extra", "Ktoś nadprogramowy"), text: t("The Vigil counts Rorikstead's census: there's one person more than ever was born there.", "Straż sprawdza spis Rorikstead: jest tam o jedną osobę więcej, niż się tam kiedykolwiek urodziło."),
        talk: "start", nodes: {
          a: { say: t("Erik the Slayer, everyone says, a kind lad. The parish book has no Erik. No birth, no mother, nothing. Made of leftovers, by something that eats. Go and see what he is.", "Erik Pogromca, wszyscy mówią, dobry chłopak. W księdze parafialnej nie ma żadnego Erika. Ani narodzin, ani matki, nic. Zrobiony z resztek przez coś, co pożera. Idź i sprawdź, czym jest."),
            opts: [o("I'll go to Rorikstead.", "Pójdę do Rorikstead.", { adv: true })] },
        } },
      { title: t("Hillgrund's Tomb", "Grobowiec Hillgrunda"), text: t("The leftover memories came from a tomb nearby. Clear Hillgrund's Tomb.", "Resztki wspomnień wzięły się z pobliskiego grobowca. Oczyść Grobowiec Hillgrunda."), clear: "Hillgrund's Tomb" },
      { title: t("Erik", "Erik"), text: t("Talk to Erik in Rorikstead.", "Porozmawiaj z Erikiem w Rorikstead."),
        talk: "erik", at: "Rorikstead", who: { name: t("Erik, who never was", "Erik, którego nigdy nie było") }, nodes: {
          a: { say: t("\"I know,\" Erik says before you open your mouth. \"I've always known I'm made of other people's bits. I help with the harvest anyway. Is that allowed?\"", "„Wiem”, mówi Erik, zanim otworzysz usta. „Zawsze wiedziałem, że jestem zrobiony z kawałków innych ludzi. I tak pomagam przy żniwach. Wolno mi?”"),
            opts: [
              o("It's allowed. Stay. Be Erik.", "Wolno. Zostań. Bądź Erikiem.", { fin: "stay" }),
              o("[Speech] Come to Shearpoint. The Vigil needs someone who knows what he is.", "[Retoryka] Chodź na Shearpoint. Straż potrzebuje kogoś, kto wie, czym jest.", { check: { skill: "Speech", dc: 45 }, okFin: "recruit", failFin: "stay" }),
              o("The Vigil's rules say he goes back to nothing.", "Zasady Straży mówią, że ma wrócić w nicość.", { fin: "unmake" }) ] },
        } },
    ],
    reward: { gold: 380, xp: ["Speechcraft", 50] },
    ways: { stay: { xp: ["Restoration", 40] }, recruit: { gold: 300 }, unmake: { gold: 200 } },
  });
  NCFAC2.insertBefore("vigil", "sq:vigil:grey_ring", ["sq:vigil:pit_that_remembers", "sq:vigil:a_name_too_many"]);

  // ================================================================ THE MOOT DIVIDED (League / Accord)
  Q("accord", "sq:moot:toll_road", {
    level: 14, place: "Windhelm", art: "npc-fac-league-captain", giver: BRUN,
    name: t("The Toll Road", "Płatna droga"),
    surprise: "the League's hated refugee toll at White River Watch secretly pays a night watch that has saved more refugees than the Accord's open camps, and the captain is ashamed of both",
    stages: [
      { title: t("A Coin Per Head", "Moneta od głowy"), text: t("The League charges refugees a toll at White River Watch. The Accord calls it robbery.", "Liga pobiera od uchodźców myto przy Strażnicy nad Białą Rzeką. Przymierze nazywa to rozbojem."),
        talk: "start", nodes: {
          a: { say: t("One coin per head at the Watch. Halla calls me a bandit with a banner. Go and look at what the coin buys before you agree with her.", "Jedna moneta od głowy przy Strażnicy. Halla nazywa mnie bandytą z chorągwią. Zanim się z nią zgodzisz, idź zobaczyć, co ta moneta kupuje."),
            opts: [o("I'll look.", "Popatrzę.", { adv: true })] },
        } },
      { title: t("White River Watch", "Strażnica nad Białą Rzeką"), text: t("Go to White River Watch and see what the toll pays for.", "Idź do Strażnicy nad Białą Rzeką i zobacz, za co płaci myto."), clear: "White River Watch" },
      { title: t("What the Coin Buys", "Co kupuje moneta"), text: t("Decide what happens to the toll.", "Zdecyduj, co stanie się z mytem."),
        talk: "end", at: "Windhelm", nodes: {
          a: { say: t("Torches every hundred paces, a watch that walks all night, and graves for the ones they were too late for. Ironclasp won't meet your eye. \"Coins buy torches. Speeches don't.\"", "Pochodnie co sto kroków, straż, która chodzi całą noc, i groby dla tych, dla których przyszli za późno. Żelaznoklamra nie patrzy ci w oczy. „Monety kupują pochodnie. Przemowy nie.”"),
            opts: [
              o("Keep the toll, but post the accounts on the gate for everyone to read.", "Zostaw myto, ale wywieś rachunki na bramie, żeby każdy mógł je przeczytać.", { fin: "league" }),
              o("[Speech] Get the Accord to pay for the torches instead. No toll.", "[Retoryka] Niech za pochodnie zapłaci Przymierze. Bez myta.", { check: { skill: "Speech", dc: 40 }, okFin: "accord", failFin: "league" }),
              o("Both sides pay half. Nobody gets to be the hero.", "Każda strona płaci połowę. Nikt nie zostaje bohaterem.", { fin: "neither" }) ] },
        } },
    ],
    reward: { gold: 200, xp: ["Speechcraft", 30] },
    ways: { league: rep("league", "toll"), accord: rep("accord", "toll"), neither: { gold: 150 } },
  });

  A("npc-fac-twins", "Two identical old men in Rorikstead, one in League grey, one in Accord green, sharing one pipe");
  Q("accord", "sq:moot:two_mayors", {
    level: 16, place: "Whiterun", art: "npc-fac-refugee-reeve", giver: HALLA,
    name: t("Rorikstead's Two Mayors", "Dwóch sołtysów Rorikstead"),
    surprise: "Rorikstead's League mayor and Accord mayor are twin brothers who swap sides every spring by coin toss, so whoever wins the Moot, the village always has a friend in power",
    stages: [
      { title: t("Two Seals", "Dwie pieczęcie"), text: t("Rorikstead sent two letters to the Moot with two different mayors' seals.", "Rorikstead wysłało na Wiec dwa listy z pieczęciami dwóch różnych sołtysów."),
        talk: "start", nodes: {
          a: { say: t("One letter swears Rorikstead for the League, one for the Accord. Same village, same day, two mayors. Bandits on the Red Road are using the mess to raid both sides.", "Jeden list przysięga Rorikstead Lidze, drugi Przymierzu. Ta sama wioska, ten sam dzień, dwóch sołtysów. Bandyci na Czerwonym Gościńcu korzystają z zamieszania i napadają na obie strony."),
            opts: [o("I'll clear the road first, then ask questions.", "Najpierw oczyszczę drogę, potem będę pytać.", { adv: true })] },
        } },
      { title: t("Red Road Pass", "Przełęcz Czerwonego Gościńca"), text: t("Clear the bandits at Red Road Pass.", "Rozpraw się z bandytami na Przełęczy Czerwonego Gościńca."), clear: "Red Road Pass" },
      { title: t("Heads or Tails", "Orzeł czy reszka"), text: t("Talk to Rorikstead's mayors.", "Porozmawiaj z sołtysami Rorikstead."),
        talk: "end", at: "Rorikstead", who: { name: t("Two old men sharing one pipe", "Dwóch starców z jedną fajką") }, nodes: {
          a: { say: t("\"Every spring we toss a coin,\" says one twin. \"Heads, I'm League, he's Accord,\" says the other. \"Whoever wins up there, Rorikstead has a friend.\" They grin the same grin.", "„Co wiosnę rzucamy monetą”, mówi jeden bliźniak. „Orzeł: ja jestem z Ligą, on z Przymierzem”, mówi drugi. „Kto by tam na górze nie wygrał, Rorikstead ma przyjaciela.” Uśmiechają się tym samym uśmiechem."),
            opts: [
              o("Tell the Moot Rorikstead stands with the League.", "Powiedz Wiecowi, że Rorikstead stoi przy Lidze.", { fin: "league" }),
              o("Tell the Moot Rorikstead stands with the Accord.", "Powiedz Wiecowi, że Rorikstead stoi przy Przymierzu.", { fin: "accord" }),
              o("Toss the coin with them, and keep their secret.", "Rzuć z nimi monetą i zachowaj ich sekret.", { fin: "neither" }) ] },
        } },
    ],
    reward: { gold: 220, xp: ["One-Handed", 30] },
    ways: { league: rep("league", "rorikstead"), accord: rep("accord", "rorikstead"), neither: { items: ["nc_fac_twins_coin"] } },
    items: { nc_fac_twins_coin: { name: t("The Twins' Two-Headed Coin", "Dwugłowa moneta bliźniaków"), slot: "misc", weight: 0.1, value: 300,
      desc: t("A coin with a head on both sides. The twins say that's the only honest way to toss for politics.", "Moneta z orłem po obu stronach. Bliźniacy twierdzą, że to jedyny uczciwy sposób rzucania monetą w polityce.") } },
  });
  NCFAC2.insertBefore("accord", "sq:moot:long_truce", ["sq:moot:toll_road", "sq:moot:two_mayors"]);
})();
