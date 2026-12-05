/* nc_remember.js: THE REMEMBERING for the NEW CAMPAIGN (CAMPAIGN2.md §3.2, Act IV "Speak Her Name", §6 finale). [OURS]
   Hidden: nothing shows unless CAMPAIGN2.on(S).

   Three ways the north remembers its forgotten goddess, all open-world and collectible:
     MURALS  — every Nordic barrow, Dwemer ruin, old temple, landmark and shrine (64 sites) holds a chiselled mural: a figure
               by a fire with the face scraped off. Before the midpoint you can only STUDY it (a curiosity, no hint).
               After the midpoint you RESTORE it with a short brush mini-game (tap the scraped patches clean).
     TALES   — every city and town inn (25) has a storyteller. Before the midpoint: listen (buy a round to hear the end) and
               collect the tale. After the midpoint the teller "suddenly remembers" a verse: RETELL it (counts).
     HEARTHS — every village and farm (36) has a cold hearth. After the midpoint: RELIGHT it with one Firewood.
   Each restored mural, retold tale and relit hearth adds 1 to S.nc2.remembered (a number; NCBOSS Hearthlight reads it
   for Nhal's last phase) and 1 to its hold's Remembrance. Nhal's WHITE PATCHES (places the Quiet has blanked out after
   the midpoint) heal when their hold is remembered enough (WHITE_HEAL) or when that place itself is remembered.

   Story hooks (Acts III+ set flags, nothing here guesses the story):
     S.nc2f.midpoint (or S.nc2f["quest:nc_midpoint"]) → restoring / retelling / relighting open, white patches appear.
     NCREM.midpoint(S) · NCREM.score(S) → { total, murals, tales, hearths, byHold } · NCREM.remembered(S) → number
     NCREM.blank(S, place) → true while Nhal has erased that place's name · NCREM.on(fn) → called after every remembering
   State: S.nc2.rem = { seen: {site:1}, murals: {site:1}, started: {taleId:1}, heard: {taleId:1}, tales: {town:1}, hearths: {place:1} }
   UI: NCREM.mount(api) (ui.js) puts a card under the map when you stand somewhere that remembers, NCREM.journal() is the
   Journal → Lore page, NCREM.drawMap(g, P, sc, t, rm) draws the white patches and markers (map.js). */
