/* i18n_survival.js: Polish for survival.js (warmth, food, drink, rest, wet clothes, camping), its perks and its patch note.
   Loaded after i18n_story.js and before i18n.js: exact lines go in I18N_EXTRA.words, sentences with values in I18N_STORY.pats. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = I18N_EXTRA.words;
  const add = (o) => { for (const [k, v] of Object.entries(o)) if (!(k in W)) W[k] = v; };
  add({
    // the meters and their words
    Survival: "Przetrwanie", Warmth: "Ciepło", Food: "Jedzenie", Drink: "Picie", Rest: "Sen", Dry: "Suchość", Hot: "Gorąco",
    "Well fed": "{g:Najedzony|Najedzona}", Fed: "{g:Syty|Syta}", Hungry: "{g:Głodny|Głodna}", Starving: "{g:Wygłodzony|Wygłodzona}",
    Refreshed: "{g:Orzeźwiony|Orzeźwiona}", Fine: "W porządku", Thirsty: "{g:Spragniony|Spragniona}", Parched: "{g:Wysuszony|Wysuszona}",
    Rested: "{g:Wypoczęty|Wypoczęta}", Awake: "{g:Przytomny|Przytomna}", Tired: "{g:Zmęczony|Zmęczona}", Exhausted: "{g:Wyczerpany|Wyczerpana}",
    Damp: "{g:Wilgotny|Wilgotna}", Wet: "{g:Mokry|Mokra}", Soaked: "{g:Przemoczony|Przemoczona}",
    Warm: "Ciepło ci", Chilly: "Chłodno", Freezing: "Marzniesz", Numb: "{g:Zdrętwiały|Zdrętwiała}",
    "Numb with cold": "{g:Zdrętwiały|Zdrętwiała} z zimna",
    "Clothing warmth": "Ciepło ubrania", "Nothing warm on": "Nie masz na sobie nic ciepłego", "No effects right now.": "Teraz bez efektów.",
    "How it works": "Jak to działa", Close: "Zamknij",
    // effect lines
    "Well fed: +10 stamina.": "{g:Najedzony|Najedzona}: +10 kondycji.", "Hungry: -10 stamina.": "{g:Głodny|Głodna}: -10 kondycji.", "Starving: -25 stamina, -10 health.": "{g:Wygłodzony|Wygłodzona}: -25 kondycji, -10 zdrowia.",
    "Refreshed: +10 magicka.": "{g:Orzeźwiony|Orzeźwiona}: +10 magii.", "Thirsty: -10 magicka.": "{g:Spragniony|Spragniona}: -10 magii.", "Parched: -25 magicka, -10 stamina.": "{g:Wysuszony|Wysuszona}: -25 magii, -10 kondycji.",
    "Tired: -10 health.": "{g:Zmęczony|Zmęczona}: -10 zdrowia.", "Exhausted: -20 health, -10 magicka.": "{g:Wyczerpany|Wyczerpana}: -20 zdrowia, -10 magii.", "Numb with cold: -10 health.": "{g:Zdrętwiały|Zdrętwiała} z zimna: -10 zdrowia.",
    // where you are
    "Indoors: no wind, no weather.": "W środku: ani wiatru, ani pogody.", "Bitter cold up here, even by day.": "Tu na górze jest przenikliwie zimno, nawet za dnia.",
    "Deep underground the air is still and mild.": "Głęboko pod ziemią powietrze jest nieruchome i łagodne.", "The heat dries you out: drink more often.": "Upał cię wysusza: pij częściej.",
    "In town your needs drop slowly.": "W mieście potrzeby rosną powoli.", "On the road.": "W drodze.", "Out in the wilds.": "Na odludziu.",
    "The fire warms you.": "Ogień cię grzeje.", "It's hot: you get thirsty faster.": "Jest gorąco: szybciej chce ci się pić.", "Drying out.": "Schniesz.",
    "Wet clothes let the cold in faster. Dry off by a fire or in town.": "Przez mokre ubranie zimno wchodzi szybciej. Wysusz się przy ogniu albo w mieście.",
    // buttons
    "Eat something": "Zjedz coś", "Light a fire": "Rozpal ognisko", "Drink at the well": "Napij się ze studni", "Drink from the water": "Napij się wody", "Fill waterskins": "Napełnij bukłaki",
    "Pack up the tent": "Zwiń namiot", "Pitch the tent": "Rozbij namiot", "Sleep here": "Prześpij się tutaj", "Pack up": "Zwiń", Pitch: "Rozbij", Sleep: "Śpij", Fill: "Napełnij",
    Tent: "Namiot", Water: "Woda",
    // camp card
    "Your tent is up: out of the wind, rain and snow.": "Twój namiot stoi: chroni przed wiatrem, deszczem i śniegiem.", "Pitch it to sleep properly out here.": "Rozbij go, żeby porządnie się tu wyspać.",
    "General stores sell Hide Tents.": "Sklepy ogólne sprzedają namioty ze skór.", "A full night's sleep.": "Pełna noc snu.", "You'll get some rest.": "Trochę odpoczniesz.",
    "Drink, and fill your empty waterskins.": "Napij się i napełnij puste bukłaki.",
    // messages
    "You're getting hungry. Eat something (tap the meters).": "Robisz się {g:głodny|głodna}. Zjedz coś (dotknij pasków).",
    "You're thirsty. Drink some water (tap the meters).": "Chce ci się pić. Napij się wody (dotknij pasków).",
    "You're tired. Sleep at an inn, at home or at a camp.": "Jesteś {g:zmęczony|zmęczona}. Prześpij się w karczmie, w domu albo w obozie.",
    "You have nothing to eat. General stores sell bread and dried meat.": "Nie masz nic do jedzenia. Sklepy ogólne sprzedają chleb i suszone mięso.",
    "You have nothing to drink. Fill a waterskin at a river, a lake or in town.": "Nie masz nic do picia. Napełnij bukłak w rzece, jeziorze albo w mieście.",
    "There's no water close enough.": "W pobliżu nie ma wody.", "You drink your fill at the well.": "Pijesz do syta ze studni.", "You kneel and drink your fill of cold water.": "Klękasz i pijesz do syta zimną wodę.",
    "There's no water close enough to fill a waterskin.": "W pobliżu nie ma wody, żeby napełnić bukłak.",
    "You have no empty waterskins. General stores sell them full.": "Nie masz pustych bukłaków. Sklepy ogólne sprzedają pełne.",
    "You fill your waterskin and drink your fill.": "Napełniasz bukłak i pijesz do syta.",
    "Stop walking first.": "Najpierw się zatrzymaj.", "Pitch your tent out in the wilds.": "Namiot rozbija się na odludziu.", "You need a Hide Tent. General stores sell them.": "Potrzebujesz namiotu ze skór. Sprzedają je sklepy ogólne.",
    "Your tent is already up.": "Twój namiot już stoi.", "You pitch your tent. Out of the wind at last.": "Rozbijasz namiot. Nareszcie z dala od wiatru.",
    "Your tent isn't up.": "Twój namiot nie stoi.", "You pack up your tent.": "Zwijasz namiot.",
    "Not in a dungeon. Find a quiet spot outside.": "Nie w lochu. Znajdź spokojne miejsce na zewnątrz.", "Rent a room at the inn.": "Wynajmij pokój w karczmie.", "Find an inn to sleep in town.": "W mieście śpi się w karczmie.",
    "Light a fire or pitch a tent first: it's too raw out here.": "Najpierw rozpal ogień albo rozbij namiot: tu jest zbyt surowo.", "Light a fire or pitch a tent first.": "Najpierw rozpal ogień albo rozbij namiot.",
    "You're not tired enough to sleep here.": "Nie jesteś na tyle {g:zmęczony|zmęczona}, żeby tu spać.",
    "You sleep soundly in your tent by the fire.": "Śpisz smacznie w namiocie przy ognisku.", "You sleep in your tent. A fire would make it cosier.": "Śpisz w namiocie. Z ogniskiem byłoby przytulniej.",
    "You sleep on your bedroll by the fire.": "Śpisz na posłaniu przy ognisku.", "You doze by the fire. A bedroll or a tent would help.": "Drzemiesz przy ognisku. Posłanie albo namiot by pomogły.",
    "Your follower keeps watch.": "Twój towarzysz trzyma wartę.", "Hot meals are served at inns.": "Ciepłe posiłki podają w karczmach.",
    "You sit by the hearth with a bowl of stew and a mug of mead.": "Siadasz przy palenisku z miską gulaszu i kuflem miodu.", "Full and warm.": "{g:Syty i rozgrzany|Syta i rozgrzana}.",
    "You drink deep from your waterskin.": "Pijesz łapczywie z bukłaka.", "Fill it again at a river, a lake or in town.": "Napełnij go znów w rzece, jeziorze albo w mieście.",
    "It warms you up.": "Rozgrzewa cię.", "That hits the spot.": "Właśnie tego było trzeba.", "You share it around the fire with your party.": "Dzielisz się nim przy ognisku z drużyną.",
    "Your follower gathers an armful of wood.": "Twój towarzysz przynosi naręcze drewna.",
    // items
    Waterskin: "Bukłak", "Empty Waterskin": "Pusty bukłak", Bread: "Chleb", "Dried Meat": "Suszone mięso", "Honningbrew Mead": "Miód pitny Honningbrew", Bedroll: "Posłanie", "Hide Tent": "Namiot ze skór",
    "Fresh water. Drink it when you're thirsty, then fill it again at a river, a lake or in town.": "Świeża woda. Pij, gdy chce ci się pić, a potem napełnij go znów w rzece, jeziorze albo w mieście.",
    "Fill it at a river, a lake or in any town.": "Napełnij go w rzece, jeziorze albo w dowolnym mieście.", "Travel food. Fills you up a bit.": "Jedzenie na drogę. Trochę syci.",
    "Salted strips of meat that keep for weeks on the road.": "Solone paski mięsa, które w drodze wytrzymają tygodnie.", "A warming drink. Takes the edge off the cold.": "Rozgrzewający napój. Łagodzi zimno.",
    "Sleep a little better on the road. Better still next to a fire.": "W drodze śpi się na nim trochę lepiej. Przy ognisku jeszcze lepiej.",
    "Pitch it when you stop on the road: it keeps off the wind, rain and snow, and you sleep properly in it.": "Rozbij go, gdy zatrzymasz się w drodze: chroni przed wiatrem, deszczem i śniegiem, i porządnie się w nim wyśpisz.",
    "Keeps the cold out: carry it and it's as warm as a whole set of furs.": "Chroni przed zimnem: noś go w plecaku, a grzeje jak cały komplet futer.",
    // races
    "Nords shrug off the cold: it creeps in 40% slower.": "Nordowie nie przejmują się zimnem: dopada ich o 40% wolniej.",
    "Dark Elves are made for ash and heat: heat makes them only a little thirsty.": "Mroczne elfy są stworzone do popiołu i upału: od gorąca chce im się pić tylko trochę.",
    "Redguards handle heat well and tire 10% slower.": "Redgardowie dobrze znoszą upał i męczą się o 10% wolniej.",
    "Khajiit handle heat well and get hungry 10% slower.": "Khajiici dobrze znoszą upał i głodnieją o 10% wolniej.",
    "Argonians don't mind being wet: wet clothes barely chill them, and they get thirsty 15% slower.": "Argonianom nie przeszkadza wilgoć: mokre ubranie prawie ich nie wychładza, a pragnienie dopada ich o 15% wolniej.",
    "Orcs are hardy: the cold creeps in 15% slower and they tire 15% slower.": "Orkowie są twardzi: zimno dopada ich o 15% wolniej i męczą się o 15% wolniej.",
    "Wood Elves live off the land: they get hungry 15% slower.": "Leśne elfy żyją z tego, co da ziemia: głodnieją o 15% wolniej.",
    "Imperials travel light and well: hunger and thirst creep up 5% slower.": "Cesarscy podróżują lekko i sprawnie: głód i pragnienie narastają o 5% wolniej.",
    "Bretons keep their wits: they tire 10% slower.": "Bretonowie zachowują jasny umysł: męczą się o 10% wolniej.",
    "High Elves have no help here, but no trouble either.": "Wysokie elfy nie mają tu ułatwień, ale i kłopotów.",
    // help
    "Warmth: cold places, nights up north, snow, blizzards and high mountains chill you. Fur and hide keep you warm; metal plate barely does. A fur cloak in your pack counts a lot. Fires, inns and towns warm you up.":
      "Ciepło: zimne krainy, noce na północy, śnieg, zamiecie i wysokie góry cię wychładzają. Futro i skóry grzeją; metalowa zbroja płytowa prawie wcale. Futrzany płaszcz w plecaku daje bardzo dużo. Ogniska, karczmy i miasta cię rozgrzewają.",
    "Food and drink drop slowly while you play: faster on the road and in dungeons, slowly in town, not at all while the game is closed. Bread, dried meat and waterskins are cheap at general stores; cooked meals fill you most.":
      "Jedzenie i picie ubywa powoli, gdy grasz: szybciej w drodze i w lochach, powoli w mieście, a wcale, gdy gra jest zamknięta. Chleb, suszone mięso i bukłaki są tanie w sklepach ogólnych; najbardziej sycą gotowane posiłki.",
    "Rest: sleep at an inn, in your own house or at a camp. On the road, light a fire and pitch a tent for a full night's sleep.":
      "Sen: śpij w karczmie, we własnym domu albo w obozie. W drodze rozpal ognisko i rozbij namiot, żeby przespać pełną noc.",
    "Wet: rain, storms and wading rivers soak you, and wet clothes let the cold in. Dry off by a fire or in town.":
      "Wilgoć: deszcz, burze i brodzenie przez rzeki cię moczą, a przez mokre ubranie wchodzi zimno. Wysusz się przy ogniu albo w mieście.",
    "Nothing here can kill you. Being hungry, thirsty, tired or numb with cold only gives small minuses until you fix it, and being well fed gives a small plus.":
      "Nic z tego cię nie zabije. Głód, pragnienie, zmęczenie czy zdrętwienie z zimna dają tylko małe minusy, dopóki tego nie naprawisz, a najedzenie daje mały plus.",
    "In a party you share camps: sit at a mate's fire to warm up, cook and sleep, and a meal cooked at the fire is shared with everyone there.":
      "W drużynie obozy są wspólne: usiądź przy ognisku towarzysza, żeby się ogrzać, gotować i spać, a posiłkiem ugotowanym przy ogniu dzielicie się wszyscy, którzy przy nim są.",
    "How do warmth, food, drink and rest work?": "Jak działają ciepło, jedzenie, picie i sen?",
    "How do I camp on the road?": "Jak rozbić obóz w drodze?",
    "Stop somewhere in the wilds and open the Camp card: light a fire with Firewood (blacksmiths sell it), pitch a Hide Tent (general stores), cook, sleep and dry off. Near water you can drink and fill your waterskins. A follower gathers wood for you once a day.":
      "Zatrzymaj się gdzieś na odludziu i otwórz kartę Obóz: rozpal ognisko z drewna opałowego (sprzedają je kowale), rozbij namiot ze skór (sklepy ogólne), gotuj, śpij i wysusz się. Przy wodzie możesz się napić i napełnić bukłaki. Towarzysz raz dziennie przyniesie ci drewno.",
    "Tap the warmth, food, drink and rest meters to see what helps.": "Dotknij pasków ciepła, jedzenia, picia i snu, żeby zobaczyć, co pomoże.",
    "A fur cloak in your pack keeps out the worst of the cold.": "Futrzany płaszcz w plecaku chroni przed najgorszym zimnem.",
    "Pack bread and a waterskin before a long trip. They're cheap at general stores.": "Przed długą podróżą zapakuj chleb i bukłak. W sklepach ogólnych są tanie.",
    "Wet clothes let the cold in. Dry off by a fire.": "Przez mokre ubranie wchodzi zimno. Wysusz się przy ogniu.",
    "Warmth, food, drink and rest": "Ciepło, jedzenie, picie i sen",
    "The small meters at the top show how warm, fed, watered and rested you are. Tap them to eat, drink or see what helps. Nothing here can kill you: low meters only give small minuses.":
      "Małe paski na górze pokazują, jak ci ciepło, czy jesteś najedzony, napojony i wypoczęty. Dotknij ich, żeby zjeść, napić się albo zobaczyć, co pomoże. Nic z tego cię nie zabije: niskie paski dają tylko małe minusy.",
    // perks
    "Trail-Hardened": "Zahartowany szlakiem", Campcraft: "Obozowanie", "Bundled Up": "Opatulony", "Hearty Cook": "Sycąca kuchnia", "Thick Blood": "Gęsta krew",
    "Hunger, thirst and tiredness creep up 15/30% slower. [OURS]": "Głód, pragnienie i zmęczenie narastają o 15/30% wolniej. [NASZE]",
    "Your campfires burn 50/100% longer and warm you up 50/100% faster. [OURS]": "Twoje ogniska płoną o 50/100% dłużej i rozgrzewają cię o 50/100% szybciej. [NASZE]",
    "Your clothes and armour keep you 25% warmer, and wet clothes dry twice as fast. [OURS]": "Ubranie i zbroja grzeją cię o 25% mocniej, a mokre rzeczy schną dwa razy szybciej. [NASZE]",
    "Cooked meals fill you up twice as much, and a meal a party mate shares with you at the fire does too. [OURS]": "Gotowane posiłki sycą dwa razy mocniej, tak samo jak posiłek, którym towarzysz z drużyny dzieli się z tobą przy ognisku. [NASZE]",
    "The cold creeps in 25% slower. [OURS]": "Zimno dopada cię o 25% wolniej. [NASZE]",
    // patch note
    "Survival: warmth, food, drink, rest and camping": "Przetrwanie: ciepło, jedzenie, picie, sen i obozowanie",
    "Four small meters at the top show how warm, fed, watered and rested you are. Tap them to eat, drink or see what helps. It's always on, and it's gentle: nothing here can kill you, low meters only give small minuses, and nothing drops while the game is closed.":
      "Cztery małe paski na górze pokazują, jak ci ciepło, czy jesteś najedzony, napojony i wypoczęty. Dotknij ich, żeby zjeść, napić się albo zobaczyć, co pomoże. Działa zawsze i jest łagodne: nic z tego cię nie zabije, niskie paski dają tylko małe minusy, a gdy gra jest zamknięta, nic nie ubywa.",
    "Every piece of armour and clothing keeps you warm: fur and hide the most, metal plate barely. The far north is bitter cold, the ash is hot and makes you thirsty, and rain or wading a river gets you wet, which lets the cold in.":
      "Każda zbroja i każde ubranie grzeje: futro i skóry najbardziej, metalowe płyty prawie wcale. Daleka północ jest przenikliwie zimna, popiół jest gorący i wzmaga pragnienie, a deszcz albo brodzenie przez rzekę cię moczy, przez co łatwiej zmarzniesz.",
    "Camp on the road: light a fire, pitch a Hide Tent, cook, dry off and sleep. Drink and fill waterskins at rivers and lakes. Inns serve a hot meal for a few coins.":
      "Obozuj w drodze: rozpal ognisko, rozbij namiot ze skór, gotuj, wysusz się i śpij. Pij i napełniaj bukłaki w rzekach i jeziorach. Karczmy podają ciepły posiłek za kilka monet.",
    "In a party you share camps and meals at the fire. Each race copes in its own way (Nords with the cold, Dark Elves with the heat), and five new perks help on the road.":
      "W drużynie obozy i posiłki przy ognisku są wspólne. Każda rasa radzi sobie po swojemu (Nordowie z zimnem, Mroczne elfy z upałem), a pięć nowych atutów pomaga w drodze.",
  });
  const P = [
    ["Food +{a} · Drink +{b}", "Jedzenie +{a} · Picie +{b}"], ["Food +{a}", "Jedzenie +{a}"], ["Drink +{b}", "Picie +{b}"],
    ["You eat the {item}.", "Zjadasz: {item}."], ["You drink the {item}.", "Wypijasz: {item}."],
    ["A hot meal costs {n} gold.", "Ciepły posiłek kosztuje {n} {n:pl:sztukę złota|sztuki złota|sztuk złota}."],
    ["Hot meal ({n} gold)", "Ciepły posiłek ({n} zł.)"],
    ["You fill {n} waterskins and drink your fill.", "Napełniasz {n} {n:pl:bukłak|bukłaki|bukłaków} i pijesz do syta."],
    ["{name} shares a hot meal with you at the fire.", "{name} dzieli się z tobą ciepłym posiłkiem przy ognisku."],
    ["You sit at {name}'s fire: it warms you, dries you and you can cook and sleep here.", "Siedzisz przy ognisku: {name}. Grzeje cię i suszy, możesz tu gotować i spać."],
  ];
  if (typeof I18N_STORY !== "undefined") I18N_STORY.pats.push(...P);
})();
