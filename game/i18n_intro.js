/* i18n_intro.js: Polish for the escape intro (intro.js): the cold open, Torvar's lines, rooms, buttons, the map reveal,
   the quest "Unbound" in the Journal, the patch note. Loaded after i18n.js (uses I18N.add / I18N.names). */
(() => {
  if (typeof I18N === "undefined" || !I18N.add) return;
  const PL = {
    // [introfix] no party mid-escape
    "Finish your escape first. Your friends can join you once you're out of Helgen.": "Najpierw ucieknij. Przyjaciele dołączą, gdy wyjdziesz z Helgen.",
    // cold open
    "Fourth Era, year 201. The roads of Skyrim are not safe.": "Czwarta Era, rok 201. Drogi Skyrim nie są bezpieczne.",
    "You were taken on one of them. You don't remember how.": "Na jednej z nich cię pojmano. Nie pamiętasz jak.",
    "Then the sky over Helgen split open.": "Wtedy niebo nad Helgen pękło.",
    "Something old came back.": "Wróciło coś bardzo starego.",
    "Stone. Fire. Darkness.": "Kamień. Ogień. Ciemność.",
    "And then, a voice.": "A potem głos.",
    "Story. Tap to go on.": "Opowieść. Stuknij, by iść dalej.", Skip: "Pomiń",
    // rooms
    "Under Helgen": "Pod Helgen", "The Weapon Rack": "Stojak z bronią", "The Jailer": "Strażnik więzienny", "The Store Room": "Magazyn",
    "The Sleeping Guard": "Śpiący strażnik", "The Locked Gate": "Zamknięta krata", "The Old Nord Door": "Stare nordyckie drzwi",
    "The Mage's Corner": "Kąt maga", "The Broken Hall": "Zrujnowana sala", "A Journal": "Dziennik", Daylight: "Światło dnia",
    "Easy, easy. The roof came down on you when the dragon hit the keep. I'm Torvar. The guards ran and the bandits are picking the place clean. We're getting out. Together.":
      "Spokojnie, spokojnie. Sufit spadł ci na głowę, kiedy smok uderzył w twierdzę. Jestem Torvar. Straż uciekła, a bandyci czyszczą to miejsce do zera. Wydostajemy się stąd. Razem.",
    "Get up and follow Torvar.": "Wstań i idź za Torvarem.",
    "The bandits dumped the prisoners' things on this rack. That's yours, isn't it? Take it, then hold it properly: open your pack and equip it.":
      "Bandyci rzucili rzeczy więźniów na ten stojak. To twoje, prawda? Weź to i chwyć porządnie: otwórz plecak i załóż broń.",
    "Take your weapon and equip it (Pack → Items).": "Weź broń i załóż ją (Plecak → Przedmioty).",
    "A jailer. Hit him. See the sign over his head? That's what he'll do next. If he winds up a big swing, guard!":
      "Strażnik. Bij go. Widzisz znak nad jego głową? To jego następny ruch. Jak bierze duży zamach, zasłoń się!",
    "Beat the jailer. Watch the sign over his head.": "Pokonaj strażnika. Patrz na znak nad jego głową.",
    "The jailer drops. Torvar takes his keys.": "Strażnik pada. Torvar zabiera mu klucze.",
    "The jailer knocks you down. Torvar drags you back up: \"Again. You've got this.\"": "Strażnik powala cię na ziemię. Torvar stawia cię na nogi: „Jeszcze raz. Dasz radę”.",
    "Your armour's in that chest. Put it on. Rags won't stop a blade.": "Twój pancerz jest w tej skrzyni. Załóż go. Łachmany nie zatrzymają ostrza.",
    "Take your armour and wear it (Pack → Items).": "Weź pancerz i załóż go (Plecak → Przedmioty).",
    "Shh. That one dozed off by the fire. Stay low, keep to the shadows and slip past. If he wakes, we fight.":
      "Ćśś. Ten zasnął przy ogniu. Trzymaj się nisko, w cieniu, i przemknij obok. Jak się obudzi, walczymy.",
    "Sneak past the guard (Sneak).": "Przekradnij się obok strażnika (Skradanie).",
    "The sentry is down. Next time, softer steps.": "Wartownik leży. Następnym razem stąpaj ciszej.",
    "The sentry gets a lucky blow in. Torvar pulls you up.": "Wartownik trafia cię szczęśliwym ciosem. Torvar cię podnosi.",
    "Locked, and the jailer's keys don't fit. Here, picks. Turn gently: if it shakes, ease off or the pick snaps.":
      "Zamknięte, a klucze strażnika nie pasują. Masz, wytrychy. Obracaj delikatnie: jak drży, odpuść, bo wytrych pęknie.",
    "Pick the lock on the gate (Lockpicking).": "Otwórz zamek kraty (Otwieranie zamków).",
    "Old Nord door. The carving above shows the order. Turn the pillars to match, then pull the lever. Wrong order, and it bites.":
      "Stare nordyckie drzwi. Rzeźba nad nimi pokazuje kolejność. Obróć filary tak samo i pociągnij dźwignię. Zła kolejność gryzie.",
    "Turn the three pillars to match the carving, then pull the lever.": "Obróć trzy filary jak na rzeźbie i pociągnij dźwignię.",
    "Some court mage hid here. That tome on the desk: read it and you'll know Emberstream. Fire is good against looters.":
      "Ukrywał się tu jakiś nadworny mag. Ta księga na biurku: przeczytaj ją, a poznasz Strumień żaru. Ogień dobrze działa na szabrowników.",
    "Read the spell tome to learn Emberstream.": "Przeczytaj księgę zaklęć, by poznać Strumień żaru.",
    "Two of them. The one in front protects the one behind. Hit the front one first with your blade, or burn the back one with Flames.":
      "Dwóch. Ten z przodu osłania tego z tyłu. Najpierw tnij przedniego albo spal tylnego Płomieniami.",
    "Beat both looters. Front row first, or Emberstream for the back.": "Pokonaj obu szabrowników. Najpierw przedni rząd albo Strumień żaru na tylny.",
    "Both looters are down. Daylight ahead.": "Obaj szabrownicy leżą. Przed tobą światło dnia.",
    "The looters knock you flat. Torvar holds them off while you get up.": "Szabrownicy powalają cię. Torvar ich powstrzymuje, aż wstaniesz.",
    "Here. A journal. I keep one; you should too. Everything you're working on goes in there. Open it and Track \"Unbound\", so you always know what's next.":
      "Masz. Dziennik. Ja swój prowadzę, ty też {g:powinieneś|powinnaś}. Wszystko, czym się zajmujesz, ląduje tutaj. Otwórz go i śledź „Wolność”, żeby zawsze wiedzieć, co dalej.",
    "Open the Journal and Track the quest \"Unbound\".": "Otwórz Dziennik i śledź zadanie „Wolność”.",
    "Fresh air. Skyrim. Listen: the Jarl of Whiterun has to hear about that dragon. Go north. I'll find you on the road.":
      "Świeże powietrze. Skyrim. Słuchaj: Jarl Białej Grani musi się dowiedzieć o tym smoku. Idź na północ. Znajdę cię na drodze.",
    "Step outside.": "Wyjdź na zewnątrz.",
    // buttons, labels
    "Get up": "Wstań", "Go on": "Dalej", "Open your pack": "Otwórz plecak", "Wear it for me": "Załóż za mnie", "Take your weapon": "Weź broń",
    "Open the chest": "Otwórz skrzynię", Fight: "Walcz", "Sneak past": "Przekradnij się", "Pick the lock": "Otwórz zamek", "Pull the lever": "Pociągnij dźwignię",
    "Read the tome": "Przeczytaj księgę", "Open the Journal": "Otwórz Dziennik", "Step outside": "Wyjdź na zewnątrz",
    "Skip the escape": "Pomiń ucieczkę", "Tap again to skip": "Stuknij jeszcze raz, by pominąć", Goal: "Cel", "You got:": "Masz:",
    "The escape": "Ucieczka", "The carving": "Rzeźba", "Back to the escape": "Wróć do ucieczki", "Cell block gate": "Krata bloku cel",
    Wolf: "Wilk", Eagle: "Orzeł", Snake: "Wąż", Whale: "Wieloryb",
    "Skip the escape (for players who know the game)": "Pomiń ucieczkę (dla graczy, którzy znają grę)",
    // toasts
    "You slip past without a sound. Sneak improves.": "Przemykasz bez dźwięku. Skradanie rośnie.",
    "A loose stone clatters. He's awake!": "Luźny kamień stuka o posadzkę. Obudził się!",
    "Click. The gate swings open.": "Klik. Krata się otwiera.",
    "The picks are blunt. Torvar hands you more: try again.": "Wytrychy się stępiły. Torvar daje ci nowe: spróbuj jeszcze raz.",
    "Snap! The pick breaks. Torvar hands you another.": "Trzask! Wytrych pęka. Torvar podaje ci następny.",
    "Escape skipped. Your gear is back on you.": "Ucieczka pominięta. Twój ekwipunek jest znowu na tobie.",
    "Weapon in hand.": "Broń w dłoni.", "Armour on.": "Pancerz założony.",
    "The door grinds open.": "Drzwi otwierają się ze zgrzytem.",
    "Darts hiss out of the wall! Wrong order. Look at the carving again.": "Ze ściany syczą strzałki! Zła kolejność. Spójrz jeszcze raz na rzeźbę.",
    "You learned Emberstream.": "Poznałeś Strumień żaru.",
    // reveal
    Skyrim: "Skyrim", "The world is open. Your road starts here, at Helgen.": "Świat stoi otworem. Twoja droga zaczyna się tutaj, w Helgen.",
    "Next: warn the Jarl of Whiterun about the dragon.": "Dalej: ostrzeż Jarla Białej Grani przed smokiem.",
    // [editor4] new-campaign versions (no dragon before the endgame)
    "Easy, easy. The roof came down on you when the sky tore open over the keep. I'm Torvar. The guards ran and the bandits are picking the place clean. We're getting out. Together.":
      "Spokojnie, spokojnie. Sufit spadł ci na głowę, kiedy nad twierdzą pękło niebo. Jestem Torvar. Straż uciekła, a bandyci czyszczą to miejsce do zera. Wydostajemy się stąd. Razem.",
    "Fresh air. Skyrim. Listen: whatever tore that keep open, it wasn't weather. Keep your head down, find your feet. I'll find you on the road.":
      "Świeże powietrze. Skyrim. Słuchaj: to, co rozdarło tę twierdzę, to nie była burza. Nie wychylaj się, stań na nogi. Znajdę cię na drodze.",
    "Next: the road is yours. Find your feet, and keep an eye on your pack.": "Dalej: droga należy do ciebie. Stań na nogi i zaglądaj do plecaka.",
    "Torvar found a satchel with the rest of your things:": "Torvar znalazł torbę z resztą twoich rzeczy:", Begin: "Zacznij",
    // quest
    Unbound: "Wolność", "Torvar, Helgen": "Torvar, Helgen", "Step out of Helgen keep.": "Wyjdź z twierdzy w Helgen.",
    "Bandit jailer": "Bandyta strażnik", "Bandit sentry": "Bandyta wartownik", "Bandit looter": "Bandyta szabrownik",
    "A bandit with the jail keys on his belt blocks the corridor.": "Bandyta z kluczami do cel u pasa blokuje korytarz.",
    "The sentry jerks awake and grabs his axe.": "Wartownik zrywa się i chwyta topór.",
    "Two looters turn from a smashed crate, blades out.": "Dwóch szabrowników odwraca się od rozbitej skrzyni z ostrzami w dłoniach.",
    "Prisoner's Rags": "Łachmany więźnia",
    // patch note
    "A new start: escape from Helgen": "Nowy początek: ucieczka z Helgen",
  };
  const TPL = {
    "Room {a} of {b}": "Komnata {a} z {b}",
    "Pillar {n}: {a}": "Filar {n}: {a}",
  };
  I18N.add({ ...PL, ...TPL }, PL);
  if (I18N.names) { I18N.names("item", { prisoner_rags: "Łachmany więźnia" }); I18N.names("quest", { escape: "Wolność" }); }
})();
