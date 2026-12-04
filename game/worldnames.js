/* worldnames.js: OUR OWN NAMES for everything that came from Skyrim (the land, holds, towns, places, races, gods,
   factions, creatures, people, materials, words). [OURS] Remigiusz, 2 Dec 2026: "everything renamed to our original game;
   same map, same places and creatures, only new names". The naming bible is NAMES2.md (made from worldnames_data.js).

   ONLY WITH THE NEW CAMPAIGN ON (CAMPAIGN2): the live game keeps its names until the release.
   DISPLAY ONLY: ids, saves, quest keys and network messages keep the old names; this layer changes what is SHOWN:
     - every text node and the title/placeholder/aria-label of every element (a MutationObserver, set up AFTER the Polish
       screen translator so it sees the final text), skipping inputs, text areas and [data-norename];
     - canvas text (map labels, fight scenes): fillText/strokeText/measureText. This hook is installed BEFORE i18n.js
       hooks the canvas, so Polish is translated first and renamed after.
   ENGLISH and POLISH: English text swaps old English names for new ones; Polish text swaps every case form of the old
   Polish name (Biała Grań, Białej Grani, Białą Granią…) for the same case of the new one, and an English old name
   left inside Polish text becomes the new Polish name (nominative).
   WORLDNAMES.rn(text, lang?) → renamed text (pure; cached). WORLDNAMES.on() → layer active. WORLDNAMES.list() → table. */
