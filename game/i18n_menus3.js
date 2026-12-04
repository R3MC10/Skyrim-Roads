/* i18n_menus3.js: Polish for the easier-to-read menus (areaui.js group names and the "Popular here" row,
   menufind.js search / Menu hub entries for the newer systems). Loaded after i18n.js and i18n_menus.js;
   registers templates (I18N.t) and exact on-screen text. */
(() => {
  if (typeof I18N === "undefined") return;
  const PL = {
    // Area groups (areaui.js)
    "Shops": "Sklepy", "Services": "Usługi", "Jobs & work": "Praca i zlecenia", "Your places": "Twoje miejsca", "Fun & events": "Rozrywka i wydarzenia",
    "Districts": "Dzielnice", "Popular here": "Popularne tutaj", "Sell junk": "Sprzedaj rupiecie",
    "Careers and ranks": "Kariery i rangi", "Play for tips and fame": "Graj za napiwki i sławę", "Buy cheap, sell dear": "Kupuj tanio, sprzedawaj drogo",
    "Pelts, bounties, trophies": "Skóry, nagrody, trofea", "Monster contracts": "Kontrakty na potwory", "Show what you found": "Pokaż, co znalazłeś",
    "Legendary hunts": "Legendarne łowy", "Heist": "Skok", "Jarl's beast contracts": "Kontrakty jarla na bestie", "Rob a rich house": "Okradnij bogaty dom", "Reset your perks": "Zresetuj atuty",
    "Stalk deer and elk": "Tropienie jeleni i łosi", "Contests and prizes": "Zawody i nagrody", "Monster rounds": "Rundy z potworami",
    // Search / Menu hub entries (menufind.js)
    "Survival": "Przetrwanie", "Warmth, food, drink and rest: eat, drink, camp": "Ciepło, jedzenie, picie i sen: jedz, pij, rozbij obóz",
    "Sell cheap trinkets and worse gear in one go": "Sprzedaj tanie drobiazgi i gorszy sprzęt za jednym razem",
    "Careers": "Kariery", "Bard, merchant and hunter: ranks and career jobs": "Bard, kupiec i myśliwy: rangi i zlecenia kariery",
    "Hunters' lodge": "Chata myśliwych", "Pelt buyer, bounty board and your trophy wall": "Skup skór, tablica nagród i twoja ściana trofeów",
    "Hall of Finds": "Sala Znalezisk", "Put your one-of-a-kind finds on display": "Wystaw swoje wyjątkowe znaleziska",
    "Spell research": "Badania zaklęć", "Design your own spells at the College": "Projektuj własne zaklęcia w Akademii",
    "Favourite spells": "Ulubione zaklęcia", "Your starred spells, ready to cast": "Twoje oznaczone gwiazdką zaklęcia, gotowe do rzucenia",
    "The quarters of the town you're in": "Dzielnice miasta, w którym jesteś",
    "Your homes": "Twoje domy", "Your house: rooms, decor, steward, and the cabin": "Twój dom: pokoje, wystrój, zarządca i chata",
    "Map key": "Legenda mapy", "Every map marker, filters and Show the way": "Każdy znacznik mapy, filtry i Pokaż drogę",
    "Expeditions": "Wyprawy", "Company trips: offers, votes, the weekly chest": "Wyprawy kompanii: oferty, głosowania, cotygodniowa skrzynia",
  };
  const EX = { ...PL };
  I18N.add(PL, EX);
  if (I18N.pats) I18N.pats([["{n} · {g} gold", "{n} · {g} złota"]]);
})();
