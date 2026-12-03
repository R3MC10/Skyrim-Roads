/* nc_side_arcs.js: MONSTER-FAMILY ARCS, part 1 (CAMPAIGN2.md §10.4). [OURS, new campaign, HIDDEN]
   Each arc is a chain of quests (the next opens a while after the last ends, `after`), named in the Journal by its arc,
   and ends with a NAMED BOSS (NCSIDE stage `boss`, a dungeon's last room) with its own phases (NCBOSS.def).
   Part 1: The Last Herd (giants), Briar and Bone (hagravens & Forsworn), Moon Debts (werewolves), Thirst Ledger (vampires).
   Data for NCSIDE (nc_side.js). EN + PL side by side. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_arcs.js (monster-family arc portrait)" }); } catch (e) { /* list only */ } };
  const WAIT = 1800;   // half an hour of real time between chapters of an arc
  /* the arcs' bosses: phases of their own (nc_bossphases.js) */
  try {
    if (typeof NCBOSS !== "undefined") {
      NCBOSS.def("ncb_arc_tallyman", { ep: ["Herd-Taker of the Thousand Debts"], th: [0.65, 0.3], tele: [["slam"], ["collect"], ["collect", "storm"]],
        ph: [null, { fx: ["adds"], say: "{0} rings a bell and giant ghosts answer", add: "Debt-bound giants", adds: 2, party: ["enrageTimer"] }, { fx: ["enrage", "arena"], say: "{0} starts counting you out", hz: "Falling tally-stones" }] });
      NCBOSS.def("ncb_arc_matron", { ep: ["Matron of the Briar Feast"], th: [0.6, 0.3], tele: [["hex"], ["hex", "devour"], ["devour", "storm"]],
        ph: [null, { fx: ["adds"], say: "{0} calls her briar-children from the roots", add: "Briar-bound Forsworn", adds: 2, party: ["enrageTimer"] }, { fx: ["element", "arena"], say: "{0} sets the feast table on fire", el: "fire", hz: "Burning briars" }] });
      NCBOSS.def("ncb_arc_moonclerk", { ep: ["Clerk of the Moon-Debt"], th: [0.6, 0.3], tele: [["pounce"], ["pounce", "collect"], ["collect", "sweep"]],
        ph: [null, { fx: ["adds"], say: "{0} howls and the debtors come running on four legs", add: "Moon-debtors", adds: 2, party: ["enrageTimer"] }, { fx: ["enrage", "enrageTimer"], say: "{0} calls the whole debt due" }] });
      NCBOSS.def("ncb_arc_count", { ep: ["Count of the Unpaid Court"], th: [0.65, 0.3], tele: [["slam"], ["soul"], ["soul", "doom"]],
        ph: [null, { fx: ["adds"], say: "{0} sends his creditors at you", add: "Thralls in debt", adds: 1, party: ["enrageTimer"] }, { fx: ["arena", "enrage"], say: "{0} opens his ledger and the room goes red", hz: "Blood ink" }] });
    }
  } catch (e) { /* bosses keep the dungeon's own phases */ }

  // ================================================================ THE LAST HERD (giants & mammoths) — Whiterun → the Ashfold
  const HERD = t("The Last Herd", "Ostatnie Stado");
  A("npc-arc-giant-herder", "A Whiterun hold farmer leaning on his fence, watching a line of giants and mammoths walk slowly south-east into grey haze");
  NCSIDE.add("sq:arc:last_herd_1", {
    region: "arc", arc: HERD, level: 12, place: "Whiterun", art: "npc-arc-giant-herder",
    giver: t("Hulda's farmhand Brann", "Brann, parobek Huldy"),
    name: t("The Walking Hills", "Wędrujące wzgórza"),
    surprise: "the giants aren't attacking anyone; they walk past farms without a glance, all heading for the Ashfold, and they're humming the same slow tune",
    stages: [
      { title: t("Giants on the Move", "Olbrzymy w drodze"), text: t("The plains' giants are leaving their camps and walking south-east.", "Olbrzymy z równin opuszczają obozy i idą na południowy wschód."),
        talk: "start", nodes: {
          a: { say: t("Every giant camp is empty. They walked right past my fields. Didn't even look at the cows. That's not right.", "Wszystkie obozy olbrzymów stoją puste. Przeszły tuż obok moich pól. Nawet nie spojrzały na krowy. To nienormalne."),
            opts: [{ text: t("Which way did they go?", "W którą stronę poszły?"), go: "b" }] },
          b: { say: t("Toward the grey. The Ashfold. You'd think they wanted to be forgotten.", "W stronę szarości. Do Popieliska. Jakby chciały zostać zapomniane."),
            opts: [{ text: t("I'll follow them.", "Pójdę za nimi."), adv: true }] },
        } },
      { title: t("An Empty Camp", "Pusty obóz"), text: t("Look around Halted Stream Camp.", "Rozejrzyj się po Obozie przy Stojącym Strumieniu."), go: "Halted Stream Camp" },
      { title: t("The Old One", "Najstarszy"), text: t("One ancient giant stayed behind.", "Jeden prastary olbrzym został."),
        talk: "old", at: "Halted Stream Camp", who: { name: t("An ancient giant", "Prastary olbrzym") }, nodes: {
          a: { say: t("He hums the slow tune and draws in the dirt: a giant, a mammoth, a bell, and a man with a ledger.", "Nuci powolną melodię i rysuje w ziemi: olbrzyma, mamuta, dzwon i człowieka z księgą."),
            opts: [
              { text: t("[Speech] Who is the man with the book?", "[Retoryka] Kim jest człowiek z księgą?"), check: { skill: "Speech", dc: 40, kind: "persuade" }, okFin: "talk", fail: "b" },
              { text: t("[Alteration] Listen to the tune with magic.", "[Przemiana] Wsłuchaj się w melodię magią."), check: { skill: "Alteration", dc: 40 }, okFin: "magic", fail: "b" },
              { text: t("Copy his drawing and take it to town.", "Przerysuj jego rysunek i zabierz do miasta."), fin: "drawing" },
            ] },
          b: { say: t("He just keeps humming. The tune pulls at your feet too, south-east, toward the grey.", "Po prostu nuci dalej. Melodia ciągnie także twoje stopy, na południowy wschód, w stronę szarości."),
            opts: [{ text: t("Then the tune is the trail.", "To melodia jest tropem."), fin: "drawing" }] },
        } },
    ],
    reward: { gold: 80, xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_herd_ledger" }, magic: { flag: "nc_herd_ledger" } },
  });
  NCSIDE.add("sq:arc:last_herd_2", {
    region: "arc", arc: HERD, level: 13, place: "Ashfold Rim Camp",
    after: { q: "sq:arc:last_herd_1", wait: WAIT },
    giver: t("A Rim scout", "Zwiadowca z Krawędzi"),
    name: t("The Bell in the Ash", "Dzwon w popiele"),
    surprise: "the tune is rung on a bell by a Tallyman of the Thousand Debts: the giants' ancestors once borrowed the plains, and the Hollow has come to collect the herd as payment",
    stages: [
      { title: t("Herds at the Rim", "Stada na Krawędzi"), text: t("The giants have stopped at the edge of the Ashfold. Someone is ringing a bell.", "Olbrzymy zatrzymały się na skraju Popieliska. Ktoś dzwoni dzwonem."),
        talk: "start", nodes: {
          a: { say: t("They stand at the chalk line like they're queuing. Every time the bell rings, one walks in and doesn't come out.", "Stoją przy kredowej linii, jakby czekały w kolejce. Za każdym razem, gdy dzwoni dzwon, jeden wchodzi i już nie wychodzi."),
            opts: [{ text: t("Where's the bell?", "Gdzie jest dzwon?"), adv: true }] },
        } },
      { title: t("The Chalk Line", "Kredowa linia"), text: t("Go to the Chalk Fields and find the bell-ringer.", "Idź na Kredowe Pola i znajdź dzwonnika."), go: "Chalk Fields" },
      { title: t("A Debt Collector", "Poborca długów"), text: t("A thin man with a ledger rings the bell. He's polite about it.", "Chudy człowiek z księgą dzwoni dzwonem. Robi to bardzo uprzejmie."),
        talk: "tally", at: "Chalk Fields", who: { name: t("A Tallyman", "Rachmistrz") }, nodes: {
          a: { say: t("Four thousand years ago they borrowed the plains from my master. Interest, you understand. One giant per bell. All above board.", "Cztery tysiące lat temu pożyczyli równiny od mojego pana. Rozumiesz, odsetki. Jeden olbrzym na jeden dzwon. Wszystko zgodnie z umową."),
            opts: [
              { text: t("[Speech] Show me the contract. Every line.", "[Retoryka] Pokaż mi umowę. Każdą linijkę."), check: { skill: "Speech", dc: 50 }, okFin: "talk", fail: "b" },
              { text: t("[Pickpocket] Take the bell's clapper.", "[Kieszonkostwo] Zabierz serce dzwonu."), check: { skill: "Pickpocket", dc: 45 }, okFin: "sneak", fail: "b" },
              { text: t("Stop ringing.", "Przestań dzwonić."), go: "b" },
            ] },
          b: { say: t("He smiles, closes the ledger and walks backwards into the grey. \"The herd-taker will finish my count. Halted Stream, at dusk.\"", "Uśmiecha się, zamyka księgę i cofa się w szarość. „Poborca stad dokończy rachunek. Stojący Strumień, o zmierzchu.”"),
            opts: [{ text: t("Then I'll be there first.", "To będę tam pierwszy."), fin: "chased" }] },
        } },
    ],
    reward: { gold: 100 },
    ways: { talk: { xp: ["Speech", 50] }, sneak: { xp: ["Pickpocket", 50] } },
  });
  NCSIDE.add("sq:arc:last_herd_3", {
    region: "arc", arc: HERD, level: 14, place: "Whiterun",
    after: { q: "sq:arc:last_herd_2", wait: WAIT },
    giver: t("Brann the farmhand", "Brann, parobek"),
    name: t("Herd-Taker", "Poborca stad"),
    surprise: "the herd-taker has made a home in the giants' own camp, wearing their ancestors' bones; when it falls, the giants turn around, and one of them gives you its herdstone",
    stages: [
      { title: t("Dusk at Halted Stream", "Zmierzch nad Wstrzymanym Strumieniem"), text: t("Brann saw something in the old giant camp, wearing bones.", "Brann widział coś w starym obozie olbrzymów, ubranego w kości."),
        talk: "start", nodes: {
          a: { say: t("It's in the camp now. Tall as two giants, made of tally-stones. It's counting.", "Teraz siedzi w obozie. Wysokie na dwóch olbrzymów, z kamieni do liczenia. Liczy."),
            opts: [{ text: t("Then it counts me next.", "To niech policzy teraz mnie."), adv: true }] },
        } },
      { title: t("Break the Count", "Przerwij rachunek"), text: t("Defeat the herd-taker at Halted Stream Camp.", "Pokonaj poborcę stad w Obozie przy Stojącym Strumieniu."), clear: "Halted Stream Camp",
        boss: { name: t("The Herd-Taker", "Poborca Stad"), hollow: "tallyman", prof: "ncb_arc_tallyman", hp: 1.6, dmg: 1.05,
          ep: t("Herd-Taker of the Thousand Debts", "Poborca Stad Tysiąca Długów"),
          text: t("A thing of tally-stones and giant bones rings its bell. Every ring is a number. One of them is you.", "Stwór z kamieni rachunkowych i kości olbrzymów dzwoni dzwonem. Każde uderzenie to liczba. Jedna z nich to ty.") } },
      { title: t("The Herd Turns Around", "Stado zawraca"), text: t("Tell Brann it's over.", "Powiedz Brannowi, że po wszystkim."),
        talk: "end", nodes: {
          a: { say: t("They're coming back! Slow as hills. One stopped by the fence and left this. It's warm.", "Wracają! Powoli jak wzgórza. Jeden zatrzymał się przy płocie i zostawił to. Jest ciepłe."),
            opts: [{ text: t("Keep the cows inside a while.", "Potrzymaj krowy przez jakiś czas w oborze."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_arc_herdstone", name: t("Herdstone", "Kamień Stada"), cat: "trophy", value: 2200, weight: 2,
      desc: t("A giant's herdstone, given freely. Giants and mammoths know you as a friend, and big hits land a little softer.", "Kamień stada olbrzymów, dany z własnej woli. Olbrzymy i mamuty znają cię jako przyjaciela, a ciężkie ciosy lądują trochę łagodniej."),
      pfx: [["in", -0.04, {}]], on: [{ ev: "block", ch: 0.3, do: { sp: 10 } }, { ev: "turn", ch: 0.1, do: { guard: 1 } }] }],
    reward: { gold: 250, items: ["tk_arc_herdstone"], flag: "nc_giant_friend" },
  });

  // ================================================================ BRIAR AND BONE (hagravens & Forsworn) — the Reach
  const BRIAR = t("Briar and Bone", "Ciernie i kość");
  A("npc-arc-forsworn-girl", "A young Forsworn scout with a briar crown and a bandaged hand, hiding behind Markarth's rocks, fierce and scared");
  NCSIDE.add("sq:arc:briar_1", {
    region: "arc", arc: BRIAR, level: 14, place: "Markarth", art: "npc-arc-forsworn-girl",
    giver: t("Seyla, a Forsworn scout", "Seyla, zwiadowczyni Wiarołomnych"),
    name: t("A Forsworn Asks", "Wiarołomna prosi"),
    surprise: "a Forsworn comes to Markarth asking the hated Nords for help: the hagravens have started feeding her people to the Gnawing King, one heart at a time",
    stages: [
      { title: t("An Enemy at the Gate", "Wróg u bramy"), text: t("A Forsworn girl hides by Markarth's gate and won't talk to guards.", "Dziewczyna z Wiarołomnych ukrywa się przy bramie Markartu i nie chce rozmawiać ze strażą."),
        talk: "start", nodes: {
          a: { say: t("Don't call the guards. I'd rather die than ask a Nord for help. So I'm asking you. Are you a Nord?", "Nie wołaj straży. Wolałabym umrzeć, niż prosić Norda o pomoc. Więc proszę ciebie. Jesteś Nordem?"),
            opts: [{ text: t("Does it matter?", "To ma znaczenie?"), go: "b" }, { text: t("What do you need?", "Czego potrzebujesz?"), go: "b" }] },
          b: { say: t("The Matron of Hag Rock takes our hearts and gives us briars. Then she sends the hearts somewhere. To feed something.", "Matrona z Babiej Skały zabiera nam serca i daje ciernie. Potem gdzieś te serca wysyła. Żeby coś nakarmić."),
            opts: [{ text: t("Show me.", "Pokaż mi."), adv: true }, { text: t("Not my war.", "To nie moja wojna."), end: true }] },
        } },
      { title: t("Hag Rock", "Babia Skała"), text: t("Scout Hag Rock Redoubt with Seyla.", "Zbadaj z Seylą Redutę Babiej Skały."), go: "Hag Rock Redoubt" },
      { title: t("The Heart Road", "Droga serc"), text: t("Watch what the hagravens do with the hearts.", "Zobacz, co kruczyce robią z sercami."),
        talk: "watch", at: "Hag Rock Redoubt", who: { name: t("Seyla, the scout", "Seyla, zwiadowczyni") }, nodes: {
          a: { say: t("Look. Jars, hearts inside, on a cart. Going south. To the old mine where the rock eats.", "Patrz. Słoje, w środku serca, na wozie. Jadą na południe. Do starej kopalni, gdzie skała je."),
            opts: [
              { text: t("[Sneak] Follow the cart.", "[Skradanie] Idź za wozem."), check: { skill: "Sneak", dc: 40 }, okFin: "sneak", fail: "b" },
              { text: t("[Archery] Shoot the cart's driver.", "[Łucznictwo] Zestrzel woźnicę."), check: { skill: "Archery", dc: 40 }, okFin: "fight", fail: "b" },
              { text: t("Free the hearts now.", "Uwolnij serca teraz."), go: "b" },
            ] },
          b: { say: t("A hagraven shrieks. Seyla drags you down behind a rock. \"Not today. But we know the road now.\"", "Kruczyca wrzeszczy. Seyla ściąga cię za skałę. „Nie dziś. Ale teraz znamy drogę.”"),
            opts: [{ text: t("We know the road.", "Znamy drogę."), fin: "seen" }] },
        } },
    ],
    reward: { gold: 90, xp: ["Sneak", 30] },
  });
  NCSIDE.add("sq:arc:briar_2", {
    region: "arc", arc: BRIAR, level: 15, place: "Markarth", art: "npc-arc-forsworn-girl",
    after: { q: "sq:arc:briar_1", wait: WAIT },
    giver: t("Seyla, the scout", "Seyla, zwiadowczyni"),
    name: t("Hearts in Jars", "Serca w słojach"),
    surprise: "the hearts aren't eaten; they're kept, beating, so the Gnawing King can taste them forever; one jar is labelled with Seyla's brother's name, and it's still beating",
    stages: [
      { title: t("The Jar Cart", "Wóz ze słojami"), text: t("Seyla wants to raid the next heart cart.", "Seyla chce napaść na następny wóz z sercami."),
        talk: "start", nodes: {
          a: { say: t("My brother's heart was on the last cart. If it still beats, I want it back.", "Na ostatnim wozie było serce mojego brata. Jeśli jeszcze bije, chcę je odzyskać."),
            opts: [{ text: t("Then we raid.", "To napadamy."), adv: true }] },
        } },
      { title: t("Raid the Redoubt", "Napad na redutę"), text: t("Clear Hag's End, where the jars are stored.", "Oczyść Koniec Wiedźmy, gdzie składują słoje."), clear: "Hag's End" },
      { title: t("A Beating Jar", "Bijący słój"), text: t("One jar has a name on it.", "Na jednym słoju jest imię."),
        talk: "jar", who: { name: t("Seyla, the scout", "Seyla, zwiadowczyni") }, nodes: {
          a: { say: t("It's him. It's still beating. If I put it back in him, he'll wake up as he was. If I don't, the briar stays.", "To on. Wciąż bije. Jeśli włożę mu je z powrotem, obudzi się taki, jaki był. Jeśli nie, cierń zostanie."),
            opts: [
              { text: t("[Restoration] I'll help you put it back.", "[Przywracanie] Pomogę ci włożyć je z powrotem."), check: { skill: "Restoration", dc: 50 }, okFin: "healed", fail: "b" },
              { text: t("[Alchemy] Keep it beating until we find a healer.", "[Alchemia] Utrzymaj je przy życiu, dopóki nie znajdziemy uzdrowiciela."), check: { skill: "Alchemy", dc: 45 }, okFin: "kept", fail: "b" },
              { text: t("Take it to the Matron and make her undo it.", "Zanieś je do Matrony i zmuś ją, żeby to odwróciła."), go: "b" },
            ] },
          b: { say: t("Seyla wraps the jar in her cloak. \"The Matron made the briar. The Matron can unmake it. Hag Rock. Tonight.\"", "Seyla owija słój płaszczem. „Matrona zrobiła cierń. Matrona może go odczynić. Babia Skała. Dziś w nocy.”"),
            opts: [{ text: t("Tonight.", "Dziś w nocy."), fin: "matron" }] },
        } },
    ],
    reward: { gold: 120 },
    ways: { healed: { xp: ["Restoration", 50], flag: "nc_briar_brother" }, kept: { xp: ["Alchemy", 50] } },
  });
  NCSIDE.add("sq:arc:briar_3", {
    region: "arc", arc: BRIAR, level: 16, place: "Markarth", art: "npc-arc-forsworn-girl",
    after: { q: "sq:arc:briar_2", wait: WAIT },
    giver: t("Seyla, the scout", "Seyla, zwiadowczyni"),
    name: t("The Matron's Feast", "Uczta Matrony"),
    surprise: "the Matron isn't serving the Gnawing King; she's starving him: every heart she keeps is one he can't eat. She dies thinking she was the hero",
    stages: [
      { title: t("The Last Night", "Ostatnia noc"), text: t("Seyla is ready to face the Matron.", "Seyla jest gotowa stanąć przed Matroną."),
        talk: "start", nodes: {
          a: { say: t("No more carts. No more briars. Will you come?", "Koniec wozów. Koniec cierni. Pójdziesz ze mną?"),
            opts: [{ text: t("Always.", "Zawsze."), adv: true }] },
        } },
      { title: t("The Briar Feast", "Cierniowa uczta"), text: t("Defeat Matron Crowskin at Hag Rock Redoubt.", "Pokonaj Matronę Kruczaskórę w Reducie Babiej Skały."), clear: "Hag Rock Redoubt",
        boss: { name: t("Matron Crowskin", "Matrona Kruczaskóra"), foe: "hagraven", prof: "ncb_arc_matron", hp: 1.45, dmg: 0.95,
          ep: t("Matron of the Briar Feast", "Matrona Cierniowej Uczty"),
          text: t("She sits at a table of hearts. \"I kept them from HIM, you fool. Who keeps them now?\"", "Siedzi przy stole z sercami. „Chroniłam je przed NIM, głupcze. Kto je teraz przechowa?”") } },
      { title: t("Who Keeps the Hearts", "Kto przechowa serca"), text: t("Decide what to do with the jars, with Seyla.", "Zdecyduj z Seylą, co zrobić ze słojami."),
        talk: "end", at: "Hag Rock Redoubt", who: { name: t("Seyla, the scout", "Seyla, zwiadowczyni") }, nodes: {
          a: { say: t("Hundreds of jars. Still beating. Bury them in the Reach, and the Gnawing King starves. Or give them back, and he eats.", "Setki słojów. Wciąż biją. Zakopiemy je w Pograniczu, a Gryzący Król będzie głodował. Albo oddamy je i będzie jadł."),
            opts: [
              { text: t("Bury them deep. Every one.", "Zakop je głęboko. Każdy."), fin: "buried" },
              { text: t("[Restoration] Give back the ones we can heal, bury the rest.", "[Przywracanie] Oddaj te, które da się uleczyć, resztę zakop."), check: { skill: "Restoration", dc: 50 }, okFin: "healed", failFin: "buried" },
            ] },
        } },
    ],
    trinkets: [{ id: "tk_arc_hagtalon", name: t("Hagraven Talon", "Szpon kruczycy"), cat: "trophy", value: 2400, weight: 0.3,
      desc: t("The Matron's last claw. It still wants to keep something. Your spells cut deeper and sometimes come back to you.", "Ostatni szpon Matrony. Wciąż chce coś zatrzymać. Twoje czary tną głębiej i czasem wracają do ciebie."),
      pfx: [["out", 0.08, { magic: 1 }]], on: [{ ev: "cast", ch: 0.2, do: { mp: 10 } }, { ev: "kill", ch: 0.5, do: { healPct: 0.05 } }] }],
    reward: { gold: 260, items: ["tk_arc_hagtalon"], flag: "nc_forsworn_friend" },
  });

  // ================================================================ MOON DEBTS (werewolves) — Falkreath
  const MOON = t("Moon Debts", "Księżycowe długi");
  A("npc-arc-moon-hunter", "A haggard hunter in Falkreath with claw scars on his forearm and a ledger page nailed to his door");
  NCSIDE.add("sq:arc:moon_1", {
    region: "arc", arc: MOON, level: 14, place: "Falkreath", art: "npc-arc-moon-hunter",
    giver: t("Asbjorn the hunter", "Asbjorn, myśliwy"),
    name: t("Bitten, With Interest", "Ugryziony, z odsetkami"),
    surprise: "every werewolf in Falkreath got a bill the morning after their first change; the beast-blood was a loan, and Morrowane's clerks have started to collect",
    stages: [
      { title: t("A Bill for a Bite", "Rachunek za ugryzienie"), text: t("A Falkreath hunter got a strange letter after a full moon.", "Myśliwy z Falkreath dostał dziwny list po pełni."),
        talk: "start", nodes: {
          a: { say: t("\"For one curse of the moon, lent in good faith: payment due.\" Who sends a bill for being bitten?", "„Za jedną klątwę księżyca, pożyczoną w dobrej wierze: termin płatności.” Kto wysyła rachunek za ugryzienie?"),
            opts: [{ text: t("Who bit you?", "Kto cię ugryzł?"), go: "b" }, { text: t("[Speech] You're a werewolf, aren't you?", "[Retoryka] Jesteś wilkołakiem, prawda?"), check: { skill: "Speech", dc: 30 }, ok: "b", fail: "b" }] },
          b: { say: t("Doesn't matter. There are more of us. All with bills. Glenmoril's witches know who's collecting.", "Nieważne. Jest nas więcej. Wszyscy z rachunkami. Wiedźmy z Glenmoril wiedzą, kto ściąga długi."),
            opts: [{ text: t("Then I'll ask the witches.", "To zapytam wiedźmy."), adv: true }] },
        } },
      { title: t("The Witches of Glenmoril", "Wiedźmy z Glenmoril"), text: t("Go to Glenmoril Coven.", "Idź do Sabatu Mrocznej Doliny."), go: "Glenmoril Coven" },
      { title: t("Who Holds the Debt", "Kto trzyma dług"), text: t("The witches will talk, for a price.", "Wiedźmy będą mówić, za opłatą."),
        talk: "witch", at: "Glenmoril Coven", who: { name: t("A Glenmoril witch", "Wiedźma z Glenmoril") }, nodes: {
          a: { say: t("We sold the moon to a clerk with no eyes, long ago. He pays well. Now he collects. What will you pay to know his name?", "Dawno temu sprzedałyśmy księżyc urzędnikowi bez oczu. Dobrze płaci. Teraz ściąga długi. Ile zapłacisz, żeby poznać jego imię?"),
            opts: [
              { text: t("[Speech] Nothing. You're in his ledger too.", "[Retoryka] Nic. Wy też jesteście w jego księdze."), check: { skill: "Speech", dc: 50, kind: "intimidate" }, okFin: "talk", fail: "b" },
              { text: t("Pay 150 gold.", "Zapłać 150 sztuk złota."), if: { gold: 150 }, do: [{ gold: -150 }], fin: "paid" },
              { text: t("I'll find out myself.", "Sam się dowiem."), go: "b" },
            ] },
          b: { say: t("The witch cackles. \"Then follow the howls in Bloated Man's Grotto. The debtors gather there to pay.\"", "Wiedźma rechocze. „To idź za wyciem do Groty Opuchlaka. Tam zbierają się dłużnicy, żeby płacić.”"),
            opts: [{ text: t("I will.", "Pójdę."), fin: "howls" }] },
        } },
    ],
    reward: { gold: 80 },
    ways: { talk: { xp: ["Speech", 40] } },
  });
  NCSIDE.add("sq:arc:moon_2", {
    region: "arc", arc: MOON, level: 15, place: "Falkreath", art: "npc-arc-moon-hunter",
    after: { q: "sq:arc:moon_1", wait: WAIT },
    giver: t("Asbjorn the hunter", "Asbjorn, myśliwy"),
    name: t("Payment in Moonlight", "Zapłata w blasku księżyca"),
    surprise: "the debtors don't pay in gold; they pay with memories of being human, one per moon, until only the wolf is left",
    stages: [
      { title: t("The Grotto Howls", "Grota wyje"), text: t("Asbjorn is going to the grotto to pay. He wants a witness.", "Asbjorn idzie do groty zapłacić. Chce mieć świadka."),
        talk: "start", nodes: {
          a: { say: t("I forgot my mother's face last moon. I won't forget my daughter's. Come with me. Stop me if I go in.", "W ostatnią pełnię zapomniałem twarzy matki. Nie zapomnę twarzy córki. Chodź ze mną. Zatrzymaj mnie, jeśli tam wejdę."),
            opts: [{ text: t("I'll stop you.", "Zatrzymam cię."), adv: true }] },
        } },
      { title: t("The Paying Place", "Miejsce zapłaty"), text: t("Clear the debt-hounds out of Bloated Man's Grotto.", "Wypędź psy dłużne z Groty Opuchlaka."), clear: "Bloated Man's Grotto" },
      { title: t("Kept Faces", "Zachowane twarze"), text: t("The grotto is full of faces, glowing in jars.", "Grota jest pełna twarzy świecących w słojach."),
        talk: "faces", at: "Bloated Man's Grotto", who: { name: t("Asbjorn", "Asbjorn") }, nodes: {
          a: { say: t("Mother. That's my mother's face. In a jar. Can we… can I have it back?", "Mama. To twarz mojej matki. W słoju. Czy możemy… czy mogę ją odzyskać?"),
            opts: [
              { text: t("[Enchanting] Break the binding without breaking the memory.", "[Zaklinanie] Złam więź, nie łamiąc wspomnienia."), check: { skill: "Enchanting", dc: 45 }, okFin: "returned", fail: "b" },
              { text: t("Take the jar with us. We'll find a way.", "Zabierz słój ze sobą. Znajdziemy sposób."), go: "b" },
            ] },
          b: { say: t("The jar hums. A clerk's voice echoes from the dark: \"Theft from the ledger. Noted. I'll collect in person.\"", "Słój brzęczy. Z ciemności dobiega głos urzędnika: „Kradzież z księgi. Odnotowano. Odbiorę osobiście.”"),
            opts: [{ text: t("Let him come.", "Niech przyjdzie."), fin: "noted" }] },
        } },
    ],
    reward: { gold: 110 },
    ways: { returned: { xp: ["Enchanting", 50] } },
  });
  NCSIDE.add("sq:arc:moon_3", {
    region: "arc", arc: MOON, level: 16, place: "Falkreath", art: "npc-arc-moon-hunter",
    after: { q: "sq:arc:moon_2", wait: WAIT },
    giver: t("Asbjorn the hunter", "Asbjorn, myśliwy"),
    name: t("The Moon-Clerk", "Urzędnik Księżyca"),
    surprise: "beating the clerk cancels the debt, but also the curse's 'gift': you choose to cure Falkreath's werewolves, or to keep the moon-bound strength for yourself, debt-free",
    stages: [
      { title: t("He Comes to Collect", "Przychodzi po swoje"), text: t("The Moon-Clerk has come in person, to Pinewatch.", "Urzędnik Księżyca przyszedł osobiście, do Sosnowej Strażnicy."),
        talk: "start", nodes: {
          a: { say: t("He's at Pinewatch. No eyes, a pen made of a wolf's tooth. He wants all of us tonight.", "Jest w Sosnowej Strażnicy. Bez oczu, z piórem z wilczego kła. Chce nas wszystkich dziś w nocy."),
            opts: [{ text: t("He gets me.", "Dostanie mnie."), adv: true }] },
        } },
      { title: t("Close the Account", "Zamknij rachunek"), text: t("Defeat the Moon-Clerk at Pinewatch.", "Pokonaj Urzędnika Księżyca w Sosnowej Strażnicy."), clear: "Pinewatch",
        boss: { name: t("The Moon-Clerk", "Urzędnik Księżyca"), hollow: "debt_hound", prof: "ncb_arc_moonclerk", hp: 1.9, dmg: 1.15,
          ep: t("Clerk of the Moon-Debt", "Urzędnik Księżycowego Długu"),
          text: t("A clerk with no eyes and a wolf's grin opens his ledger to your page.", "Urzędnik bez oczu i z wilczym uśmiechem otwiera księgę na twojej stronie.") } },
      { title: t("Debt-Free", "Bez długów"), text: t("The ledger lies open. Decide what the moon is worth.", "Księga leży otwarta. Zdecyduj, ile wart jest księżyc."),
        talk: "end", who: { name: t("The open ledger", "Otwarta księga") }, nodes: {
          a: { say: t("Every werewolf in Falkreath is on these pages. Tear them out, and the curse ends. Sign your own, and the strength is yours, paid in full.", "Każdy wilkołak z Falkreath jest na tych stronach. Wyrwij je, a klątwa się skończy. Podpisz swoją, a siła będzie twoja, spłacona w całości."),
            opts: [
              { text: t("Tear out every page. Cure them all.", "Wyrwij każdą stronę. Ulecz wszystkich."), fin: "cure" },
              { text: t("Sign your page. Keep the moon.", "Podpisz swoją stronę. Zatrzymaj księżyc."), fin: "moonbound" },
            ] },
        } },
    ],
    trinkets: [{ id: "tk_arc_moonbound", name: t("Moon-Bound Fang", "Kieł Związany z Księżycem"), cat: "trophy", value: 2300, weight: 0.2,
      desc: t("Paid in full. The beast's strength without the beast's debt: harder blows, and wounds that close.", "Spłacone w całości. Siła bestii bez długu bestii: mocniejsze ciosy i rany, które się zamykają."),
      pfx: [["out", 0.06, {}]], on: [{ ev: "hit", ch: 0.15, do: { healPct: 0.03 } }, { ev: "kill", ch: 0.4, do: { sp: 15 } }] },
      { id: "tk_arc_moonledger", name: t("Torn Ledger Page", "Wyrwana strona z księgi"), cat: "keepsake", value: 1200, weight: 0.1,
      desc: t("The last page of the Moon-Clerk's ledger, with your name crossed out. Debts slide off you.", "Ostatnia strona z księgi Urzędnika Księżyca, z twoim przekreślonym imieniem. Długi się ciebie nie trzymają."),
      pfx: [["price", 0.06, {}]], on: [{ ev: "turn", ch: 0.15, do: { healPct: 0.03 } }] }],
    reward: { gold: 240 },
    ways: { cure: { items: ["tk_arc_moonledger"], flag: "nc_moon_cured" }, moonbound: { items: ["tk_arc_moonbound"], flag: "nc_moon_bound" } },
  });

  // ================================================================ THIRST LEDGER (vampires) — Hjaalmarch
  const THIRST = t("Thirst Ledger", "Księga Pragnienia");
  A("npc-arc-vampire-steward", "A nervous vampire steward in an old-fashioned coat with a quill behind his ear, clutching an enormous ledger, in Morthal's fog");
  NCSIDE.add("sq:arc:thirst_1", {
    region: "arc", arc: THIRST, level: 16, place: "Morthal", art: "npc-arc-vampire-steward",
    giver: t("Ivo, a vampire steward", "Ivo, wampirzy rządca"),
    name: t("A Vampire in Debt", "Wampir w długach"),
    surprise: "a vampire walks into Morthal asking for a loan; his whole court is in debt to Morrowane, and if they can't pay, the debt-clerks will take the blood of every village they ever fed on",
    stages: [
      { title: t("A Polite Vampire", "Uprzejmy wampir"), text: t("A vampire asks Morthal's people for a loan. They're too surprised to run.", "Wampir prosi mieszkańców miasteczka Morthal o pożyczkę. Są zbyt zaskoczeni, żeby uciec."),
        talk: "start", nodes: {
          a: { say: t("I'm not here to bite. I'm here to borrow. My Count owes a… creditor. If we don't pay, he collects from everyone we ever drank from.", "Nie przyszedłem gryźć. Przyszedłem pożyczyć. Mój hrabia jest winien… wierzycielowi. Jeśli nie zapłacimy, ściągnie dług od każdego, z kogo kiedykolwiek piliśmy."),
            opts: [{ text: t("Everyone you drank from?", "Od każdego, z kogo piliście?"), go: "b" }, { text: t("[Speech] Why should Morthal care?", "[Retoryka] Czemu Morthal miałoby to obchodzić?"), check: { skill: "Speech", dc: 30 }, ok: "b", fail: "b" }] },
          b: { say: t("Half of Morthal. Your grandmothers. They'd sicken, all at once. Look at the ledger. Movarth's Lair. Please.", "Pół miasteczka. Wasze babcie. Zachorowałyby wszystkie naraz. Spójrz na księgę. Leże Movartha. Proszę."),
            opts: [{ text: t("Show me the ledger.", "Pokaż mi księgę."), adv: true }, { text: t("Pay your own debts.", "Spłacaj swoje długi sam."), end: true }] },
        } },
      { title: t("The Count's Books", "Księgi hrabiego"), text: t("Go to Movarth's Lair and read the court's ledger.", "Idź do Leża Morveka i przeczytaj księgę dworu."), go: "Movarth's Lair" },
      { title: t("Red Ink", "Czerwony atrament"), text: t("The ledger is written in blood. It doesn't add up.", "Księga jest zapisana krwią. Rachunki się nie zgadzają."),
        talk: "books", at: "Movarth's Lair", who: { name: t("The Count's ledger", "Księga hrabiego") }, nodes: {
          a: { say: t("Every page adds the same debt twice. Someone has been padding the bill for three hundred years.", "Na każdej stronie ten sam dług dodano dwa razy. Ktoś przez trzysta lat zawyżał rachunek."),
            opts: [
              { text: t("[Speech] Ivo, who keeps the books?", "[Retoryka] Ivo, kto prowadzi księgi?"), check: { skill: "Speech", dc: 40 }, okFin: "talk", fail: "b" },
              { text: t("[Lockpicking] The ledger has a hidden back cover.", "[Otwieranie zamków] Księga ma ukrytą tylną okładkę."), check: { skill: "Lockpicking", dc: 40 }, okFin: "found", fail: "b" },
              { text: t("Take the ledger to Morthal's Jarl.", "Zanieś księgę jarlowi miasteczka Morthal."), go: "b" },
            ] },
          b: { say: t("Ivo goes white, whiter than usual. \"The Count keeps them himself. He's been paying Morrowane with OUR blood and keeping the rest.\"", "Ivo blednie, bardziej niż zwykle. „Hrabia prowadzi je sam. Płacił Morrowane'owi NASZĄ krwią, a resztę zatrzymywał.”"),
            opts: [{ text: t("Then the Count is the thief.", "To hrabia jest złodziejem."), fin: "found" }] },
        } },
    ],
    reward: { gold: 100, xp: ["Speech", 30] },
  });
  NCSIDE.add("sq:arc:thirst_2", {
    region: "arc", arc: THIRST, level: 17, place: "Morthal", art: "npc-arc-vampire-steward",
    after: { q: "sq:arc:thirst_1", wait: WAIT },
    giver: t("Ivo, a vampire steward", "Ivo, wampirzy rządca"),
    name: t("Creditors", "Wierzyciele"),
    surprise: "Morrowane's debt-clerks arrive early; Ivo offers his own blood to buy you time, and the clerks happily accept it as a down payment",
    stages: [
      { title: t("They're Early", "Przyszli wcześniej"), text: t("The debt-clerks have reached Rannveig's Fast before the Count could run.", "Urzędnicy od długów dotarli do Postu Ragny, zanim hrabia zdążył uciec."),
        talk: "start", nodes: {
          a: { say: t("They took the Fast. The Count is gone. They'll start on Morthal tonight unless someone settles the account.", "Zajęli Post. Hrabia zniknął. Dziś w nocy zaczną od miasteczka Morthal, jeśli nikt nie ureguluje rachunku."),
            opts: [{ text: t("I'll settle it.", "Ja go ureguluję."), adv: true }] },
        } },
      { title: t("Settle Accounts", "Uregulowanie rachunków"), text: t("Clear the debt-clerks out of Rannveig's Fast.", "Wypędź urzędników od długów z Postu Ragny."), clear: "Rannveig's Fast" },
      { title: t("Ivo's Offer", "Oferta Ivo"), text: t("Ivo has done something brave and stupid.", "Ivo zrobił coś odważnego i głupiego."),
        talk: "ivo", who: { name: t("Ivo the steward", "Ivo, rządca") }, nodes: {
          a: { say: t("I gave them my blood as a down payment. All of it, nearly. It bought a week. I'm… a bit faint.", "Dałem im swoją krew jako zaliczkę. Prawie całą. Kupiło to tydzień. Jestem… trochę słaby."),
            opts: [
              { text: t("[Restoration] Hold still. This will sting, being a vampire.", "[Przywracanie] Nie ruszaj się. Będzie piekło, w końcu jesteś wampirem."), check: { skill: "Restoration", dc: 45 }, okFin: "saved", fail: "b" },
              { text: t("[Alchemy] Drink this. It's not blood, but close.", "[Alchemia] Wypij to. To nie krew, ale blisko."), check: { skill: "Alchemy", dc: 40 }, okFin: "saved", fail: "b" },
              { text: t("Rest. I'll find the Count.", "Odpocznij. Znajdę hrabiego."), go: "b" },
            ] },
          b: { say: t("He smiles weakly. \"The Count went to the Bloodlet Throne. His throne. Make him pay, for once.\"", "Uśmiecha się słabo. „Hrabia poszedł do Tronu Rozlanej Krwi. Swojego tronu. Niech choć raz zapłaci.”"),
            opts: [{ text: t("He'll pay.", "Zapłaci."), fin: "hunt" }] },
        } },
    ],
    reward: { gold: 130 },
    ways: { saved: { flag: "nc_ivo_lives" } },
  });
  NCSIDE.add("sq:arc:thirst_3", {
    region: "arc", arc: THIRST, level: 18, place: "Morthal", art: "npc-arc-vampire-steward",
    after: { q: "sq:arc:thirst_2", wait: WAIT },
    giver: t("Ivo, a vampire steward", "Ivo, wampirzy rządca"),
    name: t("The Unpaid Count", "Niespłacony hrabia"),
    surprise: "the Count planned to pay the whole debt with Morthal and flee to the Far-North; the ledger's last page is the Count's own blood-contract, and Ivo can sign it closed once he falls",
    stages: [
      { title: t("To the Bloodlet Throne", "Do Krwawego Tronu"), text: t("Ivo tells you where the Count is hiding.", "Ivo mówi, gdzie ukrywa się hrabia."),
        talk: "start", nodes: {
          a: { say: t("Falkreath's Bloodlet Throne. He'll have every thrall he owns. And he won't be polite. He's never been polite.", "Tron Rozlanej Krwi w Gravenholcie. Będzie miał wszystkich swoich niewolników. I nie będzie uprzejmy. Nigdy nie był."),
            opts: [{ text: t("Neither am I, today.", "Ja dziś też nie."), adv: true }] },
        } },
      { title: t("The Count Must Pay", "Hrabia musi zapłacić"), text: t("Defeat Count Velmar at the Bloodlet Throne.", "Pokonaj hrabiego Velmara przy Krwawym Tronie."), clear: "Bloodlet Throne",
        boss: { name: t("Count Velmar the Unpaid", "Hrabia Velmar Niespłacony"), foe: "master", prof: "ncb_arc_count", hp: 1.0, dmg: 0.56,
          ep: t("Count of the Unpaid Court", "Hrabia Niespłaconego Dworu"),
          text: t("The Count sits with an open ledger and a pen dipped in your neighbour's blood. \"You're late. Interest is due.\"", "Hrabia siedzi z otwartą księgą i piórem zanurzonym we krwi twojego sąsiada. „Spóźniłeś się. Należą się odsetki.”") } },
      { title: t("Paid in Full", "Spłacone w całości"), text: t("Bring the Count's ledger to Ivo.", "Zanieś księgę hrabiego Ivo."),
        talk: "end", nodes: {
          a: { say: t("He signs the last line with a shaking hand. \"Paid in full. Morthal owes nothing. Here, the Count's quill. It writes what is owed to YOU.\"", "Podpisuje ostatnią linijkę drżącą ręką. „Spłacone w całości. Morthal nic nie jest winne. Masz, pióro hrabiego. Zapisuje, co jest winne TOBIE.”"),
            opts: [{ text: t("Rest easy, Ivo.", "Odpocznij spokojnie, Ivo."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_arc_sanguinequill", name: t("Sanguine Quill", "Krwawe pióro"), cat: "artifact", value: 2500, weight: 0.1,
      desc: t("The Count's quill. It writes in blood what the world owes you: every wound you deal pays a little back.", "Pióro hrabiego. Krwią zapisuje, co świat jest ci winien: każda zadana rana trochę ci oddaje."),
      on: [{ ev: "hit", ch: 0.3, do: { healPct: 0.03 } }, { ev: "kill", ch: 0.6, do: { mp: 12, sp: 12 } }] }],
    reward: { gold: 280, items: ["tk_arc_sanguinequill"] },
  });
})();
