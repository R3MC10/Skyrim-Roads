/* i18n_chargen.js: Polish for character creation (chargen.js, appear.js, racefx.js), the barber and the mirror, Proud Heritage and the patch note. Loaded before i18n.js.
   The screen's own words live in I18N_CHARGEN (read by chargen.js), so short words like "Heavy" or "Normal" don't change other screens;
   "what:Word" entries are for words that mean different things (Short hair, Short height). The patch note and the perk go into I18N_EXTRA. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
var I18N_CHARGEN = {
    "height:Short": "Niski", "hair:Short": "Krótkie", "beard:Short": "Krótka", "beard:Long": "Długa", "beard:Full": "Pełna", "beard:None": "Bez brody", "hair:Long": "Długie",
    "scar:None": "Bez blizny", "paint:None": "Bez barw", "tattoo:None": "Bez tatuażu", "build:Average": "Przeciętna", "height:Average": "Przeciętny", "brows:Normal": "Zwykłe",
    // the screen
    "Close-up": "Zbliżenie", "Create your character": "Stwórz postać", "Character creation": "Tworzenie postaci", "The barber": "Fryzjer", "Your mirror": "Twoje lustro",
    "A shared Skyrim you travel in real time. Walking from Whiterun to Windhelm takes about ten minutes, and the road is rarely empty.":
      "Wspólny Skyrim, po którym podróżujesz w prawdziwym czasie. Droga z Białej Grani do Wichrowego Tronu zajmuje około dziesięciu minut, a na szlaku rzadko bywa pusto.",
    "A new look for {g} gold. Your race, name and stone stay as they are.": "Nowy wygląd za {g} sztuk złota. Rasa, imię i kamień zostają bez zmian.",
    "Change your look for free. Your race, name and stone stay as they are.": "Zmień wygląd za darmo. Rasa, imię i kamień zostają bez zmian.",
    Race: "Rasa", Body: "Ciało", Head: "Głowa", Face: "Twarz", Hair: "Włosy", "Scars & Paint": "Blizny i barwy", Start: "Start",
    Previous: "Poprzedni", Next: "Dalej", Back: "Wstecz", Randomise: "Losuj", Undo: "Cofnij", Cancel: "Anuluj", Done: "Gotowe", "Done · {g} gold": "Gotowe · {g} zł",
    "Turn left": "Obróć w lewo", "Turn right": "Obróć w prawo", Pose: "Poza", Stand: "Stój", Walk: "Chód", Fight: "Walka", "Starting gear": "Ekwipunek", "Your gear": "Twój ekwipunek",
    "Your character. Drag, or use the arrow keys, to turn; up and down zoom to the face.": "Twoja postać. Przeciągnij albo użyj strzałek, żeby ją obrócić; strzałki góra i dół przybliżają twarz.",
    Nameless: "Bezimienny", "In your starting gear": "W ekwipunku startowym",
    // race tab
    "Starting skills": "Umiejętności na start", "Racial power": "Moc rasowa", "Once a day.": "Raz dziennie.", "Born with": "Wrodzony dar",
    "Tall, fair-haired children of Skyrim, hardened by its cold and its wars.": "Wysokie, jasnowłose dzieci Skyrim, zahartowane przez mróz i wojny.",
    "Disciplined citizens of Cyrodiil: soldiers, diplomats and traders with an eye for coin.": "Zdyscyplinowani obywatele Cyrodiil: żołnierze, dyplomaci i kupcy z nosem do pieniędzy.",
    "Half-elven folk of High Rock with magic in their blood and a stubborn will.": "Półelfi lud z Wysokiej Skały z magią we krwi i upartą wolą.",
    "Desert warriors of Hammerfell, the most naturally gifted fighters in Tamriel.": "Pustynni wojownicy z Hammerfell, najbardziej utalentowani wojownicy Tamriel.",
    "Proud High Elves of the Summerset Isles, born to sorcery.": "Dumne Wysokie Elfy z Wysp Summerset, urodzone do czarów.",
    "Quick Wood Elves of Valenwood, the best archers alive.": "Zwinne Leśne Elfy z Valenwood, najlepsi łucznicy na świecie.",
    "Grey-skinned Dark Elves of Morrowind, fierce and fire-touched.": "Szarzy Mroczni Elfowie z Morrowind, zawzięci i naznaczeni ogniem.",
    "Mountain folk of Orsinium: unbreakable smiths and fighters.": "Górski lud z Orsinium: niezłomni kowale i wojownicy.",
    "Cat-folk of Elsweyr: clever, quick and at home in the dark.": "Koci lud z Elsweyr: sprytny, szybki i swojski w ciemności.",
    "Scaled folk of Black Marsh, blessed by the Hist trees.": "Łuskowaty lud z Czarnych Mokradeł, pobłogosławiony przez drzewa Hist.",
    // racial powers (powers.js)
    "The foe flees in terror for 8 turns. Bosses shake it off after 2, elite foes after 3.": "Wróg ucieka w przerażeniu przez 8 tur. Bossowie otrząsają się po 2, elitarni wrogowie po 3.",
    "People stop fighting for 8 turns.": "Ludzie przestają walczyć na 8 tur.",
    "Half damage from mages and dragons for 10 turns.": "Połowa obrażeń od magów i smoków przez 10 tur.",
    "Stamina regenerates ten times faster for 10 turns.": "Wytrzymałość odnawia się dziesięć razy szybciej przez 10 tur.",
    "Magicka regenerates 25 times faster for 10 turns.": "Magia odnawia się 25 razy szybciej przez 10 tur.",
    "A beast stops fighting you for 10 turns.": "Bestia przestaje z tobą walczyć na 10 tur.",
    "A cloak of fire burns the foe for 8 damage a turn for 10 turns.": "Płaszcz ognia pali wroga za 8 obrażeń na turę przez 10 tur.",
    "Double damage dealt and half damage taken for 10 turns.": "Podwójne zadawane obrażenia i o połowę mniejsze otrzymywane przez 10 tur.",
    "You fade into the dark: your next hit is a sneak attack.": "Znikasz w mroku: twój następny cios to atak z ukrycia.",
    "Health regenerates ten times faster for 10 turns.": "Zdrowie odnawia się dziesięć razy szybciej przez 10 tur.",
    // racial abilities (racefx.js)
    "Resist Frost": "Odporność na mróz", "Frost and cold-blooded foes hurt you half as much.": "Mróz i lodowi wrogowie ranią cię o połowę słabiej.",
    "Imperial Luck": "Cesarskie szczęście", "You find 15% more gold in dungeons.": "Znajdujesz o 15% więcej złota w lochach.",
    "Resist Magic": "Odporność na magię", "Mages and dragons hurt you 25% less.": "Magowie i smoki ranią cię o 25% słabiej.",
    "Resist Poison": "Odporność na truciznę", "Spiders, snakes, poisoners and other venomous foes hurt you half as much.": "Pająki, węże, truciciele i inni jadowici wrogowie ranią cię o połowę słabiej.",
    "Highborn Mind": "Umysł wysoko urodzonych", "50 extra magicka, and magicka comes back 10% faster.": "50 dodatkowej magii, a magia wraca o 10% szybciej.",
    "Resist Poison and Disease": "Odporność na truciznę i choroby", "Venomous foes hurt you half as much, and you shrug off half the vampire and werewolf curses.": "Jadowici wrogowie ranią cię o połowę słabiej, a połowę klątw wampira i wilkołaka strząsasz z siebie.",
    "Resist Fire": "Odporność na ogień", "Fire and burning foes hurt you half as much.": "Ogień i płonący wrogowie ranią cię o połowę słabiej.",
    "Orc Forge-Blood": "Orkowa krew kuźni", "Improving weapons and armor at a forge adds 1 more, and you hold your ground: 5% less damage from everything.": "Ulepszanie broni i pancerza w kuźni daje 1 więcej, a do tego twardo stoisz: o 5% mniej obrażeń od wszystkiego.",
    "Claws and Night Eyes": "Pazury i nocne oczy", "Bare-handed you fight with claws, and you hit 5% more often at night, in fog and in storms.": "Bez broni walczysz pazurami, a nocą, we mgle i w burzy trafiasz o 5% częściej.",
    "Hist-Blood": "Krew Hist", "You shrug off half the vampire and werewolf curses, and you travel 5% faster on the roads.": "Połowę klątw wampira i wilkołaka strząsasz z siebie, a po drogach podróżujesz o 5% szybciej.",
    // body / head / face / hair / marks
    Sex: "Płeć", Male: "Mężczyzna", Female: "Kobieta", Build: "Budowa", Height: "Wzrost", "Skin tone": "Odcień skóry", Scales: "Łuski", Fur: "Futro",
    Slim: "Szczupła", Lean: "Smukła", Average: "Przeciętna", Strong: "Silna", Heavy: "Masywna",
    Short: "Niski", "Below average": "Poniżej przeciętnej", Tall: "Wysoki", "Very tall": "Bardzo wysoki",
    "Face shape": "Kształt twarzy", Even: "Regularna", "Broad jaw": "Szeroka szczęka", Narrow: "Wąska", Square: "Kwadratowa",
    Age: "Wiek", Young: "Młody", Grown: "Dorosły", Weathered: "Ogorzały", Old: "Stary", "Eye colour": "Kolor oczu",
    Brows: "Brwi", Normal: "Zwykłe", Thin: "Cienkie", Arched: "Łukowate", Nose: "Nos", Straight: "Prosty", Hooked: "Haczykowaty", Broad: "Szeroki", Small: "Mały",
    Mouth: "Usta", Calm: "Spokojne", Smile: "Uśmiech", Stern: "Surowe", Frown: "Grymas",
    "Khajiit and Argonians have a muzzle or snout, so there's no nose or lips to change. Try Scars & Paint.": "Khajiici i Argonianie mają pysk, więc nie ma tu nosa ani ust do zmiany. Zajrzyj do Blizn i barw.",
    Long: "Długie", Braid: "Warkocz", Bun: "Kok", Ponytail: "Kucyk", Mohawk: "Irokez", Wild: "Rozczochrane", Shaved: "Krótko ścięte", Bald: "Łysy",
    Mane: "Grzywa", "Mane colour": "Kolor grzywy", "Hair colour": "Kolor włosów", "Fur only": "Samo futro", "Braided mane": "Grzywa w warkoczu", "Knotted mane": "Grzywa w węzeł",
    "Tied mane": "Związana grzywa", "Shorn mane": "Strzyżona grzywa", "Crest of fur": "Grzebień z futra",
    "Horns and frills": "Rogi i kryzy", "Frill colour": "Kolor kryz", Frills: "Kryzy", Horns: "Rogi", Crest: "Grzebień", Spikes: "Kolce", Smooth: "Gładka głowa",
    Beard: "Broda", None: "Brak", Stubble: "Zarost", Full: "Pełna", Braided: "Zapleciona", "Elves of this kind don't grow beards.": "Elfom tego rodu broda nie rośnie.",
    Scar: "Blizna", "Across the eye": "Przez oko", Cheek: "Policzek", "Split lip": "Rozcięta warga", Brow: "Brew", "Claw marks": "Ślady pazurów",
    Warpaint: "Barwy wojenne", "Band over the eyes": "Pas przez oczy", "Cheek stripes": "Pasy na policzku", "Dark jaw": "Ciemna szczęka", "Eye ring": "Obwódka oka", "Paint colour": "Kolor barw",
    Tattoo: "Tatuaż", "Forehead rune": "Runa na czole", "Cheek dots": "Kropki na policzku", "Chin lines": "Linie na brodzie", Spiral: "Spirala",
    // start tab
    "Good name: {n}.": "Dobre imię: {n}.", "Pick a nickname (at least 2 letters).": "Wybierz pseudonim (co najmniej 2 litery).",
    "Standing stone": "Kamień przeznaczenia", "A Guardian Stone's blessing: those skills improve 20% faster. You can change it later at the Guardian Stones.": "Błogosławieństwo Kamienia Strażnika: te umiejętności rosną o 20% szybciej. Możesz to później zmienić przy Kamieniach Strażnikach.",
    "The Warrior Stone": "Kamień Wojownika", "The Mage Stone": "Kamień Maga", "The Thief Stone": "Kamień Złodzieja",
    "Combat skills improve 20% faster.": "Umiejętności walki rosną o 20% szybciej.", "Magic skills improve 20% faster.": "Umiejętności magiczne rosną o 20% szybciej.", "Stealth skills improve 20% faster.": "Umiejętności skrytości rosną o 20% szybciej.",
    "No stone yet": "Na razie bez kamienia", "Choose one later on the road.": "Wybierzesz później, w drodze.",
    "Where you begin": "Gdzie zaczynasz", "You begin in Riverwood, a quiet village on the road south of Whiterun.": "Zaczynasz w Rzecznej Puszczy, spokojnej wiosce przy drodze na południe od Białej Grani.",
    // barber and mirror
    "Barber and face-painter": "Fryzjer i malarz twarzy", "Change your hair, beard, face and warpaint. Your race and name stay.": "Zmień fryzurę, brodę, twarz i barwy wojenne. Rasa i imię zostają.",
    "Sit down": "Usiądź", "Change your look for free.": "Zmień wygląd za darmo.", "The barber wants {g} gold.": "Fryzjer chce {g} sztuk złota.",
    "The barber trims, braids and paints. You look like a new person ({g} gold).": "Fryzjer strzyże, zaplata i maluje. Wyglądasz jak nowo narodzony ({g} zł).",
    // [chargenstart] quick start, prisoner start, mid-intro
    "Quick start": "Szybki start", "Or make your own": "Albo stwórz własną postać",
    "Want to play right away? Pick a ready-made hero, then give them a name.": "Chcesz grać od razu? Wybierz gotowego bohatera i nadaj mu imię.",
    "Nord warrior": "Nordycki wojownik", "Breton mage": "Bretońska czarodziejka", "Khajiit thief": "Khajiicki złodziej", "Wood Elf ranger": "Leśna elfka tropicielka",
    "Imperial battlemage": "Cesarski mag bitewny", "Redguard sellsword": "Redgardzka najemniczka", "Orc miner": "Orkowy górnik", "High Elf healer": "Wysoka elfka uzdrowicielka",
    "Your story goes on from here. First, get out alive.": "Stąd zaczyna się twoja historia. Najpierw wyjdź z tego żywy.",
    "You start in prisoner rags with nothing in your hands. The things from your past come back to you soon.": "Zaczynasz w więziennych łachmanach, z pustymi rękami. Rzeczy z twojej przeszłości wkrótce do ciebie wrócą.",
};
(() => {
  Object.assign(I18N_EXTRA.words, {
    "You like what you see.": "Podoba ci się to, co widzisz.",
    // Proud Heritage (perkfx.js)
    "Proud Heritage": "Dumne dziedzictwo", "Your race's gifts (resistances, Imperial luck, Orc forge-blood...) are 25% stronger. [OURS]": "Dary twojej rasy (odporności, cesarskie szczęście, orkowa krew kuźni...) są o 25% silniejsze. [OURS]",
    "Your race's gifts (resistances, Imperial luck, Orc forge-blood...) are 25% stronger.": "Dary twojej rasy (odporności, cesarskie szczęście, orkowa krew kuźni...) są o 25% silniejsze.",
    // patch note (patchnotes.js)
    "Character creation, rebuilt": "Tworzenie postaci od nowa",
    "Making a character now works like Skyrim's race menu: a big live picture of your hero that breathes, walks and swings, which you can turn with a finger (or the arrow keys) and zoom in on the face.":
      "Tworzenie postaci działa teraz jak menu ras w Skyrim: duży, żywy obraz bohatera, który oddycha, chodzi i wymachuje bronią, a ty możesz go obracać palcem (albo strzałkami) i przybliżać twarz.",
    "Tabs for Race, Body, Head, Face, Hair, Scars & Paint and Start, with Back and Next, a dice button for a random look and Undo.":
      "Zakładki Rasa, Ciało, Głowa, Twarz, Włosy, Blizny i barwy oraz Start, z przyciskami Wstecz i Dalej, kostką do losowego wyglądu i Cofnij.",
    "Pick your sex, build, height, skin, face shape, eyes, brows, nose, mouth, age, hair, beard, Khajiit manes and Argonian horns and frills, scars, warpaint and tattoos.":
      "Wybierz płeć, budowę, wzrost, skórę, kształt twarzy, oczy, brwi, nos, usta, wiek, włosy, brodę, grzywę Khajiita i rogi oraz kryzy Argonianina, blizny, barwy wojenne i tatuaże.",
    "Every race now has a gift that really works: Nords shrug off frost, Dunmer fire, Bretons magic, Redguards and Bosmer poison, Imperials find more gold, Orcs are better at the forge, Khajiit see in the dark and Argonians and Bosmer resist curses.":
      "Każda rasa ma teraz dar, który naprawdę działa: Nordowie znoszą mróz, Dunmerowie ogień, Bretończycy magię, Redgardzi i Bosmerowie truciznę, Cesarscy znajdują więcej złota, Orkowie lepiej kują, Khajiici widzą w ciemności, a Argonianie i Bosmerowie opierają się klątwom.",
    "Fixed: fights with Blood and gore on could stop with an error, and some menus looked wrong on phones.": "Naprawione: walki z włączoną krwią mogły się zatrzymać z błędem, a niektóre menu źle wyglądały na telefonach.",
    "New Etiquette perk Proud Heritage makes your race's gift 25% stronger.": "Nowy atut Etykiety Dumne dziedzictwo wzmacnia dar twojej rasy o 25%.",
    "On the Start tab you can pick the Warrior, Mage or Thief Stone straight away.": "Na zakładce Start możesz od razu wybrać Kamień Wojownika, Maga albo Złodzieja.",
    "Everyone sees the face you made: in fights, on the map, in your party and as a Stranger on the road.": "Wszyscy widzą twarz, którą stworzysz: w walkach, na mapie, w drużynie i jako Nieznajomy na drodze.",
    "Already have a character? Nothing changes until you want it to: visit the barber at any inn (40 gold) or the mirror in your house (free).":
      "Masz już postać? Nic się nie zmienia, dopóki sam nie zechcesz: odwiedź fryzjera w dowolnej karczmie (40 zł) albo lustro w swoim domu (za darmo).",
  });
  I18N_EXTRA.pat.push(
    [/^"(.+)" is taken by half of Skyrim\. Pick your own nickname\.$/, (m) => `„${m[1]}” nosi pół Skyrim. Wybierz własny pseudonim.`],
  );
})();



// [chargenrig] patch note
Object.assign(I18N_EXTRA.words, {
  "Character creation shows your real fighter": "Tworzenie postaci pokazuje twojego prawdziwego wojownika",
  "Character creation now shows the same painted hero you fight with: armour, weapon and all. Stand, Walk and Fight show how you'll really look on the road and in battle.": "Tworzenie postaci pokazuje teraz tego samego malowanego bohatera, którym walczysz: ze zbroją, bronią i wszystkim. Stój, Idź i Walka pokazują, jak naprawdę wyglądasz na szlaku i w bitwie.",
  "Picking a race swaps the painted head (Dunmer, Khajiit and Argonian have their own) and skin colour; everything else you chose stays.": "Wybór rasy zmienia malowaną głowę (Dunmerowie, Khajiici i Argonianie mają własne) i kolor skóry; reszta twoich wyborów zostaje.",
  "Face zooms right in on your hero's head. On the Head, Face, Hair and Scars tabs a small close-up shows the details you pick.": "Twarz przybliża głowę bohatera. Na kartach Głowa, Twarz, Włosy oraz Blizny i barwy małe zbliżenie pokazuje wybrane szczegóły.",
  "The race card shows the painted bust of the race instead of the little drawn figure.": "Karta rasy pokazuje malowane popiersie rasy zamiast małej rysowanej postaci.",
});
// [/chargenrig]

// [raceheads] patch note
Object.assign(I18N_EXTRA.words, {
  "Every race has its own painted face": "Każda rasa ma własną malowaną twarz",
  "Imperials, Bretons, Redguards, Altmer, Bosmer and Orcs now have their own painted heads, for men and women, in fights and in character creation. Every race in the game has one now.": "Cesarscy, Bretoni, Redgardzi, Altmerowie, Bosmerowie i Orkowie mają teraz własne malowane głowy, dla mężczyzn i kobiet, w walce i w tworzeniu postaci. Każda rasa w grze ma już swoją.",
  "Switching race in character creation no longer flashes a Nord head for a moment: the hero appears once the right face is ready.": "Zmiana rasy w tworzeniu postaci nie pokazuje już na chwilę głowy Norda: bohater pojawia się, gdy właściwa twarz jest gotowa.",
  "On a phone, your hero's head and a raised sword stay below the turn and Face buttons instead of hiding behind them.": "Na telefonie głowa bohatera i uniesiony miecz zostają pod przyciskami obrotu i Twarzy, zamiast chować się za nimi.",
});
// [/raceheads]

// [chargensex] the Male / Female switch and its patch note
Object.assign(I18N_EXTRA.words, {
  "Your name, e.g. Brynja": "Twoje imię, np. Brynja",
  "Pick man or woman first": "Najpierw wybierz: mężczyzna czy kobieta",
  "Character creation now starts with a big Male / Female switch at the top, above the tabs, so it's the first thing you pick.": "Tworzenie postaci zaczyna się teraz od dużego przełącznika Mężczyzna / Kobieta na górze, nad zakładkami, więc wybierasz to na samym początku.",
  "Switching keeps your race and everything else you chose; a woman just loses the beard. Randomise now keeps the one you picked.": "Przełączenie zachowuje rasę i wszystko inne, co wybrałeś; kobieta traci tylko brodę. Losowanie zostawia teraz wybraną płeć.",
});
// [/chargensex]

// [remake] "Make your hero anew" (remake.js) and its patch note
Object.assign(I18N_CHARGEN, {
  "Make your hero anew": "Stwórz bohatera na nowo",
  "We've added women heroes and new looks. Pick your race, sex and look again — your level, skills, gear and quests stay.": "Dodaliśmy bohaterki i nowe wyglądy. Wybierz jeszcze raz rasę, płeć i wygląd — poziom, umiejętności, ekwipunek i zadania zostają.",
  "Keep as is": "Zostaw jak jest", "Your name": "Twoje imię",
});
Object.assign(I18N_EXTRA.words, {
  "Everyone gets to remake their hero once": "Każdy może raz stworzyć bohatera na nowo",
  "Everyone gets to remake their hero once: pick race, sex and look again.": "Każdy może raz stworzyć bohatera na nowo: wybierz jeszcze raz rasę, płeć i wygląd.",
  "When you next step onto the map, the character creator opens once for every hero made before this update. Your name, level, trained skills, perks, gear and quests all stay.": "Gdy następnym razem wejdziesz na mapę, tworzenie postaci otworzy się raz dla każdego bohatera stworzonego przed tą aktualizacją. Imię, poziom, wytrenowane umiejętności, atuty, ekwipunek i zadania zostają.",
  "Change race and only the race's starting skill boost moves: what you trained yourself is kept, and you get the new race's power and gifts.": "Zmiana rasy przenosi tylko startowy bonus umiejętności rasy: to, co wytrenowałeś sam, zostaje, a dostajesz moc i dary nowej rasy.",
  "Happy with your hero? Tap Keep as is. It never pops up in a fight, a dungeon or a party vote: it waits until you're back on the map.": "Podoba ci się twój bohater? Stuknij Zostaw jak jest. Nigdy nie wyskoczy w walce, lochu ani podczas głosowania drużyny: czeka, aż wrócisz na mapę.",
  "Your hero stays as they are. The barber or your mirror can change your look later.": "Twój bohater zostaje taki, jaki jest. Fryzjer albo twoje lustro zmienią wygląd później.",
});
I18N_EXTRA.pat.push(
  [/^You are (.+) the (.+) now\. Your race's skill boost moved with you; everything you trained stays\.$/, (m) => `Jesteś teraz ${m[1]}, rasa: ${m[2]}. Bonus umiejętności rasy przeszedł z tobą; wszystko, co wytrenowałeś, zostaje.`],
  [/^You are (.+), made anew\.$/, (m) => `Jesteś ${m[1]}, stworzony na nowo.`],
);
// [/remake]
// [chargenbg3] Origin, Calling and Finish (chargen.js, chargen_origins.js)
Object.assign(I18N_CHARGEN, {
  "Nameless": "{g:Bezimienny|Bezimienna}", "Origin": "Pochodzenie", "Calling": "Powołanie", "Finish": "Na koniec", "Skills": "Umiejętności", "Free perk": "Darmowy atut", "You start with": "Zaczynasz z",
  "gold": "złota", "Extra spell": "Dodatkowe zaklęcie", "Pick {n} skills": "Wybierz {n} umiejętności", "Begin in {p}": "Zacznij w: {p}", "Begin": "Zaczynamy", "Female": "Kobieta", "Male": "Mężczyzna",
  "Pick {n} skills for your Custom calling first.": "Najpierw wybierz {n} umiejętności dla własnego powołania.",
  "Where does your story start? Your past gives you skills, a few things in your pack and one free perk.":
    "Gdzie zaczyna się twoja historia? Przeszłość daje ci umiejętności, kilka rzeczy w plecaku i jeden darmowy atut.",
  "How do you fight? Your calling adds 5 to three skills and sets your fight plan. You can learn anything later.":
    "Jak walczysz? Powołanie dodaje 5 do trzech umiejętności i ustawia twój plan walki. Wszystkiego innego nauczysz się później.",
  // origins
  "Prisoner from Helgen": "Więzień z Helgen", "Hunter of the pines": "Łowca z sosnowych lasów", "Legion deserter": "Dezerter z Legionu", "Stormcloak veteran": "Weteran Gromowładnych",
  "College apprentice": "Uczeń Akademii", "Riften cutpurse": "Złodziejaszek z Riften", "Dawnstar miner": "Górnik z Gwiazdy Zarannej", "Wandering bard": "Wędrowny bard", "Temple acolyte": "Akolita ze świątyni",
  "You were on the cart to the headsman's block when the dragon came. In the smoke and screaming you ran, and didn't stop until Riverwood.":
    "Jechałeś wozem prosto pod topór kata, kiedy przyleciał smok. W dymie i krzykach uciekłeś i zatrzymałeś się dopiero w Rzecznej Puszczy.",
  "You grew up tracking elk through the pine forests of the Rift. You know which way the wind blows and which berries kill.":
    "Dorastałeś, tropiąc łosie w sosnowych lasach Szczeliny. Wiesz, skąd wieje wiatr i które jagody zabijają.",
  "You marched under the Imperial dragon until you saw what the war really was. One night you left your post and walked north.":
    "Maszerowałeś pod cesarskim smokiem, aż zobaczyłeś, czym naprawdę jest ta wojna. Pewnej nocy opuściłeś posterunek i ruszyłeś na północ.",
  "You fought for Ulfric in the snow outside Windhelm. The scars still ache when the wind turns cold, and it always does.":
    "Walczyłeś za Ulfrika w śniegu pod Wichrowym Tronem. Blizny wciąż bolą, kiedy wiatr robi się zimny, a robi się zawsze.",
  "You studied at the College of Winterhold until your teachers sent you out to learn what books can't teach.":
    "Uczyłeś się w Akademii w Zimowej Twierdzy, aż mistrzowie wysłali cię w świat, by uczyć się tego, czego nie ma w księgach.",
  "You grew up on the canals of Riften, lifting purses for the Thieves' Guild. Then a job went wrong and you had to leave town fast.":
    "Dorastałeś nad kanałami Riften, podbierając sakiewki dla Gildii Złodziei. Potem robota poszła źle i musiałeś szybko zniknąć z miasta.",
  "Years in the iron mines of Dawnstar made you strong and stubborn. The nightmares in that town made you leave.":
    "Lata w kopalniach żelaza Gwiazdy Zarannej zahartowały cię i nauczyły uporu. Koszmary w tym mieście kazały ci odejść.",
  "You've sung for jarls and for drunks, and the drunks paid better. Every inn in Skyrim knows your face, for good or bad.":
    "Śpiewałeś dla jarlów i dla pijaków, a pijacy płacili lepiej. Każda karczma w Skyrim zna twoją twarz, na dobre i na złe.",
  "You tended the sick at the Temple of Kynareth in Whiterun. Now the priestess has asked you to carry her care out onto the roads.":
    "Opiekowałeś się chorymi w Świątyni Kynaret w Białej Grani. Teraz kapłanka poprosiła cię o zaniesienie tej troski na szlaki.",
  // callings
  "Warrior": "Wojownik", "Mage": "Mag", "Battlemage": "Magowojownik", "Thief": "Złodziej", "Ranger": "Tropiciel", "Custom": "Własne",
  "Sword and shield, front of the line. Simple and tough.": "Miecz i tarcza, pierwsza linia. Prosto i twardo.",
  "Fire, frost and healing from both hands. Fragile up close.": "Ogień, mróz i leczenie z obu rąk. Kruchy w zwarciu.",
  "A blade in one hand and flames in the other.": "Ostrze w jednej ręce, płomienie w drugiej.",
  "Quiet feet, quick fingers, a dagger in the back.": "Ciche kroki, szybkie palce, sztylet w plecy.",
  "Shoots first from far away, then runs.": "Strzela pierwszy z daleka, potem ucieka.",
  "Pick any three skills to start 5 higher.": "Wybierz dowolne trzy umiejętności, które zaczną o 5 wyżej.",
});
I18N_EXTRA.pat.push(
  [/^You escaped Helgen when the dragon attacked\. Nobody is looking for you… yet\.$/, () => "Uciekłeś z Helgen, gdy zaatakował smok. Nikt cię nie szuka… jeszcze."],
  [/^You came down from the pine forests with your bow and a pack of pelts\.$/, () => "Przybyłeś z sosnowych lasów z łukiem i tobołkiem skór."],
  [/^You left the Imperial Legion without asking\. Keep your head down near their forts\.$/, () => "Porzuciłeś Legion Cesarski bez pytania. Przy ich fortach trzymaj głowę nisko."],
  [/^You fought for the Stormcloaks\. Some in Skyrim will thank you for it; some won't\.$/, () => "Walczyłeś za Gromowładnych. Jedni w Skyrim ci za to podziękują, inni nie."],
  [/^The College of Winterhold sent you out into the world to learn by doing\.$/, () => "Akademia w Zimowej Twierdzy wysłała cię w świat, by uczyć się w praktyce."],
  [/^You left Riften after a job went wrong\. The Guild remembers its own\.$/, () => "Opuściłeś Riften po nieudanej robocie. Gildia pamięta swoich."],
  [/^You left the mines of Dawnstar with a pickaxe and strong arms\.$/, () => "Opuściłeś kopalnie Gwiazdy Zarannej z kilofem i mocnymi rękami."],
  [/^You travel from inn to inn with songs and stories\. Bards' College would love to hear you\.$/, () => "Wędrujesz od karczmy do karczmy z pieśniami i opowieściami. Kolegium Bardów chętnie by cię posłuchało."],
  [/^The Temple of Kynareth sent you out to help those on the roads\.$/, () => "Świątynia Kynaret wysłała cię do pomocy podróżnym na szlakach."],
);
I18N_EXTRA.words["Prisoner Rags"] = "Więzienne łachmany";
I18N_EXTRA.words["Your belongings"] = "Twoje rzeczy";
I18N_EXTRA.words["You got your belongings back: the things you had before you were taken prisoner."] = "Odzyskałeś swoje rzeczy: to, co miałeś, zanim cię pojmano.";
I18N_EXTRA.pat.push([/^Your belongings are back: (\d+) things? and (\d+) gold\. You're wearing your gear again\.$/, (m) => `Twoje rzeczy wróciły: ${m[1]} ${(typeof I18N !== "undefined" && I18N.plural) ? I18N.plural(+m[1], "rzecz", "rzeczy", "rzeczy") : "rzeczy"} i ${m[2]} sztuk złota. Znów masz na sobie swój ekwipunek.`]);
