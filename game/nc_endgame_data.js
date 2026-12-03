/* nc_endgame_data.js: the data behind the NEW CAMPAIGN's endgame (nc_endgame.js). [OURS] Hidden behind CAMPAIGN2,
   and only reachable after the story's ending (S.nc2f.ending / epilogue / endgame). CAMPAIGN2.md §12.4–12.6, §4.2–4.3.

   REALMS[prince]  = { rift {en,pl} (the place where the realm can be entered), hold, avHp/avDmg (avatar tuning from the sims), avatar {en,pl,text,textPl}, avatarEl,
                       sig (the prince's signature boss effects), mods [the prince's own weekly modifiers] }
   TIERS[i]        = { n {en,pl}, hp, dmg, rows, gold, shards, art (artifact chance on a repeat clear) }
   MODS[id]        = { n {en,pl}, d {en,pl}, kit [FOEKIT moves the foes gain], hp, dmg, room (per room cleared: +dmg), gold, noRest }
   ARTIFACTS       = the Princes' artifacts not given by the story (§4.2) as TRINKETS.define specs, owner = prince
   DRAGONS[id]     = an ancient dragon (§12.6): { n, pl, kind (dragons.js kind), el, hp, dmg, lore {en,pl}, mech {en,pl}, prof (boss
                       phases), trophy (a TRINKETS.define spec) }
   SEASONS[id]     = a seasonal villain (§8 "seasons of new villains"): { n, pl, from [month, day], to [month, day], base {…},
                       prof, lore, news, trophy, title } — future updates just push another entry (NCEND.addSeason).
   All text is EN + PL side by side; the Polish goes to the translator (I18N_EXTRA) when this file loads. */
