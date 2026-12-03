/* i18n_menus3.js: Polish for the easier-to-read menus (areaui.js group names and the "Popular here" row,
   menufind.js search / Menu hub entries for the newer systems). Loaded after i18n.js and i18n_menus.js;
   registers templates (I18N.t) and exact on-screen text. */
(() => {
  if (typeof I18N === "undefined") return;
  const PL = {
    // Area groups (areaui.js)
    "Shops": "Sklepy", "Services": "Usługi", "Jobs & work": "Praca i zlecenia", "Your places": "Twoje miejsca", "Fun & events": "Rozrywka i wydarzenia",
    "Districts": "Dzielnice", "Popular here": "Popularne tutaj", "Sell junk": "Sprzedaj graty",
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
    "Spell research": "Badania zaklęć", "Design your own spells at the College": "Projektuj własne zaklęcia w Kolegium",
    "Favourite spells": "Ulubione zaklęcia", "Your starred spells, ready to cast": "Twoje oznaczone gwiazdką zaklęcia, gotowe do rzucenia",
    "The quarters of the town you're in": "Dzielnice miasta, w którym jesteś",
    "Your homes": "Twoje domy", "Your house: rooms, decor, steward, and the cabin": "Twój dom: pokoje, wystrój, zarządca i chata",
    "Map key": "Legenda mapy", "Every map marker, filters and Show the way": "Każdy znacznik mapy, filtry i Pokaż drogę",
    "Expeditions": "Wyprawy", "Company trips: offers, votes, the weekly chest": "Wyprawy kompanii: oferty, głosowania, cotygodniowa skrzynia",
    // patch note
    "Menus easier to read and find things in": "Menu łatwiejsze do czytania i szukania",
  };
  const NOTE = {
    "On phones, small labels and status lines are bigger and brighter, and every button, tab and fold is at least a thumb tall.":
      "Na telefonach małe napisy i linie stanu są większe i jaśniejsze, a każdy przycisk, zakładka i zwijana sekcja ma co najmniej wysokość kciuka.",
    "Area tab: a \"Popular here\" row on top with the places you open most, and a one-tap Sell junk when a shop here would buy it.":
      "Zakładka Okolica: na górze rząd „Popularne tutaj” z miejscami, które otwierasz najczęściej, i Sprzedaj graty jednym stuknięciem, gdy sklep tutaj to kupi.",
    "Area groups are now Inn, Districts, Shops, Services, Jobs & work, Your places and Fun & events. The bard's stage, trading post, hunters' lodge and work ranks moved to Jobs & work.":
      "Grupy w Okolicy to teraz Karczma, Dzielnice, Sklepy, Usługi, Praca i zlecenia, Twoje miejsca oraz Rozrywka i wydarzenia. Scena barda, faktoria, chata myśliwych i rangi pracy są teraz w Praca i zlecenia.",
    "Folded groups still list what's inside, so you can see where things are without opening them. Fun & events starts folded.":
      "Zwinięte grupy nadal pokazują, co jest w środku, więc widać, gdzie co jest, bez otwierania. Rozrywka i wydarzenia startują zwinięte.",
    "Places that had no icon (bard's stage, trading post, lodges, work ranks) now have one.":
      "Miejsca bez ikony (scena barda, faktoria, chaty, rangi pracy) mają ją teraz.",
    "Search finds the newer things too: survival (eat, drink, camp), sell junk, careers, the hunters' lodge, the Hall of Finds, spell research, favourite spells, districts, your homes, the map key and expeditions. Each one only shows once you've unlocked it.":
      "Wyszukiwarka znajduje też nowsze rzeczy: przetrwanie (jedz, pij, obóz), sprzedaż gratów, kariery, chatę myśliwych, Salę Znalezisk, badania zaklęć, ulubione zaklęcia, dzielnice, twoje domy, legendę mapy i wyprawy. Każda pokazuje się dopiero, gdy ją odblokujesz.",
  };
  const EX = { ...PL, ...NOTE };
  I18N.add(PL, EX);
  if (I18N.pats) I18N.pats([["{n} · {g} gold", "{n} · {g} złota"]]);
})();
