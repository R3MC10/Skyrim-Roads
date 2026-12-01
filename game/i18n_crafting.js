/* i18n_crafting.js: Polish translations (full-translation batch). Owned by one translator batch; see the guide at the top of i18n.js.
   Area: crafting_gathering — forge, smelting, tanning, jewellery, alchemy, enchanting (and enchantment effect lines), cooking,
   gathering, herbalist's notes, fishing, hunting, mining, the market card and the crafting mini-game instructions.
   Loaded BEFORE i18n.js: exact lines go to I18N_EXTRA.words, sentences with values go to I18N_STORY.pats (one sentence at a time).
   Names of items, ingredients, fish and places are NOT here: the names batch does those. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = {
    // ---- crafting stations and the crafting mini-games (craftgames.js)
    "At the anvil": "Przy kowadle", "At the smelter": "Przy piecu hutniczym", "At the workbench": "Przy stole warsztatowym", "At the alchemy lab": "W pracowni alchemicznej",
    "At the arcane enchanter": "Przy stole zaklinacza", "Crafting mini-game": "Minigra rzemiosła",
    "Tap when the closing ring meets the gold mark. Three cuts.": "Dotknij, gdy zaciskający się krąg trafi na złoty znak. Trzy cięcia.",
    "Watch the points light up, then tap them in the same order.": "Patrz, jak punkty się zapalają, a potem dotknij ich w tej samej kolejności.",
    "to fan the fire. Keep the heat inside the gold band until the ingot pours.": "miech, żeby rozdmuchać ogień. Trzymaj żar w złotym pasku, aż sztaba się wyleje.",
    "to fan the fire.": "miech, żeby rozdmuchać ogień.", "Keep the heat inside the gold band until the ingot pours.": "Trzymaj żar w złotym pasku, aż sztaba się wyleje.",
    "(or the anvil) when the marker is in the glow. Three strikes.": "(albo kowadło), gdy znacznik jest w poświacie. Trzy uderzenia.",
    ". Let go when the mix matches the colour on the right. Twice.": ". Puść, gdy mikstura ma kolor taki jak po prawej. Dwa razy.",
    "Let go when the mix matches the colour on the right.": "Puść, gdy mikstura ma kolor taki jak po prawej.", "Twice.": "Dwa razy.", "Three strikes.": "Trzy uderzenia.",
    Strike: "Uderz", Pump: "Miech", Cut: "Tnij", Stir: "Mieszaj", Hold: "Przytrzymaj", Tap: "Dotknij", "Hold to pump": "Przytrzymaj, by dmuchać", "Hold to stir": "Przytrzymaj, by mieszać",
    "Get the fire going…": "Rozpal ogień…", "Watch…": "Patrz…", "A clean cut!": "Czyste cięcie!", "Good cut": "Dobre cięcie", "Ragged cut": "Poszarpane cięcie",
    "Just right!": "W sam raz!", "Off colour": "Zły kolor", "Wrong point": "Zły punkt", "Too late!": "Za późno!", "Now trace it!": "Teraz to odtwórz!",
    "The heat runs wild and the ore turns to slag": "Żar wymyka się spod kontroli i ruda zmienia się w żużel", "Your knife slips and the hide tears": "Nóż ci się ześlizguje i skóra się rozdziera",
    Botched: "Spartaczone", "Botched!": "Spartaczone!", "Minigame style": "Styl minigier", "Simple (one tap)": "Prosty (jedno dotknięcie)", "Unique per move": "Inny dla każdego ruchu",
    // ---- crafting lists and quick craft (craftqol.js)
    "You make": "Robisz", "You get": "Dostajesz", "You cook": "Gotujesz", "You brew": "Warzysz", "At the workbench you make": "Przy stole warsztatowym robisz",
    "· ★ pinned first": "· ★ przypięte na górze", " · ★ pinned first": " · ★ przypięte na górze", "Favourite mixes": "Ulubione mieszanki",
    "You can't brew any of your favourite mixes right now.": "Teraz nie uwarzysz żadnej z ulubionych mieszanek.",
    "You don't know an effect these share yet.": "Nie znasz jeszcze wspólnego efektu tych składników.", "The workbench is at your plot.": "Stół warsztatowy jest na twojej działce.",
    "an unenchanted weapon or piece of armor": "niezaklęta broń albo część pancerza", "a known effect (break enchanted gear here to learn one)": "znany efekt (rozbierz tu zaklęty sprzęt, żeby go poznać)",
    "a filled soul gem (court wizards sell them)": "wypełniony klejnot duszy (sprzedają je nadworni magowie)", "you ran out of materials": "skończyły ci się materiały",
    "Can make now": "Do zrobienia teraz", "Nothing here you can make from what you carry. Switch off “Can make now” to see what's missing.": "Z tego, co masz, nic tu nie zrobisz. Wyłącz „Do zrobienia teraz”, żeby zobaczyć, czego brakuje.",
    // ---- enchanting
    "Pick an unenchanted weapon, piece of armor, ring or amulet.": "Wybierz niezaklętą broń, część pancerza, pierścień albo amulet.",
    "Weapons only.": "Tylko broń.", "That isn't enchanted.": "To nie jest zaklęte.", "You don't know that enchantment.": "Nie znasz tego zaklęcia.",
    "This old magic is too strange to learn from.": "Ta dawna magia jest zbyt dziwna, żeby się z niej czegoś nauczyć.",
    "This piece is one of a kind. Its magic won't come loose.": "To przedmiot jedyny w swoim rodzaju. Jego magii nie da się wydobyć.",
    "The mask's old magic won't come loose. It isn't something you can break for its secrets.": "Dawnej magii maski nie da się wydobyć. Tego nie rozbierzesz, by poznać jego sekrety.",
    "The rune breaks and the soul slips out of the gem.": "Runa pęka, a dusza wymyka się z klejnotu.", "The soul gem is spent.": "Klejnot duszy jest zużyty.",
    "Breaking it would teach you nothing.": "Rozbicie tego niczego cię nie nauczy.",
    ", it cowers": ", kuli się", ", it flees": ", ucieka", " · soul marked": " · dusza naznaczona", "· soul marked": "· dusza naznaczona",
    "+reaping (finishing)": "+żniwo (dobicie)", " +reaping (finishing)": " +żniwo (dobicie)", " +reaping": " +żniwo", "✧ banished to Oblivion": "✧ odesłany do Otchłani", " ✧ banished to Oblivion": " ✧ odesłany do Otchłani",
    " chain lightning": " łańcuch błyskawic", "chain lightning": "łańcuch błyskawic",
    // ---- rune spells (runecraft.js)
    "The best bought spell of this tier": "Najlepsze kupione zaklęcie tego kręgu", ", also hitting the rest of its row": ", trafia też resztę szeregu",
    "never misses, may stagger": "nigdy nie chybia, może zachwiać wrogiem", "Power budget": "Budżet mocy",
    // ---- jewellery
    "A college ring that keeps your magicka flowing.": "Pierścień z Akademii, dzięki któremu magia płynie bez przerwy.",
    "Three brothers broke it apart. Whole again, it makes you sturdier in every way.": "Trzej bracia rozbili go na części. Znowu cały czyni cię silniejszym pod każdym względem.",
    "Whoever wears it is hard to say no to.": "Temu, kto go nosi, trudno odmówić.", "Worn by a hunter who never missed and was never caught.": "Nosił go łowca, który nigdy nie chybił i nigdy nie dał się złapać.",
    // ---- cooking and fishing
    "Use the cooking pot at the inn.": "Użyj kociołka w karczmie.", "Your fire is already burning.": "Twoje ognisko już płonie.", "You can't eat that.": "Tego nie zjesz.",
    "There's no such recipe.": "Nie ma takiego przepisu.", "A splash, and nothing on the hook.": "Plusk, a na haczyku nic.", "The line goes slack. Gone.": "Żyłka się luzuje. Uciekła.",
    Cook: "Gotuj", Brew: "Warz",
    "Fishing: cast near a river, lake or the sea.": "Wędkarstwo: zarzucaj blisko rzeki, jeziora albo morza.",
    "Fishing: a wider safe band, a stronger line and more rare bites.": "Wędkarstwo: szersze bezpieczne pole, mocniejsza żyłka i więcej rzadkich brań.",
    "Fishing: a much wider safe band, the strongest line, and rare fish bite far more often.": "Wędkarstwo: dużo szersze bezpieczne pole, najmocniejsza żyłka, a rzadkie ryby biorą znacznie częściej.",
    // ---- hunting and skinning
    "A bull elk stands broadside in a clearing. It sees you and lowers its antlers.": "Byk łosia stoi bokiem na polanie. Widzi cię i opuszcza poroże.",
    "A deer lifts its head from the grass, ears twitching. You nock an arrow, but it's already wheeling to run.": "Jeleń podnosi łeb znad trawy, strzyże uszami. Nakładasz strzałę, ale on już zawraca do ucieczki.",
    "A horker heaves itself up off the shingle and bellows at you, tusks bared.": "Horker dźwiga się z kamyków i ryczy na ciebie, szczerząc kły.",
    "A shaggy goat watches you from a rock ledge, chewing. Then it charges, horns first.": "Kudłata koza obserwuje cię z półki skalnej, przeżuwając. Potem szarżuje, rogami naprzód.",
    "Skinning: every hide comes off whole.": "Oprawianie: każda skóra schodzi w całości.",
    "Skinning: whole hides, often an extra one, more meat and more trophies.": "Oprawianie: całe skóry, często jedna więcej, więcej mięsa i trofeów.",
    // ---- pickpocketing mini-game
    "Slip your hand in": "Wsuń rękę", "Now pull it out": "Teraz ją wyciągnij", "Got it.": "Mam to.", "They turn around…": "Odwracają się…", "Your hand bumps them…": "Twoja ręka ich trąca…",
    "Walk away": "Odejdź", "while your hand is over the purse. Twice: in, then out.": "kiedy ręka jest nad sakiewką. Dwa razy: do środka, potem na zewnątrz.",
    Pickpocketing: "Kradzież kieszonkowa",
    // ---- combat mini-games (mg_games.js)
    "Block as the claws strike": "Blokuj, gdy uderzają pazury", "Block as the spell hits": "Blokuj, gdy trafia zaklęcie", "Raise your shield as the arrow arrives": "Podnieś tarczę, gdy nadlatuje strzała",
    "Shove forward as the foe meets your shield": "Pchnij do przodu, gdy wróg uderzy w tarczę", "Both thumbs: tap each orb on the line": "Oba kciuki: dotykaj każdej kuli na linii",
    "Drag the light from you to your ally": "Przeciągnij światło od siebie do sojusznika", "Hold as the word glows, let go on its echo": "Trzymaj, gdy słowo jaśnieje, puść na jego echu",
    "Hold on the first word, let go on the last": "Trzymaj na pierwszym słowie, puść na ostatnim", "Hold steady on the crystal until the frost fills": "Trzymaj na krysztale, aż wypełni go szron",
    "Hold to charge, let go in the sweet spot (not too long!)": "Przytrzymaj, by naładować, puść w dobrym miejscu (nie za długo!)", "Hold to wind up, let go at the top": "Przytrzymaj, by się zamachnąć, puść na górze",
    "Hold, let go in the gold, then tap on the mark": "Przytrzymaj, puść w złotym polu, a potem dotknij znaku", "Stab on each beat: three quick ones": "Dźgaj w rytm: trzy szybkie",
    "Stab twice, on the beats": "Dźgnij dwa razy, w rytm", "Strike while the foe looks away": "Uderz, gdy wróg odwraca wzrok", "Swipe along the arc, let go as the glint reaches the end": "Przesuń po łuku, puść, gdy błysk dotrze do końca",
    "Tap as the hammer hits the ring": "Dotknij, gdy młot trafia w krąg", "Tap as the mace swings through the bottom": "Dotknij, gdy buzdygan przechodzi przez dół zamachu",
    "Tap left or right as each side lights up": "Dotykaj lewej lub prawej strony, gdy się zapala", "Tap left, then right, as each blade hits the line": "Dotknij lewej, potem prawej, gdy każde ostrze trafia w linię",
    "Tap the mirror image of each glowing point": "Dotykaj lustrzanego odbicia każdego świecącego punktu", "Tap the star in order, then hold the portal open": "Dotykaj gwiazdy po kolei, a potem trzymaj portal otwarty",
    "Tap when the crosshair settles on the mark": "Dotknij, gdy celownik zatrzyma się na znaku", "Thrust when the gap lines up": "Pchnij, gdy luka się zrówna",
    "Turn each piece until its spike meets a dot": "Obracaj każdy element, aż jego kolec trafi na kropkę",
    // ---- gathering and the herbalist's notes
    "night, out in the wild": "nocą, na dziczy", "daytime meadows": "łąki za dnia", "(Green Thumb)": "(Zielona Ręka)", " (Green Thumb)": " (Zielona Ręka)",
    "the Rift's autumn woods": "jesienne lasy Rozpadliny", "Solstheim's ash wastes": "popielne pustkowia Solstheimu", grassland: "łąki", tundra: "tundra", forests: "lasy",
    "pine forests": "bory sosnowe", marshes: "mokradła", snowfields: "śnieżne pola", "volcanic hot springs": "wulkaniczne gorące źródła", "rocky hills": "skaliste wzgórza",
    mountainsides: "zbocza gór", "sold by alchemists": "sprzedają alchemicy",
    "helps you,": "pomaga tobie,", "makes poisons.": "tworzy trucizny.", red: "czerwony", " Herbalist's notes": " Notatki zielarza", "Herbalist's notes": "Notatki zielarza",
    // ---- the market card (economy.js)
    "Short of": "Brakuje:", "(dearer), plenty of": "(drożej), za to dużo:", "Trade runs from here:": "Trasy handlowe stąd:",
    "No trade runs pay from here yet. Ore, ingots, pelts, food and ingredients can be run between towns once your Mercantile is high enough.":
      "Stąd nie opłaca się jeszcze żadna trasa handlowa. Rudę, sztaby, skóry, jedzenie i składniki można wozić między miastami, gdy twój Handel będzie dość wysoki.",
    "Everything players buy pushes a price up here, everything sold pushes it down; it fades over a day or two.":
      "Wszystko, co gracze tu kupią, podbija cenę, a wszystko, co sprzedadzą, ją obniża; to mija po dniu lub dwóch.",
    ore: "ruda", ingots: "sztaby", "leather & pelts": "skóry i futra", food: "jedzenie", ingredients: "składniki", potions: "mikstury", weapons: "broń", armour: "pancerze",
    "▲ ore": "▲ ruda", "▼ ore": "▼ ruda", "▲ ingots": "▲ sztaby", "▼ ingots": "▼ sztaby", "▲ leather & pelts": "▲ skóry i futra", "▼ leather & pelts": "▼ skóry i futra", "▲ food": "▲ jedzenie", "▼ food": "▼ jedzenie", "▲ ingredients": "▲ składniki", "▼ ingredients": "▼ składniki", "▲ potions": "▲ mikstury", "▼ potions": "▼ mikstury", "▲ weapons": "▲ broń", "▼ weapons": "▼ broń", "▲ armour": "▲ pancerze", "▼ armour": "▼ pancerze", "▲ magic goods": "▲ magiczne towary", "▼ magic goods": "▼ magiczne towary", "▲ gems & jewellery": "▲ klejnoty i biżuteria", "▼ gems & jewellery": "▼ klejnoty i biżuteria", "▲ arrows & bolts": "▲ strzały i bełty", "▼ arrows & bolts": "▼ strzały i bełty", "▲ odds and ends": "▲ różności", "▼ odds and ends": "▼ różności",
    "magic goods": "magiczne towary", "gems & jewellery": "klejnoty i biżuteria", "arrows & bolts": "strzały i bełty", "odds and ends": "różności",
    // ---- ammo, mining
    "Bows now need arrows. You find a quiver of 40 Iron Arrows in your pack. Blacksmiths and general stores sell more.":
      "Łuki potrzebują teraz strzał. W plecaku znajdujesz kołczan z 40 żelaznymi strzałami. Kowale i sklepy ogólne sprzedają więcej.",
    "The rock gave up nothing this time.": "Tym razem skała nic nie oddała.", "Take it": "Weź", "Leave": "Zostaw",
    Space: "Spacja", Enter: "Enter",
  };
  for (const [k, v] of Object.entries(W)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;

  /* enchantment effect lines: {m} is the size, filled in by the game */
  const P = [
    ["{m} damage on a hit, and you heal that much.", "{m} obrażeń przy trafieniu i tyle samo leczysz."],
    ["{m} extra damage to the undead, and a 15% chance they flee in fear for a turn.", "{m} dodatkowych obrażeń nieumarłym i 15% szans, że w strachu uciekną na turę."],
    ["{m} fire damage on a hit, and it may set them burning.", "{m} obrażeń od ognia przy trafieniu; może podpalić wroga."],
    ["{m} frost damage on a hit; it chills and slows them.", "{m} obrażeń od zimna przy trafieniu; mrozi i spowalnia wroga."],
    ["{m} shock damage on a hit; it jolts casters.", "{m} obrażeń od porażenia przy trafieniu; wstrząsa magami."],
    ["{m}% chance a hit calms a person or beast (not much above your level, not a boss) for 2 turns.", "{m}% szans, że trafienie uspokoi człowieka lub zwierzę (niewiele powyżej twojego poziomu, nie bossa) na 2 tury."],
    ["{m}% chance a hit paralyzes them for a turn.", "{m}% szans, że trafienie sparaliżuje wroga na turę."],
    ["Bosses and dragons shrug it off, and it needs a short rest between.", "Bossowie i smoki się tym nie przejmują, a między użyciami potrzebny jest krótki odpoczynek."],
    ["{m}% chance a hit sends a living foe (not much above your level, not a boss) cowering for a turn.", "{m}% szans, że trafienie sprawi, iż żywy wróg (niewiele powyżej twojego poziomu, nie boss) skuli się na turę."],
    ["{m}% chance a weapon hit is a critical.", "{m}% szans na trafienie krytyczne bronią."], ["{m}% chance to dodge a blow completely.", "{m}% szans na całkowity unik ciosu."],
    ["+{m} Alchemy: stronger potions.", "+{m} Alchemia: mocniejsze mikstury."], ["+{m} carry weight.", "+{m} udźwigu."],
    ["+{m} Heavy Armor: heavy pieces protect more.", "+{m} Ciężki pancerz: ciężkie części chronią lepiej."], ["+{m} Light Armor: light pieces protect more.", "+{m} Lekki pancerz: lekkie części chronią lepiej."],
    ["+{m} Lockpicking: locks open more often.", "+{m} Otwieranie zamków: zamki częściej ustępują."], ["+{m} Smithing: improve gear further at the grindstone.", "+{m} Kowalstwo: ulepszaj sprzęt dalej przy kamieniu szlifierskim."],
    ["+{m} Speechcraft: talk your way through more.", "+{m} Retoryka: więcej wygadasz."],
    ["Alteration spells cost {m}% less.", "Zaklęcia Przemiany kosztują o {m}% mniej."], ["Conjuration spells cost {m}% less.", "Zaklęcia Przywołania kosztują o {m}% mniej."],
    ["Illusion spells cost {m}% less.", "Zaklęcia Iluzji kosztują o {m}% mniej."], ["Destruction spells do {m}% more damage.", "Zaklęcia Zniszczenia zadają o {m}% więcej obrażeń."],
    ["Healing spells heal {m}% more.", "Zaklęcia leczące leczą o {m}% więcej."], ["Blocking takes another {m}% off a blow.", "Blokowanie zdejmuje z ciosu kolejne {m}%."],
    ["Bows and crossbows do {m}% more damage.", "Łuki i kusze zadają o {m}% więcej obrażeń."], ["One-handed weapons do {m}% more damage.", "Broń jednoręczna zadaje o {m}% więcej obrażeń."],
    ["Two-handed weapons do {m}% more damage.", "Broń dwuręczna zadaje o {m}% więcej obrażeń."],
    ["Each hit takes {m} magicka from them and gives it to you (and does a third of that as damage).", "Każde trafienie zabiera wrogowi {m} magii i oddaje ją tobie (a jedną trzecią tego zadaje jako obrażenia)."],
    ["Each hit takes {m} stamina from them and gives it to you (and does a third of that as damage).", "Każde trafienie zabiera wrogowi {m} wytrzymałości i oddaje ją tobie (a jedną trzecią tego zadaje jako obrażenia)."],
    ["Fire mages, flame atronachs and fire breath hurt you {m}% less.", "Magowie ognia, ogniste atronachy i ognisty oddech ranią cię o {m}% słabiej."],
    ["Frost mages, ice wraiths and frost breath hurt you {m}% less.", "Magowie mrozu, lodowe zjawy i mroźny oddech ranią cię o {m}% słabiej."],
    ["Storm mages and storm atronachs hurt you {m}% less.", "Magowie burzy i burzowe atronachy ranią cię o {m}% słabiej."],
    ["Spiders, chaurus, spriggans and other poisonous foes hurt you {m}% less.", "Pająki, chaurusy, sprigganki i inni jadowici wrogowie ranią cię o {m}% słabiej."],
    ["Mages and dragons hurt you {m}% less.", "Magowie i smoki ranią cię o {m}% słabiej."],
    ["Health comes back {m}% faster on the road, and in fights you heal a little every turn.", "Zdrowie wraca o {m}% szybciej w drodze, a w walce co turę trochę się leczysz."],
    ["Magicka comes back {m}% faster.", "Magia wraca o {m}% szybciej."], ["Stamina comes back {m}% faster.", "Wytrzymałość wraca o {m}% szybciej."],
    ["Prices are {m}% better when you buy and sell.", "Ceny przy kupnie i sprzedaży są o {m}% lepsze."], ["Wounds bleed for {m} a turn for 3 turns.", "Rany krwawią za {m} na turę przez 3 tury."],

    // crafting results
    ["Botched! The {item} cracks on the anvil.", "Spartaczone! {item} pęka na kowadle."], ["The {item} cracks on the anvil.", "{item} pęka na kowadle."], ["You save {mats}.", "Odzyskujesz: {mats}."],
    ["You work {n} batch, but on the last one: {what}.", "Robisz {n} partię, ale przy ostatniej: {what}."],
    ["You work {n} batches, but on the last one: {what}.", "Robisz {n} {n:pl:partię|partie|partii}, ale przy ostatniej: {what}."],
    ["The heat runs wild and the ore turns to slag.", "Żar wymyka się spod kontroli i ruda zmienia się w żużel."], ["Your knife slips and the hide tears.", "Nóż ci się ześlizguje i skóra się rozdziera."],
    ["You smelt {mats} into {n} {item}.", "Wytapiasz {mats} i dostajesz {item} ×{n}."], ["You tan {mats} into {n} {item}.", "Garbujesz {mats} i dostajesz {item} ×{n}."],
    ["Strike {k} of 3", "Uderzenie {k} z 3"], ["Cut {k} of 3", "Cięcie {k} z 3"], ["Stir {k} of 2", "Mieszanie {k} z 2"], ["Point {k} of 5", "Punkt {k} z 5"], ["Pouring… {n} s", "Wylewanie… {n} s"],
    ["Brew {n} × {item}", "Uwarz {item} × {n}"], ["Cook {n} × {item}", "Ugotuj {item} × {n}"], ["Make {n} × {item}", "Zrób {item} × {n}"],
    ["Improve {item} {n} step", "Ulepsz {item} o {n} stopień"], ["Improve {item} {n} steps", "Ulepsz {item} o {n} {n:pl:stopień|stopnie|stopni}"],
    ["Uses {list}.", "Zużywa: {list}."], ["You get {n} in all.", "Łącznie dostajesz {n}."], ["Enough for {n}", "Wystarczy na {n}"],
    ["{r} of {n} ready", "Gotowe: {r} z {n}"], ["{r} of {n} ready · ★ pinned first", "Gotowe: {r} z {n} · ★ przypięte na górze"], ["Missing: {list}.", "Brakuje: {list}."],
    ["You improve it {n} time: {got}.", "Ulepszasz to {n} raz: {got}."], ["You improve it {n} times: {got}.", "Ulepszasz to {n} {n:pl:raz|razy|razy}: {got}."],
    ["You stopped after {n}: {why}.", "Przerwano po {n}: {why}."],
    ["You make {list} ({n} batches).", "Robisz: {list} ({n} {n:pl:partia|partie|partii})."], ["You brew {list} ({n} batches).", "Warzysz: {list} ({n} {n:pl:partia|partie|partii})."],
    ["You cook {list} ({n} batches).", "Gotujesz: {list} ({n} {n:pl:partia|partie|partii})."], ["You get {list} ({n} batches).", "Dostajesz: {list} ({n} {n:pl:partia|partie|partii})."],
    ["You make {list}.", "Robisz: {list}."], ["You get {list}.", "Dostajesz: {list}."], ["You cook {list}.", "Gotujesz: {list}."], ["You brew {list}.", "Warzysz: {list}."],
    ["At the workbench you make {list}.", "Przy stole warsztatowym robisz: {list}."],
    // enchanting results
    ["The {item} crumbles into light.", "{item} rozpada się w światło."], ["You learned {effect}.", "Poznałeś: {effect}."],
    ["You already know {effect}.", "Już znasz: {effect}."], ["{effect} can't go on that.", "{effect} nie pasuje do tego."], ["It fits: {slots}.", "Pasuje do: {slots}."],
    ["The {item} is unharmed, but the soul gem is spent.", "{item} jest cały, ale klejnot duszy jest zużyty."],
    // rune spells
    ["{el} can't be cast as {dl}.", "{el}: tego nie rzucisz jako {dl}."], ["{mod} doesn't fit {el} {dl}.", "{mod} nie pasuje do: {el} {dl}."],
    ["You can keep {n} rune spells.", "Możesz mieć {n} {n:pl:zaklęcie runiczne|zaklęcia runiczne|zaklęć runicznych}."], ["Forget one first.", "Najpierw zapomnij jedno."],
    ["New rune for the Rune table: {list}.", "Nowa runa przy stole run: {list}."], ["New runes for the Rune table: {list}.", "Nowe runy przy stole run: {list}."],
    // cooking, fishing, gathering
    ["You build a small fire.", "Rozpalasz małe ognisko."], ["It'll burn for about {n} minutes.", "Będzie płonąć jakieś {n} {n:pl:minutę|minuty|minut}."],
    ["You land a {fish}!", "Wyciągasz: {fish}!"],
    ["You gather {item} ×{n} (Green Thumb).", "Zbierasz: {item} ×{n} (Zielona Ręka)."], ["You gather {item} ×{n}.", "Zbierasz: {item} ×{n}."], ["One is perfect!", "Jeden jest idealny!"], ["One is glowing!", "Jeden świeci!"],
    ["You forage and find {list}.", "Szukasz i znajdujesz: {list}."], ["You forage by moonlight and find {list}.", "Szukasz przy świetle księżyca i znajdujesz: {list}."],
    ["You scrape {item} ×{n} off the damp stone.", "Zeskrobujesz z wilgotnego kamienia: {item} ×{n}."],
    ["{k} of {n} ingredients studied.", "Zbadane składniki: {k} z {n}."],
    ["Eat one to learn its first effect (Experimenter: more); brewing reveals the rest.", "Zjedz jeden, żeby poznać jego pierwszy efekt (Eksperymentator: więcej); warzenie odsłania resztę."],
    // market card
    ["(cheaper) for about {n} more hours.", "(taniej) jeszcze przez ok. {n} h."], ["Cheap here: {list}.", "Tanio tutaj: {list}."], ["Dear here: {list}.", "Drogo tutaj: {list}."],
    ["{name} is in town: {list} are cheaper.", "{name} jest w mieście: {list} są tańsze."], ["{name} just left: {list} are cheaper.", "{name} właśnie wyjechała: {list} są tańsze."],
    ["{item}: buy {b}, sell in {town} for {s}", "{item}: kup za {b}, sprzedaj w: {town} za {s}"],
    // ammo, mining, runes in fight text
    ["No {ammo}! Your {weapon} can only bash.", "Brak: {ammo}! {weapon} może tylko uderzać."], ["Buy {ammo} at a blacksmith or general store.", "Kup {ammo} u kowala albo w sklepie ogólnym."],
    ["{n} piece · {p} Perfect blow · {u} swing", "{n} {n:pl:kawałek|kawałki|kawałków} · {p} {p:pl:idealne uderzenie|idealne uderzenia|idealnych uderzeń} · {u} {u:pl:zamach|zamachy|zamachów}"],
    ["{n} pieces · {p} Perfect blows · {u} swings", "{n} {n:pl:kawałek|kawałki|kawałków} · {p} {p:pl:idealne uderzenie|idealne uderzenia|idealnych uderzeń} · {u} {u:pl:zamach|zamachy|zamachów}"],
    ["{n} pieces · {p} Perfect blow · {u} swings", "{n} {n:pl:kawałek|kawałki|kawałków} · {p} {p:pl:idealne uderzenie|idealne uderzenia|idealnych uderzeń} · {u} {u:pl:zamach|zamachy|zamachów}"],
    ["{n} pieces · {p} Perfect blows · {u} swing", "{n} {n:pl:kawałek|kawałki|kawałków} · {p} {p:pl:idealne uderzenie|idealne uderzenia|idealnych uderzeń} · {u} {u:pl:zamach|zamachy|zamachów}"],
    ["{n} piece · {p} Perfect blows · {u} swings", "{n} {n:pl:kawałek|kawałki|kawałków} · {p} {p:pl:idealne uderzenie|idealne uderzenia|idealnych uderzeń} · {u} {u:pl:zamach|zamachy|zamachów}"],
  ];
  if (typeof I18N_STORY !== "undefined") I18N_STORY.pats.push(...P);
})();
