/* i18n_menus.js: Polish for the Menu hub (menuhub.js), the menu hints (menuhints.js) and the new search results.
   Loaded after i18n.js; registers both templates (I18N.t) and exact on-screen text. */
(() => {
  if (typeof I18N === "undefined") return;
  const PL = {
    // hub frame
    "Menu": "Menu", "Close menu": "Zamknij menu", "Search everything": "Szukaj wszędzie",
    "Search everything: items, places, quests, screens…": "Szukaj wszystkiego: przedmiotów, miejsc, zadań, ekranów…",
    "Level {n}": "Poziom {n}", "{n} gold": "{n} złota",
    "sell": "sprzedaj", "forge": "kuźnia", "perks": "atuty", "inn": "karczma", "language": "język",
    "Here in {place}": "Tutaj: {place}", "Every place in town, one tap each": "Każde miejsce w mieście, jedno stuknięcie",
    "Where is…?": "Gdzie jest…?", "Quick answers to the usual questions": "Szybkie odpowiedzi na częste pytania", "Show me": "Pokaż",
    "Go to": "Przejdź do", "All {n} places here": "Wszystkie miejsca tutaj ({n})",
    // groups
    "You": "Ty", "Your hero and your companion": "Twój bohater i towarzysz",
    "Gear": "Ekwipunek", "What you carry and wear": "Co nosisz i co masz na sobie",
    "Magic & skills": "Magia i umiejętności", "Spells, skills and perks": "Czary, umiejętności i atuty",
    "World & quests": "Świat i zadania", "Where to go and what to do": "Dokąd iść i co robić",
    "Friends & party": "Znajomi i drużyna", "Play together": "Grajcie razem",
    "Game": "Gra", "Settings, help and news": "Ustawienia, pomoc i nowości",
    // tiles
    "Character": "Postać", "Your hero: level, health, what you wear": "Twój bohater: poziom, zdrowie, strój",
    "Stats": "Statystyki", "Lifetime numbers, crimes and bounties": "Liczby z całej gry, przestępstwa i nagrody za głowę",
    "Follower": "Towarzysz", "Your companion, their gear and orders": "Twój towarzysz, jego ekwipunek i rozkazy",
    "Items": "Przedmioty", "Weapons, armour, potions and everything in your pack": "Broń, pancerze, mikstury i wszystko w plecaku",
    "Item list": "Lista przedmiotów", "Your pack as a plain list: sort, keep, sell junk": "Plecak jako zwykła lista: sortuj, zachowaj, sprzedaj rupiecie",
    "Magic": "Magia", "Spells, powers and shouts": "Czary, moce i krzyki",
    "Skills": "Umiejętności", "Your skills and how to raise them": "Twoje umiejętności i jak je podnieść",
    "Perks": "Atuty", "Spend perk points for real bonuses": "Wydaj punkty atutów na prawdziwe premie",
    "Area": "Okolica", "The town or place you're at: shops, inn, forge…": "Miasto lub miejsce, w którym jesteś: sklepy, karczma, kuźnia…",
    "Map & travel": "Mapa i podróże", "The map: tap a place, then Go": "Mapa: stuknij miejsce, potem Idź",
    "Places": "Miejsca", "Every place you know, with a Travel button": "Każde znane miejsce z przyciskiem Podróżuj",
    "Quests": "Zadania", "Your quests: track one to follow it": "Twoje zadania: śledź jedno, by za nim iść",
    "Jobs & errands": "Prace i zlecenia", "Jobs, bounties, treasure maps and tasks from people": "Prace, nagrody, mapy skarbów i zlecenia od ludzi",
    "World news": "Wieści ze świata", "Rumours, events and festivals": "Plotki, wydarzenia i święta",
    "Discoveries": "Odkrycia", "Books, finds and the library": "Księgi, znaleziska i biblioteka",
    "Achievements": "Osiągnięcia", "Goals and what you've earned": "Cele i to, co już zdobyłeś",
    "Diary": "Pamiętnik", "Everything that happened to you": "Wszystko, co ci się przydarzyło",
    "Party": "Drużyna", "Travel and fight together (up to 8)": "Podróżujcie i walczcie razem (do 8 osób)",
    "Friends": "Znajomi", "Who's online and where they are": "Kto jest w grze i gdzie",
    "Messages": "Wiadomości", "Private messages": "Prywatne wiadomości",
    "Chat": "Czat", "World and party chat": "Czat świata i drużyny",
    "Trades": "Wymiany", "Trade with players, couriers": "Handel z graczami, kurierzy",
    "Clan & faction": "Klan i frakcja", "Your clan, ranks and jobs": "Twój klan, rangi i prace",
    "Company": "Kompania", "Your company and its longhouse": "Twoja kompania i jej długi dom",
    "Realm": "Królestwo", "Holds, the ladder and who rules where": "Twierdze, ranking i kto gdzie rządzi",
    "Settings": "Ustawienia", "Sound, text size, language, graphics, controls": "Dźwięk, wielkość tekstu, język, grafika, sterowanie",
    "Guide": "Poradnik", "How to play, step by step": "Jak grać, krok po kroku",
    "Patch notes": "Nowości", "What's new in each update": "Co nowego w każdej aktualizacji",
    "Report a problem": "Zgłoś problem", "Tell us what went wrong": "Napisz, co poszło nie tak",
    "Show menu hints again": "Pokaż znowu wskazówki menu", "The short pointers on each menu": "Krótkie podpowiedzi przy każdym menu",
    "Save & main menu": "Zapisz i menu główne", "Saves, then goes to the title screen": "Zapisuje i wraca do ekranu tytułowego",
    "Hero": "Bohater", "Journal": "Dziennik", "Social": "Społeczność", "World": "Świat",
    // where is…?
    "Where do I sell things?": "Gdzie sprzedam rzeczy?",
    "In a town: Area → General goods (or any shop). Shops buy almost anything.": "W mieście: Okolica → Sklep wielobranżowy (albo dowolny sklep). Sklepy kupują prawie wszystko.",
    "How do I wear or swap gear?": "Jak założyć albo zmienić ekwipunek?",
    "Items → Worn: tap a slot and pick what to wear.": "Przedmioty → Noszone: stuknij miejsce i wybierz, co założyć.",
    "Where do I spend perk points?": "Gdzie wydam punkty atutów?",
    "Perks: pick a skill tree and tap a glowing perk.": "Atuty: wybierz drzewko umiejętności i stuknij świecący atut.",
    "How do I travel?": "Jak podróżować?",
    "Map: tap a place, then Go. Trips keep going while the app is closed.": "Mapa: stuknij miejsce, potem Idź. Podróż trwa, nawet gdy aplikacja jest zamknięta.",
    "Where are my quests?": "Gdzie są moje zadania?",
    "Quests: tap ☆ Track to follow one on the map and compass.": "Zadania: stuknij ☆ Śledź, by widzieć je na mapie i kompasie.",
    "Where do I make or improve gear?": "Gdzie wykuję albo ulepszę ekwipunek?",
    "In a town with a forge: Area → Forge.": "W mieście z kuźnią: Okolica → Kuźnia.",
    "How do I heal and rest?": "Jak się wyleczyć i odpocząć?",
    "Sleep at an inn (Area → Inn), drink a potion, or just wait.": "Prześpij się w karczmie (Okolica → Karczma), wypij miksturę albo po prostu poczekaj.",
    "How do I play with friends?": "Jak grać ze znajomymi?",
    "Party: invite people nearby, then travel and fight together.": "Drużyna: zaproś ludzi w pobliżu, potem podróżujcie i walczcie razem.",
    "Where do I change sound, text size or language?": "Gdzie zmienię dźwięk, wielkość tekstu albo język?",
    "Settings.": "W Ustawieniach.",
    "Does the game save?": "Czy gra się zapisuje?",
    "Yes, by itself, all the time. Save & main menu also saves.": "Tak, sama, cały czas. „Zapisz i menu główne” też zapisuje.",
    // hints
    "Next": "Dalej", "Got it": "Jasne", "No more hints": "Bez wskazówek", "Menu hints are back on.": "Wskazówki menu znowu włączone.",
    "Type anything here: an item, a place, a quest, or a screen like \"sell\" or \"forge\".": "Wpisz tu cokolwiek: przedmiot, miejsce, zadanie albo ekran, np. „sprzedaj” czy „kuźnia”.",
    "Every place in the town you're in. Tap one to go straight there.": "Każde miejsce w mieście, w którym jesteś. Stuknij, by od razu tam pójść.",
    "Everything is grouped by what you want to do. Each tile opens its screen in one tap.": "Wszystko jest pogrupowane według tego, co chcesz zrobić. Każdy kafelek otwiera swój ekran jednym stuknięciem.",
    "Stuck? Quick answers to the usual questions, with a Show me button.": "Utknąłeś? Szybkie odpowiedzi na częste pytania, z przyciskiem Pokaż.",
    "Your hero. The strip on top opens Items, Magic, Skills, Perks and more.": "Twój bohater. Pasek u góry otwiera Przedmioty, Magię, Umiejętności, Atuty i więcej.",
    "Tap a place to go inside: shops, the inn, the forge… The Menu (top right) lists them too.": "Stuknij miejsce, by wejść: sklepy, karczma, kuźnia… Menu (u góry po prawej) też je wszystkie pokazuje.",
    "Your quests. Tap ☆ Track on one to follow it on the map and compass.": "Twoje zadania. Stuknij ☆ Śledź, by widzieć zadanie na mapie i kompasie.",
    "Party up with people nearby, add friends, chat and trade.": "Zbierz drużynę z ludźmi w pobliżu, dodawaj znajomych, rozmawiaj i handluj.",
    "Every place you know. Tap one, then Travel.": "Każde znane ci miejsce. Stuknij jedno, potem Podróżuj.",
    "Pick a skill tree, then tap a glowing perk to take it.": "Wybierz drzewko umiejętności, potem stuknij świecący atut, by go wziąć.",
    "Tap a skill to see what it does and how to raise it.": "Stuknij umiejętność, by zobaczyć, co daje i jak ją podnieść.",
    "Your pack as a list: Keep marks favourites, Sell junk empties the rest at a shop.": "Plecak jako lista: Zachowaj oznacza ulubione, Sprzedaj rupiecie opróżnia resztę w sklepie.",
    "Your companion: give them gear and tell them how to fight.": "Twój towarzysz: daj mu ekwipunek i powiedz, jak ma walczyć.",
  };
  /* templates for menuhub/menuhints (they translate at the source); exact on-screen swaps only for long phrases, so short
     words like "Game" or "Area" elsewhere in the game keep their own translations */
  const EX = Object.fromEntries(Object.entries(PL).filter(([k]) => k.length > 14 && !k.includes("{")));
  EX["Go to"] = PL["Go to"];
  /* search result lines (search.js): words and the " · " pieces the screen swap translates one by one */
  Object.assign(EX, { "Items in the game": "Przedmioty w grze", "Your items": "Twoje przedmioty", "Spells & shouts": "Czary i krzyki", "Recipes": "Przepisy",
    "you know it": "znasz go", "tome in your pack": "księga w plecaku", "not learned yet": "jeszcze nie znasz", "✦ you can take it now": "✦ możesz go wziąć teraz",
    "ready when you have a perk point": "gotowy, gdy będziesz mieć punkt atutu", "Shout": "Krzyk" });
  I18N.add(PL, EX);
  if (I18N.pats) I18N.pats([
    ["{skill} tree", "Drzewko: {skill}"], ["needs {skill} {n} + {perk}", "wymaga: {skill} {n} + {perk}"], ["needs {skill} {n}", "wymaga: {skill} {n}"], ["needs {req}", "wymaga: {req}"], ["rank {a}/{b}", "ranga {a}/{b}"], ["✓ you have it", "✓ masz go"],
    ["✓ you have it ({a}/{b})", "✓ masz go ({a}/{b})"], ["{n} ingredients you know", "znane składniki: {n}"], ["{n} ingredient you know", "znane składniki: {n}"],
  ]);
})();
