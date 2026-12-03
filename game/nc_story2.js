/* nc_story2.js: story round 2, the runtime side of three new beats. [OURS] Hidden behind CAMPAIGN2.
   The stages themselves live in nc_act2.js / nc_act4.js / nc_act5.js (text, rewards, scenes); this file wires them into the
   systems they use. Loads after huntmod.js, npctasks.js and dyndun.js (index.html: right after dyndun.js).
   1. ACT II, "The Lodge's Contract" + "The Troll Trail": the hunters' lodge in Dawnstar (Aslaug Longstride) hires you to
      follow the jar-carrying trolls. Taking the contract opens the lodge and tracking for a hero who doesn't have them yet
      (FEATLOCK cards, PACING.md), and the contract shows in the Journal (NPCTASKS, Jobs). Out in the hills between Dawnstar
      and Hob's Fall Cave the next tracks you find are the troll trail (HUNTMOD.addStory): Follow it and at its end a grey
      wolf pack wearing the Vigil's collars is stalking the trolls. Beat it (the pelts skin as usual) and you have the
      clue: an iron collar stamped WATCH (Brenna reads it at the act's end). Aslaug fights beside you at Hob's Fall.
   2. ACT IV, "Held Until Payment": Orotheim is a CHANGING dungeon (dyndun.js) on purpose: Morrowane files the people of
      Rorikstead there and the caves re-file themselves every time the door opens. The layout, crowd and twist still roll
      fresh each visit; the room before the master is always the vault ("Filed under R"), and the master is always the
      Escrow-Keeper. A recent clear doesn't lock the door (the caves have re-filed already). Beating it frees Rorikstead.
   3. Companions react: your follower says a line at the troll trail's end, in the vault, and (NCECHO) when the next talk
      after each beat opens (Brenna, Odalys, Torvar, Saska, Torb, Kaskar, Nilsa, Ottar, Sela).
   Everything a player reads comes in English and Polish ({g:…|…} / -łeś → -łaś finished for a woman hero). */
