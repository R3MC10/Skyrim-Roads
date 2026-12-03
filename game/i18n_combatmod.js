/* i18n_combatmod.js: Polish for combatmod.js (dodge roll, smarter foes, injuries), its perks, fight-log lines and patch note.
   Loaded after i18n_fightlog.js and before i18n.js: exact lines go in I18N_EXTRA.words, perk descriptions (without their
   [OURS] note) in PERKDESC_PL, fight-log sentences into FIGHTLOG_PL (its rules take a line apart and put it back). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = I18N_EXTRA.words;
  const add = (o) => { for (const [k, v] of Object.entries(o)) if (!(k in W)) W[k] = v; };
  add({
    // the dodge roll
    "Dodge roll": "Przewrót", "Already ready to roll": "Już {g:gotowy|gotowa} do przewrotu", "Not on horseback": "Nie w siodle", "Not enough stamina": "Za mało Wytrzymałości",
    "You get light on your feet: {0}% to roll clear of the next blow at you": "Stajesz lekko na palcach: {0}% szans, że odturlasz się od następnego ciosu w ciebie",
    "Get ready to roll: until your next turn, the next blow at you has a {0}% chance to miss you completely. Heavy armour makes it harder, Acrobatics and light or no armour easier. Best before a big blow you can see coming.":
      "Szykujesz się do przewrotu: do twojej następnej tury następny cios w ciebie ma {0}% szans całkiem cię ominąć. Ciężka zbroja to utrudnia, Akrobatyka i lekka zbroja albo jej brak ułatwiają. Najlepsze przed wielkim ciosem, który widać z daleka.",
    "Ready to roll: {0}% to dodge the next blow at you.": "{g:Gotowy|Gotowa} do przewrotu: {0}% szans na unik przed następnym ciosem w ciebie.",
    "Ready to roll": "{g:Gotowy|Gotowa} do przewrotu", Injured: "Ranny",
    "dodge roll": "przewrót", "quick reflexes: dodge roll": "refleks: przewrót", "counter roll: riposte ready": "kontrprzewrót: riposta gotowa",
    "too slow to roll clear": "za wolno, żeby się odturlać", "the dodge roll comes too late": "przewrót był za późno",
    // smarter foes: moves, intents, why they pick a target
    Circle: "Okrążanie", "Circles you": "Okrąża cię", "a Flank attack comes next": "potem atak z flanki", "Flank attack": "Atak z flanki",
    "Step back": "Odskok", "Take cover": "Kryje się", Bandage: "Opatrunek", "Look for a way out": "Szuka drogi ucieczki", "Looks for a way out": "Szuka drogi ucieczki",
    "it runs next unless you hit it hard": "ucieknie w następnym ruchu, chyba że mocno go trafisz", "Runs away": "Ucieka", "the fight ends, no loot": "walka się kończy, bez łupów",
    "your next blow may miss": "twój następny cios może chybić",
    "Looking for a way out: it runs on its next move. Hit it hard to stop it.": "Szuka drogi ucieczki: ucieknie w następnym ruchu. Trafiaj mocno, żeby go zatrzymać.",
    "Circling: a Flank attack lands next move. Dodge, guard or hit it hard.": "Okrąża cię: w następnym ruchu atak z flanki. Zrób przewrót, zasłoń się albo mocno uderz.",
    "It goes for the most hurt: {0}": "Idzie na najbardziej rannego: {0}", "In its last stand it hunts the weakest: {0}": "W ostatniej fazie poluje na najsłabszego: {0}",
    "It goes for the least armoured: {0}": "Idzie na najsłabiej opancerzonego: {0}", "The pack piles on {0}": "Wataha rzuca się na: {0}",
    // injuries
    Injuries: "Rany", none: "brak", "Cracked ribs": "Pęknięte żebra", "Sprained wrist": "Skręcony nadgarstek", "Deep cut": "Głębokie cięcie", "Twisted knee": "Skręcone kolano", Concussion: "Wstrząśnienie mózgu", "Bad burn": "Mocne oparzenie",
    "Blows hurt you 8% more; stamina comes back 15% slower.": "Ciosy ranią cię o 8% mocniej; Wytrzymałość wraca o 15% wolniej.",
    "Your blows do 10% less.": "Twoje ciosy zadają o 10% mniej.",
    "The cut keeps opening: blows hurt you 6% more.": "Rana wciąż się otwiera: ciosy ranią cię o 6% mocniej.",
    "You travel 8% slower and dodge less.": "Podróżujesz o 8% wolniej i rzadziej robisz uniki.",
    "You hit 6% less often; magicka comes back 20% slower.": "Trafiasz o 6% rzadziej; Magia wraca o 20% wolniej.",
    "Blows hurt you 5% more; stamina comes back 10% slower.": "Ciosy ranią cię o 5% mocniej; Wytrzymałość wraca o 10% wolniej.",
    "Injured: {0}! ({1} Until it's treated.)": "Rana: {0}! ({1} Dopóki jej nie wyleczysz.)",
    "{0} treated": "Wyleczone: {0}", "You have no injuries.": "Nie masz żadnych ran.", "Healers work in towns.": "Uzdrowiciele pracują w miastach.",
    "The healer wants {0} gold.": "Uzdrowiciel chce {0} złota.", "The healer sets, stitches and salves you ({0} gold): {1} treated.": "Uzdrowiciel nastawia, zszywa i smaruje maścią ({0} złota). Wyleczone: {1}.",
    "Rest helps: {0} treated.": "Odpoczynek pomaga. Wyleczone: {0}.", "A good night's sleep: {0} healed.": "Dobrze przespana noc. Wyleczone: {0}.",
    "a healing potion treats it": "leczy ją mikstura leczenia", "See a healer ({0} gold)": "Idź do uzdrowiciela ({0} złota)",
    "Treat it: a night in a bed (inn, your house), a camp sleep (a tent and a fire heal all), a healer in town, or a healing spell (Adept and up). A healing potion treats a deep cut or a burn.":
      "Leczenie: noc w łóżku (karczma, twój dom), sen w obozie (namiot i ognisko leczą wszystko), uzdrowiciel w mieście albo czar leczący (od adepta wzwyż). Mikstura leczenia leczy głębokie cięcie albo oparzenie.",
    // perks
    "Tuck and Roll": "Zwiń się i przetocz", "Counter Roll": "Kontrprzewrót", "Ready Feet": "Czujne stopy", "Thick-Skinned": "Gruboskórny", "Field Dressing": "Opatrunek polowy",
  });
  if (typeof PERKDESC_PL !== "undefined") Object.assign(PERKDESC_PL, {
    "Your dodge roll in a fight is 10% more likely to work and costs 30% less stamina.": "Twój przewrót w walce udaje się o 10% częściej i kosztuje o 30% mniej Wytrzymałości.",
    "When your dodge roll works you get 10 stamina back and your next blow is a riposte (+50%).": "Gdy przewrót się uda, odzyskujesz 10 Wytrzymałości, a twój następny cios to riposta (+50%).",
    "Once a fight, when a big blow (a Crushing Blow, an Aimed Shot, a Flank attack) comes at you, you try a free dodge roll.": "Raz na walkę, gdy leci na ciebie wielki cios (miażdżący cios, wycelowany strzał, atak z flanki), robisz darmowy przewrót.",
    "Half as likely to get an injury in a fight.": "W walce o połowę rzadziej odnosisz rany.",
    "Any healing spell treats one injury, even cracked ribs, and a night at any camp heals them all.": "Każdy czar leczący leczy jedną ranę, nawet pęknięte żebra, a noc w dowolnym obozie leczy wszystkie.",
  });
  // fight-log sentences (FIGHTLOG_PL): the new foe moves and the dodge lines; specific rules go first
  if (typeof FIGHTLOG_PL !== "undefined") {
    const L = FIGHTLOG_PL, N = (x) => L.N(x);
    const res = (x) => { const m = x.match(/^(.+?) hits (\d+)(.*)$/); if (m) { const tl = L.tail(m[3]); return tl == null ? null : `${N(m[1])} zadaje ${m[2]}${tl}`; } return L.rt ? L.rt(x) : L.body(x); };   // [qa3] "misses", "hits 14", "attacks, but you dodge" after "darts in from the side:"
    L.S.unshift(
      [/^(.+?) attacks, but you dodge(.*)$/, (m) => `${N(m[1])} atakuje, ale robisz unik`, 2],
      [/^(.+?) swings at (.+?), but (.+?) rolls clear(.*)$/, (m) => `${N(m[1])} zamachuje się na: ${N(m[2])}, ale ${N(m[3])} odturla się`, 4],
      [/^(.+?) circles round you, looking for an opening\. Dodge, guard or hit it hard!$/, (m) => `${N(m[1])} okrąża cię, szukając luki. Zrób przewrót, zasłoń się albo mocno uderz!`],
      [/^(.+?) darts in from the side: (.+)$/, (m) => { const r = res(m[2]); return r == null ? null : `${N(m[1])} doskakuje z boku: ${r}`; }],
      [/^(.+?) steps back out of reach(.*)$/, (m) => `${N(m[1])} odskakuje poza zasięg`, 2],
      [/^(.+?) ducks behind cover(.*)$/, (m) => `${N(m[1])} chowa się za osłoną`, 2],
      [/^(.+?) binds a wound: \+(\d+)$/, (m) => `${N(m[1])} opatruje ranę: +${m[2]}`],
      [/^(.+?) backs away, looking for a way out\. Hit it hard or it runs!$/, (m) => `${N(m[1])} cofa się, szukając drogi ucieczki. Uderz mocno, bo ucieknie!`],
      [/^(.+?) breaks away and runs off! It got away\.$/, (m) => `${N(m[1])} wyrywa się i ucieka! Udało mu się.`],
    );
    L.PAREN.unshift(
      [/^dodge roll$/, () => "przewrót"], [/^quick reflexes: dodge roll$/, () => "refleks: przewrót"], [/^counter roll: riposte ready$/, () => "kontrprzewrót: riposta gotowa"],
      [/^too slow to roll clear$/, () => "za wolno, żeby się odturlać"], [/^the dodge roll comes too late$/, () => "przewrót był za późno"], [/^your next blow may miss$/, () => "twój następny cios może chybić"],
    );
    Object.assign(L.W, { Circle: "Okrążanie", "Circles you": "Okrąża cię", "Flank attack": "Atak z flanki", "Step back": "Odskok", "Take cover": "Kryje się", Bandage: "Opatrunek", "Look for a way out": "Szuka drogi ucieczki", "Looks for a way out": "Szuka drogi ucieczki", "Runs away": "Ucieka", "Dodge roll": "Przewrót" });
  }
})();
