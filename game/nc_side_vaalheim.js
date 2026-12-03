/* nc_side_vaalheim.js: hand-written side quests in Vaalheim, the Lost Valley. Theme: the ones who kept the fire. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). EN + PL side by side. CAMPAIGN2.md §10.3 #89, #91 (+ sequel), #92, #93, #94.
   Vaalheim is safe-feeling: these quests are about people, words and warmth, with very few fights.
   Its places only join the world once the hidden pass is found (NCREG.unlock(S, "vaalheim")). */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_vaalheim.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const open = (S) => !!(S && S.nc2 && S.nc2.reg && S.nc2.reg.open && S.nc2.reg.open.vaalheim) || (typeof WORLD !== "undefined" && !!WORLD.places.Vaalheim);

  // ---------------------------------------------------------------- #89 First Snow in Summer
  A("npc-sq-vaal-elder", "Vaalheim's hearth-elder, a broad grey-braided woman with soot on her hands, looking up at snowflakes in a green summer valley");
  NCSIDE.add("sq:vaalheim:first_snow", {
    region: "vaalheim", level: 22, place: "Vaalheim", art: "npc-sq-vaal-elder", need: open,
    giver: t("Elder Brynja", "Starsza Brynja"),
    name: t("First Snow in Summer", "Pierwszy śnieg w lecie"),
    surprise: "the snow isn't weather: each flake is a word the valley has forgotten, and it's falling because someone in the village stopped saying a name",
    stages: [
      { title: t("Snow on the Barley", "Śnieg na jęczmieniu"), text: t("For the first time in a thousand years, snow falls in Vaalheim.", "Po raz pierwszy od tysiąca lat w Vaalheimie pada śnieg."),
        talk: "start", nodes: {
          a: { say: t("Catch one. Go on. Now listen to it melt.", "Złap jeden płatek. No dalej. A teraz posłuchaj, jak topnieje."),
            opts: [{ text: t("It… whispers?", "On… szepcze?"), go: "b" }] },
          b: { say: t("Every flake is a word we let go of. Somebody here stopped saying a name. Find out who, before the valley freezes.", "Każdy płatek to słowo, które wypuściliśmy. Ktoś tutaj przestał wypowiadać czyjeś imię. Dowiedz się kto, zanim dolina zamarznie."),
            opts: [{ text: t("I'll ask around the hearths.", "Popytam przy paleniskach."), adv: true }] },
        } },
      { title: t("Who Stopped Speaking?", "Kto przestał mówić?"), text: t("Visit Sigrún's Hearth, where the snow is thickest.", "Odwiedź Palenisko Sigrún, gdzie śnieg jest najgęstszy."), go: "Sigrún's Hearth" },
      { title: t("The Unspoken Name", "Niewypowiedziane imię"), text: t("An old man sits by a cold hearth, saying nothing at all.", "Stary człowiek siedzi przy zimnym palenisku i nic nie mówi."),
        talk: "hearth", at: "Sigrún's Hearth", who: { name: t("Old Hallvard", "Stary Hallvard") }, nodes: {
          a: { say: t("…If I say her name, I'll have to remember she's gone.", "…Jeśli wypowiem jej imię, będę musiał pamiętać, że jej nie ma."),
            opts: [
              { text: t("[Speech] Say it for her, not for you.", "[Retoryka] Powiedz je dla niej, nie dla siebie."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "b" },
              { text: t("[Restoration] Sit with him and warm the hearth first.", "[Przywracanie] Usiądź z nim i najpierw rozpal palenisko."), check: { skill: "Restoration", dc: 35 }, okFin: "warm", fail: "b" },
              { text: t("Then I'll find out who she was myself.", "To {g:sam|sama} się dowiem, kim była."), go: "b" },
            ] },
          b: { say: t("He shakes his head. Above you, the sky goes white. Something big is walking down the pass, made of falling snow.", "Kręci głową. Nad tobą niebo bieleje. Przełęczą schodzi coś wielkiego, ulepione ze spadającego śniegu."),
            opts: [{ text: t("Then I'll meet it at the pass.", "To spotkam to na przełęczy."), adv: true }] },
        } },
      { title: t("The Snow-Walker", "Śnieżny Wędrowiec"), text: t("Stop what comes down the Hidden Pass, then come back to Hallvard.", "Zatrzymaj to, co schodzi Ukrytą Przełęczą, i wróć do Hallvarda."), go: "The Hidden Pass" },
      { title: t("Her Name", "Jej imię"), text: t("Hallvard is ready to talk.", "Hallvard jest gotów mówić."),
        talk: "end", at: "Sigrún's Hearth", who: { name: t("Old Hallvard", "Stary Hallvard") }, nodes: {
          a: { say: t("Sigrún. Her name was Sigrún. There. The snow's stopped.", "Sigrún. Miała na imię Sigrún. No. Śnieg przestał padać."),
            opts: [{ text: t("Keep saying it.", "Mów je dalej."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_snowword", name: t("A Melted Word", "Stopione słowo"), cat: "keepsake", value: 700, weight: 0.1,
      desc: t("A flake that never melted, keeping one name warm. Frost finds you harder to hold.", "Płatek, który nigdy się nie stopił, bo grzeje jedno imię. Mróz trudniej cię chwyta."),
      pfx: [["in", -0.06, { magic: 1 }]], on: [{ ev: "turn", ch: 0.15, do: { healPct: 0.03 } }] }],
    reward: { gold: 120, items: ["tk_sq_snowword"], flag: "nc_vaal_trust" },
    ways: { talk: { xp: ["Speech", 50] }, warm: { xp: ["Restoration", 50] } },
  });

  // ---------------------------------------------------------------- #91 The Hearth Wedding (+ sequel)
  A("npc-sq-vaal-bride", "A young valley woman in a wool dress with an ember-red ribbon, holding a clay lamp, nervous and laughing");
  NCSIDE.add("sq:vaalheim:hearth_wedding", {
    region: "vaalheim", level: 22, place: "Vaalheim", art: "npc-sq-vaal-bride", need: open,
    giver: t("Ylva, a bride", "Ylva, panna młoda"),
    name: t("The Hearth Wedding", "Ślub przy palenisku"),
    surprise: "the old rite needs a witness who remembers nothing of the valley's past; you're the only stranger, so you are the rite's most important person, and you have to make up the vows",
    stages: [
      { title: t("A Witness Wanted", "Potrzebny świadek"), text: t("Vaalheim's first hearth-wedding in twelve hundred years needs a witness.", "Pierwszy ślub przy palenisku od tysiąca dwustu lat potrzebuje świadka."),
        talk: "start", nodes: {
          a: { say: t("The witness has to be someone the valley never knew. That's you! Also, nobody remembers the vows. You'll think of something?", "Świadek musi być kimś, kogo dolina nigdy nie znała. To ty! Aha, nikt nie pamięta przysięgi. Coś wymyślisz?"),
            opts: [{ text: t("I'll do my best.", "Postaram się."), adv: true }, { text: t("I'm terrible at weddings.", "Jestem {g:beznadziejny|beznadziejna} na ślubach."), end: true }] },
        } },
      { title: t("Find the Vows", "Znajdź przysięgę"), text: t("Look for the old vows at Hearth Grove.", "Poszukaj dawnej przysięgi w Gaju Paleniska."), go: "Hearth Grove" },
      { title: t("Say the Words", "Wypowiedz słowa"), text: t("The whole valley gathers. Everyone looks at you.", "Cała dolina się zbiera. Wszyscy patrzą na ciebie."),
        talk: "rite", who: { name: t("The wedding hearth", "Ślubne palenisko") }, nodes: {
          a: { say: t("The grove's stones held only half the words. The rest is up to you. The fire is waiting.", "Kamienie w gaju przechowały tylko połowę słów. Reszta należy do ciebie. Ogień czeka."),
            opts: [
              { text: t("[Speech] \"Keep each other's names warm, and never let them fall.\"", "[Retoryka] „Grzejcie nawzajem swoje imiona i nigdy ich nie upuśćcie.”"), check: { skill: "Speech", dc: 40 }, okFin: "talk", fail: "flub" },
              { text: t("[Illusion] Make the fire show their two names, joined.", "[Iluzja] Spraw, by ogień pokazał ich dwa imiona, złączone."), check: { skill: "Illusion", dc: 40 }, okFin: "fire", fail: "flub" },
              { text: t("\"…Uh. Love each other. And stuff.\"", "„…Eee. Kochajcie się. I takie tam.”"), go: "flub" },
            ] },
          flub: { say: t("There's a long silence. Then the groom bursts out laughing, then everyone does, and the fire flares up anyway.", "Zapada długa cisza. Potem pan młody wybucha śmiechem, potem wszyscy, a ogień i tak bucha w górę."),
            opts: [{ text: t("That counts, right?", "To się liczy, prawda?"), fin: "laugh" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_hearthring", name: t("Hearthbound Ring", "Pierścień Paleniska"), cat: "keepsake", value: 900, weight: 0.1,
      desc: t("Given to the witness of the first hearth-wedding in twelve hundred years. Whoever fights beside you fights warmer.", "Podarowany świadkowi pierwszego ślubu przy palenisku od tysiąca dwustu lat. Kto walczy u twojego boku, walczy cieplej."),
      on: [{ ev: "turn", ch: 0.2, do: { heal: 6 } }, { ev: "heal", ch: 0.3, do: { sp: 8 } }] }],
    reward: { gold: 60, items: ["tk_sq_hearthring"] },
    ways: { talk: { xp: ["Speech", 40] }, fire: { xp: ["Illusion", 40] }, laugh: { gold: 50 } },
  });
  NCSIDE.add("sq:vaalheim:hearth_child", {
    region: "vaalheim", level: 22, place: "Vaalheim", art: "npc-sq-vaal-bride", need: open,
    after: { q: "sq:vaalheim:hearth_wedding", wait: 6 * 3600 },
    giver: t("Ylva, a new mother", "Ylva, świeżo upieczona matka"),
    name: t("A Name for the Little One", "Imię dla maleństwa"),
    surprise: "the couple want to name their newborn after you; but in Vaalheim a name given is a name kept forever, and the valley's oldest woman warns that a stranger's name may draw the Quiet in",
    stages: [
      { title: t("Good News", "Dobre wieści"), text: t("Ylva has a baby, and a request.", "Ylva ma dziecko i prośbę."),
        talk: "start", nodes: {
          a: { say: t("We want to name her after you. Elder Brynja says it's dangerous. Strangers' names are… loud. Will you let us?", "Chcemy dać jej imię po tobie. Starsza Brynja mówi, że to niebezpieczne. Imiona obcych są… głośne. Pozwolisz?"),
            opts: [
              { text: t("Yes. I'd be honoured.", "Tak. To dla mnie zaszczyt."), fin: "named" },
              { text: t("[Speech] Give her a valley name. Mine can be her second.", "[Retoryka] Dajcie jej imię z doliny. Moje może być drugie."), check: { skill: "Speech", dc: 30 }, okFin: "talk", failFin: "named" },
              { text: t("Let me ask the elder first.", "Najpierw zapytam starszą."), adv: true },
            ] },
        } },
      { title: t("The Elder's Fear", "Obawa starszej"), text: t("Ask Elder Brynja about naming.", "Zapytaj Starszą Brynję o nadawanie imion."),
        talk: "elder", who: { name: t("Elder Brynja", "Starsza Brynja") }, nodes: {
          a: { say: t("A name the Quiet knows is a door. Yours, it knows. But a door can also let the warm in. Choose.", "Imię, które zna Cisza, to drzwi. Twoje zna. Ale przez drzwi może też wejść ciepło. Wybieraj."),
            opts: [{ text: t("Then let it be a warm door.", "To niech to będą ciepłe drzwi."), fin: "named" }, { text: t("Then she should have her own name.", "To niech ma własne imię."), fin: "talk" }] },
        } },
    ],
    reward: { gold: 40, flag: "nc_vaal_namesake" },
    ways: { named: { items: ["potion_health", "potion_health"] }, talk: { xp: ["Speech", 30] } },
  });

  // ---------------------------------------------------------------- #92 Sheep of Gold
  A("npc-sq-vaal-shepherd", "A cheerful valley shepherd boy with golden wool stuck all over his clothes, holding a lamb whose fleece shines like coins");
  NCSIDE.add("sq:vaalheim:golden_sheep", {
    region: "vaalheim", level: 22, place: "The Golden Fold", art: "npc-sq-vaal-shepherd", need: open,
    giver: t("Orri the shepherd", "Orri, pasterz"),
    name: t("Sheep of Gold", "Złote owce"),
    surprise: "the wool isn't gold, it only looks like it to greedy eyes; the Burning Want's agent who comes to steal the flock sees treasure, the valley sees warm sweaters",
    stages: [
      { title: t("Shiny Sheep", "Błyszczące owce"), text: t("Someone has been offering Orri a fortune for his flock.", "Ktoś proponuje Orriemu fortunę za jego stado."),
        talk: "start", nodes: {
          a: { say: t("A man in a burning coat wants to buy my sheep for a chest of gold. I said they're just sheep. He laughed and said he'll come back with a bigger chest.", "Facet w płonącym płaszczu chce kupić moje owce za skrzynię złota. Powiedziałem, że to tylko owce. Zaśmiał się i powiedział, że wróci z większą skrzynią."),
            opts: [{ text: t("Where will he come?", "Skąd przyjdzie?"), go: "b" }, { text: t("[Alchemy] Let me look at that wool.", "[Alchemia] Pokaż mi tę wełnę."), check: { skill: "Alchemy", dc: 30 }, ok: "c", fail: "b" }] },
          c: { say: t("It's ordinary wool. It only shines when you want it. Interesting.", "To zwykła wełna. Świeci tylko wtedy, gdy jej pożądasz. Ciekawe."),
            opts: [{ text: t("Then the buyer is the problem, not the sheep.", "To kłopot z kupcem, nie z owcami."), go: "b" }] },
          b: { say: t("Tonight. Through the Hidden Pass. Please don't let him burn the fold.", "Dziś w nocy. Przez Ukrytą Przełęcz. Proszę, nie pozwól mu spalić zagrody."),
            opts: [{ text: t("I'll meet him at the pass.", "Spotkam go na przełęczy."), adv: true }] },
        } },
      { title: t("The Buyer at the Pass", "Kupiec na przełęczy"), text: t("Wait for the man in the burning coat at the Hidden Pass.", "Zaczekaj na człowieka w płonącym płaszczu na Ukrytej Przełęczy."),
        talk: "buyer", at: "The Hidden Pass", who: { name: t("A man in a burning coat", "Człowiek w płonącym płaszczu") }, nodes: {
          a: { say: t("Ah, the middleman. Name your cut. Ten percent? Twenty? Gold is gold.", "A, pośrednik. Podaj swoją działkę. Dziesięć procent? Dwadzieścia? Złoto to złoto."),
            opts: [
              { text: t("[Speech] It's just wool. Look closer, if you dare.", "[Retoryka] To tylko wełna. Przyjrzyj się, jeśli się odważysz."), check: { skill: "Speech", dc: 50 }, okFin: "talk", fail: "b" },
              { text: t("[Sneak] Swap his chest for one full of wool.", "[Skradanie] Podmień mu skrzynię na taką pełną wełny."), check: { skill: "Sneak", dc: 45 }, okFin: "sneak", fail: "b" },
              { text: t("Leave the valley.", "Wynoś się z doliny."), go: "b" },
            ] },
          b: { say: t("His coat flares up. \"Then I'll take it all, and you with it.\" Coins pour out of his sleeves, red-hot.", "Jego płaszcz bucha płomieniem. „To wezmę wszystko, i ciebie przy okazji.” Z rękawów sypią mu się rozżarzone monety."),
            opts: [
              { text: t("[Destruction] Then burn.", "[Zniszczenie] To płoń."), check: { skill: "Destruction", dc: 45 }, okFin: "fight", failFin: "fight" },
              { text: t("Fight him with your bare hands if you must.", "Walcz z nim choćby gołymi rękami."), fin: "fight" },
            ] },
        } },
    ],
    items: { nc_sq_golden_wool: { name: t("Golden Fleece Cloak", "Płaszcz ze Złotego Runa"), slot: "chest", type: "light", armor: 26, weight: 3, value: 1200,
      desc: t("Woven from the valley's sheep. Greedy eyes see gold; everyone else sees a very warm cloak.", "Utkany z wełny dolinnych owiec. Chciwe oczy widzą złoto, a wszyscy inni bardzo ciepły płaszcz.") } },
    reward: { gold: 80, items: ["nc_sq_golden_wool"] },
    ways: { talk: { xp: ["Speech", 40] }, sneak: { xp: ["Sneak", 40] }, fight: { gold: 120 } },
  });

  // ---------------------------------------------------------------- #93 The Valley That Doesn't Exist
  A("npc-sq-cartographer", "A thin travelling cartographer with ink-stained fingers, a rolled map under his arm and a too-wide salesman's smile");
  NCSIDE.add("sq:vaalheim:no_valley", {
    region: "vaalheim", level: 22, place: "Vaalheim", art: "npc-sq-cartographer", need: open,
    giver: t("Fennick the cartographer", "Fennick, kartograf"),
    name: t("The Valley That Doesn't Exist", "Dolina, której nie ma"),
    surprise: "the cartographer isn't greedy, he's dying of the Quiet and wants to be remembered for one great map; burning the map erases him too",
    stages: [
      { title: t("A Map for Sale", "Mapa na sprzedaż"), text: t("A cartographer wants to sell a map of Vaalheim to the highest bidder.", "Kartograf chce sprzedać mapę Vaalheimu temu, kto da najwięcej."),
        talk: "start", nodes: {
          a: { say: t("The only true map of the Lost Valley! The College will pay. The Jarls will pay. Who knows who else.", "Jedyna prawdziwa mapa Zaginionej Doliny! Akademia zapłaci. Jarlowie zapłacą. Kto wie, kto jeszcze."),
            opts: [
              { text: t("If the Hollow finds this valley, it dies.", "Jeśli Pustka znajdzie tę dolinę, dolina umrze."), go: "b" },
              { text: t("[Speech] Why sell it at all?", "[Retoryka] Po co w ogóle ją sprzedawać?"), check: { skill: "Speech", dc: 35 }, ok: "c", fail: "b" },
            ] },
          b: { say: t("Not my concern. A man has to be remembered for something.", "Nie moja sprawa. Człowiek musi zostać z czegoś zapamiętany."),
            opts: [{ text: t("We'll see about that.", "Jeszcze zobaczymy."), adv: true }] },
          c: { say: t("He coughs. His fingers are fading at the tips, like ink in water. \"Because soon nobody will remember I made anything.\"", "Kaszle. Opuszki palców bledną mu jak atrament w wodzie. „Bo wkrótce nikt nie będzie pamiętał, że cokolwiek zrobiłem.”"),
            opts: [{ text: t("There's another way to be remembered.", "Jest inny sposób, żeby zostać zapamiętanym."), adv: true }] },
        } },
      { title: t("The Map or the Man", "Mapa albo człowiek"), text: t("Decide what happens to the map.", "Zdecyduj, co się stanie z mapą."),
        talk: "deal", who: { name: t("Fennick the cartographer", "Fennick, kartograf") }, nodes: {
          a: { say: t("So. What would you do with my life's work?", "No to co. Co zrobiłbyś z dziełem mojego życia?"),
            opts: [
              { text: t("[Speech] Give it to the valley. They'll keep your name by the hearth.", "[Retoryka] Daj ją dolinie. Będą trzymać twoje imię przy palenisku."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "b" },
              { text: t("[Pickpocket] Take the map while he talks.", "[Kieszonkostwo] Zabierz mapę, kiedy gada."), check: { skill: "Pickpocket", dc: 50 }, okFin: "stolen", fail: "b" },
              { text: t("Burn it.", "Spal ją."), fin: "burned" },
            ] },
          b: { say: t("He clutches the map to his chest. \"No. It's all I have.\"", "Przyciska mapę do piersi. „Nie. To wszystko, co mam.”"),
            opts: [{ text: t("Then let him go. He'll find his own way.", "To niech idzie. Znajdzie własną drogę."), fin: "let" }, { text: t("Burn it.", "Spal ją."), fin: "burned" }] },
        } },
    ],
    reward: { gold: 60, xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_lantern_rank", items: ["gem_flawless_sapphire"] }, stolen: { flag: "nc_lantern_rank" }, burned: { gold: 40 }, let: { gold: 20 } },
  });

  // ---------------------------------------------------------------- #94 Grandmother Story
  A("npc-sq-grandmother", "The oldest woman in Vaalheim, tiny, wrapped in many shawls by a fire, eyes closed, telling a story with her hands");
  NCSIDE.add("sq:vaalheim:grandmother_story", {
    region: "vaalheim", level: 22, place: "Sigrún's Hearth", art: "npc-sq-grandmother", need: open,
    giver: t("Grandmother Asta", "Babcia Asta"),
    name: t("Grandmother Story", "Opowieść babci"),
    surprise: "she tells the Long Dark story, but stops before the end every night; the end is a name she's afraid to say, and only a listener who stays the whole night hears it",
    stages: [
      { title: t("Sit Down, Child", "Siadaj, dziecko"), text: t("The oldest woman in the valley offers to tell you the Long Dark story.", "Najstarsza kobieta w dolinie proponuje, że opowie ci historię Długiej Ciemności."),
        talk: "start", nodes: {
          a: { say: t("Sit. Not there, that's the cat's. The story is long. People leave before the end. Will you?", "Siadaj. Nie tam, to miejsce kota. Historia jest długa. Ludzie wychodzą przed końcem. Ty też wyjdziesz?"),
            opts: [{ text: t("I'll stay.", "Zostanę."), adv: true }, { text: t("Another time, grandmother.", "Innym razem, babciu."), end: true }] },
        } },
      { title: t("The Long Night", "Długa noc"), text: t("Stay by the fire through the night.", "Zostań przy ogniu przez całą noc."), wait: 1800 },
      { title: t("The End of the Story", "Koniec opowieści"), text: t("Dawn comes. Grandmother Asta reaches the end.", "Nadchodzi świt. Babcia Asta dochodzi do końca."),
        talk: "end", nodes: {
          a: { say: t("…and when the dark was longest, the people said one name by the fire, all together, and the dark couldn't hold. That name is…", "…a kiedy ciemność była najdłuższa, ludzie razem, przy ogniu, wypowiedzieli jedno imię i ciemność nie wytrzymała. To imię brzmi…"),
            opts: [
              { text: t("[Speech] Say it with me. Together, like they did.", "[Retoryka] Powiedz je ze mną. Razem, jak oni."), check: { skill: "Speech", dc: 30 }, okFin: "together", fail: "b" },
              { text: t("Wait for her.", "Poczekaj na nią."), go: "b" },
            ] },
          b: { say: t("She opens her eyes and smiles. \"Not yet. You'll hear it when it's time. Come back when the north has forgotten too much.\"", "Otwiera oczy i się uśmiecha. „Jeszcze nie. Usłyszysz je, kiedy przyjdzie czas. Wróć, kiedy północ zapomni za dużo.”"),
            opts: [{ text: t("I will.", "Wrócę."), fin: "waited" }] },
        } },
    ],
    reward: { gold: 30, xp: ["Speech", 40], flag: "nc_tale_longdark" },
    ways: { together: { items: ["tk_sq_snowword"] }, waited: { items: ["potion_health"] } },
  });
})();