const WORLDNAMES = (() => {
  const DATA = typeof WORLDNAMES_DATA !== "undefined" ? WORLDNAMES_DATA : (typeof globalThis !== "undefined" && globalThis.WORLDNAMES_DATA) || [];
  /* forms: 12 slots, singular then plural: nom gen dat acc ins loc | nom gen dat acc ins loc */
  const SLOTS = 12;
  const split = (s) => (s == null || s === "" ? [] : String(s).split("|"));
  const ENTRIES = [];
  const EN = new Map(), PL = new Map(), PLEN = new Map(), CS = new Set(), PLF = new Map(), PLENF = new Map(), STEM = new Map();
  function addPair(map, from, to) { if (!from || !to || from === to) return; if (!map.has(from)) map.set(from, to); }
  /* the old Polish forms: from the entry, else the Polish place cases the game already has (i18n_names_places.js),
     else the Polish name the translator shows for the old English name (nominative only) */
  function oldPolish(oldEn) {
    const first = oldEn.split("/")[0];
    try { if (typeof I18N_PLACE_CASES !== "undefined" && I18N_PLACE_CASES[first]) return I18N_PLACE_CASES[first].join("|"); } catch (e) { /* fine */ }
    try {
      if (typeof I18N !== "undefined") {
        const pl = I18N.name ? I18N.name("place", first, first) : null;
        const pl2 = pl && pl !== first ? pl : (I18N.tr ? I18N.tr(first) : null);
        if (pl2 && pl2 !== first) return pl2;
      }
    } catch (e) { /* fine */ }
    return "";
  }
  function trPl(en) {
    try { if (typeof I18N !== "undefined" && I18N.tr) { const t = I18N.tr(en); if (t && t !== en && !/[{}]/.test(t)) return t; } } catch (e) { /* fine */ }
    return "";
  }
  /* place names: the head word declines and the rest stays ("Kurhan pod Urwiskiem" → "Kurhanu pod Urwiskiem"), so a
     place given only in the nominative gets all six cases from its head word, old and new alike */
  const HEAD = {};
  for (const h of ("Kurhan|Kurhanu|Kurhanowi|Kurhan|Kurhanem|Kurhanie;Jaskinia|Jaskini|Jaskini|Jaskinię|Jaskinią|Jaskini;Grota|Groty|Grocie|Grotę|Grotą|Grocie;" +
    "Kopalnia|Kopalni|Kopalni|Kopalnię|Kopalnią|Kopalni;Fort|Fortu|Fortowi|Fort|Fortem|Forcie;Wieża|Wieży|Wieży|Wieżę|Wieżą|Wieży;Wieże|Wież|Wieżom|Wieże|Wieżami|Wieżach;" +
    "Świątynia|Świątyni|Świątyni|Świątynię|Świątynią|Świątyni;Reduta|Reduty|Reducie|Redutę|Redutą|Reducie;Krypta|Krypty|Krypcie|Kryptę|Kryptą|Krypcie;" +
    "Grobowiec|Grobowca|Grobowcowi|Grobowiec|Grobowcem|Grobowcu;Farma|Farmy|Farmie|Farmę|Farmą|Farmie;Obóz|Obozu|Obozowi|Obóz|Obozem|Obozie;" +
    "Strażnica|Strażnicy|Strażnicy|Strażnicę|Strażnicą|Strażnicy;Twierdza|Twierdzy|Twierdzy|Twierdzę|Twierdzą|Twierdzy;Komnata|Komnaty|Komnacie|Komnatę|Komnatą|Komnacie;" +
    "Spoczynek|Spoczynku|Spoczynkowi|Spoczynek|Spoczynkiem|Spoczynku;Leże|Leża|Leżu|Leże|Leżem|Leżu;Ruiny|Ruin|Ruinom|Ruiny|Ruinami|Ruinach;" +
    "Pomnik|Pomnika|Pomnikowi|Pomnik|Pomnikiem|Pomniku;Głębia|Głębi|Głębi|Głębię|Głębią|Głębi;Hańba|Hańby|Hańbie|Hańbę|Hańbą|Hańbie;Jar|Jaru|Jarowi|Jar|Jarem|Jarze;" +
    "Gaj|Gaju|Gajowi|Gaj|Gajem|Gaju;Nora|Nory|Norze|Norę|Norą|Norze;Chata|Chaty|Chacie|Chatę|Chatą|Chacie;Chatka|Chatki|Chatce|Chatkę|Chatką|Chatce;Domek|Domku|Domkowi|Domek|Domkiem|Domku;" +
    "Młyn|Młyna|Młynowi|Młyn|Młynem|Młynie;Tartak|Tartaku|Tartakowi|Tartak|Tartakiem|Tartaku;Zamek|Zamku|Zamkowi|Zamek|Zamkiem|Zamku;Kaplica|Kaplicy|Kaplicy|Kaplicę|Kaplicą|Kaplicy;" +
    "Kapliczka|Kapliczki|Kapliczce|Kapliczkę|Kapliczką|Kapliczce;Posąg|Posągu|Posągowi|Posąg|Posągiem|Posągu;Przełęcz|Przełęczy|Przełęczy|Przełęcz|Przełęczą|Przełęczy;" +
    "Szczyt|Szczytu|Szczytowi|Szczyt|Szczytem|Szczycie;Skała|Skały|Skale|Skałę|Skałą|Skale;Kamień|Kamienia|Kamieniowi|Kamień|Kamieniem|Kamieniu;" +
    "Kamienie|Kamieni|Kamieniom|Kamienie|Kamieniami|Kamieniach;Grań|Grani|Grani|Grań|Granią|Grani;Bastion|Bastionu|Bastionowi|Bastion|Bastionem|Bastionie;" +
    "Kopiec|Kopca|Kopcowi|Kopiec|Kopcem|Kopcu;Ostoja|Ostoi|Ostoi|Ostoję|Ostoją|Ostoi;Zatoczka|Zatoczki|Zatoczce|Zatoczkę|Zatoczką|Zatoczce;" +
    "Latarnia|Latarni|Latarni|Latarnię|Latarnią|Latarni;Staw|Stawu|Stawowi|Staw|Stawem|Stawie;Głębiny|Głębin|Głębinom|Głębiny|Głębinami|Głębinach;" +
    "Niecka|Niecki|Niecce|Nieckę|Niecką|Niecce;Przejście|Przejścia|Przejściu|Przejście|Przejściem|Przejściu;Sala|Sali|Sali|Salę|Salą|Sali;" +
    "Urwisko|Urwiska|Urwisku|Urwisko|Urwiskiem|Urwisku;Wąwóz|Wąwozu|Wąwozowi|Wąwóz|Wąwozem|Wąwozie;Rozpadlina|Rozpadliny|Rozpadlinie|Rozpadlinę|Rozpadliną|Rozpadlinie;" +
    "Szczelina|Szczeliny|Szczelinie|Szczelinę|Szczeliną|Szczelinie;Warownia|Warowni|Warowni|Warownię|Warownią|Warowni;Forteca|Fortecy|Fortecy|Fortecę|Fortecą|Fortecy;" +
    "Kryjówka|Kryjówki|Kryjówce|Kryjówkę|Kryjówką|Kryjówce;Sabat|Sabatu|Sabatowi|Sabat|Sabatem|Sabacie;Cytadela|Cytadeli|Cytadeli|Cytadelę|Cytadelą|Cytadeli;" +
    "Gospoda|Gospody|Gospodzie|Gospodę|Gospodą|Gospodzie;Dwór|Dworu|Dworowi|Dwór|Dworem|Dworze;Miodosytnia|Miodosytni|Miodosytni|Miodosytnię|Miodosytnią|Miodosytni;" +
    "Ambasada|Ambasady|Ambasadzie|Ambasadę|Ambasadą|Ambasadzie;Iglica|Iglicy|Iglicy|Iglicę|Iglicą|Iglicy;Krater|Krateru|Kraterowi|Krater|Kraterem|Kraterze;" +
    "Góra|Góry|Górze|Górę|Górą|Górze;Wzniesienie|Wzniesienia|Wzniesieniu|Wzniesienie|Wzniesieniem|Wzniesieniu;Posterunek|Posterunku|Posterunkowi|Posterunek|Posterunkiem|Posterunku;" +
    "Post|Postu|Postowi|Post|Postem|Poście;Pocałunek|Pocałunku|Pocałunkowi|Pocałunek|Pocałunkiem|Pocałunku;Wybryk|Wybryku|Wybrykowi|Wybryk|Wybrykiem|Wybryku;" +
    "Głowa|Głowy|Głowie|Głowę|Głową|Głowie;Ząb|Zęba|Zębowi|Ząb|Zębem|Zębie;Kieł|Kła|Kłowi|Kieł|Kłem|Kle;Tron|Tronu|Tronowi|Tron|Tronem|Tronie;Zamek|Zamku|Zamkowi|Zamek|Zamkiem|Zamku").split(";")) {
    const f = h.split("|"); HEAD[f[0]] = f;
  }
  function placeCases(nom) {
    if (!nom || nom.includes("|")) return nom;
    const i = nom.indexOf(" "); if (i < 0) return nom;
    const f = HEAD[nom.slice(0, i)]; if (!f) return nom;
    const tail = nom.slice(i);
    return f.map((x) => x + tail).join("|");
  }
  /* a one-word Polish name given only in the nominative gets its six singular cases by the usual endings
     (Fjalgrund → Fjalgrundu, Fjalgrundowi, Fjalgrund, Fjalgrundem, Fjalgrundzie; Torfowo → Torfowa…; -a/-ia like nouns) */
  const LOC = [["st", "ście"], ["zd", "ździe"], ["sł", "śle"], ["sn", "śnie"], ["d", "dzie"], ["t", "cie"], ["r", "rze"], ["ł", "le"], ["n", "nie"], ["m", "mie"], ["s", "sie"], ["z", "zie"],
    ["w", "wie"], ["p", "pie"], ["b", "bie"], ["f", "fie"], ["v", "vie"]];
  const PALA = [["ra", "rze"], ["da", "dzie"], ["ta", "cie"], ["ła", "le"], ["na", "nie"], ["ma", "mie"], ["sa", "sie"], ["wa", "wie"], ["ka", "ce"], ["ga", "dze"], ["ba", "bie"], ["pa", "pie"], ["za", "zie"], ["la", "li"], ["fa", "fie"]];
  function autoCases(nom) {
    if (!nom || /\s|\|/.test(nom) || !/^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż'-]+$/.test(nom)) return null;
    if (/(ia|ja)$/.test(nom)) { const st = nom.slice(0, -1); return [nom, st, st, st + "ę", st + "ą", st].join("|"); }
    if (/a$/.test(nom)) {
      const st = nom.slice(0, -1); let dl = st + "ie"; for (const [a, b] of PALA) if (nom.endsWith(a)) { dl = nom.slice(0, -a.length) + b; break; }
      const gen = /[kgl]a$/.test(nom) ? st + "i" : st + "y";
      return [nom, gen, dl, st + "ę", st + "ą", dl].join("|");
    }
    if (/o$/.test(nom)) { const st = nom.slice(0, -1); let l = st + "ie"; for (const [a, b] of LOC) if (st.endsWith(a)) { l = st.slice(0, -a.length) + b; break; } if (/[kgh]$/.test(st)) l = st + "u"; return [nom, st + "a", st + "u", nom, st + "em", l].join("|"); }
    if (/[aeiouyąęó]$/.test(nom) || /(ń|ś|ź|ć|j|l|cz|sz|rz|ż|dż|x)$/.test(nom)) return null;   // soft or vowel endings: leave as is
    let loc = nom + "ie";
    if (/(k|g|ch|h)$/.test(nom)) loc = nom + "u";
    else if (/(ll|rr|lr|dr|tr)$/.test(nom)) loc = nom + "u";
    else for (const [a, b] of LOC) if (nom.endsWith(a)) { loc = nom.slice(0, -a.length) + b; break; }
    return [nom, nom + "u", nom + "owi", nom, nom + (/[kg]$/.test(nom) ? "iem" : "em"), loc].join("|");
  }
  /* grammatical gender of a Polish nominative (m, f, n) or null when unsure (plurals, soft endings) */
  function genderOf(nom) {
    if (!nom) return null;
    const w = nom.split(/\s+/);
    const adjF = /^[a-ząćęłńóśźż-]+(a)$/i, adjM = /^[a-ząćęłńóśźż-]+(y|i)$/i, adjN = /^[a-ząćęłńóśźż-]+(o)$/i;
    if (w.length > 1 && /^\p{Lu}/u.test(w[1] || "") && /(ski|cki|ny|wy|ły|ty|ry|owy|ni|ki|ga|na|wa|ła|ta|ra|ka|ska|cka|owa|nia|cia|sza)$/i.test(w[0])) {
      if (adjF.test(w[0])) return "f"; if (adjM.test(w[0])) return "m"; return null;
    }
    const h = w[0];
    if (/(ść|ń)$/.test(h)) return null;
    if (/a$/.test(h)) return "f";
    if (/o$/.test(h) || /um$/.test(h)) return "n";
    if (/[eiyąęó]$/.test(h)) return null;
    if (/[bcdfghjklłmnprstwzż]$/.test(h)) return "m";
    return null;
  }
  /* [perfpass] English needs only the English table: buildEn() fills EN and CS exactly as build() does (cs rows still read
     their Polish forms, those words are case-sensitive in both), without the Polish tables and the ~900 translator look-ups
     behind them (seconds on a slow phone at start-up). build() (Polish, list(), maps()) fills the rest; adding twice is harmless. */
  function buildEn() {
    for (const d of DATA) {
      let [kind, oldEn, newEn, oldPl, , , flags] = d;
      flags = flags || "";
      const oe = split(oldEn.replace(/\//g, "|")), ne = split(newEn.replace(/\//g, "|"));
      oe.forEach((o, i) => {
        const n = ne[i] || ne[0];
        addPair(EN, o, n); if (flags.includes("cs")) CS.add(o);
        if (/^the /i.test(o) && o.split(" ").length > 2) addPair(EN, o.slice(4), n.replace(/^the /i, ""));
      });
      if (flags.includes("cs")) {
        if (!oldPl) oldPl = oldPolish(oldEn);
        if (!oldPl && kind === "place" && HEAD[oldEn.split(" ")[0]]) oldPl = oldEn.split("/")[0];
        if (kind === "place") oldPl = placeCases(oldPl);
        for (const o of oldPl ? split(oldPl) : []) if (o) for (const x of o.split(",")) CS.add(x.trim());
      }
    }
  }
  function build() {
    for (const d of DATA) {
      let [kind, oldEn, newEn, oldPl, newPl, note, flags] = d;
      if (!oldPl) oldPl = oldPolish(oldEn);
      // Polish keeps some old names as they are ("Fort Dunstad"): decline them by their head word too
      if (!oldPl && kind === "place" && HEAD[oldEn.split(" ")[0]]) oldPl = oldEn.split("/")[0];
      if (kind === "place") { oldPl = placeCases(oldPl); newPl = placeCases(newPl); }
      if (!flags || !flags.includes("noauto")) {
        const np0 = split(newPl);
        const same = np0.length === 6 && np0.every((x) => x === np0[0]) && /^(place|town|hold|land|faction)$/.test(kind);
        if ((np0.length <= 1 || same) && kind !== "people" && kind !== "god") { const a = autoCases(np0[0] || (/^[A-Z][a-z]+$/.test(newEn) ? newEn : "")); if (a) newPl = a; }
      }
      const e = { kind, oldEn, newEn, oldPl: oldPl || "", newPl: newPl || "", note: note || "", flags: flags || "" };
      ENTRIES.push(e);
      const oe = split(oldEn.replace(/\//g, "|")), ne = split(newEn.replace(/\//g, "|"));
      oe.forEach((o, i) => {
        const n = ne[i] || ne[0];
        addPair(EN, o, n); if (e.flags.includes("cs")) CS.add(o);
        // "The Lord Stone" is also written "Lord Stone" / "the Lord Stone": the name without its article too
        if (/^the /i.test(o) && o.split(" ").length > 2) { addPair(EN, o.slice(4), n.replace(/^the /i, "")); addPair(PLEN, o.slice(4), ""); PLEN.delete(o.slice(4)); }
      });
      const op = oldPl ? split(oldPl) : [], np = newPl ? split(newPl) : [];
      /* the Polish the translator shows for the old English name ("Erik the Slayer" → "Erik Pogromca") is an old Polish form too,
         when the row only gave English ones: otherwise a translated Skyrim name slips past (not for "cs" rows: common words) */
      if (!e.flags.includes("cs") && !oldEn.startsWith("#")) {
        const tp = trPl(oldEn.split("/")[0]);
        const lc = (x) => x.toLocaleLowerCase("pl");   // [plitems] "Krasnoludzkie" is already there as the plural form "krasnoludzkie": not a new nominative
        if (tp && /^\p{Lu}/u.test(tp) && !op.some((x) => x.split(",").map((y) => lc(y.trim())).includes(lc(tp)))) op[0] = op[0] ? op[0] + "," + tp : tp;
      }
      const npNom = np[0] || ne[0], npPlNom = np[6] || np[0] || ne[1] || ne[0];
      const nf = []; for (let i = 0; i < Math.max(SLOTS, op.length); i++) nf[i] = np[i] || (i < 6 || i >= SLOTS ? npNom : npPlNom);
      for (let i = 0; i < op.length; i++) {
        const o = op[i]; if (!o) continue;
        for (const x of o.split(",")) {
          const f = x.trim(); if (!f || f === nf[i]) continue;
          let rec = PLF.get(f);
          if (!rec) { rec = { nf, slots: [], og: genderOf((op[0] || "").split(",")[0].trim()), ng: genderOf(nf[0]) }; PLF.set(f, rec); PL.set(f, nf[i]); }
          if (rec.nf === nf && !rec.slots.includes(i)) rec.slots.push(i);
        }
      }
      // an old English name left inside Polish text becomes the new Polish nominative (sing/plural by position)
      oe.forEach((o, i) => { addPair(PLEN, o, i === 1 && (np[6] || ne[1]) ? npPlNom : npNom); if (i === 0 && !PLENF.has(o)) PLENF.set(o, nf); });
      if (e.flags.includes("cs")) for (const o of op) if (o) for (const x of o.split(",")) CS.add(x.trim());
      // foreign one-word names that Polish text bends with its own endings ("Skyrimie", "Miraaka", "dwemerski"):
      // remembered by their English stem, matched by STEM_RX below
      if (!e.flags.includes("cs") && !oe[0].startsWith("#")) for (const o of oe) if (/^[A-Z][a-z'-]{3,}$/.test(o) && !STEM.has(o)) STEM.set(o, { nf, newEn: ne[0], kind: e.kind });
    }
  }
  /* one regex per language: longest first; first letter case-free (sentence starts, lowercase creature words) unless the
     word is case-sensitive (Blades, Companions…); ALL CAPS map labels match too; whole words only (Unicode letters) */
  /* old Polish names that are also everyday words ("biel" = whiteness, "pogranicze" = borderland): only the
     capitalised form is a name, so "zdrapywać malunki do bieli" stays whiteness */
  for (const w of ["Pale", "Biel", "Bieli", "Bielą", "Pogranicze", "Pogranicza", "Pograniczu", "Pograniczem", "Lod", "Loda", "Lodowi", "Lodem", "Lodzie", "Lodu"]) CS.add(w);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function rx(keys) {
    const parts = [];
    for (const k of [...keys].sort((a, b) => b.length - a.length)) {
      const c = k[0], rest = esc(k.slice(1));
      if (CS.has(k) || c.toLowerCase() === c.toUpperCase()) parts.push(esc(k));
      else parts.push(`[${esc(c.toUpperCase())}${esc(c.toLowerCase())}]${rest}`);
    }
    if (!parts.length) return null;
    return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${parts.join("|")})(?![\\p{L}\\p{N}_])`, "gu");
  }
  /* fast scan: a huge alternation regex is slow in Polish (~4 ms a line). Index the keys by their first two letters
     (first letter case-free) and only test those at each word start: same matches as rx(), ~100x faster. */
  function index(keys) {
    const ix = new Map();
    for (const k of keys) {
      if (k.length < 2) continue;
      const h = k[0].toLowerCase() + k[1];
      let a = ix.get(h); if (!a) ix.set(h, (a = [])); a.push(k);
    }
    for (const a of ix.values()) a.sort((x, y) => y.length - x.length);
    return ix;
  }
  const WCH = /[\p{L}\p{N}_]/u;
  function scan(str, ix, cb) {
    let out = "", last = 0;
    for (let i = 0; i < str.length - 1; i++) {
      if (i > 0 && WCH.test(str[i - 1])) continue;
      const a = ix.get(str[i].toLowerCase() + str[i + 1]); if (!a) continue;
      for (const k of a) {
        const end = i + k.length; if (end > str.length) continue;
        const c0 = str[i];
        if (c0 !== k[0] && (CS.has(k) || c0.toLowerCase() !== k[0].toLowerCase())) continue;
        if (str.slice(i + 1, end) !== k.slice(1)) continue;
        if (end < str.length && WCH.test(str[end])) continue;
        const m = str.slice(i, end);
        out += str.slice(last, i) + cb(m, i, str); last = end; i = end - 1;
        break;
      }
    }
    return last ? out + str.slice(last) : str;
  }
  let IX_PL = null;
  const upper = (m) => m.length > 2 && m === m.toUpperCase() && m !== m.toLowerCase();
  function lookup(map, m) {
    let k = m;
    if (map.has(k)) return map.get(k);
    k = m[0].toUpperCase() + m.slice(1); if (map.has(k)) return map.get(k);
    k = m[0].toLowerCase() + m.slice(1); if (map.has(k)) return map.get(k);
    return null;
  }
  /* ALL CAPS labels: index every key by its upper case too */
  function capsIndex(map) { const u = new Map(); for (const [k, v] of map) { const K = k.toUpperCase(); if (!map.has(K) && !u.has(K)) u.set(K, v.toUpperCase()); } return u; }
  let ENU, PLU, PLENU, RX_EN, RX_PL, STEM_RX, ready = false, readyEn = false;
  /* Polish endings on a foreign stem → the case slot of the new name (0-5 singular, 6-11 plural) or a derived word */
  const SUF = [["owie", 6], ["ów", 7], ["om", 8], ["ami", 10], ["ach", 11], ["owi", 2], ["iem", 4], ["em", 4], ["zie", 5], ["cie", 5], ["rze", 5], ["ie", 5],
    ["ą", 4], ["ę", 3], ["u", 1], ["a", 1], ["y", 6], ["i", 6], ["zy", 6], ["e", 5]];
  const ADJ = /^(s|c)(ki|ka|kie|kiego|kiej|kim|ką|kich|kimi|cy)$/;            // dwemer-ski / nordy-cki
  const FEM = /^(ka|ki|ką|kę|ce|kom|kami)$/;                                   // Nord-ka (a woman)
  const PERS = /^(czyk|czyka|czycy|czyków|czykiem)$/;                          // Thalmor-czyk
  /* built on first use: by then every script (the Polish place cases, the translator) is loaded */
  function initEn() {
    if (ready || readyEn) return; readyEn = true;
    buildEn();
    ENU = capsIndex(EN);
    RX_EN = rx([...EN.keys(), ...ENU.keys()]);
  }
  function init() {
    if (ready) return; ready = true; readyEn = true;
    build();
    ENU = capsIndex(EN); PLU = capsIndex(PL); PLENU = capsIndex(PLEN);
    RX_EN = rx([...EN.keys(), ...ENU.keys()]);
    RX_PL = rx([...PL.keys(), ...PLEN.keys(), ...PLU.keys(), ...PLENU.keys()]);
    IX_PL = index(new Set([...PL.keys(), ...PLEN.keys(), ...PLU.keys(), ...PLENU.keys()]));
    const stems = [...STEM.keys()].sort((a, b) => b.length - a.length).map((k) => `[${k[0]}${k[0].toLowerCase()}]${esc(k.slice(1))}`);
    STEM_RX = stems.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(${stems.join("|")})(y?(?:c(?:ki|ka|kie|kiego|kiej|kim|ką|kich|kimi|cy)|s(?:ki|ka|kie|kiego|kiej|kim|ką|kich|kimi|cy)|czyk|czyka|czycy|czyków|czykiem|ka|ki|ką|kę|ce|kom|kami|owie|ów|om|ami|ach|owi|iem|em|zie|cie|rze|ie|ą|ę|u|a|y|i|zy|e))(?![\\p{L}\\p{N}_])`, "gu") : null;
  }
  function swap(map, caps, m) {
    if (caps.has(m) && upper(m)) return caps.get(m);
    let v = lookup(map, m);
    if (v == null) return m;
    const c = m[0];
    if (c !== c.toUpperCase() && !CS.has(m)) v = v[0].toLowerCase() + v.slice(1);
    else if (c === c.toUpperCase() && c !== c.toLowerCase()) v = v[0].toUpperCase() + v.slice(1);
    return v;
  }
  /* Polish: an old form that stands for several cases (Zimowej Twierdzy = of / to / in) takes the case the word before
     it asks for: w/na/o/przy/po → locative, do/z/od/dla/u/bez… → genitive, ku/dzięki → dative, nad/pod/przed/za → instrumental */
  const PREP = { 5: /^(w|we|na|o|przy|po)$/i, 1: /^(do|z|ze|od|dla|bez|u|obok|koło|spod|zza|wokół|podczas|według|wzdłuż|naprzeciw|blisko|znad|sprzed|spoza|około|wśród|spośród|zamiast|dookoła)$/i, 2: /^(ku|dzięki|przeciw|przeciwko|wbrew)$/i, 4: /^(nad|pod|przed|za|między|pomiędzy)$/i, 3: /^(przez|na|w|o|za)$/i };
  const MOTION = new RegExp("(?<![\\p{L}])(?:jedź|idź|płyń|popłyń|wróć|wracaj|ruszaj|udaj|pojedź|wyrusz|dotrzyj|leć|przenieś|zabierz|odpłyń|pożegluj|wybierz się|trafisz|wiedzie|prowadzi|płynie|statek|rejs|zjedź)(?![\\p{L}])", "iu");
  /* a motion verb right before the preposition ("popłyń na X", "zjedź w X") asks for the accusative, not the locative */
  function motionBefore(str, off) {
    const m = str.slice(Math.max(0, off - 40), off).match(/((?:\p{L}+[\s\u00a0]+){1,3})$/u); if (!m) return false;
    const ws = m[1].trim().split(/[\s\u00a0]+/); ws.pop();          // drop the preposition itself
    return ws.slice(-2).some((x) => MOTION.test(x));
  }
  /* [plfinal] nouns that take the genitive after them ("Mapa Skyrim", "Synowie Skyrim", "Wieści ze świata Skyrim") */
  const GENHEAD = /^(synowie|córy|dzieci|mapa|mapy|mapę|mapie|mapą|wieści|historia|historii|historię|serce|sercu|smoki|smoków|ludzie|ludzi|bohater|bohaterka|bohatera|obrońca|obrońcy|król|króla|królowa|tron|tronu|północ|krainy|władca|władcy|jarlowie|jarlów|ziemie|ziem|legendy|legend|opowieści|kronika|kroniki|granice|granic|niebo|nieba|lud|ludu|duch|ducha|głos|głosu|chwała|chwały|strażnicy|strażników|góry|gór|drogi|dróg|lasy|lasów|kraina|krainie|krainę|cesarz|cesarza|zbawca|zbawcy|wróg|wroga|wrogowie|wrogów|los|losy|losu)$/i;
  function prepWord(str, off) { const b = str.slice(Math.max(0, off - 30), off).match(/(\p{L}+)[\s\u00a0]+(?:(?:cał\p{L}*|sam\p{L}*|dawn\p{L}*|star\p{L}*|nasz\p{L}*|moim|mojej)[\s\u00a0]+)?$/u); return b && b[1]; }
  function plCase(m, off, str) {
    const rec = PLF.get(m) || PLF.get(m[0].toUpperCase() + m.slice(1)) || PLF.get(m[0].toLowerCase() + m.slice(1));
    if (!rec) return null;
    const w = prepWord(str, off);
    if (rec.slots.includes(0)) {
      // [plfinal] an old name in its nominative form, no preposition, but a noun or "całego" before it that asks for
      // the genitive: "Synowie Skyrim" → "Synowie Skarnvaldu", "całego Skyrim" → "całego Skarnvaldu", "całym Skyrim" → "całym Skarnvaldzie"
      const pw = (str.slice(Math.max(0, off - 30), off).match(/(\p{L}+)[\s\u00a0]+$/u) || [])[1];
      if (pw && /^cał(ego|ej|ym)$/i.test(pw) && rec.nf[/ym$/i.test(pw) ? 5 : 1]) return rec.nf[/ym$/i.test(pw) ? 5 : 1];
      if (pw && GENHEAD.test(pw) && rec.nf[1]) return rec.nf[1];
    }
    if (rec.slots.length < 2) {
      // an old name that didn't decline ("z Morthal", "na Solstheim"): the case its preposition asks for
      if (!(rec.slots[0] === 0 && w)) return null;
      const amb = /^(w|we|na|o|za)$/i.test(w) && motionBefore(str, off);
      if (amb) return null;
      for (const k of [5, 1, 2, 4]) if (PREP[k].test(w) && rec.nf[k]) return rec.nf[k];
      return null;
    }
    let slot = rec.slots[0];
    if (w && rec.slots.includes(0)) {
      // the old form is the nominative (the old name didn't decline: "z Morthal", "w Morthal"): follow the preposition
      const motion = motionBefore(str, off);
      if (/^(w|we|na|o)$/i.test(w) && !motion && !rec.slots.includes(5)) return rec.nf[5];
      for (const k of [1, 2, 4]) if (PREP[k].test(w) && !rec.slots.includes(k)) return rec.nf[k];
    }
    if (w) for (const k of [5, 1, 2, 4, 3]) if (rec.slots.includes(k) && PREP[k].test(w)) { slot = k; break; }
    return rec.nf[slot];
  }
  function fitCase(m, v) {
    const c = m[0];
    if (upper(m)) return v.toUpperCase();
    if (c !== c.toUpperCase() && !CS.has(m)) return v[0].toLowerCase() + v.slice(1);
    if (c === c.toUpperCase() && c !== c.toLowerCase()) return v[0].toUpperCase() + v.slice(1);
    return v;
  }
  /* players' own names (the hero, real players, AI travellers) are never renamed: a player called "Lydia" stays Lydia */
  const PROT = new Set();
  let protRx = null;
  function protect(names) {
    let added = false;
    for (const n of [].concat(names || [])) { const t = String(n || "").trim(); if (t.length > 1 && !PROT.has(t)) { PROT.add(t); added = true; } }
    if (added) { protRx = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${[...PROT].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\p{N}_])`, "gu"); cache.clear(); }
  }
  /* the text with protected names swapped for placeholders while renaming, then put back */
  function guard(text, fn) {
    if (!protRx) return fn(text);
    const keep = []; protRx.lastIndex = 0;
    const t = text.replace(protRx, (m) => { keep.push(m); return "\u0002" + (keep.length - 1) + "\u0003"; });
    if (!keep.length) return fn(text);
    return fn(t).replace(/\u0002(\d+)\u0003/g, (m, i) => keep[+i]);
  }
  /* [renamefix] lines that COMPARE the game to the real one ("like in Skyrim", "jak w Skyrim", "SkyUI-style", "with Skyrim's
     own rates"): with our own names they would read "like in Skarnvald", so they are reworded without the comparison
     (Remigiusz, 3 Dec 2026: nothing from Skyrim on screen). Runs before the name swap; EN and PL rules both, specific first. */
  const META = [
    // English
    [/The world map was re-measured from Skyrim itself: (.*?) exactly where it is in the game\./g, "The world map was re-measured: $1 exactly where it belongs."],
    [/redrawn to match Skyrim's real layout/g, "redrawn to its true layout"], [/follows Skyrim's real layout/g, "follows the land's true layout"],
    [/The real Skyrim map/g, "The true map"], [/Polish: real Skyrim names/g, "Polish: proper place names"],
    [/Looks and feels like Skyrim with SkyUI/g, "A new look for every menu"], [/Levelling up feels like Skyrim/g, "Levelling up, done properly"],
    [/Skill-ups like in Skyrim/g, "Skills grow as you use them"], [/,? with Skyrim's own rates/g, ""],
    [/works like Skyrim's race menu/g, "works like a proper race menu"], [/works like Skyrim's:/g, "works like this:"],
    [/, like in Skyrim's inventory,/g, ""], [/like a Skyrim chest/g, "like a proper chest"], [/Skyrim's own like/g, "Classics like"],
    [/SkyUI item lists/g, "neat item lists"], [/town options as Skyrim dialogue/g, "town options as conversations"], [/Skyrim sounds/g, "Northern sounds"],
    [/work like SkyUI:/g, "work like this:"], [/Hand-drawn SkyUI-style/g, "Hand-drawn"],
    [/(^|[.!?]\s+)(?:Skyrim|SkyUI)[- ]style (\p{L})/gu, (m, a, c) => a + c.toUpperCase()], [/\b(?:Skyrim|SkyUI)[- ]style /g, ""],
    [/,? (?:just |much )?like (?:in )?(?:Skyrim|SkyUI)(?=\s*[.,:;)!?]|$)/g, ""],
    // Polish
    [/jak menu ras w Skyrim/g, "jak porządne menu ras"], [/, jak w ekwipunku Skyrima,/g, ""], [/zgodnie z prawdziwym Skyrim/g, "zgodnie z prawdziwym układem krainy"],
    [/, w tempie jak w Skyrim/g, ""], [/Awans jak w Skyrim/g, "Awans po nowemu"], [/Wzrost umiejętności jak w Skyrim/g, "Umiejętności rosną w trakcie gry"],
    [/Polski: prawdziwe nazwy ze Skyrim/g, "Polski: porządne nazwy miejsc"], [/oficjalne polskie nazwy ze Skyrim:/g, "polskie nazwy:"],
    [/, oficjalne tam, gdzie Skyrim je ma/g, ""], [/jak skrzynia w Skyrim/g, "jak porządna skrzynia"], [/działają jak (?:w )?SkyUI:/g, "działają tak:"],
    [/te ze Skyrim, jak/g, "klasyczne, jak"], [/Prawdziwa mapa Skyrim/g, "Prawdziwa mapa"], [/prawdziwego układu Skyrim/g, "prawdziwego układu krainy"],
    [/kompas ze Skyrim/g, "nowy kompas"], [/Menu kompasu ze Skyrim/g, "Menu kompasu"], [/Kompas ze Skyrim/g, "Kompas"],
    [/Wygląda i działa jak Skyrim ze SkyUI/g, "Nowy wygląd wszystkich menu"], [/jako dialogi ze Skyrim/g, "jako rozmowy"], [/dźwięki Skyrim/g, "dźwięki północy"],
    [/Ceny jak w Skyrim:/g, "Stałe ceny:"], [/ w stylu (?:SkyUI|Skyrim[a]?)(?![\p{L}])/gu, ""],
    [/,? (?:tak )?jak (?:w )?(?:Skyrim(?:ie)?|SkyUI)(?=\s*[.,:;)!?]|$)/g, ""],
  ];
  function meta(t) { if (t.indexOf("Sky") < 0) return t; for (const [r, v] of META) t = t.replace(r, v); return t; }
  const cache = new Map();
  function rn(text, lang) {
    if (typeof text !== "string" || text.length < 2) return text;
    if (protRx) { const L0 = lang || curLang(), k0 = L0 + "\u0001" + text, h0 = cache.get(k0); if (h0 !== undefined) return h0;
      const r = guard(text, (t) => rn0(t, L0)); cache.set(k0, r); return r; }
    return rn0(text, lang);
  }
  function rn0(text, lang) {
    if (typeof text !== "string" || text.length < 2) return text;
    const L = lang || curLang();
    if (!ready) { if (L === "pl") init(); else initEn(); }
    const key = L + "\u0001" + text;
    const hit = cache.get(key); if (hit !== undefined) return hit;
    let out = meta(text);
    const META = [];
    /* every new Polish name is wrapped in markers while renaming, so the words around it can be fixed afterwards */
    const mark = (v, meta) => { if (L !== "pl" || !v || v === "") return v; META.push(meta || {}); return "\u0004" + (META.length - 1) + "\u0006" + v + "\u0005"; };
    if (L === "pl") {
      if (IX_PL) out = scan(out, IX_PL, (m, off, str) => {
        const rec = PLF.get(m) || PLF.get(m[0].toUpperCase() + m.slice(1)) || PLF.get(m[0].toLowerCase() + m.slice(1));
        const c = plCase(m, off, str); if (c) return mark(fitCase(m, c), rec && c === rec.nf[0] && rec.slots.includes(0) ? { og: rec.og, ng: rec.ng } : {});
        if (PL.has(m) || lookup(PL, m) != null) { const v = swap(PL, PLU, m); return mark(v, rec && rec.slots.includes(0) && v.toLowerCase() === String(rec.nf[0]).toLowerCase() ? { og: rec.og, ng: rec.ng } : {}); }
        if (PLU.has(m) && upper(m)) return PLU.get(m);
        const nf = PLENF.get(m) || PLENF.get(m[0].toUpperCase() + m.slice(1));
        if (nf && !upper(m)) {   // an English name inside Polish: the case the preposition before it asks for
          const w = prepWord(str, off);
          const amb = w && /^(w|we|na|o|za)$/i.test(w) && motionBefore(str, off);
          if (w && !amb) for (const k of [5, 1, 2, 4]) if (PREP[k].test(w) && nf[k]) return mark(fitCase(m, nf[k]));
        }
        return mark(swap(PLEN, PLENU, m));
      });
    }
    else if (RX_EN) out = out.replace(RX_EN, (m) => swap(EN, ENU, m));
    if (L === "pl" && STEM_RX) out = out.replace(STEM_RX, (m, stem, suf, off, str) => {
      const rec = STEM.get(stem[0].toUpperCase() + stem.slice(1)); if (!rec) return m;
      const low = stem[0] !== stem[0].toUpperCase();
      const base = rec.nf[0] && !/\s/.test(rec.nf[0]) ? rec.nf[0] : rec.newEn;         // one-word new Polish name, else the English one
      if (/\s/.test(base)) return m;
      const sf = suf.replace(/^y(?=c)/, "");
      if (ADJ.test(sf)) { const st = base.replace(/[aeiouy]$/i, ""); const w = st + "s" + sf.slice(1); return mark(low ? w[0].toLowerCase() + w.slice(1) : w); }
      if (stem.length < 5 && (FEM.test(sf) || PERS.test(sf))) return m;
      if (FEM.test(sf)) {   // a woman of a people: Grul → Grulka, Bagnianin → Bagnianka, a vowel-ending name stays (Mharra)
        if (/[aeiouy]$/i.test(base)) return mark(base);
        const st = base.replace(/anin$/, "an").replace(/czyk$/, "").replace(/ec$/, "");
        return mark(st + "k" + sf.slice(1));
      }
      if (PERS.test(sf)) { const w = base + "czyk" + sf.slice(4); return mark(w); }
      // a case ending: the new name's form for that case (prepositions decide gen/loc for -u)
      let slot = null; for (const [e, k] of SUF) if (sf === e) { slot = k; break; }
      if (slot === null) return m;
      if (sf === "u") { const b = str.slice(Math.max(0, off - 14), off).match(/(\p{L}+)[\s\u00a0]+$/u); if (b && PREP[5].test(b[1])) slot = 5; }
      const v = rec.nf[slot] || rec.nf[slot >= 6 ? 6 : 0] || base;
      return mark(low ? v[0].toLowerCase() + v.slice(1) : v);
    });
    if (L === "pl" && META.length) out = fixAround(out, META);
    if (L === "pl") out = out.replace(/(^|[^\p{L}])([Cc])ałe([\s\u00a0]+Skarnvald)(?![\p{L}])/gu, "$1$2ały$3");   // [plfinal] old "Skyrim" was neuter ("całe Skyrim"), Skarnvald is masculine
    if (cache.size > 30000) cache.clear();
    cache.set(key, out);
    return out;
  }
  /* after renaming (Polish): the preposition before a new name follows the new name's sound (z/ze, w/we, od/ode, przez/przeze…),
     and a past-tense verb right after a renamed subject follows the new name's gender ("Biała Grań upadła" → "Kornhald upadł") */
  const VOW = /[aąeęioóuy]/i;
  function prepFor(base, word) {
    const w = word.toLowerCase(), c0 = w[0] || "", c1 = w[1] || "", c2 = w[2] || "";
    const cons1 = c1 && !VOW.test(c1);
    switch (base) {
      case "w": return ("wf".includes(c0) && cons1) || w.startsWith("mn") ? "we" : "w";
      case "z": return ("sśzźż".includes(c0) && cons1) || (w.startsWith("rz") && c2 && !VOW.test(c2)) || w.startsWith("mn") ? "ze" : "z";
      case "od": return w.startsWith("mn") || w.startsWith("wsz") ? "ode" : "od";
      case "przez": return w.startsWith("mn") ? "przeze" : "przez";
      case "nad": case "pod": case "przed": return w.startsWith("mn") || w.startsWith("wsz") ? base + "e" : base;
      case "bez": return w.startsWith("mn") ? "beze" : "bez";
      default: return null;
    }
  }
  const PREPS = { w: "w", we: "w", z: "z", ze: "z", od: "od", ode: "od", przez: "przez", przeze: "przez", nad: "nad", nade: "nad", pod: "pod", pode: "pod", przed: "przed", przede: "przed", bez: "bez", beze: "bez" };
  const FILL = /^(się|nie|już|też|jeszcze|wtedy|nagle|znowu|kiedyś|naprawdę|zawsze|nigdy|dawno|wreszcie|chyba)$/i;
  /* past tense with a vowel change: mógł / mogła / mogło, szedł / szła / szło (and prefixed forms) */
  const IRR = [["mógł", "mogła", "mogło"], ["niósł", "niosła", "niosło"], ["rósł", "rosła", "rosło"], ["wiózł", "wiozła", "wiozło"], ["szedł", "szła", "szło"],
    ["wszedł", "weszła", "weszło"], ["zszedł", "zeszła", "zeszło"], ["poszedł", "poszła", "poszło"], ["przyszedł", "przyszła", "przyszło"], ["odszedł", "odeszła", "odeszło"],
    ["wyszedł", "wyszła", "wyszło"], ["doszedł", "doszła", "doszło"], ["zaszedł", "zaszła", "zaszło"], ["przeszedł", "przeszła", "przeszło"], ["nadszedł", "nadeszła", "nadeszło"],
    ["upiekł", "upiekła", "upiekło"], ["piekł", "piekła", "piekło"], ["pomógł", "pomogła", "pomogło"], ["zdołał", "zdołała", "zdołało"]];
  function verbTo(v, g) {
    const gi = g === "m" ? 0 : g === "f" ? 1 : 2, lv = v.toLowerCase();
    for (const row of IRR) { const j = row.indexOf(lv); if (j >= 0) { const r = row[gi]; return v[0] === v[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r; } }
    const m = v.match(/^(\p{L}+?)(ął|ęła|ęło|ł|ła|ło)$/u); if (!m) return null;
    const [, st, end] = m;
    if (/(ął|ęła|ęło)$/.test(end)) return st + (g === "m" ? "ął" : g === "f" ? "ęła" : "ęło");
    if (!/[aiyeurdtz]$/i.test(st) || st.length < 2) return null;         // by-ł, zrobi-ł, umar-ł, upad-ł; not stół/anioł/orzeł
    if (/[dtz]$/i.test(st) && !/(pad|kład|kradł|siad|jad|gnieci|grz|marz|wiód|wiódł|zad|ład)/i.test(st) && !/[aeiouy][dtz]$/i.test(st)) return null;
    if (/^(pó|ko|sto|do|ka|po|wa|za|u|pa|kana|zapa|upa|materia|kawa)$/i.test(st)) return null;   // nouns that end in -ł
    return st + (g === "m" ? "ł" : g === "f" ? "ła" : "ło");
  }
  function fixAround(out, META) {
    // prepositions right before a new name
    out = out.replace(/(?<![\p{L}\p{N}_])(\p{L}{1,6})([\s\u00a0]+)\u0004(\d+)\u0006([^\u0005]*)\u0005/gu, (all, p, sp, i, v) => {
      const base = PREPS[p.toLowerCase()]; if (!base) return all;
      const want = prepFor(base, v.replace(/^[^\p{L}]+/u, "")); if (!want || want === p.toLowerCase()) return all;
      const np = p === p.toUpperCase() && p.length > 1 ? want.toUpperCase() : p[0] === p[0].toUpperCase() ? want[0].toUpperCase() + want.slice(1) : want;
      return np + sp + "\u0004" + i + "\u0006" + v + "\u0005";
    });
    // a past-tense verb after a renamed subject whose gender changed
    out = out.replace(/\u0004(\d+)\u0006([^\u0005]*)\u0005((?:[\s\u00a0]+\p{L}+){1,4})/gu, (all, i, v, tail) => {
      const meta = META[+i] || {}; if (!meta.ng || !meta.og || meta.ng === meta.og) return all;
      const ws = tail.match(/[\s\u00a0]+\p{L}+/gu);
      for (let k = 0; k < ws.length; k++) {
        const w = ws[k].trim();
        const nv = verbTo(w, meta.ng);
        if (nv && nv !== w) { ws[k] = ws[k].replace(w, nv); return "\u0004" + i + "\u0006" + v + "\u0005" + ws.join(""); }
        if (!FILL.test(w)) break;
      }
      return all;
    });
    return out.replace(/\u0004\d+\u0006/g, "").replace(/\u0005/g, "");
  }
  let LANG = null;
  function curLang() {
    if (LANG) return LANG;
    try { if (typeof I18N !== "undefined" && I18N.lang) return (LANG = I18N.lang() === "pl" ? "pl" : "en"); } catch (e) { /* not loaded yet */ }
    try { const p = JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); if (p.lang === "pl") return "pl"; if (p.lang === "en") return "en"; } catch (e) { /* fine */ }
    try { return /^pl\b/i.test(navigator.language || "") ? "pl" : "en"; } catch (e) { return "en"; }
  }
  function on() { try { return typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(); } catch (e) { return false; } }

  // ---------------------------------------------------------------- the page: DOM text + canvas
  const SKIP = "script,style,textarea,input,[data-norename],[contenteditable=true]";
  const ATTRS = ["placeholder", "aria-label", "title", "alt"];   // alt: read aloud by screen readers, shown when a picture fails
  const done = new WeakMap();
  function textNode(n) {
    const v = n.nodeValue; if (!v || v.length < 2 || done.get(n) === v) return;
    const p = n.parentElement; if (p && p.closest && p.closest(SKIP)) return;
    /* [prqa] Polish: translate the English first, then rename. Both layers watch the page; when this one ran
       first, the English got renamed ("…Jarl of Kornhald…") and the Polish dictionary no longer matched it. */
    let src = v;
    if (curLang() === "pl") try { const s = v.trim(); if (s && /[A-Za-z]/.test(s) && typeof I18N !== "undefined" && I18N.tr) { const t = I18N.tr(s); if (t && t !== s) src = v.replace(s, t); } } catch (e) { /* keep English */ }
    const r = rn(src); done.set(n, r); if (r !== v) n.nodeValue = r;
  }
  function el(e) {
    if (!e.getAttribute) return;
    for (const a of ATTRS) { const v = e.getAttribute(a); if (v) { const r = rn(v); if (r !== v) e.setAttribute(a, r); } }
  }
  function walk(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1 || (root.closest && root.closest(SKIP))) return;
    el(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else el(n); }
  }
  function onMut(ms) {
    for (const m of ms) {
      if (m.type === "characterData") textNode(m.target);
      else if (m.type === "attributes") el(m.target);
      else for (const n of m.addedNodes) if (n.isConnected) walk(n);
    }
  }
  function hookCanvas() {
    const C = typeof CanvasRenderingContext2D !== "undefined" ? CanvasRenderingContext2D.prototype : null;
    if (!C || C.__worldnames) return;
    C.__worldnames = true;
    for (const k of ["fillText", "strokeText", "measureText"]) {
      const f = C[k]; if (typeof f !== "function") continue;
      C[k] = function (text, ...a) { return f.call(this, typeof text === "string" ? rn(text) : text, ...a); };
    }
    // the GPU map/fight renderers draw text through OffscreenCanvas too
    const O = typeof OffscreenCanvasRenderingContext2D !== "undefined" ? OffscreenCanvasRenderingContext2D.prototype : null;
    if (O && !O.__worldnames) {
      O.__worldnames = true;
      for (const k of ["fillText", "strokeText", "measureText"]) {
        const f = O[k]; if (typeof f !== "function") continue;
        O[k] = function (text, ...a) { return f.call(this, typeof text === "string" ? rn(text) : text, ...a); };
      }
    }
  }
  function start() {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined" || !on()) return;
    hookCanvas();   // now, before i18n.js wraps the canvas (so Polish comes first, our names after)
    const go = () => {
      // a tick later than the Polish translator's observer, so we always see its final text
      setTimeout(() => {
        try { if (document.title) document.title = rn(document.title); } catch (e) { /* fine */ }
        walk(document.body);
        new MutationObserver(onMut).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
      }, 0);
    };
    if (document.body) go(); else addEventListener("DOMContentLoaded", go);
  }
  start();
  const list = () => { init(); return ENTRIES.slice(); };
  const maps = () => { init(); return { EN, PL, PLEN, RX_EN, RX_PL }; };
  return { rn, on, list, maps, init, PLF, protect, autoCases, genderOf, meta, _lang: (l) => { LANG = l; cache.clear(); } };
})();
if (typeof globalThis !== "undefined") globalThis.WORLDNAMES = WORLDNAMES;
if (typeof module !== "undefined") module.exports = WORLDNAMES;
