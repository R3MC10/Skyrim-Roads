/* i18n_ncpl.js: Polish for new-campaign lines that the other nc files left English-only (nc-polish2 sweep).
   Loaded after i18n.js (only calls I18N.add). tests/test_nc_pl.js keeps this list from growing again. */
(function () {
  if (typeof I18N === "undefined") return;
  I18N.add(null, {
    // boss phase lines
    "{0} takes your face and smiles back at you": "{0} zabiera twoją twarz i uśmiecha się nią do ciebie",
    "{0} howls at a moon that isn't up yet": "{0} wyje do księżyca, którego jeszcze nie ma",
    "{0} melts the coins at his feet": "{0} topi monety u swoich stóp",
    // trinkets
    "Artifact: Vial of Last Breath (sample)": "Artefakt: Fiolka Ostatniego Tchnienia (próbka)",
    "A foe hesitates at your borrowed smile.": "Wróg waha się na widok twojego pożyczonego uśmiechu.",
    // Hollow creatures
    "Something laughs in the dark with your mother's voice. Then it runs at you.": "Coś śmieje się w ciemności głosem twojej matki. Potem rzuca się na ciebie.",
    "A flame that looks at your weapon the way a thief looks at a purse.": "Płomień, który patrzy na twoją broń tak, jak złodziej patrzy na sakiewkę.",
    "A dog that nobody ever named. It makes no sound at all.": "Pies, któremu nikt nigdy nie dał imienia. Nie wydaje żadnego dźwięku.",
    // faction bosses
    "A hound the size of a horse turns its grinning face to you. Every mouth in its fur laughs at once.": "Ogar wielkości konia zwraca ku tobie wyszczerzony pysk. Każda paszcza w jego sierści śmieje się naraz.",
    "A man in a coat of melted coins smiles at you. \"Everything has a price. You're very cheap.\"": "Mężczyzna w płaszczu z przetopionych monet uśmiecha się do ciebie. „Wszystko ma swoją cenę. Ty jesteś bardzo tani”.",
    "A pale figure at a workbench turns around. It's wearing your face, badly, and apologises for the fit.": "Blada postać przy warsztacie odwraca się. Nosi twoją twarz, źle dopasowaną, i przeprasza, że nie leży.",
  });
  // live-game leftovers the nc crawler saw (they show with the switch off too)
  I18N.add({ "Hunting grounds": "Tereny łowieckie", "HUNTING GROUNDS": "TERENY ŁOWIECKIE" }, null);
  if (I18N.pats) I18N.pats([["{fest} festival week", "Tydzień święta: {fest}"]]);
  I18N.add(null, { "What held a gate open: still warm, still beating faintly. Smiths and enchanters pay well for it.": "To, co trzymało bramę otwartą: wciąż ciepłe, wciąż słabo bije. Kowale i zaklinacze dobrze za to płacą." });
  // [lairfix] empty dragon lairs while the dragons sleep
  I18N.add({ "A dragon's perch, cold and empty. Something else has made the nest its own.": "Smocze gniazdo, zimne i puste. Coś innego zrobiło z niego swój dom." }, null);
  if (I18N.pats) I18N.pats([
    ["{n} of the Empty Nest", "{n} z Pustego Gniazda"],
    ["The dragon is gone from its perch. {n} has made the nest its own, and the bones are new.", "Smoka nie ma na grani. {n} zrobił z gniazda swój dom, a kości są świeże."],
  ]);
  // [shotfix] endgame sheets (nc_endgame.js T())
  I18N.add(null, { "Realm runs": "Wyprawy do królestw", "Realm runs score": "Wynik wypraw do królestw", "Best this week": "Najlepszy w tym tygodniu",
    "Locked": "Zamknięte", "This week": "W tym tygodniu", "Claim your reward": "Odbierz nagrodę", "Dragon hunts": "Łowy na smoki",
    "Gates closed": "Zamknięte bramy", "Hunt it": "Zapoluj", "Nothing to claim yet.": "Na razie nie ma czego odebrać.", "Endgame": "Gra po kampanii",
    "Tier": "Poziom", "How it works": "Jak to działa", "Ancient dragon": "Pradawny smok", "Seasonal hunt": "Sezonowe łowy",
    "Each Prince's realm opens at a rift in its hold. Fight through 10–14 rooms and break the Prince's avatar. Beat a tier to open the next one. Two modifiers change every Monday. Rewards: gold, shards, realm set pieces and the Prince's artifacts.":
      "Królestwo każdego Księcia otwiera się w szczelinie w jego włości. Przebij się przez 10–14 komnat i rozbij awatara Księcia. Pokonaj poziom, żeby otworzyć następny. Dwa modyfikatory zmieniają się w każdy poniedziałek. Nagrody: złoto, odłamki, części zestawu królestwa i artefakty Księcia." });
  /* [editor4] new-campaign loading tips (immerse.js NC_TIPS) */
  I18N.add({
    "A gate left open grows into an outpost, then a fortress. Close it early, with friends if you can.": "Otwarta brama rośnie w placówkę, a potem w twierdzę. Zamknij ją wcześnie, najlepiej z przyjaciółmi.",
    "Someone with a ! over their head wants a word. Most of the best stories start that way.": "Ktoś z ! nad głową chce zamienić słowo. Tak zaczyna się większość najlepszych historii.",
    "Only one companion walks with you, but the others don't forget you. Send one away and they'll wait in town.": "Idzie z tobą tylko jeden towarzysz, ale reszta o tobie nie zapomina. Odeślesz kogoś, a poczeka w mieście.",
    "Trinkets are small and strange. Two of them can change how you fight.": "Talizmany są małe i dziwne. Dwa z nich potrafią zmienić to, jak walczysz.",
    "Prepare before a monster contract: the right oil makes a named beast a lot less scary.": "Przygotuj się przed zleceniem na potwora: właściwy olej sprawia, że nawet słynna bestia jest dużo mniej straszna.",
    "Read the murals in old ruins. Some of them are about someone the north forgot.": "Oglądaj malowidła w starych ruinach. Niektóre opowiadają o kimś, o kim północ zapomniała.",
    "Lost? Track a quest in the Journal and the compass will point the way.": "Zgubiłeś się? Śledź zadanie w Dzienniku, a kompas wskaże drogę.",
    "The letter in your pack doesn't go away. Read it whenever you're ready.": "List w twoim plecaku nigdzie nie ucieknie. Przeczytaj go, kiedy {g:będziesz gotów|będziesz gotowa}.",
  }, null);
})();
/* trinkets (trinkets.js describe/detailLines) and the trinket picker (dollart.js) */
I18N.add({
  "+{n} health": "+{n} zdrowia", "+{n} magicka": "+{n} magii", "+{n} stamina": "+{n} wytrzymałości", "+{n}% health": "+{n}% zdrowia",
  "{n} more damage": "{n} obrażeń więcej", "{n}% more damage": "{n}% więcej obrażeń", "Trinket · {cat}": "Talizman · {cat}",
  "Wearing {name}.": "Nosisz: {name}.",
}, {
  "Nothing here.": "Nic tu nie ma.",
  "You can wear two trinkets: artifacts, trophies of named monsters, keepsakes and faction tokens. Builds grow around them.": "Możesz nosić dwa talizmany: artefakty, trofea z nazwanych potworów, pamiątki i odznaki frakcji. Wokół nich rosną buildy.",
  "You have no trinkets yet. Named monsters, demon princes, friends and factions give them.": "Nie masz jeszcze talizmanów. Dają je nazwane potwory, demoniczni książęta, przyjaciele i frakcje.",
  "Take it off": "Zdejmij", "worn": "noszony", "wt": "waga",
});

