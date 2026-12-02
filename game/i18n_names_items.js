/* i18n_names_items.js: Polish names of items (gear by material, weapons, jewellery, potions, ingredients, food, books, keys
   to treasure). Loaded right AFTER i18n.js. Also defines I18N_NAMES_PUT, the helper every i18n_names_*.js file uses:
     I18N_NAMES_PUT(kind, { "English name": "Polska nazwa" }, { force, src })
   - adds the names to the on-screen dictionary, filling gaps only (force: true = the official name wins over older lines);
   - registers them for I18N.name(kind, id, english) by id too, read from src (D.ITEMS, WORLD.places…).
   Gear that isn't listed gets a name built from its material and piece (gearName below): the material adjective agrees
   with the noun (żelazny miecz, żelazna zbroja, żelazne buty), from I18N_GLOSSARY._materialAdj. */
var I18N_NAMES_PUT = (kind, map, o = {}) => {
  if (typeof I18N === "undefined") return;
  const add = {};
  /* [perf] in English nobody reads these lines yet: an exact-dictionary check is enough there (the full translator runs
     every pattern for each of ~1100 names, ~1 s on a slow phone). In Polish keep the full check. */
  const en0 = !(I18N.lang && I18N.lang() === "pl"), has = (en) => (I18N.trLoad || I18N.tr)(en) != null;
  for (const [en, pl] of Object.entries(map)) if (pl && (o.force || !has(en))) add[en] = pl;
  I18N.add(null, add);
  const byId = {};
  const src = o.src && typeof o.src === "object" ? o.src : null;
  if (src) for (const [id, x] of Object.entries(src)) {
    const en = typeof x === "string" ? x : x && (x.name || x.n);
    if (en && en in map) byId[id] = (en0 ? I18N.PL[en] : I18N.tr(en)) ?? map[en];
  }
  for (const en of Object.keys(map)) byId[en] = (en0 ? I18N.PL[en] : I18N.tr(en)) ?? map[en];
  I18N.names(kind, byId);
};

