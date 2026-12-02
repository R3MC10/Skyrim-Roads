/* nc_regionlife.js: the new campaign's four regions made lived-in (hidden: CAMPAIGN2.on()). [OURS] (CAMPAIGN2.md §9.2, §12.2, §13.4)
   nc_regionsworld.js / nc_regions.js / nc_regionart.js made the ground, places and ways in. This file gives them a life:
     - towns and posts get their own shops, inns, shopkeepers and lines (no dragons: the new campaign has none early),
       guard barks per region, place descriptions for every new place;
     - backdrops drawn in code per region (Deepvault cavern, Far-North glass sea, Vaalheim's summer bowl, the grey Ashfold)
       until the paintings land (place-deepvault … in ARTTODO), on the place screen (locscreen.js) and in place pictures;
     - weather per region (still air below, glass-calm or blizzards up north, ashfall in the Ashfold), the ambience beds
       (cave hum below, sea and cold up north, a quiet wind in the ash, leaves in the valley);
     - the docks button names the way: Stair / Lift / Ship;
     - region materials (Glowsteel, Rime-Iron, Whalebone, Valley Oak, Hearthwool, Ash-Glass) as items, smelting, shop
       stock and wild veins/wood on the map (gather2.js asks NCRLIFE.node);
     - more road events per region; viewpoints with a 'wow' scene the first time you stand there (SCENES);
     - environmental mini-stories: wordless scenes, a chained-notes trail per region, ghost echoes and funny finds.
   EN + native Polish side by side (PL registered with I18N at load). Everything is off unless the new campaign is on. */
