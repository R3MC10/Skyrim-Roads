/* nc_side_deepvault.js: hand-written side quests in the Deepvault. Theme: the forgotten below. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). EN + PL side by side. CAMPAIGN2.md §10.3 #81, #83, #84, #85 (+ sequel), #86, #88.
   The Deepvault opens in Act III (NCREG.unlock(S, "deepvault")); its places only exist with the campaign switch on. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_deepvault.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #81 Mushroom Kings
  A("npc-sq-falmer-regent", "An old Falmer regent with a cloth over his blind eyes, kneeling so a small child on a mushroom-cap throne can whisper to him");
  NCSIDE.add("sq:deepvault:mushroom_kings", {
    region: "deepvault", level: 18, place: "The Mushroom Throne", art: "npc-sq-falmer-regent",
    giver: t("Ulvekk, regent of the Throne", "Ulvekk, regent Tronu"),
    name: t("Mushroom Kings", "Grzybowi królowie"),
    surprise: "the Falmer king everyone fears is a child, and the regent who rules for him wants you to depose him: the child is the only one who's kind",
    stages: [
      { title: t("An Audience Below", "Audiencja w głębinach"), text: t("The Falmer of the Mushroom Throne want a surface-walker to settle a matter of the crown.", "Falmerowie z Grzybowego Tronu chcą, żeby ktoś z powierzchni rozstrzygnął sprawę korony."),
        talk: "start", nodes: {
          a: { say: t("Kneel, surface-walker. The King hears you. He is small, but his hearing is very good.", "Uklęknij, chodzący po powierzchni. Król cię słyszy. Jest mały, ale słuch ma znakomity."),
            opts: [{ text: t("The king is a child.", "Król to dziecko."), go: "b" }] },
          b: { say: t("Seven winters old. Too soft for a throne. Our law says a stranger may unseat a king who cannot rule. Unseat him.", "Siedem zim. Za miękki na tron. Nasze prawo mówi, że obcy może strącić króla, który nie umie rządzić. Strąć go."),
            opts: [
              { text: t("Let me talk to the boy first.", "Najpierw pogadam z chłopcem."), adv: true },
              { text: t("[Speech] Why do you need a stranger to do it?", "[Retoryka] Czemu potrzebujesz do tego obcego?"), check: { skill: "Speech", dc: 40 }, ok: "c", fail: "b2" },
            ] },
          b2: { say: t("Ulvekk's face doesn't move. \"Tradition.\"", "Twarz Ulvekka ani drgnie. „Tradycja.”"),
            opts: [{ text: t("Fine. The boy, then.", "Dobra. To ten chłopiec."), adv: true }] },
          c: { say: t("He pauses. \"Because if I do it, the court will know I wanted it.\"", "Milknie na chwilę. „Bo jeśli zrobię to sam, dwór się dowie, że tego chciałem.”"),
            opts: [{ text: t("Now I really want to meet this king.", "Teraz naprawdę chcę poznać tego króla."), adv: true }] },
        } },
      { title: t("The Small King", "Mały król"), text: t("Speak with the child king on his mushroom throne.", "Porozmawiaj z dzieckiem-królem na grzybowym tronie."),
        talk: "king", who: { name: t("King Ilk the Seventh", "Król Ilk Siódmy") }, nodes: {
          a: { say: t("Are you here to throw me off? Ulvekk says it won't hurt much. I fed the chaurus today. All of them.", "Przyszedłeś mnie zrzucić? Ulvekk mówi, że to nie będzie bardzo bolało. Nakarmiłem dziś chaurusy. Wszystkie."),
            opts: [
              { text: t("[Speech] Nobody is throwing you anywhere. Court, listen to me.", "[Retoryka] Nikt cię nigdzie nie zrzuca. Dworze, posłuchajcie mnie."), check: { skill: "Speech", dc: 55, kind: "persuade" }, okFin: "talk", fail: "court" },
              { text: t("[Sneak] Find Ulvekk's letters to the surface before he notices.", "[Skradanie] Znajdź listy Ulvekka na powierzchnię, zanim się zorientuje."), check: { skill: "Sneak", dc: 50 }, okFin: "sneak", fail: "court" },
              { text: t("Ulvekk wants your throne. I'll stop him.", "Ulvekk chce twojego tronu. Powstrzymam go."), to: 2 },
            ] },
          court: { say: t("The court hisses. Ulvekk raises one thin hand, and his guards draw back into the Painted Hollow.", "Dwór syczy. Ulvekk unosi chudą dłoń, a jego straże cofają się do Malowanej Pieczary."),
            opts: [{ text: t("Then I follow them.", "To idę za nimi."), to: 2 }] },
        } },
      { title: t("The Regent's Guard", "Straż regenta"), text: t("Ulvekk's guard holds the Painted Hollow. Break them.", "Straż Ulvekka trzyma Malowaną Pieczarę. Rozbij ją."), clear: "The Painted Hollow",
        boss: { name: t("Ulvekk the Patient", "Ulvekk Cierpliwy"), foe: "falmerShaman", hp: 1.4, ep: t("Regent of the Mushroom Throne", "Regent Grzybowego Tronu"),
          text: t("Ulvekk waits in the dark with a crown he made for himself.", "Ulvekk czeka w ciemności z koroną, którą sam sobie zrobił.") } },
      { title: t("Long Live the King", "Niech żyje król"), text: t("Tell the small king it's over.", "Powiedz małemu królowi, że już po wszystkim."),
        talk: "end", who: { name: t("King Ilk the Seventh", "Król Ilk Siódmy") }, nodes: {
          a: { say: t("You can stay for dinner. It's mushroom. It's always mushroom.", "Możesz zostać na kolację. Będą grzyby. Zawsze są grzyby."),
            opts: [{ text: t("I'd be honoured.", "To zaszczyt."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_childcrown", name: t("Ilk's Paper Crown", "Papierowa korona Ilka"), cat: "keepsake", value: 600, weight: 0.1,
      desc: t("A crown folded from mushroom paper by a small king. Falmer won't strike first at whoever wears it.", "Korona złożona z grzybowego papieru przez małego króla. Falmerowie nie zaatakują pierwsi tego, kto ją nosi."),
      pfx: [["price", 0.05, {}]], on: [{ ev: "turn", ch: 0.2, do: { guard: 1 } }] }],
    reward: { gold: 150, items: ["tk_sq_childcrown"], flag: "nc_falmer_trade" },
    ways: { talk: { gold: 100 }, sneak: { gold: 60 }, fight: { xp: ["One-Handed", 40] } },
  });

  // ---------------------------------------------------------------- #83 Light Rivers
  A("npc-sq-light-wader", "A Nord woman standing knee-deep in a river of light, catching glowing threads in a fishing net, smiling at nothing");
  NCSIDE.add("sq:deepvault:light_rivers", {
    region: "deepvault", level: 18, place: "The Light Rivers", art: "npc-sq-light-wader",
    giver: t("Ragna the Wader", "Ragna Brodząca"),
    name: t("Light Rivers", "Świetliste rzeki"),
    surprise: "the light is memories draining down from the surface; the one Ragna nets every day is her own forgotten daughter",
    stages: [
      { title: t("A Woman in the Light", "Kobieta w świetle"), text: t("A woman fishes in a river of light. She says the fish are made of afternoons.", "Kobieta łowi ryby w rzece światła. Mówi, że ryby są zrobione z popołudni."),
        talk: "start", nodes: {
          a: { say: t("Look. A whole birthday, swimming by. Someone up there forgot it this morning.", "Patrz. Całe urodziny płyną obok. Ktoś tam na górze rano o nich zapomniał."),
            opts: [
              { text: t("These are memories?", "To są wspomnienia?"), go: "b" },
              { text: t("[Alteration] The light bends toward you. Why?", "[Przemiana] Światło wygina się w twoją stronę. Dlaczego?"), if: { skill: ["Alteration", 30] }, go: "b" },
            ] },
          b: { say: t("Every one that falls down here. One keeps coming back to my net. A little girl with my eyes. I don't know her.", "Każde, które tu spada. Jedno wciąż wraca do mojej sieci. Mała dziewczynka z moimi oczami. Nie znam jej."),
            opts: [{ text: t("Then let's walk upstream and find where she fell from.", "To chodźmy pod prąd i zobaczmy, skąd spadła."), adv: true }, { text: t("Not today.", "Nie dziś."), end: true }] },
        } },
      { title: t("Upstream", "Pod prąd"), text: t("Follow the light river up to where it pours from the rock at the Under-Moon.", "Idź wzdłuż świetlistej rzeki aż tam, gdzie wypływa ze skały przy Podksiężycu."), go: "The Under-Moon" },
      { title: t("Where Memories Fall", "Gdzie spadają wspomnienia"), text: t("The source glows like a waterfall of faces.", "Źródło świeci jak wodospad twarzy."),
        talk: "source", at: "The Under-Moon", who: { name: t("The falling light", "Spadające światło") }, nodes: {
          a: { say: t("A small voice in the light sings a counting rhyme. It stops at seven, every time, and starts again.", "Cichy głos w świetle śpiewa wyliczankę. Za każdym razem urywa na siedmiu i zaczyna od nowa."),
            opts: [
              { text: t("[Restoration] Hold the memory still, gently.", "[Przywracanie] Zatrzymaj to wspomnienie, delikatnie."), check: { skill: "Restoration", dc: 45 }, okFin: "kept", fail: "slip" },
              { text: t("[Illusion] Sing the rest of the rhyme back to it.", "[Iluzja] Zaśpiewaj mu resztę wyliczanki."), check: { skill: "Illusion", dc: 40 }, okFin: "kept", fail: "slip" },
              { text: t("Let it go. Some things fall for a reason.", "Puść je. Niektóre rzeczy spadają nie bez powodu."), fin: "let" },
            ] },
          slip: { say: t("The memory slips through your fingers and rushes back down the river, toward Ragna's net.", "Wspomnienie wyślizguje ci się z palców i pędzi z powrotem w dół rzeki, prosto do sieci Ragny."),
            opts: [{ text: t("Then she'll catch it again. Maybe that's enough.", "To ona złapie je znowu. Może to wystarczy."), fin: "let" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_netglass", name: t("Net-Glass Bead", "Paciorek z sieci"), cat: "keepsake", value: 500, weight: 0.1,
      desc: t("A drop of the light river, set hard. Inside, a girl counts to seven and keeps going.", "Kropla świetlistej rzeki, zastygła. W środku dziewczynka liczy do siedmiu i liczy dalej."),
      pfx: [["regenmp", 0.12, {}]], on: [{ ev: "cast", ch: 0.15, do: { mp: 6 } }] }],
    reward: { gold: 80, xp: ["Restoration", 40] },
    ways: { kept: { items: ["tk_sq_netglass"], flag: "nc_rem_lightriver" }, let: { gold: 120 } },
  });

  // ---------------------------------------------------------------- #84 Chaurus Shepherd
  A("npc-sq-chaurus-shepherd", "A hunched Falmer shepherd with a crook made of chaurus chitin, a herd of chaurus grazing glowing moss behind him");
  NCSIDE.add("sq:deepvault:chaurus_shepherd", {
    region: "deepvault", level: 18, place: "Chaurus Pastures", art: "npc-sq-chaurus-shepherd",
    giver: t("Sketh the Herder", "Sketh Pasterz"),
    name: t("Chaurus Shepherd", "Pasterz chaurusów"),
    surprise: "one of the herd is a Hush Hound wearing a chaurus shell; it has been eating the herd's sounds, and the chaurus have gone silent",
    stages: [
      { title: t("A Quiet Herd", "Cichy żywy inwentarz"), text: t("A Falmer herds chaurus like sheep. His herd has stopped clicking.", "Falmer pasie chaurusy jak owce. Jego stado przestało klikać."),
        talk: "start", nodes: {
          a: { say: t("Twenty-two clicked yesterday. Today, twenty-one silent and one that clicks too much. Count with me.", "Wczoraj klikało dwadzieścia dwa. Dziś dwadzieścia jeden milczy, a jeden klika za dużo. Policz ze mną."),
            opts: [{ text: t("Show me the loud one.", "Pokaż mi tego głośnego."), adv: true }] },
        } },
      { title: t("Count the Herd", "Policz stado"), text: t("Find the chaurus that isn't one.", "Znajdź chaurusa, który nie jest chaurusem."),
        talk: "herd", who: { name: t("The herd", "Stado") }, nodes: {
          a: { say: t("One chaurus walks a little too smoothly. Its clicks sound like someone copying clicks.", "Jeden chaurus chodzi odrobinę za gładko. Jego kliknięcia brzmią, jakby ktoś je naśladował."),
            opts: [
              { text: t("[Archery] One clean shot through the shell seam.", "[Łucznictwo] Jeden czysty strzał w szew pancerza."), check: { skill: "Archery", dc: 45 }, okFin: "shot", fail: "bolt" },
              { text: t("[Alchemy] Lure it off with something that smells of noise.", "[Alchemia] Odciągnij go czymś, co pachnie hałasem."), check: { skill: "Alchemy", dc: 40 }, okFin: "lured", fail: "bolt" },
              { text: t("Grab it by the shell.", "Złap go za pancerz."), go: "bolt" },
            ] },
          bolt: { say: t("The shell splits. A grey hound tumbles out and runs for the Glowsteel Seam, carrying every click with it.", "Pancerz pęka. Szary ogar wypada ze środka i ucieka do Żyły Jaśniostali, zabierając ze sobą każde kliknięcie."),
            opts: [{ text: t("After it.", "Za nim."), adv: true }] },
        } },
      { title: t("The Stolen Clicks", "Skradzione kliknięcia"), text: t("Hunt the Hush Hound into the Glowsteel Seam.", "Wytrop Ogara Ciszy w Żyle Jaśniostali."), clear: "Glowsteel Seam",
        boss: { name: t("The Click-Eater", "Zjadacz Kliknięć"), hollow: "hush_hound", hp: 1.8, dmg: 1.25, text: t("A hound made of quiet, its belly full of stolen sounds.", "Ogar z ciszy, z brzuchem pełnym skradzionych dźwięków.") } },
      { title: t("Back to the Pastures", "Z powrotem na pastwiska"), text: t("Tell Sketh the herd will click again.", "Powiedz Skethowi, że stado znów zacznie klikać."),
        talk: "end", nodes: {
          a: { say: t("Listen. Twenty-one, clicking. The twenty-second was never mine. Take this, the herd shed it for you.", "Posłuchaj. Dwadzieścia jeden, klikają. Dwudziesty drugi nigdy nie był mój. Weź to, stado zrzuciło to dla ciebie."),
            opts: [{ text: t("Thank you, shepherd.", "Dzięki, pasterzu."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq_chaurus_silk: { name: t("Chaurus-Silk Cuirass", "Napierśnik z jedwabiu chaurusów"), slot: "chest", type: "light", armor: 34, weight: 5, value: 1100,
      desc: t("Shed by a grateful herd. It clicks softly when danger is near.", "Zrzucony przez wdzięczne stado. Cicho klika, kiedy zbliża się niebezpieczeństwo.") } },
    reward: { gold: 90, items: ["nc_sq_chaurus_silk"] },
    ways: { shot: { xp: ["Archery", 50] }, lured: { xp: ["Alchemy", 50] }, fight: { gold: 60 } },
  });

  // ---------------------------------------------------------------- #85 The Lift Operator (+ sequel)
  A("npc-sq-lift-operator", "A very old Nord in a Dwemer-brass apron, sitting in a lift cage with a fare box on his knees, beard to his belt");
  NCSIDE.add("sq:deepvault:lift_operator", {
    region: "deepvault", level: 18, place: "Lift Operator's Post", art: "npc-sq-lift-operator",
    giver: t("Old Bergfast", "Stary Bergfast"),
    name: t("The Lift Operator", "Windziarz"),
    surprise: "he's been stuck down here since the Fourth Era began and charges fares to a city that no longer exists; he doesn't want rescuing, he wants a pension",
    stages: [
      { title: t("Fares, Please", "Bilety, proszę"), text: t("A Nord sits in a Dwemer lift and asks for a fare.", "Nord siedzi w dwemerskiej windzie i prosi o opłatę."),
        talk: "start", nodes: {
          a: { say: t("Two septims up, three down. Down's further. Where are you from? Is the Emperor still the tall one?", "W górę dwie monety, w dół trzy. W dół jest dalej. Skąd jesteś? Cesarz to dalej ten wysoki?"),
            opts: [
              { text: t("How long have you been down here?", "Jak długo tu siedzisz?"), go: "b" },
              { text: t("[Speech] You know the Empire changed emperors several times?", "[Retoryka] Wiesz, że Cesarstwo zmieniło już kilku cesarzy?"), check: { skill: "Speech", dc: 30 }, ok: "b", fail: "b" },
            ] },
          b: { say: t("Since the lift was new. My shift ends when someone relieves me. Nobody did. The lift's stuck too, mind.", "Odkąd winda była nowa. Moja zmiana kończy się, kiedy ktoś mnie zmieni. Nikt nie przyszedł. Winda też utknęła, nawiasem mówiąc."),
            opts: [{ text: t("I'll get it moving.", "Uruchomię ją."), adv: true }] },
        } },
      { title: t("A Stuck Lift", "Zablokowana winda"), text: t("The lift's gears are jammed somewhere in Echo Hall.", "Tryby windy zakleszczyły się gdzieś w Sali Echa."), clear: "Echo Hall" },
      { title: t("Relieved of Duty", "Zwolniony ze służby"), text: t("Tell Bergfast the gears turn again.", "Powiedz Bergfastowi, że tryby znowu się kręcą."),
        talk: "end", nodes: {
          a: { say: t("It moves! Now. About my relief. I'll want a pension. And a chair that isn't brass.", "Rusza się! No to teraz. Co do mojej zmiany. Będę chciał emeryturę. I krzesło, które nie jest z mosiądzu."),
            opts: [
              { text: t("[Speech] The lift is yours. Charge whatever you like, forever.", "[Retoryka] Winda jest twoja. Bierz, ile chcesz, na zawsze."), check: { skill: "Speech", dc: 35 }, okFin: "talk", failFin: "paid" },
              { text: t("Here's 200 gold. Retire somewhere warm.", "Masz 200 sztuk złota. Idź na emeryturę gdzieś, gdzie jest ciepło."), if: { gold: 200 }, do: [{ gold: -200 }], fin: "paid" },
            ] },
        } },
    ],
    reward: { gold: 50, flag: "nc_lift_network" },
    ways: { talk: { gold: 150 }, paid: { xp: ["Speech", 40] } },
  });
  NCSIDE.add("sq:deepvault:lift_pension", {
    region: "deepvault", level: 18, place: "Lift Operator's Post", art: "npc-sq-lift-operator",
    after: { q: "sq:deepvault:lift_operator", wait: 3 * 3600 },
    giver: t("Old Bergfast", "Stary Bergfast"),
    name: t("Going Up", "Do góry"),
    surprise: "Bergfast rode the lift to the surface for the first time in two hundred years, saw the sky, and came straight back down. He wants you to bring the sky to him",
    stages: [
      { title: t("Back Already?", "Już {m:wróciłeś}?"), text: t("Bergfast went up to see the sky. He's back, pale, and asks a favour.", "Bergfast pojechał na górę zobaczyć niebo. Wrócił blady i prosi o przysługę."),
        talk: "start", nodes: {
          a: { say: t("Too big. Far too big. No ceiling at all! Could you bring a bit of it down here? Just a small bit.", "Za duże. O wiele za duże. Zero sufitu! Mógłbyś przynieść mi tu kawałek? Tylko mały kawałek."),
            opts: [
              { text: t("[Illusion] I'll paint you a sky on the lift ceiling.", "[Iluzja] Namaluję ci niebo na suficie windy."), check: { skill: "Illusion", dc: 40 }, okFin: "talk", fail: "b" },
              { text: t("How about a jar of starlight?", "Co powiesz na słoik gwiazd?"), go: "b" },
            ] },
          b: { say: t("A jar! Yes. From the Under-Moon. It's fake, but I won't tell if you won't.", "Słoik! Tak. Z Podksiężyca. Jest sztuczny, ale nikomu nie powiem, jeśli ty nie powiesz."),
            opts: [{ text: t("Deal.", "Umowa stoi."), adv: true }] },
        } },
      { title: t("A Jar of Sky", "Słoik nieba"), text: t("Fill a jar with light at the Under-Moon.", "Napełnij słoik światłem pod Podksiężycem."), go: "The Under-Moon" },
      { title: t("Starlight Delivery", "Dostawa gwiazd"), text: t("Bring the jar to Bergfast.", "Zanieś słoik Bergfastowi."),
        talk: "end", nodes: {
          a: { say: t("He hangs the jar over his chair and goes very quiet. \"There. Now that's a sky a man can manage.\"", "Wiesza słoik nad krzesłem i bardzo cichnie. „No. To jest niebo, z którym człowiek sobie poradzi.”"),
            opts: [{ text: t("Enjoy your retirement.", "Miłej emerytury."), fin: "jar" }] },
        } },
    ],
    reward: { gold: 120, xp: ["Speech", 30] },
    ways: { talk: { gold: 80 } },
  });

  // ---------------------------------------------------------------- #86 Echo Hall
  NCSIDE.add("sq:deepvault:echo_hall", {
    region: "deepvault", level: 19, place: "Vigil's Landing",
    giver: t("Brother Aldis of the Vigil", "Brat Aldis ze Straży"),
    name: t("Echo Hall", "Sala Echa"),
    surprise: "the echo only answers the question you didn't ask; to learn where the Vigil's lost scout went, you must ask everything except that",
    stages: [
      { title: t("A Hall That Answers", "Sala, która odpowiada"), text: t("The Vigil lost a scout in Echo Hall. They say the hall answers questions.", "Straż straciła zwiadowcę w Sali Echa. Mówią, że sala odpowiada na pytania."),
        talk: "start", nodes: {
          a: { say: t("Ask it where Hild went. We did. It told us what we had for breakfast.", "Zapytaj ją, dokąd poszła Hild. My pytaliśmy. Powiedziała nam, co jedliśmy na śniadanie."),
            opts: [{ text: t("I'll try.", "Spróbuję."), adv: true }] },
        } },
      { title: t("Ask the Echo", "Zapytaj echo"), text: t("Go into Echo Hall and ask about the scout.", "Wejdź do Sali Echa i zapytaj o zwiadowczynię."),
        talk: "echo", at: "Echo Hall", who: { name: t("The echo", "Echo") }, nodes: {
          a: { say: t("Ask, and I will answer… the other one.", "Pytaj, a odpowiem… na to drugie."),
            opts: [
              { text: t("Where is Hild?", "Gdzie jest Hild?"), go: "wrong" },
              { text: t("Where is Hild NOT?", "Gdzie NIE ma Hild?"), go: "right" },
              { text: t("[Enchanting] Read the resonance in the walls instead.", "[Zaklinanie] Odczytaj rezonans w ścianach."), check: { skill: "Enchanting", dc: 45 }, ok: "right", fail: "wrong" },
            ] },
          wrong: { say: t("\"You had oats this morning, and you will have them again.\" The hall laughs politely.", "„Rano jadłeś owsiankę i jeszcze ją zjesz.” Sala śmieje się uprzejmie."),
            opts: [{ text: t("Let me ask it differently.", "Zapytam inaczej."), go: "again" }, { text: t("Enough riddles. I'll search the place.", "Dość zagadek. Przeszukam to miejsce."), to: 2 }] },
          again: { say: t("The hall waits, very politely.", "Sala czeka, bardzo uprzejmie."),
            opts: [{ text: t("Where is Hild NOT?", "Gdzie NIE ma Hild?"), go: "right" }, { text: t("Forget it. I'll search the place.", "Nieważne. Przeszukam to miejsce."), to: 2 }] },
          right: { say: t("\"She is not dead. She is not lost. She is not alone. She is in the lowest room, talking to herself.\"", "„Nie jest martwa. Nie zgubiła się. Nie jest sama. Jest w najniższej komnacie i rozmawia sama ze sobą.”"),
            opts: [{ text: t("Then I'll go down.", "To schodzę."), to: 3 }] },
        } },
      { title: t("Search the Hall", "Przeszukaj salę"), text: t("Fight through Echo Hall to its lowest room.", "Przebij się przez Salę Echa do najniższej komnaty."), clear: "Echo Hall" },
      { title: t("Two of Her", "Dwie takie"), text: t("Hild sits in the lowest room, arguing with her own echo.", "Hild siedzi w najniższej komnacie i kłóci się z własnym echem."),
        talk: "hild", at: "Echo Hall", who: { name: t("Hild, a Vigil scout", "Hild, zwiadowczyni Straży") }, nodes: {
          a: { say: t("Tell her to go home. She won't listen to me. She says I'm the echo.", "Powiedz jej, żeby wracała do domu. Mnie nie słucha. Mówi, że to ja jestem echem."),
            opts: [
              { text: t("[Speech] The real Hild is the one who's tired. Come home.", "[Retoryka] Prawdziwa Hild to ta, która jest zmęczona. Wracaj do domu."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "b" },
              { text: t("Both of you, out. Now.", "Obie, wychodzić. Już."), go: "b" },
            ] },
          b: { say: t("Both Hilds stand up. Only one casts a shadow. She follows you out; the other waves goodbye.", "Obie Hild wstają. Tylko jedna rzuca cień. Idzie za tobą, a druga macha na pożegnanie."),
            opts: [{ text: t("That'll do.", "Wystarczy."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_echoring", name: t("Echo Ring", "Pierścień Echa"), cat: "artifact", value: 1400, weight: 0.1,
      desc: t("It answers every blow with a smaller one of its own.", "Na każdy cios odpowiada mniejszym ciosem od siebie."),
      on: [{ ev: "hit", ch: 0.25, do: { dmgPct: 0.2 }, say: "The Echo Ring answers." }] }],
    reward: { gold: 100, items: ["tk_sq_echoring"] },
    ways: { talk: { xp: ["Speech", 40] }, fight: { gold: 80 } },
  });

  // ---------------------------------------------------------------- #88 Under-Moon
  NCSIDE.add("sq:deepvault:under_moon", {
    region: "deepvault", level: 20, place: "Vigil's Landing",
    giver: t("Tormund, a Vigil lamp-keeper", "Tormund, latarnik Straży"),
    name: t("Under-Moon", "Podksiężyc"),
    surprise: "the fake moon in the cavern roof is a Dwemer machine that has been slowly falling for four thousand years, and tonight it finishes",
    stages: [
      { title: t("The Moon Is Lower", "Księżyc wisi niżej"), text: t("The lamp-keeper swears the cavern's moon is lower than yesterday.", "Latarnik przysięga, że księżyc w pieczarze wisi niżej niż wczoraj."),
        talk: "start", nodes: {
          a: { say: t("I measure it every night with my thumb. Yesterday, a thumb and a half. Tonight, one thumb.", "Mierzę go co noc kciukiem. Wczoraj półtora kciuka. Dziś jeden."),
            opts: [{ text: t("I'll go look.", "Pójdę zobaczyć."), adv: true }, { text: t("Maybe your thumb grew.", "Może urósł ci kciuk."), end: true }] },
        } },
      { title: t("Under the Moon", "Pod księżycem"), text: t("Climb to the Under-Moon.", "Wejdź pod Podksiężyc."), go: "The Under-Moon" },
      { title: t("Moonfall", "Upadek księżyca"), text: t("The moon is a brass sphere on chains. The chains are snapping.", "Księżyc to mosiężna kula na łańcuchach. Łańcuchy pękają."),
        talk: "moon", at: "The Under-Moon", who: { name: t("The falling moon", "Spadający księżyc") }, nodes: {
          a: { say: t("A chain snaps above you like a whip. The moon groans and drops another arm's length.", "Nad tobą pęka łańcuch jak bat. Księżyc jęczy i opada o kolejną długość ramienia."),
            opts: [
              { text: t("[Smithing] Re-forge the main link with what's at hand.", "[Kowalstwo] Przekuj główne ogniwo tym, co jest pod ręką."), check: { skill: "Smithing", dc: 50 }, okFin: "fixed", fail: "b" },
              { text: t("[Alteration] Make it weigh as much as a feather.", "[Przemiana] Spraw, żeby ważył tyle co piórko."), check: { skill: "Alteration", dc: 50 }, okFin: "fixed", fail: "b" },
              { text: t("Clear the town below before it falls.", "Ewakuuj miasto pod nim, zanim spadnie."), go: "b" },
            ] },
          b: { say: t("The moon comes down slowly, in a long bright arc, and lands in the lake with a sound like a bell. Nobody is hurt. Everyone is wet.", "Księżyc opada powoli, długim jasnym łukiem, i ląduje w jeziorze z dźwiękiem jak dzwon. Nikomu nic się nie stało. Wszyscy są mokrzy."),
            opts: [{ text: t("Well. That's one way.", "No. Tak też można."), fin: "fell" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_undermoon", name: t("Under-Moon Pendant", "Wisior Podksiężyca"), cat: "artifact", value: 1600, weight: 0.3,
      desc: t("A brass shard of a fake moon. It never quite stops falling, and neither do your foes.", "Mosiężny odłamek sztucznego księżyca. Nigdy do końca nie przestaje spadać, tak jak twoi wrogowie."),
      on: [{ ev: "hit", ch: 0.12, do: { stagger: 1 } }, { ev: "turn", ch: 0.1, do: { mp: 8 } }] }],
    reward: { gold: 140, items: ["tk_sq_undermoon"] },
    ways: { fixed: { xp: ["Smithing", 40], gold: 100 }, fell: { items: ["mat_dwarven", "mat_dwarven"] } },
  });
})();
