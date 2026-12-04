/* pacing.js: the systems merged in Dec 2026 open gradually as a new hero plays. [OURS]
   Remigiusz (3 Dec 2026): "content should arrive gradually as the player progresses in the game." The plan, in plain
   words and a table, is PACING.md. This file only DESCRIBES the gates (FEATLOCK.add, see the top of featlock.js);
   each system asks FEATLOCK.gate(S, id) where it shows itself (survival.js, combatmod.js, spellsmod.js,
   spellresearch.js, huntmod.js, skyui.js / ui.js perk lists), or is hidden by its Area section / button / selector.
   A fresh hero starts with: warmth + food meters, the first spells, the plain perk trees, normal fights.
   Old saves (no S.flk) and Settings → Show all features see everything; heroes made before this build keep everything
   they already reached (featlock.js migrate). Every card comes in English and Polish, one at a time.
   Loads after featlock.js and the mods (survival, spells, perks2x, hunting, combat, QoL, gear/museum), before ui.js. */
const PACING = (() => {
  /* the Hall of Finds' town, through NAMES (a reskin shows its own name; Polish lines carry their own case) */
  const museumTown = () => { try { return typeof NAMES !== "undefined" ? NAMES.place("Whiterun") : "Whiterun"; } catch (e) { return "Whiterun"; } };
  const FL = typeof FEATLOCK !== "undefined" ? FEATLOCK : null;
  const lv = (s) => Math.max(1, Math.floor(+(s && s.level) || 1));
  const act1 = (s) => (FL ? FL.act1(s) : -1);
  const intro = (s) => !!(FL && FL.inIntro(s));
  const inTown = (s) => { try { return !!(s.location && typeof TOWNS !== "undefined" && TOWNS.isTown(s.location)); } catch { return false; } };
  const wilds = (s) => !s.dungeon && !inTown(s) && !(s.trip && s.trip.status);
  const has = (x) => !!x && (Array.isArray(x) ? x.length > 0 : typeof x === "object" ? Object.keys(x).length > 0 : true);
  const owned = (s, test) => Array.isArray(s.inv) && s.inv.some((r) => r && test(String(r.item || "")));
  const ul = (s, id) => typeof UNLOCKS === "undefined" || UNLOCKS.open(s, id);
  const hm = (s) => (s && s.hmod) || {};
  let slots = null;   // the museum's slots (built once)
  const sk = (s, n) => +((s && s.skills && s.skills[n] && s.skills[n].lvl) || 0);

  /* the perk overhaul (perks2x.js): a deeper perk shows from level PLV, once your skill is within NEAR of what it needs
     (the plain perks open at level 2 with unlocks.js; the overhaul's styles come a level later) */
  const NEAR = 5, PLV = 3;
  const p2x = () => (typeof PERKS2X !== "undefined" && Array.isArray(PERKS2X.ADDED) ? PERKS2X.ADDED : []);
  let P2X = null; const isP2x = (id) => { if (!P2X) P2X = new Set(p2x()); return P2X.has(id); };
  const reqOf = (id) => { const d = typeof PERKS !== "undefined" && PERKS.BY_ID && PERKS.BY_ID[id]; return d && Array.isArray(d.req) ? +d.req[0] || 0 : 0; };
  function perkShown(s, id) {
    if (!s || !FL || !FL.gated(s) || !isP2x(id) || FL.isOpen(s, "p2x_deep")) return true;
    const d = PERKS.BY_ID[id]; if (!d) return true;
    if (PERKS.rank && PERKS.rank(s, id) > 0) return true;
    return lv(s) >= PLV && sk(s, d.skill) >= reqOf(id) - NEAR;
  }
  const styleNear = (s) => lv(s) >= PLV && p2x().some((id) => { const d = typeof PERKS !== "undefined" && PERKS.BY_ID[id]; return d && d.style && sk(s, d.skill) >= reqOf(id) - NEAR; });

  /* id, name/line (EN) + pl, when (opens by itself), ready (may open by discovery), used (an existing hero had it) */
  const GATES = [
    // ---- survival.js: warmth and food from the start
    { id: "surv_drink", name: "Thirst", line: "Drink joins your meters. Carry a waterskin and fill it at a river, a lake or any town well.",
      pl: { name: "Pragnienie", line: "Do twoich wskaźników dochodzi picie. Noś bukłak i napełniaj go w rzece, jeziorze albo przy studni w mieście." },
      when: (s) => lv(s) >= 3 || act1(s) >= 1, used: (s) => !!(s.sv && s.sv.drink < 60) },
    { id: "surv_rest", name: "Rest", line: "Rest joins your meters. Sleep now and then at an inn, at home or at a camp.",
      pl: { name: "Odpoczynek", line: "Do twoich wskaźników dochodzi sen. Śpij od czasu do czasu w gospodzie, w domu albo w obozie." },
      when: (s) => lv(s) >= 4 || act1(s) >= 3, used: (s) => !!(s.sv && s.sv.rest < 60) },
    { id: "surv_camp", name: "Camping", line: "Out in the wilds you can light a fire, pitch a tent, cook and sleep. Look for the Camp card in the Area tab.",
      pl: { name: "Obozowanie", line: "Na dziczy możesz rozpalić ognisko, rozbić namiot, gotować i spać. Szukaj karty Obóz w zakładce Okolica." },
      ready: (s) => !intro(s) && lv(s) >= 2 && wilds(s), when: (s) => lv(s) >= 5, used: (s) => has(s.camp) || !!(s.sv && s.sv.tent) },
    // ---- combatmod.js
    { id: "cm_dodge", name: "Dodge roll", line: "In a fight, tap Dodge (») when a big blow is coming: it may miss you completely. Heavy armour makes it harder.",
      pl: { name: "Przewrót", line: "W walce stuknij Przewrót (»), gdy nadchodzi mocny cios: może cię całkiem minąć. W ciężkiej zbroi trudniej." },
      when: (s) => !intro(s) && (lv(s) >= 2 || +((s.lt && s.lt.foes) || 0) >= 2) },
    { id: "cm_injury", name: "Injuries", line: "Big hits can leave an injury (cracked ribs, a deep cut…). Each gives a small minus until it's treated: a night in a bed, a potion or a healer fixes it.",
      pl: { name: "Rany", line: "Mocne ciosy mogą zostawić ranę (pęknięte żebra, głębokie cięcie…). Każda daje mały minus, dopóki jej nie wyleczysz: noc w łóżku, mikstura albo uzdrowiciel." },
      ready: (s) => !intro(s) && lv(s) >= 3, when: (s) => lv(s) >= 6, used: (s) => has(s.cmInj) },
    // ---- spellsmod.js / spellresearch.js (tomes already follow your skill: Novice first, higher tiers at 25/50/75)
    { id: "spl_combo", name: "Spell combos", line: "Cast two fitting spells at the same foe one after the other (fire then frost, frost then shock…) and a combo goes off for extra damage.",
      pl: { name: "Kombinacje zaklęć", line: "Rzuć dwa pasujące zaklęcia w tego samego wroga jedno po drugim (ogień, potem mróz; mróz, potem porażenie…), a wybuchnie kombinacja z dodatkowymi obrażeniami." },
      ready: (s) => !intro(s), when: (s) => lv(s) >= 10 },
    { id: "spl_rite", name: "Rituals", line: "A ritual is a big, slow spell: it needs a reagent or the right place, works once a fight and takes two turns of chanting.",
      pl: { name: "Rytuały", line: "Rytuał to wielkie, powolne zaklęcie: potrzebuje odczynnika albo właściwego miejsca, działa raz na walkę i wymaga dwóch tur inkantacji." },
      when: (s) => (s.spells || []).some((id) => typeof D !== "undefined" && D.SPELLS[id] && D.SPELLS[id].kind === "ritual") },
    { id: "spl_research", name: "Spell research", line: "At the College (Spell crafting) the scholars research spells of your own design: pick a school, an effect and a shape.",
      pl: { name: "Badania nad zaklęciami", line: "W Akademii (Tworzenie zaklęć) uczeni badają zaklęcia według twojego pomysłu: wybierz szkołę, efekt i kształt." },
      acts: ["srch"],
      when: (s) => { try { if (typeof NCFAC !== "undefined" && NCFAC.joined(s, "college")) return true; } catch { /* no factions */ } return !!(s.quests && s.quests.college) || lv(s) >= 15; },
      used: (s) => !!s.research || (s.customSpells || []).some((c) => c && c.rs) },
    // ---- perks2x.js: deeper perks show as the skill nears them (perkShown); the first style gets a card
    { id: "p2x_styles", name: "Perk styles", line: "Some perks are a Style (a diamond on the star): pick one style per tree. More perks show up in a tree as that skill grows.",
      pl: { name: "Style atutów", line: "Niektóre atuty to Styl (romb na gwieździe): wybierz jeden styl na drzewko. W drzewku pojawia się więcej atutów, gdy rośnie umiejętność." },
      when: (s) => styleNear(s) },
    { id: "p2x_deep", name: "Every perk", line: "", hidden: true, when: () => false, used: () => true },   // heroes from before pacing keep full trees
    // ---- huntmod.js
    { id: "hm_lodge", name: "Hunters' lodge", line: "Every town has a hunters' lodge (Area tab): bounties, a fair price for pelts and a wall for your trophies.",
      pl: { name: "Chata myśliwych", line: "W każdym mieście jest chata myśliwych (zakładka Okolica): zlecenia, uczciwa cena za futra i ściana na trofea." },
      sections: ["hmlodge"],
      when: (s) => ul(s, "gathering") && (+(hm(s).skins || 0) > 0 || +((s.lt && s.lt.hunts) || 0) > 0 || lv(s) >= 4),
      used: (s) => has(hm(s).bnt) || has(hm(s).wall) },
    { id: "hm_tracks", name: "Tracking", line: "Out in the wilds, fresh tracks now turn up near you and show on your map. Follow them from the Area tab.",
      pl: { name: "Tropienie", line: "Na dziczy pojawiają się teraz świeże tropy i widać je na mapie. Idź za nimi z zakładki Okolica." },
      when: (s) => !!hm(s).lv || +(hm(s).skins || 0) >= 2 || lv(s) >= 6, used: (s) => has(hm(s).kills) || !!hm(s).trail },
    // ---- museum.js (gear mod): after your first one-of-a-kind find
    { id: "museum", name: "Hall of Finds", line: `You found something one of a kind. In ${museumTown()}'s Hall of Finds (Area tab) you can put it on display: full wings pay a reward.`,
      pl: { name: "Sala Znalezisk", line: "Masz coś jedynego w swoim rodzaju. W Sali Znalezisk w Białej Grani (zakładka Okolica) możesz to wystawić: pełne skrzydła dają nagrodę." },
      sections: ["museum"],
      when: (s) => { if (typeof MUSEUM === "undefined") return false; const all = slots || (slots = new Set(MUSEUM.allSlots())); return all.size > 0 && owned(s, (id) => all.has(id)); },
      used: (s) => has(s.museum && s.museum.d) },
    // ---- mapqol.js + pouches.js (QoL mod)
    { id: "map_key", name: "Map key", line: "The round key button on the map lists every marker, hides the kinds you don't need and shows the way to your quest.",
      pl: { name: "Legenda mapy", line: "Okrągły przycisk legendy na mapie pokazuje każdy znacznik, chowa to, czego nie potrzebujesz, i wskazuje drogę do zadania." },
      sel: ["#mqBtn"], acts: ["mqkey", "mqf"],
      when: (s) => lv(s) >= 3 || new Set(s.discovered || []).size >= ((s.flk && s.flk.disc) || 0) + 3,
      used: (s) => !!(s.mapq && (has(s.mapq.off) || s.mapq.route)) },
    { id: "pouches", name: "Belt pouches", line: "Need more room? General stores and smiths now sell belt pouches and bandoliers: carry one and your pack holds more.",
      pl: { name: "Sakiewki u pasa", line: "Brakuje miejsca? Kupcy i kowale sprzedają teraz sakiewki i bandoliery: noś jedną, a plecak zmieści więcej." },
      sel: ['[data-act="fgroup"][data-id="pouches"]'],
      when: (s) => { if (lv(s) >= 6) return true; try { return G.carried(s) >= 0.85 * G.capacity(s); } catch { return false; } },
      used: (s) => owned(s, (id) => /^qol_(pouch|band)_/.test(id)) },
    // [coop2] more to do with friends (together.js): each activity opens on its own as the hero grows
    { id: "co_bounty", name: "Party bounties", line: "Hard bounties for a party of 2 or more: Social → Together → Bounties & raids. Split the roles and charge together.",
      pl: { name: "Drużynowe zlecenia", line: "Trudne zlecenia dla drużyny od 2 osób: Społeczność → Razem → Zlecenia i rajdy. Podzielcie się rolami i ruszajcie razem." },
      when: (s) => lv(s) >= 8, used: (s) => !!(s.wb && s.wb.got && Object.keys(s.wb.got).length) },
    { id: "co_tavern", name: "Tavern games", line: "Lay out a table at an inn for your friends: dice, cards, arm-wrestling, a drinking contest or a feast. Social → Together.",
      pl: { name: "Gry w gospodzie", line: "Rozłóż stół w gospodzie dla znajomych: kości, karty, siłowanie na rękę, zawody w piciu albo uczta. Społeczność → Razem." },
      when: (s) => lv(s) >= 3, used: (s) => !!(s.stats && s.stats.tavgames) },
    { id: "co_spar", name: "Friendly duels", line: "Spar with friends anywhere: Social → Together → Duels & tournaments. Nobody gets hurt, and you learn from every bout.",
      pl: { name: "Przyjacielskie pojedynki", line: "Ćwicz walkę ze znajomymi, gdziekolwiek jesteście: Społeczność → Razem → Pojedynki i turnieje. Nikt nie zostaje ranny, a z każdej walki czegoś się uczysz." },
      when: (s) => lv(s) >= 4, used: (s) => !!(s.stats && s.stats.spars) },
    { id: "co_tourney", name: "Tournaments", line: "Call a tournament in any town for 4 or 8 friends: a bracket, a pot from the entry fees and a title for the winner.",
      pl: { name: "Turnieje", line: "Zwołaj turniej w dowolnym mieście dla 4 albo 8 znajomych: drabinka, pula z wpisowego i tytuł dla zwycięzcy." },
      when: (s) => lv(s) >= 8, used: (s) => !!(s.stats && s.stats.tourneys) },
    { id: "co_convoy", name: "Trade runs", line: "Haul goods with your party from town to town: Driver, Scout, Guard and Trader each have a job. Social → Together.",
      pl: { name: "Wyprawy kupieckie", line: "Woźcie towary z drużyną od miasta do miasta: Woźnica, Zwiadowca, Strażnik i Kupiec mają swoje zadania. Społeczność → Razem." },
      when: (s) => lv(s) >= 7, used: (s) => !!(s.stats && s.stats.convoys) },
    { id: "co_rally", name: "Rally the town", line: "When a great event hits a town, everyone there can help: crew a ballista, carry the wounded, raise the stalls. One shared bar, rewards for all.",
      pl: { name: "Pomoc dla miasta", line: "Gdy w mieście dzieje się coś wielkiego, każdy, kto tam jest, może pomóc: obsadzić balistę, nosić rannych, stawiać kramy. Jeden wspólny pasek, nagrody dla wszystkich." },
      when: (s) => lv(s) >= 11, used: (s) => !!(s.rally && Object.keys(s.rally).length) },
    { id: "co_raids", name: "Raids", line: "Raids: three fights in a row and a unique boss, for your party. Build a War table in your company's longhouse to open them.",
      pl: { name: "Rajdy", line: "Rajdy: trzy walki z rzędu i wyjątkowy boss dla twojej drużyny. Zbuduj Stół wojenny w długim domu kompanii, żeby je otworzyć." },
      when: (s) => lv(s) >= 14, used: (s) => !!(s.stats && s.stats.raids) },
  ];
  if (FL) for (const g of GATES) FL.add(g);

  // ---- pouches stay off the shelves until they open (shopcap.js has no hero: FEATLOCK.hero() is the one on screen)
  if (FL && typeof SHOPCAP !== "undefined" && typeof D !== "undefined") {
    const ok0 = SHOPCAP.ok, f0 = SHOPCAP.filter;
    const isP = (id) => !!(D.ITEMS[id] && D.ITEMS[id].pouch);
    const shut = () => { const s = FL.hero(); return !!s && !FL.gate(s, "pouches"); };
    SHOPCAP.ok = (id) => (isP(id) && shut() ? false : ok0(id));
    SHOPCAP.filter = (list) => { const l = f0(list); return shut() ? l.filter((id) => !isP(id)) : l; };
  }

  /* what a brand-new hero sees of these systems (tests, PACING.md) */
  const STARTER = ["warmth and food meters", "the first spells (Novice tomes in shops)", "plain perk trees", "normal fights (foes still think)"];
  return { GATES, STARTER, NEAR, PLV, perkShown, styleNear };
})();
if (typeof module !== "undefined") module.exports = PACING;
