/* i18n.js: Polish translation engine. Language is picked from the phone/PC language (Polish → Polish, anything else → English)
   and can be changed in Settings → Language. Game code stays English; Polish is swapped in as text appears.

   ===================================================================== HOW TO ADD TRANSLATIONS (read me first)
   Pick the lightest tool that works. Put new lines in an i18n_<area>.js file (one per area, see tests/out_i18n/untranslated.json),
   not in this file, so parallel translators never touch the same file. Load new i18n_*.js files in index.html BEFORE i18n.js
   if they define a global this file reads (I18N_STORY, I18N_EXTRA…), or anywhere AFTER it if they only call I18N.add/names.

   1. Exact text (a button, a label, a whole fixed sentence): a dictionary entry.
        I18N.add(null, { "Close menu": "Zamknij menu" });          // swapped on screen as it appears
   2. Text built in code with values inside: a template, used at the source with I18N.t().
        code:   I18N.t("Siege of {place}", { place })
        dict:   I18N.add({ "Siege of {place}": "Oblężenie: {place}" })
      {x:lc} lowercases the value. Values under foe/kind/title/phase/game are themselves translated.
   3. Sentences in stories, quests, logs (built by code you don't want to touch): a story pattern. Each sentence of a block of text
      is looked up on its own; {markers} match any text and are filled back in (translated if they are known words).
        I18N_STORY.pats (loaded before i18n.js), or later: I18N.pats([["You hand {item} to {name}.", "Dajesz {item} postaci {name}."]])
   4. Number patterns (regex) for short labels: PAT here, or I18N_EXTRA.pat in a module: [/^(\d+) wolves$/, m => …].
   5. Names of things in data tables (items, foes, places, NPCs, perks, spells, skills, shouts, quests, books, recipes, ingredients,
      effects, followers): I18N.name(kind, id, english) in code, filled by I18N.names(kind, { id: "Polski" }).
      If no id entry exists it falls back to the dictionary for the English name, then to English.
        I18N.names("item", { iron_sword: "Żelazny miecz" });   I18N.name("item", it.id, it.name)

   PLURALS. Polish has three forms: 1 → one, 2–4 → few (but 12–14 → many), 5+ and 0 → many (22–24 → few again, 25 → many).
   In any template or story pattern:  {n} {n:pl:wilk|wilki|wilków}   →  "1 wilk", "3 wilki", "5 wilków", "22 wilki", "12 wilków".
   In code: I18N.plural(n, "wilk", "wilki", "wilków"). Fractions (1.5) take the "few" form here (that's right for "złota", "minuty").

   PLAYER'S SEX. Second-person past tense ends in -łeś for a man and -łaś for a woman. Write the man's form ("Znalazłeś"):
   when the hero is a woman, the engine turns -łeś/-łbyś into -łaś/-łabyś on its own (mógłeś→mogłaś, poszedłeś→poszłaś too).
   For anything else (adjectives: ranny/ranna, gotowy/gotowa, sam/sama) write {g:man|woman}: "Jesteś {g:ranny|ranna}."
   The engine reads the hero's sex from the save (s.sex === "f"); I18N.setSex("f"|"m"|null) overrides it (tests, other heroes).

   CANVAS. Text drawn on canvas (map labels, fight scenes) is swapped too: fillText/strokeText/measureText go through the same
   dictionary while Polish is on. Prefer I18N.t() at the source anyway (it is exact and keeps widths right in layout code).

   ===================================================================== POLISH STYLE RULES
   - Informal "ty", plain and friendly, short sentences. Never "Pan/Pani". Imperatives in the singular ("Idź", "Weź").
   - Use the official Polish Skyrim names (game/i18n_glossary.js is the reference list: places, factions, skills, races, gods,
     materials, spells, shouts, creatures), as in the Polish release: Biała Grań, Samotnia, Wichrowy Tron, Rzeczna Puszcza, Pęknina.
     Decline them like any Polish noun ("w Białej Grani", "do Samotni", "z Wichrowego Tronu"); case forms of the towns are in
     i18n_names_places.js (I18N_PLACE_CASES; in code NAMES.get(id, {lang: "pl", case: "gen"|"loc"})).
   - Keep icons, numbers, <b> tags and {markers} exactly as they are. Keep names of players and NPCs untouched.
   - Where code fills a {place} marker, its case is unknown: write "Miejsce: {place}" / "Idź do: {place}", not "do {place}".
   - No mention of Fallout. Buttons short enough for a phone (≈ the English length or a bit more). */
