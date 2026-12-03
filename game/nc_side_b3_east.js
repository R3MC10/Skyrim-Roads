/* nc_side_b3_east.js: side quests in Eastmarch and the Rift, batch 3.
   Themes: Eastmarch = heat, war veterans, the old ways; the Rift = secrets, the Vigil, thieves.
   [OURS, new campaign, HIDDEN] Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #62, #64, #66, #68, #69, #74, #77, #80. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_b3_east.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const ADOPT = (id, fx) => { try { if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) NCGEARDATA.ADOPT[id] = ["side quest (batch 3, Eastmarch and the Rift)", fx || null]; } catch (e) { /* registry optional */ } };
  const B = 3;

  // ---------------------------------------------------------------- #62 The Boiling Springs
  A("npc-sq3-springs", "Hot springs near Windhelm boiling over with gold-tinted steam, a Dunmer bather fanning herself angrily");
  NCSIDE.add("sq:eastmarch:boiling_springs", {
    batch: B, region: "eastmarch", level: 12, place: "Windhelm", art: "npc-sq3-springs",
    giver: t("Aval Atheron, a Dunmer merchant", "Aval Atheron, dunmerski kupiec"),
    name: t("The Boiling Springs", "Wrzące źródła"),
    surprise: "the springs are boiling because Kaelhurn's servants are cooking gold out of the earth's heat, and the steam makes everyone who breathes it greedy",
    stages: [
      { title: t("Gilded Steam", "Złota para"), text: t("The hot springs east of Windhelm are boiling over, and the steam smells of coins.", "Gorące źródła na wschód od Wichrowego Tronu kipią, a para pachnie monetami."),
        talk: "start", nodes: {
          a: { say: t("I bathed there for my joints. Came back and doubled every price in my shop. I don't even know why. My wife hid my ledger.", "Kąpałem się tam na stawy. Wróciłem i podwoiłem wszystkie ceny w sklepie. Nawet nie wiem dlaczego. Żona schowała mi księgę."),
            opts: [
              { text: t("[Alchemy] Bring me a vial of the steam.", "[Alchemia] Przynieś mi fiolkę tej pary."), check: { skill: "Alchemy", dc: 35 }, ok: "know", fail: "b" },
              { text: t("I'll go see the springs.", "Pójdę zobaczyć źródła."), go: "b" },
            ] },
          know: { say: t("Gold-dust in the water, and something under it pulling heat up like a bellows. Someone is mining the springs.", "Złoty pył w wodzie, a coś pod spodem wyciąga ciepło jak miech. Ktoś drąży źródła."),
            opts: [{ text: t("I'll find the vent.", "Znajdę ujście."), adv: true }] },
          b: { say: t("\"Steamfell. Wear a wet cloth over your mouth. Or don't, and come back rich and terrible.\"", "„Parne Turnie. Zawiąż sobie mokrą szmatę na ustach. Albo nie, i wróć bogaty i okropny”."),
            opts: [{ text: t("Wet cloth.", "Mokra szmata."), adv: true }] },
        } },
      { title: t("The Gilded Vent", "Złote ujście"), text: t("Shut the gold-cooking vent at Steamcrag Camp.", "Zamknij złote ujście w Obozie Parujących Skał."), clear: "Steamcrag Camp" },
      { title: t("Clean Water", "Czysta woda"), text: t("Report back in Windhelm.", "Zdaj relację w Wichrowym Tronie."),
        talk: "end", at: "Windhelm", nodes: {
          a: { say: t("Aval's prices drop to normal and he can't remember why he raised them. \"The springs are yours whenever you like. My cousin built a bath-house there. Free.\"", "Ceny Avala wracają do normy, a on nie pamięta, czemu je podniósł. „Źródła są twoje, kiedy chcesz. Mój kuzyn zbudował tam łaźnię. Za darmo”."),
            opts: [{ text: t("A hot bath sounds good.", "Gorąca kąpiel brzmi dobrze."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_spring_stone", name: t("Bath-House Token", "Żeton łaźni"), cat: "keepsake", value: 400, weight: 0.1,
      desc: t("A pumice token from the cousin's bath-house. You're always welcome, and you heal a little faster.", "Pumeksowy żeton z łaźni kuzyna. Zawsze jesteś {g:mile widziany|mile widziana} i trochę szybciej się leczysz."),
      pfx: [["regenhp", 0.1, {}]] }],
    reward: { gold: 150, items: ["tk_sq3_spring_stone"], xp: ["Alchemy", 30] },
  });

  // ---------------------------------------------------------------- #64 Gray Quarter Lanterns
  A("npc-sq3-grayq", "The Gray Quarter at night, Dunmer lanterns going dark one by one, an old Dunmer woman cupping a dying flame");
  NCSIDE.add("sq:eastmarch:gray_quarter_lanterns", {
    batch: B, region: "eastmarch", level: 10, place: "Windhelm", art: "npc-sq3-grayq",
    giver: t("Brunwulf Free-Winter", "Brunwulf Wolnozimy"),
    name: t("Gray Quarter Lanterns", "Latarnie Szarej Dzielnicy"),
    surprise: "someone steals the warmth from the Dunmer lanterns: not a demon, a Windhelm councilman selling 'Nord warmth' to the Hollow for each cold home",
    stages: [
      { title: t("Cold Lanterns", "Zimne latarnie"), text: t("The Gray Quarter's lanterns go out and won't relight.", "Latarnie w Szarej Dzielnicy gasną i nie dają się ponownie zapalić."),
        talk: "start", nodes: {
          a: { say: t("Not blown out. Emptied. The oil's there, the wick's there, but they won't take fire. Every night another house goes cold.", "Nie zdmuchnięte. Wypróżnione. Olej jest, knot jest, a ognia nie chcą przyjąć. Co noc kolejny dom stygnie."),
            opts: [
              { text: t("[Sneak] I'll watch the street tonight.", "[Skradanie] Popilnuję dziś w nocy ulicy."), check: { skill: "Sneak", dc: 35 }, ok: "seen", fail: "b" },
              { text: t("Who benefits from a cold Gray Quarter?", "Komu zależy na zimnej Szarej Dzielnicy?"), go: "b" },
            ] },
          seen: { say: t("A man in a good coat holds a grey jar to each lantern. The flame slides into it. It's Councilman Arvald.", "Mężczyzna w dobrym płaszczu przykłada do każdej latarni szary słój. Płomień wsuwa się do środka. To radny Arvald."),
            opts: [{ text: t("Confront him.", "Rozmów się z nim."), adv: true }] },
          b: { say: t("Brunwulf points at the Palace. \"Some on the council want us gone. Cold, we leave. Find proof.\"", "Brunwulf pokazuje na Pałac. „Niektórzy w radzie chcą, żebyśmy zniknęli. Zmarznięci odejdziemy. Znajdź dowód”."),
            opts: [{ text: t("I'll find the thief.", "Znajdę złodzieja."), adv: true }] },
        } },
      { title: t("The Councilman's Jar", "Słój radnego"), text: t("Confront the warmth thief in Windhelm.", "Rozmów się ze złodziejem ciepła w Wichrowym Tronie."),
        talk: "council", who: { name: t("Councilman Arvald", "Radny Arvald") }, nodes: {
          a: { say: t("\"A grey man pays good silver for every jar. They're refugees! They'll leave! Everyone wins!\"", "„Szary człowiek dobrze płaci srebrem za każdy słój. To uchodźcy! Odejdą! Wszyscy wygrywają!”"),
            opts: [
              { text: t("[Speech] Say that again, in front of the Jarl.", "[Retoryka] Powtórz to przed Jarlem."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "run" },
              { text: t("[Pickpocket] Lift his jars and give the fire back.", "[Kieszonkowstwo] Ukradnij mu słoje i oddaj ogień."), check: { skill: "Pickpocket", dc: 45 }, okFin: "sneak", fail: "run" },
              { text: t("Smash the jar.", "Rozbij słój."), go: "run" },
            ] },
          run: { say: t("He runs to his buyer, a Tallyman waiting at Cragslane Cavern.", "Ucieka do swojego kupca, Rachmistrza czekającego w Grocie na Półce."),
            opts: [{ text: t("Follow.", "Za nim."), adv: true }] },
        } },
      { title: t("The Buyer", "Kupiec"), text: t("Stop the warmth trade at Cragslane Cavern.", "Przerwij handel ciepłem w Grocie na Półce."), clear: "Cragslane Cavern" },
      { title: t("Light", "Światło"), text: t("Relight the Gray Quarter.", "Zapal na nowo Szarą Dzielnicę."),
        talk: "end", at: "Windhelm", nodes: {
          a: { say: t("Every lantern takes fire at once. An old Dunmer woman gives you a recipe for ash-bread that's been in her family since Red Mountain.", "Wszystkie latarnie zajmują się naraz. Stara Dunmerka daje ci przepis na popielny chleb, który jest w jej rodzinie od Czerwonej Góry."),
            opts: [{ text: t("Thank you.", "Dziękuję."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_ash_bread: { name: t("Red Mountain Ash-Bread", "Popielny chleb spod Czerwonej Góry"), slot: "food", value: 150, weight: 0.3, heal: 25,
      desc: t("Bitter, black and warm for hours. Fire bites you a little less after eating it.", "Gorzki, czarny i ciepły przez długie godziny. Po zjedzeniu ogień parzy cię trochę mniej.") } },
    reward: { gold: 120, items: ["nc_sq3_ash_bread"], xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_grayq_friend" }, sneak: { flag: "nc_grayq_friend", xp: ["Pickpocket", 30] }, fight: { flag: "nc_grayq_friend" } },
  });

  // ---------------------------------------------------------------- #66 Snow-Hammer
  A("npc-sq3-smith", "Oengul War-Anvil at a roaring forge in Windhelm, holding up a lump of black star-iron that glitters");
  NCSIDE.add("sq:eastmarch:snow_hammer", {
    batch: B, region: "eastmarch", level: 14, place: "Windhelm", art: "npc-sq3-smith",
    giver: t("Oengul War-Anvil, the smith", "Oengul Wojenne Kowadło, kowal"),
    name: t("Snow-Hammer", "Śnieżny młot"),
    surprise: "the perfect iron he wants comes from a fallen star, and the star isn't dead: the iron hums, and a creature crawled out of the crater after it",
    stages: [
      { title: t("The Perfect Hammer", "Idealny młot"), text: t("Oengul wants to forge a perfect hammer from fallen-star iron.", "Oengul chce wykuć idealny młot z żelaza spadłej gwiazdy."),
        talk: "start", nodes: {
          a: { say: t("Forty years at this anvil and I've never made a perfect thing. There's a star come down by Kynesgrove. Star-iron. Bring me a lump.", "Czterdzieści lat przy tym kowadle i nigdy nie zrobiłem nic doskonałego. Koło Kynesgrove spadła gwiazda. Gwiezdne żelazo. Przynieś mi bryłę."),
            opts: [{ text: t("A star. I'll find it.", "Gwiazda. Znajdę ją."), adv: true }] },
        } },
      { title: t("The Crater", "Krater"), text: t("Reach the crater near Kynesgrove.", "Dotrzyj do krateru koło Kynesgrove."), go: "Kynesgrove" },
      { title: t("Something Crawled Out", "Coś wypełzło"), text: t("Find what dragged the star-iron into Broken Helm Hollow.", "Znajdź, co zaciągnęło gwiezdne żelazo do Jaru Strzaskanego Hełmu."), clear: "Broken Helm Hollow" },
      { title: t("The Forging", "Kucie"), text: t("Bring the star-iron to Oengul.", "Zanieś gwiezdne żelazo Oengulowi."),
        talk: "end", at: "Windhelm", nodes: {
          a: { say: t("Oengul works all night. At dawn the hammer rings like a bell, and he weeps. \"Perfect. I can't keep it. I'd never make anything again. Take it.\"", "Oengul pracuje całą noc. O świcie młot dzwoni jak dzwon, a on płacze. „Doskonały. Nie mogę go zatrzymać. Już nigdy bym niczego nie zrobił. Weź go”."),
            opts: [
              { text: t("Take the hammer.", "Weź młot."), fin: "hammer" },
              { text: t("[Smithing] Ask him to teach you how.", "[Kowalstwo] Poproś, żeby nauczył cię, jak to zrobił."), check: { skill: "Smithing", dc: 50 }, okFin: "taught", failFin: "hammer" },
            ] },
        } },
    ],
    items: { nc_sq3_snow_hammer: { name: t("Snow-Hammer", "Śnieżny młot"), slot: "weapon", hands: 2, skill: "Two-Handed", damage: 24, weight: 20, value: 2200,
      desc: t("Forged from a fallen star by a man who'd never made a perfect thing. It rings like a bell when it lands.", "Wykuty z gwiazdy przez człowieka, który nigdy nie stworzył nic doskonałego. Dzwoni jak dzwon, gdy uderza.") } },
    reward: { gold: 100, items: ["nc_sq3_snow_hammer"], xp: ["Smithing", 40] },
    ways: { taught: { flag: "nc_star_iron_recipe", xp: ["Smithing", 60] } },
  });
  ADOPT("nc_sq3_snow_hammer", { p: [["stag", 0.08, {}]] });

  // ---------------------------------------------------------------- #68 The Stormcloak's Widow
  A("npc-sq3-widow", "Lortheim's widow Helga, a grey-haired Nord woman holding a blue sash, at a grave with no name on it");
  NCSIDE.add("sq:eastmarch:stormcloak_widow", {
    batch: B, region: "eastmarch", level: 9, place: "Windhelm", art: "npc-sq3-widow",
    giver: t("Helga Snow-Born, a widow", "Helga Zrodzona w Śniegu, wdowa"),
    name: t("The Stormcloak's Widow", "Wdowa po Gromowładnym"),
    surprise: "her husband died for a cause nobody remembers anymore, because the Hollow ate the cause itself: even he would have forgotten why",
    stages: [
      { title: t("Why Did He Die?", "Za co zginął?"), text: t("A widow in Windhelm can't remember what her husband died for, and nobody else can either.", "Wdowa w Wichrowym Tronie nie pamięta, za co zginął jej mąż, i nikt inny też nie pamięta."),
        talk: "start", nodes: {
          a: { say: t("He wore blue. He died at Fort Amol. Everyone said it was for something. Now nobody can tell me what. Not even the men who were there.", "Nosił niebieskie barwy. Zginął w Forcie Amol. Wszyscy mówili, że za coś. Teraz nikt nie potrafi mi powiedzieć za co. Nawet ci, którzy tam byli."),
            opts: [{ text: t("I'll go to Fort Amol.", "Pójdę do Fortu Amol."), adv: true }] },
        } },
      { title: t("The Last Stand at Fort Amol", "Ostatnia obrona Fortu Amol"), text: t("Search Fort Amol for what was forgotten.", "Przeszukaj Fort Amol w poszukiwaniu tego, co zapomniano."), clear: "Fort Amol" },
      { title: t("What He Wrote", "Co napisał"), text: t("Bring Helga what you found.", "Zanieś Helgdze to, co znalazłeś."),
        talk: "end", at: "Windhelm", nodes: {
          a: { say: t("A letter in his pack, half-erased by grey: \"Helga. If they ask why, tell them it wasn't for kings. It was so the boys could go home.\"", "List w jego plecaku, w połowie wymazany szarością: „Helgo. Jeśli zapytają za co, powiedz im, że nie za królów. Za to, żeby chłopcy mogli wrócić do domu”."),
            opts: [
              { text: t("Give her the letter.", "Daj jej list."), fin: "talk" },
              { text: t("[Speech] Read it at the veterans' table, so they remember too.", "[Retoryka] Przeczytaj go przy stole weteranów, żeby oni też pamiętali."), check: { skill: "Speech", dc: 35 }, okFin: "remember", failFin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_widow_axe: { name: t("Lortheim's Axe", "Topór Lortheima"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 13, weight: 11, value: 900,
      desc: t("\"So the boys could go home.\" It hits harder when someone beside you is hurt.", "„Żeby chłopcy mogli wrócić do domu”. Uderza mocniej, gdy ktoś obok ciebie jest ranny.") } },
    reward: { gold: 80, items: ["nc_sq3_widow_axe"], xp: ["Speech", 30] },
    ways: { remember: { flag: "nc_veterans_remember" } },
  });
  ADOPT("nc_sq3_widow_axe", { p: [["out", 0.06, {}], ["allies", 0.05, {}]] });

  // ---------------------------------------------------------------- #69 Mzinchaleft Choir
  A("npc-sq3-pipes", "Dwemer pipes in a ruin glowing and playing by themselves, a Khajiit treasure-hunter listening with ears flat");
  NCSIDE.add("sq:eastmarch:mzinchaleft_choir", {
    batch: B, region: "eastmarch", level: 16, place: "Windhelm", art: "npc-sq3-pipes",
    giver: t("Ri'saad's runner, Kharjo", "Kharjo, goniec Ri'saada"),
    name: t("Mzinchaleft Choir", "Chór Mzinchaleft"),
    surprise: "the Dwemer pipes play a hymn that predates the Dwemer: they recorded a song from the stone, and someone scraped the singer's name off every pipe",
    stages: [
      { title: t("Music in the Ruin", "Muzyka w ruinach"), text: t("Music comes out of Mzinchaleft at night. The caravan's camels won't sleep.", "W nocy z Mzinchaleft dobiega muzyka. Wielbłądy karawany nie mogą zasnąć."),
        talk: "start", nodes: {
          a: { say: t("Pipes, playing. Khajiit knows music, and this music is sad and old and asks for a name. Khajiit does not know the name.", "Piszczałki grają. Khajiit zna się na muzyce, a ta muzyka jest smutna i stara, i prosi o imię. Khajiit nie zna tego imienia."),
            opts: [{ text: t("I'll go in.", "Wejdę."), adv: true }] },
        } },
      { title: t("The Pipe Hall", "Sala piszczałek"), text: t("Reach the pipe hall in Mzinchaleft.", "Dotrzyj do sali piszczałek w Mzinchaleft."), clear: "Mzinchaleft" },
      { title: t("The Song", "Pieśń"), text: t("Listen to the pipes.", "Posłuchaj piszczałek."),
        talk: "end", at: "Mzinchaleft", who: { name: t("The pipes", "Piszczałki") }, nodes: {
          a: { say: t("The Dwemer didn't write this song. They recorded it, from the stone itself, older than them. Every pipe once had a name engraved on it. Scraped off, every one.", "Dwemerowie nie napisali tej pieśni. Nagrali ją z samego kamienia, starszego od nich. Na każdej piszczałce było kiedyś wygrawerowane imię. Zeskrobane, co do jednej."),
            opts: [
              { text: t("[Enchanting] Tune the pipes so the song finishes.", "[Zaklinanie] Nastrój piszczałki, żeby pieśń się dokończyła."), check: { skill: "Enchanting", dc: 50 }, okFin: "tune", fail: "b" },
              { text: t("Take a pipe. Someone should study this.", "Weź jedną piszczałkę. Ktoś powinien to zbadać."), fin: "talk" },
            ] },
          b: { say: t("The pipes stop, then start again from the beginning, patient. They'll wait.", "Piszczałki milkną, a potem cierpliwie zaczynają od początku. Poczekają."),
            opts: [{ text: t("Take a pipe. Someone should study this.", "Weź jedną piszczałkę. Ktoś powinien to zbadać."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_dwemer_pipe: { name: t("Scraped Dwemer Pipe", "Zeskrobana dwemerska piszczałka"), slot: "misc", value: 900, weight: 2,
      desc: t("It plays one bar of a song older than the Dwemer when you blow it. Someone scraped the name off with great care.", "Gdy w nią dmuchniesz, gra jeden takt pieśni starszej od Dwemerów. Ktoś bardzo starannie zeskrobał z niej imię.") } },
    reward: { gold: 150, items: ["nc_sq3_dwemer_pipe"], xp: ["Enchanting", 40] },
    ways: { tune: { flag: "nc_pipes_tuned", xp: ["Enchanting", 40] } },
  });
  ADOPT("nc_sq3_dwemer_pipe", { p: [["dwlore", 0.15, {}]] });

  // ---------------------------------------------------------------- #74 Riften's Two Jarls
  A("npc-sq3-twojarls", "Two identical Jarls of Riften on two thrones side by side, glaring at each other, the court whispering");
  NCSIDE.add("sq:rift:two_jarls", {
    batch: B, region: "rift", level: 15, place: "Riften", art: "npc-sq3-twojarls",
    giver: t("Anuriel, the steward", "Anuriel, zarządczyni"),
    name: t("Riften's Two Jarls", "Dwóch jarlów Słonawy"),
    surprise: "one of the two identical jarls is a Smiler, but both are equally horrible, and the Smiler is actually better at the job",
    stages: [
      { title: t("Two Thrones", "Dwa trony"), text: t("Riften woke up with two identical jarls. One must be a Smiler.", "Słonawa obudziła się z dwoma identycznymi jarlami. Jeden musi być Uśmiechaczem."),
        talk: "start", nodes: {
          a: { say: t("Two of them. Same face, same voice, same terrible taste in mead. They each want the other hanged. Pick, please. Quickly.", "Dwóch. Ta sama twarz, ten sam głos, ten sam okropny gust do miodu. Każdy chce powiesić drugiego. Wybierz, proszę. Szybko."),
            opts: [{ text: t("Let me watch them both.", "Pozwól mi przyjrzeć się obu."), adv: true }] },
        } },
      { title: t("The Court", "Dwór"), text: t("Find out which jarl is real.", "Ustal, który jarl jest prawdziwy."),
        talk: "court", who: { name: t("The two jarls", "Dwóch jarlów") }, nodes: {
          a: { say: t("Jarl One pardons a thief for a bribe. Jarl Two pardons a thief because \"the city needs more thieves.\" Both laugh. Both are awful.", "Jarl Pierwszy ułaskawia złodzieja za łapówkę. Jarl Drugi ułaskawia złodzieja, bo „miastu trzeba więcej złodziei”. Obaj się śmieją. Obaj są okropni."),
            opts: [
              { text: t("[Illusion] Look at their shadows.", "[Iluzja] Spójrz na ich cienie."), check: { skill: "Illusion", dc: 45 }, ok: "found", fail: "b" },
              { text: t("[Speech] Ask them both their mother's name.", "[Retoryka] Zapytaj obu o imię matki."), check: { skill: "Speech", dc: 40 }, ok: "found", fail: "b" },
              { text: t("Ask the court who they'd rather keep.", "Zapytaj dwór, którego woleliby zatrzymać."), go: "b" },
            ] },
          b: { say: t("The court whispers: Jarl Two pays the guards on time and fixed the canal. Nobody's sure that's the real one.", "Dwór szepcze: Jarl Drugi płaci straży na czas i naprawił kanał. Nikt nie ma pewności, że to ten prawdziwy."),
            opts: [{ text: t("Look closer.", "Przyjrzyj się bliżej."), go: "found" }] },
          found: { say: t("Jarl Two's shadow smiles a beat late. The Smiler. And the better ruler. The real jarl sees it in your face and turns pale.", "Cień Jarla Drugiego uśmiecha się z opóźnieniem. Uśmiechacz. I lepszy władca. Prawdziwy jarl widzi to na twojej twarzy i blednie."),
            opts: [
              { text: t("Expose the Smiler. The real jarl stays.", "Zdemaskuj Uśmiechacza. Zostaje prawdziwy jarl."), fin: "real" },
              { text: t("[Speech] Make the Smiler swear to keep doing the job. Honestly.", "[Retoryka] Każ Uśmiechaczowi przysiąc, że dalej będzie rządził. Uczciwie."), check: { skill: "Speech", dc: 55 }, okFin: "smiler", fail: "fight" },
              { text: t("Arrest them both.", "Aresztuj obu."), go: "fight" },
            ] },
          fight: { say: t("Both jarls bolt for the Ratway, still arguing.", "Obaj jarlowie uciekają do Rynsztokowych Przejść, wciąż się kłócąc."),
            opts: [{ text: t("Chase them.", "Goń ich."), adv: true }] },
        } },
      { title: t("The Ratway Chase", "Pościg w Rynsztokowych Przejściach"), text: t("Catch the jarls in the Ratway's old hideout at Broken Helm Hollow.", "Złap jarlów w starej kryjówce w Jarze Strzaskanego Hełmu."), clear: "Broken Helm Hollow" },
      { title: t("One Throne", "Jeden tron"), text: t("Return to Riften.", "Wróć do Słonawy."),
        talk: "end", at: "Riften", nodes: {
          a: { say: t("Dragged back, the Smiler confesses and vanishes. The real jarl sulks on one throne. Anuriel slips you a key. \"Honeyside's been empty. Call it thanks.\"", "Przyprowadzony z powrotem Uśmiechacz przyznaje się i znika. Prawdziwy jarl dąsa się na jednym tronie. Anuriel wsuwa ci klucz. „Miodowy Brzeg stoi pusty. Uznaj to za podziękowanie”."),
            opts: [{ text: t("Take the key.", "Weź klucz."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_riften_key: { name: t("Key to Honeyside", "Klucz do Miodowego Brzegu"), slot: "misc", value: 0, weight: 0.1,
      desc: t("A thank-you from a steward who's had a very long week.", "Podziękowanie od zarządczyni, która miała bardzo długi tydzień.") } },
    reward: { gold: 200, items: ["nc_sq3_riften_key"], xp: ["Speech", 40] },
    ways: { smiler: { flag: "nc_riften_smiler_jarl" }, real: { flag: "nc_riften_real_jarl" } },
  });

  // ---------------------------------------------------------------- #77 The Ash Archive
  A("npc-sq3-archive", "A secret vault of shelves full of ash-grey boxes under Riften, each labelled in a careful hand, one empty shelf with a single gold label");
  NCSIDE.add("sq:rift:ash_archive", {
    batch: B, region: "rift", level: 18, place: "Riften", art: "npc-sq3-archive",
    giver: t("Vex, of the Thieves Guild", "Vex z Gildii Złodziei"),
    name: t("The Ash Archive", "Popielne Archiwum"),
    surprise: "the Vigil's secret archive holds every thing they ever erased, labelled; one shelf is empty except for a single label with a name nobody can read",
    stages: [
      { title: t("A Vault Worth Robbing", "Skarbiec wart obrabowania"), text: t("Vex has found a vault under Riften the Guild can't open.", "Vex znalazła pod Słonawą skarbiec, którego Gildia nie potrafi otworzyć."),
        talk: "start", nodes: {
          a: { say: t("Under the old Temple of Mara. Ash-grey door, no lock, no hinge. Whatever's in there, someone wanted it forgotten very badly. I want it.", "Pod starą Świątynią Mary. Popielate drzwi, bez zamka, bez zawiasów. Cokolwiek tam jest, ktoś bardzo chciał, żeby o tym zapomniano. A ja to chcę."),
            opts: [
              { text: t("[Lockpicking] No lock just means a different lock.", "[Otwieranie zamków] Brak zamka to po prostu inny zamek."), check: { skill: "Lockpicking", dc: 50 }, ok: "open", fail: "b" },
              { text: t("Show me.", "Pokaż."), go: "b" },
            ] },
          b: { say: t("The door opens for someone who's forgotten something. Vex shrugs. \"So, everyone except me.\"", "Drzwi otwierają się przed kimś, kto o czymś zapomniał. Vex wzrusza ramionami. „Czyli przed wszystkimi oprócz mnie”."),
            opts: [{ text: t("Then I'll go in.", "To ja wejdę."), go: "open" }] },
          open: { say: t("The door sighs open. Inside, cold air and the smell of old smoke.", "Drzwi otwierają się z westchnieniem. W środku zimne powietrze i zapach starego dymu."),
            opts: [{ text: t("Go in.", "Wejdź."), adv: true }] },
        } },
      { title: t("The Archive's Guards", "Strażnicy archiwum"), text: t("Get past the Vigil's archive-keepers in Fallowstone Cave's lower vault.", "Przejdź obok strażników archiwum Czuwania w dolnym skarbcu Jaskini Polnego Kamienia."), clear: "Fallowstone Cave" },
      { title: t("The Shelves", "Półki"), text: t("Search the archive.", "Przeszukaj archiwum."),
        talk: "end", at: "Riften", who: { name: t("The archive", "Archiwum") }, nodes: {
          a: { say: t("Every box is a thing erased: a village's name, a song, a dead king. One shelf is empty but for one golden label. You can't read it. Your eyes slide off.", "Każde pudełko to coś wymazanego: nazwa wioski, pieśń, martwy król. Jedna półka jest pusta, poza jedną złotą etykietą. Nie umiesz jej przeczytać. Wzrok się po niej ześlizguje."),
            opts: [
              { text: t("Take the golden label.", "Weź złotą etykietę."), fin: "label" },
              { text: t("Let Vex take whatever she wants. Keep the key.", "Niech Vex weźmie, co chce. Ty zatrzymaj klucz."), fin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_archive_key: { name: t("Ash Archive Key", "Klucz do Popielnego Archiwum"), slot: "misc", value: 300, weight: 0.1,
      desc: t("Opens a door that only opens for the forgetful. You keep it, just in case.", "Otwiera drzwi, które otwierają się tylko przed zapominalskimi. Trzymasz go, na wszelki wypadek.") },
      nc_sq3_gold_label: { name: t("A Golden Label", "Złota etykieta"), slot: "misc", value: 50, weight: 0, desc: t("A name you can't read, from an empty shelf. It's warm.", "Imię, którego nie umiesz przeczytać, z pustej półki. Jest ciepła.") } },
    reward: { gold: 250, items: ["nc_sq3_archive_key"], xp: ["Lockpicking", 40] },
    ways: { label: { items: ["nc_sq3_gold_label"], flag: "nc_archive_label" }, talk: { flag: "ncrep:thieves", gold: 150 } },
  });

  // ---------------------------------------------------------------- #80 Mercer's Mirror
  A("npc-sq3-mirror", "A tall silver mirror in a Thieves Guild cellar showing a thief's grim future, a crack running across one corner");
  NCSIDE.add("sq:rift:mercers_mirror", {
    batch: B, region: "rift", level: 14, place: "Riften", art: "npc-sq3-mirror",
    giver: t("Delvin Mallory, of the Guild", "Delvin Mallory z Gildii"),
    name: t("Mercer's Mirror", "Lustro Mercera"),
    surprise: "an old Guildmaster's mirror shows each thief their future, and every future is bleak; it lies, it's fed by the Hollow on despair, and the Guild is quitting one by one",
    stages: [
      { title: t("Bad Fortunes", "Złe wróżby"), text: t("Thieves are quitting the Guild after looking in an old mirror.", "Złodzieje odchodzą z Gildii po spojrzeniu w stare lustro."),
        talk: "start", nodes: {
          a: { say: t("Mercer's old mirror. Look in, see your future. Every lad who looks sees himself hanged or starving. Half of 'em have gone straight. STRAIGHT. It's a disaster.", "Stare lustro Mercera. Patrzysz i widzisz przyszłość. Każdy chłopak, który spojrzy, widzi siebie na szubienicy albo głodnego. Połowa poszła w uczciwość. W UCZCIWOŚĆ. Katastrofa."),
            opts: [{ text: t("Let me look in it.", "Pozwól mi w nie spojrzeć."), adv: true }] },
        } },
      { title: t("The Mirror", "Lustro"), text: t("Look in Mercer's mirror in Riften.", "Spójrz w lustro Mercera w Słonawie."),
        talk: "mirror", who: { name: t("The mirror", "Lustro") }, nodes: {
          a: { say: t("You see yourself alone and forgotten in the snow, your name gone from every mouth. It feels true. It feels like a hand on your throat.", "Widzisz siebie samotnego i zapomnianego w śniegu, twoje imię zniknęło z każdych ust. To wydaje się prawdą. Czujesz to jak dłoń na gardle."),
            opts: [
              { text: t("[Illusion] That's not a future. That's a spell.", "[Iluzja] To nie przyszłość. To zaklęcie."), check: { skill: "Illusion", dc: 45 }, ok: "lie", fail: "b" },
              { text: t("[Speech] You're a liar.", "[Retoryka] Kłamiesz."), check: { skill: "Speech", dc: 45 }, ok: "lie", fail: "b" },
              { text: t("Smash it.", "Rozbij je."), fin: "fight" },
            ] },
          b: { say: t("The mirror shows it again, slower. You feel very tired.", "Lustro pokazuje to jeszcze raz, wolniej. Czujesz się {g:bardzo zmęczony|bardzo zmęczona}."),
            opts: [{ text: t("Smash it.", "Rozbij je."), fin: "fight" }, { text: t("Look away and think of a friend.", "Odwróć wzrok i pomyśl o przyjacielu."), go: "lie" }] },
          lie: { say: t("A crack runs across the glass. Behind it, a grey mouth that drinks despair. The image breaks. It was lying to every one of them.", "Przez szkło biegnie pęknięcie. Za nim szare usta, które piją rozpacz. Obraz się rozpada. Okłamywało każdego z nich."),
            opts: [{ text: t("Tell the Guild it lied.", "Powiedz Gildii, że kłamało."), fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_mirror_shard", name: t("Shard of Mercer's Mirror", "Odłamek lustra Mercera"), cat: "trophy", value: 700, weight: 0.1,
      desc: t("It can't lie anymore. In the right light it shows enemies the worst future, and they flinch.", "Już nie potrafi kłamać. W odpowiednim świetle pokazuje wrogom najgorszą przyszłość, a oni się wzdrygają."),
      pfx: [["fear", 0.05, {}]], on: [{ ev: "turn", ch: 0.1, do: { stagger: 1 }, say: t("the shard flashes a grim future", "odłamek błyska ponurą przyszłością") }] }],
    reward: { gold: 150, items: ["tk_sq3_mirror_shard"], xp: ["Illusion", 30] },
    ways: { talk: { flag: "ncrep:thieves" }, fight: { gold: 50 } },
  });
})();
