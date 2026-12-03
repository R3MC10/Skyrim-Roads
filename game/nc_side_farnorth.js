/* nc_side_farnorth.js: hand-written side quests in the Far-North (ice islands, the Stilled Sea). Theme: stopped moments. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). EN + PL side by side. CAMPAIGN2.md §10.3 #97–#103 (#96 is a companion recruit, written with the companions).
   The Far-North opens in Act V (ship from Dawnstar or Winterhold); its places only exist with the campaign switch on. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_farnorth.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #97 The Glass Wave
  A("npc-sq-ice-climber", "A wiry Nord ice-climber with frost in her eyebrows and two ice axes, grinning up at a frozen wave as tall as a mountain");
  NCSIDE.add("sq:farnorth:glass_wave", {
    region: "farnorth", level: 28, place: "Rimehaven", art: "npc-sq-ice-climber",
    giver: t("Sólveig the climber", "Sólveig, wspinaczka"),
    name: t("The Glass Wave", "Szklana Fala"),
    surprise: "at the top of the frozen wave, inside the ice, a dragon hangs mid-fall; it is alive, and its eye follows you",
    stages: [
      { title: t("A Wave to Climb", "Fala do wspinaczki"), text: t("A climber in Rimehaven wants a partner for the Glass Wave.", "Wspinaczka ze Szronowej Przystani szuka partnera na Szklaną Falę."),
        talk: "start", nodes: {
          a: { say: t("Nobody's ever topped it. The ice sings when the wind hits it. Want to hear what it sings at the top?", "Nikt jeszcze nie wszedł na szczyt. Lód śpiewa, kiedy uderza w niego wiatr. Chcesz usłyszeć, co śpiewa na samej górze?"),
            opts: [{ text: t("Lead the way.", "Prowadź."), adv: true }, { text: t("I'll pass.", "Odpuszczę."), end: true }] },
        } },
      { title: t("The Climb", "Wspinaczka"), text: t("Climb the Glass Wave with Sólveig.", "Wespnij się na Szklaną Falę z Sólveig."), go: "The Glass Wave" },
      { title: t("What the Ice Holds", "Co trzyma lód"), text: t("At the top, something huge is frozen in the wave.", "Na szczycie w fali zamarzło coś ogromnego."),
        talk: "top", at: "The Glass Wave", who: { name: t("Sólveig the climber", "Sólveig, wspinaczka") }, nodes: {
          a: { say: t("Is that… a dragon? Mid-fall? Its eye just moved. Tell me its eye didn't just move.", "Czy to… smok? W połowie upadku? Właśnie poruszył okiem. Powiedz mi, że nie poruszył okiem."),
            opts: [
              { text: t("[Lore] Dragons are only stories now. Look closer.", "[Wiedza] Smoki to dziś tylko opowieści. Przyjrzyj się."), go: "b" },
              { text: t("[Destruction] Test the ice with a flame.", "[Zniszczenie] Sprawdź lód płomieniem."), check: { skill: "Destruction", dc: 40 }, ok: "c", fail: "b" },
              { text: t("We leave. Quietly. Now.", "Wychodzimy. Po cichu. Już."), fin: "left" },
            ] },
          b: { say: t("The eye follows Sólveig, then you. The ice hums one long low note. Whatever it is, it's waiting.", "Oko wodzi za Sólveig, potem za tobą. Lód nuci jedną długą, niską nutę. Cokolwiek to jest, czeka."),
            opts: [{ text: t("Then let it wait. Let's go down.", "To niech czeka. Schodzimy."), fin: "seen" }] },
          c: { say: t("The flame doesn't melt the ice; the ice drinks it. Deep inside, a scale glows red for one heartbeat.", "Płomień nie topi lodu; lód go wypija. Głęboko w środku łuska rozbłyska czerwienią na jedno uderzenie serca."),
            opts: [{ text: t("Remember this place.", "Zapamiętaj to miejsce."), fin: "seen" }] },
        } },
    ],
    reward: { gold: 100, xp: ["Light Armor", 30], flag: "nc_seed_glassdragon" },
    ways: { seen: { items: ["dragon_bone"] }, left: { gold: 60 } },
  });

  // ---------------------------------------------------------------- #98 Seal-Folk
  A("npc-sq-seal-singer", "A Seal-Folk hunter in sealskin, mouth open mid-song, breath steaming in the cold, a bone flute at his belt");
  NCSIDE.add("sq:farnorth:seal_folk", {
    region: "farnorth", level: 28, place: "Seal-Folk Village", art: "npc-sq-seal-singer",
    giver: t("Aukko, who sings", "Aukko, który śpiewa"),
    name: t("Seal-Folk", "Ludzie Fok"),
    surprise: "the Seal-Folk only speak in songs because the Last Frost took their spoken words; the song you learn to talk to them is the one that gives it back",
    stages: [
      { title: t("Words in Song", "Słowa w pieśni"), text: t("The Seal-Folk answer every question with a song.", "Ludzie Fok odpowiadają na każde pytanie pieśnią."),
        talk: "start", nodes: {
          a: { say: t("(He sings) ♪ Stranger with a talking mouth, the cold took ours, it took them south… ♪", "(Śpiewa) ♪ Obcy, co mówić potrafisz wciąż, nam mróz zabrał słowa, jak lodu nóż… ♪"),
            opts: [
              { text: t("[Speech] Sing your trouble, I'll listen.", "[Retoryka] Zaśpiewaj o swoim kłopocie, posłucham."), go: "b" },
              { text: t("[Illusion] Answer him in song.", "[Iluzja] Odpowiedz mu pieśnią."), check: { skill: "Illusion", dc: 35 }, ok: "b", fail: "b" },
            ] },
          b: { say: t("(He sings) ♪ Our words lie frozen on the Floes, in Mirror ice where no one goes… ♪", "(Śpiewa) ♪ Nasze słowa w Lustrzanym lodzie śpią, gdzie nikt nie chodzi, gdzie fale się złą… ♪"),
            opts: [{ text: t("Then I'll go get them back.", "To pójdę je odzyskać."), adv: true }] },
        } },
      { title: t("The Frozen Words", "Zamrożone słowa"), text: t("Their words are trapped in the Mirror Floes. Break the ice that holds them.", "Ich słowa są uwięzione w Lustrzanych Krach. Rozbij lód, który je trzyma."), clear: "Mirror Floes",
        boss: { name: t("The Word-Keeper", "Strażnik Słów"), hollow: "stillwraith", hp: 1.3, text: t("A wraith of still air, wearing a necklace of frozen voices.", "Upiór ze stojącego powietrza, w naszyjniku z zamarzniętych głosów.") } },
      { title: t("A Song Returned", "Zwrócona pieśń"), text: t("Bring the freed words back to the village.", "Zanieś uwolnione słowa z powrotem do wioski."),
        talk: "end", nodes: {
          a: { say: t("He opens his mouth and, for the first time, says: \"Thank… you.\" Then he laughs, and laughs, and can't stop.", "Otwiera usta i po raz pierwszy mówi: „Dzię… kuję.” Potem się śmieje, i śmieje, i nie może przestać."),
            opts: [{ text: t("You're welcome.", "Nie ma za co."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_sealflute", name: t("Seal-Bone Flute", "Flet z kości foki"), cat: "keepsake", value: 800, weight: 0.2,
      desc: t("The Seal-Folk's thanks. Its one note makes cold things hesitate.", "Podziękowanie od Ludzi Fok. Jego jedyna nuta sprawia, że zimne istoty się wahają."),
      pfx: [["in", -0.06, { magic: 1 }]], on: [{ ev: "turn", ch: 0.12, do: { stagger: 1 } }] }],
    reward: { gold: 120, items: ["tk_sq_sealflute"], flag: "nc_song_sealfolk" },
  });

  // ---------------------------------------------------------------- #99 The Unmelting Candle
  NCSIDE.add("sq:farnorth:unmelting_candle", {
    region: "farnorth", level: 28, place: "Rime Landing",
    giver: t("Harbourmaster Eirik", "Kapitan portu Eirik"),
    name: t("The Unmelting Candle", "Nietopniejąca świeca"),
    surprise: "the candle frozen mid-flame on Candle Isle is the last lit hearth of a village that drowned; light it and the village's ghosts finish the dinner they were having",
    stages: [
      { title: t("A Flame That Doesn't Flicker", "Płomień, który nie migocze"), text: t("Sailors avoid Candle Isle. There's a flame on it that never moves.", "Marynarze omijają Wyspę Świecy. Pali się tam płomień, który się nie porusza."),
        talk: "start", nodes: {
          a: { say: t("A candle, frozen while burning. Touch it and your hand goes numb for a week. Bad luck, that island.", "Świeca, która zamarzła w trakcie palenia. Dotkniesz jej i ręka drętwieje na tydzień. Pechowa wyspa."),
            opts: [{ text: t("I'll take a look.", "Rzucę okiem."), adv: true }] },
        } },
      { title: t("Candle Isle", "Wyspa Świecy"), text: t("Row out to Candle Isle.", "Popłyń na Wyspę Świecy."), go: "Candle Isle" },
      { title: t("Light It Again", "Zapal ją ponownie"), text: t("The frozen flame waits.", "Zamrożony płomień czeka."),
        talk: "candle", at: "Candle Isle", who: { name: t("The frozen candle", "Zamarznięta świeca") }, nodes: {
          a: { say: t("The flame is perfectly still. Under the ice of the island, you see tables, plates, and people sitting very still too.", "Płomień jest idealnie nieruchomy. Pod lodem wyspy widać stoły, talerze i ludzi, którzy też siedzą bardzo nieruchomo."),
            opts: [
              { text: t("[Destruction] Melt the frost around the wick, slowly.", "[Zniszczenie] Powoli roztop szron wokół knota."), check: { skill: "Destruction", dc: 45 }, okFin: "lit", fail: "b" },
              { text: t("[Alchemy] Warm it with a fire-salt paste.", "[Alchemia] Ogrzej ją pastą z soli ognia."), check: { skill: "Alchemy", dc: 40 }, okFin: "lit", fail: "b" },
              { text: t("Leave the dead to their dinner.", "Zostaw zmarłych przy ich kolacji."), fin: "left" },
            ] },
          b: { say: t("The ice cracks the wrong way and the flame almost goes out. You stop just in time.", "Lód pęka w złą stronę i płomień prawie gaśnie. Przestajesz w ostatniej chwili."),
            opts: [{ text: t("Try once more, gently.", "Spróbuj jeszcze raz, delikatnie."), go: "again" }, { text: t("Leave it be.", "Zostaw to."), fin: "left" }] },
          again: { say: t("You cup your hands around the wick and breathe on it, slowly.", "Obejmujesz knot dłońmi i powoli na niego chuchasz."),
            opts: [
              { text: t("[Restoration] Warm it with your own life.", "[Przywracanie] Ogrzej go własnym życiem."), check: { skill: "Restoration", dc: 40 }, okFin: "lit", failFin: "left" },
              { text: t("Give up and row back.", "Odpuść i wiosłuj z powrotem."), fin: "left" },
            ] },
        } },
    ],
    trinkets: [{ id: "tk_sq_candle", name: t("The Unmelting Candle", "Nietopniejąca świeca"), cat: "artifact", value: 1500, weight: 0.5,
      desc: t("It burns and never gets shorter. Its warmth keeps you going when you should already be down.", "Pali się i nigdy nie robi się krótsza. Jej ciepło trzyma cię na nogach, kiedy już dawno {g:powinieneś|powinnaś} leżeć."),
      pfx: [["in", -0.08, { magic: 1 }]], on: [{ ev: "turn", ch: 0.2, do: { healPct: 0.05 } }] }],
    reward: { gold: 90 },
    ways: { lit: { items: ["tk_sq_candle"], flag: "nc_rem_candleisle" }, left: { gold: 50, xp: ["Restoration", 20] } },
  });

  // ---------------------------------------------------------------- #100 The Whale Graveyard
  NCSIDE.add("sq:farnorth:whale_graveyard", {
    region: "farnorth", level: 28, place: "Rime Landing",
    giver: t("Yrsa the boneworker", "Yrsa, rzemieślniczka kości"),
    name: t("The Whale Graveyard", "Cmentarzysko wielorybów"),
    surprise: "a hagraven has made a home inside a whale skull, but she isn't hunting: she's singing the whales to sleep, so the Hollow can't wake their bones",
    stages: [
      { title: t("Bone the Size of Towns", "Kości wielkie jak miasta"), text: t("A boneworker wants whalebone from the graveyard. Something lives in the biggest skull.", "Rzemieślniczka chce kości wieloryba z cmentarzyska. W największej czaszce coś mieszka."),
        talk: "start", nodes: {
          a: { say: t("A hagraven. In the skull. She screeches at anyone who comes near. Get rid of her, I'll make you something fine.", "Kruczyca. W czaszce. Wrzeszczy na każdego, kto podejdzie. Pozbądź się jej, zrobię ci coś pięknego."),
            opts: [{ text: t("I'll go.", "Pójdę."), adv: true }] },
        } },
      { title: t("The Singing Skull", "Śpiewająca czaszka"), text: t("Find the hagraven in the Whale Graveyard.", "Znajdź kruczycę na Cmentarzysku wielorybów."),
        talk: "hag", at: "The Whale Graveyard", who: { name: t("Grandmother Skaw, a hagraven", "Babka Skaw, kruczyca") }, nodes: {
          a: { say: t("Shh! You'll wake them. Every night I sing. If I stop, the grey thing makes their bones swim again.", "Ciii! Obudzisz je. Co noc śpiewam. Jak przestanę, to szare coś znowu każe ich kościom pływać."),
            opts: [
              { text: t("[Speech] Let me help you keep them asleep.", "[Retoryka] Pozwól, że pomogę ci je uśpić."), check: { skill: "Speech", dc: 45 }, ok: "b", fail: "c" },
              { text: t("The boneworker wants you gone.", "Rzemieślniczka chce, żebyś zniknął."), go: "c" },
            ] },
          b: { say: t("She blinks her black eyes. \"Then hunt the grey thing in the deep bones. Then nobody needs to sing.\"", "Mruga czarnymi oczami. „To wytrop szare coś w głębokich kościach. Wtedy nikt nie będzie musiał śpiewać.”"),
            opts: [{ text: t("Deal.", "Umowa."), adv: true }] },
          c: { say: t("She screeches, and deep in the graveyard, enormous bones start to move.", "Wrzeszczy, a w głębi cmentarzyska ogromne kości zaczynają się ruszać."),
            opts: [{ text: t("Too late now.", "Teraz już za późno."), adv: true }] },
        } },
      { title: t("The Deep Bones", "Głębokie kości"), text: t("Clear the Whale Graveyard of what wakes the bones.", "Oczyść Cmentarzysko wielorybów z tego, co budzi kości."), clear: "The Whale Graveyard",
        boss: { name: t("The Grey Tide", "Szary Przypływ"), hollow: "glutton", hp: 1.2, dmg: 0.92, text: t("A Hollow glutton has been gnawing the whale bones from the inside.", "Żarłok z Pustki obgryzał kości wielorybów od środka.") } },
      { title: t("Back to Yrsa", "Powrót do Yrsy"), text: t("Return to Rime Landing.", "Wróć do Lodowej Przystani."),
        talk: "end", nodes: {
          a: { say: t("The hagraven's still there? And singing? Well. If the bones stay still, I can carve them. Here.", "Kruczyca dalej tam jest? I śpiewa? No cóż. Jeśli kości będą leżeć spokojnie, mogę je rzeźbić. Masz."),
            opts: [{ text: t("Fine work.", "Piękna robota."), fin: "fight" }] },
        } },
    ],
    items: { nc_sq_whalebone_helm: { name: t("Whalebone Helm", "Hełm z kości wieloryba"), slot: "head", type: "heavy", armor: 24, weight: 4, value: 1000,
      desc: t("Carved from a whale the size of a town. You can hear the sea in it, very faintly.", "Wyrzeźbiony z wieloryba wielkiego jak miasto. Bardzo cicho słychać w nim morze.") } },
    reward: { gold: 100, items: ["nc_sq_whalebone_helm"] },
  });

  // ---------------------------------------------------------------- #101 Captain Never-Late (+ sequel)
  A("npc-sq-captain-frozen", "A ship's captain frozen upright at a lookout post, ice in his beard, eyes open, a pocket watch in his hand");
  NCSIDE.add("sq:farnorth:captain_never_late", {
    region: "farnorth", level: 28, place: "Captain's Vigil", art: "npc-sq-captain-frozen",
    giver: t("Captain Halvard Never-Late", "Kapitan Halvard Nigdy-Spóźniony"),
    name: t("Captain Never-Late", "Kapitan Nigdy-Spóźniony"),
    surprise: "he froze himself on purpose to wait for his love's ship; it's on its way, two hundred years late, and he's afraid she'll find him old",
    stages: [
      { title: t("A Man Made of Waiting", "Człowiek z czekania"), text: t("A captain stands frozen at a lookout. His lips still move.", "Kapitan stoi zamarznięty na punkcie obserwacyjnym. Wciąż poruszają mu się usta."),
        talk: "start", nodes: {
          a: { say: t("Don't thaw me. I'm waiting for the Sólrún. She promised. I'm never late, so I came early.", "Nie rozmrażaj mnie. Czekam na Sólrún. Obiecała. Nigdy się nie spóźniam, więc przyszedłem wcześniej."),
            opts: [
              { text: t("How long have you been waiting?", "Jak długo czekasz?"), go: "b" },
              { text: t("[Restoration] You're barely alive. Let me help.", "[Przywracanie] Ledwo żyjesz. Pozwól mi pomóc."), check: { skill: "Restoration", dc: 40 }, ok: "b", fail: "b" },
            ] },
          b: { say: t("What year is it? …Oh. Oh no. Could you go to the Icebreaker and look for her sail? Please.", "Który mamy rok? …O. O nie. Mógłbyś pójść do Lodołamacza i wypatrzyć jej żagiel? Proszę."),
            opts: [{ text: t("I'll look.", "Popatrzę."), adv: true }] },
        } },
      { title: t("A Sail on the Ice", "Żagiel na lodzie"), text: t("Look for the Sólrún from the Icebreaker.", "Wypatruj Sólrún z Lodołamacza."), go: "The Icebreaker" },
      { title: t("What You Saw", "Co widać"), text: t("Tell the captain what you saw.", "Powiedz kapitanowi, co zobaczyłeś."),
        talk: "end", nodes: {
          a: { say: t("Well? Is she coming?", "No i? Płynie?"),
            opts: [
              { text: t("A ship, stuck in the ice, far out. Moving. Slowly.", "Statek, uwięziony w lodzie, daleko. Płynie. Powoli."), fin: "truth" },
              { text: t("[Speech] She's coming. Stay as you are a little longer.", "[Retoryka] Płynie. Zostań taki, jaki jesteś, jeszcze trochę."), check: { skill: "Speech", dc: 40 }, okFin: "hope", failFin: "truth" },
            ] },
        } },
    ],
    reward: { gold: 80, xp: ["Speech", 30] },
    ways: { truth: { items: ["potion_health"] }, hope: { gold: 60 } },
  });
  NCSIDE.add("sq:farnorth:captain_arrives", {
    region: "farnorth", level: 28, place: "Captain's Vigil", art: "npc-sq-captain-frozen",
    after: { q: "sq:farnorth:captain_never_late", wait: 8 * 3600 },
    giver: t("Captain Halvard Never-Late", "Kapitan Halvard Nigdy-Spóźniony"),
    name: t("The Sólrún Arrives", "Sólrún przypływa"),
    surprise: "the Sólrún arrives crewed by a woman frozen the same way, for the same reason: she was waiting for him; you thaw them together",
    stages: [
      { title: t("A Ship in Sight", "Statek na horyzoncie"), text: t("A ship has reached Captain's Vigil, sheathed in ice.", "Do Wachty Kapitana dotarł statek pokryty lodem."),
        talk: "start", nodes: {
          a: { say: t("She's here. The Sólrún. But nobody's on deck but a woman standing very still. Just like me.", "Jest. Sólrún. Ale na pokładzie stoi tylko kobieta, bardzo nieruchomo. Tak jak ja."),
            opts: [
              { text: t("[Restoration] Thaw you both at once.", "[Przywracanie] Rozmroź was oboje naraz."), check: { skill: "Restoration", dc: 50 }, okFin: "together", fail: "b" },
              { text: t("[Destruction] A careful ring of fire around you both.", "[Zniszczenie] Ostrożny krąg ognia wokół was dwojga."), check: { skill: "Destruction", dc: 50 }, okFin: "together", fail: "b" },
              { text: t("Let the spring do it.", "Niech zrobi to wiosna."), go: "b" },
            ] },
          b: { say: t("You wait with them. Hours pass. Then, slowly, two frozen hands reach for each other across the rail.", "Czekasz z nimi. Mijają godziny. Potem powoli dwie zamarznięte dłonie sięgają do siebie ponad relingiem."),
            opts: [{ text: t("Never late.", "Nigdy spóźnieni."), fin: "waited" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_neverlate", name: t("Never-Late Watch", "Zegarek Nigdy-Spóźnionego"), cat: "keepsake", value: 1000, weight: 0.2,
      desc: t("A captain's pocket watch, stopped at the moment two people stopped waiting. You act a moment sooner.", "Kieszonkowy zegarek kapitana, zatrzymany w chwili, gdy dwoje ludzi przestało czekać. Działasz o chwilę wcześniej."),
      on: [{ ev: "turn", ch: 0.15, do: { ap: 1 } }] }],
    reward: { gold: 100, items: ["tk_sq_neverlate"] },
  });

  // ---------------------------------------------------------------- #102 Moment Thieves
  NCSIDE.add("sq:farnorth:moment_thieves", {
    region: "farnorth", level: 30, place: "Rimehaven",
    giver: t("Innkeeper Toril", "Karczmarka Toril"),
    name: t("Moment Thieves", "Złodzieje chwil"),
    surprise: "the guests keep living the same supper twice: tricksters from the Last Frost steal moments and sell them back; the only way to catch them is in a mirror, where they can't rewind",
    stages: [
      { title: t("Supper, Again", "Kolacja, znowu"), text: t("Rimehaven's inn keeps serving the same supper twice.", "Karczma w Szronowej Przystani ciągle podaje tę samą kolację dwa razy."),
        talk: "start", nodes: {
          a: { say: t("You've asked me that already. Twice. And I've answered twice. And the stew's gone twice. Somebody's stealing our evenings.", "Już mnie o to pytałeś. Dwa razy. I dwa razy odpowiedziałam. I gulasz zniknął dwa razy. Ktoś kradnie nam wieczory."),
            opts: [{ text: t("I'll catch them.", "Złapię ich."), adv: true }, { text: t("Have I asked you that already?", "Czy ja już cię o to {g:pytałem|pytałam}?"), go: "b" }] },
          b: { say: t("Yes.", "Tak."), opts: [{ text: t("…I'll catch them.", "…Złapię ich."), adv: true }] },
        } },
      { title: t("The Mirror Floes", "Lustrzane Kry"), text: t("Lure the thieves into the Mirror Floes, where reflections can't be rewound.", "Zwab złodziei do Lustrzanych Kier, gdzie odbić nie da się cofnąć."), clear: "Mirror Floes",
        boss: { name: t("Twice-Told", "Dwakroć Opowiedziany"), hollow: "moment_thief", hp: 1.4, text: t("A thief made of a moment you already lived. It knows what you'll do. It saw you do it.", "Złodziej z chwili, którą już przeżyłeś. Wie, co zrobisz. Widział, jak to robisz.") } },
      { title: t("A Single Supper", "Jedna kolacja"), text: t("Tell Toril the evenings are safe.", "Powiedz Toril, że wieczory są bezpieczne."),
        talk: "end", nodes: {
          a: { say: t("Stew's still here! Only once! Sit, eat. And take this, it fell out of one of them.", "Gulasz dalej jest! Tylko raz! Siadaj, jedz. I weź to, wypadło któremuś z nich."),
            opts: [{ text: t("Gladly. Once.", "Chętnie. Raz."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_momentglass", name: t("Moment Glass", "Szkło Chwili"), cat: "artifact", value: 1800, weight: 0.3,
      desc: t("A shard of mirror holding one stolen second. Sometimes, when you strike, it gives the second back.", "Odłamek lustra z jedną skradzioną sekundą. Czasem, kiedy uderzasz, oddaje tę sekundę."),
      on: [{ ev: "hit", ch: 0.12, do: { ap: 1 }, say: "The Moment Glass gives a second back." }, { ev: "kill", ch: 0.5, do: { sp: 15 } }] }],
    reward: { gold: 130, items: ["tk_sq_momentglass"] },
  });

  // ---------------------------------------------------------------- #103 The Ice Library
  NCSIDE.add("sq:farnorth:ice_library", {
    region: "farnorth", level: 30, place: "Rimehaven",
    giver: t("Scholar Thessaly", "Uczona Thessaly"),
    name: t("The Ice Library", "Lodowa Biblioteka"),
    surprise: "the icicles are sentences leaking from a white library far away; one of them is a page of a book about you, written before you were born",
    stages: [
      { title: t("Icicles That Read", "Sople, które się czyta"), text: t("A scholar studies icicles with words frozen inside them.", "Uczona bada sople z zamrożonymi w środku słowami."),
        talk: "start", nodes: {
          a: { say: t("Every icicle in that ruin is a sentence. Some are recipes. One is a lullaby. One is your name.", "Każdy sopel w tych ruinach to zdanie. Niektóre to przepisy. Jeden to kołysanka. Jeden to twoje imię."),
            opts: [{ text: t("My name?", "Moje imię?"), go: "b" }] },
          b: { say: t("Spelled right, too. Bring me the whole page. Carefully. Ice books bite.", "I to poprawnie napisane. Przynieś mi całą stronę. Ostrożnie. Lodowe książki gryzą."),
            opts: [{ text: t("On my way.", "Już idę."), adv: true }] },
        } },
      { title: t("The Frozen Stacks", "Zamarznięte regały"), text: t("Search the Ice Library for the page.", "Przeszukaj Lodową Bibliotekę w poszukiwaniu strony."), clear: "The Ice Library" },
      { title: t("A Page About You", "Strona o tobie"), text: t("Bring the page to Thessaly.", "Zanieś stronę Thessaly."),
        talk: "end", nodes: {
          a: { say: t("It's dated a thousand years ago. It says: \"…and the spark came north, and did not remember.\" That's all. The rest melted.", "Jest datowana tysiąc lat temu. Mówi: „…i iskra przyszła na północ, i nie pamiętała.” To wszystko. Reszta się stopiła."),
            opts: [
              { text: t("[Enchanting] Keep the rest from melting.", "[Zaklinanie] Nie pozwól, żeby reszta się stopiła."), check: { skill: "Enchanting", dc: 50 }, okFin: "kept", failFin: "melted" },
              { text: t("Let it melt. Some things should wait.", "Niech się stopi. Niektóre rzeczy powinny poczekać."), fin: "melted" },
            ] },
        } },
    ],
    reward: { gold: 120, xp: ["Enchanting", 30], flag: "nc_lore_icepage" },
    ways: { kept: { items: ["soul_gem_greater"] }, melted: { gold: 50 } },
  });
})();
