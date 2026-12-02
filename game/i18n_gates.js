/* i18n_gates.js: Polish for demon gates (gates.js, gatedata.js; new campaign, hidden behind CAMPAIGN2). Loaded before i18n.js.
   Gates, fortresses and citadels are all feminine in Polish (brama, twierdza, cytadela), so one set of sentences fits all. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    // realms and gates
    "Ash Gate": "Brama Popiołu", "Ash Fortress": "Twierdza Popiołu", "Ash Citadel": "Cytadela Popiołu", "the Ashen Reach": "Popielne Rubieże",
    "Frost Gate": "Brama Szronu", "Frost Fortress": "Twierdza Szronu", "Frost Citadel": "Cytadela Szronu", "the White Silence": "Biała Cisza",
    "Rot Gate": "Brama Zgnilizny", "Rot Fortress": "Twierdza Zgnilizny", "Rot Citadel": "Cytadela Zgnilizny", "the Overgrowth": "Gąszcz",
    "Mirror Gate": "Brama Luster", "Mirror Fortress": "Twierdza Luster", "Mirror Citadel": "Cytadela Luster", "the Gilded Hall": "Złocona Sala",
    "Storm Gate": "Brama Burzy", "Storm Fortress": "Twierdza Burzy", "Storm Citadel": "Cytadela Burzy", "the Shattered Sky": "Rozbite Niebo",
    // creatures
    "Cinder thrall": "Żużlowy niewolnik", "Ashen knight": "Popielny rycerz", "Ember hound": "Żarowy ogar", "Smoke mimic": "Dymny naśladowca",
    "Warden of Cinders": "Strażnik Żużlu", "Cinder Marshal": "Żużlowy Marszałek", "The Ember Colossus": "Żarowy Kolos",
    "Rime husk": "Szronowa łuska", "Hoarfrost knight": "Rycerz szadzi", "Whiteout wolf": "Wilk zamieci", "Snow-wearer": "Odziany w śnieg",
    "The Pale Keeper": "Blady Strażnik", "Winter's Marshal": "Marszałek Zimy", "The Long Night": "Długa Noc",
    "Blightborn": "Zrodzony z zarazy", "Thorn knight": "Cierniowy rycerz", "Carrion hound": "Ogar padliny", "Mould-mother": "Matka Pleśni",
    "The Gardener": "Ogrodnik", "Blight Marshal": "Marszałek Zarazy", "The Hungry Bloom": "Głodny Kwiat",
    "Glass soldier": "Szklany żołnierz", "Facet knight": "Rycerz odłamków", "Reflection hound": "Ogar odbicia", "Your double": "Twój sobowtór",
    "The Gilded Liar": "Złocony Kłamca", "Marshal of Faces": "Marszałek Twarzy", "The Thousand Selves": "Tysiąc Jaźni",
    "Thunder-born": "Zrodzony z gromu", "Tempest knight": "Rycerz nawałnicy", "Gale hound": "Ogar wichury", Echo: "Echo",
    "The Thunder Warden": "Strażnik Gromu", "Marshal of Gales": "Marszałek Wichrów", "The Endless Storm": "Niekończąca się Burza",
    "Keeper of the Ash Gate": "Strażnik Bramy Popiołu", "Lord of the Ash Fortress": "Pan Twierdzy Popiołu", "Heart of the Ash Citadel": "Serce Cytadeli Popiołu",
    "Keeper of the Frost Gate": "Strażnik Bramy Szronu", "Lord of the Frost Fortress": "Pan Twierdzy Szronu", "Heart of the Frost Citadel": "Serce Cytadeli Szronu",
    "Keeper of the Rot Gate": "Strażnik Bramy Zgnilizny", "Lord of the Rot Fortress": "Pan Twierdzy Zgnilizny", "Heart of the Rot Citadel": "Serce Cytadeli Zgnilizny",
    "Keeper of the Mirror Gate": "Strażnik Bramy Luster", "Lord of the Mirror Fortress": "Pan Twierdzy Luster", "Heart of the Mirror Citadel": "Serce Cytadeli Luster",
    "Keeper of the Storm Gate": "Strażnik Bramy Burzy", "Lord of the Storm Fortress": "Pan Twierdzy Burzy", "Heart of the Storm Citadel": "Serce Cytadeli Burzy",
    // creature lines
    "A thing of cracked black stone shuffles out of the haze, embers in its eye sockets.": "Coś z popękanego czarnego kamienia wyłania się z mgły, z żarem w oczodołach.",
    "A knight in fused, smoking plate raises a blade still glowing from the forge.": "Rycerz w stopionej, dymiącej zbroi unosi ostrze wciąż żarzące się jak z kuźni.",
    "A hound made of coals and smoke circles you, panting sparks.": "Ogar z węgli i dymu krąży wokół ciebie, dysząc iskrami.",
    "A figure in the smoke wears a face you almost know. It smiles with too many teeth.": "Postać w dymie ma twarz, którą prawie znasz. Uśmiecha się, a zębów ma za dużo.",
    "The gate's keeper turns, a slab of burning iron in each hand.": "Strażnik bramy odwraca się, w każdej ręce płyta płonącego żelaza.",
    "From the fortress wall a marshal of ash jumps down, cracking the stone where it lands.": "Z muru twierdzy zeskakuje marszałek z popiołu, a kamień pęka tam, gdzie ląduje.",
    "The citadel's heart stands up. It is taller than the gate it came through.": "Serce cytadeli wstaje. Jest wyższe niż brama, przez którą przyszło.",
    "A frozen body walks on, breath hissing out of a split chest.": "Zamarznięte ciało idzie dalej, a oddech syczy z rozłupanej piersi.",
    "Armour of black ice, and nothing inside but cold.": "Zbroja z czarnego lodu, a w środku tylko zimno.",
    "A wolf you only see when it moves, white on white.": "Wilk, którego widać tylko, gdy się rusza: biel na bieli.",
    "A traveller waves you closer through the snow. Its feet leave no tracks.": "Wędrowiec macha, żebyś podszedł bliżej przez śnieg. Jego stopy nie zostawiają śladów.",
    "A tall figure of ice turns the gate's cold on you like a weapon.": "Wysoka postać z lodu zwraca w ciebie chłód bramy jak broń.",
    "The fortress's lord steps out of a blizzard it carries with it.": "Pan twierdzy wychodzi z zamieci, którą niesie ze sobą.",
    "The light in the citadel goes out. Something vast breathes in the dark.": "Światło w cytadeli gaśnie. W ciemności oddycha coś ogromnego.",
    "Moss grows over its armour as you watch. It doesn't seem to mind.": "Na twoich oczach mech porasta jego zbroję. Chyba mu to nie przeszkadza.",
    "Thorns burst through the knight's joints; it fights like it feels nothing.": "Ciernie przebijają się przez stawy rycerza; walczy, jakby nic nie czuł.",
    "A hound stitched from three dead dogs drags itself towards you, hungry.": "Ogar zszyty z trzech martwych psów wlecze się w twoją stronę, głodny.",
    "An old woman sits in the rot, humming. Spores rise every time she breathes.": "Stara kobieta siedzi w zgniliźnie i nuci. Z każdym jej oddechem wzbijają się zarodniki.",
    "Roots tear out of the floor and stand up as one tall, patient thing.": "Korzenie wyrywają się z podłogi i wstają jako jedna wysoka, cierpliwa istota.",
    "The fortress's walls are its body. One of them steps forward.": "Mury twierdzy są jej ciałem. Jeden z nich robi krok naprzód.",
    "A flower the size of a longhouse opens. Inside, a mouth.": "Otwiera się kwiat wielkości długiego domu. W środku paszcza.",
    "A soldier of cracked mirror moves exactly as you do, a beat too late.": "Żołnierz z pękniętego lustra rusza się dokładnie jak ty, tylko o chwilę za późno.",
    "A knight of mirror shards; in every shard you see yourself losing.": "Rycerz z odłamków lustra; w każdym odłamku widzisz, jak przegrywasz.",
    "Your own shadow peels off the wall and drops to four legs.": "Twój własny cień odkleja się od ściany i staje na czterech łapach.",
    "Someone wearing your face and your gear blocks the way. It knows your next move.": "Ktoś z twoją twarzą i w twoim ekwipunku zagradza drogę. Zna twój następny ruch.",
    "A smiling noble in a mask of mirror bows: \"Shall we pretend you can win?\"": "Uśmiechnięty szlachcic w lustrzanej masce kłania się: „Udajemy, że możesz wygrać?”",
    "Its face changes with every blow: a jarl, a beggar, your mother, you.": "Jego twarz zmienia się z każdym ciosem: jarl, żebrak, twoja matka, ty.",
    "The citadel's halls fill with copies of everyone who ever died here.": "Sale cytadeli wypełniają się kopiami wszystkich, którzy tu kiedykolwiek zginęli.",
    "Lightning crawls along a soldier made of stormcloud and iron nails.": "Błyskawice pełzają po żołnierzu z burzowej chmury i żelaznych gwoździ.",
    "The knight's spear hums; the air smells of burnt hair.": "Włócznia rycerza buczy; powietrze pachnie przypalonymi włosami.",
    "Wind howls with a throat. The hound is mostly teeth and gusts.": "Wiatr wyje, jakby miał gardło. Ogar to głównie zęby i podmuchy.",
    "A voice from every direction calls your name. One of them is close.": "Głos ze wszystkich stron woła cię po imieniu. Jeden z nich jest blisko.",
    "Bolts fork from the gate into the warden's raised hands.": "Pioruny rozwidlają się z bramy w uniesione dłonie strażnika.",
    "The fortress's lord rides a stormcloud down the stairs.": "Pan twierdzy zjeżdża po schodach na burzowej chmurze.",
    "The citadel's sky tears open and looks at you.": "Niebo cytadeli rozdziera się i patrzy na ciebie.",
    // realms at the threshold
    "The air tastes of soot. Everything is grey, and the sky is the colour of a dying forge.": "Powietrze smakuje sadzą. Wszystko jest szare, a niebo ma kolor gasnącej kuźni.",
    "Every sound dies here. Snow falls up from the ground and never lands.": "Każdy dźwięk tu zamiera. Śnieg spada z ziemi w górę i nigdy nie ląduje.",
    "It smells sweet and wrong. The walls breathe, slowly, like something asleep.": "Pachnie słodko i źle. Ściany oddychają powoli, jak coś, co śpi.",
    "Gold and glass everywhere, and in every surface, someone who looks like you is watching.": "Wszędzie złoto i szkło, a z każdej powierzchni patrzy ktoś, kto wygląda jak ty.",
    "Islands of rock float in a purple sky. The thunder never stops; you stop hearing it.": "Skalne wyspy unoszą się na fioletowym niebie. Grzmot nigdy nie milknie; po prostu przestajesz go słyszeć.",
    // traps
    "a floor of glowing cinders": "podłoga z żarzącego się żużlu", "a jet of fire from a crack in the wall": "strumień ognia ze szczeliny w ścianie", "falling burning rubble": "spadający płonący gruz",
    "ice so thin you hear water under it": "lód tak cienki, że słychać pod nim wodę", "a curtain of frozen spikes": "zasłona z zamarzniętych kolców", "a wind that freezes the breath in your chest": "wiatr, który mrozi oddech w piersi",
    "a carpet of spore pods": "dywan strąków z zarodnikami", "grasping roots across the path": "chwytne korzenie w poprzek ścieżki", "a pool of something that used to be water": "kałuża czegoś, co kiedyś było wodą",
    "a corridor of mirrors that lies about where the floor is": "korytarz luster, który kłamie, gdzie jest podłoga", "a reflection that reaches out of the glass": "odbicie, które sięga ze szkła", "a floor of mirror over a long drop": "lustrzana podłoga nad długim spadkiem",
    "a bridge between floating rocks in a gale": "most między unoszącymi się skałami w wichurze", "lightning that strikes wherever metal shines": "błyskawice, które uderzają tam, gdzie lśni metal", "a pull of wind towards a long drop": "wiatr, który ciągnie ku przepaści",
    // items, titles
    "Ash Shard": "Odłamek Popiołu", "Rime Shard": "Odłamek Szadzi", "Blight Shard": "Odłamek Zarazy", "Mirror Shard": "Odłamek Lustra", "Storm Shard": "Odłamek Burzy", "Gate Heart": "Serce Bramy",
    Gatewarden: "Strażnik Bram", "Fortress-breaker": "Pogromca Twierdz", "Citadel-breaker": "Pogromca Cytadel",
    // UI
    "Demon gate": "Demoniczna brama", "Demon gates": "Demoniczne bramy", "Step through": "Przejdź", "Step through the gate": "Przejdź przez bramę",
    "Claim your reward": "Odbierz nagrodę", "Claim": "Odbierz", "Open": "Otwórz", Closed: "Zamknięta", "How it works": "Jak to działa", "Nothing to claim yet.": "Na razie nie ma czego odebrać.",
    "Over, your reward is waiting": "Koniec, nagroda czeka", "The air feels thin somewhere. Another gate will open soon.": "Gdzieś powietrze robi się rzadkie. Wkrótce otworzy się kolejna brama.",
    "Nothing here.": "Nic tu nie ma.", "There's no open gate here.": "Nie ma tu otwartej bramy.", "You're already inside somewhere.": "Już jesteś gdzieś w środku.",
    "Step through, fight your way across {realm} and bring down its keeper.": "Przejdź, przebij się przez {realm} i pokonaj strażnika.",
    "It guards the way home.": "Strzeże drogi do domu.", "The whole place shakes with its anger.": "Całe miejsce trzęsie się od jego gniewu.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  const tr = (x) => { const s = String(x); if (WORDS[s]) return WORDS[s]; try { if (typeof I18N !== "undefined" && I18N.tr) { const r = I18N.tr(s); if (r != null) return r; } } catch (e) { /* keep */ } return s; };
  const TOUCH = { Ash: "popiołu", Frost: "szronu", Rot: "zgnilizny", Mirror: "luster", Storm: "burzy" };
  const DRIFT = { Ash: "Popiół", Frost: "Szron", Rot: "Zgnilizna", Mirror: "Lustrzany blask", Storm: "Burza" };
  const cap = (x) => String(x).charAt(0).toUpperCase() + String(x).slice(1);
  const parts = (list) => list.split(", ").map((p) => { let m;
    if ((m = /^(\d+) gold$/.exec(p))) return `${m[1]} złota`;
    if ((m = /^the title (.+)$/.exec(p))) return `tytuł ${tr(m[1])}`;
    if ((m = /^(.+?) ×(\d+)$/.exec(p))) return `${tr(m[1])} ×${m[2]}`;
    return tr(p); }).join(", ");
  I18N_EXTRA.pat.push(
    [/^(Ash|Frost|Rot|Mirror|Storm)-touched (.+)$/, (m) => `${tr(cap(m[2]))} ze skazą ${TOUCH[m[1]]}`],
    [/^(Ash|Frost|Rot|Mirror|Storm) drifts off it; its eyes burn with the gate's light\.$/, (m) => `${DRIFT[m[1]]} unosi się z niego; oczy płoną mu światłem bramy.`],
    [/^(.+?) · (.+) · (\d+)\/(\d+) to close$/, (m) => `${tr(m[1])} · ${tr(m[2])} · ${m[3]}/${m[4]} do zamknięcia`],
    [/^(.+) · (\d+)\/(\d+) to close$/, (m) => `${tr(m[1])} · ${m[2]}/${m[3]} do zamknięcia`],
    [/^(.+) · Closed$/, (m) => `${tr(m[1])} · zamknięta`],
    [/^(\d+)\/(\d+) to close(?: · you: (\d+))?(?: · with you: (.+))?$/, (m) => `${m[1]}/${m[2]} do zamknięcia${m[3] ? ` · ty: ${m[3]}` : ""}${m[4] ? ` · z tobą: ${m[4]}` : ""}`],
    [/^(.+), (.+) · (.+) until it burns out$/, (m) => `${tr(m[1])}, ${tr(m[2])} · ${m[3]} do wypalenia`],
    [/^(.+), (.+) · Closed$/, (m) => `${tr(m[1])}, ${tr(m[2])} · zamknięta`],
    [/^If nobody closes it, it grows into the (.+) in (.+)\.$/, (m) => `Jeśli nikt jej nie zamknie, za ${m[2]} wyrośnie z niej ${tr(m[1])}.`],
    [/^Travel to (.+)$/, (m) => `Podróżuj do: ${tr(m[1])}`],
    [/^\s*A demon gate has torn open near (.+), in (.+)\.$/, (m) => `Demoniczna brama rozdarła się koło: ${tr(m[1])} (${tr(m[2])}).`],
    [/^\s*Nobody closed it: the gate near (.+) has grown into the (.+)\.$/, (m) => `Nikt jej nie zamknął: brama koło miejsca ${tr(m[1])} wyrosła w ${tr(m[2])}.`],
    [/^\s*The (.+) near (.+) has been closed\.$/, (m) => `${tr(m[1])} koło miejsca ${tr(m[2])} została zamknięta.`],
    [/^\s*The gate weakens \(\+(\d+)\)\.$/, (m) => `Brama słabnie (+${m[1]}).`],
    [/^\s*With a sound like the sky tearing, the (.+) collapses\.$/, (m) => `Z dźwiękiem jak rozdzierane niebo ${tr(m[1])} się zapada.`],
    [/^\s*You're thrown back out into the North\.$/, () => "Wyrzuca cię z powrotem na Północ."],
    [/^\s*The keeper falls, but the gate still holds \((\d+)\/(\d+)\)\.$/, (m) => `Strażnik pada, ale brama wciąż trzyma (${m[1]}/${m[2]}).`],
    [/^\s*Others' fights count too\.$/, () => "Walki innych też się liczą."],
    [/^\s*The (.+) is gone and (.+) lets go of the land\. Your share: (.+)\.$/, (m) => `${tr(m[1])} zniknęła, a ${tr(m[2])} puszcza tę ziemię. Twój udział: ${parts(m[3])}.`],
    [/^\s*The (.+) burnt out before anyone could close it\. For your trouble: (.+)\.$/, (m) => `${tr(m[1])} wypaliła się, zanim ktokolwiek ją zamknął. Za fatygę: ${parts(m[2])}.`],
    [/^\s*(.+) closed the (.+) near (.+)!$/, (m) => `${m[1]} zamyka ${tr(m[2])} koło miejsca ${tr(m[3])}!`],
    [/^\s*Stepped through the (.+) into (.+)$/, (m) => `Przejście przez ${tr(m[1])} do krainy: ${tr(m[2])}`],
    [/^Three pillars of (glass|black stone) bar the way, each carved with a beast\.$/, (m) => `Drogę zagradzają trzy filary z ${m[1] === "glass" ? "szkła" : "czarnego kamienia"}, na każdym wyrzeźbione zwierzę.`],
    [/^Step through, fight your way across (.+) and bring down its keeper\.(.*)$/, (m) => `Przejdź, przebij się przez ${tr(m[1])} i pokonaj jej strażnika. Każda walka wygrana w środku przez kogokolwiek osłabia bramę; gdy wystarczająco wielu z was to zrobi, brama się zapada. Zostawiona sama sobie rośnie: po 8 godzinach w twierdzę, po 20 w cytadelę, z groźniejszymi strażnikami i większymi nagrodami. Wokół niej ziemia się zmienia, a zwierzęta i ludzie na tamtejszych drogach wychodzą naznaczeni przez demony.`],
  );
})();
