/* menuhub.js: one Menu for everything. [OURS]
   Players said the menus were hard to find their way around: too much on one screen, too many tabs inside tabs, things
   hidden in odd places. The Menu button (top right, Esc on a PC is unchanged) now opens one full-screen hub:
   - a big search box on top (search.js: your items, spells, perks, places, quests, settings AND every screen: "forge",
     "sell", "kowal", "perki"),
   - "Here in <town>": every place in the town you're standing in, one tap each (inn, blacksmith, forge, trainers...),
   - big tiles grouped by what you want to do: You · Gear · Magic & skills · World & quests · Friends & party · Game,
     each with an icon and a short line saying what's inside, and badges (perk points, new quests...),
   - "Where is…?": the questions new players ask most ("Where do I sell things?") with a Show me button.
   Every tile is ONE tap from the hub, so anything in the game is at most two taps from any screen.
   The hub only routes to the game's own screens (__ui.go / jump / openMenu / settings); it changes no rules.
   FEATURES is the list of screens (also fed to search.js as "Go to" results). MENUHUB.list(S, ctx) is pure (tested). */
const MENUHUB = (() => {
  const live = typeof document !== "undefined" && typeof document.createElement === "function" && typeof document.addEventListener === "function";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (en, v) => { try { return typeof I18N !== "undefined" ? I18N.t(en, v) : en; } catch { return en; } };
  const ui = () => (typeof window !== "undefined" && window.__ui) || {};
  const safe = (f, d) => { try { return f(); } catch { return d; } };

  // ------------------------------------------------------------ icons (line art, like the tab bar)
  const I = {
    hero: '<circle cx="12" cy="7" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    follower: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20c.6-3.8 3-5.6 5.5-5.6s4.9 1.8 5.5 5.6M14 14.6c2.6-.3 5.4 1.2 6 4.9"/>',
    items: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    sword: '<path d="M14.5 3.5H20v5.5L9 20l-5.5-5.5z"/><path d="M6 13l5 5M3 21l2.5-2.5"/>',
    magic: '<path d="M12 2l2.4 6.2L21 9l-5 4.4L17.5 21 12 17.3 6.5 21 8 13.4 3 9l6.6-.8z"/>',
    skills: '<circle cx="5" cy="17" r="1.6"/><circle cx="11" cy="7" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="19" cy="4" r="1.2"/><path d="M6.2 15.8l3.8-7.4M12.4 7.8l4.4 3.4M18.4 10.6l.5-5"/>',
    perks: '<path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    places: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>',
    quest: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    task: '<path d="M8 4h8l1 3H7z"/><path d="M5 7h14v14H5z"/><path d="M9 13l2 2 4-4"/>',
    news: '<path d="M4 5h13v14H5a1 1 0 0 1-1-1z"/><path d="M17 8h3v10a1 1 0 0 1-2 0M7 9h7M7 12h7M7 15h5"/>',
    book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
    diary: '<path d="M6 3h11a1 1 0 0 1 1 1v17H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 18a2 2 0 0 1 2-2h11"/>',
    town: '<path d="M3 21V10l9-6 9 6v11"/><path d="M9 21v-6h6v6"/>',
    party: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.6 3-5.4 6-5.4s5.4 1.8 6 5.4"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 13.8c2.6.1 4.4 1.7 4.9 4.6"/>',
    friend: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.6-4 3.3-6 7-6 2 0 3.6.6 4.8 1.7M18 13v6M15 16h6"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/>',
    chat: '<path d="M3 5h12v8H7l-4 3z"/><path d="M15 9h6v8l-3-2h-6v-2"/>',
    trade: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    banner: '<path d="M6 21V3M6 4h12l-3 4 3 4H6"/>',
    crown: '<path d="M3 18l2-10 5 5 2-7 2 7 5-5 2 10z"/><path d="M3 21h18"/>',
    company: '<path d="M3 20V9l9-5 9 5v11"/><path d="M7 20v-7h10v7M3 9h18"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    guide: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
    notes: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h6"/>',
    bug: '<ellipse cx="12" cy="14" rx="5" ry="6"/><path d="M12 8V20M7 12H3M21 12h-4M7 17l-3 2M17 17l3 2M8.5 8.5L6 5M15.5 8.5L18 5"/>',
    hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    door: '<path d="M5 21V4h10l4 2v15"/><path d="M5 21h14M12 12h.01"/>',
    shop: '<path d="M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18"/><path d="M9 20v-6h6v6"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2l5.6 5.6"/>',
    where: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    fire: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1.2 2.6 2.5 3-1-3 0-6 0-8z"/>',   // [menus] menufind.js
    key: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 2-2 2.5-4 2.5S8 19 8 17z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
  };
  /* placeholder art (standing rule): the tiles use code-drawn line icons until painted ones exist */
  if (typeof ARTTODO !== "undefined") ARTTODO.add("menu-hub-icons", { size: "64×64 each (transparent, gold ink)", file: "mh-<id>.webp (hero, items, magic, skills, perks, map, places, quest, task, news, book, trophy, diary, town, party, friend, msg, chat, trade, banner, crown, company, gear, guide, notes, bug, hint, door, shop, sword, follower, stats)", what: "Hand-drawn SkyUI-style tile icons for the Menu hub, one per tile", where: "menuhub.js (Menu button top right → tiles; also search results)" });
  const svg = (k, cls = "mh-ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || I.door}</svg>`;

  // ------------------------------------------------------------ what's in the hub (pure data)
  /* [id, group, label, line, icon, keywords (en), keywords (pl), how to get there] */
  const GROUPS = [
    ["you", "You", "Your hero and your companion"],
    ["gear", "Gear", "What you carry and wear"],
    ["magic", "Magic & skills", "Spells, skills and perks"],
    ["world", "World & quests", "Where to go and what to do"],
    ["social", "Friends & party", "Play together"],
    ["game", "Game", "Settings, help and news"],
  ];
  const F = [
    ["hero", "you", "Character", "Your hero: level, health, what you wear", "hero", "character sheet hero level health magicka stamina portrait wear look", "postac bohater poziom zdrowie wyglad", { go: "hero" }],
    ["stats", "you", "Stats", "Lifetime numbers, crimes and bounties", "stats", "stats statistics numbers bounty crime kills", "statystyki liczby nagroda przestepstwa", { go: "stats" }],
    ["follower", "you", "Follower", "Your companion, their gear and orders", "follower", "follower companion housecarl lydia dog pet orders", "towarzysz kompan pies", { go: "follower", gate: "follower" }],
    ["items", "gear", "Items", "Weapons, armour, potions and everything in your pack", "items", "items inventory pack bag equip wear drop use potion weapon armour armor apparel", "przedmioty ekwipunek plecak torba bron zbroja mikstury", { menu: "items" }],
    ["pack", "gear", "Item list", "Your pack as a plain list: sort, keep, sell junk", "sword", "list pack junk keep drop sort weight", "lista plecak rupiecie smieci graty", { go: "pack" }],
    ["magic", "magic", "Magic", "Spells, powers and shouts", "magic", "magic spells powers shouts cast school destruction restoration", "magia czary zaklecia moce krzyki", { menu: "magic" }],
    ["stars", "magic", "Skills", "Your skills and how to raise them", "skills", "skills skill level train raise one-handed archery sneak", "umiejetnosci umiejetnosc trening", { go: "stars" }],
    ["perks", "magic", "Perks", "Spend perk points for real bonuses", "perks", "perks perk points tree constellation level up", "perki atuty punkty drzewko", { go: "perks", gate: "perks" }],
    ["area", "world", "Area", "The town or place you're at: shops, inn, forge…", "town", "area town here shops shop sell buy trader merchant store inn forge blacksmith", "okolica miasto tutaj sklepy sprzedaj kup karczma kuznia kowal", { go: "town" }],
    ["map", "world", "Map & travel", "The map: tap a place, then Go", "map", "map travel go walk ride carriage route compass", "mapa podroz idz jedz trasa", { go: "map" }],
    ["places", "world", "Places", "Every place you know, with a Travel button", "places", "places locations dungeons towns cleared where", "miejsca lokacje lochy miasta", { go: "places" }],
    ["quests", "world", "Quests", "Your quests: track one to follow it", "quest", "quests quest journal track main story guild objective", "zadania misje dziennik sledz", { jump: { tab: "log", jtab: "active" } }],
    ["tasks", "world", "Jobs & errands", "Jobs, bounties, treasure maps and tasks from people", "task", "jobs errands tasks bounty contracts treasure map misc", "prace zlecenia nagrody mapa skarbu", { jump: { tab: "log", jtab: "misc" } }],
    ["news", "world", "World news", "Rumours, events and festivals", "news", "news rumours rumors events festival world", "wiesci plotki wydarzenia swieto", { go: "world", gate: "world" }],
    ["library", "world", "Discoveries", "Books, finds and the library", "book", "discoveries library books finds lore", "odkrycia biblioteka ksiegi", { go: "library" }],
    ["ach", "world", "Achievements", "Goals and what you've earned", "trophy", "achievements goals trophies", "osiagniecia cele trofea", { go: "ach" }],
    ["diary", "world", "Diary", "Everything that happened to you", "diary", "diary log history", "pamietnik historia", { go: "diary" }],
    ["party", "social", "Party", "Travel and fight together (up to 8)", "party", "party group team invite coop dungeon together", "druzyna grupa zaproszenie wspolnie", { jump: { tab: "social", soc: "party" } }],
    ["friends", "social", "Friends", "Who's online and where they are", "friend", "friends add friend online players", "znajomi przyjaciele gracze", { jump: { tab: "social", soc: "friends" } }],
    ["msgs", "social", "Messages", "Private messages", "msg", "messages dm mail inbox", "wiadomosci poczta", { jump: { tab: "social", soc: "msgs" } }],
    ["chat", "social", "Chat", "World and party chat", "chat", "chat talk world channel", "czat rozmowa", { jump: { tab: "social", soc: "chat" } }],
    ["trades", "social", "Trades", "Trade with players, couriers", "trade", "trade trades courier swap offer", "handel wymiana kurier", { jump: { tab: "social", soc: "trades" } }],
    ["faction", "social", "Clan & faction", "Your clan, ranks and jobs", "banner", "clan faction guild rank", "klan frakcja gildia ranga", { jump: { tab: "social", soc: "faction" }, need: "SIDEUI" }],
    ["company", "social", "Company", "Your company and its longhouse", "company", "company longhouse", "kompania dlugi dom", { jump: { tab: "social", soc: "company" }, need: "LONGHOUSE" }],
    ["realm", "social", "Realm", "Holds, the ladder and who rules where", "crown", "realm holds ladder leaderboard rules jarl war", "krolestwo twierdze ranking", { jump: { tab: "social", soc: "realm" } }],
    ["settings", "game", "Settings", "Sound, text size, language, graphics, controls", "gear", "settings options sound music volume language text size graphics performance battery controls", "ustawienia opcje dzwiek muzyka jezyk tekst grafika", { call: "settings" }],
    ["guide", "game", "Guide", "How to play, step by step", "guide", "guide help how to play tutorial faq", "poradnik pomoc jak grac samouczek", { call: "guide" }],
    ["notes", "game", "Patch notes", "What's new in each update", "notes", "patch notes updates new changes", "nowosci aktualizacje zmiany", { call: "notes" }],
    ["bug", "game", "Report a problem", "Tell us what went wrong", "bug", "bug report problem error broken", "blad zglos problem", { call: "bug" }],
    ["diag", "game", "Diagnostics", "Build, phone and errors, for a screenshot", "bug", "diagnostics debug info device phone errors black map", "diagnostyka bledy telefon informacje", { call: "diag" }],   // [blackmap2] diag.js
    ["hints", "game", "Show menu hints again", "The short pointers on each menu", "hint", "hints tips pointers help again", "wskazowki podpowiedzi", { call: "hints" }],
    ["account", "game", "Account & save", "Your name, backups, updates and the main menu", "door", "account save backup restore export import name rename update main menu", "konto zapisz kopia zapasowa przywroc imie aktualizacja menu glowne", { call: "account" }],   // [towntab] Settings → Account
    ["title", "game", "Save & main menu", "Saves, then goes to the title screen", "door", "save quit main menu title exit", "zapisz wyjdz menu glowne", { call: "title" }],
  ];
  const FEATURES = F.map(([id, group, label, line, icon, kw, kwpl, how]) => ({ id, group, label, line, icon, kw, kwpl, ...how }));
  const BY = Object.fromEntries(FEATURES.map((f) => [f.id, f]));
  /* the town's places as tiles: [section id, icon, keywords] (labels and lines come from ui.js) */
  const SHOP_IC = { general: "shop", blacksmith: "sword", wizard: "magic", stables: "places", fence: "shop", inn: "door", train: "skills", alchemy: "magic", forge: "sword", jobs: "task", streets: "town", hire: "follower", hall: "company", halls: "company", notice: "task", homes: "town", market: "shop", mine: "sword", craft: "magic", caravans: "trade", cook: "items", arena: "trophy", fish: "places", hunt: "places", carriage: "map", enchanter: "magic", home: "town", temple: "perks", museum: "trophy" };
  const SHOP_KW = { general: "sell buy shop store merchant trader goods food sklep sprzedaj kup kupiec", blacksmith: "blacksmith smith weapons armour buy sell kowal bron", wizard: "wizard spell tomes soul gems czarodziej", stables: "horse cart stables kon woz stajnia", fence: "fence stolen paser", inn: "inn rest sleep room drink karczma odpoczynek sen pokoj", train: "trainer train lessons trener nauka", alchemy: "alchemy potions brew alchemia mikstury", forge: "forge craft smith improve smelt tan kuznia wykuj", jobs: "jobs work prace", notice: "bounty notice board jarl tablica", market: "market stalls players rynek", enchanter: "enchant enchanting zaklinanie", cook: "cook cooking food gotowanie", carriage: "carriage ride travel powoz", hire: "hire follower najmij", home: "house home chest bed dom skrzynia", temple: "temple priest reset perks swiatynia", arena: "arena duel", fish: "fishing ryby", mine: "mine ore kopalnia", craft: "spell crafting", caravans: "caravan karawana", museum: "museum hall finds display donate artifacts uniques collection muzeum sala znalezisk kolekcja" };
  /* the town places most people want, first ("Here in…" shows these, the rest fold under "All N places") */
  const TOP = ["inn", "general", "blacksmith", "forge", "train", "alchemy", "wizard", "home", "stables", "carriage", "temple", "enchanter", "cook", "jobs", "notice", "market"];
  const HERE_SHOWN = 8;
  /* the questions new players ask, and where the answer is ([question, answer, feature or "shop:<id>", fallback feature]) */
  const WHERE = [
    ["Where do I sell things?", "In a town: Area → General goods (or any shop). Shops buy almost anything.", "shop:general", "places"],
    ["How do I wear or swap gear?", "Items → Worn: tap a slot and pick what to wear.", "items"],
    ["Where do I spend perk points?", "Perks: pick a skill tree and tap a glowing perk.", "perks"],
    ["How do I travel?", "Map: tap a place, then Go. Trips keep going while the app is closed.", "map"],
    ["Where are my quests?", "Quests: tap ☆ Track to follow one on the map and compass.", "quests"],
    ["Where do I make or improve gear?", "In a town with a forge: Area → Forge.", "shop:forge", "places"],
    ["How do I heal and rest?", "Sleep at an inn (Area → Inn), drink a potion, or just wait.", "shop:inn", "items"],
    ["How do I play with friends?", "Party: invite people nearby, then travel and fight together.", "party"],
    ["Where do I change sound, text size or language?", "Settings.", "settings"],
    ["Does the game save?", "Yes, by itself, all the time. Save & main menu also saves.", null],
  ];

  /* [menus] features that unlock as you play (featlock.js, campaign): hub id / town section → FEATLOCK id.
     Anything not listed is always open. Without featlock.js everything is open. */
  const LOCK = { magic: "magic", stars: "skills", stats: "skills", perks: "skills",
    party: "social", friends: "social", msgs: "social", chat: "social", trades: "social" };
  /* town sections (shop:*) only exist once the Area is open, so they follow "town" */
  const lockKey = (id) => LOCK[id] || (String(id).startsWith("shop:") ? "town" : null);
  const lockOpen = (id, S) => { const k = lockKey(id); if (!k || typeof FEATLOCK === "undefined") return true;
    const st = S || (typeof window !== "undefined" && window.S) || (typeof STATE !== "undefined" ? STATE : null);
    return safe(() => FEATLOCK.isOpen(st, k) !== false, true); };
  const NEED = { SIDEUI: () => typeof SIDEUI !== "undefined", LONGHOUSE: () => typeof LONGHOUSE !== "undefined" };
  /* is a feature there for this hero (unlocks by level, modules loaded)? */
  function available(S, id) {
    if (!lockOpen(id, S)) return false;   // [menus] not unlocked yet (featlock.js): the tile is simply not there
    const f = BY[id]; if (!f) return false;
    if (f.need && !safe(() => NEED[f.need](), false)) return false;
    if (typeof f.ok === "function" && !safe(() => f.ok(S), false)) return false;   // [menus] menufind.js: is this system open for this hero?
    if (f.gate && S && typeof MENUS !== "undefined") return safe(() => MENUS.opened(S, f.gate) !== false, true);
    if (id === "bug") return typeof BUGREPORT !== "undefined";
    if (id === "diag") return typeof DIAG !== "undefined";
    if (id === "notes") return typeof PATCHNOTES !== "undefined";
    if (id === "hints") return typeof MENUHINTS !== "undefined";
    return true;
  }
  /* badges on tiles (numbers or "!"), from the save only */
  function badge(S, id) {
    if (!S) return "";
    return safe(() => {
      if (id === "perks") { const n = (typeof PERKS !== "undefined" ? PERKS.pointsLeft(S) : 0) + (S.pendingLevels || 0); return n ? String(n) : ""; }
      if (id === "hero" && S.pendingLevels) return "!";
      if (id === "quests" && typeof QUESTS !== "undefined") { const n = QUESTS.active(S).length; return n ? String(n) : ""; }
      if (id === "tasks" && typeof NPCTASKS !== "undefined") { const n = NPCTASKS.list(S).length; return n ? String(n) : ""; }
      return "";
    }, "");
  }
  /* the hub's content for this hero: { here, groups: [{id, label, line, tiles}] , where } (pure: tested in node) */
  function list(S, ctx = {}) {
    const groups = GROUPS.map(([id, label, line]) => ({ id, label, line, tiles: FEATURES.filter((f) => f.group === id && f.hub !== false && available(S, f.id)).map((f) => ({ id: f.id, label: f.label, line: f.line, icon: f.icon, badge: badge(S, f.id) })) })).filter((g) => g.tiles.length);
    const th = ctx.town || null;
    const rank = (id) => { const i = TOP.indexOf(id.slice(5)); return i < 0 ? 99 : i; };
    const here = th && th.sections && th.sections.length ? { place: th.l, tiles: [...th.sections].filter((x) => lockOpen("shop:" + x, S)).sort((a, b) => rank("shop:" + a) - rank("shop:" + b)).map((s) => ({ id: "shop:" + s, label: String((th.names || {})[s] || s).replace(/^[-]\s*/, ""), line: (th.desc || {})[s] || "", icon: SHOP_IC[s] || "door" })) } : null;
    const where = WHERE.map(([q, a, to, alt]) => {
      let go = to;
      if (to && to.startsWith("shop:") && !(here && here.tiles.some((t) => t.id === to))) go = alt || null;
      return { q, a, go };
    });
    return { here, groups, where };
  }

  // ------------------------------------------------------------ going places
  const ensureTips = () => { if (typeof MENUHINTS !== "undefined") MENUHINTS.later(); };
  /* open a feature ("perks", "shop:forge"...). Returns true when it went somewhere. */
  function go(id) {
    const u = ui();
    if (!id) return false;
    close(true);
    if (id.startsWith("shop:")) { const shop = id.slice(5); u.jump?.({ tab: "town", shop }); ensureTips(); return true; }
    const f = BY[id]; if (!f) { u.go?.(id); return true; }
    if (typeof f.fn === "function") { safe(() => f.fn(u), null); ensureTips(); return true; }   // [menus] screens added by menufind.js (the new systems)
    if (f.menu) { u.openMenu?.(f.menu); return true; }
    if (f.jump) { u.jump?.(f.jump); ensureTips(); return true; }
    if (f.go) { u.go?.(f.go); ensureTips(); scrollToPanel(); return true; }
    switch (f.call) {
      case "settings": u.settings?.(); return true;
      case "account": u.settings?.(); if (typeof SETTABS !== "undefined") SETTABS.show("account"); return true;
      case "guide": u.guide?.(); return true;
      case "notes": u.notes?.(); return true;
      case "bug": if (typeof BUGREPORT !== "undefined") BUGREPORT.open(); return true;
      case "diag": if (typeof DIAG !== "undefined") DIAG.open(); return true;
      case "hints": if (typeof MENUHINTS !== "undefined") { MENUHINTS.reset(); open(); } return true;
      case "title": u.toTitle?.(); return true;
    }
    return false;
  }
  /* on a phone the screens sit under the map: bring the chosen one into view (the map tab stays at the top) */
  function scrollToPanel() {
    if (!live) return;
    setTimeout(() => { const t = ui().tab; if (t === "map") return; const side = document.getElementById("side"); if (side && side.getBoundingClientRect().top > innerHeight * 0.35) side.scrollIntoView({ block: "start" }); }, 30);
  }

  // ------------------------------------------------------------ the hub on screen
  let el = null, lastFocus = null;
  const isOpen = () => !!(el && el.isConnected);
  const save = () => safe(() => window.__dbg?.save?.(), null);
  function tile(t, extra = "") {
    return `<button class="mh-t" data-mh="${esc(t.id)}"${extra}>${svg(t.icon)}<span class="mh-tt"><b>${esc(T(t.label))}</b>${t.line ? `<small>${esc(T(t.line))}</small>` : ""}</span>${t.badge ? `<i class="mh-b">${esc(t.badge)}</i>` : ""}</button>`;
  }
  /* [towntab] the hub is a few big tiles now (owner: "Menu = few big tiles; remove duplicate entries"). Everything the
     bottom tabs already hold (Hero, Items, Map, Journal, Social...) and the town's places (the Area tab) left the hub;
     search still finds every screen, and "All screens" (folded) keeps a one-tap way to each of them. */
  const BIG = ["settings", "guide", "notes", "bug", "diag", "account"];
  const BIG_LINE = { guide: "How to play, step by step" };
  function html(S) {
    const L = list(S, {});
    const head = S ? `<div class="mh-who">${esc(S.name || "")} · ${esc(T("Level {n}", { n: S.level }))} · <span class="gold">${esc(T("{n} gold", { n: S.gold }))}</span></div>` : "";
    const big = BIG.filter((id) => available(S, id)).map((id) => { const f = BY[id]; return tile({ id, label: id === "guide" ? "Help" : f.label, line: BIG_LINE[id] || f.line, icon: f.icon, badge: "" }, ' data-big="1"'); }).join("");
    const rest = L.groups.map((g) => ({ ...g, tiles: g.tiles.filter((t) => !BIG.includes(t.id)) })).filter((g) => g.tiles.length);
    const all = rest.map((g) => `<div class="mh-allg"><h4>${esc(T(g.label))}</h4><div class="mh-chips">${g.tiles.map((t) => `<button class="chip mh-c" data-mh="${esc(t.id)}">${esc(T(t.label))}${t.badge ? ` <b class="mh-b">${esc(t.badge)}</b>` : ""}</button>`).join("")}</div></div>`).join("");
    return `<div class="mh-top"><h2>${esc(T("Menu"))}</h2>${head}<button class="mh-x" data-mh="close" aria-label="${esc(T("Close menu"))}">${svg("close")}</button></div>
      <div class="mh-scroll">
        <button class="mh-search" data-mh="search">${svg("search")}<span>${esc(T("Search everything: items, places, quests, screens…"))}</span></button>
        <div class="mh-try">${["sell", "forge", "perks", "inn", "language"].map((w) => `<button class="chip" data-mh="q" data-q="${esc(T(w))}">${esc(T(w))}</button>`).join("")}</div>
        <section class="mh-g mh-bigg" data-g="game"><div class="mh-grid mh-big">${big}</div></section>
        <details class="mh-g mh-all" data-g="all"><summary><h3>${esc(T("All screens"))}</h3><span class="mh-gl">${esc(T("Everything is also on the tabs at the bottom"))}</span></summary>${all}</details>
        <details class="mh-g mh-where" data-g="where"><summary><h3>${esc(T("Where is…?"))}</h3><span class="mh-gl">${esc(T("Quick answers to the usual questions"))}</span></summary>
          ${L.where.map((w) => `<details class="mh-w"><summary>${esc(T(w.q))}</summary><p>${esc(T(w.a))}</p>${w.go ? `<button class="btn sm" data-mh="${esc(w.go)}">${esc(T("Show me"))}</button>` : ""}</details>`).join("")}
        </details>
      </div>`;
  }
  function open() {
    if (!live) return false;
    const S = save(); if (!S || document.getElementById("title")) return false;
    if (typeof TABMENU !== "undefined" && TABMENU.open) safe(() => TABMENU.closeHub(), null);
    safe(() => ui().closeMenu?.(), null);
    if (document.getElementById("modal")) safe(() => document.getElementById("modal").remove(), null);
    lastFocus = document.activeElement;
    if (!el) {
      el = document.createElement("div"); el.id = "mhub"; el.className = "mhub"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
      el.addEventListener("click", onClick);
    }
    el.setAttribute("aria-label", T("Menu"));
    el.innerHTML = html(S);
    document.body.appendChild(el);
    document.documentElement.classList.add("mh-on");
    safe(() => el.querySelector(".mh-search").focus({ preventScroll: true }), null);
    if (typeof MENUHINTS !== "undefined") MENUHINTS.hub(el);
    return true;
  }
  /* close it; true if it was open (the back button asks) */
  function close(quiet) {
    if (!isOpen()) return false;
    el.remove(); document.documentElement.classList.remove("mh-on");
    if (typeof MENUHINTS !== "undefined") MENUHINTS.hide();
    if (!quiet && lastFocus && lastFocus.isConnected) safe(() => lastFocus.focus({ preventScroll: true }), null);
    return true;
  }
  const toggle = () => (isOpen() ? close() : open());
  function onClick(e) {
    const b = e.target.closest("[data-mh]"); if (!b) return;
    const id = b.dataset.mh;
    if (typeof SOUND !== "undefined") safe(() => SOUND.fx("click"), null);
    if (id === "close") return close();
    if (id === "search") { close(true); if (typeof SEARCH !== "undefined") SEARCH.open(""); return; }
    if (id === "q") { close(true); if (typeof SEARCH !== "undefined") SEARCH.open(b.dataset.q || ""); return; }
    go(id);
  }

  // ------------------------------------------------------------ screen headers: where you are + Search + Menu on every screen
  /* the breadcrumb of a screen: ["Hero", "Perks"] (the tab, then the sub-tab when it isn't the tab's first screen) */
  function crumbs(tab) {
    if (typeof MENUS === "undefined") return [];
    const g = MENUS.groupOf(tab), grp = MENUS.GROUPS.find((x) => x[0] === g); if (!grp) return [];
    if (tab === grp[2]) return [grp[1]];
    const sub = grp[3].find(([s]) => s === tab), f = FEATURES.find((x) => x.go === tab);
    return [grp[1], sub ? sub[1] : f ? f.label : tab[0].toUpperCase() + tab.slice(1)];
  }
  const navBtns = () => `<span class="mh-nav"><button class="uxi mh-nb" data-mhnav="search" aria-label="${esc(T("Search everything"))}">${svg("search", "")}</button><button class="uxi mh-nb" data-mhnav="menu" aria-label="${esc(T("Menu"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></span>`;
  /* a header for screens that have none of their own (Perks, Skills, Stats...): "Hero › Perks" */
  function head(tab) {
    const c = crumbs(tab); if (!c.length) return "";
    return `<div class="uxhead mh-head"><div class="uxh-t"><b>${c.map((x) => esc(T(x))).join(' <span class="mh-sep">›</span> ')}</b></div>${navBtns()}</div>`;
  }

  // ------------------------------------------------------------ Settings fold into sections (it was one 4000px-long list)
  const OPEN = new Set();
  const STOP = 'button[data-act=guide], [data-mhint], .grid2:has([data-act=totitle]), .grid2:has([data-act=toupdate]), button[data-act=close], button[data-act=notes], .mh-setend';
  /* wrap each <h3> of a settings list and the rows under it into a <details> that opens on a tap (remembered while you play) */
  function foldSettings(root) {
    if (!live || !root || root.dataset.fold) return;
    root.dataset.fold = "1";
    let cur = null, n = 0;
    for (const k of [...root.children]) {
      if (k.tagName === "H3") {
        const key = k.textContent.trim(), d = document.createElement("details"), sm = document.createElement("summary");
        d.className = "mh-set"; d.dataset.k = key; if (OPEN.has(key)) d.open = true;
        sm.append(...k.childNodes); d.append(sm); k.replaceWith(d); cur = d; n++;
        d.addEventListener("toggle", () => { if (d.open) OPEN.add(key); else OPEN.delete(key); });
        continue;
      }
      if (cur && k.matches(STOP)) { cur = null; continue; }
      if (cur) cur.append(k);
    }
    if (n) root.classList.add("mh-folded");
  }

  if (live) {
    // the top-right Menu button (and the PC's Menu tab, which clicks it) opens the hub; settings stay one tap away inside
    document.addEventListener("click", (e) => {
      const nb = e.target.closest("[data-mhnav]");
      if (nb) { e.preventDefault(); if (nb.dataset.mhnav === "menu") open(); else if (typeof SEARCH !== "undefined") SEARCH.open(""); return; }
      const sb = e.target.closest("#sndBtn");
      if (sb && !sb.dataset.mhSettings) { e.preventDefault(); e.stopImmediatePropagation(); toggle(); return; }
      if (isOpen() && e.target.closest("#tabs .tab")) close(true);   // a bottom tab: go there, the hub steps aside
    }, true);
    document.addEventListener("keydown", (e) => { if (isOpen() && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  }
  return { BIG, LOCK, lockOpen, foldSettings, HERE_SHOWN, FEATURES, GROUPS, WHERE, BY, SHOP_KW, SHOP_IC, available, badge, list, go, open, close, toggle, crumbs, head, navBtns, get isOpen() { return isOpen(); }, svg };
})();
