/* i18n_names_places.js: Polish names of places, holds, rivers and lands, as in the Polish release of Skyrim (Biała Grań,
   Samotnia, Wichrowy Tron, Pęknina, Kurhan pod Urwiskiem…, from the gry-online.pl location list). Places the Polish release
   doesn't name here are translated in the same style. Loaded after i18n.js.
   I18N_PLACE_CASES: case forms [mianownik, dopełniacz, celownik, biernik, narzędnik, miejscownik] of the towns, holds and
   places that turn up in sentences. i18n.js uses them for {markers}: "w {town}" → "w Białej Grani", "do {place}" → "do
   Samotni"; names.js uses them for NAMES.get(id, {lang: "pl", case: "gen"|"loc"}). */
const I18N_PLACE_CASES = {
  Whiterun: ["Biała Grań", "Białej Grani", "Białej Grani", "Białą Grań", "Białą Granią", "Białej Grani"],
  Solitude: ["Samotnia", "Samotni", "Samotni", "Samotnię", "Samotnią", "Samotni"],
  Windhelm: ["Wichrowy Tron", "Wichrowego Tronu", "Wichrowemu Tronowi", "Wichrowy Tron", "Wichrowym Tronem", "Wichrowym Tronie"],
  Markarth: ["Markart", "Markartu", "Markartowi", "Markart", "Markartem", "Markarcie"],
  Riften: ["Pęknina", "Pękniny", "Pękninie", "Pękninę", "Pękniną", "Pękninie"],
  Falkreath: ["Falkret", "Falkretu", "Falkretowi", "Falkret", "Falkretem", "Falkrecie"],
  Winterhold: ["Zimowa Twierdza", "Zimowej Twierdzy", "Zimowej Twierdzy", "Zimową Twierdzę", "Zimową Twierdzą", "Zimowej Twierdzy"],
  Dawnstar: ["Gwiazda Zaranna", "Gwiazdy Zarannej", "Gwieździe Zarannej", "Gwiazdę Zaranną", "Gwiazdą Zaranną", "Gwieździe Zarannej"],
  Morthal: ["Morthal", "Morthalu", "Morthalowi", "Morthal", "Morthalem", "Morthalu"],
  Riverwood: ["Rzeczna Puszcza", "Rzecznej Puszczy", "Rzecznej Puszczy", "Rzeczną Puszczę", "Rzeczną Puszczą", "Rzecznej Puszczy"],
  Helgen: ["Helgen", "Helgen", "Helgen", "Helgen", "Helgen", "Helgen"],
  Ivarstead: ["Ivarstead", "Ivarstead", "Ivarstead", "Ivarstead", "Ivarstead", "Ivarstead"],
  Rorikstead: ["Rorikstead", "Rorikstead", "Rorikstead", "Rorikstead", "Rorikstead", "Rorikstead"],
  "Dragon Bridge": ["Smoczymost", "Smoczegomostu", "Smoczemumostowi", "Smoczymost", "Smoczymmostem", "Smoczymmoście"],
  Karthwasten: ["Kartwasten", "Kartwasten", "Kartwasten", "Kartwasten", "Kartwasten", "Kartwasten"],
  Kynesgrove: ["Gajkyne", "Gajkyne", "Gajkyne", "Gajkyne", "Gajkyne", "Gajkyne"],
  "Shor's Stone": ["Skała Shora", "Skały Shora", "Skale Shora", "Skałę Shora", "Skałą Shora", "Skale Shora"],
  "Darkwater Crossing": ["Czarny Ruczaj", "Czarnego Ruczaju", "Czarnemu Ruczajowi", "Czarny Ruczaj", "Czarnym Ruczajem", "Czarnym Ruczaju"],
  "Old Hroldan": ["Stary Hroldan", "Starego Hroldanu", "Staremu Hroldanowi", "Stary Hroldan", "Starym Hroldanem", "Starym Hroldanie"],
  "Soljund's Sinkhole": ["Jama Soljunda", "Jamy Soljunda", "Jamie Soljunda", "Jamę Soljunda", "Jamą Soljunda", "Jamie Soljunda"],
  Stonehills: ["Kamieniogórze", "Kamieniogórza", "Kamieniogórzu", "Kamieniogórze", "Kamieniogórzem", "Kamieniogórzu"],
  "Raven Rock": ["Krucza Skała", "Kruczej Skały", "Kruczej Skale", "Kruczą Skałę", "Kruczą Skałą", "Kruczej Skale"],
  "Skaal Village": ["Wioska Skaalów", "Wioski Skaalów", "Wiosce Skaalów", "Wioskę Skaalów", "Wioską Skaalów", "Wiosce Skaalów"],
  "Bleak Falls Barrow": ["Kurhan pod Urwiskiem", "Kurhanu pod Urwiskiem", "Kurhanowi pod Urwiskiem", "Kurhan pod Urwiskiem", "Kurhanem pod Urwiskiem", "Kurhanie pod Urwiskiem"],
  "High Hrothgar": ["Wysoki Hrothgar", "Wysokiego Hrothgaru", "Wysokiemu Hrothgarowi", "Wysoki Hrothgar", "Wysokim Hrothgarem", "Wysokim Hrothgarze"],
  Dragonsreach: ["Smocza Przystań", "Smoczej Przystani", "Smoczej Przystani", "Smoczą Przystań", "Smoczą Przystanią", "Smoczej Przystani"],
  "Sky Haven Temple": ["Niebiańska Przystań", "Niebiańskiej Przystani", "Niebiańskiej Przystani", "Niebiańską Przystań", "Niebiańską Przystanią", "Niebiańskiej Przystani"],
  "Throat of the World": ["Gardło Świata", "Gardła Świata", "Gardłu Świata", "Gardło Świata", "Gardłem Świata", "Gardle Świata"],
  "College of Winterhold": ["Akademia w Zimowej Twierdzy", "Akademii w Zimowej Twierdzy", "Akademii w Zimowej Twierdzy", "Akademię w Zimowej Twierdzy", "Akademią w Zimowej Twierdzy", "Akademii w Zimowej Twierdzy"],
  Labyrinthian: ["Labiryntian", "Labiryntianu", "Labiryntianowi", "Labiryntian", "Labiryntianem", "Labiryntianie"],
  Blackreach: ["Czarna Otchłań", "Czarnej Otchłani", "Czarnej Otchłani", "Czarną Otchłań", "Czarną Otchłanią", "Czarnej Otchłani"],
  Solstheim: ["Solstheim", "Solstheimu", "Solstheimowi", "Solstheim", "Solstheimem", "Solstheimie"],
  Skyrim: ["Skyrim", "Skyrim", "Skyrim", "Skyrim", "Skyrim", "Skyrim"],
  // holds
  Haafingar: ["Haafingar", "Haafingaru", "Haafingarowi", "Haafingar", "Haafingarem", "Haafingarze"],
  Hjaalmarch: ["Hjaalmarch", "Hjaalmarchu", "Hjaalmarchowi", "Hjaalmarch", "Hjaalmarchem", "Hjaalmarchu"],
  "The Pale": ["Biel", "Bieli", "Bieli", "Biel", "Bielą", "Bieli"],
  Eastmarch: ["Wschodnia Marchia", "Wschodniej Marchii", "Wschodniej Marchii", "Wschodnią Marchię", "Wschodnią Marchią", "Wschodniej Marchii"],
  "The Rift": ["Rift", "Rift", "Rift", "Rift", "Rift", "Rift"],
  "The Reach": ["Pogranicze", "Pogranicza", "Pograniczu", "Pogranicze", "Pograniczem", "Pograniczu"],
};

