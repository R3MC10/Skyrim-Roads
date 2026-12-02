/* compdata.js: the new campaign's companions, as data (hidden behind CAMPAIGN2.on). [OURS]
   The real roster comes from the campaign design doc (CAMPAIGN2.md). These three SAMPLES prove every feature:
   recruit by quest / hidden in the world / rescue / rival first, banter of every kind, interjections, cross-player pairs,
   a personal saga with a unique ability and unique gear. Copy one to make a new companion.

   ---- COMPANION SHAPE (every text is { en, pl }; lists are lists of those) ----
   COMPDATA.add({
     id, name, short (first name used in banter), race, sex: "m"|"f", arch (followers2.js ARCH id), cap (level cap),
     hp, dmg, kit: [item ids], personality, humour: [lines],
     likes / hates: { tag: 1-2 }   (followerbonds.js TAGS: kind cruel theft brave careful pious magic daedra law crime
                                    killer empire storm beast greed nature), yes / no: [lines] (said on approve / disapprove),
     recruit: { how: "quest"|"hidden"|"rescue"|"rival", place, need?: cond (dialogue2.js), dlg: talk id, hint: text },
       quest  = the talk appears once `need` is true (a story flag);  hidden = at a wild place, found by going there;
       rescue = at a dungeon, after you clear it;  rival = meets you as a rival first (duel check in the talk).
     banter: { road, town, inn, camp, win, lose, loot, gold, kill: { undead|troll|bandit|beast|dragon|vampire|spriggan|
               falmer|dwemer|forsworn|demon: [...] }, weather: { snow|rain|storm|fog|clear: [...] }, place: { "Whiterun": [...] },
               choice: { tag: [...] } },
     interject: [{ tags: ["bribe"], talk?: "talk id", line, opt?: dialogue2 option }],   // they speak up in dialogue2 talks
     pairs: { otherCompanionId: [[myLine, theirReply], ...] },                          // co-op: companions talk to each other
     saga: { title, at: loyalty needed to open, stages: [{ kind: "go"|"clear"|"talk"|"loyal", place?, dlg?, n?, obj, text }],
             ability: { name, type: strike|volley|bleed|heal|guard, val, desc }, gear?: { id, item: D.ITEMS entry } },
     keepsake?: trinket id | { id: "tk_…", name, desc, value, pfx, on }   (a TRINKETS keepsake, given when the saga ends)
   });
   The bible's shape (CAMPAIGN2.md §15.3: archetype, recruit {quest|place+hidden|rescue|rivalFirst}, saga: [quest ids],
   ability {id, unlock}, keepsake, banter {road, places, jokes, pairs: {B: [{en, pl, reply}]}}, interject {talkId: line})
   goes through COMPANIONS.def(id, spec), which converts it to this. */
