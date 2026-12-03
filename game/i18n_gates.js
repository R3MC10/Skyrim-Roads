/* i18n_gates.js: Polish for demon gates (nc_gates.js; new campaign, hidden behind CAMPAIGN2). Loaded before i18n.js.
   Names of Princes, realms, gates, Hollowborn, anchors and shards come with their Polish from nc_gatedata.js; this file
   has the screens, messages and sentence patterns. Wyrwa, placówka and twierdza are all feminine, so one set of sentences fits all. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    // traps inside the realms
    "a floor that shuffles when you blink": "podłoga, która się przetasowuje, gdy mrugniesz", "a waltz you can't stop dancing": "walc, którego nie da się przestać tańczyć", "a mirror that steps out to block you": "lustro, które wychodzi, by zagrodzić ci drogę",
    "a carpet of spore pods": "dywan strąków z zarodnikami", "hooks that swing out of the dark": "haki, które wylatują z ciemności", "a floor of jars that pop underfoot": "podłoga ze słojów, które pękają pod stopami",
    "scales that weigh your steps": "wagi, które ważą twoje kroki", "a toll gate that bites": "szlaban, który gryzie", "a ledger that writes you down as dead": "księga, która zapisuje cię jako zmarłego",
    "a floor of glowing cinders": "podłoga z żarzącego się żużlu", "a river of gold that pulls you in": "rzeka złota, która cię wciąga", "a jet of fire from a crack in the wall": "strumień ognia ze szczeliny w ścianie",
    "ice so thin you hear water under it": "lód tak cienki, że słychać pod nim wodę", "a moment that repeats": "chwila, która się powtarza", "a wind that freezes the breath in your chest": "wiatr, który mrozi oddech w piersi",
    "a corridor that forgets where it leads": "korytarz, który zapomina, dokąd prowadzi", "a silence that steals your spell": "cisza, która kradnie zaklęcie", "shelves that close in": "regały, które się zsuwają",
    // titles
    Gatewarden: "Strażnik Wyrw", "Outpost-breaker": "Pogromca Placówek", "Fortress-breaker": "Pogromca Twierdz",
    // UI
    "Demon gate": "Wyrwa", "Demon gates": "Wyrwy", "Step through": "Przejdź", "Step through the gate": "Przejdź przez wyrwę",
    "Claim your reward": "Odbierz nagrodę", Claim: "Odbierz", Open: "Otwórz", Closed: "Zamknięta", "How it works": "Jak to działa",
    "Nothing to claim yet.": "Na razie nie ma czego odebrać.", "Over, your reward is waiting": "Koniec, nagroda czeka",
    "The air feels thin somewhere. Another gate will open soon.": "Gdzieś powietrze robi się rzadkie. Wkrótce otworzy się kolejna wyrwa.",
    "Nothing here.": "Nic tu nie ma.", "There's no open gate here.": "Nie ma tu otwartej wyrwy.", "You're already inside somewhere.": "Już jesteś gdzieś w środku.",
    "Its anchor:": "Jej kotwica:", "It guards the way home.": "Strzeże drogi do domu.", "The whole place shakes with its anger.": "Całe miejsce trzęsie się od jego gniewu.",
    "The Hollow clings to it; its eyes burn with the gate's light.": "Pustka do niego lgnie; oczy płoną mu światłem wyrwy.",
    "You take back the anchor.": "Odbierasz kotwicę.", "You're thrown back out into the North.": "Wyrzuca cię z powrotem na Północ.", "Others' fights count too.": "Walki innych też się liczą.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  const tr = (x) => { const s = String(x); if (WORDS[s]) return WORDS[s]; if (I18N_EXTRA.words[s]) return I18N_EXTRA.words[s]; try { if (typeof I18N !== "undefined" && I18N.tr) { const r = I18N.tr(s); if (r != null) return r; } } catch (e) { /* keep */ } return s; };
  /* [qatext4] "koło Białej Grani" when the place has a known case, else "koło miejsca: X" (a name that doesn't bend) */
  const near = (x) => { try { const p = I18N.placeCase(x, "koło "); if (p && p !== x) return "koło " + p; } catch (e) { /* no cases yet */ } return "koło miejsca: " + x; };
  const TOUCH = { Masked: "w masce", Gnawed: "nadgryziony", Indebted: "zadłużony", "Kiln-scorched": "osmalony w piecu", Stilled: "zastygły", Faceless: "bez twarzy" };
  const cap = (x) => String(x).charAt(0).toUpperCase() + String(x).slice(1);
  const parts = (list) => list.split(", ").map((p) => { let m;
    if ((m = /^(\d+) gold$/.exec(p))) return `${m[1]} złota`;
    if ((m = /^the title (.+)$/.exec(p))) return `tytuł ${tr(m[1])}`;
    if ((m = /^(.+?) ×(\d+)$/.exec(p))) return `${tr(m[1])} ×${m[2]}`;
    return tr(p); }).join(", ");
  I18N_EXTRA.pat.push(
    [/^(Masked|Gnawed|Indebted|Kiln-scorched|Stilled|Faceless) (.+)$/, (m) => `${tr(cap(m[2]))} (${TOUCH[m[1]]})`],
    [/^(.+?) · (.+) · (\d+)\/(\d+) to close$/, (m) => `${tr(m[1])} · ${tr(m[2])} · ${m[3]}/${m[4]} do zamknięcia`],
    [/^(.+) · (\d+)\/(\d+) to close$/, (m) => `${tr(m[1])} · ${m[2]}/${m[3]} do zamknięcia`],
    [/^(.+) · Closed$/, (m) => `${tr(m[1])} · zamknięta`],
    [/^(\d+)\/(\d+) to close(?: · you: (\d+))?(?: · with you: (.+))?$/, (m) => `${m[1]}/${m[2]} do zamknięcia${m[3] ? ` · ty: ${m[3]}` : ""}${m[4] ? ` · z tobą: ${m[4]}` : ""}`],
    [/^(.+), (.+) · (.+) until it collapses$/, (m) => `${tr(m[1])}, ${tr(m[2])} · ${m[3]} do zapadnięcia`],
    [/^(.+), (.+) · Closed$/, (m) => `${tr(m[1])}, ${tr(m[2])} · zamknięta`],
    [/^If nobody closes it, it grows into the (.+) in (.+)\.$/, (m) => `Jeśli nikt jej nie zamknie, za ${m[2]} wyrośnie z niej ${tr(m[1])}.`],
    [/^Travel to (.+)$/, (m) => `Podróżuj do: ${tr(m[1])}`],
    [/^\s*A demon gate has torn open near (.+), in (.+)\.$/, (m) => `Wyrwa rozdarła się ${near(tr(m[1]))} (${tr(m[2])}).`],
    [/^\s*Nobody closed it: the gate near (.+) has grown into the (.+)\.$/, (m) => `Nikt jej nie zamknął: wyrwa ${near(tr(m[1]))} urosła. Teraz to ${tr(m[2])}.`],
    [/^\s*The (.+) near (.+) has been closed\.$/, (m) => `${tr(m[1])} ${near(tr(m[2]))} została zamknięta.`],
    [/^\s*The gate weakens \(\+(\d+)\)\.$/, (m) => `Wyrwa słabnie (+${m[1]}).`],
    [/^\s*With a sound like the sky tearing, the (.+) collapses\.$/, (m) => `Z dźwiękiem jak rozdzierane niebo ${tr(m[1])} się zapada.`],
    [/^\s*\uE101 (A fortress|An outpost) is made for groups: bring friends \(2\+ players\) or a strong follower\.$/, (m) => `\uE101 ${m[1] === "A fortress" ? "Twierdza jest" : "Placówka jest"} dla drużyn: weź znajomych (2+ graczy) albo silnego towarzysza.`],
    [/^\s*The keeper falls, but the gate still holds \((\d+)\/(\d+)\)\.$/, (m) => `Herold pada, ale wyrwa wciąż trzyma (${m[1]}/${m[2]}).`],
    [/^\s*Behind it, the gate's anchor: (.+)\.$/, (m) => `Za nim kotwica wyrwy: ${tr(m[1])}.`],
    [/^\s*The (.+) is gone and (.+) lets go of the land\. Your share: (.+)\.$/, (m) => `${tr(m[1])} zniknęła, a ${tr(m[2])} puszcza tę ziemię. Twój udział: ${parts(m[3])}.`],
    [/^\s*The (.+) collapsed before anyone could close it\. For your trouble: (.+)\.$/, (m) => `${tr(m[1])} zapadła się, zanim ktokolwiek ją zamknął. Za fatygę: ${parts(m[2])}.`],
    [/^\s*(.+) closed the (.+) near (.+)!$/, (m) => `${m[1]} zamyka ${tr(m[2])} ${near(tr(m[3]))}!`],
    [/^\s*Stepped through the (.+) into (.+)$/, (m) => `Przejście przez ${tr(m[1])} do krainy: ${tr(m[2])}`],
    [/^Three pillars of (glass|black stone) bar the way, each carved with a beast\.$/, (m) => `Drogę zagradzają trzy filary z ${m[1] === "glass" ? "szkła" : "czarnego kamienia"}, na każdym wyrzeźbione zwierzę.`],
    [/^Step through, fight your way across (.+) and bring down its herald\.(.*)$/, (m) => `Przejdź, przebij się przez ${tr(m[1])}, pokonaj herolda i odbierz kotwicę, która trzyma wyrwę otwartą. Każda walka wygrana w środku przez kogokolwiek osłabia wyrwę; gdy wystarczająco wielu z was to zrobi, wyrwa się zapada. Zostawiona sama sobie rośnie: po dobie w placówkę, po trzech dniach w twierdzę, z groźniejszymi heroldami i większymi nagrodami. Wokół niej ziemia się zmienia, a stworzenia na tamtejszych drogach wychodzą naznaczone Pustką.`],
  );
})();
