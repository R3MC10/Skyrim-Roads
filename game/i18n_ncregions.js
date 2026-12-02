/* i18n_ncregions.js: Polish for the new campaign's four regions (nc_regionsworld.js, nc_regions.js, nc_regionart.js; hidden
   behind campaign2.js). Written in Polish, not word for word. Loaded after i18n_names_places.js. */
(() => {
  if (typeof I18N === "undefined") return;
  const PLACES = {
    // the Deepvault (Głębiny)
    "Vigil's Landing": "Przystań Straży", "Markarth Lift": "Winda Markartu", "Alftand Lift": "Winda Alftandu", "The Mushroom Throne": "Grzybowy Tron",
    "Lift Operator's Post": "Posterunek Windziarza", "First Sight": "Pierwszy Widok", "The Light Rivers": "Rzeki Światła", "Chaurus Pastures": "Pastwiska Chaurusów",
    "Echo Hall": "Sala Echa", "The Painted Hollow": "Malowana Grota", "The Under-Moon": "Podksiężyc", "Glowsteel Seam": "Żyła Jarzącej Stali",
    "The Hearth Under the World": "Ognisko pod Światem", "The Vigil's Stair": "Schody Straży",
    // the Far-North (Daleka Północ)
    Rimehaven: "Szronowa Przystań", "Rime Landing": "Szronowe Nabrzeże", "Seal-Folk Village": "Wioska Foczego Ludu", "The Glass Wave": "Szklana Fala",
    "The Whale Graveyard": "Cmentarzysko Wielorybów", "The Ice Library": "Lodowa Biblioteka", "The Icebreaker": "Lodołamacz", "Captain's Vigil": "Czuwanie Kapitana",
    "Mirror Floes": "Lustrzane Kry", "Candle Isle": "Wyspa Świecy",
    // Vaalheim
    Vaalheim: "Vaalheim", "The Hidden Pass": "Ukryta Przełęcz", "Sigrún's Hearth": "Ognisko Sigrún", "The Golden Fold": "Złota Zagroda", "Hearth Grove": "Gaj Ogniska",
    // the Ashfold (Popielisko)
    "Ashfold Rim Camp": "Obóz na Skraju Popieliska", "The Door Without a House": "Drzwi bez Domu", "The Last Signpost": "Ostatni Drogowskaz",
    "Chalk Fields": "Kredowe Pola", "The Town With No Name": "Miasto bez Nazwy", "The White Horizon": "Biały Horyzont",
    // regions and their hold names
    "The Deepvault": "Głębiny", Deepvault: "Głębiny", "The Far-North": "Daleka Północ", "Far-North": "Daleka Północ", "The Stilled Sea": "Zastygłe Morze",
    "The Ashfold": "Popielisko", Ashfold: "Popielisko", "Light River": "Rzeka Światła", "Glimmer Run": "Migotliwy Nurt",
  };
  if (typeof I18N_NAMES_PUT === "function") I18N_NAMES_PUT("place", PLACES, { force: true });
  else { I18N.add(null, PLACES); I18N.names("place", PLACES); }
  I18N.add(null, {
    "THE DEEPVAULT": "GŁĘBINY", "THE STILLED SEA": "ZASTYGŁE MORZE", "THE FAR-NORTH": "DALEKA PÓŁNOC",
    // ways between maps
    "Go down": "Zejdź", "Climb up": "Wejdź na górę", "Ride the lift": "Jedź windą", "the Vigil's stair": "schody Straży", "the Dwemer lift": "dwemerska winda",
    "an old Vigil warden": "stary strażnik Straży", "the lift operator": "windziarz", "the Ice Hawk": "Lodowy Jastrząb", "the Grey Gull": "Szara Mewa",
    "Skipper Brann Ice-Eye": "Szyper Brann Lodowe Oko", "Old Hjorda": "Stara Hjorda",
    "A stair cut into the rock spirals down into the dark. Cold air breathes up from below, smelling of stone and something like candle smoke.": "Schody wykute w skale wiją się w dół, w ciemność. Od spodu ciągnie zimnem, kamieniem i czymś jak dym ze świecy.",
    "The stair climbs back toward the surface, into the Rift.": "Schody pną się z powrotem ku powierzchni, do Riftu.",
    "Behind a Dwemer door under the city, a brass cage hangs over a shaft with no bottom you can see.": "Za dwemerskimi drzwiami pod miastem wisi mosiężna klatka nad szybem, któremu nie widać dna.",
    "The brass cage creaks, waiting to haul you up to Markarth.": "Mosiężna klatka skrzypi, gotowa wciągnąć cię do Markartu.",
    "Deep in Alftand's ice, a Dwemer lift still works, humming like it never stopped.": "Głęboko w lodzie Alftandu wciąż działa dwemerska winda. Buczy, jakby nigdy nie przestała.",
    "The lift hums, ready to carry you up into Alftand's ice.": "Winda buczy, gotowa zawieźć cię w górę, w lód Alftandu.",
    "The Ice Hawk sits low in the water, its hull plated against the ice. Brann only sails north for people with a reason.": "Lodowy Jastrząb siedzi nisko w wodzie, kadłub okuty przeciw lodowi. Brann płynie na północ tylko z kimś, kto ma powód.",
    "A battered whaler is tied below the broken cliffs. Old Hjorda says the ice up north 'stopped moving on purpose'.": "Pod skruszonymi klifami stoi poobijany wielorybnik. Stara Hjorda mówi, że lód na północy „przestał się ruszać specjalnie”.",
    "The Ice Hawk waits by the frozen pier for the run back to Dawnstar.": "Lodowy Jastrząb czeka przy zamarzniętym molo na rejs z powrotem do Gwiazdy Zarannej.",
    "The Grey Gull is ready to take you back to Winterhold.": "Szara Mewa jest gotowa zabrać cię z powrotem do Zimowej Twierdzy.",
    "Finish your trip first.": "Najpierw skończ podróż.", "Leave the dungeon first.": "Najpierw wyjdź z lochu.",
    // walking into walls
    "Sheer cliffs. There's no way in from here.": "Strome urwiska. Stąd nie ma wejścia.",
    "That's solid rock. Pick a spot in the cavern.": "Tam jest lita skała. Wybierz miejsce w jaskini.",
    "That's open water. Pick a spot on the ice.": "Tam jest otwarta woda. Wybierz miejsce na lodzie.",
    "That's on another map.": "To na innej mapie.",
    "The Deepvault is far below. Take the Vigil's Stair in the Rift (or a Dwemer lift).": "Głębiny są daleko w dole. Zejdź Schodami Straży w Rifcie (albo zjedź dwemerską windą).",
    "The Far-North is across the frozen sea. Take a ship from Dawnstar or Winterhold.": "Daleka Północ leży za zamarzniętym morzem. Popłyń statkiem z Gwiazdy Zarannej albo Zimowej Twierdzy.",
    "You're deep underground. Climb the Vigil's Stair or ride a lift back up first.": "Jesteś głęboko pod ziemią. Najpierw wejdź Schodami Straży albo wyjedź windą na górę.",
    "You're on the ice up north. Take a ship back from Rimehaven or Rime Landing first.": "Jesteś na lodzie daleko na północy. Najpierw wróć statkiem z Szronowej Przystani albo Szronowego Nabrzeża.",
    // place lines
    "A stair the Ash Vigil cut into the Rift's rock, spiralling down into the dark.": "Schody, które Popielna Straż wykuła w skale Riftu, spiralą w dół, w ciemność.",
    "The foot of the Vigil's stair. Below, a cavern bigger than a hold, lit by rivers of light.": "Podnóże schodów Straży. Niżej jaskinia większa niż całe władztwo, oświetlona rzekami światła.",
    "From this ledge the whole Deepvault opens up: glowing rivers, stone pillars, a city on a mushroom.": "Z tej półki widać całe Głębiny: świecące rzeki, kamienne filary, miasto na grzybie.",
    "A Falmer kingdom built on a single giant mushroom. The king is a child.": "Królestwo Falmerów zbudowane na jednym olbrzymim grzybie. Król jest dzieckiem.",
    "Rivers of light that run down from the surface. Some say they're memories.": "Rzeki światła spływające z powierzchni. Niektórzy mówią, że to wspomnienia.",
    "A cold stone hearth the size of a city square, at the very bottom of everything.": "Zimne kamienne palenisko wielkości miejskiego rynku, na samym dnie wszystkiego.",
    "A harbour town on the ice, built from wrecks. Everyone here came north for a reason.": "Portowe miasteczko na lodzie, zbudowane z wraków. Każdy przybył tu na północ z jakiegoś powodu.",
    "A wave frozen mid-break, tall as a mountain. Something big is caught inside near the top.": "Fala zamarznięta w pół łamania, wysoka jak góra. Coś wielkiego tkwi w niej blisko szczytu.",
    "A green summer valley in the middle of winter, and a village where every house keeps a fire lit.": "Zielona, letnia dolina pośrodku zimy i wioska, w której w każdym domu płonie ogień.",
    "A crack in the mountain behind the Throat of the World. Warm air comes through it.": "Szczelina w górze za Gardłem Świata. Wieje z niej ciepłe powietrze.",
    "Tents at the edge of the grey. Refugees from towns nobody can quite remember.": "Namioty na skraju szarości. Uchodźcy z miasteczek, których nikt już dobrze nie pamięta.",
    "A door, standing alone in the ash. Somebody still knocks on it from the other side.": "Drzwi stojące samotnie w popiele. Ktoś wciąż puka w nie z drugiej strony.",
    "A town whose name has worn off. Its people still live here, but the signs are blank.": "Miasteczko, z którego starła się nazwa. Ludzie wciąż tu mieszkają, ale szyldy są puste.",
    "On clear days a white line shows far off in the ash, like the edge of a page.": "W pogodne dni daleko w popiele widać białą linię, jak krawędź stronicy.",
    // road foes
    "Glow-moths": "Świetliste ćmy", "Chaurus hatchlings": "Młode chaurusy", "Dwemer coin-cache": "Dwemerska skrytka z monetami", "Falmer scouts": "Falmerscy zwiadowcy",
    "Dwarven spiders": "Krasnoludzkie pająki", "Chaurus reaper": "Chaurus żniwiarz", "Falmer gloomlurker": "Falmerski mrokołaz", "Horker pod": "Stado morsów",
    "Frozen moment": "Zamarznięta chwila", "Ice wraiths": "Lodowe upiory", "Rime wolves": "Szronowe wilki", "Frost troll": "Mroźny troll",
    "Ash-grey wolves": "Popielate wilki", "Erased campsite": "Wymazany obóz", "Faded bandits": "Wyblakli bandyci", "Ash wraith": "Popielny upiór", Blank: "Pusty",
    "A cloud of glowing moths swirls off the light river and stings at your eyes.": "Chmura świecących ciem zrywa się znad rzeki światła i kłuje cię w oczy.",
    "Chaurus hatchlings click out of a crack in the cavern floor.": "Młode chaurusy wypełzają z pęknięcia w dnie jaskini, klekocząc.",
    "A Dwemer lockbox lies open by the road, still half full of coins nobody came back for.": "Przy drodze leży otwarta dwemerska szkatuła, wciąż w połowie pełna monet, po które nikt nie wrócił.",
    "Falmer scouts melt out of the glow, bows already drawn. They sniff the air, not the ground.": "Falmerscy zwiadowcy wyłaniają się z poświaty z napiętymi łukami. Węszą w powietrzu, nie przy ziemi.",
    "Dwarven spiders skitter down a pillar, sparks dripping from their legs.": "Krasnoludzkie pająki zbiegają po filarze, a z ich nóg kapią iskry.",
    "A chaurus reaper rises over the mushroom stalks, mandibles wide.": "Nad trzonami grzybów podnosi się chaurus żniwiarz z rozwartymi żuwaczkami.",
    "A gloomlurker steps out of the dark with a blade made of chaurus shell.": "Z ciemności wychodzi mrokołaz z ostrzem z pancerza chaurusa.",
    "A pod of horkers barks at you from a floe and decides you're in their spot.": "Stado morsów szczeka na ciebie z kry i uznaje, że zająłeś ich miejsce.",
    "In the ice under your boots, a sailor stands frozen mid-laugh. His purse floated up and froze into the surface.": "W lodzie pod twoimi butami stoi marynarz zamrożony w pół śmiechu. Jego sakiewka wypłynęła i zamarzła w powierzchni.",
    "Ice wraiths unwind from the glass waves and come at you in long, singing loops.": "Lodowe upiory odwijają się ze szklanych fal i lecą na ciebie długimi, śpiewnymi pętlami.",
    "White wolves with frost in their fur cross the ice toward you, not hurrying.": "Białe wilki ze szronem w sierści idą ku tobie po lodzie, bez pośpiechu.",
    "A frost troll climbs out of an open lead, steaming, and roars.": "Z przerębli wyłazi parujący mroźny troll i ryczy.",
    "Wolves the colour of ash circle you without a sound. Not a single howl.": "Wilki koloru popiołu krążą wokół ciebie bez dźwięku. Ani jednego wycia.",
    "A campfire still burns for nobody. Two bedrolls, one name scratched off a mug. Whatever they left is yours.": "Ognisko wciąż płonie dla nikogo. Dwa posłania, jedno imię zdrapane z kubka. Co zostawili, jest twoje.",
    "Bandits block the road, but their faces keep sliding out of focus. \"We had names,\" one says. \"Hand over yours.\"": "Bandyci zastępują ci drogę, ale ich twarze wciąż się rozmywają. „Mieliśmy imiona” – mówi jeden. „Oddawaj swoje”.",
    "Ash rises in the shape of a person and reaches for you with a hand that isn't there.": "Popiół wznosi się w kształt człowieka i sięga po ciebie ręką, której nie ma.",
    "A figure with no face stands in the road. It writes something in the ash with one finger, then rubs it out, then comes for you.": "Na drodze stoi postać bez twarzy. Pisze coś palcem w popiele, ściera to i idzie po ciebie.",
  });
  I18N.pats([
    ["It takes about {time} and nothing attacks you on the way.", "To zajmie około {time}, a po drodze nic cię nie zaatakuje."],
    ["It costs {n} gold.", "To kosztuje {n} sztuk złota."],
    [" You pay {who} {n} gold and take {way} to {place}.", " Płacisz {who} {n} sztuk złota i ruszasz: {way}, do miejsca {place}."],
    [" You take {way} to {place}.", " Ruszasz: {way}, do miejsca {place}."],
  ]);
})();