const COMPDATA = (() => {
  const LIST = [];
  const BY = {};
  function add(c) { LIST.push(c); BY[c.id] = c; return c; }
  const t = (en, pl) => ({ en, pl });

  add({
    id: "nc_veteran", name: t("Sample: Grumpy Veteran", "Próbka: Zrzędliwy Weteran"), short: t("Veteran", "Weteran"),
    race: "nord", sex: "m", arch: "warrior", cap: 50, hp: 170, dmg: 12, kit: ["steel_sword", "steel_shield", "steel_armor"],
    personality: t("An old shield-man who has seen too many wars and complains about all of them.", "Stary tarczownik, który widział za dużo wojen i na każdą narzeka."),
    humour: [t("Back in my day, bandits had manners.", "Za moich czasów bandyci mieli maniery."), t("My knees predict snow. My knees are never wrong.", "Moje kolana przepowiadają śnieg. Kolana nigdy się nie mylą.")],
    likes: { brave: 2, law: 1, kind: 1 }, hates: { theft: 2, careful: 1, daedra: 2 },
    yes: [t("Hmph. Good.", "Hmph. Dobrze."), t("That's how it's done.", "Tak to się robi.")], no: [t("I've seen better from recruits.", "Rekruci robili to lepiej."), t("Don't do that again.", "Nie rób tego więcej.")],
    recruit: { how: "quest", place: "Whiterun", need: { flag: "nc_sample_quest" }, dlg: "nc_veteran_meet",
      hint: t("An old soldier waits at the Bannered Mare. Someone said he asked about you.", "Stary żołnierz czeka w Gospodzie pod Chorągwią. Podobno o ciebie pytał.") },
    banter: {
      road: [t("Keep your shield up. The road doesn't care how tired you are.", "Tarcza w górę. Drogę nie obchodzi, jak bardzo jesteś {g:zmęczony|zmęczona}."), t("We marched this road in the war. Fewer potholes back then.", "Szliśmy tą drogą na wojnie. Było mniej dziur.")],
      town: [t("Too many people. Too many pockets.", "Za dużo ludzi. Za dużo kieszeni.")],
      inn: [t("Mead. Then sleep. Then more mead.", "Miód. Potem sen. Potem więcej miodu.")],
      camp: [t("I'll take first watch. I don't sleep much anyway.", "Wezmę pierwszą wartę. I tak mało śpię.")],
      win: [t("Still breathing. Good.", "Dalej oddychamy. Dobrze.")], lose: [t("Get up. Nobody's carrying you.", "Wstawaj. Nikt cię nie poniesie.")],
      loot: [t("Take the good stuff. Leave the rusty junk.", "Bierz dobre rzeczy. Rdzawy złom zostaw.")], gold: [t("Gold won't keep you warm. Buy furs.", "Złoto cię nie ogrzeje. Kup futra.")],
      kill: { undead: [t("Stay down this time.", "Tym razem leż.")], troll: [t("Trolls. Always trolls.", "Trolle. Zawsze trolle.")], bandit: [t("Amateurs.", "Amatorzy.")] },
      weather: { snow: [t("Told you. The knees know.", "Mówiłem. Kolana wiedzą.")], rain: [t("Rust weather.", "Pogoda dla rdzy.")] },
      place: { Whiterun: [t("Whiterun. I swore an oath here once. Long story.", "Biała Grań. Kiedyś złożyłem tu przysięgę. Długa historia.")] },
      choice: { theft: [t("A thief. Wonderful.", "Złodziej. Cudownie.")], kind: [t("Soft heart. Hard world. Still... good.", "Miękkie serce. Twardy świat. Ale... dobrze.")] },
    },
    interject: [
      { tags: ["bribe"], line: t("Don't pay this crook. Let me talk to him.", "Nie płać temu oszustowi. Daj, ja z nim pogadam."),
        opt: { text: t("[Veteran] Let him handle it", "[Weteran] Niech on to załatwi"), check: { skill: "One-Handed", dc: 30, kind: "intimidate" }, okDo: [{ gold: 25 }, { loyal: ["nc_veteran", 3] }], go: null, end: true } },
      { tags: ["war"], line: t("I was there. It wasn't glorious.", "Byłem tam. Nie było w tym chwały.") },
    ],
    pairs: { nc_bard: [[t("Can you sing something without lies in it?", "Umiesz zaśpiewać coś bez kłamstw?"), t("Then it wouldn't be a song, old man.", "To nie byłaby piosenka, staruszku.")]],
      nc_rival: [[t("You fight like you're angry at the air.", "Walczysz, jakbyś był zły na powietrze."), t("I AM angry at the air.", "BO JESTEM zły na powietrze.")]] },
    saga: { title: t("The Last Oath", "Ostatnia przysięga"), at: 60,
      stages: [
        { kind: "go", place: "Whiterun", obj: t("Go with the Veteran to Whiterun's old barracks.", "Idź z Weteranem do starych koszar w Białej Grani."), text: t("He wants to see the names on the wall.", "Chce zobaczyć imiona na ścianie.") },
        { kind: "talk", dlg: "nc_veteran_saga", obj: t("Hear him out.", "Wysłuchaj go."), text: t("He has something to say.", "Ma ci coś do powiedzenia.") },
        { kind: "clear", place: "Bleak Falls Barrow", obj: t("Clear Bleak Falls Barrow to recover his old shield.", "Oczyść Kurhan pod Urwiskiem i odzyskaj jego starą tarczę."), text: t("His shield is down there.", "Jego tarcza jest tam na dole.") },
      ],
      ability: { name: t("Shield Wall", "Mur Tarcz"), type: "guard", val: 0.2, desc: t("steps in front of you and you heal a fifth of your health", "staje przed tobą, a ty leczysz piątą część zdrowia") },
      gear: { id: "nc_veteran_shield", item: { name: "Veteran's Oath-Shield", pl: "Tarcza Przysięgi Weterana", slot: "shield", type: "heavy", armor: 30, weight: 12, value: 700 } } },
    /* keepsake: a trinket (trinkets.js, cat "keepsake") given when the saga ends; a string = an id defined elsewhere */
    keepsake: { id: "tk_nc_veteran_medal", name: t("Keepsake: Old War Medal (sample)", "Pamiątka: Stary medal wojenny (próbka)"), desc: t("Dented. He says it still counts.", "Wgnieciony. Mówi, że wciąż się liczy."),
      value: 150, pfx: [["in", -0.03]] },
  });

  add({
    id: "nc_bard", name: t("Sample: Funny Bard", "Próbka: Zabawna Bardka"), short: t("Bard", "Bardka"),
    race: "breton", sex: "f", arch: "thief", cap: 45, hp: 120, dmg: 10, kit: ["iron_dagger", "leather_armor"],
    personality: t("A wandering bard who turns every disaster into a song, usually while it is still happening.", "Wędrowna bardka, która z każdej katastrofy robi piosenkę, zwykle jeszcze w trakcie."),
    humour: [t("I'm writing a ballad about you. It's mostly about your hair.", "Piszę o tobie balladę. Głównie o twoich włosach."), t("Rhyme for 'troll'? 'Hole'. As in, run back into one.", "Rym do 'troll'? 'Dół'. Jak w: uciekajmy w dół.")],
    likes: { kind: 1, greed: 1, careful: 1, magic: 1 }, hates: { cruel: 2, killer: 2 },
    yes: [t("That's going in the song!", "To idzie do piosenki!")], no: [t("I'm leaving that verse out.", "Tę zwrotkę pominę.")],
    recruit: { how: "hidden", place: "Riverwood", dlg: "nc_bard_meet", hint: t("Somebody is singing badly near Riverwood.", "Ktoś fałszuje w okolicach Rzecznej Puszczy.") },
    banter: {
      road: [t("Walking songs make the road shorter. Scientifically.", "Piosenki do marszu skracają drogę. Naukowo potwierdzone.")], town: [t("A crowd! An audience! Hold my lute.", "Tłum! Publiczność! Potrzymaj lutnię.")],
      inn: [t("Free drinks if I play. Free bruises if I play badly.", "Darmowe piwo, jeśli gram. Darmowe siniaki, jeśli gram źle.")], camp: [t("Campfire, stars, a terrible singer. Perfect night.", "Ognisko, gwiazdy, okropna śpiewaczka. Idealna noc.")],
      win: [t("Bravo! Encore! ...Please no encore.", "Brawo! Bis! ...Proszę, bez bisu.")], lose: [t("That verse ends badly.", "Ta zwrotka kończy się źle.")],
      loot: [t("Ooh, shiny. Can I hold it? I won't sell it. Probably.", "Ooo, błyszczy. Mogę potrzymać? Nie sprzedam. Chyba.")], gold: [t("Gold! Now I can afford new strings.", "Złoto! Stać mnie na nowe struny.")],
      kill: { beast: [t("Sorry, wolfie.", "Wybacz, wilczku.")], dragon: [t("A DRAGON. Nobody will believe this song.", "SMOK. Nikt nie uwierzy w tę piosenkę.")] },
      weather: { rain: [t("Rain ruins my lute and my hair. In that order.", "Deszcz niszczy mi lutnię i włosy. W tej kolejności.")], storm: [t("Thunder is just the gods drumming badly.", "Grzmot to po prostu bogowie, którzy źle bębnią.")] },
      place: { Riverwood: [t("Home of my first booing.", "Tu mnie pierwszy raz wygwizdali.")] },
      choice: { cruel: [t("I'm not writing that down.", "Tego nie zapiszę.")] },
    },
    interject: [{ tags: ["town"], line: t("Let me charm them. I'm very charming. Ask anyone.", "Pozwól mi ich oczarować. Jestem bardzo czarująca. Zapytaj kogokolwiek."),
      opt: { text: t("[Bard] Let her sing to them", "[Bardka] Niech im zaśpiewa"), check: { skill: "Speech", dc: 35, kind: "persuade" }, okDo: [{ loyal: ["nc_bard", 2] }], end: true } }],
    pairs: { nc_veteran: [[t("Old man, smile once. For the song.", "Staruszku, uśmiechnij się raz. Dla piosenki."), t("No.", "Nie.")]],
      nc_rival: [[t("Your sword has a name? Mine's called Lute.", "Twój miecz ma imię? Mój nazywa się Lutnia."), t("That's not a sword.", "To nie jest miecz.")]] },
    saga: { title: t("The Stolen Song", "Skradziona piosenka"), at: 55,
      stages: [
        { kind: "loyal", n: 55, obj: t("Earn the Bard's trust.", "Zdobądź zaufanie Bardki."), text: t("She's hiding something.", "Coś ukrywa.") },
        { kind: "go", place: "Solitude", obj: t("Go with the Bard to Solitude.", "Idź z Bardką do Samotni."), text: t("Someone there stole her song.", "Ktoś tam ukradł jej piosenkę.") },
        { kind: "talk", dlg: "nc_bard_saga", obj: t("Confront the song thief.", "Rozmów się ze złodziejem piosenki."), text: t("Words, or worse.", "Słowa albo coś gorszego.") },
      ],
      ability: { name: t("Rousing Verse", "Porywająca zwrotka"), type: "heal", val: 0.15, desc: t("a song that gives you back some health", "pieśń, która oddaje ci trochę zdrowia") },
      gear: { id: "nc_bard_lute", item: { name: "Lute of the Stolen Song", pl: "Lutnia Skradzionej Piosenki", slot: "weapon", hands: 1, skill: "One-Handed", damage: 9, weight: 4, value: 500 } } },
  });

  add({
    id: "nc_rival", name: t("Sample: Proud Rival", "Próbka: Dumny Rywal"), short: t("Rival", "Rywal"),
    race: "redguard", sex: "m", arch: "twohand", cap: 50, hp: 175, dmg: 13, kit: ["iron_greatsword", "iron_armor"],
    personality: t("A sellsword who thinks he is the best fighter in the north and wants to prove it on you.", "Najemnik, który uważa się za najlepszego wojownika północy i chce to udowodnić na tobie."),
    humour: [t("I'd let you win, but I'm bad at pretending.", "Dałbym ci wygrać, ale nie umiem udawać.")],
    likes: { brave: 2, greed: 1 }, hates: { careful: 2, kind: 1 },
    yes: [t("Not bad. Not as good as me, but not bad.", "Nieźle. Nie tak dobrze jak ja, ale nieźle.")], no: [t("Weak.", "Słabo.")],
    recruit: { how: "rival", place: "Falkreath", dlg: "nc_rival_meet", hint: t("A loud sellsword in Falkreath challenges anyone who walks by.", "Głośny najemnik w Falkrecie wyzywa każdego przechodnia.") },
    banter: {
      road: [t("Race you to the next milestone. Loser carries the pack.", "Ścigamy się do następnego kamienia. Przegrany niesie plecak.")], town: [t("Look at them staring. They know a champion.", "Patrz, jak się gapią. Poznają mistrza.")],
      win: [t("I counted. I got more.", "Liczyłem. Ja miałem więcej.")], lose: [t("That didn't count.", "To się nie liczy.")],
      kill: { troll: [t("Trolls are slow. Like you, before you met me.", "Trolle są wolne. Jak ty, zanim mnie poznałeś.")], bandit: [t("Too easy.", "Za łatwo.")] },
      weather: { fog: [t("Fog. Good. They won't see me coming.", "Mgła. Dobrze. Nie zobaczą, jak nadchodzę.")] },
      choice: { careful: [t("Running? Seriously?", "Uciekasz? Serio?")] },
    },
    interject: [{ tags: ["duel", "crime"], line: t("Let's settle it with steel.", "Rozstrzygnijmy to stalą."),
      opt: { text: t("[Rival] Let him fight them", "[Rywal] Niech on walczy"), check: { skill: "Two-Handed", dc: 40, kind: "intimidate" }, okDo: [{ loyal: ["nc_rival", 3] }], end: true } }],
    pairs: { nc_veteran: [[t("Old man, tell me the war stories again. The ones where you lost.", "Staruszku, opowiedz znowu o wojnie. Te historie, gdzie przegrałeś."), t("All of them, boy. All of them.", "Wszystkie, chłopcze. Wszystkie.")]] },
    saga: { title: t("Second Best", "Drugi najlepszy"), at: 60,
      stages: [
        { kind: "go", place: "Riften", obj: t("Go with the Rival to Riften's arena pit.", "Idź z Rywalem do areny w Pękninie."), text: t("The one man who beat him lives there.", "Mieszka tam jedyny, który go pokonał.") },
        { kind: "talk", dlg: "nc_rival_saga", obj: t("Watch the rematch.", "Obejrzyj rewanż."), text: t("He's nervous. He'd never say so.", "Denerwuje się. Nigdy by tego nie powiedział.") },
      ],
      ability: { name: t("Champion's Swing", "Zamach Mistrza"), type: "strike", val: 1.8, desc: t("a huge swing at 1.8 times his hit", "potężny zamach za 1,8 jego ciosu") },
      gear: { id: "nc_rival_blade", item: { name: "Rival's Greatsword", pl: "Wielki miecz Rywala", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 21, weight: 18, value: 750 } } },
  });

  return { LIST, BY, add, t };
})();
if (typeof module !== "undefined") module.exports = COMPDATA;