const NCENDDATA = (() => {
  const t = (en, pl) => ({ en, pl });

  // ---------------------------------------------------------------- realm runs (§12.5)
  const REALMS = {
    vaskareth: { hold: "Haafingar", avatar: t("Avatar of the Hollow Smile", "Awatar Pustego Uśmiechu"), avatarEl: "shock",
      text: t("Vaskareth itself steps out of a mirror: a tall shape in a hundred stolen faces, each one smiling at a different time.",
        "Sam Vaskareth wychodzi z lustra: wysoka postać w stu skradzionych twarzach, a każda uśmiecha się w innym momencie."),
      mods: ["masks", "veiled"] },
    ourgrim: { hold: "The Pale", avHp: 0.70, avDmg: 0.88, avatar: t("Avatar of the Gnawing King", "Awatar Gryzącego Króla"), avatarEl: "frost",
      text: t("At the end of the last cellar sits the Gnawing King at a table that never ends. \"Sit,\" it says. \"You are the main course.\"",
        "Na końcu ostatniej piwnicy Gryzący Król siedzi przy stole bez końca. „Siadaj” — mówi. — „Jesteś daniem głównym.”"),
      mods: ["gnawing", "elite_tide"] },
    morrowane: { hold: "The Rift", avatar: t("Avatar of the Thousand Debts", "Awatar Tysiąca Długów"), avatarEl: "shock",
      text: t("Morrowane does not rise. It simply opens a ledger at your page, and the room becomes very quiet.",
        "Morrowane się nie podnosi. Po prostu otwiera księgę na twojej stronie i w sali robi się bardzo cicho."),
      mods: ["debt_rooms", "lean"] },
    kaelhurn: { hold: "The Reach", avatar: t("Avatar of the Burning Want", "Awatar Płonącego Pożądania"), avatarEl: "fire",
      text: t("A crown of fire walks out of the kiln. Everything you carry glows, as if it already belongs to it.",
        "Z pieca wychodzi korona z ognia. Wszystko, co niesiesz, zaczyna się żarzyć, jakby już należało do niej."),
      mods: ["ember", "elite_tide"] },
    ithrael: { hold: "Winterhold", avHp: 1.15, avatar: t("Avatar of the Last Frost", "Awatar Ostatniego Mrozu"), avatarEl: "frost",
      text: t("Ithrael is already standing there. It has been standing there for a thousand years, waiting for this exact moment.",
        "Ithrael już tam stoi. Stoi tak od tysiąca lat i czeka na dokładnie tę chwilę."),
      mods: ["frozen_order", "hush_rooms"] },
    nhal: { hold: "Whiterun", avHp: 1.0, avatar: t("Avatar of the Quiet That Eats", "Awatar Ciszy, Która Pożera"), avatarEl: "frost",
      text: t("The last shelf of the white library is empty. Then the emptiness turns around.",
        "Ostatnia półka białej biblioteki jest pusta. A potem pustka się odwraca."),
      mods: ["erasers", "veiled"] },
  };
  // where each realm's rift opens after the story (a wild place in the Prince's hold is picked from the world at load)
  const RIFT = {
    vaskareth: t("Masquerade Rift", "Szczelina Maskarady"), ourgrim: t("Larder Rift", "Szczelina Spiżarni"), morrowane: t("Counting Rift", "Szczelina Rachunków"),
    kaelhurn: t("Kiln Rift", "Szczelina Pieca"), ithrael: t("Stillwater Rift", "Szczelina Martwej Wody"), nhal: t("Quiet Rift", "Cicha Szczelina"),
  };
  for (const [k, r] of Object.entries(RIFT)) REALMS[k].rift = r;

  //      name                                        foe hp   foe dmg  rows  gold  shards  artifact chance on a repeat clear
  const TIERS = [
    { n: t("Threshold", "Próg"), hp: 1.15, dmg: 1.04, rows: 9, gold: 500, shards: 3, art: 0.06 },
    { n: t("Deep", "Głębia"), hp: 1.27, dmg: 1.07, rows: 10, gold: 800, shards: 4, art: 0.1 },
    { n: t("Heart", "Serce"), hp: 1.4, dmg: 1.1, rows: 11, gold: 1200, shards: 5, art: 0.14 },
    { n: t("Throne", "Tron"), hp: 1.62, dmg: 1.19, rows: 12, gold: 1700, shards: 6, art: 0.18 },
    { n: t("Abyss", "Otchłań"), hp: 1.85, dmg: 1.26, rows: 13, gold: 2400, shards: 8, art: 0.24 },
  ];

  // weekly modifiers (§12.5: "Hush rooms, Debt rooms, Frozen turn order…"): two per realm per week, picked from the Prince's own
  // pair and the shared pool by the week number, the same on every phone
  const MODS = {
    hush_rooms: { n: t("Hush rooms", "Komnaty Ciszy"), d: t("The quiet hunts spellcasters: foes can silence your spells.", "Cisza poluje na magów: wrogowie mogą uciszyć twoje zaklęcia."), kit: ["hush_howl"] },
    debt_rooms: { n: t("Debt rooms", "Komnaty Długu"), d: t("Interest grows: foes hit 4% harder for every room you clear.", "Odsetki rosną: wrogowie biją o 4% mocniej za każdą przebytą komnatę."), room: 0.04, kit: ["tally"] },
    frozen_order: { n: t("Frozen turn order", "Zamrożona kolejka"), d: t("Time sticks: foes can still the moment and steal a turn.", "Czas się zacina: wrogowie potrafią zatrzymać chwilę i ukraść turę."), kit: ["still"] },
    veiled: { n: t("Veiled", "Zasłona"), d: t("Some foes hide what they plan to do.", "Niektórzy wrogowie ukrywają swoje zamiary."), kit: ["veil"] },
    gnawing: { n: t("Gnawing", "Gryzienie"), d: t("Foes are hungrier: more health, and every bite feeds them.", "Wrogowie są głodniejsi: więcej zdrowia, a każde ugryzienie ich karmi."), hp: 0.1, kit: ["gnaw"] },
    ember: { n: t("Embers", "Żar"), d: t("Everything burns: foes strike with fire.", "Wszystko płonie: wrogowie uderzają ogniem."), dmg: 0.05, kit: ["ember_blow"], el: "fire" },
    masks: { n: t("Masks", "Maski"), d: t("Foes copy your best tricks.", "Wrogowie kopiują twoje najlepsze sztuczki."), kit: ["mimic"] },
    erasers: { n: t("Erasers", "Wymazywacze"), d: t("Foes can erase one of your actions for a while.", "Wrogowie mogą na chwilę wymazać jedną z twoich akcji."), kit: ["erase"] },
    elite_tide: { n: t("Elite tide", "Fala elity"), d: t("Tougher crowds: +12% foe health, more elites.", "Twardszy tłum: +12% zdrowia wrogów, więcej elity."), hp: 0.12, elite: true },
    lean: { n: t("Lean halls", "Chude sale"), d: t("No rest rooms, but 25% more gold.", "Żadnych komnat odpoczynku, za to 25% więcej złota."), gold: 0.25, noRest: true },
  };
  const POOL = ["hush_rooms", "debt_rooms", "frozen_order", "veiled", "gnawing", "ember", "masks", "erasers", "elite_tide", "lean"];

  // ---------------------------------------------------------------- the Princes' artifacts the story doesn't give (§4.2; realm runs)
  // The trinket effect framework can't do everything the bible describes; each line below says what it really does in the game.
  const A = (id, owner, name, desc, value, fx) => ({ id, owner, name, desc, value, cat: "artifact", weight: 0.3, ...fx });
  const ARTIFACTS = [
    A("tk_nc_borrowed_face", "vaskareth", t("Artifact: The Borrowed Face", "Artefakt: Pożyczona Twarz"),
      t("A mask with no features until you look at someone. Your first blow in a fight lands harder and staggers.", "Maska bez rysów, dopóki nie spojrzysz na kogoś. Twój pierwszy cios w walce trafia mocniej i ogłusza."), 2600,
      { on: [{ ev: "hit", ch: 1, if: { first: 1 }, do: { dmgPct: 0.35, stagger: 1 }, say: "you wear their face for a heartbeat" }], pfx: [["dodge", 0.04]] }),
    A("tk_nc_applause", "vaskareth", t("Artifact: The Applause", "Artefakt: Oklaski"),
      t("Somewhere an audience claps for you. Area blows hit harder, and every kill earns a little stamina.", "Gdzieś widownia bije ci brawo. Ciosy obszarowe bolą bardziej, a każde zabójstwo daje trochę wytrzymałości."), 2600,
      { on: [{ ev: "area", ch: 1, do: { dmgPct: 0.25 } }, { ev: "kill", ch: 1, do: { sp: 15 }, say: "the audience roars" }] }),
    A("tk_nc_unpaid_coin", "morrowane", t("Artifact: The Unpaid Coin", "Artefakt: Niezapłacona Moneta"),
      t("Borrowed power. You hit 25% harder, and pay for it: blows land 12% harder on you too.", "Pożyczona moc. Bijesz o 25% mocniej i płacisz za to: ciosy trafiają cię o 12% mocniej."), 2800,
      { pfx: [["out", 0.25], ["in", 0.12]] }),
    A("tk_nc_small_mercies", "morrowane", t("Artifact: Ledger of Small Mercies", "Artefakt: Księga Drobnych Łask"),
      t("Every kind thing you did is written here. Your heals are stronger and a kill sometimes heals you.", "Zapisano tu każdą twoją dobroć. Leczysz mocniej, a zabójstwo czasem cię leczy."), 2400,
      { on: [{ ev: "heal", ch: 1, do: { healPct: 0.04 } }, { ev: "kill", ch: 0.5, do: { healPct: 0.08 } }] }),
    A("tk_nc_oath_brand", "morrowane", t("Artifact: Oathkeeper's Brand", "Artefakt: Piętno Dotrzymanej Przysięgi"),
      t("A promise burned into iron. While you stand and fight it guards you; below half health it burns brighter.", "Obietnica wypalona w żelazie. Gdy stoisz i walczysz, chroni cię; poniżej połowy zdrowia płonie jaśniej."), 2600,
      { pfx: [["in", -0.08], ["out", 0.15, { hpBelow: 0.5 }]], on: [{ ev: "block", ch: 1, do: { guard: 0.15 } }] }),
    A("tk_nc_kiln_gauntlet", "kaelhurn", t("Artifact: Kiln-Kissed Gauntlet", "Artefakt: Rękawica Ucałowana przez Piec"),
      t("Still warm from the Gilded Kiln. Smithing and enchanting come easier, and your fire burns hotter.", "Wciąż ciepła od Złoconego Pieca. Kowalstwo i zaklinanie idą łatwiej, a twój ogień pali goręcej."), 2700,
      { pfx: [["temper", 0.25], ["ench", 0.15], ["out", 0.12, { el: "fire" }]] }),
    A("tk_nc_held_breath", "ithrael", t("Artifact: The Held Breath", "Artefakt: Wstrzymany Oddech"),
      t("A moment of perfect stillness, kept in glass. Once in a while it gives you an extra action.", "Chwila doskonałego bezruchu zamknięta w szkle. Co jakiś czas daje ci dodatkową akcję."), 3000,
      { on: [{ ev: "turn", ch: 0.2, do: { ap: 1 }, say: "the world holds its breath for you" }] }),
    A("tk_nc_frost_hourglass", "ithrael", t("Artifact: Frostbound Hourglass", "Artefakt: Skuta Mrozem Klepsydra"),
      t("The sand inside is snow that never lands. Your hits slow foes; their blows land softer.", "Piasek w środku to śnieg, który nigdy nie opada. Twoje ciosy spowalniają wrogów, a ich uderzenia słabną."), 2600,
      { pfx: [["in", -0.06]], on: [{ ev: "hit", ch: 0.3, do: { stagger: 1 } }] }),
    A("tk_nc_unspoken_name", "nhal", t("Artifact: The Unspoken Name", "Artefakt: Niewypowiedziane Imię"),
      t("A name nobody can say, so nobody can call you. You're harder to see and easier to miss.", "Imię, którego nikt nie wymówi, więc nikt cię nie zawoła. Trudniej cię dostrzec i łatwiej chybić."), 3000,
      { pfx: [["hide", 0.25], ["dodge", 0.08]] }),
    A("tk_nc_unwritten_page", "nhal", t("Artifact: Page of the Unwritten", "Artefakt: Karta Niezapisanego"),
      t("When a foe makes a plan, you can sometimes simply unwrite it.", "Gdy wróg coś planuje, czasem możesz to po prostu wymazać."), 3200,
      { on: [{ ev: "intent", ch: 0.25, do: { stagger: 1 }, say: "you unwrite its next move" }] }),
    A("tk_nc_hush_lantern", "nhal", t("Artifact: Hush Lantern", "Artefakt: Latarnia Ciszy"),
      t("A lantern of quiet light. Your spells hit harder and sometimes give magicka back.", "Latarnia cichego światła. Twoje zaklęcia uderzają mocniej i czasem oddają magię."), 2800,
      { pfx: [["out", 0.12, { sk: "Destruction" }]], on: [{ ev: "cast", ch: 0.35, do: { mp: 10 } }] }),
  ];

  // ---------------------------------------------------------------- ancient dragons (§12.6): wake after the ending
  const DRAGONS = {
    skorvahl: { n: "Skorvahl the Unburied", pl: "Skorvahl Niepogrzebany", kind: "ancient", el: "fire", hp: 1, dmg: 1,
      lore: t("Buried alive under the Throat of the World by the first Nords. The thaw opened its grave.", "Pierwsi Nordowie zakopali go żywcem pod Gardłem Świata. Odwilż otworzyła jego grób."),
      mech: t("Flies off the field and burns whole rows from the sky.", "Odlatuje z pola walki i pali całe szeregi z nieba."),
      tele: [["breath"], ["breath", "sweep"], ["breath", "tail", "sweep"]], ph: [null, { fx: ["adds"], say: "{0} calls its ash-wyrmlings down", add: "Ash-wyrmlings", adds: 2, party: ["enrageTimer"] }, { fx: ["enrage", "arena"], say: "{0} sets the sky on fire", hz: "Burning sky", el: "fire", arena: "burning" }] },
    hrimnaxa: { n: "Hrimnaxa, Queen of the Rime", pl: "Hrimnaxa, Królowa Szronu", kind: "revered", el: "frost", hp: 1.05, dmg: 0.95,
      lore: t("She slept inside the Glass Wave for an age, mid-fall. Now she has landed.", "Przespała wiek we wnętrzu Szklanej Fali, w pół upadku. Teraz wylądowała."),
      mech: t("Freezes the turn order: steals turns and stills the moment.", "Zamraża kolejkę: kradnie tury i zatrzymuje chwilę."),
      tele: [["breath"], ["breath", "slam"], ["breath", "tail"]], ph: [null, { fx: ["stillness"], say: "{0} freezes the moment you stand in", el: "frost", party: ["enrageTimer"] }, { fx: ["enrage", "arena"], say: "{0} turns the air to glass", hz: "Glass-ice", el: "frost", arena: "stilledsea" }] },
    draumgrav: { n: "Draumgrav the Storm-Throat", pl: "Draumgrav Burzogardły", kind: "elder", el: "fire", hp: 1.1, dmg: 0.95,
      lore: t("Where it breathes, the weather forgets what season it is.", "Gdzie oddycha, pogoda zapomina, jaka jest pora roku."),
      mech: t("Calls storms: lightning every round once it's angry.", "Przyzywa burze: gdy się rozzłości, co rundę bije piorun."),
      tele: [["breath"], ["storm", "breath"], ["storm", "sweep"]], ph: [null, { fx: ["arena"], say: "{0} roars, and the sky answers", hz: "Lightning storm", el: "shock", arena: "storm", party: ["adds"] }, { fx: ["enrage", "enrageTimer"], say: "{0} becomes the storm", enrageAt: 5 }] },
    velkyrr: { n: "Velkyrr the Gilded", pl: "Velkyrr Złocony", kind: "legendary", el: "fire", hp: 1.15, dmg: 1,
      lore: t("Its scales were gilded in Kaelhurn's kiln. It wants every coin in the north back.", "Jego łuski pozłocono w piecu Kaelhurna. Chce z powrotem każdej monety Północy."),
      mech: t("Breath on rows; grows hungrier the longer you take.", "Zionie na szeregi; im dłużej walczysz, tym bardziej jest głodny."),
      tele: [["breath"], ["breath", "sweep"], ["breath", "sweep", "kiln"]], ph: [null, { fx: ["element", "arena"], say: "{0} rains molten gold", hz: "Molten gold", el: "fire", arena: "kiln", party: ["enrageTimer"] }, { fx: ["enrage", "enrageTimer"], say: "{0} wants everything you have", enrageAt: 4 }] },
    ondraal: { n: "Ondraal Who Sleeps Beneath", pl: "Ondraal, Który Śpi Pod Spodem", kind: "ancient", el: "frost", hp: 1.2, dmg: 0.9,
      lore: t("The Deepvault was its bed. The Falmer sang it lullabies for three thousand years.", "Głębokiskarbiec był jego łożem. Falmerowie śpiewali mu kołysanki przez trzy tysiące lat."),
      mech: t("Fights on the ground, calls its blind servants, and hardens over time.", "Walczy na ziemi, przyzywa ślepych sług i z czasem twardnieje."),
      tele: [["tail"], ["slam", "tail"], ["breath", "slam"]], ph: [null, { fx: ["adds"], say: "{0} calls the blind ones from the deep", add: "Blind servants", adds: 3, party: ["hush"] }, { fx: ["enrage", "enrageTimer"], say: "{0} wakes fully", enrageAt: 6 }] },
    kahvrosk: { n: "Kahvrosk the Last Ember", pl: "Kahvrosk, Ostatni Żar", kind: "legendary", el: "fire", hp: 1.25, dmg: 1,
      lore: t("The oldest of them. It remembers Hjarta's first fire, and it is not grateful.", "Najstarszy z nich. Pamięta pierwszy ogień Hjarty i nie jest za to wdzięczny."),
      mech: t("Every phase is worse: storm, then fire on rows, then everything at once.", "Każda faza jest gorsza: burza, potem ogień na szeregi, potem wszystko naraz."),
      tele: [["breath"], ["storm", "breath"], ["breath", "sweep", "storm"], ["breath", "sweep", "tail"]], th: [0.75, 0.5, 0.25],
      ph: [null, { fx: ["arena"], say: "{0} wraps the field in a firestorm", hz: "Firestorm", el: "fire", arena: "burning", party: ["enrageTimer"] }, { fx: ["adds"], say: "{0} wakes the embers in the ash", add: "Living embers", adds: 2 }, { fx: ["enrage"], say: "{0} burns with the first fire" }] },
  };
  for (const [id, d] of Object.entries(DRAGONS)) d.trophy = { id: "tk_nc_dragon_" + id, cat: "trophy", owner: "dragon_" + id, value: 2200, weight: 1,
    name: t("Trophy: " + d.n.split(/,| the | Who /)[0] + "'s Scale", "Trofeum: łuska " + d.pl.split(/,| /)[0]),
    desc: t("A scale as big as a shield, still warm. You feel braver near fire and frost.", "Łuska wielka jak tarcza, wciąż ciepła. Przy ogniu i mrozie czujesz się odważniej."),
    pfx: [["in", -0.08, { el: d.el }], ["out", 0.06]] };

  // ---------------------------------------------------------------- seasonal villains (new ones come with updates)
  const SEASONS = {
    frostcrown: { n: "The Frost-Crowned Wight", pl: "Upiór w Koronie ze Szronu", from: [12, 1], to: [1, 31], el: "frost",
      base: { health: 260, damage: 23, tags: ["undead", "elite", "big", "demon"] },
      lore: t("Each winter a dead jarl wakes wearing a crown of rime and rides to take back his hall.", "Co zimę martwy jarl budzi się w koronie ze szronu i jedzie odebrać swoją halę."),
      news: t("The Frost-Crowned Wight rides again. Hunt it before winter ends.", "Upiór w Koronie ze Szronu znów jedzie. Upoluj go, zanim minie zima."),
      tele: [["slam"], ["slam", "stillfall"], ["stillfall", "sweep"]], ph: [null, { fx: ["adds"], say: "{0} raises its frozen huscarls", add: "Frozen huscarls", adds: 2, party: ["enrageTimer"] }, { fx: ["stillness", "enrage"], say: "{0} stops the winter wind" }],
      trophy: { id: "tk_nc_season_frostcrown", cat: "trophy", value: 1800, weight: 0.5, name: t("Trophy: The Rime Crown", "Trofeum: Korona ze Szronu"),
        desc: t("A crown of ice that never melts. Frost bites you less.", "Korona z lodu, który się nie topi. Mróz gryzie cię słabiej."), pfx: [["in", -0.15, { el: "frost" }]] },
      title: t("Crownbreaker", "Łamacz Koron") },
    emberjester: { n: "The Ember Jester", pl: "Żarowy Błazen", from: [6, 10], to: [7, 20], el: "fire",
      base: { health: 240, damage: 24, tags: ["demon", "humanoid", "elite"] },
      lore: t("At midsummer a laughing fool in burning bells dances from fair to fair. Where it dances, the fair burns.", "W środku lata roześmiany błazen w płonących dzwoneczkach tańczy od jarmarku do jarmarku. Gdzie tańczy, jarmark płonie."),
      news: t("The Ember Jester is dancing through the holds. Stop the dance.", "Żarowy Błazen tańczy przez ziemie. Przerwij ten taniec."),
      tele: [["sweep"], ["sweep", "kiln"], ["kiln", "doom"]], ph: [null, { fx: ["element", "arena"], say: "{0} juggles burning coals at you", hz: "Burning coals", el: "fire", arena: "kiln", party: ["enrageTimer"] }, { fx: ["enrage", "adds"], say: "{0} calls its burning troupe", add: "Burning troupe", adds: 2 }],
      trophy: { id: "tk_nc_season_jester", cat: "trophy", value: 1800, weight: 0.3, name: t("Trophy: The Jester's Bells", "Trofeum: Dzwoneczki Błazna"),
        desc: t("They ring when danger is near. Area blows hit harder.", "Dzwonią, gdy niebezpieczeństwo jest blisko. Ciosy obszarowe bolą bardziej."), on: [{ ev: "area", ch: 1, do: { dmgPct: 0.2 } }] },
      title: t("Jesterbane", "Pogromca Błazna") },
  };

  // the UI's own words (the Polish for the translator)
  const WORDS = {
    "Realm runs": "Wyprawy do królestw", "Ancient dragon": "Pradawny smok", "Seasonal hunt": "Sezonowe łowy", "This week": "W tym tygodniu",
    "Enter the realm": "Wejdź do królestwa", "Best this week": "Najlepiej w tym tygodniu", "Tier": "Poziom", "Locked": "Zablokowane",
    "Hunt it": "Zapoluj", "Claim your reward": "Odbierz nagrodę", "Close": "Zamknij", "How it works": "Jak to działa", "Endgame": "Gra końcowa",
    "Realm runs score": "Wyprawy (punkty)", "Gates closed": "Zamknięte wyrwy", "Dragon hunts": "Łowy na smoki",
    "Travel there first.": "Najpierw tam dojdź.", "Finish your trip first.": "Najpierw skończ podróż.", "You're already inside somewhere.": "Już jesteś gdzieś w środku.",
    "Win the tier before it first.": "Najpierw wygraj poprzedni poziom.", "The realms are still sealed. Finish the story first.": "Królestwa wciąż są zamknięte. Najpierw skończ opowieść.",
    "No dragon is awake right now.": "Teraz żaden smok nie czuwa.", "Get to its lair first.": "Najpierw dotrzyj do jego legowiska.",
    "It's out of reach for now. Try again soon.": "Na razie jest poza zasięgiem. Spróbuj niedługo.", "You're too badly hurt. Heal up first.": "Jesteś zbyt ciężko ranny. Najpierw się wylecz.",
    "Nothing to claim yet.": "Na razie nie ma czego odebrać.", "It's done: there's nothing more to hunt.": "To już koniec: nie ma na co polować.",
  };
  if (typeof I18N_EXTRA !== "undefined" || typeof window !== "undefined") {
    const X = (typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : (globalThis.I18N_EXTRA = { words: {}, pat: [] }));
    const add = (en, pl) => { if (en && pl && !(en in X.words)) X.words[en] = pl; };
    for (const [en, pl] of Object.entries(WORDS)) add(en, pl);
    const walk = (o) => { if (!o || typeof o !== "object") return; if (typeof o.en === "string" && typeof o.pl === "string") return add(o.en, o.pl); for (const v of Object.values(o)) walk(v); };
    walk(REALMS); walk(TIERS); walk(MODS); walk(ARTIFACTS); walk(DRAGONS); walk(SEASONS);
    for (const d of Object.values(DRAGONS)) add(d.n, d.pl);
    for (const d of Object.values(SEASONS)) add(d.n, d.pl);
    /* [endgame QA] this file loads after i18n.js, which reads I18N_EXTRA only once: hand the new words over (older lines win) */
    try { if (typeof I18N !== "undefined" && I18N.add && I18N.PL) { const fresh = {}; for (const [k, v] of Object.entries(X.words)) if (!(k in I18N.PL)) fresh[k] = v; I18N.add(null, fresh); } } catch (e) { /* English only */ }
  }
  return { REALMS, TIERS, MODS, POOL, ARTIFACTS, DRAGONS, SEASONS, WORDS };
})();
if (typeof module !== "undefined") module.exports = NCENDDATA;
