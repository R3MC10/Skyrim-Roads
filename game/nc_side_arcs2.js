/* nc_side_arcs2.js: MONSTER-FAMILY ARCS, part 2 (CAMPAIGN2.md §10.4). [OURS, new campaign, HIDDEN]
   The Vault Debt (Falmer & Dwemer, the Rift → the Deepvault), The Masked Court (humans: Smilers in the Moot, follows the
   Haafingar quest "Masked Court"), The Library Dead (undead, Winterhold), Hollow Hounds (demons hunting the Companions).
   Chains of quests (`after`), each ending with a NAMED BOSS with its own phases. Data for NCSIDE. EN + PL side by side.
   Loads after nc_bossphases.js (index.html) so NCBOSS.def is there. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_arcs2.js (monster-family arc portrait)" }); } catch (e) { /* list only */ } };
  const WAIT = 1800;
  try {
    if (typeof NCBOSS !== "undefined") {
      NCBOSS.def("ncb_arc_debtengine", { ep: ["The Engine That Owes"], th: [0.65, 0.3], tele: [["steam"], ["steam", "collect"], ["collect", "storm"]],
        ph: [null, { fx: ["adds"], say: "{0} opens its hatches and spheres roll out", add: "Debt-spheres", adds: 2, party: ["enrageTimer"] }, { fx: ["element", "arena"], say: "{0} vents its boiler into the hall", el: "fire", hz: "Scalding steam" }] });
      NCBOSS.def("ncb_arc_chancellor", { ep: ["Chancellor of Smiles"], th: [0.55, 0.3], tele: [["slam"], ["curtain"], ["curtain", "doom"]],
        ph: [null, { fx: ["mirror"], say: "{0} takes your face and smiles back at you", party: ["enrageTimer"] }, { fx: ["adds", "arena"], say: "{0} calls the masked court to dance", add: "Masked courtiers", adds: 1, hz: "Spinning dancers" }] });
      NCBOSS.def("ncb_arc_archivist", { ep: ["Keeper of the Unforgotten"], th: [0.65, 0.3], tele: [["hex"], ["soul", "hex"], ["unwrite", "soul"]],
        ph: [null, { fx: ["adds"], say: "{0} reads the names of the dead and they answer", add: "Remembered dead", adds: 2, party: ["enrageTimer"] }, { fx: ["hush", "enrage"], say: "{0} shushes the whole library", turns: 2 }] });
      NCBOSS.def("ncb_arc_packmother", { ep: ["Mother of the Laughing Pack"], th: [0.6, 0.3], tele: [["pounce"], ["pounce", "sweep"], ["curtain", "pounce"]],
        ph: [null, { fx: ["adds"], say: "{0} laughs and her pups laugh back from every side", add: "Laughing pups", adds: 2, party: ["enrageTimer"] }, { fx: ["enrage", "mirror"], say: "{0} howls in your own voice" }] });
    }
  } catch (e) { /* bosses keep the dungeon's own phases */ }

  // ================================================================ THE VAULT DEBT (Falmer & Dwemer) — the Rift → the Deepvault
  const VAULT = t("The Vault Debt", "Dług Skarbca");
  A("npc-arc-vigil-archivist", "A soot-covered Vigil archivist in Riften holding a half-burned Dwemer ledger with brass pages, eyes wide");
  NCSIDE.add("sq:arc:vault_1", {
    region: "arc", arc: VAULT, level: 18, place: "Riften", art: "npc-arc-vigil-archivist",
    giver: t("Archivist Merel of the Vigil", "Archiwistka Merel ze Straży"),
    name: t("Brass Pages", "Mosiężne strony"),
    surprise: "a burned Dwemer ledger shows the Dwemer didn't vanish: they borrowed time from the Thousand Debts, and the Falmer are what the Dwemer used as collateral",
    stages: [
      { title: t("Half a Ledger", "Pół księgi"), text: t("A Vigil archivist saved half a Dwemer ledger from the fire.", "Archiwistka Straży uratowała z pożaru połowę dwemerskiej księgi."),
        talk: "start", nodes: {
          a: { say: t("Brass pages. Dwemer numbers. It's a loan agreement. The borrower: the whole Dwemer race. The collateral… is a word I've only seen on Falmer graves.", "Mosiężne strony. Dwemerskie liczby. To umowa pożyczki. Pożyczkobiorca: cała rasa Dwemerów. Zabezpieczenie… to słowo widziałam tylko na grobach Falmerów."),
            opts: [{ text: t("Where's the other half?", "Gdzie jest druga połowa?"), go: "b" }] },
          b: { say: t("Bthar-zel. The ruin the Vigil sealed. Bring me the other half and I'll tell you who's been paying for four thousand years.", "Bthar-zel. Ruina, którą Straż zapieczętowała. Przynieś mi drugą połowę, a powiem ci, kto płaci od czterech tysięcy lat."),
            opts: [{ text: t("I'll bring it.", "Przyniosę ją."), adv: true }] },
        } },
      { title: t("The Sealed Ruin", "Zapieczętowana ruina"), text: t("Clear Bthar-zel and find the second half.", "Oczyść Bthar-zel i znajdź drugą połowę."), clear: "Bthar-zel" },
      { title: t("Who Pays", "Kto płaci"), text: t("Bring both halves to Merel.", "Zanieś obie połowy Merel."),
        talk: "end", nodes: {
          a: { say: t("Read it with me. \"The borrower may pay in its own children.\" The Falmer, blinded and sent below. Payments. Every one.", "Czytaj ze mną. „Pożyczkobiorca może spłacać własnymi dziećmi.” Falmerowie, oślepieni i zesłani w dół. Raty. Każdy jeden."),
            opts: [
              { text: t("[Speech] The Falmer must hear this, from us.", "[Retoryka] Falmerowie muszą to usłyszeć, od nas."), check: { skill: "Speech", dc: 40 }, okFin: "talk", failFin: "read" },
              { text: t("Keep it quiet until we know more.", "Zachowaj to w tajemnicy, dopóki nie dowiemy się więcej."), fin: "read" },
            ] },
        } },
    ],
    reward: { gold: 120, xp: ["Speech", 30] },
    ways: { talk: { flag: "nc_vault_told" } },
  });
  NCSIDE.add("sq:arc:vault_2", {
    region: "arc", arc: VAULT, level: 19, place: "Vigil's Landing", art: "npc-arc-vigil-archivist",
    after: { q: "sq:arc:vault_1", wait: WAIT },
    giver: t("Archivist Merel of the Vigil", "Archiwistka Merel ze Straży"),
    name: t("The Collateral", "Zabezpieczenie"),
    surprise: "the Falmer of the Deepvault already know: their priests have kept the ledger's copy for four thousand years, waiting for a surface-walker to read it aloud so they can stop paying",
    stages: [
      { title: t("Below the Vigil", "Pod Strażą"), text: t("Merel has gone down to the Deepvault to find the Falmer's copy.", "Merel zeszła do Głębca, żeby znaleźć kopię Falmerów."),
        talk: "start", nodes: {
          a: { say: t("They have a copy. Of course they do. They've been reading it in the dark for four thousand years.", "Mają kopię. Oczywiście, że mają. Czytają ją w ciemności od czterech tysięcy lat."),
            opts: [{ text: t("Then let's go and read it with them.", "To chodźmy przeczytać ją z nimi."), adv: true }] },
        } },
      { title: t("The Painted Hollow", "Malowana Pieczara"), text: t("Find the Falmer priests' copy in the Painted Hollow.", "Znajdź kopię kapłanów Falmerów w Malowanej Pieczarze."), go: "The Painted Hollow" },
      { title: t("Read Aloud", "Przeczytaj na głos"), text: t("The priests want the contract read aloud by someone with eyes.", "Kapłani chcą, żeby umowę przeczytał na głos ktoś, kto ma oczy."),
        talk: "read", at: "The Painted Hollow", who: { name: t("The blind priests", "Ślepi kapłani") }, nodes: {
          a: { say: t("Read the last clause. We cannot see it. We have touched it until the letters wore away.", "Przeczytaj ostatnią klauzulę. My jej nie widzimy. Dotykaliśmy jej, aż litery się starły."),
            opts: [
              { text: t("[Enchanting] Restore the worn letters first.", "[Zaklinanie] Najpierw odnów starte litery."), check: { skill: "Enchanting", dc: 45 }, okFin: "restored", fail: "b" },
              { text: t("Read what's left.", "Przeczytaj, co zostało."), go: "b" },
            ] },
          b: { say: t("\"…the debt ends when the Engine that keeps the account is stopped.\" The priests rise as one. \"The Engine sleeps under the world.\"", "„…dług wygasa, gdy Maszyna, która prowadzi rachunek, zostanie zatrzymana.” Kapłani wstają jak jeden mąż. „Maszyna śpi pod światem.”"),
            opts: [{ text: t("Then we wake it, and stop it.", "To ją obudzimy i zatrzymamy."), fin: "read" }] },
        } },
    ],
    reward: { gold: 140, flag: "nc_falmer_trade" },
    ways: { restored: { xp: ["Enchanting", 50] } },
  });
  NCSIDE.add("sq:arc:vault_3", {
    region: "arc", arc: VAULT, level: 20, place: "Vigil's Landing", art: "npc-arc-vigil-archivist",
    after: { q: "sq:arc:vault_2", wait: WAIT },
    giver: t("Archivist Merel of the Vigil", "Archiwistka Merel ze Straży"),
    name: t("The Engine That Owes", "Maszyna, która jest winna"),
    surprise: "the Debt Engine has kept counting after the Dwemer vanished: it's been adding the Falmer's interest to itself, and it thinks it's the creditor now",
    stages: [
      { title: t("Under the World", "Pod światem"), text: t("The Engine sleeps in the Hearth Under the World.", "Maszyna śpi w Palenisku Pod Światem."),
        talk: "start", nodes: {
          a: { say: t("The priests are coming with us. Blind, all of them, and every one of them knows the way better than I do.", "Kapłani idą z nami. Wszyscy ślepi i każdy zna drogę lepiej niż ja."),
            opts: [{ text: t("Then we go.", "To idziemy."), adv: true }] },
        } },
      { title: t("Stop the Count", "Zatrzymaj rachunek"), text: t("Defeat the Debt Engine in the Hearth Under the World.", "Pokonaj Maszynę Długów w Palenisku Pod Światem."), clear: "The Hearth Under the World",
        boss: { name: t("The Debt Engine", "Maszyna Długów"), foe: "centurion", prof: "ncb_arc_debtengine", hp: 1.3, dmg: 0.95,
          ep: t("The Engine That Owes", "Maszyna, która jest winna"),
          text: t("A Dwemer engine the size of a hall clicks through four thousand years of interest. It looks up from its ledger.", "Dwemerska maszyna wielka jak sala przelicza cztery tysiące lat odsetek. Podnosi wzrok znad księgi.") } },
      { title: t("Account Closed", "Rachunek zamknięty"), text: t("Return to Merel at Vigil's Landing.", "Wróć do Merel w Przystani Straży."),
        talk: "end", nodes: {
          a: { say: t("The priests say the dark feels lighter. Not brighter. Lighter. The engine's parts are yours, they insist. Wear them. They're paid for.", "Kapłani mówią, że ciemność jest lżejsza. Nie jaśniejsza. Lżejsza. Części maszyny są twoje, nalegają. Noś je. Są spłacone."),
            opts: [{ text: t("Paid in full.", "Spłacone w całości."), fin: "fight" }] },
        } },
    ],
    items: {
      nc_arc_debtgear_chest: { name: t("Debt-Gear Cuirass", "Napierśnik z Zębatek Długu"), slot: "chest", type: "heavy", armor: 46, weight: 30, value: 2200,
        desc: t("Brass plates from the Debt Engine. They still tick quietly, counting every blow they turn aside.", "Mosiężne płyty z Maszyny Długów. Wciąż cicho tykają, licząc każdy odbity cios.") },
      nc_arc_debtgear_helm: { name: t("Debt-Gear Helm", "Hełm z Zębatek Długu"), slot: "head", type: "heavy", armor: 22, weight: 6, value: 1100,
        desc: t("The Engine's counting-eye, made into a helm. It sees debts, and dodges.", "Liczące oko Maszyny, przerobione na hełm. Widzi długi i robi uniki.") },
    },
    reward: { gold: 300, items: ["nc_arc_debtgear_chest", "nc_arc_debtgear_helm"], flag: "nc_vault_closed" },
  });

  // ================================================================ THE MASKED COURT (humans: Smilers in the Moot) — Haafingar
  const MASK = t("The Masked Court", "Dwór w maskach");
  A("npc-arc-spymaster", "Solitude's tired spymaster in grey, holding a porcelain mask that is smiling a little too wide");
  NCSIDE.add("sq:arc:mask_1", {
    region: "arc", arc: MASK, level: 12, place: "Solitude", art: "npc-arc-spymaster",
    after: { q: "sq:haafingar:masked_court", wait: WAIT },
    giver: t("Spymaster Hrefna", "Szefowa szpiegów Hrefna"),
    name: t("More Faces", "Więcej twarzy"),
    surprise: "the masked ball wasn't the whole nest: two seats of the Moot are filled by Smilers, and they've been voting for a year",
    stages: [
      { title: t("A Count of Faces", "Liczenie twarzy"), text: t("After the masked ball, Solitude's spymaster suspects more Smilers.", "Po balu maskowym szefowa szpiegów Samotni podejrzewa, że Uśmiechniętych jest więcej."),
        talk: "start", nodes: {
          a: { say: t("Three at the ball. I'd bet on more. The Moot voted against closing the Ashfold road. Unanimously. Nobody agrees unanimously.", "Trzech na balu. Założę się, że jest ich więcej. Zgromadzenie głosowało przeciw zamknięciu drogi do Popieliska. Jednogłośnie. Nikt nie głosuje jednogłośnie."),
            opts: [{ text: t("Who should I watch?", "Kogo mam obserwować?"), adv: true }] },
        } },
      { title: t("Watch the Moot", "Obserwuj Zgromadzenie"), text: t("Watch the delegates at the Blue Palace.", "Obserwuj delegatów w Błękitnym Pałacu."),
        talk: "watch", who: { name: t("The Moot's delegates", "Delegaci Zgromadzenia") }, nodes: {
          a: { say: t("Two delegates laugh a heartbeat after everyone else, as if copying the sound.", "Dwóch delegatów śmieje się uderzenie serca później niż wszyscy, jakby naśladowali ten dźwięk."),
            opts: [
              { text: t("[Speech] Tell a joke only a real Nord would get.", "[Retoryka] Opowiedz dowcip, który zrozumie tylko prawdziwy Nord."), check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "b" },
              { text: t("[Sneak] Follow them out after the session.", "[Skradanie] Idź za nimi po posiedzeniu."), check: { skill: "Sneak", dc: 45 }, okFin: "sneak", fail: "b" },
              { text: t("Accuse them in front of everyone.", "Oskarż ich przy wszystkich."), go: "b" },
            ] },
          b: { say: t("They smile at you across the hall. Then, at the same moment, both of them stop blinking.", "Uśmiechają się do ciebie przez salę. Potem, w tej samej chwili, oboje przestają mrugać."),
            opts: [{ text: t("Found you.", "Mam was."), fin: "seen" }] },
        } },
    ],
    reward: { gold: 120 },
    ways: { talk: { xp: ["Speech", 40] }, sneak: { xp: ["Sneak", 40] } },
  });
  NCSIDE.add("sq:arc:mask_2", {
    region: "arc", arc: MASK, level: 13, place: "Solitude", art: "npc-arc-spymaster",
    after: { q: "sq:arc:mask_1", wait: WAIT },
    giver: t("Spymaster Hrefna", "Szefowa szpiegów Hrefna"),
    name: t("The Real Delegates", "Prawdziwi delegaci"),
    surprise: "the real delegates aren't dead: they're kept asleep in Kilkreath Ruins, dreaming they're still at the Moot, and voting there",
    stages: [
      { title: t("Where Are the Real Ones?", "Gdzie są prawdziwi?"), text: t("If two delegates are Smilers, where are the real ones?", "Skoro dwóch delegatów to Uśmiechnięci, to gdzie są prawdziwi?"),
        talk: "start", nodes: {
          a: { say: t("My people followed a cart of 'wine' to Kelmoor. Wine doesn't snore.", "Moi ludzie śledzili wóz z „winem” do Kelmoor. Wino nie chrapie."),
            opts: [{ text: t("I'll get them out.", "Wydostanę ich."), adv: true }] },
        } },
      { title: t("The Ruins of Kelmoor", "Ruiny Kelmoor"), text: t("Clear Kilkreath Ruins.", "Oczyść ruiny Kelmoor."), clear: "Kilkreath Ruins" },
      { title: t("Sleeping Voters", "Śpiący wyborcy"), text: t("The real delegates sleep, smiling, hands raised to vote.", "Prawdziwi delegaci śpią z uśmiechem, z rękami uniesionymi do głosowania."),
        talk: "wake", at: "Kilkreath Ruins", who: { name: t("The sleeping delegates", "Śpiący delegaci") }, nodes: {
          a: { say: t("\"Aye,\" mumbles one in his sleep. \"Aye,\" says the other. They're voting on something. Right now.", "„Za” — mamrocze jeden przez sen. „Za” — mówi drugi. Głosują nad czymś. Właśnie teraz."),
            opts: [
              { text: t("[Restoration] Wake them gently.", "[Przywracanie] Obudź ich delikatnie."), check: { skill: "Restoration", dc: 45 }, okFin: "woken", fail: "b" },
              { text: t("[Alchemy] Smelling salts. Strong ones.", "[Alchemia] Sole trzeźwiące. Mocne."), check: { skill: "Alchemy", dc: 40 }, okFin: "woken", fail: "b" },
              { text: t("Carry them out asleep.", "Wynieś ich śpiących."), go: "b" },
            ] },
          b: { say: t("You carry them out. They keep voting the whole way: \"Aye. Aye. Aye.\" Somewhere, someone is counting those votes.", "Wynosisz ich. Przez całą drogę głosują: „Za. Za. Za.” Gdzieś ktoś liczy te głosy."),
            opts: [{ text: t("Then we find the counter.", "To znajdziemy liczącego."), fin: "carried" }] },
        } },
    ],
    reward: { gold: 150 },
    ways: { woken: { flag: "nc_moot_awake" } },
  });
  NCSIDE.add("sq:arc:mask_3", {
    region: "arc", arc: MASK, level: 14, place: "Solitude", art: "npc-arc-spymaster",
    after: { q: "sq:arc:mask_2", wait: WAIT },
    giver: t("Spymaster Hrefna", "Szefowa szpiegów Hrefna"),
    name: t("The Smiling Chancellor", "Uśmiechnięty Kanclerz"),
    surprise: "the one counting the dream-votes is the spymaster's own deputy, a Smiler for ten years; he's wearing Hrefna's face when you arrive at Gullwatch",
    stages: [
      { title: t("Two Hrefnas", "Dwie Hrefny"), text: t("You come back to the spymaster's office. There are two of her.", "Wracasz do biura szefowej szpiegów. Są dwie."),
        talk: "start", nodes: {
          a: { say: t("Two identical spymasters point at each other. \"She's the Smiler.\" \"No, SHE is.\"", "Dwie identyczne szefowe szpiegów wskazują na siebie nawzajem. „To ona jest Uśmiechniętą.” „Nie, to ONA.”"),
            opts: [
              { text: t("[Speech] What did you call the wine cart?", "[Retoryka] Jak nazwałaś wóz z winem?"), check: { skill: "Speech", dc: 40 }, okAdv: true, fail: "b" },
              { text: t("Ask them both to blink.", "Poproś obie, żeby mrugnęły."), go: "b" },
            ] },
          b: { say: t("One of them laughs a heartbeat late, then runs. Toward Northwatch Keep.", "Jedna z nich śmieje się uderzenie serca za późno i ucieka. W stronę Twierdzy Północnej Straży."),
            opts: [{ text: t("After it!", "Za nią!"), adv: true }] },
        } },
      { title: t("The Chancellor of Smiles", "Kanclerz Uśmiechów"), text: t("Defeat the Smiling Chancellor at Northwatch Keep.", "Pokonaj Uśmiechniętego Kanclerza w Twierdzy Północnej Straży."), clear: "Northwatch Keep",
        boss: { name: t("The Smiling Chancellor", "Uśmiechnięty Kanclerz"), hollow: "smiler", prof: "ncb_arc_chancellor", hp: 1.3, dmg: 0.9,
          ep: t("Chancellor of Smiles", "Kanclerz Uśmiechów"),
          text: t("It wears ten years of stolen faces like a cloak. All of them are smiling.", "Nosi dziesięć lat skradzionych twarzy jak płaszcz. Wszystkie się uśmiechają.") } },
      { title: t("One Face Each", "Każdy z jedną twarzą"), text: t("Report back to the one real Hrefna.", "Zdaj raport jedynej prawdziwej Hrefnie."),
        talk: "end", nodes: {
          a: { say: t("Ten years. He brought me tea every morning. Here: the masks he kept. Wear them. Let them see what it's like.", "Dziesięć lat. Codziennie rano przynosił mi herbatę. Masz: maski, które trzymał. Noś je. Niech zobaczą, jak to jest."),
            opts: [{ text: t("Gladly.", "Z przyjemnością."), fin: "fight" }] },
        } },
    ],
    items: { nc_arc_domino_mask: { name: t("Domino Mask of the Court", "Maska Dworu"), slot: "head", type: "light", armor: 14, weight: 1, value: 1400,
      desc: t("A Smiler's mask, turned. Liars see their own face in it, and stumble.", "Maska Uśmiechniętego, odwrócona. Kłamcy widzą w niej własną twarz i się potykają.") } },
    trinkets: [{ id: "tk_arc_domino", name: t("Chancellor's Domino", "Domino Kanclerza"), cat: "trophy", value: 2200, weight: 0.2,
      desc: t("The Chancellor's last face, folded small. Foes sometimes mistake you for a friend for a moment.", "Ostatnia twarz Kanclerza, złożona na małe. Wrogowie czasem przez chwilę biorą cię za przyjaciela."),
      pfx: [["dodge", 0.05, {}]], on: [{ ev: "intent", ch: 0.15, do: { guard: 1 }, say: "A foe hesitates at your borrowed smile." }] }],
    reward: { gold: 260, items: ["nc_arc_domino_mask", "tk_arc_domino"], flag: "nc_moot_clean" },
  });

  // ================================================================ THE LIBRARY DEAD (undead) — Winterhold
  const LIB = t("The Library Dead", "Umarli z biblioteki");
  A("npc-arc-ghost-librarian", "A translucent ghost librarian at the College of Winterhold, holding a book open to a page full of names, pleading");
  NCSIDE.add("sq:arc:library_1", {
    region: "arc", arc: LIB, level: 16, place: "Winterhold", art: "npc-arc-ghost-librarian",
    giver: t("Tolfdir's ghost-assistant Ysolda", "Ysolda, duch-asystentka"),
    name: t("Names in the Margins", "Imiona na marginesach"),
    surprise: "the undead rising around Winterhold aren't attacking: they're queueing to have their names written in the College's books, because the books are the only things the Quiet hasn't eaten yet",
    stages: [
      { title: t("A Queue of Dead", "Kolejka umarłych"), text: t("Draugr and skeletons are lining up outside the College. Politely.", "Draugry i szkielety ustawiają się w kolejce przed Akademią. Grzecznie."),
        talk: "start", nodes: {
          a: { say: t("They want their names written down. In our books. Before they're forgotten for good. The Arch-Mage is not pleased.", "Chcą, żeby zapisać ich imiona. W naszych książkach. Zanim zostaną zapomniani na dobre. Arcymag nie jest zachwycony."),
            opts: [{ text: t("Why now?", "Czemu teraz?"), go: "b" }] },
          b: { say: t("Something at Saarthal is eating names. Every grave it passes goes quiet. The dead are… scared.", "Coś w Saarthal zjada imiona. Każdy grób, obok którego przechodzi, cichnie. Umarli się… boją."),
            opts: [{ text: t("I'll look at Saarthal.", "Zajrzę do Saarthal."), adv: true }] },
        } },
      { title: t("The Barrow at Saarthal", "Kurhan w Saarthal"), text: t("Go to Saarthal and find what eats names.", "Idź do Saarthal i znajdź to, co zjada imiona."), go: "Saarthal" },
      { title: t("A Blank Grave", "Pusty grób"), text: t("Every tomb in Saarthal is blank, except one.", "Każdy grobowiec w Saarthal jest pusty, oprócz jednego."),
        talk: "grave", at: "Saarthal", who: { name: t("A blank tomb", "Pusty grobowiec") }, nodes: {
          a: { say: t("One name is left: ULFR, ARCHIVIST. It's fresh. Someone has been writing it again every night.", "Zostało jedno imię: ULFR, ARCHIWISTA. Świeże. Ktoś co noc pisze je od nowa."),
            opts: [
              { text: t("[Conjuration] Call whoever writes it.", "[Przywołanie] Wezwij tego, kto je pisze."), check: { skill: "Conjuration", dc: 45 }, okFin: "called", fail: "b" },
              { text: t("Copy the name and take it to the College.", "Przepisz imię i zanieś je do Akademii."), go: "b" },
            ] },
          b: { say: t("A dry voice behind you: \"Leave my name alone. It's the only one I have left.\" Nobody is there.", "Suchy głos za tobą: „Zostaw moje imię. To jedyne, jakie mi zostało.” Nikogo tam nie ma."),
            opts: [{ text: t("Ulfr. We'll talk.", "Ulfr. Porozmawiamy."), fin: "heard" }] },
        } },
    ],
    reward: { gold: 110 },
    ways: { called: { xp: ["Conjuration", 50] } },
  });
  NCSIDE.add("sq:arc:library_2", {
    region: "arc", arc: LIB, level: 17, place: "Winterhold", art: "npc-arc-ghost-librarian",
    after: { q: "sq:arc:library_1", wait: WAIT },
    giver: t("Ysolda the ghost-assistant", "Ysolda, duch-asystentka"),
    name: t("The Archivist's Catalogue", "Katalog archiwisty"),
    surprise: "Ulfr isn't eating names: he's copying them into his own body, to keep them safe; but a catalogue of a thousand dead is turning him into a monster of a thousand voices",
    stages: [
      { title: t("Ulfr's Rooms", "Komnaty Ulfra"), text: t("The College's records say Ulfr was an archivist who never left Ironbind Barrow.", "Zapiski Akademii mówią, że Ulfr był archiwistą, który nigdy nie opuścił Kurhanu Żelaznej Więzi."),
        talk: "start", nodes: {
          a: { say: t("Chainbound. He was cataloguing the dead there when the College forgot about him. Two hundred years ago.", "Żelazna Więź. Katalogował tam zmarłych, kiedy Akademia o nim zapomniała. Dwieście lat temu."),
            opts: [{ text: t("Then he'll be there.", "To tam będzie."), adv: true }] },
        } },
      { title: t("Ironbind Barrow", "Kurhan Żelaznej Więzi"), text: t("Clear Ironbind Barrow and find Ulfr's catalogue.", "Oczyść Kurhan Żelaznej Więzi i znajdź katalog Ulfra."), clear: "Ironbind Barrow" },
      { title: t("A Thousand Voices", "Tysiąc głosów"), text: t("The catalogue whispers in a thousand voices.", "Katalog szepcze tysiącem głosów."),
        talk: "cat", who: { name: t("Ulfr's catalogue", "Katalog Ulfra") }, nodes: {
          a: { say: t("Every page is a name, and every name is speaking. Under them all, one tired voice: \"Help me carry them.\"", "Każda strona to imię, a każde imię mówi. Pod nimi wszystkimi jeden zmęczony głos: „Pomóż mi je nieść.”"),
            opts: [
              { text: t("[Speech] Ulfr, let the College carry them with you.", "[Retoryka] Ulfrze, niech Akademia niesie je razem z tobą."), check: { skill: "Speech", dc: 50 }, okFin: "shared", fail: "b" },
              { text: t("Take the catalogue to the College.", "Zanieś katalog do Akademii."), go: "b" },
            ] },
          b: { say: t("The voices rise into a scream and the catalogue slams shut. Far away, in Labyrinthian, something with a thousand mouths answers.", "Głosy wznoszą się do krzyku i katalog zatrzaskuje się. Daleko, w Labiryntianie, coś z tysiącem ust odpowiada."),
            opts: [{ text: t("Labyrinthian, then.", "W takim razie Labirynt."), fin: "labyrinth" }] },
        } },
    ],
    reward: { gold: 140 },
    ways: { shared: { xp: ["Speech", 50], flag: "nc_library_shared" } },
  });
  NCSIDE.add("sq:arc:library_3", {
    region: "arc", arc: LIB, level: 18, place: "Winterhold", art: "npc-arc-ghost-librarian",
    after: { q: "sq:arc:library_2", wait: WAIT },
    giver: t("Ysolda the ghost-assistant", "Ysolda, duch-asystentka"),
    name: t("The Unforgotten", "Niezapomniany"),
    surprise: "beating Ulfr doesn't destroy the names: they pour out and settle into the College's blank books, and the 'blank books' plague in Winterhold ends with every page full of the dead",
    stages: [
      { title: t("Labyrinthian", "Labiryntian"), text: t("Ulfr has become something else in Labyrinthian.", "Ulfr stał się w Labiryntianie czymś innym."),
        talk: "start", nodes: {
          a: { say: t("He's become the catalogue. Thousand mouths, thousand names. If we lose him, we lose them all. If we don't stop him, he eats the College's names next.", "Stał się katalogiem. Tysiąc ust, tysiąc imion. Jeśli go stracimy, stracimy ich wszystkich. Jeśli go nie zatrzymamy, następne zje imiona Akademii."),
            opts: [{ text: t("I'll bring the blank books. Names need somewhere to go.", "Wezmę puste księgi. Imiona muszą mieć dokąd pójść."), adv: true }] },
        } },
      { title: t("Free the Names", "Uwolnij imiona"), text: t("Defeat Archivist Ulfr, the Unforgotten, in Labyrinthian.", "Pokonaj archiwistę Ulfra, Niezapomnianego, w Labiryntianie."), clear: "Labyrinthian",
        boss: { name: t("Ulfr the Unforgotten", "Ulfr Niezapomniany"), foe: "lich", prof: "ncb_arc_archivist", hp: 1.45, dmg: 1.05,
          ep: t("Keeper of the Unforgotten", "Strażnik Niezapomnianych"),
          text: t("A lich made of pages turns toward you. Every page has a name, and every name screams.", "Licz z kartek odwraca się do ciebie. Każda kartka ma imię, a każde imię krzyczy.") } },
      { title: t("Full Pages", "Pełne strony"), text: t("Return to the College with the books.", "Wróć do Akademii z księgami."),
        talk: "end", nodes: {
          a: { say: t("Every blank book in the College is full. Names, thousands. And on the last page, in neat handwriting: \"Ulfr, Archivist. Remembered.\"", "Każda pusta księga w Akademii jest pełna. Imiona, tysiące. A na ostatniej stronie, starannym pismem: „Ulfr, archiwista. Zapamiętany.”"),
            opts: [{ text: t("Remembered.", "Zapamiętany."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_arc_catalogue", name: t("Ulfr's Last Page", "Ostatnia strona Ulfra"), cat: "artifact", value: 2400, weight: 0.2,
      desc: t("A page with one name on it, his. Your summoned and raised dead remember who you are, and fight harder for it.", "Strona z jednym imieniem, jego. Twoi przywołani i wskrzeszeni zmarli pamiętają, kim jesteś, i walczą za to mocniej."),
      pfx: [["summon", 0.15, {}]], on: [{ ev: "cast", ch: 0.2, do: { mp: 10 } }, { ev: "kill", ch: 0.3, do: { healPct: 0.04 } }] }],
    reward: { gold: 270, items: ["tk_arc_catalogue"], flag: "nc_rem_library" },
  });

  // ================================================================ HOLLOW HOUNDS (demons) — the Companions, Whiterun
  const HOUNDS = t("Hollow Hounds", "Ogary Pustki");
  A("npc-arc-companion-whitemane", "A grizzled Companion at Jorrvaskr's door, one hand on an axe, staring at laughing shapes in the tall grass outside Whiterun");
  NCSIDE.add("sq:arc:hounds_1", {
    region: "arc", arc: HOUNDS, level: 15, place: "Whiterun", art: "npc-arc-companion-whitemane",
    giver: t("Skjor's sister Ragnhild of the Companions", "Ragnhild z Towarzyszy, siostra Skjora"),
    name: t("Laughter in the Grass", "Śmiech w trawie"),
    surprise: "the laughing hounds hunting the Companions aren't wild: they've come to collect the beast-blood the Circle got from a Hollow hound centuries ago",
    stages: [
      { title: t("Hunted Hunters", "Upolowani łowcy"), text: t("Something laughs in the grass around Whiterun, and Companions keep vanishing on patrol.", "Coś śmieje się w trawie wokół Białej Grani, a Towarzysze znikają na patrolach."),
        talk: "start", nodes: {
          a: { say: t("Three of ours, gone. We heard laughing. In their voices. The wolves in us want to run. I want to fight.", "Trzech naszych przepadło. Słyszeliśmy śmiech. Ich głosami. Wilki w nas chcą uciekać. Ja chcę walczyć."),
            opts: [{ text: t("Show me where.", "Pokaż mi gdzie."), adv: true }] },
        } },
      { title: t("The Last Patrol", "Ostatni patrol"), text: t("Follow the laughter to the Western Watchtower.", "Idź za śmiechem do Zachodniej Strażnicy."), go: "Western Watchtower" },
      { title: t("Voices You Know", "Znajome głosy"), text: t("The grass laughs in the missing Companions' voices.", "Trawa śmieje się głosami zaginionych Towarzyszy."),
        talk: "grass", at: "Western Watchtower", who: { name: t("The laughing grass", "Śmiejąca się trawa") }, nodes: {
          a: { say: t("\"Help me!\" calls a Companion's voice. Then the same voice, laughing. Grey shapes move in a circle around you.", "„Pomocy!” woła głos jednego z Towarzyszy. Potem ten sam głos, śmiejąc się. Szare kształty krążą wokół ciebie."),
            opts: [
              { text: t("[Archery] Shoot the one that laughs loudest.", "[Łucznictwo] Strzel do tego, który śmieje się najgłośniej."), check: { skill: "Archery", dc: 45 }, okFin: "shot", fail: "b" },
              { text: t("[Illusion] Answer with a louder laugh.", "[Iluzja] Odpowiedz głośniejszym śmiechem."), check: { skill: "Illusion", dc: 45 }, okFin: "scared", fail: "b" },
              { text: t("Stand still and wait.", "Stój spokojnie i czekaj."), go: "b" },
            ] },
          b: { say: t("They scatter, laughing, and leave behind a Companion's torn cloak with a note pinned to it: \"The blood was a loan.\"", "Rozpierzchają się ze śmiechem i zostawiają podarty płaszcz jednego z Towarzyszy z przypiętą kartką: „Krew była pożyczką.”"),
            opts: [{ text: t("A loan?", "Pożyczką?"), fin: "note" }] },
        } },
    ],
    reward: { gold: 100 },
    ways: { shot: { xp: ["Archery", 40] }, scared: { xp: ["Illusion", 40] } },
  });
  NCSIDE.add("sq:arc:hounds_2", {
    region: "arc", arc: HOUNDS, level: 16, place: "Whiterun", art: "npc-arc-companion-whitemane",
    after: { q: "sq:arc:hounds_1", wait: WAIT },
    giver: t("Ragnhild of the Companions", "Ragnhild z Towarzyszy"),
    name: t("The Circle's Secret", "Tajemnica Kręgu"),
    surprise: "the Circle's oldest record says it plainly: their beast-blood came from a laughing hound that offered it 'until we come back for it'",
    stages: [
      { title: t("Old Records", "Stare zapiski"), text: t("Ragnhild wants the truth from the Circle's oldest records.", "Ragnhild chce poznać prawdę ze starych zapisków Kręgu."),
        talk: "start", nodes: {
          a: { say: t("The Circle keeps a book nobody reads. It's in the Underforge. I'm not allowed. You're not a Companion, so…", "Krąg trzyma księgę, której nikt nie czyta. Jest w Podkuźni. Mnie nie wolno. Ty nie należysz do Towarzyszy, więc…"),
            opts: [
              { text: t("[Lockpicking] Then I'll let myself in.", "[Otwieranie zamków] To wejdę {g:sam|sama}."), check: { skill: "Lockpicking", dc: 40 }, okAdv: true, fail: "b" },
              { text: t("I'll ask the Circle.", "Zapytam Krąg."), go: "b" },
            ] },
          b: { say: t("The Circle won't answer, but an old Companion slips you the book under the table. \"Don't tell them it was me.\"", "Krąg nie odpowiada, ale jeden ze starych Towarzyszy podsuwa ci księgę pod stołem. „Nie mów im, że to ja.”"),
            opts: [{ text: t("Thank you.", "Dzięki."), adv: true }] },
        } },
      { title: t("Read the Book", "Przeczytaj księgę"), text: t("Read what the first Circle wrote.", "Przeczytaj, co napisał pierwszy Krąg."),
        talk: "book", who: { name: t("The Circle's oldest book", "Najstarsza księga Kręgu") }, nodes: {
          a: { say: t("\"A grey dog came laughing and gave us its blood. 'Keep it until we come back for it,' it said. We drank. We were strong.\"", "„Przyszedł szary pies, śmiejąc się, i dał nam swoją krew. «Trzymajcie ją, aż po nią wrócimy» — powiedział. Wypiliśmy. Byliśmy silni.”"),
            opts: [{ text: t("And now they've come back.", "A teraz wróciły."), adv: true }] },
        } },
      { title: t("The Den", "Legowisko"), text: t("Clear the hounds' den at Silent Moons Camp.", "Oczyść legowisko ogarów w obozie Cichych Księżyców."), clear: "Silent Moons Camp" },
      { title: t("Back to Jorrvaskr", "Powrót do Jorrvaskr"), text: t("Tell Ragnhild what the book says.", "Powiedz Ragnhild, co mówi księga."),
        talk: "end", nodes: {
          a: { say: t("A loan. All this time, our strength was borrowed. Then the Pack-Mother will come for all of it herself.", "Pożyczka. Przez cały ten czas nasza siła była pożyczona. W takim razie Matka Stada przyjdzie po całość sama."),
            opts: [
              { text: t("Then we'll be ready.", "To będziemy gotowi."), fin: "ready" },
              { text: t("[Speech] Tell the Circle. All of it.", "[Retoryka] Powiedz Kręgowi. Wszystko."), check: { skill: "Speech", dc: 40 }, okFin: "told", failFin: "ready" },
            ] },
        } },
    ],
    reward: { gold: 130, xp: ["Lockpicking", 20] },
  });
  NCSIDE.add("sq:arc:hounds_3", {
    region: "arc", arc: HOUNDS, level: 17, place: "Whiterun", art: "npc-arc-companion-whitemane",
    after: { q: "sq:arc:hounds_2", wait: WAIT },
    giver: t("Ragnhild of the Companions", "Ragnhild z Towarzyszy"),
    name: t("The Pack-Mother", "Matka Stada"),
    surprise: "the Pack-Mother doesn't want to kill the Companions: she wants her blood back so her pups stop laughing in pain; beating her lets the Companions keep the blood, paid for in full, without the debt",
    stages: [
      { title: t("She Comes Herself", "Przychodzi sama"), text: t("The Pack-Mother has come to Whiterun's walls.", "Matka Stada przyszła pod mury Białej Grani."),
        talk: "start", nodes: {
          a: { say: t("She's at Graywinter Watch. Huge. Laughing in my brother's voice. The Circle says we should give her the blood back. I say we keep it.", "Jest w Strażnicy Szarej Zimy. Ogromna. Śmieje się głosem mojego brata. Krąg mówi, że powinniśmy oddać jej krew. Ja mówię, żeby ją zatrzymać."),
            opts: [{ text: t("Then let's keep it.", "To ją zatrzymajmy."), adv: true }, { text: t("[Speech] Or bargain.", "[Retoryka] Albo się potargujmy."), check: { skill: "Speech", dc: 55 }, okFin: "bargain", failAdv: true }] },
        } },
      { title: t("The Pack-Mother", "Matka Stada"), text: t("Defeat the Pack-Mother at Graywinter Watch.", "Pokonaj Matkę Stada w Strażnicy Szarej Zimy."), clear: "Graywinter Watch",
        boss: { name: t("The Pack-Mother", "Matka Stada"), hollow: "laughing_hound", prof: "ncb_arc_packmother", hp: 1.9, dmg: 1.05,
          ep: t("Mother of the Laughing Pack", "Matka Śmiejącego się Stada"),
          text: t("A grey hound as big as a horse grins at you with a Companion's smile.", "Szary ogar wielki jak koń szczerzy się do ciebie uśmiechem jednego z Towarzyszy.") } },
      { title: t("The Blood Stays", "Krew zostaje"), text: t("Tell Ragnhild the pack is broken.", "Powiedz Ragnhild, że stado jest rozbite."),
        talk: "end", nodes: {
          a: { say: t("The laughing's stopped. For the first time in my life, the wolf in me is quiet. Take her leash. Nobody should hold it but you.", "Śmiech ucichł. Po raz pierwszy w życiu wilk we mnie milczy. Weź jej smycz. Nikt poza tobą nie powinien jej trzymać."),
            opts: [{ text: t("I'll keep it safe.", "Będę jej pilnować."), fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_arc_houndleash", name: t("Hound-Leash", "Smycz Ogara"), cat: "trophy", value: 2400, weight: 0.4,
      desc: t("The Pack-Mother's leash. Hollow beasts flinch from whoever holds it, and your blows bite like a hound's.", "Smycz Matki Stada. Bestie Pustki cofają się przed tym, kto ją trzyma, a twoje ciosy gryzą jak ogar."),
      pfx: [["out", 0.06, {}]], on: [{ ev: "hit", ch: 0.15, do: { bleed: 3 } }, { ev: "turn", ch: 0.1, do: { guard: 1 } }] }],
    reward: { gold: 260, items: ["tk_arc_houndleash"], flag: "nc_companions_free" },
    ways: { bargain: { xp: ["Speech", 60], gold: 200 } },
  });
})();