(() => {
  if (typeof I18N === "undefined") return;
  const P = {
    // towns and cities
    Solitude: "Samotnia", Markarth: "Markart", Whiterun: "Biała Grań", Windhelm: "Wichrowy Tron", Riften: "Pęknina", Dawnstar: "Gwiazda Zaranna",
    Winterhold: "Zimowa Twierdza", Morthal: "Morthal", Falkreath: "Falkret", Riverwood: "Rzeczna Puszcza", Helgen: "Helgen", Ivarstead: "Ivarstead",
    Rorikstead: "Rorikstead", "Dragon Bridge": "Smoczymost", Karthwasten: "Kartwasten", Kynesgrove: "Gajkyne", "Shor's Stone": "Skała Shora",
    "Darkwater Crossing": "Czarny Ruczaj", "Old Hroldan": "Stary Hroldan", "Soljund's Sinkhole": "Jama Soljunda", Stonehills: "Kamieniogórze",
    Narzulbur: "Narzulbur", "Dushnikh Yal": "Dushnikh Yal", "Mor Khazgur": "Mor Khazgur", Largashbur: "Largashbur",
    "Raven Rock": "Krucza Skała", "Skaal Village": "Wioska Skaalów", "Tel Mithryn": "Tel Mithryn", "Thirsk Mead Hall": "Miodowa sala Thirsk",
    // farms and mills
    "Half-Moon Mill": "Młyn Półksiężyca", "Katla's Farm": "Farma Katli", "Mixwater Mill": "Młyn Zmieszanych Wód", "Loreius Farm": "Farma Loreiusa",
    "Heartwood Mill": "Tartak Boruserce", "Anga's Mill": "Tartak Angiego", "Hollyfrost Farm": "Farma Mrozokrzew", "Brandy-Mug Farm": "Farma Winnych-Dzbanów",
    "Hlaalu Farm": "Farma Hlaalu", "Pelagia Farm": "Farma Pelagia", "Battle-Born Farm": "Farma Dzieciąt-Wojny", "Chillfurrow Farm": "Farma Chłodorytu",
    "Salvius Farm": "Farma Salviusa", "Snow-Shod Farm": "Farma Śnieżnych-Stóp", "Merryfair Farm": "Gospodarstwo Radosnych i Pięknych", "Sarethi Farm": "Farma Sarethi",
    // forts and towers
    "Fort Greymoor": "Fort Szara Przystań", "Fort Dunstad": "Fort Dunstad", "Fort Neugrad": "Fort Neugrad", "Fort Hraggstad": "Fort Hraggstad", "Fort Amol": "Fort Amol",
    "Fort Dawnguard": "Fort Straży Świtu", "Fort Sungard": "Fort Sungard", "Fort Kastav": "Fort Kastav", "Fort Snowhawk": "Fort Śnieżny Jastrząb",
    "Fort Greenwall": "Fort Zielony Mur", "Valtheim Towers": "Wieże Valtheim", "Western Watchtower": "Zachodnia wieża strażnicza", "Northwatch Keep": "Forteca Północnej Straży",
    "Thalmor Embassy": "Ambasada Thalmoru", "Pinefrost Tower": "Wieża Sosnowego Mrozu", "Bannermist Tower": "Wieża Sztandarowej Mgiełki", "Gallows Rock": "Skała Wisielców",
    "Fellglow Keep": "Twierdza Zabójczego Blasku", "Cracked Tusk Keep": "Twierdza Pękniętego Kła", "Falkreath Watchtower": "Wieża strażnicza w Falkret",
    Mistwatch: "Strażnica Mgły", "Treva's Watch": "Warownia Trevy", "Rift Watchtower": "Strażnica w Rift", "Castle Volkihar": "Zamek Volkihar",
    "Fort Frostmoth": "Fort Mroźna Ćma", "Highpoint Tower": "Wieża Wysokiego Szczytu",
    // dungeons, caves, barrows
    "Bleak Falls Barrow": "Kurhan pod Urwiskiem", "Embershard Mine": "Kopalnia Żarzący Okruch", Labyrinthian: "Labiryntian", Ustengrav: "Ustengrav", Saarthal: "Saarthal",
    "Ysgramor's Tomb": "Grobowiec Ysgramora", "Nightcaller Temple": "Świątynia Nocnego Zewu", Forelhost: "Forelhost", "Shroud Hearth Barrow": "Kurhan Całunnego Paleniska",
    Volunruud: "Volunruud", "Yngol Barrow": "Kurhan Yngola", Ragnvald: "Ragnvald", "Dead Men's Respite": "Wytchnienie Umrzyków", "Wolfskull Cave": "Jaskinia Wilczy Czerep",
    "Swindler's Den": "Nora Szulera", "Bloodlet Throne": "Tron Upustu Krwi", "Blind Cliff Cave": "Jaskinia Urwiska Ślepców", "Deepwood Redoubt": "Reduta Kniei",
    "Hag's End": "Wiedźmi Zakątek", Folgunthur: "Folgunthur", Mzulft: "Mzulft", Raldbthar: "Raldbthar", Alftand: "Alftand", "Lost Valley Redoubt": "Reduta w Zaginionej Dolinie",
    "Broken Fang Cave": "Jaskinia Złamanego Kła", Pinewatch: "Sosnowa Strażnica", "Hillgrund's Tomb": "Grobowiec Hillgrunda", "Bleakcoast Cave": "Jaskinia na Ponurym Brzegu",
    "Brinewater Grotto": "Grota Słonych Wód", "Shadowgreen Cavern": "Grota Cienistej Zieleni", Volskygge: "Volskygge", "Broken Oar Grotto": "Grota Złamanych Wioseł",
    "Kilkreath Ruins": "Ruiny Kilkreath", "Lost Echo Cave": "Jaskinia Niknącego Echa", "Hag Rock Redoubt": "Reduta Wiedźmiej Skały", "Abandoned Prison": "Opuszczone więzienie",
    "Movarth's Lair": "Leże Movarta", "Robber's Cove": "Zatoczka Rabusiów", "Chillwind Depths": "Głębiny Chłodnego Wiatru", "Clearspring Tarn": "Staw Czystego Źródła",
    Orotheim: "Orotheim", Valthume: "Valthume", "Steepfall Burrow": "Nora Stromego Urwiska", "Ironbind Barrow": "Żelazny Kurhan", "Windward Ruins": "Nawietrzne Ruiny",
    "Duskglow Crevice": "Szczelina Zmierzchu", "Frostmere Crypt": "Oszroniona Krypta", "Silverdrift Lair": "Leże Srebrnej Zaspy", Irkngthand: "Irkngthand",
    "Hsaarik Head": "Głowa Hsaarika", "Graywinter Watch": "Zimowa Strażnica", "Bonechill Passage": "Przejście Dojmującego Chłodu", "Hob's Fall Cave": "Jaskinia Hoba",
    "Snow Veil Sanctum": "Sanktuarium Śnieżnego Woalu", "Driftshade Refuge": "Cieniste Schronienie", "Frostflow Lighthouse": "Mroźna latarnia morska",
    "Sightless Pit": "Ślepa Jama", Yngvild: "Yngvild", "Stillborn Cave": "Jaskinia Poronień", "Wayward Pass": "Kapryśna Przełęcz", "Uttering Hills Cave": "Jaskinia na Wzgórzach Mówców",
    Morvunskar: "Morvunskar", "Lost Knife Hideout": "Jaskinia Zaginionego Noża", "Bronze Water Cave": "Jaskinia Brązowej Wody", "Witchmist Grove": "Gaj Wiedźm",
    "Cronvangr Hall": "Jaskinia Cronvangr", "Stony Creek Cave": "Jaskinia Kamiennego Potoku", Ruunvald: "Ruunvald", Kagrenzel: "Kagrenzel", "Cragslane Cavern": "Grota na Turni",
    Ansilvund: "Ansilvund", "Darkwater Pass": "Przełęcz Czarnego Ruczaju", "Cragwallow Slope": "Skalisty Stok", "Snapleg Cave": "Jaskinia Łaminoga",
    "Shimmermist Cave": "Jaskinia Skrzącej Mgły", "Redoran's Retreat": "Ostoja Redorantów", "Dustman's Cairn": "Kopiec Pylarza", "Hamvir's Rest": "Spoczynek Hamvira",
    "Rannveig's Fast": "Post Rannveiga", "White River Watch": "Strażnica Białej Rzeki", "Moss Mother Cavern": "Jaskinia Omszałej Matki", "Pinepeak Cavern": "Sosnowa Grota",
    "Bloated Man's Grotto": "Grota Pasibrzucha", "Sunderstone Gorge": "Rozpadlina Rozdartej Skały", "Southfringe Sanctum": "Sanktuarium Południowej Granicy",
    "Ilinalta's Deep": "Głębia Ilinalty", "Glenmoril Coven": "Sabat Glenmoril", "Haemar's Shame": "Hańba Haemaru", "Brittleshin Pass": "Przełęcz Kruchej Piszczeli",
    "Twilight Sepulcher": "Grobowiec Zmierzchu", "Rimerock Burrow": "Nora Szronowej Skały", "Shriekwind Bastion": "Bastion w Wichrowym Wrzasku", "Orphan Rock": "Sieroca Skała",
    "Druadach Redoubt": "Reduta Druadach", "Liar's Retreat": "Ostoja Kłamcy", "Red Eagle Redoubt": "Reduta Czerwonego Orła", Bthardamz: "Bthardamz", Arkngthamz: "Arkngthamz",
    "Broken Tower Redoubt": "Reduta przy Złamanej Wieży", Harmugstahl: "Harmugstahl", Karthspire: "Iglica Karth", "Rebel's Cairn": "Kopiec Buntownika",
    "Reachwater Rock": "Skała Wartkiego Nurtu", Gloomreach: "Mroczna Głębia", "Bruca's Leap Redoubt": "Reduta Wolty Bruca", "Ravenscar Hollow": "Jaskinia Kruczej Rany",
    "Dead Crone Rock": "Martwa Babina", "Reachcliff Cave": "Jaskinia Granicznego Urwiska", Avanchnzel: "Avanchnzel", "Geirmund's Hall": "Komnata Geirmunda",
    "Crystaldrift Cave": "Kryształowa Jaskinia", Bthalft: "Ruiny Bthalft", "Honeystrand Cave": "Jaskinia Miodowa", "Broken Helm Hollow": "Jar Pękniętego Hełmu",
    "Fallowstone Cave": "Jaskinia Polnego Głazu", "Tolvald's Cave": "Jaskinia Tolvalda", "Darklight Tower": "Wieża Mrocznego Światła", Angarvunde: "Angarvunde",
    Mzinchaleft: "Mzinchaleft", "Dimhollow Crypt": "Krypta Mrocznej Kotliny", "Temple of Miraak": "Świątynia Miraaka", "Kolbjorn Barrow": "Kurhan Kolbjorna",
    Nchardak: "Nchardak", Benkongerike: "Benkongerike", "Bloodskal Barrow": "Kurhan Bloodskal", "Gyldenhul Barrow": "Kurhan Gyldenhul", "White Ridge Barrow": "Kurhan Białego Grzbietu",
    "Glacial Crevice": "Lodowcowa Szczelina", "Castle Karstaag": "Zamek Karstaag", "Ashfallow Citadel": "Cytadela Popielnego Ugoru", Fahlbtharz: "Fahlbtharz",
    "Coldcinder Cave": "Jaskinia Zimnego Żużla", "Vahlok's Tomb": "Grobowiec Vahloka", Kagrumez: "Kagrumez", "Bthar-zel": "Bthar-zel",
    // camps and lairs
    "Halted Stream Camp": "Obóz przy Wyschniętym Potoku", "Silent Moons Camp": "Obóz Cichych Księżyców", "Bleakwind Basin": "Niecka Ponurego Wiatru",
    "Secunda's Kiss": "Pocałunek Secundy", "Sleeping Tree Camp": "Obóz Śpiącego Drzewa", "Bilegulch Mine": "Kopalnia Wąwóz Żółci", "Bonestrewn Crest": "Kościany Szczyt",
    "Mount Anthor": "Góra Anthor", "Lost Tongue Overlook": "Szczyt Postradanej Mowy", Shearpoint: "Grań Sztychu", "Ironback Hideout": "Kryjówka Żelaznych Pleców",
    "Skyborn Altar": "Niebiański Ołtarz", "Red Road Pass": "Czerwona Przełęcz", "Blizzard Rest": "Spoczynek w Zamieci", "Broken Limb Camp": "Obóz Złamanej Kończyny",
    "Steamcrag Camp": "Obóz Parowej Rozpadliny", "Traitor's Post": "Posterunek Zdrajcy", "Eldersblood Peak": "Szczyt Starszej Krwi", "Bleakwind Bluff": "Ponure Urwisko",
    "Talking Stone Camp": "Obóz Gadającego Kamienia", "Guldun Rock": "Skała Gulduna", "Stonehill Bluff": "Urwisko Kamieniogórza", "Roadside Ruins": "Przydrożne ruiny",
    "Ancient's Ascent": "Wzniesienie Pradawnych", "Knifepoint Ridge": "Grań Ostrza Noża", "Dragontooth Crater": "Krater Smoczego Zęba", "Autumnwatch Tower": "Wieża Jesienna",
    "Northwind Summit": "Szczyt Północnego Wiatru", "Faldar's Tooth": "Kieł Faldara", "Saering's Watch": "Strażnica Saeringa",
    // standing stones, shrines, landmarks
    "Guardian Stones": "Kamienie Przeznaczenia", "The Lover Stone": "Kamień Kochanka", "The Serpent Stone": "Kamień Węża", "The Steed Stone": "Kamień Rumaka",
    "The Lord Stone": "Kamień Lorda", "The Apprentice Stone": "Kamień Ucznia", "The Atronach Stone": "Kamień Atronacha", "The Ritual Stone": "Kamień Rytuału",
    "The Shadow Stone": "Kamień Cienia", "The Lady Stone": "Kamień Damy", "The Tower Stone": "Kamień Wieży", "Earth Stone": "Kamień Ziemi", "Water Stone": "Kamień Wody",
    "Wind Stone": "Kamień Wiatru", "Beast Stone": "Kamień Bestii", "Sun Stone": "Kamień Słońca", "Tree Stone": "Kamień Drzewa",
    "Shrine of Azura": "Kaplica Azury", "Shrine of Talos": "Kapliczka Talosa", "Shrine of Mehrunes Dagon": "Świątynia Mehrunesa Dagona", "Shrine of Boethiah": "Sanktuarium Boethiah",
    "Statue to Meridia": "Posąg Meridii", "High Hrothgar": "Wysoki Hrothgar", "Sky Haven Temple": "Niebiańska Przystań", "Eldergleam Sanctuary": "Sanktuarium Staroblasku",
    "The Midden": "Śmietnisko", "Kjenstag Ruins": "Ruiny Kjenstag", "Meeko's Shack": "Chata Meeko", "Dawnstar Sanctuary": "Sanktuarium w Gwieździe Zarannej",
    "Hall of the Vigilant": "Komnata Czujnych", "Lund's Hut": "Chata Lunda", "Night Gate Inn": "Gospoda przy Nocnej Bramie", "Whistling Mine": "Kopalnia Wygwizdów",
    "Gloombound Mine": "Kopalnia Gęstomrok", "Honningbrew Meadery": "Miodosytnia Honningbrew", "Greenspring Hollow": "Jar Zielone Źródło", "Gjukar's Monument": "Pomnik Gjukara",
    "Drelas' Cottage": "Chatka Drelasa", "Lakeview Manor": "Dwór Jeziorny Widok", "Anise's Cabin": "Domek Anise", "Dark Brotherhood Sanctuary": "Sanktuarium Mrocznego Bractwa",
    "Evergreen Grove": "Zielony Gaj", "Lost Prospect Mine": "Kopalnia Utracone Widoki", "Left Hand Mine": "Kopalnia Lewej Ręki", "Kolskeggr Mine": "Kopalnia Kolskeggr",
    "Black-Briar Lodge": "Domek myśliwski Czarnych-Róż", "Nightingale Hall": "Słowicza Komnata", "Weynon Stones": "Kamienie Weynona", "Riverwood Folly": "Wybryk Rzecznej Puszczy",
    "Froki's Shack": "Chata Frokiego", "Raven Rock Mine": "Kopalnia Kruczej Skały", Frossel: "Frossel", "Brodir Grove": "Gaj Brodira",
    Dragonsreach: "Smocza Przystań", "Throat of the World": "Gardło Świata", "College of Winterhold": "Akademia w Zimowej Twierdzy", "Blue Palace": "Błękitny Pałac",
    "Palace of the Kings": "Pałac Królów", "Mistveil Keep": "Twierdza Mglistego Woalu", "Understone Keep": "Twierdza Podkamienna", "Ragged Flagon": "Obdarty Kufel",
    // holds, lands, seas, rivers
    Haafingar: "Haafingar", Hjaalmarch: "Hjaalmarch", "The Pale": "Biel", Eastmarch: "Wschodnia Marchia", "The Rift": "Rift", "The Reach": "Pogranicze",
    "Sea of Ghosts": "Morze Duchów", "HIGH ROCK": "WYSOKA SKAŁA", "High Rock": "Wysoka Skała", HAMMERFELL: "HAMMERFELL", CYRODIIL: "CYRODIIL", MORROWIND: "MORROWIND",
    "White River": "Biała Rzeka", "Darkwater River": "Rzeka Czarnej Wody", "Karth River": "Rzeka Karth", "Hjaal River": "Rzeka Hjaal", "River Yorgrim": "Rzeka Yorgrim",
    "Treva River": "Rzeka Treva", "temple of Miraak": "świątynia Miraaka",
    // fight backdrops (battlescene.js)
    Ashlands: "Popielne pustkowia", "Autumn Woodland": "Jesienny las", "Bandit Camp": "Obóz bandytów", "Brass Engine Vault": "Krypta mosiężnych machin",
    "Burial Barrow": "Kurhan grobowy", "Cliffside Redoubt": "Reduta na urwisku", "Dragon Lair": "Smocze leże", "Fort Courtyard": "Dziedziniec fortu",
    "Garrison Keep": "Twierdza garnizonu", "Giant Camp": "Obóz olbrzymów", "Marsh Causeway": "Grobla na mokradłach", "Pine Forest": "Las sosnowy",
    "Rocky Highlands": "Skaliste wyżyny", "Snow Pass": "Śnieżna przełęcz", "Stone Hideout": "Kamienna kryjówka", "Temple Ruin": "Ruiny świątyni", "Town Street": "Ulica miasta",
    "Tundra Road": "Droga przez tundrę", "Vampire Lair": "Wampirze leże", "Windhelm Arena": "Arena w Wichrowym Tronie",
  };
  const W0 = typeof WORLD !== "undefined" ? WORLD : null;
  const src = {};
  if (W0 && W0.places) for (const n of Object.keys(W0.places)) src[n] = n;
  if (W0 && W0.holds) for (const n of Object.keys(W0.holds)) src[n] = n;
  // the official names win over older lines (towns used to stay English; "Kapliczka Azury", "Blada Rubież", "Rozpadlina"…)
  I18N_NAMES_PUT("place", P, { force: true, src });
  I18N.cases(I18N_PLACE_CASES);
  // names.js: Polish names and cases for NAMES.local / NAMES.get(id, {lang: "pl", case})
  if (typeof NAMES !== "undefined" && NAMES.entry) {
    const K = { gen: 1, loc: 5 };
    const OV = (NAMES.TABLES && NAMES.TABLES.OVERRIDE) || {};
    for (const t of ["town", "place", "hold"]) for (const id of NAMES.ids(t)) {
      const e = NAMES.entry(id, t), pl = P[id]; if (!e || !pl) continue;
      const f = I18N_PLACE_CASES[id], o = { name: pl };
      if (f) for (const [k, i] of Object.entries(K)) o[k] = f[i];
      Object.assign(e.pl, o);
      // NAMES.apply() rebuilds places from WORLD at start-up: the override table keeps our Polish through that
      if (OV[t]) OV[t][id] = { pl: Object.assign({}, (OV[t][id] || {}).pl, o), ...(OV[t][id] && OV[t][id].en ? { en: OV[t][id].en } : {}) };
    }
  }
})();
