/* homesmod.js: the homes mod. Build and make your home your own. [OURS]
   Remigiusz (mod-style request): "build & customise player homes more". Our own design, kept simple (no menu maze).
   Builds on what's there: town houses (towns.js: chest, bed, garden), homesteads (homestead.js + hsrooms.js: deeds,
   gathering, wings, garden, cellar, residents, raids, steward), the trophy wall (huntmod.js), the house chest menu
   (homestash.js) and the house pictures (homeart.js). Nothing here replaces them.
   1. A cabin in the wilds: claim open land away from towns (one per hero), then build it in phases with materials
      you gather on the spot (stone, firewood) or buy (Iron Ingots, Leather): Foundation → Walls → Roof → rooms.
      Like the forge, building uses the materials up.
   2. Rooms with a real use. Town houses get room slots by size (4 in the smallest, 7 in the finest); the cabin has 6;
      homesteads keep their wings and rooms (they count here: the armory is a smithy and an armoury, etc.) and get a
      Bedroom and a Stable as new rooms (no wing space). Bedroom (heals every injury, Well Rested stronger and longer),
      Kitchen (pantry for 30 kinds of food, breakfast; in the cabin a hearth you can always cook at), Smithy / Alchemy
      lab / Enchanting room (home stations, through hsrooms.js station()), Library (6-book shelf, small XP bonus while
      Well Rested), Trophy room (your trophy wall holds 2 more), Armoury (two mannequins for full armour sets, safe from
      death), Garden (4 beds that grow over time), Stable (your horse gets up and heals while you sleep, free grooming),
      Cellar (40 things safe from death), Guest room (a follower lives there and grows more loyal).
   3. Decor: 3 slots in the main room and in every room, filled from a short picker (rugs, banners, lamps, shelves...)
      drawn in the same hand-drawn style. Decor and lived-in rooms add up to Comfort: Bare / Homely / Cosy / Snug.
      Sleeping at a cosier home makes Well Rested a little stronger and longer.
   4. Party: share your cabin or homestead with your party. Party members there can sleep in it and chip in materials
      or gold for the next step (sent as a gift record, collected by the owner); everyone's help is tracked.
   5. A steward for a town house or the cabin: collects the garden and small rents (guest room, stable) while you're
      away, minus a small wage, and keeps the house tidy (+1 Comfort). Building steps show in the Journal (npctasks.js).
   6. Perks (perkfx.js): Joiner (cheaper builds and decor), Homemaker (more Comfort), Landlord (no steward wage, more
      rent), Barn Raiser (your help to a friend's home counts a quarter more).
   Saved per hero: s.hmo = { h: { "t:<town>" | "p:<plot>" | "w": home }, wild: { x, y, name, t, phase, stock, cd } }.
   Strings carry their own Polish (W(en, pl)); perk names and room names shown by homestead.js are in i18n_homesmod.js. */
