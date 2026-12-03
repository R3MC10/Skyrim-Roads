/* nc_side_comps.js: companion recruit quests + companion arcs, on the NCSIDE engine (nc_side.js). [OURS, new campaign, HIDDEN]
   CAMPAIGN2.md §7.1 + §10.3: #46 Gunnhild's Village, #90 Mirri's Brother, #95 The Leaving Feast, #96 Frozen Crew,
   #105 Chalk Marks, #108 Arnbjorn's Lock, Grima's Lodge chain ("Three Bites"), Elspeth's duel ("The Masked Duelist",
   rival first), and the companion arc "Kaskar's Kin" (§10.4; after Kaskar's own saga). Hrolf has no quest: he's hidden
   in Yngol Barrow, and his saga is "Hrolf's Wedding" (nc_comps_more.js). Each quest ends by setting the flag the
   companion's recruit waits for (`reward.flag`), so the companion can then be met where the quest ended.
   Every quest has a surprise; EN + PL side by side; ids "sq:comp:*" so the region batches' tests stay their own. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_comps.js (recruit quest talk portrait)" }); } catch (e) { /* list only */ } };
  const reg = (r) => (S) => (typeof COMPANIONS !== "undefined" && COMPANIONS.regOpen ? COMPANIONS.regOpen(S, r) : false);

  // ---------------------------------------------------------------- Grima: Three Bites (Lodge chain)
  NCSIDE.add("sq:comp:three_bites", {
    region: "eastmarch", level: 10, place: "Kynesgrove", art: "comp-nc_grima",
    giver: t("Grima Thrice-Bitten", "Grima Trzykroć Pogryziona"),
    name: t("Three Bites", "Trzy ugryzienia"),
    surprise: "the troll Grima 'wants to test you on' is the hunt she couldn't finish alone since her mentor died: the test was for her, not you",
    stages: [
      { title: t("A Lodge Test", "Próba Loży"), text: t("A grinning Orc with eight fingers wants to see if you blink.", "Uśmiechnięta Orczyca z ośmioma palcami chce sprawdzić, czy mrugasz."),
        talk: "start", nodes: {
          a: { say: t("You. New blood. There's a troll in Bonechill Passage that's eaten two Lodge recruits. Kill it and I'll buy you a drink. Die and I'll drink yours.", "Ty. Świeża krew. W Przejściu Szpikowego Mrozu siedzi troll, który zjadł dwóch rekrutów Loży. Zabij go, postawię ci kolejkę. Zgiń, wypiję twoją."),
            opts: [
              { text: t("Just the one troll?", "Tylko jeden troll?"), go: "b" },
              { text: t("[Intimidate] Two recruits? Then send someone who isn't a recruit.", "[Zastrasz] Dwóch rekrutów? To wyślij kogoś, kto nie jest rekrutem."), check: { skill: "Speech", dc: 40, kind: "intimidate" }, ok: "brave", fail: "b" },
              { text: t("Not today.", "Nie dziś."), end: true } ] },
          b: { say: t("Just the one. Big. Ugly. Bites. Don't blink when it stares at you, it hates that.", "Tylko jeden. Duży. Brzydki. Gryzie. Nie mrugaj, kiedy się na ciebie gapi, nie znosi tego."),
            opts: [{ text: t("I'll go.", "Pójdę."), adv: true }] },
          brave: { say: t("Ha! I like you. Fine: I'll come too. Watch my back. Well, my front. The back's fine.", "Ha! Lubię cię. Dobra: idę z tobą. Pilnuj moich pleców. To znaczy przodu. Z plecami wszystko w porządku."),
            opts: [{ text: t("Let's go.", "Chodźmy."), adv: true }] },
        } },
      { title: t("Bonechill Passage", "Przejście Szpikowego Mrozu"), text: t("Clear Bonechill Passage. Don't blink.", "Oczyść Przejście Szpikowego Mrozu. Nie mrugaj."), clear: "Bonechill Passage" },
      { title: t("The Drink", "Kolejka"), text: t("Back to the Lodge for that drink.", "Wróć do Loży po tę kolejkę."),
        talk: "end", at: "Kynesgrove", nodes: {
          a: { say: t("Grima isn't grinning. \"That troll. I tracked it for a year. Every time I got close, I turned back. Since Brokk died I can't finish a big hunt alone. You didn't blink. I did.\"", "Grima się nie uśmiecha. „Ten troll. Tropiłam go przez rok. Za każdym razem, gdy byłam blisko, zawracałam. Odkąd zginął Brokk, nie potrafię sama dokończyć wielkiego polowania. Ty nie mrugnąłeś. Ja tak.”"),
            opts: [
              { text: t("Everyone blinks. Hunt with me.", "Każdy mruga. Poluj ze mną."), fin: "talk" },
              { text: t("Then you owe me two drinks.", "To wisisz mi dwie kolejki."), fin: "joke" } ] },
        } },
    ],
    reward: { gold: 120, flag: "nc_grima_ok", xp: ["Two-Handed", 30] },
    ways: { joke: { gold: 20 } },
  });

  // ---------------------------------------------------------------- #46 Gunnhild's Village
  A("npc-sq-comp-anga", "a confused miller's wife wrapped in a hand-knitted scarf she can't remember getting, at a mill near Dawnstar");
  NCSIDE.add("sq:comp:gunnhild_village", {
    region: "pale", level: 12, place: "Dawnstar", art: "comp-nc_gunnhild",
    giver: t("Old Gunnhild", "Stara Gunnhild"),
    name: t("Gunnhild's Village", "Wioska Gunnhild"),
    surprise: "the village remembers everything Gunnhild ever did (her scarves, recipes, a fixed roof), just not her: they call her 'the scarf ghost' and leave milk out for her",
    stages: [
      { title: t("A Rude Old Woman", "Niegrzeczna staruszka"), text: t("An old woman with a cane wants you to tell her village she exists.", "Staruszka z laską chce, żebyś powiedział jej wiosce, że ona istnieje."),
        talk: "start", nodes: {
          a: { say: t("You. Yes, you, with the face. Walk to Anga's Mill and tell those idiots Gunnhild is alive. They walk past me in the market like I'm a fence post. I've known them since they were in nappies!", "Ty. Tak, ty, z tą twarzą. Idź do Tartaku Asy i powiedz tym idiotom, że Gunnhild żyje. Mijają mnie na targu, jakbym była słupkiem od płotu. Znam ich, odkąd nosili pieluchy!"),
            opts: [
              { text: t("Why don't they know you?", "Czemu cię nie znają?"), go: "b" },
              { text: t("I'll go.", "Pójdę."), adv: true },
              { text: t("Not my business.", "To nie moja sprawa."), end: true } ] },
          b: { say: t("If I knew that, child, I wouldn't be asking a stranger. Something took me out of their heads. Go. And wear a coat, it's cold.", "Gdybym wiedziała, dziecko, nie prosiłabym obcego. Coś wyjęło mnie z ich głów. Idź. I włóż płaszcz, jest zimno."),
            opts: [{ text: t("I'll go.", "Pójdę."), adv: true }] },
        } },
      { title: t("Anga's Mill", "Tartak Asy"), text: t("Go to Anga's Mill and ask about Gunnhild.", "Idź do Tartaku Asy i zapytaj o Gunnhild."),
        talk: "mill", at: "Anga's Mill", nodes: {
          a: { say: t("A miller's wife in a lumpy hand-knitted scarf frowns. \"Gunnhild? No. Nobody by that name. Though... we do have the scarf ghost. Leaves scarves on doorsteps every winter. Fixed our roof once. We leave milk out for her.\"", "Żona młynarza w koślawym szaliku zrobionym na drutach marszczy brwi. „Gunnhild? Nie. Nikt taki. Chociaż... mamy szalikowego ducha. Co zimę zostawia szaliki na progach. Raz naprawił nam dach. Zostawiamy mu mleko.”"),
            opts: [
              { text: t("[Persuade] The ghost is a real woman. She's in Dawnstar. She's furious.", "[Przekonaj] Ten duch to prawdziwa kobieta. Jest w Jutrzence. Jest wściekła."), check: { skill: "Speech", dc: 45, kind: "persuade" }, ok: "ok", fail: "no" },
              { text: t("Who knitted your scarf?", "Kto zrobił ci ten szalik?"), go: "no" } ] },
          ok: { say: t("\"...Furious? That sounds right, somehow. Tell her... tell her the milk's for her. It's always been for her.\"", "„...Wściekła? Jakoś to pasuje. Powiedz jej... powiedz jej, że mleko jest dla niej. Zawsze było dla niej.”"),
            opts: [{ text: t("I'll tell her.", "Powiem jej."), adv: true }] },
          no: { say: t("\"The ghost, I suppose. Lovely ghost. Terrible knitter.\" She smiles at nothing, warmly.", "„Duch, chyba. Kochany duch. Fatalnie dzierga.” Uśmiecha się ciepło do niczego."),
            opts: [{ text: t("Back to Dawnstar.", "Z powrotem do Gwiazdy Zarannej."), adv: true }] },
        } },
      { title: t("The Scarf Ghost", "Szalikowy duch"), text: t("Tell Gunnhild what the village said.", "Powiedz Gunnhild, co mówiła wioska."),
        talk: "end", at: "Dawnstar", nodes: {
          a: { say: t("\"A GHOST? I fixed their roof with these hands! ...They leave milk out? For me?\" She looks away for a long moment. \"Well. Well. I suppose I'm not needed there. Fine. I'm coming with you. Somebody has to tell you to eat.\"", "„DUCH? Naprawiłam im dach tymi rękami! ...Zostawiają mleko? Dla mnie?” Długo patrzy w bok. „No. No. Chyba nie jestem tam potrzebna. Dobra. Idę z tobą. Ktoś musi ci mówić, żebyś jadł.”"),
            opts: [{ text: t("Welcome aboard, Grandmother.", "Witaj na pokładzie, babciu."), fin: "talk" }] },
        } },
    ],
    reward: { gold: 80, flag: "nc_gunnhild_ok", xp: ["Speech", 30] },
  });

  // ---------------------------------------------------------------- #108 Arnbjorn's Lock
  NCSIDE.add("sq:comp:arnbjorn_lock", {
    region: "ashfold", level: 18, place: "Ashfold Rim Camp", art: "comp-nc_arnbjorn",
    giver: t("Arnbjorn the Ashborn", "Arnbjorn Popielny"),
    name: t("Arnbjorn's Lock", "Zamek Arnbjorna"),
    surprise: "Arnbjorn has carried the guilt for years: his lock 'failed' and the gate stayed open. The key in the Vigil's store is tagged NEVER TURNED: the lock never failed; the Vigil chose not to lock it",
    stages: [
      { title: t("The Smith Who Won't Forge", "Kowal, który nie chce kuć"), text: t("A giant smith at the rim camp mends pots and won't make anything new.", "Olbrzymi kowal w obozie na skraju naprawia garnki i nie chce robić niczego nowego."),
        talk: "start", nodes: {
          a: { say: t("I made a lock for the Vigil once. For a gate. The gate stayed open, and Ashwick went into the ash. They keep the key in their old store at Fort Amol. I'd like to hold it. Just once. Before I forge anything ever again.", "Kiedyś zrobiłem zamek dla Czuwania. Do bramy. Brama została otwarta, a Ashwick odszedł w popiół. Trzymają klucz w swoim starym magazynie w Forcie Amol. Chciałbym go potrzymać. Tylko raz. Zanim kiedykolwiek znowu coś wykuję."),
            opts: [
              { text: t("I'll get you the key.", "Przyniosę ci klucz."), adv: true },
              { text: t("[Smithing] Locks don't fail on their own.", "[Kowalstwo] Zamki nie psują się same."), check: { skill: "Smithing", dc: 35 }, ok: "b", fail: "c" },
              { text: t("Not now.", "Nie teraz."), end: true } ] },
          b: { say: t("No. They don't. That's what keeps me up. ...Get me the key and I'll know.", "Nie. Nie psują się. To nie daje mi spać. ...Przynieś mi klucz, to będę wiedział."), opts: [{ text: t("I'll get it.", "Przyniosę go."), adv: true }] },
          c: { say: t("Mine did. Or I did. Get me the key, please.", "Mój się zepsuł. Albo ja. Przynieś mi klucz, proszę."), opts: [{ text: t("I'll get it.", "Przyniosę go."), adv: true }] },
        } },
      { title: t("The Vigil's Store", "Magazyn Czuwania"), text: t("Clear Fort Amol and find the key.", "Oczyść Fort Amol i znajdź klucz."), clear: "Fort Amol" },
      { title: t("Never Turned", "Nigdy nieprzekręcony"), text: t("Bring the key to Arnbjorn.", "Zanieś klucz Arnbjornowi."),
        talk: "end", at: "Ashfold Rim Camp", nodes: {
          a: { say: t("He reads the tag on the key three times. NEVER TURNED. BY ORDER. \"It never failed. They never locked it. They left the gate open on purpose.\" He sits down in the ash. \"I've been sorry for six years for something I didn't do.\"", "Czyta zawieszkę przy kluczu trzy razy. NIGDY NIEPRZEKRĘCONY. Z ROZKAZU. „Nigdy się nie zepsuł. Nigdy go nie zamknęli. Zostawili bramę otwartą celowo.” Siada w popiele. „Przez sześć lat przepraszałem za coś, czego nie zrobiłem.”"),
            opts: [
              { text: t("Then make a lock nobody can leave open.", "To zrób zamek, którego nikt nie zostawi otwartego."), fin: "talk" },
              { text: t("Come with me. Let's find who gave that order.", "Chodź ze mną. Znajdźmy, kto wydał ten rozkaz."), fin: "fight" } ] },
        } },
    ],
    reward: { gold: 150, flag: "nc_arnbjorn_ok", xp: ["Smithing", 40] },
    ways: { fight: { xp: ["One-Handed", 20] } },
  });

  // ---------------------------------------------------------------- Elspeth: The Masked Duelist (rival first)
  NCSIDE.add("sq:comp:masked_duelist", {
    region: "haafingar", level: 14, place: "Solitude", art: "comp-nc_elspeth",
    giver: t("Lady Elspeth Coldharbour", "Pani Elspeth Coldharbour"),
    name: t("The Masked Duelist", "Zamaskowana pojedynkowiczka"),
    surprise: "Elspeth duels everyone who might be a Smiler-hunter because she IS a Smiler's copy who chose to stay human; whatever the duel's result, she asks you to keep her secret",
    stages: [
      { title: t("A Glove to the Face", "Rękawiczką w twarz"), text: t("A masked noble at the Bard College has challenged you. You're not sure why.", "Zamaskowana szlachcianka w Sali Głosów wyzwała cię na pojedynek. Nie wiesz czemu."),
        talk: "start", nodes: {
          a: { say: t("You've been asking about Smilers. How gauche. I challenge you, darling. First touch wins. Do try to make it interesting.", "Wypytujesz o Uśmiechaczy. Jakie to prostackie. Wyzywam cię, kochanie. Wygrywa pierwsze trafienie. Postaraj się, żeby było ciekawie."),
            opts: [
              { text: t("[One-Handed] Accept, and go for the first touch.", "[Jednoręczna] Przyjmij i walcz o pierwsze trafienie."), check: { skill: "One-Handed", dc: 45 }, ok: "won", fail: "lost" },
              { text: t("[Persuade] Why are you so afraid of the question?", "[Przekonaj] Czemu tak boisz się tego pytania?"), check: { skill: "Speech", dc: 55, kind: "persuade" }, ok: "seen", fail: "lost" },
              { text: t("I don't duel strangers.", "Nie pojedynkuję się z obcymi."), end: true } ] },
          won: { say: t("Your blade taps her mask. A gasp from the bards. \"...Well. Nobody has done that in years.\" She bows, very low. \"Tomorrow. Here. We'll talk properly.\"", "Twoje ostrze stuka w jej maskę. Bardowie wstrzymują oddech. „...No proszę. Nikt tego nie zrobił od lat.” Kłania się, bardzo nisko. „Jutro. Tutaj. Porozmawiamy jak należy.”"),
            opts: [{ text: t("Tomorrow, then.", "Jutro, więc."), adv: true }] },
          lost: { say: t("Her point rests lightly on your collar before you see it move. \"First touch. How disappointingly human of you.\" She hesitates. \"...Tomorrow. Here. I owe you an explanation.\"", "Jej sztych spoczywa lekko na twoim kołnierzu, zanim zauważasz ruch. „Pierwsze trafienie. Jak rozczarowująco ludzkie z twojej strony.” Waha się. „...Jutro. Tutaj. Jestem ci winna wyjaśnienie.”"),
            opts: [{ text: t("Tomorrow, then.", "Jutro, więc."), adv: true }] },
          seen: { say: t("The room goes quiet. Behind the mask her eyes flicker. \"...Not here. Tomorrow.\"", "Sala cichnie. Za maską jej oczy drgają. „...Nie tutaj. Jutro.”"),
            opts: [{ text: t("Tomorrow, then.", "Jutro, więc."), adv: true }] },
        } },
      { title: t("A Night to Think", "Noc do namysłu"), text: t("Elspeth asked you to come back tomorrow.", "Elspeth poprosiła, żeby wrócić jutro."), wait: 1800 },
      { title: t("Under the Mask", "Pod maską"), text: t("Meet Elspeth at the Bard College.", "Spotkaj się z Elspeth w Sali Głosów."),
        talk: "end", at: "Solitude", nodes: {
          a: { say: t("\"I was made by a Smiler. A copy of a woman who lives near Dragon Bridge. My maker wanted a spy at court. I wanted... dancing. And tea. And to be someone. So I stayed, and I stopped smiling for him.\" She waits. \"Will you tell the Wardens?\"", "„Zrobił mnie Uśmiechacz. Kopię kobiety, która mieszka koło Starego Łuku. Mój stwórca chciał mieć szpiega na dworze. Ja chciałam... tańczyć. I herbaty. I być kimś. Więc zostałam i przestałam się dla niego uśmiechać.” Czeka. „Powiesz Strażnikom?”"),
            opts: [
              { text: t("Your secret's safe with me.", "Twój sekret jest u mnie bezpieczny."), fin: "talk" },
              { text: t("I'll tell them you're the best ally they never knew they had.", "Powiem im, że jesteś najlepszą sojuszniczką, o jakiej nie wiedzieli."), fin: "honest" } ] },
        } },
    ],
    reward: { gold: 100, flag: "nc_elspeth_ok", xp: ["One-Handed", 30] },
    ways: { honest: { xp: ["Speech", 30] } },
  });

  // ---------------------------------------------------------------- #96 Frozen Crew (Sela)
  NCSIDE.add("sq:comp:frozen_crew", {
    region: "farnorth", level: 26, place: "Rime Landing", art: "comp-nc_sela", need: reg("farnorth"),
    giver: t("Sela Brightwater", "Sela Jasnowoda"),
    name: t("Frozen Crew", "Zamarznięta załoga"),
    surprise: "the crew are alive inside the ice, frozen mid-shout; the ship's last log line, written as the ice closed: 'Captain ashore. Thank the gods, at least she's safe.' Sela thought they died cursing her",
    stages: [
      { title: t("A Captain Without a Ship", "Kapitan bez statku"), text: t("A tattooed sailor is singing badly to the ice.", "Wytatuowana żeglarka fatalnie śpiewa do lodu."),
        talk: "start", nodes: {
          a: { say: t("See that? Out on the Mirror Floes? That's my ship, the Sólskin, in a block of ice the size of a temple. Forty lads aboard. Something guards it now. I can't go alone. I've tried. Twice. I'm good at running.", "Widzisz to? Tam, na Lustrzanych Krach? To mój statek, »Sólskin«, w bryle lodu wielkości świątyni. Czterdziestu chłopców na pokładzie. Teraz coś go pilnuje. Sama nie dam rady. Próbowałam. Dwa razy. Dobra jestem w uciekaniu."),
            opts: [
              { text: t("I'll go with you.", "Pójdę z tobą."), adv: true },
              { text: t("What happened?", "Co się stało?"), go: "b" },
              { text: t("Not today.", "Nie dziś."), end: true } ] },
          b: { say: t("I was ashore. Winning at cards. First time ever. The ice came in one night, all at once, like a hand closing. They must have died cursing me.", "Byłam na lądzie. Wygrywałam w karty. Pierwszy raz w życiu. Lód przyszedł jednej nocy, naraz, jak zaciskająca się dłoń. Pewnie umierali, przeklinając mnie."),
            opts: [{ text: t("Let's go and see.", "Chodźmy zobaczyć."), adv: true }] },
        } },
      { title: t("The Mirror Floes", "Lustrzane Kry"), text: t("Clear the Mirror Floes and reach the Sólskin.", "Oczyść Lustrzaną Krę i dotrzyj do »Sólskina«."), clear: "Mirror Floes" },
      { title: t("The Last Log", "Ostatni wpis"), text: t("Tell Sela what you found in the captain's cabin.", "Powiedz Seli, co jest w kajucie kapitańskiej."),
        talk: "end", at: "Rime Landing", nodes: {
          a: { say: t("You hand her the ship's log. The last line is shaky, written as the ice closed: 'Captain ashore. Thank the gods, at least she's safe.' Sela reads it, and reads it again, and doesn't sing for a long time.", "Podajesz jej dziennik pokładowy. Ostatnia linijka jest roztrzęsiona, pisana, gdy zamykał się lód: »Kapitan na lądzie. Dzięki bogom, przynajmniej ona jest bezpieczna.« Sela czyta, czyta jeszcze raz i długo nie śpiewa."),
            opts: [
              { text: t("They're alive in there. We'll get them out.", "Oni tam żyją. Wyciągniemy ich."), fin: "talk" },
              { text: t("Want to find whoever froze them?", "Chcesz znaleźć tego, kto ich zamroził?"), fin: "fight" } ] },
        } },
    ],
    reward: { gold: 220, flag: "nc_sela_ok", xp: ["Archery", 30] },
  });

  // ---------------------------------------------------------------- #90 Mirri's Brother
  A("npc-sq-comp-fennick", "a tall cheerful Bosmer shepherd with straw in his hair, standing among golden sheep in a green valley");
  NCSIDE.add("sq:comp:mirris_brother", {
    region: "vaalheim", level: 22, place: "Vaalheim", art: "comp-nc_mirri", need: reg("vaalheim"),
    giver: t("Mirri Underhill", "Mirri Podgórka"),
    name: t("Mirri's Brother", "Brat Mirri"),
    surprise: "Fennick isn't trapped or enchanted: he left on purpose, because Mirri always protected him and he wanted to find out if he could be brave on his own. He can. He's a shepherd of golden sheep",
    stages: [
      { title: t("A Very Angry Mage", "Bardzo zła magiczka"), text: t("A very short mage with a very large spider wants help dragging her brother home.", "Bardzo niska magiczka z bardzo dużą pajęczycą chce pomocy w zaciągnięciu brata do domu."),
        talk: "start", nodes: {
          a: { say: t("My brother walked into a valley that doesn't exist, two years ago. I followed the sheep tracks. Golden sheep, before you ask. I need someone tall to hold him while I shout at him.", "Mój brat dwa lata temu wszedł do doliny, która nie istnieje. Szłam po śladach owiec. Złotych owiec, zanim zapytasz. Potrzebuję kogoś wysokiego, kto go przytrzyma, kiedy będę na niego krzyczeć."),
            opts: [
              { text: t("Where is he?", "Gdzie on jest?"), adv: true },
              { text: t("Why do you need someone tall?", "Czemu potrzebujesz kogoś wysokiego?"), go: "b" },
              { text: t("Family business. Not mine.", "Sprawy rodzinne. Nie moje."), end: true } ] },
          b: { say: t("Say 'because you're short' and Duchess eats your boots. He's at the Golden Fold. Come on.", "Powiedz »bo jesteś niska«, a Duchess zje ci buty. Jest w Złotej Zagrodzie. Chodź."),
            opts: [{ text: t("To the Golden Fold.", "Do Złotej Zagrody."), adv: true }] },
        } },
      { title: t("The Golden Fold", "Złota Zagroda"), text: t("Find Mirri's brother at the Golden Fold.", "Znajdź brata Mirri w Złotej Zagrodzie."), go: "The Golden Fold" },
      { title: t("The Shepherd", "Pasterz"), text: t("Talk to the shepherd.", "Porozmawiaj z pasterzem."),
        talk: "end", at: "The Golden Fold", nodes: {
          a: { say: t("A tall Bosmer waves from among the golden sheep. \"Mirri! You found me! ...You're going to shout, aren't you.\" \"I'm going to SHOUT.\" \"I left because you always fought my fights. I wanted to know if I could be brave alone. I can. I'm a shepherd. I'm happy.\"", "Wysoki Bosmer macha zza złotych owiec. „Mirri! Znalazłaś mnie! ...Będziesz krzyczeć, co?” „Będę KRZYCZEĆ.” „Odszedłem, bo zawsze walczyłaś za mnie. Chciałem wiedzieć, czy umiem być odważny sam. Umiem. Jestem pasterzem. Jestem szczęśliwy.”"),
            opts: [
              { text: t("[Persuade] Mirri crossed the world for you. Come home.", "[Przekonaj] Mirri przeszła pół świata dla ciebie. Wróć do domu."), check: { skill: "Speech", dc: 50, kind: "persuade" }, ok: "stay", fail: "stay" },
              { text: t("Mirri, he's happy. Let him be.", "Mirri, on jest szczęśliwy. Zostaw go."), go: "let" } ] },
          stay: { say: t("Fennick shakes his head, gently. \"This is home now.\" Mirri stares at him for a long time. Then: \"...Fine. FINE. But I'm not staying here to watch you be happy. I'm going with the tall one.\"", "Fennick łagodnie kręci głową. „Teraz tu jest dom.” Mirri długo się w niego wpatruje. Potem: „...Dobra. DOBRA. Ale nie zostanę tu patrzeć, jak jesteś szczęśliwy. Idę z tym wysokim.”"),
            opts: [{ text: t("Welcome, Mirri. And Duchess.", "Witaj, Mirri. I Duchess."), fin: "talk" }] },
          let: { say: t("Mirri hits Fennick in the shoulder, hard, then hugs him harder. \"Write to me. Through a sheep, if you have to.\" She turns to you. \"You. You're tall. I'm coming with you.\"", "Mirri wali Fennicka w ramię, mocno, a potem jeszcze mocniej go przytula. „Pisz do mnie. Przez owcę, jeśli trzeba.” Odwraca się do ciebie. „Ty. Jesteś {g:wysoki|wysoka}. Idę z tobą.”"),
            opts: [{ text: t("Welcome, Mirri. And Duchess.", "Witaj, Mirri. I Duchess."), fin: "kind" }] },
        } },
    ],
    reward: { gold: 140, flag: "nc_mirri_ok", xp: ["Speech", 30] },
  });

  // ---------------------------------------------------------------- #95 The Leaving Feast (Ingrid)
  A("npc-sq-comp-eirik", "a shy young Nord man from a hidden valley, holding a chisel in front of a carved hearth-stone covered in names");
  NCSIDE.add("sq:comp:leaving_feast", {
    region: "vaalheim", level: 22, place: "Sigrún's Hearth", art: "comp-nc_ingrid", need: reg("vaalheim"),
    giver: t("Ingrid of Vaalheim", "Ingrid z Vaalheimu"),
    name: t("The Leaving Feast", "Uczta pożegnalna"),
    surprise: "the valley's old rule: whoever leaves has their name chiselled off the hearth-stone and is forgotten. Ingrid's betrothed Eirik refuses, and carves her name bigger instead; the elders let the rule go",
    stages: [
      { title: t("A Girl With a Packed Bag", "Dziewczyna ze spakowaną torbą"), text: t("A young woman at the great hearth wants to leave Vaalheim.", "Młoda kobieta przy wielkim palenisku chce opuścić Vaalheim."),
        talk: "start", nodes: {
          a: { say: t("You came from OUTSIDE! I want to go outside! Nobody's left in three hundred years. Tonight there's a leaving feast for me. Will you stay for it? I'm scared. Happy scared.", "Przyszedłeś Z ZEWNĄTRZ! Ja chcę na zewnątrz! Nikt nie wyszedł od trzystu lat. Dziś wieczorem jest dla mnie uczta pożegnalna. Zostaniesz? Boję się. Szczęśliwie się boję."),
            opts: [
              { text: t("I'll stay for the feast.", "Zostanę na ucztę."), adv: true },
              { text: t("What happens at a leaving feast?", "Co się dzieje na uczcie pożegnalnej?"), go: "b" },
              { text: t("Maybe another time.", "Może innym razem."), end: true } ] },
          b: { say: t("Singing, cheese, crying. Then something with the hearth-stone. Nobody remembers what. It's been three hundred years.", "Śpiewy, ser, płacz. A potem coś z kamieniem paleniska. Nikt nie pamięta co. Minęło trzysta lat."),
            opts: [{ text: t("I'll stay.", "Zostanę."), adv: true }] },
        } },
      { title: t("The Feast", "Uczta"), text: t("The valley sings Ingrid goodbye. Stay for the feast; it goes on into the night.", "Dolina żegna Ingrid pieśnią. Zostań na uczcie, potrwa do nocy."), wait: 1800 },
      { title: t("The Hearth-Stone", "Kamień paleniska"), text: t("Something is happening at the hearth-stone.", "Przy kamieniu paleniska coś się dzieje."),
        talk: "end", at: "Vaalheim", nodes: {
          a: { say: t("An elder reads from an old tablet: whoever leaves is chiselled off the hearth-stone, and forgotten. The valley goes silent. Then a young man, Eirik, takes the chisel, and carves INGRID again, bigger, right in the middle. \"Then I'll remember her for all of us.\"", "Starszy czyta ze starej tabliczki: kto odchodzi, tego imię zostaje skute z kamienia paleniska, a on sam zapomniany. Dolina milknie. Wtedy młody mężczyzna, Eirik, bierze dłuto i wykuwa INGRID od nowa, większymi literami, na samym środku. „To ja będę ją pamiętał za nas wszystkich.”"),
            opts: [
              { text: t("[Persuade] A rule that makes you forget is the Quiet's rule, not yours.", "[Przekonaj] Prawo, które każe zapominać, to prawo Ciszy, nie wasze."), check: { skill: "Speech", dc: 40, kind: "persuade" }, ok: "free", fail: "eirik" },
              { text: t("Stand next to Eirik.", "Stań obok Eirika."), go: "eirik" } ] },
          free: { say: t("The elder looks at the tablet for a long time, then puts it in the fire. \"Leave, child. Come back. Both are allowed now.\" Ingrid sobs and laughs at once.", "Starszy długo patrzy na tabliczkę, a potem wrzuca ją do ognia. „Idź, dziecko. Wracaj. Teraz wolno jedno i drugie.” Ingrid szlocha i śmieje się naraz."),
            opts: [{ text: t("Ready to see the world?", "Gotowa zobaczyć świat?"), fin: "talk" }] },
          eirik: { say: t("Nobody stops him. The elder sighs and says, \"Well, that's that rule gone.\" Ingrid kisses Eirik, grabs her bag, and grabs your arm. \"Bring me back a story,\" Eirik says. \"The biggest one.\"", "Nikt go nie powstrzymuje. Starszy wzdycha: „No, to tyle z tego prawa.” Ingrid całuje Eirika, chwyta torbę i chwyta cię za ramię. „Przynieś mi opowieść” — mówi Eirik. — „Największą.”"),
            opts: [{ text: t("Let's go, Ingrid.", "Chodźmy, Ingrid."), fin: "kind" }] },
        } },
    ],
    reward: { gold: 60, flag: "nc_ingrid_ok", xp: ["Speech", 30] },
  });

  // ---------------------------------------------------------------- #105 Chalk Marks (The Unnamed)
  A("npc-sq-comp-liv", "a small refugee girl covered in chalk dust, holding a stick of chalk, at a camp on the edge of a grey ash wasteland");
  NCSIDE.add("sq:comp:chalk_marks", {
    region: "ashfold", level: 26, place: "Ashfold Rim Camp", art: "npc-sq-comp-liv",
    giver: t("Liv, a refugee girl", "Liv, mała uchodźczyni"),
    name: t("Chalk Marks", "Kredowe znaki"),
    surprise: "the 'friend' the child drew chalk marks for is a Blank, one of the faceless things the Quiet makes. It never hurt her. It learned your name from her and wants one of its own",
    stages: [
      { title: t("A Girl With Chalk", "Dziewczynka z kredą"), text: t("A refugee girl wants you to check on her friend in the ash.", "Mała uchodźczyni chce, żeby zajrzeć do jej przyjaciela w popiele."),
        talk: "start", nodes: {
          a: { say: t("My friend lives out in the ash. He doesn't talk. I drew chalk marks so he wouldn't get lost. Can you follow them and check he's okay? He likes your name. I told it to him.", "Mój przyjaciel mieszka w popiele. Nie mówi. Rysowałam kredowe znaki, żeby się nie zgubił. Pójdziesz po nich i sprawdzisz, czy wszystko z nim dobrze? Lubi twoje imię. Powiedziałam mu je."),
            opts: [
              { text: t("I'll follow the marks.", "Pójdę po znakach."), adv: true },
              { text: t("What does your friend look like?", "Jak wygląda twój przyjaciel?"), go: "b" },
              { text: t("The ash is dangerous. Not today.", "Popiół jest niebezpieczny. Nie dziś."), end: true } ] },
          b: { say: t("Like a person someone forgot to finish. He's nice. He waves.", "Jak człowiek, którego ktoś zapomniał dokończyć. Jest miły. Macha."),
            opts: [{ text: t("I'll follow the marks.", "Pójdę po znakach."), adv: true }] },
        } },
      { title: t("The First Marks", "Pierwsze znaki"), text: t("Follow the chalk marks to the Last Signpost.", "Idź po kredowych znakach do Ostatniego Drogowskazu."), go: "The Last Signpost" },
      { title: t("More Marks", "Kolejne znaki"), text: t("The marks go on, into the Chalk Fields.", "Znaki prowadzą dalej, na Kredowe Pola."), go: "Chalk Fields" },
      { title: t("The Friend", "Przyjaciel"), text: t("At the end of the marks, something is waiting.", "Na końcu znaków coś czeka."),
        talk: "end", at: "Chalk Fields", nodes: {
          a: { say: t("A faceless figure of pale ash sits by the last chalk mark. A Blank: the Quiet's kind. It doesn't attack. It waves. Then it writes your name in the ash, spelled wrong, very carefully.", "Przy ostatnim kredowym znaku siedzi postać bez twarzy, z bladego popiołu. Pusty: istota Ciszy. Nie atakuje. Macha. Potem pisze w popiele twoje imię, z błędem, bardzo starannie."),
            opts: [
              { text: t("Wave back.", "Odmachaj."), fin: "talk" },
              { text: t("[Sneak] Back away slowly and watch it.", "[Skradanie] Wycofaj się powoli i obserwuj."), check: { skill: "Sneak", dc: 40 }, ok: "watch", fail: "watch" } ] },
          watch: { say: t("It doesn't follow. It just draws a little sun next to your name, and waits. Whatever it is, it's not hunting you.", "Nie idzie za tobą. Rysuje tylko małe słońce obok twojego imienia i czeka. Czymkolwiek jest, nie poluje na ciebie."),
            opts: [{ text: t("Go back and say hello.", "Wróć i się przywitaj."), fin: "sneak" }] },
        } },
    ],
    reward: { gold: 90, flag: "nc_chalk_found" },
  });

  // ---------------------------------------------------------------- Kaskar's Kin (companion arc, after Kaskar's saga)
  A("npc-sq-comp-moss", "a huge grey troll matriarch with moss on her shoulders, gentle eyes, standing in a mountain pass");
  NCSIDE.add("sq:comp:kaskar_kin", {
    region: "pale", level: 20, place: "Red Road Pass", art: "npc-sq-comp-moss",
    arc: t("Kaskar's Kin", "Krewni Kaskara"),
    need: (S) => (typeof COMPANIONS !== "undefined" && COMPANIONS.sagaDone ? COMPANIONS.sagaDone(S, "nc_kaskar") : false),
    giver: t("Grandmother Moss", "Babcia Mech"),
    name: t("Kaskar's Kin", "Krewni Kaskara"),
    surprise: "the jar-buyer who keeps coming for the troll tribe's memories is the old hermit who raised Kaskar: he's been selling memories to the Quiet to forget his own dead wife. Kaskar brings him cheese and takes him home",
    stages: [
      { title: t("Jars Again", "Znowu dzbany"), text: t("Kaskar's tribe has trouble again.", "Plemię Kaskara znowu ma kłopoty.") ,
        talk: "start", nodes: {
          a: { say: t("Grandmother Moss rumbles, and the young trolls translate in grunts: a man in grey takes the small ones to Frostmere Crypt and fills jars with what they remember. Kaskar's pot rattles. He's shaking.", "Babcia Mech pomrukuje, a młode trolle tłumaczą chrząknięciami: człowiek w szarościach zabiera małych do Krypty Szronowego Jeziora i napełnia dzbany tym, co pamiętają. Garnek Kaskara grzechocze. Kaskar się trzęsie."),
            opts: [
              { text: t("We'll bring them back.", "Sprowadzimy ich."), adv: true },
              { text: t("[Speak to trolls] Ask what the man smelled like.", "[Mowa trolli] Zapytaj, czym pachniał ten człowiek."), check: { skill: "Speech", dc: 45 }, ok: "smell", fail: "b" },
              { text: t("Not yet.", "Jeszcze nie."), end: true } ] },
          smell: { say: t("Grandmother Moss sniffs Kaskar's pot, then sniffs the air, then sniffs Kaskar. Kaskar goes very still. \"Smell like... hermit.\"", "Babcia Mech wącha garnek Kaskara, potem powietrze, potem samego Kaskara. Kaskar zamiera. „Pachnieć jak... pustelnik.”"),
            opts: [{ text: t("Let's go to Frostmere Crypt.", "Chodźmy do Krypty Szronowego Jeziora."), adv: true }] },
          b: { say: t("The trolls grunt and point north. Frostmere Crypt. Kaskar is already walking.", "Trolle chrząkają i wskazują północ. Krypta Szronowego Jeziora. Kaskar już idzie."),
            opts: [{ text: t("Wait for me, Kaskar.", "Zaczekaj na mnie, Kaskar."), adv: true }] },
        } },
      { title: t("Frostmere Crypt", "Krypta Szronowego Jeziora"), text: t("Clear Frostmere Crypt and free the young trolls.", "Oczyść Kryptę Szronowego Jeziora i uwolnij młode trolle."), clear: "Frostmere Crypt" },
      { title: t("The Man in Grey", "Człowiek w szarościach"), text: t("Bring the young trolls home, and the man in grey with them.", "Odprowadź młode trolle do domu, a z nimi człowieka w szarościach."),
        talk: "end", at: "Red Road Pass", nodes: {
          a: { say: t("The man in grey is old, thin and crying. It's the hermit who raised Kaskar. \"I sold my wife's memory first. Then I couldn't stop. The Quiet pays in forgetting, Kaskar. I wanted to forget everything.\" Kaskar takes off his pot.", "Człowiek w szarościach jest stary, chudy i płacze. To pustelnik, który wychował Kaskara. „Najpierw sprzedałem pamięć o żonie. Potem nie mogłem przestać. Cisza płaci zapomnieniem, Kaskarze. Chciałem zapomnieć wszystko.” Kaskar zdejmuje garnek."),
            opts: [
              { text: t("Let Kaskar decide.", "Niech zdecyduje Kaskar."), go: "b" } ] },
          b: { say: t("Kaskar holds out a piece of cheese. \"You teach Kaskar: head important. You forget head. Kaskar remember for you. Come home. Tribe has soup.\" Grandmother Moss lifts the old man like a baby and carries him into the pass.", "Kaskar wyciąga kawałek sera. „Ty uczyć Kaskara: głowa ważna. Ty zapomnieć głowa. Kaskar pamiętać za ciebie. Wracaj do domu. Plemię mieć zupa.” Babcia Mech podnosi starca jak dziecko i niesie go w głąb przełęczy."),
            opts: [{ text: t("Good troll, Kaskar.", "Dobry troll, Kaskar."), fin: "talk" }] },
        } },
    ],
    reward: { gold: 160, items: ["tk_nc_hermit_cheese"] },
    trinkets: [{ id: "tk_nc_hermit_cheese", name: t("Trophy: The Hermit's Cheese Knife", "Trofeum: Nóż do sera pustelnika"), cat: "keepsake",
      desc: t("Old, blunt, loved. Kaskar says whoever carries it remembers to eat and to forgive.", "Stary, tępy, kochany. Kaskar mówi, że kto go nosi, pamięta, żeby jeść i wybaczać."), value: 280,
      pfx: [["regensp", 0.1, {}]], on: [{ ev: "heal", do: { healPct: 0.04 }, say: "a crumb of cheese and a kind word" }] }],
  });

  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, { "a crumb of cheese and a kind word": "okruch sera i dobre słowo" });
})();
