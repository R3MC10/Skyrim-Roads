/* i18n_towntab.js: Polish for the simpler Okolica (townview.js), Social (socialhub.js) and Menu / Settings (menuhub.js,
   settabs.js). Loaded after i18n.js: I18N.add(tpl, exact) — the same pairs serve t("...", {vars}) and the screen's swap. */
var I18N_TOWNTAB = (() => {
  const PL = {
    // ---- Okolica (townview.js)
    "Right now": "Teraz", "Popular here": "Popularne tutaj", "Sell junk": "Sprzedaj graty", "Open now": "Otwarte teraz", "Closed now": "Teraz zamknięte",
    "Shops": "Sklepy", "Services": "Usługi", "Work": "Praca", "Your places": "Twoje miejsca", "More places": "Więcej miejsc", "Around town": "W mieście", "Here": "Tutaj",
    "+{n} more": "+{n} więcej", "{n} more in the Journal": "Jeszcze {n} w dzienniku", "People here": "Ludzie tutaj", "Places on the picture": "Miejsca na obrazie",
    "Main actions": "Główne akcje", "Main story": "Główna historia", "Side quest": "Zadanie poboczne", "Job": "Zlecenie", "Faction": "Frakcja",
    "Ready to hand in": "Gotowe do oddania", "1 job on the board": "1 zlecenie na tablicy", "{n} jobs on the board": "Zleceń na tablicy: {n}", "Take one at Jobs": "Weź jedno w Zleceniach",
    "Inn": "Karczma", "Shop": "Sklep", "Smith": "Kowal", "Journal": "Dziennik", "Leave": "Wyjdź", "List": "Lista", "Show as a list": "Pokaż jako listę", "Close": "Zamknij",
    "{n} gold": "{n} złota", "gold": "złota",
    "Stalls": "Stragany", "Stables": "Stajnie", "Wizard": "Czarodziej", "Home": "Dom", "Alchemy": "Alchemia", "Trainers": "Trenerzy", "Forge": "Kuźnia", "Bounty": "Nagrody",
    "Jobs": "Zlecenia", "Hirelings": "Najemnicy", "Temple": "Świątynia", "Enchanter": "Zaklinacz", "Carriage": "Powóz", "Docks": "Przystań", "Hall": "Sala", "Halls": "Dwory",
    "Lodge": "Loża", "Caravans": "Karawany", "Museum": "Muzeum", "Arena": "Arena", "Festival": "Festyn", "Mine": "Kopalnia", "Fence": "Paser", "Homestead": "Zagroda",
  };
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(PL, PL);
  return { PL, add: (more) => { Object.assign(PL, more); if (typeof I18N !== "undefined" && I18N.add) I18N.add(more, more); } };
})();
