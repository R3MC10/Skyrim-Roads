/* menufind.js: the Search box and the Menu hub know the newer systems too. [OURS]
   Players said they couldn't find things. Many systems arrived after the Menu hub (menuhub.js) was made, so typing
   "survival", "eat", "museum", "lodge", "bard", "research", "districts", "map key" or "sell junk" found nothing.
   This file adds them to MENUHUB.FEATURES (which search.js reads as "Go to" results). Each one:
   - only shows once that system is open for this hero (pacing: featlock.js / jobsmod.js careers), never earlier,
   - goes straight to it when it's here (the shop in this town, the survival sheet, the map key),
   - else to the nearest sensible screen (the place on the map with its Travel button, the Area tab, the Journal).
   hub: false = search only (keeps the Menu hub short); the hub already has the Area's own places under "Here in…".
   Also gives the newer town places keywords and icons, so "Here in…" and search find them by what they do.
   Only routes to the game's own screens; changes no rules. MENUFIND.FEAT is pure data (tests/test_menufind.js). */
const MENUFIND = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function";
  const safe = (f, d) => { try { return f(); } catch { return d; } };
  const open = (S, id) => typeof FEATLOCK === "undefined" || !S || safe(() => FEATLOCK.isOpen(S, id) !== false, true);
  const here = (u) => safe(() => u.townHere?.(), null);
  const hasHere = (u, id) => { const th = here(u); return !!(th && th.sections && th.sections.includes(id)); };
  /* fire one of the game's own buttons (the same way search.js does), so ui.js does the work */
  function fire(act, data = {}) {
    if (!live) return false;
    const side = document.getElementById("side"); if (!side) return false;
    const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = act;
    for (const [k, v] of Object.entries(data)) b.dataset[k] = v;
    side.appendChild(b); b.click(); b.remove(); return true;
  }
  const later = (f, ms = 60) => (live ? setTimeout(() => safe(f, null), ms) : null);
  /* a town place: open it when you're in a town that has it, else show `town` on the map (Travel button), else the Area tab */
  function place(u, ids, town) {
    for (const id of [].concat(ids)) if (hasHere(u, id)) { u.jump?.({ tab: "town", shop: id }); return id; }
    const t = typeof town === "function" ? safe(town, null) : town;
    if (t && typeof WORLD !== "undefined" && WORLD.places[t]) { fire("qmap", { place: t }); return "map:" + t; }
    u.go?.("town"); return "town";
  }
  const careers = (S) => typeof JOBSMOD !== "undefined" && ["bard", "merchant", "hunter"].some((c) => safe(() => JOBSMOD.careerOpen(S, c), true));

  /* [id, group, label, line, icon, keywords (en), keywords (pl), { ok(S), fn(ui), hub }] */
  const FEAT = [
    ["survival", "you", "Survival", "Warmth, food, drink and rest: eat, drink, camp", "fire",
      "survival needs hunger hungry food eat meal drink thirst water warmth cold freezing rest tired sleep camp fire tent wet", "przetrwanie potrzeby glod jedzenie jedz posilek picie pij pragnienie woda cieplo zimno sen zmeczenie oboz ognisko namiot",
      { ok: () => typeof SURV !== "undefined", fn: () => fire("survinfo") }],
    ["selljunk", "gear", "Sell junk", "Sell cheap trinkets and worse gear in one go", "coin",
      "sell junk trash clear pack money gold vendor cheap loot", "sprzedaj rupiecie rupieci graty smieci zlom oproznij plecak pieniadze zloto",
      { ok: () => typeof INVQOL !== "undefined", hub: false, fn: (u) => {
        const shop = ["general", "blacksmith", "fence"].find((id) => hasHere(u, id));
        if (shop && safe(() => G.shopsOpen(), true)) { u.go?.("town"); later(() => fire("iqjunk", { f: shop === "fence" ? "1" : "0" })); return; }
        if (shop) { u.jump?.({ tab: "town", shop }); return; }
        u.go?.("places"); } }],
    ["careers", "world", "Careers", "Bard, merchant and hunter: ranks and career jobs", "trophy",
      "careers career jobs work bard songs lute music merchant trade trading post crates goods hunter ranks fame", "kariery kariera praca bard piosenki lutnia muzyka kupiec handel faktoria skrzynie mysliwy rangi slawa",
      { ok: careers, fn: (u) => { if (!["jmstage", "jmtrade", "ncjobs", "hmlodge"].some((id) => hasHere(u, id))) { u.jump?.({ tab: "log", jtab: "misc" }); return; } place(u, ["jmstage", "jmtrade", "ncjobs", "hmlodge"]); } }],
    ["lodge", "world", "Hunters' lodge", "Pelt buyer, bounty board and your trophy wall", "paw",
      "hunters lodge hunting hunt pelts skins furs bounty trophy wall tracks", "chata mysliwych polowanie skory futra nagroda trofea slady",
      { ok: (S) => typeof HUNTMOD !== "undefined" && open(S, "hm_lodge"), hub: false, fn: (u) => place(u, "hmlodge") }],
    ["museum", "world", "Hall of Finds", "Put your one-of-a-kind finds on display", "trophy",
      "museum hall of finds display donate artifacts uniques collection", "muzeum sala znalezisk wystawa kolekcja artefakty",
      { ok: (S) => typeof MUSEUM !== "undefined" && open(S, "museum"), hub: false, fn: (u) => place(u, "museum", () => MUSEUM.TOWN) }],
    ["research", "magic", "Spell research", "Design your own spells at the College", "magic",
      "spell research design new spell college scholars make spell crafting", "badania zaklec nowe zaklecie kolegium uczeni tworzenie zaklec",
      { ok: (S) => typeof SPELLRESEARCH !== "undefined" && open(S, "spl_research"), hub: false, fn: (u) => place(u, "craft", () => SPELLCRAFT.TOWN) }],
    ["favspells", "magic", "Favourite spells", "Your starred spells, ready to cast", "magic",
      "favourite favorite spells starred pinned quick cast hotbar", "ulubione czary zaklecia przypiete szybkie",
      { ok: () => true, hub: false, fn: (u) => { u.openMenu?.("magic"); later(() => { const b = [...document.querySelectorAll("#sky .sky-cat")].find((x) => /favou?rite|ulubion/i.test(x.textContent)); if (b) b.click(); }, 80); } }],
    ["districts", "world", "Districts", "The quarters of the town you're in", "town",
      "districts district quarter docks temple market noble alleys guild halls", "dzielnice dzielnica port swiatynia targ szlachta zaulki gildie",
      { ok: () => typeof TDIST !== "undefined", hub: false, fn: (u) => { u.go?.("town"); later(() => { const d = document.querySelector("#side .au-g[data-g=districts]"); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } }); } }],
    ["homes", "you", "Your homes", "Your house: rooms, decor, steward, and the cabin", "town",
      "home homes house rooms decor comfort steward cabin build bed chest garden", "dom domy pokoje wystroj wygoda zarzadca chata buduj lozko skrzynia ogrod",
      { ok: () => typeof HOMESMOD !== "undefined", hub: false, fn: (u) => place(u, ["home", "homestead"]) }],
    ["mapkey", "world", "Map key", "Every map marker, filters and Show the way", "key",
      "map key legend markers icons filters show the way route", "legenda mapy znaczniki ikony filtry pokaz droge trasa",
      { ok: (S) => typeof MAPQOL !== "undefined" && open(S, "map_key"), hub: false, fn: (u) => { u.go?.("map"); later(() => { scrollTo(0, 0); if (!document.getElementById("mqKey")) document.getElementById("mqBtn")?.click(); }, 120); } }],
    ["expeditions", "social", "Expeditions", "Company trips: offers, votes, the weekly chest", "company",
      "expeditions expedition company trips offers renown weekly chest", "wyprawy wyprawa kompania oferty renoma skrzynia",
      { ok: () => typeof EXPEDITION !== "undefined" && typeof LONGHOUSE !== "undefined", hub: false, fn: (u) => u.jump?.({ tab: "social", soc: "company" }) }],
  ];
  /* the newer town places: keywords (search) and icons (the hub's "Here in…") */
  const SHOP_KW = {
    jmstage: "bard stage play songs music tips fame lute scena barda graj piosenki muzyka napiwki slawa",
    jmtrade: "trading post merchant crates goods trade buy sell faktoria kupiec skrzynie towary handel",
    hmlodge: "hunters lodge pelts skins bounty trophy chata mysliwych skory nagroda trofea",
    nclodge: "monster hunters lodge contracts beasts chata lowcow potworow kontrakty",
    ncjobs: "work ranks career jobs praca rangi kariera",
    hunts: "legendary hunts beasts contracts legendarne lowy bestie",
    heist: "heist rob house steal skok kradziez",
    docks: "docks boats ship ferry port lodzie statek",
    festival: "festival contests prizes swieto zawody nagrody",
    homestead: "homestead build land zagroda budowa",
  };
  const SHOP_IC = { jmstage: "magic", jmtrade: "trade", hmlodge: "paw", nclodge: "paw", ncjobs: "task", hunts: "paw", heist: "door", docks: "map", festival: "trophy", homestead: "town" };

  function install() {
    if (typeof MENUHUB === "undefined") return false;
    for (const [id, group, label, line, icon, kw, kwpl, how] of FEAT) {
      if (MENUHUB.BY[id]) continue;
      const f = { id, group, label, line, icon, kw, kwpl, ...how };
      MENUHUB.FEATURES.push(f); MENUHUB.BY[id] = f;
    }
    for (const [k, v] of Object.entries(SHOP_KW)) MENUHUB.SHOP_KW[k] = MENUHUB.SHOP_KW[k] ? MENUHUB.SHOP_KW[k] + " " + v : v;
    for (const [k, v] of Object.entries(SHOP_IC)) if (!MENUHUB.SHOP_IC[k]) MENUHUB.SHOP_IC[k] = v;
    // the Magic tile also answers "favourite"
    if (MENUHUB.BY.magic && !/favourite/.test(MENUHUB.BY.magic.kw)) MENUHUB.BY.magic.kw += " favourite favorites starred";
    return true;
  }
  install();
  return { FEAT, SHOP_KW, SHOP_IC, install, place, fire };
})();
if (typeof module !== "undefined") module.exports = MENUFIND;
