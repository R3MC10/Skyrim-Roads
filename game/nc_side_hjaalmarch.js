/* nc_side_hjaalmarch.js: hand-written side quests in Hjaalmarch. Theme: bargains, lights in the marsh. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #35, #38 (+ sequel), #41 (+ sequel), #42. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_hjaalmarch.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #35 Marsh Lights
  A("npc-sq-tallyman", "A Tallyman in the marsh: a hooded clerk with a lantern and a ledger, feet not quite touching the water");
  NCSIDE.add("sq:hjaalmarch:marsh_lights", {
    region: "hjaalmarch", level: 12, place: "Morthal", art: "npc-sq-tallyman",
    giver: { en: "Jonna, an innkeeper", pl: "Jonna, karczmarka" },
    name: { en: "Marsh Lights", pl: "Błędne ognie" },
    surprise: "the lights are debt collectors chasing the drowned dead for what they owe, and Morthal itself owes most",
    stages: [
      { title: { en: "Lights on the Water", pl: "Światła na wodzie" }, text: { en: "Travellers follow lights into the marsh and don't come back.", pl: "Podróżni idą za światłami w bagno i nie wracają." },
        talk: "start", nodes: {
          a: { say: { en: "Three this month. They see a lantern, follow it, gone. One came back counting. Just counting.", pl: "Troje w tym miesiącu. Widzą latarnię, idą za nią i znikają. Jeden wrócił i liczył. Po prostu liczył." },
            opts: [{ text: { en: "I'll follow the lights myself.", pl: "Sam pójdę za światłami." }, adv: true }] },
        } },
      { title: { en: "Follow the Lantern", pl: "Za latarnią" }, text: { en: "At night, follow a light into the marsh near Stonehills.", pl: "Nocą idź za światłem w bagno koło Stonehills." }, go: "Stonehills" },
      { title: { en: "The Clerk on the Water", pl: "Pisarz na wodzie" }, text: { en: "Talk to the one holding the lantern.", pl: "Porozmawiaj z tym, kto trzyma latarnię." },
        talk: "clerk", at: "Stonehills", who: { name: { en: "A Tallyman", pl: "Rachmistrz" } }, nodes: {
          a: { say: { en: "Debts of the drowned. Every soul in this marsh owes something. Morthal owes the most. I collect.", pl: "Długi utopionych. Każda dusza na tym bagnie coś jest winna. Morthal winne jest najwięcej. Ja ściągam." },
            opts: [
              { text: { en: "[Speech] Show me the ledger. Debts can be argued.", pl: "[Retoryka] Pokaż księgę. O długi można się spierać." }, check: { skill: "Speech", dc: 55 }, ok: "forgive", fail: "price" },
              { text: { en: "[Mercantile] I'll buy the debt.", pl: "[Handel] Wykupię ten dług." }, check: { skill: "Mercantile", dc: 45 }, ok: "forgive", fail: "price" },
              { text: { en: "Put out your lantern, or I will.", pl: "Zgaś latarnię, bo ja ją zgaszę." }, to: 3 },
            ] },
          price: { say: { en: "Everything has a price. Yours is five hundred gold. Or the lantern goes on.", pl: "Wszystko ma swoją cenę. Twoja to pięćset sztuk złota. Albo latarnia świeci dalej." },
            opts: [
              { text: { en: "Pay 500 gold.", pl: "Zapłać 500 sztuk złota." }, if: { gold: 500 }, do: [{ gold: -500 }], fin: "paid" },
              { text: { en: "No. I'll put it out myself.", pl: "Nie. Sam ją zgaszę." }, to: 3 },
            ] },
          forgive: { say: { en: "The Tallyman crosses out a whole page. \"Morthal is paid. For now.\" The lantern dims.", pl: "Rachmistrz skreśla całą stronę. „Morthal spłacone. Na razie”. Latarnia przygasa." },
            opts: [{ text: { en: "For now is enough.", pl: "Na razie wystarczy." }, fin: "talk" }] },
        } },
      { title: { en: "Snuff the Lantern", pl: "Zgaś latarnię" }, text: { en: "The Tallyman retreats to Movarth's Lair. Clear it.", pl: "Rachmistrz wycofuje się do Legowiska Movartha. Oczyść je." }, clear: "Movarth's Lair" },
    ],
    trinkets: [{ id: "tk_sq_tally_lantern", name: { en: "Debt-Lantern", pl: "Latarnia długu" }, cat: "trophy", value: 600, weight: 1,
      desc: { en: "It burns brighter near someone who owes you. Foes hesitate when it swings.", pl: "Świeci jaśniej przy kimś, kto jest ci coś winien. Wrogowie wahają się, kiedy się kołysze." },
      pfx: [["gold", 0.05, {}]], on: [{ ev: "intent", ch: 0.12, do: { stagger: 1 } }] }],
    reward: { gold: 100, xp: ["Speech", 35] },
    ways: { talk: { items: ["tk_sq_tally_lantern"] }, fight: { items: ["tk_sq_tally_lantern"] }, paid: { gold: 600 } },
  });

  // ---------------------------------------------------------------- #38 Bog Wedding (+ ↺ Sprigling)
  A("npc-sq-spriggan-bride", "Moss-in-Bloom, a shy spriggan bride with flowers growing from her shoulders, holding a farmer's calloused hand");
  NCSIDE.add("sq:hjaalmarch:bog_wedding", {
    region: "hjaalmarch", level: 6, place: "Morthal", art: "npc-sq-spriggan-bride",
    giver: { en: "Farmer Gorm", pl: "Rolnik Gorm" },
    name: { en: "Bog Wedding", pl: "Bagienne wesele" },
    surprise: "the spriggan wants to marry the farmer, and the farmer says yes; you're the only one willing to officiate",
    stages: [
      { title: { en: "A Strange Proposal", pl: "Dziwne oświadczyny" }, text: { en: "A Morthal farmer is getting married. To a spriggan.", pl: "Rolnik z Morthal się żeni. Ze sprigganką." },
        talk: "start", nodes: {
          a: { say: { en: "She's been watering my turnips for a year. Never asked for anything. Then she asked. I said yes.", pl: "Od roku podlewa mi rzepę. Nigdy o nic nie prosiła. Aż poprosiła. Powiedziałem tak." },
            opts: [{ text: { en: "And the problem?", pl: "I w czym problem?" }, go: "b" }] },
          b: { say: { en: "The priest ran away screaming. Will you say the words? You look like someone who's seen weirder.", pl: "Kapłan uciekł z krzykiem. Powiesz słowa? Wyglądasz na kogoś, kto widział dziwniejsze rzeczy." },
            opts: [{ text: { en: "I'll do it.", pl: "Zrobię to." }, adv: true }, { text: { en: "Let me think about it.", pl: "Muszę to przemyśleć." }, end: true }] },
        } },
      { title: { en: "The Ceremony", pl: "Ceremonia" }, text: { en: "Officiate the wedding at the farm near Stonehills.", pl: "Poprowadź ślub w gospodarstwie koło Stonehills." },
        talk: "wed", at: "Stonehills", who: { name: { en: "Moss-in-Bloom", pl: "Mech-w-Rozkwicie" } }, nodes: {
          a: { say: { en: "The village watches from behind the fence. Someone has brought a torch. Someone else, a pitchfork.", pl: "Wieś patrzy zza płotu. Ktoś przyniósł pochodnię. Ktoś inny widły." },
            opts: [
              { text: { en: "[Speech] Anyone who objects, speak now. Or go home.", pl: "[Retoryka] Kto się sprzeciwia, niech mówi teraz. Albo wraca do domu." }, check: { skill: "Speech", dc: 35, kind: "intimidate" }, ok: "vows", fail: "mob" },
              { text: { en: "[Alteration] Make the flowers bloom over the whole field.", pl: "[Przemiana] Niech kwiaty rozkwitną na całym polu." }, check: { skill: "Alteration", dc: 35 }, ok: "vows", fail: "mob" },
            ] },
          mob: { say: { en: "A torch flies. The spriggan hisses and the bog behind her starts to move. This could go badly.", pl: "Leci pochodnia. Sprigganka syczy, a bagno za nią zaczyna się ruszać. Może być źle." },
            opts: [{ text: { en: "Stand between them and get on with it.", pl: "Stań pomiędzy nimi i rób swoje." }, go: "vows" }] },
          vows: { say: { en: "\"Do you take this… person?\" \"I do.\" \"Do you take this farmer?\" A rustle of leaves. That's a yes.", pl: "„Czy bierzesz tę… osobę?” „Biorę”. „Czy bierzesz tego rolnika?” Szelest liści. To znaczy tak." },
            opts: [{ text: { en: "You may now… kiss the bride. Carefully.", pl: "Możesz teraz… pocałować pannę młodą. Ostrożnie." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_bog_bouquet", name: { en: "Bog Bouquet", pl: "Bagienny bukiet" }, cat: "keepsake", value: 300, weight: 0.2,
      desc: { en: "The bride threw it. You caught it. It hasn't wilted and the herbs you pick come up thicker.", pl: "Panna młoda go rzuciła. Złapałeś. Nie więdnie, a zioła, które zbierasz, rosną gęściej." },
      pfx: [["gyield", 0.15, {}], ["alch", 0.05, {}]] }],
    reward: { gold: 50, items: ["tk_sq_bog_bouquet"], xp: ["Speech", 20] },
  });
  NCSIDE.add("sq:hjaalmarch:sprigling", {
    region: "hjaalmarch", level: 6, place: "Morthal", after: { q: "sq:hjaalmarch:bog_wedding", wait: 14400 }, art: "npc-sq-spriggan-bride",
    giver: { en: "Farmer Gorm", pl: "Rolnik Gorm" },
    name: { en: "Sprigling", pl: "Sprigglątko" },
    surprise: "the couple had a child: a sapling that walks, and the whole village now argues over who gets to babysit",
    stages: [
      { title: { en: "News from the Farm", pl: "Wieści z farmy" }, text: { en: "Gorm has news, and dirt under his fingernails up to the elbow.", pl: "Gorm ma nowiny i ziemię za paznokciami aż po łokcie." },
        talk: "start", nodes: {
          a: { say: { en: "It's a boy! Well. A sapling. He walks. He eats sunlight. The neighbours fight over babysitting.", pl: "Chłopak! No. Sadzonka. Chodzi. Je słońce. Sąsiedzi kłócą się, kto ma go pilnować." },
            opts: [
              { text: { en: "Congratulations. I think.", pl: "Gratulacje. Chyba." }, go: "b" },
              { text: { en: "The same neighbours with the torches?", pl: "Ci sami sąsiedzi z pochodniami?" }, go: "b" },
            ] },
          b: { say: { en: "The same. You made that. Here: the first pear off his branch. Moss says it's lucky.", pl: "Ci sami. To twoja zasługa. Masz: pierwsza gruszka z jego gałązki. Mech mówi, że przynosi szczęście." },
            opts: [{ text: { en: "Thank you, Gorm.", pl: "Dzięki, Gorm." }, fin: "talk" }] },
        } },
    ],
    items: { nc_sq_sprig_pear: { name: { en: "Sprigling's First Pear", pl: "Pierwsza gruszka Sprigglątka" }, slot: "food", value: 120, weight: 0.2,
      desc: { en: "Sweet, a little mossy. It smells of the wedding.", pl: "Słodka, trochę omszała. Pachnie weselem." } } },
    reward: { gold: 30, items: ["nc_sq_sprig_pear"] },
  });

  // ---------------------------------------------------------------- #41 Twelve Bridges (+ ↺ The Troll's Pension)
  A("npc-sq-bridge-troll", "Grumbold, a tired old bridge troll with a toll box, reading glasses and twelve bridge keys on a ring");
  NCSIDE.add("sq:hjaalmarch:twelve_bridges", {
    region: "hjaalmarch", level: 9, place: "Morthal", art: "npc-sq-bridge-troll",
    giver: { en: "A Morthal guard", pl: "Strażnik z Morthal" },
    name: { en: "Twelve Bridges", pl: "Dwanaście mostów" },
    surprise: "there's a troll under every bridge in the hold, and it's the same troll, running between them; he's exhausted",
    stages: [
      { title: { en: "Toll Trouble", pl: "Kłopot z myto" }, text: { en: "A troll charges toll on every bridge in Hjaalmarch.", pl: "Troll pobiera myto na każdym moście w Hjaalmarch." },
        talk: "start", nodes: {
          a: { say: { en: "Twelve bridges, twelve trolls. And they all look exactly alike. Same scar, same hat.", pl: "Dwanaście mostów, dwanaście trolli. I wszystkie wyglądają tak samo. Ta sama blizna, ten sam kapelusz." },
            opts: [{ text: { en: "I'll check the bridge at Dragon Bridge.", pl: "Sprawdzę most w Smoczym Moście." }, adv: true }] },
        } },
      { title: { en: "Under the Bridge", pl: "Pod mostem" }, text: { en: "Look under the bridge at Dragon Bridge.", pl: "Zajrzyj pod most w Smoczym Moście." }, go: "Dragon Bridge" },
      { title: { en: "One Tired Troll", pl: "Jeden zmęczony troll" }, text: { en: "Talk to the troll.", pl: "Porozmawiaj z trollem." },
        talk: "troll", at: "Dragon Bridge", who: { name: { en: "Grumbold, a troll", pl: "Grumbold, troll" } }, nodes: {
          a: { say: { en: "*pant* Toll. Five gold. *pant* Hurry, I'm due at the Morthal bridge in a minute.", pl: "*dysz* Myto. Pięć sztuk złota. *dysz* Szybko, za minutę muszę być na moście w Morthal." },
            opts: [
              { text: { en: "Are you running between all twelve bridges?", pl: "Biegasz między wszystkimi dwunastoma mostami?" }, go: "b" },
              { text: { en: "No toll. Fight me.", pl: "Żadnego myta. Walcz." }, go: "fight" },
            ] },
          b: { say: { en: "Grandad had twelve sons. I'm the last. Somebody has to keep the family bridges. My knees are gone.", pl: "Dziadek miał dwunastu synów. Ja zostałem ostatni. Ktoś musi pilnować rodzinnych mostów. Kolana już mi siadły." },
            opts: [
              { text: { en: "[Speech] Retire. Hire bridge-keepers and take a cut.", pl: "[Retoryka] Idź na emeryturę. Zatrudnij mostowych i bierz procent." }, check: { skill: "Speech", dc: 30 }, okFin: "talk", fail: "b2" },
              { text: { en: "[Mercantile] I'll buy one bridge. That's one less run.", pl: "[Handel] Kupię jeden most. Będzie jeden bieg mniej." }, check: { skill: "Mercantile", dc: 35 }, okFin: "talk", fail: "b2" },
            ] },
          b2: { say: { en: "Grumbold frowns. \"Retire? Trolls don't retire. Trolls get beaten by heroes. It's tradition.\"", pl: "Grumbold marszczy brwi. „Emerytura? Trolle nie idą na emeryturę. Trolle dostają łomot od bohaterów. Taka tradycja”." },
            opts: [{ text: { en: "If that's what you want.", pl: "Jeśli tego chcesz." }, go: "fight" }, { text: { en: "Think about it. I'll be back.", pl: "Przemyśl to. Wrócę." }, end: true }] },
          fight: { say: { en: "Grumbold puts on his reading glasses, takes them off again, and charges. Slowly. Carefully. Then very fast.", pl: "Grumbold zakłada okulary, zdejmuje je i szarżuje. Powoli. Ostrożnie. A potem bardzo szybko." },
            opts: [
              { text: { en: "[One-Handed] Disarm him gently.", pl: "[Broń jednoręczna] Rozbrój go delikatnie." }, check: { skill: "One-Handed", dc: 35 }, okFin: "fight", fail: "hurt" },
              { text: { en: "[Block] Let him tire himself out on your shield.", pl: "[Blokowanie] Niech się zmęczy na twojej tarczy." }, check: { skill: "Blocking", dc: 30 }, okFin: "fight", fail: "hurt" },
            ] },
          hurt: { say: { en: "He knocks you flat, then helps you up. \"Good fight. Tradition satisfied. I'll think about that retirement.\"", pl: "Powala cię na ziemię, a potem pomaga wstać. „Dobra walka. Tradycji stało się zadość. Przemyślę tę emeryturę”." },
            opts: [{ text: { en: "Ow.", pl: "Au." }, fin: "lost" }] },
        } },
    ],
    reward: { gold: 80, xp: ["Speech", 20] },
    ways: { talk: { flag: "ncsq_troll_retired" }, fight: { flag: "ncsq_troll_retired", gold: 60 }, lost: { flag: "ncsq_troll_retired" } },
  });
  NCSIDE.add("sq:hjaalmarch:trolls_pension", {
    region: "hjaalmarch", level: 9, place: "Morthal", after: { q: "sq:hjaalmarch:twelve_bridges", wait: 10800 }, art: "npc-sq-bridge-troll",
    giver: { en: "Grumbold, a retired troll", pl: "Grumbold, troll na emeryturze" },
    name: { en: "The Troll's Pension", pl: "Emerytura trolla" },
    surprise: "Grumbold's bridge-keepers have formed a union, and they've elected you as their honorary member",
    stages: [
      { title: { en: "Retired", pl: "Na emeryturze" }, text: { en: "Grumbold sits in a rocking chair outside Morthal, very pleased with himself.", pl: "Grumbold siedzi w bujanym fotelu przed Morthal, bardzo z siebie zadowolony." },
        talk: "start", nodes: {
          a: { say: { en: "Twelve keepers, all paid, all happy. They want you in their guild. Free crossing, for life.", pl: "Dwunastu mostowych, wszyscy opłaceni, wszyscy zadowoleni. Chcą cię w swoim cechu. Darmowe przejście, dożywotnio." },
            opts: [{ text: { en: "I accept.", pl: "Przyjmuję." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_bridge_key", name: { en: "Twelve-Bridge Key Ring", pl: "Klucze do dwunastu mostów" }, cat: "token", rank: 1, value: 400, weight: 0.5,
      desc: { en: "Honorary member of the Bridge-Keepers. Roads feel shorter.", pl: "Honorowy członek Cechu Mostowych. Drogi wydają się krótsze." },
      pfx: [["travel", 0.05, {}]] }],
    reward: { gold: 50, items: ["tk_sq_bridge_key"] },
  });

  // ---------------------------------------------------------------- #42 The Lantern Boy
  A("npc-sq-lantern-boy", "Little Eiki, a pale boy with an old lantern in the marsh fog; his feet leave no prints");
  NCSIDE.add("sq:hjaalmarch:lantern_boy", {
    region: "hjaalmarch", level: 7, place: "Morthal", art: "npc-sq-lantern-boy",
    giver: { en: "Eiki, a boy with a lantern", pl: "Eiki, chłopiec z latarnią" },
    name: { en: "The Lantern Boy", pl: "Chłopiec z latarnią" },
    surprise: "the boy who finds lost people has been dead fifty years; he's looking for his own way home",
    stages: [
      { title: { en: "Are You Lost?", pl: "Zgubiłeś się?" }, text: { en: "A boy with a lantern offers to guide you through the fog.", pl: "Chłopiec z latarnią proponuje, że przeprowadzi cię przez mgłę." },
        talk: "start", nodes: {
          a: { say: { en: "Are you lost? I find lost people. I'm very good at it. Follow the light.", pl: "Zgubiłeś się? Ja znajduję zgubionych. Jestem w tym świetny. Idź za światłem." },
            opts: [
              { text: { en: "Lead the way.", pl: "Prowadź." }, adv: true },
              { text: { en: "[Restoration] You're cold, kid. Like a ghost.", pl: "[Przywracanie] Jesteś zimny, mały. Jak duch." }, check: { skill: "Restoration", dc: 25 }, ok: "b", fail: "a2" },
            ] },
          a2: { say: { en: "He just smiles and walks into the fog.", pl: "Tylko się uśmiecha i znika we mgle." }, opts: [{ text: { en: "Follow him.", pl: "Idź za nim." }, adv: true }] },
          b: { say: { en: "\"Am I?\" He looks at his feet. They make no prints. \"Oh. Then who finds *me*?\"", pl: "„Naprawdę?” Patrzy na swoje stopy. Nie zostawiają śladów. „Aha. To kto znajdzie mnie?”" },
            opts: [{ text: { en: "I will. Show me where you lived.", pl: "Ja. Pokaż, gdzie mieszkałeś." }, adv: true }] },
        } },
      { title: { en: "The Last Walk", pl: "Ostatni spacer" }, text: { en: "Follow the lantern to the old farm at Stonehills.", pl: "Idź za latarnią do starego gospodarstwa w Stonehills." }, go: "Stonehills" },
      { title: { en: "Home", pl: "Dom" }, text: { en: "Help the boy finish his walk.", pl: "Pomóż chłopcu skończyć spacer." },
        talk: "home", at: "Stonehills", who: { name: { en: "Eiki", pl: "Eiki" } }, nodes: {
          a: { say: { en: "There's a woman here, very old, at the window. Every night she puts a candle out. For me.", pl: "Jest tu kobieta, bardzo stara, przy oknie. Co noc stawia świeczkę. Dla mnie." },
            opts: [
              { text: { en: "Go to her.", pl: "Idź do niej." }, go: "b" },
              { text: { en: "[Speech] Knock on the door and tell her he's home.", pl: "[Retoryka] Zapukaj i powiedz jej, że wrócił." }, check: { skill: "Speech", dc: 30 }, ok: "b", fail: "b" },
            ] },
          b: { say: { en: "The old woman opens the door before you knock. \"Eiki. You're late for supper.\" The lantern goes out. He leaves it behind.", pl: "Staruszka otwiera, zanim zapukasz. „Eiki. Spóźniłeś się na kolację”. Latarnia gaśnie. Zostawia ją za sobą." },
            opts: [{ text: { en: "Take the lantern.", pl: "Weź latarnię." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_boys_lantern", name: { en: "Eiki's Lantern", pl: "Latarnia Eikiego" }, cat: "keepsake", value: 500, weight: 1,
      desc: { en: "It lights itself in fog. You never get lost, and you find more than you look for.", pl: "Zapala się sama we mgle. Nigdy się nie gubisz i znajdujesz więcej, niż szukasz." },
      pfx: [["travel", 0.03, {}], ["gemfind", 0.1, {}]] }],
    reward: { gold: 40, items: ["tk_sq_boys_lantern"], xp: ["Restoration", 20] },
  });
})();
