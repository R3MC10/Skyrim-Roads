/* nc_side_solstheim.js: SOLSTHEIM in the new campaign. [OURS, new campaign, HIDDEN behind CAMPAIGN2]
   CAMPAIGN2.md §9.3. Miraak's story (solstheim.js, "dragonborn") is retired; the island stays a region and gets its own arc:
   "The Unburied Hearth" — an optional arc after the midpoint (Act III's end, S.nc2f.midpoint), 7 chained quests + 3 side quests.
   The idea: the Ash Vigil never reached Solstheim. The Skaal kept the goddess under another name, the All-Maker, and said it
   by the fire every night for twelve centuries — so on this island alone the warmth still holds and no gate has ever opened.
   Now the six All-Maker Stones (her oldest hearthstones) are going cold, and the Quiet has noticed.
   Data for NCSIDE (nc_side.js), EN + PL side by side. Uniques are adopted into NCGEAR's registry (NCGEARDATA.ADOPT, below).
   With the switch on this file also re-words what Solstheim still says about Miraak (place lines, the cultists' bark). */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_solstheim.js (Solstheim arc portrait)" }); } catch (e) { /* list only */ } };
  const ARC = t("The Unburied Hearth", "Niepogrzebane Ognisko");
  const WAIT = 1800;   // half an hour of real time between chapters, like the other arcs
  const mid = (S) => !!(S && S.nc2f && S.nc2f.midpoint);
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);

  /* the arc's boss: Eydis's Quiet, three phases (nc_bossphases.js) */
  try {
    if (typeof NCBOSS !== "undefined") {
      NCBOSS.def("ncb_sol_eydis", { ep: ["The Quiet in the Unspeaking"], th: [0.66, 0.33], tele: [["unwrite"], ["unwrite", "hex"], ["hex", "curtain"]],
        ph: [null,
          { fx: ["hush", "adds"], say: "{0} opens a mouth that has no voice, and the temple goes silent", add: "Blank acolytes", adds: 2, party: ["enrageTimer"] },
          { fx: ["veil", "hearthlight"], say: "{0} reaches for a name it can't say. Somewhere far away, the Skaal sing it anyway" }] });
      NCBOSS.def("ncb_sol_whelp", { ep: ["Whelp of the Unmaking"], th: [0.6, 0.3], tele: [["unwrite"], ["unwrite", "pounce"], ["pounce", "storm"]],
        ph: [null,
          { fx: ["adds", "arena"], say: "{0} chews a hole in the hall's names. The banners go blank", add: "Hush Hounds", adds: 2, party: ["enrageTimer"] },
          { fx: ["enrage", "hearthlight"], say: "{0} howls without sound. Every Skaal voice in the village answers it with one word" }] });
    }
  } catch (e) { /* the dungeon's own boss phases stay */ }

  // ================================================================ 1. Warm Ash (Raven Rock)
  A("npc-sol-lleril", "Lleril Morvayn, Dunmer councillor of Raven Rock, grey robes dusted with ash, standing by a hearth that burns with no wood in it");
  NCSIDE.add("sq:sol:warm_ash", {
    region: "solstheim", arc: ARC, level: 24, place: "Raven Rock", art: "npc-sol-lleril", need: mid,
    giver: t("Councillor Lleril Morvayn", "Radny Lleril Morvayn"),
    name: t("Warm Ash", "Ciepły popiół"),
    surprise: "Raven Rock's hearths burn with no wood at all, and the whole north is freezing except this island; nobody here has ever seen a gate",
    stages: [
      { title: t("A Strange Kind of Lucky", "Dziwny rodzaj szczęścia"), text: t("The councillor of Raven Rock has heard about the gates in Skyrim and wants to know why there are none here.", "Radny Kruczej Skały słyszał o wyrwach w Skyrim i chce wiedzieć, czemu tutaj nie ma żadnej."),
        talk: "start", nodes: {
          a: { say: t("Ash in the air, ash in the soup, ash in my beard. And yet look: my hearth has burned for a month without one log. Your north is freezing. We aren't. I don't trust luck I can't explain.", "Popiół w powietrzu, popiół w zupie, popiół w brodzie. A jednak spójrz: mój kominek pali się od miesiąca bez jednego polana. Twoja północ zamarza. My nie. Nie ufam szczęściu, którego nie umiem wyjaśnić."),
            opts: [{ text: t("No gates at all? Not one?", "Żadnej wyrwy? Ani jednej?"), go: "b" }, { text: t("[Restoration] Let me feel the fire.", "[Przywracanie] Daj mi poczuć ten ogień."), check: { skill: "Restoration", dc: 35 }, ok: "c", fail: "b" }] },
          b: { say: t("Not one. The Skaal up north say it's the All-Maker. I say the Skaal say that about the weather. Go and ask them, would you? I'd go myself, but they'd sing at me.", "Ani jednej. Skaalowie na północy mówią, że to Wszechstwórca. Ja mówię, że Skaalowie tak mówią o pogodzie. Pójdziesz ich zapytać? Sam bym poszedł, ale zaczną do mnie śpiewać."),
            opts: [{ text: t("I'll go north.", "Pójdę na północ."), adv: true }] },
          c: { say: t("You hold your hand over the flames. It isn't heat you feel. It's being welcomed home, by a house you've never seen. Something in your chest answers it.", "Trzymasz dłoń nad płomieniami. To nie ciepło. To uczucie powrotu do domu, którego nigdy nie widział{g:eś|aś}. Coś w twojej piersi mu odpowiada."),
            opts: [{ text: t("This fire knows me. I'm going to the Skaal.", "Ten ogień mnie zna. Idę do Skaalów."), adv: true }] },
        } },
      { title: t("The Skaal Village", "Wioska Skaalów"), text: t("Ask the Skaal why their island stays warm.", "Zapytaj Skaalów, czemu ich wyspa pozostaje ciepła."), go: "Skaal Village" },
      { title: t("The Shaman", "Szaman"), text: t("Storn Crag-Strider, the Skaal's shaman, is waiting by the fire as if he expected you.", "Storn Turnioskoczek, szaman Skaalów, czeka przy ognisku, jakby się ciebie spodziewał."),
        talk: "storn", at: "Skaal Village", who: { name: t("Storn Crag-Strider", "Storn Turnioskoczek") }, nodes: {
          a: { say: t("You walked up the beach and the fire leaned towards you. Fires don't lean, outlander. Sit. Eat. Then we will talk about who you are.", "Wszedł{g:eś|aś} na plażę, a ogień pochylił się w twoją stronę. Ogień się nie pochyla, przybyszu. Siadaj. Jedz. Potem porozmawiamy o tym, kim jesteś."),
            opts: [{ text: t("I'll sit.", "Usiądę."), fin: "talk" }] },
        } },
    ],
    reward: { gold: 150, xp: ["Speech", 30] },
  });

  // ================================================================ 2. The All-Maker's Name (Skaal Village)
  A("npc-sol-storn", "Storn Crag-Strider, old Skaal shaman in furs and bone beads, face lit from below by a small fire, eyes very calm");
  A("npc-sol-finna", "Finna, a young Skaal hunter, half her face blank and smooth like unwritten paper, the other half crying");
  NCSIDE.add("sq:sol:allmaker_name", {
    region: "solstheim", arc: ARC, level: 24, place: "Skaal Village", art: "npc-sol-storn", need: mid,
    after: { q: "sq:sol:warm_ash", wait: 0 },
    giver: t("Storn Crag-Strider", "Storn Turnioskoczek"),
    name: t("The All-Maker's Name", "Imię Wszechstwórcy"),
    surprise: "the Skaal never forgot her: the All-Maker IS Hjarta, and they say her name every night; the thing scraping the Earth Stone wears the face of a missing Skaal girl",
    stages: [
      { title: t("By the Fire", "Przy ognisku"), text: t("Storn has something to tell you.", "Storn ma ci coś do powiedzenia."),
        talk: "start", nodes: {
          a: { say: t("On the mainland they burned her temples and taught the children other gods. Here, nobody came to teach us. So every night, before we sleep, we say her name by the fire. The All-Maker. Hjarta. You flinched, outlander.", "Na stałym lądzie spalili jej świątynie i nauczyli dzieci innych bogów. Tu nikt nie przyszedł nas uczyć. Więc co noc, zanim zaśniemy, mówimy jej imię przy ognisku. Wszechstwórca. Hjarta. Drgnął{g:eś|ęłaś}, przybyszu."),
            opts: [{ text: t("You've said her name for twelve hundred years?", "Mówicie jej imię od tysiąca dwustu lat?"), go: "b" },
              { text: t("[Speech] Tell me everything. I think she sent me.", "[Retoryka] Powiedz mi wszystko. Chyba to ona mnie przysłała."), check: { skill: "Speech", dc: 40 }, ok: "c", fail: "b" }] },
          b: { say: t("Longer. And our six stones, the All-Maker Stones, are her oldest hearths. Now the Earth Stone by Raven Rock is going cold. Someone is scraping it. At night. With no sound.", "Dłużej. A nasze sześć kamieni, Kamienie Wszechstwórcy, to jej najstarsze paleniska. Teraz Kamień Ziemi przy Kruczej Skale stygnie. Ktoś go skrobie. Nocą. Bez żadnego dźwięku."),
            opts: [{ text: t("I'll watch the stone.", "Popilnuję kamienia."), adv: true }] },
          c: { say: t("Then she sent you late, and with no map, as gods do. Listen: our six stones are her oldest hearths. The Earth Stone is going cold. Someone scrapes it at night, and makes no sound doing it.", "To przysłała cię późno i bez mapy, jak to bogowie. Słuchaj: nasze sześć kamieni to jej najstarsze paleniska. Kamień Ziemi stygnie. Ktoś go nocą skrobie i nie wydaje przy tym żadnego dźwięku."),
            opts: [{ text: t("Then I'll be there tonight.", "To będę tam tej nocy."), adv: true }] },
        } },
      { title: t("The Earth Stone", "Kamień Ziemi"), text: t("Watch the Earth Stone near Raven Rock after dark.", "Popilnuj Kamienia Ziemi koło Kruczej Skały po zmroku."), go: "Earth Stone" },
      { title: t("Scrape Marks", "Ślady skrobania"), text: t("Someone has been at the stone.", "Ktoś był przy kamieniu."),
        talk: "stone", at: "Earth Stone", who: { name: t("The Earth Stone", "Kamień Ziemi") }, nodes: {
          a: { say: t("The carvings on the stone are scraped smooth in long, careful lines, the way you'd clean a slate. In the ash: small bare footprints, heading north-west. They stop at White Ridge Barrow.", "Rzeźbienia na kamieniu zeskrobano do gładkości długimi, starannymi liniami, jak przy czyszczeniu tabliczki. W popiele: małe bose ślady stóp, na północny zachód. Kończą się przy Kurhanie Białego Grzbietu."),
            opts: [{ text: t("Follow them.", "Idź po śladach."), adv: true }, { text: t("[Sneak] Wait for the scraper to come back.", "[Skradanie] Zaczekaj, aż skrobiący wróci."), check: { skill: "Sneak", dc: 40 }, okTo: 4, fail: "b" }] },
          b: { say: t("Nobody comes. Whatever it is, it saw you first. The footprints lead to White Ridge Barrow.", "Nikt nie przychodzi. Cokolwiek to jest, zobaczyło cię pierwsze. Ślady prowadzą do Kurhanu Białego Grzbietu."),
            opts: [{ text: t("Then the barrow.", "Zatem kurhan."), adv: true }] },
        } },
      { title: t("The Scraper", "Skrobiący"), text: t("Clear White Ridge Barrow and find what scrapes the stones.", "Oczyść Kurhan Białego Grzbietu i znajdź to, co skrobie kamienie."), clear: "White Ridge Barrow",
        boss: { name: t("The Scraper", "Skrobiąca"), hollow: "eraser", hp: 1.25, text: t("A small figure in Skaal furs, holding a flat stone like a chisel. Half her face is smooth and blank.", "Mała postać w futrach Skaalów, z płaskim kamieniem jak dłuto w ręku. Połowa jej twarzy jest gładka i pusta.") } },
      { title: t("Finna's Name", "Imię Finny"), text: t("The Scraper wore the face of a Skaal girl. Take what's left of her name back to Storn.", "Skrobiąca nosiła twarz dziewczyny ze Skaalów. Zanieś Stornowi to, co zostało z jej imienia."),
        talk: "end", nodes: {
          a: { say: t("Finna. She went hunting a month ago and forgot the way home. Then she forgot home. The Quiet found an empty place in her and moved in. ...Thank you for not leaving her face to it.", "Finna. Miesiąc temu poszła na polowanie i zapomniała drogi do domu. Potem zapomniała dom. Cisza znalazła w niej puste miejsce i się wprowadziła. ...Dziękuję, że nie zostawił{g:eś|aś} jej twarzy na pastwę."),
            opts: [{ text: t("We'll say her name tonight, too.", "Dziś wieczorem powiemy też jej imię."), fin: "talk" }, { text: t("Who taught the Quiet to come here?", "Kto nauczył Ciszę tu przychodzić?"), fin: "fight" }] },
        } },
    ],
    items: { nc_sol_finna_bow: { name: t("Finna's Rime Bow", "Szronowy łuk Finny"), slot: "weapon", hands: 2, skill: "Archery", damage: 22, weight: 8, value: 1600, shoots: "arrow",
      desc: t("A Skaal hunting bow. The grip is worn smooth exactly where a small hand held it.", "Łuk myśliwski Skaalów. Rękojeść wytarta do gładkości dokładnie tam, gdzie trzymała go mała dłoń.") } },
    reward: { gold: 200, items: ["nc_sol_finna_bow"], xp: ["Archery", 40] },
  });

  // ================================================================ 3. Grey Hands at Frostmoth (Fort Frostmoth)
  A("npc-sol-ulla", "Warden Ulla Grey-Hand of the Ash Vigil, tall Nord woman with hands stained grey to the wrist with ash, standing in a ruined Imperial fort");
  NCSIDE.add("sq:sol:grey_hands", {
    region: "solstheim", arc: ARC, level: 25, place: "Raven Rock", art: "npc-sol-ulla", need: mid,
    after: { q: "sq:sol:allmaker_name", wait: WAIT },
    giver: t("A Raven Rock guard", "Strażnik z Kruczej Skały"),
    name: t("Grey Hands at Frostmoth", "Szare dłonie w Forcie Szronowa Ćma"),
    surprise: "the cold wasn't the Hollow's work: the Ash Vigil's last cell on the island is chilling the stones on purpose, to hide Solstheim from Nhal — the Blanks only followed the cold",
    stages: [
      { title: t("Lights at Frostmoth", "Światła w Forcie Szronowa Ćma"), text: t("Someone has moved into the ruined fort south of Raven Rock.", "Ktoś zamieszkał w ruinach fortu na południe od Kruczej Skały."),
        talk: "start", nodes: {
          a: { say: t("Fort Frostmoth's been empty for a hundred years. Now there's smoke there every night, grey smoke, and the guards who go to look come back with grey hands and can't say what they saw.", "Fort Frostmoth stoi pusty od stu lat. A teraz co noc jest tam dym, szary dym, a strażnicy, którzy idą zobaczyć, wracają z szarymi dłońmi i nie umieją powiedzieć, co widzieli."),
            opts: [{ text: t("Grey hands. I know that ash.", "Szare dłonie. Znam ten popiół."), adv: true }] },
        } },
      { title: t("To Fort Frostmoth", "Do Fortu Frostmoth"), text: t("Go to Fort Frostmoth.", "Idź do Fortu Szronowa Ćma."), go: "Fort Frostmoth" },
      { title: t("The Last Cell", "Ostatnia komórka"), text: t("The Ash Vigil is here. Their warden wants to talk before anyone draws a blade.", "Popielne Czuwanie tu jest. Ich strażniczka chce porozmawiać, zanim ktoś dobędzie miecza."),
        talk: "ulla", at: "Fort Frostmoth", who: { name: t("Warden Ulla Grey-Hand", "Strażniczka Ulla Szaroręka") }, nodes: {
          a: { say: t("Twelve hundred years we kept her secret on the mainland. This island never learned to forget, so every night those Skaal shout her name into the dark like a beacon. We're cooling the stones. Quietly. If the island goes cold, Nhal stops listening.", "Przez tysiąc dwieście lat strzegliśmy jej sekretu na lądzie. Ta wyspa nigdy nie nauczyła się zapominać, więc co noc ci Skaalowie wykrzykują jej imię w ciemność jak latarnię. Studzimy kamienie. Po cichu. Jeśli wyspa wystygnie, Nhal przestanie słuchać."),
            opts: [{ text: t("[Speech] Your cold is what led the Blanks here. It's not hiding anything.", "[Retoryka] To wasz chłód przyprowadził tu Bezimiennych. On niczego nie ukrywa."), check: { skill: "Speech", dc: 50 }, okFin: "talk", fail: "b" },
              { text: t("[Sneak] Slip away and take her rite-book.", "[Skradanie] Wymknij się i zabierz jej księgę obrzędów."), check: { skill: "Sneak", dc: 45 }, okFin: "sneak", fail: "c" },
              { text: t("Then I'll stop you.", "To was powstrzymam."), go: "c" }] },
          b: { say: t("\"You don't understand what we gave up.\" She turns her back. \"Leave, or be cooled with the stones.\"", "„Nie rozumiesz, z czego zrezygnowaliśmy.” Odwraca się plecami. „Odejdź albo wystygniesz razem z kamieniami.”"),
            opts: [{ text: t("Then we fight.", "Zatem walka."), adv: true }] },
          c: { say: t("Grey ash rises from every corner of the fort. The Vigil's wardens draw their knives.", "Szary popiół wznosi się z każdego kąta fortu. Strażnicy Czuwania wyciągają noże."),
            opts: [{ text: t("Fight.", "Walcz."), adv: true }] },
        } },
      { title: t("Ash and Steel", "Popiół i stal"), text: t("Break the Vigil's hold on Fort Frostmoth.", "Złam władzę Czuwania nad Fortem Szronowa Ćma."), clear: "Fort Frostmoth",
        boss: { name: t("Warden Ulla Grey-Hand", "Strażniczka Ulla Szaroręka"), foe: "chief", hp: 1.2, dmg: 0.88, text: t("She fights like someone who has done terrible things for good reasons, and expects to keep doing them.", "Walczy jak ktoś, kto robił straszne rzeczy w dobrej wierze i spodziewa się robić je dalej.") } },
      { title: t("What She Gave Up", "Z czego zrezygnowała"), text: t("Ulla is beaten. Hear her out.", "Ulla przegrała. Wysłuchaj jej."),
        talk: "after", at: "Fort Frostmoth", who: { name: t("Warden Ulla Grey-Hand", "Strażniczka Ulla Szaroręka") }, nodes: {
          a: { say: t("\"My grandmother made me forget a song. That's how they start you. One song.\" She looks at her grey hands. \"Stop the cold if you must. But there's someone in the temple to the north who started all this. Ask her what remembering costs.\"", "„Babcia kazała mi zapomnieć jedną piosenkę. Tak się zaczyna. Od jednej piosenki.” Patrzy na swoje szare dłonie. „Zatrzymaj chłód, jeśli musisz. Ale w świątyni na północy jest ktoś, kto to wszystko zaczął. Zapytaj ją, ile kosztuje pamiętanie.”"),
            opts: [{ text: t("I will.", "Zapytam."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sol_rite_book", name: t("Grey-Hand Rite-Book", "Księga obrzędów Szarorękiej"), cat: "keepsake", value: 1100, weight: 1,
      desc: t("The Ash Vigil's book of cold rites. Read backwards, it's a book of warm ones.", "Księga zimnych obrzędów Popielnego Czuwania. Czytana od tyłu jest księgą ciepłych."),
      pfx: [["in", -0.05, { magic: 1 }]], on: [{ ev: "turn", ch: 0.15, do: { healPct: 0.03 } }] }],
    reward: { gold: 220, items: ["tk_sol_rite_book"], xp: ["Speech", 40] },
    ways: { talk: { gold: 150 }, sneak: { xp: ["Sneak", 60] } },
  });

  // ================================================================ 4. Neloth's Blank Books (Tel Mithryn)
  A("npc-sol-neloth", "Neloth, ancient Dunmer wizard in a mushroom tower, surrounded by stacks of blank books, writing his own name on every page");
  NCSIDE.add("sq:sol:blank_books", {
    region: "solstheim", arc: ARC, level: 25, place: "Tel Mithryn", art: "npc-sol-neloth", need: mid,
    after: { q: "sq:sol:allmaker_name", wait: WAIT },
    giver: t("Master Neloth", "Mistrz Neloth"),
    name: t("Neloth's Blank Books", "Puste księgi Nelotha"),
    surprise: "the blank pages washing ashore come from Nhal's library; Neloth has started writing his own name on everything — and has already forgotten his steward Varona's name, without noticing",
    stages: [
      { title: t("Washed Ashore", "Wyrzucone na brzeg"), text: t("Neloth has found something on the beach and, for once, wants a second opinion.", "Neloth znalazł coś na plaży i tym razem chce drugiej opinii."),
        talk: "start", nodes: {
          a: { say: t("Books. Hundreds of them, washing up on my beach. All blank. Not empty. Blank. There's a difference, which I'd explain if you had the education. I've been writing my name in them. Purely as an experiment.", "Księgi. Setki ich, wyrzucane na moją plażę. Wszystkie puste. Nie niezapisane. Puste. Jest różnica, którą bym wyjaśnił, gdybyś {g:miał|miała} wykształcenie. Wpisuję w nie swoje imię. Wyłącznie w ramach eksperymentu."),
            opts: [{ text: t("Why your name?", "Czemu swoje imię?"), go: "b" }] },
          b: { say: t("Because when I leave one unsigned on the desk overnight, I forget I ever read it. Fascinating. Mildly alarming. Now, make yourself useful and wait while I read the newest one. Steward! Tea! ...You. Woman. What's your name again?", "Bo jeśli zostawię jedną niepodpisaną na noc na biurku, zapominam, że ją w ogóle czytałem. Fascynujące. Lekko niepokojące. A teraz bądź użyteczn{g:y|a} i zaczekaj, aż przeczytam najnowszą. Zarządczyni! Herbata! ...Ty. Kobieto. Jak ci było na imię?"),
            opts: [{ text: t("I'll wait.", "Zaczekam."), adv: true }] },
        } },
      { title: t("Reading Nothing", "Czytanie niczego"), text: t("Neloth reads a blank book. Give him time.", "Neloth czyta pustą księgę. Daj mu czas."), wait: 900 },
      { title: t("What the Page Said", "Co mówiła strona"), text: t("Neloth has finished. So has his memory of something.", "Neloth skończył. Jego pamięć o czymś również."),
        talk: "read", at: "Tel Mithryn", who: { name: t("Master Neloth", "Mistrz Neloth") }, nodes: {
          a: { say: t("These pages were once a library's. Someone wrote a single name in each, then someone else ate it. One page still had a scrap: \"Eydis\". A temple to the north. And there's a woman in my tower I can't place. She keeps bringing me tea. Very rude of her not to introduce herself.", "Te strony należały kiedyś do biblioteki. Ktoś wpisał w każdą jedno imię, a potem ktoś inny je zjadł. Na jednej został strzępek: „Eydis”. Świątynia na północy. A w mojej wieży jest kobieta, której nie potrafię skojarzyć. Ciągle przynosi mi herbatę. Bardzo nieuprzejme, że się nie przedstawiła."),
            opts: [{ text: t("Her name is Varona. She's run your tower for years. Say it.", "Ma na imię Varona. Prowadzi twoją wieżę od lat. Powiedz to."), fin: "talk" },
              { text: t("[Alteration] Write her name into the book before it eats yours.", "[Przemiana] Wpisz jej imię do księgi, zanim zje twoje."), check: { skill: "Alteration", dc: 45 }, okFin: "magic", fail: "b" }] },
          b: { say: t("The ink slides off the page like water. Neloth stares at it, then at Varona. \"Varona,\" he says slowly. \"Of course. Who else would it be.\" He doesn't sound sure.", "Atrament zsuwa się ze strony jak woda. Neloth patrzy na nią, potem na Varonę. „Varona” — mówi powoli. „Oczywiście. A któżby inny.” Nie brzmi na pewnego."),
            opts: [{ text: t("Keep saying it.", "Powtarzaj to."), fin: "talk" }] },
        } },
    ],
    items: { nc_sol_signing_ring: { name: t("Neloth's Self-Signing Ring", "Samopodpisujący pierścień Nelotha"), slot: "ring", value: 1300, weight: 0.2,
      desc: t("It quietly writes your name on everything you touch. Shopkeepers find this charming. Mostly.", "Po cichu wpisuje twoje imię na wszystkim, czego dotkniesz. Kupcy uważają to za urocze. Przeważnie.") } },
    reward: { gold: 180, items: ["nc_sol_signing_ring"], xp: ["Alteration", 40] },
    ways: { magic: { gold: 120 } },
  });

  // ================================================================ 5. The Unspeaking (Temple of Miraak)
  A("npc-sol-eydis", "Eydis Ash-Tongue, first Speaker of the Ash Vigil, a gaunt woman twelve centuries old, sealed in a temple, writing on the wall with charcoal because she has no tongue");
  NCSIDE.add("sq:sol:unspeaking", {
    region: "solstheim", arc: ARC, level: 26, place: "Skaal Village", art: "npc-sol-eydis",
    after: { q: "sq:sol:grey_hands", wait: WAIT }, need: (S) => mid(S) && !!(S.ncsq && S.ncsq["sq:sol:blank_books"] && S.ncsq["sq:sol:blank_books"].done != null),
    giver: t("Storn Crag-Strider", "Storn Turnioskoczek"),
    name: t("The Unspeaking", "Niemówiąca"),
    surprise: "the Vigil's first Speaker, Eydis, refused to make the Skaal forget and was sealed alive in the old temple; the Blanks gather there to use her mouth — but she cut out her own tongue twelve centuries ago so no one ever could",
    stages: [
      { title: t("The Name on the Page", "Imię na stronie"), text: t("Storn knows the name Eydis.", "Storn zna imię Eydis."),
        talk: "start", nodes: {
          a: { say: t("Eydis. Our grandmothers' grandmothers told it. A priestess from the mainland came to make us forget. She sat by our fire three nights, listening to us say the name. On the fourth night she wept, and her own people sealed her in the old temple for it.", "Eydis. Opowiadały o niej babki naszych babek. Kapłanka z lądu przybyła, żeby kazać nam zapomnieć. Trzy noce siedziała przy naszym ognisku i słuchała, jak mówimy imię. Czwartej nocy zapłakała, a jej właśni ludzie zamurowali ją za to w starej świątyni."),
            opts: [{ text: t("Twelve hundred years ago. She's dead.", "Tysiąc dwieście lat temu. Nie żyje."), go: "b" }] },
          b: { say: t("Then why do the Blanks walk there every night, as if they're going to a sermon?", "To czemu Puści chodzą tam co noc, jakby szli na kazanie?"),
            opts: [{ text: t("I'll go to the temple.", "Pójdę do świątyni."), adv: true }] },
        } },
      { title: t("The Sealed Temple", "Zamurowana świątynia"), text: t("Clear the temple in the north and find what the Blanks are listening to.", "Oczyść świątynię na północy i znajdź to, czego słuchają Puści."), clear: "Temple of Miraak",
        boss: { name: t("The Quiet in Eydis", "Cisza w Eydis"), hollow: "blank", hp: 1.75, dmg: 1.08, prof: "ncb_sol_eydis", text: t("A shape of silence wrapped around a sitting woman, trying to work her jaw like a puppet's.", "Kształt ciszy owinięty wokół siedzącej kobiety, próbujący poruszać jej szczęką jak u kukiełki.") } },
      { title: t("Charcoal on the Wall", "Węgiel na ścianie"), text: t("The Quiet is gone. Eydis is still there, and she's writing.", "Cisza zniknęła. Eydis wciąż tu jest i pisze."),
        talk: "eydis", at: "Temple of Miraak", who: { name: t("Eydis Ash-Tongue", "Eydis Popielnojęzyczna") }, nodes: {
          a: { say: t("She opens her mouth to show you: no tongue. She cut it out herself, the night they sealed her, so the Quiet could never borrow it to say the name. Then she writes on the wall, fast, in old letters: I HEARD THEM SAY HER NAME. I COULD NOT TAKE IT FROM THEM. I WAS RIGHT.", "Otwiera usta, żeby ci pokazać: nie ma języka. Wycięła go sobie sama tej nocy, kiedy ją zamurowano, żeby Cisza nigdy nie mogła go pożyczyć i powiedzieć imienia. Potem pisze na ścianie, szybko, starymi literami: SŁYSZAŁAM, JAK MÓWIĄ JEJ IMIĘ. NIE UMIAŁAM IM GO ODEBRAĆ. MIAŁAM RACJĘ."),
            opts: [{ text: t("You were. Come to the village.", "Miałaś. Chodź do wioski."), fin: "talk" },
              { text: t("[Restoration] Let me ease the twelve hundred years.", "[Przywracanie] Pozwól, że ulżę tym tysiącu dwustu latom."), check: { skill: "Restoration", dc: 50 }, okFin: "mercy", fail: "b" }] },
          b: { say: t("Your spell slides off her like rain off stone. She smiles anyway and writes: LATER. FIRST THE STONES.", "Twoje zaklęcie spływa po niej jak deszcz po kamieniu. Mimo to się uśmiecha i pisze: PÓŹNIEJ. NAJPIERW KAMIENIE."),
            opts: [{ text: t("First the stones.", "Najpierw kamienie."), fin: "talk" }] },
        } },
    ],
    items: { nc_sol_eydis_hood: { name: t("Hood of the Unspeaking", "Kaptur Niemówiącej"), slot: "head", type: "light", armor: 16, weight: 1, value: 1800,
      desc: t("Eydis wore it for twelve hundred years in the dark. Spells that would silence you slide off it.", "Eydis nosiła go przez tysiąc dwieście lat w ciemności. Zaklęcia, które miałyby cię uciszyć, spływają po nim.") } },
    reward: { gold: 260, items: ["nc_sol_eydis_hood"], xp: ["Restoration", 50] },
    ways: { mercy: { items: ["potion_health"] } },
  });

  // ================================================================ 6. Six Fires (the All-Maker Stones)
  NCSIDE.add("sq:sol:six_fires", {
    region: "solstheim", arc: ARC, level: 26, place: "Skaal Village", art: "npc-sol-storn", need: mid,
    after: { q: "sq:sol:unspeaking", wait: WAIT },
    giver: t("Storn Crag-Strider", "Storn Turnioskoczek"),
    name: t("Six Fires", "Sześć ognisk"),
    surprise: "at the last stone Ulla Grey-Hand is already waiting — not to stop you, but to light it with you; the Vigil's first change of heart in twelve centuries",
    stages: [
      { title: t("Relight the Stones", "Rozpal kamienie"), text: t("The stones went cold. Storn knows how to wake them.", "Kamienie wystygły. Storn wie, jak je obudzić."),
        talk: "start", nodes: {
          a: { say: t("A stone wakes the way a hearth does: someone sits by it and says who they are, and who they've lost. Do it at every stone. Eydis will write you the old words. I would go, but my knees are older than the Vigil.", "Kamień budzi się tak jak palenisko: ktoś przy nim siada i mówi, kim jest i kogo stracił. Zrób to przy każdym kamieniu. Eydis spisze ci dawne słowa. Poszedłbym, ale moje kolana są starsze niż Czuwanie."),
            opts: [{ text: t("Five stones. I'll go.", "Pięć kamieni. Idę."), adv: true }] },
        } },
      { title: t("The Water Stone", "Kamień Wody"), text: t("Sit by the Water Stone and say who you are.", "Usiądź przy Kamieniu Wody i powiedz, kim jesteś."), go: "Water Stone" },
      { title: t("The Beast Stone", "Kamień Bestii"), text: t("Sit by the Beast Stone.", "Usiądź przy Kamieniu Bestii."), go: "Beast Stone" },
      { title: t("The Sun Stone", "Kamień Słońca"), text: t("Sit by the Sun Stone.", "Usiądź przy Kamieniu Słońca."), go: "Sun Stone" },
      { title: t("The Wind Stone", "Kamień Wiatru"), text: t("Sit by the Wind Stone.", "Usiądź przy Kamieniu Wiatru."), go: "Wind Stone" },
      { title: t("The Tree Stone", "Kamień Drzewa"), text: t("The last stone. Someone is already sitting there.", "Ostatni kamień. Ktoś już przy nim siedzi."),
        talk: "tree", at: "Tree Stone", who: { name: t("Warden Ulla Grey-Hand", "Strażniczka Ulla Szaroręka") }, nodes: {
          a: { say: t("\"Don't look at me like that. I'm not here to put it out.\" She holds out her grey hands to the stone. \"My grandmother's song. I found it again. It's a hearth song. Of course it is.\" She starts to hum, badly.", "„Nie patrz tak na mnie. Nie przyszłam go gasić.” Wyciąga szare dłonie do kamienia. „Piosenka mojej babci. Znalazłam ją znowu. To piosenka ogniska. No jasne, że tak.” Zaczyna nucić, fałszując."),
            opts: [{ text: t("Sit with me. Say who you lost.", "Usiądź ze mną. Powiedz, kogo straciłaś."), fin: "talk" }, { text: t("[Speech] Sing it properly, Warden.", "[Retoryka] Zaśpiewaj porządnie, strażniczko."), check: { skill: "Speech", dc: 30 }, okFin: "song", fail: "b" }] },
          b: { say: t("\"I said I found it, not that I can sing it.\" She laughs, for the first time in a long while, and the stone warms under both your hands.", "„Powiedziałam, że ją znalazłam, a nie, że umiem ją zaśpiewać.” Śmieje się, pierwszy raz od dawna, a kamień ociepla się pod waszymi dłońmi."),
            opts: [{ text: t("Good enough.", "Wystarczy."), fin: "talk" }] },
        } },
    ],
    reward: { gold: 240, xp: ["Speech", 40], flag: "nc_sol_stones" },
    ways: { song: { gold: 100 } },
  });

  // ================================================================ 7. The All-Maker's Night (finale)
  NCSIDE.add("sq:sol:allmaker_night", {
    region: "solstheim", arc: ARC, level: 27, place: "Skaal Village", art: "npc-sol-storn", need: mid,
    after: { q: "sq:sol:six_fires", wait: WAIT },
    giver: t("Storn Crag-Strider", "Storn Turnioskoczek"),
    name: t("The All-Maker's Night", "Noc Wszechstwórcy"),
    surprise: "when the whole island says her name at once, Nhal hears it and sends a whelp of the Unmaking to eat the village's names — and Eydis, tongueless, 'says' the name the only way she can: she writes it in fire across the sky",
    stages: [
      { title: t("The Night of Names", "Noc imion"), text: t("Storn wants the whole island to say the name together, once.", "Storn chce, żeby cała wyspa raz powiedziała imię razem."),
        talk: "start", nodes: {
          a: { say: t("Six fires lit. The Dunmer of Raven Rock are coming, the miners, even Neloth, complaining. Tonight everyone on Solstheim says her name at once. It will be loud. Something will hear.", "Sześć ognisk płonie. Przychodzą Dunmerowie z Kruczej Skały, górnicy, nawet Neloth, narzekając. Dziś wszyscy na Solstheim powiedzą jej imię naraz. Będzie głośno. Coś usłyszy."),
            opts: [{ text: t("Then let it come.", "Niech przychodzi."), adv: true }] },
        } },
      { title: t("Everyone Gathers", "Wszyscy się zbierają"), text: t("The island gathers at the Skaal Village. Wait for nightfall.", "Wyspa zbiera się w Wiosce Skaalów. Zaczekaj na zmrok."), wait: 1200 },
      { title: t("The Whelp in the Hall", "Szczenię w sali"), text: t("The name was spoken. Something answered from Castle Karstaag. Stop it before it eats the village's names.", "Imię wypowiedziano. Coś odpowiedziało z Zamku Karstaag. Powstrzymaj to, zanim zje imiona wioski."), clear: "Castle Karstaag",
        boss: { name: t("Whelp of the Unmaking", "Szczenię Odczynienia"), hollow: "hush_hound", hp: 2.0, dmg: 1.2, prof: "ncb_sol_whelp", text: t("A hole in the shape of a dog. Where it walks, the map forgets the names of things.", "Dziura w kształcie psa. Tam, gdzie przechodzi, mapa zapomina nazwy rzeczy.") } },
      { title: t("Fire in the Sky", "Ogień na niebie"), text: t("Go back to the village.", "Wróć do wioski."),
        talk: "end", nodes: {
          a: { say: t("Eydis stands by the great fire. She can't say the name. So she lifts her charcoal hand, and the fire follows it up into the dark, and writes HJARTA across the sky in letters as tall as the Bulwark. The whole island cheers. Even Neloth. Quietly.", "Eydis stoi przy wielkim ognisku. Nie może powiedzieć imienia. Więc unosi dłoń z węglem, a ogień idzie za nią w ciemność i pisze HJARTA na niebie literami wysokimi jak Wał. Cała wyspa wiwatuje. Nawet Neloth. Cicho."),
            opts: [{ text: t("Say it with them.", "Powiedz je razem z nimi."), fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sol_hearthstone", name: t("Skaal Hearthstone", "Palenisko Skaalów"), cat: "artifact", value: 2600, weight: 1,
      desc: t("A chip of the Tree Stone, warm in any weather. While you carry it, the island that never forgot remembers you too.", "Odłamek Kamienia Drzewa, ciepły w każdą pogodę. Póki go nosisz, wyspa, która nigdy nie zapomniała, pamięta też ciebie."),
      pfx: [["in", -0.04, {}]], on: [{ ev: "turn", ch: 0.2, do: { healPct: 0.04 } }, { ev: "intent", ch: 0.12, do: { guard: 1 } }] }],
    reward: { gold: 400, items: ["tk_sol_hearthstone"], xp: ["Restoration", 60], flag: "nc_sol_done" },
  });

  // ================================================================ side: Bloodskal's Grudge (Raven Rock)
  A("npc-sol-ghost-blade", "A faint Nord warrior's ghost standing over a greatsword stuck in ash, looking tired rather than angry");
  NCSIDE.add("sq:sol:bloodskal", {
    region: "solstheim", level: 22, place: "Raven Rock", art: "npc-sol-ghost-blade", need: mid,
    giver: t("Glover Mallory, the smith", "Glover Mallory, kowal"),
    name: t("Bloodskal's Grudge", "Uraza z Bloodskal"),
    surprise: "the sword remembers every grudge its owner held and cuts harder with each one; its ghost doesn't want vengeance — he wants to be forgotten, and only you can let him go",
    stages: [
      { title: t("A Sword That Sulks", "Miecz, który się dąsa"), text: t("Glover found an old greatsword that won't be sharpened.", "Glover znalazł stary miecz, którego nie da się naostrzyć."),
        talk: "start", nodes: {
          a: { say: t("Dug it out of Bloodskal Barrow. Every time I put it on the stone, it hums a list of names. Insults, mostly. Grudges. It won't take an edge until somebody settles them. I'm a smith, not a priest.", "Wykopałem go z Kurhanu Bloodskal. Za każdym razem, jak kładę go na kamień, mruczy listę imion. Głównie obelgi. Urazy. Nie da się go naostrzyć, dopóki ktoś ich nie załatwi. Jestem kowalem, nie kapłanem."),
            opts: [{ text: t("I'll take it back to the barrow.", "Zaniosę go z powrotem do kurhanu."), adv: true }] },
        } },
      { title: t("Bloodskal Barrow", "Kurhan Bloodskal"), text: t("Take the sword back to Bloodskal Barrow and clear it.", "Zanieś miecz do Kurhanu Bloodskal i oczyść go."), clear: "Bloodskal Barrow" },
      { title: t("The Owner", "Właściciel"), text: t("The sword's old owner is waiting at the barrow's heart.", "Dawny właściciel miecza czeka w sercu kurhanu."),
        talk: "ghost", at: "Bloodskal Barrow", who: { name: t("The ghost of Hrothvar", "Duch Hrothvara") }, nodes: {
          a: { say: t("\"Every man on that list is dead. Their sons are dead. I'm tired. I don't want revenge. I want to stop being remembered as the man who wanted it.\"", "„Każdy człowiek z tej listy nie żyje. Ich synowie też. Jestem zmęczony. Nie chcę zemsty. Chcę, żeby przestano mnie pamiętać jako człowieka, który jej chciał.”"),
            opts: [{ text: t("Then I'll forget you. Go.", "Więc o tobie zapomnę. Odejdź."), fin: "talk" },
              { text: t("No. I'll keep the sword and the grudges.", "Nie. Zatrzymam miecz i urazy."), fin: "keep" }] },
        } },
    ],
    items: { nc_sol_grudge_blade: { name: t("The Grudge-Blade", "Ostrze Urazy"), slot: "weapon", hands: 2, skill: "Two-Handed", damage: 27, weight: 20, value: 1900,
      desc: t("It hums a list of names when you swing it. The list gets shorter every time someone forgives someone.", "Mruczy listę imion, kiedy nim machasz. Lista skraca się za każdym razem, gdy ktoś komuś przebacza.") } },
    reward: { gold: 120 },
    ways: { talk: { gold: 200, xp: ["Speech", 30] }, keep: { items: ["nc_sol_grudge_blade"] } },
  });

  // ================================================================ side: The Empty Chair at Thirsk
  A("npc-sol-riekling-chief", "A proud riekling chief in a too-big Nord helmet sitting on a mead-hall throne, with a bored Nord man beside him peeling a turnip");
  NCSIDE.add("sq:sol:thirsk_chair", {
    region: "solstheim", level: 22, place: "Raven Rock", art: "npc-sol-riekling-chief", need: mid,
    giver: t("A worried Nord at the docks", "Zaniepokojony Nord w porcie"),
    name: t("The Empty Chair at Thirsk", "Pusty tron w Thirsk"),
    surprise: "the missing Nord chief of Thirsk wasn't kidnapped by rieklings — he joined them on purpose, because they're the only ones who still remember his name correctly",
    stages: [
      { title: t("Taken by Rieklings", "Porwany przez rieklingi"), text: t("The old chief of Thirsk Mead Hall has gone missing. Rieklings took the hall.", "Dawny wódz Sali Miodu Thirsk zaginął. Rieklingi zajęły salę."),
        talk: "start", nodes: {
          a: { say: t("Bujold's gone and the rieklings sit in Thirsk now, crowning one another with soup bowls. They must have him. Please. He owes me money.", "Bujold zniknął, a w Thirsk siedzą teraz rieklingi i koronują się nawzajem miskami do zupy. Na pewno go mają. Proszę. Wisi mi pieniądze."),
            opts: [{ text: t("I'll look.", "Rozejrzę się."), adv: true }] },
        } },
      { title: t("Thirsk Mead Hall", "Sala Miodu Thirsk"), text: t("Go to Thirsk Mead Hall.", "Idź do Sali Miodu Thirsk."), go: "Thirsk Mead Hall" },
      { title: t("The Chief's New Friends", "Nowi przyjaciele wodza"), text: t("Bujold is here. He's peeling turnips. Happily.", "Bujold tu jest. Obiera rzepę. Szczęśliwy."),
        talk: "hall", at: "Thirsk Mead Hall", who: { name: t("Bujold the Unkind", "Bujold Nieuprzejmy") }, nodes: {
          a: { say: t("\"Kidnapped? Ha. Back in Raven Rock they've started calling me Bojold, Bujvald, 'that man'. Even my debtors. These little lads call me Chief Bujold every morning, loud, all of them. Nobody forgets you in a hall this noisy.\"", "„Porwany? Ha. W Kruczej Skale zaczęli mnie nazywać Bojold, Bujvald, «ten pan». Nawet moi dłużnicy. A te małe chłopaki co rano wołają mnie «Wodzu Bujoldzie», głośno, wszystkie naraz. W tak głośnej sali nikt cię nie zapomni.”"),
            opts: [{ text: t("Fair enough. I'll tell them you're staying.", "W porządku. Powiem im, że zostajesz."), fin: "talk" },
              { text: t("[Speech] You also owe a man money.", "[Retoryka] Wisisz też komuś pieniądze."), check: { skill: "Speech", dc: 35 }, okFin: "paid", fail: "b" }] },
          b: { say: t("\"Tell him I've forgotten.\" The rieklings cheer as if that's the best joke they've ever heard.", "„Powiedz mu, że zapomniałem.” Rieklingi wiwatują, jakby to był najlepszy dowcip, jaki w życiu słyszały."),
            opts: [{ text: t("...Fine.", "...Niech będzie."), fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sol_soup_crown", name: t("Riekling Soup-Bowl Crown", "Rieklingowa korona z miski"), cat: "keepsake", value: 500, weight: 0.5,
      desc: t("A gift from the rieklings of Thirsk. Wearing it, you feel loudly remembered.", "Prezent od rieklingów z Thirsk. Gdy ją nosisz, czujesz, że ktoś głośno o tobie pamięta."),
      pfx: [["price", 0.04, {}]], on: [{ ev: "kill", ch: 0.25, do: { sp: 10 } }] }],
    reward: { gold: 80, items: ["tk_sol_soup_crown"] },
    ways: { paid: { gold: 150 } },
  });

  // ================================================================ side: The Mine Sings (Raven Rock Mine)
  A("npc-sol-miner", "An old Dunmer miner with a lantern, ear pressed to a rock wall deep in an ash mine");
  NCSIDE.add("sq:sol:mine_sings", {
    region: "solstheim", level: 23, place: "Raven Rock", art: "npc-sol-miner", need: mid,
    giver: t("Crescius Caerellius, the old miner", "Crescius Caerellius, stary górnik"),
    name: t("The Mine Sings", "Kopalnia śpiewa"),
    surprise: "the singing in Raven Rock Mine comes from a buried hearth-mural of the goddess, older than the mine; Crescius's grandmother hummed the same tune, and he never knew where it came from",
    stages: [
      { title: t("Night Shift", "Nocna zmiana"), text: t("Crescius hears singing in the deepest tunnel.", "Crescius słyszy śpiew w najgłębszym tunelu."),
        talk: "start", nodes: {
          a: { say: t("Every night on the last shift, from behind the rock, a woman singing. My grandmother used to hum that same tune and I never knew the words. The others won't go down there any more.", "Co noc na ostatniej zmianie zza skały śpiewa kobieta. Moja babka nuciła tę samą melodię, a ja nigdy nie znałem słów. Reszta nie chce już tam schodzić."),
            opts: [{ text: t("I'll go down.", "Zejdę tam."), adv: true }] },
        } },
      { title: t("The Deepest Tunnel", "Najgłębszy tunel"), text: t("Go down into Raven Rock Mine.", "Zejdź do Kopalni Kruczej Skały."), go: "Raven Rock Mine" },
      { title: t("Behind the Rock", "Za skałą"), text: t("The singing comes from behind a wall of ash-rock.", "Śpiew dobiega zza ściany z popielnej skały."),
        talk: "wall", at: "Raven Rock Mine", who: { name: t("The singing wall", "Śpiewająca ściana") }, nodes: {
          a: { say: t("You chip away the ash. Underneath: a painted hearth, a woman beside it with her face scraped off long ago, and words in the old Nordic around the edge. The song stops the moment the light touches it, like someone shy.", "Odłupujesz popiół. Pod spodem: namalowane palenisko, obok kobieta z twarzą dawno zeskrobaną, a wokół słowa w dawnym nordyckim. Śpiew milknie, gdy tylko pada na to światło, jak ktoś nieśmiały."),
            opts: [{ text: t("[Lore] Read the words aloud.", "[Wiedza] Przeczytaj słowa na głos."), go: "b" }, { text: t("Bring Crescius down to see.", "Przyprowadź Crescjusa, żeby zobaczył."), fin: "talk" }] },
          b: { say: t("They're the words to his grandmother's song. When you say them, the painted fire glows for a moment, warm on your face.", "To słowa piosenki jego babki. Kiedy je wypowiadasz, namalowany ogień na chwilę żarzy się, ciepło na twojej twarzy."),
            opts: [{ text: t("I'll teach them to Crescius.", "Nauczę ich Crescjusa."), fin: "sung" }] },
        } },
    ],
    trinkets: [{ id: "tk_sol_hearth_lamp", name: t("Miner's Hearth-Lamp", "Górnicza lampa-palenisko"), cat: "keepsake", value: 700, weight: 1,
      desc: t("Crescius's lamp. It burns brighter when someone nearby is humming.", "Lampa Crescjusa. Pali się jaśniej, gdy ktoś w pobliżu nuci."),
      pfx: [["gyield", 0.08, {}]], on: [{ ev: "turn", ch: 0.1, do: { mp: 8 } }] }],
    reward: { gold: 100, items: ["tk_sol_hearth_lamp"] },
    ways: { sung: { xp: ["Speech", 40] } },
  });

  // ---------------------------------------------------------------- uniques: adopted into NCGEAR's registry
  try {
    if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) Object.assign(NCGEARDATA.ADOPT, {
      nc_sol_finna_bow: ["side quest (Solstheim: The All-Maker's Name)", { on: [{ ev: "hit", ch: 0.15, do: { stagger: 1 } }] }],
      nc_sol_signing_ring: ["side quest (Solstheim: Neloth's Blank Books)", { p: [["price", 0.05, {}]] }],
      nc_sol_eydis_hood: ["side quest (Solstheim: The Unspeaking)", { p: [["in", -0.08, { magic: 1 }]] }],
      nc_sol_grudge_blade: ["side quest (Solstheim: Bloodskal's Grudge)", { on: [{ ev: "hit", ch: 0.2, do: { bleed: 4 } }] }],
    });
  } catch (e) { /* items still work as plain gear */ }

  // ---------------------------------------------------------------- what Solstheim says about Miraak, re-worded with the switch on
  const PLW = {
    "An All-Maker Stone: one of the Skaal's six oldest hearths. It's cold to the touch and its carvings are scraped smooth.": "Kamień Wszechstwórcy: jedno z sześciu najstarszych palenisk Skaalów. Jest zimny w dotyku, a rzeźbienia zeskrobano do gładkości.",
    "An All-Maker Stone: one of the Skaal's six oldest hearths. It's warm again, and the Skaal sing here at night.": "Kamień Wszechstwórcy: jedno z sześciu najstarszych palenisk Skaalów. Znów jest ciepły, a nocą Skaalowie tu śpiewają.",
    "An old temple half buried in ash. Something inside makes no sound at all.": "Stara świątynia do połowy zasypana popiołem. Coś w środku nie wydaje żadnego dźwięku.",
    "An old temple half buried in ash. Charcoal letters cover its walls now.": "Stara świątynia do połowy zasypana popiołem. Jej ściany pokrywają teraz litery z węgla.",
    "A grey figure turns from the altar without a sound.": "Szara postać odwraca się od ołtarza bez dźwięku.",
    "That old story isn't told in these days. The north has other troubles now.": "Tej starej historii już się nie opowiada. Północ ma teraz inne zmartwienia.",
    "The old war of banners is over. The holds argue at the Moot now.": "Dawna wojna sztandarów się skończyła. Twierdze kłócą się teraz na Wiecu.",
    "You're the one who brought down a dragon? I'd buy you a drink if I weren't on duty.": "To ty powaliłeś smoka? Postawiłbym ci kolejkę, gdybym nie był na służbie.",
    "Dragon-slayer. Never thought I'd say that to anyone.": "Pogromca smoków. Nie sądziłem, że kiedyś komuś to powiem.",
    "The skies are full of wings again. Glad you're on our side.": "Niebo znów pełne jest skrzydeł. Dobrze, że jesteś po naszej stronie.",
    "Long way from home, elf. Mind the cold.": "Daleko od domu, elfie. Uważaj na zimno.",
  };
  try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(PLW, PLW); } catch (e) { /* English only */ }
  try {
    if (typeof SOL !== "undefined" && SOL.placeLine) {
      const pl0 = SOL.placeLine;
      SOL.placeLine = (s, l) => {
        if (!on(s)) return pl0(s, l);
        const lit = !!(s && s.ncsq && s.ncsq["sq:sol:six_fires"] && s.ncsq["sq:sol:six_fires"].done != null);
        if ((SOL.STONES || []).includes(l)) return lit ? "An All-Maker Stone: one of the Skaal's six oldest hearths. It's warm again, and the Skaal sing here at night." : "An All-Maker Stone: one of the Skaal's six oldest hearths. It's cold to the touch and its carvings are scraped smooth.";
        if (l === "Temple of Miraak") return s && s.ncsq && s.ncsq["sq:sol:unspeaking"] && s.ncsq["sq:sol:unspeaking"].done != null ? "An old temple half buried in ash. Charcoal letters cover its walls now." : "An old temple half buried in ash. Something inside makes no sound at all.";
        return pl0(s, l);
      };
    }
    if (typeof DUNGEONS !== "undefined" && DUNGEONS.ENEMY && DUNGEONS.ENEMY.cultist) {
      const c = DUNGEONS.ENEMY.cultist, t0 = c.text;
      Object.defineProperty(c, "text", { get: () => (typeof NCRETIRE !== "undefined" && NCRETIRE.on() ? "A grey figure turns from the altar without a sound." : t0), set: (v) => { /* keep */ }, configurable: true, enumerable: true });
    }
  } catch (e) { /* the old lines stay */ }
})();
