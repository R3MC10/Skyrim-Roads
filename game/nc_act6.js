/* nc_act6.js: ACT VI of the new campaign, "The Unwritten", the finale, the ending and the epilogue "A Name Again"
   (CAMPAIGN2.md §6.4 Act VI, §6.5). [OURS] Hidden behind CAMPAIGN2.
   One main path, 14 stages, then the epilogue (4 stages). The Ashfold has reached Whiterun's walls. Odalys calls a
   council; every banner the north has left marches (no big battle: they hold the line, you go in with your companion and
   party); into the Ashfold: the Last Signpost (Hush Hounds), the Town With No Name (✦ it's Rorikstead, the village the
   Collector took in one night: the Unwritten filed it), the Chalk Fields (The Unmaking, a siege horror that erases map
   labels as it walks), the Door Without a House (✦ it asks for your name, and you find you've half-forgotten it: the
   debt's interest; your companion or your party says it for you); the White Horizon; the Unwritten, Nhal's endless
   white library: the wing of a forgotten war (Blanks), the wing of a forgotten child (✦ the empty book is Torvar's: the
   Vigil took him as a baby and the world forgot him first), the wing of a forgotten god (Hjarta's last, nearly empty
   book: everything you remembered in Act IV fills it); Nhal, the Quiet That Eats (four phases: the Hush, Unwriting, the
   Mirror Page, Hearthlight — nc_bossphases.js ncb_nhal; Hearthlight reads S.nc2.remembered); the final twist: beaten,
   Nhal begs not to be forgotten. The Hollow Princes are what's left of the first things the world forgot. Nhal was the
   hush a mother made before the first lullaby. You name him, and a named thing cannot be Hollow: he becomes a small,
   sad, ordinary star. The ending: Hjarta is rekindled (every hearth flares, the white patches heal, the Ashfold falls
   back), and the cost: the Ember gives her spark back, and the world forgets your name for a while.
   Epilogue "A Name Again": a stranger in Whiterun, your companion remembers (their final loyalty scene), the fates of
   the companions you met (by their sagas), the dragons wake (the thaw melts the old ice tombs). Flags: ending, epilogue,
   endgame, dragons, legend (nc_retire.js wakes the dragons; nc_endgame.js opens; nc_legend.js opens the legend track;
   nc_ember.js weakens the Ember to 60%; nc_remember.js heals the white patches; nc_regionsworld.js shrinks the Ashfold).
   Starts when Act V ends (nc_act5's last stage starts "nc_act6"). Also plays the boss-phase scenes (BOSSFIGHT.onPhase).
   Flags other content reads: nc6_council, nc6_banners, nc6_signpost, nc6_town, nc6_unmaking, nc6_door, nc6_library,
   nc6_war, nc6_child, nc6_hjarta, nc6_nhal, nc6_named, nc_act6_done, ending, nc6_stranger, nc6_loyal, nc6_fates,
   epilogue, endgame, dragons, legend, nc_epilogue_done. */
