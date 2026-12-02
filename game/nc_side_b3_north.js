/* nc_side_b3_north.js: side quests in the Pale and Winterhold, batch 3.
   Themes: the Pale = greed, cold, memory; Winterhold = knowledge and what it costs.
   [OURS, new campaign, HIDDEN] Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #48, #49, #50, #52, #56, #57, #59. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_b3_north.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };
  const ADOPT = (id, fx) => { try { if (typeof NCGEARDATA !== "undefined" && NCGEARDATA.ADOPT) NCGEARDATA.ADOPT[id] = ["side quest (batch 3, Pale and Winterhold)", fx || null]; } catch (e) { /* registry optional */ } };
  const B = 3;

  // ---------------------------------------------------------------- #48 The Snow Bear Census
  A("npc-sq3-scholar", "Quintus Tallow, a fussy Imperial scholar in five scarves, holding a ledger of bear tally marks");
  NCSIDE.add("sq:pale:snow_bear_census", {
    batch: B, region: "pale", level: 9, place: "Dawnstar", art: "npc-sq3-scholar",
    giver: t("Quintus Tallow, a scholar", "Kwintus Łojowy, uczony"),
    name: t("The Snow Bear Census", "Spis śnieżnych niedźwiedzi"),
    surprise: "while you count the snow bears, the bears are counting you: they leave tally marks on trees for every human they see, and they're worried",
    stages: [
      { title: t("Tally Marks", "Kreski w księdze"), text: t("A scholar in Dawnstar needs help counting snow bears.", "Uczony w Gwieździe Zarannej potrzebuje pomocy w liczeniu śnieżnych niedźwiedzi."),
        talk: "start", nodes: {
          a: { say: t("For the Imperial Bestiary! I've counted forty. Someone else has counted me, I think. There are marks on my tent pole.", "Do Cesarskiego Bestiariusza! Naliczyłem czterdzieści. Chyba ktoś też liczy mnie. Na maszcie namiotu są kreski."),
            opts: [{ text: t("I'll go count. And look at those marks.", "Pójdę liczyć. I przyjrzę się tym kreskom."), adv: true }] },
        } },
      { title: t("The Count", "Liczenie"), text: t("Count snow bears near Silverdrift Lair.", "Policz śnieżne niedźwiedzie przy Srebrnym Legowisku."), go: "Silverdrift Lair" },
      { title: t("Who Counts Whom", "Kto kogo liczy"), text: t("Watch the bears.", "Obserwuj niedźwiedzie."),
        talk: "bears", at: "Silverdrift Lair", who: { name: t("An old she-bear", "Stara niedźwiedzica") }, nodes: {
          a: { say: t("An old she-bear scratches a tree: one mark, then looks at you, then a second. There are hundreds of marks. More every winter.", "Stara niedźwiedzica drapie drzewo: jedna kreska, spojrzenie na ciebie, druga. Kresek są setki. Co zima więcej."),
            opts: [
              { text: t("[Speech] Sit down slowly. Show her your empty hands.", "[Retoryka] Usiądź powoli. Pokaż jej puste dłonie."), check: { skill: "Speech", dc: 35 }, ok: "calm", fail: "b" },
              { text: t("[Sneak] Back off and leave her be.", "[Skradanie] Wycofaj się i zostaw ją w spokoju."), check: { skill: "Sneak", dc: 30 }, okFin: "sneak", fail: "b" },
              { text: t("Count her.", "Policz ją."), go: "b" },
            ] },
          b: { say: t("She rears up, roaring, then drops back and adds one more mark. You've been counted.", "Staje na tylnych łapach i ryczy, a potem opada i dopisuje jeszcze jedną kreskę. Zostałeś policzony."),
            opts: [{ text: t("Go tell Quintus.", "Idź powiedzieć Kwintusowi."), fin: "fight" }] },
          calm: { say: t("She sniffs your hands, then scratches a different mark: a circle. Later Quintus will find that circle on every tree near his tent.", "Obwąchuje twoje dłonie, potem drapie inny znak: kółko. Później Kwintus znajdzie to kółko na każdym drzewie wokół namiotu."),
            opts: [{ text: t("A friend mark.", "Znak przyjaciela."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_bear_scroll: { name: t("Scroll of the Counted", "Zwój policzonych"), slot: "misc", value: 400, weight: 0.2,
      desc: t("Quintus copied the bears' circle onto a scroll. Snow bears leave the one who carries it alone.", "Kwintus przerysował kółko niedźwiedzi na zwój. Śnieżne niedźwiedzie omijają tego, kto go nosi.") } },
    reward: { gold: 80, items: ["nc_sq3_bear_scroll"], xp: ["Speech", 25] },
    ways: { talk: { flag: "nc_bear_friend" }, sneak: { xp: ["Sneak", 30] } },
  });
  ADOPT("nc_sq3_bear_scroll", { p: [["in", -0.06, { tag: ["animal"] }]] });

  // ---------------------------------------------------------------- #49 Frostmere's Price
  A("npc-sq3-frostmere", "A frozen lake at night with a pale face just under the ice, and a nervous villager holding a lute");
  NCSIDE.add("sq:pale:frostmere_price", {
    batch: B, region: "pale", level: 11, place: "Dawnstar", art: "npc-sq3-frostmere",
    giver: t("Leigelf, a scared fisherman", "Leigelf, wystraszony rybak"),
    name: t("Frostmere's Price", "Cena Mroźnego Jeziora"),
    surprise: "the lake demands 'a sacrifice' every year and the village drew lots for who drowns; the lake only ever meant a song, it's lonely and nobody sings to it",
    stages: [
      { title: t("The Lot Is Drawn", "Wylosowano"), text: t("The village by Frostmere has drawn lots. Leigelf's daughter must walk into the lake.", "Wioska nad Mroźnym Jeziorem ciągnęła losy. Córka Leigelfa ma wejść do jeziora."),
        talk: "start", nodes: {
          a: { say: t("Every year the ice cracks and the lake whispers \"give\". Every year someone walks in. This year it's my Hilde.", "Co roku lód pęka, a jezioro szepcze \"daj\". Co roku ktoś wchodzi. W tym roku to moja Hilde."),
            opts: [{ text: t("Nobody walks in. Let me talk to it.", "Nikt nie wchodzi. Pozwól mi z nim porozmawiać."), adv: true }] },
        } },
      { title: t("The Lake's Voice", "Głos jeziora"), text: t("Go to Frostmere Crypt, where the lake's voice comes from.", "Idź do Krypty Mroźnego Jeziora, skąd dochodzi głos."), clear: "Frostmere Crypt" },
      { title: t("Give", "Daj"), text: t("Answer the lake.", "Odpowiedz jezioru."),
        talk: "end", at: "Dawnstar", who: { name: t("Frostmere", "Mroźne Jezioro") }, nodes: {
          a: { say: t("A face under the ice, very old, very lonely. \"Give,\" it whispers. \"A song. Nobody has sung to me in four hundred years.\"", "Twarz pod lodem, bardzo stara i bardzo samotna. \"Daj\", szepcze. \"Pieśń. Od czterystu lat nikt mi nie śpiewał\"."),
            opts: [
              { text: t("[Speech] Sing.", "[Retoryka] Zaśpiewaj."), check: { skill: "Speech", dc: 30 }, okFin: "talk", fail: "b" },
              { text: t("Get the whole village to sing.", "Zbierz całą wioskę do śpiewu."), fin: "village" },
            ] },
          b: { say: t("Your voice cracks like the ice. The lake laughs, a warm sound. \"Again. Worse, if you can.\"", "Głos pęka ci jak lód. Jezioro się śmieje, ciepło. \"Jeszcze raz. Gorzej, jeśli potrafisz\"."),
            opts: [{ text: t("Sing again, badly, with Hilde.", "Zaśpiewaj jeszcze raz, fałszując, razem z Hilde."), fin: "village" }] },
        } },
    ],
    items: { nc_sq3_frostmere_lute: { name: t("The Frostmere Lute", "Lutnia Mroźnego Jeziora"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 9, weight: 4, value: 900,
      desc: t("Rose out of the ice the morning after. Its strings are frozen and play perfectly. Bards stop talking when you tune it.", "Wynurzyła się z lodu nazajutrz rano. Struny ma zamarznięte i gra idealnie. Bardowie milkną, gdy ją stroisz.") } },
    reward: { gold: 80, items: ["nc_sq3_frostmere_lute"], xp: ["Speech", 40] },
    ways: { village: { flag: "nc_frostmere_sings" }, talk: { flag: "nc_frostmere_sings" } },
  });
  ADOPT("nc_sq3_frostmere_lute", { p: [["enctalk", 0.06, {}], ["fame", 0.1, {}]] });

  // ---------------------------------------------------------------- #50 The Miner Who Won't Leave
  A("npc-sq3-miner", "Rorlund Deepdelve, a filthy happy miner in a lamp-lit tunnel, cradling a gold-scaled egg in a blanket");
  NCSIDE.add("sq:pale:miner_wont_leave", {
    batch: B, region: "pale", level: 13, place: "Dawnstar", art: "npc-sq3-miner",
    giver: t("Beitild, the mine owner", "Beitild, właścicielka kopalni"),
    name: t("The Miner Who Won't Leave", "Górnik, który nie chce wyjść"),
    surprise: "the miner has lived underground for a month because he found a Coin-Wyrm egg and he's keeping it warm: when it hatches it'll eat gold, and it already loves him",
    stages: [
      { title: t("Thirty Days Down", "Trzydzieści dni pod ziemią"), text: t("A miner in Dawnstar hasn't come up for a month.", "Górnik z Gwiazdy Zarannej od miesiąca nie wyszedł na powierzchnię."),
        talk: "start", nodes: {
          a: { say: t("Rorlund sends up a note a day: \"Fine. Busy. Send bread.\" And the mine's gold seam is getting thinner. Bring him up.", "Rorlund co dzień przysyła liścik: \"W porządku. Zajęty. Przyślijcie chleb\". A złota żyła w kopalni chudnie. Wyciągnij go stamtąd."),
            opts: [{ text: t("I'll go down.", "Zejdę."), adv: true }] },
        } },
      { title: t("Down the Shaft", "W dół szybem"), text: t("Find Rorlund in the Whistling Mine.", "Znajdź Rorlunda w Gwiżdżącej Kopalni."), go: "Whistling Mine" },
      { title: t("The Egg", "Jajo"), text: t("Talk to Rorlund.", "Porozmawiaj z Rorlundem."),
        talk: "egg", at: "Whistling Mine", who: { name: t("Rorlund", "Rorlund") }, nodes: {
          a: { say: t("\"Shh! She's hatching!\" A gold-scaled egg cracks in his blanket. A tiny wyrm pokes out, sees Rorlund, and eats his belt buckle. Lovingly.", "\"Ciii! Wykluwa się!\" W kocu pęka złotołuskie jajo. Wystawia się z niego maleńki smoczek, widzi Rorlunda i zjada mu sprzączkę od pasa. Czule."),
            opts: [
              { text: t("That's a Coin-Wyrm. It'll eat the mine.", "To Monetowy Smoczek. Zje całą kopalnię."), go: "b" },
              { text: t("[Alchemy] Brew it something better than gold.", "[Alchemia] Uwarz mu coś lepszego niż złoto."), check: { skill: "Alchemy", dc: 45 }, ok: "diet", fail: "b" },
              { text: t("Kill it before it grows.", "Zabij go, zanim urośnie."), fin: "fight" },
            ] },
          b: { say: t("\"She's MINE. She chose me.\" The wyrm burps a coin. It's very cute. It's also eating a nail.", "\"Jest MOJA. Mnie wybrała\". Smoczek beka monetą. Jest bardzo słodki. I właśnie je gwóźdź."),
            opts: [
              { text: t("Then she comes with me, and she eats MY gold.", "To idzie ze mną i je MOJE złoto."), fin: "adopt" },
              { text: t("[Alchemy] Let me try a different diet.", "[Alchemia] Spróbuję innej diety."), check: { skill: "Alchemy", dc: 40 }, ok: "diet", failFin: "adopt" },
            ] },
          diet: { say: t("Copper filings and iron rust, stewed. She eats it and purrs. Rorlund weeps. \"She'll live up here with me. On scrap.\"", "Opiłki miedzi i rdza żelaza, duszone. Je i mruczy. Rorlund płacze. \"Będzie mieszkać ze mną na górze. Na złomie\"."),
            opts: [{ text: t("Bring her up into the light.", "Wynieś ją na światło."), fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq3_wyrm_scale", name: t("Wyrmling's Gold Scale", "Złota łuska smoczka"), cat: "keepsake", value: 800, weight: 0.1,
      desc: t("The Coin-Wyrm shed it for you. Loot glints a little brighter.", "Monetowy Smoczek zrzucił ją dla ciebie. Łupy błyszczą trochę jaśniej."),
      pfx: [["gold", 0.08, {}]] }],
    reward: { gold: 100, items: ["tk_sq3_wyrm_scale"], xp: ["Alchemy", 30] },
    ways: { adopt: { flag: "nc_pet_wyrm", items: ["tk_sq3_wyrm_scale"] }, fight: { gold: 150 } },
  });

  // ---------------------------------------------------------------- #52 The Whiteout Inn
  A("npc-sq3-innkeep", "A cosy inn glowing in a blizzard where no inn stands, its innkeeper an elegant woman whose breath doesn't steam");
  NCSIDE.add("sq:pale:whiteout_inn", {
    batch: B, region: "pale", level: 14, place: "Dawnstar", art: "npc-sq3-innkeep",
    giver: t("Thoring, a lost courier", "Thoring, zabłąkany kurier"),
    name: t("The Whiteout Inn", "Karczma w zamieci"),
    surprise: "the inn only appears in blizzards because its innkeeper is the Last Frost's runaway servant, hiding between moments: inside, time doesn't pass",
    stages: [
      { title: t("An Inn in the Storm", "Karczma w burzy"), text: t("A courier swears he spent a night in an inn that doesn't exist.", "Kurier przysięga, że spędził noc w karczmie, która nie istnieje."),
        talk: "start", nodes: {
          a: { say: t("Warm beds, hot mead, a lovely innkeeper. I stayed one night. I came out and a whole week had passed. Or none had. My letters were still warm.", "Ciepłe łóżka, gorący miód pitny, urocza karczmarka. Zostałem jedną noc. Wyszedłem, a minął cały tydzień. Albo nie minęło nic. Listy były jeszcze ciepłe."),
            opts: [{ text: t("Where was it?", "Gdzie to było?"), adv: true }] },
        } },
      { title: t("Wait for a Whiteout", "Czekaj na zamieć"), text: t("Go to Blizzard Rest and wait for the storm.", "Idź do Zamieciowego Spoczynku i czekaj na burzę."), go: "Blizzard Rest" },
      { title: t("The Innkeeper", "Karczmarka"), text: t("Step into the inn.", "Wejdź do karczmy."),
        talk: "inn", at: "Blizzard Rest", who: { name: t("Mistress Hrim", "Pani Hrim") }, nodes: {
          a: { say: t("The innkeeper's breath doesn't steam. \"Sit. Nothing gets old in here. Not the bread, not the guests. Not me. She can't find me here.\"", "Oddech karczmarki nie paruje. \"Siadaj. Nic się tu nie starzeje. Ani chleb, ani goście. Ani ja. Ona mnie tu nie znajdzie\"."),
            opts: [
              { text: t("Who's \"she\"?", "Kim jest \"ona\"?"), go: "b" },
              { text: t("[Illusion] See the inn as it really is.", "[Iluzja] Zobacz karczmę taką, jaka jest naprawdę."), check: { skill: "Illusion", dc: 45 }, ok: "real", fail: "b" },
            ] },
          real: { say: t("A snow cave, a frozen fire, one bed. And a woman in servant's grey, shaking. She's been hiding here for a hundred years.", "Śnieżna jama, zamarznięty ogień, jedno łóżko. I kobieta w szarym stroju służącej, cała drżąca. Ukrywa się tu od stu lat."),
            opts: [{ text: t("You're safe. Tell me.", "Jesteś bezpieczna. Mów."), go: "b" }] },
          b: { say: t("\"The Last Frost. I poured her tea for a thousand years. One day I let it go cold on purpose. And ran.\"", "\"Ostatni Mróz. Nalewałam jej herbatę przez tysiąc lat. Pewnego dnia celowo pozwoliłam jej ostygnąć. I uciekłam\"."),
            opts: [
              { text: t("Keep your inn. I'll keep your secret.", "Zachowaj karczmę. Ja zachowam twój sekret."), fin: "talk" },
              { text: t("[Speech] Come out. The Wardens can hide you better.", "[Retoryka] Wyjdź. Strażnicy ukryją cię lepiej."), check: { skill: "Speech", dc: 50 }, okFin: "wardens", failFin: "talk" },
            ] },
        } },
    ],
    items: { nc_sq3_whiteout_key: { name: t("Key to a Room That Doesn't Age", "Klucz do pokoju, który się nie starzeje"), slot: "misc", value: 900, weight: 0.1,
      desc: t("Hrim's gift. Any bed you sleep in rests you twice as long.", "Dar od Hrim. Każde łóżko, w którym śpisz, daje ci odpoczynek na dwa razy dłużej.") } },
    reward: { gold: 120, items: ["nc_sq3_whiteout_key"], xp: ["Illusion", 30] },
    ways: { wardens: { flag: "nc_hrim_wardens" } },
  });
  ADOPT("nc_sq3_whiteout_key", { p: [["inn", 1, {}]] });

  // ---------------------------------------------------------------- #56 Enthir's Bad Investment
  A("npc-sq3-enthir", "Enthir, a sly Bosmer mage, burnt fingertips, staring at a pile of gold coins that glow like embers");
  NCSIDE.add("sq:winterhold:enthir_investment", {
    batch: B, region: "winterhold", level: 13, place: "Winterhold", art: "npc-sq3-enthir",
    giver: t("Enthir, a College 'merchant'", "Enthir, \"kupiec\" z Kolegium"),
    name: t("Enthir's Bad Investment", "Zła inwestycja Enthira"),
    surprise: "Enthir invested in a gold scheme that pays 300% because the gold is Kaelhurn's: it grows in your purse and makes you want more until you'd sell anything",
    stages: [
      { title: t("Too Good a Deal", "Zbyt dobry interes"), text: t("Enthir has made a fortune and can't stop shaking.", "Enthir zbił fortunę i nie może przestać drżeć."),
        talk: "start", nodes: {
          a: { say: t("Three hundred percent! In a week! The trouble is I can't stop buying. I sold my spellbooks yesterday. I'd sell you, if you held still.", "Trzysta procent! W tydzień! Kłopot w tym, że nie mogę przestać kupować. Wczoraj sprzedałem księgi zaklęć. Sprzedałbym ciebie, gdybyś stał spokojnie."),
            opts: [
              { text: t("[Enchanting] Let me look at that gold.", "[Zaklinanie] Pokaż mi to złoto."), check: { skill: "Enchanting", dc: 40 }, ok: "know", fail: "b" },
              { text: t("Who sold you the shares?", "Kto ci sprzedał udziały?"), go: "b" },
            ] },
          know: { say: t("The coins are warm, and the warmth crawls up your arm, whispering \"more\". This isn't gold. It's a hook.", "Monety są ciepłe, a ciepło pełznie ci po ręce, szepcząc \"więcej\". To nie złoto. To haczyk."),
            opts: [{ text: t("Where's the seller?", "Gdzie jest sprzedawca?"), go: "b" }] },
          b: { say: t("\"A charming Breton with burnt gloves. Hob's Fall Cave. He has a vault.\"", "\"Uroczy Breton w przypalonych rękawiczkach. Jaskinia Upadku Hoba. Ma tam skarbiec\"."),
            opts: [{ text: t("Stay away from your purse.", "Trzymaj się z dala od sakiewki."), adv: true }] },
        } },
      { title: t("The Vault", "Skarbiec"), text: t("Shut down the gold scheme in Hob's Fall Cave.", "Zlikwiduj złoty interes w Jaskini Upadku Hoba."), clear: "Hob's Fall Cave" },
      { title: t("Cold Coins", "Zimne monety"), text: t("Return to Enthir.", "Wróć do Enthira."),
        talk: "end", at: "Winterhold", nodes: {
          a: { say: t("With the vault broken, Enthir's coins go cold. He looks sick, then relieved. \"I owe you. At COST. Never say I said that.\"", "Gdy skarbiec padł, monety Enthira stygną. Wygląda na chorego, a potem na ulżonego. \"Mam u ciebie dług. Po KOSZTACH. Nigdy nie mów, że to powiedziałem\"."),
            opts: [{ text: t("At cost. I'll remember.", "Po kosztach. Zapamiętam."), fin: "fight" }] },
        } },
    ],
    reward: { gold: 200, items: ["tk_sq3_cold_coin"], xp: ["Enchanting", 30] },
    ways: { fight: { flag: "nc_enthir_discount" } },
    trinkets: [{ id: "tk_sq3_cold_coin", name: t("A Coin Gone Cold", "Wystygła moneta"), cat: "trophy", value: 600, weight: 0.05,
      desc: t("Once it whispered \"more\". Now it just reminds you. Greedy merchants find you a hard sell.", "Kiedyś szeptała \"więcej\". Teraz tylko przypomina. Chciwi kupcy mają z tobą ciężko."),
      pfx: [["price", 0.06, {}]] }],
  });

  // ---------------------------------------------------------------- #57 The Frozen Lecture
  A("npc-sq3-lecture", "A College lecture hall frozen mid-sentence: a lecturer with one finger raised, students' quills stuck in the air, frost on everything");
  NCSIDE.add("sq:winterhold:frozen_lecture", {
    batch: B, region: "winterhold", level: 15, place: "Winterhold", art: "npc-sq3-lecture",
    giver: t("Urag gro-Shub, the librarian", "Urag gro-Shub, bibliotekarz"),
    name: t("The Frozen Lecture", "Zamarznięty wykład"),
    surprise: "a lecture hall has been stopped mid-sentence for thirty years by the Last Frost; the only way out is to finish the lecturer's sentence correctly, and the sentence is about you",
    stages: [
      { title: t("Room Nine", "Sala dziewiąta"), text: t("Urag wants a sealed lecture hall opened.", "Urag chce, by otworzyć zapieczętowaną salę wykładową."),
        talk: "start", nodes: {
          a: { say: t("Room Nine was locked thirty years ago with a class inside. Nobody missed them. That alone should worry you. Go in.", "Salę dziewiątą zamknięto trzydzieści lat temu z całą grupą w środku. Nikt za nimi nie tęsknił. Już to powinno cię zaniepokoić. Wejdź."),
            opts: [{ text: t("Open it.", "Otwórz."), adv: true }] },
        } },
      { title: t("Mid-Sentence", "W pół zdania"), text: t("Finish the lecture.", "Dokończ wykład."),
        talk: "room", who: { name: t("Master Aldis", "Mistrz Aldis") }, nodes: {
          a: { say: t("Frost on every desk. The lecturer is frozen with one finger raised, his last chalk words on the board: \"And the fire that holds a home is called...\"", "Szron na każdej ławce. Wykładowca zamarł z uniesionym palcem, ostatnie słowa kredą na tablicy: \"A ogień, który trzyma dom, nazywa się...\""),
            opts: [
              { text: t("[Destruction] \"...flame.\"", "[Zniszczenie] \"...płomień\"."), check: { skill: "Destruction", dc: 40 }, ok: "wrong", fail: "wrong" },
              { text: t("[Restoration] \"...warmth.\"", "[Przywracanie] \"...ciepło\"."), check: { skill: "Restoration", dc: 40 }, ok: "close", fail: "wrong" },
              { text: t("\"...home.\"", "\"...dom\"."), go: "close" },
            ] },
          wrong: { say: t("The frost thickens on your sleeve. Not that. Something older.", "Szron na twoim rękawie gęstnieje. Nie to. Coś starszego."),
            opts: [{ text: t("Try again: \"...home.\"", "Jeszcze raz: \"...dom\"."), go: "close" }] },
          close: { say: t("The chalk moves by itself and writes one more word, and you can't read it, though it's in your own handwriting. The room thaws.", "Kreda sama się porusza i dopisuje jeszcze jedno słowo, którego nie umiesz przeczytać, choć napisane jest twoim charakterem pisma. Sala taje."),
            opts: [{ text: t("Let the class go home.", "Puść grupę do domu."), fin: "talk" }, { text: t("[Enchanting] Copy the word before it fades.", "[Zaklinanie] Przepisz słowo, zanim zblednie."), check: { skill: "Enchanting", dc: 45 }, okFin: "copy", failFin: "talk" }] },
        } },
    ],
    items: { nc_sq3_chalk: { name: t("Chalk From Room Nine", "Kreda z sali dziewiątej"), slot: "misc", value: 500, weight: 0.1,
      desc: t("It once wrote a word in your hand you couldn't read. Holding it, you learn a little faster.", "Kiedyś napisała twoim pismem słowo, którego nie umiałeś przeczytać. Kiedy ją trzymasz, uczysz się trochę szybciej.") } },
    reward: { gold: 120, items: ["nc_sq3_chalk"], xp: ["Restoration", 40] },
    ways: { copy: { flag: "nc_room9_word" } },
  });
  ADOPT("nc_sq3_chalk", { p: [["spell", 0.04, {}]] });

  // ---------------------------------------------------------------- #59 Ice Wraith Valentine
  A("npc-sq3-wraith", "An ice wraith curled like a heart around a College tower window, a mortified young apprentice inside");
  NCSIDE.add("sq:winterhold:ice_wraith_valentine", {
    batch: B, region: "winterhold", level: 10, place: "Winterhold", art: "npc-sq3-wraith",
    giver: t("Onmund, an embarrassed apprentice", "Onmund, zawstydzony uczeń"),
    name: t("Ice Wraith Valentine", "Walentynka lodowego upiora"),
    surprise: "an ice wraith has fallen in love with a student and leaves frozen gifts at his window; it isn't hunting him, it's courting him, very badly",
    stages: [
      { title: t("Gifts at the Window", "Podarki w oknie"), text: t("An ice wraith haunts Onmund's window with frozen gifts.", "Lodowy upiór nawiedza okno Onmunda, zostawiając zamrożone podarki."),
        talk: "start", nodes: {
          a: { say: t("A frozen rose. A frozen rabbit. Yesterday, a frozen bard. He's FINE, they thawed him. I think it LIKES me. Make it stop. Gently.", "Zamrożona róża. Zamrożony królik. Wczoraj zamrożony bard. Nic mu NIE JEST, odmrozili go. Chyba się we mnie ZAKOCHAŁ. Spraw, żeby przestał. Delikatnie."),
            opts: [{ text: t("I'll meet your admirer.", "Spotkam się z twoim wielbicielem."), adv: true }] },
        } },
      { title: t("The Admirer", "Wielbiciel"), text: t("Find the ice wraith on Wayward Pass.", "Znajdź lodowego upiora na Krętej Przełęczy."), go: "Wayward Pass" },
      { title: t("A Talk About Love", "Rozmowa o miłości"), text: t("Talk to the ice wraith.", "Porozmawiaj z lodowym upiorem."),
        talk: "wraith", at: "Wayward Pass", who: { name: t("The ice wraith", "Lodowy upiór") }, nodes: {
          a: { say: t("It coils into a heart shape and chimes. Somehow you understand: it wants to know why he doesn't love it back.", "Zwija się w kształt serca i dzwoni. Jakoś rozumiesz: chce wiedzieć, czemu on go nie kocha."),
            opts: [
              { text: t("[Speech] He's warm-blooded. Your gifts freeze him.", "[Retoryka] On jest ciepłokrwisty. Twoje dary go mrożą."), check: { skill: "Speech", dc: 35 }, ok: "under", fail: "sad" },
              { text: t("[Destruction] Scare it off with fire.", "[Zniszczenie] Odstrasz go ogniem."), check: { skill: "Destruction", dc: 30 }, okFin: "fight", fail: "sad" },
              { text: t("Introduce it to the other ice wraiths up the pass.", "Przedstaw go innym lodowym upiorom wyżej na przełęczy."), go: "under" },
            ] },
          sad: { say: t("It sags into a puddle of frost and chimes very sadly.", "Opada w kałużę szronu i dzwoni bardzo smutno."),
            opts: [{ text: t("Hey. There are others like you, up the pass.", "Hej. Wyżej na przełęczy są inni tacy jak ty."), go: "under" }] },
          under: { say: t("It chimes once, thoughtful. Then it drops a last gift at your feet, a frozen cloak, \"for the warm one\", and drifts up the pass to sing with its kind.", "Dzwoni raz, zamyślony. Potem rzuca ci pod nogi ostatni prezent, zamrożony płaszcz \"dla ciepłego\", i odpływa wyżej, śpiewać ze swoimi."),
            opts: [{ text: t("I'll pass it on. Or keep it.", "Przekażę. Albo zatrzymam."), fin: "talk" }] },
        } },
    ],
    items: { nc_sq3_valentine_cloak: { name: t("The Valentine Cloak", "Płaszcz walentynkowy"), slot: "cloak", type: "cloth", armor: 6, weight: 1, value: 800,
      desc: t("An ice wraith's last love letter. Onmund refused it. Cold barely touches whoever wears it.", "Ostatni list miłosny lodowego upiora. Onmund go nie przyjął. Kogokolwiek go nosi, zimno ledwie dotyka.") } },
    reward: { gold: 60, items: ["nc_sq3_valentine_cloak"], xp: ["Speech", 30] },
    ways: { fight: { xp: ["Destruction", 30] } },
  });
  ADOPT("nc_sq3_valentine_cloak", { p: [["in", -0.08, { foeEl: "frost" }]] });
})();
