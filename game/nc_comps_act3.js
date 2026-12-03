/* nc_comps_act3.js: the companions Act III introduces (CAMPAIGN2.md §7.1, roster 2 and 10). [OURS] Hidden behind CAMPAIGN2.
   One at a time, real followers (followers2.js), knocked down never killed. Each has a meeting talk, banter, pair lines
   with the others for co-op, a personal saga with a signature move, saga gear and a keepsake trinket.
   Polish lines aimed at the hero avoid gendered past forms (or use -łeś, which i18n.js turns for a heroine).
   - Torvar Ashring (the intro's prisoner, a Vigil watcher; refuses his order in Act III step 1) · saga "Watch" (family:
     leaving the Vigil costs him his father)
   - Veyla of the Deep (Falmer seer who never forgot the Warm One; Act III step 4) · saga "The Sorry Machines" (revenge
     against the Dwemer debt that blinded her people … and what she finds instead) */
(() => {
  if (typeof COMPANIONS === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const TORVAR = t("Torvar Ashring", "Torvar Popielny Pierścień"), VEYLA = t("Veyla of the Deep", "Veyla z Głębin");

  // ---------------------------------------------------------------- meeting talks
  R("nc_torvar_meet", { who: { name: TORVAR, comp: "nc_torvar" }, tags: ["meet"], start: "a", nodes: {
    a: { say: t("I walked you out of Helgen because I was told to. I'd like to walk with you now because I want to. It's a small difference. It's the only one I've got.", "Wyprowadziłem cię z Helgen, bo mi kazano. Teraz chcę iść z tobą, bo sam tego chcę. Mała różnica. Jedyna, jaką mam."), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_torvar" }], end: true },
      { text: t("Can I trust you?", "Mogę ci ufać?"), go: "trust" }, end("Not now.", "Nie teraz.") ] },
    trust: { say: t("I'm a terrible liar. Ask anyone. I laugh before the punchline. It's why they gave me the dull jobs. Like watching you.", "Jestem fatalnym kłamcą. Zapytaj kogokolwiek. Śmieję się przed puentą. Dlatego dawali mi nudne zadania. Na przykład pilnowanie ciebie."), opts: [{ text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_torvar" }], end: true }, end("Not now.", "Nie teraz.")] },
  } });
  R("nc_veyla_meet", { who: { name: VEYLA, comp: "nc_veyla" }, tags: ["meet", "pious"], start: "a", nodes: {
    a: { say: t("I would like to see the surface. I am told it has no ceiling, which seems careless. Take me, and I will tell you which way the warm stones point.", "Chciałabym zobaczyć powierzchnię. Mówią, że nie ma sufitu, co wydaje się niedbałe. Weź mnie, a powiem ci, w którą stronę wskazują ciepłe kamienie."), opts: [
      { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_veyla" }], end: true },
      { text: t("How do you see?", "Jak widzisz?"), go: "see" }, end("Not now.", "Nie teraz.") ] },
    see: { say: t("Echoes. Warmth. Which people are lying, mostly. You are not lying. You are just very loud.", "Echo. Ciepło. Głównie to, kto kłamie. Ty nie kłamiesz. Jesteś po prostu bardzo {g:głośny|głośna}."), opts: [{ text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: "nc_veyla" }], end: true }, end("Not now.", "Nie teraz.")] },
  } });

  // ---------------------------------------------------------------- saga talks
  R("nc_torvar_s1", { who: { name: TORVAR, comp: "nc_torvar" }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("Da's still sitting under the Under-Moon. They say he won't eat. The Vigil was his whole life, and I took it off and put it in his hand. I'd like to go and sit with him. Will you come?", "Tato wciąż siedzi pod Podksiężycem. Mówią, że nie je. Czuwanie było całym jego życiem, a ja je zdjąłem i włożyłem mu w dłoń. Chciałbym pójść i z nim posiedzieć. Pójdziesz?"), opts: [
      end("I'll come.", "Pójdę.", { do: [{ saga: ["nc_torvar", 1] }, { loyal: ["nc_torvar", 5] }] }), end("Later.", "Później.") ] },
  } });
  R("nc_torvar_s2", { who: { name: t("Captain Eirik Ashring", "kapitan Eirik Popielny Pierścień"), title: t("the Under-Moon", "Podksiężyc") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("The old man is carving something with a knife: a little wooden hearth. \"Forty years I kept it cold,\" he says. \"I'd like to see one lit before I go. Just one.\"", "Stary coś struga nożem: małe drewniane palenisko. „Czterdzieści lat pilnowałem, żeby było zimne” — mówi. — „Chciałbym przed śmiercią zobaczyć jedno rozpalone. Tylko jedno.”"), opts: [{ text: t("Torvar?", "Torvarze?"), go: "b" }] },
    b: { say: t("Torvar lights a candle stub and sets it in the little wooden hearth. His father watches it burn down to nothing without blinking. Then he hands back the ring, snapped in two. \"Keep half. I'll keep the other.\"", "Torvar zapala ogarek i wstawia go do drewnianego paleniska. Ojciec patrzy, jak dopala się do końca, nie mrugając. Potem oddaje pierścień, przełamany na pół. „Zatrzymaj połowę. Ja zatrzymam drugą.”"), opts: [end("Let's go home, Torvar.", "Chodźmy do domu, Torvarze.", { do: [{ saga: ["nc_torvar", 3] }, { loyal: ["nc_torvar", 10] }] })] },
  } });
  R("nc_veyla_s1", { who: { name: VEYLA, comp: "nc_veyla" }, party: true, tags: ["saga", "daedra"], start: "a", nodes: {
    a: { say: t("The Dwemer took our eyes to light their machines. Then they paid their own debt and vanished, and left their machines still running on our sight. One of them is still humming in the Seam. I want to break it. Slowly.", "Dwemerzy zabrali nam oczy, żeby oświetlić swoje maszyny. Potem spłacili własny dług i zniknęli, a ich maszyny wciąż działają na naszym wzroku. Jedna nadal buczy w Żyle. Chcę ją rozbić. Powoli."), opts: [
      end("Show me.", "Pokaż.", { do: [{ saga: ["nc_veyla", 1] }, { loyal: ["nc_veyla", 5] }] }), end("Later.", "Później.") ] },
  } });
  R("nc_veyla_s2", { who: { name: t("The Sight-Engine", "Maszyna Wzroku"), title: t("Glowsteel Seam", "Żyła Jaśniostali") }, party: true, tags: ["saga", "daedra"], start: "a", nodes: {
    a: { say: t("A brass sphere full of tiny lights, each one a stolen look. Veyla raises her hammer. The machine speaks, in a tinny Dwemer voice: \"Apology loop. We are sorry. We are sorry. We are sorry.\"", "Mosiężna kula pełna maleńkich świateł, każde to skradzione spojrzenie. Veyla unosi młot. Maszyna przemawia cienkim dwemerskim głosem: „Pętla przeprosin. Przepraszamy. Przepraszamy. Przepraszamy.”"), opts: [{ text: t("Veyla?", "Veylo?"), go: "b" }] },
    b: { say: t("She lowers the hammer. \"Eight hundred years it's been saying that to nobody.\" She opens the sphere instead, and the lights fly out, home, up the Light Rivers. \"Revenge is a debt too,\" she says. \"I've decided not to owe it.\"", "Opuszcza młot. „Osiemset lat mówi to do nikogo.” Zamiast tego otwiera kulę, a światła wylatują, do domu, w górę Świetlistych Rzek. „Zemsta to też dług” — mówi. — „Postanowiłam go nie zaciągać.”"), opts: [end("Good choice.", "Dobry wybór.", { do: [{ saga: ["nc_veyla", 3] }, { loyal: ["nc_veyla", 10] }] })] },
  } });

  // ---------------------------------------------------------------- the companions
  COMPANIONS.def("nc_torvar", {
    name: TORVAR, short: t("Torvar", "Torvar"), race: "nord", sex: "m", arch: "warrior", cap: 60, hp: 190, dmg: 13, kit: ["steel_sword", "iron_shield", "iron_armor"],
    personality: t("The prisoner who walked you out of Helgen; a broad Nord with a notched ear and an Ash Vigil watcher who refused his order. Loyal, guilty, a bad liar, laughs too loud at his own jokes.", "Więzień, który wyprowadził cię z Helgen; barczysty Nord z naciętym uchem, obserwator Popielnego Czuwania, który odmówił wykonania rozkazu. Lojalny, z poczuciem winy, kiepski kłamca, za głośno śmieje się z własnych żartów."),
    humour: [t("Why did the Vigil cross the road? To burn the other side. ...Hah! No? Hah.", "Czemu Czuwanie przeszło przez drogę? Żeby spalić drugą stronę. ...Ha! Nie? Ha."), t("Three years watching you. You snore, by the way. Not loudly. Steadily.", "Trzy lata cię pilnowałem. Chrapiesz, tak przy okazji. Nie głośno. Wytrwale.")],
    likes: { kind: 2, brave: 1, careful: 1 }, hates: { cruel: 2, theft: 1 },
    yes: [t("Ha! Good. Good!", "Ha! Dobrze. Dobrze!")], no: [t("I'm not going to watch that. I've done enough watching.", "Nie będę na to patrzył. Dość się napatrzyłem.")],
    recruit: { how: "quest", place: "Riften", need: { flag: "nc3_torvar_with" }, dlg: "nc_torvar_meet", hint: t("Torvar has left the Vigil's ring on the Riften docks. He'd rather walk with you than watch you.", "Torvar zostawił pierścień Czuwania na przystani w Pękninie. Woli iść z tobą, niż cię pilnować.") },
    banter: {
      road: [t("Every road in the north, the Vigil has a man on it. I used to be the man on this one.", "Na każdej drodze północy Czuwanie ma swojego człowieka. Kiedyś byłem człowiekiem na tej."), t("I keep reaching for my ring. Like a missing tooth.", "Ciągle sięgam po pierścień. Jak po brakujący ząb."),
        t("Da used to say a cold hearth is a safe hearth. Da was wrong about a lot of things. He was right about soup.", "Tato mówił, że zimne palenisko to bezpieczne palenisko. Tato mylił się w wielu sprawach. W sprawie zupy miał rację."), t("You walk like someone who's never been told where they're from. I mean that kindly.", "Chodzisz jak ktoś, komu nigdy nie powiedziano, skąd pochodzi. Mówię to życzliwie.")],
      town: [t("See the man by the well, grey cloak? Vigil. Wave. He hates that.", "Widzisz tego przy studni, w szarym płaszczu? Czuwanie. Pomachaj. Nie znosi tego.")], inn: [t("First round's on me. Second round's on the Vigil's purse I didn't give back.", "Pierwsza kolejka na mnie. Druga z sakiewki Czuwania, której nie oddałem.")],
      win: [t("Ha! Still standing. Both of us!", "Ha! Wciąż stoimy. Oboje!")], lose: [t("Up. I'm up. I'm watching. Habit.", "Wstaję. Wstałem. Pilnuję. Nawyk.")],
      kill: { demon: [t("That's what we were keeping out.", "Właśnie to trzymaliśmy z daleka.")], humanoid: [t("I hope that wasn't anyone I swam with.", "Mam nadzieję, że to nie był nikt, z kim pływałem.")] },
      weather: { snow: [t("Helgen weather. Never liked it.", "Pogoda z Helgen. Nigdy jej nie lubiłem.")], rain: [t("Fires go out in this. Not ours, though. Not anymore.", "W taką pogodę ognie gasną. Ale nie nasze. Już nie.")] },
      place: { Riften: [t("The docks. Where I stopped obeying. Good docks.", "Przystań. Tu przestałem słuchać rozkazów. Dobra przystań.")], Helgen: [t("I walked you out of here. Best order I ever got.", "Stąd cię wyprowadziłem. Najlepszy rozkaz, jaki kiedykolwiek dostałem.")] },
      choice: { kind: [t("That's what I watched you for, it turns out.", "Okazuje się, że po to cię pilnowałem.")], cruel: [t("I didn't refuse an order for that.", "Nie po to odmówiłem rozkazu.")] },
    },
    interject: [{ tags: ["story"], line: t("The Vigil would lie here. Ask again.", "Czuwanie by tu skłamało. Zapytaj jeszcze raz.") }, { tags: ["war"], line: t("Let me talk. They know my face.", "Daj mi mówić. Znają moją twarz.") }],
    pairs: {
      nc_brenna: [[t("You opened the gate at Greenspring Hollow, Brenna? No. We did. I'm sorry.", "Myślisz, że to ty otworzyłaś wyrwę nad Jarem Zielone Źródło, Brenno? Nie. To my. Przepraszam."), t("Don't. Not yet. Ask me again in a year.", "Nie. Jeszcze nie. Zapytaj mnie za rok.")]],
      nc_veyla: [[t("How do you know where we're going? It's pitch dark.", "Skąd wiesz, dokąd idziemy? Jest ciemno choć oko wykol."), t("I'm blind, Torvar. It's always pitch dark. You'll get used to it.", "Jestem ślepa, Torvarze. Zawsze jest ciemno. Przyzwyczaisz się.")]],
      nc_ottar: [[t("You burned books for the Vigil too?", "Ty też {m:paliłeś} księgi dla Czuwania?"), t("For honey cakes. You?", "Za miodowe ciastka. A ty?"), t("For my father's approval. Worse deal.", "Za aprobatę ojca. Gorszy interes.")]],
      nc_kaskar: [[t("You keep memories in jars. I kept a person under watch. Same thing?", "Ty trzymasz wspomnienia w dzbanach. Ja trzymałem człowieka pod obserwacją. To samo?"), t("No. Jar not mind.", "Nie. Dzban się nie gniewa.")]],
    },
    saga: { title: t("Watch", "Warta"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_torvar_s1", obj: t("Ask Torvar why he keeps looking down.", "Zapytaj Torvara, czemu ciągle patrzy w dół."), text: t("His father is still sitting under the Under-Moon.", "Jego ojciec wciąż siedzi pod Podksiężycem.") },
        { kind: "go", place: "The Under-Moon", obj: t("Go with Torvar to the Under-Moon.", "Idź z Torvarem pod Podksiężyc."), text: t("Bring a candle.", "Weź świeczkę.") },
        { kind: "talk", dlg: "nc_torvar_s2", obj: t("Sit with Captain Eirik.", "Posiedź z kapitanem Eirikiem."), text: t("He's carving something.", "Coś struga.") },
      ],
      ability: { name: t("Vigil's Stand", "Postawa Czuwania"), type: "guard", val: 0.35, desc: t("steps in front of the next killing blow aimed at you and takes it on his shield", "staje przed następnym śmiertelnym ciosem wymierzonym w ciebie i przyjmuje go na tarczę") },
      gear: { id: "nc_torvar_shield", item: { name: "The Unwatched Shield", pl: "Tarcza Niepilnowana", slot: "shield", type: "heavy", armor: 30, weight: 12, value: 900 } } },
    keepsake: { id: "tk_nc_broken_ring", name: t("Keepsake: Broken Vigil Ring", "Pamiątka: Złamany pierścień Czuwania"), desc: t("Half an iron ring. The other half is under the Under-Moon, on an old man's hand. WAT, it says. Not CH.", "Połowa żelaznego pierścienia. Druga połowa jest pod Podksiężycem, na dłoni starego człowieka. PIL, głosi. Nie NUJ."), value: 320,
      on: [{ ev: "block", do: { guard: 1, heal: 4 }, say: "the broken ring holds" }] },
  });

  COMPANIONS.def("nc_veyla", {
    name: VEYLA, short: t("Veyla", "Veyla"), race: "altmer", sex: "f", arch: "mage", cap: 60, hp: 135, dmg: 11, kit: ["mage_robes", "steel_mace"],
    personality: t("A Falmer seer who never forgot the Warm One. Calm, eerie, very literal; finds surface people hilarious. Sees by echoes and warmth.", "Wieszczka Mroczniaków, która nigdy nie zapomniała o Ciepłej. Spokojna, niesamowita, bardzo dosłowna; ludzie z powierzchni ogromnie ją bawią. Widzi echem i ciepłem."),
    humour: [t("You call this 'outdoors'. It's just a very big room someone forgot to finish.", "Nazywacie to „na zewnątrz”. To po prostu bardzo duży pokój, którego ktoś nie skończył."), t("Your heart beats faster when you lie. Also when you see cake. I've stopped telling the difference.", "Twoje serce bije szybciej, kiedy kłamiesz. Także na widok ciasta. Przestałam to rozróżniać.")],
    likes: { kind: 2, pious: 1, careful: 1 }, hates: { cruel: 2, greed: 1, daedra: 1 },
    yes: [t("Warm. Good.", "Ciepło. Dobrze.")], no: [t("That was cold.", "To było zimne.")],
    recruit: { how: "quest", place: "The Painted Hollow", need: { flag: "nc3_veyla" }, dlg: "nc_veyla_meet", hint: t("Veyla of the Deep is painting in the Painted Hollow. She wants to see the surface, which she suspects is badly built.", "Veyla z Głębin maluje w Malowanej Grocie. Chce zobaczyć powierzchnię, która jej zdaniem jest źle zbudowana.") },
    banter: {
      road: [t("The wind up here keeps touching my face. Is it supposed to do that?", "Wiatr tu na górze ciągle dotyka mi twarzy. Czy on tak ma?"), t("Every village we pass has a cold hearth in it. I can feel them, like missing teeth.", "W każdej mijanej wiosce jest zimne palenisko. Czuję je jak brakujące zęby."),
        t("Birds. So many birds. Do they all have opinions? They sound as if they do.", "Ptaki. Tyle ptaków. Czy wszystkie mają zdanie? Brzmią, jakby miały."), t("My grandmother painted the Warm One four thousand times. Her hands knew the face better than her own.", "Moja babcia namalowała Ciepłą cztery tysiące razy. Jej dłonie znały tę twarz lepiej niż własną.")],
      town: [t("So many people breathing. All of them out of time with each other.", "Tylu ludzi oddycha. Każdy w innym rytmie.")], inn: [t("Mead. It tastes the way a warm stone feels.", "Miód. Smakuje tak, jak czuje się ciepły kamień.")],
      win: [t("Quiet now. The good kind.", "Teraz cisza. Ta dobra.")], lose: [t("I am on the floor. I know floors. I'll get up.", "Leżę na podłodze. Znam podłogi. Wstanę.")],
      kill: { demon: [t("Hollow. It echoed like an empty jar.", "Pusty. Zabrzmiał echem jak pusty dzban.")], construct: [t("Dwemer. They hum when they die. Like an apology.", "Dwemerskie. Buczą, kiedy umierają. Jak przeprosiny.")] },
      weather: { snow: [t("Cold dust from the ceiling. Charming.", "Zimny pył z sufitu. Uroczy.")], clear: [t("The ceiling is very far away today.", "Sufit jest dziś bardzo daleko.")] },
      place: { "The Painted Hollow": [t("Home. They've painted her again. Twice.", "Dom. Znowu ją namalowali. Dwa razy.")], "The Hearth Under the World": [t("She was here. She's still a little here.", "Była tutaj. Wciąż trochę jest.")] },
      choice: { kind: [t("Warm.", "Ciepło.")], cruel: [t("That echoed badly.", "To źle zabrzmiało echem.")] },
    },
    interject: [{ tags: ["pious"], line: t("Ask about the hearth. They always have one, even if it's cold.", "Zapytaj o palenisko. Zawsze jakieś mają, nawet jeśli zimne.") }, { tags: ["daedra"], line: t("It's lying. Its heart doesn't beat at all, which makes it easy to tell.", "Kłamie. Jego serce w ogóle nie bije, więc łatwo poznać.") }],
    pairs: {
      nc_torvar: [[t("Torvar laughs before the end of his jokes.", "Torvar śmieje się przed końcem swoich żartów."), t("It's a gift.", "To dar."), t("It's a warning.", "To ostrzeżenie.")]],
      nc_odalys: [[t("You write about the Hollow without ever having seen it.", "Piszesz o Pustce, nigdy jej nie widząc."), t("You see everything without ever having seen it. We should trade notes.", "Ty widzisz wszystko, nigdy nie widząc. Powinnyśmy wymienić się notatkami.")]],
      nc_kaskar: [[t("You smell of cheese and kindness, troll.", "Pachniesz serem i dobrocią, trollu."), t("Both good.", "Oba dobre.")]],
      nc_ottar: [[t("You carried her books to the fire.", "{m:Nosiłeś} jej księgi do ognia."), t("I did. I'm sorry.", "Nosiłem. Przepraszam."), t("Then carry her name back. That's how sorry works down here.", "To przynieś z powrotem jej imię. Tak tu na dole wygląda przepraszanie.")]],
    },
    saga: { title: t("The Sorry Machines", "Przepraszające maszyny"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_veyla_s1", obj: t("Ask Veyla why she flinches at Dwemer humming.", "Zapytaj Veylę, czemu wzdryga się na dwemerskie buczenie."), text: t("She knows exactly which machine.", "Wie dokładnie, o którą maszynę chodzi.") },
        { kind: "go", place: "Glowsteel Seam", obj: t("Go with Veyla to the Glowsteel Seam.", "Idź z Veylą do Żyły Jaśniostali."), text: t("She's brought a hammer.", "Wzięła młot.") },
        { kind: "talk", dlg: "nc_veyla_s2", obj: t("Find the humming machine.", "Znajdź buczącą maszynę."), text: t("It's full of stolen lights.", "Jest pełna skradzionych świateł.") },
      ],
      ability: { name: t("Echo Sight", "Wzrok Echa"), type: "strike", val: 0.25, desc: t("hears through Hush and silence: strikes the foe hiding in the quiet and shows you what it plans", "słyszy przez Uciszenie i ciszę: uderza wroga ukrytego w ciszy i pokazuje ci, co planuje") },
      gear: { id: "nc_veyla_hammer", item: { name: "The Apology Hammer", pl: "Młot Przeprosin", slot: "weapon", hands: 1, skill: "One-Handed", damage: 13, weight: 14, value: 850 } } },
    keepsake: { id: "tk_nc_warm_stone", name: t("Keepsake: Warm Stone", "Pamiątka: Ciepły kamień"), desc: t("A path-stone from the Deepvault. It has been warm for twelve hundred years and sees no reason to stop.", "Kamień ze ścieżki w Głębinach. Jest ciepły od tysiąca dwustu lat i nie widzi powodu, żeby przestać."), value: 330,
      pfx: [["ember", 0.05, {}]], on: [{ ev: "turn", ch: 0.25, do: { healPct: 0.03 }, say: "the stone is warm in your pocket" }] },
  });

  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "The Unwatched Shield": "Tarcza Niepilnowana", "The Apology Hammer": "Młot Przeprosin",
    "the broken ring holds": "złamany pierścień wytrzymuje", "the stone is warm in your pocket": "kamień grzeje w kieszeni",
  });
})();
