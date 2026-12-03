/* nc_act4.js: ACT IV of the new campaign, "The Remembering" (CAMPAIGN2.md §6.4). [OURS] Hidden behind CAMPAIGN2.
   One main path, 16 stages, mostly open-world: the north has to remember Hjarta faster than Nhal can eat her.
   Odalys maps the white patches; five things remembered wake "Speak the Name" (✦ a restored mural shows a hooded priest
   beside Hjarta, holding a ledger, wearing the Vigil's ring); a shepherd in Ivarstead talks about "summer behind the
   mountain" and the Hidden Pass opens (wow: Vaalheim, a green valley inside winter; ✦ they have kept a chair empty at
   every winter feast for 1,200 years, carved in the letter's handwriting); Sigrún Emberwife teaches the old rites
   (relight three hearths); the Collector takes Rorikstead in one night and its bailiffs stay to count (✦ the receipt
   names YOU as guarantor); the Long Truce at the foot of High Hrothgar, every faction you joined sends someone;
   Kaelhurn tries to buy the north: gold rains on Dawnstar (✦ the jarl melted his own crown, the coins have his face);
   the Gilded Kiln and Kaelhurn's Assayer (boss; ✦ he offers to buy the Ember "at the price the Vigil paid"); twelve
   things remembered wake "Kindle"; the Ash Vigil summons you to a trial at Fort Kastav (✦ if you spared Captain Eirik in
   Act III, he votes to free you); you break out with Torvar (his saga peaks); and the act end: the High Vigilant,
   Valdemar the Unaging, is the priest who made the bargain twelve hundred years ago. Morrowane's price, "a thing to be
   named later", is named now: the Ember. The Tallymen come to collect.
   Starts when Act III ends (nc_act3's last stage starts "nc_act4"). Region act → 5 at the end (Act V, the Sea of Ice).
   Built on nc_story.js (NCQ), dialogue2.js, scenes.js, nc_bossphases.js, nc_regions.js (Vaalheim), nc_remember.js (the
   Remembering score gates stages 1, 5 and 11) and nc_ember.js (Speak the Name at 5, Kindle at 12: its defaults).
   Flags other content reads: nc4_open, nc4_five, nc4_priest_seen, nc4_shepherd, vaalheim opened (S.nc2.reg.open.vaalheim),
   nc4_sigrun, nc4_rites, nc4_guarantor, nc4_held_won / nc4_rorik_back (Orotheim, the changing vault: story round 2), nc4_truce (the story's truce; the Moot's own quest keeps nc_long_truce),
   nc4_gold, nc4_assayer_won, nc4_kindle, nc4_trial, nc4_eirik_vote, nc4_torvar_stood, nc4_valdemar, nc_act4_done. */
