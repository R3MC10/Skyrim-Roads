/* nc_fac_guilds2.js: the rewritten guilds' questlines brought up to 8 quests each (CAMPAIGN2.md §8.1: 8–10). [OURS, HIDDEN]
   Four new quests per guild sit BETWEEN the third quest and the finale of nc_fac_guilds.js (the finale still makes you
   the guild's leader). NCFAC.quest appends to a line, so after registering we move each guild's finale to the end of its
   line again and re-chain the `after` links (NCFAC2.insertBefore). Same rules as the first batch: a surprise in every
   quest (`surprise`, never shown), several endings, named bosses through NCFAC.boss (+ NCBOSS phases), companions
   chiming in where one fits (stage `interject`), a closing scene for the big ones (`scene`, played by NCFAC2 when the
   quest ends), EN + PL written side by side. Only with CAMPAIGN2.on(S), like everything in the new campaign. */
(function () {
  if (typeof NCFAC === "undefined" || typeof NCSIDE === "undefined" || typeof NCFAC2 === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const o = (en, pl, x = {}) => ({ text: t(en, pl), ...x });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_fac_guilds2.js (faction quest talk portrait)" }); } catch (e) { /* list only */ } };
  const Q = NCFAC.quest;
  const KOD = t("Kodlak Whitemane, the Companions", "Kodlak Białogrzywy, Towarzysze");
  const EDDA = t("Master Edda Whitequill, the College", "Mistrzyni Edda Białopióra, Akademia");
  const NEVA = t("Neva Coldcoin, the Thieves Guild", "Neva Zimnomoneta, Gildia Złodziei");
  const VELKA = t("Velka the Quiet, the Dark Brotherhood", "Velka Cicha, Mroczne Bractwo");
  const ALDIS = t("Aldis Reedsong, the Bards College", "Aldis Trzcinowa Pieśń, Kolegium Bardów");

  // ================================================================ THE COMPANIONS
  A("npc-fac-farkas", "Farkas of the Companions, huge and gentle, holding a whelp's practice sword like it might break");
  const FARKAS = t("Farkas, the Companions", "Farkas, Towarzysze");
  Q("companions", "sq:companions:whelp_who_bit", {
    level: 15, place: "Whiterun", art: "npc-fac-farkas", giver: FARKAS,
    name: t("The Whelp Who Bit Back", "Szczeniak, który odgryzł"),
    surprise: "the laugh in the new whelp isn't eating her: it belongs to a lost hound pup that bit her by mistake, and it's using her voice to call its mother",
    stages: [
      { title: t("Laughing in Her Sleep", "Śmiech przez sen"), text: t("Farkas says Ragna, the newest whelp, bit a hound last night and hasn't stopped laughing.", "Farkas mówi, że Ragna, najmłodsza szczenięca, ugryzła wczoraj psa i od tamtej pory nie przestaje się śmiać."),
        talk: "start", nodes: {
          a: { say: t("Ragna bit a hound. Bit it. Now she laughs in her sleep like Aela did, and this morning she ran for the hills.", "Ragna ugryzła psa. Ugryzła go. Teraz śmieje się przez sen jak kiedyś Aela, a rano uciekła w góry."),
            opts: [o("Which way did she go?", "W którą stronę poszła?", { adv: true }), o("[Alchemy] Did anyone look at the bite?", "[Alchemia] Ktoś obejrzał to ugryzienie?", { check: { skill: "Alchemy", dc: 30 }, ok: "bite", fail: "way" })] },
          bite: { say: t("Clean. No rot, no fever. Whatever's in her didn't come through the teeth. It came through the laugh.", "Czyste. Bez zgnilizny, bez gorączki. Cokolwiek w niej siedzi, nie weszło przez zęby. Weszło przez śmiech."),
            opts: [o("Then I follow the laugh.", "To idę za śmiechem.", { adv: true })] },
          way: { say: t("Broken Fang Cave. She was laughing so loud the guards heard her from the walls.", "Do Jaskini Złamanego Kła. Śmiała się tak głośno, że strażnicy słyszeli ją z murów."),
            opts: [o("I'll bring her back.", "Przyprowadzę ją.", { adv: true })] },
        } },
      { title: t("Broken Fang Cave", "Jaskinia Złamanego Kła"), text: t("Find Ragna in Broken Fang Cave.", "Znajdź Ragnę w Jaskini Złamanego Kła."), clear: "Broken Fang Cave" },
      { title: t("Two Voices", "Dwa głosy"), text: t("Bring Ragna back to Jorrvaskr and decide what to do.", "Przyprowadź Ragnę do Jorrvaskr i zdecyduj, co dalej."),
        talk: "end", interject: { nc_saska: t("Saska: \"That's not her laugh. That's a puppy crying in a grown woman's throat.\"", "Saska: „To nie jej śmiech. To szczenię płacze w gardle dorosłej kobiety.”") }, nodes: {
          a: { say: t("Ragna sits by the fire with two voices: hers, tired, and a small one that giggles and whimpers. \"It's lost,\" she says. \"It wants its mother.\"", "Ragna siedzi przy ogniu i ma dwa głosy: swój, zmęczony, i drugi, mały, który chichocze i skomli. „Zgubiło się”, mówi. „Chce do mamy.”"),
            opts: [
              o("[Restoration] Let me draw it out of you, gently.", "[Przywracanie] Pozwól, że delikatnie to z ciebie wyciągnę.", { check: { skill: "Restoration", dc: 40 }, okFin: "cure", failFin: "circle" }),
              o("Then let it go home. Open the door at dusk and let it run.", "To niech wraca do domu. Otwórz drzwi o zmierzchu i pozwól mu pobiec.", { fin: "free" }),
              o("The Circle takes care of its own. Both of you.", "Krąg dba o swoich. O was oboje.", { fin: "circle" }) ] },
        } },
    ],
    reward: { gold: 180, xp: ["Restoration", 30] },
    ways: { cure: { items: ["nc_fac_quiet_muzzle"] }, free: { xp: ["Speechcraft", 30] }, circle: { gold: 120 } },
    items: { nc_fac_quiet_muzzle: { name: t("Ragna's Quiet Muzzle", "Cichy kaganiec Ragny"), slot: "misc", weight: 0.4, value: 380,
      desc: t("A whelp's leather muzzle she wore for a week out of shame. Nobody laughs near it, not even hounds.", "Skórzany kaganiec, który szczenięca nosiła przez tydzień ze wstydu. Nikt się przy nim nie śmieje, nawet psy.") } },
  });

  Q("companions", "sq:companions:shields_on_the_wall", {
    level: 16, place: "Whiterun", art: "npc-fac-kodlak", giver: KOD,
    name: t("Shields on the Wall", "Tarcze na ścianie"),
    surprise: "the hounds didn't steal the dead Companions' shields to taunt the Circle: they wore them as faces, walked into town as the dead, and the families followed them out into the hills",
    stages: [
      { title: t("Six Empty Hooks", "Sześć pustych haków"), text: t("Six shields of dead Companions are gone from Jorrvaskr's wall.", "Ze ściany Jorrvaskr zniknęło sześć tarcz poległych Towarzyszy."),
        talk: "start", nodes: {
          a: { say: t("Six hooks, six dead friends, no shields. And six widows and sons who stopped coming to dinner. I don't believe in coincidence.", "Sześć haków, sześciu martwych przyjaciół, zero tarcz. I sześć wdów i synów, którzy przestali przychodzić na kolację. Nie wierzę w przypadki."),
            opts: [o("Where were the families last seen?", "Gdzie ostatnio widziano te rodziny?", { adv: true }), o("[Sneak] I'll watch the gate tonight.", "[Skradanie] Popilnuję dziś bramy.", { check: { skill: "Sneak", dc: 30 }, ok: "gate", fail: "gate2" })] },
          gate: { say: t("At midnight a man walks out of the gate carrying Torvald's shield, with Torvald's walk. Torvald died four winters ago. His son walks after him, smiling.", "O północy przez bramę wychodzi mężczyzna z tarczą Torvalda i chodem Torvalda. Torvald zginął cztery zimy temu. Za nim idzie jego syn, uśmiechnięty."),
            opts: [o("Follow them.", "Idź za nimi.", { adv: true })] },
          gate2: { say: t("A guard tells you the families walked out together, singing. Toward Bonestrewn Crest.", "Strażnik mówi, że rodziny wyszły razem, śpiewając. W stronę Kostnicowego Szczytu."),
            opts: [o("Then that's where I go.", "To tam idę.", { adv: true })] },
        } },
      { title: t("Bonestrewn Crest", "Kostnicowy Szczyt"), text: t("Follow the families to Bonestrewn Crest.", "Idź za rodzinami na Kostnicowy Szczyt."), clear: "Bonestrewn Crest" },
      { title: t("Shields Without Faces", "Tarcze bez twarzy"), text: t("Bring the shields and the families home and tell Kodlak.", "Sprowadź tarcze i rodziny do domu i powiedz Kodlakowi."),
        talk: "end", nodes: {
          a: { say: t("The families are home, crying and cold and alive. The hounds wore our dead like masks, and their own children walked after them. What do we do with the shields now?", "Rodziny są w domu, zapłakane, zmarznięte i żywe. Psy nosiły naszych zmarłych jak maski, a ich własne dzieci szły za nimi. Co teraz zrobimy z tarczami?"),
            opts: [
              o("Hang them back. They were heroes, and they stay heroes.", "Powieś je z powrotem. Byli bohaterami i nimi zostaną.", { fin: "honor" }),
              o("Give them to the families. Let the dead be someone's, not something's.", "Oddaj je rodzinom. Niech zmarli należą do kogoś, nie do czegoś.", { fin: "families" }),
              o("Burn them. Nobody wears our dead again.", "Spal je. Nikt już nie założy naszych zmarłych.", { fin: "burn" }) ] },
        } },
    ],
    reward: { gold: 200, xp: ["Blocking", 40] },
    ways: { honor: { gold: 100 }, families: { xp: ["Speechcraft", 40] }, burn: { items: ["nc_fac_ashen_boss"] } },
    items: { nc_fac_ashen_boss: { name: t("Ash-Black Shield Boss", "Czarny od popiołu umbo"), slot: "misc", weight: 2, value: 420,
      desc: t("The iron boss of a burned shield. Still warm, and every hound in Whiterun hold gives it a wide berth.", "Żelazne umbo ze spalonej tarczy. Wciąż ciepłe, a każdy pies w twierdzy Biała Grań omija je szerokim łukiem.") } },
  });

  A("boss-fac-unsigned", "Hjalmund the Unsigned: a draugr in a founder's mail, jaw nailed shut with iron, buried standing up");
  NCFAC.boss("ncfb2_unsigned", { base: "deathlord", name: "Hjalmund the Unsigned", namePl: "Hjalmund Niepodpisany", health: 450, damage: 31, tags: ["undead", "elite"],
    text: "A draugr in a founder's mail turns to you. Its jaw is nailed shut. It still tries to say something." },
    { ep: ["The Sixth Founder"], th: [0.5], tele: [["slam"], ["doom", "slam"]],
      ph: [null, { fx: ["enrage"], say: "{0} tears the nails from its jaw and roars a name nobody kept" }] });
  Q("companions", "sq:companions:the_unsigned", {
    level: 17, place: "Whiterun", art: "npc-fac-kodlak", giver: KOD,
    name: t("The Unsigned", "Niepodpisany"),
    surprise: "the sixth founder never signed the hound's contract: he refused, and the other five buried him alive in Yngol Barrow so the Circle could be born clean",
    stages: [
      { title: t("Five Bites, Six Founders", "Pięć ugryzień, sześciu założycieli"), text: t("Kodlak counted the bite marks on the old collar again. Five. The Circle had six founders.", "Kodlak jeszcze raz policzył ślady zębów na starej obroży. Pięć. Krąg miał sześciu założycieli."),
        talk: "start", nodes: {
          a: { say: t("Six names on the hearthstone. Five sets of teeth on the collar. Somebody didn't sign. The old songs say Hjalmund went north to Yngol Barrow and never came back.", "Sześć imion na kamieniu paleniska. Pięć kompletów zębów na obroży. Ktoś się nie podpisał. Stare pieśni mówią, że Hjalmund poszedł na północ, do Kurhanu Yngola, i nigdy nie wrócił."),
            opts: [o("Then I'll ask him why.", "To zapytam go dlaczego.", { adv: true }), o("[Speech] Are you sure you want the answer?", "[Retoryka] Na pewno chcesz znać odpowiedź?", { check: { skill: "Speech", dc: 35 }, ok: "sure", fail: "go" })] },
          sure: { say: t("No. That's how I know I need it.", "Nie. Właśnie dlatego wiem, że jej potrzebuję."), opts: [o("Yngol Barrow, then.", "Zatem Kurhan Yngola.", { adv: true })] },
          go: { say: t("Don't argue with an old man on a cold morning. Go.", "Nie kłóć się ze starym człowiekiem w zimny poranek. Idź."), opts: [o("Going.", "Idę.", { adv: true })] },
        } },
      { title: t("Buried Standing", "Pochowany na stojąco"), text: t("Find Hjalmund in Yngol Barrow.", "Odnajdź Hjalmunda w Kurhanie Yngola."), clear: "Yngol Barrow", boss: "ncfb2_unsigned" },
      { title: t("A Name for the Stone", "Imię dla kamienia"), text: t("Tell Kodlak what Hjalmund was.", "Powiedz Kodlakowi, kim był Hjalmund."),
        talk: "end", interject: { nc_torb: t("Torbjorn: \"Buried alive for saying no. That's the most honest thing I've heard about any hall.\"", "Torbjorn: „Pogrzebany żywcem za to, że powiedział nie. Najszczersza rzecz, jaką słyszałem o jakiejkolwiek sali.”") }, nodes: {
          a: { say: t("He was nailed shut, you say. Buried standing. Because he said no to the hound. Our honour is built on a man who had more of it than all of us.", "Mówisz, że miał zabite usta. Pochowany na stojąco. Bo odmówił psu. Nasz honor stoi na człowieku, który miał go więcej niż my wszyscy."),
            opts: [
              o("Carve his name on the hearthstone, first of the six.", "Wyryj jego imię na kamieniu paleniska, pierwsze z sześciu.", { fin: "honor" }),
              o("Keep the secret. The whelps need something clean to believe in.", "Zachowaj tajemnicę. Szczenięta potrzebują czegoś czystego, w co mogą wierzyć.", { fin: "secret" }) ] },
        } },
    ],
    scene: { paint: "hall", pan: "in", lines: [t("Kodlak carves a sixth name above the five, slowly, so the chisel won't slip.", "Kodlak powoli wyrywa szóste imię nad pięcioma, żeby dłuto się nie omsknęło."), t("Nobody in Jorrvaskr laughs that night. Not even the hounds in the hills.", "Tej nocy nikt w Jorrvaskr się nie śmieje. Nawet psy na wzgórzach.")] },
    reward: { gold: 260, xp: ["Two-Handed", 50] },
    ways: { honor: { items: ["nc_fac_unsigned_nail"] }, secret: { gold: 160 } },
    items: { nc_fac_unsigned_nail: { name: t("Hjalmund's Jaw-Nail", "Gwóźdź ze szczęki Hjalmunda"), slot: "misc", weight: 0.2, value: 700, unique: true,
      desc: t("A long iron nail, bent from a jaw that kept trying to speak. Kodlak says it belongs to whoever keeps saying no.", "Długi żelazny gwóźdź, wygięty przez szczękę, która wciąż próbowała mówić. Kodlak twierdzi, że należy do każdego, kto wciąż mówi „nie”.") } },
  });

  Q("companions", "sq:companions:hunt_without_blood", {
    level: 18, place: "Whiterun", art: "npc-fac-kodlak", giver: KOD,
    name: t("A Hunt Without Blood", "Łowy bez krwi"),
    surprise: "the old man who swore the Circle off the beast for a moon breaks first, and not from hunger: he's been sneaking out to guard the Pack-Mother's newborn pups, because he couldn't kill them",
    stages: [
      { title: t("One Moon", "Jeden księżyc"), text: t("Kodlak asks the Circle, and you, to go one moon without the beast to starve the hounds' bond.", "Kodlak prosi Krąg, i ciebie, o jeden księżyc bez bestii, żeby zagłodzić więź z psami."),
        talk: "start", nodes: {
          a: { say: t("One moon. No claws, no howling, no blood. If the hounds feed on the beast in us, we starve them. Will you hunt with plain steel beside me?", "Jeden księżyc. Bez pazurów, bez wycia, bez krwi. Jeśli psy karmią się bestią w nas, to je zagłodzimy. Zapolujesz ze mną zwykłą stalą?"),
            opts: [o("Plain steel it is.", "Niech będzie zwykła stal.", { adv: true })] },
        } },
      { title: t("The Long Moon", "Długi księżyc"), text: t("Keep the oath while the moon turns.", "Dotrzymaj przysięgi, póki księżyc się obraca."), wait: 1800 },
      { title: t("Empty Bed", "Puste łóżko"), text: t("Kodlak's bed is empty three nights running. His tracks lead to the Western Watchtower.", "Łóżko Kodlaka stoi puste trzecią noc z rzędu. Jego ślady prowadzą do Zachodniej Iglicy."), go: "Western Watchtower" },
      { title: t("The Litter", "Miot"), text: t("Find out what Kodlak is doing at the Watchtower.", "Dowiedz się, co Kodlak robi przy Strażnicy."),
        talk: "pups", at: "Western Watchtower", who: { name: KOD },
        interject: { nc_brenna: t("Brenna: \"Gate-spawn or not, those are babies. Look at their feet. Too big for them.\"", "Brenna: „Pomiot wyrw czy nie, to są maluchy. Spójrz na ich łapy. Za duże na nie.”") }, nodes: {
          a: { say: t("Five pups under the old stones, grinning porcelain faces, eyes not open yet. \"I came to kill them. Every night I come to kill them,\" Kodlak says. \"Every night I sit down instead.\"", "Pod starymi kamieniami pięć szczeniąt z porcelanowymi uśmiechami i jeszcze zamkniętymi oczami. „Przyszedłem je zabić. Co noc przychodzę je zabić”, mówi Kodlak. „I co noc zamiast tego siadam.”"),
            opts: [
              o("Then we keep them secret, and we keep them fed. On venison.", "To trzymajmy je w tajemnicy i karmmy. Dziczyzną.", { fin: "mercy" }),
              o("The Lodge at Kynesgrove knows what to do with young monsters.", "Loża w Kynesgrove wie, co robić z młodymi potworami.", { fin: "lodge" }),
              o("[Speech] You know what they grow into. Let me do it so you don't have to.", "[Retoryka] Wiesz, w co wyrosną. Pozwól, że zrobię to za ciebie.", { check: { skill: "Speech", dc: 45 }, okFin: "fight", failFin: "mercy" }) ] },
        } },
    ],
    reward: { gold: 220, xp: ["Archery", 40] },
    ways: { mercy: { xp: ["Speechcraft", 40] }, lodge: { gold: 200 }, fight: { items: ["nc_fac_pup_tooth"] } },
    items: { nc_fac_pup_tooth: { name: t("A Milk Tooth That Grins", "Mleczny ząb, który się szczerzy"), slot: "misc", weight: 0.1, value: 300,
      desc: t("A pup's first tooth, porcelain-white. Kodlak won't look at it, and won't let you throw it away.", "Pierwszy ząb szczenięcia, biały jak porcelana. Kodlak nie chce na niego patrzeć i nie pozwala go wyrzucić.") } },
  });
  NCFAC2.insertBefore("companions", "sq:companions:laughing_pack", ["sq:companions:whelp_who_bit", "sq:companions:shields_on_the_wall", "sq:companions:the_unsigned", "sq:companions:hunt_without_blood"]);

  // ================================================================ THE COLLEGE OF WINTERHOLD
  A("npc-fac-tolfdir", "Old Tolfdir with three pairs of spectacles on his forehead, holding a book that is clearly holding him back");
  const TOLF = t("Tolfdir, the College", "Tolfdir, Akademia");
  Q("college", "sq:college:footnote_that_bites", {
    level: 15, place: "Winterhold", art: "npc-fac-tolfdir", giver: TOLF,
    name: t("The Footnote That Bites", "Przypis, który gryzie"),
    surprise: "the tiny footnote eating students' sentences is the only surviving line of the erased seventh founder, starving, and it eats words because it has none of its own",
    stages: [
      { title: t("Half a Lecture", "Pół wykładu"), text: t("Tolfdir's students keep losing the ends of their sentences mid-word.", "Studenci Tolfdira tracą końcówki zdań w połowie słowa."),
        talk: "start", nodes: {
          a: { say: t("Brelyna said \"I think the answer is\" and then nothing, for an hour. I found a footnote on her desk that wasn't there yesterday. It was… chewing.", "Brelyna powiedziała „Wydaje mi się, że odpowiedź to” i potem nic, przez godzinę. Na jej biurku znalazłem przypis, którego wczoraj nie było. On… przeżuwał."),
            opts: [o("Let me see the book.", "Pokaż mi tę książkę.", { adv: true }), o("[Illusion] Words can be lured. Bait it.", "[Iluzja] Słowa da się zwabić. Zastawmy przynętę.", { check: { skill: "Illusion", dc: 35 }, okTo: 2, failAdv: true })] },
        } },
      { title: t("Hob's Fall Cave", "Jaskinia Hoba"), text: t("The footnote fled into a book a student lent a hermit. Find it in Hob's Fall Cave.", "Przypis uciekł do książki, którą student pożyczył pustelnikowi. Znajdź ją w Jaskini Hoba."), clear: "Hob's Fall Cave" },
      { title: t("What It Was Saying", "Co próbował powiedzieć"), text: t("Bring the footnote back to Tolfdir.", "Zanieś przypis Tolfdirowi."),
        talk: "end", nodes: {
          a: { say: t("Under the glass it whispers the same three words over and over, stolen from a dozen students: \"remember… my… n-\". It never gets further. Tolfdir takes off all three pairs of spectacles.", "Pod szkłem w kółko szepcze te same trzy słowa, ukradzione tuzinowi studentów: „pamiętajcie… moje… i-”. Nigdy nie dochodzi dalej. Tolfdir zdejmuje wszystkie trzy pary okularów."),
            opts: [
              o("Feed it. Read it a whole book, every night.", "Nakarm go. Czytaj mu co noc całą książkę.", { fin: "feed" }),
              o("[Enchanting] Bind it into a quill. Let it write instead of eat.", "[Zaklinanie] Zamknij go w piórze. Niech pisze, zamiast jeść.", { check: { skill: "Enchanting", dc: 40 }, okFin: "quill", failFin: "feed" }),
              o("Burn the page. Students first.", "Spal stronę. Najpierw studenci.", { fin: "burn" }) ] },
        } },
    ],
    reward: { gold: 180, xp: ["Illusion", 35] },
    ways: { feed: { xp: ["Speechcraft", 30] }, quill: { items: ["nc_fac_hungry_quill"] }, burn: { gold: 120 } },
    items: { nc_fac_hungry_quill: { name: t("The Hungry Quill", "Głodne pióro"), slot: "misc", weight: 0.1, value: 650, unique: true,
      desc: t("It writes by itself when nobody is looking: half-sentences, always about a woman by a fire. It never runs out of ink, only of words.", "Pisze samo, gdy nikt nie patrzy: półzdania, zawsze o kobiecie przy ogniu. Nigdy nie kończy mu się atrament, tylko słowa.") } },
  });

  Q("college", "sq:college:the_exam_nobody_set", {
    level: 16, place: "Winterhold", art: "npc-fac-edda", giver: EDDA,
    name: t("The Exam Nobody Set", "Egzamin, którego nikt nie zadał"),
    surprise: "the impossible exam paper that appeared on every desk was set by the College itself, three hundred years ago, for the day its books started going blank: the questions are the instructions",
    stages: [
      { title: t("Question One", "Pytanie pierwsze"), text: t("Every desk in the College has the same exam paper on it. Nobody set it.", "Na każdym biurku w Akademii leży ta sama kartka egzaminacyjna. Nikt jej nie zadał."),
        talk: "start", nodes: {
          a: { say: t("\"Question one: when the shelves fall silent, where does the fire sleep?\" The ink is three centuries old. The paper is from yesterday. I hate it.", "„Pytanie pierwsze: gdy półki milkną, gdzie śpi ogień?” Atrament ma trzy wieki. Papier jest wczorajszy. Nienawidzę tego."),
            opts: [o("Then let's answer it.", "To na nie odpowiedzmy.", { adv: true }), o("[Alteration] The paper's been charmed to age backwards.", "[Przemiana] Ten papier zaczarowano, żeby starzał się wstecz.", { check: { skill: "Alteration", dc: 35 }, ok: "aged", fail: "go" })] },
          aged: { say: t("So it was written for now. By someone then. Fine. Question one says the fire sleeps where the College drowned. The old city. Under the sea cliffs.", "Czyli napisano go na teraz. Ktoś wtedy. Dobrze. Pytanie pierwsze mówi, że ogień śpi tam, gdzie Akademia utonęła. Stare miasto. Pod klifami."),
            opts: [o("The Drowned Stacks. I'm going.", "Zatopione Regały. Idę.", { adv: true })] },
          go: { say: t("Don't be clever at me before breakfast. Just go and find out where a fire sleeps.", "Nie mądrz się przy mnie przed śniadaniem. Po prostu idź i sprawdź, gdzie śpi ogień."), opts: [o("Fine.", "Dobrze.", { adv: true })] },
        } },
      { title: t("Where the Fire Sleeps", "Gdzie śpi ogień"), text: t("Answer question one: search the sea caves at Yngvild.", "Pierwsze pytanie: przeszukaj morskie jaskinie Yngvildu."), clear: "Yngvild" },
      { title: t("Marking the Paper", "Ocena"), text: t("Bring Edda what was hidden in Yngvild.", "Przynieś Eddzie to, co było ukryte w Yngvildzie."),
        talk: "end", nodes: {
          a: { say: t("A cold brazier, carved with the College seal and a seventh name I can't read. The exam's next question appeared the moment you set it down. It just says: \"Light it.\"", "Zimny kosz na żar z pieczęcią Akademii i siódmym imieniem, którego nie potrafię odczytać. Następne pytanie pojawiło się, gdy tylko go postawiłeś. Brzmi po prostu: „Rozpal go.”"),
            opts: [
              o("Light it in the Hall of Elements, for everyone.", "Rozpal go w Sali Żywiołów, dla wszystkich.", { fin: "light" }),
              o("Hand in the paper unanswered. Some exams are traps.", "Oddaj kartkę bez odpowiedzi. Niektóre egzaminy to pułapki.", { fin: "refuse" }) ] },
        } },
    ],
    reward: { gold: 220, xp: ["Alteration", 40] },
    ways: { light: { items: ["nc_fac_exam_paper"] }, refuse: { gold: 150 } },
    items: { nc_fac_exam_paper: { name: t("An Exam With Your Handwriting", "Egzamin z twoim charakterem pisma"), slot: "misc", weight: 0.1, value: 400,
      desc: t("Every answer is filled in, in your hand, three hundred years old. You get full marks. You don't remember sitting it.", "Wszystkie odpowiedzi są wypełnione twoim pismem sprzed trzystu lat. Dostajesz maksimum punktów. Nie pamiętasz, żebyś to pisał.") } },
  });

  A("boss-fac-inkwight", "The Ink-Wight: a lich made of spilled ink, pages for skin, a mouth full of crossed-out words");
  NCFAC.boss("ncfb2_inkwight", { base: "lich", name: "The Ink-Wight", namePl: "Atramentowy Upiór", health: 360, damage: 26, tags: ["undead", "hollow", "elite"],
    text: "Ink climbs off the walls and stands up. Where its face should be, a sentence crosses itself out." },
    { ep: ["Corrector of the Unwritten"], th: [0.66, 0.33], tele: [["slam"], ["unwrite", "slam"], ["doom"]],
      ph: [null, { fx: ["veil"], say: "{0} blots out the page between you" }, { fx: ["adds"], say: "{0} spills, and the stains stand up", add: "Inkling", adds: 2 }] });
  Q("college", "sq:college:the_corrector", {
    level: 17, place: "Winterhold", art: "npc-fac-edda", giver: EDDA,
    name: t("The Corrector", "Korektor"),
    surprise: "the thing crossing out the College's books doesn't erase knowledge: it 'corrects' it, and every correction rewrites a little of Winterhold's history into a world where the College was never built",
    stages: [
      { title: t("Red Ink", "Czerwony atrament"), text: t("Corrections in red ink are spreading through the College library.", "Poprawki czerwonym atramentem rozlewają się po bibliotece Akademii."),
        talk: "start", nodes: {
          a: { say: t("Every book has corrections now. Small ones. \"College\" crossed out, \"ruin\" written above. Urag says the shelves are lighter every morning.", "Każda książka ma teraz poprawki. Drobne. „Akademia” skreślona, nad spodem dopisane „ruina”. Urag mówi, że półki co rano są lżejsze."),
            opts: [o("Who's holding the pen?", "Kto trzyma pióro?", { adv: true })] },
        } },
      { title: t("Snow Veil Sanctum", "Sanktuarium Szronowego Całunu"), text: t("The red ink trails to Snow Veil Sanctum. Find the corrector.", "Czerwony atrament prowadzi do Sanktuarium Szronowego Całunu. Znajdź korektora."), clear: "Snow Veil Sanctum", boss: "ncfb2_inkwight" },
      { title: t("Stet", "Stet"), text: t("Tell Edda the corrector is gone.", "Powiedz Eddzie, że korektora już nie ma."),
        talk: "end", nodes: {
          a: { say: t("The red ink is fading. Some books kept a scar: a crossed-out line nobody can read. Urag wants them restored. I want them kept as a warning.", "Czerwony atrament blednie. Niektóre książki mają bliznę: skreśloną linijkę, której nikt nie odczyta. Urag chce je odnowić. Ja chcę je zostawić jako ostrzeżenie."),
            opts: [
              o("[Enchanting] Restore them. Every line.", "[Zaklinanie] Odnów je. Każdą linijkę.", { check: { skill: "Enchanting", dc: 45 }, okFin: "restore", failFin: "scar" }),
              o("Keep the scars. Write 'stet' in the margin: let it stand.", "Zostaw blizny. Dopisz na marginesie „stet”: niech zostanie.", { fin: "scar" }) ] },
        } },
    ],
    scene: { paint: "night", pan: "out", lines: [t("In the Arcanaeum, a hundred red corrections fade at once, like breath on cold glass.", "W Arcanaeum sto czerwonych poprawek blednie naraz, jak oddech na zimnej szybie."), t("Somewhere a pen snaps. The College is still standing. For now, that's the whole answer.", "Gdzieś łamie się pióro. Akademia wciąż stoi. Na razie to cała odpowiedź.")] },
    reward: { gold: 280, xp: ["Destruction", 50] },
    ways: { restore: { xp: ["Enchanting", 40] }, scar: { items: ["tk_fac_stet_ring"] } },
    trinkets: [{ id: "tk_fac_stet_ring", name: t("Ring of Stet", "Pierścień Stet"), cat: "keepsake", value: 800, weight: 0.1,
      desc: t("A plain silver band stamped STET: let it stand. Things that try to unmake you slip off it.", "Zwykła srebrna obrączka z napisem STET: niech zostanie. Co próbuje cię wymazać, ześlizguje się z niej."),
      pfx: [["in", -0.06, { tag: ["hollow"] }]], on: [{ ev: "turn", ch: 0.2, do: { mp: 10 }, say: "it stands" }] }],
  });

  Q("college", "sq:college:apprentice_strike", {
    level: 18, place: "Winterhold", art: "npc-fac-tolfdir", giver: TOLF,
    name: t("The Apprentices' Strike", "Strajk uczniów"),
    surprise: "the apprentices aren't striking over wages or rooms: they're refusing to read aloud, because every spell read aloud in the College now feeds the shelf that's swallowing their names",
    stages: [
      { title: t("No More Reading", "Koniec z czytaniem"), text: t("The College apprentices have stopped reading aloud. All of them.", "Uczniowie Akademii przestali czytać na głos. Wszyscy."),
        talk: "start", nodes: {
          a: { say: t("A strike. In my day we struck for warmer blankets. They've written their demands on a slate and won't say a word. Go and talk to them, would you? You're less… old.", "Strajk. Za moich czasów strajkowało się o cieplejsze koce. Napisali żądania na tabliczce i nie mówią ani słowa. Porozmawiasz z nimi? Jesteś mniej… {g:stary|stara}."),
            opts: [o("I'll talk to them.", "Porozmawiam z nimi.", { adv: true })] },
        } },
      { title: t("The Slate", "Tabliczka"), text: t("Talk to the striking apprentices.", "Porozmawiaj ze strajkującymi uczniami."),
        talk: "slate", at: "Winterhold", who: { name: t("A striking apprentice (writing on a slate)", "Strajkujący uczeń (pisze na tabliczce)") }, nodes: {
          a: { say: t("Chalk squeaks: EVERY TIME WE READ, A NAME GOES. JORDIS IS GONE FROM THE REGISTER. NOBODY REMEMBERS JORDIS. WE DO. WE WROTE IT DOWN.", "Kreda skrzypi: ZA KAŻDYM CZYTANIEM ZNIKA IMIĘ. JORDIS ZNIKNĘŁA Z REJESTRU. NIKT NIE PAMIĘTA JORDIS. MY TAK. ZAPISALIŚMY."),
            opts: [
              o("Then we find where the names go. Hold the strike.", "To znajdźmy, dokąd idą imiona. Trzymajcie strajk.", { adv: true }),
              o("[Speech] Strikes don't stop shelves. Come back to class and help me.", "[Retoryka] Strajki nie zatrzymują półek. Wróćcie na zajęcia i pomóżcie mi.", { check: { skill: "Speech", dc: 40 }, okAdv: true, failFin: "strike" }) ] },
        } },
      { title: t("Where Names Go", "Dokąd idą imiona"), text: t("Follow the lost names to the drowned old College at Bleakcoast Cave.", "Idź za zgubionymi imionami do zatopionego starego Akademii w Jaskini na Szarym Brzegu."), clear: "Bleakcoast Cave" },
      { title: t("Jordis", "Jordis"), text: t("Tell Tolfdir what you found.", "Powiedz Tolfdirowi, co znalazłeś."),
        talk: "end", nodes: {
          a: { say: t("A girl asleep in the sea cave, wrapped in pages of her own name. Jordis. She's in the infirmary, and the register has her back. The apprentices are reading again. Quietly.", "W morskiej jaskini spała dziewczyna owinięta kartkami z własnym imieniem. Jordis. Leży w lecznicy, a rejestr znów ją ma. Uczniowie znowu czytają. Po cichu."),
            opts: [
              o("Make it a rule: names are read aloud at every meal.", "Niech to będzie zasada: imiona czyta się na głos przy każdym posiłku.", { fin: "names" }),
              o("Give the apprentices a vote in the College. They earned it.", "Daj uczniom głos w Akademii. Zasłużyli.", { fin: "vote" }) ] },
        } },
    ],
    reward: { gold: 240, xp: ["Speechcraft", 40] },
    ways: { names: { xp: ["Restoration", 30] }, vote: { gold: 160 }, strike: { gold: 80 } },
  });
  NCFAC2.insertBefore("college", "sq:college:seal_the_shelf", ["sq:college:footnote_that_bites", "sq:college:the_exam_nobody_set", "sq:college:the_corrector", "sq:college:apprentice_strike"]);

  // ================================================================ THE THIEVES GUILD
  A("npc-fac-vekel", "Vekel the Man behind the Ragged Flagon's bar, polishing a mug that has never been clean");
  const VEKEL = t("Vekel the Man, the Ragged Flagon", "Vekel Człowiek, Pęknięty Kufel");
  Q("thieves", "sq:thieves:honest_fence", {
    level: 15, place: "Riften", art: "npc-fac-vekel", giver: VEKEL,
    name: t("The Honest Fence", "Uczciwy paser"),
    surprise: "the new fence paying double for stolen goods isn't a rival: he's the Burning Want's buyer, and every item sold to him makes its old owner want it back so badly they'd kill for it",
    stages: [
      { title: t("Double Price", "Podwójna cena"), text: t("A new fence in Riften pays double. The Guild's business is drying up.", "Nowy paser w Riften płaci podwójnie. Interesy Gildii wysychają."),
        talk: "start", nodes: {
          a: { say: t("New fence on the docks. Pays double, asks nothing, smiles too much. Half our lads sell to him now. The other half are sharpening knives. Find out who he is.", "Nowy paser w dokach. Płaci podwójnie, o nic nie pyta, za dużo się uśmiecha. Połowa naszych mu sprzedaje. Druga połowa ostrzy noże. Dowiedz się, kim jest."),
            opts: [o("I'll sell him something and watch.", "Sprzedam mu coś i popatrzę.", { adv: true }), o("[Streetwise] Who's buying from him?", "[Znajomość ulicy] Kto od niego kupuje?", { check: { skill: "Streetwise", dc: 30 }, ok: "buyers", fail: "sell" })] },
          buyers: { say: t("Nobody. He never sells. He just keeps buying, and the people he bought from walk around the market with empty hands, staring at stalls.", "Nikt. On nigdy nie sprzedaje. Tylko kupuje, a ci, od których kupił, chodzą po targu z pustymi rękami i gapią się na stragany."),
            opts: [o("Then let's see where it all goes.", "To zobaczmy, dokąd to wszystko trafia.", { adv: true })] },
          sell: { say: t("Then sell him something cheap and follow the coin.", "To sprzedaj mu coś taniego i idź za monetą."), opts: [o("Right.", "Jasne.", { adv: true })] },
        } },
      { title: t("Honeystrand Cave", "Jaskinia Miodowej Nici"), text: t("The fence's crates go to Honeystrand Cave. Get inside.", "Skrzynie pasera trafiają do Jaskini Miodowej Nici. Wejdź do środka."), clear: "Honeystrand Cave" },
      { title: t("The Want Pile", "Stos pragnień"), text: t("Tell Vekel what's in the cave.", "Powiedz Vekelowi, co jest w jaskini."),
        talk: "end", nodes: {
          a: { say: t("A pile of stolen trinkets, all warm, and a buyer who wasn't there when you swung. And the old owners? Three of them broke into the cave last night to get their things back. With hatchets.", "Stos kradzionych drobiazgów, wszystkie ciepłe, i kupiec, którego nie było, gdy się zamachnąłeś. A dawni właściciele? Trzech z nich włamało się wczoraj do jaskini po swoje rzeczy. Z toporkami."),
            opts: [
              o("Give it all back to the owners. Quietly, through windows.", "Oddaj wszystko właścicielom. Po cichu, przez okna.", { fin: "sneak" }),
              o("Sink it in the lake. Nobody should want anything that much.", "Utop to w jeziorze. Nikt nie powinien niczego tak bardzo pragnąć.", { fin: "sink" }),
              o("[Pickpocket] Keep the best piece. The Guild's still the Guild.", "[Kieszonkowstwo] Zatrzymaj najlepszy kawałek. Gildia to dalej Gildia.", { check: { skill: "Pickpocket", dc: 40 }, okFin: "keep", failFin: "sink" }) ] },
        } },
    ],
    reward: { gold: 200, xp: ["Sneak", 35] },
    ways: { sneak: { xp: ["Sneak", 30] }, sink: { gold: 150 }, keep: { items: ["nc_fac_warm_locket"] } },
    items: { nc_fac_warm_locket: { name: t("A Locket You Want Too Much", "Medalion, którego za bardzo pragniesz"), slot: "misc", weight: 0.1, value: 1200,
      desc: t("Gold, warm, empty. Merchants offer you anything for it and you say no every time, and you don't know why.", "Złoty, ciepły, pusty. Kupcy dają za niego wszystko, a ty za każdym razem odmawiasz i nie wiesz czemu.") } },
  });

  Q("thieves", "sq:thieves:the_lock_that_listens", {
    level: 16, place: "Riften", art: "npc-fac-neva", giver: NEVA,
    name: t("The Lock That Listens", "Zamek, który słucha"),
    surprise: "the unpickable lock on Mistveil Keep's new vault isn't a Dwemer device: it's a Smiler's ear sewn into iron, and it opens for anyone who tells it a secret it doesn't already know",
    stages: [
      { title: t("A Vault With an Ear", "Skarbiec z uchem"), text: t("Neva wants Mistveil Keep's new vault. Nobody can pick its lock.", "Neva chce dostać się do nowego skarbca w Twierdzy Mglistego Płaszcza. Nikt nie potrafi otworzyć jego zamka."),
        talk: "start", nodes: {
          a: { say: t("Three of my best broke their picks on it. Vex says the lock sighed at her. Locks don't sigh. Go and make it sigh at you.", "Trójka moich najlepszych połamała na nim wytrychy. Vex mówi, że zamek do niej westchnął. Zamki nie wzdychają. Idź i spraw, żeby westchnął do ciebie."),
            opts: [o("On my way.", "Już idę.", { adv: true })] },
        } },
      { title: t("The Sighing Lock", "Wzdychający zamek"), text: t("Get to the vault in Mistveil Keep at night.", "Dostań się nocą do skarbca w Twierdzy Mglistego Płaszcza."),
        talk: "lock", at: "Riften", who: { name: t("The vault lock", "Zamek skarbca") }, nodes: {
          a: { say: t("Close up, the keyhole is warm and the iron around it is shaped like an ear. When you lean in, it whispers: \"Tell me something nobody knows.\"", "Z bliska dziurka od klucza jest ciepła, a żelazo wokół ma kształt ucha. Gdy się nachylasz, szepcze: „Powiedz mi coś, czego nikt nie wie.”"),
            opts: [
              o("Tell it a secret of your own.", "Powiedz mu własny sekret.", { go: "secret" }),
              o("[Lockpicking] Ignore it and pick the thing.", "[Otwieranie zamków] Zignoruj go i otwórz wytrychem.", { check: { skill: "Lockpicking", dc: 50 }, okAdv: true, failTo: 2 }),
              o("Tell it a lie.", "Okłam go.", { to: 2 }) ] },
          secret: { say: t("You whisper something you've never said out loud. The lock sighs, satisfied, and clicks open. Somewhere in Riften, a stranger now knows it too.", "Szepczesz coś, czego nigdy nie powiedziałeś na głos. Zamek wzdycha z zadowoleniem i odskakuje. Gdzieś w Riften obcy człowiek też już to wie."),
            opts: [o("Go in.", "Wejdź.", { adv: true })] },
        } },
      { title: t("The Real Vault", "Prawdziwy skarbiec"), text: t("The lock screamed. Fight your way out through the tunnels at Broken Helm Hollow.", "Zamek krzyknął. Przebij się przez tunele w Jarze Strzaskanego Hełmu."), clear: "Broken Helm Hollow" },
      { title: t("Whose Secrets", "Czyje sekrety"), text: t("Report to Neva.", "Zdaj raport Nevie."),
        talk: "end", nodes: {
          a: { say: t("No gold in the vault, you say? Just paper. Hundreds of secrets, written down, the steward's, the jarl's, mine. Everyone who ever whispered to that lock.", "W skarbcu nie było złota, mówisz? Tylko papiery. Setki sekretów, spisanych, zarządcy, jarla, moje. Każdego, kto kiedykolwiek szepnął do tego zamka."),
            opts: [
              o("Burn them. All of them, yours too.", "Spal je. Wszystkie, twoje też.", { fin: "burn" }),
              o("The Guild keeps them. Leverage is gold that doesn't rust.", "Gildia je zatrzyma. Haki to złoto, które nie rdzewieje.", { fin: "keep" }) ] },
        } },
    ],
    reward: { gold: 260, xp: ["Lockpicking", 45] },
    ways: { burn: { xp: ["Speechcraft", 30] }, keep: { gold: 300 } },
  });

  A("boss-fac-assayer", "The Gilt Assayer: a Dwemer centurion plated in warm living gold, coins sliding off it like sweat");
  NCFAC.boss("ncfb2_assayer", { base: "centurion", name: "The Gilt Assayer", namePl: "Pozłacany Probierca", health: 420, damage: 28, tags: ["construct", "hollow", "elite", "big"],
    text: "A centurion plated in warm gold steps out of the dark. Coins slide off it like sweat, and every one of them wants you." },
    { ep: ["Weigher of Wants"], th: [0.5], tele: [["slam"], ["doom", "slam"]],
      ph: [null, { fx: ["adds", "enrage"], say: "{0} melts its own plating and the gold crawls toward you", add: "Living coins", adds: 2 }] });
  Q("thieves", "sq:thieves:weigh_the_city", {
    level: 17, place: "Riften", art: "npc-fac-neva", giver: NEVA,
    name: t("Weigh the City", "Zważyć miasto"),
    surprise: "the Burning Want's assayer isn't stealing Riften's gold: it's weighing the city's greed, and when the scale tips, Riften becomes a door",
    stages: [
      { title: t("The Scale", "Waga"), text: t("Something under Riften is weighing gold. The scales can be heard from the Ratway.", "Coś pod Riften waży złoto. Szalki słychać aż w Rynsztokowych Przejściach."),
        talk: "start", nodes: {
          a: { say: t("Clink. Clink. All night, under the canals. Every time it clinks, somebody upstairs gets greedier. I sold my mother's ring yesterday for nothing. I don't even like money that much.", "Brzdęk. Brzdęk. Całą noc pod kanałami. Za każdym brzdękiem ktoś na górze robi się chciwszy. Wczoraj sprzedałam za bezcen pierścionek po matce. Nawet nie lubię aż tak pieniędzy."),
            opts: [o("Then I go and break the scale.", "To idę rozbić tę wagę.", { adv: true }), o("[Speech] You're scared, Neva. I've never seen that.", "[Retoryka] Boisz się, Nevo. Nigdy tego nie {g:widziałem|widziałam}.", { check: { skill: "Speech", dc: 35 }, ok: "scared", fail: "go" })] },
          scared: { say: t("Of course I'm scared. A thief who stops wanting things is a beggar, and a city that wants everything is a door. Go.", "Jasne, że się boję. Złodziej, który przestaje czegoś chcieć, jest żebrakiem, a miasto, które chce wszystkiego, jest drzwiami. Idź."), opts: [o("Going.", "Idę.", { adv: true })] },
          go: { say: t("Ruunvald. The tunnels go all the way there now. Go before I want to stop you.", "Ruunvald. Tunele sięgają teraz aż tam. Idź, zanim zechcę cię zatrzymać."), opts: [o("Going.", "Idę.", { adv: true })] },
        } },
      { title: t("Ruunvald", "Ruunvald"), text: t("Break the scale in Ruunvald.", "Rozbij wagę w Ruunvaldzie."), clear: "Ruunvald", boss: "ncfb2_assayer" },
      { title: t("Light Pockets", "Lekkie kieszenie"), text: t("Go back to Neva in the Flagon.", "Wróć do Nevy w Dzbanie."),
        talk: "end", nodes: {
          a: { say: t("The clinking stopped. Riften woke up embarrassed: people are giving back things they don't remember buying. What do we do with the Assayer's gold?", "Brzęk ucichł. Riften obudziło się zawstydzone: ludzie oddają rzeczy, których nie pamiętają, że kupili. Co robimy ze złotem Probiercy?"),
            opts: [
              o("Throw it in the canal. Let the fish get greedy.", "Wrzuć je do kanału. Niech ryby będą chciwe.", { fin: "canal" }),
              o("Melt it into the Guild's new lock. Greed guarding greed.", "Przetop je na nowy zamek Gildii. Chciwość pilnująca chciwości.", { fin: "lock" }),
              o("[Smithing] Forge it into something that gives instead.", "[Kowalstwo] Wykuj z niego coś, co daje, zamiast brać.", { check: { skill: "Smithing", dc: 45 }, okFin: "forge", failFin: "canal" }) ] },
        } },
    ],
    scene: { paint: "night", pan: "left", lines: [t("Under Riften's canals, a great scale lies broken, both pans empty.", "Pod kanałami Riften leży rozbita wielka waga, obie szalki puste."), t("Up in the market, a man gives a child his last apple and doesn't know why it feels so good.", "Na targu mężczyzna daje dziecku ostatnie jabłko i nie wie, czemu to takie przyjemne.")] },
    reward: { gold: 320, xp: ["Sneak", 50] },
    ways: { canal: { xp: ["Speechcraft", 30] }, lock: { gold: 250 }, forge: { items: ["nc_fac_giving_dagger"] } },
    items: { nc_fac_giving_dagger: { name: t("Giver's Edge", "Ostrze Dawcy"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 12, weight: 4, value: 1500, unique: true,
      desc: t("Forged from the Assayer's gold. Every wound it makes, a little gold falls out of the foe's pockets instead of blood.", "Wykute ze złota Probiercy. Z każdej rany, którą zada, zamiast krwi z kieszeni wroga wypada trochę złota.") } },
  });

  A("npc-fac-maven", "Maven Black-Briar with a cup of mead she hasn't touched, looking at you like a debt");
  Q("thieves", "sq:thieves:maven_owes", {
    level: 18, place: "Riften", art: "npc-fac-maven", giver: t("Maven Black-Briar", "Maven Czarny Wrzos"),
    name: t("Maven Owes You", "Maven ma u ciebie dług"),
    surprise: "Maven isn't trying to buy the Guild's loyalty: she's trying to sell herself to it, because the Thousand Debts' clerk has her name on a list and only a guild of thieves can steal it off",
    stages: [
      { title: t("An Offer", "Propozycja"), text: t("Maven Black-Briar wants a private word.", "Maven Czarny Wrzos chce zamienić słowo na osobności."),
        talk: "start", nodes: {
          a: { say: t("I'll be brief, I don't like you. A clerk with ink-black nails has my name in a ledger. Payment due. Steal the page and the Black-Briars owe the Guild. Forever.", "Będę zwięzła, nie lubię cię. Urzędnik z czarnymi jak atrament paznokciami ma moje nazwisko w księdze. Termin płatności minął. Ukradnij tę stronę, a Czarne Wrzosy będą dłużne Gildii. Na zawsze."),
            opts: [o("Where's the ledger?", "Gdzie jest ta księga?", { adv: true }), o("[Speech] Forever is a long time for a Black-Briar to owe anyone.", "[Retoryka] Na zawsze to długo jak na Czarnego Wrzosa.", { check: { skill: "Speech", dc: 45 }, ok: "forever", fail: "where" })] },
          forever: { say: t("She almost smiles. \"Which is why I've never said it before. Shor's Stone. The clerk keeps his office in the mine.\"", "Prawie się uśmiecha. „Dlatego nigdy wcześniej tego nie powiedziałam. Samotny Kamień. Urzędnik ma biuro w kopalni.”"), opts: [o("Shor's Stone.", "Samotny Kamień.", { adv: true })] },
          where: { say: t("Shor's Stone. Don't make me repeat myself.", "Samotny Kamień. Nie każ mi się powtarzać."), opts: [o("Shor's Stone.", "Samotny Kamień.", { adv: true })] },
        } },
      { title: t("The Clerk's Office", "Biuro urzędnika"), text: t("Go to Shor's Stone.", "Idź do Samotnego Kamienia."), go: "Shor's Stone" },
      { title: t("A Page With Her Name", "Strona z jej nazwiskiem"), text: t("Steal the page from the clerk at Shor's Stone.", "Ukradnij stronę urzędnikowi w Samotnym Kamieniu."),
        talk: "clerk", at: "Shor's Stone", who: { name: t("A Tallyman clerk", "Urzędnik Rachmistrzów") }, nodes: {
          a: { say: t("The clerk doesn't look up. \"Black-Briar. Seven sons' worth of debt, in her mother's hand. You're not her. Are you paying, or stealing?\"", "Urzędnik nie podnosi wzroku. „Czarny Wrzos. Dług na siedmiu synów, ręką jej matki. Ty to nie ona. Płacisz czy kradniesz?”"),
            opts: [
              o("[Pickpocket] Stealing.", "[Kieszonkowstwo] Kradnę.", { check: { skill: "Pickpocket", dc: 45 }, okFin: "steal", failFin: "fight" }),
              o("Paying. Put it on my page instead.", "Płacę. Wpisz to na moją stronę.", { fin: "pay" }),
              o("Neither. Show me who signed it.", "Ani jedno, ani drugie. Pokaż, kto to podpisał.", { go: "who" }) ] },
          who: { say: t("Maven's mother, forty years ago, for a winter with no deaths in the family. It worked. The clerk shrugs. \"Debts outlive kindness.\"", "Matka Maven, czterdzieści lat temu, za zimę bez śmierci w rodzinie. Zadziałało. Urzędnik wzrusza ramionami. „Długi żyją dłużej niż życzliwość.”"),
            opts: [o("Then I'll outlive you. [fight]", "To ja przeżyję ciebie. [walka]", { fin: "fight" }), o("[Pickpocket] Take the page while he talks.", "[Kieszonkowstwo] Weź stronę, gdy mówi.", { check: { skill: "Pickpocket", dc: 35 }, okFin: "steal", failFin: "fight" })] },
        } },
    ],
    reward: { gold: 300, xp: ["Pickpocket", 45] },
    ways: { steal: { items: ["nc_fac_blackbriar_debt"] }, pay: { xp: ["Speechcraft", 40] }, fight: { gold: 200 } },
    items: { nc_fac_blackbriar_debt: { name: t("A Black-Briar Owes You", "Czarny Wrzos jest ci winien"), slot: "misc", weight: 0.1, value: 2000,
      desc: t("Maven's page from the ledger, signed over to you. Merchants in the Rift go pale when they see the name.", "Strona Maven z księgi, przepisana na ciebie. Kupcy w Słonawie bledną, gdy widzą to nazwisko.") } },
  });
  NCFAC2.insertBefore("thieves", "sq:thieves:steal_back_riften", ["sq:thieves:honest_fence", "sq:thieves:the_lock_that_listens", "sq:thieves:weigh_the_city", "sq:thieves:maven_owes"]);

  // ================================================================ THE DARK BROTHERHOOD
  A("npc-fac-cicero", "Cicero in his jester's motley, sitting very still for once, holding the Night Mother's coffin key");
  const CICERO = t("Cicero, the Keeper", "Cicero, Opiekun");
  Q("brotherhood", "sq:brotherhood:jesters_silence", {
    level: 17, place: "Dawnstar", art: "npc-fac-cicero", giver: CICERO,
    name: t("The Jester's Silence", "Milczenie błazna"),
    surprise: "Cicero hasn't stopped laughing out of grief: something keeps stealing his laughs to use as a voice, and it's the same thing wearing the Night Mother's",
    stages: [
      { title: t("Not a Single Giggle", "Ani jednego chichotu"), text: t("Cicero has stopped laughing. Velka finds it more frightening than anything.", "Cicero przestał się śmiać. Velkę przeraża to bardziej niż cokolwiek."),
        talk: "start", nodes: {
          a: { say: t("Cicero tries. He opens his mouth and does the face. Nothing comes out. Very quietly he says: \"Someone is laughing with Cicero's laugh. In the Sanctuary. At night. Cicero hears it.\"", "Cicero próbuje. Otwiera usta i robi tę minę. Nic nie wychodzi. Bardzo cicho mówi: „Ktoś śmieje się śmiechem Cicera. W Sanktuarium. Nocą. Cicero to słyszy.”"),
            opts: [o("I'll find whoever's wearing it.", "Znajdę tego, kto go nosi.", { adv: true })] },
        } },
      { title: t("Stillborn Cave", "Jaskinia Martwo Urodzonych"), text: t("The stolen laughter echoes from Stillborn Cave.", "Ukradziony śmiech niesie się z Jaskini Cichych Narodzin."), clear: "Stillborn Cave" },
      { title: t("Give It Back", "Oddaj go"), text: t("Return to Cicero.", "Wróć do Cicera."),
        talk: "end", nodes: {
          a: { say: t("You carry it home in a jar: a bright, awful little laugh, rattling the glass. Cicero stares at it like a lost child.", "Niesiesz go do domu w słoiku: jasny, okropny mały śmiech, który grzechocze o szkło. Cicero patrzy na niego jak na zgubione dziecko."),
            opts: [
              o("Open the jar. It's yours.", "Otwórz słoik. Jest twój.", { fin: "return" }),
              o("[Speech] Cicero, you were never happy with it. Keep the quiet.", "[Retoryka] Cicero, nigdy nie {m:byłeś} z nim szczęśliwy. Zachowaj ciszę.", { check: { skill: "Speech", dc: 45 }, okFin: "quiet", failFin: "return" }) ] },
        } },
    ],
    reward: { gold: 240, xp: ["Sneak", 40] },
    ways: { return: { xp: ["Illusion", 30] }, quiet: { items: ["nc_fac_laugh_jar"] } },
    items: { nc_fac_laugh_jar: { name: t("A Jar of Laughter", "Słoik śmiechu"), slot: "misc", weight: 0.5, value: 900, unique: true,
      desc: t("Cicero's laugh, corked. It rattles when someone lies nearby. Cicero visits it sometimes, like a grave.", "Śmiech Cicera, zakorkowany. Grzechocze, gdy ktoś w pobliżu kłamie. Cicero czasem go odwiedza, jak grób.") } },
  });

  A("npc-fac-babette", "Babette, the three-hundred-year-old vampire child, reading a list of names with a pen in her teeth");
  Q("brotherhood", "sq:brotherhood:list_of_the_spared", {
    level: 18, place: "Dawnstar", art: "npc-fac-babette", giver: t("Babette, the Dark Brotherhood", "Babette, Mroczne Bractwo"),
    name: t("The List of the Spared", "Lista oszczędzonych"),
    surprise: "the list Babette keeps of contracts the Brotherhood refused isn't sentiment: every name on it is a person the Hollow later took, and someone is using the Brotherhood's mercy as a shopping list",
    stages: [
      { title: t("Names Nobody Paid For", "Imiona, za które nikt nie zapłacił"), text: t("Babette keeps a list of every contract the Brotherhood turned down. People on it are vanishing.", "Babette prowadzi listę każdego kontraktu, który Bractwo odrzuciło. Ludzie z tej listy znikają."),
        talk: "start", nodes: {
          a: { say: t("Three hundred years of contracts we said no to. A child who stole bread. A widow who only wanted her husband to stop. Pretty names. They're disappearing, one a week, in order.", "Trzysta lat kontraktów, którym odmówiliśmy. Dziecko, które ukradło chleb. Wdowa, która chciała tylko, żeby mąż przestał. Ładne imiona. Znikają, jedno na tydzień, po kolei."),
            opts: [o("Who's next on the list?", "Kto jest następny?", { adv: true }), o("[Etiquette] May I see the list, my lady?", "[Etykieta] Czy mogę zobaczyć listę, panienko?", { check: { skill: "Etiquette", dc: 30 }, ok: "list", fail: "next" })] },
          list: { say: t("She's charmed despite herself. \"Manners. How rare.\" The next name is a fisherman in Dawnstar, and the ink beside it is already fading.", "Mimo woli jest oczarowana. „Maniery. Jakie rzadkie.” Następne imię to rybak z Gwiazdy Zarannej, a atrament obok już blednie."), opts: [o("Then I watch the fisherman.", "To popilnuję rybaka.", { adv: true })] },
          next: { say: t("A fisherman. Here, in Dawnstar. Tonight, probably. Hurry, I hate losing.", "Rybak. Tutaj, w Jutrzence. Pewnie dziś w nocy. Pośpiesz się, nie znoszę przegrywać."), opts: [o("Going.", "Idę.", { adv: true })] },
        } },
      { title: t("The Night Watch", "Nocna warta"), text: t("Watch over the fisherman through the night.", "Czuwaj przy rybaku przez noc."), wait: 1200 },
      { title: t("Frostflow Lighthouse", "Latarnia Szronowej Wody"), text: t("Something took him anyway, out toward the lighthouse. Follow.", "Coś i tak go zabrało, w stronę latarni. Idź za tym."), clear: "Frostflow Lighthouse" },
      { title: t("Crossed Out", "Skreślony"), text: t("Tell Babette what you found.", "Powiedz Babette, co znalazłeś."),
        talk: "end", nodes: {
          a: { say: t("Alive? You brought him back alive? She looks at the list, then at you. \"Our mercy was a map for something hungrier than us. What do I do with it now?\"", "Żywego? Przyprowadziłeś go żywego? Patrzy na listę, potem na ciebie. „Nasza litość była mapą dla czegoś głodniejszego od nas. Co mam z nią teraz zrobić?”"),
            opts: [
              o("Burn it. Mercy shouldn't be written down.", "Spal ją. Litości nie powinno się zapisywać.", { fin: "burn" }),
              o("Keep it, and guard every name. The Brotherhood protects what it spared.", "Zatrzymaj ją i strzeż każdego imienia. Bractwo chroni tych, których oszczędziło.", { fin: "guard" }) ] },
        } },
    ],
    reward: { gold: 260, xp: ["Archery", 40] },
    ways: { burn: { gold: 150 }, guard: { xp: ["Blocking", 30], items: ["nc_fac_spared_list"] } },
    items: { nc_fac_spared_list: { name: t("Babette's List of the Spared", "Lista oszczędzonych Babette"), slot: "misc", weight: 0.1, value: 600,
      desc: t("Three hundred years of 'no'. Somebody hungry wants it back; Babette says that makes it the safest list in Skyrim, in your pocket.", "Trzysta lat „nie”. Ktoś głodny chce ją odzyskać; Babette mówi, że w twojej kieszeni to najbezpieczniejsza lista w Skyrim.") } },
  });

  A("boss-fac-maskmaker", "The Mask-Maker: a vampire master with a workbench of faces, wearing a new one every minute");
  NCFAC.boss("ncfb2_maskmaker", { base: "master", name: "The Mask-Maker", namePl: "Twórca Masek", health: 460, damage: 31, tags: ["vampire", "hollow", "elite"],
    text: "A pale figure at a workbench turns around. It's wearing your face, badly, and apologises for the fit." },
    { ep: ["Tailor of the Many-Faced"], th: [0.66, 0.33], tele: [["pounce"], ["unwrite", "pounce"], ["doom"]],
      ph: [null, { fx: ["mirror"], say: "{0} pulls on the face of someone you love" }, { fx: ["enrage"], say: "{0} tears off every face at once" }] });
  Q("brotherhood", "sq:brotherhood:the_mask_maker", {
    level: 19, place: "Dawnstar", art: "npc-fac-velka", giver: VELKA,
    name: t("The Mask-Maker", "Twórca Masek"),
    surprise: "the Many-Faced's masks are sewn by a vampire who was once the Brotherhood's own Listener, expelled for refusing a contract on a child, and he makes faces for the Hollow because they're the only ones who'll still pay him",
    stages: [
      { title: t("Stitches", "Szwy"), text: t("Velka found stitching marks on a dead Smiler's face. Someone makes them.", "Velka znalazła ślady szwów na twarzy martwego Uśmiechacza. Ktoś je robi."),
        talk: "start", nodes: {
          a: { say: t("The Smilers don't grow their faces. They're sewn. Fine work. Brotherhood work: we used to teach that stitch. Somebody we trained is a tailor now.", "Uśmiechacze nie wyhodowali sobie twarzy. One są uszyte. Precyzyjna robota. Robota Bractwa: kiedyś uczyliśmy tego ściegu. Ktoś, kogo wyszkoliliśmy, jest teraz krawcem."),
            opts: [o("Irkngthand. The thread smells of Dwemer oil.", "Irkngthand. Nić pachnie dwemerskim olejem.", { adv: true })] },
        } },
      { title: t("Irkngthand", "Irkngthand"), text: t("Find the mask-maker's workshop in Irkngthand.", "Znajdź pracownię twórcy masek w Irkngthand."), clear: "Irkngthand", boss: "ncfb2_maskmaker" },
      { title: t("The Old Listener", "Dawny Słuchający"), text: t("Tell Velka who the Mask-Maker was.", "Powiedz Velce, kim był Twórca Masek."),
        talk: "end", nodes: {
          a: { say: t("Dying, he said he was Listener once, and refused a contract on a child, and we threw him out. He said: \"You taught me to make a face the dead would trust.\" Velka is very quiet.", "Umierając, powiedział, że był kiedyś Słuchającym, że odmówił kontraktu na dziecko i że go wyrzuciliśmy. Powiedział: „Nauczyliście mnie robić twarze, którym ufają zmarli.” Velka jest bardzo cicha."),
            opts: [
              o("Put his name back on the Brotherhood's wall.", "Przywróć jego imię na ścianę Bractwa.", { fin: "restore" }),
              o("Burn his workshop and every face in it.", "Spal jego pracownię i każdą twarz w niej.", { fin: "burn" }) ] },
        } },
    ],
    scene: { paint: "fire", pan: "in", lines: [t("A hundred unfinished faces curl in the fire, and none of them screams.", "Sto niedokończonych twarzy zwija się w ogniu i żadna nie krzyczy."), t("In the Sanctuary, for the first time in a year, the Night Mother's coffin creaks, as if someone inside breathed out.", "W Sanktuarium po raz pierwszy od roku skrzypi trumna Matki Nocy, jakby ktoś w środku odetchnął.")] },
    reward: { gold: 320, xp: ["One-Handed", 50] },
    ways: { restore: { items: ["nc_fac_listener_needle"] }, burn: { gold: 250 } },
    items: { nc_fac_listener_needle: { name: t("The Listener's Needle", "Igła Słuchającego"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 10, weight: 2, value: 1600, unique: true,
      desc: t("A long silver needle, more stiletto than tool. It finds the seam in anything, including armour and lies.", "Długa srebrna igła, bardziej sztylet niż narzędzie. Znajduje szew we wszystkim, także w zbroi i kłamstwie.") } },
  });

  Q("brotherhood", "sq:brotherhood:unpaid_contract", {
    level: 20, place: "Dawnstar", art: "npc-fac-velka", giver: VELKA,
    name: t("The Unpaid Contract", "Niezapłacony kontrakt"),
    surprise: "the Brotherhood's oldest unpaid contract is a contract on the Night Mother herself, taken by her own sons, and the client who never paid is the Thousand Debts' clerk, here to collect the other way",
    stages: [
      { title: t("Payment Due", "Termin płatności"), text: t("A Tallyman has come to the Sanctuary door to collect on an unpaid contract.", "Pod drzwi Sanktuarium przyszedł Rachmistrz, żeby ściągnąć należność za niezapłacony kontrakt."),
        talk: "start", nodes: {
          a: { say: t("He's at the black door, knocking politely. Says the Brotherhood took a contract four hundred years ago and never delivered. He's very patient. I don't like patient.", "Stoi przy czarnych drzwiach i grzecznie puka. Mówi, że Bractwo przyjęło kontrakt czterysta lat temu i go nie wykonało. Jest bardzo cierpliwy. Nie lubię cierpliwych."),
            opts: [o("I'll answer the door.", "Otworzę drzwi.", { adv: true })] },
        } },
      { title: t("The Black Door", "Czarne drzwi"), text: t("Talk to the Tallyman at the Sanctuary door.", "Porozmawiaj z Rachmistrzem przy drzwiach Sanktuarium."),
        talk: "door", at: "Dawnstar", who: { name: t("A patient Tallyman", "Cierpliwy Rachmistrz") }, nodes: {
          a: { say: t("\"The contract was on the Night Mother. Her sons took it. Then they lost their nerve and made her their saint instead. Unfinished work is debt. Deliver, or pay.\"", "„Kontrakt był na Matkę Nocy. Przyjęli go jej synowie. Potem stracili odwagę i zrobili z niej swoją świętą. Niedokończona robota to dług. Wykonajcie albo zapłaćcie.”"),
            opts: [
              o("[Speech] The client never paid. A contract without payment is just a wish.", "[Retoryka] Klient nigdy nie zapłacił. Kontrakt bez zapłaty to tylko życzenie.", { check: { skill: "Speech", dc: 50 }, okFin: "talk", failAdv: true }),
              o("The Brotherhood doesn't pay. It collects. [fight]", "Bractwo nie płaci. Bractwo pobiera. [walka]", { adv: true }) ] },
        } },
      { title: t("Collection", "Windykacja"), text: t("The Tallyman's escort waits in Hsaarik Head. End it there.", "Eskorta Rachmistrza czeka w Hsaarik Head. Zakończ to tam."), clear: "Hsaarik Head" },
      { title: t("Paid in Full", "Spłacone w całości"), text: t("Return to Velka.", "Wróć do Velki."),
        talk: "end", nodes: {
          a: { say: t("The ledger page is ash. The Night Mother has been… restless, since. Almost grateful. I didn't know corpses could be grateful.", "Strona z księgi to popiół. Matka Nocy jest od tego czasu… niespokojna. Niemal wdzięczna. Nie wiedziałam, że trupy potrafią być wdzięczne."),
            opts: [o("Everyone likes having their debts cleared.", "Każdy lubi, gdy jego długi znikają.", { fin: "fight" }), o("Tell her she's welcome.", "Powiedz jej, że nie ma za co.", { fin: "kind" })] },
        } },
    ],
    reward: { gold: 340, xp: ["Speechcraft", 40] },
    ways: { talk: { items: ["nc_fac_void_receipt"] }, fight: { gold: 250 }, kind: { gold: 200 } },
    items: { nc_fac_void_receipt: { name: t("A Receipt Marked VOID", "Pokwitowanie z napisem NIEWAŻNE"), slot: "misc", weight: 0.1, value: 900,
      desc: t("The Tallyman's own paper, stamped VOID in your hand. Clerks of the Thousand Debts bow when they see it, and then they hate you.", "Papier samego Rachmistrza z twoją pieczęcią NIEWAŻNE. Urzędnicy Tysiąca Długów kłaniają się na jego widok, a potem cię nienawidzą.") } },
  });
  NCFAC2.insertBefore("brotherhood", "sq:brotherhood:face_beneath", ["sq:brotherhood:jesters_silence", "sq:brotherhood:list_of_the_spared", "sq:brotherhood:the_mask_maker", "sq:brotherhood:unpaid_contract"]);

  // ================================================================ THE BARDS COLLEGE
  A("npc-fac-inge", "Inge Six Fingers, a lute teacher counting six fingers on a hand that has five");
  const INGE = t("Inge Six Fingers, the Bards College", "Inge Sześciopalca, Kolegium Bardów");
  Q("bards", "sq:bards:sixth_finger", {
    level: 15, place: "Solitude", art: "npc-fac-inge", giver: INGE,
    name: t("The Sixth Finger", "Szósty palec"),
    surprise: "Inge's lost sixth finger didn't fall off: the Quiet took it because it played a chord nobody else can, the chord that opens the old songs, and she's been teaching students to play around the hole",
    stages: [
      { title: t("Five of Six", "Pięć z sześciu"), text: t("Inge Six Fingers has five fingers. She insists she had six last week.", "Inge Sześciopalca ma pięć palców. Upiera się, że w zeszłym tygodniu miała sześć."),
        talk: "start", nodes: {
          a: { say: t("I'm called Six Fingers. I've been Six Fingers for forty years. I woke up with five and nobody but me finds it strange. And there's a chord I can't play anymore.", "Nazywam się Sześciopalca. Od czterdziestu lat jestem Sześciopalca. Obudziłam się z pięcioma i nikomu poza mną to nie przeszkadza. I jest akord, którego już nie potrafię zagrać."),
            opts: [o("Where were you when it went?", "Gdzie byłaś, kiedy zniknął?", { adv: true }), o("[Speech] Teach me the chord anyway. Hum it.", "[Retoryka] Naucz mnie tego akordu mimo wszystko. Zanuć go.", { check: { skill: "Speech", dc: 35 }, ok: "hum", fail: "where" })] },
          hum: { say: t("She hums. The note hurts, the way a missing step hurts in the dark. Every lute in the hall twangs at once. \"Clearspring Tarn,\" she whispers. \"I played it there, once.\"", "Nuci. Ten dźwięk boli tak, jak boli brak stopnia w ciemności. Wszystkie lutnie w sali brzęczą naraz. „Staw Jasnej Studni”, szepcze. „Raz go tam zagrałam.”"), opts: [o("Then I go to the lake.", "To idę nad jezioro.", { adv: true })] },
          where: { say: t("Clearspring Tarn. I played there for a wedding, once. It was the last time the chord worked.", "Nad Stawem Jasnej Studni. Grałam tam kiedyś na weselu. To był ostatni raz, kiedy ten akord działał."), opts: [o("Then I go to the lake.", "To idę nad jezioro.", { adv: true })] },
        } },
      { title: t("Clearspring Tarn", "Staw Jasnej Studni"), text: t("Search Clearspring Tarn for what took the chord.", "Przeszukaj Staw Jasnej Studni w poszukiwaniu tego, co zabrało akord."), clear: "Clearspring Tarn" },
      { title: t("The Chord", "Akord"), text: t("Bring Inge back what you found.", "Przynieś Inge to, co znalazłeś."),
        talk: "end", interject: { nc_odalys: t("Odalys: \"A finger in a box at the bottom of a lake. Bards. Every single one of you is a ghost story waiting to happen.\"", "Odalys: „Palec w pudełku na dnie jeziora. Bardowie. Każdy z was to opowieść o duchach, która tylko czeka na swoją kolej.”") }, nodes: {
          a: { say: t("A silver ring, sized for a sixth finger, humming the chord by itself. Inge puts it on the empty air where the finger was. The chord plays.", "Srebrny pierścień na szósty palec, który sam nuci ten akord. Inge zakłada go na puste powietrze, w którym był palec. Akord gra."),
            opts: [
              o("Teach the chord to everyone, before it's taken again.", "Naucz tego akordu wszystkich, zanim znowu ktoś go zabierze.", { fin: "teach" }),
              o("Keep it secret. A chord everyone knows is easier to steal.", "Zachowaj go w tajemnicy. Akord, który znają wszyscy, łatwiej ukraść.", { fin: "secret" }) ] },
        } },
    ],
    reward: { gold: 180, xp: ["Speechcraft", 35] },
    ways: { teach: { xp: ["Speechcraft", 30] }, secret: { items: ["tk_fac_sixth_ring"] } },
    trinkets: [{ id: "tk_fac_sixth_ring", name: t("Ring for a Sixth Finger", "Pierścień na szósty palec"), cat: "keepsake", value: 600, weight: 0.1,
      desc: t("It fits no finger you have, and you wear it anyway. When you fight, it hums a chord that steadies everyone near you.", "Nie pasuje na żaden twój palec, a i tak go nosisz. W walce nuci akord, który dodaje otuchy wszystkim wokół."),
      pfx: [["enctalk", 0.04, {}]], on: [{ ev: "turn", ch: 0.18, do: { sp: 8 }, say: "the chord holds" }] }],
  });

  Q("bards", "sq:bards:heckler", {
    level: 16, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("The Heckler", "Krzykacz"),
    surprise: "the heckler who boos every performance at the Winking Skeever isn't a drunk: he's the last man alive who remembers the true words of the songs being 'corrected', and he's been booing the wrong lyrics",
    stages: [
      { title: t("Boo", "Buuu"), text: t("A man at the Winking Skeever boos every bard in Solitude. Aldis wants it stopped.", "Mężczyzna w Mrugającym Gryzoszczurze wygwizduje każdego barda w Samotni. Aldis chce, żeby to się skończyło."),
        talk: "start", nodes: {
          a: { say: t("Every song, every night, he stands up and boos. Same spot, every song. Students are crying. Make him stop. Nicely, if you can. Otherwise, also fine.", "Każda pieśń, każdej nocy, wstaje i gwiżdże. W tym samym miejscu każdej pieśni. Studenci płaczą. Spraw, żeby przestał. Grzecznie, jeśli się da. A jak nie, to też dobrze."),
            opts: [o("Same spot every song? I'll listen first.", "W tym samym miejscu każdej pieśni? Najpierw posłucham.", { adv: true })] },
        } },
      { title: t("The Winking Skeever", "Mrugający Gryzoszczur"), text: t("Talk to the heckler at the Winking Skeever.", "Porozmawiaj z krzykaczem w Mrugającym Gryzoszczurze."),
        talk: "heckler", at: "Solitude", who: { name: t("Old Ulf the heckler", "Stary Ulf, krzykacz") }, nodes: {
          a: { say: t("\"That's not how it goes! 'And Ragnar the Red came riding' — no! He came WALKING, he had no horse, his horse DIED, it was the whole POINT of the song!\"", "„Nie tak to idzie! »I Ragnar Rudy przyjechał konno« — nie! Przyszedł PIESZO, nie miał konia, koń mu ZDECHŁ, w tym był cały SENS pieśni!”"),
            opts: [
              o("[Speech] Sing it the right way, then. For everyone.", "[Retoryka] To zaśpiewaj to porządnie. Dla wszystkich.", { check: { skill: "Speech", dc: 35 }, okFin: "sing", failFin: "throw" }),
              o("Write the old words down with him, line by line.", "Spisz z nim stare słowa, linijka po linijce.", { fin: "write" }),
              o("Throw him out. Students first.", "Wyrzuć go. Najpierw studenci.", { fin: "throw" }) ] },
        } },
    ],
    reward: { gold: 160, xp: ["Speechcraft", 30] },
    ways: { sing: { xp: ["Speechcraft", 40] }, write: { items: ["nc_fac_true_songbook"] }, throw: { gold: 60 } },
    items: { nc_fac_true_songbook: { name: t("Old Ulf's True Songbook", "Prawdziwy śpiewnik starego Ulfa"), slot: "misc", weight: 1, value: 700, unique: true,
      desc: t("Every song as it was before the corrections, in an angry old man's handwriting. Ragnar the Red walks the whole way.", "Każda pieśń taka, jaka była przed poprawkami, pismem rozzłoszczonego starca. Ragnar Rudy idzie pieszo całą drogę.") } },
  });

  A("boss-fac-conductor", "The Hush Conductor: a necromancer in a choirmaster's robe, conducting a choir of mouthless dead");
  NCFAC.boss("ncfb2_conductor", { base: "necroMaster", name: "The Hush Conductor", namePl: "Dyrygent Ciszy", health: 360, damage: 25, tags: ["human", "hollow", "elite"],
    text: "A choirmaster lifts his baton. Behind him, a choir of the dead opens mouths that have been sewn shut." },
    { ep: ["Master of the Silent Choir"], th: [0.66, 0.33], tele: [["slam"], ["sweep", "slam"], ["doom"]],
      ph: [null, { fx: ["hush", "adds"], say: "{0} raises his baton, and the silent choir stands", add: "Silent chorister", adds: 2 }, { fx: ["enrage"], say: "{0} snaps his baton and conducts with his bare hands" }] });
  Q("bards", "sq:bards:silent_choir_master", {
    level: 17, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("The Silent Choirmaster", "Mistrz cichego chóru"),
    surprise: "the choirmaster raising a mouthless choir was the College's own beloved teacher, presumed dead, who believes silence is the only song the Quiet can't take",
    stages: [
      { title: t("Missing Voices", "Brakujące głosy"), text: t("Bodies are missing from Solitude's catacombs, and the College's old choir robes are gone.", "Z katakumb Samotni znikają ciała, a z Akademii zniknęły stare szaty chóru."),
        talk: "start", nodes: {
          a: { say: t("Robes from the old choir cupboard, gone. Bodies from the catacombs, gone. And at night, from the hills, singing with no sound. You feel it in your teeth.", "Szaty ze starej szafy chóru, zniknęły. Ciała z katakumb, zniknęły. A nocą ze wzgórz śpiew bez dźwięku. Czuje się go w zębach."),
            opts: [o("Volskygge. Something up there hums.", "Volskygge. Coś tam na górze brzęczy.", { adv: true })] },
        } },
      { title: t("Volskygge", "Volskygge"), text: t("Find the silent choir in Volskygge.", "Znajdź cichy chór w Volskygge."), clear: "Volskygge", boss: "ncfb2_conductor" },
      { title: t("The Last Rehearsal", "Ostatnia próba"), text: t("Tell Aldis who the Conductor was.", "Powiedz Aldisowi, kim był Dyrygent."),
        talk: "end", nodes: {
          a: { say: t("Master Brandt. He taught me to breathe. He said, if the Quiet takes every song, it can't take silence. So he made silence sing. Aldis laughs once, horribly.", "Mistrz Brandt. Nauczył mnie oddychać. Mówił, że jeśli Cisza zabierze każdą pieśń, to ciszy zabrać nie może. Więc kazał śpiewać ciszy. Aldis raz się śmieje, okropnie."),
            opts: [
              o("Bury the choir with a real song. Loud.", "Pochowaj chór z prawdziwą pieśnią. Głośno.", { fin: "song" }),
              o("Keep his baton. He wasn't wrong, just lost.", "Zachowaj jego batutę. Nie mylił się, tylko zabłądził.", { fin: "baton" }) ] },
        } },
    ],
    scene: { paint: "dawn", pan: "out", lines: [t("On the cliff above Volskygge, the whole Bards College sings for the dead, badly and loudly.", "Na klifie nad Volskygge całe Kolegium Bardów śpiewa dla zmarłych, fałszywie i głośno."), t("For once, the wind carries every word down to the sea.", "Choć raz wiatr niesie każde słowo aż do morza.")] },
    reward: { gold: 300, xp: ["Restoration", 40] },
    ways: { song: { xp: ["Speechcraft", 40] }, baton: { items: ["nc_fac_quiet_baton"] } },
    items: { nc_fac_quiet_baton: { name: t("Brandt's Quiet Baton", "Cicha batuta Brandta"), slot: "weapon", hands: 1, skill: "Destruction", damage: 6, weight: 1, value: 1400, unique: true,
      desc: t("A choirmaster's baton of black wood. Point it and the noise in a room drops away, which is surprisingly useful in a fight.", "Batuta z czarnego drewna. Wyceluj nią, a hałas w izbie cichnie, co w walce przydaje się zaskakująco często.") } },
  });

  Q("bards", "sq:bards:festival_of_names", {
    level: 18, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("The Festival of Names", "Święto Imion"),
    surprise: "the festival nobody remembers organising was organised by the forgotten themselves: every guest who shows up is someone erased, coming home for one night to be sung about",
    stages: [
      { title: t("An Invitation", "Zaproszenie"), text: t("Posters all over Solitude announce a Festival of Names. Nobody at the College made them.", "Plakaty w całej Samotni ogłaszają Święto Imion. Nikt w Akademii ich nie zrobił."),
        talk: "start", nodes: {
          a: { say: t("A festival. At the College. Tonight. Posters in my own handwriting, which I did not write. Half of me wants to cancel. The other half has already tuned the lutes.", "Święto. W Akademii. Dziś w nocy. Plakaty moim własnym pismem, którego nie napisałem. Połowa mnie chce to odwołać. Druga połowa już nastroiła lutnie."),
            opts: [o("Let it happen. I'll keep watch.", "Niech się odbędzie. Będę czuwać.", { adv: true }), o("[Sneak] I'll watch who comes in, unseen.", "[Skradanie] Będę patrzeć, kto przychodzi, niezauważony.", { check: { skill: "Sneak", dc: 35 }, okAdv: true, failAdv: true })] },
        } },
      { title: t("Dusk", "Zmierzch"), text: t("Wait for the festival to begin.", "Poczekaj, aż święto się zacznie."), wait: 1200 },
      { title: t("The Guests", "Goście"), text: t("Meet the guests at the festival.", "Poznaj gości na święcie."),
        talk: "guests", at: "Solitude", who: { name: t("Guests with blurred faces", "Goście o rozmazanych twarzach") }, nodes: {
          a: { say: t("The hall fills with people whose faces you can't quite hold onto. A smith. A mother. A boy with a kite. Each one hands you a scrap of paper with a name, and waits.", "Sala wypełnia się ludźmi, których twarzy nie da się do końca zapamiętać. Kowal. Matka. Chłopiec z latawcem. Każde podaje ci skrawek papieru z imieniem i czeka."),
            opts: [
              o("Sing every name. All night, until your voice goes.", "Zaśpiewaj każde imię. Całą noc, aż stracisz głos.", { fin: "sing" }),
              o("[Speech] Get the whole College to sing them with you.", "[Retoryka] Namów całą Akademię, żeby śpiewała je z tobą.", { check: { skill: "Speech", dc: 40 }, okFin: "choir", failFin: "sing" }) ] },
        } },
    ],
    scene: { paint: "hall", pan: "in", lines: [t("Name after name, the blurred guests grow clearer, smile, and are gone by dawn.", "Imię po imieniu rozmazani goście stają się wyraźniejsi, uśmiechają się i o świcie już ich nie ma."), t("On the College's long table, a stack of paper scraps, every one of them sung.", "Na długim stole Akademii leży stos skrawków papieru, każdy z nich zaśpiewany.")] },
    reward: { gold: 260, xp: ["Speechcraft", 50] },
    ways: { sing: { xp: ["Restoration", 30] }, choir: { items: ["nc_fac_name_scraps"] } },
    items: { nc_fac_name_scraps: { name: t("A Bundle of Sung Names", "Pęk zaśpiewanych imion"), slot: "misc", weight: 0.3, value: 500,
      desc: t("Paper scraps tied with lute string, every name on them sung once. They're warm, and they smell faintly of someone's home.", "Skrawki papieru przewiązane struną od lutni, każde imię zaśpiewane raz. Są ciepłe i pachną lekko czyimś domem.") } },
  });
  NCFAC2.insertBefore("bards", "sq:bards:keepers_of_song", ["sq:bards:sixth_finger", "sq:bards:heckler", "sq:bards:silent_choir_master", "sq:bards:festival_of_names"]);
})();
