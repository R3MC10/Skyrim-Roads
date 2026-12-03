/* nc_side_act1.js: Act I side quests, Whiterun and Falkreath (CAMPAIGN2.md §10.3). [OURS] Hidden behind CAMPAIGN2.
   Rules (§10.1): one surprise minimum, no fetch quests, rewards that matter, about one in three comes back later (↺ noted),
   short lines, English and Polish side by side.
   - The Widow's Ring (Riverwood; from Act I step 3): she was married to a Smiler, and loved him. ↺ he returns in Act II.
   - Two Sons (Whiterun; from Act I step 7): the real son, found in a gate, doesn't want to come back. ↺ a letter from inside.
   - The Honest Guard (Whiterun): a guard who can't lie, because a Tallyman bought it from him. He doesn't want it back.
   - Fort Greymoor's Ghost (after the Wardens' oath): a Warden still on duty, keeping a gate shut by standing on it. ↺
   - Ten Graves, Nine Bodies (Falkreath; from Act I step 11): the extra grave is yours.
   - The Silent Mill (Half-Moon Mill): a wheel turning with no water, and a thing with no face turning it (first Blank). */
(() => {
  const t = NCQ.t, F = NCQ.foe;
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title) => ({ name, title });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const go = (id) => ({ fn: (S) => NCQ.start(S, id) });

  // ---------------------------------------------------------------- items and trinkets
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_masq_shoes: { name: "Masquerade Shoes", slot: "feet", type: "light", armor: 8, weight: 1, value: 650, unique: true, desc: "Grey silk. They still want to dance.", aenchant: { key: "skill:Sneak", mag: 12, name: "Fortify Sneak" } },
    nc_watch_shield: { name: "Watchman's Shield", slot: "shield", type: "heavy", armor: 26, weight: 10, value: 900, unique: true, desc: "Forty years of standing still, hammered into oak and iron.", aenchant: { key: "skill:Blocking", mag: 12, name: "Fortify Block" } },
    nc_funeral_shroud: { name: "Funeral Shroud", slot: "chest", type: "light", armor: 20, weight: 4, value: 800, unique: true, desc: "Meant for your own grave. It fits perfectly.", aenchant: { key: "skill:Sneak", mag: 15, name: "Fortify Sneak" } },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_two_cups", name: "Keepsake: The Second Cup", cat: "keepsake", value: 300, desc: "Hilde's second cup. Somebody still drinks from it.",
      pfx: [["enctalk", 0.06, {}]], on: [{ ev: "heal", do: { heal: 6 }, say: "it's warm, like someone's waiting" }] });
    TRINKETS.define({ id: "tk_nc_liars_bead", name: "Keepsake: Brandr's Bead", cat: "keepsake", value: 350, desc: "A guard's ability to lie, in one abacus bead. He didn't want it back.",
      pfx: [["bribe", 0.1, {}], ["enctalk", 0.06, {}]] });
    TRINKETS.define({ id: "tk_nc_silent_grindstone", name: "Trophy: Silent Grindstone", cat: "trophy", value: 420, desc: "It sharpens without a sound. Nobody remembers who carved it.",
      pfx: [["temper", 1, {}], ["hide", 0.05, {}]], on: [{ ev: "hit", ch: 0.12, do: { bleed: 3 }, say: "a silent edge" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Masquerade Shoes": "Buty z Maskarady", "Grey silk. They still want to dance.": "Szary jedwab. Wciąż chcą tańczyć.",
    "Watchman's Shield": "Tarcza Wartownika", "Forty years of standing still, hammered into oak and iron.": "Czterdzieści lat stania w miejscu, wykute w dębie i żelazie.",
    "Funeral Shroud": "Całun pogrzebowy", "Meant for your own grave. It fits perfectly.": "Przeznaczony do twojego własnego grobu. Leży idealnie.",
    "Keepsake: The Second Cup": "Pamiątka: Drugi kubek", "Hilde's second cup. Somebody still drinks from it.": "Drugi kubek Hilde. Ktoś wciąż z niego pije.", "it's warm, like someone's waiting": "jest ciepły, jakby ktoś czekał",
    "Keepsake: Brandr's Bead": "Pamiątka: Koralik Brandra", "A guard's ability to lie, in one abacus bead. He didn't want it back.": "Zdolność strażnika do kłamania w jednym koraliku liczydła. Nie chciał jej z powrotem.",
    "Trophy: Silent Grindstone": "Trofeum: Cicha osełka", "It sharpens without a sound. Nobody remembers who carved it.": "Ostrzy bez dźwięku. Nikt nie pamięta, kto ją wyrzeźbił.", "a silent edge": "ciche ostrze",
  });

  // ---------------------------------------------------------------- 1. The Widow's Ring
  R("nc_sqw_1", { who: who(t("Hilde", "Hilde"), t("weaver, Riverwood", "tkaczka, Rzeczna Puszcza")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("Since you brought that ring I keep finding things. Men's boots by my door. A second cup, still warm.", "Odkąd przyniesiono tę obrączkę, wciąż coś znajduję. Męskie buty przy drzwiach. Drugi kubek, jeszcze ciepły."), opts: [
      { text: t("Has anyone been inside?", "Ktoś tu wchodził?"), go: "b" },
      { text: t("[Sneak] Check the snow under the window.", "[Skradanie] Sprawdź śnieg pod oknem."), check: { skill: "Sneak", dc: 20 }, ok: "tracks", fail: "b" } ] },
    tracks: { say: t("Big boots. They come to the door every night, stand there, and go away again.", "Duże buty. Co noc podchodzą do drzwi, stoją i odchodzą."), opts: [end("I'll wait by your door tonight.", "Zaczekam dziś w nocy pod twoimi drzwiami.", { do: [{ flag: "nc_sqw_wait" }] })] },
    b: { say: t("The door's always bolted. But the bread I bake is always gone by morning, and I don't eat bread.", "Drzwi zawsze są zaryglowane. Ale chleb, który piekę, rano zawsze znika, a ja chleba nie jem."), opts: [end("I'll wait by your door tonight.", "Zaczekam dziś w nocy pod twoimi drzwiami.", { do: [{ flag: "nc_sqw_wait" }] })] },
  } });
  R("nc_sqw_2", { who: who(t("A man at Hilde's door", "Mężczyzna pod drzwiami Hilde"), t("no name he's sure of", "bez imienia, którego byłby pewien")), party: true, tags: ["kind", "daedra"], start: "a", nodes: {
    a: { say: t("Don't. Please. I only came to see if the fire's lit.", "Nie. Proszę. Przyszedłem tylko zobaczyć, czy pali się ogień."), opts: [
      { text: t("You're a Smiler.", "Jesteś Uśmiechaczem."), go: "b" },
      { text: t("[Speech] Who are you to her?", "[Retoryka] Kim dla niej jesteś?"), check: { skill: "Speech", dc: 25 }, ok: "c", fail: "b" } ] },
    b: { say: t("I took a face nobody was looking at. Then she looked. Every morning, for six years.", "Wziąłem twarz, na którą nikt nie patrzył. A potem ona spojrzała. Co rano, przez sześć lat."), opts: [{ text: t("Then the gate took her memory of you.", "A potem wyrwa zabrała jej wspomnienie o tobie."), go: "c" }] },
    c: { say: t("When you closed the gate, it took me out of her head. I'm still here. She isn't, not for me.", "Kiedy zamknięto wyrwę, wyjęło mnie to z jej głowy. Ja wciąż tu jestem. Ona już nie, nie dla mnie."), opts: [
      end("Knock. Let her decide.", "Zapukaj. Niech ona zdecyduje.", { do: [{ flag: "nc_sqw_stay" }, { flag: "nc_sqw_end" }] }),
      end("Go. She deserves to know what you are first.", "Idź. Najpierw powinna wiedzieć, kim jesteś.", { do: [{ flag: "nc_sqw_truth" }, { flag: "nc_sqw_end" }] }) ] },
  } });
  NCQ.add("nc_sq_widow", {
    name: t("The Widow's Ring", "Pierścień wdowy"), giver: t("Hilde, Riverwood", "Hilde, Rzeczna Puszcza"), rec: [4, 4],
    stages: [
      { title: t("Two Cups", "Dwa kubki"), text: t("Hilde has been finding strange things at home since the ring came back. Ask her what.", "Odkąd obrączka wróciła, Hilde znajduje w domu dziwne rzeczy. Zapytaj ją o nie."),
        obj: { talk: "Riverwood", label: t("Talk to Hilde", "Porozmawiaj z Hilde"), dlg: "nc_sqw_1", done: "nc_sqw_wait" }, reward: { gold: 20 } },
      { title: t("The Husband at the Door", "Mąż pod drzwiami"), night: true, text: t("Wait by Hilde's door after dark and see who comes.", "Zaczekaj po zmroku pod drzwiami Hilde i zobacz, kto przyjdzie."),
        obj: { talk: "Riverwood", label: t("Wait by Hilde's door", "Czekaj pod drzwiami Hilde"), dlg: "nc_sqw_2", done: "nc_sqw_end" }, reward: { gold: 80, items: ["tk_nc_two_cups"] } },
    ],
  });

  // ---------------------------------------------------------------- 2. Two Sons
  R("nc_sqt_1", { who: who(t("Aldis", "Aldis"), t("innkeeper, the Drunken Huntsman", "karczmarz, Pijany Jeleń")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("That thing said my boy is dancing somewhere. I'd know if he were dead. Find him.", "To coś powiedziało, że mój chłopak gdzieś tańczy. Wiedziałbym, gdyby nie żył. Znajdź go."), opts: [
      { text: t("Where would he go?", "Dokąd mógłby pójść?"), go: "b" } ] },
    b: { say: t("Travellers say there's music at Gjukar's Monument at night. Old stones, no people. And music.", "Podróżni mówią, że nocą przy Pomniku Gjukara gra muzyka. Stare kamienie, żadnych ludzi. I muzyka."), opts: [end("I'll go.", "Pójdę.", { do: [{ flag: "nc_sqt_ask" }] })] },
  } });
  R("nc_sqt_2", { who: who(t("Eirik", "Eirik"), t("the real one", "ten prawdziwy")), party: true, tags: ["kind"], start: "a", nodes: {
    a: { say: t("Oh! Are you here to dance? Everyone's welcome. Well, everyone nobody misses.", "Och! Też przychodzisz tańczyć? Każdy jest mile widziany. No, każdy, za kim nikt nie tęskni."), opts: [
      { text: t("Your father misses you.", "Twój ojciec za tobą tęskni."), go: "b" } ] },
    b: { say: t("Up there I'm the boy who wipes tables. Down here, everyone sees me. I'm not going back.", "Tam na górze jestem chłopakiem, który wyciera stoły. Tutaj wszyscy mnie widzą. Nie wracam."), opts: [
      { text: t("[Speech] One night home. Then decide.", "[Retoryka] Jedna noc w domu. Potem zdecydujesz."), check: { skill: "Speech", dc: 35 }, ok: "home", fail: "letter" },
      { text: t("Then write to him. Tonight.", "To do niego napisz. Dziś."), go: "letter" } ] },
    home: { say: t("...One night. But I'm keeping the shoes. And you keep a pair too, so you can come back for me.", "...Jedna noc. Ale buty zostawiam sobie. A ty też weź parę, żeby móc po mnie wrócić."), do: [{ flag: "nc_sqt_home" }, { flag: "nc_sqt_end" }], opts: [end("Deal.", "Umowa.")] },
    letter: { say: t("He writes three lines, then a fourth: \"I'm happy, Da.\" He gives you his spare dancing shoes, for the road.", "Pisze trzy linijki, potem czwartą: „Jestem szczęśliwy, tato”. Daje ci zapasowe buty do tańca, na drogę."), do: [{ flag: "nc_sqt_letter" }, { flag: "nc_sqt_end" }], opts: [end("I'll deliver it.", "Doręczę go.")] },
  } });
  NCQ.add("nc_sq_twosons", {
    name: t("Two Sons", "Dwóch synów"), giver: t("Aldis, Whiterun", "Aldis, Biała Grań"), rec: [6, 6, 7],
    stages: [
      { title: t("The Chair Kept Warm", "Krzesło trzymane w cieple"), text: t("Aldis, the innkeeper of the Drunken Huntsman in Whiterun, wants his real son back. Hear him out.", "Aldis, karczmarz Pijanego Jelenia w Białej Grani, chce odzyskać prawdziwego syna. Wysłuchaj go."),
        obj: { talk: "Whiterun", label: t("Talk to Aldis", "Porozmawiaj z Aldisem"), dlg: "nc_sqt_1", done: "nc_sqt_ask" }, reward: { gold: 20 } },
      { title: t("Music on the Wind", "Muzyka na wietrze"), text: t("Find the music at Gjukar's Monument. Something there doesn't want guests.", "Znajdź muzykę przy Pomniku Gjukara. Coś tam nie chce gości."),
        obj: { talk: "Gjukar's Monument", label: t("Follow the music", "Idź za muzyką"), fight: F(t("Masked revellers", "Zamaskowani biesiadnicy"), 150, 13, ["demon", "humanoid"], { hollow: "masked_knight" }),
          win: t("Past the revellers, a small ballroom inside the old stones. A young man is dancing alone, and he's never looked happier.", "Za biesiadnikami, w starych kamieniach, mała sala balowa. Młody mężczyzna tańczy sam i nigdy nie wyglądał na szczęśliwszego.") }, reward: { gold: 60 } },
      { title: t("The Dance That Never Ends", "Taniec, który się nie kończy"), text: t("Talk to Eirik. The real one.", "Porozmawiaj z Eirikiem. Tym prawdziwym."),
        obj: { talk: "Gjukar's Monument", label: t("Talk to Eirik", "Porozmawiaj z Eirikiem"), dlg: "nc_sqt_2", done: "nc_sqt_end" }, reward: { gold: 120, items: ["nc_masq_shoes"] } },
    ],
  });

  // ---------------------------------------------------------------- 3. The Honest Guard
  R("nc_sqh_hook", { who: who(t("Brandr", "Brandr"), t("Whiterun guard", "strażnik Białej Grani")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("Don't bother with a bribe. I can't take one. I can't even lie about not wanting it.", "Nie próbuj mnie przekupić. Nie mogę wziąć łapówki. Nie umiem nawet skłamać, że jej nie chcę."), opts: [
      { text: t("Since when?", "Od kiedy?"), go: "b" } ] },
    b: { say: t("Since a polite man with an abacus bought me a drink at the meadery. He said he was only collecting.", "Odkąd uprzejmy pan z liczydłem postawił mi kufel w miodosytni. Mówił, że tylko pobiera."), opts: [
      end("I'll find your abacus man.", "Znajdę tego pana z liczydłem.", { do: [go("nc_sq_honest")] }), end("Not my problem.", "To nie mój problem.") ] },
  } });
  R("nc_sqh_2", { who: who(t("Brandr", "Brandr"), t("Whiterun guard", "strażnik Białej Grani")), party: true, tags: ["law"], start: "a", nodes: {
    a: { say: t("That bead. That's me, isn't it? The part that lies.", "Ten koralik. To ja, prawda? Ta część, która kłamie."), opts: [
      { text: t("Take it back.", "Weź go z powrotem."), go: "b" } ] },
    b: { say: t("Funny thing. Three days of only telling the truth, and my wife's never been happier. Keep it.", "Zabawna sprawa. Trzy dni mówienia samej prawdy i moja żona nigdy nie była szczęśliwsza. Zatrzymaj go."), opts: [
      { text: t("[Speech] You're sure?", "[Retoryka] Na pewno?"), check: { skill: "Speech", dc: 15 }, ok: "c", fail: "c" } ] },
    c: { say: t("No. But I can't lie about it, can I? Come by the gate any time. You'll get an honest price.", "Nie. Ale nie umiem o tym skłamać, prawda? Wpadaj pod bramę, kiedy chcesz. Dostaniesz uczciwą cenę."), do: [{ flag: "nc_sqh_end" }, { flag: "nc_guard_friend" }, { xp: ["Speech", 40] }], opts: [end("Stay honest, Brandr.", "Bądź uczciwy, Brandrze.")] },
  } });
  NCQ.add("nc_sq_honest", {
    name: t("The Honest Guard", "Uczciwy strażnik"), giver: t("Brandr, Whiterun", "Brandr, Biała Grań"), rec: [6, 6],
    hook: { place: "Whiterun", dlg: "nc_sqh_hook", need: { flag: "nc_act1:0" }, lead: t("A Whiterun guard has stopped taking bribes. The other guards think he's ill.", "Strażnik w Białej Grani przestał brać łapówki. Pozostali myślą, że choruje.") },
    stages: [
      { title: t("The Man With the Abacus", "Człowiek z liczydłem"), text: t("Brandr met a polite stranger with an abacus at Honningbrew Meadery. Find him.", "Brandr spotkał w Miodosytni Złoty Plaster uprzejmego nieznajomego z liczydłem. Znajdź go."),
        obj: { talk: "Honningbrew Meadery", label: t("Look for the man with the abacus", "Szukaj człowieka z liczydłem"), fight: F(t("Tallyman", "Rachmistrz"), 150, 13, ["demon", "humanoid"], { hollow: "tallyman", text: t("A polite man with an abacus. \"Just collecting. You won't miss it.\"", "Uprzejmy pan z liczydłem. „Tylko pobieram. Nie zauważysz braku.”") }),
          win: t("The abacus spills. Every bead is a small sound: a laugh, a lullaby, a lie. One of them sounds like Brandr.", "Liczydło się rozsypuje. Każdy koralik to mały dźwięk: śmiech, kołysanka, kłamstwo. Jeden brzmi jak Brandr.") }, reward: { gold: 70 } },
      { title: t("A Lie Returned", "Zwrócone kłamstwo"), text: t("Bring Brandr his bead.", "Zanieś Brandrowi jego koralik."),
        obj: { talk: "Whiterun", label: t("Talk to Brandr", "Porozmawiaj z Brandrem"), dlg: "nc_sqh_2", done: "nc_sqh_end" }, reward: { gold: 60, items: ["tk_nc_liars_bead"] } },
    ],
  });

  // ---------------------------------------------------------------- 4. Fort Greymoor's Ghost
  R("nc_sqg_hook", { who: who(t("Warden Ylva", "Strażniczka Ylva"), t("Fort Greymoor", "Fort Szara Przystań")), party: true, tags: ["brave"], start: "a", nodes: {
    a: { say: t("There's a cold spot in the cellar. A man in old Warden colours, standing on one flagstone. He won't move.", "W piwnicy jest zimne miejsce. Mężczyzna w starych barwach Strażników stoi na jednej płycie. Nie rusza się."), opts: [
      end("I'll go down after dark.", "Zejdę tam po zmroku.", { do: [go("nc_sq_ghost")] }), end("Leave him be.", "Zostawcie go w spokoju.") ] },
  } });
  R("nc_sqg_1", { who: who(t("Hallvard", "Hallvard"), t("Warden, forty years on duty", "Strażnik, czterdzieści lat na posterunku")), party: true, tags: ["brave", "undead"], start: "a", nodes: {
    a: { say: t("Don't step on the next stone. Forty years I've stood here. There's a door under this one.", "Nie stawaj na sąsiedniej płycie. Stoję tu od czterdziestu lat. Pod tą są drzwi."), opts: [
      { text: t("If you step off?", "A jeśli zejdziesz?"), go: "b" },
      { text: t("[Restoration] You're dead, Hallvard. You can rest.", "[Przywracanie] Nie żyjesz, Hallvardzie. Możesz odpocząć."), check: { skill: "Restoration", dc: 30 }, ok: "c", fail: "b" } ] },
    b: { say: t("It opens. It always opens. Somebody has to stand on it.", "Otwierają się. Zawsze się otwierają. Ktoś musi na nich stać."), opts: [{ text: t("Then let me close it properly.", "To pozwól mi zamknąć je porządnie."), go: "c" }] },
    c: { say: t("...Dead, am I. That explains the cold. Fine. When I step off, be ready.", "...Nie żyję, powiadasz. To tłumaczy ten chłód. Dobrze. Kiedy zejdę, bądź {g:gotów|gotowa}."), do: [{ flag: "nc_sqg_ready" }], opts: [end("Step off.", "Zejdź.")] },
  } });
  NCQ.add("nc_sq_ghost", {
    name: t("Fort Greymoor's Ghost", "Duch Fortu Szara Przystań"), giver: t("Warden Ylva, Fort Greymoor", "Strażniczka Ylva, Fort Szara Przystań"), rec: [8, 8],
    hook: { place: "Fort Greymoor", dlg: "nc_sqg_hook", need: { flag: "nc_wardens" }, lead: t("The Wardens say Fort Greymoor's cellar is haunted. Nobody goes down after dark.", "Strażnicy mówią, że w piwnicy Fortu Szara Przystań straszy. Nikt nie schodzi tam po zmroku.") },
    stages: [
      { title: t("The Man on the Flagstone", "Człowiek na płycie"), night: true, text: t("Go down into the cellar of Fort Greymoor after dark.", "Zejdź po zmroku do piwnicy Fortu Szara Przystań."),
        obj: { talk: "Fort Greymoor", label: t("Go down to the cellar", "Zejdź do piwnicy"), dlg: "nc_sqg_1", done: "nc_sqg_ready" }, reward: { gold: 30 } },
      { title: t("Relief", "Zmiana warty"), text: t("Hallvard steps off the stone. Whatever is under it is coming up.", "Hallvard schodzi z płyty. To, co jest pod nią, wychodzi na górę."),
        obj: { talk: "Fort Greymoor", label: t("Stand ready", "Bądź w gotowości"), fight: F(t("The thing under the flagstone", "To coś spod płyty"), 175, 13, ["demon", "beast"], { hollow: "gnawhound" }),
          win: t("The flagstone settles. Hallvard sighs like a man taking off his boots after a long march, salutes, and fades.", "Płyta osiada. Hallvard wzdycha jak ktoś, kto po długim marszu zdejmuje buty, salutuje i znika.") },
        reward: { gold: 150, items: ["nc_watch_shield"] } },
    ],
  });

  // ---------------------------------------------------------------- 5. Ten Graves, Nine Bodies
  R("nc_sq10_1", { who: who(t("Kolvir", "Kolvir"), t("gravedigger, Falkreath", "grabarz, Falkret")), party: true, tags: ["undead"], start: "a", nodes: {
    a: { say: t("Nine bodies, ten graves. Somebody dug the tenth last night. Nice work, too. Better than mine.", "Dziewięć ciał, dziesięć grobów. Ktoś wykopał dziesiąty zeszłej nocy. Porządna robota. Lepsza niż moja."), opts: [
      { text: t("Whose is it?", "Czyj to grób?"), go: "b" },
      { text: t("[Sneak] Scrape the moss off the stone.", "[Skradanie] Zeskrob mech z kamienia."), check: { skill: "Sneak", dc: 15 }, ok: "c", fail: "b" } ] },
    b: { say: t("Blank headstone. But there's something scratched under the moss. Go on, read it.", "Pusty nagrobek. Ale pod mchem coś wydrapano. No dalej, przeczytaj."), opts: [{ text: t("Read it.", "Przeczytaj."), go: "c" }] },
    c: { say: t("It's your name. Spelled right, too. \"Here lies {hero}. Nobody came.\"", "To twoje imię. I to poprawnie zapisane. „Tu leży {hero}. Nikt nie przyszedł.”"), do: [{ flag: "nc_sq10_read" }], opts: [end("I'll be here tonight.", "Będę tu dziś w nocy.")] },
  } });
  NCQ.add("nc_sq_tengraves", {
    name: t("Ten Graves, Nine Bodies", "Dziesięć grobów, dziewięć ciał"), giver: t("Kolvir, Falkreath", "Kolvir, Falkret"), rec: [9, 10],
    stages: [
      { title: t("The Tenth Grave", "Dziesiąty grób"), text: t("Falkreath's gravedigger has one grave too many. Ask him about it.", "Grabarz z Falkretu ma o jeden grób za dużo. Zapytaj go o to."),
        obj: { talk: "Falkreath", label: t("Talk to the gravedigger", "Porozmawiaj z grabarzem"), dlg: "nc_sq10_1", done: "nc_sq10_read" }, reward: { gold: 20 } },
      { title: t("Your Own Funeral", "Twój własny pogrzeb"), night: true, text: t("Come back after dark. Somebody is holding your funeral.", "Wróć po zmroku. Ktoś wyprawia ci pogrzeb."),
        obj: { talk: "Falkreath", label: t("Go to your funeral", "Idź na swój pogrzeb"), fight: F(t("Mourners with your face", "Żałobnicy z twoją twarzą"), 185, 13, ["demon", "humanoid"], { hollow: "smiler", text: t("Five mourners around an open grave. Every one of them is wearing your face.", "Pięciu żałobników nad otwartym grobem. Każdy nosi twoją twarz.") }),
          win: t("You stand over the empty grave with your name on it. It's a good stone. You almost want to keep it.", "Stoisz nad pustym grobem z twoim imieniem. To dobry kamień. Prawie chce się go zatrzymać.") },
        reward: { gold: 120, items: ["nc_funeral_shroud"] } },
    ],
  });

  // ---------------------------------------------------------------- 6. The Silent Mill
  R("nc_sqm_hook", { who: who(t("Agna", "Agna"), t("miller, Half-Moon Mill", "młynarka, Młyn Półksiężyca")), party: true, tags: ["nature"], start: "a", nodes: {
    a: { say: t("The wheel turns all night. No water in the race, no wind. And the birds won't sing near it.", "Koło kręci się całą noc. W korycie nie ma wody, nie ma wiatru. A ptaki nie śpiewają w pobliżu."), opts: [
      { text: t("Have you seen what turns it?", "Widziałaś, co je kręci?"), go: "b" } ] },
    b: { say: t("I've looked straight at it. Every time I look away, I can't remember what I saw.", "Patrzyłam prosto na to. Za każdym razem, gdy odwracam wzrok, nie pamiętam, co widziałam."), opts: [
      end("I'll look. And I'll remember.", "Popatrzę. I zapamiętam.", { do: [go("nc_sq_silentmill")] }), end("Sounds like a quiet mill. Lucky you.", "Brzmi jak cichy młyn. Masz szczęście.") ] },
  } });
  R("nc_sqm_2", { who: who(t("Agna", "Agna"), t("miller, Half-Moon Mill", "młynarka, Młyn Półksiężyca")), party: true, tags: ["nature"], start: "a", nodes: {
    a: { say: t("The wheel's stopped. Listen: the birds. What was it?", "Koło stanęło. Posłuchaj: ptaki. Co to było?"), opts: [
      { text: t("Something with no face. That's all I remember.", "Coś bez twarzy. Tylko tyle pamiętam."), go: "b" } ] },
    b: { say: t("Then take this. It was on the wheel's axle. It's the only thing it left, and it doesn't make a sound.", "To weź to. Było na osi koła. To jedyne, co po tym zostało, i nie wydaje żadnego dźwięku."), do: [{ flag: "nc_sqm_end" }], opts: [end("Thank you, Agna.", "Dziękuję, Agno.")] },
  } });
  NCQ.add("nc_sq_silentmill", {
    name: t("The Silent Mill", "Cichy młyn"), giver: t("Agna, Half-Moon Mill", "Agna, Młyn Półksiężyca"), rec: [7, 7],
    hook: { place: "Half-Moon Mill", dlg: "nc_sqm_hook", need: { flag: "nc_act1:0" }, lead: t("Half-Moon Mill's wheel turns with no water in the race. The miller has stopped sleeping.", "Koło Młyna Półksiężyca kręci się bez wody w korycie. Młynarka przestała sypiać.") },
    stages: [
      { title: t("Nothing Turns the Wheel", "Nic nie kręci kołem"), text: t("Watch the wheel at Half-Moon Mill. Try to remember what you see.", "Obserwuj koło w Młynie Półksiężyca. Postaraj się zapamiętać, co zobaczysz."),
        obj: { talk: "Half-Moon Mill", label: t("Watch the wheel", "Obserwuj koło"), fight: F(t("???", "???"), 170, 14, ["demon", "humanoid"], { hollow: "blank", text: t("Something stands at the wheel. You look straight at it. You can't say what it looks like.", "Coś stoi przy kole. Patrzysz prosto na to. Nie umiesz powiedzieć, jak wygląda.") }),
          win: t("The thing lets go of the wheel without a sound. When you try to remember its face, there's nothing there to remember.", "To coś puszcza koło bez dźwięku. Gdy próbujesz przypomnieć sobie jego twarz, nie ma czego pamiętać.") }, reward: { gold: 80 } },
      { title: t("The Quiet After", "Cisza potem"), text: t("Tell Agna the wheel is still.", "Powiedz Agnie, że koło stoi."),
        obj: { talk: "Half-Moon Mill", label: t("Talk to Agna", "Porozmawiaj z Agną"), dlg: "nc_sqm_2", done: "nc_sqm_end" }, reward: { gold: 60, items: ["tk_nc_silent_grindstone"] } },
    ],
  });
})();
