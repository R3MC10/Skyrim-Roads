/* nc_side_b3_roaming.js: side quests that find you anywhere, batch 3.
   [OURS, new campaign, HIDDEN] Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #111 (+ sequel), #113, #114, #117, #118, #119, #120 (+ sequel).
   place "*town": the giver turns up in whatever city or town you're in. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_b3_roaming.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const ADOPT = (id, fx) => { try { if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) NCGEARDATA.ADOPT[id] = ["side quest (batch 3, on the road)", fx || null]; } catch (e) { /* registry optional */ } };
  const B = 3;
  const afterMid = (S) => !!(S && S.nc2f && S.nc2f.midpoint);

  // ---------------------------------------------------------------- #111 The Lost Courier (+ sequel), after the midpoint
  A("npc-sq3-courier", "A ghostly courier in a three-hundred-year-old uniform, holding out a letter sealed with a hearth-shaped wax seal");
  NCSIDE.add("sq:roaming:lost_courier", {
    batch: B, region: "roaming", level: 20, place: "*town", art: "npc-sq3-courier", need: afterMid,
    giver: t("A courier in a very old uniform", "Kurier w bardzo starym mundurze"),
    name: t("The Lost Courier", "Zagubiony kurier"),
    surprise: "the letter with your name on it is 300 years old, written by the previous Ember to whoever came next: the courier has walked the roads for three centuries looking for you",
    stages: [
      { title: t("A Letter for You", "List do ciebie"), text: t("A courier in an old uniform has a letter with your name on it.", "Kurier w starym mundurze ma list z twoim imieniem."),
        talk: "start", nodes: {
          a: { say: t("\"Finally. Three hundred years, and the roads keep moving. This is yours. Sign here.\" The seal is a hearth.", "\"Nareszcie. Trzysta lat, a drogi ciągle się przesuwają. To twoje. Podpisz tutaj\". Pieczęć ma kształt paleniska."),
            opts: [
              { text: t("Sign and open it.", "Podpisz i otwórz."), go: "read" },
              { text: t("[Speech] Who sent you?", "[Retoryka] Kto cię przysłał?"), check: { skill: "Speech", dc: 30 }, ok: "who", fail: "read" },
            ] },
          who: { say: t("\"A woman with warm hands. She said: 'The next one will need this. Find them.' I didn't think it'd take this long.\"", "\"Kobieta o ciepłych dłoniach. Powiedziała: 'Następny będzie tego potrzebował. Znajdź go'. Nie sądziłem, że to tyle potrwa\"."),
            opts: [{ text: t("Open it.", "Otwórz."), go: "read" }] },
          read: { say: t("\"To the next spark. They'll make you forget your name. Write it somewhere they can't reach. I wrote mine under the Throat of the World.\"", "\"Do następnej iskry. Każą ci zapomnieć własne imię. Zapisz je tam, gdzie nie sięgną. Ja zapisałam swoje pod Gardłem Świata\"."),
            opts: [{ text: t("Under the Throat of the World...", "Pod Gardłem Świata..."), adv: true }] },
        } },
      { title: t("Her Name", "Jej imię"), text: t("Look for the previous Ember's name at High Hrothgar.", "Poszukaj imienia poprzedniej Żarzącej w Wysokim Hrothgarze."), go: "High Hrothgar" },
      { title: t("Carved in Stone", "Wyryte w kamieniu"), text: t("Read what she carved.", "Przeczytaj, co wyryła."),
        talk: "end", at: "High Hrothgar", nodes: {
          a: { say: t("Under a loose stone in the cellar: a name, and below it a blank line. Room for yours.", "Pod obluzowanym kamieniem w piwnicy: imię, a pod nim pusta linijka. Miejsce na twoje."),
            opts: [
              { text: t("Carve your name.", "Wyryj swoje imię."), fin: "carve" },
              { text: t("Leave the line empty. For the next one.", "Zostaw linijkę pustą. Dla następnego."), fin: "talk" },
            ] },
        } },
    ],
    reward: { gold: 100, xp: ["Restoration", 40] },
    ways: { carve: { flag: "nc_name_carved", items: ["tk_sq3_hearth_seal"] }, talk: { items: ["tk_sq3_hearth_seal"] } },
    trinkets: [{ id: "tk_sq3_hearth_seal", name: t("The Hearth Seal", "Pieczęć paleniska"), cat: "keepsake", value: 900, weight: 0.1,
      desc: t("The wax seal off a 300-year-old letter. Ember powers burn a little brighter.", "Lakowa pieczęć z trzystuletniego listu. Moce Żaru płoną trochę jaśniej."),
      pfx: [["ember", 0.08, {}]] }],
  });
  NCSIDE.add("sq:roaming:courier_rests", {
    batch: B, region: "roaming", level: 20, place: "*town", art: "npc-sq3-courier", need: afterMid,
    after: { q: "sq:roaming:lost_courier", wait: 7200 },
    giver: t("The old courier", "Stary kurier"),
    name: t("The Courier Rests", "Kurier odpoczywa"),
    surprise: "the courier can't stop walking until someone sends him a letter in return: his last delivery is a reply to the dead woman, and he wants you to write it",
    stages: [
      { title: t("One More Delivery", "Jeszcze jedna dostawa"), text: t("The courier is back, and fading.", "Kurier wrócił i blednie."),
        talk: "start", nodes: {
          a: { say: t("\"I can't stop. Couriers don't stop until the reply's delivered. She never got one. Will you write it?\"", "\"Nie mogę przestać. Kurier nie odpoczywa, dopóki nie doręczy odpowiedzi. Ona nigdy jej nie dostała. Napiszesz?\""),
            opts: [
              { text: t("\"I found your name. I'll keep it warm.\"", "\"Znalazłem twoje imię. Będę je ogrzewać\"."), fin: "talk" },
              { text: t("[Speech] \"You were right. Thank you.\"", "[Retoryka] \"Miałaś rację. Dziękuję\"."), check: { skill: "Speech", dc: 25 }, okFin: "kind", failFin: "talk" },
            ] },
        } },
    ],
    reward: { gold: 50, xp: ["Speech", 40] },
    ways: { kind: { xp: ["Speech", 30] } },
  });

  // ---------------------------------------------------------------- #113 The Toll Troll's Union
  A("npc-sq3-trollunion", "Five bridge trolls sitting at a table with a hand-painted sign 'TROLLS UNITED - NO TOLL TODAY', one wearing spectacles");
  NCSIDE.add("sq:roaming:troll_union", {
    batch: B, region: "roaming", level: 10, place: "*town", art: "npc-sq3-trollunion",
    giver: t("A furious road-warden", "Wściekły strażnik dróg"),
    name: t("The Toll Troll's Union", "Związek trolli mostowych"),
    surprise: "the bridge trolls have unionised: they're on strike, the bridges are free, and the road-wardens are livid; the trolls only want a pension and a day off",
    stages: [
      { title: t("Strike!", "Strajk!"), text: t("The bridge trolls of Skyrim are on strike.", "Trolle mostowe w Skyrim strajkują."),
        talk: "start", nodes: {
          a: { say: t("No tolls! The trolls just SIT there with a sign! The holds are losing hundreds! Make them work!", "Żadnych opłat! Trolle tylko SIEDZĄ z tablicą! Ziemie tracą setki! Zmuś je do pracy!"),
            opts: [{ text: t("I'll talk to the trolls.", "Pogadam z trollami."), adv: true }] },
        } },
      { title: t("The Picket", "Pikieta"), text: t("Meet the trolls' spokesman at Valtheim Towers.", "Spotkaj rzecznika trolli przy Wieżach Valtheim."),
        talk: "trolls", at: "Valtheim Towers", who: { name: t("Brother Grunt, troll spokesman", "Brat Chrząk, rzecznik trolli") }, nodes: {
          a: { say: t("A troll in spectacles reads a list: \"One. Pension. Two. One day off. Three. Stop calling us 'it'.\"", "Troll w okularach czyta listę: \"Raz. Emerytura. Dwa. Jeden dzień wolny. Trzy. Przestańcie mówić o nas 'to'\"."),
            opts: [
              { text: t("[Speech] I'll bring this to the road-wardens.", "[Retoryka] Zaniosę to strażnikom dróg."), check: { skill: "Speech", dc: 40 }, ok: "deal", fail: "b" },
              { text: t("[Mercantile] What if the bridges paid YOU a share?", "[Handel] A gdyby mosty płaciły WAM udział?"), check: { skill: "Mercantile", dc: 40 }, ok: "deal", fail: "b" },
              { text: t("Back to work, or else.", "Wracać do pracy, bo inaczej..."), go: "b" },
            ] },
          b: { say: t("The trolls link arms. Five trolls linking arms is a wall. \"Solidarity,\" says the one in spectacles.", "Trolle biorą się pod ręce. Pięć trolli pod rękę to mur. \"Solidarność\", mówi ten w okularach."),
            opts: [{ text: t("...Fine. Let's negotiate.", "...Dobra. Negocjujmy."), go: "deal" }] },
          deal: { say: t("A deal: a tenth of the tolls to a troll pension pot, every Sundas off, and the word \"sir\". The spokesman shakes your hand very carefully.", "Umowa: dziesiąta część opłat do trollowego funduszu emerytalnego, każda Niedziela wolna i słowo \"pan\". Rzecznik bardzo ostrożnie ściska ci dłoń."),
            opts: [{ text: t("Deal.", "Umowa stoi."), fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_union_card", name: t("Honorary Troll Union Card", "Honorowa legitymacja związku trolli"), cat: "token", value: 300, weight: 0.05,
      desc: t("Signed with a claw. Every bridge troll lets you cross for free, forever, and trolls (and other beasts) hit you softer.", "Podpisana pazurem. Każdy troll mostowy na zawsze przepuszcza cię za darmo, a trolle (i inne bestie) biją cię słabiej."),
      pfx: [["in", -0.06, { tag: ["troll", "beast"] }], ["road", 0.05, {}]] }],
    reward: { gold: 80, items: ["tk_sq3_union_card"], xp: ["Speech", 40] },
  });

  // ---------------------------------------------------------------- #114 A Bard Writes About You
  A("npc-sq3-badbard", "Mikael the bard, grinning, holding a lute and a long scroll titled 'The Ballad of the Hero (Verse Forty)'");
  NCSIDE.add("sq:roaming:bad_ballad", {
    batch: B, region: "roaming", level: 8, place: "*town", art: "npc-sq3-badbard",
    giver: t("Mikael, a bard with ambitions", "Mikael, bard z ambicjami"),
    name: t("A Bard Writes About You", "Bard pisze o tobie"),
    surprise: "the bard's song about your deeds is terrible, rhymes 'hero' with 'zero', and becomes the biggest hit in Skyrim; your fame grows anyway",
    stages: [
      { title: t("The Ballad", "Ballada"), text: t("A bard has written a song about you. It's bad.", "Bard napisał o tobie piosenkę. Jest okropna."),
        talk: "start", nodes: {
          a: { say: t("\"Oh hero brave, oh hero true, you killed a wolf and a bandit too!\" Forty verses! Premiering tonight at the inn!", "\"O bohaterze dzielny, o bohaterze prawy, zabiłeś wilka i bandę z przeprawy!\" Czterdzieści zwrotek! Premiera dziś w karczmie!"),
            opts: [
              { text: t("[Speech] Let me help with the lyrics.", "[Retoryka] Pomogę ci z tekstem."), check: { skill: "Speech", dc: 35 }, ok: "fix", fail: "worse" },
              { text: t("Please don't.", "Proszę, nie rób tego."), go: "worse" },
              { text: t("[Pickpocket] Steal the scroll.", "[Kieszonkowstwo] Ukradnij zwój."), check: { skill: "Pickpocket", dc: 35 }, okFin: "sneak", fail: "worse" },
            ] },
          fix: { say: t("You cut it to eight verses and fix the rhyme. It's still bad, but catchy-bad.", "Skracasz do ośmiu zwrotek i poprawiasz rymy. Dalej jest złe, ale chwytliwie złe."),
            opts: [{ text: t("Let's hear it tonight.", "Posłuchajmy dziś wieczorem."), adv: true }] },
          worse: { say: t("\"You're right! It needs MORE verses!\" He's writing again.", "\"Masz rację! Potrzeba WIĘCEJ zwrotek!\" Już znowu pisze."),
            opts: [{ text: t("...I'll come to the premiere.", "...Przyjdę na premierę."), adv: true }] },
        } },
      { title: t("The Premiere", "Premiera"), text: t("Wait a while for the ballad to spread.", "Odczekaj, aż ballada się rozejdzie."), wait: 3600 },
      { title: t("A Hit", "Przebój"), text: t("Hear what the north thinks of your ballad.", "Posłuchaj, co północ myśli o twojej balladzie."),
        talk: "end", nodes: {
          a: { say: t("Every inn is singing it. Children chant the bad rhyme at you in the street. Shopkeepers wink. Mikael is buying everyone drinks with your royalties.", "Śpiewa ją każda karczma. Dzieci wykrzykują ci na ulicy ten okropny rym. Sklepikarze puszczają oko. Mikael stawia wszystkim kolejkę z twoich tantiem."),
            opts: [{ text: t("Ask for your share.", "Zażądaj swojej działki."), fin: "talk" }, { text: t("Sing along. Badly.", "Zaśpiewaj razem z nimi. Fałszując."), fin: "sing" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_ballad_sheet", name: t("Sheet Music: The Hero's Ballad", "Nuty: Ballada o bohaterze"), cat: "keepsake", value: 200, weight: 0.1,
      desc: t("Terrible. Famous. Shopkeepers give the hero of the song a better price.", "Okropna. Sławna. Sklepikarze dają bohaterowi piosenki lepszą cenę."),
      pfx: [["fame", 0.15, {}], ["price", 0.03, {}]] }],
    reward: { gold: 100, items: ["tk_sq3_ballad_sheet"], xp: ["Speech", 30] },
    ways: { sneak: { xp: ["Pickpocket", 30] }, sing: { xp: ["Speech", 20] } },
  });

  // ---------------------------------------------------------------- #117 The Long Fishing Line
  A("npc-sq3-skyline", "A grey fishing line hanging down from a cloud over a lake, a hook baited with something that glows, a fisherwoman staring up");
  NCSIDE.add("sq:roaming:long_fishing_line", {
    batch: B, region: "roaming", level: 16, place: "*town", art: "npc-sq3-skyline",
    giver: t("Erdi, a fisherwoman", "Erdi, rybaczka"),
    name: t("The Long Fishing Line", "Długa żyłka"),
    surprise: "a fishing line hangs down from the sky because someone in the Hollow is fishing in our world, and what they've hooked so far are memories",
    stages: [
      { title: t("A Line From the Clouds", "Żyłka z chmur"), text: t("A fishing line hangs from the sky over a lake.", "Nad jeziorem z nieba zwisa żyłka wędkarska."),
        talk: "start", nodes: {
          a: { say: t("It's baited with a glowing worm. Every fish that bites gets pulled up into the clouds, and the village forgets it ever ate fish.", "Przynętą jest świecący robak. Każda ryba, która ugryzie, jest wciągana w chmury, a wioska zapomina, że kiedykolwiek jadła ryby."),
            opts: [
              { text: t("[Alteration] Weigh the line down.", "[Przemiana] Obciąż żyłkę."), check: { skill: "Alteration", dc: 45 }, ok: "pull", fail: "b" },
              { text: t("Grab the line and pull.", "Złap żyłkę i ciągnij."), go: "pull" },
              { text: t("Bite it. I mean, tie your own hook to it.", "Ugryź ją. To znaczy, przywiąż do niej własny haczyk."), go: "b" },
            ] },
          b: { say: t("The line jerks. Something up there noticed you.", "Żyłka szarpie. Coś tam w górze cię zauważyło."),
            opts: [{ text: t("Pull!", "Ciągnij!"), go: "pull" }] },
          pull: { say: t("You haul down a Hollow fisherman, grey and astonished, holding a basket of shimmering fish-shaped memories.", "Ściągasz rybaka z Pustki, szarego i zdumionego, z koszem migotliwych wspomnień w kształcie ryb."),
            opts: [
              { text: t("[Speech] Give the memories back. Fishing season's over.", "[Retoryka] Oddaj wspomnienia. Sezon wędkarski skończony."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "fight" },
              { text: t("Fight him for the basket.", "Walcz z nim o kosz."), go: "fight" },
            ] },
          fight: { say: t("He scrambles back up his own line, dropping the basket and a few strange grey fish.", "Wdrapuje się z powrotem po własnej żyłce, upuszczając kosz i kilka dziwnych szarych ryb."),
            opts: [{ text: t("Keep the fish.", "Zatrzymaj ryby."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_hollow_fish: { name: t("Hollow Fish", "Ryba z Pustki"), slot: "misc", value: 250, weight: 0.5,
      desc: t("Grey, cold, and slightly see-through. Alchemists would pay well. It tastes of nothing at all.", "Szara, zimna i lekko przezroczysta. Alchemicy dobrze by zapłacili. Nie smakuje kompletnie niczym.") } },
    reward: { gold: 80, items: ["nc_sq3_hollow_fish"], xp: ["Alteration", 30] },
    ways: { talk: { flag: "nc_line_returned" } },
  });

  // ---------------------------------------------------------------- #118 Mapmaker's Last Map
  A("npc-sq3-mapmaker", "An old mapmaker's desk with an unfinished map, one corner blank except for a small drawn X and the words 'it will be there'");
  NCSIDE.add("sq:roaming:mapmakers_last_map", {
    batch: B, region: "roaming", level: 12, place: "*town", art: "npc-sq3-mapmaker",
    giver: t("Svana, a mapmaker's daughter", "Svana, córka kartografa"),
    name: t("Mapmaker's Last Map", "Ostatnia mapa kartografa"),
    surprise: "the last place on the dead mapmaker's map doesn't exist yet: it appears only when you arrive, as if the map made it",
    stages: [
      { title: t("Finish the Map", "Dokończ mapę"), text: t("A dead mapmaker's daughter wants his last map finished.", "Córka zmarłego kartografa chce dokończyć jego ostatnią mapę."),
        talk: "start", nodes: {
          a: { say: t("Every place on it is checked off but one: an X by Lake Honrich, \"it will be there\". There's nothing at Lake Honrich. I looked.", "Wszystkie miejsca są odhaczone, z wyjątkiem jednego: krzyżyk przy Jeziorze Honrich, \"będzie tam\". Przy Jeziorze Honrich nic nie ma. Sprawdzałam."),
            opts: [{ text: t("I'll walk there with the map.", "Pójdę tam z mapą."), adv: true }] },
        } },
      { title: t("The X", "Krzyżyk"), text: t("Walk to the X near Lake Honrich, by Riften.", "Dojdź do krzyżyka przy Jeziorze Honrich, koło Rifeten."), go: "Riften" },
      { title: t("It Will Be There", "Będzie tam"), text: t("See what's at the X.", "Zobacz, co jest przy krzyżyku."),
        talk: "end", at: "Riften", nodes: {
          a: { say: t("As you reach the X the mist parts and there's a small stone tower that wasn't there a breath ago, door open, a candle lit, a chair facing the lake.", "Gdy docierasz do krzyżyka, mgła się rozstępuje i stoi tam mała kamienna wieża, której przed chwilą nie było, drzwi otwarte, świeca zapalona, krzesło zwrócone ku jezioru."),
            opts: [
              { text: t("Sit. Look at the lake.", "Usiądź. Popatrz na jezioro."), fin: "talk" },
              { text: t("[Speech] Bring Svana here.", "[Retoryka] Przyprowadź tu Svanę."), check: { skill: "Speech", dc: 20 }, okFin: "svana", failFin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_last_map: { name: t("The Last Map", "Ostatnia mapa"), slot: "misc", value: 700, weight: 0.2,
      desc: t("Every place checked off, including one that didn't exist until you got there. You find hidden places more easily.", "Wszystkie miejsca odhaczone, łącznie z jednym, którego nie było, dopóki nie dotarłeś. Łatwiej znajdujesz ukryte miejsca.") } },
    reward: { gold: 100, items: ["nc_sq3_last_map"], xp: ["Speech", 30] },
    ways: { svana: { flag: "nc_map_tower", xp: ["Speech", 20] }, talk: { flag: "nc_map_tower" } },
  });
  ADOPT("nc_sq3_last_map", { p: [["travel", 0.05, {}], ["dgsearch", 0.15, {}]] });

  // ---------------------------------------------------------------- #119 The Lie Market
  A("npc-sq3-liemarket", "A night market where buyers pay with whispered lies into jars, a smiling masked merchant at the biggest stall");
  NCSIDE.add("sq:roaming:lie_market", {
    batch: B, region: "roaming", level: 14, place: "*town", art: "npc-sq3-liemarket",
    giver: t("A pickpocket who's had enough", "Kieszonkowiec, który ma dość"),
    name: t("The Lie Market", "Targ kłamstw"),
    surprise: "a night market where you pay with lies; every lie you sell becomes a little true somewhere, and the biggest stall is run by the Hollow Smile himself",
    stages: [
      { title: t("Pay With a Lie", "Zapłać kłamstwem"), text: t("A secret night market takes lies as money.", "Tajny nocny targ przyjmuje kłamstwa jako zapłatę."),
        talk: "start", nodes: {
          a: { say: t("I told them my mother was a dragon. Got a silver ring. Next morning my mum had scales on her hands. It's not funny. Shut it down.", "Powiedziałem im, że moja matka jest smokiem. Dostałem srebrny pierścień. Następnego ranka mama miała łuski na dłoniach. To nie jest śmieszne. Zamknij ten targ."),
            opts: [{ text: t("Take me there.", "Zaprowadź mnie tam."), adv: true }] },
        } },
      { title: t("The Biggest Stall", "Największy stragan"), text: t("Find the market's owner.", "Znajdź właściciela targu."),
        talk: "stall", who: { name: t("The masked merchant", "Zamaskowany kupiec") }, nodes: {
          a: { say: t("\"One lie, any item. A big lie, a big item. Tell me you're happy, and I'll give you a crown.\" His mask smiles. Under it, so does he.", "\"Jedno kłamstwo, dowolny przedmiot. Duże kłamstwo, duży przedmiot. Powiedz mi, że jesteś {g:szczęśliwy|szczęśliwa}, a dam ci koronę\". Maska się uśmiecha. Pod nią on też."),
            opts: [
              { text: t("[Speech] Sell him a lie that ruins him: \"Nobody will ever believe you.\"", "[Retoryka] Sprzedaj mu kłamstwo, które go zrujnuje: \"Nikt ci już nigdy nie uwierzy\"."), check: { skill: "Speech", dc: 55 }, okFin: "talk", fail: "b" },
              { text: t("[Sneak] Empty his lie jars into the river.", "[Skradanie] Wylej jego słoje z kłamstwami do rzeki."), check: { skill: "Sneak", dc: 50 }, okFin: "sneak", fail: "b" },
              { text: t("Overturn the stall.", "Przewróć stragan."), go: "b" },
            ] },
          b: { say: t("The market folds up like a paper lantern and blows away. On the ground: a silver tongue charm, dropped in his hurry.", "Targ składa się jak papierowa latarnia i odlatuje z wiatrem. Na ziemi: srebrny amulet w kształcie języka, upuszczony w pośpiechu."),
            opts: [{ text: t("Pick it up.", "Podnieś go."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_liar_tongue", name: t("The Liar's Tongue", "Język kłamcy"), cat: "artifact", value: 1400, weight: 0.1, owner: "vaskareth",
      desc: t("A silver tongue the Hollow Smile dropped. Your words go down sweeter, and bribes cost less. It whispers when you're honest, annoyed.", "Srebrny język, który zgubił Wydrążony Uśmiech. Twoje słowa lepiej smakują, a łapówki kosztują mniej. Szepcze z irytacją, gdy mówisz prawdę."),
      pfx: [["enctalk", 0.08, {}], ["bribe", 0.15, {}]] }],
    reward: { gold: 150, items: ["tk_sq3_liar_tongue"], xp: ["Speech", 40] },
    ways: { sneak: { xp: ["Sneak", 30] } },
  });

  // ---------------------------------------------------------------- #120 Ten Thousand Steps (+ sequel)
  A("npc-sq3-pilgrim", "An old woman climbing the Seven Thousand Steps on her knees, a knotted counting cord in her hand");
  NCSIDE.add("sq:roaming:ten_thousand_steps", {
    batch: B, region: "roaming", level: 6, place: "Ivarstead", art: "npc-sq3-pilgrim",
    giver: t("Old Gerdur, a pilgrim", "Stara Gerdur, pielgrzymka"),
    name: t("Ten Thousand Steps", "Dziesięć tysięcy stopni"),
    surprise: "she isn't climbing for the gods: she's climbing on her knees for her son, who forgot her, because she believes the mountain gives back what's forgotten",
    stages: [
      { title: t("On Her Knees", "Na kolanach"), text: t("An old woman is climbing to High Hrothgar on her knees.", "Stara kobieta wspina się na kolanach do Wysokiego Hrothgaru."),
        talk: "start", nodes: {
          a: { say: t("Ten thousand steps, if you count both ways. My Einar forgot me last spring. Looked right through me. The mountain gives back what's lost, they say.", "Dziesięć tysięcy stopni, licząc w obie strony. Mój Einar zapomniał mnie zeszłej wiosny. Patrzył przeze mnie na wylot. Mówią, że góra oddaje to, co zgubione."),
            opts: [
              { text: t("I'll walk beside you.", "Pójdę obok ciebie."), adv: true },
              { text: t("[Restoration] Let me ease your knees.", "[Przywracanie] Pozwól, że ulżę twoim kolanom."), check: { skill: "Restoration", dc: 25 }, okAdv: true, fail: "b" },
            ] },
          b: { say: t("\"No. It has to hurt, or it doesn't count.\" She keeps climbing.", "\"Nie. Musi boleć, inaczej się nie liczy\". Wspina się dalej."),
            opts: [{ text: t("Then I'll walk beside you.", "To pójdę obok ciebie."), adv: true }] },
        } },
      { title: t("The Climb", "Wspinaczka"), text: t("Walk beside Gerdur up to High Hrothgar.", "Idź obok Gerdur aż do Wysokiego Hrothgaru."), go: "High Hrothgar" },
      { title: t("At the Top", "Na szczycie"), text: t("Stand with her at the top.", "Stań z nią na szczycie."),
        talk: "end", at: "High Hrothgar", nodes: {
          a: { say: t("At the top she ties her counting cord to the door and says her son's name into the wind, twice. Nothing happens. She smiles anyway. \"Now it's said.\"", "Na szczycie przywiązuje sznur do drzwi i dwa razy wypowiada na wiatr imię syna. Nic się nie dzieje. I tak się uśmiecha. \"Teraz jest wypowiedziane\"."),
            opts: [{ text: t("Help her back down.", "Pomóż jej zejść."), fin: "talk" }] },
        } },
    ],
    reward: { gold: 40, xp: ["Restoration", 30] },
    ways: { talk: { flag: "nc_gerdur_climbed", items: ["tk_sq3_counting_cord"] } },
    trinkets: [{ id: "tk_sq3_counting_cord", name: t("Gerdur's Counting Cord", "Sznur Gerdur do liczenia"), cat: "keepsake", value: 300, weight: 0.1,
      desc: t("Ten thousand knots, one per step. Long roads tire you less.", "Dziesięć tysięcy węzłów, po jednym na stopień. Długie drogi męczą cię mniej."),
      pfx: [["travel", 0.06, {}], ["regensp", 0.08, {}]] }],
  });
  NCSIDE.add("sq:roaming:einar_remembers", {
    batch: B, region: "roaming", level: 8, place: "Ivarstead", art: "npc-sq3-pilgrim",
    after: { q: "sq:roaming:ten_thousand_steps", wait: 7200 },
    giver: t("Einar, Gerdur's son", "Einar, syn Gerdur"),
    name: t("Einar Remembers", "Einar sobie przypomina"),
    surprise: "the son comes looking for you, not his mother: a cord tied at High Hrothgar unpicked his forgetting, and he doesn't know how to face her",
    stages: [
      { title: t("A Man With a Question", "Człowiek z pytaniem"), text: t("A man in Ivarstead has been asking about you.", "W Ivarstead ktoś o ciebie wypytuje."),
        talk: "start", nodes: {
          a: { say: t("\"I woke up and remembered I have a mother. She climbed a mountain for me on her knees. How do I... what do I say to her?\"", "\"Obudziłem się i przypomniałem sobie, że mam matkę. Wspięła się dla mnie na górę na kolanach. Jak ja... co ja mam jej powiedzieć?\""),
            opts: [
              { text: t("\"Hello, Mother\" is enough.", "\"Dzień dobry, mamo\" wystarczy."), fin: "talk" },
              { text: t("[Speech] Go with her up the steps next time. Standing.", "[Retoryka] Następnym razem wejdź z nią po tych stopniach. Na stojąco."), check: { skill: "Speech", dc: 30 }, okFin: "kind", failFin: "talk" },
            ] },
        } },
    ],
    reward: { gold: 60, xp: ["Speech", 40] },
    ways: { kind: { xp: ["Speech", 20], flag: "nc_einar_climbs" } },
  });
})();