const NCSTORY2 = (() => {
  const t = (en, pl) => ({ en, pl });
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const isPl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const L = (x) => { if (x == null) return ""; if (typeof x === "string") return x; if (!isPl()) return x.en; try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(x.pl) : x.pl; } catch (e) { return x.pl; } };
  const flag = (S, f) => !!(S && S.nc2f && S.nc2f[f]);
  const setFlag = (S, f) => { (S.nc2f = S.nc2f || {})[f] = 1; };
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const place = (n) => (typeof WORLD !== "undefined" && WORLD.places ? WORLD.places[n] : null);
  const px = (a, b) => (typeof G !== "undefined" && G.pxDist ? G.pxDist(a, b) : Math.hypot((a[0] - b[0]) * 1000, (a[1] - b[1]) * 700));
  /* the stage index of a main-quest stage, found by its English title (indices move when stages are added) */
  const idx = (q, title) => { const d = typeof NCQ !== "undefined" && NCQ.DEFS[q]; return d ? d.stages.findIndex((st) => st.title && st.title.en === title) : -1; };
  const at = (S, q, title) => { const v = S && S.quests && S.quests[q]; return !!v && !v.done && v.stage === idx(q, title); };
  const follower = (S) => (S && S.follower && S.follower.id) || null;
  const compName = (id) => { try { const c = typeof COMPANIONS !== "undefined" && COMPANIONS.comp(id); return c ? L(c.short || c.name) : null; } catch (e) { return null; } };
  /* your follower's line for a beat: "Brenna: “…”" or "" */
  function compLine(S, lines) {
    const id = follower(S); if (!id || !lines[id]) return "";
    const n = compName(id) || id;
    return `${n}: ${isPl() ? "„" : "\""}${L(lines[id])}${isPl() ? "”" : "\""}`;
  }

  // ====================================================================== ACT II: the lodge's contract and the troll trail
  const A2 = "nc_act2", CONTRACT = "The Lodge's Contract", TRAIL = "The Troll Trail";
  const trailOn = (S) => on(S) && at(S, A2, TRAIL) && !flag(S, "nc2_trail_won");
  const near = (S) => { const a = place("Dawnstar"), b = place("Hob's Fall Cave"); if (!a || !b || S.x == null) return false; const p = [S.x, S.y]; return px(p, a) <= 170 || px(p, b) <= 170; };
  /* the contract opens the lodge and tracking for a hero who hasn't reached them yet (one "New:" card each) */
  function openLodge(S) {
    const why = isPl() ? "Zlecenie Aslaug:" : "Aslaug's contract:";
    try {
      if (typeof FEATLOCK !== "undefined" && FEATLOCK.unlock) { FEATLOCK.unlock(S, "hm_lodge", why); FEATLOCK.unlock(S, "hm_tracks", why); }
    } catch (e) { /* old saves see everything anyway */ }
    try { const h = typeof HUNTMOD !== "undefined" ? HUNTMOD.st(S) : null; if (h) h.lv = 1; } catch (e) { /* fine */ }
    return L(t("The lodge's contract is in your Journal (Jobs). Head for the hills towards Hob's Fall Cave.", "Zlecenie chaty jest w Dzienniku (Prace). Ruszaj na wzgórza w stronę Jaskini Hoba."));
  }
  /* the trail runs from where you stand towards Hob's Fall Cave (or anywhere walkable when you're already there) */
  function trailEnd(S) {
    const cave = place("Hob's Fall Cave"); if (!cave || S.x == null) return null;
    const from = [S.x, S.y], d = px(from, cave); if (d < 25) return null;
    const ang = Math.atan2((cave[1] - from[1]) * 700, (cave[0] - from[0]) * 1000), k = Math.min(45, d - 8);
    const p = [from[0] + Math.cos(ang) * k / 1000, from[1] + Math.sin(ang) * k / 700];
    try { if (typeof Terrain !== "undefined" && (Terrain.SPEED[Terrain.typeAtPos(p)] || 0) < 0.5) return null; } catch (e) { /* no terrain: fine */ }
    return { pos: p, ang };
  }
  const PACK = { name: "Grey wolf pack", pl: "Wataha szarych wilków", danger: "high", level: 14, health: 110, damage: 11, tags: ["beast", "animal"], gold: [0, 0], holds: null, nc2: true };
  const TRAIL_LINES = {
    nc_brenna: t("Collars. Somebody's been feeding these wolves. Somebody tidy.", "Obroże. Ktoś te wilki karmił. Ktoś porządny."),
    nc_odalys: t("Iron, warm, one word. I've seen that word before, on reports I wasn't supposed to read.", "Żelazo, ciepłe, jedno słowo. Widziałam je już, w raportach, których nie miałam czytać."),
    nc_saska: t("Wolves with jewellery. The north gets stranger every week.", "Wilki z biżuterią. Północ z tygodnia na tydzień robi się dziwniejsza."),
    nc_torb: t("Trained dogs, that's what those were. Trained to follow, not to bite. Somebody wanted to know where the jars go.", "Tresowane psy, ot co. Tresowane, żeby iść tropem, a nie gryźć. Ktoś chciał wiedzieć, dokąd idą dzbany."),
    nc_kaskar: t("Wolves follow Kaskar's brothers for a month. Kaskar thought: hungry wolves. Not hungry. Watching.", "Wilki chodzą za braćmi Kaskara cały miesiąc. Kaskar myślał: głodne wilki. Nie głodne. Patrzą."),
    nc_nilsa: t("A collar is a receipt for an animal. Somebody owns these.", "Obroża to pokwitowanie za zwierzę. Ktoś je ma na własność."),
    nc_ottar: t("WATCH. The men with the honey cakes said that word. I'd forgotten. I'd rather have kept forgetting.", "PILNUJ. Mężczyźni z miodowymi ciastkami mówili to słowo. Zapomniałem. Wolałbym dalej nie pamiętać."),
  };
  if (typeof HUNTMOD !== "undefined" && HUNTMOD.addStory) HUNTMOD.addStory({
    id: "nc2_trolls", animal: "bear",
    label: ["Troll trail", "Trop trolli"],
    sign: ["Troll prints, round marks where jars were set down, and wolf prints pressed over them", "Ślady trolli, okrągłe odciski tam, gdzie stawiano dzbany, a na nich świeże ślady wilków"],
    note: ["Troll prints nearby, and wolf prints over them. Area tab: Follow.", "W pobliżu ślady trolli, a na nich ślady wilków. Zakładka Okolica: Idź tropem."],
    want: (S) => trailOn(S) && near(S),
    end: trailEnd,
    foe: () => ({ ...PACK, tags: [...PACK.tags], text: "At the end of the trail the troll prints go on uphill, but the wolves have stopped to wait for you. Five grey wolves, each in a plain iron collar. They weren't hunting the trolls. They were following them." }),
    won: (S) => {
      if (!trailOn(S)) return;
      setFlag(S, "nc2_trail_won"); setFlag(S, "nc2_trail_collar");
      try { if (typeof G !== "undefined" && G.give && !(S.inv || []).some((r) => r.item === "nc_vigil_collar")) G.give(S, "nc_vigil_collar", 1); } catch (e) { /* the flag carries it */ }
      const say = L(t("On the lead wolf: an iron collar, warm, one word stamped inside: WATCH.", "Na przewodniku watahy: żelazna obroża, ciepła, w środku wybite jedno słowo: PILNUJ.")), cl = compLine(S, TRAIL_LINES);
      try { if (typeof G !== "undefined" && G.note) G.note(S, " " + say + (cl ? " " + cl : "")); } catch (e) { /* fine */ }
    },
  });
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Grey wolf pack": "Wataha szarych wilków",
    "At the end of the trail the troll prints go on uphill, but the wolves have stopped to wait for you. Five grey wolves, each in a plain iron collar. They weren't hunting the trolls. They were following them.":
      "Na końcu tropu ślady trolli biegną dalej pod górę, ale wilki stanęły i czekają na ciebie. Pięć szarych wilków, każdy w zwykłej żelaznej obroży. Nie polowały na trolle. Szły za nimi.",
  });
  /* the trail stage's progress line in the Journal */
  function trailProg(S) {
    if (!S || flag(S, "nc2_trail_won")) return null;
    let tr = null; try { tr = typeof HUNTMOD !== "undefined" ? HUNTMOD.trail(S) : null; } catch (e) { tr = null; }
    if (tr && tr.sk === "nc2_trolls") return t("The troll prints are near you: Area tab, Tracking, Follow.", "Ślady trolli są koło ciebie: zakładka Okolica, Tropienie, Idź tropem.");
    if (near(S)) return t("You're in the right hills: stop in the wilds and the prints turn up within a few seconds.", "To właściwe wzgórza: zatrzymaj się na dziczy, a ślady pojawią się w ciągu kilku sekund.");
    return t("Head for the hills between Dawnstar and Hob's Fall Cave.", "Ruszaj na wzgórza między Gwiazdą Zaranną a Jaskinią Hoba.");
  }
  /* the contract in the Journal (Jobs), while you're on the trail */
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("nc2lodge", (S) => {
    if (!on(S) || !at(S, A2, TRAIL)) return [];
    const p = trailProg(S);
    return [{ key: "nc2lodge:trail", title: L(t("Lodge contract: the jar-carriers", "Zlecenie chaty: nosiciele dzbanów")),
      giver: L(t("Aslaug Longstride, the hunters' lodge", "Aslaug Długi Krok, chata myśliwych")), giverPic: () => "", from: "Dawnstar",
      objective: L(p || t("Follow the troll trail to its end.", "Idź tropem trolli do końca.")),
      text: L(t("Somebody sweeps the snow behind the trolls of Hob's Fall. Follow them and find out who.", "Ktoś zamiata śnieg za trollami z Jaskini Hoba. Idź za nimi i dowiedz się kto.")),
      reward: L(t("250 gold, and Aslaug at your side at Hob's Fall", "250 złota i Aslaug u twego boku w Jaskini Hoba")), place: "Hob's Fall Cave", tab: "active", cat: "Jobs" }];
  });

  // ====================================================================== ACT IV: Orotheim, the vault that re-files itself
  const A4 = "nc_act4", HELD = "Held Until Payment", VAULT = "Orotheim";
  const heldOn = (S) => on(S) && at(S, A4, HELD) && !flag(S, "nc4_held_won");
  const ESCROW = () => (typeof NCQ !== "undefined" ? NCQ.foe(t("The Escrow-Keeper", "Strażnik Zastawu"), 240, 17, ["demon", "humanoid", "elite"], { hollow: "tallyman", boss: true, epithet: "Keeper of What Is Held",
    text: t("A clerk as tall as the vault, made of drawer-fronts. Each drawer is labelled with a name from Rorikstead. \"Collateral is not released,\" it says, \"until the account is closed.\"", "Urzędnik wysoki jak skarbiec, zbudowany z frontów szuflad. Na każdej szufladzie imię kogoś z Rorikstead. „Zastawu się nie wydaje” — mówi — „dopóki rachunek nie jest zamknięty.”") }) : null);
  const VAULT_LINES = {
    nc_torvar: t("The Vigil sold them this cave. I know the handwriting on these labels. I used to file reports in it.", "Czuwanie sprzedało im tę jaskinię. Znam pismo na tych etykietach. Sam w nim pisałem raporty."),
    nc_brenna: t("Eight years of closing doors and I never once thought what's behind one might be people. Help me get the drawers open.", "Osiem lat zamykania drzwi i ani razu nie pomyślałam, że za którymiś mogą być ludzie. Pomóż mi otworzyć szuflady."),
    nc_odalys: t("Filed alphabetically. Of course it is. Morrowane's clerks would alphabetise the end of the world.", "Ułożone alfabetycznie. No jasne. Urzędnicy Morrowane ułożyliby alfabetycznie koniec świata."),
    nc_saska: t("There's a child in that one, asleep with a wooden horse. I'm getting her out first. Argue with me later.", "W tej śpi dziecko z drewnianym konikiem. Ją wyciągam pierwszą. Pokłócimy się później."),
    nc_torb: t("Whole village in a cupboard. I've seen some things down mines, but that's a new one.", "Cała wieś w szafie. W kopalniach widziałem różne rzeczy, ale tego jeszcze nie."),
    nc_kaskar: t("Kaskar keep memories in jars. Clerk keep people in drawers. Kaskar is the nice one.", "Kaskar trzymać wspomnienia w dzbanach. Urzędnik trzymać ludzi w szufladach. To Kaskar jest ten miły."),
    nc_nilsa: t("I wrote entries like these for years. I never asked what was in the drawers. I'm asking now.", "Latami pisałam takie wpisy. Nigdy nie pytałam, co jest w szufladach. Teraz pytam."),
    nc_ottar: t("Arkay keep them. No. Arkay can wait. Let's keep them ourselves.", "Niech Arkay ich strzeże. Nie. Arkay poczeka. Sami ich przypilnujmy."),
    nc_sela: t("Ships' holds look like this when the cargo's people. I've sunk ships for less.", "Tak wyglądają ładownie, kiedy ładunkiem są ludzie. Zatapiałam statki za mniej."),
  };
  /* the vault room and the master go into whatever map rolled this visit (changing or, if another quest holds the place, hand-made) */
  function inject(S, d) {
    if (!d || !Array.isArray(d.rows) || d.rows.length < 3) return false;
    const n = d.rows.length, key = n - 2;
    if (d.rows[key].length === 1 && d.rows[key][0].ncKey) return true;   // a half-walked visit that waited for you
    if (d.row >= key) return false;   // already past it
    d.rows[key] = [{ type: "rest", links: [0], ncKey: 1 }];
    for (const nd of d.rows[key - 1]) nd.links = [0];
    d.ncHeld = 1;
    const note = L(t("The caves have re-filed themselves since anyone last looked: Morrowane never keeps the same order twice. Somewhere at the bottom is the vault where Rorikstead is kept.", "Jaskinie same się przełożyły, odkąd ktoś tu ostatnio zaglądał: Morrowane nigdy nie trzyma dwa razy tego samego porządku. Gdzieś na dnie jest skarbiec, w którym trzymają Rorikstead."));
    if (d.dyn) d.dyn.note = `${d.dyn.note ? d.dyn.note + " " : ""}${note}`; else try { G.note(S, " " + note); } catch (e) { /* fine */ }
    return true;
  }
  function vaultRoom(S, r) {
    r.ncKey = 1;
    r.title = L(t("Filed under R", "Pod literą R"));
    const cl = compLine(S, VAULT_LINES);
    r.text = L(t("A vault of drawers, floor to roof, each one labelled in a careful hand: Rorikstead, the miller. Rorikstead, the miller's wife. Rorikstead, a boy, seven. Inside, the people of Rorikstead sleep with their supper still in their hands. The oldest drawer, at the very back, says only: 'Account One. Collateral: one name.' It's empty.",
      "Skarbiec z szuflad od podłogi po strop, każda podpisana staranną ręką: Rorikstead, młynarz. Rorikstead, żona młynarza. Rorikstead, chłopiec, siedem lat. W środku śpią mieszkańcy Rorikstead, z kolacją wciąż w dłoniach. Najstarsza szuflada, na samym końcu, mówi tylko: „Rachunek Pierwszy. Zastaw: jedno imię”. Jest pusta.")) + (cl ? " " + cl : "");
    setFlag(S, "nc4_held_key");
  }
  function bossRoom(S, r) {
    const base = ESCROW(); if (!base) return;
    let e = base;
    try { e = G.scaleQuestFoe ? G.scaleQuestFoe({ ...base }, G.fightLevel ? G.fightLevel(S) : S.level, 29) : base; } catch (x) { e = base; }
    e.health = Math.round(e.health * 0.75); e.hp = e.health; e.damage = Math.round(e.damage * 0.62 * 10) / 10;   // fought alone at the end of a dungeon, no story allies: sim (steel kit, level 29, no potions) wins ~80%, ~22 turns, ~1/3 health left
    e.boss = true; e.ncHeld = 1;
    try { if (typeof DEEPDELVE !== "undefined" && DEEPDELVE.scaleFoe) DEEPDELVE.scaleFoe(S, e, true); } catch (x) { /* fine */ }
    r.enemy = e;
    r.text = base.text;
    try { if (isPl() && typeof I18N !== "undefined" && I18N.tr) r.text = I18N.tr(base.text) || base.text; } catch (x) { /* English */ }
  }
  function installDun() {
    if (typeof DUNGEONS === "undefined" || DUNGEONS._ncHeld) return;
    DUNGEONS._ncHeld = true;
    const enter0 = DUNGEONS.enter, enterRoom0 = DUNGEONS.enterRoom, act0 = DUNGEONS.act;
    DUNGEONS.enter = function (s) {
      const story = heldOn(s) && s.location === VAULT;
      if (story && s.cleared && s.cleared[VAULT]) delete s.cleared[VAULT];   // the twist: the caves re-file themselves, a fresh clear doesn't lock them
      const err = enter0.apply(this, arguments);
      if (!err && story && s.dungeon && s.dungeon.place === VAULT) { try { inject(s, s.dungeon); } catch (e) { /* the plain visit */ } }
      return err;
    };
    DUNGEONS.enterRoom = function (s) {
      const err = enterRoom0.apply(this, arguments), d = s && s.dungeon;
      if (err || !d || !d.ncHeld || !d.room || !heldOn(s)) return err;
      try {
        const nd = d.rows[d.row] && d.rows[d.row][d.col];
        if (nd && nd.ncKey) vaultRoom(s, d.room);
        else if (d.room.type === "boss") bossRoom(s, d.room);
      } catch (e) { /* the room as it was rolled */ }
      return err;
    };
    DUNGEONS.act = function (s) {
      const d = s && s.dungeon, held = !!(d && d.ncHeld && d.place === VAULT);
      const res = act0.apply(this, arguments);
      try {
        if (held && res && res.cleared && heldOn(s)) {
          setFlag(s, "nc4_held_won");
          res.text = `${res.text || ""} ${L(t("The Escrow-Keeper's drawers slide open all at once. The account is closed.", "Wszystkie szuflady Strażnika Zastawu wysuwają się naraz. Rachunek zamknięty."))}`.trim();
        }
      } catch (e) { /* the result as it was */ }
      return res;
    };
  }
  installDun();
  /* done: the master beaten on this stage (or, in a party run, Orotheim cleared since the receipt) */
  function heldDone(S) {
    if (flag(S, "nc4_held_won")) return true;
    const t0 = S && S.nc2f && +S.nc2f.nc4_held_t || 0, c = S && S.cleared && S.cleared[VAULT];
    return !!(t0 && c && c >= t0);
  }
  function heldProg(S) {
    if (!S || heldDone(S)) return null;
    if (flag(S, "nc4_held_key")) return t("The vault is found. Beat its keeper to close the account.", "Skarbiec znaleziony. Pokonaj jego strażnika, by zamknąć rachunek.");
    return t("Find the vault at the bottom of Orotheim. The way down is different every visit.", "Znajdź skarbiec na dnie Orotheimu. Droga w dół za każdym razem jest inna.");
  }

  // ====================================================================== companions at the talk after each beat (NCECHO)
  const ECHO = [
    // Act II: the Kaskar talk right after the troll cave
    { id: "s2_kaskar_collar", talk: "nc2_kaskar", comp: "nc_brenna", who: t("Brenna", "Brenna"), need: (S) => flag(S, "nc2_trail_collar"),
      line: t("Before you ask the troll anything: the wolves on its trail wore collars. Whoever owns them knows about these jars.", "Zanim o cokolwiek zapytasz trolla: wilki na jego tropie miały obroże. Ktokolwiek je trzyma, wie o tych dzbanach.") },
    { id: "s2_kaskar_collar_od", talk: "nc2_kaskar", comp: "nc_odalys", who: t("Odalys", "Odalys"), need: (S) => flag(S, "nc2_trail_collar"),
      line: t("Collared wolves outside, a talking troll inside. Ask it who else comes up this hill.", "Wilki w obrożach na zewnątrz, gadający troll w środku. Zapytaj go, kto jeszcze wchodzi na to wzgórze.") },
    // Act IV: the Long Truce, right after Orotheim
    { id: "s2_truce_torvar", talk: "nc4_truce", comp: "nc_torvar", who: t("Torvar", "Torvar"), need: (S) => flag(S, "nc4_rorik_back"),
      line: t("Half these banners came because Rorikstead walked home this morning. Say that first. Then say the rest.", "Połowa tych chorągwi przyszła, bo Rorikstead wróciło dziś rano do domu. Powiedz to najpierw. Potem resztę.") },
    { id: "s2_truce_brenna", talk: "nc4_truce", comp: "nc_brenna", who: t("Brenna", "Brenna"), need: (S) => flag(S, "nc4_rorik_back"),
      line: t("The miller from Rorikstead is over there with both banners in his hands. He doesn't care which. Neither should they.", "Młynarz z Rorikstead stoi tam z obiema chorągwiami w rękach. Jemu wszystko jedno która. Im też powinno być.") },
    { id: "s2_truce_back", talk: "nc4_truce", need: (S) => flag(S, "nc4_rorik_back"),
      line: t("Rorikstead's miller walked in this morning, asking who'd been eating his supper. They say it was you who opened the drawers.", "Młynarz z Rorikstead przyszedł dziś rano i pytał, kto mu zjadł kolację. Mówią, że to ty {g:otworzyłeś|otworzyłaś} szuflady.") },
    // Act V: Valdemar's last debt, right after the Collector
    { id: "s2_val_torvar", talk: "nc5_valdemar", comp: "nc_torvar", who: t("Torvar", "Torvar"), need: (S) => flag(S, "nc5_debt_void"),
      line: t("It said you were room to write in. Looked at you like a clean ledger. I've never been so glad to see paper burn.", "Mówiło, że jesteś miejscem do pisania. Patrzyło na ciebie jak na czystą księgę. Jeszcze nigdy tak się nie cieszyłem, że papier płonie.") },
    { id: "s2_val_brenna", talk: "nc5_valdemar", comp: "nc_brenna", who: t("Brenna", "Brenna"), need: (S) => flag(S, "nc5_debt_void"),
      line: t("A whole north's worth of debts, gone blank. Somewhere a widow just stopped owing for her husband's funeral. Remember that, whatever he says next.", "Długi całej północy, nagle puste. Gdzieś jakaś wdowa właśnie przestała być winna za pogrzeb męża. Pamiętaj o tym, cokolwiek on teraz powie.") },
    { id: "s2_val_odalys", talk: "nc5_valdemar", comp: "nc_odalys", who: t("Odalys", "Odalys"), need: (S) => flag(S, "nc5_debt_void"),
      line: t("I've read every grimoire in Whiterun and none of them says you can bankrupt a Prince. Write it down before it forgets it happened.", "Przeczytałam każdy grimuar w Białej Grani i żaden nie mówi, że można puścić Księcia z torbami. Zapisz to, zanim zapomni, że się stało.") },
    { id: "s2_val_sela", talk: "nc5_valdemar", comp: "nc_sela", who: t("Sela", "Sela"), need: (S) => flag(S, "nc5_debt_void"),
      line: t("I owed a harbourmaster in Solitude eleven years of mooring fees. I just felt it go. Thank you. Don't tell him.", "Byłam winna kapitanatowi w Samotni jedenaście lat opłat portowych. Właśnie poczułam, że zniknęły. Dziękuję. Nie mów mu.") },
    { id: "s2_val_kaskar", talk: "nc5_valdemar", comp: "nc_kaskar", who: t("Kaskar", "Kaskar"), need: (S) => flag(S, "nc5_debt_void"),
      line: t("Paper giant fall like snow. Kaskar keep one page. Kaskar keep everything.", "Papierowy olbrzym spadać jak śnieg. Kaskar trzymać jedną stronę. Kaskar trzymać wszystko.") },
  ];
  if (typeof NCECHO !== "undefined" && Array.isArray(NCECHO.LIST)) for (const e of ECHO) if (!NCECHO.BY[e.id]) { NCECHO.LIST.push(e); NCECHO.BY[e.id] = e; }

  return { openLodge, trailProg, trailOn, near, trailEnd, inject, heldOn, heldDone, heldProg, compLine, TRAIL_LINES, VAULT_LINES, ECHO, PACK, VAULT, idx };
})();
if (typeof module !== "undefined") module.exports = NCSTORY2;