const I18N_NAMES_ITEMS = (() => {
  const G = typeof I18N_GLOSSARY !== "undefined" ? I18N_GLOSSARY._materialAdj || {} : {};
  /* pieces: [noun, gender] m = masculine, f = feminine, n = neuter, p = plural */
  const PIECE = {
    Sword: ["miecz", "m"], Dagger: ["sztylet", "m"], "War Axe": ["topór bojowy", "m"], Greatsword: ["miecz dwuręczny", "m"], Battleaxe: ["topór dwuręczny", "m"],
    Mace: ["buzdygan", "m"], Warhammer: ["młot bojowy", "m"], Spear: ["włócznia", "f"], Bow: ["łuk", "m"], Longbow: ["długi łuk", "m"], Crossbow: ["kusza", "f"],
    Arrow: ["strzała", "f"], Bolt: ["bełt", "m"], Shield: ["tarcza", "f"], Helmet: ["hełm", "m"], Helm: ["hełm", "m"], Armor: ["zbroja", "f"], Armour: ["zbroja", "f"],
    Cuirass: ["napierśnik", "m"], Gauntlets: ["rękawice", "p"], Gloves: ["rękawice", "p"], Bracers: ["karwasze", "p"], Boots: ["buty", "p"], Ring: ["pierścień", "m"],
    Necklace: ["naszyjnik", "m"], Amulet: ["amulet", "m"], Circlet: ["diadem", "m"], Coif: ["kaptur", "m"], Hood: ["kaptur", "m"], Robes: ["szaty", "p"], Cloak: ["płaszcz", "m"],
    Mask: ["maska", "f"], Hauberk: ["kolczuga", "f"], Mail: ["kolczuga", "f"], Staff: ["kostur", "m"], Pickaxe: ["kilof", "m"], "Skinning Knife": ["nóż do skórowania", "m"],
  };
  const WEIGHT = { Light: ["lekki", "lekka", "lekkie", "lekkie"], Heavy: ["ciężki", "ciężka", "ciężkie", "ciężkie"], Enhanced: ["ulepszony", "ulepszona", "ulepszone", "ulepszone"] };
  const GEM = { Ruby: "rubinem", Sapphire: "szafirem", Emerald: "szmaragdem", Diamond: "diamentem", Garnet: "granatem", Amethyst: "ametystem", Pearl: "perłą" };
  const GI = { m: 0, f: 1, n: 2, p: 3 };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const MATS = Object.keys(G).sort((a, b) => b.length - a.length);
  const PIECES = Object.keys(PIECE).sort((a, b) => b.length - a.length);
  /* "Gold Ruby Necklace", "Skyforge Steel Greatsword", "Stalhrim Light Armor", "Enhanced Dwarven Crossbow" → Polish, or null */
  function gearName(en) {
    let rest = String(en || "").trim(), enh = false;
    if (rest.startsWith("Enhanced ")) { enh = true; rest = rest.slice(9); }
    const mats = [];
    for (let guard = 0; guard < 3; guard++) { const m = MATS.find((k) => rest === k || rest.startsWith(k + " ")); if (!m) break; mats.push(m); rest = rest.slice(m.length).trim(); }
    let wt = null; const w = rest.match(/^(Light|Heavy) /); if (w) { wt = w[1]; rest = rest.slice(w[0].length); }
    let gem = null; const g = rest.match(/^(Ruby|Sapphire|Emerald|Diamond|Garnet|Amethyst|Pearl) /); if (g) { gem = g[1]; rest = rest.slice(g[0].length); }
    const piece = PIECES.find((k) => rest === k);
    if (!piece || (!mats.length && !enh && !wt)) return null;
    const [noun, gd] = PIECE[piece], gi = GI[gd];
    const adj = [], post = [];
    if (enh) adj.push(WEIGHT.Enhanced[gi]);
    for (const m of mats) { const a = G[m]; if (Array.isArray(a)) adj.push(a[gi].toLowerCase()); else if (a && a.post) post.push(a.post); }
    if (wt) adj.push(WEIGHT[wt][gi]);
    if (gem) post.push((gem === "Emerald" ? "ze " : "z ") + GEM[gem]);   // "ze szmaragdem"
    // "Skyforge Steel": the material phrase goes after, the metal stays an adjective (stalowy miecz z Podniebnej Kuźni)
    return cap([...adj, noun, ...post].join(" ").replace(/\s+/g, " "));
  }

  const ITEMS = {
    // weapons and gear the material rule can't build
    "Hunting Bow": "Łuk myśliwski", "Long Bow": "Długi łuk", Crossbow: "Kusza", "Novice Robes": "Szaty nowicjusza", "Fur Cloak": "Futrzany płaszcz",
    "Chainmail Hauberk": "Kolczuga", "Ebony Mail": "Ebonowa kolczuga", "Wooden Mask": "Drewniana maska", "Imperial Officer's Helmet": "Hełm cesarskiego oficera",
    "Stormcloak Officer Armor": "Zbroja oficera Gromowładnych", "Thieves Guild Armor": "Zbroja Gildii Złodziei", "Nightingale Armor": "Zbroja Słowika",
    "Nightingale Blade": "Ostrze Słowika", "Shrouded Armor": "Zbroja Całunu", "Blade of Woe": "Ostrze Niedoli", "Arch-Mage's Robes": "Szaty arcymaga",
    "Miraak's Robes": "Szaty Miraaka", "Miraak's Sword": "Miecz Miraaka", Wuuthrad: "Wuuthrad", Volendrung: "Volendrung", Dawnbreaker: "Łamacz Świtu",
    "Mehrunes' Razor": "Brzytwa Mehrunesa", "Mace of Molag Bal": "Buzdygan Molag Bala", "Ebony Blade": "Ebonowe Ostrze", "Savior's Hide": "Skóra Zbawiciela",
    "Sanguine Rose": "Róża Sanguine'a", Wabbajack: "Wabbajack", "Azura's Star": "Gwiazda Azury", "Oghma Infinium": "Oghma Infinium", "Black Book: Epistolary Acumen": "Czarna księga: Epistolarny spryt",
    Konahrik: "Konahrik", "Konahrik's wrath": "Gniew Konahrika", "Mask of Krosis": "Maska Krosisa", "Mask of Hevnoraak": "Maska Hevnoraaka", "Mask of Morokei": "Maska Morokeia",
    "Mask of Nahkriin": "Maska Nahkriina", "Mask of Otar": "Maska Otara", "Mask of Rahgot": "Maska Rahgota", "Mask of Vokun": "Maska Vokuna", "Mask of Volsung": "Maska Volsunga",
    "Embershard Cleaver": "Tasak z Żarzącego Okruchu", "Swindler's Quiet Boots": "Ciche buty Szulera", "Pinewatch Lockfingers": "Wytrychowe rękawice z Sosnowej Strażnicy",
    "Wolfskull Circlet": "Diadem z Wilczego Czerepu", "Mzulft Steambow": "Parowy łuk z Mzulft", "Raldbthar Cog-Shield": "Zębata tarcza z Raldbthar",
    "Alftand Steamfists": "Parowe pięści z Alftand", "Ustengrav Mourning Blade": "Żałobne ostrze z Ustengrav", "Saarthal Ward-Bracers": "Ochronne karwasze z Saarthal",
    "Harbinger's Old Mail": "Stara kolczuga Zwiastuna", "Forelhost Siege-Axe": "Oblężniczy topór z Forelhost", "Bloodlet Gloves": "Rękawice z Tronu Upustu Krwi",
    "Briar-Wood Longbow": "Długi łuk z cierniowego drewna", "Volunruud Grave-Boots": "Grobowe buty z Volunruud", "Valtheim Toll-Blade": "Ostrze myta z Valtheim",
    "Ragnvald Stalker's Boots": "Buty tropiciela z Ragnvald", "Folgunthur Ivory Helm": "Kościany hełm z Folgunthur", "Gauldur Amulet": "Amulet Gauldura",
    "Amulet of Articulation": "Amulet elokwencji", "Ring of the Erudite": "Pierścień erudyty", "Ring of the Hunt": "Pierścień łowów",
    "Hunting Bow of Shocks": "Łuk myśliwski błyskawic", "Iron Sword of Flames": "Żelazny miecz płomieni", "Steel Sword of Frost": "Stalowy miecz mrozu",
    "Steel War Axe of Absorption": "Stalowy topór bojowy pochłaniania", "Iron Ring of Blocking": "Żelazny pierścień blokowania",
    "Moonstone Necklace of Magicka": "Naszyjnik z kamienia księżycowego magii", "Gold Ruby Necklace of Resist Magic": "Złoty naszyjnik z rubinem odporności na magię",
    "Dwarven Ring of Smithing": "Krasnoludzki pierścień kowalstwa", "Silver Ring of One-Handed": "Srebrny pierścień walki jednoręcznej",
    "Silver Amethyst Ring of Recovery": "Srebrny pierścień z ametystem regeneracji", "Silver Garnet Necklace of Stamina": "Srebrny naszyjnik z granatem wytrzymałości",
    "Iron Necklace of Resist Poison": "Żelazny naszyjnik odporności na trucizny", "Gold Ring of Resist Frost": "Złoty pierścień odporności na mróz",
    "Dwarven Necklace of Resist Shock": "Krasnoludzki naszyjnik odporności na porażenie", "Moonstone Ring of Destruction": "Pierścień z kamienia księżycowego zniszczenia",
    Pickaxe: "Kilof", "Skinning Knife": "Nóż do skórowania", "Steel Skinning Knife": "Stalowy nóż do skórowania", "Fishing Rod": "Wędka", "Fine Fishing Rod": "Dobra wędka",
    "Master Angler's Rod": "Wędka mistrza wędkarstwa",
    // trophies and treasures
    "Golden Claw": "Złoty Szpon", Dragonstone: "Smoczy Kamień", "Dragon Bone": "Smocza kość", "Dragon Scales": "Smocze łuski", "Black Soul Gem": "Czarny kamień dusz",
    "Black Soul Gem (filled)": "Czarny kamień dusz (napełniony)", "Glenmoril Witch Head": "Głowa wiedźmy z Glenmoril", "Ivory Dragon Claw": "Kościany smoczy szpon",
    "Ruby Dragon Claw": "Rubinowy smoczy szpon", "Sapphire Dragon Claw": "Szafirowy smoczy szpon", "Coral Dragon Claw": "Koralowy smoczy szpon", "Iron Claw": "Żelazny szpon",
    "Ebony Claw": "Ebonowy szpon", "Glass Claw": "Szklany szpon", "Sigil Stone": "Kamień pieczęci", "Common Soul Gem (empty)": "Zwykły kamień dusz (pusty)",
    "Greater Soul Gem (empty)": "Większy kamień dusz (pusty)", "Greater Soul Gem (filled)": "Większy kamień dusz (napełniony)",
    // materials, ores, pelts
    "Chitin Plate": "Płyta chitynowa", "Netch Leather": "Skóra netcha", Stalhrim: "Stalhrim", "Iron Ingot": "Sztaba żelaza", Leather: "Skóra",
    "Dwarven Metal Ingot": "Sztaba krasnoludzkiego metalu", "Iron Ore": "Ruda żelaza", "Silver Ore": "Ruda srebra", "Gold Ore": "Ruda złota", "Silver Ingot": "Sztaba srebra",
    "Gold Ingot": "Sztaba złota", "Bear Pelt": "Niedźwiedzia skóra", "Sabre Cat Pelt": "Skóra kota szablozębnego", "Deer Hide": "Skóra jelenia", "Elk Hide": "Skóra łosia",
    "Goat Hide": "Skóra kozy", "Hare Pelt": "Skórka zająca", "Fox Pelt": "Skóra lisa", "Snow Fox Pelt": "Skóra śnieżnego lisa", "Boar Hide": "Skóra dzika",
    "Goat Horns": "Kozie rogi", "Fox Tail": "Lisi ogon", "Lucky Rabbit's Foot": "Szczęśliwa królicza łapka", "Bristleback Tusk": "Kieł szczeciniaka",
    // gems
    "Flawless Garnet": "Nieskazitelny granat", Amethyst: "Ametyst", "Flawless Ruby": "Nieskazitelny rubin", Sapphire: "Szafir", "Flawless Sapphire": "Nieskazitelny szafir",
    Emerald: "Szmaragd", "Flawless Emerald": "Nieskazitelny szmaragd", Diamond: "Diament", "Flawless Diamond": "Nieskazitelny diament",
    // alchemy ingredients (official Polish names where the Polish release has them)
    "Blue Mountain Flower": "Błękitny górski kwiat", Lavender: "Lawenda", Snowberries: "Śnieżynki", "Juniper Berries": "Jagody jałowca", Deathbell: "Dzwonecznik Kostuchy",
    Nightshade: "Psianka", "Swamp Fungal Pod": "Bagienna grzybnia", "Dragon's Tongue": "Smoczy język", "Frost Mirriam": "Mroźna Mirriam", "Canis Root": "Wilczy korzeń",
    "Creep Cluster": "Kępa pełzanicy", "Mora Tapinella": "Mora Tapinella", "Thistle Branch": "Gałązka ostu", "Tundra Cotton": "Śnieżna bawełna",
    "Purple Mountain Flower": "Purpurowy górski kwiat", "Red Mountain Flower": "Czerwony górski kwiat", "Spider Egg": "Pajęcze jajo", "Bone Meal": "Mączka kostna",
    "Skeever Tail": "Ogon skeevera", Wheat: "Pszenica", "Charred Skeever Hide": "Zwęglona skóra skeevera", "Butterfly Wing": "Motyle skrzydło", "Salt Pile": "Sól",
    Garlic: "Czosnek", "Mudcrab Chitin": "Pancerzyk błotnego kraba", "Troll Fat": "Łój trolla", "Hawk Feathers": "Jastrzębie pióra", "Bear Claws": "Pazury niedźwiedzia",
    "Wisp Wrappings": "Okład z ognika", "Imp Stool": "Stolec chochlika", "Giant's Toe": "Paluch olbrzyma", "Frost Salts": "Sole mrozu", "Fire Salts": "Sole ognia",
    "Void Salts": "Sole pustki", "Glowing Mushroom": "Świecący grzyb", "Elves Ear": "Elfie ucho", Nirnroot: "Korzeń nirnu", "Crimson Nirnroot": "Szkarłatny korzeń nirnu",
    "Jazbay Grapes": "Winogrona Jazbay", "Scaly Pholiota": "Łuskwiak", "Hanging Moss": "Wiszący mech", "Bleeding Crown": "Krwawiąca korona", "White Cap": "Biały kapelusz",
    Blisterwort: "Pęcherzyca", "Fly Amanita": "Muchomor czerwony", "Namira's Rot": "Gnilec Namiry", "Small Pearl": "Mała perła", Pearl: "Perła",
    "Rock Warbler Egg": "Jajo skałoświerga", "Pine Thrush Egg": "Jajo drozda", "Salmon Roe": "Ikra łososia", "Luna Moth Wing": "Skrzydło księżycowej ćmy",
    "Torchbug Thorax": "Tułów pochodnika", Bee: "Pszczoła", "Sabre Cat Tooth": "Ząb kota szablozębnego", "Hagraven Feathers": "Pióra wiedźmokruczycy",
    "Hagraven Claw": "Szpon wiedźmokruczycy", "Chaurus Eggs": "Jaja chaurusa", "Falmer Ear": "Ucho Falmera", "Ice Wraith Teeth": "Zęby lodowego upiora",
    Taproot: "Korzeń palowy", "Vampire Dust": "Wampirzy pył", "Frostbite Venom": "Jad mroźnego pająka", "Horker Tusk": "Kieł horkera", Ectoplasm: "Ektoplazma",
    "Ash Creep Cluster": "Popielna kępa pełzanicy", Scathecraw: "Rozdrapnik", "Trama Root": "Korzeń tramy", "Felsaad Tern Feathers": "Pióra rybitwy z Felsaad",
    "Ash Yam": "Popielny pochrzyn", "Netch Jelly": "Galareta netcha", "Ash Hopper Jelly": "Galareta popielnego skoczka", "Spawn Ash": "Popiół pomiotu",
    "Slaughterfish Egg": "Ikra rzeźniczej ryby", "Small Antlers": "Małe poroże", "Large Antlers": "Duże poroże",
    // food and fish
    "Salmon Meat": "Mięso z łososia", "Silverside Perch": "Okoń srebrnoboczny", "River Betty": "Rzeczna becia", Histcarp: "Histokarp", "Cyrodilic Spadetail": "Cyrodilska ogonnica",
    "Abecean Longfin": "Abaceański długopłetwiak", "Slaughterfish Scales": "Łuski rzeźniczej ryby", Potato: "Ziemniak", Leek: "Por", Cabbage: "Kapusta", Carrot: "Marchew",
    "Horker Meat": "Mięso horkera", Venison: "Dziczyzna", Tomato: "Pomidor", "Vegetable Soup": "Zupa warzywna", "Salmon Steak": "Stek z łososia", "Horker Stew": "Gulasz z horkera",
    "Venison Stew": "Gulasz z dziczyzny", "Fisherman's Stew": "Gulasz rybacki", "Hot Fish Soup": "Gorąca zupa rybna", "Arctic Char": "Golec arktyczny", "Arctic Grayling": "Lipień arktyczny",
    "Brook Bass": "Okoń strumieniowy", Carp: "Karp", "Pygmy Sunfish": "Bystrzyk karłowaty", "Glass Catfish": "Szklany sum", "Vampire Fish": "Wampirza ryba", Pearlfish: "Perłoryb",
    Glassfish: "Szklanka", "Lyretail Anthias": "Anthias lirogon", Pogfish: "Pogryb", Goldfish: "Złota rybka", "Leg of Goat": "Kozi udziec", "Raw Rabbit Leg": "Surowe królicze udko",
    "Boar Meat": "Mięso z dzika", "Roast Leg of Goat": "Pieczony kozi udziec", "Roast Rabbit Leg": "Pieczone królicze udko", "Bristleback Stew": "Gulasz ze szczeciniaka",
    "Snowberry Crostata": "Crostata ze śnieżynkami", "Juniper Berry Crostata": "Crostata z jagodami jałowca",
    // recipes and maps
    "Recipe: Ancient Nord Smithing": "Przepis: starożytne nordyckie kowalstwo", "Recipe: Forsworn Crafts": "Przepis: rzemiosło Krzywoprzysięzców",
    "Recipe: Skyforge Steel": "Przepis: stal z Podniebnej Kuźni", "Recipe: Dragon Smithing": "Przepis: smocze kowalstwo",
    "Treasure Map I": "Mapa skarbu I", "Treasure Map II": "Mapa skarbu II", "Treasure Map III": "Mapa skarbu III", "Treasure Map IV": "Mapa skarbu IV",
    "Treasure Map V": "Mapa skarbu V", "Treasure Map VI": "Mapa skarbu VI", "Treasure Map VII": "Mapa skarbu VII", "Treasure Map VIII": "Mapa skarbu VIII",
    // effects that show as item labels
    "Fortify Archery": "Wzmocnienie łucznictwa", "Fortify Alchemy": "Wzmocnienie alchemii", "Fortify Evasion": "Wzmocnienie uników", "Fortify Magicka Regen": "Wzmocnienie odnowy magii",
    "Fortify Speech": "Wzmocnienie retoryki", "Fortify Speechcraft": "Wzmocnienie retoryki", "Cheaper Alteration": "Tańsza przemiana", "Cheaper Conjuration": "Tańsze przywołanie",
    "Cheaper Destruction": "Tańsze zniszczenie", "Cheaper Illusion": "Tańsza iluzja", "Cheaper Restoration": "Tańsze przywracanie",
    "Immune to disease and poison": "Odporność na choroby i trucizny", "Resist Fire, Frost and Shock": "Odporność na ogień, mróz i porażenie", "Poison cloak": "Płaszcz trucizny",
  };
  /* enchanted gear: "<item> of <suffix>" (enchanting.js) → "<przedmiot> <dopełniacz>" */
  const OF = {
    Fire: "ognia", Frost: "mrozu", Shock: "porażenia", "Absorb Health": "wysysania zdrowia", Exhaustion: "wyczerpania", Siphoning: "wysysania", Paralysis: "paraliżu",
    Fear: "strachu", Peace: "spokoju", Souls: "dusz", Sun: "słońca", Bleeding: "krwawienia", Health: "zdrowia", Magicka: "magii", Stamina: "wytrzymałości",
    "Carry Weight": "udźwigu", "One-Handed": "walki jednoręcznej", "Two-Handed": "walki dwuręcznej", Archery: "łucznictwa", Sneak: "skradania", Lockpicking: "otwierania zamków",
    Destruction: "zniszczenia", Restoration: "przywracania", Barter: "handlu", "Resist Magic": "odporności na magię", Recovery: "regeneracji", Focus: "skupienia",
    "Second Wind": "drugiego oddechu", "Resist Fire": "odporności na ogień", "Resist Frost": "odporności na mróz", "Resist Shock": "odporności na porażenie",
    "Resist Poison": "odporności na trucizny", Blocking: "blokowania", Precision: "precyzji", Evasion: "uników", "Heavy Armor": "ciężkiego pancerza", "Light Armor": "lekkiego pancerza",
    Alteration: "przemiany", Conjuration: "przywołania", Illusion: "iluzji", Smithing: "kowalstwa", Alchemy: "alchemii", Pickpocketing: "kradzieży", Persuasion: "perswazji",
    Flames: "płomieni", Shocks: "błyskawic", Absorption: "pochłaniania",
  };
  if (typeof I18N === "undefined") return { gearName, ITEMS, OF };

  // every gear name in the game's items that has no Polish yet: build it
  const D0 = typeof D !== "undefined" ? D : null;
  const all = {};
  if (D0 && D0.ITEMS) for (const [id, it] of Object.entries(D0.ITEMS)) if (it && it.name && !id.startsWith("ench|")) all[id] = it.name;
  const built = {};
  const plNow = I18N.lang && I18N.lang() === "pl";   // [perf] English: exact dictionary only (see I18N_NAMES_PUT)
  for (const en of Object.values(all)) if (!(en in ITEMS) && (plNow ? I18N.tr(en) : I18N.PL[en]) == null) { const pl = gearName(en); if (pl) built[en] = pl; }
  I18N_NAMES_PUT("item", Object.assign(built, ITEMS), { src: all });
  I18N_NAMES_PUT("item", { "Ebony Blade": "Ebonowe Ostrze" }, { force: true, src: all });   // the older line said "Hebanowe"
  // patterns for names made on the fly: enchanted gear, spell tomes, scrolls, recipes
  I18N.pats([
    ...Object.entries(OF).map(([en, pl]) => [`{item} of ${en}`, `{item} ${pl}`]),
    ["Spell Tome: {spell}", "Księga zaklęcia: {spell}"], ["Scroll of {spell}", "Zwój: {spell}"], ["Recipe: {x}", "Przepis: {x}"],
  ]);
  return { gearName, ITEMS, OF, built };
})();
