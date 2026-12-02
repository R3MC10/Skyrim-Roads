/* nc_side_b3_west.js: side quests in the Reach, Haafingar and Hjaalmarch, batch 3.
   Themes: the Reach = hunger, old grudges, stone; Haafingar = politics, masks, ambition; Hjaalmarch = bargains, lights in the marsh.
   [OURS, new campaign, HIDDEN] Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #21, #26, #27, #29, #32, #34, #39, #40. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_b3_west.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const ADOPT = (id, fx) => { try { if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) NCGEARDATA.ADOPT[id] = ["side quest (batch 3, western holds)", fx || null]; } catch (e) { /* registry optional */ } };
  const B = 3;

  // ---------------------------------------------------------------- #21 The Stone That Weeps
  A("npc-sq3-weepstone", "A boulder on a Reach hillside with a dark wet streak down its face, a shepherd boy pointing at it");
  NCSIDE.add("sq:reach:stone_that_weeps", {
    batch: B, region: "reach", level: 7, place: "Karthwasten", art: "npc-sq3-weepstone",
    giver: t("Ainethach's grandson, a shepherd", "Wnuk Ainethacha, pasterz"),
    name: t("The Stone That Weeps", "Płaczący kamień"),
    surprise: "the weeping rock is a giant's tear, turned to stone, with a memory trapped inside: the giant who wept it is still alive and wants it back",
    stages: [
      { title: t("Salt on the Rock", "Sól na skale"), text: t("A boulder above Karthwasten weeps salt water.", "Głaz nad Karthwasten płacze słoną wodą."),
        talk: "start", nodes: {
          a: { say: t("The goats won't go near it. It cries at dusk. Grandad says it's bad luck. I say it's sad.", "Kozy nie podchodzą. Płacze o zmierzchu. Dziadek mówi, że to pech. Ja mówię, że jest smutny."),
            opts: [
              { text: t("[Alteration] Touch it and listen.", "[Przemiana] Dotknij i posłuchaj."), check: { skill: "Alteration", dc: 30 }, ok: "vision", fail: "b" },
              { text: t("Show me.", "Pokaż."), go: "b" },
            ] },
          b: { say: t("Up close it's a tear the size of a cart, frozen to stone. Something moves inside, like a picture under ice.", "Z bliska to łza wielkości wozu, zamieniona w kamień. Coś się w środku rusza, jak obraz pod lodem."),
            opts: [{ text: t("Look closer.", "Przyjrzyj się bliżej."), go: "vision" }] },
          vision: { say: t("A giant child holds a dying mammoth calf. A grown giant watches, crying. One tear falls and turns to stone. It's a memory.", "Mały olbrzym trzyma umierające mamucie cielę. Dorosły olbrzym patrzy i płacze. Jedna łza spada i zmienia się w kamień. To wspomnienie."),
            opts: [{ text: t("Somebody lost this.", "Ktoś to zgubił."), adv: true }] },
        } },
      { title: t("Whose Tear", "Czyja łza"), text: t("Find the giant who wept it, near Bleakwind Basin.", "Znajdź olbrzyma, który ją wypłakał, przy Kotlinie Ponurego Wiatru."), go: "Bleakwind Basin" },
      { title: t("The Giant's Grief", "Żal olbrzyma"), text: t("Talk to the old giant.", "Porozmawiaj ze starym olbrzymem."),
        talk: "end", at: "Bleakwind Basin", who: { name: t("Old Hrund", "Stary Hrund") }, nodes: {
          a: { say: t("A giant too old to stand rests by a fire. He gestures: the calf, his son, the tear. He forgot it. He wants to remember, even the sad part.", "Olbrzym zbyt stary, by wstać, odpoczywa przy ognisku. Pokazuje gestami: cielę, syn, łza. Zapomniał. Chce pamiętać, nawet to smutne."),
            opts: [
              { text: t("Roll the stone to him.", "Przytocz mu kamień."), fin: "fight" },
              { text: t("[Speech] Tell him what you saw in it.", "[Retoryka] Opowiedz mu, co w nim widziałeś."), check: { skill: "Speech", dc: 30 }, okFin: "talk", failFin: "fight" },
            ] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_giants_tear", name: t("A Chip of Giant's Tear", "Odprysk olbrzymiej łzy"), cat: "keepsake", value: 500, weight: 0.4,
      desc: t("Hrund gave you a chip of his own grief. Giants let you pass, and you stand a little firmer.", "Hrund dał ci odprysk własnego żalu. Olbrzymy cię przepuszczają, a ty stoisz trochę pewniej."),
      pfx: [["in", -0.06, { tag: ["giant"] }], ["block", 0.04, {}]] }],
    reward: { gold: 40, items: ["tk_sq3_giants_tear"], xp: ["Speech", 25] },
    ways: { talk: { flag: "nc_giant_favour" }, fight: { flag: "nc_giant_favour" } },
  });

  // ---------------------------------------------------------------- #26 The Last Feast
  A("npc-sq3-glutton", "Thane Ondolemar the Generous, an enormous smiling host at a candle-lit table that never empties, guests too thin to stand");
  NCSIDE.add("sq:reach:last_feast", {
    batch: B, region: "reach", level: 15, place: "Markarth", art: "npc-sq3-glutton",
    giver: t("Rhiada, a worried maid", "Rhiada, zatroskana pokojówka"),
    name: t("The Last Feast", "Ostatnia uczta"),
    surprise: "the host's feast never ends because the food is the guests: every plate filled empties a guest, and the host is Ourgrim's Glutton",
    stages: [
      { title: t("A Feast Without End", "Uczta bez końca"), text: t("A noble's feast in Markarth has lasted nine days.", "Uczta szlachcica w Markarcie trwa już dziewięć dni."),
        talk: "start", nodes: {
          a: { say: t("Nine days. The plates never empty. But the guests get thinner every hour. My mistress can't stand up anymore. Please.", "Dziewięć dni. Talerze nigdy się nie opróżniają. Ale goście z godziny na godzinę chudną. Moja pani już nie może wstać. Proszę."),
            opts: [{ text: t("Get me an invitation.", "Załatw mi zaproszenie."), adv: true }] },
        } },
      { title: t("Seated", "Przy stole"), text: t("Join the feast in Markarth.", "Dołącz do uczty w Markarcie."),
        talk: "feast", who: { name: t("The Host", "Gospodarz") }, nodes: {
          a: { say: t("\"Eat! Eat!\" The host is enormous and kind. Your plate fills with roast. Your fingers tingle as you lift the fork.", "\"Jedz! Jedz!\" Gospodarz jest ogromny i życzliwy. Talerz napełnia się pieczenią. Palce cię mrowią, gdy unosisz widelec."),
            opts: [
              { text: t("[Alchemy] Smell the sauce first.", "[Alchemia] Najpierw powąchaj sos."), check: { skill: "Alchemy", dc: 45 }, ok: "know", fail: "eat" },
              { text: t("Eat. Politely.", "Zjedz. Grzecznie."), go: "eat" },
              { text: t("[Sneak] Slip the food under the table and watch.", "[Skradanie] Wsuń jedzenie pod stół i patrz."), check: { skill: "Sneak", dc: 40 }, ok: "know", fail: "eat" },
            ] },
          eat: { say: t("A bite, and you remember less of your mother's face. The host's belly grows a little. Oh.", "Jeden kęs i mniej pamiętasz twarz własnej matki. Brzuch gospodarza trochę rośnie. Aha."),
            opts: [{ text: t("Stop eating. Stand up.", "Przestań jeść. Wstań."), go: "know" }] },
          know: { say: t("Every plate is filled from a guest. He's eating them through their dinner. He sees that you know, and his smile opens to the ears.", "Każdy talerz napełnia się z jakiegoś gościa. Zjada ich przez ich własną kolację. Widzi, że wiesz, a uśmiech rozchodzi mu się do uszu."),
            opts: [
              { text: t("[Speech] Everyone! Stop eating! Look at him!", "[Retoryka] Wszyscy! Przestańcie jeść! Spójrzcie na niego!"), check: { skill: "Speech", dc: 50 }, ok: "flee", fail: "flee" },
              { text: t("Flip the table.", "Wywróć stół."), go: "flee" },
            ] },
          flee: { say: t("The guests drop their forks. Starved of them, the host shrinks and flees into the Dwemer halls below, dragging the tablecloth.", "Goście upuszczają widelce. Bez nich gospodarz kurczy się i ucieka do dwemerskich sal pod miastem, ciągnąc obrus."),
            opts: [{ text: t("After him.", "Za nim."), adv: true }] },
        } },
      { title: t("The Larder", "Spiżarnia"), text: t("Hunt the Glutton in Kilkreath Ruins.", "Dopadnij Żarłoka w Ruinach Kilkreath."), clear: "Kilkreath Ruins",
        boss: { name: t("The Glutton Host", "Gospodarz-Żarłok"), hollow: "glutton", hp: 1.25, dmg: 0.92 } },
      { title: t("Breakfast", "Śniadanie"), text: t("Return to Markarth.", "Wróć do Markartu."),
        talk: "end", at: "Markarth", nodes: {
          a: { say: t("The guests eat plain porridge, slowly, remembering things. Rhiada brings you the host's recipe book, still warm.", "Goście jedzą zwykłą owsiankę, powoli, przypominając sobie różne rzeczy. Rhiada przynosi ci książkę kucharską gospodarza, jeszcze ciepłą."),
            opts: [{ text: t("Burn the rest. Keep the bread.", "Resztę spal. Chleb zostaw."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_ever_bread: { name: t("Ever-Bread", "Wieczny chleb"), slot: "food", value: 300, weight: 0.5, heal: 30,
      desc: t("The one honest recipe in the Glutton's book. It fills you, and asks for nothing back.", "Jedyny uczciwy przepis w księdze Żarłoka. Syci i niczego w zamian nie chce.") } },
    reward: { gold: 200, items: ["nc_sq3_ever_bread"], xp: ["Alchemy", 40] },
  });

  // ---------------------------------------------------------------- #27 The Hollow Embassy
  A("npc-sq3-envoy", "The Hollow envoy, a tall figure in a grey court coat whose face is politely blurred, sitting very straight in a Solitude parlour");
  NCSIDE.add("sq:haafingar:hollow_embassy", {
    batch: B, region: "haafingar", level: 16, place: "Solitude", art: "npc-sq3-envoy",
    giver: t("Falk Firebeard, the steward", "Falk Ognista Broda, zarządca"),
    name: t("The Hollow Embassy", "Ambasada Pustki"),
    surprise: "the Hollow ambassador is honest, and terrified: he defected from his Prince and wants asylum, not conquest",
    stages: [
      { title: t("An Envoy", "Poseł"), text: t("Solitude has let a Hollow \"envoy\" into a house by the Blue Palace. Falk wants someone to watch him.", "Samotnia wpuściła \"posła\" Pustki do domu przy Błękitnym Pałacu. Falk chce, by ktoś go pilnował."),
        talk: "start", nodes: {
          a: { say: t("Elisif thinks we can talk to them. I think we're feeding them our secrets. Sit with him. Learn what he really wants.", "Elisif myśli, że da się z nimi rozmawiać. Ja myślę, że karmimy je naszymi sekretami. Posiedź z nim. Dowiedz się, czego naprawdę chce."),
            opts: [{ text: t("I'll pay him a visit.", "Złożę mu wizytę."), adv: true }] },
        } },
      { title: t("Tea With the Hollow", "Herbata z Pustką"), text: t("Talk to the envoy in Solitude.", "Porozmawiaj z posłem w Samotni."),
        talk: "envoy", who: { name: t("The Envoy", "Poseł") }, nodes: {
          a: { say: t("His face is polite and blurry. \"I was a clerk in the Hollow. I counted forgotten things. One day I counted myself. I ran.\"", "Twarz ma uprzejmą i rozmytą. \"Byłem w Pustce pisarzem. Liczyłem zapomniane rzeczy. Pewnego dnia policzyłem siebie. Uciekłem\"."),
            opts: [
              { text: t("[Speech] Prove it.", "[Retoryka] Udowodnij."), check: { skill: "Speech", dc: 45 }, ok: "proof", fail: "b" },
              { text: t("[Illusion] See through his face.", "[Iluzja] Przejrzyj jego twarz."), check: { skill: "Illusion", dc: 45 }, ok: "proof", fail: "b" },
              { text: t("What do you want from Solitude?", "Czego chcesz od Samotni?"), go: "b" },
            ] },
          b: { say: t("\"A door that stays shut. A name of my own. They're coming for me tonight.\" His teacup rattles.", "\"Drzwi, które zostaną zamknięte. Własnego imienia. Dziś w nocy po mnie przyjdą\". Filiżanka mu brzęczy."),
            opts: [{ text: t("Who's coming?", "Kto przyjdzie?"), go: "proof" }] },
          proof: { say: t("He gives you a list: three Smilers in the Blue Palace's staff. \"My Prince's eyes. I won't be one of them.\"", "Daje ci listę: trzech Uśmiechaczy wśród służby Błękitnego Pałacu. \"Oczy mojego Księcia. Nie będę jednym z nich\"."),
            opts: [
              { text: t("I'll protect you tonight.", "Dziś w nocy cię obronię."), adv: true },
              { text: t("Hand him and his list to Falk.", "Przekaż go razem z listą Falkowi."), fin: "expose" },
            ] },
        } },
      { title: t("The Night Visit", "Nocna wizyta"), text: t("Hold the envoy's house against the Smilers sent for him. They lair under the Solitude docks, in Brinewater Grotto.", "Obroń dom posła przed Uśmiechaczami, którzy po niego przyszli. Ich kryjówka jest pod dokami Samotni, w Grocie Słonej Wody."), clear: "Brinewater Grotto" },
      { title: t("A Name of His Own", "Własne imię"), text: t("Return to the envoy.", "Wróć do posła."),
        talk: "end", at: "Solitude", nodes: {
          a: { say: t("His face is a little less blurry tonight. \"Call me Halvard. I picked it from a gravestone. He won't mind.\"", "Dziś wieczorem twarz ma trochę mniej rozmytą. \"Mów mi Halvard. Wybrałem to imię z nagrobka. Nie będzie miał nic przeciwko\"."),
            opts: [{ text: t("Welcome to the north, Halvard.", "Witaj na północy, Halvardzie."), fin: "protect" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_envoy_cup", name: t("Halvard's Teacup", "Filiżanka Halvarda"), cat: "keepsake", value: 600, weight: 0.3,
      desc: t("It rattles when a Smiler is near. The Hollow's words bounce off you a little.", "Brzęczy, gdy w pobliżu jest Uśmiechacz. Słowa Pustki trochę się od ciebie odbijają."),
      pfx: [["in", -0.06, { tag: ["hollow"] }], ["enctalk", 0.05, {}]] }],
    reward: { gold: 150, xp: ["Speech", 40] },
    ways: { protect: { items: ["tk_sq3_envoy_cup"], flag: "nc_hollow_contact" }, expose: { gold: 300, flag: "ncrep:accord" } },
  });

  // ---------------------------------------------------------------- #29 The Pirate Moot
  A("npc-sq3-pirate", "Captain Ingrun Saltjaw, a weathered pirate with a scrimshaw map of icy coasts, standing at the Solitude docks");
  NCSIDE.add("sq:haafingar:pirate_moot", {
    batch: B, region: "haafingar", level: 13, place: "Solitude", art: "npc-sq3-pirate",
    giver: t("Captain Ingrun Saltjaw", "Kapitan Ingrun Słona Szczęka"),
    name: t("The Pirate Moot", "Piracki Wiec"),
    surprise: "the pirates demanding a seat at the Moot are the only people in Skyrim who've sailed to the Far-North and come back, and they're not lying",
    stages: [
      { title: t("A Seat at the Table", "Miejsce przy stole"), text: t("Pirates want a seat at the Moot. Solitude laughs at them.", "Piraci chcą miejsca na Wiecu. Samotnia się z nich śmieje."),
        talk: "start", nodes: {
          a: { say: t("We've seen what's past the ice. White water that stands still. A wave you could walk up. Give us a voice, we give the Moot a map.", "Widzieliśmy, co jest za lodem. Białą wodę, która stoi w miejscu. Falę, po której da się wejść. Dajcie nam głos, a my damy Wiecowi mapę."),
            opts: [
              { text: t("[Speech] I'll argue your case.", "[Retoryka] Będę za wami przemawiać."), check: { skill: "Speech", dc: 45 }, ok: "speak", fail: "proof" },
              { text: t("Prove you've been there.", "Udowodnijcie, że tam byliście."), go: "proof" },
            ] },
          proof: { say: t("She unrolls a scrimshaw tusk: coasts no chart in Skyrim shows. \"And our ship's hold. Want to see what we brought back?\"", "Rozwija ryciny na kle: wybrzeża, których nie ma na żadnej mapie Skyrim. \"I ładownia naszego statku. Chcesz zobaczyć, co przywieźliśmy?\""),
            opts: [{ text: t("Show me.", "Pokaż."), adv: true }] },
          speak: { say: t("The Moot's clerk sniffs, then reads the tusk. Then reads it again. \"Bring the ship's hold as evidence.\"", "Pisarz Wiecu prycha, potem czyta kieł. I czyta jeszcze raz. \"Przynieście jako dowód ładunek statku\"."),
            opts: [{ text: t("Let's see the hold.", "Zobaczmy ładownię."), adv: true }] },
        } },
      { title: t("The Hold", "Ładownia"), text: t("Something got into the pirates' hold, moored by Broken Oar Grotto. Clear it.", "Coś wlazło do ładowni piratów zacumowanych przy Grocie Złamanego Wiosła. Oczyść ją."), clear: "Broken Oar Grotto" },
      { title: t("Evidence", "Dowód"), text: t("Bring the pirates' cargo before the Moot in Solitude.", "Przedstaw ładunek piratów przed Wiecem w Samotni."),
        talk: "end", at: "Solitude", nodes: {
          a: { say: t("A block of ice with a moment inside it: a seagull, stopped mid-cry. The Moot goes silent. Saltjaw grins. \"One seat. And this is for you.\"", "Bryła lodu, a w niej uwięziona chwila: mewa zatrzymana w pół krzyku. Wiec milknie. Słona Szczęka się szczerzy. \"Jedno miejsce. A to dla ciebie\"."),
            opts: [{ text: t("Take the map.", "Weź mapę."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_scrimshaw_map: { name: t("Saltjaw's Scrimshaw Chart", "Rycina Słonej Szczęki"), slot: "misc", value: 800, weight: 1,
      desc: t("A tusk carved with the coasts past the ice. Sailors will take you north for less.", "Kieł z wyrytymi wybrzeżami za lodem. Żeglarze zabiorą cię na północ taniej.") } },
    reward: { gold: 150, items: ["nc_sq3_scrimshaw_map"], xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_pirates_seat" } },
  });
  ADOPT("nc_sq3_scrimshaw_map", { p: [["travel", 0.06, {}]] });

  // ---------------------------------------------------------------- #32 The Blue Palace Cat
  A("npc-sq3-cat", "Lady Puddlepaws, a fat grey palace cat with a silver bell, sitting on a cushion that floats in a grey void");
  NCSIDE.add("sq:haafingar:blue_palace_cat", {
    batch: B, region: "haafingar", level: 11, place: "Solitude", art: "npc-sq3-cat",
    giver: t("Sybille's page, Elgrim", "Elgrim, paź pałacowy"),
    name: t("The Blue Palace Cat", "Kot z Błękitnego Pałacu"),
    surprise: "the High Queen's lost cat wandered into a Hollow gate and became a Prince's pampered favourite, and doesn't want to come home",
    stages: [
      { title: t("A Royal Disappearance", "Królewskie zniknięcie"), text: t("The High Queen's cat is missing. The palace is in uproar.", "Zaginął kot Najwyższej Królowej. Pałac stoi na głowie."),
        talk: "start", nodes: {
          a: { say: t("Lady Puddlepaws. Grey. Fat. A silver bell. She was last seen chasing a butterfly that had no colour. Into a crack in the wall.", "Lady Kałużołapka. Szara. Gruba. Srebrny dzwoneczek. Ostatnio widziano ją, jak goniła motyla bez koloru. Do szczeliny w murze."),
            opts: [{ text: t("A crack. Show me.", "Szczelina. Pokaż."), adv: true }] },
        } },
      { title: t("Through the Crack", "Przez szczelinę"), text: t("Follow the cat through the Hollow crack near Solitude's walls, into the tunnels of Wolfskull Cave's back halls.", "Idź za kotem przez szczelinę Pustki przy murach Samotni, w tylne korytarze Jaskini Wilczej Czaszki."), clear: "Wolfskull Cave" },
      { title: t("The Prince's Favourite", "Ulubienica Księcia"), text: t("Persuade Lady Puddlepaws to come home.", "Przekonaj Lady Kałużołapkę, żeby wróciła do domu."),
        talk: "cat", at: "Wolfskull Cave", who: { name: t("Lady Puddlepaws", "Lady Kałużołapka") }, nodes: {
          a: { say: t("She lies on a floating cushion, eating grey cream. A voice from nowhere purrs: \"She stays. She is the only thing here that is never bored.\"", "Leży na lewitującej poduszce i je szarą śmietankę. Głos znikąd mruczy: \"Zostaje. Jest tu jedyną istotą, która nigdy się nie nudzi\"."),
            opts: [
              { text: t("[Speech] Offer the voice a better cat: a story about cats.", "[Retoryka] Zaproponuj głosowi coś lepszego od kota: opowieść o kotach."), check: { skill: "Speech", dc: 50 }, okFin: "talk", fail: "b" },
              { text: t("[Sneak] Grab the cat and run.", "[Skradanie] Złap kota i uciekaj."), check: { skill: "Sneak", dc: 45 }, okFin: "sneak", fail: "b" },
              { text: t("Shake a fish at her.", "Pomachaj jej rybą."), go: "b" },
            ] },
          b: { say: t("Puddlepaws yawns, decides, and strolls out on her own. The voice sighs. \"Cats.\"", "Kałużołapka ziewa, podejmuje decyzję i sama spokojnie wychodzi. Głos wzdycha. \"Koty\"."),
            opts: [{ text: t("Home, then.", "No to do domu."), fin: "cat" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_cat_bell", name: t("Puddlepaws' Second Bell", "Drugi dzwoneczek Kałużołapki"), cat: "keepsake", value: 500, weight: 0.1,
      desc: t("The cat came back with two bells. The grey one rings when a Smiler lies. Elisif insisted you have it.", "Kot wrócił z dwoma dzwoneczkami. Szary dzwoni, gdy kłamie Uśmiechacz. Elisif nalegała, żebyś go wziął."),
      pfx: [["enctalk", 0.06, {}], ["dodge", 0.02, {}]] }],
    reward: { gold: 120, items: ["tk_sq3_cat_bell"], xp: ["Speech", 30] },
    ways: { sneak: { xp: ["Sneak", 40] } },
  });

  // ---------------------------------------------------------------- #34 The Lighthouse Keeper's Wife
  A("npc-sq3-keeperwife", "Brenna Tidewatch, a lighthouse keeper's wife rowing a small boat into a fog where a frozen moment glitters");
  NCSIDE.add("sq:haafingar:lighthouse_wife", {
    batch: B, region: "haafingar", level: 12, place: "Solitude", art: "npc-sq3-keeperwife",
    giver: t("Old Arnleif, the lighthouse keeper", "Stary Arnleif, latarnik"),
    name: t("The Lighthouse Keeper's Wife", "Żona latarnika"),
    surprise: "she rows out each night to a frozen moment in the fog, kept by the Last Frost, where her drowned husband is still alive and still smiling: Arnleif is her second husband",
    stages: [
      { title: t("The Night Rower", "Nocna wioślarka"), text: t("The old lighthouse keeper's wife rows into the fog every night and comes back frozen.", "Żona starego latarnika co noc wypływa we mgłę i wraca zmarznięta."),
        talk: "start", nodes: {
          a: { say: t("She comes back blue with cold and happy. Happier than she's ever been with me. I need to know where she goes.", "Wraca sina z zimna i szczęśliwa. Szczęśliwsza niż kiedykolwiek ze mną. Muszę wiedzieć, dokąd płynie."),
            opts: [{ text: t("I'll follow her boat tonight.", "Dziś w nocy popłynę za jej łodzią."), adv: true }] },
        } },
      { title: t("The Frozen Moment", "Zamarznięta chwila"), text: t("Follow the boat into the fog off Solitude.", "Popłyń za łodzią we mgłę u wybrzeży Samotni."),
        talk: "fog", who: { name: t("Brenna Tidewatch", "Brenna Strażniczka Przypływu") }, nodes: {
          a: { say: t("In the fog, a fishing boat hangs in the air, frozen mid-capsize. A young man in it smiles forever. Brenna holds his frozen hand.", "We mgle wisi w powietrzu kuter, zamarznięty w chwili przewracania. Młody mężczyzna uśmiecha się w nim na zawsze. Brenna trzyma jego zamarzniętą dłoń."),
            opts: [
              { text: t("[Speech] He's gone, Brenna. Arnleif is waiting.", "[Retoryka] On odszedł, Brenno. Arnleif czeka."), check: { skill: "Speech", dc: 45 }, ok: "letgo", fail: "b" },
              { text: t("[Destruction] Melt the moment.", "[Zniszczenie] Roztop tę chwilę."), check: { skill: "Destruction", dc: 40 }, ok: "melt", fail: "b" },
              { text: t("Sit with her a while.", "Posiedź z nią chwilę."), go: "b" },
            ] },
          b: { say: t("\"Thirty years he's been smiling at me. I just want to say goodbye before it melts. It's melting, you know.\"", "\"Od trzydziestu lat się do mnie uśmiecha. Chcę się tylko pożegnać, zanim się roztopi. Bo się topi, wiesz\"."),
            opts: [{ text: t("Then say goodbye.", "To się pożegnaj."), go: "letgo" }] },
          melt: { say: t("The ice cracks. For one breath he moves, looks at her, and says her name. Then he's gone, and so is the fog.", "Lód pęka. Przez jeden oddech porusza się, patrzy na nią i wymawia jej imię. Potem znika, a z nim mgła."),
            opts: [{ text: t("Row her home.", "Odwieź ją do domu."), fin: "melt" }] },
          letgo: { say: t("She kisses the frozen hand and lets go. \"Row me home. Arnleif will have made the soup too salty again.\"", "Całuje zamarzniętą dłoń i ją puszcza. \"Odwieź mnie do domu. Arnleif znowu przesolił zupę\"."),
            opts: [{ text: t("Row her home.", "Odwieź ją do domu."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_fog_oar: { name: t("The Fog-Oar", "Mgielne wiosło"), slot: "weapon", hands: 2, skill: "Two-Handed", damage: 13, weight: 8, value: 700,
      desc: t("Brenna rowed thirty years of nights with it. Frost slides off it, and off you.", "Brenna wiosłowała nim przez trzydzieści lat nocy. Szron się po nim zsuwa, i po tobie też.") } },
    reward: { gold: 90, items: ["nc_sq3_fog_oar"], xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_brenna_tide_home" }, melt: { flag: "nc_brenna_tide_home", xp: ["Destruction", 30] } },
  });
  ADOPT("nc_sq3_fog_oar", { p: [["in", -0.05, { foeEl: "frost" }]] });

  // ---------------------------------------------------------------- #39 The Drowned Choir
  A("npc-sq3-choir", "Morthal marsh at night, bubbles rising from black water, a ring of drowned stone faces under the surface singing");
  NCSIDE.add("sq:hjaalmarch:drowned_choir", {
    batch: B, region: "hjaalmarch", level: 10, place: "Morthal", art: "npc-sq3-choir",
    giver: t("Lami, the alchemist", "Lami, alchemiczka"),
    name: t("The Drowned Choir", "Utopiony chór"),
    surprise: "the singing under the marsh comes from a sunken shrine to a goddess nobody can name, and the choir is the stone faces of her last priests, still singing to keep her remembered",
    stages: [
      { title: t("Singing Under the Water", "Śpiew pod wodą"), text: t("Something sings under the marsh near Morthal.", "Coś śpiewa pod bagnem koło Morthal."),
        talk: "start", nodes: {
          a: { say: t("At dawn, from under the water. Not ghosts, I've heard ghosts. This is... a hymn. To somebody whose name keeps slipping.", "O świcie, spod wody. To nie duchy, duchy słyszałam. To... hymn. Do kogoś, czyje imię wciąż się wymyka."),
            opts: [
              { text: t("[Alteration] I can breathe under water a while.", "[Przemiana] Mogę przez chwilę oddychać pod wodą."), check: { skill: "Alteration", dc: 30 }, okAdv: true, fail: "b" },
              { text: t("I'll find it.", "Znajdę to."), go: "b" },
            ] },
          b: { say: t("\"Take this. Waterbreathing, brewed thick.\" She presses a bottle into your hand.", "\"Weź to. Oddychanie pod wodą, gęsto uwarzone\". Wciska ci butelkę do ręki."),
            opts: [{ text: t("Down I go.", "Schodzę."), adv: true }] },
        } },
      { title: t("The Sunken Shrine", "Zatopiona świątynia"), text: t("Dive to the sunken shrine below Chillwind Depths.", "Zanurz się do zatopionej świątyni pod Chłodną Głębią."), clear: "Chillwind Depths" },
      { title: t("The Choir", "Chór"), text: t("Listen to the drowned choir.", "Posłuchaj utopionego chóru."),
        talk: "end", at: "Morthal", who: { name: t("The stone faces", "Kamienne twarze") }, nodes: {
          a: { say: t("Twelve stone faces in a ring, mouths open, singing to a hearth carved on the floor. Their song has a gap in it, where a name should be.", "Dwanaście kamiennych twarzy w kręgu, z otwartymi ustami, śpiewa do paleniska wyrytego w posadzce. W pieśni jest luka, tam, gdzie powinno paść imię."),
            opts: [
              { text: t("Copy the mural on the floor.", "Przerysuj malowidło z posadzki."), fin: "talk" },
              { text: t("[Speech] Hum along with them.", "[Retoryka] Nucić razem z nimi."), check: { skill: "Speech", dc: 30 }, okFin: "sing", failFin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_choir_sketch: { name: t("Sketch of a Sunken Mural", "Szkic zatopionego malowidła"), slot: "misc", value: 200, weight: 0.1,
      desc: t("A hearth, a woman's hands around it, and twelve singing mouths. Somebody, someday, should restore the real one.", "Palenisko, kobiece dłonie wokół niego i dwanaście śpiewających ust. Ktoś kiedyś powinien odnowić oryginał.") } },
    reward: { gold: 60, items: ["nc_sq3_choir_sketch"], xp: ["Speech", 25] },
    ways: { talk: { flag: "nc_choir_mural" }, sing: { flag: "nc_choir_mural", xp: ["Speech", 25] } },
  });

  // ---------------------------------------------------------------- #40 The Ferryman's Fee
  A("npc-sq3-ferryman", "A grey ferryman in a long coat at a misty marsh crossing, holding out an empty palm, an abacus at his belt");
  NCSIDE.add("sq:hjaalmarch:ferrymans_fee", {
    batch: B, region: "hjaalmarch", level: 12, place: "Morthal", art: "npc-sq3-ferryman",
    giver: t("Jonna, the innkeeper", "Jonna, karczmarka"),
    name: t("The Ferryman's Fee", "Opłata przewoźnika"),
    surprise: "the new marsh ferry takes a memory as its fare, and the ferryman is one of Morrowane's clerks, collecting the town's past one crossing at a time",
    stages: [
      { title: t("A Cheap Crossing", "Tania przeprawa"), text: t("A new ferry crosses the marsh for free. People come back forgetting things.", "Nowy prom przewozi przez bagno za darmo. Ludzie wracają, zapominając różne rzeczy."),
        talk: "start", nodes: {
          a: { say: t("My cook took the ferry to Old Hroldan. Came back without the recipe for her mother's stew. She cried, and couldn't say why.", "Moja kucharka popłynęła promem do Starego Hroldanu. Wróciła bez przepisu na gulasz po matce. Płakała i nie umiała powiedzieć dlaczego."),
            opts: [{ text: t("I'll take that ferry.", "Popłynę tym promem."), adv: true }] },
        } },
      { title: t("The Crossing", "Przeprawa"), text: t("Board the marsh ferry near Morthal.", "Wsiądź na bagienny prom koło Morthal."),
        talk: "ferry", who: { name: t("The Ferryman", "Przewoźnik") }, nodes: {
          a: { say: t("\"No coin. Just a little thing you won't miss. Your first snow, perhaps.\" His palm is open. His abacus is full.", "\"Żadnych monet. Tylko drobiazg, za którym nie zatęsknisz. Na przykład twój pierwszy śnieg\". Dłoń ma otwartą. Liczydło pełne."),
            opts: [
              { text: t("Pay. Give him the first snow.", "Zapłać. Daj mu pierwszy śnieg."), go: "paid" },
              { text: t("[Speech] I'll pay in coin or not at all.", "[Retoryka] Zapłacę monetą albo wcale."), check: { skill: "Speech", dc: 45 }, ok: "refuse", fail: "fight" },
              { text: t("[Pickpocket] Lift his abacus.", "[Kieszonkowstwo] Podwędź mu liczydło."), check: { skill: "Pickpocket", dc: 50 }, ok: "beads", fail: "fight" },
            ] },
          paid: { say: t("Something cold slides out of you. On the far bank you can't remember a single snowfall. You know you liked them.", "Coś zimnego z ciebie wyślizguje. Na drugim brzegu nie pamiętasz ani jednego śniegu. Wiesz tylko, że je lubiłeś."),
            opts: [{ text: t("Give it BACK.", "ODDAWAJ to."), go: "fight" }] },
          refuse: { say: t("He blinks. \"Coin? Nobody has offered coin in four hundred years.\" He takes it, confused, and his abacus stutters.", "Mruga. \"Monetą? Od czterystu lat nikt nie zaproponował monety\". Bierze ją, zbity z tropu, a liczydło mu się zacina."),
            opts: [{ text: t("Now give the town back what you took.", "A teraz oddaj miastu, co zabrałeś."), go: "fight" }] },
          beads: { say: t("The abacus is in your hand. Every bead hums with a stolen memory. He goes very still.", "Liczydło jest w twojej dłoni. Każdy koralik brzęczy skradzionym wspomnieniem. On zamiera."),
            opts: [{ text: t("Break it.", "Rozbij je."), fin: "sneak" }, { text: t("[Speech] Trade it back for his leaving.", "[Retoryka] Oddaj je w zamian za jego odejście."), check: { skill: "Speech", dc: 35 }, okFin: "talk", failFin: "sneak" }] },
          fight: { say: t("He pulls the ferry under the marsh and you with it.", "Wciąga prom pod bagno, a ciebie razem z nim."),
            opts: [{ text: t("Fight in the deep.", "Walcz w głębinie."), adv: true }] },
        } },
      { title: t("Under the Marsh", "Pod bagnem"), text: t("Break the ferryman's claim in Movarth's Lair, where the drowned ferry sank.", "Złam roszczenie przewoźnika w Leżu Movartha, gdzie zatonął prom."), clear: "Movarth's Lair" },
      { title: t("The Stew Recipe", "Przepis na gulasz"), text: t("Return to Morthal.", "Wróć do Morthal."),
        talk: "end", at: "Morthal", nodes: {
          a: { say: t("Jonna's cook is cooking, crying, laughing. The whole town smells of her mother's stew. Someone's set aside a coin for you: the one the ferryman never spent.", "Kucharka Jonny gotuje, płacze i się śmieje. Całe miasto pachnie gulaszem jej matki. Ktoś odłożył dla ciebie monetę: tę, której przewoźnik nigdy nie wydał."),
            opts: [{ text: t("Keep the coin.", "Zatrzymaj monetę."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_ferry_coin", name: t("The Ferry Coin", "Monetka przewoźnika"), cat: "trophy", value: 700, weight: 0.05,
      desc: t("The only coin a Hollow clerk ever took. Debts weigh lighter on you, and so does the road.", "Jedyna moneta, jaką kiedykolwiek przyjął pisarz Pustki. Długi ciążą ci mniej, a droga też."),
      pfx: [["price", 0.04, {}], ["travel", 0.04, {}]] }],
    reward: { gold: 100, items: ["tk_sq3_ferry_coin"], xp: ["Speech", 30] },
    ways: { sneak: { xp: ["Pickpocket", 40] } },
  });
})();
