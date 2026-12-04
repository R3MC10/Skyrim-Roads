/* i18n_mgcraft.js: Polish for the crafting mini-games (mg_craft.js, mg_craftview.js, craftgames.js), their perks and
   the patch note. [mgcraft] Loaded before i18n.js; exact lines go in I18N_EXTRA.words, lines with numbers in .pat. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    // titles and stamps
    "At the forge": "Przy kuźni", "At the tanning rack": "Przy ramie garbarskiej", "At the jeweller's bench": "Przy stole jubilera", "At the grindstone": "Przy osełce",
    "At the Rune table": "Przy Stole run", "At the arcane enchanter": "Przy stole zaklinacza",
    "Botched!": "Spartaczone!", "Rough work": "Toporna robota", "Good work": "Dobra robota", "Great work": "Świetna robota", "Masterful!": "Mistrzowsko!", "Perfect!": "Perfekcyjnie!",
    // tips (plays 2-3)
    "Pump to the swatch's colour, strike ON the gold outline, quench straight down": "Rozgrzej do barwy próbki, kuj NA złotym obrysie, hartuj prosto w dół",
    "Wheel or W/S pumps the bellows; aim with the mouse, wheel or 1 2 3 sets the blow, click strikes": "Kółko albo W/S porusza miechem; celuj myszą, kółko albo 1 2 3 ustawia cios, klik uderza",
    "Drag the skimmer through the grey slag and out over the rim. Two crusts a dip": "Przeciągnij szumówkę przez szary żużel i wyjedź za krawędź. Dwie grudki na raz",
    "Drag with the mouse, or move with the direction keys and Space to dip and lift": "Przeciągaj myszą albo ruszaj klawiszami kierunku, Spacja zanurza i unosi",
    "Cut along the chalk line in one steady stroke, from the bright end": "Tnij wzdłuż linii kredy jednym pewnym ruchem, od jasnego końca",
    "Hold the left button and cut along the chalk line. Shift steadies the knife": "Przytrzymaj lewy przycisk i tnij wzdłuż linii kredy. Shift uspokaja nóż",
    "Cut each facet straight from mark to mark, in the numbered order": "Tnij każdą fasetę prosto od znaku do znaku, w kolejności numerów",
    "Click the marks in order: each click cuts a facet from the last mark": "Klikaj znaki po kolei: każdy klik tnie fasetę od poprzedniego znaku",
    "Grind round until the lumps are gone, fill to the line, then add what calms the flask": "Ucieraj w kółko, aż znikną grudki, nalej do kreski, potem dodaj to, co uspokaja kolbę",
    "Grind with mouse circles; the wheel squeezes the dropper; hold an ingredient over the flask to read it": "Ucieraj kółkami myszy; kółko ściska pipetę; przytrzymaj składnik nad kolbą, by ją odczytać",
    "Trace each slot's glyph, link the slots in order in one stroke, then share out the soul's light": "Obrysuj glif każdego gniazda, połącz gniazda po kolei jednym ruchem, potem rozdziel światło duszy",
    "Draw with the mouse; click a slot to give it light, right click to take it back": "Rysuj myszą; klik w gniazdo daje mu światło, prawy klik je zabiera",
    "Carve each stroke in its numbered order and direction": "Wykuj każdą kreskę w kolejności numerów i we właściwym kierunku",
    "Carve with the mouse, or type each stroke: a direction key, Space between strokes": "Kuj myszą albo wpisz każdą kreskę: klawisz kierunku, Spacja między kreskami",
    "Three passes along the bevel line, from the heel to the tip": "Trzy przejścia wzdłuż linii szlifu, od nasady do sztychu",
    "Drag along the bevel from the heel to the tip, three times": "Przeciągnij wzdłuż szlifu od nasady do sztychu, trzy razy",
    // first-time lessons
    "Wheel to pump, then click ON the gold outline": "Kółkiem dmuchaj, potem klikaj NA złotym obrysie", "Pull the bellows down, then strike ON the gold outline": "Pociągnij miech w dół, potem uderzaj NA złotym obrysie",
    "Through the slag and out over the rim": "Przez żużel i za krawędź", "From the bright end, along the chalk": "Od jasnego końca, wzdłuż kredy",
    "Click mark 1, then mark 2": "Kliknij znak 1, potem znak 2", "Swipe straight from mark 1 to mark 2": "Przeciągnij prosto od znaku 1 do znaku 2",
    "Grind round and round in the bowl": "Ucieraj w kółko w misie", "Trace the glyph from the bright dot": "Obrysuj glif od jasnej kropki",
    "Stroke 1 first, in the arrow's direction": "Najpierw kreska 1, w kierunku strzałki", "Heel to tip, along the bevel": "Od nasady do sztychu, wzdłuż szlifu",
    // forge
    "Work it at": "Kuj w barwie", "cherry red": "wiśniowa czerwień", "deep orange": "głęboki pomarańcz", "orange": "pomarańcz", "bright orange": "jasny pomarańcz", "yellow orange": "żółtopomarańczowy", "yellow": "żółty",
    "Pull": "Ciągnij", "Wheel": "Kółko", "Folds": "Złożenia", "Burnt! It will be brittle": "Przepalony! Będzie kruchy",
    "Let it cool a little": "Niech trochę ostygnie", "Take it out": "Wyjmij", "Reheat": "Rozgrzej ponownie", "Done folding": "Koniec składania", "No folds": "Bez składania", "To the water": "Do wody", "Plunge": "Zanurz",
    "Wheel (or W) pumps the bellows: match the swatch's colour, then Take it out": "Kółko (albo W) porusza miechem: dopasuj barwę do próbki, potem Wyjmij",
    "Pull the bellows handle down: the longer, the more air. Match the swatch, then Take it out": "Pociągnij uchwyt miecha w dół: im dłużej, tym więcej powietrza. Dopasuj barwę do próbki, potem Wyjmij",
    "Fold it over along the arc, end to end. Fold as many times as the metal wants": "Złóż sztabę wzdłuż łuku, od końca do końca. Składaj tyle razy, ile chce ten metal",
    "It's dulling: cold metal barely moves. Reheat it": "Ciemnieje: zimny metal ledwo się kuje. Rozgrzej go ponownie",
    "Aim ON the gold outline where the metal isn't yet. Wheel or 1 2 3: blow weight. Click to strike": "Celuj NA złoty obrys tam, gdzie metalu jeszcze nie ma. Kółko albo 1 2 3: siła ciosu. Klik uderza",
    "Touch the gold outline where the metal isn't yet, pull back to raise the hammer, let go": "Dotknij złotego obrysu tam, gdzie metalu jeszcze nie ma, odciągnij, by unieść młot, puść",
    "Mouse (or Q / E) tilts it: in straight, point down. Hold still, then click (or Space)": "Mysz (albo Q / E) go przechyla: prosto, sztychem w dół. Trzymaj nieruchomo, potem klik (albo Spacja)",
    "Drag sideways to tilt it straight, point down. Hold still, then Plunge": "Przeciągnij w bok, by ustawić go prosto, sztychem w dół. Trzymaj nieruchomo, potem Zanurz",
    "Just right": "W sam raz", "Nearly": "Prawie", "Too hot": "Za gorący", "Too cool": "Za zimny", "A clean fold": "Czyste złożenie", "Good fold": "Dobre złożenie", "A rough fold": "Krzywe złożenie",
    "Clean blow": "Czysty cios", "Off the line": "Obok linii", "It's dulling": "Ciemnieje", "Straight in": "Prosto w wodę", "A little crooked": "Trochę krzywo", "It warps": "Wypacza się",
    // smelt
    "Slag": "Żużel", "dips": "zanurzenia", "Pour the ingot": "Odlej sztabkę", "Two at once!": "Dwie naraz!", "Skimmed": "Zebrane", "Only metal on it": "Sam metal na szumówce",
    "Drag through the slag and out over the rim (or the direction keys, Space to dip)": "Przeciągnij przez żużel i za krawędź (albo klawisze kierunku, Spacja zanurza)",
    "Drag the skimmer through the slag and out over the rim": "Przeciągnij szumówkę przez żużel i za krawędź",
    // cut, facet, whet, carve
    "Hold the left button and cut along the chalk line (Shift steadies the knife)": "Przytrzymaj lewy przycisk i tnij wzdłuż linii kredy (Shift uspokaja nóż)",
    "Cut along the chalk line in one stroke, from the bright end": "Tnij wzdłuż linii kredy jednym ruchem, od jasnego końca",
    "Click the marks in order: each click cuts a facet": "Klikaj znaki po kolei: każdy klik tnie fasetę", "Swipe straight from mark to mark, in order": "Przeciągaj prosto od znaku do znaku, po kolei",
    "Off the mark": "Obok znaku",
    "Drag along the bevel from the heel to the tip": "Przeciągnij wzdłuż szlifu od nasady do sztychu", "Stroke along the bevel, heel to tip": "Przesuń wzdłuż szlifu, od nasady do sztychu",
    "Carve each stroke with the mouse, or type it: a direction key, Space between strokes, Enter": "Kuj każdą kreskę myszą albo ją wpisz: klawisz kierunku, Spacja między kreskami, Enter",
    "Carve stroke 1, then 2… each in its arrow's direction": "Wykuj kreskę 1, potem 2… każdą w kierunku jej strzałki", "Rune": "Runa",
    // brew
    "Lumps left": "Zostało grudek", "Turning to paste!": "Robi się papka!", "Fine powder": "Drobny proszek", "fill line": "kreska", "Pull the bulb down": "Pociągnij gruszkę w dół",
    "Into the flask": "Do kolby", "Next: the order": "Dalej: kolejność", "Finish the brew": "Dokończ wywar", "It settles": "Uspokaja się", "It spits!": "Pryska!",
    "Grind with round mouse strokes until the last lump is gone": "Ucieraj okrągłymi ruchami myszy, aż zniknie ostatnia grudka",
    "Grind round and round until the last lump is gone. Don't make paste": "Ucieraj w kółko, aż zniknie ostatnia grudka. Nie rób papki",
    "Wheel down squeezes the dropper, one notch a drop: fill to the line": "Kółko w dół ściska pipetę, jeden ząbek na kroplę: nalej do kreski",
    "Pull the bulb down and let go: deeper lets out more. Fill to the line": "Pociągnij gruszkę w dół i puść: głębiej wypuszcza więcej. Nalej do kreski",
    "Hold an ingredient over the flask (hover) and read it: a calm swirl means now": "Przytrzymaj składnik nad kolbą (najedź) i odczytaj ją: spokojny wir znaczy teraz",
    "Touch an ingredient and hold it over the flask: a calm swirl means now. Let go over the flask to add it": "Dotknij składnika i przytrzymaj go nad kolbą: spokojny wir znaczy teraz. Puść nad kolbą, by go dodać",
    // enchant
    "Glyph": "Glif", "Bind it": "Zwiąż",
    "Link the slots in order: one stroke through 1, 2": "Połącz gniazda po kolei: jeden ruch przez 1, 2", "Link the slots in order: one stroke through 1, 2, 3": "Połącz gniazda po kolei: jeden ruch przez 1, 2, 3",
    "Click a slot to give it light, right click to take it back. The ticks show what each wants": "Kliknij gniazdo, by dać mu światło, prawy klik je zabiera. Kreski pokazują, ile każde chce",
    "Drag light from the soul gem onto a slot (tap a slot to take one back). The ticks show what each wants": "Przeciągnij światło z klejnotu duszy na gniazdo (stuknij gniazdo, by je zabrać). Kreski pokazują, ile każde chce",
    // perks
    "Steady Pestle": "Pewny tłuczek", "Glyph Binder": "Wiązacz glifów",
    "The alchemy lab's mini-game is 30% more forgiving, and the ingredient that goes in next glows faintly in your hand. [OURS]": "Minigra w pracowni alchemicznej wybacza o 30% więcej, a składnik, który ma wejść jako następny, lekko świeci ci w dłoni.",
    "The arcane enchanter's mini-game is 30% more forgiving, and a glyph never takes more of the soul's light than it wants. [OURS]": "Minigra przy stole zaklinacza wybacza o 30% więcej, a glif nigdy nie weźmie więcej światła duszy, niż chce.",
    "The forge's mini-games (forging, smelting, cutting, jewels and the whetstone) are 25% more forgiving per rank, hot metal cools 20% slower per hammer blow, and great work saves material a little more often. [OURS]":
      "Minigry przy kuźni (kucie, wytapianie, cięcie, klejnoty i osełka) wybaczają o 25% więcej na stopień, gorący metal stygnie o 20% wolniej przy każdym ciosie, a świetna robota trochę częściej oszczędza materiał.",
    "Spells you craft at the Rune table get a 5/10% bigger power budget, and carving their runes is 15/30% more forgiving. [OURS]": "Zaklęcia tworzone przy Stole run dostają o 5/10% większy budżet mocy, a wykuwanie ich run wybacza o 15/30% więcej.",
    // festival contests
    "Mind the drop and the wind.": "Uważaj na opad strzały i wiatr.", "At the butts": "Na strzelnicy", "At the rings": "Przy pierścieniach",
    // results in the log
    "The stone skips and the edge rolls": "Osełka podskakuje i ostrze się zawija",
  });
  I18N_EXTRA.pat.push(
    [/^The stone skips and the edge rolls: the (.+) is spent and (.+) is no better\.$/, (m) => `Osełka podskakuje i ostrze się zawija: ${I18N_EXTRA.words[m[1]] || m[1]} przepada, a ${I18N_EXTRA.words[m[2]] || m[2]} nie jest ani trochę lepsze.`],
    [/^ ?Clean carving: it cost (\d+) gold less\.$/, (m) => ` Czyste wykucie: kosztowało ${m[1]} złota mniej.`],
    [/^ ?The chisel slipped: (\d+) gold more in wasted silver\.$/, (m) => ` Dłuto się omsknęło: ${m[1]} złota więcej na zmarnowane srebro.`],
  );
})();
