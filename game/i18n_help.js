/* i18n_help.js: Polish for help and tips: the new-player guide and its questions (guide.js), "What to do next" ideas and first-time
   tips (onboard.js), skill pages (skillinfo.js), tooltips (tooltip.js, fighttips.js, tbtips.js), spell tome notes (tomeinfo.js),
   the Today card and phone reminders (remind.js), the opening quest's lines (first30.js), Settings → Performance (perfmode.js),
   PC updates (pcupdate.js) and the bug report screen (bugreport.js).
   Loaded after i18n_story.js and before i18n.js: exact lines go in I18N_EXTRA.words, sentences with values in I18N_STORY.pats
   ({x} matches any text and is translated if it's a known word), number labels in I18N_EXTRA.pat. Style: see the top of i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = I18N_EXTRA.words;
  const add = (o) => { for (const [k, v] of Object.entries(o)) if (!(k in W)) W[k] = v; };
  const pats = (list) => { if (typeof I18N_STORY !== "undefined") (I18N_STORY.pats ||= []).unshift(...list); };   // in front: ours win over older, looser lines with the same opening

  /* ---------------------------------------------------------------- guide.js: first-hour checklist and questions */
  add({
    "Travel to a town": "Podróżuj do miasta",
    "Buy and sell": "Kupuj i sprzedawaj",
    "In a town, open Area → General goods. Switch between Buy and Sell at the top. Your most valuable things are listed first.":
      "W mieście otwórz Okolica → Towary ogólne. Na górze przełączaj między Kup i Sprzedaj. Twoje najcenniejsze rzeczy są na początku listy.",
    "Clear a dungeon": "Oczyść loch",
    "Level up and pick a perk": "Awansuj i wybierz atut",
    "Skills grow as you use them. When you level up, a dot appears on Hero: choose Health, Magicka or Stamina, then spend your perk point.":
      "Umiejętności rosną, gdy ich używasz. Gdy awansujesz, na Bohaterze pojawia się kropka: wybierz Zdrowie, Magię albo Wytrzymałość, a potem wydaj punkt atutu.",
    "Mine, smelt and smith": "Kop, wytapiaj i kuj",
    "Buy a pickaxe, mine ore (Area → \ue12a Mine in mining towns), smelt it at the Forge, then make or improve your gear.":
      "Kup kilof, wykop rudę (Okolica → \ue12a Kopalnia w górniczych miastach), przetop ją w Kuźni, a potem zrób albo ulepsz swój sprzęt.",
    "Cook or fish": "Gotuj albo łów ryby",
    "Make a friend": "Znajdź przyjaciela",
    "Buy a house": "Kup dom",
    "Fight in the Arena": "Walcz na Arenie",
    "What happens when I die?": "Co się dzieje, gdy zginę?",
    "You wake up in a nearby town's temple. Your gold and the things you carried lie in a bag where you fell, for a limited time. Go back for it before someone else takes it. Things in your house chest are always safe.":
      "Budzisz się w świątyni pobliskiego miasta. Twoje złoto i rzeczy, które niosłeś, leżą przez jakiś czas w worku tam, gdzie padłeś. Wróć po nie, zanim ktoś inny je weźmie. Rzeczy w skrzyni w twoim domu są zawsze bezpieczne.",
    "What's a bounty?": "Co to jest nagroda za głowę?",
    "Crimes like pickpocketing or attacking someone give you a bounty in that hold. Guards there stop you: pay the fine (stolen goods are taken), go to jail (you lose some skill progress), or resist and run.":
      "Przestępstwa, takie jak kradzież kieszonkowa albo napaść, dają ci nagrodę za głowę w tej twierdzy. Tamtejsze straże cię zatrzymują: zapłać grzywnę (kradzione rzeczy przepadają), idź do więzienia (tracisz trochę postępów w umiejętnościach) albo stawiaj opór i uciekaj.",
    "Why am I so slow?": "Czemu jestem taki wolny?",
    "Too heavy. Check Weight under the map. Sell things, store them in your house, or get a horse or a follower to carry more.":
      "Za dużo dźwigasz. Sprawdź Wagę pod mapą. Sprzedaj rzeczy, schowaj je w domu albo weź konia czy towarzysza, żeby nieść więcej.",
    "How long is an in-game day?": "Ile trwa dzień w grze?",
    "One in-game day is 2 real hours. Timers (cleared dungeons, mines) count in-game time; shops are open 06:00–20:00 in-game.":
      "Jeden dzień w grze to 2 prawdziwe godziny. Liczniki (oczyszczone lochy, kopalnie) liczą czas w grze; sklepy są otwarte 06:00–20:00 czasu gry.",
    "How do I get around faster?": "Jak szybciej się przemieszczać?",
    "Roads are fastest. A horse makes you quicker, and carriages run between cities (Area → Carriage).":
      "Drogami jest najszybciej. Koń cię przyspiesza, a między miastami jeżdżą powozy (Okolica → Powóz).",
    "How do I get to Solstheim?": "Jak dostać się na Solstheim?",
    "Do my bows need arrows?": "Czy moje łuki potrzebują strzał?",
    "Yes. Bows shoot arrows and crossbows shoot bolts; the best ones you carry are used automatically. Buy them at blacksmiths and general stores, or make them at the forge.":
      "Tak. Łuki strzelają strzałami, a kusze bełtami; najlepsze, jakie masz, są używane same. Kupisz je u kowali i w sklepach z towarami ogólnymi albo zrobisz w kuźni.",
    "Where do I learn new spells?": "Gdzie nauczę się nowych zaklęć?",
    "Read spell tomes. Every court wizard sells Novice and some Apprentice tomes (and staffs); each court wizard has a few rarer ones (Farengar in Whiterun, Wuunferth in Windhelm, Calcelmo in Markarth…); the College in Winterhold has them all, up to Master, which it only teaches once your skill in that school is 90. Spells above your level cost more magicka and sometimes fizzle. Utility spells like Candlelight, Transmute and Clairvoyance are cast from the Magic menu, outside fights.":
      "Czytaj księgi zaklęć. Każdy nadworny czarodziej sprzedaje księgi Nowicjusza i część ksiąg Czeladnika (i kostury); każdy ma też kilka rzadszych (Farengar w Białej Grani, Wuunferth w Wichrowym Tronie, Calcelmo w Markarcie…); Akademia w Zimowej Twierdzy ma wszystkie, aż do Mistrza, którego uczy dopiero, gdy twoja umiejętność w tej szkole wynosi 90. Zaklęcia powyżej twojego poziomu kosztują więcej magii i czasem się rozpadają. Zaklęcia użytkowe, jak Światło świecy, Transmutacja i Jasnowidzenie, rzucasz z menu Magii, poza walką.",
  });

  /* ---------------------------------------------------------------- onboard.js: "What to do next" ideas and first-time tips */
  add({
    "Patch yourself up": "Połataj się",
    "You're badly hurt. Rest at an inn (Area tab) or your own bed, drink a potion, eat cooked food, or cast a healing spell. Health doesn't come back by itself.":
      "Jesteś ciężko {g:ranny|ranna}. Odpocznij w karczmie (zakładka Okolica) albo we własnym łóżku, wypij miksturę, zjedz coś gotowanego albo rzuć zaklęcie leczące. Zdrowie samo nie wraca.",
    "You're badly hurt. Rest at an inn (Area tab) or your own bed, drink a potion, eat cooked food, or cast a healing spell. Health doesn't come back by itself. Fights on the road go badly when you start them hurt.":
      "Jesteś ciężko {g:ranny|ranna}. Odpocznij w karczmie (zakładka Okolica) albo we własnym łóżku, wypij miksturę, zjedz coś gotowanego albo rzuć zaklęcie leczące. Zdrowie samo nie wraca. Walki na drodze idą źle, gdy zaczynasz je {g:ranny|ranna}.",
    "Fights on the road go badly when you start them hurt.": "Walki na drodze idą źle, gdy zaczynasz je {g:ranny|ranna}.",
    "Lighten your pack": "Odciąż plecak",
    "You're carrying too much, so you walk slowly. Sell loot in a town (Area → General goods) or drop what you don't need.":
      "Niesiesz za dużo, więc idziesz powoli. Sprzedaj łupy w mieście (Okolica → Towary ogólne) albo wyrzuć to, czego nie potrzebujesz.",
    "Follow the main quest": "Idź za głównym wątkiem",
    "Track": "Śledź",
    "Win a few road fights near Whiterun": "Wygraj kilka walk na drodze koło Białej Grani",
    "Try a dungeon": "Spróbuj lochu",
    "Buy a horse": "Kup konia",
    "Team up with other players": "Zagraj z innymi graczami",
    "Fights are easier together: in a party you travel as one, each plays their own turns, gold is split evenly and loot is voted on. Open  Friends.":
      "Razem walczy się łatwiej: w drużynie podróżujecie jako jedno, każdy gra swoje tury, złoto dzieli się po równo, a o łupach się głosuje. Otwórz  Przyjaciele.",
    "Listen for rumours": "Nasłuchuj plotek",
    "Buy a round at the inn (Area tab) and the locals point you at treasure, trouble or a hidden place. Some of it is just gossip.":
      "Postaw kolejkę w karczmie (zakładka Okolica), a miejscowi wskażą ci skarb, kłopoty albo ukryte miejsce. Część to tylko plotki.",
    "Everyone in the world works on this together for a while. See the Journal → Misc for what to do.":
      "Wszyscy na świecie pracują nad tym razem przez jakiś czas. Co robić, zobaczysz w Dziennik → Różne.",
    "Build your own house": "Zbuduj własny dom",
    "Buy land near Falkreath, Morthal or Dawnstar from the Jarl's steward and build a home stage by stage. A deed costs about 5000 gold.":
      "Kup od zarządcy jarla ziemię koło Falkretu, Morthal albo Gwiazdy Zarannej i buduj dom etap po etapie. Akt własności kosztuje około 5000 złota.",
    "Hide this idea": "Ukryj ten pomysł",
    "You're carrying more than you can, so you walk slowly. Sell loot in a town, keep things in a house chest, or let a horse or follower carry them.":
      "Niesiesz więcej, niż dasz radę, więc idziesz powoli. Sprzedaj łupy w mieście, trzymaj rzeczy w skrzyni w domu albo daj je nieść koniowi czy towarzyszowi.",
    "Go room by room. Each room may hold foes, a trap or loot; you can leave between rooms and come back later. The boss and the best chest wait at the end.":
      "Idź komnata po komnacie. W każdej mogą być wrogowie, pułapka albo łupy; między komnatami możesz wyjść i wrócić później. Boss i najlepsza skrzynia czekają na końcu.",
    "Someone wants you in their party. Tap Accept on the card at the top to join, or Decline. The leader picks where to go and you travel together; gold is split evenly.":
      "Ktoś chce cię w swojej drużynie. Dotknij Przyjmij na karcie u góry, żeby dołączyć, albo Odrzuć. Przywódca wybiera, dokąd iść, a wy podróżujecie razem; złoto dzieli się po równo.",
    "Someone wants you in their party. Open": "Ktoś chce cię w swojej drużynie. Otwórz",
    "Friends → Party": "Przyjaciele → Drużyna",
    "to join. The leader picks where to go and you travel together; gold is split evenly.": ", żeby dołączyć. Przywódca wybiera, dokąd iść, a wy podróżujecie razem; złoto dzieli się po równo.",
    "Rumours are marked on your map and listed in the Journal → Misc. Go there to see if it's true: some are just gossip.":
      "Plotki są zaznaczone na twojej mapie i wypisane w Dziennik → Różne. Idź tam i sprawdź, czy to prawda: część to tylko gadanie.",
    "Tips are off. Switch them back on in  Settings → Help & tips.": "Porady wyłączone. Włączysz je z powrotem w  Ustawienia → Pomoc i porady.",
    "Tips are off. Switch them back on in Settings → Help & tips.": "Porady wyłączone. Włączysz je z powrotem w Ustawienia → Pomoc i porady.",
    "Hidden. More ideas show up as you play.": "Ukryte. W trakcie gry pojawią się kolejne pomysły.",
    "Ideas are off. Switch them back on in  Settings → Help & tips.": "Pomysły wyłączone. Włączysz je z powrotem w  Ustawienia → Pomoc i porady.",
  });
  pats([
    ["Walk the roads around Whiterun: wolves, skeevers and bandits there are about your level and give good practice.", "Chodź po drogach wokół Białej Grani: wilki, skeevery i zbójcy są tam mniej więcej na twoim poziomie i dają dobrą wprawę."],
    ["Try {place} (~{eta}).", "Spróbuj: {place} (~{eta})."],
    ["Dungeons hold the best loot.", "W lochach są najlepsze łupy."],
    ["{place} is ~{eta} away.", "{place}: około {eta} drogi."],
    ["Go room by room; you can leave between rooms.", "Idź komnata po komnacie; między komnatami możesz wyjść."],
    ["You have the {n} gold.", "Masz już te {n} złota."],
    ["Riding is much faster and the horse carries things for you.", "Jazda jest dużo szybsza, a koń niesie za ciebie rzeczy."],
    ["Stables are outside the big cities; {place} is closest.", "Stajnie są pod dużymi miastami; najbliżej jest {place}."],
    ["Join in: {name}", "Dołącz: {name}"],
    ["Your first hour in Skyrim, step by step.", "Twoja pierwsza godzina w Skyrim, krok po kroku."],
    ["Steps tick off by themselves.", "Kroki odhaczają się same."],
    ["{a} of {b} done.", "Zrobione: {a} z {b}."],
    ["Next step: {step}", "Następny krok: {step}"],
  ]);

  /* ---------------------------------------------------------------- skillinfo.js: what each skill does and how to raise it */
  add({
    "Hit enemies with a one-handed weapon in fights. Harder hits teach more.": "Trafiaj wrogów bronią jednoręczną w walkach. Mocniejsze ciosy uczą więcej.",
    "Hit enemies with a two-handed weapon in fights. Harder hits teach more.": "Trafiaj wrogów bronią dwuręczną w walkach. Mocniejsze ciosy uczą więcej.",
    "Hit enemies with a bow or crossbow in fights. Harder hits teach more.": "Trafiaj wrogów z łuku albo kuszy w walkach. Mocniejsze ciosy uczą więcej.",
    "Hit enemies with a spear in fights. Harder hits teach more.": "Trafiaj wrogów włócznią w walkach. Mocniejsze ciosy uczą więcej.",
    "Harder hits teach more.": "Mocniejsze ciosy uczą więcej.",
    "Makes heavy armor protect you better.": "Ciężki pancerz lepiej cię chroni.",
    "Makes light armor protect you better.": "Lekki pancerz lepiej cię chroni.",
    "Makes medium armor protect you better.": "Średni pancerz lepiej cię chroni.",
    "Get hit in fights while your chest piece is heavy armor.": "Obrywaj w walkach, gdy na piersi masz ciężki pancerz.",
    "Get hit in fights while your chest piece is light armor.": "Obrywaj w walkach, gdy na piersi masz lekki pancerz.",
    "Get hit in fights while your chest piece is medium armor.": "Obrywaj w walkach, gdy na piersi masz średni pancerz.",
    "Fight with no weapon in your hands.": "Walcz bez broni w rękach.",
    "Block hits in fights (a shield helps).": "Blokuj ciosy w walkach (tarcza pomaga).",
    "Get hit in fights while some armor slots are empty.": "Obrywaj w walkach, gdy część miejsc na pancerz jest pusta.",
    "Cast Destruction spells in fights.": "Rzucaj zaklęcia Zniszczenia w walkach.",
    "Heal yourself with spells in fights (more health healed, more XP).": "Lecz się zaklęciami w walkach (im więcej zdrowia uleczysz, tym więcej doświadczenia).",
    "Cast Alteration spells in fights.": "Rzucaj zaklęcia Przemiany w walkach.",
    "Cast Conjuration spells in fights.": "Rzucaj zaklęcia Przywołania w walkach.",
    "Cast Illusion spells in fights.": "Rzucaj zaklęcia Iluzji w walkach.",
    "Mysticism spells cost less as it grows.": "Zaklęcia Mistycyzmu kosztują mniej, gdy rośnie.",
    "Its perks absorb enemy spells, help you stay hidden and recharge your enchanted weapon on kills.":
      "Jego atuty pochłaniają wrogie zaklęcia, pomagają ci pozostać w ukryciu i ładują twoją zaklętą broń przy zabójstwach.",
    "Cast Mysticism spells: Soul Trap in fights, Detect Life, Unweave, Waystone and Waystone Return from the Magic menu.":
      "Rzucaj zaklęcia Mistycyzmu: Sidła duszy w walkach, Wyczucie serc, Rozsupłanie, Kamień drogi i Powrót do kamienia z menu Magii.",
    "Trap souls in empty soul gems (a greater soul teaches more).": "Łap dusze do pustych klejnotów dusz (większa dusza uczy więcej).",
    "Pray at roadside shrines.": "Módl się w przydrożnych kapliczkach.",
    "Learn Mysticism tomes from court wizards and the College.": "Ucz się z ksiąg Mistycyzmu od nadwornych czarodziejów i w Akademii.",
    "Hide when something attacks you on the road.": "Chowaj się, gdy coś cię zaatakuje na drodze.",
    "Sneak past foes in dungeons.": "Przemykaj obok wrogów w lochach.",
    "Land sneak attacks in fights.": "Zadawaj ciosy z ukrycia w walkach.",
    "Pick locked treasure chests in dungeons (harder locks teach more).": "Otwieraj wytrychem zamknięte skrzynie w lochach (trudniejsze zamki uczą więcej).",
    "Open locked things you find on the road.": "Otwieraj zamknięte rzeczy, które znajdziesz na drodze.",
    "Pick pockets in town streets or from other players (more gold stolen, more XP).":
      "Okradaj kieszenie na ulicach miast albo innych graczy (więcej skradzionego złota, więcej doświadczenia).",
    "Travel on foot (not riding, and not carrying too much).": "Podróżuj pieszo (nie konno i nie z przeciążonym plecakiem).",
    "Flee from fights.": "Uciekaj z walk.",
    "Dash past traps in dungeons.": "Przebiegaj obok pułapek w lochach.",
    "Climb or jump when the road asks for it.": "Wspinaj się albo skacz, gdy droga tego wymaga.",
    "Buy and sell in shops (bigger deals teach more).": "Kupuj i sprzedawaj w sklepach (większe transakcje uczą więcej).",
    "Buy a horse, or trade with travelling merchants.": "Kup konia albo handluj z wędrownymi kupcami.",
    "Buy rumours at inns.": "Kupuj plotki w karczmach.",
    "Talk your way out of trouble on the road.": "Wygaduj się z kłopotów na drodze.",
    "Finish jobs from a town's notice board.": "Kończ zlecenia z tablicy ogłoszeń w mieście.",
    "Rent a room at an inn.": "Wynajmij pokój w karczmie.",
    "Sell stolen goods to a fence.": "Sprzedawaj kradzione rzeczy paserowi.",
    "One extra ore every time you mine.": "Jedna ruda więcej przy każdym kopaniu.",
    "Make things at a forge (more valuable things teach more).": "Rób rzeczy w kuźni (cenniejsze rzeczy uczą więcej).",
    "Improve gear, smelt ore and tan pelts.": "Ulepszaj sprzęt, wytapiaj rudę i garbuj skóry.",
    "Break enchanted items down at an arcane enchanter.": "Rozbieraj zaklęte przedmioty przy stole zaklinacza.",
    "Enchant your gear, or recharge a weapon with a soul gem.": "Zaklinaj sprzęt albo ładuj broń klejnotem dusz.",
    "Brew potions at an alchemy lab (more valuable potions teach more).": "Warz mikstury w pracowni alchemicznej (cenniejsze mikstury uczą więcej).",
    "Eat raw ingredients to learn their effects.": "Jedz surowe składniki, żeby poznać ich efekty.",
    "Speed in turn-by-turn fights: Quick Start perk": "Szybkość w walkach turowych: atut Szybki start",
    "No everyday action trains it yet: use trainers and skill books.": "Na razie żadne codzienne działanie tego nie ćwiczy: korzystaj z trenerów i ksiąg umiejętności.",
    "Sleep at an inn or your house first: Rested makes every skill grow 5% faster (10% in your own bed). The Warrior, Mage and Thief stones add 20% to their skills.":
      "Najpierw prześpij się w karczmie albo w domu: Wypoczęty sprawia, że każda umiejętność rośnie o 5% szybciej (10% we własnym łóżku). Kamienie Wojownika, Maga i Złodzieja dodają 20% do swoich umiejętności.",
    "At 100: you can make it Legendary (it starts again from 15, you keep your perks and get a permanent bonus).":
      "Przy 100: możesz uczynić ją Legendarną (zaczyna znów od 15, zachowujesz atuty i dostajesz stałą premię).",
    "No perks taken yet.": "Nie masz jeszcze atutów.",
  });
  pats([
    ["Damage bonus: {v}", "Premia do obrażeń: {v}"],
    ["Armor from heavy pieces: {v}", "Pancerz z ciężkich części: {v}"],
    ["Armor from light pieces: {v}", "Pancerz z lekkich części: {v}"],
    ["Armor from medium pieces: {v}", "Pancerz ze średnich części: {v}"],
    ["Punch damage: {v}", "Obrażenia pięścią: {v}"],
    ["A 20-armor shield stops: {v}", "Tarcza z 20 pancerza zatrzymuje: {v}"],
    ["Armor per empty slot: {v}", "Pancerz za każde puste miejsce: {v}"],
    ["Spells of this school cost: {v}", "Zaklęcia tej szkoły kosztują: {v}"],
    ["Mysticism spells cost less as it grows (Waystone Return: {n} magicka now).", "Zaklęcia Mistycyzmu kosztują mniej, gdy rośnie (Powrót do kamienia: teraz {n} magii)."],
    ["Chance to stay hidden (daytime, normal foe): {v}", "Szansa, że zostaniesz w ukryciu (w dzień, zwykły wróg): {v}"],
    ["Novice lock: {v}", "Zamek Nowicjusza: {v}"],
    ["Expert lock: {v}", "Zamek Eksperta: {v}"],
    ["Lifting 50 gold from a level-10 person: {v}", "Wyciągnięcie 50 złota od osoby na poziomie 10: {v}"],
    ["Running speed: {v}", "Szybkość biegu: {v}"],
    ["Action points a turn in turn-by-turn fights: {n} (+1 for every 150 Stamina over 150)", "Punkty akcji na turę w walkach turowych: {n} (+1 za każde 150 Wytrzymałości ponad 150)"],
    ["Diving past a dungeon trap: {v}", "Przeskoczenie pułapki w lochu: {v}"],
    ["Shops charge: ×{v} value", "Sklepy liczą: ×{v} wartości"],
    ["Shops pay: {v} of value", "Sklepy płacą: {v} wartości"],
    ["Talking past a guard on the road: {v}", "Przegadanie strażnika na drodze: {v}"],
    ["Inns and trainers charge: {v}", "Karczmy i trenerzy liczą: {v}"],
    ["Notice-board jobs pay: {v}", "Zlecenia z tablicy płacą: {v}"],
    ["A rumour at the inn costs: {n} gold", "Plotka w karczmie kosztuje: {n} złota"],
    ["Fences pay for stolen goods: {v}", "Paserzy płacą za kradzione rzeczy: {v}"],
    ["Best improvement you can make: {q}", "Najlepsze ulepszenie, jakie zrobisz: {q}"],
    ["Enchantment strength: {v}", "Siła zaklęć na sprzęcie: {v}"],
    ["Weapon charge used per hit: {v}", "Ładunek broni zużyty na trafienie: {v}"],
    ["Potion strength: {v}", "Siła mikstur: {v}"],
    ["Up to 5 lessons per level.", "Do 5 lekcji na poziom."],
    ["Read the skill book \"{b}\" (found on the road and in dungeons): +1 at once.", "Przeczytaj księgę umiejętności „{b}” (znajdziesz ją na drodze i w lochach): od razu +1."],
    ["Next level: {a} of {b} skill XP.", "Następny poziom: {a} z {b} doświadczenia umiejętności."],
    ["Each level up also gives {n} toward your character level.", "Każdy awans daje też {n} do poziomu postaci."],
    ["{n} perks in this tree.", "{n} {n:pl:atut|atuty|atutów} w tym drzewku."],
  ]);
  /* "Pay a trainer: Eorlund Gray-Mane in Whiterun (up to 75); Amren in Whiterun (up to 50)." */
  I18N_EXTRA.pat.unshift([/^Pay a trainer: (.+)\. Up to 5 lessons per level\.$/, (m) => {
    const tr = (x) => (typeof I18N !== "undefined" && I18N.tr(x)) || x;
    return "Zapłać trenerowi: " + m[1].split("; ").map((p) => p.replace(/^(.+) in (.+?) \(up to (\d+)\)$/, (q, who, town, cap) => `${who} (${tr(town)}, do ${cap})`)).join("; ") + ". Do 5 lekcji na poziom.";
  }]);
  I18N_EXTRA.pat.unshift([/^Next level: (\d+) of (\d+) skill XP\. Each level up also gives (\d+) toward your character level\.$/,
    (m) => `Następny poziom: ${m[1]} z ${m[2]} doświadczenia umiejętności. Każdy awans daje też ${m[3]} do poziomu postaci.`]);

  /* ---------------------------------------------------------------- tooltip.js: hold-to-read tooltips */
  add({
    "Item": "Przedmiot", "Ingredient": "Składnik", "Spell tome": "Księga zaklęć", "Soul gem": "Klejnot dusz", "Ammo": "Amunicja",
    "Crafting material": "Materiał", "Valuable": "Kosztowność", "Trophy": "Trofeum", "Forge recipe": "Przepis kuźniczy",
    "Cures diseases": "Leczy choroby",
    "A new meal replaces the last one's effect.": "Nowy posiłek zastępuje efekt poprzedniego.",
    "Shield or left hand": "Tarcza albo lewa ręka",
    "Tap to choose what to wear.": "Dotknij, żeby wybrać, co założyć.",
    "You don't know this spell yet.": "Jeszcze nie znasz tego zaklęcia.",
    "Words": "Słowa", "Cooldown": "Odnowienie",
    "Learn its words at word walls; unlock each with a dragon soul.": "Poznawaj jego słowa przy ścianach słów; każde odblokuj smoczą duszą.",
    "Used today": "Użyte dziś",
    "once a day": "raz dziennie",
    "Racial power · once a day": "Moc rasy · raz dziennie",
    "Werewolf · once a day": "Wilkołak · raz dziennie",
    "Vampire · once a day": "Wampir · raz dziennie",
    "Turn into a werewolf for the next fight: big claws, big health.": "Zmień się w wilkołaka na następną walkę: wielkie pazury, dużo zdrowia.",
    "Take your Vampire Lord shape for the next fight.": "Przybierz postać Wampirzego Lorda na następną walkę.",
    "Rested": "Wypoczęty", "Well Rested": "Dobrze wypoczęty",
    "Standing stone blessing": "Błogosławieństwo kamienia",
    "Each soul unlocks one Word of Power. Kill dragons to absorb more.": "Każda dusza odblokowuje jedno Słowo Mocy. Zabijaj smoki, żeby pochłonąć więcej.",
    "Worn enchantment": "Zaklęcie na noszonym sprzęcie",
    "Strength": "Siła",
    "From a potion, food, a shrine or a blessing.": "Z mikstury, jedzenia, kapliczki albo błogosławieństwa.",
    "✓ You have this perk": "✓ Masz ten atut",
    "You can take it now": "Możesz go wziąć teraz",
    "Raise it:": "Jak podnieść:",
    "You haven't found this place yet. Go and look.": "Jeszcze nie znalazłeś tego miejsca. Idź i się rozejrzyj.",
    "Cleared.": "Oczyszczone.",
    "Cleared. It fills up again later.": "Oczyszczone. Później znów się zapełni.",
    "A dungeon you can go inside.": "Loch, do którego możesz wejść.",
    "· tap to pick it on the map": "· dotknij, żeby wybrać na mapie",
    "tap to pick it on the map": "dotknij, żeby wybrać na mapie",
    "Recommended level": "Zalecany poziom",
    "Hire": "Wynajem",
    "Followers fight beside you, carry things for you and get knocked down instead of dying.": "Towarzysze walczą u twojego boku, noszą za ciebie rzeczy i zamiast ginąć, są powalani.",
    "Most": "Maks.",
    "At zero you're knocked out. Health doesn't come back by itself: potions, food, Healing spells, a bed or a shrine bring it back.":
      "Przy zerze tracisz przytomność. Zdrowie samo nie wraca: przywracają je mikstury, jedzenie, zaklęcia leczące, łóżko albo kapliczka.",
    "Spells cost magicka. It fills up again after every fight.": "Zaklęcia kosztują magię. Po każdej walce znów się napełnia.",
    "Power attacks and bashes cost stamina. It fills up again after every fight.": "Potężne ataki i uderzenia tarczą kosztują wytrzymałość. Po każdej walce znów się napełnia.",
    "Go over it and you walk slowly.": "Przekrocz go, a będziesz iść powoli.",
    "Too heavy: you walk slowly. Sell, store or drop something.": "Za ciężko: idziesz powoli. Sprzedaj, schowaj albo wyrzuć coś.",
    "Next level": "Następny poziom", "Perk points": "Punkty atutów",
    "Every skill you raise moves you toward the next level. Each level gives a perk point and +10 health, magicka or stamina.":
      "Każda podniesiona umiejętność przybliża cię do następnego poziomu. Każdy poziom daje punkt atutu i +10 zdrowia, magii albo wytrzymałości.",
    "Kill dragons to absorb their souls. Each one unlocks a Word of Power.": "Zabijaj smoki, żeby pochłaniać ich dusze. Każda odblokowuje Słowo Mocy.",
    "(you know it)": "(znasz je)",
  });
  pats([
    ["Teaches {spell}: {level} {school}", "Uczy: {spell}: {level} {school}"],
    ["Casts {spell}: {level} {school}", "Rzuca: {spell}: {level} {school}"],
    ["For you: {nums} · no magicka", "Dla ciebie: {nums} · bez magii"],
    ["Shot from a bow: {n} damage added to each shot", "Strzał z łuku: +{n} obrażeń do każdego strzału"],
    ["Shot from a crossbow: {n} damage added to each shot", "Strzał z kuszy: +{n} obrażeń do każdego strzału"],
    ["Above your {school} skill: costs more and fizzles {n}% of the time", "Powyżej twojej umiejętności ({school}): kosztuje więcej i rozpada się w {n}% przypadków"],
    ["Above your {school} skill: it fizzles {n}% of the time", "Powyżej twojej umiejętności ({school}): rozpada się w {n}% przypadków"],
    ["Skills grow {n}% faster.", "Umiejętności rosną o {n}% szybciej."],
    ["{what} while you wear it.", "{what}, dopóki to nosisz."],
    ["Needs {sk} {n} and {perk}", "Wymaga: {sk} {n} i {perk}"],
    ["Needs {sk} {n}", "Wymaga: {sk} {n}"],
    ["Skill · level {n} ({a} + {b} from gear and blessings)", "Umiejętność · poziom {n} ({a} + {b} ze sprzętu i błogosławieństw)"],
    ["Raise it: {how}", "Jak podnieść: {how}"],
  ]);

  /* "Teaches Flames: Novice Destruction · …" on tome and scroll tooltips: the level and school in Polish too */
  I18N_EXTRA.pat.unshift([/^(Teaches|Casts) (.+?): (Novice|Apprentice|Adept|Expert|Master) (\w+)( · .+)?( \(you know it\))?$/, (m) => {
    const tr = (x) => (typeof I18N !== "undefined" && I18N.tr(x)) || x;
    return `${m[1] === "Teaches" ? "Uczy" : "Rzuca"}: ${tr(m[2])}: ${tr(m[3])} · ${tr(m[4])}${m[5] ? " · " + m[5].slice(3).split(" · ").map(tr).join(" · ") : ""}${m[6] ? " (znasz je)" : ""}`;
  }]);

  /* ---------------------------------------------------------------- fighttips.js and tbtips.js: fight tooltips */
  add({
    "At zero you're knocked out and the fight is lost. Healing spells and health potions bring it back.":
      "Przy zerze tracisz przytomność i przegrywasz walkę. Przywracają je zaklęcia leczące i mikstury zdrowia.",
    "(one blow can't take more than 40% of a strong foe)": "(jeden cios nie zabierze silnemu wrogowi więcej niż 40%)",
    "Read the scroll (it's used up)": "Przeczytaj zwój (zużywa się)",
    "Cast it with both hands: stronger, costs more": "Rzuć oburącz: mocniej, ale drożej",
    "Burning: takes fire damage each turn": "Płonie: co turę obrywa od ognia",
    "Chilled: slower and clumsier, misses more": "Wychłodzony: wolniejszy i niezgrabny, częściej pudłuje",
    "Shocked: loses magicka and takes shock damage": "Porażony: traci magię i obrywa od porażenia",
    "Paralyzed: can't act": "Sparaliżowany: nie może działać",
    "Staggered: its next turn moves 2 places back in the turn order": "Zachwiany: jego następna tura cofa się o 2 miejsca w kolejności",
    "Stunned by your shield: loses their next turn": "Ogłuszony twoją tarczą: traci następną turę",
  });
  pats([
    ["(×{n} this turn)", "(×{n} w tej turze)"],
    ["(done {n}× this turn, so it costs more)", "(już {n}× w tej turze, więc kosztuje więcej)"],
    ["Costs {c} (done {n}× this turn, so it costs more).", "Kosztuje {c} (już {n}× w tej turze, więc więcej)."],
    ["{n}% off your blows", "{n}% mniej z twoich ciosów"],
    ["Can use: {list}.", "Potrafi: {list}."],
    ["Your {n} fighting spell: cast one, or ★ it to pin it to the quick slots.", "Twoje zaklęcie bojowe ({n}): rzuć je albo oznacz ★, żeby przypiąć do szybkich miejsc."],
    ["Your {n} fighting spells: cast one, or ★ it to pin it to the quick slots.", "Twoje zaklęcia bojowe ({n}): rzuć któreś albo oznacz ★, żeby przypiąć do szybkich miejsc."],
    ["Afraid: it cowers and won't fight for {n} more turn.", "Przestraszony: kuli się i nie będzie walczyć jeszcze przez {n} turę."],
    ["Afraid: it cowers and won't fight for {n} more turns.", "Przestraszony: kuli się i nie będzie walczyć jeszcze przez {n} {n:pl:turę|tury|tur}."],
    ["Calmed: it stops fighting for {n} more turn.", "Uspokojony: przestaje walczyć jeszcze na {n} turę."],
    ["Calmed: it stops fighting for {n} more turns.", "Uspokojony: przestaje walczyć jeszcze na {n} {n:pl:turę|tury|tur}."],
    ["Rattled: still shaken, its blows land 20% softer for {n} more turn.", "Wstrząśnięty: wciąż roztrzęsiony, jego ciosy są o 20% słabsze jeszcze przez {n} turę."],
    ["Rattled: still shaken, its blows land 20% softer for {n} more turns.", "Wstrząśnięty: wciąż roztrzęsiony, jego ciosy są o 20% słabsze jeszcze przez {n} {n:pl:turę|tury|tur}."],
    ["You.", "Ty."],
    ["Armour {a} (blows {r}% weaker), {b}% chance to block with your shield.", "Pancerz {a} (ciosy o {r}% słabsze), {b}% szans na blok tarczą."],
    ["Armour {a} (blows {r}% weaker).", "Pancerz {a} (ciosy o {r}% słabsze)."],
    ["{ap} AP a turn, speed {sp}.", "{ap} AP na turę, szybkość {sp}."],
    ["{hp} / {max} health, hits for about {dmg}.", "{hp} / {max} zdrowia, bije za około {dmg}."],
    ["Armour blunts {n}% of your blows.", "Pancerz tłumi {n}% twoich ciosów."],
    ["{school} spell", "Zaklęcie: {school}"],
  ]);

  /* ---------------------------------------------------------------- tomeinfo.js: what a spell tome teaches */
  add({
    "You already know this spell": "Już znasz to zaklęcie",
    "No magicka: a short rest between casts.": "Bez magii: krótka przerwa między rzuceniami.",
    "Cast it on a teammate in fights.": "W walkach rzucaj je na członka drużyny.",
  });
  pats([
    ["Needs {school} {n} to learn (you have {h})", "Do nauki potrzeba: {school} {n} (masz {h})"],
    ["Your {school} {n} is enough", "Twoja umiejętność ({school} {n}) wystarczy"],
    ["Your {school} {n} is under {need}: it costs more and fizzles {f}% of the time", "Twoja umiejętność ({school} {n}) jest poniżej {need}: kosztuje więcej i rozpada się w {f}% przypadków"],
  ]);

  /* ---------------------------------------------------------------- remind.js: the Today card and phone reminders */
  add({
    "the wings are full, anything more is lost": "skrzydła są pełne, kolejne przepadną",
    "the wings make more": "skrzydła wytwarzają więcej",
    "ripe again": "znów dojrzeje",
    "harvest it at your house.": "zbierz plony przy domu.",
    "tap to go and collect.": "dotknij, żeby pójść i odebrać.",
    "Have a look in  Friends.": "Zajrzyj do  Przyjaciele.",
    "With a trade offer for you": "Z ofertą wymiany dla ciebie",
    "The gold comes in on its own.": "Złoto przyjdzie samo.",
    "Your hall can't pay its staff": "Twojej sali nie stać na służbę",
    "Your hall's coffer is nearly empty": "Szkatuła twojej sali jest prawie pusta",
    " A courier is here": " Jest kurier",
    "A courier is here": "Jest kurier",
    "Reminders": "Przypomnienia",
    "A trade offer from a friend": "Oferta wymiany od przyjaciela",
    "A courier is on the way from a friend": "Kurier od przyjaciela jest w drodze",
    "A rumour": "Plotka",
  });
  pats([
    ["The garden at {name} is ripe", "Ogród ({name}) dojrzał"],
    ["The garden at {name}", "Ogród ({name})"],
    ["{town} · harvest it at your house.", "{town} · zbierz plony przy domu."],
    ["{town} · ripe again", "{town} · znów dojrzeje"],
    ["Goods waiting at {name}", "Towary czekają: {name}"],
    ["Goods ready at {name}", "Towary gotowe: {name}"],
    ["Goods at {name}", "Towary: {name}"],
    ["{n} day of goods from your wings", "{n} dzień towarów z twoich skrzydeł"],
    ["{n} days of goods from your wings", "{n} {n:pl:dzień|dni|dni} towarów z twoich skrzydeł"],
    ["A trade offer from {name}.", "Oferta wymiany od: {name}."],
    ["A trade offer from {name}", "Oferta wymiany od: {name}"],
    ["A courier is on the way from {name}", "Kurier w drodze od: {name}"],
    ["Sold at your stall: {n} thing", "Sprzedane na twoim straganie: {n} rzecz"],
    ["Sold at your stall: {n} things", "Sprzedane na twoim straganie: {n} {n:pl:rzecz|rzeczy|rzeczy}"],
    ["Bounty reward: {title}", "Nagroda z tablicy: {title}"],
    ["{n} gold waiting on the board.", "{n} złota czeka na tablicy."],
    // [plitems] "{what} at {place}" matched any sentence with "at" in it ("improve gear further: grindstone"): now a rule in I18N_EXTRA.pat below that needs a capitalised name
    ["Heard in {town}", "Zasłyszane: {town}"],
    ["{n} gold left, wages are {w} a day.", "Zostało {n} złota, pensje to {w} dziennie."],
    ["Unpaid staff leave.", "Nieopłacona służba odchodzi."],
    ["{place} · tap to go and collect.", "{place} · dotknij, żeby pójść i odebrać."],
    ["(at most {n} a day)", "(najwyżej {n} dziennie)"],
  ]);

  /* ---------------------------------------------------------------- first30.js: the opening quest */
  add({ "Level up!": "Awans!" });
  pats([
    ["Irileth spars with you: {sk} {a} → {b}.", "Irileth ćwiczy z tobą: {sk} {a} → {b}."],
    ["You also get a {item} and 2 Potions of Healing.", "Dostajesz też: {item} i 2 Mikstury Leczenia."],
  ]);

  /* ---------------------------------------------------------------- perfmode.js: Settings → Performance */
  add({
    "Performance": "Wydajność",
    "Battery saver": "Oszczędzanie baterii",
    "Draws the map, the road and fights a little less often and less sharp. Smoother on older phones, longer battery.":
      "Rysuje mapę, drogę i walki trochę rzadziej i mniej ostro. Płynniej na starszych telefonach, bateria starcza dłużej.",
    "Show performance": "Pokaż wydajność",
    "Shows frames per second and slow moments in a corner.": "Pokazuje w rogu klatki na sekundę i chwile przycięcia.",
  });
  I18N_EXTRA.pat.push([/^([^.!?]{2,60}) at ((?:the )?\p{Lu}[\p{L}'’-]*(?: [\p{Lu}][\p{L}'’-]*){0,3})$/u, (m) => { try { const a = I18N.tr(m[1]), b = I18N.tr(m[2].replace(/^the /, "")); return a != null ? `${a}: ${b ?? m[2].replace(/^the /, "")}` : null; } catch (e) { return null; } }]);   // [plitems] "Goods at Whiterun"
  I18N_EXTRA.pat.unshift([/^(\d+) fps · slow (\d+) \((\d+) ms\/10s\)(.*)$/, (m) => `${m[1]} kl./s · przycięcia ${m[2]} (${m[3]} ms/10 s)${m[4].replace(" · saver", " · oszczędzanie")}`]);

  /* ---------------------------------------------------------------- pcupdate.js and bugreport.js */
  add({
    "Downloading…": "Pobieranie…",
    "Unpacking": "Rozpakowywanie",
    "Unpacking the new files…": "Rozpakowywanie nowych plików…",
    "Android app": "Aplikacja na Androida",
  });
  pats([
    ["Downloading… {n}%", "Pobieranie… {n}%"],
    ["Downloading build {b}… {n}%", "Pobieranie wersji {b}… {n}%"],
    ["Downloading build {b}…", "Pobieranie wersji {b}…"],
    ["The last download didn't work ({why}); it tries again by itself.", "Ostatnie pobieranie się nie udało ({why}); spróbuje znowu samo."],
  ]);
  /* ---------------------------------------------------------------- loose labels and pieces (the same lines, when they appear on their own) */
  add({
    "Damage bonus": "Premia do obrażeń", "Punch damage": "Obrażenia pięścią", "A 20-armor shield stops": "Tarcza z 20 pancerza zatrzymuje",
    "Armor per empty slot": "Pancerz za każde puste miejsce", "Spells of this school cost": "Zaklęcia tej szkoły kosztują",
    "Chance to stay hidden (daytime, normal foe)": "Szansa, że zostaniesz w ukryciu (w dzień, zwykły wróg)",
    "Lifting 50 gold from a level-10 person": "Wyciągnięcie 50 złota od osoby na poziomie 10", "Running speed": "Szybkość biegu",
    "Action points a turn in turn-by-turn fights": "Punkty akcji na turę w walkach turowych", "Diving past a dungeon trap": "Przeskoczenie pułapki w lochu",
    "Speed in turn-by-turn fights": "Szybkość w walkach turowych", "Quick Start perk": "Atut Szybki start", "Shops charge": "Sklepy liczą", "Shops pay": "Sklepy płacą",
    "Talking past a guard on the road": "Przegadanie strażnika na drodze", "Inns and trainers charge": "Karczmy i trenerzy liczą",
    "Notice-board jobs pay": "Zlecenia z tablicy płacą", "A rumour at the inn costs": "Plotka w karczmie kosztuje",
    "Fences pay for stolen goods": "Paserzy płacą za kradzione rzeczy", "Best improvement you can make": "Najlepsze ulepszenie, jakie zrobisz",
    "Enchantment strength": "Siła zaklęć na sprzęcie", "Weapon charge used per hit": "Ładunek broni zużyty na trafienie", "Potion strength": "Siła mikstur",
    "Casts": "Rzuca", "Teaches": "Uczy", "For you:": "Dla ciebie:", "· no magicka": "· bez magii", "no magicka": "bez magii",
    "A trade offer from": "Oferta wymiany od:", "Goods ready at": "Towary gotowe:",
    "Back to the menu": "Wróć do menu", "Close patch notes": "Zamknij zmiany w grze",
    "In towns with an inn, use the \ue148 Cooking pot for food that heals and buffs. Near water, try \ue146 Fishing.":
      "W miastach z karczmą użyj \ue148 Kotła, żeby ugotować jedzenie, które leczy i wzmacnia. Nad wodą spróbuj \ue146 Wędkowania.",
    "In Windhelm, challenge another player to a bout (Area → \ue101 The Arena). Nobody dies; the winner takes the stake.":
      "W Wichrowym Tronie wyzwij innego gracza na pojedynek (Okolica → \ue101 Arena). Nikt nie ginie; zwycięzca bierze stawkę.",
    "Someone wants you in their party. Open \ue106": "Ktoś chce cię w swojej drużynie. Otwórz \ue106",
  });
  pats([
    ["({a} + {b} from gear and blessings)", "({a} + {b} ze sprzętu i błogosławieństw)"],
    ["{n} (+1 for every 150 Stamina over 150)", "{n} (+1 za każde 150 Wytrzymałości ponad 150)"],
  ]);
})();
