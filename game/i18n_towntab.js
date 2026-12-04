/* i18n_towntab.js: Polish for the simpler Okolica (townview.js), Social (socialhub.js) and Menu / Settings (menuhub.js,
   settabs.js). Loaded after i18n.js: I18N.add(tpl, exact) — the same pairs serve t("...", {vars}) and the screen's swap. */
var I18N_TOWNTAB = (() => {
  const PL = {
    // ---- Okolica (townview.js)
    "Right now": "Teraz", "Popular here": "Popularne tutaj", "Sell junk": "Sprzedaj rupiecie", "Open now": "Otwarte teraz", "Closed now": "Teraz zamknięte",
    "Shops": "Sklepy", "Services": "Usługi", "Work": "Praca", "Your places": "Twoje miejsca", "More places": "Więcej miejsc", "Around town": "W mieście", "Here": "Tutaj",
    "+{n} more": "+{n} więcej", "{n} more in the Journal": "Jeszcze {n} w dzienniku", "People here": "Ludzie tutaj", "Places on the picture": "Miejsca na obrazie",
    "Main actions": "Główne akcje", "Main story": "Główna historia", "Side quest": "Zadanie poboczne", "Job": "Zlecenie", "Faction": "Frakcja",
    "Ready to hand in": "Gotowe do oddania", "1 job on the board": "1 zlecenie na tablicy", "{n} jobs on the board": "Zleceń na tablicy: {n}", "Take one at Jobs": "Weź jedno w Zleceniach",
    "Inn": "Karczma", "Shop": "Sklep", "Smith": "Kowal", "Journal": "Dziennik", "Leave": "Wyjdź", "List": "Lista", "Show as a list": "Pokaż jako listę", "Close": "Zamknij",
    "{n} gold": "{n} złota", "gold": "złota",
    "Stalls": "Stragany", "Stables": "Stajnie", "Wizard": "Czarodziej", "Home": "Dom", "Alchemy": "Alchemia", "Trainers": "Trenerzy", "Forge": "Kuźnia", "Bounty": "Nagrody",
    "Jobs": "Zlecenia", "Hirelings": "Najemnicy", "Temple": "Świątynia", "Enchanter": "Zaklinacz", "Carriage": "Powóz", "Docks": "Przystań", "Hall": "Sala", "Halls": "Dwory",
    "Lodge": "Loża", "Caravans": "Karawany", "Museum": "Muzeum", "Arena": "Arena", "Festival": "Festyn", "Mine": "Kopalnia", "Fence": "Paser", "Homestead": "Zagroda",
    // ---- Social (socialhub.js, together.js tiles)
    "People": "Ludzie", "Together": "Razem", "Chat": "Czat", "More": "Więcej", "Company": "Kompania", "Trades": "Wymiany", "Realm": "Królestwo", "Social": "Społeczność",
    "Everyone": "Wszyscy", "Private": "Prywatne", "You": "Ty", "Offline": "Poza grą", "With you": "Z tobą", "Ready": "Gotowy", "Waiting…": "Czeka…", "Not ready": "Niegotowy",
    "{name} invites you to their party": "{name} zaprasza cię do drużyny", "{n} of {m} heroes": "{n} z {m} bohaterów", "Accept": "Przyjmij", "Decline": "Odrzuć", "Party": "Drużyna",
    "Play online to travel and fight with friends.": "Graj online, żeby podróżować i walczyć ze znajomymi.",
    "You travel alone. Up to 8 heroes can travel and fight together.": "Podróżujesz {g:sam|sama}. Do 8 bohaterów może razem podróżować i walczyć.",
    "Invite someone": "Zaproś kogoś", "Leader": "Przywódca", "you": "ty", "Member": "Członek", "Your party": "Twoja drużyna",
    "Ready check: waiting for {n}": "Sprawdzanie gotowości: czekamy na {n}", "Everyone is ready": "Wszyscy gotowi",
    "You lead: you pick where to go, everyone follows.": "Prowadzisz: ty wybierasz drogę, reszta idzie za tobą.", "{name} leads: they pick where to go.": "{name} prowadzi i wybiera drogę.",
    "Invite": "Zaproś", "Disband": "Rozwiąż", "Leave party": "Opuść drużynę", "Trade": "Handluj", "Add a friend": "Dodaj znajomego", "Travellers nearby": "Podróżni w pobliżu", "Friends": "Znajomi",
    "Shield": "Tarcza", "Mender": "Uzdrowiciel", "Striker": "Siekacz", "Breaker": "Łamacz", "Scout": "Zwiadowca",
    "All activities": "Wszystkie zajęcia", "Hunt big bounties and raid as a party": "Duże nagrody i rajdy całą drużyną", "Friendly duels and tournaments": "Przyjacielskie pojedynki i turnieje",
    "Feasts, drinking, arm-wrestling, dice": "Uczty, picie, siłowanie na rękę, kości", "Guard trade runs together": "Razem strzeżcie karawan", "Events every player joins": "Wydarzenia dla wszystkich graczy",
    "Company hall": "Sala kompanii", "Your company, its longhouse and vault": "Twoja kompania, długi dom i skarbiec",
    // ---- Menu (menuhub.js) and Settings (settabs.js)
    "All screens": "Wszystkie ekrany", "Everything is also on the tabs at the bottom": "Wszystko jest też w zakładkach na dole", "Help": "Pomoc",
    "Account & save": "Konto i zapis", "Your name, backups, updates and the main menu": "Twoje imię, kopie zapasowe, aktualizacje i menu główne",
    "How to play, step by step": "Jak grać, krok po kroku",
    "Settings, help, patch notes and your account. Your hero, items, map, quests and friends are on the tabs at the bottom.": "Ustawienia, pomoc, nowości i twoje konto. Bohater, przedmioty, mapa, zadania i znajomi są w zakładkach na dole.", "Game": "Gra", "Sound": "Dźwięk", "Display": "Ekran", "Controls": "Sterowanie", "Account": "Konto", "Settings": "Ustawienia",
  };
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(PL, PL);
  return { PL, add: (more) => { Object.assign(PL, more); if (typeof I18N !== "undefined" && I18N.add) I18N.add(more, more); } };
})();