(() => {
  const t = NCQ.t;
  const F = NCQ.foe;
  const TORVAR = t("Torvar Ashring", "Torvar Popielny Pierścień"), ODALYS = t("Odalys Varn", "Odalys Varn"), SIGRUN = t("Sigrún Emberwife", "Sigrún Żona Żaru");
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title, comp) => ({ name, title, comp });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";
  const joined = (id) => (S) => { try { return typeof NCFAC !== "undefined" && NCFAC.joined && NCFAC.joined(S, id); } catch (e) { return false; } };

  // ---------------------------------------------------------------- Kaelhurn's Assayer: a boss who prices you
  if (typeof NCBOSS !== "undefined" && NCBOSS.def) {
    try {
      NCBOSS.def("ncb_assayer", { ep: ["Assayer of the Gilded Kiln"], th: [0.66, 0.33], tele: [["slam"], ["kiln", "collect"], ["kiln", "sweep"]],
        ph: [null,
          { fx: ["adds"], say: "{0} rings a little bell. Coin-Wyrms crawl out of the gold", add: "Coin-Wyrms", adds: 2, party: ["enrageTimer"] },
          { fx: ["arena", "mirror"], say: "{0} melts down the gold around you and pours it into your shape", hz: "Molten gold underfoot", el: "fire", arena: "kiln", party: ["veil"] }] });
    } catch (e) { /* the fight still works as a plain elite */ }
  }

  // ---------------------------------------------------------------- foes
  const FOES = {
    bailiffs: F(t("The Collector's Bailiffs", "Komornicy Poborcy"), 250, 19, ["demon", "humanoid"], { hollow: "oathbound",
      text: t("Three knights in debt-silver sit at Rorikstead's empty tables, counting chairs. They stand when you come in, the way creditors stand.", "Trzech rycerzy w srebrze długu siedzi przy pustych stołach w Rorikstead i liczy krzesła. Wstają, gdy wchodzisz, tak jak wstają wierzyciele.") }),
    assayer: F(t("Kaelhurn's Assayer", "Probierz Kaelhurna"), 300, 21, ["demon", "humanoid", "elite"], { hollow: "cinder_brute", boss: true, bossProf: "ncb_assayer", epithet: "Assayer of the Gilded Kiln",
      text: t("A thin man made of cooling gold, scales in one hand, a jeweller's loupe in his eye. He looks at you the way a buyer looks at a horse.", "Chudy mężczyzna ze stygnącego złota, z wagą w jednej ręce i lupą jubilera w oku. Patrzy na ciebie tak, jak kupiec patrzy na konia.") }),
    inquisitors: F(t("Vigil Inquisitors", "Inkwizytorzy Czuwania"), 200, 16.5, ["humanoid", "mage"], {
      text: t("Grey hoods with lamps. They don't want to kill you. They want you to forget. They have the tools for it.", "Szare kaptury z lampami. Nie chcą cię zabić. Chcą, żebyś {g:zapomniał|zapomniała}. Mają do tego narzędzia.") }),
    escrow: F(t("The Escrow-Keeper", "Strażnik Zastawu"), 240, 17, ["demon", "humanoid", "elite"], { hollow: "tallyman", boss: true, epithet: "Keeper of What Is Held",
      text: t("A clerk as tall as the vault, made of drawer-fronts. Each drawer is labelled with a name from Rorikstead. \"Collateral is not released,\" it says, \"until the account is closed.\"", "Urzędnik wysoki jak skarbiec, zbudowany z frontów szuflad. Na każdej szufladzie imię kogoś z Rorikstead. „Zastawu się nie wydaje” — mówi — „dopóki rachunek nie jest zamknięty.”") }),
    tallymen: F(t("Morrowane's Tallymen", "Rachmistrze Morrowane"), 200, 15, ["demon", "humanoid", "elite"], { hollow: "tallyman",
      text: t("They come through the wall of the fort as if it were a page being turned. Each one holds a pen. Each pen is pointed at you.", "Przechodzą przez mur fortu, jakby był przewracaną kartką. Każdy trzyma pióro. Każde pióro wskazuje na ciebie.") }),
  };

  // ---------------------------------------------------------------- rewards
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_vaal_ember_brand: { name: "Sigrún's Ember-Brand", slot: "weapon", hands: 1, skill: "One-Handed", damage: 17, weight: 9, value: 2400, unique: true,
      desc: "A short sword forged in Vaalheim from a hearth-iron that has never once gone cold. Sigrún says it was made for 'whoever came back'. The grip fits you.",
      enchant: { effect: "fire", magnitude: 12, max_magnitude: 26, base_cost: 12, capacity: 1600 } },
    nc_assayer_loupe: { name: "The Assayer's Loupe", slot: "misc", weight: 0.2, value: 1800, unique: true, desc: "A jeweller's glass of smoky gold. Through it every coin shows the face of whoever paid for it. Through it, you have no price at all." },
    nc_guarantor_receipt: { name: "A Receipt for Rorikstead", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true, desc: "Debt-silver paper. 'One village, held until payment. Guarantor:' and then your name, in a hand you know. The ink is still wet." },
    nc_rorik_drawer_label: { name: "Drawer Label: Account One", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true, desc: "Brass, from the oldest drawer under Orotheim. 'Account One. Collateral: one name. Held since the first winter.' The drawer was empty, and the name on the label has been scraped off." },
    nc_valdemar_ring: { name: "The First Vigil Ring", slot: "misc", weight: 0.1, value: 0, noTrade: true, quest: true, desc: "Iron, worn thin as wire. Twelve hundred years on one finger. Inside, one word: 'Later.'" },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_heart_of_want", name: "Artifact: Heart of Want", cat: "artifact", owner: "kaelhurn", value: 3400,
      desc: "A coal of gold that beats when you count money. Your fire burns hotter the more you carry. It would like you to carry more.",
      pfx: [["fire", 0.12, {}], ["gold", 0.08, {}]], on: [{ ev: "hit", ch: 0.25, if: { school: "Destruction" }, do: { dmgPct: 0.2 }, say: "the Heart of Want flares" }] });
    TRINKETS.define({ id: "tk_nc_empty_chair", name: "Keepsake: The Empty Chair's Peg", cat: "keepsake", value: 520,
      desc: "A wooden peg from the chair Vaalheim kept for you for twelve hundred winters. Sigrún pulled it out and pressed it into your hand: 'So you'll always have a seat.'",
      pfx: [["ember", 0.06, {}], ["carry", 10, {}]], on: [{ ev: "turn", if: { hpBelow: 30 }, ch: 0.4, do: { healPct: 0.05 }, say: "you think of the valley's fire" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Sigrún's Ember-Brand": "Żarzący miecz Sigrún", "A short sword forged in Vaalheim from a hearth-iron that has never once gone cold. Sigrún says it was made for 'whoever came back'. The grip fits you.": "Krótki miecz wykuty w Vaalheimie z żelaza paleniskowego, które nigdy nie wystygło. Sigrún mówi, że zrobiono go „dla tego, kto wróci”. Rękojeść pasuje do twojej dłoni.",
    "Drawer Label: Account One": "Etykieta szuflady: Rachunek Pierwszy", "Brass, from the oldest drawer under Orotheim. 'Account One. Collateral: one name. Held since the first winter.' The drawer was empty, and the name on the label has been scraped off.": "Mosiądz, z najstarszej szuflady pod Orotheimem. „Rachunek Pierwszy. Zastaw: jedno imię. Przetrzymywane od pierwszej zimy.” Szuflada była pusta, a imię na etykiecie ktoś zeskrobał.",
    "The Assayer's Loupe": "Lupa Probierza", "A jeweller's glass of smoky gold. Through it every coin shows the face of whoever paid for it. Through it, you have no price at all.": "Jubilerskie szkiełko z dymnego złota. Przez nie na każdej monecie widać twarz tego, kto nią zapłacił. Przez nie ty nie masz żadnej ceny.",
    "A Receipt for Rorikstead": "Pokwitowanie za Rorikstead", "Debt-silver paper. 'One village, held until payment. Guarantor:' and then your name, in a hand you know. The ink is still wet.": "Papier ze srebra długu. „Jedna wieś, zatrzymana do spłaty. Poręczyciel:” a potem twoje imię, pismem, które znasz. Atrament jeszcze nie wysechł.",
    "The First Vigil Ring": "Pierwszy pierścień Czuwania", "Iron, worn thin as wire. Twelve hundred years on one finger. Inside, one word: 'Later.'": "Żelazo starte cienko jak drut. Tysiąc dwieście lat na jednym palcu. W środku jedno słowo: „Później”.",
    "Artifact: Heart of Want": "Artefakt: Serce Pożądania", "A coal of gold that beats when you count money. Your fire burns hotter the more you carry. It would like you to carry more.": "Węgielek ze złota, który bije, gdy liczysz pieniądze. Twój ogień pali mocniej, im więcej nosisz. Chętnie zobaczyłby, że nosisz więcej.",
    "the Heart of Want flares": "Serce Pożądania rozbłyska",
    "Keepsake: The Empty Chair's Peg": "Pamiątka: Kołek z pustego krzesła", "A wooden peg from the chair Vaalheim kept for you for twelve hundred winters. Sigrún pulled it out and pressed it into your hand: 'So you'll always have a seat.'": "Drewniany kołek z krzesła, które Vaalheim trzymało dla ciebie przez tysiąc dwieście zim. Sigrún wyjęła go i wcisnęła ci w dłoń: „Żebyś zawsze miał gdzie usiąść”.",
    "you think of the valley's fire": "myślisz o ogniu w dolinie",
    "Coin-Wyrms": "Monetowe Czerwie", "Assayer of the Gilded Kiln": "Probierz Złoconego Pieca", "Molten gold underfoot": "Roztopione złoto pod stopami",
    "{0} rings a little bell. Coin-Wyrms crawl out of the gold": "{0} dzwoni dzwoneczkiem. Ze złota wypełzają Monetowe Czerwie",
    "{0} melts down the gold around you and pours it into your shape": "{0} przetapia złoto wokół ciebie i wlewa je w twój kształt",
  });

  // ---------------------------------------------------------------- scenes (scenes.js shape)
  const SC = (def) => SCENEHOOK.define({ nc2: true, resume: true, ...def });
  SC({ id: "nc4_open", title: t("The Remembering", "Pamiętanie"), mood: "night", shots: [
    { kind: "still", art: "nc4-white-map", paint: "night", pan: "in", what: "Odalys Varn's tower room in Whiterun at night: a huge map of Skyrim pinned to the wall, white paper patches glued over towns, ink-stained hands, too many rings, candles burned down",
      lines: [t("Odalys has pinned a map of the north to her wall and glued white paper over every place that has lost its name. There's a lot of white.", "Odalys przypięła do ściany mapę północy i nakleiła białe kartki na każde miejsce, które straciło nazwę. Jest dużo bieli."),
        t("\"Every day there's more,\" she says. \"And every day, somewhere, someone lights an old fire and one of them peels off. We're racing him. I'd like us to win.\"", "„Codziennie jest ich więcej” — mówi. — „I codziennie gdzieś ktoś rozpala stary ogień i jedna kartka się odkleja. Ścigamy się z nim. Wolałabym, żebyśmy wygrali.”")] },
    { kind: "card", title: t("Act IV: The Remembering", "Akt IV: Pamiętanie"), text: t("A god lives as long as someone says her name.", "Bogini żyje, dopóki ktoś wypowiada jej imię.") },
  ] });
  SC({ id: "nc4_priest", title: t("The Priest by the Fire", "Kapłan przy ogniu"), mood: "dungeon", shots: [
    { kind: "still", art: "nc4-priest-mural", paint: "cave", pan: "left", what: "A freshly restored Nordic mural: Hjarta as a woman of hearth-light by a fire, and beside her a hooded priest holding an open ledger, an iron ring on his finger; the priest's face is the only part never scraped",
      lines: [t("The mural comes clean under your brush: Hjarta by her fire. And next to her, someone nobody bothered to scrape away.", "Malunek oczyszcza się pod pędzlem: Hjarta przy swoim ogniu. A obok niej ktoś, kogo nikt nie zadał sobie trudu zeskrobać."),
        t("A hooded priest with an open ledger, smiling. On his finger, an iron ring. You've seen that ring on Torvar's hand.", "Zakapturzony kapłan z otwartą księgą, uśmiechnięty. Na palcu żelazny pierścień. Widziałeś ten pierścień na dłoni Torvara.")] },
  ] });
  SC({ id: "nc4_valley", title: t("Vaalheim", "Vaalheim"), mood: "dawn", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.6, y: 0.62, z: 1.2 }, { at: 3800, x: 0.64, y: 0.69, z: 3.2 }], land: true,
      fx: [{ type: "reveal", at: [0.64, 0.69], r: [0.0, 0.05], t0: 600, t1: 3600 }, { type: "glow", at: [0.64, 0.69], color: "#ffd68c", r: [0.05, 0.05], t0: 1400, t1: 3800 }, { type: "pin", at: [0.64, 0.69], label: t("Vaalheim", "Vaalheim"), t0: 2600, t1: 3800 }],
      lines: [t("Behind the Throat of the World, where every map has always shown only rock, a gap opens in the white.", "Za Gardłem Świata, tam gdzie każda mapa zawsze pokazywała tylko skałę, w bieli otwiera się szczelina.")] },
    { kind: "still", art: "nc4-vaalheim", paint: "dawn", pan: "out", sfx: "page", what: "WOW reveal: from a snowy mountain pass, a hidden green summer valley in the middle of winter: meadows, a lake, a village where every chimney smokes, golden sheep, snow walls all around",
      lines: [t("You come over the pass out of a blizzard, and it's summer.", "Wychodzisz z zamieci na przełęcz, a tam panuje lato."),
        t("Green fields. A lake you could swim in. Sheep the colour of honey. And every chimney in the village below is smoking, as if nobody here ever heard that fires go out.", "Zielone pola. Jezioro, w którym dałoby się pływać. Owce w kolorze miodu. I z każdego komina we wsi w dole leci dym, jakby nikt tu nigdy nie słyszał, że ogień może zgasnąć.")] },
    { kind: "card", title: t("Vaalheim", "Vaalheim"), text: t("The valley that never forgot", "Dolina, która nigdy nie zapomniała") },
  ] });
  SC({ id: "nc4_rorik", title: t("Rorikstead", "Rorikstead"), mood: "night", shots: [
    { kind: "still", art: "nc4-rorikstead", paint: "night", pan: "in", what: "Rorikstead at dusk, completely empty: doors open, tables set for supper, a cart half unloaded, a child's toy in the road, a ledger left open on the well; giant footprints in the fields",
      lines: [t("Rorikstead is still there. Supper is on the tables. A cart is half unloaded. A wooden horse lies in the road where someone small dropped it.", "Rorikstead wciąż stoi. Kolacja jest na stołach. Wóz jest w połowie rozładowany. Na drodze leży drewniany konik, tam gdzie upuścił go ktoś mały."),
        t("There is nobody at all. Only footprints in the barley, each one big enough to lie down in, going away toward the hills.", "Nie ma nikogo. Tylko ślady w jęczmieniu, każdy tak duży, że można by się w nim położyć, oddalają się w stronę wzgórz.")] },
  ] });
  SC({ id: "nc4_gold", title: t("Gold Rain", "Złoty deszcz"), mood: "fight", shots: [
    { kind: "still", art: "nc4-gold-rain", paint: "fire", pan: "right", what: "Dawnstar harbour under a sky raining gold coins; people fighting each other in the snow for them, coins hissing where they land, the jarl's longhouse with a cold forge and an empty crown stand",
      lines: [t("Over Dawnstar it is raining money. Coins hiss where they hit the snow. People who were neighbours this morning are rolling in the street, biting.", "Nad Gwiazdą Zaranną padają pieniądze. Monety syczą tam, gdzie uderzają w śnieg. Ludzie, którzy rano byli sąsiadami, tarzają się po ulicy i gryzą."),
        t("You catch a coin. It's warm. The face on it is the jarl's, and the jarl is screaming.", "Łapiesz monetę. Jest ciepła. Na niej twarz jarla, a jarl krzyczy.")] },
  ] });
  SC({ id: "nc4_trial", title: t("The Vigil's Trial", "Sąd Czuwania"), mood: "night", shots: [
    { kind: "rig", paint: "night", ground: 0.86, actors: [{ who: "party", x: 0.3 }, { who: "npc", name: t("The Vigil", "Czuwanie"), x: 0.72, flip: true, pose: "down" }],
      lines: [t("A long table in a cold hall. Twelve grey hoods. In front of each, a lamp turned down low.", "Długi stół w zimnej sali. Dwanaście szarych kapturów. Przed każdym lampa przykręcona nisko."),
        t("\"We are not your enemies,\" says the hood in the middle. \"We are the only people in the north who know what you are. That's why we can't let you keep it.\"", "„Nie jesteśmy twoimi wrogami” — mówi kaptur pośrodku. — „Jesteśmy jedynymi ludźmi na północy, którzy wiedzą, czym jesteś. Dlatego nie możemy pozwolić ci tego zatrzymać.”")] },
  ] });
  SC({ id: "nc4_valdemar", title: t("The Unaging", "Niestarzejący"), mood: "night", shots: [
    { kind: "still", art: "nc4-valdemar", paint: "hall", pan: "in", what: "The High Vigilant pulls back his grey hood: a man who looks forty and has eyes twelve hundred years old; he holds up his hand, an iron ring worn thin as wire; behind him on the wall, the same priest from the restored mural",
      lines: [t("The High Vigilant pushes back his hood. He looks forty. His eyes don't.", "Najwyższy Czuwający zsuwa kaptur. Wygląda na czterdzieści lat. Jego oczy nie."),
        t("\"You've seen my face already,\" he says. \"On a wall. Beside her. I was her priest, once. I'm the one who taught the north to forget her. I'm Valdemar.\"", "„Widziałeś już moją twarz” — mówi. — „Na ścianie. Obok niej. Byłem kiedyś jej kapłanem. To ja nauczyłem północ o niej zapominać. Jestem Valdemar.”"),
        t("\"Morrowane gave me the way. The price was 'a thing to be named later'. I've waited twelve hundred years to hear what it was.\" He looks at you. \"It's you.\"", "„Morrowane dał mi sposób. Ceną była »rzecz do nazwania później«. Czekałem tysiąc dwieście lat, żeby usłyszeć, co to takiego.” Patrzy na ciebie. „To ty.”")] },
  ] });
  SC({ id: "nc4_end", title: t("End of Act IV", "Koniec aktu IV"), mood: "night", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.5, y: 0.5, z: 1.0 }, { at: 3600, x: 0.5, y: 0.5, z: 1.3 }], land: true,
      fx: [{ type: "tint", color: "200,206,220", a: [0, 0.2], t0: 0, t1: 3600 }, { type: "pin", at: [0.36, 0.2], label: t("The Far-North", "Daleka Północ"), t0: 1800, t1: 3600 }],
      lines: [t("Across the north, on every road, a Tallyman steps out of nowhere and opens a ledger at the same page.", "Na całej północy, na każdej drodze, z nicości wychodzi Rachmistrz i otwiera księgę na tej samej stronie."),
        t("Somewhere far to the north, under the ice, is the proof that the debt was signed under a lie. You'll have to go and get it.", "Gdzieś daleko na północy, pod lodem, jest dowód, że dług podpisano kłamstwem. Trzeba będzie po niego pójść.")] },
    { kind: "card", title: t("End of Act IV: The Remembering", "Koniec aktu IV: Pamiętanie"), text: t("You are owed. Morrowane has come to collect.", "To ty jesteś długiem. Morrowane przyszedł go ściągnąć.") },
  ] });

  // ---------------------------------------------------------------- talks
  // 0 · Odalys's white map
  R("nc4_odalys", { who: who(ODALYS, t("court wizard of Whiterun", "nadworna czarodziejka Białej Grani"), "nc_odalys"), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: t("Sit. Don't touch anything, it's all on fire or about to be. I've been counting. Every white patch is a place nobody in the north can say the name of anymore. Every fire you light, one comes off.", "Siadaj. Niczego nie dotykaj, wszystko się pali albo zaraz zacznie. Liczyłam. Każda biała plama to miejsce, którego nazwy nikt na północy już nie umie wypowiedzieć. Każdy ogień, który rozpalasz, zdejmuje jedną."), opts: [
      { text: t("So we just... light fires?", "Czyli po prostu... rozpalamy ognie?"), go: "fires" },
      { text: t("[Alteration] Show me how fast he's eating.", "[Przemiana] Pokaż mi, jak szybko on pożera."), check: { skill: "Alteration", dc: 45 }, ok: "fast", fail: "fires" },
      { text: t("[Torvar] Tell her what the Vigil will do.", "[Torvar] Powiedz jej, co zrobi Czuwanie."), if: { comp: "nc_torvar" }, go: "vigil" } ] },
    fast: { say: t("She pins a thread to the map and pulls it. \"Here's yesterday. Here's today. If nobody does anything, Riverwood has no name by midsummer.\" She lets go of the thread. \"So. Somebody does something.\"", "Przypina nitkę do mapy i ją napina. „Tu jest wczoraj. Tu dzisiaj. Jeśli nikt nic nie zrobi, Rzeczna Puszcza do przesilenia straci nazwę.” Puszcza nitkę. „Więc ktoś coś zrobi.”"), opts: [
      { text: t("Where do I start?", "Od czego mam zacząć?"), go: "fires" } ] },
    vigil: { say: t("Torvar shifts on his stool. \"They'll put the fires out behind you. Quietly. They think every time someone says her name, they're ringing a dinner bell.\" Odalys stares at him. \"Are they right?\" \"I hope not,\" he says.", "Torvar wierci się na stołku. „Będą gasić ognie za tobą. Po cichu. Myślą, że za każdym razem, gdy ktoś wymawia jej imię, ktoś dzwoni na obiad.” Odalys się w niego wpatruje. „Mają rację?” „Mam nadzieję, że nie” — mówi."), opts: [
      { text: t("Then we're faster than them.", "To będziemy szybsi od nich."), go: "fires" } ] },
    fires: { say: t("Fires, murals, tales. Any old hearth with firewood. Any scraped mural with patience. Any inn with a story that stops halfway. Five of them and something in you will wake up, I'd bet my rings on it.", "Ognie, malunki, opowieści. Każde stare palenisko z drewnem na opał. Każdy zdrapany malunek z cierpliwością. Każda karczma z opowieścią urwaną w połowie. Pięć takich i coś się w tobie obudzi, założę się o moje pierścienie."), opts: [
      end("Five. Then more.", "Pięć. Potem więcej.", { do: [{ flag: "nc4_open" }] }) ] },
  } });
  // 2 · the shepherd who talks about summer
  R("nc4_shepherd", { who: who(t("Old Bersi", "Stary Bersi"), t("shepherd, Ivarstead", "pasterz, Ivarstead")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("You're the one lighting the old fires? Then you'll want to hear this, and you'll think I'm mad. Every spring my ewes go missing. Every autumn they come back fat. Behind the mountain. Where there's nothing but rock.", "To ty rozpalasz stare ognie? To zechcesz to usłyszeć i uznasz mnie za wariata. Co wiosnę giną mi owce. Co jesień wracają tłuste. Zza góry. Tam, gdzie jest tylko skała."), opts: [
      { text: t("Where exactly?", "Gdzie dokładnie?"), go: "where" },
      { text: t("[Speech] What aren't you telling me?", "[Retoryka] Czego mi nie mówisz?"), check: { skill: "Speech", dc: 40 }, ok: "secret", fail: "where" } ] },
    secret: { say: t("He pulls a tuft of wool out of his pocket. It's the colour of honey and warm, as if it's just come off a sheep in the sun. \"Snow everywhere for a hundred miles. And my ewes come back smelling of clover.\"", "Wyciąga z kieszeni kłębek wełny. Ma kolor miodu i jest ciepły, jakby przed chwilą zdjęto go z owcy na słońcu. „Wszędzie śnieg na sto mil. A moje owce wracają, pachnąc koniczyną.”"), opts: [
      { text: t("Show me the way.", "Pokaż mi drogę."), go: "where" } ] },
    where: { say: t("Follow the goat-path past the seventh cairn, where the wind sounds like singing. Every map says it ends at a cliff. It doesn't. It ends at a door made of fog.", "Idź kozią ścieżką za siódmy kopiec, tam gdzie wiatr brzmi jak śpiew. Każda mapa mówi, że kończy się przy urwisku. Nieprawda. Kończy się przy drzwiach z mgły."), opts: [
      end("Thank you, Bersi.", "Dziękuję, Bersi.", { do: [{ flag: "nc4_shepherd" }] }) ] },
  } });
  // 4 · Sigrún Emberwife
  R("nc4_sigrun", { who: who(SIGRUN, t("elder of Vaalheim", "starszyzna Vaalheimu")), party: true, tags: ["story", "pious"], start: "a", nodes: {
    a: { say: t("An old woman with flour on her hands looks at you for a long time. Then she sits down very suddenly. \"Twelve hundred winters we've laid a place for you,\" she says. \"I'm the first one who gets to see you sit in it.\"", "Stara kobieta z mąką na rękach długo na ciebie patrzy. Potem nagle siada. „Tysiąc dwieście zim nakrywaliśmy dla ciebie miejsce” — mówi. — „Jestem pierwsza, która zobaczy, jak w nim siadasz.”"), opts: [
      { text: t("You were expecting me?", "Spodziewaliście się mnie?"), go: "chair" },
      { text: t("[Restoration] Your hands are cold. Let me.", "[Przywracanie] Masz zimne ręce. Pozwól."), check: { skill: "Restoration", dc: 40 }, ok: "warm", fail: "chair" } ] },
    warm: { say: t("Her hands warm in yours and she laughs, a girl's laugh in an old face. \"Oh, it's true, then. It's true. Hjarta, she's real, she sent you, Ingrid owes me a goat.\"", "Jej dłonie rozgrzewają się w twoich, a ona śmieje się dziewczęcym śmiechem w starej twarzy. „Och, więc to prawda. Prawda. Hjarta jest prawdziwa, przysłała cię, Ingrid wisi mi kozę.”"), opts: [
      { text: t("Tell me about the chair.", "Opowiedz mi o krześle."), go: "chair" } ] },
    chair: { say: t("She takes you to the long hall. At the head of the table, one chair nobody has ever sat in, dusted every day. Carved into its back, in a hand you know from a letter with no sender: 'For whoever comes back.'", "Prowadzi cię do długiej sali. U szczytu stołu jedno krzesło, na którym nikt nigdy nie siedział, odkurzane codziennie. Na oparciu wyryto, pismem, które znasz z listu bez nadawcy: „Dla tego, kto wróci”."), opts: [
      { text: t("Sit down.", "Usiądź."), go: "sit" },
      { text: t("I don't deserve it.", "Nie {g:zasłużyłem|zasłużyłam} na to."), go: "deserve" } ] },
    deserve: { say: t("\"Nobody deserves a chair, child,\" Sigrún says. \"You just sit in it, and then you're home. Sit.\"", "„Nikt nie zasługuje na krzesło, dziecko” — mówi Sigrún. — „Po prostu się w nim siada i wtedy jest się w domu. Siadaj.”"), opts: [
      { text: t("Sit down.", "Usiądź."), go: "sit" } ] },
    sit: { say: t("You sit. Somewhere in the valley, someone starts to sing, then everyone. Sigrún wipes her eyes with a floury hand. \"Now. The old rites. You've been lighting fires like a soldier. I'll teach you to light them like a daughter. Three hearths, the old way. I'll know when they burn.\"", "Siadasz. Gdzieś w dolinie ktoś zaczyna śpiewać, potem wszyscy. Sigrún ociera oczy dłonią w mące. „A teraz stare obrzędy. Rozpalasz ognie jak żołnierz. Nauczę cię je rozpalać jak {g:syn|córka} tej doliny. Trzy paleniska, po staremu. Będę wiedziała, kiedy zapłoną.”"), opts: [
      end("Three hearths, the old way.", "Trzy paleniska, po staremu.", { do: [{ flag: "nc4_sigrun" }] }) ] },
  } });
  // 8 · the Long Truce at the foot of the mountain
  R("nc4_truce", { who: who(t("Jarl's Steward and Accord Speaker", "Zarządca jarla i rzeczniczka Przymierza"), t("the foot of High Hrothgar", "podnóże Wysokiego Hrothgaru")), party: true, tags: ["story", "war"], start: "a", nodes: {
    a: { say: t("Grey iron on one side of the frozen field, green and gold on the other. They've been shouting for an hour. When you walk in, they stop. \"You were in Rorikstead,\" says the League's steward. \"Tell them what you saw.\"", "Szare żelazo po jednej stronie zamarzniętego pola, zieleń i złoto po drugiej. Krzyczą od godziny. Kiedy wchodzisz, milkną. „Byłeś w Rorikstead” — mówi zarządca Ligi. — „Powiedz im, co widziałeś.”"), opts: [
      { text: t("[Rorikstead] I brought its people back out of a ledger. Next time the drawer could have your name on it.", "[Rorikstead] {g:Wyciągnąłem|Wyciągnęłam} jej ludzi z księgi. Następnym razem na szufladzie może być wasze imię."), if: { flag: "nc4_rorik_back" }, go: "heads" },
      { text: t("Supper on the tables. Nobody to eat it.", "Kolacja na stołach. I nikogo, kto by ją zjadł."), go: "seen" },
      { text: t("[Speech] It doesn't care what banner you fly. It counts heads.", "[Retoryka] Jemu wszystko jedno, pod jaką chorągwią stoicie. On liczy głowy."), check: { skill: "Speech", dc: 50 }, ok: "heads", fail: "seen" } ] },
    heads: { say: t("Silence. Then an old Accord woman laughs, once, ugly. \"Then we'd better have fewer heads to count,\" she says, and walks across the field, and holds out her hand to the steward. He takes it.", "Cisza. Potem stara kobieta z Przymierza śmieje się raz, brzydko. „To lepiej, żeby miał mniej głów do liczenia” — mówi, przechodzi przez pole i wyciąga rękę do zarządcy. On ją ujmuje."), opts: [
      { text: t("Look who else came.", "Zobacz, kto jeszcze przyszedł."), go: "who" } ] },
    seen: { say: t("They listen. Nobody shouts. A League captain takes off his helmet. \"My sister lives in Rorikstead,\" he says. \"Lived. Lives? I can't remember her face. I've been trying all morning.\"", "Słuchają. Nikt nie krzyczy. Kapitan Ligi zdejmuje hełm. „Moja siostra mieszka w Rorikstead” — mówi. — „Mieszkała. Mieszka? Nie pamiętam jej twarzy. Próbuję od rana.”"), opts: [
      { text: t("Look who else came.", "Zobacz, kto jeszcze przyszedł."), go: "who" } ] },
    who: { say: t("Others have come up the road behind you, without being asked: people who owe you, people you stood with.", "Za tobą drogą przyszli inni, nieproszeni: ludzie, którzy są ci winni, ludzie, z którymi stałeś ramię w ramię."), opts: [
      { text: t("[Gate Wardens] Brenna's people are here.", "[Strażnicy Wyrw] Są tu ludzie Brenny."), if: joined("wardens"), go: "wardens" },
      { text: t("[Companions] The Circle sent a shield-sister.", "[Towarzysze] Krąg przysłał siostrę tarczy."), if: joined("companions"), go: "comp" },
      { text: t("[College] Winterhold sent its worst-tempered mage.", "[Akademia] Zimowa Twierdza przysłała swojego najbardziej wybuchowego maga."), if: joined("college"), go: "college" },
      { text: t("[Lodge] The Monster Hunters' Lodge sent three people and a dog.", "[Loża] Loża Łowców Potworów przysłała trzy osoby i psa."), if: joined("lodge"), go: "lodge" },
      { text: t("Then let's write it down.", "To spiszmy to."), go: "sign" } ] },
    wardens: { say: t("The Wardens plant their lanterns along the line between the banners, one every ten paces. \"Nobody crosses this to hurt anyone,\" their sergeant says. \"Everyone crosses it to help.\"", "Strażnicy stawiają latarnie wzdłuż linii między chorągwiami, jedną co dziesięć kroków. „Nikt jej nie przekracza, żeby komuś zrobić krzywdę” — mówi ich sierżant. — „Każdy ją przekracza, żeby pomóc.”"), opts: [ { text: t("Then let's write it down.", "To spiszmy to."), go: "sign" } ] },
    comp: { say: t("A shield-sister from Jorrvaskr stands between the banners and plants her shield in the snow. \"Anyone who wants to fight can fight me first. Nobody? Good. Sign.\"", "Siostra tarczy z Jorrvaskru staje między chorągwiami i wbija tarczę w śnieg. „Kto chce walczyć, najpierw walczy ze mną. Nikt? Dobrze. Podpisujcie.”"), opts: [ { text: t("Then let's write it down.", "To spiszmy to."), go: "sign" } ] },
    college: { say: t("A mage from Winterhold sets fire to the League's war-map, very precisely, without burning the table. \"There. Now nobody has a plan but us.\"", "Mag z Zimowej Twierdzy podpala mapę wojenną Ligi, bardzo precyzyjnie, nie przypalając stołu. „Proszę. Teraz nikt nie ma planu poza nami.”"), opts: [ { text: t("Then let's write it down.", "To spiszmy to."), go: "sign" } ] },
    lodge: { say: t("The Lodge's dog walks along both lines and sniffs every boot, and comes back wagging. \"No Smilers,\" says the hunter. \"Dog says sign.\"", "Pies Loży przechodzi wzdłuż obu szeregów, obwąchuje każdy but i wraca, merdając ogonem. „Żadnych Uśmiechaczy” — mówi łowca. — „Pies mówi: podpisujcie.”"), opts: [ { text: t("Then let's write it down.", "To spiszmy to."), go: "sign" } ] },
    sign: { say: t("They sign on a drumhead, grey ink and green ink side by side. The Long Truce. It isn't peace. It's two tired people agreeing to be afraid of the same thing.", "Podpisują na bębnie, szary atrament obok zielonego. Długi Rozejm. To nie pokój. To dwoje zmęczonych ludzi, którzy zgadzają się bać tego samego."), opts: [
      end("It's a start.", "To jest jakiś początek.", { do: [{ flag: "nc4_truce" }] }),
      { text: t("[Brenna] Brenna, Torvar: shake hands.", "[Brenna] Brenna, Torvar: podajcie sobie ręce."), if: { comp: "nc_brenna" }, go: "shake" } ] },
    shake: { say: t("Brenna looks at Torvar's ringless hand for a long moment. \"You watched me close gates for a year and never helped.\" \"I was told not to.\" \"Stupid order.\" \"Very stupid.\" They shake.", "Brenna długo patrzy na dłoń Torvara bez pierścienia. „{m:Patrzyłeś}, jak przez rok zamykam wyrwy, i nigdy nie {m:pomogłeś}.” „Kazano mi nie pomagać.” „Głupi rozkaz.” „Bardzo głupi.” Podają sobie ręce."), opts: [
      end("It's a start.", "To jest jakiś początek.", { do: [{ flag: "nc4_truce" }, { flag: "nc4_brenna_torvar" }] }) ] },
  } });
  // 9 · gold in the snow
  R("nc4_gold", { who: who(t("Jarl Hroald's Housecarl", "Huskarl jarla Hroalda"), t("Dawnstar", "Gwiazda Zaranna")), party: true, tags: ["story", "crime"], start: "a", nodes: {
    a: { say: t("Don't pick it up! Don't... ah. You did. Put it down. Put it DOWN. It makes you want more. The jarl wanted more. That's how this started.", "Nie podnoś tego! Nie... ach. Podniosłeś. Odłóż. ODŁÓŻ. Od tego chce się więcej. Jarl chciał więcej. Od tego się zaczęło."), opts: [
      { text: t("Where's the jarl?", "Gdzie jest jarl?"), go: "jarl" },
      { text: t("[Smithing] This gold's been melted down. From what?", "[Kowalstwo] To złoto przetopiono. Z czego?"), check: { skill: "Smithing", dc: 45 }, ok: "crown", fail: "jarl" } ] },
    crown: { say: t("The housecarl goes grey. \"His crown. He melted his own crown in the forge one night because a man with a little scale told him it would come back to him tenfold. It did. It's still coming back. Look up.\"", "Huskarl szarzeje. „Jego korona. Pewnej nocy przetopił w kuźni własną koronę, bo człowiek z małą wagą powiedział mu, że wróci do niego dziesięciokrotnie. Wróciła. Wciąż wraca. Spójrz w górę.”"), opts: [
      { text: t("A man with a little scale.", "Człowiek z małą wagą."), go: "man" } ] },
    jarl: { say: t("In his longhouse, counting. He hasn't slept in nine days. The man with the scale told him where the furnace is: the old fort on the cliffs, Fort Dunstad. Gold runs out of it like a river.", "W swojej długiej sali, liczy. Nie spał od dziewięciu dni. Człowiek z wagą powiedział mu, gdzie jest piec: stary fort na klifach, Fort Dunstad. Złoto wypływa z niego jak rzeka."), opts: [
      { text: t("A man with a scale.", "Człowiek z wagą."), go: "man" } ] },
    man: { say: t("\"Calls himself an assayer. He weighs things. He weighed my jarl and said he was light. Then he weighed me.\" The housecarl shows you his palm: a coin has burned into it, face up. \"I'm worth eleven septims, apparently.\"", "„Nazywa siebie probierzem. Waży różne rzeczy. Zważył mojego jarla i powiedział, że jest lekki. Potem zważył mnie.” Huskarl pokazuje ci dłoń: wtopiła się w nią moneta, awersem do góry. „Podobno jestem wart jedenaście septimów.”"), opts: [
      end("Let's see what he weighs.", "Zobaczmy, ile on waży.", { do: [{ flag: "nc4_gold" }] }) ] },
  } });
  // 12 · the Vigil's trial
  R("nc4_trial", { who: who(t("The Ash Vigil", "Popielne Czuwanie"), t("Fort Kastav", "Fort Kastav")), party: true, tags: ["story", "law"], start: "a", nodes: {
    a: { say: t("\"You are charged with remembering,\" says the hood in the middle. \"Every fire you light is a bell rung for the Quiet. You will be made to forget her. It will not hurt. Much.\"", "„Jesteś {g:oskarżony|oskarżona} o pamiętanie” — mówi kaptur pośrodku. — „Każdy ogień, który rozpalasz, to dzwon, w który bijesz dla Ciszy. Sprawimy, że o niej zapomnisz. Nie będzie bolało. Bardzo.”"), opts: [
      { text: t("You burned a god's name out of every book. And it didn't stop him.", "Wypaliliście imię bogini z każdej księgi. I to go nie powstrzymało."), go: "argue" },
      { text: t("[Speech] Who among you has actually seen the Quiet?", "[Retoryka] Kto z was naprawdę widział Ciszę?"), check: { skill: "Speech", dc: 50 }, ok: "seen", fail: "argue" } ] },
    seen: { say: t("Silence. Eleven hoods turn to the one in the middle. He doesn't answer. \"We have seen what he leaves behind,\" says someone at the end of the table, an old voice. \"I have also seen what she leaves. I would like to vote.\"", "Cisza. Jedenaście kapturów odwraca się do tego pośrodku. Nie odpowiada. „Widzieliśmy, co po nim zostaje” — mówi ktoś na końcu stołu, starym głosem. — „Widziałem też, co zostaje po niej. Chciałbym zagłosować.”"), opts: [
      { text: t("Let them vote.", "Niech głosują."), go: "vote" } ] },
    argue: { say: t("\"It slowed him,\" says the middle hood. \"For twelve hundred years. Slowness is the best mercy this world has.\"", "„Spowolniło go” — mówi kaptur pośrodku. — „Przez tysiąc dwieście lat. Powolność to największe miłosierdzie, jakie ma ten świat.”"), opts: [
      { text: t("Then vote on it.", "To zagłosujcie."), go: "vote" } ] },
    vote: { say: t("Lamps turned up for mercy, down for forgetting. One by one they go down. Then, at the end of the table, an old man turns his lamp up as far as it goes.", "Lampy podkręcone na łaskę, przykręcone na zapomnienie. Jedna po drugiej gasną. Potem na końcu stołu stary człowiek podkręca swoją lampę tak wysoko, jak się da."), opts: [
      { text: t("Captain Eirik?", "Kapitan Eirik?"), if: { flag: "nc3_father_spared" }, go: "eirik" },
      { text: t("Who's that?", "Kto to?"), if: { notFlag: "nc3_father_spared" }, go: "stranger" } ] },
    eirik: { say: t("Torvar's father, alive because you let him live under the Under-Moon. \"Eleven to one,\" he says. \"I've been in the minority before. My son taught me.\" It isn't enough. But Torvar, in chains at the door, is grinning.", "Ojciec Torvara, żywy, bo pozwoliłeś mu żyć pod Podksiężycem. „Jedenaście do jednego” — mówi. — „Byłem już w mniejszości. Syn mnie nauczył.” To nie wystarczy. Ale Torvar, skuty przy drzwiach, szczerzy zęby."), opts: [
      end("Torvar. Now.", "Torvar. Teraz.", { do: [{ flag: "nc4_trial" }, { flag: "nc4_eirik_vote" }] }) ] },
    stranger: { say: t("An old Vigil keeper you've never met. \"Eleven to one,\" she says. \"I've buried enough books.\" It isn't enough. But Torvar, in chains at the door, is already working the lock with a hairpin.", "Stara strażniczka Czuwania, której nigdy nie spotkałeś. „Jedenaście do jednego” — mówi. — „Pochowałam dość ksiąg.” To nie wystarczy. Ale Torvar, skuty przy drzwiach, już dłubie spinką w zamku."), opts: [
      end("Torvar. Now.", "Torvar. Teraz.", { do: [{ flag: "nc4_trial" }] }) ] },
  } });
  // 14 · the Unaging
  R("nc4_valdemar", { who: who(t("Valdemar the Unaging", "Valdemar Niestarzejący"), t("High Vigilant of the Ash Vigil", "Najwyższy Czuwający Popielnego Czuwania")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("Sit down. You've broken my hall and my inquisitors; you can let an old man talk. I was her priest. I loved her. And I watched four Princes circling her like wolves round a fire, and I did the only thing I could think of.", "Siadaj. Rozwaliłeś mi salę i inkwizytorów; możesz pozwolić staremu człowiekowi mówić. Byłem jej kapłanem. Kochałem ją. I patrzyłem, jak czterech Książąt krąży wokół niej jak wilki wokół ognia, i zrobiłem jedyne, co przyszło mi do głowy."), opts: [
      { text: t("You hid her by making everyone forget her.", "{m:Ukryłeś} ją, sprawiając, że wszyscy o niej zapomnieli."), go: "hid" },
      { text: t("[Enchanting] That ring isn't Vigil work. Whose is it?", "[Zaklinanie] Ten pierścień to nie robota Czuwania. Czyj jest?"), check: { skill: "Enchanting", dc: 50 }, ok: "ring", fail: "hid" } ] },
    ring: { say: t("He turns it on his finger. \"Morrowane's. The first thing he lent me. Everything after was interest.\" He takes it off, for the first time in twelve hundred years, and lays it on the table between you.", "Obraca go na palcu. „Morrowane'a. Pierwsza rzecz, jaką mi pożyczył. Wszystko potem to były odsetki.” Zdejmuje go, pierwszy raz od tysiąca dwustu lat, i kładzie na stole między wami."), opts: [
      { text: t("And the price?", "A cena?"), go: "price" } ] },
    hid: { say: t("\"Morrowane showed me how. You can't kill a god, but you can make a world forget it, and what's forgotten can't be eaten. Not by Ourgrim or Vaskareth or Kaelhurn.\" He smiles, very tired. \"I didn't know about the fifth one. The Quiet eats the forgotten. I fed her to him one book at a time.\"", "„Morrowane pokazał mi jak. Boga nie da się zabić, ale można sprawić, że świat o nim zapomni, a zapomnianego nie da się zjeść. Ani Ourgrimowi, ani Vaskarethowi, ani Kaelhurnowi.” Uśmiecha się, bardzo zmęczony. „Nie wiedziałem o piątym. Cisza pożera zapomniane. Karmiłem go nią, księga po księdze.”"), opts: [
      { text: t("And the price?", "A cena?"), go: "price" } ] },
    price: { say: t("\"'A thing to be named later.' I've waited twelve hundred years. Last night his clerk came to my bed and read me the name.\" He looks at you, and for a moment he is very young and very sorry. \"It's you. The Ember. She hid her last spark in someone with no past, so no Prince could read it out of them. Morrowane doesn't read. He collects.\"", "„»Rzecz do nazwania później«. Czekałem tysiąc dwieście lat. Zeszłej nocy jego urzędnik przyszedł do mojego łóżka i odczytał mi nazwę.” Patrzy na ciebie i przez chwilę jest bardzo młody i bardzo skruszony. „To ty. Żarzewie. Ukryła swoją ostatnią iskrę w kimś bez przeszłości, żeby żaden Książę nie mógł jej z niego wyczytać. Morrowane nie czyta. Morrowane ściąga należności.”"), opts: [
      end("Then he'll have to come and get me.", "To niech przyjdzie i mnie weźmie.", { do: [{ flag: "nc4_valdemar" }, { item: "nc_valdemar_ring" }] }),
      end("[Torvar] Torvar... the walls.", "[Torvar] Torvar... ściany.", { if: { comp: "nc_torvar" }, do: [{ flag: "nc4_valdemar" }, { item: "nc_valdemar_ring" }, { flag: "nc4_torvar_walls" }] }) ] },
  } });

  // ---------------------------------------------------------------- the act
  const TV = [TORVAR, 11], OD = [ODALYS, 10];
  const reg = (S, id) => { try { if (typeof NCREG !== "undefined" && NCREG.unlock) NCREG.unlock(S, id); } catch (e) { /* the map catches up */ } };
  const act = (S, n) => { try { if (typeof NCREG !== "undefined" && NCREG.setAct) NCREG.setAct(S, n); } catch (e) { /* fine */ } };
  const score = (S) => { try { return typeof NCREM !== "undefined" && NCREM.score ? NCREM.score(S) : { total: 0, hearths: 0, byHold: {} }; } catch (e) { return { total: 0, hearths: 0, byHold: {} }; } };
  const holds = (S) => Object.keys(score(S).byHold || {}).filter((h) => h && h !== "?" && h !== "undefined").length;
  const embr = (S, id) => { try { if (typeof NCEMBER !== "undefined" && NCEMBER.unlock) NCEMBER.unlock(S, id); } catch (e) { /* wakes on its own at the score */ } };
  NCQ.add("nc_act4", {
    main: true, story: "claw",
    added: [{ at: 8, flag: "nc4_rorik_back" }],   // Held Until Payment (Orotheim) came in build 482 (NCQ.relayout)
    name: t("The Remembering", "Pamiętanie"), giver: ODALYS,
    rec: [26, 26, 27, 27, 27, 28, 28, 29, 29, 29, 30, 31, 31, 32, 32, 33, 33],
    stages: [
      { title: t("The White Map", "Biała mapa"), scene: "nc4_open",
        text: t("Odalys Varn has been mapping the white patches from her tower in Whiterun. She says there's a race on, and you're in it. Go up and hear her out.", "Odalys Varn mapuje białe plamy ze swojej wieży w Białej Grani. Mówi, że trwa wyścig, a ty w nim biegniesz. Wejdź na górę i jej wysłuchaj."),
        obj: { talk: "Whiterun", label: t("Visit Odalys's tower", "Odwiedź wieżę Odalys"), dlg: "nc4_odalys", done: "nc4_open" }, reward: { gold: 150 } },
      { title: t("Five Names", "Pięć imion"),
        text: t("Remember her five times: relight old hearths (Firewood), restore scraped murals in ruins, retell unfinished tales in inns. Five things remembered, anywhere in the north.", "Przywróć ją pamięci pięć razy: rozpalaj stare paleniska (drewno na opał), odnawiaj zdrapane malunki w ruinach, opowiadaj na nowo urwane opowieści w karczmach. Pięć przypomnianych rzeczy, gdziekolwiek na północy."),
        obj: { test: (S) => score(S).total >= 5, prog: (S) => t(`${Math.min(5, score(S).total)} of 5 remembered`, `przypomniano ${Math.min(5, score(S).total)} z 5`) },
        reward: { gold: 300, flags: ["nc4_five", "nc4_priest_seen"], run: (S) => { embr(S, "speak_name"); NCSTORY.queueScene(S, "nc4_priest");
          return pl() ? "Żarzewie się budzi: nowa moc walki, Wypowiedz Imię. Na odnowionym malunku obok Hjarty stoi kapłan z pierścieniem Czuwania." : "The Ember stirs: new fight power, Speak the Name. On a restored mural, a priest with the Vigil's ring stands beside Hjarta."; } } },
      { title: t("Summer Behind the Mountain", "Lato za górą"),
        text: t("An old shepherd in Ivarstead swears his ewes spend every summer somewhere behind the Throat of the World, where there's nothing but rock. Find him in Ivarstead and ask.", "Stary pasterz z Ivarstead przysięga, że jego owce spędzają każde lato gdzieś za Gardłem Świata, gdzie jest tylko skała. Znajdź go w Ivarstead i wypytaj."),
        obj: { talk: "Ivarstead", label: t("Talk to old Bodvar", "Porozmawiaj ze starym Bodvarem"), dlg: "nc4_shepherd", done: "nc4_shepherd" },
        reward: { gold: 120, run: (S) => { reg(S, "vaalheim"); NCSTORY.queueScene(S, "nc4_valley"); return pl() ? "Na mapie otwiera się Ukryta Przełęcz." : "The Hidden Pass appears on your map."; } } },
      { title: t("The Hidden Pass", "Ukryta Przełęcz"),
        text: t("Follow the goat-path past the seventh cairn, to where every map says there's a cliff.", "Idź kozią ścieżką za siódmy kopiec, tam gdzie każda mapa mówi, że jest urwisko."),
        obj: { go: "The Hidden Pass" }, reward: { gold: 100 } },
      { title: t("Vaalheim", "Vaalheim"),
        text: t("Below the pass, a green valley in the middle of winter. Every chimney smokes. Find whoever is in charge.", "Za przełęczą zielona dolina w środku zimy. Z każdego komina leci dym. Znajdź tego, kto tu rządzi."),
        obj: { talk: "Vaalheim", label: t("Meet the valley's elder", "Poznaj starszyznę doliny"), dlg: "nc4_sigrun", done: "nc4_sigrun" },
        reward: { gold: 200, items: ["tk_nc_empty_chair"] } },
      { title: t("The Old Rites", "Stare obrzędy"),
        text: t("Sigrún taught you the old way to light a hearth. Relight three old hearths anywhere in the north: she will know when they burn.", "Sigrún nauczyła cię dawnego sposobu rozpalania paleniska. Rozpal trzy stare paleniska gdziekolwiek na północy: ona będzie wiedziała, kiedy zapłoną."),
        obj: { test: (S) => (score(S).hearths || 0) >= 3, prog: (S) => t(`${Math.min(3, score(S).hearths || 0)} of 3 hearths lit`, `rozpalono ${Math.min(3, score(S).hearths || 0)} z 3 palenisk`) },
        reward: { gold: 260, items: ["nc_vaal_ember_brand"], flags: ["nc4_rites"], run: () => (pl() ? "Sigrún przysyła ci miecz z doliny: „Dla tego, kto wrócił”." : "Sigrún sends you a sword from the valley: 'For whoever came back.'") } },
      { title: t("A Village Gone", "Wieś, której nie ma"), scene: "nc4_rorik",
        text: t("A rider from the west: Rorikstead is gone. Not burnt. Not sacked. Gone, in one night. Go and see.", "Jeździec z zachodu: Rorikstead zniknęło. Nie spalone. Nie złupione. Zniknęło, w jedną noc. Jedź i zobacz."),
        obj: { go: "Rorikstead" }, reward: { gold: 100 } },
      { title: t("The Bailiffs", "Komornicy"), night: true,
        text: t("Someone stayed behind in Rorikstead to count the chairs. Wait for them at dark.", "Ktoś został w Rorikstead, żeby policzyć krzesła. Zaczekaj na nich po zmroku."),
        obj: { talk: "Rorikstead", label: t("Face whoever stayed behind", "Zmierz się z tymi, którzy zostali"), fight: FOES.bailiffs, allies: [TV],
          win: t("The last bailiff kneels and holds out a slip of paper, politely, the way a clerk does. 'One village, held until payment. Guarantor:' and then your name.", "Ostatni komornik klęka i uprzejmie, jak urzędnik, podaje ci karteczkę. „Jedna wieś, zatrzymana do spłaty. Poręczyciel:” a potem twoje imię.") },
        reward: { gold: 320, items: ["nc_guarantor_receipt"], flags: ["nc4_guarantor"], run: (S) => { (S.nc2f = S.nc2f || {}).nc4_held_t = Math.floor(typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000); return ""; } } },
      { title: t("Held Until Payment", "Zatrzymane do spłaty"),
        text: t("On the back of the receipt, an address: Orotheim, the caves north-east of Rorikstead. Morrowane files what he holds there, and the caves re-file themselves every time the door opens, so no two visits look alike. Go in, find the vault where Rorikstead is kept, and close the account.", "Na odwrocie pokwitowania adres: Orotheim, jaskinie na północny wschód od Rorikstead. Morrowane trzyma tam to, co zatrzymał, a jaskinie same się przekładają za każdym otwarciem drzwi, więc żadna wizyta nie wygląda tak samo. Wejdź, znajdź skarbiec, w którym trzymają Rorikstead, i zamknij rachunek."),
        obj: { test: (S) => typeof NCSTORY2 !== "undefined" ? NCSTORY2.heldDone(S) : NCQ.flag(S, "nc4_held_won"), at: "Orotheim",
          prog: (S) => (typeof NCSTORY2 !== "undefined" ? NCSTORY2.heldProg(S) : null) },
        reward: { gold: 420, items: ["nc_rorik_drawer_label"], flags: ["nc4_rorik_back"], run: (S) => (pl() ? "Mieszkańcy Rorikstead wracają do domu, mrugając, jakby spali jedną noc. Na najstarszej szufladzie była etykieta: „Rachunek Pierwszy. Zastaw: jedno imię”." : "Rorikstead's people walk home blinking, as if they'd slept one night. The oldest drawer had a label: 'Account One. Collateral: one name.'") } },
      { title: t("The Long Truce", "Długi Rozejm"),
        text: t("The League and the Accord are meeting on the frozen field at the foot of High Hrothgar, by Ivarstead. They want someone who's been to Rorikstead to speak.", "Liga i Przymierze spotykają się na zamarzniętym polu u stóp Wysokiego Hrothgaru, pod Ivarstead. Chcą, żeby przemówił ktoś, kto był w Rorikstead."),
        obj: { talk: "Ivarstead", label: t("Speak between the banners", "Przemów między chorągwiami"), dlg: "nc4_truce", done: "nc4_truce" },
        reward: { gold: 300, run: (S) => { try { G.useSkill(S, "Speechcraft", 60); } catch (e) { /* fine */ } return ""; } } },
      { title: t("Gold in the Snow", "Złoto w śniegu"), scene: "nc4_gold",
        text: t("It's raining gold on Dawnstar, and people are killing each other for it. Find out where it's coming from.", "Nad Gwiazdą Zaranną pada złoto, a ludzie zabijają się o nie. Dowiedz się, skąd się bierze."),
        obj: { talk: "Dawnstar", label: t("Find the jarl's housecarl", "Znajdź huskarla jarla"), dlg: "nc4_gold", done: "nc4_gold" }, reward: { gold: 160 } },
      { title: t("The Gilded Kiln", "Złocony Piec"),
        text: t("Gold runs out of Fort Dunstad like a river. Inside, a man with a little scale is weighing the north. Go in and stop him.", "Złoto wypływa z Fortu Dunstad jak rzeka. W środku człowiek z małą wagą waży północ. Wejdź i go powstrzymaj."),
        obj: { talk: "Fort Dunstad", label: t("Walk into the furnace", "Wejdź do pieca"), fight: FOES.assayer, allies: [TV, OD],
          win: t("The Assayer's scale tips and stays down. \"I offered you the price the Vigil paid,\" he says, cracking like cooling metal. \"Somebody will pay it.\" The gold stops falling over Dawnstar.", "Waga Probierza przechyla się i już nie wraca. „Zaoferowałem ci cenę, którą zapłaciło Czuwanie” — mówi, pękając jak stygnący metal. — „Ktoś ją zapłaci.” Nad Gwiazdą Zaranną przestaje padać złoto.") },
        reward: { gold: 600, items: ["tk_nc_heart_of_want", "nc_assayer_loupe"], flags: ["nc4_assayer_won"] } },
      { title: t("The North Remembers", "Północ pamięta"),
        text: t("Keep remembering her, in at least three different holds. Twelve things remembered and something in you will catch fire.", "Przywracaj ją pamięci dalej, w co najmniej trzech różnych krainach. Dwanaście przypomnianych rzeczy i coś w tobie zapłonie."),
        obj: { test: (S) => score(S).total >= 12 && holds(S) >= 3, prog: (S) => t(`${Math.min(12, score(S).total)} of 12 remembered, in ${Math.min(3, holds(S))} of 3 holds`, `przypomniano ${Math.min(12, score(S).total)} z 12, w ${Math.min(3, holds(S))} z 3 krain`) },
        reward: { gold: 400, flags: ["nc4_kindle"], run: (S) => { embr(S, "kindle"); return pl() ? "Żarzewie płonie: nowa moc walki, Rozpal." : "The Ember catches: new fight power, Kindle."; } } },
      { title: t("The Vigil's Summons", "Wezwanie Czuwania"), scene: "nc4_trial",
        text: t("A letter in grey wax: the Ash Vigil has taken Torvar to Fort Kastav and will try him for treason. Unless you come in his place. They'd like you to come.", "List w szarym wosku: Popielne Czuwanie zabrało Torvara do Fortu Kastav i osądzi go za zdradę. Chyba że przyjdziesz na jego miejsce. Bardzo by chcieli, żebyś {g:przyszedł|przyszła}."),
        obj: { talk: "Fort Kastav", label: t("Stand trial", "Stań przed sądem"), dlg: "nc4_trial", done: "nc4_trial" }, reward: { gold: 120 } },
      { title: t("Breaking Out", "Ucieczka"),
        text: t("The vote went against you. Torvar is out of his chains. The inquisitors are coming down the hall with their lamps. Torvar asks you not to kill them. Break out without spilling blood.", "Głosowanie poszło przeciw tobie. Torvar uwolnił się z łańcuchów. Inkwizytorzy idą korytarzem z lampami. Torvar prosi, żeby nikogo nie zabijać. Wyrwij się bez rozlewu krwi."),
        obj: { talk: "Fort Kastav", label: t("Fight your way out", "Przebij się na zewnątrz"), fight: FOES.inquisitors, allies: [TV], nonlethal: true,
          win: t("The last lamp rolls across the floor. Torvar picks it up and turns it up as high as it goes. \"That's my vote,\" he says. \"I'm Vigil. I keep watch. I'm watching her now.\"", "Ostatnia lampa toczy się po posadzce. Torvar podnosi ją i podkręca tak wysoko, jak się da. „To mój głos” — mówi. — „Jestem z Czuwania. Pilnuję. Teraz pilnuję jej.”") },
        reward: { gold: 340, flags: ["nc4_torvar_stood"] } },
      { title: t("The Unaging", "Niestarzejący"), scene: "nc4_valdemar",
        text: t("At the top of Fort Kastav, the High Vigilant waits for you alone, with two cups of wine poured. Go up and sit with him.", "Na szczycie Fortu Kastav czeka na ciebie sam Najwyższy Czuwający, z dwoma nalanymi kubkami wina. Wejdź na górę i usiądź z nim."),
        obj: { talk: "Fort Kastav", label: t("Face the High Vigilant", "Stań przed Najwyższym Czuwającym"), dlg: "nc4_valdemar", done: "nc4_valdemar" }, reward: { gold: 200 } },
      { title: t("The Tallymen Come", "Rachmistrze przychodzą"), night: true,
        text: t("The walls of Fort Kastav are turning like pages. Morrowane's Tallymen have come to collect. Don't be collected.", "Mury Fortu Kastav przewracają się jak kartki. Rachmistrze Morrowane przyszli ściągnąć dług. Nie daj się ściągnąć."),
        obj: { talk: "Fort Kastav", label: t("Hold the top of the fort", "Utrzymaj szczyt fortu"), fight: FOES.tallymen, allies: [TV],
          win: t("The Tallymen fold back into the walls like closed books. On the stones where they stood, ink: 'Account open. Interest accrues.' Valdemar is gone, and so is his age: on his chair, a pile of grey dust and a single iron ring.", "Rachmistrze składają się z powrotem w mury jak zamknięte księgi. Na kamieniach, gdzie stali, atrament: „Rachunek otwarty. Odsetki narastają.” Valdemara nie ma, a z nim zniknęły jego lata: na krześle kupka szarego pyłu i jeden żelazny pierścień.") },
        reward: { gold: 800, flags: ["nc_act4_done"], run: (S) => { act(S, 5); NCSTORY.queueScene(S, "nc4_end"); return NCQ.DEFS.nc_act5 ? NCQ.start(S, "nc_act5") : ""; } } },   // Act V (when written) starts here
    ],
    done: (S) => (pl() ? "Koniec aktu IV. Morrowane chce cię ściągnąć jak dług. Dowód, że umowę podpisano pod fałszem, leży gdzieś pod lodem Dalekiej Północy." : "End of Act IV. Morrowane means to collect you like a debt. The proof that the bargain was signed under a lie lies somewhere under the ice of the Far-North."),
  });
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("nc4-white-map", { size: "1600×900", file: "nc4-white-map.webp", what: "Odalys Varn's tower room at night: a big map of Skyrim pinned to the wall with white paper patches glued over towns, ink-stained hands with too many rings, candles burned down", where: "nc_act4.js scene nc4_open" });
    ARTTODO.add("nc4-priest-mural", { size: "1600×900", file: "nc4-priest-mural.webp", what: "A restored Nordic mural: Hjarta as a woman of hearth-light by a fire, beside her a hooded priest with an open ledger and an iron ring, his face the only part never scraped", where: "nc_act4.js scene nc4_priest" });
    ARTTODO.add("nc4-vaalheim", { size: "1600×900", file: "nc4-vaalheim.webp", what: "WOW reveal of Vaalheim from a snowy pass: a green summer valley inside winter, meadows, a lake, a village where every chimney smokes, honey-coloured sheep, snow walls around", where: "nc_act4.js scene nc4_valley" });
    ARTTODO.add("nc4-rorikstead", { size: "1600×900", file: "nc4-rorikstead.webp", what: "Rorikstead at dusk, completely empty: doors open, supper set, a cart half unloaded, a wooden toy horse in the road, a ledger open on the well, giant footprints through the barley", where: "nc_act4.js scene nc4_rorik" });
    ARTTODO.add("nc4-gold-rain", { size: "1600×900", file: "nc4-gold-rain.webp", what: "Dawnstar under a sky raining gold coins, people fighting in the snow, coins hissing where they land", where: "nc_act4.js scene nc4_gold" });
    ARTTODO.add("nc4-valdemar", { size: "1600×900", file: "nc4-valdemar.webp", what: "Valdemar the Unaging pulling back his grey hood: looks forty, eyes twelve hundred years old, an iron ring worn thin as wire; behind him the priest from the restored mural", where: "nc_act4.js scene nc4_valdemar" });
    ARTTODO.add("npc-sigrun", { size: "512×512", file: "npc-sigrun.webp", what: "Sigrún Emberwife, elder of Vaalheim: old Nord woman, flour on her hands, braided white hair with a sprig of summer flowers, warm laughing eyes", where: "nc_act4.js talk nc4_sigrun" });
    ARTTODO.add("npc-assayer", { size: "512×512", file: "npc-assayer.webp", what: "Kaelhurn's Assayer: a thin man made of cooling gold, small scales in one hand, a jeweller's loupe screwed into one eye", where: "nc_act4.js boss" });
    ARTTODO.add("npc-valdemar", { size: "512×512", file: "npc-valdemar.webp", what: "Valdemar the Unaging, High Vigilant: grey hood, ageless forty-year-old face, ancient eyes, iron ring", where: "nc_act4.js talk nc4_valdemar" });
  }
})();
