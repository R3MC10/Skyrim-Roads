/* i18n_fightlog.js: Polish translations (full-translation batch). Owned by one translator batch; see the guide at the top of i18n.js.
   The fight log: every line a fight writes (your blows, foes' moves, followers, statuses, results), the fight banners and
   cards, intent chips and the fight's small words.
   Fight lines are glued together from many pieces ("archer: Shoot → you: Bandit hits 12 (blocked 49%) (guard −1) · …"),
   so a whole-sentence dictionary can't cover them. FIGHTLOG_PL.tr(line) takes a line apart: the " · " pieces, the
   "role: move → target:" head, the sentence itself and the "(…)" notes, translates each and puts it back together.
   It only answers when the whole line came out Polish (else the normal dictionary and story patterns get their turn).
   It is hooked in as a number pattern (I18N_EXTRA.pat), so the log, the banner, canvas text and pop-ups all get it.
   Loaded BEFORE i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
var FIGHTLOG_PL = (() => {
  /* the game's dictionary for a name. Never for a whole fight line: I18N.tr remembers its answer, and while this file is busy
     it would remember "no Polish" for a line that does have one. */
  const T = (x) => (typeof I18N === "undefined" || !I18N.tr ? null : /\d|:|→|·/.test(x) ? (I18N.PL?.[x] ?? null) : I18N.tr(x));
  const pl = (n, a, b, c) => (typeof I18N !== "undefined" ? I18N.plural(n, a, b, c) : c);
  const dmg = (n) => `${n} ${pl(n, "obrażenie", "obrażenia", "obrażeń")}`;
  const turns = (n) => `${n} ${pl(n, "turę", "tury", "tur")}`;
  const rounds = (n) => `${n} ${pl(n, "rundę", "rundy", "rund")}`;
  const times = (n) => `${n} ${pl(n, "raz", "razy", "razy")}`;

  /* names of moves, spells, roles and the like that show inside fight lines */
  const W = {
    // foe moves (foekit.js, foeroles.js, foefield.js, foeintent.js)
    Strike: "Cios", Shoot: "Strzał", "Heavy Swing": "Potężny zamach", "Claw Swipe": "Cios pazurami", Bite: "Ugryzienie", Spell: "Czar",
    "Magic Bolt": "Magiczny pocisk", Bolt: "Pocisk", Dragon: "Smok", Stomp: "Tupnięcie", "Crushing Blow": "Miażdżący cios", "Winds up": "Bierze zamach",
    "Wind up": "Zamach", "Takes aim": "Celuje", "Take aim": "Celowanie", "Aimed Shot": "Wycelowany strzał", "Poison Arrow": "Zatruta strzała",
    "Poison arrow": "Zatruta strzała", "Poisoned Blade": "Zatrute ostrze", "Poisoned blade": "Zatrute ostrze", "Shield Bash": "Uderzenie tarczą",
    "Shield bash": "Uderzenie tarczą", Brace: "Zasłona", Ward: "Osłona", Howl: "Wycie", "War Cry": "Okrzyk bojowy", "War cry": "Okrzyk bojowy",
    Pounce: "Skok", Maul: "Szarpanie", "Venom Spit": "Plucie jadem", "Venom spit": "Plucie jadem", "Drain Life": "Wysysanie życia",
    "Drain life": "Wysysanie życia", "Drink potion": "Pije miksturę", "Healing potion": "Mikstura leczenia", "Healing spell": "Czar leczący",
    "Heal self": "Leczy się", "Unrelenting Force": "Nieustępliwa siła", Shadowstep: "Krok w cień", Cover: "Osłania", Channel: "Skupienie",
    Channels: "Skupia moc", Fireball: "Kula ognia", "Frost Breath": "Mroźny oddech", "Frost breath": "Mroźny oddech", "Fire Breath": "Ognisty oddech",
    Mend: "Leczenie", Rally: "Zagrzewa", "Raise shield": "Unosi tarczę", Regenerate: "Regeneracja", "Readies Great Breath": "Szykuje Wielki oddech",
    Bash: "Uderzenie tarczą", Attack: "Atak", "Power attack": "Potężny atak", "Sneak attack": "Atak z ukrycia", Block: "Blok", Guard: "Garda", Flee: "Ucieczka",
    // roles of foes in a group (foefield.js)
    warrior: "wojownik", archer: "łucznik", brute: "osiłek", mage: "mag", rogue: "łotr", healer: "uzdrowiciel", shaman: "szaman", leader: "przywódca",
    caster: "czarownik", beast: "bestia", tank: "obrońca", support: "wsparcie",
    you: "ty", You: "Ty", "your back row": "twój tylny rząd", "your front row": "twój przedni rząd", "Back row": "Tylny rząd", "Front row": "Przedni rząd",
  };
  /* names the game's dictionary may not have yet (it wins when it has them: one name everywhere) */
  const W2 = {
    // spells, shouts and powers seen in fight lines (official Polish Skyrim names)
    Flames: "Płomienie", Frostbite: "Odmrożenie", Sparks: "Iskry", Healing: "Leczenie", Firebolt: "Ognisty pocisk", "Ice Spike": "Lodowy kolec",
    "Lightning Bolt": "Piorun", "Chain Lightning": "Łańcuch błyskawic", "Ice Storm": "Burza lodu", "Fast Healing": "Szybkie leczenie",
    "Healing Hands": "Uzdrawiający dotyk", "Close Wounds": "Zamykanie ran", "Grand Healing": "Potężne leczenie", Oakflesh: "Dębowa skóra",
    Stoneflesh: "Kamienna skóra", Ironflesh: "Żelazna skóra", Ebonyflesh: "Ebonowa skóra", "Lesser Ward": "Mniejsza osłona", "Steadfast Ward": "Niewzruszona osłona",
    "Greater Ward": "Większa osłona", "Conjure Familiar": "Przywołanie chowańca", "Raise Zombie": "Wskrzeszenie zombie", "Conjure Flame Atronach": "Przywołanie atronacha ognia",
    "Conjure Frost Atronach": "Przywołanie atronacha mrozu", "Conjure Storm Atronach": "Przywołanie atronacha burzy", "Bound Sword": "Przyzwany miecz",
    "Bound Bow": "Przyzwany łuk", "Bound Battleaxe": "Przyzwany topór bojowy", Fury: "Furia", Calm: "Uspokojenie", Fear: "Strach", Courage: "Odwaga",
    "Night Eye": "Nocne oko", "Ancestor's Wrath": "Gniew przodków", "Fire Cloak": "Płaszcz ognia", "Frost Cloak": "Płaszcz mrozu", "Lightning Cloak": "Płaszcz błyskawic",
    "Turn Undead": "Odpędzenie nieumarłych", "Sun Fire": "Słoneczny ogień", "Stendarr's Aura": "Aura Stendarra", "Fire Rune": "Runa ognia", "Frost Rune": "Runa mrozu",
    "Lightning Rune": "Runa błyskawic", "Incinerate": "Spopielenie", "Icy Spear": "Lodowa włócznia", "Thunderbolt": "Grom",
    // potions
    "Potion of Healing": "Mikstura leczenia", "Potion of Minor Healing": "Pomniejsza mikstura leczenia", "Potion of Plentiful Healing": "Obfita mikstura leczenia",
    "Potion of Vigorous Healing": "Silna mikstura leczenia", "Potion of Extreme Healing": "Niezwykła mikstura leczenia", "Potion of Ultimate Healing": "Najwyższa mikstura leczenia",
    "Potion of Magicka": "Mikstura magii", "Potion of Stamina": "Mikstura wytrzymałości", "Cure Poison": "Antidotum", "Cure Disease": "Lek na choroby",
    "Healing potion ": "Mikstura leczenia ",
  };
  /* the "[AI] why" notes Auto adds to your moves (combatai.js REASONS) */
  const AI = {
    "plays the opening": "wykorzystuje odsłonę", "badly hurt": "mocno ranny", "enough stamina for a heavy blow": "dość sił na mocny cios",
    "a double-strength cast pays off": "podwójny czar się opłaca", "its weakness": "jego słabość", "keeps up the pressure": "trzyma presję",
    "finishes it": "dobija", "no stamina left": "brak sił", "saves magicka": "oszczędza magię", "out of magicka": "brak magii", "low on health": "mało zdrowia",
    "a summon helps": "przywołaniec pomoże", "breaks the wind-up": "przerywa zamach", "the foe is warded": "wróg ma osłonę", "the foe is weak to it": "wróg jest na to słaby",
    "close fight: heal": "wyrównana walka: leczenie", "cheapest blow": "najtańszy cios", "best damage": "najwięcej obrażeń", "stays safe": "gra bezpiecznie",
    "guards for the big blow": "zasłania się przed mocnym ciosem", "a long fight: the beast hits hardest": "długa walka: bestia bije najmocniej",
    "a long fight: the Lord drains it dry": "długa walka: Władca wysysa go do dna",
  };
  /* "(…)" notes after a blow */
  const PAREN = [
    [/^(.+?) is already stunned$/, (m) => `${N(m[1])} już jest ogłuszony`], [/^(.+?) is still braced, no stun$/, (m) => `${N(m[1])} wciąż jest czujny, bez ogłuszenia`], [/^(.+?) shakes it off$/, (m) => `${N(m[1])} otrząsa się`],   // [stun]
    [/^guard −(\d+)$/, (m) => `garda −${m[1]}`], [/^blocked (\d+)%$/, (m) => `zablokowano ${m[1]}%`],
    [/^(?:you saw it coming|widzisz, co nadchodzi): (blocked|warded|dodged|covered|zablokowane|osłonięte|uniknięte)$/, (m) => `widzisz, co nadchodzi: ${{ blocked: "zablokowane", warded: "osłonięte", dodged: "uniknięte", covered: "osłonięte" }[m[1]] || m[1]}`],   // [qa_top] a boss's big blow, answered
    [/^caught on your shield (\d+)%$/, (m) => `na tarczy ${m[1]}%`], [/^you're poisoned$/, () => "zatrucie"], [/^you're bleeding$/, () => "krwawisz"],
    [/^you're burning$/, () => "płoniesz"], [/^−(\d+) chilled\/weak$/, (m) => `−${m[1]} wychłodzenie/słabość`], [/^still rattled$/, () => "wciąż w szoku"],
    [/^warded$/, () => "osłonięty"], [/^it reels but stays up$/, () => "chwieje się, ale stoi"], [/^it reels, but stands$/, () => "chwieje się, ale stoi"],
    [/^you stay on your feet$/, () => "ustałeś na nogach"], [/^perfect timing!$/, () => "idealne wyczucie!"], [/^mistimed$/, () => "nie w porę"], [/^perfect!$/, () => "idealnie!"], [/^shaky$/, () => "niepewnie"], [/^power attack$/, () => "potężny atak"],
    [/^sneak attack$/, () => "atak z ukrycia"], [/^dual cast$/, () => "podwójny czar"], [/^dual$/, () => "podwójnie"], [/^absorbed into magicka$/, () => "wchłonięte w magię"],
    [/^−(\d+) stamina$/, (m) => `−${m[1]} wytrzymałości`], [/^−(\d+) magicka$/, (m) => `−${m[1]} magii`], [/^−(\d+) stamina, winded$/, (m) => `−${m[1]} wytrzymałości, zadyszka`],
    [/^you're knocked back: winded, −(\d+) stamina$/, (m) => `odrzuca cię: zadyszka, −${m[1]} wytrzymałości`],
    [/^heals (\d+)$/, (m) => `leczy ${m[1]}`], [/^hits (\d+)% harder for (\d+) turns?$/, (m) => `bije o ${m[1]}% mocniej przez ${turns(m[2])}`],
    [/^your next melee blow does half$/, () => "twój następny cios wręcz zada połowę"], [/^your next blow may miss$/, () => "twój następny cios może chybić"],
    [/^(\d+)$/, (m) => m[1]], [/^−(\d+)$/, (m) => `−${m[1]}`], [/^\+(\d+)$/, (m) => `+${m[1]}`],
    [/^into the raised shield: −(\d+)$/, (m) => `w uniesioną tarczę: −${m[1]}`], [/^it's in the air: only a graze$/, () => "jest w powietrzu: tylko draśnięcie"],
    [/^(.+?)'s ward soaks (\d+)(%?)(, and breaks)?$/, (m) => `osłona (${N(m[1])}) pochłania ${m[2]}${m[3]}${m[4] ? " i pęka" : ""}`],
    [/^ward soaks (\d+)(%?)(, and breaks)?$/, (m) => `osłona pochłania ${m[1]}${m[2]}${m[3] ? " i pęka" : ""}`],
    [/^(.+?) sidesteps it$/, (m) => `${N(m[1])} robi unik`], [/^it breaks (.+?)'s wind-up!$/, (m) => `przerywa zamach: ${N(m[1])}!`],
    [/^the wind-up is lost$/, () => "zamach przepada"], [/^the last one$/, () => "ostatni"], [/^(\d+) more behind it$/, (m) => `za nim jeszcze ${m[1]}`],
    [/^some may go at your teammates$/, () => "część może trafić twoich kompanów"], [/^your gear decides$/, () => "decyduje twój ekwipunek"],
    [/^(.+?) more$/, (m) => `jeszcze ${m[1]}`], [/^no (.+)$/, (m) => `bez: ${N(m[1])}`], [/^(\d+) left$/, (m) => `zostało ${m[1]}`],
    [/^no stun.*$/, () => "bez ogłuszenia"], [/^critical$/, () => "krytyczne"], [/^blocked$/, () => "zablokowane"],
    [/^−(\d+)% damage$/, (m) => `−${m[1]}% obrażeń`], [/^out of time$/, () => "koniec czasu"], [/^stunned$/, () => "ogłuszony"],
  ];

  let busy = 0;
  /* a name, a move or a spell: the word list, then the game's dictionary, else as it is */
  function N(x) {
    if (x == null) return x;
    const t = String(x).trim();
    if (!t) return x;
    if (W[t] != null) return W[t];
    if (/^\d+$/.test(t)) return t;
    busy++; let r = null; try { r = T(t); } finally { busy--; }
    if (r != null) return r;
    if (W2[t] != null) return W2[t];
    const cap = t[0].toUpperCase() + t.slice(1);   // "the frost troll burns" → Frost troll
    if (cap !== t) { if (W[cap] != null) return W[cap]; busy++; try { r = T(cap); } finally { busy--; } if (r != null) return r; }
    return t;
  }
  const Ntg = (x) => (x === "you" ? "ty" : N(x));
  const na = (x) => (x === "you" ? "na ciebie" : `na: ${N(x)}`);
  /* "hits 12", "hits Lydia 12", "misses": the result of a blow after "…: " */
  function rt(x) {
    let m;
    if ((m = x.match(/^hits (\d+)(.*)$/))) return dmg(m[1]) + tail(m[2]);
    if ((m = x.match(/^hits (.+?) (\d+)(.*)$/))) return `${N(m[1])}: ${dmg(m[2])}` + tail(m[3]);
    if ((m = x.match(/^misses(.*)$/))) return "pudło" + tail(m[1]);
    if ((m = x.match(/^attacks, but you dodge(.*)$/))) { const tl = tail(m[1]); return tl == null ? null : "atakuje, ale robisz unik" + tl; }   // [qa3] the combat mod's dodge roll
    if ((m = x.match(/^([+−-]?\d+)(\s*\(.*|\s*\+flank.*)?$/))) { const tl = tail(m[2] || ""); return tl == null ? null : m[1] + tl; }
    if ((m = x.match(/^goes for (.+?)(\s*\(.*)?$/))) return `rzuca się na: ${N(m[1])}` + tail(m[2] || "");
    return body(x);
  }
  /* the end of a line: "(…)" notes, "+flank", "[AI] why", ", staggers it" */
  function tail(x) {
    if (!x) return "";
    let out = "", rest = x, m;
    for (let g = 0; rest && g < 12; g++) {
      if ((m = rest.match(/^\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/))) { const p = paren(m[1]); if (p == null) return null; out += ` (${p})`; rest = rest.slice(m[0].length); continue; }
      if ((m = rest.match(/^\s*\+flank/))) { out += " +z flanki"; rest = rest.slice(m[0].length); continue; }
      if ((m = rest.match(/^\s*\+sun fire/))) { out += " +słoneczny ogień"; rest = rest.slice(m[0].length); continue; }
      if ((m = rest.match(/^\s*\[AI\]\s*(.+)$/))) { const k = m[1].trim(), a = T(k) ?? AI[k] ?? N(k); out += ` [SI] ${a}`; rest = ""; continue; }
      if ((m = rest.match(/^, (staggers it|knocks them down|knocks their weapon aside|and breaks|staggers you)/))) {
        out += { "staggers it": ", ogłusza go", "knocks them down": ", przewraca", "knocks their weapon aside": ", wytrąca broń", "and breaks": " i pęka", "staggers you": ", chwiejesz się" }[m[1]];
        rest = rest.slice(m[0].length); continue;
      }
      if ((m = rest.match(/^\s*([+−-]?\d+%?)/))) { out += " " + m[1]; rest = rest.slice(m[0].length); continue; }
      if ((m = rest.match(/^, (.+?) is stunned and skips (its next turn|(\d+) turns)(, their weapon knocked aside)?!/))) { out += `, ${N(m[1])}: ogłuszenie, traci ${m[3] ? `${m[3]} tury` : "następną turę"}${m[4] ? ", broń wytrącona" : ""}!`; rest = rest.slice(m[0].length); continue; }   // [stun]
      if ((m = rest.match(/^, (.+?) is stunned!/))) { out += `, ${N(m[1])}: ogłuszenie!`; rest = rest.slice(m[0].length); continue; }
      if ((m = rest.match(/^\s*×(\d+)/))) { out += " ×" + m[1]; rest = rest.slice(m[0].length); continue; }
      if ((m = rest.match(/^\s*(\.|!|…)/))) { out += m[1]; rest = rest.slice(m[0].length); continue; }
      return null;
    }
    return rest ? null : out;
  }
  function paren(x) {
    for (const [re, f] of PAREN) { const m = x.trim().match(re); if (m) return f(m); }
    const b = body(x); if (b != null) return b;
    return polish(x) ? x : null;
  }
  /* already Polish (another module translated it at the source) */
  const polish = (x) => /[ąćęłńóśźż]|[pcrs]z|ow|ie/i.test(x) && !LEFT.test(x) && !/\b(the|of|and|you)\b/i.test(x);

  /* whole sentences, the heart of it: [regex, (m) => polish]. Names come back through N(), results through rt(), ends through tail(). */
  const S = [
    // --- dragons: a picture of the move, then the blow ("Frost breath rains down: Dragon hits 18")
    [/^(It dives and rakes (?:you|.+?) with its claws|Frost breath rains down|Fire breath rains down|It lands with a crash|It lands): (.+)$/,
      (m) => { const a = body(m[1]), b = body(m[2]) ?? rt(m[2]); return a == null || b == null ? null : `${a}: ${b}`; }],
    [/^It climbs high and circles, out of reach(.*)$/, () => "Wzbija się wysoko i krąży poza zasięgiem", 1],
    [/^(?:The )?(.+?) breaks off and withdraws$/, (m) => `${N(m[1])} przerywa walkę i się wycofuje`],
    // --- foes acting (foekit.js, engine.js, foeroles.js)
    [/^(.+?) hits (\d+), but you vanish into the shadows(.*)$/, (m) => `${N(m[1])} trafia (${m[2]}), ale znikasz w cieniu`, 3],
    [/^(.+?) hits (\d+)(.*)$/, (m) => `${N(m[1])} zadaje ${dmg(m[2])}`, 3],
    [/^(.+?) hits (.+?) (\d+)(.*)$/, (m) => `${N(m[1])} rani: ${N(m[2])} (${dmg(m[3])})`, 4],
    [/^(Power attack|Attack|Bash|Shield bash|Sneak attack) misses(.*)$/, (m) => `${N(m[1])}: pudło`, 2],
    [/^(.+?) misses(.*)$/, (m) => `${N(m[1])} pudłuje`, 2],
    [/^(.+?) goes for (.+?)$/, (m) => `${N(m[1])} rzuca się na: ${N(m[2])}`],
    [/^(.+?) slams you with a shield: (.+?)(\s*\(−\d+ stamina, winded\))?$/, (m) => `${N(m[1])} uderza cię tarczą: ${rt(m[2])}` + (m[3] ? tail(m[3]) : "")],
    [/^(.+?) slams a shield into (.+?): (.+)$/, (m) => `${N(m[1])} uderza tarczą ${m[2] === "you" ? "ciebie" : N(m[2])}: ${rt(m[3])}`],   // [stun]
    [/^(.+?) swings a shield at (you|.+?): (.+)$/, (m) => `${N(m[1])} zamachuje się tarczą ${na(m[2])}: ${rt(m[3])}`],
    [/^(.+?) raises a shield and braces(.*)$/, (m) => `${N(m[1])} unosi tarczę i zapiera się`, 2],
    [/^(.+?) lifts the weapon high, winding up a huge blow\.?$/, (m) => `${N(m[1])} unosi broń wysoko i bierze zamach do potężnego ciosu.`],
    [/^Guard or hit them hard!$/, () => "Zasłoń się albo uderz mocno!"],
    [/^(.+?) roars a war cry(.*)$/, (m) => `${N(m[1])} wydaje okrzyk bojowy`, 2],
    [/^(.+?) draws and takes careful aim at (you|.+?)\.\.\.$/, (m) => `${N(m[1])} napina łuk i starannie celuje ${m[2] === "you" ? "w ciebie" : "w: " + N(m[2])}…`],
    [/^(.+?) looses a poisoned arrow: (.+)$/, (m) => `${N(m[1])} wypuszcza zatrutą strzałę: ${rt(m[2])}`],
    [/^(.+?) casts a healing spell: \+(\d+)$/, (m) => `${N(m[1])} rzuca czar leczący: +${m[2]}`],
    [/^(.+?) casts (.+?): (.+)$/, (m) => `${N(m[1])} rzuca ${N(m[2])}: ${rt(m[3])}`],
    [/^(.+?) casts (.+?), but it misses$/, (m) => `${N(m[1])} rzuca ${N(m[2])}, ale chybia`],
    [/^(.+?) casts ([A-Z][\w' ]+)$/, (m) => `${N(m[1])} rzuca ${N(m[2])}`],
    [/^(.+?) raises a ward against your spells(.*)$/, (m) => `${N(m[1])} unosi osłonę przed twoimi czarami`, 2],
    [/^(.+?) cuts you with a poisoned blade: (.+)$/, (m) => `${N(m[1])} tnie cię zatrutym ostrzem: ${rt(m[2])}`],
    [/^(.+?) slashes with a poisoned blade: (.+)$/, (m) => `${N(m[1])} tnie zatrutym ostrzem: ${rt(m[2])}`],
    [/^(.+?) slips into the shadows(.*)$/, (m) => `${N(m[1])} znika w cieniu`, 2],
    [/^(.+?) pounces on (you|.+?): (.+)$/, (m) => `${N(m[1])} skacze ${na(m[2])}: ${rt(m[3])}`],
    [/^(.+?) pounces: (.+)$/, (m) => `${N(m[1])} skacze: ${rt(m[2])}`],
    [/^(.+?) mauls (you|.+?): (.+)$/, (m) => `${N(m[1])} szarpie ${m[2] === "you" ? "cię" : N(m[2])}: ${rt(m[3])}`],
    [/^(.+?) claws at (you|.+?): (.+)$/, (m) => `${N(m[1])} drapie ${m[2] === "you" ? "cię " : ""}pazurami${m[2] === "you" ? "" : " (" + N(m[2]) + ")"}: ${rt(m[3])}`],
    [/^(.+?) howls, hackles up(.*)$/, (m) => `${N(m[1])} wyje, jeży sierść`, 2],
    [/^(.+?) spits venom: (.+)$/, (m) => `${N(m[1])} pluje jadem: ${rt(m[2])}`],
    [/^(.+?)'s wounds close up: \+(\d+)$/, (m) => `Rany zasklepiają się (${N(m[1])}): +${m[2]}`],
    [/^(.+?) shouts FUS RO DAH! (.+)$/, (m) => `${N(m[1])} krzyczy FUS RO DAH! ${rt(m[2])}`],
    [/^(.+?) breathes frost: (.+)$/, (m) => `${N(m[1])} zieje mrozem: ${rt(m[2])}`],
    [/^(.+?) breathes fire: (.+)$/, (m) => `${N(m[1])} zieje ogniem: ${rt(m[2])}`],
    [/^(.+?) drains (?:your|(.+?)'s) life: (.+)$/, (m) => `${N(m[1])} wysysa życie${m[2] ? ` (${N(m[2])})` : ""}: ${rt(m[3])}`],
    [/^(.+?) reaches for (?:your|(.+?)'s) life: (.+)$/, (m) => `${N(m[1])} sięga po życie${m[2] ? ` (${N(m[2])})` : ""}: ${rt(m[3])}`],
    [/^(.+?) gulps down a healing potion: \+(\d+)$/, (m) => `${N(m[1])} łyka miksturę leczenia: +${m[2]}`],
    [/^(.+?) drinks a potion: (.+)$/, (m) => `${N(m[1])} pije miksturę: ${body(m[2]) ?? m[2]}`],
    [/^(.+?) brings the huge blow down: (.+)$/, (m) => `${N(m[1])} spuszcza potężny cios: ${rt(m[2])}`],
    [/^(.+?)'s aimed shot flies: (.+)$/, (m) => `${N(m[1])} oddaje wycelowany strzał: ${rt(m[2])}`],
    [/^(.+?)'s Fireball lands: (.+)$/, (m) => `Kula ognia (${N(m[1])}) spada: ${rt(m[2])}`],
    [/^(.+?)'s blow is absorbed into magicka$/, (m) => `Cios (${N(m[1])}) wsiąka w magię`],
    [/^(.+?)'s blow passes through you$/, (m) => `Cios (${N(m[1])}) przechodzi przez ciebie`],
    [/^(.+?) attacks, but you dodge$/, (m) => `${N(m[1])} atakuje, ale robisz unik`],
    [/^(.+?) refuses to fall \(Avoid Death\) and heals (\d+)$/, (m) => `${N(m[1])} nie chce paść (Unik przed śmiercią) i leczy ${m[2]}`],
    [/^(.+?) turns it back on you \((\d+)\)$/, (m) => `${N(m[1])} odbija to w ciebie (${m[2]})`],
    [/^(.+?) steps in front of you(?: \((.+)\))?$/, (m) => `${N(m[1])} zasłania cię` + (m[2] ? ` (${paren(m[2]) ?? N(m[2])})` : "")],
    [/^(.+?) steps in front of (.+?)(?: \((.+)\))?$/, (m) => `${N(m[1])} zasłania: ${N(m[2])}` + (m[3] ? ` (${paren(m[3]) ?? N(m[3])})` : "")],
    [/^(.+?) is stunned and can't act$/, (m) => `${N(m[1])} jest ogłuszony i nie może działać`],
    [/^(.+?) is down, so it turns to (.+)$/, (m) => `${N(m[1])} leży, więc zwraca się do: ${N(m[2])}`],
    [/^(.+?) took too long and keeps their guard up\.$/, (m) => `${N(m[1])} zwlekał za długo i trzyma gardę.`],
    [/^(.+?) is skipped and keeps their guard up\.?$/, (m) => `${N(m[1])} jest pomijany i trzyma gardę.`],
    [/^(.+?) heals you \+(\d+)$/, (m) => `${N(m[1])} leczy cię +${m[2]}`],
    [/^(.+?) heals (you|.+?) with (.+?): \+(\d+)$/, (m) => `${N(m[1])} leczy ${m[2] === "you" ? "cię" : N(m[2])}: ${N(m[3])} +${m[4]}`],
    [/^It dives and rakes you with its claws$/, () => "Nurkuje i orze cię pazurami"],
    [/^It dives and rakes (.+?) with its claws$/, (m) => `Nurkuje i orze pazurami: ${N(m[1])}`],
    [/^It climbs high and circles, out of reach$/, () => "Wzbija się wysoko i krąży poza zasięgiem"],
    [/^Frost breath rains down$/, () => "Spada mroźny oddech"], [/^Fire breath rains down$/, () => "Spada ognisty oddech"],
    [/^It lands with a crash$/, () => "Ląduje z hukiem"], [/^It lands$/, () => "Ląduje"],
    // --- you and your followers
    [/^(.+?) power attacks (\d+)(.*)$/, (m) => `${N(m[1])}: potężny atak ${m[2]}`, 3],
    [/^(.+?) power attacks$/, (m) => `${N(m[1])}: potężny atak`],
    [/^(.+?) attacks (\d+)(.*)$/, (m) => `${N(m[1])} atakuje: ${m[2]}`, 3],
    [/^(.+?) shoots (\d+)(.*)$/, (m) => `${N(m[1])} strzela: ${m[2]}`, 3],
    [/^(.+?) swings hard and misses$/, (m) => `${N(m[1])} bierze mocny zamach i pudłuje`],
    [/^(.+?) raises their shield$/, (m) => `${N(m[1])} unosi tarczę`],
    [/^(.+?) keeps their guard up$/, (m) => `${N(m[1])} trzyma gardę`],
    [/^(.+?) bites (\d+)(.*)$/, (m) => `${N(m[1])} gryzie: ${m[2]}`, 3],
    [/^(.+?) claws (\d+)(.*)$/, (m) => `${N(m[1])} drapie: ${m[2]}`, 3],
    [/^(.+?) mends (\d+)$/, (m) => `${N(m[1])} leczy się: ${m[2]}`],
    [/^(.+?) gets back up after the fight, badly hurt\.$/, (m) => `${N(m[1])} wstaje po walce, mocno ranny.`],
    [/^(Power attack|Attack|Bash|Shield bash|Sneak attack)( ×\d+)?(, staggers)?((?: \([^()]*\))*): (\d+)(.*)$/,
      (m) => { const t = tail(m[4]); return t == null ? null : `${N(m[1])}${m[2] || ""}${m[3] ? ", ogłusza" : ""}${t}: ${m[5]}`; }, 6],
    [/^You hold back and keep your guard up(.*)$/, () => "Wstrzymujesz się i trzymasz gardę", 1],
    [/^(Power attack|Attack|Bash|Shield bash) misses(.*)$/, (m) => `${N(m[1])}: pudło`, 2],
    [/^([A-Z][\w' ]+?) \(dual\): \+(\d+) health(.*)$/, (m) => `${N(m[1])} (podwójnie): +${m[2]} zdrowia`, 3],
    [/^([A-Z][\w' ]+?) \(dual\): (\d+)(.*)$/, (m) => `${N(m[1])} (podwójnie): ${m[2]}`, 3],
    [/^([A-Z][\w' ]+?) \(dual\)( misses)?(.*)$/, (m) => `${N(m[1])} (podwójnie)${m[2] ? ": pudło" : ""}`, 3],
    [/^([A-Z][\w' ]+?): \+(\d+) health(.*)$/, (m) => `${N(m[1])}: +${m[2]} zdrowia`, 3],
    [/^([A-Z][\w' ]+?) misses(.*)$/, (m) => `${N(m[1])}: pudło`, 2],
    [/^([A-Z][\w' ]+?) fizzles \(too advanced for you yet\)$/, (m) => `${N(m[1])} gaśnie (na razie za trudne dla ciebie)`],
    [/^\+(\d+) health(.*)$/, (m) => `+${m[1]} zdrowia`, 2],
    [/^Drinks (.+?): \+(\d+) health now, the rest over the next (\d+) rounds?(.*)$/, (m) => `Pijesz: ${N(m[1])}: +${m[2]} zdrowia teraz, reszta przez następne ${rounds(m[3])}`, 4],
    [/^Drinks (.+?): \+(\d+) (health|magicka|stamina)(.*)$/, (m) => `Pijesz: ${N(m[1])}: +${m[2]} ${{ health: "zdrowia", magicka: "magii", stamina: "wytrzymałości" }[m[3]]}`, 4],
    [/^Drinks (.+?)$/, (m) => `Pijesz: ${N(m[1])}`],
    [/^sets it burning: (\d+)(.*)$/, (m) => `podpala: ${m[1]}`, 2], [/^sets it burning(.*)$/, () => "podpala", 1],
    [/^chilled(.*)$/, () => "wychłodzony", 1], [/^you're burning(.*)$/, () => "płoniesz", 1],
    [/^jolted(.*)$/, () => "porażenie", 1],   // [qa_top] "jolted (−4 magicka) (guard −2)" stayed English when guard followed
    [/^fire cloak (\d+)$/, (m) => `płaszcz ognia ${m[1]}`], [/^frost cloak (\d+)$/, (m) => `płaszcz mrozu ${m[1]}`], [/^lightning cloak (\d+)$/, (m) => `płaszcz błyskawic ${m[1]}`],
    [/^you burn for (\d+)$/, (m) => `płoniesz: ${m[1]}`], [/^(?:the )?(.+?) burns for (\d+)$/, (m) => `${N(m[1])} płonie: ${m[2]}`],
    [/^you bleed (\d+)(.*)$/, (m) => `krwawisz: ${m[1]}`, 2], [/^(?:the )?(.+?) bleeds (\d+)$/, (m) => `${N(m[1])} krwawi: ${m[2]}`],
    [/^you take (\d+) from (poison|venom|burning|bleeding|frost|shock)$/, (m) => `tracisz ${m[1]}: ${{ poison: "trucizna", venom: "jad", burning: "ogień", bleeding: "krwawienie", frost: "mróz", shock: "porażenie" }[m[2]]}`],
    [/^(?:the )?(.+?) takes (\d+) from (poison|venom|burning|bleeding)$/, (m) => `${N(m[1])} traci ${m[2]}: ${{ poison: "trucizna", venom: "jad", burning: "ogień", bleeding: "krwawienie" }[m[3]]}`],
    [/^staggers you(.*)$/, () => "chwiejesz się", 1], [/^staggers it$/, () => "ogłusza go"],
    [/^Night Eye: you vanish into the dark$/, () => "Nocne oko: znikasz w ciemności"],
    [/^Ancestor's Wrath: flames wreathe you(.*)$/, () => "Gniew przodków: oplatają cię płomienie", 1],
    [/^(.+?): (?:the )?(.+?) flees in terror(.*)$/, (m) => `${N(m[1])}: ${N(m[2])} ucieka w przerażeniu`, 3],
    [/^(?:the )?(.+?) flees in terror(.*)$/, (m) => `${N(m[1])} ucieka w przerażeniu`, 2],
    [/^(.+?) shakes it off$/, (m) => `${N(m[1])} otrząsa się`],
    [/^The (.+?) circles overhead\.$/, (m) => `${N(m[1])} krąży nad głową.`],
    [/^Opening \+(\d+)(.*)$/, (m) => `Odsłona +${m[1]}`, 2], [/^opening! \+(\d+)(.*)$/, (m) => `odsłona! +${m[1]}`, 2],
    [/^Shatter! \+(\d+)(.*)$/, (m) => `Roztrzaskanie! +${m[1]}`, 2],
    [/^Steam! the burn goes off at once \(\+(\d+)\)$/, (m) => `Para! Oparzenie wybucha od razu (+${m[1]})`],
    [/^Thermal shock! \+(\d+)$/, (m) => `Szok termiczny! +${m[1]}`], [/^shatters the frost! \+(\d+)$/, (m) => `kruszy lód! +${m[1]}`],
    [/^left hand (\d+)(.*)$/, (m) => `lewa ręka ${m[1]}`, 2], [/^second arrow (\d+)(.*)$/, (m) => `druga strzała ${m[1]}`, 2],
    [/^you punch back (\d+)$/, (m) => `oddajesz pięścią ${m[1]}`], [/^you slip back into the shadows$/, () => "wracasz w cień"],
    [/^knocks the wind out of you$/, () => "wybija ci dech"], [/^Avoid Death heals you (\d+)$/, (m) => `Unik przed śmiercią leczy cię: ${m[1]}`],
    [/^can be enchanted$/, () => "można zakląć"],
    [/^Bashes with the bow \(no (.+?)\)$/, (m) => `Uderza łukiem (brak: ${N(m[1])})`],
    [/^Ambush!$/, () => "Zasadzka!"], [/^Victory!$/, () => "Zwycięstwo!"], [/^Defeated…$/, () => "{g:Pokonany|Pokonana}…"], [/^You got away\.$/, () => "Udało ci się uciec."],
    [/^(.+?) falls!$/, (m) => `${N(m[1])} pada!`],
    [/^A twig snaps\.$/, () => "Trzaska gałązka."], [/^(.+?) spots you!$/, (m) => `${N(m[1])} cię zauważa!`],
    [/^The dragon circles overhead\.$/, () => "Smok krąży nad głową."],
    [/^While it flies, melee blows only graze it and arrows can miss their mark; spells and shouts hit fully\.$/,
      () => "Gdy leci, ciosy wręcz tylko go drasną, a strzały mogą chybić; czary i okrzyki trafiają w pełni."],
  ];
  /* one sentence → Polish (null if it can't) */
  function body(s) {
    if (s == null) return null;
    const t = s.trim();
    if (!t) return s;
    if (W[t] != null) return W[t];
    for (const [re, f, tg] of S) {
      const m = t.match(re); if (!m) continue;
      let r = f(m); if (r == null || r.includes("null")) continue;
      if (tg) { const tl = tail(m[tg]); if (tl == null) continue; r += tl; }
      if (left(r)) continue;   // a looser rule caught it ("X casts Y, but it misses" as "… misses"): try the next one
      return r;
    }
    return null;
  }
  /* "role 2:  Move → target: text" and "Move: text" */
  const ICON = /^([\s-✦⚔☠♥✚★•⚡❄🔥]*)/u;
  function piece(p) {
    const lead = p.match(ICON)[1]; let s = p.slice(lead.length);
    if (!s) return p;
    let m, head = "";
    // a foe's role in a group: "archer:", "Strzelec 2:" (already Polish), "warrior 3:"
    if ((m = s.match(/^([a-z]+|[A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+)( \d+)?:\s+(.+)$/)) && (/^[a-z]+$/.test(m[1]) && W[m[1]] != null || /[ąćęłńóśźż]/.test(m[1]) || /^(Strzelec|Siepacz|Czarownik|Tarczownik|Nożownik|Szaman|Kapłan|Osiłek)$/.test(m[1]))) {
      head = `${W[m[1]] ?? m[1]}${m[2] || ""}: `; s = m[3];
      const l2 = s.match(ICON)[1]; head += l2; s = s.slice(l2.length);
    }
    // "Move → target: text"
    if ((m = s.match(/^([A-Z][A-Za-z' -]*?|\?\?\?) → (.+?): (.+)$/)) && moveName(m[1]) != null) {   // [qa_top] "???": a move hidden by the Veiled / Hush rooms
      const r = any(m[3]); if (r != null) return lead + head + `${moveName(m[1])} → ${Ntg(m[2])}: ${r}`;
    }
    if ((m = s.match(/^([A-Z][A-Za-z' -]*?|\?\?\?) → (.+)$/)) && moveName(m[1]) != null) return lead + head + `${moveName(m[1])} → ${Ntg(m[2])}`;
    // "Move: text" (a foe's move, or a spell of yours: "Flames: 12")
    if ((m = s.match(/^([A-Z][A-Za-z' -]*?): (.+)$/)) && moveName(m[1]) != null && !/^(Power attack|Attack|Bash|Shield bash|Night Eye|Ancestor's Wrath)$/.test(m[1])) {
      const r = any(m[2]) ?? (/^[+−-]?\d/.test(m[2]) ? tail(" " + m[2])?.trim() ?? null : null);
      if (r != null) return lead + head + `${moveName(m[1])}: ${r}`;
    }
    const r = any(s);
    if (r == null && (/^[A-Z][A-Za-z' -]*: \S/.test(s) || /^Combo! /.test(s))) {   // [qa_top] only "Name: text" pieces; a whole piece another file's patterns know ("Rite of Unmaking: you begin the rite (1× Void Salts used)…", "Unmaking: the … comes apart at the seams…")
      let w = null; try { w = typeof I18N !== "undefined" && I18N.tr ? I18N.tr(s) : null; } catch (e) { w = null; }
      if (w && w !== s && !left(w)) return lead + head + w;
    }
    return r == null ? null : lead + head + r;
  }
  /* a sentence, an already-Polish bit, or two sentences in one piece */
  function any(s) {
    let r = sentence(s);
    if (r == null) {   // already Polish, maybe with "+flank" or "[AI] why" on the end
      const k = s.match(/^(.*?)((?:\s*\+flank|\s*\[AI\].*)+)$/), body0 = k ? k[1] : s, tl = k ? tail(k[2]) : "";
      if (tl != null && polish(body0)) r = body0 + tl;
    }
    if (r == null && /[.!?] /.test(s)) {
      const bits = s.split(/(?<=[.!?])\s+/), out = bits.map((b) => sentence(b) ?? (polish(b) ? b : null));
      if (out.every((x) => x != null)) r = out.join(" ");
    }
    return r;
  }
  /* a spell/move name: known word, or the game's dictionary; "Flames (dual)" too */
  function moveName(x) {
    if (x === "???") return x;   // [qa_top] a veiled move keeps its question marks
    if (W[x] != null) return W[x];
    const d = x.match(/^(.+) \(dual\)$/); if (d) { const b = moveName(d[1]); return b == null ? null : b + " (podwójnie)"; }
    busy++; let r = null; try { r = T(x); } finally { busy--; }
    return r ?? W2[x] ?? null;
  }
  /* a sentence, with "(…)" notes and an "[AI]" reason glued on the end */
  function sentence(s) {
    const b = body(s); if (b != null) return b;
    // "Name (note) (note)": a bare name/spell with notes ("Flames (Thalmor patrol's ward soaks 31%)")
    let m = s.match(/^([A-Z][A-Za-z' -]*?)((?:\s*\([^()]*\))+.*)$/);
    if (m) { const n = moveName(m[1]); const tl = tail(m[2]); if (n != null && tl != null) return n + tl; }
    m = s.match(/^([A-Z][A-Za-z' -]*?)((?:\s*\[AI\].*))$/);
    if (m) { const n = moveName(m[1]); const tl = tail(m[2]); if (n != null && tl != null) return n + tl; }
    m = s.match(/^([A-Z][A-Za-z' -]*?)( \+flank.*)$/);
    if (m) { const n = moveName(m[1]); const tl = tail(m[2]); if (n != null && tl != null) return n + tl; }
    if ((m = s.match(/^([A-Z][A-Za-z' -]*?)$/))) return moveName(m[1]);
    return null;
  }
  /* English words that mean the line didn't come out whole */
  const LEFT = /(?<![\p{L}'])(you|your|you're|the|hits|misses|casts|attacks|takes|and|with|from|into|its|it|at|of|shoots|heals|raises|turn|turns|foe|blow|guard|stamina|health|magicka|damage|burning|poisoned|bleeding|chilled|winded|staggers|blocked|caught|more|round|rounds|still|steps|sets|but|for|is|an|over|next|rest|rains|down|dives|climbs|circles|breaks|off|withdraws|out|reach|up|flank|flees|terror|lands|gets|back|after|fight|badly|hurt|takes|aim|careful|draws|huge|lifts|now|against|drains|pounces|mauls|claws|spits|looses|slams|swings|slashes|cuts|roars|howls|slips|gulps|drinks|brings|reaches|breathes|shouts|refuses|dodge|vanish|punch|bleed|burns|bites|mends|shield|braces|arrow|blade|venom|potion|healing|spell|wounds|close|aimed|shot|flies|lands)(?![\p{L}'])/u;
  const left = (r) => LEFT.test(r.replace(/\b[A-Z][\w-]*(?: [a-z][\w-]*)?'s\b/g, ""));
  /* a quick test first, so the rest of the game's text doesn't pay for this: the longest word of every rule, move names, arrows */
  let CUE = null;
  function cue() {
    const words = new Set(["hits", "misses", "flank", "AI", "dual", "health", "stamina", "burning", "chilled", "staggers"]);
    for (const [re] of S) { const w = (re.source.replace(/\\./g, " ").match(/[A-Za-z']{4,}/g) || []).sort((a, b) => b.length - a.length)[0]; if (w) words.add(w); }
    for (const k of Object.keys(W)) if (/^[A-Z]/.test(k) && k.length > 3) words.add(k.split(" ")[0]);
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("→|·|\\b(" + [...words].map(esc).join("|") + ")\\b", "i");
  }
  const MEMO = new Map();
  function tr(line) {
    if (busy || typeof line !== "string" || line.length > 600 || line.includes("<")) return null;
    if (MEMO.has(line)) return MEMO.get(line);
    if (!(CUE ||= cue()).test(line)) return null;
    const r = tr1(line);
    if (MEMO.size > 4000) MEMO.clear();
    MEMO.set(line, r);
    return r;
  }
  function tr1(line) {
    busy++;
    try {
      const parts = line.split(" · ");
      const out = [];
      for (const p of parts) {
        if (!/[A-Za-z]{2}/.test(p)) { out.push(p); continue; }
        const r = piece(p);
        if (r == null) {
          // a piece someone else already made Polish ("Przechwycenie! …"), or a word the dictionary knows
          const d = T(p.trim());
          if (d != null) { out.push(p.replace(p.trim(), d)); continue; }
          if (!LEFT.test(p) && /[ąćęłńóśźż]/i.test(p)) { out.push(p); continue; }
          return null;
        }
        out.push(r);
      }
      const res = out.join(" · ");
      if (res === line || left(res)) return null;
      return res;
    } finally { busy--; }
  }
  return { tr, body, tail, paren, rt, N, W, AI, PAREN, S };
})();
I18N_EXTRA.pat.unshift([/^[\s\S]{3,600}$/, (m) => FIGHTLOG_PL.tr(m[0])]);   // first: it only answers when the whole line comes out Polish

/* ---------------------------------------------------------------- more fight lines, for FIGHTLOG_PL (they can sit inside a log line) */
FIGHTLOG_PL.S.push(
  [/^(.+? reaches into you and .+: (?:hits \d+|misses|.+))$/, (m) => { const r = I18N.tr(m[1]); return r && r !== m[1] ? r : null; }],   // [qa_top] the Erasers' blow (i18n_ncfoes.js says it) inside a log line
  [/^drains them$/, () => "wysysa z nich siły"], [/^Meridia's light bursts$/, () => "rozbłyska światło Meridii"],
  [/^(A|Another) (.+?) steps in!$/, (m) => `${m[1] === "A" ? "Wkracza" : "Wkracza kolejny"}: ${FIGHTLOG_PL.N(m[2])}!`],
  [/^Your (.+?) strikes (\d+)(.*)$/, (m) => `Twój przywołaniec (${FIGHTLOG_PL.N(m[1] === "summon" ? "Summon" : m[1])}) uderza: ${m[2]}`, 3],
  [/^You catch your breath \(\+(\d+) stamina(?:, \+(\d+) magicka)?\)$/, (m) => `Łapiesz oddech (+${m[1]} wytrzymałości${m[2] ? `, +${m[2]} magii` : ""})`],
  [/^You hit for (\d+)$/, (m) => `Trafiasz za ${m[1]}`], [/^(.+?) hits for (\d+)$/, (m) => `${FIGHTLOG_PL.N(m[1])} trafia za ${m[2]}`],
  [/^(.+?): two of them appear \((.+)\)$/, (m) => `${FIGHTLOG_PL.N(m[1])}: pojawia się dwóch (${FIGHTLOG_PL.N(m[2])})`],
  [/^(.+?): an? (.+?) appears$/, (m) => `${FIGHTLOG_PL.N(m[1])}: pojawia się ${FIGHTLOG_PL.N(m[2])}`],
  [/^You coat your (weapon|arrows) with (.+?)\.$/, (m) => `Nasączasz ${m[1] === "arrows" ? "strzały" : "broń"}: ${FIGHTLOG_PL.N(m[2])}.`],
  [/^The next hits? deliver(?:s)? it$/, () => "Następne trafienie go poda"],
  [/^You break away and (escape!?|run!)$/, () => "Wyrywasz się i uciekasz!"],
  [/^You try to break away, but can't$/, () => "Próbujesz się wyrwać, ale nie dajesz rady"],
  [/^You try to break away, but the (.+?) cuts you off \((\d+)%\)$/, (m) => `Próbujesz się wyrwać, ale ${FIGHTLOG_PL.N(m[1])} odcina ci drogę (${m[2]}%)`],
  [/^You try to run, but it cuts you off$/, () => "Próbujesz uciec, ale odcina ci drogę"],
  [/^You hold back and keep your guard up \(out of time\)$/, () => "Wstrzymujesz się i trzymasz gardę (koniec czasu)"],
  [/^Raises guard and jabs with the spear: (.+)$/, (m) => `Unosi gardę i dźga włócznią: ${m[1]}`],
  [/^Bought (.+?) for (\d+) gold\.$/, (m) => `Kupiono: ${FIGHTLOG_PL.N(m[1])} za ${m[2]} złota.`],
  [/^Sold (.+?) for (\d+) gold\.$/, (m) => `Sprzedano: ${FIGHTLOG_PL.N(m[1])} za ${m[2]} złota.`],
  [/^It mends you: \+(\d+) health$/, (m) => `Leczy cię: +${m[1]} zdrowia`],
  [/^(.+?) drinks a potion: (.+)$/, (m) => `${FIGHTLOG_PL.N(m[1])} pije miksturę: ${m[2]}`],
  [/^The (.+?) climbs out of reach and circles the town$/, (m) => `${FIGHTLOG_PL.N(m[1])} wzbija się poza zasięg i krąży nad miastem`],
  [/^(.+?) took too long and keeps their guard up\.$/, (m) => `${FIGHTLOG_PL.N(m[1])} zwlekał(a) za długo i trzyma gardę.`],
  [/^(.+?) got the party away\.$/, (m) => `${FIGHTLOG_PL.N(m[1])} wyprowadził(a) drużynę z walki.`],
  [/^No word from (.+?): the fight broke off\.$/, (m) => `Brak wieści od: ${FIGHTLOG_PL.N(m[1])}. Walka przerwana.`],
);

/* ---------------------------------------------------------------- fight screen words, buttons, chips, cards */
I18N_EXTRA.words = I18N_EXTRA.words || {};
((o) => { for (const [k, v] of Object.entries(o)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v; })({   // never overwrite another batch's word
  "The foe": "Wróg", "(it reels, but stands)": "(chwieje się, ale stoi)", Ally: "Sojusznik", Enter: "Enter", Leader: "Przywódca", Esc: "Esc", Space: "Spacja", Spacebar: "Spacja",
  "Smart AI picks the best move every turn: the right spell for the foe's weakness, power attacks when you have the stamina, healing only when the fight is close, potions and shouts saved for when they matter.":
    "Sprytna SI co turę wybiera najlepszy ruch: czar, na który wróg jest słaby, potężne ataki, gdy masz siły, leczenie tylko w wyrównanej walce, a mikstury i okrzyki zostawia na ważne chwile.",
  "The merchant won't trade with a wanted criminal.": "Kupiec nie handluje z poszukiwanym przestępcą.",
  "You don't know any fighting spells yet.": "Nie znasz jeszcze żadnych bojowych czarów.",
  ", knocks their weapon aside": ", wytrąca broń", ", knocks them down": ", przewraca", ", and breaks": " i pęka", ", staggers it": ", ogłusza go",
  "and −stamina": "i −wytrzymałość", "hits 25% harder for 2 turns": "bije o 25% mocniej przez 2 tury", "hits 25% harder for 3 turns": "bije o 25% mocniej przez 3 tury",
  "lands next turn": "trafi w następnej turze",
  "(absorbed into magicka)": "(wchłonięte w magię)", "(dual cast)": "(podwójny czar)", "(it reels but stays up)": "(chwieje się, ale stoi)", "(perfect timing!)": "(idealne wyczucie!)", "(mistimed)": "(nie w porę)", "(perfect!)": "(idealnie!)", "(shaky)": "(niepewnie)",
  "(power attack)": "(potężny atak)", "(sneak attack)": "(atak z ukrycia)", "(some may go at your teammates)": "(część może trafić twoich kompanów)", "(still rattled)": "(wciąż w szoku)",
  "(the last one)": "(ostatni)", "(the wind-up is lost)": "(zamach przepada)", "(you stay on your feet)": "(ustałeś na nogach)", "(you're burning)": "(płoniesz)",
  "(your gear decides)": "(decyduje twój ekwipunek)",
  "✚ Heal the leader": "✚ Ulecz przywódcę", "a long fight: the beast hits hardest": "długa walka: bestia bije najmocniej", "a long fight: the Lord drains it dry": "długa walka: Władca wysysa go do dna",
  "A Rescue spell can bring them back.": "Czar Ratunku może go podnieść.", Amulet: "Amulet", Arena: "Arena", Assassin: "Skrytobójca", "Battle healer": "Uzdrowiciel bitewny",
  "Fire mage": "Mag ognia", "Frost mage": "Mag mrozu", "Storm mage": "Mag burzy", "At the end of this round:": "Na koniec tej rundy:", "This round, before your next turn:": "W tej rundzie, przed twoją turą:",
  "Back to moves": "Wróć do ruchów", "Broke off": "Przerwano", "Can't act": "Nie może działać", "Not fighting": "Nie walczy",
  "Cast it from the Magic menu (Pack → Magic), outside fights.": "Rzucaj go z menu Magii (Plecak → Magia), poza walką.",
  "Find it in the Magic menu and use it in your next fight.": "Znajdziesz go w menu Magii; użyj go w następnej walce.",
  "Challenge withdrawn.": "Wyzwanie wycofane.", "Choose Health, Magicka or Stamina.": "Wybierz Zdrowie, Magię albo Wytrzymałość.", "Close the log": "Zamknij dziennik walki",
  "Combat wheel and timing ring": "Koło walki i pierścień wyczucia",
  "Combat wheel: your moves in a ring, and a timing ring for strikes and spells (Perfect +25%, a miss −20%). Tap to switch to cards.":
    "Koło walki: twoje ruchy w kręgu i pierścień wyczucia przy ciosach i czarach (Idealnie +25%, pudło −20%). Dotknij, by wrócić do kart.",
  "Crafting material": "Materiał rzemieślniczy", "Cures diseases": "Leczy choroby", Ingredient: "Składnik", Trophy: "Trofeum", "Valuable · sells well": "Cenne · dobrze się sprzedaje",
  "Deal with the encounter first.": "Najpierw rozpraw się ze spotkaniem.", "Drag a healing spell, scroll or potion here to use it on them.": "Przeciągnij tu czar leczący, zwój albo miksturę, by go uleczyć.",
  "Drag a potion onto yourself, or tap it": "Przeciągnij miksturę na siebie albo ją dotknij", "Drag a spell onto its target, or tap Cast": "Przeciągnij czar na cel albo dotknij Rzuć",
  Drink: "Wypij", "Duels happen in the Arena in Windhelm.": "Pojedynki odbywają się na Arenie w Wichrowym Tronie.", Windhelm: "Wichrowy Tron",
  "End of the round…": "Koniec rundy…", "Enraged: hits 25% harder.": "Wściekły: bije o 25% mocniej.", Escaped: "Ucieczka", "Fight log, tap for the full log": "Dziennik walki, dotknij, by zobaczyć cały",
  Filter: "Filtr", "Full fight log": "Cały dziennik walki", "Guard, or hit it hard to break it.": "Zasłoń się albo uderz mocno, żeby to przerwać.",
  "In the shadows: your next blow may miss.": "W cieniu: twój następny cios może chybić.", "Its next move comes here first.": "Jego następny ruch trafi najpierw tutaj.",
  "Last round:": "Ostatnia runda:", "Last round: you dealt": "Ostatnia runda: zadałeś", "you dealt": "zadałeś", took: "otrzymałeś", healed: "uleczyłeś",
  "Left-hand weapon put away.": "Broń w lewej ręce schowana.", "Let go on a teammate": "Puść na kompanie", "Let go on the foe": "Puść na wrogu", "Let go on yourself or a teammate": "Puść na sobie lub kompanie",
  "No healing potions.": "Brak mikstur leczenia.", "No level-up to spend.": "Brak awansu do wydania.", "No potions or scrolls.": "Brak mikstur i zwojów.", "No stables here.": "Tu nie ma stajni.",
  "Only one-handed weapons fit in your left hand.": "W lewej ręce zmieści się tylko broń jednoręczna.", "Party fight": "Walka drużyny", "Pick a filled soul gem.": "Wybierz pełny kamień dusz.",
  "Pick an enchanted weapon or a staff.": "Wybierz zaklętą broń albo kostur.", "Pin to": "Przypnij do", "Quick slots": "Szybkie sloty",
  "Quick slots: tap ★ next to a spell or potion to pin it here": "Szybkie sloty: dotknij ★ obok czaru lub mikstury, by go tu przypiąć",
  Readies: "Szykuje", "Shield raised: your next melee blow does half.": "Tarcza uniesiona: twój następny cios wręcz zada połowę.", "Shield taken off (two-handed weapon).": "Tarcza zdjęta (broń dwuręczna).",
  "Shield taken off.": "Tarcza zdjęta.", "Skyrim is across the sea. Take the boat from the Raven Rock docks (Area tab).": "Skyrim leży za morzem. Weź łódź z przystani w Kruczej Skale (karta Okolica).",
  "Taking aim: a big shot lands next turn. Guard, or hit it hard to throw it off.": "Celuje: w następnej turze padnie mocny strzał. Zasłoń się albo uderz mocno, by go wytrącić.",
  "Tap Cast, or drag onto a target": "Dotknij Rzuć albo przeciągnij na cel", "Tap to use, or drag onto someone": "Dotknij, by użyć, albo przeciągnij na kogoś",
  "Tap when the needle is in the bright zone": "Dotknij, gdy wskazówka jest w jasnym polu", "That can't be equipped.": "Tego nie da się założyć.", "That challenge has expired.": "To wyzwanie wygasło.",
  "That challenge is gone.": "Tego wyzwania już nie ma.", "That's not a spell tome.": "To nie jest księga czarów.", "The fight broke off.": "Walka została przerwana.", "The fight is over.": "Walka skończona.",
  "The party was beaten.": "Drużyna przegrała.", "too risky: you won't try": "zbyt ryzykowne: nie spróbujesz", "you'll always try to sneak up": "zawsze spróbujesz się podkraść",
  "you'll try to sneak up": "spróbujesz się podkraść", "you walk in openly": "wchodzisz otwarcie", "Turn-based fight": "Walka turowa", "Victory — continue": "Zwycięstwo — dalej",
  "Ward up: soaks damage from your spells.": "Osłona uniesiona: pochłania obrażenia od twoich czarów.", "Weapon charge": "Ładunek broni", "What the foe will do": "Co zrobi wróg",
  "Where do you want to wake up?": "Gdzie chcesz się obudzić?", "Winding up: a huge blow lands next turn. Guard, or hit it hard to break it.": "Bierze zamach: w następnej turze spadnie potężny cios. Zasłoń się albo uderz mocno, żeby go przerwać.",
  "You already know that spell.": "Znasz już ten czar.", "You break away and escape": "Wyrywasz się i uciekasz", "You can only choose a temple right after you die.": "Świątynię możesz wybrać tylko zaraz po śmierci.",
  "You can't do that now": "Nie możesz tego teraz zrobić", "You have no poison": "Nie masz trucizny", "You haven't found that town yet.": "Jeszcze nie odkryłeś tego miasta.", "You…": "Ty…",
  "Your ally": "Twój sojusznik", "Your leader": "Twój przywódca", "Your next 2 hits also deliver:": "Twoje następne 2 trafienia podadzą też:", "Your next hit also delivers:": "Twoje następne trafienie poda też:",
  "Your party wins the fight together": "Drużyna wygrywa walkę razem", "Your stake is back.": "Stawka wraca do ciebie.", "Your stake is held by the arena master.": "Twoją stawkę trzyma mistrz areny.",
  "Your summon acts…": "Twój przywołaniec działa…", "Your two-handed weapon needs both hands.": "Broń dwuręczna potrzebuje obu rąk.",
  "Your journey was interrupted: the map was re-measured from the real game.": "Twoja podróż została przerwana: mapę przemierzono na nowo według prawdziwej gry.",
  "Your journey was interrupted: the world map was redrawn to match Skyrim's real layout.": "Twoja podróż została przerwana: mapę świata narysowano od nowa, zgodnie z prawdziwym Skyrim.",
  "The world map now matches Skyrim 1:1 — coast, borders, holds, roads and every place where it really is.": "Mapa świata odpowiada teraz Skyrim 1:1: wybrzeże, granice, krainy, drogi i każde miejsce tam, gdzie naprawdę leży.",
  "Your tactics were fixed: rules you added under \"Always → Attack\" never fired. They now come first.": "Naprawiono twoją taktykę: zasady dodane pod „Zawsze → Atak” nigdy nie działały. Teraz idą pierwsze.",
  "Chance to stay hidden:": "Szansa, że zostaniesz w ukryciu:", "Choose a temple": "Wybierz świątynię", "(the storm answers)": "(burza odpowiada)",
  Another: "Kolejny", Their: "Jego", Your: "Twój", They: "Ta osoba", "A sneak blow can't fell a strong foe outright.": "Cios z ukrycia nie powali silnego wroga od razu.",
  "Victory!": "Zwycięstwo!", "Defeated…": "{g:Pokonany|Pokonana}…", "You got away.": "Udało ci się uciec.", "Ambush!": "Zasadzka!", "Round": "Runda",
  "Chilled: your stamina doesn't come back this round.": "Wychłodzony: twoja wytrzymałość nie wraca w tej rundzie.", "Jolted: the shock drained some magicka.": "Porażony: wstrząs wyssał trochę magii.",
  Burning: "Płonie", Bleeding: "Krwawi", Poisoned: "Zatruty", Chilled: "Wychłodzony", Jolted: "Porażony", Bleed: "Krwawienie", Burn: "Oparzenie", Poison: "Trucizna",
  "healing at the end of the round": "leczenie na koniec rundy", Next: "Dalej",
  // a foe's kind in a group (foegroups.js), shown next to its name
  warrior: "wojownik", brute: "osiłek", archer: "łucznik", mage: "mag", rogue: "łotr", healer: "uzdrowiciel", chief: "herszt",
  // fight mini-games: how to play each one (mg_games.js)
  "Stab on each beat: three quick ones": "Dźgaj w rytm: trzy szybkie", "Stab twice, on the beats": "Dźgnij dwa razy, w rytm",
  "Swipe along the arc, let go as the glint reaches the end": "Przesuń wzdłuż łuku i puść, gdy błysk dojdzie do końca", "Hold to wind up, let go at the top": "Przytrzymaj, by wziąć zamach, puść na szczycie",
  "Tap as the mace swings through the bottom": "Dotknij, gdy buzdygan przechodzi przez dół", "Hold, let go in the gold, then tap on the mark": "Przytrzymaj, puść na złocie, potem dotknij znacznika",
  "Hold to charge, let go in the sweet spot (not too long!)": "Przytrzymaj, by naładować, puść w najlepszym miejscu (nie za długo!)", "Tap as the hammer hits the ring": "Dotknij, gdy młot uderza w pierścień",
  "Thrust when the gap lines up": "Pchnij, gdy luka się zrówna", "Hold to draw, let go on the gold ring": "Przytrzymaj, by napiąć, puść na złotym pierścieniu",
  "Tap when the crosshair settles on the mark": "Dotknij, gdy celownik zatrzyma się na znaczniku", "Tap left or right as each side lights up": "Dotknij lewej albo prawej, gdy dana strona się zaświeci",
  "Tap left, then right, as each blade hits the line": "Dotknij lewej, potem prawej, gdy każde ostrze dotknie linii", "Press as the blow meets your shield": "Naciśnij, gdy cios spotka twoją tarczę",
  "Raise your shield as the arrow arrives": "Unieś tarczę, gdy nadlatuje strzała", "Block as the claws strike": "Blokuj, gdy uderzają pazury", "Block as the spell hits": "Blokuj, gdy trafia czar",
  "Shove forward as the foe meets your shield": "Pchnij do przodu, gdy wróg wpadnie na tarczę", "Hold on the first word, let go on the last": "Przytrzymaj na pierwszym słowie, puść na ostatnim",
  "Hold as the word glows, let go on its echo": "Przytrzymaj, gdy słowo świeci, puść na jego echu", "Strike while the foe looks away": "Uderz, gdy wróg odwraca wzrok",
  "Hold steady on the crystal until the frost fills": "Trzymaj równo na krysztale, aż wypełni go mróz", "Drag the light from you to your ally": "Przeciągnij światło od siebie do sojusznika",
  "Turn each piece until its spike meets a dot": "Obracaj każdy element, aż jego kolec trafi w kropkę", "Tap the star in order, then hold the portal open": "Dotykaj gwiazdy po kolei, potem przytrzymaj portal otwarty",
  "Tap the mirror image of each glowing point": "Dotykaj lustrzanego odbicia każdego świecącego punktu", "Both thumbs: tap each orb on the line": "Oba kciuki: dotykaj każdej kuli na linii",
  "Mini games in combat should be unique by weapon type, by spell school, by action.": "Minigry w walce różnią się teraz zależnie od broni, szkoły magii i ruchu.",
  // arena months (official Polish Skyrim calendar)
  "Morning Star": "Gwiazda Poranna", "Sun's Dawn": "Wschód Słońca", "First Seed": "Pierwszy Siew", "Rain's Hand": "Ręka Deszczu", "Second Seed": "Drugi Siew", Midyear: "Połowa Roku",
  "Sun's Height": "Szczyt Słońca", "Last Seed": "Ostatni Siew", Hearthfire: "Domowe Ognisko", Frostfall: "Pierwsze Mrozy", "Sun's Dusk": "Zmierzch Słońca", "Evening Star": "Gwiazda Wieczorna",
  // horse names at the stables
  Ash: "Popiół", Ember: "Żar", Lucky: "Szczęściarz", Mead: "Miodek", "Old Bessie": "Stara Bessie", Thunder: "Grom", Arvak: "Arvak", Speech: "Retoryka",
});
/* fight sentences with names and numbers in them (sentence patterns: each sentence of a text on its own) */
if (typeof I18N_STORY !== "undefined") I18N_STORY.pats.push(
  ["Hasted: speed +{n}", "Przyspieszenie: szybkość +{n}"],
  ["Staggered: moved back {n} place", "Ogłuszony: cofnięty o {n} miejsce"], ["Staggered: moved back {n} places", "Ogłuszony: cofnięty o {n} {n:pl:miejsce|miejsca|miejsc}"],
  ["{a} · ★ pins to quick slots", "{a} · ★ przypina do szybkich slotów"],
  ["{name} attacks: about {n} damage (dragons fly, land and breathe as they please).", "{name} atakuje: około {n} obrażeń (smoki latają, lądują i zieją, kiedy chcą)."],
  ["{name} will heal itself about {n}.", "{name} wyleczy się o około {n}."],
  ["{name}: {move} ({note}). No damage this turn.", "{name}: {move} ({note}). W tej turze bez obrażeń."],
  ["{name}: {move} this turn.", "{name}: w tej turze {move}."],
  ["{name}: {move} for about {n} damage.", "{name}: {move}, około {n} obrażeń."],
  ["{name}: {move} for about {n} damage {note}.", "{name}: {move}, około {n} obrażeń {note}."],
  ["Your armour and guard are counted.", "Twój pancerz i garda są wliczone."], ["Their armour and guard are counted.", "Jego pancerz i garda są wliczone."],
  ["{name}: you lose {n} health each time a foe acts, {k} more times.", "{name}: tracisz {n} zdrowia przy każdym ruchu wroga, jeszcze {k} {k:pl:raz|razy|razy}."],
  ["A Cure Poison potion or winning the fight ends it.", "Kończy to antidotum albo wygrana walka."],
  ["Burning: −{n} health at the end of the round, {k} more rounds.", "Płoniesz: −{n} zdrowia na koniec rundy, jeszcze {k} {k:pl:runda|rundy|rund}."],
  ["Healing: +{n} health at the end of each round, {k} more.", "Leczenie: +{n} zdrowia na koniec każdej rundy, jeszcze {k}."],
  ["Guard up: the next blows do {n}% less.", "Garda uniesiona: następne ciosy zadadzą o {n}% mniej."],
  ["burning: {n} at the end of the round, {k} more", "ogień: {n} na koniec rundy, jeszcze {k}"],
  ["poison: {n} each foe turn, {k} more", "trucizna: {n} w każdej turze wroga, jeszcze {k}"], ["venom: {n} each foe turn, {k} more", "jad: {n} w każdej turze wroga, jeszcze {k}"],
  ["bleeding: {n} each foe turn, {k} more", "krwawienie: {n} w każdej turze wroga, jeszcze {k}"],
  ["{n} foe blow aimed at you this round", "{n} cios wroga wymierzony w ciebie w tej rundzie"], ["{n} foe blows aimed at you this round", "{n} {n:pl:cios|ciosy|ciosów} wroga wymierzone w ciebie w tej rundzie"],
  ["{n} foe action left this round", "w tej rundzie wrogowi został {n} ruch"], ["{n} foe actions left this round", "w tej rundzie wrogowi zostało {n} {n:pl:ruch|ruchy|ruchów}"],
  ["{n} foe actions left this round (some may go at your teammates)", "w tej rundzie wrogowi zostało {n} {n:pl:ruch|ruchy|ruchów} (część może trafić twoich kompanów)"],
  ["Channelling a Fireball at your {row} row: it lands on its next move.", "Skupia Kulę ognia na twoim rzędzie ({row}): spadnie przy jego następnym ruchu."],
  ["Bash it, shock it, stun or stagger it to break it.", "Uderz tarczą, poraź, ogłusz albo zachwiej go, żeby to przerwać."],
  ["{name} beat you in the Arena. Rating {n}.", "{name} pokonał cię na Arenie. Ranking {n}."],
  ["{name} beat you in the Arena and took your {g} gold. Rating {n}.", "{name} pokonał cię na Arenie i zabrał twoje {g} złota. Ranking {n}."],
  ["You beat {name} in the Arena. Rating {n}.", "Pokonujesz: {name} na Arenie. Ranking {n}."], ["You beat {name} in the Arena: +{g} gold. Rating {n}.", "Pokonujesz: {name} na Arenie: +{g} złota. Ranking {n}."],
  ["{name} goes down on one knee.", "{name} pada na jedno kolano."], ["You win. Rating {n}.", "Wygrywasz. Ranking {n}."], ["You win {g} gold. Rating {n}.", "Wygrywasz {g} złota. Ranking {n}."],
  ["You end up on one knee.", "Lądujesz na jednym kolanie."], ["{name} wins. Rating {n}.", "Wygrywa: {name}. Ranking {n}."], ["{name} wins the {g} gold. Rating {n}.", "{name} wygrywa {g} złota. Ranking {n}."],
  ["{name} must be in Windhelm too.", "{name} też musi być w Wichrowym Tronie."], ["They must be in Windhelm too.", "Ta osoba też musi być w Wichrowym Tronie."],
  ["{name} turned down your challenge.", "{name} odrzuca twoje wyzwanie."], ["The arena master calls time.", "Mistrz areny ogłasza koniec czasu."], ["{name} looked the stronger.", "Silniejszy okazał się: {name}."],
  ["You only have {n} gold.", "Masz tylko {n} złota."], ["The hunter laughs.", "Łowca się śmieje."],
  ["{item} taken off (needs both hands).", "Zdjęto: {item} (potrzeba obu rąk)."],
  ["{foe} wore you down over {n} round; its hardest blow took {h} health.", "{foe} zmęczył cię w {n} rundę; najmocniejszy cios zabrał {h} zdrowia."],
  ["{foe} wore you down over {n} rounds; its hardest blow took {h} health.", "{foe} zmęczył cię w {n} {n:pl:rundę|rundy|rund}; najmocniejszy cios zabrał {h} zdrowia."],
  ["{name} is fighting.", "{name} walczy."], ["Your turn comes up in the turn order.", "Twoja tura przyjdzie w kolejce."], ["Fighting beside {name}", "Walczysz u boku: {name}"],
  ["Killed by {name}.", "Zabity przez: {name}."], ["You wake up in {place}'s temple.", "Budzisz się w świątyni: {place}."], ["Pick the temple you want to go to.", "Wybierz świątynię, do której chcesz trafić."],
  ["Your gear ({n} item) and {g} gold dropped where you fell; you kept the rest of your gold and your pack.", "Twój ekwipunek ({n} przedmiot) i {g} złota zostały tam, gdzie padłeś; resztę złota i plecak zachowujesz."],
  ["Your gear ({n} items) and {g} gold dropped where you fell; you kept the rest of your gold and your pack.", "Twój ekwipunek ({n} {n:pl:przedmiot|przedmioty|przedmiotów}) i {g} złota zostały tam, gdzie padłeś; resztę złota i plecak zachowujesz."],
  ["Never used: rule {n} (always attack) is above it.", "Nigdy nieużywana: wyżej stoi zasada {n} (zawsze atakuj)."],
  ["The shops are closed ({t}).", "Sklepy są zamknięte ({t})."], ["They open at 06:00.", "Otwierają się o 6:00."],
  ["The world map was redrawn.", "Mapę świata narysowano od nowa."], ["You find yourself in {place}.", "Jesteś w: {place}."],
  ["The {item} is bound to you.", "{item} jest z tobą związany."], ["No merchant will take it.", "Żaden kupiec tego nie weźmie."],
  ["Weak to {el}: {el2} spells do {n}% more.", "Słaby na {el}: czary tego żywiołu zadają o {n}% więcej."],
  ["You arrive in {place}.", "Docierasz do: {place}."], ["You bought {horse}.", "Kupujesz konia: {horse}."], ["You travel {n}× faster.", "Podróżujesz {n}× szybciej."],
  ["You break off the fight and leave {foe} behind.", "Przerywasz walkę i zostawiasz za sobą: {foe}."], ["You defeat {foe}.", "Pokonujesz: {foe}."],
  ["You drink a {item} ({a} → {b} health).", "Pijesz: {item} ({a} → {b} zdrowia)."],
  ["You found {name}'s abandoned bag and took {g} gold and their things.", "Znajdujesz porzuconą torbę ({name}) i zabierasz {g} złota oraz rzeczy."],
  ["You recovered your bag ({g} gold).", "Odzyskujesz swoją torbę ({g} złota)."], ["You slip past {foe} unseen.", "Przemykasz niezauważony obok: {foe}."],
  ["You try to escape, but {foe} catches you!", "Próbujesz uciec, ale dopada cię: {foe}!"], ["A twig snaps.", "Trzaska gałązka."], ["{foe} spots you!", "{foe} cię zauważa!"],
  ["You only have one of those.", "Masz tylko jeden taki."], ["Hold another weapon in your right hand.", "Weź inną broń do prawej ręki."],
  ["Slipped past {foe}", "Przemknąłeś obok: {foe}"], ["Escaped {foe}", "Uciekłeś przed: {foe}"], ["Paid off your {hold} bounty ({g} gold)", "Spłacono nagrodę za głowę w: {hold} ({g} złota)"],
  ["Arrived at {place}", "Dotarłeś do: {place}"], ["Broke off the fight with {foe}", "Przerwałeś walkę z: {foe}"],
  // pieces of fight lines the log translator also handles (here for the sentence engine, tooltips and the audit)
  ["({name}'s ward soaks {n})", "(osłona ({name}) pochłania {n})"], ["({name}'s ward soaks {n}, and breaks)", "(osłona ({name}) pochłania {n} i pęka)"],
  ["(ward soaks {n})", "(osłona pochłania {n})"], ["(ward soaks {n}, and breaks)", "(osłona pochłania {n} i pęka)"], ["({name} sidesteps it)", "({name} robi unik)"],
  ["({n} more behind it)", "(za nim jeszcze {n})"], ["(into the raised shield: −{n})", "(w uniesioną tarczę: −{n})"], ["(it breaks {name}'s wind-up!)", "(przerywa zamach: {name}!)"],
  ["· ✦ Steam! the burn goes off at once (+{n})", "· ✦ Para! Oparzenie wybucha od razu (+{n})"], ["· ✦ Thermal shock! +{n}", "· ✦ Szok termiczny! +{n}"], ["· shatters the frost! +{n}", "· kruszy lód! +{n}"],
  ["two of them appear ({name})", "pojawia się dwóch ({name})"], ["You hit for {n}", "Trafiasz za {n}"], ["You catch your breath (+{n} stamina)", "Łapiesz oddech (+{n} wytrzymałości)"],
  ["You catch your breath (+{n} stamina, +{m} magicka)", "Łapiesz oddech (+{n} wytrzymałości, +{m} magii)"],
  ["You coat your {what} with {poison}.", "Nasączasz: {what}, trucizną: {poison}."], ["The next hit delivers it", "Następne trafienie ją poda"], ["The next hits deliver it", "Następne trafienia ją podadzą"],
  ["{name} turned down your challenge. Your stake is back.", "{name} odrzuca twoje wyzwanie. Stawka wraca do ciebie."],
  ["{name}: {move} ({note}). No damage this turn. Guard, or hit it hard to break it.", "{name}: {move} ({note}). W tej turze bez obrażeń. Zasłoń się albo uderz mocno, żeby to przerwać."],
  ["The {foe} knocked you down.", "{foe} cię powalił."], ["{foe} knocked you down.", "{foe} cię powalił."], ["You lose nothing: get your breath back and carry on.", "Nic nie tracisz: złap oddech i ruszaj dalej."],
  ["You learned {spell}.", "Uczysz się czaru: {spell}."], ["That costs {n} gold.", "To kosztuje {n} złota."], ["You have {n}.", "Masz {n}."],
  ["You count out {n} gold.", "Odliczasz {n} złota."], ["\"Pleasure doing business.\"", "„Miło robić z tobą interesy.”"], ["Your bounty in {hold} is cleared.", "Nagroda za twoją głowę w: {hold} jest skasowana."],
  ["You're inside {place}.", "Jesteś w środku: {place}."], ["Leave it first.", "Najpierw stamtąd wyjdź."],
  ["You reached level {n}!", "Osiągasz poziom {n}!"],
);