(() => {
  const t = NCQ.t;
  const F = NCQ.foe;
  const TORVAR = t("Torvar Ashring", "Torvar Popielny Pierścień"), ODALYS = t("Odalys Varn", "Odalys Varn"), BRENNA = t("Brenna Oakhollow", "Brenna Dębowa Dziupla");
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title, comp) => ({ name, title, comp });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";
  const remembered = (S) => { try { return typeof NCREM !== "undefined" && NCREM.score ? NCREM.score(S).total : (S.nc2 && S.nc2.remembered) || 0; } catch (e) { return 0; } };
  const remAtLeast = (n) => (S) => remembered(S) >= n;
  const joined = (id) => (S) => { try { return typeof NCFAC !== "undefined" && NCFAC.joined && NCFAC.joined(S, id); } catch (e) { return false; } };
  const DOM = typeof document !== "undefined";

  // ---------------------------------------------------------------- foes
  const FOES = {
    hounds: F(t("A pack of Hush Hounds", "Sfora Psów Ciszy"), 330, 22, ["demon", "beast"], { hollow: "hush_hound",
      text: t("Dogs nobody ever named come over the ash in a long grey line. None of them makes a sound. Neither, suddenly, do you.", "Psy, którym nikt nigdy nie dał imion, idą przez popiół długą szarą linią. Żaden nie wydaje dźwięku. Ty nagle też nie.") }),
    unmaking: F(t("The Unmaking", "Rozpisanie"), 430, 25, ["demon", "giant", "elite"], { hollow: "the_unmaking", boss: true, bossProf: "ncb_the_unmaking", epithet: "Siege horror of the Quiet That Eats",
      text: t("A hole in the world, walking. Where it steps, the chalk on the fields goes blank, and on your map the names of places flicker and go out.", "Dziura w świecie, która chodzi. Tam, gdzie stąpa, kreda na polach robi się pusta, a na twojej mapie nazwy miejsc migoczą i gasną.") }),
    blanks: F(t("The Regiment Nobody Remembers", "Pułk, którego nikt nie pamięta"), 250, 17, ["demon", "humanoid"], { hollow: "blank",
      text: t("Soldiers without faces march out of the shelves in perfect step, carrying banners with nothing on them. Somewhere, once, they died for something. Nobody wrote down what.", "Żołnierze bez twarzy wychodzą spomiędzy regałów równym krokiem, niosąc chorągwie, na których nic nie ma. Kiedyś, gdzieś, zginęli za coś. Nikt nie zapisał za co.") }),
    nhal: F(t("Nhal, the Quiet That Eats", "Nhal, Cisza, Która Pożera"), 660, 32, ["demon", "elite"], { hollow: "eraser", boss: true, bossProf: "ncb_nhal", epithet: "The Quiet That Eats",
      text: t("He has no face, no shape, no edge. He is the white space at the end of every book. When he turns toward you, you forget for a moment what you were about to say.", "Nie ma twarzy, kształtu ani krawędzi. Jest białym miejscem na końcu każdej księgi. Kiedy się do ciebie odwraca, na chwilę zapominasz, co chciałeś powiedzieć.") }),
  };

  // ---------------------------------------------------------------- rewards
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_full_page: { name: "A Page Full of Names", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true,
      desc: "A page from Hjarta's book. It was blank. Now it's full, edge to edge, with the names of every mural, tale and hearth you remembered, in your handwriting." },
    nc_star_shard: { name: "Star of the Quiet", slot: "misc", weight: 0, value: 0, noTrade: true,
      desc: "A tiny, cold, ordinary star, no bigger than a hazelnut. It hums very quietly, like someone about to sing a child to sleep." },
    nc_hearthbrand: { name: "Hearthbrand", slot: "weapon", hands: 1, skill: "One-Handed", damage: 21, weight: 11, value: 4200, unique: true,
      desc: "A sword forged from the iron of the Door Without a House. It's always warm, and when you hold it near a cold hearth the fire takes again.",
      enchant: { effect: "fire", magnitude: 18, max_magnitude: 36, base_cost: 14, capacity: 1800 } },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_named_quiet", name: "Artifact: The Named Quiet", cat: "artifact", owner: "nhal", value: 5000,
      desc: "The last of Nhal: a hush you can carry. When you name a thing, it stays named. Foes can't silence you, and the first blow against you in a fight goes quiet.",
      pfx: [["statusshort", 1, {}], ["in", 0.06, {}]], on: [{ ev: "turn", ch: 0.12, do: { guard: 1 }, say: "the Named Quiet hushes the blow" }] });
    TRINKETS.define({ id: "tk_nc_ember_ash", name: "Keepsake: The Last of the Ember", cat: "keepsake", rarity: "epic", value: 1, noTrade: true,
      desc: "A pinch of warm ash in a twist of cloth. Everything you were, given back. It still glows a little when someone says your name.",
      pfx: [["enctalk", 0.06, {}], ["ember", 0.1, {}]], on: [{ ev: "heal", do: { healPct: 0.04 }, say: "the last of the Ember glows" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "A Page Full of Names": "Strona pełna imion", "A page from Hjarta's book. It was blank. Now it's full, edge to edge, with the names of every mural, tale and hearth you remembered, in your handwriting.": "Strona z księgi Hjarty. Była pusta. Teraz jest pełna, od brzegu do brzegu, imion każdego malowidła, opowieści i paleniska, które przywróciłeś pamięci, twoim pismem.",
    "Star of the Quiet": "Gwiazda Ciszy", "A tiny, cold, ordinary star, no bigger than a hazelnut. It hums very quietly, like someone about to sing a child to sleep.": "Maleńka, zimna, zwyczajna gwiazda, nie większa od orzecha laskowego. Nuci bardzo cicho, jak ktoś, kto zaraz zaśpiewa dziecku do snu.",
    "Hearthbrand": "Ogniskomiecz", "A sword forged from the iron of the Door Without a House. It's always warm, and when you hold it near a cold hearth the fire takes again.": "Miecz wykuty z żelaza Drzwi bez Domu. Zawsze jest ciepły, a kiedy trzymasz go przy zimnym palenisku, ogień znów się zajmuje.",
    "Artifact: The Named Quiet": "Artefakt: Nazwana Cisza", "The last of Nhal: a hush you can carry. When you name a thing, it stays named. Foes can't silence you, and the first blow against you in a fight goes quiet.": "Ostatek Nhala: cisza, którą można nosić. Kiedy coś nazwiesz, zostaje nazwane. Wrogowie nie mogą cię uciszyć, a pierwszy cios w walce cichnie.",
    "the Named Quiet hushes the blow": "Nazwana Cisza ucisza cios",
    "Keepsake: The Last of the Ember": "Pamiątka: Ostatek Żarzewia", "A pinch of warm ash in a twist of cloth. Everything you were, given back. It still glows a little when someone says your name.": "Szczypta ciepłego popiołu w zawiniątku. Wszystko, czym byłeś, oddane. Wciąż lekko się żarzy, kiedy ktoś wypowiada twoje imię.",
    "the last of the Ember glows": "ostatek Żarzewia się żarzy",
    "Siege horror of the Quiet That Eats": "Oblężnicza groza Ciszy, Która Pożera", "The Quiet That Eats": "Cisza, Która Pożera",
    "Blanks": "Bezimienni",
  });

  // ---------------------------------------------------------------- scenes (scenes.js shape)
  const SC = (def) => SCENEHOOK.define({ nc2: true, resume: true, ...def });
  const ring = (cx, cy, r, n = 12) => Array.from({ length: n }, (_, i) => [+(cx + Math.cos((i / n) * Math.PI * 2) * r).toFixed(4), +(cy + Math.sin((i / n) * Math.PI * 2) * r * 0.8).toFixed(4)]);
  SC({ id: "nc6_open", title: t("The Unwritten", "Niezapisane"), mood: "night", shots: [
    { kind: "still", art: "nc6-walls", paint: "ash", pan: "out", what: "Dawn on Whiterun's walls: below them, where the tundra used to be, a grey sea of ash with half-erased farmhouses standing in it; guards on the wall look down in silence; snow and ash falling together",
      lines: [t("In the morning the guards on Whiterun's walls stop talking to each other. There's no need. Everybody can see it.", "Rano strażnicy na murach Białej Grani przestają ze sobą rozmawiać. Nie ma potrzeby. Wszyscy to widzą."),
        t("The Ashfold has reached the foot of the hill. Farms stand in it like boats in fog, their doors gone, their names gone. You can't hear the river any more.", "Popielisko dotarło do stóp wzgórza. Zagrody stoją w nim jak łodzie we mgle, bez drzwi, bez nazw. Nie słychać już rzeki.")] },
    { kind: "card", title: t("Act VI: The Unwritten", "Akt VI: Niezapisane"), text: t("Everything the world forgot has a shelf. Go and read.", "Wszystko, o czym świat zapomniał, ma swoją półkę. Idź i czytaj.") },
  ] });
  SC({ id: "nc6_march", title: t("Banners to the Ashfold", "Chorągwie na Popielisko"), mood: "dawn", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.52, y: 0.52, z: 1.4 }, { at: 4200, x: 0.6, y: 0.565, z: 2.4 }], land: true,
      fx: [{ type: "border", from: ring(0.6, 0.57, 0.08), to: ring(0.6, 0.57, 0.08), color: "#3a3532", edge: "#d8d4cc", t0: 0, t1: 4200 },
        { type: "pin", at: [0.5357, 0.5441], label: t("Whiterun", "Biała Grań"), t0: 300, t1: 4200 },
        { type: "glow", at: [0.612, 0.566], color: "255,190,110", r: [0.0, 0.03], t0: 1200, t1: 4200 },
        { type: "pin", at: [0.612, 0.566], label: t("Ashfold Rim Camp", "Obóz na Skraju Popieliska"), t0: 2400, t1: 4200 }],
      lines: [t("Grey shields from Windhelm. Green and gold from the Accord. Brenna's lanterns. Vaalheim's people carrying fire in clay pots. A handful of Falmer, blinking at the daylight. What's left of the Vigil, walking at the back with their rings turned inward.", "Szare tarcze z Wichrowego Tronu. Zieleń i złoto Przymierza. Latarnie Brenny. Ludzie z Vaalheimu niosący ogień w glinianych garnkach. Garstka Falmerów mrugających w świetle dnia. Resztka Czuwających idąca na końcu, z pierścieniami obróconymi do środka."),
        t("They won't go in. They'll hold the edge. Someone small has to walk into the middle of the page.", "Oni nie wejdą. Będą trzymać krawędź. Ktoś mały musi wejść na środek strony.")] },
  ] });
  SC({ id: "nc6_ashfold", title: t("The Ashfold", "Popielisko"), mood: "ash", shots: [
    { kind: "still", art: "nc6-ashfold", paint: "ash", pan: "right", what: "WOW reveal: ash dunes under a white sky; a half-erased town (houses with no doors, signposts with no words, a well with no bucket); a sound-wave of snow frozen mid-air; tiny party figures walking in",
      lines: [t("Inside the Ashfold, the world is a draft somebody gave up on. Houses with no doors. Signposts with nothing on them. A market where every stall is selling the same blank cloth.", "Wewnątrz Popieliska świat jest szkicem, który ktoś porzucił. Domy bez drzwi. Drogowskazy, na których nic nie ma. Targ, gdzie każdy stragan sprzedaje to samo puste płótno."),
        t("Sounds stop in the middle. A crow starts to caw and simply doesn't finish. Your own footsteps go quiet a few seconds after you take them.", "Dźwięki urywają się w połowie. Wrona zaczyna krakać i po prostu nie kończy. Twoje własne kroki cichną kilka sekund po tym, jak je stawiasz.")] },
  ] });
  SC({ id: "nc6_unmaking", title: t("The Unmaking", "Rozpisanie"), mood: "fight", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.66, y: 0.6, z: 2.6 }, { at: 3600, x: 0.66, y: 0.6, z: 3.2 }], land: true,
      fx: [{ type: "patches", color: "240,238,232", at: [[0.668, 0.606], [0.684, 0.598], [0.652, 0.578], [0.636, 0.6]], r: [0.0, 0.016], t0: 400, t1: 3400 }],
      lines: [t("Something huge is walking across the Chalk Fields. You don't see it so much as see where it has been: on your map, one by one, the names of places go white and empty.", "Coś ogromnego idzie przez Kredowe Pola. Nie tyle je widzisz, co widzisz, gdzie już było: na twojej mapie, jedna po drugiej, nazwy miejsc bieleją i znikają.")] },
  ] });
  SC({ id: "nc6_library", title: t("The Unwritten", "Niezapisane"), mood: "dungeon", shots: [
    { kind: "still", art: "nc6-library", paint: "void", pan: "in", sfx: "page", what: "WOW reveal: an endless white library, shelves of blank white books rising out of sight in every direction, soft white light, aisles curving away like streets; the party small at the entrance; as they pass, a few books nearest them blush with faint writing",
      lines: [t("Through the Door Without a House: shelves. White shelves, white books, white light, going up out of sight and off forever in every direction.", "Przez Drzwi bez Domu: regały. Białe regały, białe księgi, białe światło, ciągnące się w górę poza zasięg wzroku i w każdą stronę bez końca."),
        t("Every book is blank. Every forgotten thing there ever was has a shelf here. The shelves hum, very quietly, like someone waiting to be asked.", "Każda księga jest pusta. Każda zapomniana rzecz, jaka kiedykolwiek istniała, ma tu półkę. Regały nucą, bardzo cicho, jak ktoś, kto czeka, aż go zapytają."),
        t("As you walk past, the books nearest you blush with ink. A word. A name. The Ember remembers for them.", "Kiedy przechodzisz, księgi najbliżej ciebie rumienią się atramentem. Słowo. Imię. Żarzewie pamięta za nie.")] },
    { kind: "card", title: t("The Unwritten", "Niezapisane"), text: t("Realm of Nhal, the Quiet That Eats", "Królestwo Nhala, Ciszy, Która Pożera") },
  ] });
  SC({ id: "nc6_nhal", title: t("The Quiet That Eats", "Cisza, Która Pożera"), mood: "fight", shots: [
    { kind: "still", art: "nc6-nhal", paint: "void", pan: "in", what: "The heart of the white library: a round reading room, every book open and blank, and in the middle a tall absence shaped like nothing — a white space with soft edges where the eye slides off; the party's shadows are the only dark things in the room",
      lines: [t("The last reading room. Every book on every desk is open, and every page is empty.", "Ostatnia czytelnia. Każda księga na każdym pulpicie jest otwarta i każda strona jest pusta."),
        t("In the middle of the room there's a place where there is nothing at all. Your eyes keep sliding off it. That's him.", "Pośrodku sali jest miejsce, w którym nie ma zupełnie nic. Oczy ciągle się z niego ześlizgują. To on."),
        t("He doesn't speak. Speaking would be a waste of quiet.", "Nie mówi. Mówienie byłoby marnowaniem ciszy.")] },
  ] });
  // the boss-phase scenes named in nc_bossphases.js (ncb_nhal)
  SC({ id: "nc_nhal_unwriting", title: t("Unwriting", "Rozpisywanie"), mood: "fight", shots: [
    { kind: "card", title: t("Unwriting", "Rozpisywanie"), text: t("He reaches into you and starts rubbing things out. A spell you've known for years. The name of your sword. Hold on to what you can.", "Sięga w ciebie i zaczyna wycierać. Zaklęcie, które znasz od lat. Imię twojego miecza. Trzymaj się tego, co możesz.") },
  ] });
  SC({ id: "nc_nhal_mirror", title: t("The Mirror Page", "Lustrzana Strona"), mood: "fight", shots: [
    { kind: "card", title: t("The Mirror Page", "Lustrzana Strona"), text: t("The white space takes a shape. Yours. Your face, your gear, the way you stand. You're fighting the only person who knows every one of your tricks.", "Białe miejsce przybiera kształt. Twój. Twoja twarz, twój ekwipunek, sposób, w jaki stoisz. Walczysz z jedyną osobą, która zna każdą twoją sztuczkę.") },
  ] });
  SC({ id: "nc_nhal_hearthlight", title: t("Hearthlight", "Blask Ogniska"), mood: "dawn", shots: [
    { kind: "still", art: "nc6-hearthlight", paint: "fire", pan: "in", what: "The white reading room flooded with warm gold light pouring through every blank book; the outlines of murals, inns and hearths glowing in the light like a map; the hero's hands bright with fire that doesn't burn",
      lines: [t("Then the books start to fill. Every mural you brushed clean. Every tale you finished in an inn. Every cold hearth you lit again. They pour in through the pages like light through a window.", "A potem księgi zaczynają się zapełniać. Każde malowidło, które oczyściłeś. Każda opowieść, którą dokończyłeś w karczmie. Każde zimne palenisko, które rozpaliłeś na nowo. Wlewają się przez strony jak światło przez okno."),
        t("The north is remembering. All at once. And it's remembering through you.", "Północ sobie przypomina. Cała naraz. I przypomina sobie przez ciebie.")] },
  ] });
  SC({ id: "nc6_star", title: t("A Name for the Quiet", "Imię dla Ciszy"), mood: "night", shots: [
    { kind: "still", art: "nc6-star", paint: "night", pan: "out", what: "The white library dissolving into a night sky; in the hero's cupped hands a tiny, cold, ordinary star; the party gathered close around it like around a candle",
      lines: [t("You say the name. He hears it.", "Wypowiadasz imię. On je słyszy."),
        t("The white space folds smaller and smaller, until what's left in your hands is a tiny cold star, no bigger than a hazelnut, humming very quietly to itself.", "Białe miejsce składa się coraz mniejsze i mniejsze, aż w twoich dłoniach zostaje maleńka zimna gwiazda, nie większa od orzecha laskowego, nucąca coś bardzo cicho sama do siebie."),
        t("A named thing can't be Hollow. It's only a star now. A small, sad, ordinary one. You let it go, and it goes up and finds a gap in the sky.", "Rzecz nazwana nie może być Pustką. To już tylko gwiazda. Mała, smutna, zwyczajna. Wypuszczasz ją, a ona idzie w górę i znajduje lukę na niebie.")] },
  ] });
  SC({ id: "nc6_ending", title: t("The Hearth Rekindled", "Rozpalone Ognisko"), mood: "dawn", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.5, y: 0.55, z: 2.2 }, { at: 5200, x: 0.5, y: 0.45, z: 1.0 }], land: true,
      fx: [{ type: "tint", color: "255,196,120", a: [0, 0.32], t0: 0, t1: 5200 },
        { type: "glow", at: [0.5357, 0.5441], color: "255,190,110", r: [0.0, 0.5], t0: 300, t1: 5000 },
        { type: "border", from: ring(0.6, 0.57, 0.08), to: ring(0.652, 0.588, 0.035), color: "#3a3532", edge: "#f0e0c0", t0: 600, t1: 4600 }],
      lines: [t("At the same moment, in every house in the north, every hearth flares up. Cold fireplaces that haven't been lit in a hundred years catch by themselves. Somebody in Windhelm laughs out loud for no reason.", "W tej samej chwili, w każdym domu na północy, każde palenisko buchnie płomieniem. Zimne kominki, nierozpalane od stu lat, zajmują się same. Ktoś w Wichrowym Tronie śmieje się na głos bez powodu."),
        t("The white patches on the map fill in with names. The Ashfold shrinks back from Whiterun like a tide going out.", "Białe plamy na mapie wypełniają się nazwami. Popielisko cofa się od Białej Grani jak odpływ.")] },
    { kind: "still", art: "nc6-hjarta", paint: "fire", pan: "in", what: "A woman made of hearth-light (Hjarta), kneeling by a small fire in a plain farmhouse, holding the hero's face in both hands; the hero's own glow flowing back into her; warm, quiet, sad",
      lines: [t("She's sitting by an ordinary fire in an ordinary house. Hjarta. Warm all the way through now. She takes your face in her hands.", "Siedzi przy zwyczajnym ogniu w zwyczajnym domu. Hjarta. Teraz ciepła na wskroś. Bierze twoją twarz w dłonie."),
        t("\"To light a god, you give back her spark. And the old pact keeps its balance: for a while, the world will forget your name. Not forever. Names come back. That's the whole point of them.\"", "„Żeby rozpalić boginię, oddajesz jej iskrę. A stary pakt trzyma równowagę: przez jakiś czas świat zapomni twoje imię. Nie na zawsze. Imiona wracają. Po to właśnie są.”"),
        t("The fire in your hands goes out. It doesn't hurt. You're just a person now. It's strange how heavy that feels, and how good.", "Ogień w twoich dłoniach gaśnie. Nie boli. Jesteś teraz po prostu człowiekiem. Dziwne uczucie: ciężko, a zarazem dobrze.")] },
  ] });
  SC({ id: "nc6_credits", title: t("Roads of the North", "Drogi Północy"), mood: "night", shots: [
    { kind: "card", title: t("Roads of the North", "Drogi Północy"), text: t("The Unremembered", "Niezapamiętani") },
    { kind: "card", title: t("Made by", "Stworzyli"), text: t("Remigiusz and Kacper, and every friend who walked these roads with them. Written and built with Claude.", "Remigiusz i Kacper oraz każdy przyjaciel, który szedł z nimi tymi drogami. Napisane i zbudowane z Claude'em.") },
    { kind: "card", title: t("Thank you for playing", "Dziękujemy za grę"), text: t("The north remembers you. Give it a little while.", "Północ cię pamięta. Daj jej chwilę.") },
  ] });
  SC({ id: "nc6_stranger", title: t("A Stranger in Whiterun", "Obcy w Białej Grani"), mood: "day", shots: [
    { kind: "still", art: "nc6-stranger", paint: "dawn", pan: "left", what: "Whiterun's market on a bright morning after the ending: stalls busy, banners up, hearth smoke from every chimney; the hero walking through and nobody looking twice",
      lines: [t("Whiterun is loud again. Smoke from every chimney. Children chasing a dog through the market.", "W Białej Grani znów jest gwarno. Dym z każdego komina. Dzieci gonią psa przez targ."),
        t("Nobody looks at you twice. The guard at the gate asks your business. The woman who sold you bread every morning for a year smiles politely and asks if you're new in town.", "Nikt nie patrzy na ciebie dwa razy. Strażnik przy bramie pyta, w jakiej sprawie. Kobieta, która przez rok co rano sprzedawała ci chleb, uśmiecha się grzecznie i pyta, czy {g:jesteś tu nowy|jesteś tu nowa}."),
        t("On the steps of the Bannered Mare, somebody is telling the story of the one who walked into the Ashfold. They get your name wrong. You don't correct them.", "Na schodach Gospody pod Malowaną Klaczą ktoś opowiada historię tego, kto wszedł w Popielisko. Przekręca twoje imię. Nie poprawiasz go.")] },
  ] });
  SC({ id: "nc6_dragons", title: t("The Thaw", "Odwilż"), mood: "night", shots: [
    { kind: "still", art: "nc6-dragons", paint: "snow", pan: "in", sfx: "roar", what: "Night, high mountains: an ancient ice tomb cracking open in the warm wind, meltwater running; inside the ice, a huge dragon's eye opening, gold and slit-pupiled",
      lines: [t("Hjarta's warmth runs under the mountains for the first time in twelve hundred years. Snow that never melted starts to drip.", "Ciepło Hjarty płynie pod górami pierwszy raz od tysiąca dwustu lat. Śnieg, który nigdy nie topniał, zaczyna kapać."),
        t("High on the Throat of the World, an old tomb of ice cracks along its length. Something inside it, something very big, opens one golden eye.", "Wysoko na Gardle Świata stary lodowy grobowiec pęka na całej długości. Coś w środku, coś bardzo dużego, otwiera jedno złote oko.")] },
    { kind: "card", title: t("The dragons wake", "Smoki się budzą"), text: t("The story is over. The north is not.", "Opowieść się skończyła. Północ nie.") },
  ] });

  // ---------------------------------------------------------------- boss-phase scenes (any NCBOSS phase with a scene)
  if (typeof BOSSFIGHT !== "undefined" && BOSSFIGHT.onPhase) BOSSFIGHT.onPhase((sess, n, d) => {
    if (!DOM || !d || !d.scene || !SCENEHOOK.get(d.scene)) return;
    const seen = (sess.ncScenes = sess.ncScenes || {}); if (seen[d.scene]) return; seen[d.scene] = 1;
    try { SCENEHOOK.play(d.scene, NCSTORY.curS || null, null); } catch (e) { /* the fight goes on */ }
  });

  // ---------------------------------------------------------------- talks
  // 0 · the council at Whiterun
  R("nc6_council", { who: who(ODALYS, t("court wizard of Whiterun", "nadworna czarodziejka Białej Grani"), "nc_odalys"), party: true, tags: ["story", "magic"], start: "a", nodes: {
    a: { say: t("Odalys has pushed every chair in Dragonsreach against the walls and spread one huge map over the floor. The grey stain of the Ashfold covers half of it. \"The Jarl wants to know if we should evacuate. I told him there's nowhere to evacuate to. It's not a fire. It's an eraser.\"", "Odalys odsunęła wszystkie krzesła w Smoczej Przystani pod ściany i rozłożyła na podłodze jedną ogromną mapę. Szara plama Popieliska zakrywa połowę. „Jarl chce wiedzieć, czy ewakuować. Powiedziałam mu, że nie ma dokąd. To nie pożar. To gumka.”"), opts: [
      { text: t("Then we go in and find whoever's holding it.", "To wchodzimy i szukamy tego, kto ją trzyma."), go: "plan" },
      { text: t("[Speech] Get every banner in the north to the edge of it. They don't need to fight. They need to be seen.", "[Retoryka] Ściągnij wszystkie chorągwie północy na jego krawędź. Nie muszą walczyć. Muszą być widziane."), check: { skill: "Speech", dc: 55 }, ok: "seen", fail: "plan" },
      { text: t("[Hjarta] Nhal eats what's forgotten. So we make the edge impossible to forget.", "[Hjarta] Nhal zjada to, co zapomniane. Więc sprawmy, żeby krawędzi nie dało się zapomnieć."), if: { flag: "midpoint" }, go: "seen" } ] },
    seen: { say: t("She stares at you, then laughs once, sharp. \"A wall of people the Quiet can't erase, because there are too many of them looking at each other. That's... completely mad. Brenna will love it.\"", "Patrzy na ciebie, potem śmieje się raz, krótko. „Mur z ludzi, którego Cisza nie wymaże, bo za dużo ich na siebie patrzy. To... kompletne szaleństwo. Brenna to pokocha.”"), opts: [
      { text: t("And I go through the middle.", "A ja idę przez środek."), go: "plan" } ] },
    plan: { say: t("\"Ironclasp's League, the Accord, the Wardens, Sigrún's people, the Falmer, what's left of the Vigil: I've sent ravens to all of them. They'll gather at the rim camp.\" She rolls up the map. \"No great battle. Nobody wins a battle against a blank page. They'll hold the edge. You go in.\"", "„Liga Żelaznoklamry, Przymierze, Strażnicy, ludzie Sigrún, Falmerowie, resztka Czuwających: wysłałam kruki do wszystkich. Zbiorą się w obozie na skraju.” Zwija mapę. „Żadnej wielkiej bitwy. Nikt nie wygrywa bitwy z pustą stroną. Oni utrzymają krawędź. Ty wejdziesz.”"), opts: [
      end("To the rim camp, then.", "Zatem do obozu na skraju.", { do: [{ flag: "nc6_council" }] }),
      end("[Odalys] Come with me, Odalys.", "[Odalys] Chodź ze mną, Odalys.", { if: { comp: "nc_odalys" }, do: [{ flag: "nc6_council" }, { loyal: ["nc_odalys", 2] }] }) ] },
  } });
  // 1 · the banners gather
  R("nc6_banners", { who: who(BRENNA, t("Gate Warden, the rim camp", "Strażniczka Wyrw, obóz na skraju"), "nc_brenna"), party: true, tags: ["story", "war"], start: "a", nodes: {
    a: { say: t("The rim camp is a mile of tents along the edge of the grey. Grey shields next to green ones. Brenna is walking the line with a lantern, putting it in every face. \"Look at each other,\" she keeps saying. \"Remember who's next to you. That's all I'm asking.\"", "Obóz na skraju to mila namiotów wzdłuż krawędzi szarości. Szare tarcze obok zielonych. Brenna chodzi wzdłuż szeregu z latarnią, podnosząc ją do każdej twarzy. „Patrzcie na siebie” — powtarza. — „Zapamiętajcie, kto stoi obok. O nic więcej nie proszę.”"), opts: [
      { text: t("Who came?", "Kto przyszedł?"), go: "who" },
      { text: t("[Gate Wardens] Wardens, lanterns up!", "[Strażnicy Wyrw] Strażnicy, latarnie w górę!"), if: joined("wardens"), go: "wardens" } ] },
    wardens: { say: t("Along the whole line, a hundred lanterns go up at once. On the other side of the grey edge, the Ashfold seems to flinch.", "Wzdłuż całego szeregu sto latarń unosi się naraz. Po drugiej stronie szarej krawędzi Popielisko jakby się wzdryga."), opts: [
      { text: t("Who else came?", "Kto jeszcze przyszedł?"), go: "who" } ] },
    who: { say: t("\"Everybody you ever helped, more or less. Ironclasp's here, arguing with the Accord about who stands closest to the edge, which I think is how those two say they love each other. Sigrún's people brought fire. The Falmer came up into daylight for you.\" She lowers the lantern. \"And Torvar wants a word. He's been quiet all morning. Quieter than usual.\"", "„Wszyscy, którym kiedykolwiek pomogłeś, mniej więcej. Żelaznoklamra jest tu i kłóci się z Przymierzem o to, kto stoi bliżej krawędzi, co chyba jest sposobem, w jaki ci dwaj mówią sobie, że się kochają. Ludzie Sigrún przynieśli ogień. Falmerowie wyszli dla ciebie na światło dnia.” Opuszcza latarnię. „A Torvar chce zamienić słowo. Cały ranek milczy. Bardziej niż zwykle.”"), opts: [
      { text: t("Talk to Torvar.", "Porozmawiaj z Torvarem."), go: "torvar" } ] },
    torvar: { say: t("Torvar is sitting on a crate with the Vigil's oldest book on his knees. \"Twelve hundred years we hid her from him,\" he says, \"and not one of us ever asked what he is. The first page of this book says only: 'The Quiet is the first thing the world ever forgot.'\" He closes it. \"How do you forget something before there's anything to remember?\"", "Torvar siedzi na skrzyni z najstarszą księgą Czuwania na kolanach. „Tysiąc dwieście lat ukrywaliśmy ją przed nim” — mówi — „i nikt z nas nigdy nie zapytał, czym on jest. Pierwsza strona tej księgi mówi tylko: »Cisza to pierwsza rzecz, o której świat kiedykolwiek zapomniał«.” Zamyka ją. „Jak można zapomnieć coś, zanim w ogóle jest cokolwiek do pamiętania?”"), opts: [
      end("We'll ask him.", "Zapytamy go.", { do: [{ flag: "nc6_banners" }] }),
      end("[Lore] Maybe he was something small. Something nobody thought to write down.", "[Wiedza] Może był czymś małym. Czymś, czego nikt nie pomyślał zapisać.", { do: [{ flag: "nc6_banners" }, { flag: "nc6_guess" }] }) ] },
  } });
  // 4 · the Town With No Name
  R("nc6_town", { who: who(t("A woman with no name", "Kobieta bez imienia"), t("the Town With No Name", "Miasto bez Nazwy")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("In the middle of the Ashfold there's a whole village, neat and quiet. People are hanging out washing and sweeping steps. When you ask a woman her name, she opens her mouth, thinks, and closes it again. \"We had them,\" she says, puzzled. \"Didn't we?\"", "Pośrodku Popieliska stoi cała wioska, schludna i cicha. Ludzie wieszają pranie i zamiatają schody. Kiedy pytasz kobietę o imię, otwiera usta, myśli i zamyka je z powrotem. „Mieliśmy je” — mówi zdziwiona. — „Prawda?”"), opts: [
      { text: t("Look around the village.", "Rozejrzyj się po wiosce."), go: "look" },
      { text: t("[Restoration] Is anyone hurt?", "[Przywracanie] Czy ktoś jest ranny?"), check: { skill: "Restoration", dc: 50 }, ok: "well", fail: "look" } ] },
    well: { say: t("Nobody is hurt. Nobody is hungry. Nobody is anything. A child is sitting by the well with a wooden horse, not playing with it, just holding it, waiting for somebody to tell him what it's called.", "Nikt nie jest ranny. Nikt nie jest głodny. Nikt nie jest niczym. Przy studni siedzi dziecko z drewnianym konikiem, nie bawi się nim, tylko go trzyma, czekając, aż ktoś mu powie, jak się nazywa."), opts: [
      { text: t("Look around the village.", "Rozejrzyj się po wiosce."), go: "look" } ] },
    look: { say: t("A farmhouse. A mill. An inn with a sign that's been scraped smooth. You know this inn. You've drunk in it. The Frostfruit Inn, Rorikstead: the village the Collector took in a single night. Nhal didn't eat it. He filed it.", "Zagroda. Młyn. Karczma z szyldem zeskrobanym do gładkości. Znasz tę karczmę. Piłeś w niej. Gospoda pod Szronową Jagodą, Stogowo: wioska, którą Poborca zabrał w jedną noc. Nhal jej nie zjadł. Odłożył ją na półkę."), opts: [
      { text: t("\"This is Rorikstead. You're Mralki. You run the inn.\"", "„To Stogowo. Jesteś Mralki. Prowadzisz karczmę.”"), go: "names" },
      { text: t("[Remembering] Name every one of them.", "[Pamięć] Nazwij ich wszystkich."), if: remAtLeast(10), go: "all" } ] },
    all: { say: t("You've spent a whole season remembering things for strangers. It's easy now. You walk down the street saying names: Mralki. Jouane. Ennis. Reldith. Lemkil and his daughters. Every name lands like a stone in a pond, and colour runs back into the village behind you.", "Spędziłeś cały sezon na przypominaniu rzeczy obcym ludziom. Teraz to proste. Idziesz ulicą i mówisz imiona: Mralki. Jouane. Ennis. Reldith. Lemkil i jego córki. Każde imię wpada jak kamień do stawu, a za tobą do wioski wraca kolor."), opts: [
      { text: t("And the boy by the well?", "A chłopiec przy studni?"), go: "boy" } ] },
    names: { say: t("The innkeeper blinks. \"Mralki,\" he says slowly, trying it on. \"Mralki.\" Then, louder, to the street: \"I'm Mralki!\" Doors open. People come out and start saying each other's names, slowly at first, then all at once.", "Karczmarz mruga. „Mralki” — mówi powoli, przymierzając to. — „Mralki.” Potem głośniej, na ulicę: „Jestem Mralki!” Otwierają się drzwi. Ludzie wychodzą i zaczynają wypowiadać swoje imiona, najpierw powoli, potem wszyscy naraz."), opts: [
      { text: t("And the boy by the well?", "A chłopiec przy studni?"), go: "boy" } ] },
    boy: { say: t("He holds up the wooden horse. Nobody in the village knows his name; he might have been born after the night they were taken, and nobody ever got to name him. He looks at you, expecting.", "Unosi drewnianego konika. Nikt w wiosce nie zna jego imienia; może urodził się już po nocy, w której ich zabrano, i nikt nigdy nie zdążył go nazwać. Patrzy na ciebie wyczekująco."), opts: [
      end("\"You're Hjalti. And the horse is called Brave.\"", "„Jesteś Hjalti. A konik nazywa się Dzielny.”", { do: [{ flag: "nc6_town" }] }),
      end("\"Pick your own name. It's yours. Nobody gets to take it.\"", "„Wybierz sobie imię sam. Jest twoje. Nikt nie może ci go zabrać.”", { do: [{ flag: "nc6_town" }, { flag: "nc6_boy_chose" }] }) ] },
  } });
  // 6 · the Door Without a House
  R("nc6_door", { who: who(t("The Door Without a House", "Drzwi bez Domu"), t("the Ashfold", "Popielisko")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("A front door stands alone on the ash, painted green, with a brass knocker shaped like a hand. No walls. No house. When you knock, a voice from nowhere asks politely: \"Name, please?\"", "Na popiele stoją samotne drzwi frontowe, pomalowane na zielono, z mosiężną kołatką w kształcie dłoni. Bez ścian. Bez domu. Kiedy pukasz, głos znikąd pyta uprzejmie: „Imię, proszę?”"), opts: [
      { text: t("Say your name.", "Powiedz swoje imię."), go: "forgot" } ] },
    forgot: { say: t("You open your mouth, and... it isn't there. You know it. Of course you know it. It's right on the tip of your tongue, the way the name of an old song is. Morrowane's debt may be broken, but the interest was paid every day you carried it, and the last person it took from was you.", "Otwierasz usta i... nie ma go. Znasz je. Oczywiście, że znasz. Masz je na końcu języka, jak tytuł starej piosenki. Dług Morrowane może i jest zerwany, ale odsetki płaciłeś każdego dnia, kiedy go nosiłeś, a ostatnią osobą, od której ściągnięto, byłeś ty."), opts: [
      { text: t("[Companion] Look at the person beside you.", "[Towarzysz] Spójrz na osobę obok."), if: (S) => !!(S.follower && S.follower.id), go: "friend" },
      { text: t("Ask your friends to say it.", "Poproś przyjaciół, żeby je powiedzieli."), go: "party" },
      { text: t("[Hjarta] \"I'm her Ember. That's enough of a name for a door.\"", "[Hjarta] „Jestem jej Żarzewiem. To dość imienia jak na drzwi.”"), if: { flag: "midpoint" }, go: "ember" } ] },
    friend: { say: t("Your companion doesn't even hesitate. They say your name, clearly, the way you'd say the name of someone you'd walk into the Ashfold for. It fits back into you like a key into a lock. The door clicks.", "Twój towarzysz nawet się nie waha. Wypowiada twoje imię, wyraźnie, tak jak mówi się imię kogoś, za kim wszedłoby się w Popielisko. Pasuje z powrotem do ciebie jak klucz do zamka. Drzwi szczękają."), opts: [
      end("Open the door.", "Otwórz drzwi.", { do: [{ flag: "nc6_door" }, { loyal: ["*", 2] }] }) ] },
    party: { say: t("Everyone who came with you says it at once, a little out of step, like a crowd at a wedding. It's the best thing you've ever heard. The knocker-hand opens, palm up, and the door swings inward onto white light.", "Wszyscy, którzy przyszli z tobą, mówią je naraz, trochę nierówno, jak tłum na weselu. To najpiękniejsza rzecz, jaką kiedykolwiek słyszałeś. Dłoń-kołatka się otwiera, wnętrzem do góry, a drzwi odchylają się do środka, na białe światło."), opts: [
      end("Go through.", "Przejdź.", { do: [{ flag: "nc6_door" }] }) ] },
    ember: { say: t("A long pause. \"...That will do,\" the door says, sounding a little ashamed of itself. \"Mind the step. And, ah. Good luck with him.\"", "Długa pauza. „...Wystarczy” — mówią drzwi, jakby trochę zawstydzone. — „Uwaga na próg. I, ee... powodzenia z nim.”"), opts: [
      end("Go through.", "Przejdź.", { do: [{ flag: "nc6_door" }] }) ] },
  } });
  // 9 · the wing of a forgotten child
  R("nc6_child", { who: who(t("The Wing of a Forgotten Child", "Skrzydło Zapomnianego Dziecka"), t("the Unwritten", "Niezapisane")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("This wing is small. Low shelves, at a child's height, and very short books: a first word, a lost toy, a song somebody's grandmother used to sing. One book has a ring lying on its cover. A plain Vigil ring, very small, made for a child's finger.", "To skrzydło jest małe. Niskie półki, na wysokość dziecka, i bardzo krótkie książki: pierwsze słowo, zgubiona zabawka, piosenka, którą śpiewała czyjaś babcia. Na okładce jednej książki leży pierścień. Zwykły pierścień Czuwania, bardzo mały, zrobiony na palec dziecka."), opts: [
      { text: t("Open the book.", "Otwórz książkę."), go: "open" } ] },
    open: { say: t("The ink comes up as you touch it: a farmhouse near Helgen. A mother. A boy of two, laughing, reaching for a dog. Then a hooded man at the door with a small ring in his palm. And then nothing: the mother's next page, and the next, without the boy in them. She didn't lose him. She forgot him. They made her.", "Atrament wypływa pod dotykiem: zagroda koło Helgen. Matka. Dwuletni chłopiec, roześmiany, sięga po psa. Potem zakapturzony mężczyzna w drzwiach z małym pierścieniem na dłoni. A potem nic: następna strona matki i kolejna, już bez chłopca. Nie zgubiła go. Zapomniała o nim. Zmusili ją."), opts: [
      { text: t("[Torvar] Torvar. This is you.", "[Torvar] Torvar. To ty."), if: { comp: "nc_torvar" }, go: "torvar" },
      { text: t("It's Torvar. The Vigil took him as a baby.", "To Torvar. Czuwanie zabrało go jako niemowlę."), go: "know" } ] },
    torvar: { say: t("Torvar reads it over your shoulder. For a long time he doesn't say anything. Then he puts the tiny ring in his pocket, very carefully, next to the big one. \"She had a dog,\" he says. \"I always wanted a dog. I never knew why.\"", "Torvar czyta ci przez ramię. Przez długi czas nic nie mówi. Potem chowa maleńki pierścień do kieszeni, bardzo ostrożnie, obok dużego. „Miała psa” — mówi. — „Zawsze chciałem mieć psa. Nigdy nie wiedziałem dlaczego.”"), opts: [
      end("After this, we'll find out what her name was.", "Po wszystkim dowiemy się, jak miała na imię.", { do: [{ flag: "nc6_child" }, { loyal: ["nc_torvar", 3] }, { flag: "nc6_torvar_mother" }] }) ] },
    know: { say: t("You take the little ring. Torvar will want it. On the last page of the book, in ink so faint you can hardly see it, someone has written the boy's first word. It's \"warm\".", "Bierzesz mały pierścień. Torvar będzie go chciał. Na ostatniej stronie książki, atramentem tak bladym, że ledwie go widać, ktoś zapisał pierwsze słowo chłopca. Brzmi „ciepło”."), opts: [
      end("Keep walking.", "Idź dalej.", { do: [{ flag: "nc6_child" }] }) ] },
  } });
  // 10 · the wing of a forgotten god
  R("nc6_hjarta", { who: who(t("Hjarta's shelf", "Półka Hjarty"), t("the Unwritten", "Niezapisane")), party: true, tags: ["story", "pious"], start: "a", nodes: {
    a: { say: t("At the end of the longest aisle there's a single shelf with a single book. It's older than the others, its cover worn soft by twelve hundred years of nobody touching it. On the spine, in letters almost gone: H J A R T A.", "Na końcu najdłuższego przejścia stoi pojedyncza półka z pojedynczą księgą. Jest starsza od innych, okładka wytarła się na miękko przez tysiąc dwieście lat, w ciągu których nikt jej nie dotykał. Na grzbiecie, literami prawie zatartymi: H J A R T A."), opts: [
      { text: t("Open it.", "Otwórz ją."), go: "open" } ] },
    open: { say: t("Almost every page is blank. Near the front there are a few lines left, in a dozen different hands: the oldest prayer, a child's drawing of a fire, a recipe for oat bread with \"for the Warm One\" written in the margin.", "Prawie każda strona jest pusta. Z przodu zostało kilka linijek, w kilkunastu różnych charakterach pisma: najstarsza modlitwa, dziecięcy rysunek ognia, przepis na owsiany chleb z dopiskiem na marginesie „dla Ciepłej”."), opts: [
      { text: t("Write in it what you remembered.", "Wpisz w nią to, co przywróciłeś pamięci."), if: remAtLeast(1), go: "fill" },
      { text: t("Say her name, here, out loud.", "Wypowiedz jej imię, tutaj, na głos."), go: "say" } ] },
    fill: { say: t("You don't need a pen. You put your hand flat on the page and everything you did in the long year of remembering pours out of you: murals, tales, hearths, the names of holds and of the people in them. Page after page fills. The book gets heavier. Warmer. In the distance, very faintly, someone starts to hum.", "Nie potrzebujesz pióra. Kładziesz dłoń płasko na stronie, a wszystko, co zrobiłeś przez długi rok przypominania, wypływa z ciebie: malowidła, opowieści, paleniska, nazwy ziem i ludzi, którzy w nich żyją. Strona za stroną się zapełnia. Księga robi się cięższa. Cieplejsza. W oddali, bardzo cicho, ktoś zaczyna nucić."), opts: [
      end("Close the book and carry it.", "Zamknij księgę i weź ją ze sobą.", { do: [{ flag: "nc6_hjarta" }, { flag: "nc6_book_full" }, { item: "nc_full_page" }] }) ] },
    say: { say: t("\"Hjarta.\" The word goes out into the library like a stone into deep water. Every shelf for a mile stops humming. Far away, at the heart of the white, something has heard you, and turns.", "„Hjarta.” Słowo idzie przez bibliotekę jak kamień w głęboką wodę. Każdy regał na milę dookoła przestaje nucić. Daleko, w sercu bieli, coś cię usłyszało i się odwraca."), opts: [
      end("Let him come.", "Niech przyjdzie.", { do: [{ flag: "nc6_hjarta" }] }) ] },
  } });
  // 12 · a name for the Quiet (the final twist)
  R("nc6_name", { who: who(t("Nhal", "Nhal"), t("the Quiet That Eats", "Cisza, Która Pożera")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("Nhal is coming apart at the edges like wet paper. And for the first time, he speaks: a small voice, very close, like someone whispering in the next bed. \"Don't. Please. Don't forget me. Everyone always forgets me.\"", "Nhal rozpada się na brzegach jak mokry papier. I po raz pierwszy się odzywa: cichy głos, bardzo blisko, jak ktoś, kto szepcze z sąsiedniego łóżka. „Nie. Proszę. Nie zapominaj o mnie. Wszyscy zawsze o mnie zapominają.”"), opts: [
      { text: t("What are you?", "Czym jesteś?"), go: "what" },
      { text: t("[Torvar's book] 'The first thing the world ever forgot.'", "[Księga Torvara] „Pierwsza rzecz, o której świat zapomniał.”"), if: { flag: "nc6_banners" }, go: "first" } ] },
    first: { say: t("\"Yes.\" The white trembles. \"Before the first word, there was a quiet. A mother leaning over the first child, a breath before she sang. Everybody remembers the song. Nobody remembers the quiet before it.\"", "„Tak.” Cała ta biel drży. „Przed pierwszym słowem była cisza. Matka pochylona nad pierwszym dzieckiem, oddech, zanim zaśpiewała. Wszyscy pamiętają piosenkę. Nikt nie pamięta ciszy przed nią.”"), opts: [
      { text: t("And the other Princes?", "A inni Książęta?"), go: "princes" } ] },
    what: { say: t("\"I was the hush. Before the first lullaby. The breath she took before she sang.\" A sound like a page turning. \"The song was remembered. I was not. So I went where forgotten things go, and I was so hungry, and so empty, and I ate.\"", "„Byłem uciszeniem. Przed pierwszą kołysanką. Oddechem, który wzięła, zanim zaśpiewała.” Dźwięk jak przewracana strona. „Piosenkę zapamiętano. Mnie nie. Więc poszedłem tam, gdzie idą zapomniane rzeczy, i byłem taki głodny, taki pusty, i jadłem.”"), opts: [
      { text: t("And the other Princes?", "A inni Książęta?"), go: "princes" } ] },
    princes: { say: t("\"The first smile anyone faked. The first hunger nobody fed. The first promise nobody kept. The first thing anyone wanted and couldn't have. The first moment anyone wished would last.\" A whisper. \"All of us forgotten first. The Hollow is only us. Please. A thing with a name is not Hollow. Name me.\"", "„Pierwszy udawany uśmiech. Pierwszy głód, którego nikt nie nakarmił. Pierwsza obietnica, której nikt nie dotrzymał. Pierwsza rzecz, której ktoś pragnął i nie mógł mieć. Pierwsza chwila, o której ktoś marzył, żeby trwała.” Szept. „Wszyscy zapomniani jako pierwsi. Pustka to tylko my. Proszę. Rzecz, która ma imię, nie jest Pustką. Nazwij mnie.”"), opts: [
      { text: t("\"Lull.\"", "„Ukojenie.”"), go: "named" },
      { text: t("\"Breath-Before-Song.\"", "„Oddech-Przed-Pieśnią.”"), go: "named" },
      { text: t("[Party] Let everyone say a name together.", "[Drużyna] Niech wszyscy razem powiedzą imię."), go: "together" },
      { text: t("[Torvar] \"Warm.\" The first word a forgotten child ever said.", "[Torvar] „Ciepło.” Pierwsze słowo, jakie powiedziało zapomniane dziecko."), if: { flag: "nc6_child" }, go: "named" } ] },
    together: { say: t("Everyone in the room says a different name at the same moment. It shouldn't work. It does. A thing that is called many names is remembered by many people.", "Każdy w sali mówi w tej samej chwili inne imię. To nie powinno zadziałać. Działa. Rzecz, którą nazywa się wieloma imionami, pamięta wielu ludzi."), opts: [
      end("Hold out your hands.", "Wyciągnij dłonie.", { do: [{ flag: "nc6_named" }, { flag: "nc6_named_together" }] }) ] },
    named: { say: t("The white space goes very still. \"...Oh,\" it says, in a completely different voice. \"Oh. That's me.\"", "Białe miejsce nieruchomieje. „...Och” — mówi, zupełnie innym głosem. — „Och. To ja.”"), opts: [
      end("Hold out your hands.", "Wyciągnij dłonie.", { do: [{ flag: "nc6_named" }] }) ] },
  } });
  // epilogue · your companion remembers
  R("nc6_loyal", { who: who(t("Your companion", "Twój towarzysz"), t("Whiterun, after", "Biała Grań, potem")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("Outside the city gate, sitting on the low wall where you always used to meet, someone is waiting for you. They stand up when they see you. They aren't confused. They aren't polite. They grin.", "Za bramą miasta, na niskim murku, gdzie zawsze się spotykaliście, ktoś na ciebie czeka. Wstaje, kiedy cię widzi. Żadnego zmieszania. Żadnych grzeczności. Tylko szeroki uśmiech."), opts: [
      { text: t("\"You know me?\"", "„Znasz mnie?”"), go: "know" } ] },
    know: { say: t("\"Know you? I've walked across the whole north behind you. I've been eaten by a troll's memory jar and set on fire by a god. Of course I know you.\" They say your name, loudly, twice, as if to make sure the world is listening. \"Companions don't forget. That's the whole job.\"", "„Czy cię znam? Cała północ za tobą, krok w krok. Słój pamięci trolla mnie połknął, bogini mnie podpaliła. Jasne, że cię znam.” Wypowiada twoje imię, głośno, dwa razy, jakby sprawdzając, czy świat słucha. „Towarzysze nie zapominają. Na tym polega cała robota.”"), opts: [
      end("Walk with me. The north needs reminding.", "Chodź ze mną. Północy trzeba przypomnieć.", { do: [{ flag: "nc6_loyal" }, { loyal: ["*", 3] }] }),
      end("[Torvar] \"Torvar. Did you find out her name?\"", "[Torvar] „Torvar. {m:Dowiedziałeś} się, jak miała na imię?”", { if: { flag: "nc6_torvar_mother" }, do: [{ flag: "nc6_loyal" }, { flag: "nc6_torvar_ylva" }],
        note: t("Torvar: \"Ylva. Her name was Ylva. She's still alive, in Helgen. She has a dog.\"", "Torvar: „Ylva. Miała na imię Ylva. Wciąż żyje, w Helgen. Ma psa.”") }) ] },
  } });

  // ---------------------------------------------------------------- companions' fates (epilogue, by their sagas)
  const FATES = {
    nc_brenna: [t("Brenna Oakhollow becomes the first Warden-General of a north with no gates left to close, and spends most of her time arguing that the lanterns should stay lit anyway.", "Brenna Dębowa Dziupla zostaje pierwszą Naczelną Strażniczką północy, gdzie nie ma już wyrw do zamykania, i większość czasu spędza na przekonywaniu, że latarnie i tak powinny się palić."),
      t("Brenna Oakhollow keeps her lantern on the wall at Fort Greymoor. Some nights she still walks the line with it.", "Brenna Dębowa Dziupla trzyma latarnię na murze Fortu Popielne Jezioro. Niektórymi nocami wciąż chodzi z nią wzdłuż szeregu.")],
    nc_odalys: [t("Odalys Varn writes the first true history of Hjarta, two thousand pages long, and refuses to cut a single one.", "Odalys Varn pisze pierwszą prawdziwą historię Hjarty, długą na dwa tysiące stron, i nie zgadza się skreślić ani jednej."),
      t("Odalys Varn goes back to her tower in Dragonsreach and starts, very quietly, a list of everything she's afraid to forget.", "Odalys Varn wraca do swojej wieży w Smoczej Przystani i zaczyna, bardzo po cichu, listę wszystkiego, czego boi się zapomnieć.")],
    nc_saska: [t("Saska Whitepaw challenges every champion in the north to a duel, wins most of them, and loses the one that matters to a girl from Rorikstead, who she then trains.", "Saska Białołapa wyzywa na pojedynek każdego mistrza na północy, większość pokonuje, a ten jeden, który się liczy, przegrywa z dziewczyną ze Stogowa, którą potem szkoli."),
      t("Saska Whitepaw goes back to the road, looking for somebody worth losing to.", "Saska Białołapa wraca na trakt, szukając kogoś, z kim warto przegrać.")],
    nc_torb: [t("Torbjorn Half-Mad opens a tavern called The Whole Mad and is, by all accounts, much happier.", "Torbjorn Półszalony otwiera tawernę „Cały Szalony” i według wszystkich jest dużo szczęśliwszy."),
      t("Torbjorn Half-Mad still talks to the voices. They've started talking back more kindly.", "Torbjorn Półszalony wciąż rozmawia z głosami. Zaczęły mu odpowiadać łagodniej.")],
    nc_nilsa: [t("Nilsa Two-Coins pays back every debt she ever ran out on, with interest, and is furious about how good it feels.", "Nilsa Dwie Monety spłaca każdy dług, przed którym kiedykolwiek uciekła, z odsetkami, i jest wściekła, jak dobrze się z tym czuje."),
      t("Nilsa Two-Coins still flips her two coins before every decision. Lately they both come up honest.", "Nilsa Dwie Monety wciąż rzuca swoimi dwiema monetami przed każdą decyzją. Ostatnio obie wypadają uczciwie.")],
    nc_kaskar: [t("Kaskar brings what's left of his kin down from the mountains to live by a hearth in Markarth, and complains about the noise every single day.", "Kaskar sprowadza resztę swoich krewnych z gór, żeby zamieszkali przy palenisku w Markarcie, i codziennie narzeka na hałas."),
      t("Kaskar goes back to the hills. Hunters say he leaves meat on doorsteps in bad winters.", "Kaskar wraca na wzgórza. Myśliwi mówią, że w ciężkie zimy zostawia mięso na progach.")],
    nc_hessa: [t("Hessa the Unpaid is finally paid, by the Jarls, by the League and the Accord at once, and buys a very small farm with a very large fence.", "Hessa Nieopłacona wreszcie dostaje zapłatę od jarlów, od Ligi i Przymierza naraz, i kupuje bardzo małą farmę z bardzo dużym płotem."),
      t("Hessa the Unpaid takes bounties again. She charges you half, which for her is a love letter.", "Hessa Nieopłacona znów bierze zlecenia. Tobie liczy połowę, co u niej jest listem miłosnym.")],
    nc_ottar: [t("Brother Ottar rebuilds a temple to Hjarta out of hearthstones carried from every village in the north. It has no roof, on purpose.", "Brat Ottar odbudowuje świątynię Hjarty z kamieni z palenisk przyniesionych z każdej wioski na północy. Celowo nie ma dachu."),
      t("Brother Ottar prays at the old shrines again, and now and then forgets which god he's talking to. None of them seem to mind.", "Brat Ottar znów modli się przy starych kapliczkach i czasem zapomina, do którego boga mówi. Żadnemu to chyba nie przeszkadza.")],
    nc_torvar: [t("Torvar Ashring takes off the Vigil's ring for good and goes to Helgen, to a farmhouse with a dog, to meet a woman called Ylva who is learning, very slowly, to remember a son.", "Torvar Popielny Pierścień zdejmuje na dobre pierścień Czuwania i idzie do Helgen, do zagrody z psem, poznać kobietę o imieniu Ylva, która uczy się, bardzo powoli, pamiętać syna."),
      t("Torvar Ashring wears two rings on one chain now, a big one and a very small one, and doesn't say why.", "Torvar Popielny Pierścień nosi teraz dwa pierścienie na jednym łańcuszku, duży i bardzo mały, i nie mówi dlaczego.")],
    nc_veyla: [t("Veyla of the Deep paints Hjarta's face on the ceiling of the Painted Hollow, from your description, and finally gets the nose right.", "Veyla z Głębin maluje twarz Hjarty na sklepieniu Malowanej Groty, według twojego opisu, i wreszcie trafia z nosem."),
      t("Veyla of the Deep stays on the surface a little longer than she meant to. She still thinks it's badly built.", "Veyla z Głębin zostaje na powierzchni trochę dłużej, niż zamierzała. Wciąż uważa, że jest źle zbudowana.")],
    nc_grima: [t("Grima Thrice-Bitten hangs Old Mother Hunger's tooth over her door and never has a nightmare again.", "Grima Trzykroć Pogryziona wiesza nad drzwiami ząb Starej Matki Głodu i już nigdy nie ma koszmarów."),
      t("Grima Thrice-Bitten goes hunting alone. She always comes back.", "Grima Trzykroć Pogryziona chodzi polować sama. Zawsze wraca.")],
    nc_hrolf: [t("Hrolf of the Barrow and his bride, three hundred years late, dance at the wedding feast in Yngol Barrow until the candles burn out, and then rest.", "Hrolf z Kurhanu i jego narzeczona, trzysta lat po czasie, tańczą na weselnej uczcie w Kurhanie Yngola, aż świece się wypalą, a potem odpoczywają."),
      t("Hrolf of the Barrow keeps watch at his barrow door, waiting for a wedding that's still owed.", "Hrolf z Kurhanu czuwa przy drzwiach kurhanu, czekając na wesele, które wciąż jest mu winne.")],
    nc_gunnhild: [t("Old Gunnhild is, at long last, no longer the last who remembers. She takes it as a personal insult and throws a party.", "Stara Gunnhild w końcu nie jest już ostatnią, która pamięta. Bierze to za osobistą zniewagę i urządza przyjęcie."),
      t("Old Gunnhild tells her stories at the Bannered Mare. The young ones have started writing them down.", "Stara Gunnhild opowiada swoje historie w Gospodzie pod Malowaną Klaczą. Młodzi zaczęli je zapisywać.")],
    nc_arnbjorn: [t("Arnbjorn the Ashborn forges the north a new lock for the Door Without a House, and then, after some thought, leaves it unlocked.", "Arnbjorn Popielnorodny wykuwa północy nowy zamek do Drzwi bez Domu, a potem, po namyśle, zostawia je otwarte."),
      t("Arnbjorn the Ashborn goes back to his anvil. His blades are always a little warm.", "Arnbjorn Popielnorodny wraca do swojego kowadła. Jego ostrza są zawsze trochę ciepłe.")],
    nc_elspeth: [t("Lady Elspeth Coldharbour burns her spare face and goes to court in her own. Half of Solitude faints. The other half falls in love.", "Lady Elspeth Coldharbour pali swoją zapasową twarz i idzie na dwór we własnej. Połowa Samotni mdleje. Druga połowa się zakochuje."),
      t("Lady Elspeth Coldharbour still keeps a mask in a drawer. Just in case.", "Lady Elspeth Coldharbour wciąż trzyma maskę w szufladzie. Na wszelki wypadek.")],
    nc_sela: [t("Sela Brightwater sails the Sólskin home with all forty of her lads aboard, nine years late and very confused about the price of fish. She stays aboard. Every single night.", "Sela Jasnowoda przyprowadza »Sólskin« do domu z całą czterdziestką swoich chłopaków na pokładzie, spóźnionych o dziewięć lat i bardzo zdezorientowanych cenami ryb. Zostaje na pokładzie. Każdej nocy."),
      t("After the thaw, Sela Brightwater sails north to look for her forty lads. She names her new ship after you. Nobody in Dawnstar knows why.", "Po odwilży Sela Jasnowoda płynie na północ szukać swoich czterdziestu chłopaków. Nowy statek nazywa twoim imieniem. Nikt w Jutrzence nie wie dlaczego.")],
    nc_mirri: [t("Mirri Underhill teaches her brand-new niece absolutely everything, starting with fire spells and swearing. Duchess babysits.", "Mirri Podgórska uczy swoją nowiutką bratanicę absolutnie wszystkiego, zaczynając od zaklęć ognia i przekleństw. Księżna niańczy."),
      t("Mirri Underhill goes home to Vaalheim. Duchess has opinions about it.", "Mirri Podgórska wraca do domu, do Vaalheimu. Księżna ma na ten temat swoje zdanie.")],
    nc_ingrid: [t("Ingrid Snow-in-Summer finally sends the last of her letters to Eirik. He writes back.", "Ingrid Śnieg-w-Lecie wreszcie wysyła ostatni list do Eirika. On odpisuje."),
      t("Ingrid Snow-in-Summer sings at the hearths of Vaalheim. The snow listens.", "Ingrid Śnieg-w-Lecie śpiewa przy paleniskach Vaalheimu. Śnieg słucha.")],
    nc_unnamed: [t("Pebble and the chalk girl draw marks on every road out of Whiterun, so nobody gets lost again. Pebble's spelling is perfect. Hers isn't.", "Kamyczek i dziewczynka z kredą rysują znaki na każdej drodze z Białej Grani, żeby już nikt się nie zgubił. Kamyczek pisze bez błędów. Ona nie."),
      t("The Unnamed keeps walking the chalk roads. Every now and then, somebody waves.", "Bezimienny wciąż chodzi kredowymi drogami. Od czasu do czasu ktoś do niego macha.")],
  };
  /* met = recruited at least once or a saga begun (other code makes empty records just by asking about a companion) */
  const metComp = (S, id) => { const m = S && S.companions && S.companions.met && S.companions.met[id]; return !!(m && (m.rec || m.saga)); };
  const sagaOk = (S, id) => { try { return typeof COMPANIONS !== "undefined" && COMPANIONS.sagaDone && COMPANIONS.sagaDone(S, id); } catch (e) { return false; } };
  /* the fates of the companions you met, in the order you met them (a saga finished → the first line) */
  function fates(S) {
    const out = [];
    for (const [id, [good, plain]] of Object.entries(FATES)) if (metComp(S, id)) out.push({ id, text: sagaOk(S, id) ? good : plain, saga: sagaOk(S, id) });
    return out;
  }
  function fatesScene(S) {
    const f = fates(S);
    const shots = f.length ? f.map((x) => ({ kind: "card", title: t("What became of them", "Co się z nimi stało"), text: x.text }))
      : [{ kind: "card", title: t("What became of them", "Co się z nimi stało"), text: t("You walked most of the road alone. The road remembers you anyway.", "Większość drogi przeszedłeś {g:sam|sama}. Droga i tak cię pamięta.") }];
    return { id: "nc6_fates", nc2: true, title: t("What Became of Them", "Co się z nimi stało"), mood: "dawn", shots };
  }
  /* the ending: flags for everything that waits for it */
  function ending(S) {
    const f = (S.nc2f = S.nc2f || {});
    f.ending = 1; f.nc_act6_done = 1;
    try { if (typeof NCREG !== "undefined" && NCREG.view) NCREG.view(S); } catch (e) { /* the map catches up */ }
    return pl() ? "Hjarta płonie. Białe plamy goją się. Świat na jakiś czas zapomina twoje imię." : "Hjarta burns again. The white patches heal. The world forgets your name, for a while.";
  }
  function wake(S) {
    const f = (S.nc2f = S.nc2f || {});
    f.epilogue = 1; f.endgame = 1; f.dragons = 1; f.legend = 1; f.nc_epilogue_done = 1;
    try { if (typeof NCLEGEND !== "undefined" && NCLEGEND.open) NCLEGEND.open(S); } catch (e) { /* opens on its own */ }
    return pl() ? "Ścieżka legendy otwarta: każdy poziom to północ, która znów cię pamięta. Smoki się budzą." : "The legend track is open: every legend level is the north remembering you again. The dragons are waking.";
  }

  // ---------------------------------------------------------------- the act
  const TV = [TORVAR, 12], OD = [ODALYS, 11], BR = [BRENNA, 11];
  /* the night before: who comes by depends on what you did (one line each, in the hero's language) */
  function nightBefore(S) {
    const P = pl(), f = (k) => NCQ.flag(S, k), out = [];
    out.push(P ? "Śpisz źle i budzisz się przed świtem. Brenna siedzi w nogach łóżka, z mieczem na kolanach. „Nie mogłam spać. Pomyślałam, że ty też nie.”"
      : "You sleep badly and wake before dawn. Brenna is sitting at the foot of the bed with her sword across her knees. \"Couldn't sleep. Figured you couldn't either.\"");
    if (f("nc1_second_soft")) out.push(P ? "Ktoś zostawił pod drzwiami gorący placek. Liścik od Aldisa z Pijanego Jelenia: „Dla tego, kto grzał krzesło.”" : "Someone has left a hot pie outside the door. A note from Aldis at the Drunken Huntsman: \"For the one who kept the chair warm.\"");
    else if (f("nc1_second_hard")) out.push(P ? "Eirik, syn karczmarza, przynosi na górę placek od ojca. Kiedy mu dziękujesz, już się nie wzdryga." : "Eirik, the innkeeper's son, carries up a pie from his father. When you thank him, he doesn't flinch any more.");
    if (f("nc3_father_spared")) out.push(P ? "Torvar zostawia na stole starą osełkę ojca. Nic nie mówi. Nie musi." : "Torvar leaves his father's old whetstone on the table. He doesn't say anything. He doesn't have to.");
    else out.push(P ? "Torvar przesiedział całą noc pod drzwiami, jak ktoś, kto pilnuje czegoś, czego nie umie nazwać." : "Torvar sat by the door all night, like a man guarding something he can't name.");
    if (f("nc2_morthal_exposed")) out.push(P ? "Z Morthalu przyszedł kruk z liścikiem od jarlini: „Cień wciąż ma inny kapelusz? Uważaj na siebie, Tanie.”" : "A raven from Morthal, with a note from the Jarl: \"Still checking people's shadows? Mind your own, Thane.\"");
    return out.join(" ");
  }
  NCQ.add("nc_act6", {
    main: true, story: "claw",
    added: [{ at: 1, flag: "nc6_night" }],   // The Night Before came in build 475 (NCQ.relayout)
    name: t("The Unwritten", "Niezapisane"), giver: ODALYS,
    rec: [39, 39, 39, 40, 40, 41, 41, 42, 42, 43, 43, 44, 44, 45, 45],
    stages: [
      { title: t("The Ash at the Gate", "Popiół u bram"), scene: "nc6_open",
        text: t("The Ashfold has reached the foot of Whiterun's hill. Odalys has called a council in Dragonsreach.", "Popielisko dotarło do stóp wzgórza Białej Grani. Odalys zwołała naradę w Smoczej Przystani."),
        obj: { talk: "Whiterun", label: t("Join Odalys's council", "Dołącz do narady Odalys"), dlg: "nc6_council", done: "nc6_council" }, reward: { gold: 200, run: (S) => { (S.nc2 = S.nc2 || {}).rest6 = +S.rested || 0; return ""; } } },
      // [story polish] the breath before the end: one night in a bed of your own (homesmod.js / towns.js), and the people
      // whose lives you changed come by, each remembering what you chose (nc1 Eirik, nc3 Captain Eirik, nc2 Morthal, nc4 trial)
      { title: t("The Night Before", "Noc przed"),
        text: t("The banners march at first light. Odalys tells you to sleep while you still can, in a bed of your own if you have one: your house, your cabin, your homestead. If not, the Bannered Mare keeps a room. Sleep one night, then go.", "Chorągwie ruszają o świcie. Odalys każe ci się wyspać, póki możesz, najlepiej we własnym łóżku: w domu, w chacie, w zagrodzie. Jeśli go nie masz, w Gospodzie pod Malowaną Klaczą czeka pokój. Prześpij jedną noc i ruszaj."),
        obj: { test: (S) => (+S.rested || 0) > ((S.nc2 && S.nc2.rest6) || 0) + 1, at: "Whiterun" },
        reward: { gold: 100, flags: ["nc6_night"], run: (S) => nightBefore(S) } },
      { title: t("Banners to the Ashfold", "Chorągwie na Popielisko"), scene: "nc6_march",
        text: t("Every banner the north has left is gathering at the rim camp on the edge of the grey. Go and stand with them.", "Każda chorągiew, jaka jeszcze została północy, zbiera się w obozie na skraju szarości. Idź i stań z nimi."),
        obj: { talk: "Ashfold Rim Camp", label: t("Walk the line with Brenna", "Przejdź szereg z Brenną"), dlg: "nc6_banners", done: "nc6_banners" }, reward: { gold: 220 } },
      { title: t("Into the Ashfold", "W głąb Popieliska"), scene: "nc6_ashfold",
        text: t("The banners hold the edge. You go in. Head for the Last Signpost, deep in the grey.", "Chorągwie trzymają krawędź. Ty wchodzisz. Idź do Ostatniego Drogowskazu, głęboko w szarości."),
        obj: { go: "The Last Signpost" }, reward: { gold: 180 } },
      { title: t("The Last Signpost", "Ostatni Drogowskaz"),
        text: t("Something is coming over the ash toward the signpost, in a long silent line.", "Coś idzie po popiele w stronę drogowskazu, długą cichą linią."),
        obj: { talk: "The Last Signpost", label: t("Hold the signpost", "Utrzymaj drogowskaz"), fight: FOES.hounds, allies: [TV],
          win: t("The last hound lies down in the ash. Sound comes back all at once: the wind, your own breathing, Torvar swearing under his breath. On the signpost, one arm has a word on it again. It points to a village.", "Ostatni pies kładzie się w popiele. Dźwięk wraca naraz: wiatr, twój własny oddech, Torvar klnący pod nosem. Na drogowskazie jedno ramię znów ma słowo. Wskazuje na wioskę.") },
        reward: { gold: 420, flags: ["nc6_signpost"] } },
      { title: t("The Town With No Name", "Miasto bez Nazwy"),
        text: t("The signpost points to a village in the middle of the Ashfold where people are still living. Go and see who they are.", "Drogowskaz wskazuje na wioskę pośrodku Popieliska, gdzie wciąż żyją ludzie. Idź zobaczyć, kim są."),
        obj: { talk: "The Town With No Name", label: t("Talk to the villagers", "Porozmawiaj z mieszkańcami"), dlg: "nc6_town", done: "nc6_town" },
        reward: { gold: 260, run: (S) => (pl() ? "Ludzie ze Stogowa idą do obozu na skraju, mówiąc sobie nawzajem swoje imiona." : "The people of Rorikstead walk out to the rim camp, saying each other's names.") } },
      { title: t("The Unmaking", "Rozpisanie"), scene: "nc6_unmaking",
        text: t("Something huge is walking across the Chalk Fields, erasing the names of places as it goes. Stop it before it reaches the rim camp.", "Coś ogromnego idzie przez Kredowe Pola, wymazując po drodze nazwy miejsc. Zatrzymaj to, zanim dojdzie do obozu na skraju."),
        obj: { talk: "Chalk Fields", label: t("Face the Unmaking", "Stań przed Rozpisaniem"), fight: FOES.unmaking, allies: [TV, BR],
          win: t("The Unmaking folds in on itself like a hole being sewn shut. On your map the names come back, one by one: the Chalk Fields, the White Horizon, and a green door, standing on its own, that you didn't notice before.", "Rozpisanie zapada się w siebie jak dziura, którą ktoś zszywa. Na twojej mapie nazwy wracają jedna po drugiej: Kredowe Pola, Biały Horyzont i zielone drzwi, stojące samotnie, których wcześniej nie zauważyłeś.") },
        reward: { gold: 760, flags: ["nc6_unmaking"] } },
      { title: t("The Door Without a House", "Drzwi bez Domu"),
        text: t("A green front door stands alone in the ash, with a knocker shaped like a hand. Knock.", "Na popiele stoją samotne zielone drzwi z kołatką w kształcie dłoni. Zapukaj."),
        obj: { talk: "The Door Without a House", label: t("Knock on the door", "Zapukaj do drzwi"), dlg: "nc6_door", done: "nc6_door" },
        reward: { gold: 240, items: ["nc_hearthbrand"] } },
      { title: t("The Unwritten", "Niezapisane"), scene: "nc6_library",
        text: t("Beyond the door the White Horizon begins: a straight white line at the edge of the world, like the edge of a page. Walk to it.", "Za drzwiami zaczyna się Biały Horyzont: prosta biała linia na krańcu świata, jak brzeg strony. Idź do niej."),
        obj: { go: "The White Horizon" }, reward: { gold: 200, flags: ["nc6_library"] } },
      { title: t("The Wing of a Forgotten War", "Skrzydło Zapomnianej Wojny"),
        text: t("The first wing of the library is full of banners with nothing on them. A regiment nobody remembers is marching out of the shelves.", "Pierwsze skrzydło biblioteki jest pełne chorągwi, na których nic nie ma. Pułk, którego nikt nie pamięta, wymaszerowuje spomiędzy regałów."),
        obj: { talk: "The White Horizon", label: t("Stand against the forgotten regiment", "Stań przeciw zapomnianemu pułkowi"), fight: FOES.blanks, allies: [TV, OD],
          win: t("As each soldier falls, its banner fills with colour: a sheaf of wheat, a bear, a ship. Somebody, once, knew what they died for. Now you do too.", "Kiedy pada każdy żołnierz, jego chorągiew wypełnia się barwą: snop zboża, niedźwiedź, statek. Ktoś kiedyś wiedział, za co zginęli. Teraz ty też wiesz.") },
        reward: { gold: 520, flags: ["nc6_war"] } },
      { title: t("The Wing of a Forgotten Child", "Skrzydło Zapomnianego Dziecka"),
        text: t("A small wing with low shelves. One book has a child's ring on its cover. Open it.", "Małe skrzydło z niskimi półkami. Na okładce jednej książki leży dziecięcy pierścień. Otwórz ją."),
        obj: { talk: "The White Horizon", label: t("Open the book with the ring", "Otwórz książkę z pierścieniem"), dlg: "nc6_child", done: "nc6_child" }, reward: { gold: 220 } },
      { title: t("The Wing of a Forgotten God", "Skrzydło Zapomnianej Bogini"),
        text: t("At the end of the longest aisle, a single shelf with a single book. You know whose. Take it down.", "Na końcu najdłuższego przejścia pojedyncza półka z pojedynczą księgą. Wiesz czyja. Zdejmij ją z półki."),
        obj: { talk: "The White Horizon", label: t("Take down Hjarta's book", "Zdejmij księgę Hjarty"), dlg: "nc6_hjarta", done: "nc6_hjarta" }, reward: { gold: 260 } },
      { title: t("The Quiet That Eats", "Cisza, Która Pożera"), scene: "nc6_nhal",
        text: t("In the last reading room, in the heart of the white, Nhal is waiting. Everything you remembered goes in with you.", "W ostatniej czytelni, w sercu bieli, czeka Nhal. Wszystko, co przywróciłeś pamięci, wchodzi tam z tobą."),
        obj: { talk: "The White Horizon", label: t("Face Nhal", "Stań przed Nhalem"), fight: FOES.nhal, allies: [TV, OD, BR],
          win: t("Hearthlight pours through the room until there's no white left anywhere to stand in. Nhal stops attacking. He's coming apart at the edges. And for the first time, he speaks.", "Blask Ogniska wlewa się do sali, aż nigdzie nie zostaje już bieli, na której można by stanąć. Nhal przestaje atakować. Rozpada się na brzegach. I po raz pierwszy się odzywa.") },
        reward: { gold: 1500, flags: ["nc6_nhal"] } },
      { title: t("A Name for the Quiet", "Imię dla Ciszy"),
        text: t("Nhal is begging not to be forgotten. Hear him out.", "Nhal błaga, żeby o nim nie zapomnieć. Wysłuchaj go."),
        obj: { talk: "The White Horizon", label: t("Listen to the Quiet", "Wysłuchaj Ciszy"), dlg: "nc6_name", done: "nc6_named" },
        reward: { gold: 400, items: ["nc_star_shard", "tk_nc_named_quiet"], run: (S) => { NCSTORY.queueScene(S, "nc6_star"); return ""; } } },
      { title: t("The Hearth Rekindled", "Rozpalone Ognisko"),
        text: t("Carry Hjarta's book home. Go back to Whiterun.", "Zanieś księgę Hjarty do domu. Wróć do Białej Grani."),
        obj: { go: "Whiterun" },
        reward: { gold: 2000, items: ["tk_nc_ember_ash"], run: (S) => { const m = ending(S); NCSTORY.queueScene(S, "nc6_ending"); NCSTORY.queueScene(S, "nc6_credits"); const e = NCQ.DEFS.nc_epilogue ? NCQ.start(S, "nc_epilogue") : ""; return (m + " " + e).trim(); } } },
    ],
    done: (S) => (pl() ? "Koniec aktu VI. Nhal ma imię. Hjarta płonie. A ty jesteś znowu tylko człowiekiem, którego imienia nikt na razie nie pamięta." : "End of Act VI. Nhal has a name. Hjarta burns. And you're just a person again, whose name nobody remembers, for now."),
  });

  // ---------------------------------------------------------------- the epilogue
  NCQ.add("nc_epilogue", {
    main: true, story: "dawn",
    name: t("A Name Again", "Znowu imię"), giver: t("the north", "północ"),
    rec: [45, 45, 45, 45],
    stages: [
      { title: t("A Stranger in Whiterun", "Obcy w Białej Grani"), scene: "nc6_stranger",
        text: t("Walk through Whiterun. Nobody knows you. Somebody is waiting outside the gate who does.", "Przejdź przez Białą Grań. Nikt cię nie zna. Za bramą czeka ktoś, kto zna."),
        obj: { talk: "Whiterun", label: t("Meet whoever is waiting at the gate", "Spotkaj tego, kto czeka przy bramie"), dlg: "nc6_loyal", done: "nc6_loyal" },
        reward: { gold: 100, flags: ["nc6_stranger"] } },
      { title: t("What Became of Them", "Co się z nimi stało"),
        text: t("Your friends have gone their own ways. Go to Riverwood and hear the news.", "Twoi przyjaciele poszli własnymi drogami. Idź do Rzecznej Puszczy i posłuchaj wieści."),   // [endgame QA] the step ends when you get there: it never asked for a night
        obj: { go: "Riverwood" },
        reward: { gold: 100, flags: ["nc6_fates"], run: (S) => { try { const d = fatesScene(S); SCENEHOOK.define(d); NCSTORY.queueScene(S, d.id); } catch (e) { /* the Journal says it */ } return ""; } } },
      { title: t("The Thaw", "Odwilż"),
        text: t("There's meltwater running down from the Throat of the World for the first time in living memory. Go up to Ivarstead and look.", "Z Gardła Świata pierwszy raz za ludzkiej pamięci spływa woda z roztopów. Idź do Podschodzia i popatrz."),
        obj: { go: "Ivarstead" },
        reward: { gold: 300, run: (S) => { NCSTORY.queueScene(S, "nc6_dragons"); return wake(S); } } },
      { title: t("A Name Again", "Znowu imię"),
        text: t("The north has forgotten your name. Win it back, one legend at a time. (The legend track is open in the Journal.)", "Północ zapomniała twoje imię. Odzyskaj je, legenda po legendzie. (Ścieżka legendy jest otwarta w Dzienniku.)"),
        obj: { test: (S) => !!(S.nc2f && S.nc2f.epilogue) },
        reward: { gold: 0 } },
    ],
    done: (S) => (pl() ? "Opowieść się skończyła. Północ nie. Imiona wracają. Po to właśnie są." : "The story is over. The north isn't. Names come back. That's what they're for."),
  });

  if (typeof ARTTODO !== "undefined") {
    const A = (k, what, where) => ARTTODO.add(k, { size: "1600×900", file: k + ".webp", what, where: "nc_act6.js " + where });
    A("nc6-walls", "Dawn on Whiterun's walls: a grey sea of ash below with half-erased farmhouses standing in it, silent guards looking down, snow and ash falling together", "scene nc6_open");
    A("nc6-ashfold", "WOW reveal: ash dunes under a white sky, a half-erased town (houses with no doors, blank signposts, a well with no bucket), snow frozen mid-air, tiny party figures walking in", "scene nc6_ashfold");
    A("nc6-library", "WOW reveal: an endless white library, shelves of blank books rising out of sight, soft white light, aisles curving like streets, the party small at the entrance, books nearest them blushing with faint writing", "scene nc6_library");
    A("nc6-nhal", "The heart of the white library: a round reading room, every book open and blank, a tall soft-edged absence in the middle where the eye slides off; the party's shadows the only dark things", "scene nc6_nhal");
    A("nc6-hearthlight", "The white reading room flooded with warm gold light pouring through blank books; murals, inns and hearths glowing in the light like a map; the hero's hands bright with fire that doesn't burn", "boss phase scene nc_nhal_hearthlight");
    A("nc6-star", "The white library dissolving into night sky; a tiny cold ordinary star in the hero's cupped hands; the party gathered close around it like a candle", "scene nc6_star");
    A("nc6-hjarta", "Hjarta, a woman made of hearth-light, kneeling by a small fire in a plain farmhouse, holding the hero's face in both hands; the hero's glow flowing back into her; warm, quiet, sad", "scene nc6_ending");
    A("nc6-stranger", "Whiterun market on a bright morning after the ending: busy stalls, hearth smoke from every chimney, the hero walking through with nobody looking twice", "scene nc6_stranger");
    A("nc6-dragons", "Night, high mountains: an ancient ice tomb cracking open in a warm wind, meltwater running; inside the ice a huge dragon's golden slit-pupiled eye opening", "scene nc6_dragons");
    ARTTODO.add("npc-nhal", { size: "512×512", file: "npc-nhal.webp", what: "Nhal, the Quiet That Eats: a tall soft-edged white absence in a white library, faintly shaped like a robed figure, with no face", where: "nc_act6.js boss + talk nc6_name" });
    ARTTODO.add("npc-unmaking", { size: "512×512", file: "npc-unmaking.webp", what: "The Unmaking: a walking hole in the world over chalk fields, map-label letters peeling off into it", where: "nc_act6.js boss" });
    ARTTODO.add("npc-door", { size: "512×512", file: "npc-door.webp", what: "The Door Without a House: a green front door standing alone on grey ash, brass knocker shaped like an open hand", where: "nc_act6.js talk nc6_door" });
  }
  // exposed for tests and the Journal
  if (typeof window !== "undefined") window.NCACT6 = { FATES, fates, fatesScene, ending, wake, FOES };
  else globalThis.NCACT6 = { FATES, fates, fatesScene, ending, wake, FOES };
})();
