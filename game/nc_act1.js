/* nc_act1.js: ACT I of the new campaign, "Ash on the Wind" (CAMPAIGN2.md §6.4). [OURS] Hidden behind CAMPAIGN2.
   One main path, 14 stages, Whiterun · Riverwood · Falkreath. Every step has a small surprise (✦ in the doc); the act ends
   on its twist: the gates were drawn on a map before they opened, in a Nordic hand.
   Built on nc_story.js (NCQ quest lines, talks through dialogue2.js, scenes through scenes.js). English and Polish are
   written side by side; the Polish avoids gendered past forms in lines spoken to the hero (dialogue2 shows them as written).
   Flags (S.nc2f) other content reads: nc1_met_brenna, nc1_brenna_open (Brenna can join), nc1_odalys_open (Odalys can join),
   nc1_ring (the first gate's anchor), nc_wardens (Gate Wardens member), nc1_masq_won (Lady Never beaten), nc_act1_done. */
(() => {
  const t = NCQ.t;
  const F = NCQ.foe;
  const BRENNA = t("Brenna Oakhollow", "Brenna Dębowa Dziupla"), ODALYS = t("Odalys Varn", "Odalys Varn");
  const NM = { brenna: BRENNA, odalys: ODALYS };
  const say = (en, pl) => t(en, pl);
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title, comp) => ({ name, title, comp });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });

  // ---------------------------------------------------------------- foes (names match the gates' Hollowborn, nc_gatedata.js)
  const FOES = {
    knight: F(t("Masked Knight", "Zamaskowany Rycerz"), 330, 22, ["demon", "humanoid", "elite"], { hollow: "masked_knight", boss: true, epithet: "Keeper of the First Gate", text: t("A knight whose mask turns with a click: a new face, a new stance.", "Rycerz, którego maska obraca się z kliknięciem: nowa twarz, nowa postawa.") }),
    smiler: F(t("Smiler", "Uśmiechacz"), 145, 14, ["demon", "humanoid"], { hollow: "smiler", text: t("Old Hjalmar puts his mug down and smiles. A beat too late.", "Stary Hjalmar odstawia kufel i się uśmiecha. O chwilę za późno.") }),
    hounds: F(t("Laughing Hounds", "Śmiejące się Ogary"), 210, 16, ["demon", "beast"], { hollow: "laughing_hound", text: t("Somewhere in the reeds a child calls for its mother. Then it laughs.", "Gdzieś w trzcinach dziecko woła matkę. Potem się śmieje.") }),
    diggers: F(t("Grave-robbing Smilers", "Uśmiechacze-hieny"), 400, 21, ["demon", "humanoid"], { hollow: "smiler", text: t("Three mourners with shovels. Their faces belong to the dead.", "Trzech żałobników z łopatami. Ich twarze należą do zmarłych.") }),
    never: F(t("Lady Never", "Pani Nigdy"), 540, 25, ["demon", "humanoid", "mage", "elite"], { hollow: "smiler", boss: true, text: t("\"You were never invited,\" says the lady in the mirror mask. \"And yet, here you are. Dance.\"", "„Nigdy cię nie zaproszono” — mówi dama w lustrzanej masce. — „A jednak jesteś. Tańcz.”"), epithet: "Herald of Vaskareth" }),
  };

  // ---------------------------------------------------------------- rewards
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_never_mask: { name: "Lady Never's Mirror Mask", slot: "head", type: "light", armor: 14, weight: 2, value: 1600, unique: true, desc: "You see yourself in it. Sometimes you see yourself smiling when you aren't.",
      aenchant: { key: "skill:Speechcraft", mag: 15, name: "Fortify Speech" } },
    nc_warden_lamp: { name: "Warden's Hooded Lantern", slot: "misc", weight: 1, value: 120, desc: "Brass and soot. Brenna says it never lies about doors." },
  });
  if (typeof TRINKETS !== "undefined") TRINKETS.define({ id: "tk_nc_second_smile", name: "Artifact: Mask of the Second Smile", cat: "artifact", owner: "vaskareth", value: 2600,
    desc: "Lady Never's spare face. When a blow would put you down, something smiling takes it for you.",
    on: [{ ev: "turn", if: { hpBelow: 30 }, ch: 0.5, do: { guard: 0.5, healPct: 0.08 }, say: "a decoy smiles and takes the blow" }] });
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Lady Never's Mirror Mask": "Lustrzana maska Pani Nigdy", "You see yourself in it. Sometimes you see yourself smiling when you aren't.": "Widzisz w niej siebie. Czasem uśmiechniętego, choć się nie uśmiechasz.",
    "Warden's Hooded Lantern": "Kapturowa latarnia Strażnika", "Brass and soot. Brenna says it never lies about doors.": "Mosiądz i sadza. Brenna mówi, że nigdy nie kłamie w sprawie drzwi.",
    "Artifact: Mask of the Second Smile": "Artefakt: Maska Drugiego Uśmiechu", "Lady Never's spare face. When a blow would put you down, something smiling takes it for you.": "Zapasowa twarz Pani Nigdy. Gdy cios miałby cię powalić, przyjmuje go za ciebie coś uśmiechniętego.",
    "a decoy smiles and takes the blow": "wabik uśmiecha się i przyjmuje cios", "Gate Warden": "Strażnik Wyrw",
  });

  // ---------------------------------------------------------------- scenes (scenes.js shape)
  const SC = (def) => SCENEHOOK.define({ nc2: true, resume: true, ...def });
  SC({ id: "nc1_letter", title: t("A Letter With No Sender", "List bez nadawcy"), mood: "night", shots: [
    { kind: "still", art: "nc1-letter", paint: "fire", pan: "in", what: "A sealed letter on a traveller's knee by a small campfire; the wax seal glows faintly like an ember",
      lines: [t("No name on the outside. Inside, one line, in a hand you somehow know:", "Z zewnątrz żadnego imienia. W środku jedna linijka, pismem, które jakimś cudem znasz:"),
        t("\"The fire above Riverwood has gone out. Go and see why.\"", "„Ogień nad Rzeczną Puszczą zgasł. Idź i sprawdź, czemu.”")] },
  ] });
  SC({ id: "nc1_gate", title: t("The First Gate", "Pierwsza wyrwa"), mood: "dungeon", shots: [
    { kind: "rig", paint: "night", ground: 0.86, actors: [{ who: "party", x: 0.2, moves: [{ at: 0, dur: 2200, to: 0.36, pose: "walk" }] }, { who: "npc", name: BRENNA, x: 0.74, flip: true, moves: [{ at: 1800, dur: 900, pose: "cast" }] }],
      lines: [t("Brenna lifts her lantern. In the bare cliff below the folly hangs a door, slightly ajar.", "Brenna unosi latarnię. W gołej skale pod ruiną wiszą drzwi, lekko uchylone.")] },
    { kind: "still", art: "gate-vaskareth", paint: "fire", pan: "in", what: "A carved door set into a sheer cliff, ajar, warm candlelight and faint waltz music spilling out onto snow",
      lines: [t("Warm light. Music. Somebody inside is laughing at a joke you can't hear.", "Ciepłe światło. Muzyka. Ktoś w środku śmieje się z żartu, którego nie słyszysz."),
        t("\"Gates close when you take back what holds them open,\" Brenna says. \"Stay close.\"", "„Wyrwy zamykają się, gdy odbierzesz to, co je trzyma” — mówi Brenna. — „Trzymaj się blisko.”")] },
  ] });
  SC({ id: "nc1_masq", title: t("The Masquerade of Ash", "Maskarada Popiołu"), mood: "dungeon", shots: [
    { kind: "still", art: "realm-masquerade", paint: "hall", pan: "out", sfx: "page", what: "Endless grey ballroom under ash chandeliers, masks on every wall, dancers without faces",
      lines: [t("The door opens onto a ballroom that can't fit inside a hill.", "Drzwi otwierają się na salę balową, która nie zmieściłaby się w żadnym wzgórzu."),
        t("Grey chandeliers. Masks on every wall, whispering their owners' names. Hundreds of dancers, and none of them have faces.", "Szare żyrandole. Maski na każdej ścianie szepczą imiona właścicieli. Setki tancerzy i żaden nie ma twarzy.")] },
    { kind: "card", title: t("The Masquerade of Ash", "Maskarada Popiołu"), text: t("Realm of Vaskareth, the Hollow Smile", "Królestwo Vaskaretha, Pustego Uśmiechu") },
  ] });
  SC({ id: "nc1_end", title: t("End of Act I", "Koniec aktu I"), mood: "night", shots: [
    { kind: "still", art: "nc1-mask-map", paint: "fire", pan: "in", what: "Inside a cracked mirror mask: a hand-drawn map of Skyrim, small doors inked in where gates later opened, Nordic runes in the margin",
      lines: [t("Folded inside the mask: a map of Skyrim. Every gate you've seen is drawn on it, small and neat.", "W masce złożona mapa Skyrim. Każda wyrwa, którą już znasz, jest na niej narysowana, mała i staranna."),
        t("The ink is old. Older than the gates.", "Atrament jest stary. Starszy niż wyrwy.")] },
    { kind: "map", cam: [{ at: 0, x: 0.5, y: 0.6, z: 1.3 }, { at: 3000, x: 0.5, y: 0.72, z: 2 }], land: true,
      fx: [{ type: "tint", color: "60,40,30", a: [0, 0.3], at: 0, to: 3000 },
        { type: "pin", at: [0.528, 0.68], label: t("Riverwood", "Rzeczna Puszcza"), t0: 600 },
        { type: "pin", at: [0.413, 0.819], label: t("Falkreath", "Falkret"), t0: 1200 },
        { type: "pin", at: [0.551, 0.52], label: t("Whiterun", "Biała Grań"), t0: 1800 }],
      lines: [t("Someone inside Skyrim knew where the doors would open. Someone is opening them.", "Ktoś w Skyrim wiedział, gdzie otworzą się drzwi. Ktoś je otwiera.")] },
    { kind: "card", title: t("End of Act I: Ash on the Wind", "Koniec aktu I: Popiół na wietrze"), text: t("The holds are hungry. The story goes on.", "Władztwa głodują. Opowieść toczy się dalej.") },
  ] });

  // ---------------------------------------------------------------- talks
  // 0 · the dead watch-fire: Brenna
  R("nc1_watchfire", { who: who(BRENNA, t("Gate Warden", "Strażniczka Wyrw")), party: true, tags: ["story", "gate"], start: "a", nodes: {
    a: { say: say("Don't waste your flint. This fire hasn't caught in nine days.", "Nie marnuj krzesiwa. Ten ogień nie chce się rozpalić od dziewięciu dni."), opts: [
      { text: t("Who are you?", "Kim jesteś?"), go: "who" },
      { text: t("Someone sent me a letter. It said this fire went out.", "Ktoś przysłał mi list. Pisał, że ten ogień zgasł."), go: "letter" },
      { text: t("[Alchemy] That isn't wood ash on the stones.", "[Alchemia] To na kamieniach to nie jest popiół z drewna."), check: { skill: "Alchemy", dc: 25 }, ok: "ash", fail: "noash" } ] },
    who: { say: say("Brenna Oakhollow. I close doors that shouldn't be open.", "Brenna Dębowa Dziupla. Zamykam drzwi, które nie powinny być otwarte."), opts: [
      { text: t("What doors?", "Jakie drzwi?"), go: "door" }, { text: t("Someone sent me a letter.", "Ktoś przysłał mi list."), go: "letter" } ] },
    letter: { say: say("A letter? Nobody sends letters up here. Let me see. ...Huh. No seal I know, and the wax is still warm.", "List? Tu nikt nie wysyła listów. Pokaż. ...Hm. Nie znam tej pieczęci, a wosk jest wciąż ciepły."), opts: [
      { text: t("You know who wrote it?", "Wiesz, kto go napisał?"), go: "door" } ] },
    ash: { say: say("Sharp eyes. It's gate-ash. It falls where something came through.", "Bystre oko. To popiół z wyrwy. Opada tam, gdzie coś przeszło."), do: [{ flag: "nc1_ash_clue" }, { loyal: ["nc_brenna", 5] }], opts: [{ text: t("Came through what?", "Przeszło przez co?"), go: "door" }] },
    noash: { say: say("Ash is ash, friend. Ask me something useful.", "Popiół to popiół, {g:przyjacielu|przyjaciółko}. Zapytaj o coś przydatnego."), opts: [{ text: t("All right. What are you doing here?", "Dobra. Co tu robisz?"), go: "door" }] },
    door: { say: say("There's a door in the cliff below. Warm light, music, and it wasn't there last week.", "W skale poniżej są drzwi. Ciepłe światło, muzyka, a tydzień temu ich tam nie było."), opts: [
      { text: t("Show me.", "Pokaż mi."), do: [{ flag: "nc1_met_brenna" }], end: true },
      { text: t("[Speech] Let me guess. You want me to go first.", "[Retoryka] Niech zgadnę. Chcesz, żebym {g:wszedł pierwszy|weszła pierwsza}."), check: { skill: "Speech", dc: 30 }, okDo: [{ loyal: ["nc_brenna", 5] }, { flag: "nc1_met_brenna" }], failDo: [{ flag: "nc1_met_brenna" }], ok: "first", fail: "first" } ] },
    first: { say: say("Ha. No, I'll go first. I just need someone to scream if I don't come back.", "Ha. Nie, ja pójdę pierwsza. Potrzebuję tylko kogoś, kto krzyknie, jeśli nie wrócę."), opts: [end("Let's go.", "Chodźmy.")] },
  } });
  // 2 · the widow who was never married
  R("nc1_hilde", { who: who(t("Hilde", "Hilde"), t("weaver, Riverwood", "tkaczka, Rzeczna Puszcza")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: say("A wedding ring? Not mine, stranger. I've never been married.", "Obrączka? Nie moja, {g:nieznajomy|nieznajoma}. Nigdy nie byłam mężatką."), opts: [
      { text: t("It has your initial on it.", "Jest na niej twój inicjał."), go: "h" },
      { text: t("[Restoration] Your hands are shaking. Sit down a moment.", "[Przywracanie] Drżą ci ręce. Usiądź na chwilę."), check: { skill: "Restoration", dc: 20 }, ok: "sit", fail: "h" } ] },
    h: { say: say("Plenty of names start with H. ...Why is it warm? Like someone just took it off.", "Wiele imion zaczyna się na H. ...Czemu jest ciepła? Jakby ktoś dopiero co ją zdjął."), opts: [
      { text: t("Try it on.", "Przymierz ją."), go: "fit" } ] },
    sit: { say: say("I set two cups every morning. I never knew why. I just... do.", "Co rano stawiam dwa kubki. Nigdy nie wiedziałam czemu. Po prostu... stawiam."), do: [{ flag: "nc1_hilde_cups" }], opts: [{ text: t("Try the ring on.", "Przymierz obrączkę."), go: "fit" }] },
    fit: { say: say("It fits. Like it was made for my hand. ...Why am I crying?", "Pasuje. Jakby zrobiono ją na moją dłoń. ...Czemu płaczę?"), opts: [
      end("Keep it. It's yours.", "Zatrzymaj ją. Jest twoja.", { do: [{ flag: "nc1_hilde_ring" }, { flag: "nc1_hilde_kept" }, { loyal: ["nc_brenna", -2] }] }),
      end("I have to take it to the Wardens. I'm sorry.", "Muszę ją zanieść Strażnikom. Przykro mi.", { do: [{ flag: "nc1_hilde_ring" }, { loyal: ["nc_brenna", 3] }] }) ] },
  } });
  // 3 · Odalys Varn, court wizard
  R("nc1_odalys", { who: who(ODALYS, t("court wizard of Whiterun", "nadworna czarodziejka Białej Grani")), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: say("You touched one of the doors and lived? Wonderful. Sit. Don't touch that.", "Dotknąłeś jednych z tych drzwi i żyjesz? Cudownie. Siadaj. Tego nie dotykaj."), opts: [
      { text: t("Brenna says you study the gates.", "Brenna mówi, że badasz wyrwy."), go: "study" },
      { text: t("What's in the jar?", "Co jest w tym słoju?"), go: "jar" } ] },
    jar: { say: say("A smile. Peeled off a thing that wore my cousin's face. It still twitches when someone tells a joke.", "Uśmiech. Zdjęty z czegoś, co nosiło twarz mojego kuzyna. Wciąż drga, gdy ktoś opowiada żart."), opts: [{ text: t("...Right. The gates.", "...Jasne. Wyrwy."), go: "study" }] },
    study: { say: say("Things come through them that wear faces. Faces nobody was looking at anymore. I call them Smilers.", "Przez nie przychodzą rzeczy, które noszą twarze. Twarze, na które nikt już nie patrzył. Nazywam je Uśmiechaczami."), opts: [
      { text: t("How do you spot one?", "Jak takiego rozpoznać?"), go: "spot" } ] },
    spot: { say: say("They laugh a beat too late. And there's one drinking in the Drunken Huntsman. I'd go, but they smell magic on me.", "Śmieją się o chwilę za późno. I jeden pije w Pijanym Jeleniu. Poszłabym, ale wyczuwają na mnie magię."), opts: [
      end("I'll find it.", "Znajdę go.", { do: [{ flag: "nc1_odalys_case" }] }),
      { text: t("[Illusion] Then mask the smell. You can, can't you?", "[Iluzja] To zamaskuj zapach. Umiesz, prawda?"), check: { skill: "Illusion", dc: 30 }, ok: "mask", fail: "nomask" } ] },
    mask: { say: say("...I hadn't thought of that. I'll come next time. This time, you go.", "...Nie pomyślałam o tym. Następnym razem idę z tobą. Tym razem idź {g:sam|sama}."), do: [{ flag: "nc1_odalys_case" }, { flag: "nc1_odalys_impressed" }], opts: [end("Fine.", "Dobra.")] },
    nomask: { say: say("Illusion doesn't work on noses, darling. Go.", "Iluzja nie działa na nosy, kochanie. Idź."), do: [{ flag: "nc1_odalys_case" }], opts: [end("Fine.", "Dobra.")] },
  } });
  // 4 · watching the regulars at the Drunken Huntsman
  R("nc1_huntsman", { who: who(t("The Drunken Huntsman", "Pijany Jeleń"), t("a quiet evening", "spokojny wieczór")), party: true, tags: ["story", "crime"], start: "a", nodes: {
    a: { say: say("Six regulars, one fire, one bard who knows two songs. Somebody here isn't who they say.", "Sześciu stałych bywalców, jeden kominek, jeden bard, który zna dwie piosenki. Ktoś tu nie jest tym, za kogo się podaje."), opts: [
      { text: t("[Sneak] Sit in the corner and watch.", "[Skradanie] Usiądź w kącie i patrz."), check: { skill: "Sneak", dc: 25 }, ok: "late", fail: "round" },
      { text: t("[Speech] Buy a round and tell a joke.", "[Retoryka] Postaw kolejkę i opowiedz żart."), check: { skill: "Speech", dc: 30 }, ok: "late", fail: "round" },
      { text: t("[Alchemy] Look at the mugs.", "[Alchemia] Przyjrzyj się kuflom."), check: { skill: "Alchemy", dc: 30 }, ok: "mug", fail: "round" } ] },
    round: { say: say("Nothing. Everyone laughs, everyone drinks. Then the bard hits a wrong note, and old Hjalmar laughs a beat after the rest.", "Nic. Wszyscy się śmieją, wszyscy piją. Potem bard fałszuje, a stary Hjalmar śmieje się chwilę po innych."), opts: [end("Hjalmar.", "Hjalmar.", { do: [{ flag: "nc1_smiler_found" }] })] },
    late: { say: say("The joke lands. Five laughs together. The sixth, old Hjalmar's, comes a beat too late.", "Żart trafia. Pięć śmiechów naraz. Szósty, starego Hjalmara, chwilę za późno."), opts: [end("Got you.", "Mam cię.", { do: [{ flag: "nc1_smiler_found" }] })] },
    mug: { say: say("Every mug is sticky with mead except one. Old Hjalmar's is full. It's been full all night.", "Każdy kufel lepi się od miodu poza jednym. Kufel starego Hjalmara jest pełny. Pełny przez cały wieczór."), opts: [end("Got you.", "Mam cię.", { do: [{ flag: "nc1_smiler_found" }] })] },
  } });
  // 6 · the second face
  R("nc1_second", { who: who(t("Eirik", "Eirik"), t("the innkeeper's son", "syn karczmarza")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: say("Thank you for that. Dad was so scared. More mead?", "Dzięki za to. Tata strasznie się bał. Jeszcze miodu?"), opts: [
      { text: t("You laughed a beat late just now.", "Właśnie {m:zaśmiałeś} się o chwilę za późno."), go: "late" },
      { text: t("[Sneak] Watch his hands.", "[Skradanie] Patrz mu na ręce."), check: { skill: "Sneak", dc: 20 }, ok: "late", fail: "late" } ] },
    late: { say: say("...Please don't. He's happier where he is. I'm only keeping his chair warm.", "...Proszę, nie. Jemu jest lepiej tam, gdzie jest. Ja tylko grzeję mu krzesło."), opts: [
      { text: t("Where is the real Eirik?", "Gdzie jest prawdziwy Eirik?"), go: "where" } ] },
    where: { say: say("Dancing. At the Masquerade. He's never been so happy in his life. Ask him yourself, if you can find the door.", "Tańczy. Na Maskaradzie. Nigdy w życiu nie był tak szczęśliwy. Zapytaj go {g:sam|sama}, jeśli znajdziesz drzwi."), opts: [
      end("Get out of his face. Now.", "Zejdź z jego twarzy. Już.", { do: [{ flag: "nc1_second_done" }, { flag: "nc1_second_hard" }] }),
      end("Keep the chair warm. I'll go find him.", "Grzej krzesło. Pójdę go poszukać.", { do: [{ flag: "nc1_second_done" }, { flag: "nc1_second_soft" }] }) ] },
  } });
  // 8 · two banners at the gate
  R("nc1_banners", { who: who(t("Captain Ulfgar", "Kapitan Ulfgar"), t("Stonehold League", "Liga Kamiennych Twierdz")), party: true, tags: ["story", "law", "war"], start: "a", nodes: {
    a: { say: say("Halt. Every one of these people could be a Smiler. Nobody comes through this gate.", "Stać. Każdy z tych ludzi może być Uśmiechaczem. Nikt nie przejdzie przez tę bramę."), opts: [{ text: t("They're freezing.", "Oni zamarzają."), go: "accord" }] },
    accord: { say: say("\"Then check them, don't drown them,\" says a woman under a green banner. \"Walls didn't stop the Long Dark.\"", "„To ich sprawdźcie, a nie topcie” — mówi kobieta pod zielonym sztandarem. — „Mury nie zatrzymały Długiej Ciemności.”"), opts: [
      { text: t("[Speech] I'll vouch for them. All of them.", "[Retoryka] Poręczę za nich. Za wszystkich."), check: { skill: "Speech", dc: 35 }, ok: "in", fail: "test" },
      { text: t("[Alchemy] I can test them. Smilers don't bleed warm.", "[Alchemia] Mogę ich sprawdzić. Uśmiechacze nie mają ciepłej krwi."), check: { skill: "Alchemy", dc: 25 }, ok: "tested", fail: "test" },
      { text: t("Let the Jarl decide.", "Niech zdecyduje jarl."), go: "jarl" } ] },
    in: { say: say("The captain spits. \"Your name on it, then.\" The gate creaks open for the camp outside the walls.", "Kapitan spluwa. „Na twoją odpowiedzialność.” Brama skrzypi i otwiera się na obóz pod murami."), do: [{ flag: "nc1_banners" }, { flag: "nc_rep_accord" }], opts: [end("Thank you.", "Dziękuję.")] },
    tested: { say: say("A prick of the thumb each. Warm blood, every one. Even the captain looks relieved.", "Każdemu ukłucie w kciuk. Ciepła krew u wszystkich. Nawet kapitan wygląda na uspokojonego."), do: [{ flag: "nc1_banners" }, { flag: "nc_rep_accord" }, { flag: "nc_rep_league" }], opts: [end("See?", "Widzicie?")] },
    test: { say: say("Nobody listens. In the end the Jarl's steward walks out, sighs, and opens a camp in the fields.", "Nikt nie słucha. W końcu wychodzi zarządca jarla, wzdycha i otwiera obóz na polach."), do: [{ flag: "nc1_banners" }], opts: [end("Good enough.", "Wystarczy.")] },
    jarl: { say: say("The Jarl decides on a camp outside the walls. Both banners hate it, which is how you know it's fair.", "Jarl decyduje o obozie pod murami. Obie strony go nienawidzą, i po tym poznać, że jest sprawiedliwy."), do: [{ flag: "nc1_banners" }, { flag: "nc_rep_league" }], opts: [end("Fair enough.", "Uczciwie.")] },
  } });
  // 9 · the Wardens' oath
  R("nc1_wardens", { who: who(t("Warden-Captain Asgeir", "Kapitan Strażników Asgeir"), t("Fort Greymoor", "Fort Szara Przystań")), party: true, tags: ["story", "law", "brave"], start: "a", nodes: {
    a: { say: say("Brenna vouches for you. Brenna has never vouched for anyone, including me.", "Brenna za ciebie ręczy. Brenna nigdy za nikogo nie ręczyła, łącznie ze mną."), opts: [{ text: t("What's the oath?", "Jak brzmi przysięga?"), go: "oath" }] },
    oath: { say: say("Three lines. Close every door you can. Ask nothing of the people behind it. Never open one on purpose.", "Trzy zdania. Zamykaj każde drzwi, jakie zdołasz. Niczego nie żądaj od ludzi za nimi. Nigdy nie otwieraj ich celowo."), opts: [
      { text: t("I swear it.", "Przysięgam."), go: "sworn" },
      { text: t("Why the last line?", "Czemu to ostatnie?"), go: "why" } ] },
    why: { say: say("Because somebody is. Gates don't open this neatly by chance.", "Bo ktoś to robi. Wyrwy nie otwierają się tak porządnie przypadkiem."), opts: [{ text: t("I swear it.", "Przysięgam."), go: "sworn" }] },
    sworn: { say: say("Then you're a Warden. Gates will show on your map now. Close them, and come back alive.", "Więc jesteś {g:Strażnikiem|Strażniczką}. Wyrwy będą teraz widoczne na twojej mapie. Zamykaj je i wracaj {g:żywy|żywa}."), do: [{ flag: "nc1_warden" }, { flag: "nc_wardens" }, { item: "nc_warden_lamp" }], opts: [end("I will.", "Wrócę.")] },
  } });
  // 10 · Falkreath's priest of Arkay
  R("nc1_falkpriest", { who: who(t("Father Runa", "Ojciec Runa"), t("priest of Arkay, Falkreath", "kapłan Arkaya, Falkret")), party: true, tags: ["story", "pious", "undead"], start: "a", nodes: {
    a: { say: say("Nine graves opened this month. Nobody takes the rings or the swords. They take the faces.", "Dziewięć grobów otwartych w tym miesiącu. Nikt nie zabiera pierścieni ani mieczy. Zabierają twarze."), opts: [
      { text: t("Whose graves?", "Czyje groby?"), go: "whose" },
      { text: t("[Restoration] Let me look at one of the bodies.", "[Przywracanie] Pozwól mi obejrzeć jedno z ciał."), check: { skill: "Restoration", dc: 30 }, ok: "body", fail: "whose" } ] },
    body: { say: say("The cut is clean. Not a knife. That's how you lift a mask. Whoever did this wanted the face whole.", "Cięcie jest czyste. To nie nóż. Tak zdejmuje się maskę. Ktoś chciał mieć twarz w całości."), do: [{ flag: "nc1_body_clue" }], opts: [{ text: t("Whose graves were they?", "Czyje to były groby?"), go: "whose" }] },
    whose: { say: say("That's the strange part. Nobody visits them. No family, no flowers, not for years.", "I to jest najdziwniejsze. Nikt ich nie odwiedza. Ani rodziny, ani kwiatów, od lat."), opts: [
      end("Then I'll wait among the graves tonight.", "To dziś w nocy zaczekam między grobami.", { do: [{ flag: "nc1_graves" }] }) ] },
  } });
  // 13 · the map in the mask (act end)
  R("nc1_mask", { who: who(ODALYS, t("court wizard of Whiterun", "nadworna czarodziejka Białej Grani")), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: say("Don't break it. There's something inside. Paper.", "Nie łam jej. W środku coś jest. Papier."), opts: [{ text: t("Open it.", "Otwórz ją."), go: "map" }] },
    map: { say: say("A map. Every gate we've closed, drawn here as a little door. Before they opened.", "Mapa. Każda wyrwa, którą zamknęliśmy, narysowana tu jako małe drzwi. Zanim się otworzyły."), opts: [
      { text: t("[Speech] Who draws a map like that?", "[Retoryka] Kto rysuje taką mapę?"), check: { skill: "Speech", dc: 20 }, ok: "nord", fail: "nord" },
      { text: t("Brenna, is this a Warden's map?", "Brenno, to mapa Strażników?"), go: "brenna" } ] },
    brenna: { say: say("\"No Warden draws a gate before it's there,\" Brenna says, very quietly. \"No one should be able to.\"", "„Żaden Strażnik nie rysuje wyrwy, zanim powstanie” — mówi Brenna bardzo cicho. — „Nikt nie powinien umieć.”"), opts: [{ text: t("Look at the writing.", "Spójrz na pismo."), go: "nord" }] },
    nord: { say: say("The runes are old and northern. A careful hand. Someone in Skyrim is opening these doors.", "Runy są stare, północne. Staranna ręka. Ktoś w Skyrim otwiera te drzwi."), do: [{ flag: "nc1_act1_end" }], opts: [end("Then we find them.", "Więc go znajdziemy.")] },
  } });

  // ---------------------------------------------------------------- the act
  const BR = [BRENNA, 10], OD = [ODALYS, 9];
  /* district jobs finished, in every town (towndistricts.js S.tdist.n); no districts module → the step can't hold you up */
  const tdDone = (S) => { const n = (S && S.tdist && S.tdist.n) || {}; return Object.values(n).reduce((a, v) => a + (+v || 0), 0); };
  NCQ.add("nc_act1", {
    main: true, story: "claw",
    added: [{ at: 9, flag: "nc1_room" }],   // Room for Them came in build 475 (NCQ.relayout moves older heroes on)
    name: t("Ash on the Wind", "Popiół na wietrze"), giver: t("A letter with no sender", "List bez nadawcy"),
    rec: [3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 10, 12, 12],
    stages: [
      { title: t("A Letter With No Sender", "List bez nadawcy"), scene: "nc1_letter",
        text: t("One line in a hand you somehow know: \"The fire above Riverwood has gone out. Go and see why.\" Climb to Riverwood Folly.", "Jedna linijka pismem, które jakimś cudem znasz: „Ogień nad Rzeczną Puszczą zgasł. Idź i sprawdź, czemu.” Wejdź do Wybryku Rzecznej Puszczy."),
        obj: { talk: "Riverwood Folly", label: t("Look at the dead fire", "Obejrzyj wygasły ogień"), dlg: "nc1_watchfire", done: "nc1_met_brenna" }, reward: { gold: 20 } },
      { title: t("The First Gate", "Pierwsza wyrwa"), scene: "nc1_gate",
        text: t("A door hangs in the bare cliff below the folly, slightly ajar. Music and warm light spill out. Brenna says gates close when you take back what holds them open. Step through and take it.", "W gołej skale pod ruiną wiszą uchylone drzwi. Wylewa się z nich muzyka i ciepłe światło. Brenna mówi, że wyrwy zamykają się, gdy odbierzesz to, co je trzyma. Przejdź przez drzwi i odbierz to."),
        obj: { talk: "Riverwood Folly", label: t("Step through the door", "Przejdź przez drzwi"), fight: FOES.knight, allies: [BR],
          win: t("The knight's mask clatters to the floor. In its gauntlet: a woman's wedding ring, warm as a hand. Behind you the door folds shut like a book.", "Maska rycerza spada z brzękiem. W jego rękawicy: damska obrączka, ciepła jak dłoń. Za tobą drzwi zamykają się jak księga.") },
        reward: { gold: 60, flags: ["nc1_ring"] } },
      { title: t("A Ring Nobody Lost", "Pierścień, którego nikt nie zgubił"),
        text: t("The ring is engraved \"H. & —\", the second name scraped away. Brenna says the anchor always belongs to someone nearby. Ask in Riverwood.", "Na obrączce wyryto „H. i —”, drugie imię zdrapano. Brenna mówi, że kotwica zawsze należy do kogoś w pobliżu. Popytaj w Rzecznej Puszczy."),
        obj: { talk: "Riverwood", label: t("Ask about the ring", "Popytaj o obrączkę"), dlg: "nc1_hilde", done: "nc1_hilde_ring" },
        reward: { gold: 40, flags: ["nc1_brenna_open"], start: "nc_sq_widow",
          run: (S) => (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "Brenna czeka w Rzecznej Puszczy, jeśli chcesz, żeby z tobą poszła." : "Brenna waits in Riverwood if you want her along.") } },
      { title: t("Faces in Whiterun", "Twarze w Białej Grani"),
        text: t("Brenna says the Jarl's new court wizard, Odalys Varn, has been studying the doors. Find her in Dragonsreach.", "Brenna mówi, że nowa nadworna czarodziejka jarla, Odalys Varn, bada te drzwi. Znajdź ją w Smoczej Przystani."),
        obj: { talk: "Whiterun", label: t("Speak with Odalys Varn", "Porozmawiaj z Odalys Varn"), dlg: "nc1_odalys", done: "nc1_odalys_case" }, reward: { gold: 40 } },
      { title: t("The Huntsman's Guest", "Gość Pijanego Jelenia"),
        text: t("Odalys thinks a Smiler drinks at the Drunken Huntsman. Watch the regulars and find the one who laughs a beat too late.", "Odalys sądzi, że w Pijanym Jeleniu pije Uśmiechacz. Obserwuj stałych bywalców i znajdź tego, kto śmieje się o chwilę za późno."),
        obj: { talk: "Whiterun", label: t("Watch the regulars", "Obserwuj bywalców"), dlg: "nc1_huntsman", done: "nc1_smiler_found" }, reward: { gold: 30 } },
      { title: t("A Beat Too Late", "O chwilę za późno"),
        text: t("Old Hjalmar has gone out back. Follow him before he finds a new face to wear.", "Stary Hjalmar wyszedł na zaplecze. Idź za nim, zanim znajdzie sobie nową twarz."),
        obj: { talk: "Whiterun", label: t("Follow old Hjalmar", "Idź za starym Hjalmarem"), fight: FOES.smiler,
          win: t("Hjalmar's face slides off like a wet sheet. Behind you the innkeeper's son claps. A beat after everyone else.", "Twarz Hjalmara zsuwa się jak mokre prześcieradło. Za tobą klaszcze syn karczmarza. Chwilę po wszystkich.") },
        reward: { gold: 80 } },
      { title: t("The Second Face", "Druga twarz"),
        text: t("There were two Smilers. The second wears the innkeeper's son, Eirik. Talk to him before he runs.", "Uśmiechaczy było dwóch. Drugi nosi twarz syna karczmarza, Eirika. Porozmawiaj z nim, zanim ucieknie."),
        obj: { talk: "Whiterun", label: t("Talk to \"Eirik\"", "Porozmawiaj z „Eirikiem”"), dlg: "nc1_second", done: "nc1_second_done" },
        reward: { gold: 40, flags: ["nc1_odalys_open"], start: "nc_sq_twosons" } },
      { title: t("The Refugee Road", "Droga uchodźców"),
        text: t("Families are coming up the east road from the ash country, and something is following them. Meet them at Valtheim Towers.", "Ze wschodu, z popielnych ziem, idą rodziny, a coś za nimi podąża. Spotkaj je przy Wieżach Valtheim."),
        obj: { talk: "Valtheim Towers", label: t("Meet the refugees", "Spotkaj uchodźców"), fight: FOES.hounds, allies: [[t("Refugee spearman", "Uchodźca z włócznią"), 5]],
          win: t("The hounds fall silent mid-laugh. A girl hands you a bundle of ash-grey flowers. \"They only grow where the ground is wrong,\" she says.", "Ogary milkną w pół śmiechu. Dziewczynka wręcza ci bukiet popielatych kwiatów. „Rosną tylko tam, gdzie ziemia jest zła” — mówi.") },
        reward: { gold: 90 } },
      { title: t("Two Banners at the Gate", "Dwa sztandary u bram"),
        text: t("Bring the refugees to Whiterun. At the gate, grey banners and green ones are already shouting at each other.", "Doprowadź uchodźców do Białej Grani. Pod bramą szare i zielone sztandary już na siebie krzyczą."),
        obj: { talk: "Whiterun", label: t("Bring the refugees in", "Wprowadź uchodźców"), dlg: "nc1_banners", done: "nc1_banners" }, reward: { gold: 60, run: (S) => { (S.nc2 = S.nc2 || {}).td1 = tdDone(S); return ""; } } },
      // [story polish] a step that sends you into the town's districts (towndistricts.js): the refugees need a town that
      // trusts them, and the quickest way to that is a stranger who makes themselves useful
      { title: t("Room for Them", "Miejsce dla nich"),
        text: t("The camp outside the walls needs bread, blankets and a town that doesn't spit at it. Brenna says Whiterun listens to people who help. Do a job for someone in one of Whiterun's districts (Area tab, Districts): the healer on the temple steps never closes and the sick room is full. If Whiterun has nothing for you today, any town's districts will do.", "Obóz pod murami potrzebuje chleba, koców i miasta, które na niego nie pluje. Brenna mówi, że Biała Grań słucha tych, którzy pomagają. Zrób coś dla kogoś w jednej z dzielnic Białej Grani (zakładka Okolica, Dzielnice): uzdrowicielka na schodach świątyni nigdy nie zamyka, a izba chorych jest pełna. Jeśli dziś nikt tam nic nie ma, nada się dzielnica każdego miasta."),
        obj: { test: (S) => typeof TDIST === "undefined" || tdDone(S) > ((S.nc2 && S.nc2.td1) || 0), at: "Whiterun" },
        reward: { gold: 80, flags: ["nc1_room"], run: (S) => (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"
          ? "Wieść się niesie. Następnego ranka strażnik przy bramie przepuszcza dzieci z obozu bez słowa. Brenna udaje, że tego nie widzi, i się uśmiecha."
          : "Word gets around. Next morning the gate guard waves the camp's children through without a word. Brenna pretends not to notice, and smiles.") } },
      { title: t("Wardens' Oath", "Przysięga Strażników"),
        text: t("Brenna wants you to see Fort Greymoor, the Gate Wardens' old hall, rebuilt from ruins. Their captain doesn't take oaths lightly.", "Brenna chce, żebyś {g:zobaczył|zobaczyła} Fort Szara Przystań, starą siedzibę Strażników Wyrw, odbudowaną z ruin. Ich kapitan nie traktuje przysiąg lekko."),
        obj: { talk: "Fort Greymoor", label: t("Take the Wardens' oath", "Złóż przysięgę Strażników"), dlg: "nc1_wardens", done: "nc1_warden" }, reward: { gold: 100, title: t("Gate Warden", "Strażnik Wyrw") } },
      { title: t("The Falkreath Funerals", "Pogrzeby w Falkrecie"),
        text: t("Graves in Falkreath are being dug up at night, and the dead are missing their faces. The priest of Arkay is out of prayers. Find him in Falkreath.", "W Falkrecie nocą rozkopuje się groby, a zmarłym brakuje twarzy. Kapłanowi Arkaya skończyły się modlitwy. Znajdź go w Falkrecie."),
        obj: { talk: "Falkreath", label: t("Speak with the priest", "Porozmawiaj z kapłanem"), dlg: "nc1_falkpriest", done: "nc1_graves" }, reward: { gold: 50, start: "nc_sq_tengraves" } },
      { title: t("The Guest List", "Lista gości"), night: true,
        text: t("Wait among the graves after dark and catch the diggers at work.", "Zaczekaj między grobami po zmroku i złap kopaczy przy robocie."),
        obj: { talk: "Falkreath", label: t("Wait among the graves", "Czekaj między grobami"), fight: FOES.diggers, allies: [BR],
          win: t("Among their tools: a long list of names, every one a grave nobody visits. At the top, in fresh ink: \"Guests for the Masquerade.\"", "Wśród ich narzędzi: długa lista imion, same groby, których nikt nie odwiedza. Na górze świeżym atramentem: „Goście na Maskaradę”.") },
        reward: { gold: 120 } },
      { title: t("The Masquerade Opens", "Maskarada się otwiera"), scene: "nc1_masq",
        text: t("Above Falkreath a great door stands wide open in the hillside, gilded, music pouring out. Whoever collects the forgotten dead is throwing a party.", "Nad Falkretem, w zboczu góry, stoją otworem wielkie złocone drzwi i płynie z nich muzyka. Ktoś, kto zbiera zapomnianych zmarłych, wyprawia bal."),
        obj: { talk: "Falkreath", label: t("Walk into the Masquerade", "Wejdź na Maskaradę"), fight: FOES.never, allies: [BR, OD],
          win: t("Lady Never's mirror mask cracks down the middle. For a moment you see your own face in it, smiling. Then the ballroom folds away like a fan.", "Lustrzana maska Pani Nigdy pęka na pół. Przez chwilę widzisz w niej własną twarz, uśmiechniętą. Potem sala balowa składa się jak wachlarz.") },
        reward: { gold: 300, items: ["nc_never_mask"], flags: ["nc1_masq_won"] } },
      { title: t("A Map Drawn Before", "Mapa narysowana wcześniej"),
        text: t("Something rattles inside Lady Never's broken mask. Bring it to Odalys in Falkreath before you look.", "W pękniętej masce Pani Nigdy coś grzechocze. Zanieś ją Odalys w Falkrecie, zanim zajrzysz."),
        obj: { talk: "Falkreath", label: t("Open the mask with Odalys", "Otwórz maskę z Odalys"), dlg: "nc1_mask", done: "nc1_act1_end" },
        reward: { gold: 500, items: ["tk_nc_second_smile"], flags: ["nc_act1_done"], start: "nc_act2", run: (S) => { NCSTORY.queueScene(S, "nc1_end"); return ""; } } },
    ],
    done: (S) => (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "Koniec aktu I. Ktoś w Skyrim otwiera drzwi." : "End of Act I. Someone in Skyrim is opening the doors."),
  });
  /* [p1-paint] nc1-letter and nc1-mask-map are painted (game/*.webp) */
  void NM;
})();
