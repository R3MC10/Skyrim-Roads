/* nc_side_b3_whiterun.js: side quests in Whiterun Hold, batch 3. Theme: refugees, faces, the price of kindness.
   [OURS, new campaign, HIDDEN] Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #4, #5, #6, #7 (+ sequel), #8, #10. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_b3_whiterun.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const ADOPT = (id, fx) => { try { if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) NCGEARDATA.ADOPT[id] = ["side quest (batch 3, Whiterun Hold)", fx || null]; } catch (e) { /* registry optional */ } };
  const B = 3;

  // ---------------------------------------------------------------- #4 Camp Bread
  A("npc-sq3-baker", "Hulda Two-Ovens, a broad refugee baker with flour to the elbows, standing at a clay oven in a tent camp");
  NCSIDE.add("sq:whiterun:camp_bread", {
    batch: B, region: "whiterun", level: 3, place: "Whiterun", art: "npc-sq3-baker",
    giver: t("Hulda Two-Ovens, a refugee baker", "Hulda Dwa Piece, piekarka z obozu"),
    name: t("Camp Bread", "Chleb z obozu"),
    surprise: "the flour thief isn't a refugee: it's a starving Gnawhound pup that eats grain because it's never tasted meat",
    stages: [
      { title: t("No Flour", "Brak mąki"), text: t("The refugee bakery outside Whiterun is out of flour. Someone steals a sack every night.", "Obozowej piekarni pod Białą Granią skończyła się mąka. Co noc ktoś kradnie worek."),
        talk: "start", nodes: {
          a: { say: t("Forty mouths, one oven, and every night a sack goes. The guards say it's one of us. It isn't.", "Czterdzieści gąb, jeden piec, a co noc znika worek. Straż mówi, że to ktoś z nas. To nie my."),
            opts: [
              { text: t("I'll watch the stores tonight.", "Popilnuję dziś w nocy zapasów."), adv: true },
              { text: t("[Sneak] Show me the tracks first.", "[Skradanie] Najpierw pokaż mi ślady."), check: { skill: "Sneak", dc: 25 }, ok: "tracks", fail: "tracks" },
            ] },
          tracks: { say: t("Small paw prints. And teeth marks on the sacks, but no flour dropped. Whatever it is, it eats it all.", "Małe ślady łap. Na workach ślady zębów, ale ani grama rozsypanej mąki. Cokolwiek to jest, zjada wszystko."),
            opts: [{ text: t("Then it'll come back tonight.", "To dziś znów przyjdzie."), adv: true }] },
        } },
      { title: t("The Night Watch", "Nocna warta"), text: t("Wait by the stores at Whiterun after dark.", "Zaczekaj po zmroku przy zapasach pod Białą Granią."),
        talk: "night", who: { name: t("The thief", "Złodziej") }, nodes: {
          a: { say: t("A grey pup, all ribs, drags a sack into the dark. Its eyes are wrong. Hollow-wrong. It's shaking.", "Szary szczeniak, sama skóra i kości, wlecze worek w ciemność. Oczy ma złe. Pustkowe. Cały drży."),
            opts: [
              { text: t("[Speech] Easy, little one. Easy.", "[Retoryka] Spokojnie, mały. Spokojnie."), check: { skill: "Speech", dc: 30 }, ok: "calm", fail: "bite" },
              { text: t("Toss it a strip of meat.", "Rzuć mu pasek mięsa."), go: "meat" },
              { text: t("Draw your blade.", "Dobądź ostrza."), go: "blade" },
            ] },
          bite: { say: t("It snaps, then flops down whimpering. It's too weak to run.", "Kłapie zębami, a potem pada i skomle. Jest zbyt słaby, żeby uciec."),
            opts: [{ text: t("Toss it a strip of meat.", "Rzuć mu pasek mięsa."), go: "meat" }, { text: t("Draw your blade.", "Dobądź ostrza."), go: "blade" }] },
          calm: { say: t("It stops. It lets you touch its head. Hulda, behind you, whispers: \"It's a baby.\"", "Zatrzymuje się. Pozwala dotknąć łba. Hulda szepcze za tobą: \"To przecież dziecko\"."),
            opts: [{ text: t("Toss it a strip of meat.", "Rzuć mu pasek mięsa."), go: "meat" }] },
          meat: { say: t("It sniffs. It eats. Then it looks at you like you just invented the world. It's never had meat before.", "Wącha. Je. A potem patrzy na ciebie, jakbyś właśnie wymyślił świat. Nigdy wcześniej nie jadł mięsa."),
            opts: [
              { text: t("Come here. You're with me now.", "Chodź tu. Teraz jesteś ze mną."), fin: "adopt" },
              { text: t("Carry it out to the plains and let it go.", "Zanieś go na równinę i wypuść."), fin: "wild" },
            ] },
          blade: { say: t("Hulda grabs your arm. \"Not in front of the children. It's hungry, not wicked. Like us.\"", "Hulda łapie cię za rękę. \"Nie przy dzieciach. Jest głodny, a nie zły. Jak my\"."),
            opts: [{ text: t("Fine. Toss it a strip of meat.", "Dobra. Rzuć mu pasek mięsa."), go: "meat" }, { text: t("It's Hollow. It dies.", "To stwór Pustki. Zginie."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_gnaw_collar", name: t("Little Gnaw's Collar", "Obroża Małego Gryza"), cat: "keepsake", value: 400, weight: 0.3,
      desc: t("A rope collar with one bread crust tied on. The pup you saved still sniffs out the Hollow for you.", "Sznurkowa obroża z przywiązaną skórką chleba. Uratowany szczeniak dalej wywęszy dla ciebie Pustkę."),
      pfx: [["out", 0.06, { tag: ["hollow"] }]], on: [{ ev: "turn", ch: 0.15, do: { guard: 4 }, say: t("Little Gnaw growls at the dark", "Mały Gryz warczy w ciemność") }] }],
    reward: { gold: 60, xp: ["Speech", 20] },
    ways: { adopt: { items: ["tk_sq3_gnaw_collar"], flag: "nc_pet_gnaw" }, wild: { xp: ["Speech", 30], flag: "nc_gnaw_wild" }, fight: { xp: ["One-Handed", 30] } },
  });

  // ---------------------------------------------------------------- #5 The Giant's Visitor
  A("npc-sq3-giant", "A grey-bearded giant sitting cross-legged outside Whiterun's gate, a young mammoth leaning against his shoulder");
  NCSIDE.add("sq:whiterun:giants_visitor", {
    batch: B, region: "whiterun", level: 6, place: "Whiterun", art: "npc-sq3-giant",
    giver: t("Commander Caius, Whiterun guard", "Komendant Kajusz, straż Białej Grani"),
    name: t("The Giant's Visitor", "Gość olbrzyma"),
    surprise: "the giant isn't attacking: the mammoth is waiting for the farmer who saved it as a calf, and the farmer now remembers nothing",
    stages: [
      { title: t("Something at the Gate", "Coś pod bramą"), text: t("A giant and a mammoth sit outside Whiterun's gate and won't move.", "Olbrzym i mamut siedzą pod bramą Białej Grani i ani drgną."),
        talk: "start", nodes: {
          a: { say: t("Three days. He just sits. My men want to charge him and I'd rather keep my men.", "Trzy dni. Po prostu siedzi. Moi ludzie chcą go zaatakować, a ja wolałbym ich zatrzymać przy życiu."),
            opts: [
              { text: t("Let me talk to him.", "Pozwól mi z nim pogadać."), go: "giant" },
              { text: t("[Speech] Nobody charges anything until I've looked.", "[Retoryka] Nikt nikogo nie atakuje, dopóki nie zobaczę."), check: { skill: "Speech", dc: 30 }, ok: "giant", fail: "giant" },
            ] },
          giant: { say: t("The giant draws in the dust with a finger: a farmhouse, a tiny mammoth, a man with a bucket. Then he points at the gate.", "Olbrzym rysuje palcem w pyle: zagroda, maleńki mamut, człowiek z wiadrem. Potem pokazuje na bramę."),
            opts: [{ text: t("He's looking for someone. A farmer.", "On kogoś szuka. Jakiegoś rolnika."), adv: true }] },
        } },
      { title: t("The Man With the Bucket", "Człowiek z wiadrem"), text: t("Ask at Chillfurrow Farm about a farmer who once raised a mammoth calf.", "Popytaj w Zagrodzie Zimnej Bruzdy o rolnika, który kiedyś wychował małego mamuta."),
        talk: "farm", at: "Chillfurrow Farm", who: { name: t("Old Ennar", "Stary Ennar") }, nodes: {
          a: { say: t("His daughter answers: \"Father doesn't remember us. He doesn't remember anything. Some days he asks for a calf called Pebble.\"", "Odpowiada córka: \"Ojciec nas nie pamięta. Niczego nie pamięta. Czasem pyta o cielaka imieniem Kamyk\"."),
            opts: [
              { text: t("Pebble is at Whiterun's gate. A bit bigger now.", "Kamyk siedzi pod bramą Białej Grani. Trochę urósł."), go: "b" },
              { text: t("[Restoration] Let me look at him.", "[Przywracanie] Pozwól, że go obejrzę."), check: { skill: "Restoration", dc: 40 }, ok: "heal", fail: "b" },
            ] },
          heal: { say: t("It isn't the Hollow, just old age. But your warmth makes him smile and say \"Pebble\" twice.", "To nie Pustka, tylko starość. Ale od twojego ciepła uśmiecha się i dwa razy mówi \"Kamyk\"."),
            opts: [{ text: t("Then let's take him to Pebble.", "To zabierzmy go do Kamyka."), go: "b" }] },
          b: { say: t("\"He can't walk that far.\" She looks at the road. \"But a mammoth could carry him.\"", "\"On tak daleko nie dojdzie\". Patrzy na drogę. \"Ale mamut by go doniósł\"."),
            opts: [{ text: t("Bring them here.", "Przyprowadzę ich tutaj."), adv: true }] },
        } },
      { title: t("Pebble", "Kamyk"), text: t("Lead the giant and the mammoth from Whiterun's gate to Chillfurrow Farm.", "Przeprowadź olbrzyma i mamuta spod bramy Białej Grani do Zagrody Zimnej Bruzdy."),
        talk: "reunion", at: "Chillfurrow Farm", who: { name: t("Pebble", "Kamyk") }, nodes: {
          a: { say: t("The mammoth kneels. The old man puts his hand on its trunk and says, clear as day, \"You got big.\" The giant weeps like a landslide.", "Mamut klęka. Starzec kładzie dłoń na trąbie i mówi wyraźnie: \"Ale urosłeś\". Olbrzym płacze jak lawina."),
            opts: [
              { text: t("Let them stay a while.", "Niech zostaną tu na chwilę."), fin: "talk" },
              { text: t("[Speech] Tell the guards this farm is under the giant's protection now.", "[Retoryka] Powiedz straży, że ta zagroda jest teraz pod opieką olbrzyma."), check: { skill: "Speech", dc: 45 }, okFin: "pact", failFin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_mammoth_cloak: { name: t("Pebble's Winter Cloak", "Zimowy płaszcz Kamyka"), slot: "cloak", type: "cloth", armor: 8, weight: 3, value: 900,
      desc: t("Woven from mammoth hair the giant combed out for you. It smells of hay and kindness.", "Utkany z mamuciej sierści, którą olbrzym dla ciebie wyczesał. Pachnie sianem i dobrocią.") } },
    reward: { gold: 80, items: ["nc_sq3_mammoth_cloak"], xp: ["Speech", 30] },
    ways: { pact: { flag: "nc_giant_pact", gold: 120 } },
  });
  ADOPT("nc_sq3_mammoth_cloak", { p: [["in", -0.04, {}], ["carry", 25, {}]] });

  // ---------------------------------------------------------------- #6 League Votes
  A("npc-sq3-clerk", "Brother Varn, a pale Moot clerk with ink-black fingernails, holding a stack of ballots too neatly");
  NCSIDE.add("sq:whiterun:league_votes", {
    batch: B, region: "whiterun", level: 9, place: "Whiterun", art: "npc-sq3-clerk",
    giver: t("Proventus Avenicci, the steward", "Proventus Avenicci, zarządca"),
    name: t("League Votes", "Głosy Ligi"),
    surprise: "one voter on the roll died last winter and keeps voting: the clerk raises the dead at night to fill his ballots",
    stages: [
      { title: t("Count the Votes", "Policz głosy"), text: t("The steward needs an honest counter for the Moot vote in Whiterun.", "Zarządca potrzebuje uczciwego liczącego do głosowania Wiecu w Białej Grani."),
        talk: "start", nodes: {
          a: { say: t("Half the hold says the vote's rigged, the other half says the first half is lying. Count it. You're nobody's.", "Pół ziemi mówi, że głosowanie jest ustawione, druga połowa, że pierwsza kłamie. Policz. Ty nie należysz do nikogo."),
            opts: [{ text: t("Show me the ballots.", "Pokaż mi karty."), go: "b" }] },
          b: { say: t("Two hundred and twelve names. Each signed in its own hand. One of them is Olfina's late uncle Hrald.", "Dwieście dwanaście nazwisk. Każde podpisane własną ręką. Jedno z nich to nieżyjący wuj Olfiny, Hrald."),
            opts: [
              { text: t("Hrald is dead. Who signed for him?", "Hrald nie żyje. Kto podpisał za niego?"), adv: true },
              { text: t("[Enchanting] The ink is warm. Something's wrong with it.", "[Zaklinanie] Atrament jest ciepły. Coś z nim nie tak."), check: { skill: "Enchanting", dc: 35 }, okAdv: true, fail: "b2" },
            ] },
          b2: { say: t("The ink smells of grave-dirt. You're sure of that much.", "Atrament pachnie cmentarną ziemią. Tyle wiesz na pewno."),
            opts: [{ text: t("Then somebody's digging.", "To znaczy, że ktoś kopie."), adv: true }] },
        } },
      { title: t("The Dead Voter", "Zmarły wyborca"), text: t("Watch Hrald's grave in the Hall of the Dead.", "Popilnuj grobu Hralda w Sali Umarłych."),
        talk: "grave", who: { name: t("Brother Varn", "Brat Varn") }, nodes: {
          a: { say: t("At midnight Hrald shuffles out, signs a ballot by lantern-light and lies back down. The Moot clerk holds the lantern.", "O północy Hrald wychodzi, przy latarni podpisuje kartę i kładzie się z powrotem. Latarnię trzyma pisarz Wiecu."),
            opts: [
              { text: t("[Speech] Every guard in town will hear this. Unless you confess.", "[Retoryka] Usłyszy o tym każdy strażnik w mieście. Chyba że się przyznasz."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "run" },
              { text: t("[Sneak] Take his ledger while he works.", "[Skradanie] Zabierz mu księgę, kiedy pracuje."), check: { skill: "Sneak", dc: 40 }, okFin: "sneak", fail: "run" },
              { text: t("Step into the light.", "Wejdź w światło."), go: "run" },
            ] },
          run: { say: t("He drops the lantern and flees toward Dustman's Cairn, the dead clattering after him.", "Upuszcza latarnię i ucieka w stronę Kurhanu Prochowego, a umarli stukają za nim."),
            opts: [{ text: t("After him.", "Za nim."), adv: true }] },
        } },
      { title: t("The Clerk's Cairn", "Kurhan pisarza"), text: t("Corner the necromancer clerk in Dustman's Cairn.", "Dopadnij pisarza-nekromantę w Kurhanie Prochowym."), clear: "Dustman's Cairn" },
      { title: t("A Clean Count", "Czyste liczenie"), text: t("Bring the truth to the steward in Whiterun.", "Zanieś prawdę zarządcy w Białej Grani."),
        talk: "end", at: "Whiterun", nodes: {
          a: { say: t("\"Forty dead voters. Both sides had them.\" Proventus sits down hard. \"Then the vote is void, and both sides owe you.\"", "\"Czterdziestu martwych wyborców. Obie strony ich miały\". Proventus ciężko siada. \"Głosowanie nieważne, a obie strony mają u ciebie dług\"."),
            opts: [{ text: t("Count it again. With the living.", "Policzmy jeszcze raz. Z żywymi."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_clerks_quill: { name: t("The Honest Quill", "Uczciwe pióro"), slot: "misc", value: 500, weight: 0.1,
      desc: t("Varn's quill, cleaned of grave ink. It refuses to write a lie: the nib snaps every time.", "Pióro Varna, oczyszczone z cmentarnego atramentu. Nie napisze kłamstwa: stalówka za każdym razem pęka.") } },
    reward: { gold: 150, items: ["nc_sq3_clerks_quill"], xp: ["Speech", 30] },
    ways: { talk: { flag: "ncrep:league", gold: 100 }, sneak: { flag: "ncrep:accord", xp: ["Sneak", 40] }, fight: { flag: "ncrep:league" } },
  });

  // ---------------------------------------------------------------- #7 The Statue That Moved (+ sequel)
  A("npc-sq3-sigrid", "Sigrid, an eight-year-old girl with a too-big helmet, sitting at the foot of a stone statue in Whiterun's Wind District");
  NCSIDE.add("sq:whiterun:statue_moved", {
    batch: B, region: "whiterun", level: 2, place: "Whiterun", art: "npc-sq3-sigrid",
    giver: t("Heimskr, the preacher", "Heimskr, kaznodzieja"),
    name: t("The Statue That Moved", "Posąg, który się obrócił"),
    surprise: "nothing supernatural: an eight-year-old girl turned the statue a little every night so it would face her father's grave",
    stages: [
      { title: t("A Sign!", "Znak!"), text: t("The statue in the Wind District turned overnight. Heimskr calls it a sign.", "Posąg w Dzielnicy Wiatru obrócił się w nocy. Heimskr mówi, że to znak."),
        talk: "start", nodes: {
          a: { say: t("It TURNED! A quarter-turn in a week! The gods are looking away from us, or toward something!", "OBRÓCIŁ SIĘ! Ćwierć obrotu w tydzień! Bogowie odwracają od nas wzrok albo patrzą na coś!"),
            opts: [
              { text: t("I'll find out what it's looking at.", "Sprawdzę, na co patrzy."), go: "b" },
              { text: t("[Smithing] Let me see the base.", "[Kowalstwo] Pokaż mi podstawę."), check: { skill: "Smithing", dc: 20 }, ok: "base", fail: "b" },
            ] },
          base: { say: t("Fresh scrape marks, and a wooden wedge. Small hands, lots of patience.", "Świeże rysy i drewniany klin. Małe ręce, dużo cierpliwości."),
            opts: [{ text: t("Somebody's turning it. Tonight I'll see who.", "Ktoś go obraca. Dziś w nocy zobaczę kto."), adv: true }] },
          b: { say: t("It faces the Hall of the Dead now. Heimskr says that's a curse.", "Teraz patrzy na Salę Umarłych. Heimskr twierdzi, że to klątwa."),
            opts: [{ text: t("I'll watch it tonight.", "Popilnuję go dziś w nocy."), adv: true }] },
        } },
      { title: t("Small Hands", "Małe ręce"), text: t("Watch the statue at night.", "Popilnuj posągu nocą."),
        talk: "night", who: { name: t("Sigrid", "Sigrid") }, nodes: {
          a: { say: t("A girl in a too-big helmet pushes the statue with her whole body. \"Papa's grave is over there. I want him to see it.\"", "Dziewczynka w za dużym hełmie pcha posąg całym ciałem. \"Grób taty jest tam. Chcę, żeby go widział\"."),
            opts: [
              { text: t("Let me help you push.", "Pomogę ci pchać."), fin: "help" },
              { text: t("[Speech] Your papa can see you from anywhere, you know.", "[Retoryka] Wiesz, twój tata widzi cię z każdego miejsca."), check: { skill: "Speech", dc: 25 }, okFin: "talk", fail: "a2" },
              { text: t("Tell Heimskr the truth.", "Powiedz Heimskrowi prawdę."), fin: "truth" },
            ] },
          a2: { say: t("\"No he can't. He's under the ground.\" She keeps pushing.", "\"Nieprawda. Jest pod ziemią\". Pcha dalej."),
            opts: [{ text: t("Then let me help you push.", "To pomogę ci pchać."), fin: "help" }] },
        } },
    ],
    reward: { gold: 20, xp: ["Speech", 20] },
    ways: { help: { flag: "nc_sigrid_friend", items: ["tk_sq3_statue_chip"] }, talk: { flag: "nc_sigrid_friend", items: ["tk_sq3_statue_chip"] }, truth: { xp: ["Speech", 20] } },
    trinkets: [{ id: "tk_sq3_statue_chip", name: t("Chip of the Turned Statue", "Odprysk obróconego posągu"), cat: "keepsake", value: 250, weight: 0.5,
      desc: t("Sigrid broke it off \"so you remember to look at people\". Shrine blessings last longer.", "Sigrid odłupała go, \"żebyś pamiętał, żeby patrzeć na ludzi\". Błogosławieństwa kapliczek trwają dłużej."),
      pfx: [["bless", 1, {}]] }],
  });
  NCSIDE.add("sq:whiterun:statue_recruit", {
    batch: B, region: "whiterun", level: 8, place: "Whiterun", art: "npc-sq3-sigrid",
    after: { q: "sq:whiterun:statue_moved", wait: 7200 },
    giver: t("Sigrid, older now", "Sigrid, już starsza"),
    name: t("The Smallest Warden", "Najmniejsza strażniczka"),
    surprise: "Sigrid has signed up with the Gate Wardens as a runner, and the first gate she's sent to is the one her father died closing",
    stages: [
      { title: t("A Runner's Badge", "Odznaka gońca"), text: t("Sigrid wants to show you something.", "Sigrid chce ci coś pokazać."),
        talk: "start", nodes: {
          a: { say: t("Look! A Warden's runner badge! They said I'm too small, so I ran up the Cloud District stairs forty times until they said yes.", "Patrz! Odznaka gońca Strażników! Powiedzieli, że jestem za mała, więc czterdzieści razy wbiegłam po schodach Dzielnicy Chmur, aż się zgodzili."),
            opts: [{ text: t("Where are they sending you?", "Dokąd cię wysyłają?"), go: "b" }] },
          b: { say: t("A message to Fort Greymoor. It's where papa... it's just a message.", "Z wiadomością do Fortu Szara Przystań. Tam, gdzie tata... to tylko wiadomość."),
            opts: [
              { text: t("I'll walk with you.", "Pójdę z tobą."), adv: true },
              { text: t("[Speech] Let me carry it. You stay.", "[Retoryka] Pozwól, że ja ją zaniosę. Ty zostań."), check: { skill: "Speech", dc: 50 }, okFin: "talk", fail: "c" },
            ] },
          c: { say: t("\"No. It's MY message.\" She's already out the gate.", "\"Nie. To MOJA wiadomość\". Już jest za bramą."),
            opts: [{ text: t("Wait for me!", "Zaczekaj na mnie!"), adv: true }] },
        } },
      { title: t("Fort Greymoor", "Fort Szara Przystań"), text: t("Keep Sigrid safe on the way to Fort Greymoor.", "Dopilnuj, żeby Sigrid bezpiecznie dotarła do Fortu Szara Przystań."), clear: "Fort Greymoor" },
      { title: t("The Message", "Wiadomość"), text: t("See what Sigrid does with her message.", "Zobacz, co Sigrid zrobi z wiadomością."),
        talk: "end", at: "Fort Greymoor", nodes: {
          a: { say: t("She hands it over, then stands where her father stood, very straight. \"I'm not scared,\" she says, scared.", "Oddaje ją, a potem staje tam, gdzie stał jej ojciec, bardzo prosto. \"Nie boję się\", mówi przestraszona."),
            opts: [{ text: t("Neither was he. Stand with me.", "On też się nie bał. Stań przy mnie."), fin: "fight" }] },
        } },
    ],
    reward: { gold: 120, xp: ["Blocking", 30] },
    ways: { fight: { flag: "nc_sigrid_warden" }, talk: { flag: "nc_sigrid_warden" } },
  });

  // ---------------------------------------------------------------- #8 Battle-Born Wedding
  A("npc-sq3-alfhild", "Alfhild Battle-Born in a wedding gown, holding a dagger behind her back, eyes on her future mother-in-law");
  NCSIDE.add("sq:whiterun:battleborn_wedding", {
    batch: B, region: "whiterun", level: 10, place: "Whiterun", art: "npc-sq3-alfhild",
    giver: t("Olfrid Battle-Born", "Olfrid Zrodzony w Boju"),
    name: t("Battle-Born Wedding", "Wesele Zrodzonych w Boju"),
    surprise: "everyone suspects the Gray-Mane bride is a Smiler; she isn't, the groom's own mother is, and has been for a year",
    stages: [
      { title: t("A Wedding Nobody Wants", "Wesele, którego nikt nie chce"), text: t("A Battle-Born is marrying a Gray-Mane. Olfrid wants the bride checked.", "Ktoś z Zrodzonych w Boju żeni się z Szarą Grzywą. Olfrid chce, żeby sprawdzić pannę młodą."),
        talk: "start", nodes: {
          a: { say: t("My son marries a Gray-Mane in two days. She smiles too much. Smilers smile. Look into it.", "Mój syn za dwa dni bierze Szarą Grzywę. Ona za dużo się uśmiecha. Uśmiechacze się uśmiechają. Zbadaj to."),
            opts: [{ text: t("I'll go to the wedding feast.", "Pójdę na weselną ucztę."), adv: true }] },
        } },
      { title: t("The Feast", "Uczta"), text: t("Watch the wedding feast in Whiterun.", "Obserwuj weselną ucztę w Białej Grani."),
        talk: "feast", who: { name: t("Bergritte Battle-Born", "Bergritte Zrodzona w Boju") }, nodes: {
          a: { say: t("The bride is nervous and sweet. The groom's mother, Bergritte, pours wine and never once blinks.", "Panna młoda jest zdenerwowana i miła. Matka pana młodego, Bergritte, nalewa wino i ani razu nie mruga."),
            opts: [
              { text: t("[Illusion] Look at Bergritte's shadow.", "[Iluzja] Przyjrzyj się cieniowi Bergritte."), check: { skill: "Illusion", dc: 40 }, ok: "smiler", fail: "b" },
              { text: t("Ask Bergritte about her late husband.", "Zapytaj Bergritte o zmarłego męża."), go: "b" },
              { text: t("Accuse the bride, as Olfrid wants.", "Oskarż pannę młodą, jak chce Olfrid."), go: "bride" },
            ] },
          b: { say: t("\"Husband?\" She smiles wider. \"Oh. Yes. Him.\" She can't remember his name. Her own husband's.", "\"Męża?\" Uśmiecha się szerzej. \"A. Tak. Jego\". Nie pamięta jego imienia. Własnego męża."),
            opts: [{ text: t("You're not Bergritte.", "Nie jesteś Bergritte."), go: "smiler" }] },
          bride: { say: t("The bride bursts into tears. Bergritte laughs a laugh that goes on a beat too long.", "Panna młoda wybucha płaczem. Bergritte śmieje się śmiechem, który trwa o takt za długo."),
            opts: [{ text: t("Wait. That laugh.", "Chwila. Ten śmiech."), go: "smiler" }] },
          smiler: { say: t("Her face slips like a wet mask. \"A year in this family. Do you know how BORING they are?\"", "Twarz zsuwa się jej jak mokra maska. \"Rok w tej rodzinie. Wiesz, jacy oni są NUDNI?\""),
            opts: [
              { text: t("[Speech] Leave quietly and the wedding goes on.", "[Retoryka] Odejdź po cichu, a wesele potrwa dalej."), check: { skill: "Speech", dc: 55 }, okFin: "save", fail: "fight" },
              { text: t("Stop the wedding. Everyone out!", "Przerwać wesele. Wszyscy wynocha!"), go: "fight" },
            ] },
          fight: { say: t("She flees through the kitchen toward the plains, laughing.", "Ucieka przez kuchnię na równinę, śmiejąc się."),
            opts: [{ text: t("Hunt her down.", "Dopadnij ją."), adv: true }] },
        } },
      { title: t("The Mother's Face", "Twarz matki"), text: t("Hunt the Smiler to Halted Stream Camp.", "Wytrop Uśmiechacza w Obozie przy Zatamowanym Strumieniu."), clear: "Halted Stream Camp" },
      { title: t("Vows", "Przysięga"), text: t("Return to the wedding in Whiterun.", "Wróć na wesele w Białej Grani."),
        talk: "end", at: "Whiterun", nodes: {
          a: { say: t("The real Bergritte was found alive in the smugglers' cellar, thin and furious. She insists the wedding go on. Olfrid hands you the family sword.", "Prawdziwą Bergritte znaleziono żywą w piwnicy przemytników, chudą i wściekłą. Upiera się, żeby wesele trwało dalej. Olfrid wręcza ci rodzinny miecz."),
            opts: [{ text: t("Raise a cup.", "Wznieś kielich."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq3_heirloom_sword: { name: t("Battle-Born Heirloom", "Dziedzictwo Zrodzonych w Boju"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 14, weight: 12, value: 1100,
      desc: t("Given by a family to the stranger who saved their mother. Its pommel has a Gray-Mane rune scratched on, newly.", "Dany przez rodzinę obcemu, który uratował ich matkę. Na głowicy ktoś niedawno wyrył runę Szarej Grzywy.") } },
    reward: { gold: 150, items: ["nc_sq3_heirloom_sword"], xp: ["Speech", 30] },
    ways: { save: { flag: "nc_wedding_quiet", gold: 100 } },
  });
  ADOPT("nc_sq3_heirloom_sword", { p: [["out", 0.08, { tag: ["humanoid"] }]] });

  // ---------------------------------------------------------------- #10 The Hay Maze
  A("npc-sq3-farmer", "Hrogar Pennywise, a farmer in a straw hat selling tickets at the entrance of a towering hay maze");
  NCSIDE.add("sq:whiterun:hay_maze", {
    batch: B, region: "whiterun", level: 5, place: "Loreius Farm", art: "npc-sq3-farmer",
    giver: t("Hrogar Pennywise, a farmer with ideas", "Hrogar Grosz, rolnik z pomysłami"),
    name: t("The Hay Maze", "Labirynt z siana"),
    surprise: "the thing living in the middle of the maze is a lonely spriggan sapling who thinks the maze was built for her, and loves it",
    stages: [
      { title: t("Tickets, Five Septims", "Bilety po pięć septimów"), text: t("A farmer built a hay maze to sell tickets. Visitors come out scared.", "Rolnik zbudował labirynt z siana i sprzedaje bilety. Goście wychodzą przestraszeni."),
        talk: "start", nodes: {
          a: { say: t("Best idea I ever had! Except something in the middle moves the walls and sings. Customers want their money back.", "Najlepszy pomysł w moim życiu! Tylko coś w środku przesuwa ściany i śpiewa. Klienci chcą zwrotu pieniędzy."),
            opts: [{ text: t("I'll go in.", "Wejdę."), adv: true }] },
        } },
      { title: t("The Middle", "Środek"), text: t("Find the middle of the maze.", "Znajdź środek labiryntu."),
        talk: "middle", who: { name: t("The Sapling", "Sadzonka") }, nodes: {
          a: { say: t("A spriggan no taller than a goat sits in a ring of sunflowers. \"You came! Nobody ever reaches me. I made the walls so pretty.\"", "Sprigganka nie wyższa od kozy siedzi w kręgu słoneczników. \"Przyszedłeś! Nikt do mnie nie dochodzi. Zrobiłam takie ładne ściany\"."),
            opts: [
              { text: t("[Speech] You're scaring the visitors.", "[Retoryka] Straszysz gości."), check: { skill: "Speech", dc: 30 }, ok: "deal", fail: "sad" },
              { text: t("[Alchemy] Offer her a fertilizer tonic.", "[Alchemia] Zaproponuj jej tonik nawozowy."), check: { skill: "Alchemy", dc: 35 }, ok: "deal", fail: "sad" },
              { text: t("You have to leave.", "Musisz stąd odejść."), go: "sad" },
            ] },
          sad: { say: t("Her leaves droop and the whole maze sighs. \"Everyone wants me to leave somewhere.\"", "Liście jej opadają, a cały labirynt wzdycha. \"Wszyscy chcą, żebym gdzieś odeszła\"."),
            opts: [
              { text: t("All right. What if you stayed, and played nice?", "Dobrze. A gdybyś została i była grzeczna?"), go: "deal" },
              { text: t("Then I'll carry you to the forest.", "To zaniosę cię do lasu."), fin: "move" },
            ] },
          deal: { say: t("\"I can be the maze's guardian! I'll guard the whole farm!\" The walls rustle with joy.", "\"Mogę być strażniczką labiryntu! Będę pilnować całej zagrody!\" Ściany szeleszczą z radości."),
            opts: [{ text: t("Let's tell Hrogar.", "Powiedzmy Hrogarowi."), adv: true }] },
        } },
      { title: t("The Guardian", "Strażniczka"), text: t("Tell Hrogar what lives in his maze.", "Powiedz Hrogarowi, kto mieszka w jego labiryncie."),
        talk: "end", nodes: {
          a: { say: t("\"A singing spriggan? Kids will pay DOUBLE!\" He's already painting a new sign.", "\"Śpiewająca sprigganka? Dzieciaki zapłacą PODWÓJNIE!\" Już maluje nowy szyld."),
            opts: [{ text: t("Be nice to her.", "Bądź dla niej dobry."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_sunflower_crown: { name: t("The Sapling's Sunflower Crown", "Słonecznikowa korona Sadzonki"), slot: "head", type: "cloth", armor: 2, weight: 0.5, value: 450,
      desc: t("It never wilts. Bees follow you, politely.", "Nigdy nie więdnie. Pszczoły chodzą za tobą, grzecznie.") } },
    reward: { gold: 40, items: ["nc_sq3_sunflower_crown"], xp: ["Speech", 25] },
    ways: { talk: { flag: "nc_maze_guardian" }, move: { xp: ["Alchemy", 25] } },
  });
  ADOPT("nc_sq3_sunflower_crown", { p: [["gyield", 0.15, {}]] });
})();
