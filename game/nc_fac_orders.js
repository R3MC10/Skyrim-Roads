/* nc_fac_orders.js: the NEW factions of the new campaign (CAMPAIGN2.md §8.2). [OURS, HIDDEN]
   Gate Wardens (joined in Act I's oath, nc_act1.js flag nc_wardens, or by closing a gate), the Lantern Road (anytime),
   the Hearthkeepers (after the midpoint: Act IV), the Ash Vigil reformed (after Act V). The Monster Hunters' Lodge lives
   in ncjobs.js (its rank and token come from there). Data for NCFAC.quest; EN + PL side by side. */
(function () {
  if (typeof NCFAC === "undefined" || typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const o = (en, pl, x = {}) => ({ text: t(en, pl), ...x });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_fac_orders.js (faction quest talk portrait)" }); } catch (e) { /* list only */ } };
  const Q = NCFAC.quest;
  const warden = (S) => !!((S.nc2f && S.nc2f.nc_wardens) || (S.ncgStats && S.ncgStats.closed >= 1));

  // ================================================================ THE GATE WARDENS (Fort Greymoor)
  A("npc-fac-asgeir", "Warden-Captain Asgeir: a broad grey Nord with a hooded brass lantern on his belt and a burn scar shaped like a door");
  const ASG = t("Warden-Captain Asgeir, the Gate Wardens", "Kapitan Strażników Asgeir, Strażnicy Wyrw");
  Q("wardens", "sq:wardens:lantern_duty", {
    level: 6, place: "Fort Greymoor", art: "npc-fac-asgeir", giver: ASG, need: warden,
    name: t("Lantern Duty", "Służba przy latarni"),
    surprise: "the training 'gate' Asgeir sends you to isn't a drill: a real one opened there an hour ago, and he didn't have anyone else",
    stages: [
      { title: t("A Drill", "Ćwiczenia"), text: t("Asgeir wants to see you work a gate. Just a drill.", "Asgeir chce zobaczyć, jak radzisz sobie z wyrwą. Tylko ćwiczenia."),
        talk: "start", nodes: {
          a: { say: t("Every Warden learns on an old scar. There's one at Fort Sungard, long closed. Walk it, learn the feel of it, come back.", "Każdy Strażnik uczy się na starej bliźnie. Jest jedna w Forcie Sungard, dawno zamknięta. Przejdź ją, poczuj, jak to jest, wróć."),
            opts: [o("Sounds easy.", "Brzmi łatwo.", { adv: true }), o("[Speech] You look nervous for a drill.", "[Retoryka] Jak na ćwiczenia wyglądasz na zdenerwowanego.", { check: { skill: "Speech", dc: 30 }, ok: "truth", fail: "a2" })] },
          a2: { say: t("I always look like this. Go.", "Zawsze tak wyglądam. Idź."), opts: [o("Going.", "Idę.", { adv: true })] },
          truth: { say: t("…It opened again an hour ago. I've got nobody else. I'm sorry. Go.", "…Otworzyła się znowu godzinę temu. Nie mam nikogo innego. Przepraszam. Idź."), opts: [o("Then it's not a drill.", "Czyli to nie ćwiczenia.", { adv: true })] },
        } },
      { title: t("Fort Sungard", "Fort Sungard"), text: t("Clear Fort Sungard.", "Oczyść Fort Sungard."), clear: "Fort Sungard" },
      { title: t("Report", "Raport"), text: t("Report to Asgeir.", "Zamelduj się u Asgeira."),
        talk: "end", nodes: {
          a: { say: t("You're alive. Good. I lied to you, and you came back anyway. That's the whole job, really.", "Żyjesz. Dobrze. Okłamałem cię, a ty i tak wróciłeś. W sumie na tym polega cała ta robota."),
            opts: [o("Next time, tell me.", "Następnym razem mi powiedz.", { fin: "talk" }), o("I'd have gone anyway.", "I tak bym {g:poszedł|poszła}.", { fin: "brave" })] },
        } },
    ],
    reward: { gold: 150, xp: ["Blocking", 40] }, ways: { talk: { gold: 50 }, brave: { xp: ["One-Handed", 40] } },
  });

  Q("wardens", "sq:wardens:came_back_wrong", {
    level: 12, place: "Fort Greymoor", art: "npc-fac-asgeir", giver: ASG,
    name: t("The Warden Who Came Back Wrong", "Strażnik, który wrócił odmieniony"),
    surprise: "Warden Hakon came back from a gate with his shadow facing the wrong way: he's still himself, but the gate kept his shadow, and it's learning him",
    stages: [
      { title: t("Hakon", "Hakon"), text: t("A Warden came back from a gate strange. Asgeir wants him watched.", "Strażnik wrócił z wyrwy dziwny. Asgeir chce, żeby go pilnować."),
        talk: "start", nodes: {
          a: { say: t("Hakon came back last week. He eats, he jokes, he fights. But his shadow points at the gate he closed, all day long.", "Hakon wrócił w zeszłym tygodniu. Je, żartuje, walczy. Ale jego cień przez cały dzień wskazuje wyrwę, którą zamknął."),
            opts: [o("Where was the gate?", "Gdzie była wyrwa?", { go: "where" })] },
          where: { say: t("Valtheim Towers. Go. If his shadow's still there, bring it home. If it's not his anymore, end it.", "Wieże Valtheim. Idź. Jeśli jego cień nadal tam jest, przyprowadź go do domu. Jeśli to już nie jego cień, skończ z tym."),
            opts: [o("Understood.", "Jasne.", { adv: true })] },
        } },
      { title: t("Valtheim Towers", "Wieże Valtheim"), text: t("Clear Valtheim Towers.", "Oczyść Wieże Valtheim."), clear: "Valtheim Towers" },
      { title: t("A Shadow on a Wall", "Cień na ścianie"), text: t("Hakon's shadow stands alone on the tower wall.", "Cień Hakona stoi sam na murze wieży."),
        talk: "shadow", at: "Valtheim Towers", who: { name: t("Hakon's shadow", "Cień Hakona") }, nodes: {
          a: { say: t("It moves like Hakon. It waves like Hakon. It's practising his laugh, silently.", "Rusza się jak Hakon. Macha jak Hakon. Ćwiczy jego śmiech, bezgłośnie."),
            opts: [
              o("[Restoration] Bind it back to him with light.", "[Przywracanie] Przywiąż go do niego z powrotem światłem.", { check: { skill: "Restoration", dc: 40 }, okFin: "talk", failFin: "fight" }),
              o("Cut it off the wall.", "Odetnij go od muru.", { fin: "fight" }) ] },
        } },
    ],
    reward: { gold: 220, xp: ["Restoration", 40] }, ways: { talk: { items: ["tk_fac_hakon_shadowpin"] }, fight: { gold: 120 } },
    trinkets: [{ id: "tk_fac_hakon_shadowpin", name: t("Hakon's Shadow-Pin", "Szpilka do cienia Hakona"), cat: "keepsake", value: 550, weight: 0.1,
      desc: t("Hakon pins his shadow down with this now. He gave you the spare. Tricksters have a harder time copying you.", "Hakon przypina tym teraz swój cień. Zapasową dał tobie. Szalbierzom trudniej cię skopiować."),
      pfx: [["dodge", 0.04, {}], ["in", -0.04, { tag: ["hollow"] }]] }],
  });

  A("boss-fac-doorwarden", "The Door-Eater: a siege thing made of gates and portcullises chewing on its own hinges");
  NCFAC.boss("ncfb_dooreater", { base: "centurion", name: "The Door-Eater", namePl: "Pożeracz Drzwi", health: 440, damage: 30, tags: ["hollow", "elite", "big"],
    text: "Something built from a hundred stolen gates grinds towards you, its hinges chewing." },
    { ep: ["Hunger at the Threshold"], th: [0.66, 0.33], tele: [["slam"], ["slam", "devour"], ["devour", "doom"]],
      ph: [null, { fx: ["adds"], say: "{0} opens, and things walk out of it", add: "Gate-spawn", adds: 2, party: ["enrageTimer"] }, { fx: ["enrage", "arena"], say: "{0} slams every door at once", hz: "Slamming gates", el: "shock", arena: "gates" }] });
  Q("wardens", "sq:wardens:hold_the_fort", {
    level: 18, place: "Fort Greymoor", art: "npc-fac-asgeir", giver: ASG,
    name: t("Hold the Line", "Utrzymać linię"),
    surprise: "the thing attacking the Wardens is built from every gate they ever closed: it wants its doors back",
    stages: [
      { title: t("Doors Going Missing", "Znikające drzwi"), text: t("Every closed gate's stones have vanished overnight. Asgeir knows where they went.", "Kamienie każdej zamkniętej wyrwy zniknęły w nocy. Asgeir wie, dokąd trafiły."),
        talk: "start", nodes: {
          a: { say: t("Every gate we ever sealed, the stones walked off last night. Shepherds saw them marching to Fort Amol. Something's building itself out of our work.", "Kamienie z każdej wyrwy, którą zapieczętowaliśmy, odeszły zeszłej nocy. Pasterze widzieli, jak maszerują do Fortu Amol. Coś buduje się z naszej roboty."),
            opts: [o("Then we take it apart.", "To go rozbierzemy.", { adv: true })] },
        } },
      { title: t("Fort Amol", "Fort Amol"), text: t("Destroy the Door-Eater at Fort Amol.", "Zniszcz Pożeracza Drzwi w Forcie Amol."), clear: "Fort Amol", boss: "ncfb_dooreater" },
      { title: t("The Line Held", "Linia utrzymana"), text: t("Go back to Asgeir.", "Wróć do Asgeira."),
        talk: "end", nodes: {
          a: { say: t("I watched from the walls. I've been captain thirty years, and I want you to have the Marshal's lantern. Don't argue. I'm old and it's heavy.", "Patrzyłem z murów. Jestem kapitanem od trzydziestu lat i chcę, żeby latarnia Marszałka przeszła na ciebie. Nie kłóć się. Jestem stary, a ona ciężka."),
            opts: [o("I'll carry it.", "Poniosę ją.", { fin: "talk" }), o("Carry it a while longer. I'll walk beside you.", "Ponieś ją jeszcze trochę. Będę iść obok.", { fin: "beside" })] },
        } },
    ],
    reward: { gold: 400, items: ["nc_fac_marshal_lantern"] }, ways: { talk: { gold: 100 }, beside: { xp: ["Speechcraft", 50] } },
    items: { nc_fac_marshal_lantern: { name: t("Marshal's Lantern", "Latarnia Marszałka"), slot: "misc", weight: 2, value: 900,
      desc: t("Old brass, a soot-black glass. Its flame leans towards open gates, even ones that haven't opened yet.", "Stary mosiądz, szkło czarne od sadzy. Płomień przechyla się w stronę otwartych wyrw, nawet tych, które jeszcze się nie otworzyły.") } },
  });

  // ================================================================ THE LANTERN ROAD (Dragon Bridge)
  A("npc-fac-ysolde", "Ysolde Farwalker, Lantern Road cartographer: a map case on her back, ink on her nose, a lantern on a long pole");
  const YS = t("Ysolde Farwalker, the Lantern Road", "Ysolde Dalekonoga, Szlak Latarni");
  Q("lantern", "sq:lantern:map_with_a_hole", {
    level: 5, place: "Dragon Bridge", art: "npc-fac-ysolde", giver: YS,
    name: t("The Map With a Hole", "Mapa z dziurą"),
    surprise: "the hole in the map isn't a mistake: every map ever drawn of that valley has the same hole, because the place forgets to be drawn",
    stages: [
      { title: t("A Blank Spot", "Białe miejsce"), text: t("The Lantern Road's maps all have the same blank spot near Darkwater Pass.", "Wszystkie mapy Szlaku Latarni mają to samo białe miejsce koło Przełęczy Czarnego Brodu."),
        talk: "start", nodes: {
          a: { say: t("Fifty maps, fifty mapmakers, one hole. Same shape every time. Walk it for me. Bring back anything: a stone, a smell, a sketch.", "Pięćdziesiąt map, pięćdziesięciu kartografów, jedna dziura. Za każdym razem ten sam kształt. Przejdź ją dla mnie. Przynieś cokolwiek: kamień, zapach, szkic."),
            opts: [o("I'll walk it.", "Przejdę ją.", { adv: true }), o("[Speech] Make me a Lantern first.", "[Retoryka] Najpierw zrób mnie Latarnią.", { check: { skill: "Speech", dc: 20 }, okAdv: true, failAdv: true })] },
        } },
      { title: t("Darkwater Pass", "Przełęcz Czarnego Brodu"), text: t("Walk through Darkwater Pass.", "Przejdź przez Przełęcz Czarnego Brodu."), clear: "Darkwater Pass" },
      { title: t("The Sketch", "Szkic"), text: t("Show Ysolde what you drew.", "Pokaż Ysolde, co narysowałeś."),
        talk: "end", nodes: {
          a: { say: t("Let me see your sketch. …It's blank. You drew it. I watched your hand move just now, remembering. The page refuses.", "Pokaż szkic. …Jest pusty. Rysowałeś to. Widziałam przed chwilą, jak twoja ręka się porusza, wspominając. Strona odmawia."),
            opts: [o("Then I'll describe it out loud.", "To opiszę to na głos.", { fin: "talk" }), o("Some places don't want maps.", "Niektóre miejsca nie chcą map.", { fin: "leave" })] },
        } },
    ],
    reward: { gold: 120, xp: ["Athletics", 40] }, ways: { talk: { items: ["nc_fac_blank_sketch"] }, leave: { gold: 60 } },
    items: { nc_fac_blank_sketch: { name: t("A Sketch of Nowhere", "Szkic znikąd"), slot: "misc", weight: 0.1, value: 220,
      desc: t("A page you definitely drew on. It's blank. If you stare long enough, you remember a hill that isn't there.", "Strona, na której na pewno rysowałeś. Jest pusta. Jeśli wpatrujesz się dość długo, przypominasz sobie wzgórze, którego nie ma.") } },
  });

  Q("lantern", "sq:lantern:no_one_comes_back", {
    level: 10, place: "Dragon Bridge", art: "npc-fac-ysolde", giver: YS,
    name: t("The View Nobody Comes Back From", "Widok, z którego nikt nie wraca"),
    surprise: "nobody comes back from the viewpoint because the view is so beautiful they stay: a whole camp of happy, unwashed explorers lives up there",
    stages: [
      { title: t("Missing Mappers", "Zaginieni kartografowie"), text: t("Lantern Road mappers climb to a viewpoint near Fort Kastav and never come back.", "Kartografowie Szlaku Latarni wspinają się na punkt widokowy koło Fortu Kastav i nigdy nie wracają."),
        talk: "start", nodes: {
          a: { say: t("Six of mine went up to the high point past Fort Kastav. None came back. Bring them home. Or bring me what got them.", "Sześcioro moich weszło na szczyt za Fortem Kastav. Nikt nie wrócił. Przyprowadź ich do domu. Albo przynieś mi to, co ich dopadło."),
            opts: [o("I'll climb.", "Wejdę tam.", { adv: true })] },
        } },
      { title: t("Fort Kastav", "Fort Kastav"), text: t("Get past Fort Kastav to the high point.", "Przedostań się przez Fort Kastav na szczyt."), clear: "Fort Kastav" },
      { title: t("The View", "Widok"), text: t("Talk to the explorers at the top.", "Porozmawiaj z odkrywcami na górze."),
        talk: "top", at: "Fort Kastav", who: { name: t("Six very happy mappers", "Sześcioro bardzo szczęśliwych kartografów") }, nodes: {
          a: { say: t("They're alive, sunburnt and grinning, with a fire and a pot of stew. \"Sit down. Look at it. Just look. Who'd go back down?\"", "Żyją, są spaleni słońcem i uśmiechnięci, mają ognisko i garnek gulaszu. „Siadaj. Popatrz. Po prostu popatrz. Kto by chciał schodzić?”"),
            opts: [
              o("[Speech] Ysolde needs your maps. And your families need you.", "[Retoryka] Ysolde potrzebuje waszych map. A rodziny potrzebują was.", { check: { skill: "Speech", dc: 35 }, okFin: "talk", failFin: "stay" }),
              o("…Pass the stew.", "…Podajcie gulasz.", { fin: "stay" }) ] },
        } },
    ],
    reward: { gold: 180, xp: ["Speechcraft", 40] }, ways: { talk: { gold: 100 }, stay: { items: ["tk_fac_viewstone"] } },
    trinkets: [{ id: "tk_fac_viewstone", name: t("Stone From the High Point", "Kamień ze szczytu"), cat: "keepsake", value: 450, weight: 0.3,
      desc: t("A flat stone from the best view in the north. Holding it, long roads feel short and you rest better.", "Płaski kamień z najpiękniejszego widoku na północy. Gdy go trzymasz, długie drogi wydają się krótkie, a lepiej odpoczywasz."),
      pfx: [["travel", 0.06, {}], ["regensp", 0.08, {}]] }],
  });

  Q("lantern", "sq:lantern:road_to_under", {
    level: 16, place: "Dragon Bridge", art: "npc-fac-ysolde", giver: YS,
    name: t("The Road Under", "Droga w dół"),
    surprise: "the Lantern Road was founded by someone who mapped the Deepvault a thousand years ago, and her map is drawn on the inside of Ysolde's map case",
    stages: [
      { title: t("A Map Inside a Map", "Mapa w mapie"), text: t("Ysolde found something drawn inside her own map case.", "Ysolde znalazła coś narysowanego we wnętrzu swojej tuby na mapy."),
        talk: "start", nodes: {
          a: { say: t("My map case. My grandmother's, her grandmother's… I cut the lining yesterday. Look: tunnels, rivers, a city, all under Skyrim. The founder's hand.", "Moja tuba na mapy. Mojej babki, jej babki… Wczoraj rozcięłam podszewkę. Zobacz: tunele, rzeki, miasto, wszystko pod Skyrim. Ręka założycielki."),
            opts: [o("Where does it start?", "Gdzie to się zaczyna?", { go: "where" })] },
          where: { say: t("A Dwemer ruin the map calls 'the first stair'. Raldbthar. Go see if the first step's still there.", "Ruina Dwemerów, którą mapa nazywa „pierwszym schodem”. Raldbthar. Sprawdź, czy pierwszy stopień nadal tam jest."),
            opts: [o("I'll find it.", "Znajdę go.", { adv: true })] },
        } },
      { title: t("Raldbthar", "Raldbthar"), text: t("Clear Raldbthar and find the first stair.", "Oczyść Raldbthar i znajdź pierwszy schód."), clear: "Raldbthar" },
      { title: t("The First Stair", "Pierwszy schód"), text: t("Tell Ysolde.", "Powiedz Ysolde."),
        talk: "end", nodes: {
          a: { say: t("It's there? Going down? Then the Lantern Road walks it next. And you lead. You're First Lantern now, whether you like it or not.", "Jest tam? Prowadzi w dół? To Szlak Latarni pójdzie nim następny. A ty prowadzisz. Jesteś teraz Pierwszą Latarnią, czy ci się to podoba, czy nie."),
            opts: [o("I like it.", "Podoba mi się.", { fin: "talk" }), o("We go together.", "Idziemy razem.", { fin: "together" })] },
        } },
    ],
    reward: { gold: 300, items: ["nc_fac_founders_map"], flag: "nc_lantern_stair" }, ways: { talk: { gold: 100 }, together: { xp: ["Athletics", 60] } },
    items: { nc_fac_founders_map: { name: t("The Founder's Under-Map", "Podziemna mapa założycielki"), slot: "misc", weight: 0.5, value: 1500,
      desc: t("A thousand-year-old map of what lies under Skyrim, drawn by the Lantern Road's founder. Some of it is still right.", "Tysiącletnia mapa tego, co leży pod Skyrim, narysowana przez założycielkę Szlaku Latarni. Część wciąż się zgadza.") } },
  });

  // ================================================================ THE HEARTHKEEPERS (after the midpoint)
  A("npc-fac-gunnhild", "Old Gunnhild, Hearthkeeper: a tiny old woman carrying a clay pot of glowing coals on a string");
  const GUN = t("Old Gunnhild, the Hearthkeepers", "Stara Gunnhilda, Strażnicy Ogniska");
  Q("hearth", "sq:hearth:say_the_names", {
    level: 20, place: "Riverwood", art: "npc-fac-gunnhild", giver: GUN,
    name: t("Say the Names", "Wypowiedz imiona"),
    surprise: "the hearth Gunnhild wants relit is in an abandoned farmhouse, and the family who lived there are still sitting around it, waiting for someone to say their names",
    stages: [
      { title: t("A Cold Hearth", "Zimne palenisko"), text: t("Gunnhild asks you to relight a hearth nobody remembers.", "Gunnhilda prosi, żebyś rozpalił palenisko, którego nikt nie pamięta."),
        talk: "start", nodes: {
          a: { say: t("A fire is just a fire, dear, until you say a name by it. Then it's a home. There's a farm up the hill where nobody's said a name in forty years.", "Ogień to tylko ogień, kochanie, dopóki ktoś nie wypowie przy nim imienia. Wtedy to dom. Na wzgórzu jest gospodarstwo, gdzie od czterdziestu lat nikt nie wypowiedział imienia."),
            opts: [o("Whose names?", "Czyje imiona?", { go: "whose" })] },
          whose: { say: t("That's the trick. You'll have to find out. Take my coal. Go up and listen.", "W tym cała sztuka. Musisz się dowiedzieć. Weź mój węgielek. Idź na górę i słuchaj."),
            opts: [o("I'll listen.", "Będę słuchać.", { adv: true })] },
        } },
      { title: t("The Farm Up the Hill", "Gospodarstwo na wzgórzu"), text: t("Go to Heartwood Mill's old farmhouse.", "Idź do starego domu przy Tartaku Dębowe Serce."), go: "Heartwood Mill" },
      { title: t("The Family", "Rodzina"), text: t("Relight the hearth.", "Rozpal palenisko."),
        talk: "hearth", at: "Heartwood Mill", who: { name: t("A family of shadows", "Rodzina cieni") }, nodes: {
          a: { say: t("As the coal catches, four shapes sit up around the hearth, faint as breath. They look at you, waiting.", "Gdy węgielek się zajmuje, wokół paleniska siadają cztery kształty, blade jak oddech. Patrzą na ciebie i czekają."),
            opts: [
              o("[Speech] Ask them, gently.", "[Retoryka] Zapytaj ich, łagodnie.", { check: { skill: "Speech", dc: 35 }, ok: "names", fail: "guess" }),
              o("Read the names carved on the beam.", "Odczytaj imiona wyryte na belce.", { go: "names" }) ] },
          names: { say: t("Arnbjorn. Sigga. Little Ulf. The baby they never named. You say them aloud, and the fire roars warm, and the shapes are gone, smiling.", "Arnbjorn. Sigga. Mały Ulf. Niemowlę, któremu nigdy nie nadali imienia. Wypowiadasz je na głos, ogień bucha ciepłem, a kształty znikają, uśmiechnięte."),
            opts: [o("Rest by your fire.", "Odpoczywajcie przy swoim ogniu.", { fin: "talk" })] },
          guess: { say: t("You guess. The fire flickers, uncertain. Then the smallest shape points at the beam above, where the names are carved.", "Zgadujesz. Ogień migocze niepewnie. Potem najmniejszy kształt wskazuje belkę nad wami, gdzie wyryto imiona."),
            opts: [o("Read them.", "Odczytaj je.", { go: "names" })] },
        } },
    ],
    reward: { gold: 200, xp: ["Restoration", 50], flag: "nc_rem_hearth_heartwood" }, ways: { talk: { items: ["nc_fac_named_ember"] } },
    items: { nc_fac_named_ember: { name: t("An Ember With Names", "Żar z imionami"), slot: "misc", weight: 0.2, value: 300,
      desc: t("An ember from a hearth where four names were said again. It never quite cools.", "Żar z paleniska, przy którym znów wypowiedziano cztery imiona. Nigdy do końca nie stygnie.") } },
  });

  Q("hearth", "sq:hearth:first_hearth", {
    level: 24, place: "Riverwood", art: "npc-fac-gunnhild", giver: GUN,
    name: t("The First Hearth", "Pierwsze palenisko"),
    surprise: "the first hearth of the faith is Riverwood's own inn fireplace; it has never gone out because Gunnhild has secretly fed it every night for sixty years",
    stages: [
      { title: t("Where It All Began", "Gdzie wszystko się zaczęło"), text: t("Gunnhild says the Hearthkeepers need their first hearth back.", "Gunnhilda mówi, że Strażnicy Ogniska potrzebują z powrotem swojego pierwszego paleniska."),
        talk: "start", nodes: {
          a: { say: t("Every faith needs a first altar. Ours is a hearth. People think it was lost. It wasn't. Wait with me till midnight and I'll show you.", "Każda wiara potrzebuje pierwszego ołtarza. Naszym jest palenisko. Ludzie myślą, że zaginęło. Nie zaginęło. Poczekaj ze mną do północy, a ci pokażę."),
            opts: [o("I'll wait.", "Poczekam.", { adv: true })] },
        } },
      { title: t("Midnight", "Północ"), text: t("Wait until midnight in Riverwood.", "Poczekaj do północy w Rzecznej Puszczy."), wait: 1800 },
      { title: t("The Inn's Fire", "Ogień w gospodzie"), text: t("Watch what Gunnhild does.", "Zobacz, co robi Gunnhilda."),
        talk: "end", nodes: {
          a: { say: t("At midnight she shuffles into the Sleeping Giant, feeds the fireplace one stick, and whispers a name. \"Sixty years. Every night. You're next.\"", "O północy człapie do Śpiącego Olbrzyma, dokłada do kominka jedno polano i szepcze imię. „Sześćdziesiąt lat. Co noc. Teraz ty.”"),
            opts: [o("Every night.", "Co noc.", { fin: "talk" }), o("Teach everyone. One person isn't enough.", "Naucz wszystkich. Jedna osoba to za mało.", { fin: "teach" })] },
        } },
    ],
    reward: { gold: 300, flag: "nc_rem_first_hearth" }, ways: { talk: { xp: ["Restoration", 60] }, teach: { xp: ["Speechcraft", 60] } },
  });

  // ================================================================ THE ASH VIGIL, REFORMED (after Act V)
  A("npc-fac-mother-ash", "Mother Ash, the reformed Vigil's leader: grey robes, a grey ring, eyes that have seen too much and say so");
  const ASH = t("Mother Ash, the Ash Vigil", "Matka Popiół, Popielna Straż");
  Q("vigil", "sq:vigil:what_stays_forgotten", {
    level: 28, place: "Shearpoint", art: "npc-fac-mother-ash", giver: ASH,
    name: t("What Should Stay Forgotten", "Co powinno pozostać zapomniane"),
    surprise: "the Vigil's new job is the opposite of the old one: it guards a few truly horrible memories, and the first one wants you to remember it",
    stages: [
      { title: t("A New Vow", "Nowa przysięga"), text: t("What's left of the Ash Vigil asks for your help.", "To, co zostało z Popielnej Straży, prosi o pomoc."),
        talk: "start", nodes: {
          a: { say: t("We made the north forget the wrong things. Now we guard the right ones: a few memories so terrible that forgetting them is mercy. One is waking.", "Kazaliśmy północy zapomnieć niewłaściwe rzeczy. Teraz strzeżemy właściwych: kilku wspomnień tak strasznych, że zapomnienie ich to łaska. Jedno się budzi."),
            opts: [o("Where?", "Gdzie?", { go: "where" }), o("Why should I trust you?", "Czemu mam ci ufać?", { go: "trust" })] },
          trust: { say: t("You shouldn't. Come anyway. Forelhost.", "Nie musisz. Chodź i tak. Forelhost."), opts: [o("…Fine.", "…Dobra.", { adv: true })] },
          where: { say: t("Forelhost. Something there remembers a massacre so loudly it's spilling into dreams.", "Forelhost. Coś tam pamięta rzeź tak głośno, że wylewa się to do snów."), opts: [o("I'll quiet it.", "Uciszę to.", { adv: true })] },
        } },
      { title: t("Forelhost", "Forelhost"), text: t("Clear Forelhost.", "Oczyść Forelhost."), clear: "Forelhost" },
      { title: t("The Memory", "Wspomnienie"), text: t("The memory waits in the deepest hall.", "Wspomnienie czeka w najgłębszej sali."),
        talk: "memory", at: "Forelhost", who: { name: t("A memory that screams", "Wspomnienie, które krzyczy") }, nodes: {
          a: { say: t("It shows you a little of it. You wish it hadn't. It asks: \"Remember me. Someone has to.\"", "Pokazuje ci trochę. Wolałbyś, żeby tego nie robiło. Pyta: „Zapamiętaj mnie. Ktoś musi.”"),
            opts: [
              o("I'll remember. So nobody else has to.", "Zapamiętam. Żeby nikt inny nie musiał.", { fin: "carry" }),
              o("[Illusion] Sing it to sleep.", "[Iluzja] Ukołysz to do snu.", { check: { skill: "Illusion", dc: 50 }, okFin: "talk", failFin: "carry" }) ] },
        } },
    ],
    reward: { gold: 350 }, ways: { carry: { xp: ["Illusion", 80] }, talk: { gold: 150 } },
  });

  Q("vigil", "sq:vigil:grey_ring", {
    level: 32, place: "Shearpoint", art: "npc-fac-mother-ash", giver: ASH,
    name: t("The Grey Ring", "Szary Krąg"),
    surprise: "Mother Ash is the Vigil watcher who was once assigned to watch you; she's been doing it again, kindly, the whole time",
    stages: [
      { title: t("A Confession", "Spowiedź"), text: t("Mother Ash has something to tell you.", "Matka Popiół ma ci coś do powiedzenia."),
        talk: "start", nodes: {
          a: { say: t("I was a watcher once. Assigned to someone. I've been watching you again since the ash came. Not for them. For you.", "Byłam kiedyś obserwatorką. Przydzieloną do kogoś. Znów cię obserwuję, odkąd przyszedł popiół. Nie dla nich. Dla ciebie."),
            opts: [o("And?", "I?", { go: "and" })] },
          and: { say: t("And you're the only one who should lead what we've become. Sit vigil one night with us. Then decide.", "I tylko ty możesz prowadzić to, czym się staliśmy. Przesiedź z nami jedną noc czuwania. Potem zdecyduj."),
            opts: [o("One night.", "Jedna noc.", { adv: true })] },
        } },
      { title: t("A Night's Vigil", "Nocne czuwanie"), text: t("Keep the vigil at Shearpoint through the night. Nothing to do but stay awake and listen.", "Czuwaj w Szczycie Ostrza przez całą noc. Nic, tylko nie zasnąć i nasłuchiwać."), wait: 1800 },
      { title: t("Dawn", "Świt"), text: t("Give Mother Ash your answer.", "Daj Matce Popiół odpowiedź."),
        talk: "end", nodes: {
          a: { say: t("Dawn. You stayed. Will you wear the ring?", "Świt. Zostałeś. Założysz pierścień?"),
            opts: [o("I'll wear it.", "Założę go.", { fin: "talk" }), o("You keep leading. I'll keep watch with you.", "Ty dalej prowadź. Ja będę czuwać z tobą.", { fin: "beside" })] },
        } },
    ],
    reward: { gold: 400, xp: ["Illusion", 60] }, ways: { talk: { gold: 100 }, beside: { xp: ["Speechcraft", 60] } },
  });
})();