const NCREM = (() => {
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pname = (n) => { try { return typeof I18N !== "undefined" && I18N.name ? I18N.name("place", n, n) : n; } catch (e) { return n; } };
  const WHITE_HEAL = 4;   // a hold remembered this many times heals all its white patches
  const ROUND = 5;        // gold for a round, to hear a tale's ending

  // ---------------------------------------------------------------- the sites (built once from the world)
  let SITES = null;
  function sites() {
    if (SITES) return SITES;
    const W = typeof WORLD !== "undefined" ? WORLD : null, out = { murals: [], inns: [], hearths: [] };
    if (!W || !W.places) return (SITES = out);
    const th = W.placeThemes || {};
    for (const [n, p] of Object.entries(W.places)) {
      const k = p[2], t = th[n] && th[n][0];
      if (t === "barrow" || t === "dwemer" || t === "temple" || k === "landmark" || k === "shrine") out.murals.push(n);
      if (k === "city" || k === "town") out.inns.push(n);
      if (k === "town" || k === "farm") out.hearths.push(n);
    }
    return (SITES = out);
  }
  const holdOf = (n) => { try { const p = WORLD.places[n]; return (p && WORLD.holdAt ? WORLD.holdAt([p[0], p[1]]) : "") || "?"; } catch (e) { return "?"; } };

  // ---------------------------------------------------------------- what the murals show once restored (8 scenes)
  const MURAL = [
    { en: "A woman by a fire, her hands open. Around her, people say each other's names; the words are carved as sparks.", pl: "Kobieta przy ogniu, z otwartymi dłońmi. Wokół niej ludzie wypowiadają swoje imiona; słowa wyryto jak iskry." },
    { en: "A long table under the mountains. The woman pours warmth into every cup, and the cups are homes.", pl: "Długi stół pod górami. Kobieta nalewa ciepło do każdego kubka, a kubki są domami." },
    { en: "Six hungry shapes at the edge of the world. Between them and the villages: only a ring of hearths.", pl: "Sześć głodnych kształtów na krańcu świata. Między nimi a wioskami: tylko krąg palenisk." },
    { en: "The woman kneels and pours herself into the ground. Under the stone, every hearth glows at once.", pl: "Kobieta klęka i wlewa się w ziemię. Pod kamieniem wszystkie paleniska rozżarzają się naraz." },
    { en: "Priests in grey ash robes chisel a face off a wall. One of them is weeping.", pl: "Kapłani w szatach z popiołu skuwają ze ściany twarz. Jeden z nich płacze." },
    { en: "A child by a cold hearth whispers a name. The fire answers.", pl: "Dziecko przy zimnym palenisku szepcze imię. Ogień odpowiada." },
    { en: "A spark drifting from a dying fire, falling toward a road where a cart full of prisoners waits.", pl: "Iskra uciekająca z gasnącego ognia, opadająca ku drodze, na której czeka wóz pełen więźniów." },
    { en: "A wedding in front of a hearth: the couple's names are carved larger than the jarl's.", pl: "Ślub przed paleniskiem: imiona pary wyryto większe niż imię jarla." },
  ];
  const SCRAPED = { en: "A figure by a fire, the face scraped off with a chisel. Someone worked hard to make it forgettable.", pl: "Postać przy ogniu, twarz skuta dłutem. Ktoś bardzo się starał, żeby dało się ją zapomnieć." };

  // ---------------------------------------------------------------- inn tales (10 local legends; towns share them by hash)
  const T = (en, pl) => ({ en, pl });
  const TALES = [
    { id: "lantern_widow", title: T("The Widow's Lantern", "Latarnia wdowy"),
      lines: [T("A widow kept a lantern in her window for a husband lost at sea.", "Wdowa trzymała w oknie latarnię dla męża, którego zabrało morze."),
        T("Forty winters she lit it. Forty winters nothing came.", "Przez czterdzieści zim ją zapalała. Przez czterdzieści zim nikt nie przyszedł."),
        T("On the forty-first, a ship with no crew ran aground below her house.", "W czterdziestej pierwszej pod jej domem osiadł statek bez załogi."),
        T("Its hold was full of lanterns, every one still lit.", "Ładownia była pełna latarni i każda wciąż się paliła.")],
      end: T("She climbed aboard, and the ship sailed off with her. The lantern in her window still burns.", "Weszła na pokład i statek odpłynął razem z nią. Latarnia w jej oknie płonie do dziś."),
      verse: T("…and my granny said the widow wasn't alone at that window. A warm woman sat with her and said her husband's name, so she wouldn't forget it.", "…a babka mówiła, że wdowa nie siedziała w tym oknie sama. Siedziała z nią ciepła kobieta i powtarzała imię męża, żeby go nie zapomniała.") },
    { id: "troll_debt", title: T("The Troll Who Kept Accounts", "Troll, który prowadził rachunki"),
      lines: [T("A troll under a bridge charged one copper per crossing.", "Troll spod mostu brał miedziaka za każde przejście."),
        T("He wrote every copper on the stones with his claw.", "Każdego miedziaka zapisywał pazurem na kamieniach."),
        T("One day a girl crossed and paid him with a song instead.", "Pewnego dnia dziewczyna przeszła i zapłaciła mu piosenką."),
        T("He didn't know how to write a song down. It drove him mad.", "Nie wiedział, jak zapisać piosenkę. Doprowadziło go to do szału.")],
      end: T("So he learned to sing it back. Travellers still hear him on foggy nights, and they cross for free.", "Więc nauczył się ją śpiewać. Podróżni wciąż go słyszą w mgliste noce i przechodzą za darmo."),
      verse: T("…and the song had a name in it. The troll hums the name too, though he doesn't know whose it is.", "…a w tej piosence było imię. Troll nuci i to imię, choć nie wie, czyje jest.") },
    { id: "empty_chair", title: T("The Empty Chair", "Pusty stołek"),
      lines: [T("In this very inn there was always one chair nobody sat on.", "W tej właśnie karczmie zawsze stał stołek, na którym nikt nie siadał."),
        T("The old innkeeper set a cup in front of it every night.", "Stary karczmarz co wieczór stawiał przed nim kubek."),
        T("When asked who for, he'd just say: 'For whoever we forgot.'", "Pytany, dla kogo, odpowiadał tylko: „Dla tego, kogo zapomnieliśmy”."),
        T("When he died, they threw the chair out.", "Kiedy umarł, stołek wyrzucono.")],
      end: T("The next morning it was back by the fire, and the cup was empty.", "Następnego ranka stał z powrotem przy ogniu, a kubek był pusty."),
      verse: T("…wait. I remember now. He said 'for HER'. Every night, 'for her'. How did I forget that?", "…zaraz. Już pamiętam. Mówił „dla NIEJ”. Co wieczór: „dla niej”. Jak mogłem o tym zapomnieć?") },
    { id: "frost_bride", title: T("The Frost Bride", "Lodowa panna młoda"),
      lines: [T("A hunter married a woman he found asleep in the snow.", "Myśliwy poślubił kobietę, którą znalazł śpiącą w śniegu."),
        T("She was kind and quiet, and she never sat near the fire.", "Była dobra i cicha, i nigdy nie siadała przy ogniu."),
        T("One winter he begged her to warm herself, just once.", "Pewnej zimy błagał ją, żeby choć raz się ogrzała."),
        T("She smiled and stepped to the hearth.", "Uśmiechnęła się i podeszła do paleniska.")],
      end: T("In the morning there was only a puddle and a sprig of snowberries. He planted them by the door.", "Rano została tylko kałuża i gałązka śnieżnych jagód. Posadził je przy drzwiach."),
      verse: T("…and the old folk say the fire wasn't cruel. It just knew her name, and she'd forgotten it.", "…a starzy mówią, że ogień wcale nie był okrutny. Po prostu znał jej imię, a ona swoje zapomniała.") },
    { id: "giant_shepherd", title: T("The Giant's Lullaby", "Kołysanka olbrzyma"),
      lines: [T("A giant came down to a village every spring, and everyone hid.", "Każdej wiosny do wsi schodził olbrzym i wszyscy się chowali."),
        T("He only ever sat by the well and hummed.", "A on tylko siadał przy studni i nucił."),
        T("A deaf boy walked up to him, because he couldn't hear how scary it was.", "Głuchy chłopiec podszedł do niego, bo nie słyszał, jak to straszne."),
        T("The giant gave him a mammoth's tooth and went home.", "Olbrzym dał mu kieł mamuta i wrócił do siebie.")],
      end: T("The boy grew up to be the best whittler in the hold. The tooth was his first piece.", "Chłopiec wyrósł na najlepszego snycerza w całym władztwie. Ten kieł był jego pierwszą rzeźbą."),
      verse: T("…the hum! I can hear it now: the giants hum to someone sitting by the fire. They always leave her a place.", "…to nucenie! Teraz je słyszę: olbrzymy nucą komuś, kto siedzi przy ogniu. Zawsze zostawiają jej miejsce.") },
    { id: "drowned_bell", title: T("The Bell Under the Lake", "Dzwon pod jeziorem"),
      lines: [T("There's a temple at the bottom of the lake. Nobody knows who built it.", "Na dnie jeziora stoi świątynia. Nikt nie wie, kto ją zbudował."),
        T("On still days you can hear its bell ring once.", "W bezwietrzne dni słychać, jak raz uderza jej dzwon."),
        T("A diver once swam down to see it.", "Pewien nurek popłynął kiedyś w dół, żeby ją zobaczyć."),
        T("He came back up with no breath left and a smile on his face.", "Wypłynął bez tchu i z uśmiechem na twarzy.")],
      end: T("He'd only say: 'It's warm down there.' He never swam again.", "Powiedział tylko: „Tam na dole jest ciepło”. Nigdy więcej nie nurkował."),
      verse: T("…it wasn't a temple, it was a hearth! Whole villages used to row out and say names over the water.", "…to nie była świątynia, to było palenisko! Całe wsie wypływały łodziami i wypowiadały imiona nad wodą.") },
    { id: "thief_of_names", title: T("The Thief of Names", "Złodziej imion"),
      lines: [T("A thief stole a merchant's name, and the merchant forgot who he was.", "Złodziej ukradł kupcowi imię i kupiec zapomniał, kim jest."),
        T("The thief tried to sell the name in Riften. Nobody wanted it.", "Złodziej próbował sprzedać to imię w Riften. Nikt go nie chciał."),
        T("He tried to wear it himself. It didn't fit.", "Spróbował nosić je sam. Nie pasowało."),
        T("In the end he walked it back to the merchant's door.", "W końcu odniósł je pod drzwi kupca.")],
      end: T("The merchant thanked him and hired him on the spot. They say it's the most honest shop in Skyrim now.", "Kupiec mu podziękował i od razu go zatrudnił. Podobno to teraz najuczciwszy sklep w Skyrim."),
      verse: T("…and he gave it back because a woman by his campfire asked him to. She said a name is a home.", "…a oddał je, bo poprosiła go o to kobieta przy jego ognisku. Powiedziała, że imię jest domem.") },
    { id: "mammoth_road", title: T("The Mammoth Who Knew the Way", "Mamut, który znał drogę"),
      lines: [T("A caravan lost in a blizzard followed an old mammoth.", "Karawana zagubiona w zamieci szła za starym mamutem."),
        T("It walked for three days without stopping.", "Szedł trzy dni bez postoju."),
        T("On the third night it stopped in front of a ruined house.", "Trzeciej nocy zatrzymał się przed zrujnowanym domem."),
        T("Inside, the hearth was still burning.", "W środku wciąż paliło się palenisko.")],
      end: T("Nobody had lived there for a hundred years. The caravan stayed till spring.", "Nikt tam nie mieszkał od stu lat. Karawana została do wiosny."),
      verse: T("…the fire was never lit by anyone. It was waiting. My grandfather swore the flames had a face.", "…tego ognia nikt nigdy nie rozpalił. On czekał. Dziadek przysięgał, że płomienie miały twarz.") },
    { id: "jarl_who_forgot", title: T("The Jarl Who Forgot His Hold", "Jarl, który zapomniał swojego holdu"),
      lines: [T("A jarl woke up one morning and couldn't remember his hold's name.", "Pewien jarl obudził się rano i nie pamiętał nazwy swojego holdu."),
        T("Then his steward forgot. Then the guards.", "Potem zapomniał zarządca. Potem straże."),
        T("By evening the hold wasn't on any map.", "Do wieczora całe władztwo zniknęło ze wszystkich map."),
        T("Only an old cook kept saying the name, stirring the soup.", "Tylko stara kucharka wciąż powtarzała jego nazwę, mieszając zupę.")],
      end: T("They made her jarl the next day. She ruled for thirty years and the soup was excellent.", "Następnego dnia zrobili z niej jarla. Rządziła trzydzieści lat, a zupa była wyborna."),
      verse: T("…and she said she learned it from her mother, who learned it at the hearth, from Her. Hjarta. That's the word I lost!", "…a mówiła, że nauczyła się go od matki, a matka przy palenisku, od Niej. Hjarta. To jest to słowo, które zgubiłem!") },
    { id: "last_candle", title: T("The Last Candle", "Ostatnia świeca"),
      lines: [T("During the worst winter anyone remembers, the whole town ran out of candles.", "W najgorszą zimę, jaką ktokolwiek pamięta, w całym mieście skończyły się świece."),
        T("Only one was left, in the house of a mean old miser.", "Została tylko jedna, w domu starego skąpca."),
        T("People came to buy its light. He laughed and shut the door.", "Ludzie przyszli kupić jej światło. Wyśmiał ich i zamknął drzwi."),
        T("That night the candle went out by itself.", "Tej nocy świeca zgasła sama.")],
      end: T("And every other hearth in town flared up at once. The miser froze; no one else did.", "A wszystkie inne paleniska w mieście nagle buchnęły ogniem. Skąpiec zamarzł; nikt poza nim."),
      verse: T("…fire goes where it's shared, my mother said. That's Her rule, the old rule. I'd forgotten it had an owner.", "…ogień idzie tam, gdzie się nim dzielą, mówiła matka. To Jej prawo, stare prawo. Zapomniałem, że miało właścicielkę.") },
  ];
  const TALE_BY = Object.fromEntries(TALES.map((t) => [t.id, t]));
  const taleOf = (town) => TALES[hash("tale:" + town) % TALES.length];
  const muralOf = (site) => MURAL[hash("mural:" + site) % MURAL.length];

  // ---------------------------------------------------------------- state and score
  function st(S) {
    S.nc2 = S.nc2 || {};
    const r = (S.nc2.rem = S.nc2.rem || {});
    for (const k of ["seen", "murals", "started", "heard", "tales", "hearths"]) r[k] = r[k] || {};
    return r;
  }
  const midpoint = (S) => !!(S && S.nc2f && (S.nc2f.midpoint || S.nc2f["quest:nc_midpoint"]));
  function score(S) {
    const r = (S && S.nc2 && S.nc2.rem) || {}, byHold = {};
    let murals = 0, tales = 0, hearths = 0;
    for (const n of Object.keys(r.murals || {})) { murals++; const h = holdOf(n); byHold[h] = (byHold[h] || 0) + 1; }
    for (const n of Object.keys(r.tales || {})) { tales++; const h = holdOf(n); byHold[h] = (byHold[h] || 0) + 1; }
    for (const n of Object.keys(r.hearths || {})) { hearths++; const h = holdOf(n); byHold[h] = (byHold[h] || 0) + 1; }
    return { total: murals + tales + hearths, murals, tales, hearths, byHold };
  }
  const remembered = (S) => score(S).total;
  const subs = [];
  function changed(S, what, where) {
    S.nc2 = S.nc2 || {};
    S.nc2.remembered = remembered(S);   // NCBOSS Hearthlight (nc_bossphases.js) and NCEMBER read this
    for (const fn of subs) try { fn(S, what, where); } catch (e) { /* a listener's problem */ }
  }
  const onChange = (fn) => { if (typeof fn === "function") subs.push(fn); };

  /* Nhal's white patches: after the midpoint about a quarter of each hold's villages, farms, landmarks and shrines lose
     their names. A patch heals once its hold is remembered WHITE_HEAL times, or once that very place is remembered. */
  function blankSet() {
    if (blankSet.c) return blankSet.c;
    const out = new Set(); if (typeof WORLD === "undefined" || !WORLD.places) return out;
    for (const [n, p] of Object.entries(WORLD.places)) if (/^(town|farm|landmark|shrine)$/.test(p[2]) && hash("blank:" + n) % 4 === 0) out.add(n);
    return (blankSet.c = out);
  }
  function blank(S, n) {
    if (!on(S) || !midpoint(S) || !blankSet().has(n)) return false;
    if (S.nc2f && S.nc2f.ending) return false;   // [nc-act6] the ending: every hearth flares and the white patches heal
    const r = (S.nc2 && S.nc2.rem) || {};
    if ((r.murals && r.murals[n]) || (r.tales && r.tales[n]) || (r.hearths && r.hearths[n])) return false;
    return (score(S).byHold[holdOf(n)] || 0) < WHITE_HEAL;
  }

  // ---------------------------------------------------------------- the actions
  const here = (S) => (S && !S.dungeon && !(S.trip && S.trip.status) ? S.location : null);
  /* what can be done where you stand: [{ k: "mural"|"tale"|"hearth", act, done, label, text }] */
  function options(S, n = here(S)) {
    if (!on(S) || !n) return [];
    const s = sites(), r = st(S), mp = midpoint(S), out = [];
    if (s.murals.includes(n)) {
      if (r.murals[n]) out.push({ k: "mural", done: true, label: L({ en: "Restored mural", pl: "Odnowiony fresk" }), text: L(muralOf(n)) });
      else if (mp) out.push({ k: "mural", act: "restore", label: L({ en: "Restore the mural", pl: "Odnów fresk" }), text: L(SCRAPED) });
      else out.push({ k: "mural", act: r.seen[n] ? "" : "study", done: !!r.seen[n], label: L({ en: "A scraped-out mural", pl: "Skuty fresk" }), text: L(SCRAPED) });
    }
    if (s.inns.includes(n)) {
      const tl = taleOf(n);
      if (r.tales[n]) out.push({ k: "tale", done: true, label: L(tl.title), text: L({ en: "Everyone here remembers it now.", pl: "Teraz pamiętają ją tu wszyscy." }) });
      else if (mp) out.push({ k: "tale", act: "retell", label: L({ en: "Retell the forgotten verse", pl: "Opowiedz zapomnianą zwrotkę" }), text: L(tl.title) });
      else {
        out.push({ k: "tale", act: "listen", done: !!r.heard[tl.id], label: L({ en: "Listen to the storyteller", pl: "Posłuchaj gawędziarza" }), text: L(tl.title) });
        if (r.started[tl.id] && !r.heard[tl.id]) out.push({
          k: "tale", act: "ending", disabled: (S.gold || 0) < ROUND,
          label: L({ en: "Hear the ending", pl: "Posłuchaj zakończenia" }),
          text: (S.gold || 0) < ROUND ? L({ en: `You need ${ROUND} gold.`, pl: `Potrzebujesz ${ROUND} szt. złota.` }) : L(tl.title)
        });
      }
    }
    if (mp && s.hearths.includes(n)) {
      if (r.hearths[n]) out.push({ k: "hearth", done: true, label: L({ en: "The village hearth burns", pl: "Palenisko we wsi płonie" }), text: "" });
      else out.push({ k: "hearth", act: "relight", label: L({ en: "Relight the old hearth", pl: "Rozpal stare palenisko" }), text: L({ en: "Needs 1 Firewood.", pl: "Potrzeba 1 drewna na opał." }) });
    }
    return out;
  }
  /* study a mural before the midpoint: a curiosity, nothing more */
  function study(S, n = here(S)) {
    if (!on(S) || !sites().murals.includes(n)) return null;
    st(S).seen[n] = 1;
    return L(SCRAPED);
  }
  /* restore (after the brush mini-game succeeded): counts toward the Remembering */
  function restore(S, n = here(S)) {
    if (!on(S) || !midpoint(S) || !sites().murals.includes(n)) return null;
    const r = st(S); if (r.murals[n]) return null;
    r.seen[n] = 1; r.murals[n] = 1; changed(S, "mural", n);
    return L(muralOf(n));
  }
  /* hear a tale; pay a round (ROUND gold) to hear its end. Returns { tale, lines[], end|null } */
  function listen(S, n = here(S), payRound = false) {
    if (!on(S) || !sites().inns.includes(n)) return null;
    const tl = taleOf(n), r = st(S);
    const paid = !!(payRound && r.started[tl.id] && !r.heard[tl.id] && (S.gold || 0) >= ROUND);
    if (paid) { S.gold -= ROUND; r.heard[tl.id] = 1; }
    r.started[tl.id] = 1;
    return { id: tl.id, title: L(tl.title), lines: tl.lines.map(L), end: r.heard[tl.id] ? L(tl.end) : null, paid };
  }
  function retell(S, n = here(S)) {
    if (!on(S) || !midpoint(S) || !sites().inns.includes(n)) return null;
    const r = st(S); if (r.tales[n]) return null;
    const tl = taleOf(n); r.heard[tl.id] = 1; r.tales[n] = 1; changed(S, "tale", n);
    return { title: L(tl.title), verse: L(tl.verse) };
  }
  function relight(S, n = here(S)) {
    if (!on(S) || !midpoint(S) || !sites().hearths.includes(n)) return { err: L({ en: "There's no old hearth here.", pl: "Nie ma tu starego paleniska." }) };
    const r = st(S); if (r.hearths[n]) return { err: L({ en: "It's already burning.", pl: "Już płonie." }) };
    const row = (S.inv || []).find((x) => x.item === "mat_firewood" && x.qty > 0);
    if (!row) return { err: L({ en: "You need 1 Firewood to relight it.", pl: "Potrzebujesz 1 drewna na opał, żeby je rozpalić." }) };
    if (typeof G !== "undefined" && G.take) G.take(S, row.id, 1); else row.qty -= 1;
    r.hearths[n] = 1; changed(S, "hearth", n);
    return { ok: L({ en: "The old hearth catches. Someone in the doorway says a name out loud, and doesn't know why.", pl: "Stare palenisko łapie ogień. Ktoś w drzwiach wypowiada na głos imię i sam nie wie dlaczego." }) };
  }

  // ---------------------------------------------------------------- the brush mini-game (restore a mural)
  /* 6 scraped patches in a 3×3 grid; tap each one 2 times to brush it clean. Deterministic per site (no dice). */
  function brushLayout(n) { const h = hash("brush:" + n), cells = []; for (let i = 0; i < 9; i++) cells.push(i); for (let i = 8; i > 0; i--) { const j = (h >>> (i % 24)) % (i + 1); [cells[i], cells[j]] = [cells[j], cells[i]]; } return cells.slice(0, 6).sort((a, b) => a - b); }
  function brushHTML(n) {
    const pick = new Set(brushLayout(n));
    let cells = ""; for (let i = 0; i < 9; i++) cells += `<button class="ncr-cell${pick.has(i) ? " dirt" : ""}" data-ncrb="${i}" data-left="${pick.has(i) ? 2 : 0}" aria-label="${esc(L({ en: "Patch", pl: "Fragment" }))}"></button>`;
    return `<div class="ncr-brush"><h3>${esc(L({ en: "Restore the mural", pl: "Odnów fresk" }))}</h3><p class="sub">${esc(L({ en: "Brush away the chisel scars: tap each dark patch until it's clean.", pl: "Zetrzyj ślady dłuta: stukaj w każdy ciemny fragment, aż będzie czysty." }))}</p>
      <div class="ncr-grid" data-site="${esc(n)}">${cells}</div><div class="row"><button class="btn sm" data-act="close">${esc(L({ en: "Leave it", pl: "Zostaw" }))}</button></div></div>`;
  }

  // ---------------------------------------------------------------- UI: the card under the map, the Journal page
  let api = null, loopT = null, lastSig = "";
  const me = () => (api ? api.S() : null);
  function cardHTML(S) {
    if (!(S && ((S.level || 1) >= 3 || (S.nc2f && S.nc2f.midpoint) || ((S.quests || {}).nc_act1 || {}).stage >= 1))) return "";   // [firsthour] not in a new hero's face right after the escape
    const ops = options(S);
    if (!ops.length) return "";
    const ic = { mural: "", tale: "", hearth: "" };
    return `<div class="ncr-card">${ops.map((o) => `<div class="ncr-strip ncr-${o.k}${o.done ? " done" : ""}"><span class="ncr-ic" aria-hidden="true">${ic[o.k]}</span><div class="ncr-t"><b>${esc(o.label)}</b>${o.text ? `<span class="sub">${esc(o.text)}</span>` : ""}</div>${o.act ? `<button class="btn sm${o.act === "study" || o.act === "listen" ? "" : " pri"}" data-ncr="${o.act}"${o.disabled ? " disabled" : ""}>${esc(L(ACT_LABEL[o.act]))}</button>` : ""}</div>`).join("")}</div>`;
  }
  const ACT_LABEL = { study: { en: "Study", pl: "Obejrzyj" }, restore: { en: "Restore", pl: "Odnów" }, listen: { en: "Listen", pl: "Słuchaj" }, ending: { en: `Buy a round · ${ROUND} gold`, pl: `Postaw kolejkę · ${ROUND} szt. złota` }, retell: { en: "Retell", pl: "Opowiedz" }, relight: { en: "Relight", pl: "Rozpal" } };
  function journal() {
    const S = me(); if (!S || !on(S)) return "";
    const s = sites(), r = st(S), sc = score(S), mp = midpoint(S);
    const seen = Object.keys(r.seen).length, heard = Object.keys(r.heard).length;
    if (!mp && !seen && !heard) return "";
    const holds = Object.entries(sc.byHold).sort((a, b) => b[1] - a[1]).map(([h, n]) => `<span class="chip">${esc(pname(h))} ${n}</span>`).join(" ");
    const tales = TALES.filter((t) => r.heard[t.id]).map((t) => `<li><b>${esc(L(t.title))}</b></li>`).join("");
    return `<div class="panel ncr-j"><h2>${esc(L({ en: "Lore", pl: "Opowieści" }))}</h2>
      ${mp ? `<p><b>${esc(L({ en: "The Remembering", pl: "Pamiętanie" }))}: ${sc.total}</b> · ${esc(L({ en: "murals", pl: "freski" }))} ${sc.murals}/${s.murals.length} · ${esc(L({ en: "tales", pl: "opowieści" }))} ${sc.tales}/${s.inns.length} · ${esc(L({ en: "hearths", pl: "paleniska" }))} ${sc.hearths}/${s.hearths.length}</p>${holds ? `<p class="sub">${holds}</p>` : ""}`
        : `<p class="sub">${esc(L({ en: "Murals studied", pl: "Obejrzane freski" }))}: ${seen}/${s.murals.length}</p>`}
      ${tales ? `<p class="sub">${esc(L({ en: "Tales heard", pl: "Wysłuchane opowieści" }))}: ${heard}/${TALES.length}</p><ul class="ncr-tales">${tales}</ul>` : ""}</div>`;
  }
  function render(force) {
    const S = me(), el = typeof document !== "undefined" ? document.getElementById("ncrem") : null; if (!S || !el) return;
    const html = cardHTML(S);
    if (!force && html === lastSig) return;
    lastSig = html; el.innerHTML = html;
  }
  function loop() {
    const S = me(); if (!S) return;
    if (!on(S)) { const el = document.getElementById("ncrem"); if (el && el.innerHTML) { el.innerHTML = ""; lastSig = ""; } return; }
    if (!document.getElementById("ncrem")) { const after = document.getElementById("trip") || document.getElementById("raid"); if (!after) return; const el = document.createElement("div"); el.id = "ncrem"; after.after(el); lastSig = ""; }   // [nc-retire] right under the trip line, above the gate strips: it's about where you stand, so it shows first on a phone
    { const dk = document.documentElement.classList.contains("pcmap") && document.getElementById("topcards"), me_ = document.getElementById("ncrem"); if (dk && me_ && me_.parentElement !== dk) dk.appendChild(me_); }   // [nc-screens] on a PC the strips join the left card dock, not the page under the side panel
    try { render(false); } catch (e) { console.warn("ncrem", e); }
    try {   // a new legend level waiting for a pick: say so once
      if (typeof NCLEGEND !== "undefined") { const p = NCLEGEND.pending(S); if (p > (loop.lp || 0) && api.toast) api.toast(L({ en: "Legend level up: pick a bonus in the Journal.", pl: "Nowy poziom legendy: wybierz premię w Dzienniku." })); loop.lp = p; }
    } catch (e) { /* legend optional */ }
  }
  function say(title, body) { if (api && api.showMessage) api.showMessage(title, body); }
  function onClick(e) {
    if (!api) return;
    const lb = e.target.closest("[data-ncl]");   // a legend-track pick (nc_legend.js)
    if (lb && typeof NCLEGEND !== "undefined") {
      const S = me(); if (!S || !NCLEGEND.pick(S, lb.dataset.ncl)) return;
      api.persist(true); const pane = lb.closest(".ncl-j"); if (pane) pane.outerHTML = NCLEGEND.journal(S);
      return api.toast(L({ en: "The north remembers you a little more.", pl: "Północ pamięta cię trochę lepiej." }));
    }
    const cell = e.target.closest("[data-ncrb]");
    if (cell) {
      const S = me(), grid = cell.closest(".ncr-grid"); if (!S || !grid) return;
      const left = +cell.dataset.left; if (left > 0) { cell.dataset.left = left - 1; if (left - 1 <= 0) cell.classList.remove("dirt"); else cell.classList.add("half"); }
      if (!grid.querySelector(".ncr-cell.dirt")) {
        const txt = restore(S, grid.dataset.site);
        api.closeModal(); api.persist(true); render(true);
        if (txt) say(L({ en: "The mural remembers", pl: "Fresk pamięta" }), txt);
      }
      return;
    }
    const b = e.target.closest("[data-ncr]"); if (!b) return;
    const S = me(); if (!S || !on(S)) return;
    const act = b.dataset.ncr, n = here(S);
    if (typeof SOUND !== "undefined") try { SOUND.fx("click"); } catch (er) { /* ignore */ }
    if (act === "study") { const t = study(S, n); api.persist(true); render(true); if (t) say(L({ en: "A scraped-out mural", pl: "Skuty fresk" }), t); return; }
    if (act === "restore") { api.openModal(brushHTML(n), "ncrsheet"); return; }
    if (act === "listen" || act === "ending") {
      const ending = act === "ending";
      if (ending) {
        const offer = options(S, n).find((o) => o.act === "ending");
        if (!offer || offer.disabled) return;
      }
      const t = listen(S, n, ending);
      if (!t) return; api.persist(true); render(true);
      say(t.title, t.lines.join("\n") + "\n\n" + (t.end || L({ en: `(Buy the teller a round for ${ROUND} gold to hear how it ends.)`, pl: `(Postaw gawędziarzowi kolejkę za ${ROUND} złota, żeby usłyszeć zakończenie.)` })));
      return;
    }
    if (act === "retell") { const t = retell(S, n); if (!t) return; api.persist(true); render(true); say(t.title, t.verse); return; }
    if (act === "relight") { const r = relight(S, n); if (r.err) return api.toast(r.err); api.persist(true); render(true); say(L({ en: "A hearth relit", pl: "Rozpalone palenisko" }), r.ok); }
  }
  /* ui.js: { S, persist, toast, showMessage, openModal, closeModal } */
  function mount(a) {
    api = a;
    if (!mount.bound && typeof document !== "undefined") { document.addEventListener("click", onClick); mount.bound = true; }
    clearInterval(loopT); loopT = setInterval(loop, 1500); loop();
  }

  // ---------------------------------------------------------------- the map: white patches and markers
  function drawMap(g, P, sc, t, rm) {
    const S = me(); if (!S || !on(S) || typeof WORLD === "undefined") return;
    const mp = midpoint(S), r = st(S), known = new Set(S.discovered || []);
    if (mp) {   // Nhal's white patches: places the Quiet has blanked out
      for (const n of blankSet()) {
        if (!blank(S, n)) continue;
        const p = WORLD.places[n]; if (!p) continue;
        const [cx, cy] = P([p[0], p[1]]), rad = 26 * sc, a = rm ? 0.5 : 0.42 + 0.08 * Math.sin((t || 0) * 0.6 + (hash(n) % 7));
        const gl = g.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        gl.addColorStop(0, `rgba(246,246,242,${a})`); gl.addColorStop(0.7, `rgba(240,240,236,${a * 0.55})`); gl.addColorStop(1, "rgba(240,240,236,0)");
        g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill();
      }
      // small ember marks on known villages whose hearth is still cold, and on known murals not yet restored
      const s = sites();
      for (const n of s.hearths) { if (r.hearths[n] || !known.has(n)) continue; const p = WORLD.places[n]; if (!p) continue; const [cx, cy] = P([p[0], p[1]]); g.fillStyle = "rgba(255,150,60,.85)"; g.beginPath(); g.arc(cx + 7 * sc, cy - 7 * sc, 2.6 * sc, 0, 7); g.fill(); }
      for (const n of s.murals) { if (r.murals[n] || !known.has(n)) continue; const p = WORLD.places[n]; if (!p) continue; const [cx, cy] = P([p[0], p[1]]); g.strokeStyle = "rgba(255,210,150,.9)"; g.lineWidth = 1.4 * sc; g.strokeRect(cx + 4 * sc, cy - 10 * sc, 5 * sc, 6 * sc); }
    }
  }

  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("nc-mural", { size: "1024×640", file: "nc-mural.webp", what: "A chiselled Nordic mural: a woman by a fire, face scraped off (before) / restored with warm light (after, second file nc-mural-restored)", where: "nc_remember.js (mural card, brush mini-game)" });
    ARTTODO.add("nc-hearth-relit", { size: "1024×640", file: "nc-hearth-relit.webp", what: "An old village hearth catching fire again, villagers in the doorway", where: "nc_remember.js (relight message)" });
  }

  return { on, sites, midpoint, score, remembered, blank, blankSet, options, study, restore, listen, retell, relight, brushLayout, brushHTML,
    cardHTML, journal, mount, drawMap, onChange, TALES, TALE_BY, MURAL, WHITE_HEAL, ROUND, taleOf, muralOf, holdOf, _reset: () => { SITES = null; blankSet.c = null; } };
})();
if (typeof module !== "undefined") module.exports = NCREM;
