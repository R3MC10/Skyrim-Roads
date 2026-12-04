/* i18n_items.js: Polish translations (full-translation batch "magicitems"). Owned by one translator batch; see the guide at the top of i18n.js.
   Covers item descriptions and details, road encounter lines from data.js, Smart AI rule conditions, armour looks (gearlook.js),
   the bag helpers (invqol.js: Keep, junk, buy back, drop), the favourites wheel, the market stall and board, trade window,
   hotbar hints, item comparison lines and shop limits. Item NAMES belong to the names batch (I18N.names).
   Loaded BEFORE i18n.js, so: exact lines → I18N_EXTRA.words, lines with values → I18N_EXTRA.pat (regex on the whole text). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const pl = (n, a, b, c) => { n = Math.abs(+String(n).replace(/[\s,]/g, "")); if (n !== Math.floor(n)) return b; if (n === 1) return a; const d = n % 10, h = n % 100; return d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
  const N = (t) => { try { if (typeof I18N !== "undefined") { const r = I18N.tr(t); if (r != null) return r; } } catch (e) { /* English */ } return t; };
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const low = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);

  Object.assign(I18N_EXTRA.words, {
    // ------------------------------------------------------------- item descriptions (data.js D.ITEMS)
    "A college ring that keeps your magicka flowing.": "Pierścień Akademii, dzięki któremu magia płynie bez przerwy.",
    "A gilded hilt and a blunt parade edge. For processions, not battles.": "Złocona rękojeść i tępe paradne ostrze. Na procesje, nie na bitwy.",
    "A wreath of wheat and snowberries, woven by the fair's judges.": "Wieniec z pszenicy i śnieżnych jagód, upleciony przez sędziów jarmarku.",
    "Carved with stags and pine. Shoots no better than a hunting bow, but looks far better doing it.": "Rzeźbiony w jelenie i sosny. Strzela nie lepiej niż łuk myśliwski, ale wygląda przy tym o wiele lepiej.",
    "Fishing: a much wider safe band, the strongest line, and rare fish bite far more often.": "Wędkarstwo: dużo szersze bezpieczne pole, najmocniejsza żyłka, a rzadkie ryby biorą o wiele częściej.",
    "Fishing: a wider safe band, a stronger line and more rare bites.": "Wędkarstwo: szersze bezpieczne pole, mocniejsza żyłka i więcej rzadkich brań.",
    "Fishing: cast near a river, lake or the sea.": "Wędkarstwo: zarzucaj przy rzece, jeziorze albo morzu.",
    "Keeps the cold out (carry it)": "Chroni przed zimnem (noś przy sobie)",
    "Notched by a hundred Pit fights. The crowd chants your name when you carry it.": "Wyszczerbiony w setce walk w Jamie. Tłum skanduje twoje imię, gdy go nosisz.",
    "Pale silver set with a chip of ice-blue glass.": "Blade srebro z odpryskiem lodowobłękitnego szkła.",
    "Silver-banded and too pretty to hit anything with.": "Okuty srebrem i zbyt ładny, żeby czymkolwiek nim uderzyć.",
    "Skinning: every hide comes off whole.": "Oprawianie: każda skóra schodzi w całości.",
    "Skinning: whole hides, often an extra one, more meat and more trophies.": "Oprawianie: całe skóry, często jedna więcej, więcej mięsa i więcej trofeów.",
    "Straw and painted leather. Everyone in Solitude knows the face.": "Słoma i malowana skóra. Każdy w Samotni zna tę twarz.",
    "Three brothers broke it apart. Whole again, it makes you sturdier in every way.": "Trzej bracia go rozbili. Znów cały czyni cię silniejszym pod każdym względem.",
    "Waxed against the spray of Lake Honrich. The hook on the brim is real.": "Woskowany przed bryzgami jeziora Honrich. Haczyk na rondzie jest prawdziwy.",
    "Whoever wears it is hard to say no to.": "Temu, kto go nosi, trudno odmówić.",
    "Worn by a hunter who never missed and was never caught.": "Nosił go myśliwy, który nigdy nie chybił i nigdy nie dał się złapać.",

    // ------------------------------------------------------------- road encounters (data.js D.ENCOUNTERS)
    "\"Your money or your life!\" A bandit blocks the road, axe in hand.": "„Pieniądze albo życie!” Bandyta z toporem w ręku zagradza ci drogę.",
    "A bear rises on its hind legs and roars.": "Niedźwiedź staje na tylnych łapach i ryczy.",
    "A courier hurries past. \"Not for you, friend.\"": "Kurier przemyka obok. „Nie do ciebie, przyjacielu.”",
    "A diseased skeever scurries out of the grass.": "Chory skeever wybiega z trawy.",
    "A Draugr shambles out of the dark, eyes glowing blue.": "Draugr wytacza się z ciemności, a jego oczy świecą na niebiesko.",
    "A frost troll lumbers out of the snow, three eyes fixed on you.": "Troll lodowy wyłania się ciężko ze śniegu, wpatrzony w ciebie trojgiem oczu.",
    "A lone wolf stalks you for a while, then lunges.": "Samotny wilk skrada się za tobą przez chwilę, a potem skacze.",
    "A mudcrab clacks its claws at you from the riverbank.": "Krab błotny kłapie na ciebie szczypcami z brzegu rzeki.",
    "A pale figure steps onto the road. \"A late traveller... how convenient.\"": "Blada postać wychodzi na drogę. „Spóźniony podróżny... jak dogodnie.”",
    "A roar splits the sky. A dragon circles once and lands in front of you.": "Ryk rozdziera niebo. Smok zatacza jedno koło i ląduje przed tobą.",
    "A sabre cat drops from the rocks above you.": "Kot szablozębny zeskakuje na ciebie ze skał.",
    "A Thalmor Justiciar and two soldiers stop you. \"Show us your papers, Talos worshipper.\"": "Justycjariusz Thalmoru i dwóch żołnierzy zatrzymują cię. „Pokaż papiery, czcicielu Talosa.”",
    "A wandering bard tips his hat and starts a song about Ragnar the Red. You walk faster.": "Wędrowny bard uchyla kapelusza i zaczyna pieśń o Ragnarze Rudym. Przyspieszasz kroku.",
    "Bones rattle in the moonlight. A skeleton rises from the roadside.": "Kości grzechoczą w świetle księżyca. Z pobocza podnosi się szkielet.",
    "Forsworn warriors in antlered masks rise from behind the rocks.": "Wojownicy Krzywoprzysięzców w maskach z porożem wyłaniają się zza skał.",
    "Three wolves burst out of the tundra grass. Their leader is unusually large.": "Trzy wilki wypadają z traw tundry. Ich przywódca jest wyjątkowo duży.",
    "Webs stretch across the road. Something large moves in them.": "Pajęczyny przecinają drogę. Coś dużego się w nich rusza.",
    "You find a satchel hidden under a rock beside the road.": "Znajdujesz torbę ukrytą pod kamieniem przy drodze.",
    "You wander too close to a giant's camp. The giant raises its club.": "Podchodzisz za blisko obozu olbrzyma. Olbrzym unosi maczugę.",
    "A bull netch hovers over the road, its stinging tendrils dripping poison.": "Byk netch unosi się nad drogą, a z jego parzących macek kapie trucizna.",
    "A reaver in chitin armour steps out of the ash. \"Your purse, outlander.\"": "Rozbójnik w chitynowym pancerzu wychodzi z popiołu. „Sakiewka, obcy.”",
    "A riekling charges you on the back of a tusked boar.": "Riekling szarżuje na ciebie na grzbiecie kłowego dzika.",
    "A spriggan blackened by ash steps out of a dead tree, sparks for eyes.": "Spriggan poczerniały od popiołu wychodzi z martwego drzewa, z iskrami zamiast oczu.",
    "A young netch drifts low over the ash, tendrils trailing.": "Młody netch dryfuje nisko nad popiołem, ciągnąc za sobą macki.",
    "An ash hopper springs out of a drift, chittering.": "Popielny skoczek wyskakuje z zaspy, ćwierkając.",
    "Rieklings! Little blue faces under bone helmets, spears raised.": "Rieklingi! Małe niebieskie twarze pod kościanymi hełmami, włócznie w górze.",
    "Tentacles burst from the earth: a lurker of Apocrypha, here in the waking world.": "Macki wystrzeliwują z ziemi: czyhacz z Apokryfu, tutaj, w świecie jawy.",
    "The ash heaves, and an ash spawn claws its way out, embers in its eyes.": "Popiół się wzdyma, a popielny pomiot wygrzebuje się na wierzch z żarem w oczach.",
    "The wind uncovers a satchel half buried in the ash.": "Wiatr odsłania torbę na wpół zakopaną w popiele.",
    "Three ash hoppers bound across the grey dunes at you.": "Trzy popielne skoczki gnają na ciebie przez szare wydmy.",
    "You pass through a grove of giant mushrooms, glowing faintly.": "Przechodzisz przez gaj olbrzymich grzybów, które słabo świecą.",

    // ------------------------------------------------------------- Smart AI rule conditions (data.js D.CONDITIONS)
    "My health below": "Moje zdrowie poniżej", "My health above": "Moje zdrowie powyżej", "My magicka above": "Moja magia powyżej", "My magicka below": "Moja magia poniżej",
    "My stamina above": "Moja wytrzymałość powyżej", "My stamina below": "Moja wytrzymałość poniżej", "Enemy health below": "Zdrowie wroga poniżej",
    "Enemy health above": "Zdrowie wroga powyżej", "First turn of the fight": "Pierwsza tura walki", "Enemy is undead": "Wróg jest nieumarły",
    "Enemy is a beast": "Wróg jest zwierzęciem", "Enemy is humanoid": "Wróg jest człekokształtny", "Enemy is a giant, troll or dragon": "Wróg to olbrzym, troll albo smok",
    "I have no summon": "Nie mam przywołańca", "No armor spell active": "Nie działa żadne zaklęcie pancerza", "Turn number is at least": "Numer tury co najmniej",
    "My health % is lower than the enemy's": "Moje zdrowie w % jest niższe niż wroga", "Enemy is a dragon": "Wróg jest smokiem",
    "Enemy is a Dwarven machine": "Wróg jest krasnoludzką maszyną", "Enemy is tough (elite or deadly)": "Wróg jest twardy (elitarny albo zabójczy)",
    "Fighting a dungeon boss": "Walka z bossem lochu", "I'm hidden (sneak attack ready)": "Jestem w ukryciu (atak z ukrycia gotowy)",
    "My summon is fighting": "Mój przywołaniec walczy", "My follower is fighting with me": "Mój towarzysz walczy ze mną", "My follower is down": "Mój towarzysz jest powalony",
    Speech: "Retoryka", Bash: "Uderzenie tarczą",

    // ------------------------------------------------------------- armour looks (gearlook.js)
    Clothes: "Ubrania", Chainmail: "Kolczuga", "Banded Iron": "Żelazny pasowy", "Steel Plate": "Stalowy płytowy", "Ancient Nord": "Starożytny nordycki",
    "Nordic Carved": "Nordycki rzeźbiony", Bonemold: "Kościana forma", Dragonplate: "Smocza płyta", Dragonscale: "Smocze łuski", Studded: "Ćwiekowany",
    Scaled: "Łuskowy", Chitin: "Chitynowy", Stalhrim: "Stalhrimowy", Nightingale: "Słowik", "Mage robes": "Szaty maga", "Destruction robes": "Szaty Zniszczenia",
    "Restoration robes": "Szaty Przywracania", "Alteration robes": "Szaty Przemiany", "Conjuration robes": "Szaty Przywołania", "Illusion robes": "Szaty Iluzji",
    "Archmage robes": "Szaty arcymaga", "Necromancer robes": "Szaty nekromanty", "Miraak's robes": "Szaty Miraaka",
    "Chainmail Hauberk": "Kolczuga", "Chainmail Coif": "Kaptur kolczy", "Chainmail Gloves": "Kolcze rękawice", "Chainmail Boots": "Kolcze buty",


    // ------------------------------------------------------------- item details (ui.js itemDetail): lines, stats and buttons
    "Ring (two can be worn)": "Pierścień (można nosić dwa)", Amulet: "Amulet", light: "lekki", heavy: "ciężki", chest: "tors", head: "głowa", hands: "dłonie", feet: "stopy", shield: "tarcza",
    "Plain ring: an arcane enchanter can put magic on it.": "Zwykły pierścień: na tajemnym stole zaklinacza możesz nałożyć na niego magię.",
    "Plain amulet: an arcane enchanter can put magic on it.": "Zwykły amulet: na tajemnym stole zaklinacza możesz nałożyć na niego magię.",
    "Used at the forge to improve gear.": "Używane w kuźni do ulepszania sprzętu.", "Stolen. Only a fence will buy it.": "Kradzione. Kupi to tylko paser.",
    "You already know these forge recipes.": "Znasz już te przepisy kuźni.",
    "You made this. Shops pay no more than its materials were worth, but you can give it a name.": "To twoje dzieło. Sklepy płacą za nie najwyżej tyle, ile były warte materiały, ale możesz nadać mu imię.",
    "You made this. Shops pay no more than its materials were worth.": "To twoje dzieło. Sklepy płacą za nie najwyżej tyle, ile były warte materiały.",
    "Equip (right hand)": "Załóż (prawa ręka)", Drink: "Wypij", "Coat weapon": "Nasącz broń", Eat: "Zjedz", "Eat (raw)": "Zjedz (na surowo)",
    "With this": "Z tym", "Name it": "Nadaj imię", "Name for this item": "Imię dla tego przedmiotu", "Once a day.": "Raz dziennie.",
    "☆ Favourite": "☆ Ulubione",

    // ------------------------------------------------------------- bag helpers (invqol.js)
    "it's destroyed": "zostanie zniszczony", "you marked it Keep": "oznaczyłeś go jako Zachowaj", "it's on your favourites wheel": "jest na twoim kole ulubionych",
    "it's one of a kind": "jest jedyny w swoim rodzaju", "it's enchanted": "jest zaklęty", "Nothing worn there": "Nic tam nie nosisz", Kept: "Zachowane", Keep: "Zachowaj",
    "No junk to sell.": "Brak rupieci na sprzedaż.", "The merchant won't take any of it.": "Kupiec nic z tego nie weźmie.",
    "Nothing to buy back. You can only undo your last sale in the same town, within an in-game hour.": "Nie ma czego odkupić. Ostatnią sprzedaż możesz cofnąć tylko w tym samym mieście, w ciągu godziny w grze.",
    "The merchant won't trade with a wanted criminal.": "Kupiec nie handluje z poszukiwanym przestępcą.", "The merchant has already sold it on.": "Kupiec już to komuś sprzedał.",
    "Can't buy that back.": "Nie da się tego odkupić.", Drop: "Wyrzuć", "Drop all": "Wyrzuć wszystko", "Drop it": "Wyrzuć", "Sell it": "Sprzedaj",
    "Sell all junk?": "Sprzedać wszystkie rupiecie?", "Too heavy": "Za ciężko",
    "Cheap trinkets and loose gear worse than what you wear. Kept \ue117, favourite, quest, unique, enchanted and handmade things are never in this list.":
      "Tanie błyskotki i luźny sprzęt gorszy od tego, co nosisz. Rzeczy zachowane \ue117, ulubione, z zadań, unikatowe, zaklęte i własnej roboty nigdy nie trafiają na tę listę.",
    "Changed your mind later? “Buy back” undoes it while you're in town (an in-game hour).": "Zmienisz zdanie? „Odkup” cofa to, póki jesteś w mieście (godzina w grze).",
    "Drop or store something": "Wyrzuć albo odłóż coś", "Drop something": "Wyrzuć coś", "Sell something": "Sprzedaj coś", "Take it anyway": "Weź mimo to",
    "Over your limit you can't run and travel slowly.": "Ponad limitem nie możesz biegać i podróżujesz wolno.",

    // ------------------------------------------------------------- favourites wheel (favwheel.js)
    "That can't go on the favourites wheel.": "Tego nie da się dodać do koła ulubionych.", "Removed from favourites.": "Usunięto z ulubionych.",
    "★ Added to favourites. Long-press the map or the compass to open the wheel.": "★ Dodano do ulubionych. Przytrzymaj mapę albo kompas, żeby otworzyć koło.",
    "★ Added to favourites. Press F (or ★ on the bar) to open the wheel.": "★ Dodano do ulubionych. Naciśnij F (albo ★ na pasku), żeby otworzyć koło.",
    "Empty slot.": "Puste miejsce.", "No favourites yet.": "Nie masz jeszcze ulubionych.", "Open Items or Magic, pick something and tap": "Otwórz Przedmioty albo Magię, wybierz coś i stuknij",
    "Close favourites": "Zamknij ulubione", Favourites: "Ulubione", Favourite: "Ulubione", "★ Favourite": "★ Ulubione",

    // ------------------------------------------------------------- market stall and board (market.js, mktboard.js), trade window
    "You can only run a stall in a town where you own a house (or a hall with a shop counter).": "Stragan możesz prowadzić tylko w mieście, w którym masz dom (albo salę z ladą sklepową).",
    "Stolen goods go to a fence, not the market.": "Kradzione rzeczy idą do pasera, nie na targ.", "That's bound to you. It can't be sold.": "To jest z tobą związane. Nie da się tego sprzedać.",
    "Set a price between 1 and 100,000 gold.": "Ustaw cenę od 1 do 100 000 złota.", "That's your own stall.": "To twój własny stragan.",
    "Search the market board": "Szukaj na tablicy targowej", "Take back": "Zabierz", "Gold you give": "Złoto, które dajesz", "Pick from your pack": "Wybierz z plecaka",
    "Your pack": "Twój plecak", Confirmed: "Potwierdzone", Away: "Nieobecny", Choosing: "Wybiera",

    // ------------------------------------------------------------- shop limits, hotbar keys, stacks
    "Traders only sell plain silver and gold jewellery. Gem-set pieces you make at a forge or find.": "Handlarze sprzedają tylko zwykłą srebrną i złotą biżuterię. Tę z klejnotami robisz w kuźni albo znajdujesz.",
    "Traders only sell basic gear. Finer metals you find in the world or forge yourself.": "Handlarze sprzedają tylko podstawowy sprzęt. Szlachetniejsze metale znajdziesz w świecie albo wykujesz sam.",
    Regeneration: "Regeneracja", Backspace: "Backspace", Delete: "Delete", Enter: "Enter",
    "Drag a move onto a slot. Drag slots to swap, or off the bar to clear. 1× / 2× on a spell: single or dual cast.": "Przeciągnij ruch na miejsce. Przeciągaj miejsca, żeby je zamienić, albo poza pasek, żeby wyczyścić. 1× / 2× na zaklęciu: rzut jedną ręką albo oburącz.",
    "Hold a move, then drag it onto a slot (or tap a slot, then a move). Drag slots to swap, or off the bar to clear. 1× / 2×: single or dual cast.": "Przytrzymaj ruch i przeciągnij go na miejsce (albo stuknij miejsce, a potem ruch). Przeciągaj miejsca, żeby je zamienić, albo poza pasek, żeby wyczyścić. 1× / 2×: rzut jedną ręką albo oburącz.",
    "Buy things in town or loot them on the road.": "Kupuj rzeczy w mieście albo zdobywaj je w drodze.",
  });

  const SLOT = { Chest: "Tors", Feet: "Stopy", Head: "Głowa", Hands: "Dłonie", Shield: "Tarcza", Weapon: "Broń", "Main hand": "Prawa ręka", "Off hand": "Lewa ręka", Ring: "Pierścień", Neck: "Szyja", Amulet: "Amulet", Cloak: "Płaszcz", Back: "Plecy" };
  const RAR = { Common: "Zwykły", Uncommon: "Niepospolity", Rare: "Rzadki", Epic: "Epicki", Legendary: "Legendarny", Unique: "Unikat" };
  const SCHOOL = { Destruction: "Zniszczenie", Restoration: "Przywracanie", Alteration: "Przemiana", Conjuration: "Przywołanie", Illusion: "Iluzja", Mysticism: "Mistycyzm" };
  const LEVEL = { Novice: "Nowicjusz", Apprentice: "Uczeń", Adept: "Adept", Expert: "Ekspert", Master: "Mistrz" };
  const LOOK = { Clothes: "Ubrania", Hide: "Futrzany", Fur: "Futrzany", Leather: "Skórzany", Studded: "Ćwiekowany", Scaled: "Łuskowy", Elven: "Elfi", Glass: "Szklany",
    Chitin: "Chitynowy", Stalhrim: "Stalhrimowy", Dragonscale: "Ze smoczych łusek", Forsworn: "Krzywoprzysięzców", "Thieves Guild": "Gildii Złodziei", Nightingale: "Słowika",
    "Dark Brotherhood": "Mrocznego Bractwa", Chainmail: "Kolczuga", Iron: "Żelazny", "Banded Iron": "Żelazny pasowy", Steel: "Stalowy", "Steel Plate": "Stalowy płytowy",
    "Ancient Nord": "Starożytny nordycki", "Nordic Carved": "Nordycki rzeźbiony", Orcish: "Orkowy", Dwarven: "Krasnoludzki", Bonemold: "Kościana forma", Ebony: "Hebanowy",
    Daedric: "Daedryczny", Dragonplate: "Ze smoczej kości", Imperial: "Cesarski", Stormcloak: "Gromowładnych", Wood: "Drewniany" };
  I18N_EXTRA.pat.push(
    // gear slot buttons: "Chest: Hide Armor (Common)"
    [/^(Chest|Feet|Head|Hands|Shield|Weapon|Main hand|Off hand|Ring|Neck|Amulet|Cloak|Back): (.+) \((Common|Uncommon|Rare|Epic|Legendary|Unique)\)$/, (m) => `${SLOT[m[1]]}: ${N(m[2])} (${RAR[m[3]]})`],
    [/^Nic tu nie ma\. Buy things in town or loot them on the road\.$/, () => "Nic tu nie ma. Kupuj rzeczy w mieście albo zdobywaj je w drodze."],

    // item details (ui.js itemDetail)
    [/^Sells best in (.+) right now \(about (\d[\d,]*) gold each\)\.$/, (m) => `Najlepiej sprzedasz to teraz w: ${N(m[1])} (około ${m[2]} złota za sztukę).`],
    [/^Plain (ring|amulet): an arcane enchanter can put magic on it \(holds (\d+)% more magic than plain silver\)\.$/, (m) => `Zwykły ${m[1] === "ring" ? "pierścień" : "amulet"}: na tajemnym stole zaklinacza możesz nałożyć na niego magię (mieści o ${m[2]}% więcej magii niż zwykłe srebro).`],
    [/^Restores (\d+) (health|magicka|stamina)$/, (m) => `Przywraca ${m[1]} ${{ health: "zdrowia", magicka: "magii", stamina: "wytrzymałości" }[m[2]]}`],
    [/^Teaches (.+) \(you know it\)$/, (m) => `Uczy: ${N(m[1])} (już znasz)`],
    [/^Casts (.+) instead of swinging$/, (m) => `Rzuca ${N(m[1])} zamiast zamachu`],
    [/^Casts (.+)$/, (m) => `Rzuca: ${N(m[1])}`],
    [/^Effects: (.+?)(?: · Found: (.+))?$/, (m) => `Efekty: ${m[1].split(", ").map(N).join(", ")}${m[2] ? ` · Występuje: ${N(m[2])}` : ""}`],
    [/^While worn: (.+)$/, (m) => `Gdy noszone: ${N(m[1])}`],
    [/^Recharge \((.+)\)$/, (m) => `Naładuj (${N(m[1])})`],
    [/^Ready in (\d+) s$/, (m) => `Gotowe za ${m[1]} s`],
    [/^Read it to learn new forge recipes: (.+)\.$/, (m) => `Przeczytaj, żeby poznać nowe przepisy kuźni: ${m[1].split(", ").map(N).join(", ")}.`],
    [/^(.+)\. A new meal replaces the last one's effect\.$/, (m) => `${N(m[1] + ".").replace(/\.$/, "")}. Nowy posiłek zastępuje działanie poprzedniego.`],
    [/^([A-Z][A-Za-z' ]+?) (\d+(?:\.\d+)?)( for (\d+) min)?$/, (m) => { const n = N(m[1]); return n === m[1] ? null : `${n} ${m[2]}${m[3] ? ` przez ${m[4]} min` : ""}`; }],
    // the gear preview's caption: "Worn · Hide"
    [/^(Worn|With this|Now) · (.+)$/, (m) => `${{ Worn: "Noszone", "With this": "Z tym", Now: "Teraz" }[m[1]]} · ${LOOK[m[2]] || N(m[2])}`],
    // spell details in the Magic menu: "Adept Destruction ·  above your Destruction (15 of 50): costs more and fizzles 23% of the time"
    [/^(Novice|Apprentice|Adept|Expert|Master) (Destruction|Restoration|Alteration|Conjuration|Illusion|Mysticism)(?: · (.+?) · no magicka: a short rest between casts)?(?: · (\S*) ?above your \w+ \((\d+) of (\d+)\): costs more and fizzles (\d+)% of the time)?$/,
      (m) => `${SCHOOL[m[2]]} · ${LEVEL[m[1]]}${m[3] ? ` · ${N(m[3])} · bez magii: krótki odpoczynek między rzutami` : ""}${m[5] ? ` · ${m[4] ? m[4] + " " : ""}ponad twoją umiejętność (${m[5]} z ${m[6]}): kosztuje więcej i w ${m[7]}% przypadków gaśnie` : ""}`],
    // a racial power with " Once a day." after it
    [/^(.+\.) Once a day\.$/, (m) => { const r = N(m[1]); return r === m[1] ? null : `${r} Raz dziennie.`; }],
    // bag helpers
    [/^(.+) is no longer marked Keep\.$/, (m) => `${N(m[1])}: już nie ma znaczka Zachowaj.`],
    [/^ ?(.+) marked Keep\. Bulk selling will leave it alone\.$/, (m) => ` ${N(m[1])}: oznaczono jako Zachowaj. Hurtowa sprzedaż go pominie.`],
    [/^it's worth (\S+) gold( each|\d*)?$/, (m) => `jest wart ${m[1]} złota${m[2] ? " za sztukę" : ""}`],
    [/^Sold (\S+) thing\S* of junk for (\S+) gold\.$/, (m) => `Sprzedano ${m[1]} ${pl(m[1], "rupieć", "rupiecie", "rupieci")} za ${m[2]} złota.`],
    [/^Bought back (.+) for (\d[\d,]*) gold\.$/, (m) => `Odkupiono: ${N(m[1])} za ${m[2]} złota.`],
    [/^You'd better hold on to the (.+)\.$/, (m) => `Lepiej zatrzymaj: ${N(m[1])}.`],
    [/^You leave (.+?)( ×\d+)? behind\.$/, (m) => `Zostawiasz: ${N(m[1])}${m[2] || ""}.`],
    [/^ ?Sell all junk · (\d+) · (\d[\d,]*)g$/, (m) => ` Sprzedaj rupiecie · ${m[1]} · ${m[2]} zł`],
    [/^↶ Buy back (.+) · (\d[\d,]*)g$/, (m) => `↶ Odkup ${N(m[1])} · ${m[2]} zł`],
    [/^Drop (.+?)( ×\d+)?\?$/, (m) => `Wyrzucić: ${N(m[1])}${m[2] || ""}?`],
    [/^Sell (.+?)( ×\d+)?\?$/, (m) => `Sprzedać: ${N(m[1])}${m[2] || ""}?`],
    [/^Are you sure\? (.+)\. Dropped things are gone for good\.$/, (m) => `Na pewno? ${cap(m[1].split(", ").map((x) => N(low(x))).join(", "))}. Wyrzucone rzeczy przepadają na zawsze.`],
    [/^Are you sure\? (.+)\. You can buy it back while you're in town, within an in-game hour\.$/, (m) => `Na pewno? ${cap(m[1].split(", ").map((x) => N(low(x))).join(", "))}. Możesz to odkupić, póki jesteś w mieście, w ciągu godziny w grze.`],
    [/^(.+) would put you at (\d+\/\d+)\. Over your limit you can't run and travel slowly\.$/, (m) => `${N(m[1])}: obciążenie wzrośnie do ${m[2]}. Ponad limitem nie możesz biegać i podróżujesz wolno.`],
    [/^(-?\d+(?:\.\d+)?) (.+?) vs (-?\d+(?:\.\d+)?) worn$/, (m) => `${m[1]} ${N(m[2])} vs ${m[3]} noszone`],
    // favourites wheel
    [/^The wheel holds (\d+)\. Take something off first\.$/, (m) => `Koło mieści ${m[1]} ${pl(m[1], "rzecz", "rzeczy", "rzeczy")}. Najpierw coś zdejmij.`],
    [/^You don't have (.+) right now\.$/, (m) => `Nie masz teraz: ${N(m[1])}.`],
    [/^(.+) can't be queued for a fight\.$/, (m) => `${N(m[1])}: nie da się tego przygotować do walki.`],
    [/^ ?(.+) queued: in your next fights you'll drink (\d+) potions? without saving them\.$/, (m) => ` ${N(m[1])} w kolejce: w następnych walkach wypijesz ${m[2]} ${pl(m[2], "miksturę", "mikstury", "mikstur")} bez oszczędzania.`],
    [/^(.+) is already worn\.$/, (m) => `${N(m[1])}: już to nosisz.`],
    [/^(.+) no longer readied\.$/, (m) => `${N(m[1])}: już nieprzygotowane.`],
    [/^ ?(.+) readied: Smart AI opens your fights with it when it can\.$/, (m) => ` ${N(m[1])} przygotowane: Sprytna SI zacznie od tego walkę, gdy się da.`],
    // market, trade window
    [/^Your stall holds (\d+) things at a time\.$/, (m) => `Twój stragan mieści naraz ${m[1]} ${pl(m[1], "rzecz", "rzeczy", "rzeczy")}.`],
    [/^(.+) is back in your pack\.$/, (m) => `${N(m[1])}: z powrotem w plecaku.`],
    [/^You open (\d+) parcel\S*: (.+)\.$/, (m) => `Otwierasz ${m[1]} ${pl(m[1], "paczkę", "paczki", "paczek")}: ${m[2].split(", ").map((x) => { const q = x.match(/^(.+?)( ×\d+)?$/); return N(q[1]) + (q[2] || ""); }).join(", ")}.`],
    [/^· last sold for ~(\d[\d,]*)(.*)$/, (m) => `· ostatnio sprzedane za ~${m[1]}${m[2]}`],
    [/^You ask (.+) to trade\.$/, (m) => `Proponujesz wymianę: ${m[1]}.`],
    [/^You ask (.+) to trade\. The window opens when they say yes\.$/, (m) => `Proponujesz wymianę: ${m[1]}. Okno otworzy się, gdy się zgodzi.`],
    [/^The window opens when they say yes\.$/, () => "Okno otworzy się, gdy się zgodzi."],
    // hotbar, item comparison, guild cloaks
    [/^Slot (\S+): tap a move to put it here, or another slot to swap\.$/, (m) => `Miejsce ${m[1]}: stuknij ruch, żeby go tu wstawić, albo inne miejsce, żeby je zamienić.`],
    [/^Takes both hands: your (.+?) comes off \((?:−(\d+) armour, |\S*)no Shield bash\)$/, (m) => `Zajmuje obie ręce: ${N(m[1])} zostaje zdjęte (${m[2] ? `−${m[2]} pancerza, ` : ""}bez uderzenia tarczą)`],
    [/^You have no (.+): it can only bash until you get some$/, (m) => `Nie masz: ${N(m[1])}; do tego czasu można nim tylko uderzać`],
    [/^ ?Promoted to (.+)! The quartermaster sends you a (.+)\.$/, (m) => ` Awans: ${N(m[1])}! Kwatermistrz przysyła ci: ${N(m[2])}.`],
    [/^ ?The (.+) give you their colours: (.+)\.$/, (m) => ` ${N(m[1])} dają ci swoje barwy: ${N(m[2])}.`],
  );
})();