const I18N = (() => {
  const KEY = "rotn_prefs";
  /* [perfpass] the settings JSON is parsed again only when it changed: lang() is asked hundreds of times a second (every
     label, every canvas text), and parsing the whole settings string each time was a steady cost on slow phones */
  let prefRaw = null, prefLang = "auto";
  const pref = () => {
    try {
      const raw = localStorage.getItem(KEY) || "{}";
      if (raw !== prefRaw) { prefLang = JSON.parse(raw).lang || "auto"; prefRaw = raw; }
      return prefLang;
    } catch { return "auto"; }
  };
  const auto = () => { try { return [...(navigator.languages || []), navigator.language || ""].some((l) => /^pl\b/i.test(l)) ? "pl" : "en"; } catch { return "en"; } };
  const lang = () => { const p = pref(); return p === "auto" ? auto() : p; };

  /* Polish plural: one (1), few (2–4, 22–24…, not 12–14), many (0, 5–21, 25…). Fractions take "few". */
  function plural(n, one, few, many) {
    const x = Math.abs(Number(String(n).replace(/\s/g, "").replace(",", ".")));
    if (!isFinite(x)) return many;
    if (x !== Math.floor(x)) return few;
    if (x === 1) return one;
    const d = x % 10, h = x % 100;
    return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
  }
  /* the hero's sex: "f" or "m". Read from the save while playing; setSex overrides. */
  let SEXO = null;
  const sex = () => { if (SEXO) return SEXO; try { return typeof window !== "undefined" && window.__dbg?.save?.()?.sex === "f" ? "f" : "m"; } catch { return "m"; } };
  function setSex(x) { SEXO = x && typeof x === "object" ? (x.sex === "f" ? "f" : "m") : x === "f" || x === "m" ? x : null; }
  /* man's past-tense "you" forms → woman's: znalazłeś→znalazłaś, mógłbyś→mogłabyś, poszedłeś→poszłaś, wszedłeś→weszłaś */
  const FEM = [[/(?<!\p{L})([Zz]|[Oo]d|[Pp]od|[Oo]b|[Nn]ad|[Rr]oz)szedł(?=eś|byś)/gu, "$1eszł"], [/wszedł(?=eś|byś)/g, "weszł"], [/szedł(?=eś|byś)/g, "szł"], [/ógł(?=eś|byś)/g, "ogł"], [/ósł(?=eś|byś)/g, "osł"],
    [/łeś(?!\p{L})/gu, "łaś"], [/łbyś(?!\p{L})/gu, "łabyś"],
    /* "żebyś rozpalił" → "żebyś rozpaliła": the verb right after żebyś / abyś / byś */
    [/(?<=(?<!\p{L})(?:[żŻ]e|[aA])?byś\s+(?:(?:mi|mu|go|ją|jej|się|nam|im|ich|to|tu|tam|nie|już|coś|mnie)\s+){0,2})(\p{L}+ł)(?!\p{L})/gu, (m, w) => w === "wszedł" ? "weszła" : /szedł$/.test(w) ? w.replace(/szedł$/, "szła") : /ógł$/.test(w) ? w.replace(/ógł$/, "ogła")
      : /ósł$/.test(w) ? w.replace(/ósł$/, "osła") : /ął$/.test(w) ? w.replace(/ął$/, "ęła") : /ł$/.test(w) ? w + "a" : w]];
  const FEMRX = /ł(eś|byś)|byś\s+(?:\p{L}+\s+){0,2}\p{L}+ł(?!\p{L})/u;
  const femme = (s) => { for (const [re, to] of FEM) s = s.replace(re, to); return s; };
  /* finish a Polish string: {g:man|woman} and the woman's past tense */
  function fin(s) {
    if (s == null || typeof s !== "string") return s;
    const f = sex() === "f";
    if (s.includes("{g:")) s = s.replace(/\{g:([^|}]*)\|([^}]*)\}/g, (m, a, b) => (f ? b : a));
    /* {m:word}: a man's form said to someone else (an NPC talking to a man): kept as written for a woman hero too */
    if (s.includes("{m:")) { const keep = []; s = s.replace(/\{m:([^}]*)\}/g, (m, a) => { keep.push(a); return "\u0007" + (keep.length - 1) + "\u0007"; });
      if (f && FEMRX.test(s)) s = femme(s); return s.replace(/\u0007(\d+)\u0007/g, (m, i) => keep[+i]); }
    return f && FEMRX.test(s) ? femme(s) : s;
  }
  /* place names in the right case. CASES: English or Polish name → [nom, gen, dat, acc, ins, loc] (filled by I18N.cases(), from
     i18n_names_places.js). A filled-in {marker} that is a known place takes the case the word before it asks for:
     "w {town}" → "w Białej Grani", "do {place}" → "do Samotni", "koło {p}" → "koło Wichrowego Tronu". With no word before it
     to go by, ask for a case: "Jarl {hold:gen}" → "Jarl Białej Grani" (nom gen dat acc ins loc). */
  const CASES = {};
  function cases(map) { for (const [en, f] of Object.entries(map || {})) { CASES[en] = f; CASES[f[0]] = f; } cache.clear(); }
  const PREP = { gen: /^(do|z|ze|od|koło|obok|spod|u|dla|blisko|wokół|niedaleko|bez|sprzed|znad|zza|naprzeciw|poniżej|powyżej|wzdłuż|zamiast|około)$/i,
    loc: /^(w|we|o|przy|po)$/i, acc: /^(na|przez)$/i, ins: /^(nad|pod|przed|za|między|ponad)$/i };
  const CI = { nom: 0, gen: 1, dat: 2, acc: 3, ins: 4, loc: 5 };
  /* [qa-text] the six cases of a place: the game's own (CASES, towns), else the old Polish forms from the world rename table
     (worldnames_data.js: holds, places), which the screen layer then swaps for the same case of the new name */
  let WNC = null, WNB = false;
  function casesOf(x) {
    if (CASES[x]) return CASES[x];
    // only once every script has loaded (i18n_qatext.js is the last translator file): building the rename table earlier
    // would miss the Polish place cases loaded after this file
    if (WNB || typeof WORLDNAMES === "undefined" || typeof I18N_QATEXT === "undefined" || typeof x !== "string") return null;
    try {
      if (!WORLDNAMES.on || !WORLDNAMES.on()) return null;
      if (!WNC) {
        WNB = true; const m = {};
        for (const e of WORLDNAMES.list() || []) {
          if (!/^(land|hold|town|place|region)$/.test(e.kind)) continue;
          const f = String(e.oldPl || "").split("|").slice(0, 6).map((v) => v.split(",")[0].trim());
          if (f.length === 6 && f.every(Boolean) && !(f[0] in m)) m[f[0]] = f;
        }
        WNC = m; WNB = false;
      }
      return WNC[x] || null;
    } catch (e) { WNB = false; return null; }
  }
  function placeCase(x, before) {
    const f = casesOf(x); if (!f) return x;
    const w = (before.match(/(\p{L}+)\s+$/u) || [])[1] || "";
    for (const [cs, re] of Object.entries(PREP)) if (re.test(w)) return f[CI[cs]] || f[0];
    return f[0];
  }
  /* fill {key}, {key:lc} and {key:pl:one|few|many} from get(key) (undefined = leave the marker) */
  function fill(src, get, pl) {   // pl: the result is Polish whatever the setting (story patterns), so places take their case
    // [qa-text] "Smoki nad: {place}" / "Docierasz do: {place}": when the place has Polish cases, drop the colon so it declines
    // ("Smoki nad Szronnymi Wzgórzami", "do Kornhaldu"); places without cases keep the colon (a bare nominative after a preposition is wrong)
    if ((pl || cur() === "pl") && src.includes(": {")) src = src.replace(/(\p{L}+): \{(\w+)\}/gu, (m, w, k) => {
      if (!Object.values(PREP).some((re) => re.test(w))) return m;
      let x; try { x = get(k); } catch (e) { return m; }
      return typeof x === "string" && casesOf(x) ? `${w} {${k}}` : m;
    });
    return src.replace(/\{(\w+)(?::(lc)|:(nom|gen|dat|acc|ins|loc)|:pl:([^|}]*)\|([^|}]*)\|([^}]*))?\}/g, (m, k, lc, cs, a, b, c, off, all) => {
      // {g} is a number when the caller gives one ("{g} gold"); with no value it stays for the {g:man|woman} pass
      let x = get(k); if (x === undefined) return m;
      if (a != null) return plural(x, a, b, c);
      if (typeof x === "string" && (pl || cur() === "pl") && casesOf(x)) x = cs ? casesOf(x)[CI[cs]] || casesOf(x)[0] : placeCase(x, all.slice(Math.max(0, off - 20), off));   // only in Polish: English keeps "Whiterun"
      return lc ? String(x).toLowerCase() : String(x);
    });
  }

  /* skills, with official Polish Skyrim names where they exist */
  const SKILLS = { "One-Handed": "Broń jednoręczna", "Two-Handed": "Broń dwuręczna", Archery: "Łucznictwo", Blocking: "Blokowanie", Smithing: "Kowalstwo",
    "Heavy Armor": "Ciężki pancerz", "Light Armor": "Lekki pancerz", "Medium Armor": "Średni pancerz", Pickpocket: "Kradzież", Lockpicking: "Otwieranie zamków",
    Sneak: "Skradanie", Alchemy: "Alchemia", Speechcraft: "Retoryka", Alteration: "Przemiana", Conjuration: "Przywołanie", Destruction: "Zniszczenie",
    Enchanting: "Zaklinanie", Illusion: "Iluzja", Restoration: "Przywracanie", Athletics: "Atletyka", Acrobatics: "Akrobatyka", Mercantile: "Handel",
    Unarmored: "Bez pancerza", Mysticism: "Mistycyzm", Etiquette: "Etykieta", Streetwise: "Znajomość ulic", "Hand-to-Hand": "Walka wręcz", Spear: "Włócznia" };

  const PL = Object.assign({}, SKILLS, {
    // general
    On: "Wł.", Off: "Wył.", Go: "Idź", Yes: "Tak", No: "Nie", Back: "Wstecz", Menu: "Menu", Open: "Otwórz", Close: "Zamknij", Edit: "Edytuj", Remove: "Usuń",
    Search: "Szukaj", Name: "Nazwa", Auto: "Auto", All: "Wszystko", Other: "Inne", Misc: "Różne", Full: "Pełny", Lite: "Lekki", Fast: "Szybko", Normal: "Normalny",
    Big: "Duży", Bigger: "Większy", Biggest: "Największy", Never: "Nigdy", Always: "Zawsze", Freely: "Swobodnie", Today: "Dziś", Begin: "Zacznij", Look: "Wygląd",
    Style: "Styl", Value: "Wartość", Cost: "Koszt", Buy: "Kup", Sell: "Sprzedaj", Take: "Weź", Share: "Udostępnij", Ready: "Gotowe", ready: "gotowe", Active: "Aktywne",
    Newest: "Najnowsze", Completed: "Ukończone", Tracked: "Śledzone", "★ Tracked": "★ Śledzone", "Not now": "Nie teraz", "Show me": "Pokaż", "Carry on": "Dalej",
    "Close up": "Zbliż", "Sort:": "Sortuj:", "Name ▾": "Nazwa ▾", "Main": "Główny", "Main menu": "Menu główne",
    "Back to the main menu": "Wróć do menu głównego", "Close menu": "Zamknij menu", "Tap to begin": "Dotknij, aby zacząć", "Unrolling the map…": "Rozwijanie mapy…",
    "Roads of the North": "Drogi Północy", "Skyrim: Roads of the North": "Skyrim: Drogi Północy", "Continue": "Dalej", "CONTINUE": "DALEJ", "Save and play": "Zapisz i graj",
    // dungeon map legend and room buttons (dunart.js)
    "Tough fight": "Trudna walka", Trap: "Pułapka", Treasure: "Skarb", Puzzle: "Zagadka", Rest: "Odpoczynek", Unknown: "Nieznane",
    "Go to: Fight": "Idź do: Walka", "Go to: Tough fight": "Idź do: Trudna walka", "Go to: Trap": "Idź do: Pułapka", "Go to: Treasure": "Idź do: Skarb",
    "Go to: Puzzle": "Idź do: Zagadka", "Go to: Rest": "Idź do: Odpoczynek", "Go to: Unknown": "Idź do: Nieznane", "Go to: Boss": "Idź do: Boss",
    // bottom bar and screens
    Character: "Postać", Items: "Przedmioty", Magic: "Magia", Map: "Mapa", Journal: "Dziennik", Social: "Społeczność", Town: "Miasto", Area: "Okolica", Skills: "Umiejętności",
    Perks: "Atuty", Tactics: "Taktyka", Stats: "Statystyki", Diary: "Pamiętnik", Library: "Biblioteka", Achievements: "Osiągnięcia", Settings: "Ustawienia",
    Locations: "Lokacje", "World news": "Wieści ze świata", Quests: "Zadania", Party: "Drużyna", Friends: "Przyjaciele", Messages: "Wiadomości", Chat: "Czat",
    Clans: "Klany", Realm: "Królestwo", Shops: "Sklepy", Services: "Usługi", Trainers: "Trenerzy", Forge: "Kuźnia", Jobs: "Zlecenia", Trades: "Wymiany",
    Compass: "Kompas", Pack: "Plecak", Spells: "Zaklęcia", Powers: "Moce", Shouts: "Okrzyki", Potions: "Mikstury", Weapons: "Broń", weapons: "broń",
    "Powers & shouts": "Moce i okrzyki", "Help & tips": "Pomoc i porady", "Help & news": "Pomoc i wieści", "Guilds & jobs": "Gildie i zlecenia",
    "Friends and messages": "Przyjaciele i wiadomości", " Friends & messages": " Przyjaciele i wiadomości", "Settings and menu": "Ustawienia i menu",
    "Open the menu compass": "Otwórz kompas menu", "Favourites wheel": "Koło ulubionych", "Search everything": "Szukaj wszędzie", "Search places": "Szukaj miejsc",
    "Search players by name": "Szukaj graczy po nazwie", "Add a friend": "Dodaj przyjaciela",
    " Journal": " Dziennik", " Diary": " Pamiętnik", " Books": " Książki", " Secrets": " Sekrety", " Uniques": " Unikaty", " Fishing": " Wędkarstwo",
    " Gathering": " Zbieractwo", " Treasure": " Skarby", " Patch notes": " Zmiany w grze", "Patch Notes": "Zmiany w grze", "How to Play": "Jak grać",
    Updates: "Aktualizacje", Credits: "Twórcy", "Your quests": "Twoje zadania", "Main quest": "Główny wątek", "Quest givers": "Zleceniodawcy", "World events": "Wydarzenia świata",
    "Coming up:": "Wkrótce:", "Coming next": "Już wkrótce", "Coming next is up to date again": "Już wkrótce znów jest aktualne", "The Coming next box at the top of Patch notes now shows what's really being built, and it can't get stuck on an old list any more.": "Okienko Już wkrótce na górze Nowości pokazuje teraz to, co naprawdę powstaje, i nie utknie już na starej liście.", "A new, livelier fight screen that fits on one screen": "Nowy, żywszy ekran walki, który mieści się na jednym ekranie", "On PC, everything fits on one screen without scrolling": "Na PC wszystko mieści się na jednym ekranie, bez przewijania", "New painted dungeon rooms and a painted world map": "Nowe malowane komnaty lochów i malowana mapa świata", "More unique enchantments on gear": "Więcej wyjątkowych zaklęć na sprzęcie", "Being built now": "W budowie", "Market today": "Targ dzisiaj", "Market stalls": "Stragany",
    "General goods": "Towary ogólne", "General goods:": "Towary ogólne:", "Blacksmith": "Kowal", "Merchant": "Kupiec", "Alchemy lab": "Pracownia alchemiczna",
    " Cooking pot": " Kociołek", "Skill trainer": "Trener umiejętności", "Hirelings": "Najemnicy", "Show on map": "Pokaż na mapie", "Centre on me": "Wyśrodkuj na mnie",
    "Zoom map": "Przybliż mapę", "Map of Skyrim": "Mapa Skyrim", "Where to?": "Dokąd?", "Pick where to go": "Wybierz, dokąd iść", "Travel": "Podróż", "Gather": "Zbieraj",
    " Forage here": " Szukaj tu ziół", "Something nearby": "Coś w pobliżu", "Discoveries": "Odkrycia", "Cleared locations": "Oczyszczone miejsca",
    "Tidier Gathering card": "Porządniejsza karta Zbierania",
    "On the Map panel, plants you already picked no longer pile up on top of each other in the Gathering card. Every plant gets its own line, and Auto-pick sits on its own row below the buttons.":
      "Na panelu Mapy zebrane już rośliny nie nachodzą na siebie w karcie Zbierania. Każda roślina ma własny wiersz, a Auto-zbieranie ma osobny rząd pod przyciskami.",
    " Locations: cleared places": " Lokacje: oczyszczone miejsca", "Places discovered": "Odkryte miejsca", " Places discovered:": " Odkryte miejsca:",
    "No leads right now.": "Na razie brak tropów.", "Nobody here knows you yet.": "Nikt tu cię jeszcze nie zna.", "Your name in the holds": "Twoja sława w krainach",
    "What is this screen?": "Co to za ekran?", "Open the guide": "Otwórz poradnik", " Guide for new players": " Poradnik dla nowych graczy", " New to the game?": " Nowy w grze?",
    "What to do next": "Co dalej", "Next step: Travel to a town": "Następny krok: idź do miasta",
    // character
    Level: "Poziom", Health: "Zdrowie", Magicka: "Magia", Stamina: "Wytrzymałość", Gold: "Złoto", gold: "złota", Carry: "Udźwig", Carrying: "Niesiesz", Weight: "Waga",
    Armor: "Pancerz", Damage: "Obrażenia", " Damage": " Obrażenia", " Armor": " Pancerz", Head: "Głowa", Chest: "Tors", Hands: "Dłonie", Feet: "Stopy", Weapon: "Broń",
    Shield: "Tarcza", "Left hand": "Lewa ręka", "Right hand": "Prawa ręka", "Your perks": "Twoje atuty", "Perk points to spend:": "Punkty atutów do wydania:",
    "You haven't taken any perks yet.": "Nie masz jeszcze atutów.", "Ready to take": "Do wzięcia", "Active effects": "Aktywne efekty", "Your character": "Twoja postać",
    "Level, skills and perks": "Poziom, umiejętności i atuty", "Skill increases": "Wzrosty umiejętności", "Closest to going up": "Najbliżej awansu", "How to raise it": "Jak ją rozwinąć",
    "Dragon souls:": "Smocze dusze:", "Dragon souls held": "Posiadane smocze dusze", "No standing stone": "Brak kamienia przeznaczenia", "Gear you can see": "Widoczny ekwipunek",
    "What you carry and wear": "Co niesiesz i nosisz", "Sort your pack": "Uporządkuj plecak", "Value/wt": "Wartość/waga", Condition: "Stan",
    "Worse than what you wear": "Gorsze niż noszone", "Better than what you wear": "Lepsze niż noszone",
    // races
    Nord: "Nord", Imperial: "Cesarski", Breton: "Bretończyk", Redguard: "Redgard", Altmer: "Altmer", Bosmer: "Bosmer", Dunmer: "Dunmer", Orc: "Ork", Khajiit: "Khajiit", Argonian: "Argonianin",
    "Choose your race": "Wybierz rasę", "Your name": "Twoje imię", "e.g. Remigiusz": "np. Remigiusz", "Choose a nickname": "Wybierz pseudonim", "Your nickname": "Twój pseudonim",
    "Begin in Riverwood": "Zacznij w Rzecznej Puszczy", "Begin in Helgen": "Zacznij w Helgen",
    // stats
    "General stats": "Statystyki ogólne", "Days passed": "Minione dni", "Fish caught": "Złowione ryby", "Gold earned": "Zarobione złoto", "Gold spent": "Wydane złoto",
    "Highest level": "Najwyższy poziom", "Foes defeated": "Pokonani wrogowie", "Dragons slain": "Zabite smoki", "Items crafted": "Wykonane przedmioty", "Locks picked": "Otwarte zamki",
    "Pockets picked": "Okradzione kieszenie", "Potions brewed": "Uwarzone mikstury", "Dungeons cleared": "Oczyszczone lochy", "Quests completed": "Ukończone zadania",
    "Players defeated": "Pokonani gracze", "Questlines completed": "Ukończone wątki", "Arena wins": "Wygrane na arenie", "Jobs done": "Wykonane zlecenia",
    // settings
    Sound: "Dźwięk", Music: "Muzyka", Effects: "Efekty", Ambience: "Otoczenie", "All sound": "Cały dźwięk", Graphics: "Grafika", Lighting: "Oświetlenie", Low: "Niskie", High: "Wysokie",
    "Light and weather on the map and in place pictures: golden hours, lit towns at night, mist and moving clouds. Low is lighter on old phones.": "Światło i pogoda na mapie i na obrazkach miejsc: złota godzina, oświetlone miasta nocą, mgły i płynące chmury. Niskie mniej obciąża starsze telefony.", "One art style: hand-drawn": "Jeden styl grafiki: rysowany", "The pixel-art look is gone. The game now has one style, the hand-drawn one, so every picture, menu and fight gets the full care.": "Wygląd pikselowy zniknął. Gra ma teraz jeden styl, rysowany, więc każdy obrazek, menu i walka dostają pełną uwagę.", "If you had pixel art switched on, you'll just see the hand-drawn look next time you open the game. Nothing else changes, and your save is untouched.": "Jeśli grałeś z pikselową grafiką, przy następnym uruchomieniu zobaczysz po prostu wygląd rysowany. Nic więcej się nie zmienia, a twój zapis jest nietknięty.", "The Art style row is gone from Settings.": "Z Ustawień zniknął wiersz Styl grafiki.",
    Motion: "Ruch", Fights: "Walki", "Turn by turn": "Turowo", "Instant (auto)": "Od razu (auto)", "Foe turns": "Tury wroga", "Normal speed": "Normalna prędkość",
    "Replay speed": "Prędkość powtórki", Crafting: "Rzemiosło", "When you craft": "Przy wytwarzaniu", "Mini-games": "Minigry", "Quick craft": "Szybkie wytwarzanie",
    Survival: "Przetrwanie", "Cold meter": "Licznik zimna", "On (gentle)": "Wł. (łagodny)", Accessibility: "Dostępność", "Accessibility options": "Opcje dostępności",
    "Text size": "Rozmiar tekstu", "Reduce motion": "Mniej ruchu", "One-hand mode": "Tryb jednej ręki", "High-contrast text": "Tekst o wysokim kontraście",
    "Colour-blind help": "Pomoc dla daltonistów", Small: "Mały", Large: "Duży", Huge: "Ogromny", Red: "Czerwony", Green: "Zielony", Blue: "Niebieski",
    "Easy timing": "Łatwiejsze wyczucie czasu",
    "Pick the colour that's hard for you to see.": "Wybierz kolor, który trudno ci rozróżnić.",
    "For red-blindness (protanopia): health is orange, stamina yellow, safe things blue.": "Dla protanopii (słabe widzenie czerwieni): zdrowie jest pomarańczowe, wytrzymałość żółta, bezpieczne rzeczy niebieskie.",
    "For green-blindness (deuteranopia): health is orange, stamina yellow, safe things blue.": "Dla deuteranopii (słabe widzenie zieleni): zdrowie jest pomarańczowe, wytrzymałość żółta, bezpieczne rzeczy niebieskie.",
    "For blue-blindness (tritanopia): magicka is cyan, stamina pale, safe things teal.": "Dla tritanopii (słabe widzenie niebieskiego): magia jest turkusowa, wytrzymałość blada, bezpieczne rzeczy morskie.",
    "No screen shake, flashes or drifting. Auto follows your phone's setting. A few effects change the next time you open the game.": "Bez trzęsienia ekranu, błysków i dryfowania. Auto słucha ustawień telefonu. Niektóre efekty zmienią się przy następnym uruchomieniu gry.",
    "Moves the main buttons to the bottom, where your thumb is.": "Przenosi główne przyciski na dół, pod kciuk.",
    "Timed mini-games (mining, fishing, locks, dungeon rooms) give you more time and a wider sweet spot.": "Minigry na czas (kopanie, łowienie, zamki, komnaty lochów) dają więcej czasu i szersze pole trafienia.",
"First-time tips": "Porady na start", "Back up": "Kopia zapasowa", Restore: "Przywróć", "Restore from a backup": "Przywróć z kopii",
    "Start over": "Zacznij od nowa", "Deletes this character for good.": "Usuwa tę postać na zawsze.", "Map opens": "Mapa otwiera się", "Switch off": "Wyłącz",
    "After road events": "Po zdarzeniach na drodze", "Wait for me": "Czekaj na mnie", Language: "Język", "Automatic": "Automatycznie",
    // fights and tactics
    Combat: "Walka", Action: "Akcja", "Attack with weapon": "Atak bronią", "Power attack (stamina)": "Potężny atak (wytrzymałość)", "Block (10 stamina)": "Blok (10 wytrzymałości)",
    "Drink a health potion": "Wypij miksturę zdrowia",
    Warrior: "Wojownik", Archer: "Łucznik", Healer: "Uzdrowiciel", Mage: "Mag", Thief: "Złodziej", Necromancer: "Nekromanta", Battlemage: "Magiczny wojownik", Barbarian: "Barbarzyńca",
    "Victory": "Zwycięstwo", "VICTORY": "ZWYCIĘSTWO", "Defeated": "Pokonany", "Fight": "Walcz", "Flee": "Uciekaj", "Sneak past": "Przemknij obok", "Fight it": "Walcz",
    "End turn": "Koniec tury", Attack: "Atak", Shoot: "Strzał", "Power attack": "Potężny atak", Guard: "Garda", "Shield up": "Tarcza w górę",
    // skill levels
    Novice: "Nowicjusz", Apprentice: "Uczeń", Adept: "Adept", Expert: "Ekspert", Master: "Mistrz", Healing: "Leczenie", Flames: "Płomienie",
    // potions
    "Potion of Healing": "Mikstura zdrowia", "Potion of Magicka": "Mikstura magii", "Potion of Stamina": "Mikstura wytrzymałości", "Potion of Minor Healing": "Słaba mikstura zdrowia",
    "Potion of Cure Disease": "Mikstura leczenia chorób",
  }, typeof I18N_LIVING !== "undefined" ? I18N_LIVING.pl : {});   // labels from i18n_living.js (the world remembers you)
  if (typeof I18N_BEAST !== "undefined") Object.assign(PL, I18N_BEAST.pl);

  /* patterns for text with numbers in it */
  const PAT = [
    [/^Level (\d+)$/, (m) => `Poziom ${m[1]}`],
    [/^(\d+) gold$/, (m) => `${m[1]} złota`],
    [/^Build (\d+) · (.+)$/, (m) => `Wersja ${m[1]} · ${tr(m[2]) ?? m[2]}`],
    [/^(.+?) (\d+)$/, (m) => (SKILLS[m[1]] ? `${SKILLS[m[1]]} ${m[2]}` : null)],
    [/^(.+?) (\d+) → (\d+)$/, (m) => (SKILLS[m[1]] ? `${SKILLS[m[1]]} ${m[2]} → ${m[3]}` : null)],
    [/^Health: (.+)$/, (m) => `Zdrowie: ${m[1]}`], [/^Magicka: (.+)$/, (m) => `Magia: ${m[1]}`], [/^Stamina: (.+)$/, (m) => `Wytrzymałość: ${m[1]}`],
    [/^Achievements · (.+)$/, (m) => `Osiągnięcia · ${m[1]}`], [/^Show all (\d+)$/, (m) => `Pokaż wszystkie ${m[1]}`], [/^Show all (\d+) places$/, (m) => `Pokaż wszystkie ${m[1]} miejsc`],
    [/^Your friends · (\d+)$/, (m) => `Twoi przyjaciele · ${m[1]}`], [/^(\d+) perk points?$/, (m) => `Punkty atutów: ${m[1]}`], [/^Delete (.+)$/, (m) => `Usuń: ${m[1]}`],
    [/^You're in (.+)$/, (m) => `Jesteś w: ${m[1]}`], [/^Go to (.+)$/, (m) => `Idź do: ${name("place", m[1], m[1])}`], [/^Begin in (.+)$/, (m) => `Zacznij w: ${m[1]}`],
    [/^Continue to (.+)$/, (m) => `Dalej do: ${m[1]}`], [/^(\d+) of (\d+)$/, (m) => `${m[1]} z ${m[2]}`], [/^Level (\d+): (\d+)% to the next level$/, (m) => `Poziom ${m[1]}: ${m[2]}% do następnego`],
    [/^(\d+)\/(\d+) toward level (\d+)$/, (m) => `${m[1]}/${m[2]} do poziomu ${m[3]}`], [/^~(\d+) min$/, (m) => `~${m[1]} min`],
    [/^the title (.+)$/, (m) => `tytuł ${PL[m[1]] ?? m[1]}`],
    [/^(\d+) days? (\d+) h$/, (m) => `${m[1]} ${m[1] === "1" ? "dzień" : "dni"} ${m[2]} h`], [/^(\d.*) ago$/, (m) => `${tr(m[1]) ?? m[1]} temu`],
  ];
  /* lines added by feature modules (i18n_hsrooms.js and others): exact lines and number patterns; the lists above win */
  if (typeof I18N_EXTRA !== "undefined") { for (const [k, v] of Object.entries(I18N_EXTRA.words || {})) if (!(k in PL)) PL[k] = v; PAT.push(...(I18N_EXTRA.pat || [])); }
  /* story text: split into sentences, translate each one (exact, or a template whose {markers} are filled from the English) */
  const ST0 = typeof I18N_STORY !== "undefined" ? I18N_STORY : { ex: {}, pats: [] };
  const ST = { ex: ST0.ex || {}, pats: (ST0.pats || []).concat(typeof I18N_BEAST !== "undefined" ? I18N_BEAST.pats : []) };
  const SPLIT = /(?<=[.!?…])(\s+)|(?<=[.!?]["”])(\s+)/;
  let STP = null;
  function storyPats() {
    if (STP) return STP;
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    STP = ST.pats.map(([en, pl]) => {
      const names = [];
      const src = en.split(/(\{\w+\})/).map((part, i) => (i % 2 ? (names.push(part), part === "{n}" ? "([+-]?\\d[\\d.,]*)" : "(.*?)") : esc(part))).join("");   // {n} is always a number ("{n}s left" must not eat "Wrong guesses left")
      return { re: new RegExp("^" + src + "$"), names, pl, lead: en.replace(/\{\w+\}.*$/, "") };
    }).sort((a, b) => b.lead.length - a.lead.length);
    return STP;
  }
  /* a filled-in {marker}: a known word, a number pattern, or (if shorter) a sentence of its own */
  /* [qatext4] "8 · familiar 14" inside a pattern ("{plot}: {what}"): each " · " piece on its own */
  const dots = (v) => { if (!v.includes(" · ")) return null; const p = v.split(" · "), q = p.map((x) => tr0(x) ?? x); return q.some((x, i) => x !== p[i]) ? q.join(" · ") : null; };
  const fillWord0 = (v, s, d) => PL[v] ?? ST.ex[v] ?? pat(v) ?? dots(v) ?? (d < 3 && v.length < s.length && /[a-z]{2} [a-z]/i.test(v) ? sentence(v, d + 1) : null)
    ?? (/^[a-z][a-z' -]{3,40}$/.test(v) ? PL[v[0].toUpperCase() + v.slice(1)] ?? ST.ex[v[0].toUpperCase() + v.slice(1)] ?? lci().get(v) ?? null : null)
    ?? (v.length < 60 && /\d|\(/.test(v) && !BUSY.has(v) ? (() => { BUSY.add(v); try { return around(v); } finally { BUSY.delete(v); } })() : null);   // [qa5] a name with a count in a list ("Torn map piece 2/4 (ash)")   // [qa5] dungeon foes come lower-case ("The necromancer master falls."): the name, any case
  /* [firsthour] "the Lone wolf" in a Polish sentence: Polish has no "the"; try the name without it */
  const fillWord = (v, s, d) => fillWord0(v, s, d) ?? (/^the [A-Z]/i.test(v) ? (fillWord0(v.slice(4), s, d) ?? v.slice(4)) : null) ?? v;
  /* a list of them ("200 gold, Dawnguard Rune Axe"): each piece on its own */
  const fillList0 = (v, s, d) => (PL[v] == null && ST.ex[v] == null && v.includes(", ")) ? v.split(", ").map((x) => fillWord(x, s, d)).join(", ") : fillWord(v, s, d);
  /* [qa-text] "Bladesman or Bone Breaker or Hack and Slash" (perks a perk needs): known names joined by "or" → "lub" */
  const fillList = (v, s, d) => (PL[v] == null && ST.ex[v] == null && / or /.test(v) && v.split(" or ").every((x) => PL[x] != null || ST.ex[x] != null)) ? v.split(" or ").map((x) => fillWord(x, s, d)).join(" lub ") : fillList0(v, s, d);
  const QUOTE = /^([“"„«]?)([\s\S]*?)([”"»]?)$/;
  function sentence(s, d = 0) {
    const ex = ST.ex[s] ?? PL[s];
    if (ex != null) return ex;
    { const ic0 = d < 3 && s.match(/^([^\p{L}\p{N}\s"“„«(]{1,4}\s+)(.+)$/su);   // [firsthour] "✓ Trouble at the Mill": an icon + a known title wins over loose story patterns
      if (ic0) { const ex0 = ST.ex[ic0[2]] ?? PL[ic0[2]]; if (ex0 != null) return ic0[1] + ex0; } }
    for (const p of storyPats()) {
      if (p.lead && !s.startsWith(p.lead)) continue;
      const m = s.match(p.re); if (!m) continue;
      const vals = {}, raw = {};
      p.names.forEach((n, i) => { const k = n.slice(1, -1); raw[k] = m[i + 1]; });
      return fill(p.pl, (k) => (k in raw ? (vals[k] ??= /^[\d\s.,+-]+$/.test(raw[k]) ? raw[k] : fillList(raw[k], s, d)) : undefined), true);
    }
    if (d < 3) { const pp = pat(s); if (pp != null) return pp; }   // a sentence with a name or number in it ("The draugr falls.")
    const ic = s.match(/^([^\p{L}\p{N}\s"“„«(]{1,4}\s+)(.+)$/su);   // an icon in front: translate the rest
    if (ic && d < 3) { const r = sentence(ic[2], d + 1); if (r != null) return ic[1] + r; }
    const q = s.match(QUOTE);   // a sentence that opens or closes a quote: translate what's inside
    if (q && (q[1] || q[3]) && q[2] && d < 3) { const r = sentence(q[2], d + 1); if (r != null) return (q[1] ? "„" : "") + r + (q[3] ? "”" : ""); }
    return null;
  }
  function story(t) {
    const parts = t.split(SPLIT).filter((x) => x !== undefined);
    let hit = false;
    /* [endgame QA] a run of sentences that is one dictionary line ("New objective: X. <a quest step's two-sentence text>"):
       the longest run that is a known line wins, before sentence by sentence */
    const whole = (i) => { for (let j = Math.min(parts.length - 1, i + 20); j > i; j--) { if (!parts[j].trim()) continue; const k = parts.slice(i, j + 1).join(""), v = PL[k] ?? ST.ex[k]; if (v != null) return [v, j]; } return null; };
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; if (!p.trim()) { out.push(p); continue; }
      const w = parts.length > 2 ? whole(i) : null; if (w) { hit = true; out.push(w[0]); i = w[1]; continue; }
      const r = sentence(p); if (r != null) { hit = true; out.push(r); } else out.push(p);
    }
    return hit ? out.join("") : null;
  }
  const pat = (t) => { for (const [re, f] of PAT) { const m = t.match(re); if (m) { const r = f(m); if (r) return r; } } return null; };
  const cache = new Map(), done = new WeakMap();
  function tr(t) { return fin(tr2(t)); }
  /* [pl-sweep] one more pass when the first one left whole English words behind ("Poziom 12 · 0% to level 13. Every…"):
     the Polish parts don't match anything English, so only the leftovers change */
  const LEFT = /[A-Za-z]{3,} [a-z]{2,} [a-z]{2,}|\b(?:the|of|and|to|in|for|you|your|with) [A-Za-z]/;
  function tr2(t) {
    const r = tr0(t);
    if (r == null || r === t || r.length > 400 || !LEFT.test(r)) return r;
    let hit = false;   // only the pieces still in English go round again (cheap: Polish pieces are skipped)
    const out = r.split(/( · |(?<=[.!?…])\s+)/).map((p, i) => { if (i % 2 || !LEFT.test(p)) return p; const q = tr0(p.trim()); if (q == null || q === p.trim()) return p; hit = true; return p.replace(p.trim(), q); });
    return hit ? out.join("") : r;
  }
  /* [pl-sweep] names with something around them, when nothing else knew the whole line:
     ALL CAPS labels (map regions), a name with a count or note after it ("Hack and Slash 0/3", "Hide Shield (Common)",
     "Potion of Minor Healing ×4"), "Label: thing", and "the Pale" / "The Bannered Mare" without the article. */
  let LCI = null;
  const BUSY = new Set();
  const enLeft = (x) => (String(x).match(/\b(?:the|of|and|to|in|for|you|your|with|at|is|on|from|by|it|that|this|are|be|its|their|they|more|when)\b/gi) || []).length;
  const lci = () => { if (!LCI) { LCI = new Map(); for (const [k, v] of Object.entries(PL)) if (typeof v === "string" && k.length > 2) { const lk = k.toLowerCase(); if (!LCI.has(lk)) LCI.set(lk, v); } } return LCI; };
  function around(t) {
    if (/[A-Z]{3}/.test(t) && t === t.toUpperCase() && /^[^a-z]+$/.test(t)) {
      const m0 = t.match(/^([^\p{L}]*)(.+?)([^\p{L}]*)$/u), k = m0[2].toLowerCase();
      const v = lci().get(k) ?? lci().get(k.replace(/^the /, "")) ?? tr0(k.replace(/(^|\s)\S/g, (c) => c.toUpperCase()));
      if (v) return m0[1] + v.toLocaleUpperCase("pl") + m0[3];
    }
    let m = t.match(/^(.+?)(\s*(?:×\s?\d+|x\d+|\d+\s?\/\s?\d+|\(([^()]+)\)| \+\d+))$/);   // [plitems] " +3": forge-improved gear
    if (m) {
      const h = tr0(m[1]), inner = m[3] != null ? tr0(m[3]) : null;
      if (h != null || inner != null) return (h ?? m[1]) + (inner != null ? m[2].replace(m[3], inner) : m[2]);
    }
    if (t.includes(" + ")) { const p = t.split(" + "), q = p.map((x) => tr0(x)); if (q.every((x) => x != null)) return q.join(" + "); }   // [plitems] "Iron Sword + Hide Shield": what you wear, side by side
    m = t.match(/^([^:]{1,40}): (.+)$/s);
    if (m) { const b = tr0(m[2]); if (b != null) return (tr0(m[1]) ?? m[1]) + ": " + b; }
    m = t.match(/^[Tt]he (.+)$/);
    if (m) { const v = PL[m[1]] ?? ST.ex[m[1]] ?? PL["The " + m[1]] ?? PL["the " + m[1]]; if (v != null) return v; }
    return null;
  }
  /* [plfinal] the same line with a different icon: icons (private-use glyphs) get swapped over time ("Area → \ue12f Docks"
     where the dictionary still has "Area →  Docks"), so on a miss the line is looked up without its icons and they go back in */
  const PUA = /[\uE000-\uF8FF]/g, noIcon = (x) => x.replace(PUA, "").replace(/\s+/g, " ").trim();
  let ICONLESS = null;
  function iconless(t) {
    if (!/[\uE000-\uF8FF]|\s{2}/.test(t) || t.length < 8) return null;
    if (!ICONLESS) { ICONLESS = new Map(); for (const k of Object.keys(PL)) if (k.length >= 8 && typeof PL[k] === "string") { const n = noIcon(k); if (!ICONLESS.has(n)) ICONLESS.set(n, k); } }
    const k = ICONLESS.get(noIcon(t)); if (k == null || k === t) return null;
    const icons = t.match(PUA) || [];
    let v = PL[k], i = 0;
    v = v.replace(PUA, (c) => (i < icons.length ? icons[i++] : c));   // the old icon spots get the new icons
    while (i < icons.length && /\s{2}/.test(v)) v = v.replace(/\s{2}/, ` ${icons[i++]} `);   // an icon that was missing: where the gap is
    if (i < icons.length && /^[\uE000-\uF8FF]/.test(t)) v = icons[i++] + " " + v;   // [qatext4] an icon in front that the dictionary line never had
    if (i < icons.length && /[\uE000-\uF8FF]$/.test(t)) v = v + " " + icons[i++];
    return v;
  }
  function tr0(t) {
    if (cache.has(t)) return cache.get(t);
    let out = PL[t] ?? ST.ex[t] ?? iconless(t) ?? null;
    if (out == null && / \+\d+$/.test(t)) { const mq = t.match(/^(.+?) (\+\d+)$/), b = tr0(mq[1]); if (b != null && b !== mq[1]) out = b + " " + mq[2]; }   // [plitems] forge-improved gear "Iron Sword +3": the name, then the +3 (before any pattern can grab the name)
    if (out == null) {
      let a = pat(t); if (a === t) a = null;   // [pl-sweep] a pattern that gives the line back unchanged didn't translate it
      /* [pl-sweep] several sentences: also try each on its own (a line-wide regex can swallow the first one); keep whichever leaves less English */
      const b = SPLIT.test(t) && /[a-z]{2} [a-z\d]/i.test(t) ? story(t) : null;
      out = a != null && b != null ? (enLeft(b) < enLeft(a) ? b : a) : a ?? b;
    }
    if (out == null && t.includes(" · ") && /[a-z]{2} [a-z\d]/i.test(t)) out = sentence(t);   // [plfinal] a pattern for the whole "a · b · c" line wins over piece by piece
    if (t.includes(" · ") && (out == null || enLeft(out) > 0)) { const parts = t.split(" · "), tp = parts.map((p) => tr0(p) ?? p); if (tp.some((p, i) => p !== parts[i])) { const pw = tp.join(" · "); if (out == null || enLeft(pw) < enLeft(out)) out = pw; } }   // [plitems] piece by piece, when a pattern for the whole line left more English ("<a quest item's story> · 2 wt")
    if (out == null && /[a-z]{2} [a-z\d]/i.test(t)) out = story(t);
    if ((out == null || out === t) && t.length < 120 && !BUSY.has(t)) { BUSY.add(t); try { out = around(t) ?? out; } finally { BUSY.delete(t); } }
    if (cache.size > 20000) cache.clear(); cache.set(t, out);
    return out;
  }
  function textNode(n) {
    const v = n.nodeValue; if (!v || done.get(n) === v) return;
    const t = v.trim(); if (t.length < 2) return;
    const r = tr(t); if (r == null) return;
    const nv = v.replace(t, r); done.set(n, nv); n.nodeValue = nv;
  }
  const ATTRS = ["placeholder", "aria-label", "title"];
  function el(e) { for (const a of ATTRS) { const v = e.getAttribute?.(a); if (v) { const r = tr(v.trim()); if (r != null && r !== v) e.setAttribute(a, r); } } }
  function walk(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1 || root.closest?.("script,style")) return;
    el(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else if (n.tagName !== "SCRIPT" && n.tagName !== "STYLE") el(n); }
  }
  /* canvas text: fillText/strokeText/measureText swap English for Polish while Polish is on (same dictionary, own cache) */
  const CV = new Map();
  const cvText = (x) => {
    if (typeof x !== "string" || x.length < 2 || !/[A-Za-z]{2}/.test(x)) return x;
    let r = CV.get(x);
    if (r === undefined) {
      const t = x.trim(), q = tr2(t);
      r = q == null ? null : x.replace(t, q);
      if (CV.size > 20000) CV.clear();
      CV.set(x, r);
    }
    return r == null ? x : fin(r);
  };
  function hookCanvas() {
    const C = typeof CanvasRenderingContext2D !== "undefined" ? CanvasRenderingContext2D.prototype : null;
    if (!C || C.__i18n) return;
    C.__i18n = true;
    for (const k of ["fillText", "strokeText", "measureText"]) {
      const f = C[k]; if (typeof f !== "function") continue;
      C[k] = function (text, ...a) { return f.call(this, cvText(text), ...a); };
    }
  }
  /* new nodes are gathered per observer callback, deduped (a node inside an added node is walked once) and done before paint */
  function onMut(ms) {
    let added = null;
    for (const m of ms) {
      if (m.type === "characterData") textNode(m.target);
      else if (m.type === "attributes") el(m.target);
      else for (const n of m.addedNodes) (added ||= new Set()).add(n);
    }
    if (!added) return;
    for (const n of added) {
      if (!n.isConnected) continue;
      let p = n.parentNode, inside = false;
      while (p && p !== document.body) { if (added.has(p)) { inside = true; break; } p = p.parentNode; }
      if (!inside) walk(n);
    }
  }
  function start() {
    if (lang() !== "pl" || typeof document === "undefined" || typeof MutationObserver === "undefined") return;
    document.documentElement.lang = "pl";
    hookCanvas();
    const go = () => {
      walk(document.body);
      new MutationObserver(onMut).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    };
    if (document.body) go(); else addEventListener("DOMContentLoaded", go);
  }
  /* Settings → Language. seg is the settings screen's button-row helper. */
  const settingRow = (seg) => `<div class="setrow a11y-col"><span>Language</span>${seg("lang", [["auto", "Automatic"], ["en", "English"], ["pl", "Polski"]], pref())}</div>`;
  function setPref(k, v) {
    if (k !== "lang") return false;
    try { const p = JSON.parse(localStorage.getItem(KEY) || "{}"); p.lang = v; localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked */ }
    try { window.__ui?.save?.(); if (window.__dbg?.save?.() && !document.querySelector("#title")) sessionStorage.setItem("rotn_open", "settings"); } catch { /* fine */ }
    location.reload();
    return true;
  }
  /* text built in code, translated at the source: t("Siege of {place}", { place }). Needed where the on-screen swap can't
     reach (canvas labels, journal lines) or where names sit inside a sentence. {x:lc} lowercases the value. String values
     under the keys foe, kind, title, phase and game (dragon kinds, titles…) are translated too. Unknown text stays English. */
  const TPL = {};
  const TKEYS = new Set(["foe", "kind", "title", "phase", "game"]);
  let LANG = null;
  const cur = () => LANG || (LANG = lang());
  function t(en, v) {
    const pl = cur() === "pl", src = (pl && TPL[en]) || en;
    if (!v) return pl ? fin(src) : src;
    const out = fill(src, (k) => {
      if (!(k in v)) return undefined;
      let x = v[k];
      if (pl && typeof x === "string" && TKEYS.has(k)) x = TPL[x] ?? PL[x] ?? x;   // names of things, never player or place names
      return String(x ?? "");
    });
    return pl ? fin(out) : out;
  }
  /* other modules' lists: tpl for t(), exact for text that shows up on screen as it is (perk names, titles) */
  function add(tpl, exact, pats) { ICONLESS = null; Object.assign(TPL, tpl || {}); Object.assign(PL, exact || {}); if (LCI && exact) for (const [k, v] of Object.entries(exact)) if (typeof v === "string" && k.length > 2) LCI.set(k.toLowerCase(), v); if (pats?.length) { ST.pats.push(...pats); STP = null; } cache.clear(); CV.clear(); }
  /* story patterns from a module loaded after this file: I18N.pats([["You give {item} to {name}.", "Dajesz {item} postaci {name}."]]) */
  const pats = (list) => add(null, null, list);

  /* names of things from data tables, by kind and id. Kinds: item, gear, foe, place, npc, perk, spell, skill, shout, quest, book,
     recipe, ingredient, effect, follower (any other word works too). Unknown → the dictionary for the English → English. */
  const NAMES = {};
  function names(kind, map) { Object.assign((NAMES[kind] ||= {}), map || {}); }
  function name(kind, id, en) {
    if (cur() !== "pl") return en ?? id;
    const hit = NAMES[kind]?.[id];
    if (hit != null) return fin(hit);
    if (en == null) return id;
    if (kind === "skill" && SKILLS[en]) return SKILLS[en];
    return fin(PL[en] ?? TPL[en] ?? tr0(en) ?? en);
  }
  /* glossary (i18n_glossary.js): official Polish Skyrim names, read by the dictionary when nothing else has the word */
  if (typeof I18N_GLOSSARY !== "undefined") for (const [sn, sec] of Object.entries(I18N_GLOSSARY)) if (!(I18N_GLOSSARY._noDict || []).includes(sn) && sn[0] !== "_") for (const [k, v] of Object.entries(sec)) if (typeof v === "string" && v !== k && !(k in PL)) PL[k] = v;

  // ---------------------------------------------------------------- great world events (greatevents.js)
  add({
    // names and kinds
    "{foe} attacks {place}": "{foe} atakuje {place}", "Daedric rift at {place}": "Daedryczna wyrwa: {place}", "Siege of {place}": "Oblężenie: {place}",
    "The great fair in {place}": "Wielki jarmark: {place}", "Dragon assault": "Atak smoka", "Daedric rift": "Daedryczna wyrwa", Siege: "Oblężenie", "Town fair": "Jarmark",
    Dragon: "Smok", "Frost Dragon": "Mroźny smok", "Blood Dragon": "Krwawy smok", "Elder Dragon": "Starszy smok",
    // phases
    "It circles and burns": "Krąży i pali", "It lands in the streets": "Ląduje na ulicach", "Wounded and furious": "Ranny i wściekły",
    "Daedra pour out": "Wylewają się daedry", "The Dremora guard": "Strażnik dremora", "The Rift Lord": "Władca Wyrwy",
    "Raiders at the walls": "Bandyci pod murami", "The battering ram": "Taran", "The warlord": "Herszt",
    "{foe} over {place}": "{foe} nad {place}", "{foe} in the streets": "{foe} na ulicach", "Wounded {foe:lc}": "Ranny {foe:lc}",
    "Scamps and atronachs": "Skampy i atronachy", "Dremora Markynaz, Rift Lord": "Dremora Markynaz, Władca Wyrwy", "Bandit raiders": "Bandyci szturmowi",
    "Ram crew and their guards": "Obsługa tarana i straż", "{foe}, bandit warlord": "{foe}, herszt bandytów",
    "The {foe:lc} sweeps low over the roofs, breathing fire.": "{foe} przelatuje nisko nad dachami, ziejąc ogniem.",
    "The {foe:lc} sweeps low over the roofs, breathing frost.": "{foe} przelatuje nisko nad dachami, ziejąc mrozem.",
    "It crashes down in the market of {place}, tail smashing stalls.": "Spada na targ w {place}, ogonem miażdżąc stragany.",
    "Bleeding and furious, it fights for its life.": "Krwawiący i wściekły, walczy o życie.",
    "Scamps and flame atronachs spill from the crackling rift.": "Z trzeszczącej wyrwy wysypują się skampy i ogniste atronachy.",
    "A Dremora officer steps through and raises a burning blade.": "Oficer dremora przechodzi przez wyrwę i unosi płonące ostrze.",
    "The Rift Lord himself comes to hold the tear open.": "Sam Władca Wyrwy przybywa, by utrzymać ją otwartą.",
    "Bandits with ladders swarm the walls of {place}.": "Bandyci z drabinami obsiadają mury miasta {place}.",
    "A battering ram thunders against the gate. Its guards won't let you near.": "Taran grzmi o bramę. Jego straż nie daje ci podejść.",
    "{foe} rides in to finish the job.": "{foe} nadjeżdża, by dokończyć dzieła.",
    // charges
    "There's nothing to fight right now.": "Teraz nie ma z czym walczyć.", "{kind} at {place} starts in {time}. Get ready.": "{kind} ({place}) zaczyna się za {time}. Przygotuj się.",
    "The fight is at {place}. Get there first.": "Walka toczy się w: {place}. Najpierw tam dotrzyj.",
    "The {foe:lc} is already dead. Claim your share.": "{foe} już nie żyje. Odbierz swoją część.", "The rift is already sealed. Claim your share.": "Wyrwa jest już zamknięta. Odbierz swoją część.",
    "The siege is already broken. Claim your share.": "Oblężenie jest już przełamane. Odbierz swoją część.",
    "In a party only your leader starts each charge. Stay close to them and you fight beside them.": "W drużynie tylko przywódca zaczyna każdą szarżę. Trzymaj się blisko, a walczysz u jego boku.",
    "Catch your breath: you can charge again in {n} s.": "Złap oddech: możesz znów szarżować za {n} s.",
    "You're too badly hurt to charge in. Heal up first (rest, a potion or a spell).": "Jesteś zbyt ciężko ranny, by szarżować. Najpierw się wylecz (odpoczynek, mikstura albo zaklęcie).",
    "({n} of your party beside you)": "({n} z twojej drużyny obok ciebie)", "You land the killing blow! The {foe:lc} crashes down in {place}.": "Zadajesz śmiertelny cios! {foe} pada martwy w {place}.",
    "The Rift Lord falls and the rift snaps shut with a thunderclap!": "Władca Wyrwy pada, a wyrwa zatrzaskuje się z hukiem!",
    "{foe} falls and the bandit army breaks and runs!": "{foe} pada, a armia bandytów rozpierzcha się!", "You're dragged down. Others will have to carry on.": "Powalają cię. Inni muszą walczyć dalej.",
    "+{pts} to the fight{who}.": "+{pts} do walki{who}.", "Charge landed": "Szarża udana", Victory: "Zwycięstwo", "Victory!": "Zwycięstwo!",
    // the fair
    "Archery butts": "Strzelanie do tarczy", "Three arrows at the straw target.": "Trzy strzały do słomianej tarczy.", "Arm wrestling": "Siłowanie na rękę",
    "Best of three against the town's strongest.": "Do dwóch wygranych z najsilniejszym w mieście.", "Drinking contest": "Konkurs picia",
    "Mead, then more mead. Last one standing wins.": "Miód, potem jeszcze więcej miodu. Wygrywa ten, kto ustoi.", "The lucky wheel": "Koło fortuny", "10 gold a spin. Pure luck.": "10 złota za obrót. Czyste szczęście.",
    "The fair opens in {time}.": "Jarmark otwiera się za {time}.", "There's no fair on right now.": "Teraz nie ma jarmarku.", "No such game.": "Nie ma takiej gry.", "The fair is in {place}.": "Jarmark jest w: {place}.",
    "You've had your {n} goes at the {game:lc}. Try another game.": "Wykorzystałeś już {n} podejścia w grze „{game}”. Spróbuj innej.",
    "Three in the gold! The crowd roars.": "Trzy w dziesiątkę! Tłum ryczy.", "{hits} of 3 on the target.": "{hits} z 3 w tarczy.", "All three wide. The children laugh.": "Wszystkie trzy obok. Dzieci się śmieją.",
    "You slam their arm to the table!": "Przygniatasz jego rękę do stołu!", "They pin you, but buy you a drink for trying.": "Przegrywasz, ale stawiają ci kufel za odwagę.",
    "Your rival slides under the table. You're still standing!": "Rywal ląduje pod stołem. Ty wciąż stoisz!", "The room spins. You wake up under a bench.": "Sala wiruje. Budzisz się pod ławą.",
    "A spin costs 10 gold.": "Obrót kosztuje 10 złota.", "Jackpot! 60 gold!": "Główna wygrana! 60 złota!", "A small win: 15 gold.": "Mała wygrana: 15 złota.", "Nothing this time. Still, the wheel is fun.": "Tym razem nic. Ale koło i tak bawi.",
    "{game}: {text} (+{pts} {pt}, {all} in all)": "{game}: {text} (+{pts} {pt}, razem {all})", point: "pkt", points: "pkt",
    "A prize is waiting at the prize stall.": "Na stoisku z nagrodami czeka nagroda.", "The prize stall has packed up.": "Stoisko z nagrodami jest już zwinięte.", "Nothing to collect.": "Nie ma czego odebrać.",
    "You need {n} points for that prize.": "Na tę nagrodę potrzebujesz {n} pkt.", "You've already collected that prize.": "Tę nagrodę już odebrałeś.", "Prize: {list}.": "Nagroda: {list}.",
    "Two healing potions and 60 gold": "Dwie mikstury leczenia i 60 złota", "A sapphire and 120 gold": "Szafir i 120 złota", "A flawless ruby, 250 gold and the title Fair Champion": "Doskonały rubin, 250 złota i tytuł Mistrz Jarmarku",
    // rewards and what's left behind
    "{n} gold": "{n} złota", "the title {title}": "tytuł {title}", "{place} is saved.": "{place} ocalone.", "The rift at {place} is sealed.": "Wyrwa ({place}) zamknięta.",
    "The siege of {place} is broken.": "Oblężenie ({place}) przełamane.", "The {foe:lc} burned {place} and flew off.": "{foe} spalił {place} i odleciał.",
    "The rift at {place} stayed open.": "Wyrwa ({place}) pozostała otwarta.", "The bandits plundered {place}.": "Bandyci splądrowali {place}.",
    "{head} You did {pct}% of a fair share. Your reward: {list}.": "{head} Zrobiłeś {pct}% uczciwej części. Twoja nagroda: {list}.",
    "{place} is clearing the rubble after the dragon ({pct}% rebuilt). Timber is dear: shops 5% dearer.": "{place} uprząta gruzy po smoku (odbudowa {pct}%). Drewno jest drogie: sklepy o 5% droższe.",
    "{place} was burned by a dragon and is rebuilding ({pct}%). Shops there are up to 20% dearer until it's done.": "{place} spalone przez smoka, trwa odbudowa ({pct}%). Sklepy są tam do 20% droższe, dopóki nie skończą.",
    "The rift scar at {place} is fading.": "Blizna po wyrwie ({place}) blednie.", "Daedra still lurk around {place}. Traders in {hold} charge 10% more.": "Wokół {place} wciąż czają się daedry. Kupcy w krainie {hold} biorą 10% więcej.",
    "The Jarl of {hold} thanks the siege breakers: shops in the hold are 5% cheaper (10% if you fought).": "Jarl krainy {hold} dziękuje obrońcom: sklepy w krainie są o 5% tańsze (10%, jeśli walczyłeś).",
    "{place} was plundered by bandits. Shops in {hold} are 15% dearer.": "{place} splądrowane przez bandytów. Sklepy w krainie {hold} są o 15% droższe.",
    "Rebuilding {pct}%": "Odbudowa {pct}%",
    // times
    "Opens in": "Otwarcie za", "Starts in": "Start za", "Closes in": "Zamknięcie za", "Time left": "Pozostało", "{d}d {h}h": "{d} d {h} godz.", "{h}h {m}m": "{h} godz. {m} min", "{n} min": "{n} min",
    // banner and sheet
    Claim: "Odbierz", Go: "Idź", Ready: "Gotowe", Play: "Graj", Open: "Otwórz", "With leader": "Z przywódcą", " Fight": " Walcz",
    "Games, prizes, shops 25% off": "Gry, nagrody, sklepy 25% taniej", "your points {n}": "twoje punkty: {n}", "Beaten!": "Wygrana!", "{n} fought": "walczyło: {n}",
    "At {where} · gather there": "Miejsce: {where} · zbierzcie się tam", "{phase} · {n} fighting": "{phase} · walczy: {n}",
    "Coming soon": "Wkrótce", "Great world event": "Wielkie wydarzenie", "{name}: over, your reward is waiting": "{name}: koniec, czeka twoja nagroda",
    "Your points: <b>{n}</b>. Shops in {place} are {pct}% off while the fair lasts.": "Twoje punkty: <b>{n}</b>. Sklepy w {place} są o {pct}% tańsze, dopóki trwa jarmark.",
    "{left} of {tries} left": "zostało {left} z {tries}", Done: "Zrobione", "Prize stall": "Stoisko z nagrodami", "{n} points": "{n} pkt", Taken: "Odebrane", Collect: "Odbierz",
    "Travel to {place}": "Idź do: {place}", "{n} hero": "bohaterów: {n}", "{n} heroes": "bohaterów: {n}", "your share {pct}% of a fair share": "twój udział: {pct}% uczciwej części",
    "Victory! Everyone who fought can claim a share.": "Zwycięstwo! Każdy, kto walczył, może odebrać swoją część.", "It begins in {time}. Gather at {place}.": "Zaczyna się za {time}. Zbierzcie się w: {place}.",
    "In a party, your leader starts each charge. Stay close to them and you fight beside them.": "W drużynie każdą szarżę zaczyna przywódca. Trzymaj się blisko, a walczysz u jego boku.",
    "Catch your breath ({n} s)": "Złap oddech ({n} s)", " Charge: {phase}": " Szarża: {phase}", "Fighting with you: {names}": "Walczą z tobą: {names}",
    "Claim your reward": "Odbierz nagrodę", Over: "Koniec", "everyone in the North sees this": "widzi to cała Północ", "How it works": "Jak to działa", Close: "Zamknij",
    "Nothing to claim yet.": "Na razie nie ma czego odebrać.", "{icon} {name} struck the final blow: {what}!": "{icon} {name} zadał ostatni cios: {what}!",
    "the {foe:lc} over {place} is dead": "{foe} nad {place} nie żyje", "the rift at {place} is sealed": "wyrwa ({place}) zamknięta", "the siege of {place} is broken": "oblężenie ({place}) przełamane",
    "{name}: it starts in {time}.": "{name}: zaczyna się za {time}.", "{name} has opened: games, prizes and cheap shops!": "{name}: otwarte! Gry, nagrody i tanie sklepy!", "{name}! Everyone to {place}!": "{name}! Wszyscy do: {place}!",
    // how it works
    "The dragon attacks in three phases: it circles and burns, lands in the streets, then fights on wounded. Go to the town and charge in: each charge is a short fight, and everything you do wears it down for everyone. The more heroes join, the tougher it gets. In a party, the leader starts each charge and members close by fight beside them. Kill it before time runs out or the town burns and has to rebuild for 3 days. Your reward depends on your share: gold, dragon bones and scales, its soul, and the title Firebreaker if you did at least half a fair share.":
      "Smok atakuje w trzech fazach: krąży i pali, ląduje na ulicach, a potem walczy ranny. Idź do miasta i szarżuj: każda szarża to krótka walka, a wszystko, co zrobisz, osłabia go dla wszystkich. Im więcej bohaterów, tym jest silniejszy. W drużynie każdą szarżę zaczyna przywódca, a członkowie w pobliżu walczą u jego boku. Zabij go, zanim minie czas, inaczej miasto spłonie i będzie się odbudowywać 3 dni. Nagroda zależy od twojego udziału: złoto, smocze kości i łuski, jego dusza oraz tytuł Pogromca Ognia, jeśli zrobiłeś co najmniej połowę uczciwej części.",
    "A rift to Oblivion has torn open. First Daedra spill out, then a Dremora guard holds the tear, then the Rift Lord himself. Each charge is a short fight that counts for everyone. Seal it in time and those who fought share sigil stones, daedra hearts and gold (title Riftsealer). Left open, Daedra scare off traders in the hold for a day.":
      "Otworzyła się wyrwa do Otchłani. Najpierw wysypują się daedry, potem wyrwy pilnuje strażnik dremora, a na końcu sam Władca Wyrwy. Każda szarża to krótka walka, która liczy się dla wszystkich. Zamknij ją na czas, a walczący podzielą się kamieniami pieczęci, sercami daedry i złotem (tytuł Pieczętujący Wyrwy). Jeśli zostanie otwarta, daedry na dzień odstraszą kupców w krainie.",
    "A bandit army is besieging the town: raiders at the walls, then the battering ram, then the warlord. Each charge is a short fight that counts for everyone. Break the siege and the Jarl lowers prices in the hold for a day (more for those who fought) and pays out gems and gold (title Siegebreaker). Fail and the hold is plundered: shops are dearer for two days.":
      "Armia bandytów oblega miasto: najpierw szturm na mury, potem taran, a na końcu herszt. Każda szarża to krótka walka, która liczy się dla wszystkich. Przełam oblężenie, a jarl na dzień obniży ceny w krainie (bardziej dla walczących) i wypłaci klejnoty i złoto (tytuł Pogromca Oblężeń). Jeśli się nie uda, kraina zostanie splądrowana: sklepy będą droższe przez dwa dni.",
    "A great fair: four games (each {tries} goes), points add up to prizes at the prize stall, and every shop in town is 25% off while the fair lasts.":
      "Wielki jarmark: cztery gry (w każdej {tries} podejścia), punkty zamieniasz na nagrody na stoisku, a każdy sklep w mieście jest 25% tańszy, dopóki trwa jarmark.",
  }, {
    // titles (saved in English, shown as they are)
    Firebreaker: "Pogromca Ognia", Riftsealer: "Pieczętujący Wyrwy", Siegebreaker: "Pogromca Oblężeń", "Fair Champion": "Mistrz Jarmarku",
    // perks
    Dragonward: "Smocza Osłona", "Rift Warden": "Strażnik Wyrw", "Siege Breaker": "Łamacz Oblężeń", Fairgoer: "Bywalec Jarmarków", "Hero of the Hour": "Bohater Chwili",
    "You've learned to take a dragon's charge: dragons hit you 10% softer, and your charges against a dragon attacking a town count 20% more.": "Umiesz przyjąć szarżę smoka: smoki biją cię o 10% słabiej, a twoje szarże na smoka atakującego miasto liczą się o 20% bardziej.",
    "After every charge in a great world event you catch your breath and heal 20% of your health, and your charges at a Daedric rift count 20% more.": "Po każdej szarży w wielkim wydarzeniu łapiesz oddech i leczysz 20% zdrowia, a twoje szarże przy daedrycznej wyrwie liczą się o 20% bardziej.",
    "Bandit raiders, ram crews and warlords take 15% more damage from you, and your charges against a siege count 20% more.": "Bandyci szturmowi, obsługa taranów i hersztowie dostają od ciebie o 15% więcej obrażeń, a twoje szarże przeciw oblężeniu liczą się o 20% bardziej.",
    "At a town fair the shops sell to you another 10% cheaper, and every fair game gives you 1 more point.": "Na jarmarku sklepy sprzedają ci o kolejne 10% taniej, a każda gra daje ci 1 punkt więcej.",
    "Rewards from great world events and fair prizes pay you 20% more gold.": "Nagrody z wielkich wydarzeń i jarmarków dają ci o 20% więcej złota.",
  });

  if (typeof window !== "undefined" && typeof document !== "undefined") start();
  /* [perf] for the i18n_names_* loaders at startup: in Polish the full translator, in English only the exact dictionary
     (nobody reads these Polish names until the language is switched, and switching reloads the game) */
  const trLoad = (en) => (lang() === "pl" ? tr(en) : PL[en] ?? null);
  return { lang, tr, trLoad, t, add, settingRow, pref: setPref, PL, SKILLS, story, plural, setSex, sex, name, names, NAMES, fin, canvas: cvText, _mut: onMut, pats, cases, CASES, placeCase };
})();
