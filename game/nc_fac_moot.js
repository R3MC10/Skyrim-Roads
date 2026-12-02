/* nc_fac_moot.js: THE MOOT DIVIDED, the conflict that replaces the Civil War (CAMPAIGN2.md §5). [OURS, HIDDEN]
   The Stonehold League (close the gates and the roads) and the Open Road Accord (let the refugees in, fight together).
   No "pick a side forever": every quest can end in the League's favour, the Accord's, or neither, and each ending raises
   that side's reputation (flags ncrep:league:* / ncrep:accord:* — NCFAC turns them into ranks, tokens, prices).
   The Long Truce (Act IV) and "Two Banners, One Face" (Act V) need the story to have got there. EN + PL side by side. */
(function () {
  if (typeof NCFAC === "undefined" || typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const o = (en, pl, x = {}) => ({ text: t(en, pl), ...x });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_fac_moot.js (conflict quest talk portrait)" }); } catch (e) { /* list only */ } };
  const rep = (side, id) => ({ flag: `ncrep:${side}:${id}` });
  /* the Moot line is one chain; NCFAC files it under the Accord for the Journal, but both sides rise through its endings */
  const Q = (id, def) => NCFAC.quest("accord", id, def);

  A("npc-fac-refugee-reeve", "Reeve Halla, keeper of the Whiterun refugee camp: muddy boots, a ledger of names, a baby on her hip");
  A("npc-fac-league-captain", "Captain Brunwulf Ironclasp of the Stonehold League: grey iron armour, a closed-gate badge, tired eyes");
  const HALLA = t("Reeve Halla, the refugee camp", "Sołtyska Halla, obóz uchodźców");
  const BRUN = t("Captain Ironclasp, the Stonehold League", "Kapitan Żelaznoklamra, Liga Kamiennych Twierdz");

  Q("sq:moot:refugee_question", {
    level: 5, place: "Whiterun", art: "npc-fac-refugee-reeve", giver: HALLA,
    name: t("The Refugee Question", "Kwestia uchodźców"),
    surprise: "the 'Ashfold refugee' the guards want to throw out of the camp is a Whiterun man who walked out a year ago and came back with ash in his hair and no memory of home",
    stages: [
      { title: t("Mud and Names", "Błoto i imiona"), text: t("A refugee camp has grown outside Whiterun. Its reeve needs help.", "Pod Białą Granią wyrósł obóz uchodźców. Jego sołtyska potrzebuje pomocy."),
        talk: "start", nodes: {
          a: { say: t("The guards want one man out. Says he's from the Ashfold, says he's a Smiler, says a lot. Nobody's asked him anything. You ask.", "Strażnicy chcą jednego człowieka wyrzucić. Mówią, że jest z Popielnicy, że to Uśmiechnięty, mówią dużo. Nikt go o nic nie zapytał. Ty zapytaj."),
            opts: [o("I'll talk to him.", "Porozmawiam z nim.", { adv: true })] },
        } },
      { title: t("The Man With Ash in His Hair", "Mężczyzna z popiołem we włosach"), text: t("Talk to the accused refugee.", "Porozmawiaj z oskarżonym uchodźcą."),
        talk: "man", at: "Whiterun", who: { name: t("A man with ash in his hair", "Mężczyzna z popiołem we włosach") }, nodes: {
          a: { say: t("I don't know where I'm from. I walked out of the grey with this.\" He shows you a wooden toy horse, carved with a Whiterun stable mark.", "Nie wiem, skąd jestem. Wyszedłem z szarości z tym.” Pokazuje ci drewnianego konika z wyrytym znakiem stajni z Białej Grani."),
            opts: [
              o("[Speech] Let's find who carved that horse.", "[Retoryka] Znajdźmy, kto wyrzeźbił tego konia.", { check: { skill: "Speech", dc: 30 }, ok: "home", fail: "guards" }),
              o("Hand him to the guards. Rules are rules.", "Oddaj go strażnikom. Zasady to zasady.", { fin: "league" }) ] },
          home: { say: t("The stablemaster goes white. \"That's my brother's. He walked out a year ago, into the ash.\" He hugs a man who doesn't remember him.", "Stajenny blednie. „To mojego brata. Rok temu odszedł, w popiół.” Ściska człowieka, który go nie pamięta."),
            opts: [o("Welcome home, whoever you are.", "Witaj w domu, kimkolwiek jesteś.", { fin: "accord" })] },
          guards: { say: t("The guards don't care about horses. Halla steps between them and the man. \"Then you'll throw me out too.\"", "Strażników nie obchodzą koniki. Halla staje między nimi a mężczyzną. „To wyrzućcie i mnie.”"),
            opts: [o("Stand with Halla.", "Stań obok Halli.", { fin: "accord" }), o("Step aside.", "Odsuń się.", { fin: "league" })] },
        } },
    ],
    reward: { gold: 100, xp: ["Speechcraft", 30] }, ways: { accord: rep("accord", "refugee"), league: rep("league", "refugee") },
  });

  Q("sq:moot:iron_at_the_gate", {
    level: 9, place: "Windhelm", art: "npc-fac-league-captain", giver: BRUN,
    name: t("Iron at the Gate", "Żelazo u bramy"),
    surprise: "the League captain burning a refugee cart is right: there IS a Smiler in it, and it's the one person in the cart begging him to stop",
    stages: [
      { title: t("A Burning Cart", "Płonący wóz"), text: t("The League has stopped a refugee cart at Windhelm's gate and means to burn it.", "Liga zatrzymała wóz uchodźców u bramy Wichrowego Tronu i chce go spalić."),
        talk: "start", nodes: {
          a: { say: t("One of them is a Smiler. Maybe all of them. I've buried three patrols who trusted faces. The cart burns. Unless you can tell me which one.", "Jeden z nich to Uśmiechnięty. Może wszyscy. Pochowałem trzy patrole, które ufały twarzom. Wóz spłonie. Chyba że powiesz mi, który to."),
            opts: [o("Give me a moment with them.", "Daj mi chwilę z nimi.", { adv: true }), o("Burn it, then.", "To go spal.", { fin: "league" })] },
        } },
      { title: t("Seven Faces", "Siedem twarzy"), text: t("Find the Smiler among the seven refugees.", "Znajdź Uśmiechniętego wśród siedmiorga uchodźców."),
        talk: "cart", at: "Windhelm", who: { name: t("Seven frightened refugees", "Siedmioro przerażonych uchodźców") }, nodes: {
          a: { say: t("Six of them sit silent, shaking. One woman is on her knees in front of the captain, begging so beautifully it's hard to look away.", "Sześcioro siedzi w milczeniu, trzęsąc się. Jedna kobieta klęczy przed kapitanem i błaga tak pięknie, że trudno oderwać wzrok."),
            opts: [
              o("[Illusion] Look at her with a mage's eye.", "[Iluzja] Spójrz na nią okiem maga.", { check: { skill: "Illusion", dc: 35 }, ok: "found", fail: "guess" }),
              o("Point at the quietest one.", "Wskaż najcichszego.", { go: "guess" }) ] },
          found: { say: t("Under the begging face there's a smooth grey oval. You point. The captain's sword is quicker than its scream. Six people go into Windhelm alive.", "Pod błagającą twarzą jest gładki szary owal. Wskazujesz. Miecz kapitana jest szybszy niż jego krzyk. Sześć osób wchodzi do Wichrowego Tronu żywych."),
            opts: [o("Let them in, captain.", "Wpuść ich, kapitanie.", { fin: "both" })] },
          guess: { say: t("You point at an old man. The captain hesitates, and the begging woman laughs, and runs. You catch her by the gate. Too late for the captain to trust anyone today.", "Wskazujesz starca. Kapitan się waha, a błagająca kobieta śmieje się i ucieka. Łapiesz ją przy bramie. Za późno, żeby kapitan komukolwiek dziś zaufał."),
            opts: [o("At least the cart won't burn.", "Przynajmniej wóz nie spłonie.", { fin: "accord" })] },
        } },
    ],
    reward: { gold: 140, xp: ["Illusion", 30] }, ways: { both: { ...rep("league", "cart"), gold: 60 }, accord: rep("accord", "cart"), league: rep("league", "cartburn") },
  });

  A("npc-fac-idgrod", "Idgrod the Younger, acting Jarl of Morthal: pale, sharp, sees too much, sits on the throne like a borrowed coat");
  Q("sq:moot:morthal_decides", {
    level: 13, place: "Morthal", art: "npc-fac-idgrod", giver: t("Idgrod the Younger, Morthal", "Idgrod Młodsza, Morthal"),
    name: t("Morthal Decides", "Morthal decyduje"),
    surprise: "both envoys trying to win Morthal for their side are the same Smiler in two coats, playing the swing hold against itself",
    stages: [
      { title: t("Two Envoys", "Dwóch posłów"), text: t("Morthal must choose between the League and the Accord. Idgrod wants a neutral witness.", "Morthal musi wybrać między Ligą a Przymierzem. Idgrod chce bezstronnego świadka."),
        talk: "start", nodes: {
          a: { say: t("A League envoy at breakfast, an Accord envoy at supper. Both charming. Both… familiar. Sit with me at supper.", "Poseł Ligi na śniadaniu, poseł Przymierza na kolacji. Obaj czarujący. Obaj… znajomi. Usiądź ze mną przy kolacji."),
            opts: [o("I'll watch them.", "Popatrzę na nich.", { adv: true })] },
        } },
      { title: t("Supper", "Kolacja"), text: t("Wait for supper at Highmoon Hall.", "Poczekaj na kolację w Sali Wysokiego Księżyca."), wait: 1200 },
      { title: t("The Envoy", "Poseł"), text: t("Watch the Accord's envoy.", "Obserwuj posła Przymierza."),
        talk: "envoy", at: "Morthal", who: { name: t("The Accord's envoy", "Poseł Przymierza") }, nodes: {
          a: { say: t("He has the League envoy's laugh. The same scar on the thumb. The same way of tasting wine.", "Ma śmiech posła Ligi. Tę samą bliznę na kciuku. Ten sam sposób smakowania wina."),
            opts: [
              o("[Speech] Ask him what he said at breakfast.", "[Retoryka] Zapytaj go, co mówił przy śniadaniu.", { check: { skill: "Speech", dc: 40 }, ok: "slip", fail: "fight" }),
              o("Grab his face.", "Złap go za twarz.", { go: "fight" }) ] },
          slip: { say: t("\"I said… we said…\" He stops. Then he smiles very wide. Idgrod stands up. \"Morthal stays its own,\" she says. \"Guards.\"", "„Mówiłem… mówiliśmy…” Urywa. Potem uśmiecha się bardzo szeroko. Idgrod wstaje. „Morthal zostaje sobą — mówi. — Straż.”"),
            opts: [o("Morthal stays its own.", "Morthal zostaje sobą.", { fin: "neither" })] },
          fight: { say: t("The face comes off in your hand like wet paper. It runs for the marsh. Idgrod watches it go and decides on the spot.", "Twarz zostaje ci w dłoni jak mokry papier. Ucieka w stronę bagien. Idgrod patrzy za nim i decyduje od razu."),
            opts: [o("Which side?", "Która strona?", { go: "side" })] },
          side: { say: t("\"The side that sent a real person. Neither did. So: whoever helps us hunt that thing.\" She looks at you.", "„Ta, która przysłała prawdziwego człowieka. Żadna tego nie zrobiła. Więc: ta, która pomoże nam upolować to coś.” Patrzy na ciebie."),
            opts: [o("Tell the Accord.", "Powiedz Przymierzu.", { fin: "accord" }), o("Tell the League.", "Powiedz Lidze.", { fin: "league" })] },
        } },
    ],
    reward: { gold: 180, xp: ["Speechcraft", 40] }, ways: { neither: { items: ["tk_fac_morthal_pin"], gold: 120 }, accord: rep("accord", "morthal"), league: rep("league", "morthal2") },
    trinkets: [{ id: "tk_fac_morthal_pin", name: t("Morthal's Own Pin", "Wpinka Morthal"), cat: "token", value: 450, weight: 0.05,
      desc: t("Idgrod's gift: a marsh-reed pin. Neither banner's. People in every hold trust you a little more.", "Prezent od Idgrod: wpinka z bagiennej trzciny. Niczyja. Ludzie w każdej krainie ufają ci odrobinę bardziej."),
      pfx: [["enctalk", 0.06, {}], ["price", 0.02, {}]] }],
  });

  A("npc-fac-collector", "The Collector's empty village: doors open, tables set, nobody there, a ledger left on the well");
  Q("sq:moot:long_truce", {
    level: 18, place: "Whiterun", art: "npc-fac-refugee-reeve", giver: HALLA, minAct: 4,
    name: t("The Long Truce", "Długi Rozejm"),
    surprise: "the village the Collector took isn't empty: everyone is still there, but nobody can see them because the whole north forgot them at once",
    stages: [
      { title: t("A Village Gone", "Wieś, której nie ma"), text: t("A whole village vanished overnight. Both banners are coming to Whiterun to talk.", "Cała wieś zniknęła w jedną noc. Obie chorągwie zjeżdżają do Białej Grani na rozmowy."),
        talk: "start", nodes: {
          a: { say: t("Rorikstead. Gone. Not burnt, not sacked. Gone. The League and the Accord are meeting here tonight. They want someone who's been there to speak.", "Rorikstead. Zniknęło. Nie spalone, nie złupione. Zniknęło. Liga i Przymierze spotykają się tu dziś wieczorem. Chcą, żeby przemówił ktoś, kto tam był."),
            opts: [o("Then I'll go there first.", "To najpierw tam pójdę.", { adv: true })] },
        } },
      { title: t("Rorikstead", "Rorikstead"), text: t("Go to Rorikstead.", "Idź do Rorikstead."), go: "Rorikstead" },
      { title: t("The Truce", "Rozejm"), text: t("Speak before both banners in Whiterun.", "Przemów przed obiema chorągwiami w Białej Grani."),
        talk: "end", nodes: {
          a: { say: t("Grey iron on one side of the hall, green and gold on the other. Everyone waits for you.", "Szare żelazo po jednej stronie sali, zieleń i złoto po drugiej. Wszyscy czekają na ciebie."),
            opts: [
              o("[Speech] Rorikstead isn't empty. We forgot it. Remember it together.", "[Retoryka] Rorikstead nie jest puste. Zapomnieliśmy o nim. Pamiętajmy razem.", { check: { skill: "Speech", dc: 45 }, okFin: "truce", failFin: "accord" }),
              o("Close the roads. The League was right.", "Zamknąć drogi. Liga miała rację.", { fin: "league" }),
              o("Open every gate to the people fleeing. The Accord was right.", "Otworzyć każdą bramę dla uciekających. Przymierze miało rację.", { fin: "accord" }) ] },
        } },
    ],
    reward: { gold: 260, xp: ["Speechcraft", 60] }, ways: { truce: { flag: "nc_long_truce", items: ["tk_fac_truce_cord"] }, league: rep("league", "truce"), accord: rep("accord", "truce") },
    trinkets: [{ id: "tk_fac_truce_cord", name: t("Cord of the Long Truce", "Sznur Długiego Rozejmu"), cat: "token", value: 700, weight: 0.05,
      desc: t("Grey and green threads twisted together. In any hold, merchants and guards treat you like one of theirs.", "Szare i zielone nici skręcone razem. W każdej krainie kupcy i straż traktują cię jak swojego."),
      pfx: [["price", 0.05, {}], ["enctalk", 0.05, {}]] }],
  });

  A("boss-fac-twofaced", "Two Banners, One Face: a Smiler wearing a League captain's face on one side and an Accord marshal's on the other");
  NCFAC.boss("ncfb_twofaced", { base: "justiciar", name: "The Face Between Banners", namePl: "Twarz między Chorągwiami", health: 380, damage: 20.5, tags: ["humanoid", "hollow", "elite"],
    text: "It wears a League captain's face on the left and an Accord marshal's on the right. Both smile." },
    { ep: ["Herald of the Hollow Smile"], th: [0.6, 0.3], tele: [["sweep"], ["curtain", "sweep"], ["curtain", "doom"]],
      ph: [null, { fx: ["adds"], say: "{0} calls soldiers of both banners, and they fight each other and you", add: "Masked soldiers", adds: 2, party: ["enrageTimer"] }, { fx: ["veil", "enrage"], say: "{0} drops both faces" }] });
  Q("sq:moot:two_banners", {
    level: 24, place: "Windhelm", art: "npc-fac-league-captain", giver: BRUN, minAct: 5,
    name: t("Two Banners, One Face", "Dwie chorągwie, jedna twarz"),
    surprise: "the massacre blamed on the Accord was done by a Smiler wearing an Accord marshal's face, who had worn a League face to start the truce's first quarrel",
    stages: [
      { title: t("A Massacre", "Rzeź"), text: t("A League patrol was slaughtered. Witnesses saw Accord colours. The truce is cracking.", "Patrol Ligi został wyrżnięty. Świadkowie widzieli barwy Przymierza. Rozejm pęka."),
        talk: "start", nodes: {
          a: { say: t("Twelve of mine. The survivor swears the man who led it was Marshal Eydis of the Accord. Eydis was in Whiterun that night. Both can't be true.", "Dwunastu moich. Ocalały przysięga, że prowadził ich marszałek Eydis z Przymierza. Eydis był tamtej nocy w Białej Grani. Oba nie mogą być prawdą."),
            opts: [o("Unless someone wore his face.", "Chyba że ktoś nosił jego twarz.", { go: "face" })] },
          face: { say: t("…Fort Dunstad. That's where the survivor says they went after. Find out, before I have to march.", "…Fort Dunstad. Ocalały mówi, że tam potem poszli. Dowiedz się, zanim będę musiał wyruszyć."),
            opts: [o("Hold your march.", "Wstrzymaj wymarsz.", { adv: true })] },
        } },
      { title: t("Fort Dunstad", "Fort Dunstad"), text: t("Unmask the killer at Fort Dunstad.", "Zdemaskuj zabójcę w Forcie Dunstad."), clear: "Fort Dunstad", boss: "ncfb_twofaced" },
      { title: t("Both Banners", "Obie chorągwie"), text: t("Bring the two faces to Windhelm.", "Przynieś obie twarze do Wichrowego Tronu."),
        talk: "end", nodes: {
          a: { say: t("Ironclasp holds up both faces, one in each hand. \"It started our first quarrel and finished our truce. Well. It failed.\"", "Żelaznoklamra unosi obie twarze, po jednej w każdej dłoni. „Zaczęło naszą pierwszą kłótnię i skończyło nasz rozejm. No cóż. Nie udało mu się.”"),
            opts: [o("Ride together, then. To the Ashfold.", "To jedźcie razem. Do Popielnicy.", { fin: "truce" }), o("Remember who saved you.", "Pamiętajcie, kto was ocalił.", { fin: "league" })] },
        } },
    ],
    reward: { gold: 450, items: ["nc_fac_two_banner_shield"] }, ways: { truce: { flag: "nc_banners_ride", gold: 100 }, league: rep("league", "banners") },
    items: { nc_fac_two_banner_shield: { name: t("Shield of Both Banners", "Tarcza Obu Chorągwi"), slot: "shield", type: "heavy", armor: 28, weight: 12, value: 1600,
      desc: t("Grey iron on one half, green and gold on the other, nailed together by a smith from each side.", "Szare żelazo na jednej połowie, zieleń i złoto na drugiej, zbite gwoździami przez kowala z każdej strony.") } },
  });
})();