const NCRLIFE = (() => {
  const R = typeof NCREGIONS !== "undefined" ? NCREGIONS : null;
  const ON = !!(R && R.ON && typeof WORLD !== "undefined");
  const PL = {};
  const L = (en, pl) => { if (pl) PL[en] = pl; return en; };   // a line in English, its Polish kept for I18N
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang ? I18N.lang() : "en"; } catch { return "en"; } };
  const tr = (en) => (lang() === "pl" && PL[en]) || en;
  const hash = (str) => { let x = 2166136261; for (const c of String(str)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x; };

  /* ---------------------------------------------------------------- which region a place / a point is in */
  const ASH_NAMES = new Set(R ? Object.keys(R.ASH_PLACES) : []);
  const VAAL_NAMES = new Set(R ? Object.keys(R.VAAL_PLACES) : []);
  function regionAt(p) {
    if (!ON || !p) return null;
    const l = WORLD.layerOf(p);
    if (l === "deepvault" || l === "farnorth") return l;
    if (R.inValley(p)) return "vaalheim";
    if (R.inAsh(p) || Math.hypot(p[0] - R.ASH_O[0], (p[1] - R.ASH_O[1]) / 1.3) < 0.03) return "ashfold";
    return null;
  }
  function regionOf(name) {
    if (!ON || !name) return null;
    if (ASH_NAMES.has(name)) return "ashfold";
    if (VAAL_NAMES.has(name)) return "vaalheim";
    const p = WORLD.places[name]; if (!p) return null;
    const l = WORLD.layerOf(p);
    return l === "deepvault" || l === "farnorth" ? l : null;
  }

  /* ---------------------------------------------------------------- towns: shops, inns, people */
  // [town, shop types, inn name, people { general, blacksmith, inn, wizard, alchemy, docks }]
  const TOWNS_NC = {
    "Vigil's Landing": [["general", "blacksmith"], L("The Last Lantern", "Ostatnia Latarnia"), {
      general: { name: "Edda Rope-Hand", race: "nord", sex: "f", title: L("Supplies for the deep", "Zapasy na głębiny") },
      blacksmith: { name: "Torsten Grey-Knee", race: "nord", sex: "m", title: L("Vigil smith", "Kowal Straży") },
      inn: { name: "Maela", race: "breton", sex: "f", title: L("Keeps the lantern lit", "Pilnuje latarni") },
      docks: { name: L("An old Vigil warden", "Stary strażnik Straży"), race: "nord", sex: "m", title: L("The Vigil's stair", "Schody Straży") } }],
    "The Mushroom Throne": [["general", "blacksmith", "wizard"], L("The Cap and Stalk", "Pod Kapeluszem i Trzonem"), {
      general: { name: "Shrilk the Patient", race: "dunmer", sex: "m", title: L("Trader of the Throne", "Kupiec Tronu") },
      blacksmith: { name: "Old Kesh", race: "orc", sex: "f", title: L("Shell-smith", "Kowalka pancerzy") },
      wizard: { name: "Ysolde Lantern-Eyes", race: "breton", sex: "f", title: L("Reads the light rivers", "Czyta rzeki światła") },
      inn: { name: "Gurp", race: "orc", sex: "m", title: L("Brews spore-ale", "Warzy piwo zarodnikowe") } }],
    "Markarth Lift": [["general"], null, {
      general: { name: "Brynn Cog-Counter", race: "nord", sex: "m", title: L("Lift trader", "Kupiec przy windzie") },
      docks: { name: L("The lift operator", "Windziarz"), race: "nord", sex: "m", title: L("The Dwemer lift", "Dwemerska winda") } }],
    "Alftand Lift": [["general"], null, {
      general: { name: "Siv Frost-Fingers", race: "nord", sex: "f", title: L("Lift trader", "Kupiec przy windzie") },
      docks: { name: L("The lift operator", "Windziarz"), race: "nord", sex: "f", title: L("The Dwemer lift", "Dwemerska winda") } }],
    Rimehaven: [["general", "blacksmith"], L("The Drowned Lantern", "Utopiona Latarnia"), {
      general: { name: "Hakon Wreck-Picker", race: "nord", sex: "m", title: L("Sells what the ice gives back", "Sprzedaje, co lód odda") },
      blacksmith: { name: "Ingrid Rime-Hammer", race: "nord", sex: "f", title: L("Works rime-iron", "Kuje szronowe żelazo") },
      inn: { name: "Sven the Barrel", race: "nord", sex: "m", title: L("Keeps the stove going", "Pilnuje pieca") },
      docks: { name: "Brann Ice-Eye", race: "nord", sex: "m", title: L("the Ice Hawk", "Lodowy Jastrząb") } }],
    "Rime Landing": [["general"], L("Hjorda's Hull", "Kadłub Hjordy"), {
      general: { name: "Dagny Salt-Mouth", race: "nord", sex: "f", title: L("Whaler's widow, trader", "Wdowa po wielorybniku, kupcowa") },
      inn: { name: "Old Hjorda", race: "nord", sex: "f", title: L("Sleeps in her own ship", "Śpi na własnym statku") },
      docks: { name: "Old Hjorda", race: "nord", sex: "f", title: L("the Grey Gull", "Szara Mewa") } }],
    "Seal-Folk Village": [["general"], null, {
      general: { name: "Aklaq", race: "nord", sex: "m", title: L("Trades in bone and oil", "Handluje kością i tranem") } }],
    Vaalheim: [["general", "blacksmith"], L("The Ever-Lit", "Wiecznie Płonąca"), {
      general: { name: "Runa Wool-Wife", race: "nord", sex: "f", title: L("Spins hearthwool", "Przędzie ogniskową wełnę") },
      blacksmith: { name: "Eirik Oak-Arm", race: "nord", sex: "m", title: L("Valley smith", "Kowal z doliny") },
      inn: { name: "Grandmother Asta", race: "nord", sex: "f", title: L("Has never let a fire go out", "Nigdy nie dała zgasnąć ogniu") } }],
    "Ashfold Rim Camp": [["general"], null, {
      general: { name: "Petra No-Town", race: "imperial", sex: "f", title: L("Trades for the refugees", "Handluje dla uchodźców") } }],
    "The Town With No Name": [["general", "blacksmith"], L("The Inn", "Gospoda"), {
      general: { name: "The Shopkeeper", race: "nord", sex: "m", title: L("Can't remember his name either", "Też nie pamięta, jak się nazywa") },
      blacksmith: { name: "The Smith", race: "nord", sex: "f", title: L("Hammers without stopping", "Kuje bez przerwy") },
      inn: { name: "The Innkeeper", race: "breton", sex: "m", title: L("Writes names on the beds", "Pisze imiona na łóżkach") } }],
  };
  // region stock (shop type → items) on top of the usual stock
  const STOCK = {
    deepvault: { general: ["ore_glowsteel", "potion_health", "food_glowcap"], blacksmith: ["ore_glowsteel", "mat_glowsteel"] },
    farnorth: { general: ["mat_whalebone", "food_whalemeat"], blacksmith: ["ore_rimeiron", "mat_rimeiron", "mat_whalebone"] },
    vaalheim: { general: ["mat_hearthwool", "mat_valleyoak", "food_valleybread"], blacksmith: ["mat_valleyoak"] },
    ashfold: { general: ["mat_ashglass"], blacksmith: ["mat_ashglass"] },
  };

  /* ---------------------------------------------------------------- new materials (CAMPAIGN2.md §13.4) */
  const ITEMS = {
    ore_glowsteel: [L("Glowsteel Ore", "Ruda jarzącej stali"), 30, 1, "material"], mat_glowsteel: [L("Glowsteel Ingot", "Sztaba jarzącej stali"), 90, 1, "material"],
    ore_rimeiron: [L("Rime-Iron Ore", "Ruda szronowego żelaza"), 20, 1, "material"], mat_rimeiron: [L("Rime-Iron Ingot", "Sztaba szronowego żelaza"), 70, 1, "material"],
    mat_whalebone: [L("Whalebone", "Fiszbin"), 35, 2, "material"], mat_valleyoak: [L("Valley Oak", "Dąb z doliny"), 15, 2, "material"],
    mat_hearthwool: [L("Hearthwool", "Ogniskowa wełna"), 25, 0.5, "material"], mat_ashglass: [L("Ash-Glass Shard", "Odłamek popielnego szkła"), 45, 0.5, "material"],
    food_glowcap: [L("Glowcap Stew", "Gulasz z jarzących grzybów"), 12, 0.5, "food"], food_whalemeat: [L("Smoked Whale Meat", "Wędzone mięso wieloryba"), 10, 1, "food"],
    food_valleybread: [L("Valley Hearthbread", "Ogniskowy chleb z doliny"), 8, 0.5, "food"],
  };
  const DESC = {
    ore_glowsteel: L("Ore that glows faintly in the dark, from the Deepvault's seams.", "Ruda, która słabo świeci w ciemności, z żył Głębin."),
    mat_glowsteel: L("Light, hard and faintly warm. Smiths in the deep swear it remembers the shape you give it.", "Lekka, twarda i lekko ciepła. Kowale z głębin przysięgają, że pamięta kształt, jaki jej nadasz."),
    ore_rimeiron: L("Iron ore that never quite thaws.", "Ruda żelaza, która nigdy do końca nie odmarza."),
    mat_rimeiron: L("An ingot cold to the touch even beside the forge.", "Sztaba zimna w dotyku nawet przy palenisku."),
    mat_whalebone: L("Long, pale bone from the whale graveyards up north.", "Długa, blada kość z cmentarzysk wielorybów na północy."),
    mat_valleyoak: L("Oak from Vaalheim. It smells of summer even in winter.", "Dąb z Vaalheim. Pachnie latem nawet zimą."),
    mat_hearthwool: L("Wool spun by a hearth that has never gone out. Warm for good.", "Wełna przędziona przy ognisku, które nigdy nie zgasło. Grzeje na zawsze."),
    mat_ashglass: L("Grey glass from the Ashfold. Look into it and your reflection takes a moment to arrive.", "Szare szkło z Popieliska. Gdy w nie spojrzysz, twoje odbicie pojawia się z opóźnieniem."),
  };
  const REFINE_NC = [["mat_glowsteel", 1, [["ore_glowsteel", 2]], "smelt"], ["mat_rimeiron", 1, [["ore_rimeiron", 2]], "smelt"]];
  const ORE = { deepvault: [["ore_glowsteel", 3], ["ore_iron", 2], ["ore_corundum", 1]], farnorth: [["ore_rimeiron", 4], ["ore_iron", 1]],
    vaalheim: [["ore_iron", 3], ["ore_silver", 1]], ashfold: [["mat_ashglass", 3], ["ore_iron", 1]] };
  const pickW = (list, r) => { const tot = list.reduce((a, [, w]) => a + w, 0); let x = r * tot; for (const [id, w] of list) { if (x < w) return id; x -= w; } return list[0][0]; };
  /* gather2.js asks for every wild node it builds: region veins and wood (null = no node there) */
  function node(n, r) {
    if (!ON || !n) return n;
    const reg = regionAt(n.pos); if (!reg) return n;
    if (n.kind === "vein") return { ...n, item: pickW(ORE[reg], r) };
    if (n.kind === "wood") {
      if (reg === "vaalheim") return { ...n, item: "mat_valleyoak" };
      if (reg === "ashfold") return null;       // nothing grows in the ash
      if (reg === "deepvault") return { ...n, kind: "vein", item: pickW(ORE.deepvault, r) };   // mushroom stalks hide glowsteel seams
    }
    return n;
  }

  /* ---------------------------------------------------------------- words: places, barks, shopkeepers */
  const LINES = {
    "Markarth Lift": L("A brass cage at the bottom of a shaft. The lift operator plays dice with himself.", "Mosiężna klatka na dnie szybu. Windziarz gra w kości sam ze sobą."),
    "Alftand Lift": L("The Alftand lift comes down through ice and then through stone. It still hums.", "Winda z Alftandu zjeżdża przez lód, a potem przez kamień. Wciąż buczy."),
    "Lift Operator's Post": L("A tin shack where the lift operators wait out their shifts and argue about the cage.", "Blaszana buda, w której windziarze czekają na zmianę i kłócą się o klatkę."),
    "Chaurus Pastures": L("Falmer herd chaurus here like cattle. The herders don't like being watched.", "Falmerzy wypasają tu chaurusy jak bydło. Pasterze nie lubią, gdy ktoś się gapi."),
    "Echo Hall": L("A Dwemer hall where every word comes back a little changed.", "Dwemerska sala, w której każde słowo wraca trochę zmienione."),
    "The Painted Hollow": L("A cave whose walls are covered in paintings nobody remembers making.", "Grota o ścianach pełnych malowideł. Nikt nie pamięta, żeby je malował."),
    "The Under-Moon": L("A ball of light hangs from the cavern roof like a moon. It waxes and wanes.", "Pod sklepieniem jaskini wisi kula światła jak księżyc. Rośnie i maleje."),
    "Glowsteel Seam": L("The richest glowsteel vein in the deep, and the deepest tunnel to it.", "Najbogatsza żyła jarzącej stali w głębinach i najgłębszy tunel, który do niej prowadzi."),
    "Rime Landing": L("A whalers' landing under ice cliffs. Smoke, salt and very short tempers.", "Przystań wielorybników pod lodowymi klifami. Dym, sól i bardzo krótkie nerwy."),
    "Seal-Folk Village": L("Domes of ice and hide. The seal-folk trade, laugh at your boots, and ask nothing.", "Kopuły z lodu i skór. Foczy lud handluje, śmieje się z twoich butów i o nic nie pyta."),
    "The Whale Graveyard": L("Whale skeletons stand in the ice like ribs of a buried hall.", "Szkielety wielorybów sterczą z lodu jak żebra zakopanej hali."),
    "The Ice Library": L("A library frozen solid. You can read the shelves through the ice, but not the books.", "Biblioteka zamarznięta na kość. Przez lód widać półki, ale książek nie da się przeczytać."),
    "The Icebreaker": L("A ship stopped mid-sink, bow in the air, crew still at their posts.", "Statek zatrzymany w pół tonięcia, dziób w górze, załoga wciąż na posterunkach."),
    "Captain's Vigil": L("A cairn of oars and a lantern that someone keeps lit. Nobody admits to it.", "Kopiec z wioseł i latarnia, którą ktoś wciąż zapala. Nikt się do tego nie przyznaje."),
    "Mirror Floes": L("Ice so smooth it shows the sky upside down. Some reflections don't match.", "Lód tak gładki, że odbija niebo do góry nogami. Niektóre odbicia się nie zgadzają."),
    "Candle Isle": L("A tiny island where sailors leave candles for the ones who never came home.", "Malutka wyspa, na której żeglarze zostawiają świece dla tych, co nie wrócili."),
    "Sigrún's Hearth": L("The oldest hearth in Vaalheim. It's said it was lit before the valley had a name.", "Najstarsze ognisko w Vaalheim. Mówią, że zapalono je, zanim dolina dostała nazwę."),
    "The Golden Fold": L("A farm where the wheat is ripe in every season. The farmer finds this normal.", "Gospodarstwo, gdzie pszenica dojrzewa w każdej porze roku. Gospodarz uważa to za normalne."),
    "Hearth Grove": L("Old oaks in a ring around a fire pit. Children here learn their family names by heart.", "Stare dęby w kręgu wokół paleniska. Dzieci uczą się tu na pamięć nazwisk swoich rodów."),
    "The Last Signpost": L("A signpost whose arms point at nothing. The words on it are fading as you read.", "Drogowskaz, którego ramiona wskazują donikąd. Napisy bledną, gdy je czytasz."),
    "Chalk Fields": L("Fields of white dust where nothing grows and footprints don't stay.", "Pola białego pyłu, gdzie nic nie rośnie, a ślady stóp nie zostają."),
  };
  const BARKS = {
    deepvault: [L("Mind the light rivers. Don't drink from them, whatever they show you.", "Uważaj na rzeki światła. Nie pij z nich, cokolwiek ci pokażą."),
      L("Down here, night is just a rumour.", "Tu na dole noc to tylko plotka."), L("The Falmer trade fair, if you don't stare.", "Falmerzy handlują uczciwie, jeśli się nie gapisz."),
      L("You came down the stair? Then you're either brave or lost.", "Zszedłeś schodami? To albo jesteś {g:odważny|odważna}, albo się zgubiłeś."),
      L("If the Under-Moon goes dark, run.", "Jeśli Podksiężyc zgaśnie, uciekaj."), L("Keep to the lantern posts.", "Trzymaj się latarń.")],
    farnorth: [L("Don't step on the smooth ice. It's never as thick as it looks.", "Nie stawaj na gładkim lodzie. Nigdy nie jest tak gruby, jak wygląda."),
      L("Everyone up here came north for a reason. Don't ask mine.", "Każdy przyjechał tu na północ z jakiegoś powodu. Nie pytaj o mój."),
      L("The sea stopped moving three winters ago. Nobody's sure why.", "Morze przestało się ruszać trzy zimy temu. Nikt nie wie czemu."),
      L("Brann says the Glass Wave moved last night. Brann drinks.", "Brann mówi, że Szklana Fala ruszyła się w nocy. Brann pije."),
      L("Keep your fire high and your boots dry.", "Trzymaj ogień wysoko, a buty suche.")],
    vaalheim: [L("Welcome, traveller. Mind the hearths: every one of them has a name.", "Witaj, wędrowcze. Uważaj na paleniska: każde ma swoje imię."),
      L("Summer all year. You stop noticing after a while.", "Lato przez cały rok. Po jakimś czasie przestajesz to zauważać."),
      L("We don't get many visitors. We don't get any, actually.", "Nie mamy wielu gości. Właściwie nie mamy żadnych."),
      L("Say your name at the grove. It's polite.", "Powiedz swoje imię w gaju. Tak wypada."), L("Grandmother Asta will feed you whether you want it or not.", "Babcia Asta cię nakarmi, czy chcesz, czy nie.")],
    ashfold: [L("Say your name out loud now and then. It helps.", "Mów czasem na głos swoje imię. To pomaga."),
      L("We had a town. I'm sure we had a town.", "Mieliśmy miasto. Jestem pewien, że mieliśmy miasto."),
      L("Don't follow the white line. Nobody comes back from the white line.", "Nie idź za białą linią. Nikt nie wraca od białej linii."),
      L("If someone knocks on the door without a house, don't answer.", "Jeśli ktoś zapuka do drzwi bez domu, nie otwieraj."),
      L("I'd tell you my name, but I'm saving it.", "Powiedziałbym ci, jak mam na imię, ale wolę je oszczędzać.")],
  };
  const NIGHT_BARK = { deepvault: null, farnorth: L("The cold bites harder at night. Get inside.", "Nocą mróz gryzie mocniej. Wejdź do środka."),
    vaalheim: L("Late, isn't it? The hearths keep the dark off.", "Późno, co? Paleniska trzymają ciemność z daleka."),
    ashfold: L("At night the ash whispers. Don't answer it.", "Nocą popiół szepcze. Nie odpowiadaj mu.") };
  const ROLE_LINES = {
    deepvault: {
      merchant: [L("Lantern oil, rope, glowcap stew. Everything you need not to die down here.", "Olej do latarni, lina, gulasz z grzybów. Wszystko, żeby tu nie zginąć."),
        L("Glowsteel? Fresh from the seam. Well, fresh-ish.", "Jarząca stal? Prosto z żyły. No, prawie prosto.")],
      smith: [L("Glowsteel takes a cooler fire than you'd think.", "Jarząca stal lubi chłodniejszy ogień, niż myślisz."), L("Shell armour turns a Falmer blade. Mostly.", "Pancerz z chityny zatrzyma falmerskie ostrze. Zazwyczaj.")],
      innkeeper: [L("Spore-ale. Don't ask what's in it, just drink.", "Piwo zarodnikowe. Nie pytaj, co w nim jest, po prostu pij."), L("Beds are dry. That's more than the caves can say.", "Łóżka są suche. To więcej, niż mogą powiedzieć jaskinie.")],
      wizard: [L("The light rivers carry memories. I just read them.", "Rzeki światła niosą wspomnienia. Ja je tylko czytam.")],
      sailor: [L("Mind your step. It's a long way down, and the stair doesn't forgive.", "Uważaj, gdzie stąpasz. To daleko w dół, a schody nie wybaczają."), L("The cage holds. It's held for four thousand years.", "Klatka trzyma. Trzyma od czterech tysięcy lat.")] },
    farnorth: {
      merchant: [L("Whatever the ice gives back, I sell.", "Co lód odda, to sprzedaję."), L("Whalebone, oil, smoked meat. Gold first.", "Fiszbin, tran, wędzone mięso. Najpierw złoto.")],
      smith: [L("Rime-iron never warms up. Neither does the customer.", "Szronowe żelazo nigdy się nie nagrzewa. Klienci też nie."), L("Whalebone bends before it breaks. Like me.", "Fiszbin się ugnie, zanim pęknie. Jak ja.")],
      innkeeper: [L("Sit by the stove. Not that close, your eyebrows.", "Siadaj przy piecu. Nie tak blisko, brwi."), L("Soup's hot, beds are cold. Pick one.", "Zupa gorąca, łóżka zimne. Wybierz.")],
      sailor: [L("North, then? Pay first. The ice doesn't take credit.", "Na północ? Najpierw zapłać. Lód nie daje na kredyt."), L("She's plated for the ice. She'll get you there.", "Jest okuta na lód. Dowiezie cię.")] },
    vaalheim: {
      merchant: [L("Hearthwool, fresh bread, oak. We don't see coin much, but we like it.", "Ogniskowa wełna, świeży chleb, dąb. Rzadko widujemy monety, ale je lubimy.")],
      smith: [L("Valley oak for hafts, nothing better.", "Dąb z doliny na trzonki, nie ma nic lepszego."), L("My grandfather made this hammer. I just keep using it.", "Ten młot zrobił mój dziad. Ja go tylko używam.")],
      innkeeper: [L("Sit, eat. You look like winter followed you in.", "Siadaj, jedz. Wyglądasz, jakby zima przyszła tu za tobą."), L("The fire's never gone out. Not once.", "Ogień nigdy nie zgasł. Ani razu.")] },
    ashfold: {
      merchant: [L("Trade? Sure. What were we trading?", "Handel? Jasne. Czym handlowaliśmy?"), L("Ash-glass, cheap. Don't look into it too long.", "Popielne szkło, tanio. Nie patrz w nie za długo.")],
      smith: [L("I'm making a sign for the town. I keep forgetting what to write.", "Robię szyld dla miasta. Ciągle zapominam, co napisać.")],
      innkeeper: [L("Write your name on the bed. So you'll know it's yours in the morning.", "Napisz swoje imię na łóżku. Żebyś rano wiedział, że to twoje.")] },
  };

  /* ---------------------------------------------------------------- weather and ambience */
  const WX = {
    deepvault: [["clear", 5, L("Still air", "Nieruchome powietrze")], ["fog", 2, L("Glow-mist", "Świetlista mgła")]],
    farnorth: [["clear", 2, L("Glass-calm", "Szklana cisza")], ["snow", 3, null], ["blizzard", 2, null], ["fog", 2, L("Sea-smoke", "Morski dym")]],
    ashfold: [["ashstorm", 2, L("Ashfall", "Popielny opad")], ["fog", 2, L("Grey haze", "Szara mgiełka")], ["cloudy", 2, null]],
  };
  const wxHash = (s) => { let h = hash(s); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function weatherFor(reg, base, t) {
    const table = WX[reg]; if (!table || !base) return base;
    const block = Math.floor(t / 1800), r = wxHash(reg + ":" + block);
    let x = r * table.reduce((a, [, w]) => a + w, 0);
    const pick = table.find(([, w]) => (x -= w) < 0) || table[0];
    const W = (typeof WEVENTS !== "undefined" && WEVENTS.W) || {};
    const row = W[pick[0]] || ["Clear", "", 1, 0, 1];
    return { id: pick[0], name: tr(pick[2] || row[0]), icon: row[1], speed: reg === "deepvault" ? 1 : row[2], sneak: row[3], encounters: row[4], nc: reg };
  }
  let lastPos = null;

  /* ---------------------------------------------------------------- backdrops drawn in code (placeholders) */
  const BG = {};
  function paint(reg, w = 960, h = 540) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); if (!g) return null;
    const rnd = (() => { let a = hash(reg) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const grad = (stops, y0 = 0, y1 = h) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    const ridge = (y, amp, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.01 + seed) * amp + Math.sin(x * 0.033 + seed * 2) * amp * 0.4); g.lineTo(w, h); g.closePath(); g.fill(); };
    if (reg === "deepvault") {
      g.fillStyle = grad([[0, "#0c1016"], [0.55, "#1b2a33"], [1, "#101418"]]); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { const x = rnd() * w, wd = 30 + rnd() * 40; g.fillStyle = "rgba(40,46,56,.9)"; g.fillRect(x, 0, wd, h * 0.8); g.fillStyle = "rgba(90,96,110,.25)"; g.fillRect(x, 0, wd * 0.25, h * 0.8); }
      g.save(); g.shadowColor = "rgba(140,230,255,.9)"; g.shadowBlur = 18; g.strokeStyle = "rgba(150,235,255,.85)"; g.lineWidth = 5;
      g.beginPath(); g.moveTo(w * 0.1, h * 0.92); g.bezierCurveTo(w * 0.35, h * 0.7, w * 0.55, h * 0.95, w * 0.95, h * 0.72); g.stroke(); g.restore();
      for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * (0.62 + rnd() * 0.25), r = 12 + rnd() * 34;   // glowing mushrooms
        g.fillStyle = "rgba(70,50,90,.9)"; g.fillRect(x - r * 0.12, y, r * 0.24, r * 1.1);
        g.fillStyle = `rgba(${170 + rnd() * 60 | 0},${120 + rnd() * 80 | 0},230,.85)`; g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, Math.PI, 0); g.fill(); }
      for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(200,240,255,${0.2 + rnd() * 0.5})`; g.fillRect(rnd() * w, rnd() * h * 0.7, 1.6, 1.6); }
    } else if (reg === "farnorth") {
      g.fillStyle = grad([[0, "#9fb8cc"], [0.55, "#dfe9f1"], [1, "#f4f8fb"]]); g.fillRect(0, 0, w, h);
      ridge(h * 0.5, 40, "rgba(150,190,215,.85)", 1.3); ridge(h * 0.6, 28, "rgba(190,220,236,.95)", 2.1);
      g.fillStyle = "rgba(120,170,200,.55)"; g.beginPath(); g.moveTo(w * 0.55, h * 0.62); g.quadraticCurveTo(w * 0.7, h * 0.08, w * 0.86, h * 0.3); g.quadraticCurveTo(w * 0.8, h * 0.45, w * 0.95, h * 0.62); g.closePath(); g.fill();   // the glass wave
      g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.moveTo(w * 0.62, h * 0.5); g.quadraticCurveTo(w * 0.72, h * 0.15, w * 0.84, h * 0.32); g.lineTo(w * 0.8, h * 0.34); g.quadraticCurveTo(w * 0.72, h * 0.22, w * 0.66, h * 0.5); g.fill();
      g.fillStyle = grad([[0, "#e6eef4"], [1, "#c9d8e3"]], h * 0.66, h); g.fillRect(0, h * 0.66, w, h * 0.34);
      g.strokeStyle = "rgba(40,50,60,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.2, h * 0.7); g.lineTo(w * 0.24, h * 0.42); g.stroke();   // a sunk ship's mast
      g.fillStyle = "rgba(60,50,40,.85)"; g.beginPath(); g.moveTo(w * 0.12, h * 0.72); g.lineTo(w * 0.3, h * 0.66); g.lineTo(w * 0.28, h * 0.74); g.closePath(); g.fill();
    } else if (reg === "vaalheim") {
      g.fillStyle = grad([[0, "#8fb6d8"], [0.5, "#f2dca6"], [1, "#f6e7c0"]]); g.fillRect(0, 0, w, h);
      ridge(h * 0.32, 50, "rgba(230,236,244,.95)", 0.4); ridge(h * 0.45, 30, "rgba(120,150,110,.95)", 1.7); ridge(h * 0.62, 18, "#7fa25a", 2.6);
      g.fillStyle = "#6e9448"; g.fillRect(0, h * 0.72, w, h * 0.28);
      for (let i = 0; i < 9; i++) { const x = w * 0.08 + i * w * 0.1 + rnd() * 20, b = h * (0.7 + rnd() * 0.08);   // houses with hearth smoke
        g.fillStyle = "#6b4a2e"; g.fillRect(x, b - 22, 34, 22); g.fillStyle = "#4a3220"; g.beginPath(); g.moveTo(x - 4, b - 22); g.lineTo(x + 17, b - 38); g.lineTo(x + 38, b - 22); g.fill();
        g.fillStyle = "rgba(255,190,90,.9)"; g.fillRect(x + 13, b - 14, 7, 8);
        g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 28, b - 34); g.bezierCurveTo(x + 22, b - 50, x + 36, b - 62, x + 26, b - 80); g.stroke(); }
    } else if (reg === "ashfold") {
      g.fillStyle = grad([[0, "#8c8984"], [0.5, "#bdb9b2"], [1, "#a6a29c"]]); g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(0, h * 0.46, w, 3);   // the white horizon
      ridge(h * 0.6, 16, "rgba(150,146,140,.95)", 3.3); ridge(h * 0.72, 12, "rgba(176,172,166,1)", 4.1);
      g.fillStyle = "#4a3c30"; g.fillRect(w * 0.6, h * 0.48, 34, 62); g.fillStyle = "#2a221c"; g.fillRect(w * 0.6 + 4, h * 0.48 + 4, 26, 58);   // a door with no house
      g.fillStyle = "#c9a75e"; g.beginPath(); g.arc(w * 0.6 + 26, h * 0.48 + 34, 2.4, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { const x = w * (0.1 + i * 0.09), b = h * 0.64; g.fillStyle = `rgba(90,86,80,${0.25 + 0.12 * i})`; g.fillRect(x, b - 30, 40, 30); }   // half-erased houses
      for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(245,243,238,${0.25 + rnd() * 0.5})`; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
    } else return null;
    return c;
  }
  function bgURL(reg) {
    if (!ON || !reg) return null;
    if (BG[reg] !== undefined) return BG[reg];
    let url = null; try { const c = paint(reg); url = c ? c.toDataURL("image/jpeg", 0.82) : null; } catch (e) { url = null; }
    return (BG[reg] = url);
  }
  /* locscreen.js: picture keys/urls for a place, best first (null = not ours) */
  function backdrop(l) {
    const reg = regionOf(l); if (!reg) return null;
    const out = ["place-" + reg];   // the painting when it lands (ARTTODO: place-deepvault …)
    if (typeof ARTFALL !== "undefined") for (const k of ARTFALL.keys("place-" + reg)) if (!out.includes(k)) out.push(k);   // [artkeep] then a real biome painting that fits
    const url = bgURL(reg); if (url) out.push(url);
    return out;
  }
  /* placeart.js: a 360×160 picture for a place, drawn with our backdrop (null = not ours) */
  function sceneHTML(name, W, H) {
    const reg = regionOf(name); if (!reg || typeof ART === "undefined" || typeof document === "undefined") return null;
    const pic = typeof ASSETS !== "undefined" ? (ASSETS.img("place-" + reg) || (typeof ARTFALL !== "undefined" ? ARTFALL.img("place-" + reg) : null)) : null;   // [artkeep] a real biome painting before the drawn backdrop
    return ART.html(W, H, (g, Hh, w, h) => {
      if (pic) ASSETS.cover(g, pic, w, h, 0.5, 0.55);
      else { const c = paint(reg, w * 2, h * 2); if (c) g.drawImage(c, 0, 0, w, h); }
    }, { key: `ncplace|${reg}|${name}|${pic ? "pic" : ""}`, cls: "scene", alt: name });
  }

  /* ---------------------------------------------------------------- viewpoints (wow) and mini-stories */
  const SHOT = (paint, pan, lines, extra = {}) => ({ kind: "still", paint, pan, lines, ...extra });
  const B = (en, pl) => ({ en: L(en, pl), pl });
  const VIEWS = {
    "First Sight": { id: "ncv_firstsight", art: "view-firstsight", what: "The Deepvault seen from the ledge at First Sight: a cavern bigger than a hold, rivers of light, stone pillars, a Falmer city on a giant mushroom",
      shots: [SHOT("cave", "out", [B("The stair ends at a ledge.", "Schody kończą się na półce skalnej."), B("Below, a whole world nobody on the surface remembers.", "Niżej cały świat, którego nikt na powierzchni nie pamięta.")]),
        { kind: "card", title: B("The Deepvault", "Głębiny"), text: B("Rivers of light. Pillars holding up the roof of the world. A city on a mushroom.", "Rzeki światła. Filary podtrzymujące dach świata. Miasto na grzybie.") }] },
    "The Glass Wave": { id: "ncv_glasswave", art: "view-glasswave", what: "The Glass Wave: a sea wave frozen mid-break, tall as a mountain, a ship caught inside near the top",
      shots: [SHOT("snow", "in", [B("The wave never fell.", "Fala nigdy nie opadła."), B("It just stopped, tall as a mountain, with a ship still riding its crest.", "Po prostu stanęła, wysoka jak góra, ze statkiem wciąż na grzbiecie.")]),
        { kind: "card", title: B("The Stilled Sea", "Zastygłe Morze"), text: B("Up here, even the sea forgot how to move.", "Tutaj nawet morze zapomniało, jak się poruszać.") }] },
    "The Hidden Pass": { id: "ncv_vaalheim", art: "view-vaalheim", what: "Vaalheim seen from the Hidden Pass: a green summer valley inside the winter mountains, hearth smoke rising from every house, the Throat of the World above",
      shots: [SHOT("dawn", "out", [B("Warm air through a crack in the mountain.", "Ciepłe powietrze z pęknięcia w górze."), B("And then: green. Summer, in the middle of winter.", "A potem: zieleń. Lato pośrodku zimy.")]),
        { kind: "card", title: B("Vaalheim", "Vaalheim"), text: B("Every house keeps a fire lit. Every fire has a name.", "W każdym domu płonie ogień. Każdy ogień ma imię.") }] },
    "The White Horizon": { id: "ncv_whitehorizon", art: "view-whitehorizon", what: "The White Horizon: a flat grey ash plain, half-erased towns, a perfectly straight white line on the horizon like the edge of a page",
      shots: [SHOT("ash", "in", [B("The ash goes on and on.", "Popiół ciągnie się bez końca."), B("And at the end of it, a white line. As if the world simply stops.", "A na jego końcu biała linia. Jakby świat po prostu się kończył.")]),
        { kind: "card", title: B("The White Horizon", "Biały Horyzont"), text: B("Don't follow the line.", "Nie idź za linią.") }] },
  };
  // kinds: "scene" (wordless: what you see), "note" (a chained trail: notes 1..n in one region), "echo" (a ghost replays a moment), "funny"
  const FINDS = [
    // the Deepvault
    { id: "dv_scene_table", place: "The Painted Hollow", kind: "scene", paint: "cave", lines: [B("A table laid for four, deep in the cave. Three plates are clean. One still has food on it, warm.", "Stół nakryty dla czterech, głęboko w grocie. Trzy talerze czyste. Na jednym wciąż jedzenie, ciepłe.")] },
    { id: "dv_note1", place: "Vigil's Landing", kind: "note", chain: "dv_notes", n: 1, title: B("A Lift Operator's Log, page 1", "Dziennik windziarza, strona 1"),
      text: B("Day one. The cage came up with nobody in it. The bell rang anyway. Writing it down so I don't forget.", "Dzień pierwszy. Klatka wjechała pusta. Dzwonek i tak zadzwonił. Zapisuję, żeby nie zapomnieć.") },
    { id: "dv_note2", place: "Lift Operator's Post", kind: "note", chain: "dv_notes", n: 2, title: B("A Lift Operator's Log, page 2", "Dziennik windziarza, strona 2"),
      text: B("Day nine. It keeps happening. Empty cage, bell rings, and I feel like I've just said goodbye to someone.", "Dzień dziewiąty. Wciąż to samo. Pusta klatka, dzwonek, a ja czuję, jakbym się z kimś pożegnał.") },
    { id: "dv_note3", place: "Alftand Lift", kind: "note", chain: "dv_notes", n: 3, title: B("A Lift Operator's Log, last page", "Dziennik windziarza, ostatnia strona"),
      text: B("I found my own name scratched inside the cage. My handwriting. I don't remember riding down. Leaving my pay under the lever for whoever reads this.", "Znalazłem w klatce wydrapane własne imię. Moim pismem. Nie pamiętam, żebym zjeżdżał. Zostawiam swoją wypłatę pod dźwignią dla tego, kto to przeczyta."),
      reward: { gold: 180, item: "mat_glowsteel", qty: 2 } },
    { id: "dv_echo", place: "Echo Hall", kind: "echo", paint: "hall", lines: [B("Voices fill the hall. Two Dwemer arguing about a door.", "Salę wypełniają głosy. Dwóch Dwemerów kłóci się o jakieś drzwi."), B("\"Seal it.\" \"If we seal it, they'll forget we were ever here.\" A long silence. \"Good.\"", "„Zapieczętuj je.” „Jeśli je zapieczętujemy, zapomną, że w ogóle tu byliśmy.” Długa cisza. „Dobrze.”")] },
    { id: "dv_funny", place: "The Mushroom Throne", kind: "funny", lines: [B("A Falmer child sits on the throne, wearing a cooking pot as a crown. He nods at you, very seriously.", "Na tronie siedzi falmerskie dziecko w garnku zamiast korony. Kiwa ci głową, bardzo poważnie.")], reward: { gold: 15 } },
    // the Far-North
    { id: "fn_scene_icebreaker", place: "The Icebreaker", kind: "scene", paint: "snow", lines: [B("The crew stands at their posts under the ice, frozen mid-shout. The cook still holds a ladle.", "Załoga stoi na posterunkach pod lodem, zamrożona w pół okrzyku. Kucharz wciąż trzyma chochlę.")] },
    { id: "fn_note1", place: "Rimehaven", kind: "note", chain: "fn_notes", n: 1, title: B("Letters to Nobody, 1", "Listy do Nikogo, 1"),
      text: B("My dear one. I'm writing from the ice. I know I had a child. I know because I still set two cups.", "Moje kochanie. Piszę z lodu. Wiem, że miałam dziecko. Wiem, bo wciąż stawiam dwa kubki.") },
    { id: "fn_note2", place: "Candle Isle", kind: "note", chain: "fn_notes", n: 2, title: B("Letters to Nobody, 2", "Listy do Nikogo, 2"),
      text: B("I lit a candle for you here. The sailors asked your name. I said it was on the tip of my tongue.", "Zapaliłam tu dla ciebie świecę. Żeglarze pytali o twoje imię. Powiedziałam, że mam je na końcu języka.") },
    { id: "fn_note3", place: "Captain's Vigil", kind: "note", chain: "fn_notes", n: 3, title: B("Letters to Nobody, last", "Listy do Nikogo, ostatni"),
      text: B("I keep the lantern lit so you can find your way back, whoever you are. If you're reading this: take my mittens. They're warmer than yours.", "Zapalam latarnię, żebyś trafił z powrotem, kimkolwiek jesteś. Jeśli to czytasz: weź moje rękawice. Są cieplejsze niż twoje."),
      reward: { gold: 120, item: "mat_hearthwool", qty: 2 } },
    { id: "fn_echo", place: "Mirror Floes", kind: "echo", paint: "snow", lines: [B("In the ice, your reflection walks on without you.", "W lodzie twoje odbicie idzie dalej bez ciebie."), B("It stops, turns, and waves. Then it's just ice again.", "Zatrzymuje się, odwraca i macha. Potem to znowu tylko lód.")] },
    { id: "fn_funny", place: "Seal-Folk Village", kind: "funny", lines: [B("A seal-folk elder offers to trade your boots for a fish. Then laughs for a very long time.", "Starszy z Foczego Ludu proponuje wymianę twoich butów na rybę. Potem bardzo długo się śmieje.")], reward: { item: "food_whalemeat", qty: 1 } },
    // Vaalheim
    { id: "va_scene", place: "Hearth Grove", kind: "scene", paint: "fire", lines: [B("Around the fire, children recite their family names, back and back, further than anyone in Skyrim remembers theirs.", "Wokół ognia dzieci recytują imiona przodków, coraz dalej wstecz, dalej, niż ktokolwiek w Skyrim pamięta swoje.")] },
    { id: "va_echo", place: "Sigrún's Hearth", kind: "echo", paint: "fire", lines: [B("For a moment the hearth shows a woman feeding it with both hands, laughing.", "Przez chwilę palenisko pokazuje kobietę, która dokłada do ognia obiema rękami i się śmieje."), B("Then it's just a fire, very warm.", "Potem to już tylko ogień, bardzo ciepły.")] },
    { id: "va_funny", place: "The Golden Fold", kind: "funny", lines: [B("A sign by the field: \"Harvest: yes.\" Under it, smaller: \"Again.\"", "Tabliczka przy polu: „Żniwa: tak”. Pod spodem, mniejszymi literami: „Znowu”.")], reward: { item: "food_valleybread", qty: 2 } },
    // the Ashfold
    { id: "af_scene", place: "The Last Signpost", kind: "scene", paint: "ash", lines: [B("A bedroll, a pack, a pair of boots, laid out neatly by the signpost. Nobody inside them.", "Przy drogowskazie starannie ułożone posłanie, plecak i buty. Nikogo w nich nie ma.")] },
    { id: "af_note1", place: "Ashfold Rim Camp", kind: "note", chain: "af_notes", n: 1, title: B("A Cartographer's Corrections, 1", "Poprawki kartografa, 1"),
      text: B("Struck out: Hollowmere. Struck out: Greystead. I drew them myself last year. I can't remember the roads.", "Skreślone: Hollowmere. Skreślone: Greystead. Sam je rysowałem w zeszłym roku. Nie pamiętam dróg.") },
    { id: "af_note2", place: "Chalk Fields", kind: "note", chain: "af_notes", n: 2, title: B("A Cartographer's Corrections, 2", "Poprawki kartografa, 2"),
      text: B("I've started drawing the places before they go. If you find this map, don't let it get wet.", "Zacząłem rysować miejsca, zanim znikną. Jeśli znajdziesz tę mapę, nie pozwól jej zamoknąć.") },
    { id: "af_note3", place: "The Town With No Name", kind: "note", chain: "af_notes", n: 3, title: B("A Cartographer's Corrections, last", "Poprawki kartografa, ostatnia"),
      text: B("This town is called Brindlemoor. I wrote it on every door. Please say it out loud when you leave.", "To miasto nazywa się Brindlemoor. Napisałem to na każdych drzwiach. Proszę, wypowiedz to na głos, gdy będziesz wychodzić."),
      reward: { gold: 150, item: "mat_ashglass", qty: 2 } },
    { id: "af_echo", place: "The Door Without a House", kind: "echo", paint: "ash", lines: [B("A knock from the other side. A child's voice: \"Is it supper?\"", "Pukanie z drugiej strony. Dziecięcy głos: „Już kolacja?”"), B("Then nothing at all.", "A potem nic.")] },
    { id: "af_funny", place: "The Town With No Name", kind: "funny", lines: [B("A sign over the shop: \"_________ & Sons.\" Under it, in fresh paint: \"Probably.\"", "Szyld nad sklepem: „_________ i Synowie”. Pod spodem świeżą farbą: „Chyba”.")] },
  ];
  const CHAIN_LEN = {}; for (const f of FINDS) if (f.chain) CHAIN_LEN[f.chain] = Math.max(CHAIN_LEN[f.chain] || 0, f.n);
  const st = (S) => { S.nc2 = S.nc2 || {}; return (S.nc2.life = S.nc2.life || { seen: {}, views: {} }); };
  const scenesOK = () => typeof SCENES !== "undefined" && typeof document !== "undefined";
  const lineText = (x) => (typeof x === "string" ? tr(x) : x && (lang() === "pl" ? ((s) => { try { return I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } })(x.pl || x.en) : x.en));   // [nc-pl] heroine forms
  function defineScenes() {
    if (!ON || typeof SCENES === "undefined") return;
    for (const v of Object.values(VIEWS)) SCENES.define({ id: v.id, nc2: true, title: v.shots[1].title, shots: v.shots.map((s, i) => (i ? s : { ...s, art: v.art, what: v.what })) });
    for (const f of FINDS) {
      if (f.kind === "note") SCENES.define({ id: "ncf_" + f.id, nc2: true, title: f.title, shots: [{ kind: "card", title: f.title, text: f.text }] });
      else SCENES.define({ id: "ncf_" + f.id, nc2: true, title: B("A find", "Znalezisko"), shots: [f.paint ? SHOT(f.paint, f.kind === "echo" ? "in" : "left", f.lines) : { kind: "card", title: B(f.kind === "funny" ? "Huh." : "You notice something", f.kind === "funny" ? "Hm." : "Coś zauważasz"), text: f.lines[0] }] });
    }
  }
  /* what happens the first time you stand somewhere: { scene, toast, reward } (pure: no DOM) */
  function visit(S, place) {
    if (!ON || !S || !place) return null;
    const s = st(S);
    const v = VIEWS[place];
    if (v && !s.views[place]) { s.views[place] = 1; return { scene: v.id, view: place }; }
    const f = FINDS.find((x) => x.place === place && !s.seen[x.id]); if (!f) return null;
    s.seen[f.id] = 1;
    const out = { scene: "ncf_" + f.id, find: f.id, kind: f.kind };
    let rw = f.reward;
    if (f.chain) {
      const got = FINDS.filter((x) => x.chain === f.chain && s.seen[x.id]).length, need = CHAIN_LEN[f.chain];
      out.chain = { got, need };
      if (got < need) rw = null; else if (!f.reward) rw = (FINDS.find((x) => x.chain === f.chain && x.reward) || {}).reward;
      out.toast = got < need ? (lang() === "pl" ? `Notatka ${got} z ${need}. Ślad prowadzi dalej.` : `Note ${got} of ${need}. The trail goes on.`) : (lang() === "pl" ? "Ostatnia notatka. Ślad się kończy." : "The last note. The trail ends here.");
    }
    if (rw) {
      if (rw.gold) S.gold = (S.gold || 0) + rw.gold;
      if (rw.item && typeof G !== "undefined" && G.give && D.ITEMS[rw.item]) G.give(S, rw.item, rw.qty || 1);
      out.reward = rw;
    }
    return out;
  }
  /* ui.js calls this on every arrival (after the guard bark): plays the scene, returns { msg } for a toast */
  function arrive(S, place) {
    const r = visit(S, place); if (!r) return null;
    if (scenesOK() && SCENES.get(r.scene)) setTimeout(() => { try { SCENES.play(r.scene, { S }); } catch (e) { /* fine */ } }, 900);
    const bits = [];
    if (r.toast) bits.push(r.toast);
    if (r.reward) { const rw = r.reward; bits.push((lang() === "pl" ? "Znalezisko: " : "Found: ") + [rw.gold ? `${rw.gold} ${lang() === "pl" ? "szt. złota" : "gold"}` : "", rw.item ? `${tr(D.ITEMS[rw.item]?.name || rw.item)} ×${rw.qty || 1}` : ""].filter(Boolean).join(", ")); }
    r.msg = bits.join(" ");
    return r;
  }

  /* ---------------------------------------------------------------- road events per region */
  function addEncounters() {
    if (typeof D === "undefined" || !D.ENCOUNTERS) return;
    const ev = (zone, name, text, gold) => ({ name: L(name[0], name[1]), danger: "low", kind: "event", gold, holds: [zone], nc2: true, text: L(text[0], text[1]) });
    const foe = (zone, name, danger, level, tags, health, damage, gold, text) => ({ name: L(name[0], name[1]), danger, level, tags, health, damage, gold, holds: [zone], nc2: true, text: L(text[0], text[1]) });
    D.ENCOUNTERS.push(
      ev("Deepvault", ["Lantern post", "Latarnia przy drodze"], ["A lantern post with a little shrine of coins. A note says: \"Take one if you're lost.\"", "Latarnia z małą kapliczką z monet. Kartka mówi: „Weź jedną, jeśli się zgubiłeś”."], [5, 15]),
      ev("Deepvault", ["Lost Dwemer cart", "Zagubiony dwemerski wózek"], ["A Dwemer ore cart rolls past on its own rails, slowly, full of glowsteel. It doesn't stop for you, but a lump falls off.", "Dwemerski wózek toczy się sam po szynach, powoli, pełen jarzącej stali. Nie staje dla ciebie, ale spada z niego bryła."], [0, 10]),
      foe("Deepvault", ["Falmer herd-riders", "Falmerscy pasterze na chaurusach"], "medium", 17, ["humanoid"], 95, 15, [10, 40], ["Falmer herders ride chaurus out of the pastures and decide you look like a predator.", "Falmerscy pasterze wyjeżdżają na chaurusach z pastwisk i uznają, że wyglądasz na drapieżnika."]),
      ev("Far-North", ["Whale song", "Pieśń wieloryba"], ["Under the ice, something huge sings. The ice hums with it. A seal-folk hunter nods at you: good luck, that.", "Pod lodem śpiewa coś ogromnego. Lód buczy w odpowiedzi. Łowca z Foczego Ludu kiwa ci głową: to na szczęście."], [0, 5]),
      ev("Far-North", ["Frozen supply crate", "Zamarznięta skrzynia"], ["A crate from a sunk ship sticks out of the ice. You chip it open: salted meat and a few coins.", "Z lodu wystaje skrzynia z zatopionego statku. Odłupujesz wieko: solone mięso i trochę monet."], [10, 40]),
      foe("Far-North", ["Rieklings", "Rieklingi"], "medium", 13, ["humanoid"], 70, 12, [5, 25], ["Rieklings pour off a floe, screaming, waving spears made of whalebone.", "Rieklingi wysypują się z kry, wrzeszcząc i machając włóczniami z fiszbinu."]),
      ev("Ashfold", ["Name on a stone", "Imię na kamieniu"], ["Someone carved a name on a stone, over and over, until the stone wore through. You say it out loud. It feels right.", "Ktoś wyrył na kamieniu imię, raz za razem, aż kamień się przetarł. Mówisz je na głos. Tak trzeba."], [0, 10]),
      ev("Ashfold", ["Refugee cart", "Wóz uchodźców"], ["A cart of refugees asks the way to a town they can't name. You point them to the Rim Camp. They pay you in ash-glass.", "Wóz uchodźców pyta o drogę do miasta, którego nie umieją nazwać. Wskazujesz im obóz na skraju. Płacą ci popielnym szkłem."], [5, 20]),
    );
  }

  /* ---------------------------------------------------------------- names and tags for the docks button */
  const WAY = { stair: [L("The Stair", "Schody"), L("Down into the deep", "W dół, w głębiny"), L("Back up to the Rift", "Z powrotem do Riftu")],
    lift: [L("The Lift", "Winda"), L("Dwemer cage, down", "Dwemerska klatka, w dół"), L("Dwemer cage, up", "Dwemerska klatka, w górę")],
    ship: [L("The Ship", "Statek"), L("Sail north", "Rejs na północ"), L("Sail home", "Rejs do domu")] };
  const way = (l) => { const d = typeof NCREG !== "undefined" && NCREG.DOCKS ? NCREG.DOCKS[l] : null; return d && WAY[d.how] ? d : null; };
  function names(l) {
    const d = ON && way(l); if (!d) return {};
    return { docks: (d.how === "stair" ? " " : d.how === "lift" ? " " : " ") + tr(WAY[d.how][0]) };
  }
  function dockStatus(l) {
    const d = ON && way(l); if (!d) return null;
    const down = WORLD.layerOf(WORLD.places[d.to] || [0, 0]) !== "skyrim";
    return { text: tr(WAY[d.how][down ? 1 : 2]) };
  }

  /* ---------------------------------------------------------------- greetings and barks */
  function greet(n, s) {
    if (!ON || !n) return null;
    const reg = regionOf(n.town); if (!reg) return null;
    let hr = 12, day = 0; try { hr = G.clock().hour; day = G.clock().day; } catch (e) { /* fine */ }
    const RL = ROLE_LINES[reg] || {};
    const night = hr >= 20 || hr < 6;
    if (night && reg !== "deepvault" && ["merchant", "smith"].includes(n.role)) return tr(L("We're closed. Come back when it's light.", "Zamknięte. Wróć, jak będzie jasno."));
    const list = RL[n.role] || (n.role === "guard" ? BARKS[reg] : null) || RL.merchant || BARKS[reg];
    return tr(list[hash(n.name + "|" + day) % list.length]);
  }
  function barks(s, place, night) {
    if (!ON) return null;
    const reg = regionOf(place); if (!reg) return null;
    const pool = [...BARKS[reg]];
    if (night && NIGHT_BARK[reg]) pool.push(NIGHT_BARK[reg], NIGHT_BARK[reg]);
    return pool.map(tr);
  }
  const flavour = (l) => { if (!ON) return ""; const x = LINES[l]; return x ? tr(x) : ""; };

  /* ---------------------------------------------------------------- the Ashfold's map label: a free spot */
  function labelSpot(pts, P, s, discovered) {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const top = Math.min(...pts.map((p) => p[1])), bot = Math.max(...pts.map((p) => p[1]));
    const cands = [[cx, top - 14 * s], [cx, bot + 18 * s], [cx, cy]];
    const others = [];
    for (const n of discovered || []) { const q = WORLD.places[n]; if (q && WORLD.layerOf(q) === "skyrim") others.push(P(q)); }
    try { if (typeof GATHER2 !== "undefined") for (const nd of GATHER2.around(R.ASH_O, 90)) others.push(P(nd.pos)); } catch (e) { /* fine */ }
    const hw = 46 * s, hh = 11 * s;
    const free = (c) => !others.some((o) => Math.abs(o[0] - c[0]) < hw && Math.abs(o[1] - c[1]) < hh + 6 * s);
    return cands.find(free) || cands[0];
  }

  const api = { ON, PL, regionAt, regionOf, node, backdrop, sceneHTML, bgURL, paint, greet, barks, flavour, names, dockStatus, visit, arrive, labelSpot,
    TOWNS_NC, ITEMS, REFINE_NC, ORE, VIEWS, FINDS, BARKS, ROLE_LINES, LINES, WX, weatherFor, get lastPos() { return lastPos; } };
  if (!ON) return api;

  /* ---------------------------------------------------------------- join the game (switch on only) */
  for (const [id, [name, value, weight, slot]] of Object.entries(ITEMS)) if (!D.ITEMS[id]) D.ITEMS[id] = { name, value, weight, slot, ...(DESC[id] ? { desc: DESC[id] } : {}), ...(slot === "food" ? { raw: true } : {}), nc2: true };
  if (typeof SMITH !== "undefined" && SMITH.REFINE) for (const r of REFINE_NC) if (!SMITH.REFINE.some((x) => x[0] === r[0])) SMITH.REFINE.push(r);
  for (const [town, [types, inn, people]] of Object.entries(TOWNS_NC)) {
    if (!WORLD.places[town] && !VAAL_NAMES.has(town)) continue;
    D.SHOPS[town] = [...new Set([...(D.SHOPS[town] || []), ...types])];
    const reg = regionOf(town) || (VAAL_NAMES.has(town) ? "vaalheim" : null);
    D.TOWN_STOCK = D.TOWN_STOCK || {};
    if (reg && STOCK[reg]) { D.TOWN_STOCK[town] = D.TOWN_STOCK[town] || {}; for (const [k, items] of Object.entries(STOCK[reg])) if (types.includes(k)) D.TOWN_STOCK[town][k] = [...new Set([...(D.TOWN_STOCK[town][k] || []), ...items])]; }
    if (inn && typeof TOWNS !== "undefined" && TOWNS.INNS && !TOWNS.INNS[town]) TOWNS.INNS[town] = inn;
    if (typeof NPCART !== "undefined" && NPCART.TOWN) {
      const t = (NPCART.TOWN[town] = NPCART.TOWN[town] || {});
      for (const [k, p] of Object.entries(people)) if (!t[k]) t[k] = { ...p, role: { general: "merchant", blacksmith: "smith", inn: "innkeeper", wizard: "wizard", alchemy: "alchemist", docks: "sailor" }[k] };
    }
  }
  addEncounters();
  // weather: the regions' own skies (same answer on every phone: the 30-minute block and the region)
  if (typeof WEVENTS !== "undefined") {
    const wAt0 = WEVENTS.weatherAt, w0 = WEVENTS.weather;
    const HOLD_REG = { Deepvault: "deepvault", "Far-North": "farnorth" };
    WEVENTS.weatherAt = (hold, t = Date.now() / 1000) => { const b = wAt0(hold, t); return HOLD_REG[hold] ? weatherFor(HOLD_REG[hold], b, t) : b; };
    WEVENTS.weather = (pos, t = Date.now() / 1000) => { const reg = regionAt(pos); const b = w0(pos, t); return reg === "ashfold" || reg === "deepvault" || reg === "farnorth" ? weatherFor(reg, b, t) : b; };
  }
  // ambience: what's around you, by region
  if (typeof NCREG !== "undefined") { const sync0 = NCREG.sync; NCREG.sync = (S) => { if (S && Number.isFinite(S.x)) lastPos = [S.x, S.y]; return sync0(S); }; }
  if (typeof SOUND !== "undefined" && SOUND.ambience) {
    const amb0 = SOUND.ambience.bind(SOUND);
    SOUND.ambience = (w) => {
      if (!w || w.scene === "title" || !lastPos) return amb0(w);
      const reg = regionAt(lastPos);
      if (reg === "deepvault") return amb0({ ...w, scene: w.scene === "wild" ? "dungeon" : w.scene, weather: "clear", water: true, sea: false, coldLand: false, leafy: false, dwemer: /Lift/.test(String(w.place || "")) });
      if (reg === "farnorth") return amb0({ ...w, coldLand: true, water: true, sea: true, leafy: false, ice: true });
      if (reg === "vaalheim") return amb0({ ...w, coldLand: false, leafy: true });
      if (reg === "ashfold") return amb0({ ...w, coldLand: false, leafy: false, water: false, sea: false, ash: true });
      return amb0(w);
    };
  }
  defineScenes();
  // Polish for everything above
  if (typeof I18N !== "undefined" && I18N.add) {
    try { I18N.add(null, PL); } catch (e) { /* fine */ }
    try { if (I18N.names) { const items = {}; for (const [id, [en]] of Object.entries(ITEMS)) if (PL[en]) items[id] = PL[en]; I18N.names("item", items); } } catch (e) { /* fine */ }
  }
  return api;
})();
if (typeof module !== "undefined") module.exports = NCRLIFE;