const HOMESMOD = (() => {
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang() === "pl"; } catch (e) { return false; } };
  const PAIRS = [];   // every EN/PL pair this file shows (tests check none is missing)
  const W = (en, pl) => { if (PAIRS.length < 600 && !PAIRS.some((p) => p[0] === en)) PAIRS.push([en, pl]); return PL() ? FIN(pl) : en; };
  const FIN = (s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } };   // [qatext4] woman-hero forms ({g:…|…}, -łeś → -łaś)
  const L = (p) => (Array.isArray(p) ? W(p[0], p[1]) : String(p || ""));
  const F = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  const esc0 = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
  const fx = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const DAY = 2 * 3600, HOUR = DAY / 24;           // one in-game day in real seconds (same as homestead.js)
  const RESTED = 8 * HOUR;                          // a night's sleep: Well Rested for 8 in-game hours
  const REACH = 14;                                 // map px: close enough to your cabin to use it
  const TOWN_GAP = 30;                              // map px: the cabin must stand this far from any town
  const CLAIM = 1200, STEWARD_FEE = 300, WAGE = 5;
  const RENT = { guest: 8, stable: 6 };             // a steward's rents per in-game day [OURS]
  const KEEP = 2, KEEP_STEWARD = 5;                 // days of garden/rent that wait for you
  const MAX_BONUS = 0.35;

  const nameOf = (id) => { const it = typeof D !== "undefined" && D.ITEMS[id]; if (!it) return id === "stone" ? W("Stone", "Kamień") : id; try { if (PL() && typeof I18N !== "undefined") return (I18N.name ? I18N.name("item", id, it.name) : I18N.tr(it.name)) || it.name; } catch (e) { /* English */ } return it.name; };
  const count = (s, id) => (s.inv || []).filter((r) => r.item === id && !r.stolen).reduce((a, r) => a + r.qty, 0);
  function takeN(s, id, n) { let left = n; for (const r of (s.inv || []).filter((x) => x.item === id && !x.stolen)) { if (left <= 0) break; const k = Math.min(left, r.qty); G.take(s, r.id, k); left -= k; } return n - left; }
  const wornIds = (s) => { const out = new Set(); for (const lo of Object.values(s.loadouts || {})) for (const id of Object.values(lo.equipment || {})) out.add(id); try { for (const x of Object.values(G.equipment(s) || {})) if (x && x.id != null) out.add(x.id); } catch (e) { /* fine */ } return out; };
  const spare = (s, r) => !wornIds(s).has(r.id) || r.qty > 1;

  // ====================================================================== what you can build
  /* rooms: n name, d what it does, cost (gold + pack items; "stone" = the cabin's own pile), at: t town house / w cabin, cf: comfort */
  const ROOMS = {
    bedroom: { n: ["Bedroom", "Sypialnia"], d: ["A real bed under thick furs. Sleeping here heals every injury, and Well Rested is 5% stronger and lasts half again as long.", "Prawdziwe łóżko pod grubymi futrami. Sen tutaj leczy wszystkie rany, a Wypoczęcie jest o 5% silniejsze i trwa o połowę dłużej."], cost: { gold: 400, mat_firewood: 6, mat_leather: 2 }, at: "tw", cf: 2 },
    kitchen: { n: ["Kitchen", "Kuchnia"], d: ["A hearth and a pantry for 30 kinds of food (safe even if you die). Breakfast makes Well Rested last a quarter longer; in the cabin the hearth is a fire you can always cook at.", "Palenisko i spiżarnia na 30 rodzajów jedzenia (bezpieczna nawet po śmierci). Śniadanie wydłuża Wypoczęcie o jedną czwartą; w chacie palenisko to ogień, przy którym zawsze ugotujesz."], cost: { gold: 300, mat_firewood: 6, mat_iron: 2 }, at: "tw", cf: 1 },
    smithy: { n: ["Smithy", "Kuźnia"], d: ["An anvil and a grindstone: a forge at home. Make, smelt and improve gear without leaving the house.", "Kowadło i osełka: kuźnia w domu. Kuj, przetapiaj i ulepszaj sprzęt bez wychodzenia z domu."], cost: { gold: 600, mat_iron: 8, mat_firewood: 4 }, at: "t", cf: 0 },
    alchemy: { n: ["Alchemy lab", "Pracownia alchemiczna"], d: ["Retorts and drying herbs. Potions you brew at home are 10% stronger.", "Retorty i suszące się zioła. Mikstury warzone w domu są o 10% silniejsze."], cost: { gold: 500, mat_firewood: 4, mat_iron: 2 }, at: "t", cf: 0 },
    enchanting: { n: ["Enchanting room", "Komnata zaklinania"], d: ["An arcane enchanter at home. Enchantments you make here are 10% stronger.", "Stół zaklinacza w domu. Zaklęcia nałożone tutaj są o 10% silniejsze."], cost: { gold: 700, mat_silver: 1, mat_firewood: 4 }, at: "t", cf: 0 },
    library: { n: ["Library", "Biblioteka"], d: ["A shelf for 6 books. Well Rested from your bed here is 2% stronger, and every book on the shelf adds 0.5%.", "Półka na 6 ksiąg. Wypoczęcie z łóżka w tym domu jest o 2% silniejsze, a każda księga na półce dodaje 0,5%."], cost: { gold: 400, mat_firewood: 8, mat_leather: 2 }, at: "tw", cf: 1 },
    trophy: { n: ["Trophy room", "Sala trofeów"], d: ["Room for your hunting trophies: your trophy wall holds 2 more, and every 2 trophies on it make the house cosier.", "Miejsce na trofea z polowań: na twojej ścianie zmieszczą się 2 więcej, a każde 2 trofea czynią dom przytulniejszym."], cost: { gold: 300, mat_firewood: 6, mat_iron: 2 }, at: "tw", cf: 1 },
    armoury: { n: ["Armoury", "Zbrojownia"], d: ["Two mannequins for full sets of armour. Gear on them is safe even if you die, and a full matching set makes the house cosier.", "Dwa manekiny na pełne komplety zbroi. Sprzęt na nich jest bezpieczny nawet po śmierci, a pełny pasujący komplet czyni dom przytulniejszym."], cost: { gold: 400, mat_iron: 6, mat_firewood: 4 }, at: "tw", cf: 0 },
    garden: { n: ["Garden", "Ogród"], d: ["Four fenced beds. Plant herbs or vegetables from your pack: each bed gives 2 every in-game day.", "Cztery ogrodzone grządki. Posadź zioła lub warzywa z plecaka: każda grządka daje 2 sztuki na dobę w grze."], cost: { gold: 150, mat_firewood: 4, mat_strips: 2 }, at: "w", cf: 1 },
    stable: { n: ["Stable", "Stajnia"], d: ["Your horse sleeps here: it's back on its feet and at full health when you sleep at home, and grooming it here is free once a day.", "Tu śpi twój koń: gdy śpisz w domu, wstaje na nogi i wraca do pełni zdrowia, a raz dziennie oporządzisz go tu za darmo."], cost: { gold: 500, mat_firewood: 10, mat_iron: 4 }, at: "tw", cf: 1 },
    cellar: { n: ["Cellar", "Piwnica"], d: ["A cool cellar under the floor. Holds 40 things, safe even if you die.", "Chłodna piwnica pod podłogą. Mieści 40 rzeczy, bezpiecznych nawet po śmierci."], cost: { gold: 300, mat_firewood: 6, mat_iron: 2, stone: 10 }, at: "w", cf: 0 },
    guest: { n: ["Guest room", "Pokój gościnny"], d: ["A follower can live here: they rest, grow more loyal while they wait, and you fetch them any time for free.", "Może tu zamieszkać towarzysz: odpoczywa, nabiera lojalności, gdy czeka, a zabierzesz go w każdej chwili za darmo."], cost: { gold: 350, mat_firewood: 6, mat_leather: 2 }, at: "tw", cf: 1 },
  };
  const TOWN_SLOTS = { Whiterun: 4, Riften: 5, Markarth: 5, Windhelm: 6, Solitude: 7 };
  const WILD_SLOTS = 6;
  /* homesteads: which of their wings / rooms is which of ours (hall: followers already live in the main hall) */
  const PLOT_MAP = { bedroom: "bedroom", kitchen: "kitchen", smithy: "armory", alchemy: "alchemy", enchanting: "enchanter", library: "library", trophy: "trophy", armoury: "armory", garden: "garden", stable: "stable", cellar: "cellar", guest: "hall" };
  /* the cabin, phase by phase */
  const PHASES = [
    ["found", ["Foundation", "Fundament"], ["Level the ground and lay a stone footing.", "Wyrównaj ziemię i połóż kamienną podmurówkę."], { stone: 12, mat_firewood: 4, gold: 200 }],
    ["walls", ["Walls", "Ściany"], ["Notched log walls, a door and two shuttered windows.", "Ściany z karbowanych bali, drzwi i dwa okna z okiennicami."], { mat_firewood: 20, mat_iron: 4, gold: 250 }],
    ["roof", ["Roof", "Dach"], ["Rafters, a turf roof over leather and a chimney. Then it's a home: a bed and rooms.", "Krokwie, dach z darni na skórze i komin. Wtedy to już dom: łóżko i pokoje."], { mat_firewood: 12, mat_leather: 4, mat_iron: 2, gold: 250 }],
  ];
  const GATHER = { chop: ["mat_firewood", [3, 5], ["Chop wood", "Rąb drewno"], ["You split logs from the fallen pines around the clearing", "Rąbiesz kłody z powalonych sosen wokół polany"]],
    haul: ["stone", [3, 5], ["Haul stone", "Nos kamienie"], ["You pry stones out of the slope and roll them over", "Podważasz kamienie na zboczu i przetaczasz je na miejsce"]] };

  /* decor: n name, cost, cf comfort, and how its little picture is drawn */
  const DECOR = {
    rug: { n: ["Woven rug", "Tkany dywanik"], cost: { gold: 60, mat_strips: 2 }, cf: 2 },
    fur: { n: ["Fur rug", "Futrzany dywan"], cost: { gold: 40, mat_leather: 2 }, cf: 3 },
    banner: { n: ["Hold banner", "Chorągiew"], cost: { gold: 80, mat_leather: 1 }, cf: 2 },
    lamp: { n: ["Oil lamp", "Lampa oliwna"], cost: { gold: 40, mat_iron: 1 }, cf: 2 },
    candles: { n: ["Candles", "Świece"], cost: { gold: 25 }, cf: 1 },
    shelf: { n: ["Wall shelf", "Półka"], cost: { gold: 30, mat_firewood: 2 }, cf: 1 },
    plant: { n: ["Potted herbs", "Zioła w doniczce"], cost: { gold: 20 }, cf: 1 },
    tapestry: { n: ["Tapestry", "Gobelin"], cost: { gold: 150 }, cf: 3 },
    antlers: { n: ["Antler lamp", "Żyrandol z poroża"], cost: { gold: 60, mat_iron: 1 }, cf: 3 },
    chair: { n: ["Fur-lined chair", "Fotel z futrem"], cost: { gold: 50, mat_firewood: 3, mat_leather: 1 }, cf: 2 },
  };
  const SLOTS_PER_ROOM = 3, SAME_MAX = 2;   // a kind of decor counts in at most 2 slots of a home
  const TIERS = [[0, ["Bare", "Pusto"], 0, 1], [6, ["Homely", "Swojsko"], 0.01, 1.1], [14, ["Cosy", "Przytulnie"], 0.02, 1.25], [24, ["Snug", "Jak u siebie"], 0.04, 1.5]];
  const STEWARDS = ["Hild Ashbrook", "Torvan Elk-Eye", "Maren Saltwell", "Brynja Coldhearth", "Ottar Fennwick", "Sigrun Tallow"];
  const PANTRY_CAP = 30, CELLAR_CAP = 40, SHELF_CAP = 6, MANN = 2, BEDS = 4;
  const PLANTS = () => (typeof HSROOMS !== "undefined" && HSROOMS.PLANTS) || ["ing_blue_flower", "ing_lavender", "ing_wheat", "food_potato", "food_cabbage"];
  const isBook = (it) => !!it && (it.slot === "tome" || it.slot === "recipe" || /book|ledger|journal/i.test(it.name || ""));

  // ====================================================================== state
  function st(s) {
    if (!s.hmo || typeof s.hmo !== "object") s.hmo = {};
    if (!s.hmo.h || typeof s.hmo.h !== "object") s.hmo.h = {};
    return s.hmo;
  }
  function norm(h) {
    if (!h.rooms || typeof h.rooms !== "object") h.rooms = {};
    if (!h.decor || typeof h.decor !== "object") h.decor = {};
    for (const k of ["shelf", "pantry", "cellar"]) if (!Array.isArray(h[k])) h[k] = [];
    if (!Array.isArray(h.mann)) h.mann = [];
    while (h.mann.length < MANN) h.mann.push({});
    if (!Array.isArray(h.beds)) h.beds = Array(BEDS).fill(null);
    if (!h.contrib || typeof h.contrib !== "object") h.contrib = {};
    if (!h.pile || typeof h.pile !== "object") h.pile = {};
    if (!(h.fund >= 0)) h.fund = 0;
    return h;
  }
  const PH = () => (typeof HOMESTEAD !== "undefined" ? HOMESTEAD : null);
  /* is this home yours? */
  function owns(s, key) {
    if (!key) return false;
    if (key === "w") return !!st(s).wild;
    if (key.startsWith("t:")) return typeof TOWNS !== "undefined" && !!TOWNS.home(s, key.slice(2));
    if (key.startsWith("p:")) return !!PH() && !!PH().plot(s, key.slice(2));
    return false;
  }
  function home(s, key) { if (!owns(s, key)) return null; const m = st(s); if (!m.h[key]) m.h[key] = {}; return norm(m.h[key]); }
  const kind = (key) => (key === "w" ? "w" : key.slice(0, 1));
  const wild = (s) => st(s).wild || null;
  const roofed = (s) => (wild(s)?.phase || 0) >= PHASES.length;
  const plotOf = (s, key) => (PH() ? PH().plot(s, key.slice(2)) : null);
  /* the home's name */
  function homeName(s, key) {
    if (key === "w") return wild(s)?.name || W("Your cabin", "Twoja chata");
    if (key.startsWith("t:")) return (typeof TOWNS !== "undefined" && TOWNS.HOMES[key.slice(2)]?.[0]) || key.slice(2);
    if (key.startsWith("p:")) return PH()?.PLOTS[key.slice(2)]?.name || key.slice(2);
    return key;
  }
  /* where is a home (town name, or null for the cabin) */
  const townOf = (key) => (key.startsWith("t:") ? key.slice(2) : key.startsWith("p:") ? PH()?.PLOTS[key.slice(2)]?.town || null : null);
  const pxd = (a, b) => (typeof G !== "undefined" && G.pxDist ? G.pxDist(a, b) : Math.hypot(a[0] - b[0], a[1] - b[1]) * 1000);
  const onRoad = (s) => !!(s.trip && s.trip.status) || !!s.dungeon;
  function nearCabin(s) { const w = wild(s); return !!w && !onRoad(s) && !(s.location && typeof TOWNS !== "undefined" && TOWNS.isTown(s.location)) && pxd([s.x, s.y], [w.x, w.y]) <= REACH; }
  /* the home you're standing in, or null */
  function hereKey(s) {
    if (!s || onRoad(s)) return null;
    if (nearCabin(s)) return "w";
    const l = s.location; if (!l) return null;
    if (typeof TOWNS !== "undefined" && TOWNS.home(s, l)) return "t:" + l;
    const pid = PH()?.BY_TOWN[l]; if (pid && PH().plot(s, pid)) return "p:" + pid;
    return null;
  }
  const homes = (s) => [...Object.keys(s.homes || {}).filter((t) => typeof TOWNS !== "undefined" && TOWNS.HOMES[t]).map((t) => "t:" + t), ...(PH() ? PH().owned(s).map((p) => "p:" + p) : []), ...(wild(s) ? ["w"] : [])];

  // ====================================================================== pacing: the mod opens step by step (owner rule, Dec 2026)
  /* "Content should arrive gradually as the player progresses." Town houses and homesteads already open at level 8
     (unlocks.js "housing"). On top of that, for heroes made with the guided start (FEATLOCK: s.flk):
       starter  Bedroom + Kitchen                         with your first home
       decor    decor spots and Comfort                   after your first room
       work     Smithy, Alchemy lab, Enchanting room, Library   after 1 room and level 10
       later    Trophy room, Armoury, Garden, Stable, Cellar, Guest room   after 3 rooms, or level 16
       steward  a steward and sharing with your party     after 2 rooms
       cabin    claiming land in the wilds                level 12, once you own a home
     Old heroes (no s.flk) and "Show all features" see everything. Anything already built always shows.
     Each step that opens gets one short "New: …" card (one per check, so cards never stack). */
  const GROUP = { bedroom: "starter", kitchen: "starter", smithy: "work", alchemy: "work", enchanting: "work", library: "work",
    trophy: "later", armoury: "later", garden: "later", stable: "later", cellar: "later", guest: "later" };
  const roomCount = (s) => { let n = 0; const m = s && s.hmo && s.hmo.h; if (m) for (const [k, h] of Object.entries(m)) if (h && h.rooms && owns(s, k)) n += Object.keys(h.rooms).length;
    if (PH()) for (const pid of PH().owned(s)) { const h = PH().plot(s, pid); n += (h?.wings || []).length + (h?.rooms || []).length; } return n; };
  const lvOf = (s) => Math.max(1, +(s && s.level) || 1);
  const STEPS = [
    ["starter", ["Rooms for your home", "Pokoje w domu"], ["Your home can grow: start with a Bedroom or a Kitchen (Home → Rooms).", "Twój dom może rosnąć: zacznij od Sypialni albo Kuchni (Dom → Pokoje)."], (s) => homes(s).length > 0],
    ["decor", ["Decor and Comfort", "Wystrój i Wygoda"], ["Rugs, lamps, banners and more: a cosier home makes Well Rested stronger (Home → Decor).", "Dywaniki, lampy, chorągwie i więcej: przytulniejszy dom daje mocniejsze Wypoczęcie (Dom → Wystrój)."], (s) => roomCount(s) >= 1],
    ["work", ["Workshops at home", "Warsztaty w domu"], ["Smithy, Alchemy lab, Enchanting room and Library can now be built at home.", "W domu możesz teraz zbudować Kuźnię, Pracownię alchemiczną, Komnatę zaklinania i Bibliotekę."], (s) => roomCount(s) >= 1 && lvOf(s) >= 10],
    ["steward", ["A steward and your party", "Rządca i drużyna"], ["Hire a steward to mind the house, or share your cabin or homestead with your party (Home → Household).", "Zatrudnij rządcę do pilnowania domu albo udostępnij chatę lub zagrodę drużynie (Dom → Domownicy)."], (s) => roomCount(s) >= 2],
    ["later", ["More rooms", "Więcej pokoi"], ["Trophy room, Armoury, Garden, Stable, Cellar and Guest room are open now.", "Sala trofeów, Zbrojownia, Ogród, Stajnia, Piwnica i Pokój gościnny są już dostępne."], (s) => roomCount(s) >= 3 || lvOf(s) >= 16],
    ["cabin", ["A cabin in the wilds", "Chata w dziczy"], ["Walk out to open land away from towns and claim it: build your own cabin there, step by step.", "Wyjdź na otwarty teren z dala od miast i zajmij go: zbuduj tam własną chatę, krok po kroku."], (s) => lvOf(s) >= 12 && homes(s).length > 0],
  ];
  const showAll = () => { try { return typeof FEATLOCK !== "undefined" && FEATLOCK.showAll && FEATLOCK.showAll(); } catch (e) { return false; } };
  const paced = (s) => !!(s && s.flk && typeof s.flk === "object") && !showAll();
  function isOpen(s, id) {
    if (!paced(s)) return true;
    const o = st(s).open || {}; if (o[id]) return true;
    const step = STEPS.find((x) => x[0] === id); return !step || !!step[3](s);
  }
  /* mark what opened; one "New: …" card per call (the rest wait for the next call) -> the id announced, or null */
  function sync(s, quiet) {
    if (!paced(s)) return null;
    const m = st(s); m.open = m.open || {};
    for (const [id, name, line, when] of STEPS) {
      if (m.open[id] || !when(s)) continue;
      m.open[id] = 1;
      if (!quiet) { try { const c = { kind: "unlock", key: "hmo:" + id, kicker: W("New", "Nowość"), title: L(name), line: L(line), text: L(line) };   // [qa4] waits in the pacing queue (one card at a time)
        if (typeof FEATLOCK !== "undefined" && FEATLOCK.card) FEATLOCK.card(s, c); else if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push(c); } catch (e) { /* cards are optional */ } }
      return id;
    }
    return null;
  }
  const roomOpen = (s, key, r) => hasRoom(s, key, r) || isOpen(s, GROUP[r] || "later");
  /* homestead.js build list: hide our homestead rooms until their step opens */
  const plotRoomOpen = (s, r) => !(r in GROUP) || isOpen(s, GROUP[r]) || (PH() && PH().owned(s).some((pid) => (PH().plot(s, pid)?.rooms || []).includes(r)));

  // ====================================================================== rooms
  const roomsFor = (key, s) => Object.keys(ROOMS).filter((r) => (kind(key) === "p" ? true : ROOMS[r].at.includes(kind(key))) && (!s || roomOpen(s, key, r)));
  function hasRoom(s, key, r) {
    if (!owns(s, key)) return false;
    if (kind(key) === "p") { const h = plotOf(s, key), m = PLOT_MAP[r]; if (!h || !m) return false; if (m === "hall") return !!h.hall; return (h.wings || []).includes(m) || (h.rooms || []).includes(m); }
    if (key === "w" && !roofed(s)) return false;
    return !!home(s, key).rooms[r];
  }
  const built = (s, key) => Object.keys(ROOMS).filter((r) => hasRoom(s, key, r));
  const slotsOf = (s, key) => (key === "w" ? WILD_SLOTS : key.startsWith("t:") ? TOWN_SLOTS[key.slice(2)] || 4 : 99);
  const cheap = (s, n) => Math.max(0, Math.ceil(n * (1 - Math.min(0.5, fx(s, "hmocost")))));
  const costOf = (s, cost) => Object.fromEntries(Object.entries(cost).map(([k, n]) => [k, cheap(s, n)]));
  /* what you still lack for a cost at a home: { item: n } (the home's fund and pile go first, then your gold and pack) */
  function lacking(s, key, cost) {
    const h = owns(s, key) ? home(s, key) : { fund: 0, pile: {} }, w = wild(s), out = {};
    for (const [k, n] of Object.entries(cost)) {
      const have = k === "gold" ? (s.gold || 0) + (h.fund || 0) : k === "stone" ? (w?.stock?.stone || 0) : count(s, k) + (h.pile?.[k] || 0);
      if (have < n) out[k] = n - have;
    }
    return out;
  }
  function pay(s, key, cost) {
    const h = home(s, key), w = wild(s); let value = 0;
    for (const [k, n] of Object.entries(cost)) {
      if (k === "gold") { const f = Math.min(h.fund, n); h.fund -= f; s.gold -= n - f; value += n - f; }
      else if (k === "stone") w.stock.stone -= n;
      else { const p = Math.min(h.pile[k] || 0, n); h.pile[k] = (h.pile[k] || 0) - p; if (!h.pile[k]) delete h.pile[k]; const fromPack = takeN(s, k, n - p); value += fromPack * ((D.ITEMS[k] || {}).value || 1); }
    }
    credit(h, s.id, s.name, value);
  }
  function credit(h, id, name, value) { if (!id || !(value > 0)) return; const c = h.contrib[id] || (h.contrib[id] = { name: String(name || "").slice(0, 24), n: 0 }); c.n += Math.round(value); c.name = String(name || c.name).slice(0, 24); }
  const costText = (s, key, cost) => Object.entries(cost).map(([k, n]) => (k === "gold" ? `${n} ${W("gold", "złota")}` : `${n} ${nameOf(k)}`)).join(", ");
  const lackText = (l) => Object.entries(l).map(([k, n]) => (k === "gold" ? `${n} ${W("gold", "złota")}` : `${n} ${nameOf(k)}`)).join(", ");

  function canBuild(s, key, r) {
    const R = ROOMS[r]; if (!R) return W("You can't build that.", "Tego nie zbudujesz.");
    if (!owns(s, key)) return W("You don't own a home here.", "Nie masz tu domu.");
    if (kind(key) === "p") return W("Homesteads build their rooms on the Build tab.", "Zagrody budują pokoje w zakładce Budowa.");
    if (!R.at.includes(kind(key))) return W("That room doesn't fit this home.", "Ten pokój nie pasuje do tego domu.");
    if (key === "w" && !roofed(s)) return W("Finish the roof first.", "Najpierw skończ dach.");
    if (hasRoom(s, key, r)) return W("It's already built.", "Już stoi.");
    if (!isOpen(s, GROUP[r] || "later")) return W("That room opens later in your adventure.", "Ten pokój otworzy się później w twojej przygodzie.");
    if (built(s, key).length >= slotsOf(s, key)) return F(W("All {n} room spaces are used.", "Wszystkie miejsca na pokoje ({n}) są zajęte."), { n: slotsOf(s, key) });
    return null;
  }
  function build(s, key, r, t = now()) {
    const e = canBuild(s, key, r); if (e) return { err: e };
    if (hereKey(s) !== key) return { err: W("You build at home. Go there first.", "Budujesz na miejscu. Najpierw tam idź.") };
    const cost = costOf(s, ROOMS[r].cost), l = lacking(s, key, cost);
    if (Object.keys(l).length) return { err: `${W("You still need", "Brakuje ci jeszcze")}: ${lackText(l)}.` };
    pay(s, key, cost); home(s, key).rooms[r] = Math.floor(t);
    const ups = G.useSkill(s, "Smithing", 30);
    G.note(s, " " + F(W("Built a {room} at {home}.", "Zbudowano: {room} ({home})."), { room: L(ROOMS[r].n).toLowerCase(), home: homeName(s, key) }));
    return { title: `${homeName(s, key)}: ${L(ROOMS[r].n)}`, text: `${L(ROOMS[r].d)}${ups.length ? " " + ups.join(". ") + "." : ""}` };
  }

  // ====================================================================== the cabin in the wilds
  function canClaim(s) {
    if (wild(s)) return W("You already have a cabin. One is plenty to keep up.", "Masz już chatę. Jedna wystarczy na utrzymanie.");
    if (!isOpen(s, "cabin")) return W("Wild land opens later in your adventure (level 12, once you own a home).", "Dzika ziemia otworzy się później w twojej przygodzie (poziom 12, gdy masz już dom).");
    if (onRoad(s)) return W("Stop first: you can't stake land on the move or underground.", "Najpierw się zatrzymaj: nie zajmiesz ziemi w drodze ani pod ziemią.");
    if (s.location) return W("Walk off to open land first, away from places on the map.", "Najpierw odejdź na otwarty teren, z dala od miejsc na mapie.");
    if (typeof WORLD !== "undefined" && typeof TOWNS !== "undefined") for (const [n, p] of Object.entries(WORLD.places)) if (TOWNS.isTown(n) && pxd([s.x, s.y], p) < TOWN_GAP) return W("Too close to a town. Wild land is further out.", "Za blisko miasta. Dzika ziemia jest dalej.");
    try { if (typeof Terrain !== "undefined" && Terrain.SPEED[Terrain.typeAtPos([s.x, s.y])] < 0.5) return W("You can't build on this ground. Find firmer land.", "Na tym gruncie nie zbudujesz. Znajdź twardszą ziemię."); } catch (e) { /* no terrain in tests */ }
    const price = cheap(s, CLAIM); if ((s.gold || 0) < price) return F(W("A land grant costs {n} gold.", "Nadanie ziemi kosztuje {n} złota."), { n: price });
    return null;
  }
  function nearestPlace(s) { if (typeof WORLD === "undefined") return ""; let best = "", d0 = 1e9; for (const [n, p] of Object.entries(WORLD.places)) { const d = pxd([s.x, s.y], p); if (d < d0) { d0 = d; best = n; } } return best; }
  function claim(s, t = now()) {
    const e = canClaim(s); if (e) return { err: e };
    const price = cheap(s, CLAIM), near = nearestPlace(s);
    s.gold -= price;
    const m = st(s); m.wild = { x: s.x, y: s.y, name: near ? F(W("Clearing by {p}", "Polana przy {p}"), { p: near }) : W("Your clearing", "Twoja polana"), near, t: Math.floor(t), phase: 0, stock: { stone: 0 }, cd: {} };
    m.h.w = norm({}); credit(m.h.w, s.id, s.name, price);
    if (Array.isArray(s.pins) || !s.pins) { s.pins = (s.pins || []).filter((p) => p && p.id !== "hmo-wild"); s.pins.push({ id: "hmo-wild", x: s.x, y: s.y, label: W("My cabin", "Moja chata"), icon: "" }); }
    G.note(s, " " + W("Claimed wild land for a cabin.", "Zajęto dziką ziemię pod chatę."));
    return { title: W("Land of your own", "Własna ziemia"), text: W("You drive four stakes into the ground and pay the hold's land grant. Haul stone and chop wood here, then build: Foundation, Walls, Roof. It's on your map as a pin.", "Wbijasz cztery paliki w ziemię i płacisz za nadanie ziemi. Noś tu kamienie i rąb drewno, potem buduj: fundament, ściany, dach. Na mapie zaznacza ją pinezka.") };
  }
  const cdLeft = (w, k, t = now()) => Math.max(0, (w.cd[k] || 0) + HOUR - t);
  function gather(s, k, t = now()) {
    const w = wild(s), g = GATHER[k]; if (!w || !g) return { err: W("You have no land here.", "Nie masz tu ziemi.") };
    if (!nearCabin(s)) return { err: W("Your land is elsewhere. Follow the pin on your map.", "Twoja ziemia jest gdzie indziej. Idź za pinezką na mapie.") };
    const left = cdLeft(w, k, t); if (left > 0) return { err: F(W("You need a breather. Again in {m} min.", "Musisz odsapnąć. Spróbuj znowu za {m} min."), { m: Math.ceil(left / 60) }) };
    const n = Math.round(rint(g[1][0], g[1][1]) * (1 + fx(s, "hsyield")));   // Woodsman works here too
    if (g[0] === "stone") w.stock.stone = (w.stock.stone || 0) + n; else G.give(s, g[0], n);
    w.cd[k] = t;
    const ups = G.useSkill(s, "Athletics", 12);
    return { text: `${L(g[3])}: +${n} ${nameOf(g[0])}.${ups.length ? " " + ups.join(". ") + "." : ""}`, fx: "hit" };
  }
  function buildPhase(s, t = now()) {
    const w = wild(s); if (!w) return { err: W("Claim some land first.", "Najpierw zajmij ziemię.") };
    if (roofed(s)) return { err: W("The cabin is finished. Add rooms now.", "Chata stoi. Teraz dobuduj pokoje.") };
    if (!nearCabin(s)) return { err: W("You build at your land. Follow the pin on your map.", "Budujesz na swojej ziemi. Idź za pinezką na mapie.") };
    const P = PHASES[w.phase], cost = costOf(s, P[3]), l = lacking(s, "w", cost);
    if (Object.keys(l).length) return { err: `${W("You still need", "Brakuje ci jeszcze")}: ${lackText(l)}.` };
    pay(s, "w", cost); w.phase++;
    const ups = G.useSkill(s, "Smithing", 40);
    G.note(s, " " + F(W("Built the {p} of your cabin.", "Zbudowano: {p} (twoja chata)."), { p: L(P[1]).toLowerCase() }));
    const done = roofed(s);
    return { title: `${w.name}: ${L(P[1])}`, text: (done ? W("The roof is on. It's a home now: sleep here, and add rooms and decor.", "Dach położony. To już dom: śpij tu, dobuduj pokoje i urządź wnętrze.") : L(PHASES[w.phase][2])) + (ups.length ? " " + ups.join(". ") + "." : "") };
  }
  function rename(s, name) {
    const w = wild(s); if (!w) return { err: W("Claim some land first.", "Najpierw zajmij ziemię.") };
    const n = String(name || "").replace(/[<>"'`\\\u0000-\u001f]/g, "").trim().slice(0, 28); if (n.length < 3) return { err: W("Give it a name (3 letters or more).", "Nadaj nazwę (co najmniej 3 litery).") };
    w.name = n; const p = (s.pins || []).find((x) => x && x.id === "hmo-wild"); if (p) p.label = n;
    return { text: F(W("You carve {n} over the door.", "Wycinasz nad drzwiami: {n}."), { n }) };
  }

  // ====================================================================== decor and comfort
  function roomList(s, key) { const p = kind(key) === "p"; return ["main", ...built(s, key).filter((r) => !(p && r === "armoury" && hasRoom(s, key, "smithy")) && !(p && r === "guest"))]; }
  function decorSlots(h, room) { const d = h.decor[room] = Array.isArray(h.decor[room]) ? h.decor[room] : []; while (d.length < SLOTS_PER_ROOM) d.push(null); return d; }
  function place(s, key, room, slot, kind2) {
    const h = home(s, key); if (!h) return { err: W("You don't own a home here.", "Nie masz tu domu.") };
    if (!isOpen(s, "decor")) return { err: W("Decor opens after your first room.", "Wystrój otworzy się po pierwszym pokoju.") };
    if (hereKey(s) !== key) return { err: W("Decorate at home.", "Urządzaj na miejscu.") };
    if (key === "w" && !roofed(s)) return { err: W("Finish the roof first.", "Najpierw skończ dach.") };
    if (!roomList(s, key).includes(room)) return { err: W("There's no such room.", "Nie ma takiego pokoju.") };
    slot = slot | 0; if (slot < 0 || slot >= SLOTS_PER_ROOM) return { err: W("There's no such spot.", "Nie ma takiego miejsca.") };
    const d = DECOR[kind2]; if (!d) return { err: W("Pick something to put there.", "Wybierz, co tam postawić.") };
    const cost = costOf(s, d.cost), l = lacking(s, key, cost);
    if (Object.keys(l).length) return { err: `${W("You still need", "Brakuje ci jeszcze")}: ${lackText(l)}.` };
    pay(s, key, cost); const slots = decorSlots(h, room), was = slots[slot]; slots[slot] = kind2;
    return { text: F(W("{d} goes in. Comfort: {c} ({t}).", "{d} na miejscu. Wygoda: {c} ({t})."), { d: L(d.n), c: comfort(s, key), t: L(tier(s, key)[1]) }) + (was ? " " + F(W("The old {o} goes out for firewood.", "Stary przedmiot ({o}) idzie na podpałkę."), { o: L(DECOR[was]?.n || "").toLowerCase() }) : ""), fx: "click" };
  }
  function clearDecor(s, key, room, slot) {
    const h = home(s, key); if (!h || hereKey(s) !== key) return { err: W("Decorate at home.", "Urządzaj na miejscu.") };
    const slots = decorSlots(h, room); if (!slots[slot | 0]) return { err: W("That spot is empty.", "To miejsce jest puste.") };
    slots[slot | 0] = null; return { text: W("You clear the spot.", "Zwalniasz miejsce."), fx: "click" };
  }
  const fullSet = (m) => G.ARMOR_SLOTS.filter((sl) => sl !== "shield").every((sl) => m[sl]);
  const famOf = (id) => (typeof GEARMOD !== "undefined" && GEARMOD.META?.[id]?.fam) || String(id).split("_")[0];
  const matched = (m) => fullSet(m) && new Set(G.ARMOR_SLOTS.filter((sl) => sl !== "shield").map((sl) => famOf(m[sl].item))).size === 1;
  const trophies = (s) => (typeof HUNTMOD !== "undefined" && HUNTMOD.st ? (HUNTMOD.st(s).wall || []).length : 0);
  /* comfort: decor (a kind counts in 2 slots at most), rooms you live in, and the life in them */
  function comfort(s, key) {
    if (!owns(s, key) || (key === "w" && !roofed(s))) return 0;
    const h = home(s, key), seen = {}; let c = 0;
    for (const room of roomList(s, key)) for (const k of decorSlots(h, room)) if (k && DECOR[k]) { seen[k] = (seen[k] || 0) + 1; if (seen[k] <= SAME_MAX) c += DECOR[k].cf; }
    for (const r of built(s, key)) c += ROOMS[r].cf || 0;
    if (h.guest) c += 2;
    if (kind(key) === "p") { const p = plotOf(s, key); c += Math.min(3, (p?.res || []).length); if (p?.steward) c += 1; if (p?.hall) c += 2; }
    if (h.stw) c += 1;
    if (hasRoom(s, key, "trophy")) c += Math.min(3, Math.floor(trophies(s) / 2));
    if (hasRoom(s, key, "armoury")) for (const m of h.mann) c += (fullSet(m) ? 2 : 0) + (matched(m) ? 2 : 0);
    if (hasRoom(s, key, "library")) c += Math.floor(h.shelf.length / 2);
    return Math.round(c * (1 + fx(s, "hmocomfort")));
  }
  const tierOf = (c) => TIERS.reduce((a, x) => (c >= x[0] ? x : a), TIERS[0]);
  const tier = (s, key) => tierOf(comfort(s, key));
  /* the extras sleeping at this home gives on top of the base bed: { add, mult, lines } */
  function restExtra(s, key) {
    const [, , tb, tm] = tier(s, key), h = home(s, key); let add = tb, mult = tm;
    if (hasRoom(s, key, "bedroom")) { add += 0.05; mult *= 1.5; }
    if (hasRoom(s, key, "library")) add += 0.02 + 0.005 * Math.min(SHELF_CAP, h.shelf.length);
    if (hasRoom(s, key, "kitchen") && kind(key) !== "p") mult *= 1.25;   // homesteads already get their kitchen breakfast (hsrooms.js)
    return { add, mult };
  }
  /* towns.js sleepHome / homestead.js sleep / the cabin bed call this after the bed did its work */
  function afterSleep(s, key, t = now()) {
    if (!owns(s, key)) return "";
    const { add, mult } = restExtra(s, key), h = home(s, key), lines = [];
    s.restBonus = Math.min(MAX_BONUS, (s.restBonus || 0.05) + add);
    if (s.rested > t) s.rested = t + (s.rested - t) * mult;
    if (hasRoom(s, key, "bedroom") && typeof CMOD !== "undefined" && CMOD.treat) { const healed = CMOD.treat(s, "all"); if (healed.length) lines.push(`${W("Healed", "Wyleczone")}: ${healed.join(", ")}`); }
    if (hasRoom(s, key, "stable") && s.horse && typeof HORSES !== "undefined") { const hh = HORSES.fix(s); if (hh) { const was = !!hh.down; hh.down = null; hh.hp = HORSES.maxHp(hh); hh.hpT = t; lines.push(F(was ? W("{h} is back on its feet in the stable", "{h} wstaje na nogi w stajni") : W("{h} rests in the stable", "{h} odpoczywa w stajni"), { h: hh.name })); } }
    if (h.guest) h.guest.hp = null;   // a guest at home is always rested
    const T = tier(s, key);
    lines.unshift(F(W("Home comfort: {t} · Well Rested +{p}% for {m} min", "Domowa wygoda: {t} · Wypoczęcie +{p}% przez {m} min"), { t: L(T[1]), p: Math.round(s.restBonus * 100), m: Math.round(Math.max(0, s.rested - t) / 60) }));
    return lines.join(". ") + ".";
  }
  function sleepCabin(s, t = now()) {
    if (!nearCabin(s)) return { err: W("Your cabin is elsewhere.", "Twoja chata jest gdzie indziej.") };
    if (!roofed(s)) return { err: W("No roof yet: finish the cabin first.", "Jeszcze bez dachu: najpierw skończ chatę.") };
    G.setHealth(s, G.maxHealth(s), t); if (typeof WFX !== "undefined") WFX.warmUp(s, 100, t);
    s.rested = t + RESTED; s.restBonus = 0.05;   // a plain cabin bed: Rested +5%; rooms and comfort add the rest
    return { text: W("You sleep under your own roof. Fully healed.", "Śpisz pod własnym dachem. W pełni {g:zdrowy|zdrowa}.") + " " + afterSleep(s, "w", t), fx: "click" };
  }

  // ====================================================================== storage: shelf, pantry, cellar, mannequins
  const STORES = { shelf: ["library", SHELF_CAP, (it) => isBook(it), ["Only books go on the shelf.", "Na półkę trafiają tylko księgi."]],
    pantry: ["kitchen", PANTRY_CAP, (it) => it.slot === "food", ["The pantry is for food.", "Spiżarnia jest na jedzenie."]],
    cellar: ["cellar", CELLAR_CAP, () => true, ["", ""]] };
  function put(s, key, store, rowId) {
    const S0 = STORES[store], h = home(s, key); if (!S0 || !h) return { err: W("You don't own a home here.", "Nie masz tu domu.") };
    if (hereKey(s) !== key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    if (!hasRoom(s, key, S0[0]) || kind(key) === "p" && store !== "shelf") return { err: F(W("Build a {r} first.", "Najpierw zbuduj: {r}."), { r: L(ROOMS[S0[0]].n).toLowerCase() }) };
    const r = G.invRow(s, rowId), it = r && D.ITEMS[r.item]; if (!it) return { err: W("You don't have that.", "Nie masz tego.") };
    if (!S0[2](it)) return { err: L(S0[3]) };
    if (!spare(s, r)) return { err: W("You're wearing that. Take it off first.", "Masz to na sobie. Najpierw zdejmij.") };
    const list = h[store], same = list.find((x) => x.item === r.item && !x.temper && !r.temper && !x.stolen && !r.stolen);
    if (!same && list.length >= S0[1]) return { err: F(W("It's full ({n}).", "Pełne ({n})."), { n: S0[1] }) };
    const n = Math.min(r.qty, wornIds(s).has(r.id) ? r.qty - 1 : r.qty), copy = { ...r, qty: n }; delete copy.id;
    G.take(s, rowId, n); if (same) same.qty += n; else list.push(copy);
    return { text: F(W("{i} put away.", "{i} odłożone."), { i: `${nameOf(copy.item)}${n > 1 ? ` ×${n}` : ""}` }), fx: "click" };
  }
  function giveRow(s, r) {
    const id = G.give(s, r.item, r.qty, r.charge), row = G.invRow(s, id);
    if (row) for (const f of ["temper", "tq", "stolen", "cv", "nm"]) if (r[f] != null) row[f] = r[f];
    return id;
  }
  function takeOut(s, key, store, idx) {
    const h = home(s, key); if (!h || !STORES[store]) return { err: W("You don't own a home here.", "Nie masz tu domu.") };
    if (hereKey(s) !== key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    const r = h[store][idx | 0]; if (!r) return { err: W("It's not there.", "Tego tam nie ma.") };
    h[store].splice(idx | 0, 1); giveRow(s, r);
    return { text: F(W("You take {i}.", "Bierzesz: {i}."), { i: `${nameOf(r.item)}${r.qty > 1 ? ` ×${r.qty}` : ""}` }), fx: "click" };
  }
  function dress(s, key, m, rowId) {
    const h = home(s, key); if (!h) return { err: W("You don't own a home here.", "Nie masz tu domu.") };
    if (hereKey(s) !== key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    if (!hasRoom(s, key, "armoury")) return { err: W("Build an armoury first.", "Najpierw zbuduj zbrojownię.") };
    const man = h.mann[m | 0]; if (!man) return { err: W("There's no such mannequin.", "Nie ma takiego manekina.") };
    const r = G.invRow(s, rowId), it = r && D.ITEMS[r.item]; if (!it || !G.ARMOR_SLOTS.includes(it.slot)) return { err: W("Mannequins wear armour, helmets, gloves, boots and shields.", "Manekiny noszą zbroje, hełmy, rękawice, buty i tarcze.") };
    if (!spare(s, r)) return { err: W("You're wearing that. Take it off first.", "Masz to na sobie. Najpierw zdejmij.") };
    const was = man[it.slot], copy = { ...r, qty: 1 }; delete copy.id;
    G.take(s, rowId, 1); man[it.slot] = copy; if (was) giveRow(s, was);
    return { text: F(W("The mannequin wears {i}.", "Manekin nosi: {i}."), { i: nameOf(copy.item) }) + (matched(man) ? " " + W("A full matching set!", "Pełny pasujący komplet!") : ""), fx: "click" };
  }
  function strip(s, key, m) {
    const h = home(s, key); if (!h || hereKey(s) !== key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    const man = h.mann[m | 0]; if (!man || !Object.values(man).some(Boolean)) return { err: W("It's wearing nothing.", "Niczego nie nosi.") };
    const got = []; for (const sl of Object.keys(man)) { if (man[sl]) { giveRow(s, man[sl]); got.push(nameOf(man[sl].item)); } delete man[sl]; }
    return { text: `${W("You take back", "Zabierasz")}: ${got.join(", ")}.`, fx: "click" };
  }

  // ====================================================================== garden (the cabin), stable, guest, kitchen hearth
  function plant(s, bed, rowId, t = now()) {
    const h = home(s, "w"); if (!h || !hasRoom(s, "w", "garden")) return { err: W("Build a garden first.", "Najpierw zbuduj ogród.") };
    if (!nearCabin(s)) return { err: W("Your garden is at the cabin.", "Twój ogród jest przy chacie.") };
    bed = bed | 0; if (bed < 0 || bed >= BEDS) return { err: W("There's no such bed.", "Nie ma takiej grządki.") };
    const r = G.invRow(s, rowId); if (!r || !PLANTS().includes(r.item)) return { err: W("That won't grow. Plant herbs, flowers, mushrooms or vegetables.", "To nie urośnie. Sadź zioła, kwiaty, grzyby lub warzywa.") };
    G.take(s, rowId, 1); h.beds[bed] = { item: r.item, t: Math.floor(t) };
    return { text: F(W("You plant {i}. It gives 2 a day.", "Sadzisz: {i}. Daje 2 sztuki dziennie."), { i: nameOf(r.item) }), fx: "click" };
  }
  const keepDays = (h) => (h.stw ? KEEP_STEWARD : KEEP);
  const bedReady = (h, b, t = now()) => (b ? Math.min(keepDays(h), Math.floor((t - b.t) / DAY)) : 0);
  function harvestBeds(s, h, t, got) {
    let any = 0;
    for (const b of h.beds) { const d = bedReady(h, b, t); if (d <= 0) continue; const raw = Math.floor((t - b.t) / DAY); b.t = raw > d ? t - ((t - b.t) % DAY) : b.t + d * DAY; const n = d * 2 * (G.P(s, "green_thumb") ? 2 : 1); got[b.item] = (got[b.item] || 0) + n; any += n; }
    return any;
  }
  function harvest(s, t = now()) {
    const h = home(s, "w"); if (!h || !nearCabin(s)) return { err: W("Your garden is at the cabin.", "Twój ogród jest przy chacie.") };
    const got = {}; if (!harvestBeds(s, h, t, got)) return { err: W("Nothing is ripe yet.", "Nic jeszcze nie dojrzało.") };
    for (const [id, n] of Object.entries(got)) G.give(s, id, n);
    return { text: `${W("You harvest", "Zbierasz")}: ${Object.entries(got).map(([id, n]) => `${nameOf(id)} ×${n}`).join(", ")}.`, fx: "coin" };
  }
  function groom(s, key, t = now()) {
    if (hereKey(s) !== key || !hasRoom(s, key, "stable")) return { err: W("Build a stable at home first.", "Najpierw zbuduj stajnię w domu.") };
    if (!s.horse) return { err: W("You don't have a horse.", "Nie masz konia.") };
    const B = typeof BONDS2 !== "undefined" ? BONDS2 : null, b = B && B.hb(s); if (!b) return { err: W("You don't have a horse.", "Nie masz konia.") };
    if (t - (b.groomAt || 0) < DAY) return { err: F(W("{h} was groomed today already.", "Ten koń ({h}) był już dziś oporządzony."), { h: s.horse.name }) };
    b.groomAt = t; const up = B.hgain(s, B.GROOM_XP, "groom");
    return { text: F(W("You brush {h} down in your own stable and fill the manger.", "Czeszesz konia ({h}) we własnej stajni i napełniasz żłób."), { h: s.horse.name }) + (up ? " " + up : ""), fx: "click" };
  }
  const FOL = (id) => (typeof TOWNS !== "undefined" ? TOWNS.FOLLOWERS[id] : null);
  function livesAt(s, id) { const m = s && s.hmo && s.hmo.h; if (!m) return null; for (const [k, h] of Object.entries(m)) if (h && h.guest && h.guest.id === id) return k; return null; }
  function moveIn(s, key, t = now()) {
    const h = home(s, key); if (!h || hereKey(s) !== key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    if (kind(key) === "p") return { err: W("At a homestead, followers move into the main hall (Household tab).", "W zagrodzie towarzysze mieszkają w głównej sali (zakładka Domownicy).") };
    if (!hasRoom(s, key, "guest")) return { err: W("Build a guest room first.", "Najpierw zbuduj pokój gościnny.") };
    if (h.guest) return { err: W("Someone already lives in the guest room.", "W pokoju gościnnym już ktoś mieszka.") };
    if (!s.follower) return { err: W("No one is following you.", "Nikt z tobą nie idzie.") };
    const id = s.follower.id, f = FOL(id); if (!f || String(id).startsWith("hs_")) return { err: W("They won't settle down here.", "Nie chcą się tu osiedlić.") };
    h.guest = { id, since: Math.floor(t) }; s.follower = null;
    return { text: F(W("{n} drops their pack in the guest room.", "{n} rzuca plecak w pokoju gościnnym."), { n: f[0] }), fx: "click" };
  }
  function callOut(s, key, t = now()) {
    const h = home(s, key); if (!h || hereKey(s) !== key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    if (!h.guest) return { err: W("No one lives in the guest room.", "Nikt nie mieszka w pokoju gościnnym.") };
    if (s.follower) return { err: W("Someone is already with you. Leave them here first.", "Ktoś już z tobą idzie. Najpierw go tu zostaw.") };
    const g = h.guest, days = Math.floor((t - g.since) / DAY); h.guest = null;
    s.follower = { id: g.id, hp: typeof TOWNS !== "undefined" && TOWNS.followerMax ? TOWNS.followerMax(s, g.id) : 100, ts: t };
    const up = days > 0 && typeof BONDS2 !== "undefined" ? BONDS2.addLoyal(s, Math.min(10, days * 2), W("Rested at your home", "Odpoczynek w twoim domu")) : 0;
    return { text: F(W("{n} picks up their gear and follows you, well rested.", "{n} bierze ekwipunek i rusza z tobą, w pełni sił."), { n: FOL(g.id)?.[0] || "" }) + (up ? " " + W("More loyal after the time at home.", "Bardziej lojalny po czasie w domu.") : ""), fx: "click" };
  }
  function hearth(s, t = now()) {
    if (!nearCabin(s) || !hasRoom(s, "w", "kitchen")) return { err: W("Build a kitchen in your cabin first.", "Najpierw zbuduj kuchnię w chacie.") };
    s.camp = { pos: [wild(s).x, wild(s).y], until: t + 3 * HOUR * 2 };
    return { text: W("You stir the embers in your own hearth. Cook here as long as it burns.", "Rozgrzebujesz żar we własnym palenisku. Gotuj, dopóki się pali."), fx: "click" };
  }
  /* hsrooms.js station(): your town house's smithy / alchemy lab / enchanting room count as stations */
  function station(s, k) {
    if (!s || onRoad(s) || !s.location || typeof TOWNS === "undefined" || !TOWNS.home(s, s.location)) return false;
    const r = { forge: "smithy", alchemy: "alchemy", enchanter: "enchanting" }[k];
    return !!r && hasRoom(s, "t:" + s.location, r);
  }
  /* perkfx.js: a trophy room in any home gives your trophy wall 2 more spots */
  function pfx(s) { const m = s && s.hmo && s.hmo.h; if (!m) return []; for (const k of Object.keys(m)) if (!k.startsWith("p:") && m[k]?.rooms?.trophy && owns(s, k)) return [["hmwall", 2, {}]]; return []; }

  // ====================================================================== the steward
  const stewardName = (key) => STEWARDS[[...key].reduce((a, c) => a + c.charCodeAt(0), 0) % STEWARDS.length];
  const stewardFee = (s) => cheap(s, Math.round(STEWARD_FEE * (1 - Math.min(0.5, fx(s, "hsdeed")))));
  function hire(s, key, t = now()) {
    const h = home(s, key); if (!h || hereKey(s) !== key) return { err: W("Hire at home.", "Zatrudniaj na miejscu.") };
    if (!isOpen(s, "steward")) return { err: W("Stewards open after your second room.", "Rządcy otworzą się po twoim drugim pokoju.") };
    if (kind(key) === "p") return { err: W("Your homestead's steward is on the Steward tab.", "Rządca zagrody jest w zakładce Rządca.") };
    if (key === "w" && !roofed(s)) return { err: W("A steward needs a roof. Finish the cabin first.", "Rządca potrzebuje dachu. Najpierw skończ chatę.") };
    if (h.stw) return { err: W("You already have a steward here.", "Masz już tu rządcę.") };
    const fee = stewardFee(s); if ((s.gold || 0) < fee) return { err: F(W("{n} wants {g} gold to start.", "{n} chce {g} złota na start."), { n: stewardName(key), g: fee }) };
    s.gold -= fee; h.stw = { t: Math.floor(t), col: Math.floor(t) };
    return { title: W("A steward", "Rządca"), text: F(W("{n} moves in. While you're away they tend the garden, let the guest room and stable to travellers and keep the place tidy. Collect when you're home (a wage of {w} gold a day comes off).", "{n} się wprowadza. Gdy cię nie ma, dba o ogród, wynajmuje pokój gościnny i stajnię podróżnym i utrzymuje porządek. Odbieraj, gdy jesteś w domu (potrącana jest pensja {w} złota dziennie)."), { n: stewardName(key), w: wage(s) }) };
  }
  const wage = (s) => (fx(s, "hmorent") >= 1 ? 0 : WAGE);
  /* what the steward has for you: { days, gold, items, lines } (no change) */
  function stewardReady(s, key, t = now()) {
    const h = home(s, key); if (!h?.stw) return { days: 0, gold: 0 };
    const days = Math.min(KEEP_STEWARD, Math.floor((t - h.stw.col) / DAY)); if (days <= 0) return { days: 0, gold: 0 };
    let per = 0; const lines = [];
    if (hasRoom(s, key, "guest") && !h.guest) { per += RENT.guest; lines.push(W("guest room let", "wynajęty pokój")); }
    if (hasRoom(s, key, "stable")) { per += RENT.stable; lines.push(W("horses boarded", "konie na postoju")); }
    per = Math.round(per * (1 + (fx(s, "hmorent") ? 0.25 : 0)));
    const gold = Math.max(0, days * (per - wage(s)));
    return { days, gold, lines };
  }
  function collect(s, key, t = now()) {
    const h = home(s, key); if (!h?.stw || hereKey(s) !== key) return { err: W("Collect at home.", "Odbieraj na miejscu.") };
    const r = stewardReady(s, key, t), got = {}; let any = r.days > 0;
    if (r.days > 0) { const raw = Math.floor((t - h.stw.col) / DAY); h.stw.col = raw > r.days ? t - ((t - h.stw.col) % DAY) : h.stw.col + r.days * DAY; s.gold += r.gold; }
    if (key === "w") any = harvestBeds(s, h, t, got) > 0 || any;
    if (key.startsWith("t:") && typeof TOWNS !== "undefined") {   // the town garden: the steward picks every day you missed (5 at most)
      const th = TOWNS.home(s, key.slice(2)); const days = Math.min(KEEP_STEWARD, Math.floor((t - (th.garden || 0)) / DAY));
      for (let i = 0; i < days; i++) { const before = (s.inv || []).map((x) => x.item + ":" + x.qty).join(); th.garden = 0; TOWNS.harvest(s, t); any = any || before !== (s.inv || []).map((x) => x.item + ":" + x.qty).join(); }
      if (days > 0) th.garden = t;
    }
    for (const [id, n] of Object.entries(got)) G.give(s, id, n);
    if (!any) return { err: W("Nothing new yet. Come back tomorrow.", "Na razie nic nowego. Wróć jutro.") };
    return { text: F(W("{n} hands over what came in", "{n} przekazuje, co się zebrało"), { n: stewardName(key) }) + (r.gold ? `: ${r.gold} ${W("gold", "złota")}` : "") + (Object.keys(got).length ? ` · ${Object.entries(got).map(([id, n]) => `${nameOf(id)} ×${n}`).join(", ")}` : "") + ".", fx: "coin" };
  }

  // ====================================================================== party: share, chip in, sleep over
  let ctx = { party: () => null, homes: () => [], gifts: () => [] };
  function mount(o) { ctx = { ...ctx, ...o }; }
  function setShared(s, key, on) { const h = home(s, key); if (!h || key.startsWith("t:")) return { err: W("Share your cabin or a homestead.", "Udostępnij chatę albo zagrodę.") }; h.shared = !!on; return { text: on ? W("Your party can now sleep here and help build.", "Twoja drużyna może tu teraz spać i pomagać w budowie.") : W("It's yours alone again.", "Znów należy tylko do ciebie."), fx: "click" }; }
  /* the next thing to build at a shared home, as { label, cost } */
  function nextStep(s, key) {
    if (key === "w") { const w = wild(s); if (w && w.phase < PHASES.length) return { label: L(PHASES[w.phase][1]), cost: costOf(s, PHASES[w.phase][3]) }; }
    if (kind(key) === "p") { const h = plotOf(s, key); if (h && !h.small) return { label: L(["Small house", "Mały dom"]), cost: { mat_iron: 4, mat_firewood: 2 } }; if (h && !h.hall) return { label: L(["Main hall", "Główna sala"]), cost: { mat_iron: 8, mat_firewood: 4 } }; }
    return null;
  }
  /* what your party sees about your shared homes (VISITS.record adds it as "hmo") */
  function record(s) {
    const out = {};
    for (const key of homes(s)) {
      const h = (st(s).h[key]); if (!h || !h.shared) continue;
      const w = key === "w" ? wild(s) : null, nx = nextStep(s, key);
      out[key] = { name: homeName(s, key), town: townOf(key), ...(w ? { x: +w.x.toFixed(4), y: +w.y.toFixed(4), ph: w.phase } : {}), tier: TIERS.indexOf(tier(s, key)), roof: key !== "w" || roofed(s) ? 1 : 0,
        next: nx ? { label: nx.label, need: lacking(s, key, Object.fromEntries(Object.entries(nx.cost).filter(([k]) => k !== "stone"))) } : null,
        who: Object.values(h.contrib).sort((a, b) => b.n - a.n).slice(0, 8).map((c) => [c.name, c.n]) };
    }
    return Object.keys(out).length ? out : null;
  }
  /* shared homes of your party you're standing at: [{ d (their homes doc), key, r }] */
  function partyHomesHere(s) {
    const p = ctx.party?.(); if (!p || !Array.isArray(p.members) || !p.members.some((m) => m.id === s.id) || onRoad(s)) return [];
    const ids = new Set(p.members.map((m) => m.id).filter((id) => id !== s.id)), out = [];
    for (const d of ctx.homes?.() || []) {
      if (!d || !ids.has(d.id) || !d.hmo || typeof d.hmo !== "object") continue;
      for (const [key, r] of Object.entries(d.hmo)) {
        if (!r || typeof r !== "object") continue;
        const here = key === "w" ? !(s.location && typeof TOWNS !== "undefined" && TOWNS.isTown(s.location)) && pxd([s.x, s.y], [+r.x, +r.y]) <= REACH : !!r.town && s.location === r.town;
        if (here) out.push({ d, key, r });
      }
    }
    return out;
  }
  const CHIP = { firewood: ["mat_firewood", 5], iron: ["mat_iron", 2], leather: ["mat_leather", 2], gold: ["gold", 100] };
  /* -> { send: a gift record } | { err } */
  function chipIn(s, ownerId, key, what, t = now()) {
    const ph = partyHomesHere(s).find((x) => x.d.id === ownerId && x.key === key); if (!ph) return { err: W("You have to be at their home, in their party.", "Musisz być w ich domu i w ich drużynie.") };
    const c = CHIP[what]; if (!c) return { err: W("Nothing to give.", "Nie ma czego dać.") };
    const boost = 1 + Math.min(0.5, fx(s, "hmoraise"));
    const base = { to: ownerId, toName: ph.d.name, from: s.id, fromName: s.name, town: ph.r.town || ph.r.name || "wild", note: F(W("For {h}", "Na budowę: {h}"), { h: ph.r.name }), t, hmo: { key, raise: boost > 1 ? 1 : 0 } };
    if (c[0] === "gold") { if ((s.gold || 0) < c[1]) return { err: F(W("You only have {g} gold.", "Masz tylko {g} złota."), { g: s.gold || 0 }) }; s.gold -= c[1]; return { send: { ...base, gold: Math.round(c[1] * boost) }, text: F(W("You put {g} gold towards {h}.", "Dokładasz {g} złota do budowy ({h})."), { g: c[1], h: ph.r.name }) }; }
    if (count(s, c[0]) < c[1]) return { err: F(W("You need {n} {i}.", "Potrzebujesz: {i} ×{n}."), { n: c[1], i: nameOf(c[0]) }) };
    takeN(s, c[0], c[1]);
    return { send: { ...base, row: { item: c[0], qty: Math.ceil(c[1] * boost), charge: null } }, text: F(W("You leave {n} {i} at {h}.", "Zostawiasz {i} ×{n} w: {h}."), { n: c[1], i: nameOf(c[0]), h: ph.r.name }) };
  }
  /* VISITS.receive hands party help here: it goes to the home's building fund / pile and is written down */
  function receive(s, g) {
    if (!g || g.to !== s.id || !g.hmo) return null;
    const key = String(g.hmo.key || ""), h = owns(s, key) ? home(s, key) : null;
    const gold = Math.max(0, Math.min(100000, Math.floor(+g.gold || 0))), row = g.row && D.ITEMS[g.row.item] ? { item: g.row.item, qty: Math.max(1, Math.min(999, Math.floor(+g.row.qty) || 1)) } : null;
    if (!h) { if (gold) s.gold += gold; if (row) G.give(s, row.item, row.qty); return F(W("From {n}: thanks for the help.", "Od {n}: dzięki za pomoc."), { n: g.fromName }); }
    if (gold) h.fund += gold;
    if (row) h.pile[row.item] = (h.pile[row.item] || 0) + row.qty;
    credit(h, g.from, g.fromName, gold + (row ? row.qty * ((D.ITEMS[row.item] || {}).value || 1) : 0));
    return F(W("{n} chipped in for {h}: {w}. It waits on the building site.", "{n} dokłada się do budowy ({h}): {w}. Czeka na placu budowy."), { n: g.fromName, h: homeName(s, key), w: [gold ? `${gold} ${W("gold", "złota")}` : "", row ? `${nameOf(row.item)} ×${row.qty}` : ""].filter(Boolean).join(", ") });
  }
  function sleepOver(s, ownerId, key, t = now()) {
    const ph = partyHomesHere(s).find((x) => x.d.id === ownerId && x.key === key); if (!ph) return { err: W("You have to be at their home, in their party.", "Musisz być w ich domu i w ich drużynie.") };
    if (!ph.r.roof) return { err: W("No roof yet. Help them build it!", "Jeszcze bez dachu. Pomóż go postawić!") };
    const T = TIERS[Math.max(0, Math.min(TIERS.length - 1, ph.r.tier | 0))];
    G.setHealth(s, G.maxHealth(s), t); if (typeof WFX !== "undefined") WFX.warmUp(s, 100, t);
    s.rested = t + RESTED * T[3]; s.restBonus = 0.1 + T[2];
    return { text: F(W("You sleep at {o}'s {h} ({t}). Fully healed and Well Rested (+{p}%).", "Śpisz u gracza {o}: {h} ({t}). W pełni {g:zdrowy|zdrowa} i {g:wypoczęty|wypoczęta} (+{p}%)."), { o: ph.d.name, h: ph.r.name, t: L(T[1]), p: Math.round(s.restBonus * 100) }), fx: "click" };
  }

  // ====================================================================== Journal (npctasks.js)
  function tasks(S) {
    const out = [], w = wild(S);
    if (w && w.phase < PHASES.length) {
      const P = PHASES[w.phase], cost = costOf(S, P[3]), l = lacking(S, "w", cost), need = Object.values(cost).reduce((a, n) => a + n, 0), miss = Object.values(l).reduce((a, n) => a + n, 0);
      out.push({ key: `hmo:w:${P[0]}`, title: F(W("Build your cabin: {p}", "Zbuduj chatę: {p}"), { p: L(P[1]) }), giver: W("Your land", "Twoja ziemia"), giverPic: () => "", from: w.name,
        objective: miss ? `${W("Gather or buy", "Zbierz albo kup")}: ${lackText(l)}. ${W("Then build it at your land (the pin on your map).", "Potem zbuduj to na swojej ziemi (pinezka na mapie).")}` : W("You have everything. Build it at your land (the pin on your map).", "Masz wszystko. Zbuduj to na swojej ziemi (pinezka na mapie)."),
        text: L(P[2]), prog: { have: need - miss, need }, reward: W("A home of your own", "Własny dom"), place: w.near && typeof WORLD !== "undefined" && WORLD.places[w.near] ? w.near : null, tab: "active", cat: "Homes",
        act: nearCabin(S) && !miss ? { label: W("Build", "Buduj"), run: (s2) => { const r = buildPhase(s2); return r.err || r.text || ""; } } : null });
    }
    if (PH()) for (const pid of PH().owned(S)) {
      const h = PH().plot(S, pid); if (!h || h.hall) continue;
      const what = h.small ? "hall" : "small", P = PH().PLOTS[pid], nm = PH().STAGES[what][0];
      out.push({ key: `hmo:p:${pid}:${what}`, title: F(W("{p}: raise the {s}", "{p}: postaw — {s}"), { p: P.name, s: what === "small" ? W("small house", "mały dom") : W("main hall", "główna sala") }), giver: W("Your land", "Twoja ziemia"), giverPic: () => "", from: P.town,
        objective: F(W("Gather logs, stone and clay at {p} and make parts at the workbench, then build the {s}.", "Zbierz bale, kamień i glinę w: {p}, zrób części przy warsztacie, a potem zbuduj: {s}."), { p: P.name, s: nm.toLowerCase() }),
        text: PH().STAGES[what][1], prog: null, reward: W("A bigger home", "Większy dom"), place: P.town, tab: "active", cat: "Homes" });
    }
    return out;
  }

  // ====================================================================== pictures (art.js): decor icons and the cabin, drawn by hand in code
  const INK = "#3b2c1e";
  function drawDecor(g, H, k, w, h) {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, w, h);
    const P = (pts, f) => H.poly(g, pts, f, INK, 1.3);
    if (k === "rug") { P([[6, cy + 4], [w - 6, cy + 4], [w - 10, h - 6], [10, h - 6]], "#8e2b25"); g.strokeStyle = "#d6b25e"; g.lineWidth = 1.2; g.strokeRect(14, cy + 8, w - 28, h - cy - 18); }
    else if (k === "fur") { P([[8, cy + 2], [cx, cy - 4], [w - 8, cy + 2], [w - 4, h - 8], [cx, h - 4], [4, h - 8]], "#a9895f"); H.circle(g, cx, cy + 6, 3, "#6f4f33", INK, 1); }
    else if (k === "banner") { g.fillStyle = "#5a4330"; g.fillRect(8, 6, w - 16, 3); P([[12, 9], [w - 12, 9], [w - 12, h - 12], [cx, h - 4], [12, h - 12]], "#30505e"); H.circle(g, cx, cy, 5, "#d6b25e", INK, 1); }
    else if (k === "lamp" || k === "candles") {
      const xs = k === "lamp" ? [cx] : [cx - 8, cx, cx + 8];
      for (const x of xs) { const gl = g.createRadialGradient(x, cy - 6, 1, x, cy - 6, 14); gl.addColorStop(0, "rgba(246,210,122,.9)"); gl.addColorStop(1, "rgba(246,210,122,0)"); g.fillStyle = gl; g.fillRect(x - 14, cy - 20, 28, 28); }
      if (k === "lamp") { P([[cx - 7, cy], [cx + 7, cy], [cx + 5, h - 8], [cx - 5, h - 8]], "#8f8a80"); P([[cx - 2, cy - 8], [cx + 2, cy - 8], [cx, cy - 2]], "#f6d27a"); }
      else for (const [i, x] of xs.entries()) { const t0 = cy - 2 + (i % 2) * 4; P([[x - 3, t0], [x + 3, t0], [x + 3, h - 8], [x - 3, h - 8]], "#f2efe6"); P([[x - 1.5, t0 - 6], [x + 1.5, t0 - 6], [x, t0 - 1]], "#f6d27a"); }
    }
    else if (k === "shelf") { P([[6, cy], [w - 6, cy], [w - 6, cy + 4], [6, cy + 4]], "#7a5232"); for (let i = 0; i < 5; i++) { g.fillStyle = ["#8e2b25", "#30505e", "#3d5d36", "#d6b25e", "#6a3f7a"][i]; g.fillRect(10 + i * 6, cy - 12 + (i % 2) * 2, 5, 12 - (i % 2) * 2); } H.circle(g, w - 14, cy - 5, 4, "#c9b07a", INK, 1); }
    else if (k === "plant") { P([[cx - 8, cy + 2], [cx + 8, cy + 2], [cx + 6, h - 6], [cx - 6, h - 6]], "#b0653a"); for (const a of [-0.9, -0.3, 0.3, 0.9]) { g.strokeStyle = "#3d5d36"; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy + 2); g.quadraticCurveTo(cx + a * 10, cy - 8, cx + a * 14, cy - 12); g.stroke(); } H.circle(g, cx - 6, cy - 8, 2.5, "#9a7ac0", null); H.circle(g, cx + 7, cy - 9, 2.5, "#9a7ac0", null); }
    else if (k === "tapestry") { g.fillStyle = "#5a4330"; g.fillRect(6, 6, w - 12, 3); P([[9, 9], [w - 9, 9], [w - 9, h - 6], [9, h - 6]], "#6f2b3a"); g.strokeStyle = "#d6b25e"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 10, h - 14); g.lineTo(cx, 16); g.lineTo(cx + 10, h - 14); g.stroke(); H.circle(g, cx, cy, 4, "#d6b25e", null); }
    else if (k === "antlers") { g.strokeStyle = "#e9dcc0"; g.lineWidth = 2.2; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + d * 12, cy - 4, cx + d * 16, cy - 14); g.moveTo(cx + d * 9, cy - 3); g.lineTo(cx + d * 8, cy - 11); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, 2); g.lineTo(cx, cy); g.stroke(); for (const x of [cx - 14, cx + 14]) H.circle(g, x, cy - 16, 2.5, "#f6d27a", null); }
    else if (k === "chair") { P([[cx - 10, cy - 12], [cx + 10, cy - 12], [cx + 10, cy + 4], [cx - 10, cy + 4]], "#7a5232"); P([[cx - 12, cy + 2], [cx + 12, cy + 2], [cx + 12, cy + 8], [cx - 12, cy + 8]], "#a9895f"); g.fillStyle = INK; g.fillRect(cx - 11, cy + 8, 2, h - cy - 12); g.fillRect(cx + 9, cy + 8, 2, h - cy - 12); }
    g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(1, 1, w - 2, h - 2);
  }
  const decorIcon = (k, size = 40) => (typeof ART !== "undefined" && ART.html ? ART.html(size, size, (g, H) => drawDecor(g, H, k, size, size), { key: "hmodecor|" + k, cls: "hmo-ico", alt: L(DECOR[k]?.n || "") }) : "");
  function drawCabin(g, H, w, h, phase, opts = {}) {
    const base = h - 18, x = w / 2 - 70, cw = 140;
    if (opts.bg) { H.sky?.(g, w, h, "day"); g.fillStyle = "#7f8f52"; g.fillRect(0, base, w, h - base); }
    for (let i = 0; i < 6; i++) { const tx = i < 3 ? 14 + i * 22 : w - 14 - (i - 3) * 22; H.poly(g, [[tx - 9, base], [tx, base - 40 - (i % 2) * 8], [tx + 9, base]], "#3d5d36", INK, 1); }
    if (phase <= 0) { g.strokeStyle = "#8a6440"; g.lineWidth = 2; for (const px of [x, x + cw]) { g.beginPath(); g.moveTo(px, base); g.lineTo(px, base - 14); g.stroke(); } g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x, base - 10); g.lineTo(x + cw, base - 10); g.stroke(); g.setLineDash([]); return; }
    H.poly(g, [[x - 4, base], [x + cw + 4, base], [x + cw + 4, base - 8], [x - 4, base - 8]], "#9a9086", INK, 1.3);
    if (phase >= 2) { H.poly(g, [[x, base - 8], [x + cw, base - 8], [x + cw, base - 58], [x, base - 58]], "#8a6440", INK, 1.3); g.strokeStyle = "rgba(59,44,30,.45)"; g.lineWidth = 1; for (let y = base - 14; y > base - 58; y -= 6) { g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + cw - 1, y); g.stroke(); }
      g.fillStyle = INK; g.fillRect(x + cw / 2 - 9, base - 36, 18, 28); for (const wx of [x + 18, x + cw - 36]) { g.fillStyle = opts.night ? "#f6d27a" : "#2a3340"; g.fillRect(wx, base - 44, 18, 14); g.strokeStyle = INK; g.strokeRect(wx, base - 44, 18, 14); } }
    if (phase >= 3) { H.poly(g, [[x - 10, base - 56], [x + cw / 2, base - 100], [x + cw + 10, base - 56]], "#5f7a45", INK, 1.4); g.fillStyle = "#6f6a64"; g.fillRect(x + cw - 34, base - 104, 10, 26); g.strokeStyle = "rgba(235,235,235,.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + cw - 29, base - 106); g.quadraticCurveTo(x + cw - 19, base - 120, x + cw - 31, base - 134); g.stroke(); }
    else if (phase === 2) { g.strokeStyle = "#7a5232"; g.lineWidth = 2; for (let i = 0; i <= 6; i++) { const rx = x + (cw * i) / 6; g.beginPath(); g.moveTo(rx, base - 58); g.lineTo(x + cw / 2, base - 96); g.stroke(); } }
  }
  const cabinArt = (phase, w = 360, h = 150) => (typeof ART !== "undefined" && ART.html ? ART.html(w, h, (g, H) => drawCabin(g, H, w, h, phase, { bg: true, night: typeof G !== "undefined" && G.isNight && G.isNight(now()) }), { key: "hmocabin|" + phase, cls: "hmo-cabin", alt: W("Your cabin", "Twoja chata") }) : "");
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("hmo-cabin", { size: "1280×480", file: "hmo-cabin.webp", what: "Painted wide view: a small log cabin with a turf roof in a pine clearing, smoke from the chimney (the cabin phases are drawn in code over it)", where: "homesmod.js (the wilds → your cabin)" });
    ARTTODO.add("hmo-decor", { size: "128×128 each", file: "hmo-decor-<kind>.webp", what: "Painted decor icons: woven rug, fur rug, hold banner, oil lamp, candles, wall shelf, potted herbs, tapestry, antler lamp, fur-lined chair", where: "homesmod.js (Home → Decor picker)" });
  }
  /* the painting behind a home's panel: real art first (ARTFALL), the code-drawn cabin only for the cabin's phases */
  const bannerUrl = (key) => (typeof ARTFALL !== "undefined" && ARTFALL.url(key === "w" ? "hmo-cabin" : "hmo-room")) || (key === "w" ? "dio-place-farm.webp" : "shop-home.webp");

  // ====================================================================== the screen
  let view = "rooms", pick = null;   // pick: "room:slot" while the decor picker is open
  const btn = (id, c, label, ok = true, cls = "") => `<button class="btn sm ${cls}" data-act="hmoact" data-id="${id}" data-c="${esc0(c)}" ${ok ? "" : "disabled"}>${label}</button>`;
  function costLine(s, key, cost, esc) {
    const l = lacking(s, key, cost);
    return `<span class="hmo-cost">${Object.entries(cost).map(([k, n]) => `<i class="${l[k] ? "no" : "ok"}">${esc(k === "gold" ? `${n} ${W("gold", "złota")}` : `${n} ${nameOf(k)}`)}</i>`).join("")}</span>`;
  }
  function header(s, key, esc) {
    const c = comfort(s, key), T = tierOf(c), nx = TIERS[TIERS.indexOf(T) + 1], pct = nx ? Math.round(((c - T[0]) / (nx[0] - T[0])) * 100) : 100, h = home(s, key);
    const pile = Object.entries(h.pile || {}).filter(([, n]) => n > 0);
    if (!isOpen(s, "decor")) return pile.length || h.fund ? `<div class="hmo-head"><p class="sub hmo-site">${esc(W("On the building site", "Na placu budowy"))}: ${[h.fund ? `${h.fund} ${esc(W("gold", "złota"))}` : "", ...pile.map(([k, n]) => `${esc(nameOf(k))} ×${n}`)].filter(Boolean).join(", ")}</p></div>` : "";
    return `<div class="hmo-head"><div class="hmo-comfort"><span>${esc(W("Comfort", "Wygoda"))}: <b>${esc(L(T[1]))}</b> · ${c}</span><div class="bondbar"><i style="width:${pct}%"></i></div>
      <span class="sub">${esc(F(W("Sleeping here: Well Rested +{p}%, {m}× as long", "Sen tutaj: Wypoczęcie +{p}%, {m}× dłużej"), { p: Math.round((restExtra(s, key).add) * 100), m: String(+restExtra(s, key).mult.toFixed(2)).replace(".", PL() ? "," : ".") }))}${nx ? ` · ${esc(F(W("{n} more for {t}", "jeszcze {n} do: {t}"), { n: nx[0] - c, t: L(nx[1]) }))}` : ""}</span></div>
      ${h.fund || pile.length ? `<p class="sub hmo-site">${esc(W("On the building site", "Na placu budowy"))}: ${[h.fund ? `${h.fund} ${esc(W("gold", "złota"))}` : "", ...pile.map(([k, n]) => `${esc(nameOf(k))} ×${n}`)].filter(Boolean).join(", ")}</p>` : ""}</div>`;
  }
  const VIEWS = (key, s) => [["rooms", W("Rooms", "Pokoje")], ["decor", W("Decor", "Wystrój")], ["store", W("Storage", "Schowki")], ["house", W("Household", "Domownicy")]]
    .filter(([k]) => !(kind(key) === "p" && k === "rooms") && (!s || k !== "decor" || isOpen(s, "decor")) && (!s || k !== "store" || built(s, key).some((r) => ["library", "kitchen", "cellar", "armoury", "trophy", "garden"].includes(r))) && (!s || k !== "house" || kind(key) === "p" || isOpen(s, "steward") || hasRoom(s, key, "guest") || hasRoom(s, key, "stable") || hasRoom(s, key, "kitchen") && key === "w"));
  function roomsHTML(s, key, esc) {
    const have = built(s, key), all = roomsFor(key, s), n = slotsOf(s, key);
    let b = `<p class="sub" style="margin-top:0">${esc(F(W("Room spaces: {a}/{n}. A room stays for good, so pick the ones you'll use.", "Miejsca na pokoje: {a}/{n}. Pokój zostaje na stałe, więc wybierz te, których użyjesz."), { a: have.length, n }))}</p>`;
    for (const r of all) {
      const R = ROOMS[r], on = have.includes(r), why = on ? null : canBuild(s, key, r), cost = costOf(s, R.cost);
      b += `<div class="item hmo-room ${on ? "on" : ""}"><div class="t"><b>${on ? "✓ " : ""}${esc(L(R.n))}</b><span>${esc(L(R.d))}</span>${on ? "" : why && built(s, key).length >= n ? `<span class="hswhy">${esc(why)}</span>` : costLine(s, key, cost, esc)}</div>${on ? "" : btn("build", r, W("Build", "Buduj"), !why && !Object.keys(lacking(s, key, cost)).length, "pri")}</div>`;
    }
    return b;
  }
  function decorHTML(s, key, esc) {
    const h = home(s, key); let b = `<p class="sub" style="margin-top:0">${esc(W("Tap a spot, then pick what goes there. The same kind of thing counts twice at most.", "Dotknij miejsca i wybierz, co tam postawić. Ta sama rzecz liczy się najwyżej dwa razy."))}</p>`;
    for (const room of roomList(s, key)) {
      const slots = decorSlots(h, room), nm = room === "main" ? W("Main room", "Główna izba") : L(ROOMS[room].n);
      b += `<h3 class="hsh">${esc(nm)}</h3><div class="hmo-slots">${slots.map((k, i) => `<button class="hmo-slot ${pick === room + ":" + i ? "on" : ""}" data-act="hmoact" data-id="pick" data-c="${room}:${i}" aria-label="${esc(k ? L(DECOR[k].n) : W("Empty spot", "Puste miejsce"))}">${k ? decorIcon(k) + `<small>${esc(L(DECOR[k].n))}</small>` : `<span class="hmo-plus">+</span><small>${esc(W("Empty", "Puste"))}</small>`}</button>`).join("")}</div>`;
      if (pick && pick.startsWith(room + ":")) {
        const i = +pick.split(":")[1];
        b += `<div class="hmo-picker">${Object.entries(DECOR).map(([k, d]) => { const cost = costOf(s, d.cost), ok = !Object.keys(lacking(s, key, cost)).length;
          return `<div class="item hmo-pickrow">${decorIcon(k, 32)}<div class="t"><b>${esc(L(d.n))}</b> <small>+${d.cf}</small>${costLine(s, key, cost, esc)}</div>${btn("place", `${room}:${i}:${k}`, W("Place", "Postaw"), ok, "pri")}</div>`; }).join("")}
          ${slots[i] ? btn("clear", `${room}:${i}`, W("Clear this spot", "Zwolnij miejsce")) : ""}</div>`;
      }
    }
    return b;
  }
  function listHTML(s, key, store, title, esc) {
    const h = home(s, key), S0 = STORES[store], pack = (s.inv || []).filter((r) => D.ITEMS[r.item] && S0[2](D.ITEMS[r.item]) && spare(s, r));
    return `<h3 class="hsh">${esc(title)} · ${h[store].length}/${S0[1]}</h3>${h[store].map((r, i) => `<div class="item">${typeof ICONART !== "undefined" ? ICONART.item(r.item, 30, r) : ""}<div class="t">${esc(nameOf(r.item))}${r.qty > 1 ? ` ×${r.qty}` : ""}</div>${btn("take", `${store}:${i}`, W("Take", "Weź"))}</div>`).join("") || `<p class="sub">${esc(W("Empty.", "Pusto."))}</p>`}
      <details><summary class="sub hmo-sum">${esc(W("Put something here", "Odłóż coś tutaj"))}</summary>${pack.slice(0, 40).map((r) => `<div class="item"><div class="t">${esc(nameOf(r.item))}${r.qty > 1 ? ` ×${r.qty}` : ""}</div>${btn("put", `${store}:${r.id}`, W("Put away", "Odłóż"))}</div>`).join("") || `<p class="sub">${esc(W("Nothing in your pack fits.", "Nic z plecaka tu nie pasuje."))}</p>`}</details>`;
  }
  function storeHTML(s, key, esc) {
    let b = "";
    if (hasRoom(s, key, "library")) b += listHTML(s, key, "shelf", W("Library shelf", "Półka w bibliotece"), esc);
    if (kind(key) !== "p" && hasRoom(s, key, "kitchen")) b += listHTML(s, key, "pantry", W("Pantry", "Spiżarnia"), esc);
    if (key === "w" && hasRoom(s, key, "cellar")) b += listHTML(s, key, "cellar", W("Cellar", "Piwnica"), esc);
    if (hasRoom(s, key, "armoury")) {
      const h = home(s, key), armour = (s.inv || []).filter((r) => D.ITEMS[r.item] && G.ARMOR_SLOTS.includes(D.ITEMS[r.item].slot) && spare(s, r));
      b += `<h3 class="hsh">${esc(W("Mannequins", "Manekiny"))}</h3>` + h.mann.map((m, i) => `<div class="item hmo-mann"><div class="t"><b>${esc(F(W("Mannequin {n}", "Manekin {n}"), { n: i + 1 }))}${matched(m) ? ` · ${esc(W("matching set", "pasujący komplet"))}` : fullSet(m) ? ` · ${esc(W("full outfit", "pełny strój"))}` : ""}</b>
        <span>${G.ARMOR_SLOTS.map((sl) => (m[sl] ? esc(nameOf(m[sl].item)) : `<i class="sub">${esc({ head: W("head", "głowa"), chest: W("body", "tułów"), hands: W("hands", "dłonie"), feet: W("feet", "stopy"), shield: W("shield", "tarcza") }[sl] || sl)}: —</i>`)).join(" · ")}</span></div>${btn("strip", i, W("Take all", "Zdejmij"), Object.values(m).some(Boolean))}</div>
        <details><summary class="sub hmo-sum">${esc(W("Dress it", "Ubierz"))}</summary>${armour.slice(0, 30).map((r) => `<div class="item"><div class="t">${esc(nameOf(r.item))}</div>${btn("dress", `${i}:${r.id}`, W("Put on", "Załóż"))}</div>`).join("") || `<p class="sub">${esc(W("No spare armour in your pack.", "Brak zapasowej zbroi w plecaku."))}</p>`}</details>`).join("");
    }
    if (hasRoom(s, key, "trophy") && key === "w" && typeof HUNTMOD !== "undefined" && HUNTMOD.wallHTML) b += `<div class="hmo-wall">${HUNTMOD.wallHTML(s, esc)}</div>`;
    if (key === "w" && hasRoom(s, key, "garden")) {
      const h = home(s, key), seeds = (s.inv || []).filter((r) => PLANTS().includes(r.item));
      b += `<h3 class="hsh">${esc(W("Garden", "Ogród"))}</h3>` + h.beds.map((bd, i) => `<div class="item"><div class="t">${esc(F(W("Bed {n}", "Grządka {n}"), { n: i + 1 }))}<span>${bd ? `${esc(nameOf(bd.item))}${bedReady(h, bd) ? ` · <b class="hsready">${esc(F(W("{d} day(s) ready", "gotowe: {d} dni"), { d: bedReady(h, bd) }))}</b>` : ""}` : esc(W("Empty", "Pusta"))}</span></div></div>`).join("")
        + btn("harvest", "w", W("Harvest", "Zbierz"), h.beds.some((bd) => bedReady(h, bd) > 0), "pri")
        + `<details><summary class="sub hmo-sum">${esc(W("Plant", "Posadź"))}</summary>${seeds.slice(0, 20).map((r) => `<div class="item"><div class="t">${esc(nameOf(r.item))} <small>×${r.qty}</small></div><div class="hsbtns">${h.beds.map((bd, i) => btn("plant", `${i}:${r.id}`, String(i + 1))).join("")}</div></div>`).join("") || `<p class="sub">${esc(W("Nothing to plant in your pack.", "Nie masz w plecaku nic do posadzenia."))}</p>`}</details>`;
    }
    return b || `<p class="sub">${esc(W("Build a library, kitchen, armoury, trophy room, garden or cellar to keep things here.", "Zbuduj bibliotekę, kuchnię, zbrojownię, salę trofeów, ogród lub piwnicę, żeby coś tu trzymać."))}</p>`;
  }
  /* [qa5] the Party bit (share, who built it, help waiting to be taken in): in the household tab, and on the building site
     before the roof is on (party help is for the next building step, and it used to wait where the owner couldn't see it) */
  function partyHTML(s, key, esc = esc0) {
    const h = home(s, key); if (!h) return "";
    const stOpen = isOpen(s, "steward"); let b = "";
    if (!key.startsWith("t:") && (stOpen || h.shared)) {
      const who = Object.values(h.contrib).sort((a, c) => c.n - a.n);
      b += `<h3 class="hsh">${esc(W("Party", "Drużyna"))}</h3><div class="item"><div class="t"><b>${esc(h.shared ? W("Shared with your party", "Wspólny dla drużyny") : W("Yours alone", "Tylko twój"))}</b><span>${esc(W("Shared: party members here can sleep in it and chip in for the next step.", "Wspólny: członkowie drużyny na miejscu mogą tu spać i dokładać się do następnego etapu."))}</span></div>${btn("share", h.shared ? 0 : 1, h.shared ? W("Stop sharing", "Przestań dzielić") : W("Share", "Udostępnij"), true, h.shared ? "" : "pri")}</div>`
        + (who.length ? `<p class="sub">${esc(W("Built together", "Zbudowane wspólnie"))}: ${who.map((c) => `${esc(c.name)} ${c.n}`).join(" · ")}</p>` : "");
      const gifts = (ctx.gifts?.() || []).filter((g) => g && g.hmo && g.hmo.key === key && g.to === s.id);
      if (gifts.length) b += `<h3 class="hsh">${esc(W("Help from your party", "Pomoc od drużyny"))} (${gifts.length})</h3>` + gifts.map((g) => `<div class="item on"><div class="t">${esc(g.fromName)}<span>${[g.gold ? `${g.gold} ${esc(W("gold", "złota"))}` : "", g.row && D.ITEMS[g.row.item] ? `${esc(nameOf(g.row.item))} ×${g.row.qty}` : ""].filter(Boolean).join(" · ")}</span></div><button class="btn sm pri" data-act="giftopen" data-id="${esc(g.id)}">${esc(W("Take in", "Przyjmij"))}</button></div>`).join("");
    }
    return b;
  }
  function houseHTML(s, key, esc) {
    const h = home(s, key); let b = "";
    const stOpen = isOpen(s, "steward");
    if (kind(key) !== "p") {
      const nm = stewardName(key);
      if (!h.stw && !stOpen) { /* opens after your second room */ }
      else if (!h.stw) b += `<div class="item"><div class="t"><b>${esc(W("Steward", "Rządca"))}: ${esc(nm)}</b><span>${esc(W("Tends the garden, lets the guest room and stable while you're away, keeps the house tidy.", "Dba o ogród, wynajmuje pokój gościnny i stajnię pod twoją nieobecność, utrzymuje porządek."))}</span></div>${btn("hire", key, `${W("Hire", "Zatrudnij")} · ${stewardFee(s)}`, (s.gold || 0) >= stewardFee(s) && (key !== "w" || roofed(s)), "pri")}</div>`;
      else { const r = stewardReady(s, key); b += `<div class="item"><div class="t"><b>${esc(W("Steward", "Rządca"))}: ${esc(nm)}</b><span>${r.days ? esc(F(W("{d} day(s) waiting: {g} gold{l}", "Czeka {d} dni: {g} złota{l}"), { d: r.days, g: r.gold, l: r.lines.length ? ` (${r.lines.join(", ")})` : "" })) : esc(W("Nothing new yet.", "Na razie nic nowego."))} · ${esc(F(W("wage {w}/day", "pensja {w}/dzień"), { w: wage(s) }))}</span></div>${btn("collect", key, W("Collect", "Odbierz"), true, "pri")}</div>`; }
      if (hasRoom(s, key, "guest")) b += h.guest ? `<div class="item"><div class="t"><b>${esc(W("Guest room", "Pokój gościnny"))}</b><span>${esc(FOL(h.guest.id)?.[0] || "")} · ${esc(W("lives here", "mieszka tutaj"))}</span></div>${btn("callout", key, W("Take along", "Zabierz"), !s.follower, "pri")}</div>`
        : `<div class="item"><div class="t"><b>${esc(W("Guest room", "Pokój gościnny"))}</b><span>${esc(s.follower ? F(W("{n} could live here.", "{n} może tu zamieszkać."), { n: FOL(s.follower.id)?.[0] || "" }) : W("Empty. Bring a follower to settle them here.", "Pusty. Przyprowadź towarzysza, żeby tu zamieszkał."))}</span></div>${btn("movein", key, W("Move in", "Zamieszkaj"), !!s.follower, "pri")}</div>`;
      if (key === "w" && hasRoom(s, key, "kitchen")) b += `<div class="item"><div class="t"><b>${esc(W("Hearth", "Palenisko"))}</b><span>${esc(W("Light it and cook here, no firewood needed.", "Rozpal i gotuj tutaj, bez drewna na opał."))}</span></div>${btn("hearth", "w", W("Light", "Rozpal"))}</div>`;
    }
    if (hasRoom(s, key, "stable") && s.horse) b += `<div class="item"><div class="t"><b>${esc(W("Stable", "Stajnia"))}</b><span>${esc(s.horse.name)}</span></div>${btn("groom", key, W("Groom (free)", "Oporządź (za darmo)"))}</div>`;
    b += partyHTML(s, key, esc);
    return b;
  }
  /* the panel for one of your homes (key); empty when it isn't yours */
  function panel(s, key, esc = esc0) {
    if (!owns(s, key) || (key === "w" && !roofed(s))) return "";
    sync(s);
    const V = VIEWS(key, s); if (!V.length) return "";
    if (!V.some(([k]) => k === view)) view = V[0][0];
    const tabs = `<div class="chips hmo-tabs">${V.map(([k, l]) => `<button class="chip ${view === k ? "on" : ""}" data-act="hmoact" data-id="view" data-c="${k}">${esc(l)}</button>`).join("")}</div>`;
    const body = view === "rooms" ? roomsHTML(s, key, esc) : view === "decor" ? decorHTML(s, key, esc) : view === "store" ? storeHTML(s, key, esc) : houseHTML(s, key, esc);
    return `<div class="hmo">${header(s, key, esc)}${tabs}<div class="hmo-body">${body}</div></div>`;
  }
  /* ui.js town home section: under the house picture */
  function townHomeHTML(s, town, esc = esc0) { return panel(s, "t:" + town, esc); }
  /* the shared homes of your party you're at (town sections and the wilds) */
  function guestHTML(s, esc = esc0) {
    return partyHomesHere(s).map(({ d, key, r }) => `<div class="card hmo-guest"><h3>${esc(F(W("{o}'s {h}", "{h} — dom gracza {o}"), { o: d.name, h: r.name }))}</h3>
      <p class="sub">${esc(r.roof ? `${W("Comfort", "Wygoda")}: ${L(TIERS[Math.max(0, Math.min(3, r.tier | 0))][1])}` : W("Still being built.", "Wciąż w budowie."))}${r.next ? ` · ${esc(W("Next", "Następny etap"))}: ${esc(r.next.label)}${Object.keys(r.next.need || {}).length ? ` (${esc(W("needs", "brakuje"))} ${esc(lackText(r.next.need))})` : ""}` : ""}</p>
      ${r.who?.length ? `<p class="sub">${esc(W("Built together", "Zbudowane wspólnie"))}: ${r.who.map(([n, v]) => `${esc(n)} ${+v || 0}`).join(" · ")}</p>` : ""}
      <div class="hsbtns">${btn("sleepover", `${d.id}|${key}`, W("Sleep here", "Prześpij się"), !!r.roof, "pri")}${Object.keys(CHIP).map((k) => btn("chip", `${d.id}|${key}|${k}`, k === "gold" ? `+100 ${W("gold", "złota")}` : `+${CHIP[k][1]} ${nameOf(CHIP[k][0])}`, k === "gold" ? (s.gold || 0) >= 100 : count(s, CHIP[k][0]) >= CHIP[k][1])).join("")}</div></div>`).join("");
  }
  /* the wilds (ui.js wildsFood): your land, or a button to claim this spot */
  function wildHTML(s, esc = esc0) {
    if (s) sync(s);
    if (!s || onRoad(s) || (s.location && typeof TOWNS !== "undefined" && TOWNS.isTown(s.location))) return "";
    const w = wild(s), guests = guestHTML(s, esc);
    if (!w) {
      if (!isOpen(s, "cabin")) return guests;
      const e = canClaim(s);
      if (s.location) return guests;   // standing at a place on the map: the claim is for open land
      return guests + `<div class="panel hmo-claim"><h2>${esc(W("Wild land", "Dzika ziemia"))}</h2><p class="sub">${esc(W("Stake a claim here and build a cabin of your own: Foundation, Walls, Roof, then rooms. You gather stone and wood on the spot.", "Zajmij tę ziemię i zbuduj własną chatę: fundament, ściany, dach, a potem pokoje. Kamień i drewno zbierasz na miejscu."))}</p>
        ${btn("claim", "w", `${W("Claim this land", "Zajmij tę ziemię")} · ${cheap(s, CLAIM)} ${W("gold", "złota")}`, !e, "pri")}${e ? `<p class="sub">${esc(e)}</p>` : ""}</div>`;
    }
    if (!nearCabin(s)) return guests;
    let b = "";
    const t = now();
    if (!roofed(s)) {
      const P = PHASES[w.phase], cost = costOf(s, P[3]), l = lacking(s, "w", cost);
      b += `<div class="hmo-phases">${PHASES.map((p, i) => `<span class="${i < w.phase ? "done" : i === w.phase ? "now" : ""}">${i < w.phase ? "✓ " : ""}${esc(L(p[1]))}</span>`).join("<b>→</b>")}<span>${esc(W("Rooms", "Pokoje"))}</span></div>
        <div class="item"><div class="t"><b>${esc(L(P[1]))}</b><span>${esc(L(P[2]))}</span>${costLine(s, "w", cost, esc)}</div>${btn("phase", "w", W("Build", "Buduj"), !Object.keys(l).length, "pri")}</div>`;
    } else b += `<div class="item"><div class="t"><b>${esc(W("Your bed", "Twoje łóżko"))}</b><span>${esc(W("Full health. Well Rested grows with your rooms and comfort.", "Pełnia zdrowia. Wypoczęcie rośnie z pokojami i wygodą."))}</span></div>${btn("sleep", "w", W("Sleep", "Śpij"), true, "pri")}</div>`;
    if (!roofed(s)) b += partyHTML(s, "w", esc);
    b += `<h3 class="hsh">${esc(W("Gather here", "Zbieraj tutaj"))}</h3>` + Object.entries(GATHER).map(([k, g]) => { const left = cdLeft(w, k, t); return `<div class="item"><div class="t"><b>${esc(L(g[2]))}</b><span>+${g[1][0]}–${g[1][1]} ${esc(nameOf(g[0]))}${g[0] === "stone" ? ` · ${esc(W("on the pile", "na stosie"))}: ${w.stock.stone || 0}` : ` · ${esc(W("you have", "masz"))} ${count(s, g[0])}`}${left ? ` · ${esc(F(W("again in {m} min", "znowu za {m} min"), { m: Math.ceil(left / 60) }))}` : ""}</span></div>${btn("gather", k, W("Work", "Pracuj"), !left)}</div>`; }).join("");
    b += `<p class="sub">${esc(W("Iron Ingots and Leather: blacksmiths and general stores sell them. Firewood too, if you'd rather not chop.", "Sztabki żelaza i skóry kupisz u kowali i w sklepach. Drewno na opał też, jeśli nie chcesz rąbać."))}</p>`;
    return guests + `<div class="panel hmo-wild"><h2>${esc(w.name)}</h2><div class="hmo-banner"><img src="${esc(bannerUrl("w"))}" alt="">${cabinArt(w.phase)}</div>${b}${panel(s, "w", esc)}
      <details><summary class="sub hmo-sum">${esc(W("Name it", "Nazwij"))}</summary><div class="chatrow"><input id="hmoname" maxlength="28" value="${esc(w.name)}" aria-label="${esc(W("Name", "Nazwa"))}" autocomplete="off"><button class="btn" data-act="hmoact" data-id="rename">${esc(W("Carve", "Wytnij"))}</button></div></details></div>`;
  }
  /* homestead.js: the "Comfort" tab (through HSROOMS.VIEWS / viewHTML) */
  function plotHTML(s, pid, esc = esc0) { return panel(s, "p:" + pid, esc); }

  /* ui.js data-act="hmoact": -> { text } | { title, text } | { err } | { send, text } | {} */
  function act(s, id, c, t = now(), extra = {}) { const r = act0(s, id, c, t, extra); if (r && !r.err) sync(s); return r; }
  function act0(s, id, c, t, extra) {
    const key = hereKey(s);
    const [a, b2, c2] = String(c ?? "").split(":");
    switch (id) {
      case "view": view = String(c); pick = null; return {};
      case "pick": pick = pick === c ? null : String(c); return {};
      case "claim": return claim(s, t);
      case "gather": return gather(s, c, t);
      case "phase": return buildPhase(s, t);
      case "rename": return rename(s, extra.name);
      case "sleep": return sleepCabin(s, t);
      case "harvest": return harvest(s, t);
      case "hearth": return hearth(s, t);
      case "chip": { const [o, k, w] = String(c).split("|"); return chipIn(s, o, k, w, t); }
      case "sleepover": { const [o, k] = String(c).split("|"); return sleepOver(s, o, k, t); }
    }
    if (!key) return { err: W("Do it at home.", "Zrób to na miejscu.") };
    switch (id) {
      case "build": return build(s, key, c, t);
      case "place": { const r = place(s, key, a, +b2, c2); if (!r.err) pick = null; return r; }
      case "clear": { const r = clearDecor(s, key, a, +b2); if (!r.err) pick = null; return r; }
      case "put": return put(s, key, a, +b2);
      case "take": return takeOut(s, key, a, +b2);
      case "dress": return dress(s, key, +a, +b2);
      case "strip": return strip(s, key, +c);
      case "plant": return plant(s, +a, +b2, t);
      case "groom": return groom(s, key, t);
      case "movein": return moveIn(s, key, t);
      case "callout": return callOut(s, key, t);
      case "hire": return hire(s, key, t);
      case "collect": return collect(s, key, t);
      case "share": return setShared(s, key, c === "1");
    }
    return { err: W("Nothing happens.", "Nic się nie dzieje.") };
  }

  // ====================================================================== wiring into the homestead screens (hsrooms.js), the Journal and the perks
  function install() {
    if (typeof HSROOMS !== "undefined" && HSROOMS.ROOMS && !HSROOMS.ROOMS.bedroom) {
      HSROOMS.ROOMS.bedroom = ["Bedroom", "A real bed under thick furs, away from the hall. Sleeping here heals every injury, and Well Rested is 5% stronger and lasts half again as long.", { log: 10, stone: 4, nails: 20, hinge: 2, fittings: 2 }, "small"];
      HSROOMS.ROOMS.stable = ["Stable", "A stall and a hay loft. Your horse is back on its feet and at full health when you sleep here, and grooming it here is free once a day.", { log: 16, stone: 6, nails: 30, fittings: 4 }, "small"];
      if (Array.isArray(HSROOMS.VIEWS) && !HSROOMS.VIEWS.some(([k]) => k === "hmo")) HSROOMS.VIEWS.splice(HSROOMS.VIEWS.length, 0, ["hmo", "Comfort"]);
      const vh = HSROOMS.viewHTML; HSROOMS.viewHTML = (s, pid, v, esc) => (v === "hmo" ? plotHTML(s, pid, esc) : vh(s, pid, v, esc));
      const th = HSROOMS.thumb; HSROOMS.thumb = (what) => (what === "bedroom" || what === "stable" ? (typeof ART !== "undefined" ? ART.html(64, 46, (g, H) => drawDecor(g, H, what === "bedroom" ? "fur" : "antlers", 64, 46), { key: "hsthumb|" + what, cls: "hsthumb", alt: what }) : "") : th(what));
    }
    if (typeof NPCTASKS !== "undefined" && NPCTASKS.register) NPCTASKS.register("homesmod", tasks);
  }
  install();

  return { ROOMS, DECOR, PHASES, TIERS, GATHER, TOWN_SLOTS, WILD_SLOTS, CLAIM, STEWARD_FEE, WAGE, RENT, DAY, HOUR, REACH, PAIRS, PLOT_MAP, SLOTS_PER_ROOM, CHIP,
    STEPS, GROUP, isOpen, sync, paced, roomCount, plotRoomOpen,
    st, home, owns, hereKey, homes, homeName, hasRoom, built, slotsOf, canBuild, build, lacking, costOf, canClaim, claim, gather, buildPhase, rename, roofed, nearCabin,
    place, clearDecor, comfort, tier, tierOf, restExtra, afterSleep, sleepCabin, put, takeOut, dress, strip, plant, harvest, bedReady, groom, moveIn, callOut, livesAt, hearth,
    station, pfx, hire, stewardReady, collect, stewardName, setShared, record, partyHomesHere, chipIn, receive, sleepOver, tasks, mount, panel, townHomeHTML, guestHTML, wildHTML, plotHTML, act,
    decorIcon, cabinArt, drawDecor, drawCabin, get view() { return view; } };
})();
if (typeof module !== "undefined") module.exports = HOMESMOD;
