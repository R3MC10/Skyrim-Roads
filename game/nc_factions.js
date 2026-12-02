/* nc_factions.js: NCFAC, the factions of the NEW CAMPAIGN (CAMPAIGN2.md §5 conflict, §8 factions). [OURS, HIDDEN]
   Everything here only works with CAMPAIGN2.on(S) (campaign2.js, OFF by default). With it off nothing is offered, no
   rank bonus counts, no token is given, and Skyrim's old guild and Civil War lines can be joined as before.

   - Questlines are NCSIDE quests (nc_side.js) chained with `after` and tagged `fac: "<faction id>"`
     (content: nc_fac_guilds.js, nc_fac_orders.js, nc_fac_moot.js). The first quest of a line is the joining talk.
   - Ranks 1..5 (title EN+PL each). Rank = 1 when you join, +1 per quest of the line finished, 5 (leader) when the line is
     done. Some factions add other ways up: Gate Wardens by gates closed (nc_gates.js s.ncgStats.closed), the Monster
     Hunters' Lodge reads the monster-hunter job rank (ncjobs.js), the League and the Accord rise by reputation.
   - Every rank brings real effects through PFX (perkfx.js) as their own source ("faction"), the token (a trinket,
     TRINKETS cat "token") arrives at rank 3, the title at rank 5 (S.titles).
   - Warden's Brand: a perk in the Blocking tree that only Gate Wardens can take (addPerk), and the Wardens' token of the
     same name.
   - Old content retired with the switch on: QUESTS lines companions, thieves, brotherhood, college, cw_imperial,
     cw_stormcloak can't be joined (their places now offer the rewritten lines). Old saves already in them keep them.
   - The Lodge's oils can be brewed at any alchemy lab (two ingredients each, see OIL_RECIPES).

   State: S.ncfac = { tok: { id: 1 }, ttl: { id: 1 }, seen: { id: rank } }. Reputation: flags "ncrep:league:*" /
   "ncrep:accord:*" in S.nc2f (set by the conflict quests' endings). */
const NCFAC = (() => {
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const t = (en, pl) => ({ en, pl });
  const st = (S) => (S.ncfac = S.ncfac || { tok: {}, ttl: {}, seen: {} });
  const sq = (S, id) => (S.ncsq || {})[id] || null;
  const done = (S, id) => { const x = sq(S, id); return !!(x && x.done != null); };
  /* the story's act (nc_regions.js keeps it; nc_act* flags as a fallback) */
  const act = (S) => Math.max((S && S.nc2 && S.nc2.reg && S.nc2.reg.act) || 0, ...[1, 2, 3, 4, 5, 6].filter((n) => S && S.nc2f && S.nc2f[`nc_act${n}_done`]).map((n) => n + 1));
  const actAtLeast = (S, n) => act(S) >= n;

  // ---------------------------------------------------------------- the factions
  /* r: per-rank effects, cumulative (rank 2 adds r[2], rank 4 adds r[4]...). Keys are PFX keys (perkfx.js).
     hold: (League/Accord) rank effects only count in these holds. */
  const F = {
    companions: { kind: "guild", name: t("The Companions", "Towarzysze"), hall: "Whiterun", retire: ["companions"],
      ranks: [t("Whelp", "Szczeniak"), t("Shield-Sibling", "Tarczowy Brat"), t("Blooded", "Skrwawiony"), t("Circle-Kin", "Krewny Kręgu"), t("Harbinger", "Zwiastun")],
      r: { 2: [["in", -0.03, {}]], 4: [["out", 0.05, {}]], 5: [["regenhp", 0.02, {}], ["stag", 0.05, {}]] },
      token: { id: "tk_fac_bracer", name: t("Shield-Sibling's Bracer", "Karwasz Tarczowego Brata"), value: 600,
        desc: t("Old leather, a dozen names burned into it. With friends at your side it turns blows aside.", "Stara skóra z tuzinem imion wypalonych w środku. Gdy obok stoją przyjaciele, odbija ciosy."),
        pfx: [["in", -0.05, {}]], on: [{ ev: "turn", ch: 0.25, do: { guard: 1 }, say: "the bracer tightens" }] } },
    college: { kind: "guild", name: t("The College of Winterhold", "Akademia w Zimowej Twierdzy"), hall: "Winterhold", retire: ["college"],
      ranks: [t("Apprentice", "Uczeń"), t("Scholar", "Uczony"), t("Hearth-Weaver", "Tkacz Ogniska"), t("Master-Wizard", "Mistrz Magii"), t("Arch-Mage", "Arcymag")],
      r: { 2: [["regenmp", 0.08, {}]], 4: [["scost", 0.06, {}]], 5: [["scost", 0.06, {}], ["out", 0.04, { magic: 1 }]] },
      token: { id: "tk_fac_archseal", name: t("Arch-Mage's Seal", "Pieczęć Arcymaga"), value: 900,
        desc: t("A wax seal that never cools. Spells come cheaper, and now and then one costs you almost nothing.", "Pieczęć z wosku, który nigdy nie stygnie. Zaklęcia są tańsze, a czasem któreś nie kosztuje prawie nic."),
        pfx: [["scost", 0.1, {}]], on: [{ ev: "cast", ch: 0.3, do: { mp: 12 }, say: "the seal glows" }] } },
    thieves: { kind: "guild", name: t("The Thieves Guild", "Gildia Złodziei"), hall: "Riften", retire: ["thieves"],
      ranks: [t("Footpad", "Opryszek"), t("Cutpurse", "Kieszonkowiec"), t("Nightingale", "Słowik"), t("Shadow-Broker", "Pośrednik Cieni"), t("Guild Master", "Mistrz Gildii")],
      r: { 2: [["price", 0.03, {}]], 4: [["crit", 0.04, {}]], 5: [["price", 0.04, {}], ["gold", 0.1, {}]] },
      token: { id: "tk_fac_feather", name: t("Nightingale Feather", "Pióro Słowika"), value: 900,
        desc: t("Black, with a sheen like oil. Your first blow from the dark lands where it hurts most.", "Czarne, z połyskiem jak olej. Twój pierwszy cios z cienia trafia tam, gdzie boli najbardziej."),
        pfx: [["crit", 0.08, {}]], on: [{ ev: "hit", ch: 0.2, do: { dmgPct: 0.25 }, say: "a silent cut" }] } },
    brotherhood: { kind: "guild", name: t("The Dark Brotherhood", "Mroczne Bractwo"), hall: "Dawnstar", retire: ["brotherhood"],
      ranks: [t("Associate", "Wspólnik"), t("Murderer", "Morderca"), t("Silencer", "Uciszacz"), t("Speaker", "Mówca"), t("Listener", "Słuchający")],
      r: { 2: [["crit", 0.02, {}]], 4: [["extra", 0.04, {}]], 5: [["out", 0.05, { foeBelow: 0.35 }]] },
      token: { id: "tk_fac_thread", name: t("Shrouded Thread", "Całunowa Nić"), value: 900,
        desc: t("A black thread from a burial shroud. Every life you end gives you back a breath of time.", "Czarna nić z pogrzebowego całunu. Każde życie, które kończysz, oddaje ci chwilę czasu."),
        on: [{ ev: "kill", do: { ap: 1 }, say: "the thread pulls tight" }] } },
    bards: { kind: "guild", name: t("The Bards College", "Kolegium Bardów"), hall: "Solitude", retire: [],
      ranks: [t("Listener of Songs", "Słuchacz Pieśni"), t("Verse-Keeper", "Strażnik Wersów"), t("Song-Warden", "Opiekun Pieśni"), t("Loremaster", "Mistrz Opowieści"), t("Headmaster", "Rektor")],
      r: { 2: [["enctalk", 0.04, {}]], 4: [["bribe", 0.1, {}]], 5: [["enctalk", 0.06, {}], ["regenhp", 0.01, {}]] },
      token: { id: "tk_fac_lutepick", name: t("Lute-Pick of Olaf", "Kostka Olafa"), value: 800,
        desc: t("A pick cut from a dragon's tooth, or so the label says. Hum while you fight and everyone fights better.", "Kostka wycięta ze smoczego zęba, tak przynajmniej mówi napis. Nuć w walce, a wszyscy walczą lepiej."),
        pfx: [["enctalk", 0.08, {}]], on: [{ ev: "turn", ch: 0.2, do: { healPct: 0.03 }, say: "an old tune" }] } },
    wardens: { kind: "order", name: t("The Gate Wardens", "Strażnicy Wyrw"), hall: "Fort Greymoor", gates: [0, 1, 3, 6, 10],
      ranks: [t("Gate Warden", "Strażnik Wyrw"), t("Lantern-Bearer", "Niosący Latarnię"), t("Door-Breaker", "Łamacz Drzwi"), t("Ward-Captain", "Kapitan Straży"), t("Warden-Marshal", "Marszałek Strażników")],
      r: { 2: [["out", 0.04, { tag: ["hollow"] }]], 4: [["in", -0.05, { tag: ["hollow"] }]], 5: [["out", 0.06, { tag: ["hollow"] }]] },
      token: { id: "tk_fac_brand", name: t("Warden's Brand", "Piętno Strażnika"), value: 700,
        desc: t("A small iron gate burned into leather. Hollowborn feel it before they see you, and too late.", "Mała żelazna brama wypalona w skórze. Pustkowcy czują ją, zanim cię zobaczą, i już za późno."),
        pfx: [["out", 0.15, { tag: ["hollow"] }]] } },
    lodge: { kind: "order", name: t("The Monster Hunters' Lodge", "Loża Łowców Potworów"), hall: "Kynesgrove", jobs: "monster",
      ranks: [t("Tracker", "Tropiciel"), t("Hunter", "Łowca"), t("Fang", "Kieł"), t("Elder Hunter", "Starszy Łowca"), t("Lodge Master", "Mistrz Loży")],
      r: { 2: [["out", 0.03, { tough: 1 }]], 4: [["in", -0.04, { tough: 1 }]], 5: [["out", 0.05, { bossFoe: 1 }]] }, token: null },
    lantern: { kind: "order", name: t("The Lantern Road", "Szlak Latarni"), hall: "Dragon Bridge",
      ranks: [t("Wayfinder", "Znajdujący Drogę"), t("Mapper", "Kartograf"), t("Lantern-Walker", "Wędrowiec z Latarnią"), t("Pathmaster", "Mistrz Ścieżek"), t("First Lantern", "Pierwsza Latarnia")],
      r: { 2: [["travel", 0.04, {}]], 4: [["gyield", 0.1, {}]], 5: [["travel", 0.04, {}], ["prospect", 1, {}]] },
      token: { id: "tk_fac_loupe", name: t("Cartographer's Loupe", "Lupa Kartografa"), value: 700,
        desc: t("Brass and a cracked lens. Roads look shorter through it, and so do lies.", "Mosiądz i pęknięte szkło. Drogi wydają się przez nią krótsze, kłamstwa też."),
        pfx: [["travel", 0.08, {}], ["enctalk", 0.05, {}]] } },
    hearth: { kind: "order", name: t("The Hearthkeepers", "Strażnicy Ogniska"), hall: "Riverwood", minAct: 4,
      ranks: [t("Kindler", "Rozpalający"), t("Name-Sayer", "Wypowiadający Imiona"), t("Coal-Bearer", "Niosący Żar"), t("Hearth-Elder", "Starszy Ogniska"), t("Keeper of the First Hearth", "Strażnik Pierwszego Ogniska")],
      r: { 2: [["regenhp", 0.01, {}]], 4: [["in", -0.03, {}]], 5: [["regenhp", 0.02, {}], ["regensp", 0.08, {}]] },
      token: { id: "tk_fac_coal", name: t("Hearth Coal", "Węgielek Ogniska"), value: 800,
        desc: t("A coal that never goes out, carried in a clay pot. It keeps you warm, and warm people heal.", "Węgielek, który nigdy nie gaśnie, noszony w glinianym garnuszku. Grzeje, a kto ciepły, ten się goi."),
        pfx: [["regenhp", 0.02, {}]], on: [{ ev: "turn", ch: 0.3, do: { healPct: 0.02 }, say: "the coal glows" }] } },
    vigil: { kind: "order", name: t("The Ash Vigil (reformed)", "Popielna Straż (odnowiona)"), hall: "Shearpoint", minAct: 6,
      ranks: [t("Watcher", "Obserwator"), t("Ash-Sworn", "Zaprzysiężony Popiołom"), t("Grey Hand", "Szara Dłoń"), t("Keeper of Silence", "Strażnik Milczenia"), t("Vigil-Mother", "Matka Straży")],
      r: { 2: [["in", -0.03, { tag: ["hollow"] }]], 4: [["dodge", 0.03, {}]], 5: [["in", -0.05, {}]] },
      token: { id: "tk_fac_greyring", name: t("Grey Ring", "Szary Pierścień"), value: 1200,
        desc: t("Plain iron, rubbed with ash. While you wear it, nothing can hush you.", "Zwykłe żelazo natarte popiołem. Póki je nosisz, nic nie odbierze ci głosu."),
        pfx: [["in", -0.03, {}]], hushProof: true } },
    league: { kind: "side", name: t("The Stonehold League", "Liga Kamiennych Twierdz"), hall: "Windhelm", holds: ["Eastmarch", "The Reach", "Winterhold", "The Pale"],
      ranks: [t("Known to the League", "Znany Lidze"), t("League Friend", "Przyjaciel Ligi"), t("Iron-Banner", "Żelazna Chorągiew"), t("Gate-Holder", "Trzymający Bramę"), t("Hero of the League", "Bohater Ligi")],
      r: { 2: [["price", 0.03, {}]], 4: [["price", 0.03, {}]], 5: [["price", 0.04, {}]] },
      token: { id: "tk_fac_pin_league", name: t("Banner Pin: Closed Gate", "Wpinka: Zamknięta Brama"), value: 400,
        desc: t("Grey iron, a gate shut tight. League merchants give a little more to people who wear it.", "Szare żelazo, szczelnie zamknięta brama. Kupcy Ligi dają trochę więcej tym, którzy ją noszą."),
        pfx: [["price", 0.04, {}]] } },
    accord: { kind: "side", name: t("The Open Road Accord", "Przymierze Otwartej Drogi"), hall: "Whiterun", holds: ["Whiterun", "The Rift", "Falkreath", "Haafingar"],
      ranks: [t("Known to the Accord", "Znany Przymierzu"), t("Accord Friend", "Przyjaciel Przymierza"), t("Open Hand", "Otwarta Dłoń"), t("Road-Keeper", "Strażnik Drogi"), t("Hero of the Accord", "Bohater Przymierza")],
      r: { 2: [["price", 0.03, {}]], 4: [["price", 0.03, {}]], 5: [["price", 0.04, {}]] },
      token: { id: "tk_fac_pin_accord", name: t("Banner Pin: Open Hand", "Wpinka: Otwarta Dłoń"), value: 400,
        desc: t("Green and gold, an open hand. Accord merchants give a little more to people who wear it.", "Zieleń i złoto, otwarta dłoń. Kupcy Przymierza dają trochę więcej tym, którzy ją noszą."),
        pfx: [["price", 0.04, {}]] } },
  };
  const IDS = Object.keys(F);
  /* the quests of each line, in order (filled by content files through line()) */
  const LINES = {}; for (const id of IDS) LINES[id] = [];
  function line(fac, qid) { if (LINES[fac] && !LINES[fac].includes(qid)) LINES[fac].push(qid); }
  /* content helper: a faction quest = an NCSIDE quest chained after the previous one in the line */
  function quest(fac, qid, def) {
    if (typeof NCSIDE === "undefined") return null;
    const prev = LINES[fac][LINES[fac].length - 1];
    const f = F[fac], need0 = def.need;
    const d = { ...def, fac, region: def.region || fac,
      after: def.after || (prev ? { q: prev, wait: def.wait ?? 1800 } : undefined),
      need: (S) => (!f.minAct || actAtLeast(S, f.minAct)) && (!def.minAct || actAtLeast(S, def.minAct)) && (!need0 || need0(S)) };
    line(fac, qid);
    return NCSIDE.add(qid, d);
  }

  // ---------------------------------------------------------------- named bosses for `clear` stages
  /* NCFAC.boss(key, { base: DUNGEONS enemy key, name, health, damage, tags, text }, NCBOSS profile): when a faction quest
     is on a stage { clear: place, boss: key } and you walk into that place, its master is this foe (with phases). */
  const BOSSES = {};
  function boss(key, e, prof) {
    BOSSES[key] = { e, prof };
    try { if (typeof NCBOSS !== "undefined" && prof) NCBOSS.def(key, prof); } catch (err) { /* plain boss */ }
    words({ [e.name]: e.namePl || e.name });
    return key;
  }
  function bossDef(key) {
    const b = BOSSES[key]; if (!b || typeof DUNGEONS === "undefined" || !DUNGEONS.ENEMY) return null;
    const base = DUNGEONS.ENEMY[b.e.base] || {};
    return { ...base, ...b.e, base: undefined, level: Math.max(base.level || 12, 18), danger: "high", gold: base.gold || [100, 220], boss: true, bossProf: b.prof ? key : undefined, ncfac: key };
  }
  function bossFor(S, place) {
    if (!S || !on(S) || typeof NCSIDE === "undefined") return null;
    for (const [id, x] of Object.entries(S.ncsq || {})) {
      const q = NCSIDE.Q[id]; if (!q || !q.fac || x.done != null) continue;
      const g = q.stages[x.st]; if (g && g.clear === place && g.boss && BOSSES[g.boss]) return g.boss;
    }
    return null;
  }
  function hookDungeons() {
    if (typeof DUNGEONS === "undefined" || !DUNGEONS.enter || DUNGEONS._facBoss) return;
    DUNGEONS._facBoss = true;
    const enter0 = DUNGEONS.enter;
    DUNGEONS.enter = function (s) {
      const r = enter0.apply(this, arguments);
      try {
        if (r == null && s && s.dungeon) {
          const key = bossFor(s, s.dungeon.place), def = key && bossDef(key);
          if (def) { DUNGEONS.ENEMY[key] = def; s.dungeon.boss = key; }
        }
      } catch (e) { /* the usual master */ }
      return r;
    };
  }

  // ---------------------------------------------------------------- membership and ranks
  const repOf = (S, side) => Object.keys((S && S.nc2f) || {}).filter((k) => k.startsWith(`ncrep:${side}:`)).length;
  function joined(S, id) {
    if (!S || !F[id]) return false;
    if (id === "wardens" && S.nc2f && S.nc2f.nc_wardens) return true;
    if (id === "lodge") { const r = lodgeRank(S); return r > 0; }
    if (F[id].kind === "side") return repOf(S, id) > 0;
    const first = LINES[id][0]; return !!(first && sq(S, first));
  }
  function lodgeRank(S) {
    try { if (typeof NCJOBS !== "undefined" && NCJOBS.st) { const ln = NCJOBS.st(S).lines.monster; return ln && ln.rank >= 3 ? ln.rank : 0; } } catch (e) { /* no jobs */ }
    return 0;
  }
  function rank(S, id) {
    if (!on(S) || !joined(S, id)) return 0;
    const f = F[id];
    if (f.kind === "side") return Math.min(5, repOf(S, id));
    if (id === "lodge") return Math.min(5, lodgeRank(S));
    const ln = LINES[id], n = ln.filter((q) => done(S, q)).length;
    let r = ln.length && n >= ln.length ? 5 : Math.min(4, 1 + n);
    if (f.gates) { const g = (S.ncgStats && S.ncgStats.closed) || 0; let gr = 1; f.gates.forEach((need, i) => { if (g >= need) gr = i + 1; }); r = Math.max(r, Math.min(5, gr)); }
    return r;
  }
  const title = (S, id) => { const r = rank(S, id); return r ? L(F[id].ranks[r - 1]) : ""; };
  /* where you stand in a hold (for League / Accord rank effects) */
  const holdOf = (S) => { try { return typeof WORLD !== "undefined" && WORLD.holdAt && S && S.x != null ? WORLD.holdAt([S.x, S.y]) : null; } catch (e) { return null; } };

  // ---------------------------------------------------------------- PFX source: rank effects
  function pfx(S) {
    const out = [];
    if (!S || !on(S)) return out;
    for (const id of IDS) {
      const r = rank(S, id); if (!r) continue;
      const f = F[id];
      if (f.holds) { const h = holdOf(S); if (h && !f.holds.includes(h)) continue; }
      for (let k = 2; k <= r; k++) for (const e of (f.r[k] || [])) out.push(e);
    }
    return out;
  }

  // ---------------------------------------------------------------- tokens, titles, notes (on every tick)
  function defineTokens() {
    if (typeof TRINKETS === "undefined") return;
    for (const f of Object.values(F)) {
      const k = f.token; if (!k || (typeof D !== "undefined" && D.ITEMS[k.id])) continue;
      TRINKETS.define({ id: k.id, name: k.name.en, cat: "token", desc: k.desc.en, value: k.value, weight: 0.2, pfx: k.pfx || [], on: k.on || [] });
      words({ [k.name.en]: k.name.pl, [k.desc.en]: k.desc.pl });
    }
  }
  function words(m) { try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, m); } catch (e) { /* English only */ } }
  const note = (S, en, pl) => { const m = lang() === "pl" ? pl : en; try { if (typeof G !== "undefined" && G.note) G.note(S, " " + m); } catch (e) { /* log */ } return m; };
  function tick(S) {
    if (!S || !on(S)) return [];
    const s = st(S), out = [];
    for (const id of IDS) {
      const r = rank(S, id), f = F[id];
      if (!r) continue;
      const was = s.seen[id] || 0;
      if (r > was) {
        s.seen[id] = r;
        if (was) out.push(note(S, `${f.name.en}: you are now ${f.ranks[r - 1].en}.`, `${f.name.pl}: masz teraz rangę ${f.ranks[r - 1].pl}.`));
      }
      if (r >= 3 && f.token && !s.tok[id]) {
        s.tok[id] = 1;
        if (typeof G !== "undefined" && G.give && typeof D !== "undefined" && D.ITEMS[f.token.id]) G.give(S, f.token.id, 1); else (S.inv = S.inv || []).push({ item: f.token.id, qty: 1 });
        out.push(note(S, `${f.name.en} give you their token: ${f.token.name.en}.`, `${f.name.pl} dają ci swój znak: ${f.token.name.pl}.`));
      }
      if (r >= 5 && !s.ttl[id]) {
        s.ttl[id] = 1;
        const ttl = f.ranks[4].en; if (!(S.titles || []).includes(ttl)) S.titles = [...(S.titles || []), ttl];
        out.push(note(S, `People call you ${ttl} now.`, `Ludzie nazywają cię teraz: ${f.ranks[4].pl}.`));
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- Warden's Brand (perk), Grey Ring, old lines, oils
  function addPerk() {
    if (typeof PERKS === "undefined" || typeof PFX === "undefined" || !PERKS.TREES || PERKS.BY_ID.wardens_brand) return;
    if (!(typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on())) return;
    const tree = PERKS.TREES.Blocking; if (!tree) return;
    const desc = "Gate Wardens only. Your blows hit Hollowborn 10/20% harder and theirs hit you 5/10% softer. [OURS]";
    tree.push(["wardens_brand", "Warden's Brand", 2, [20, 50], [], desc]);
    PERKS.BY_ID.wardens_brand = { id: "wardens_brand", name: "Warden's Brand", ranks: 2, req: [20, 50], needs: [], desc, skill: "Blocking" };
    PFX.FX.wardens_brand = [["out", [0.1, 0.2], { tag: ["hollow"] }], ["in", [-0.05, -0.1], { tag: ["hollow"] }]];
    words({ "Warden's Brand": "Piętno Strażnika", [desc]: "Tylko dla Strażników Wyrw. Twoje ciosy trafiają Pustkowców o 10/20% mocniej, a ich ciebie o 5/10% słabiej. [OURS]" });
    const can0 = PERKS.canTake, take0 = PERKS.take;
    const block = (s, id) => (id === "wardens_brand" && !joined(s, "wardens") ? "Only Gate Wardens learn the Brand. Take their oath at Fort Greymoor." : null);
    PERKS.canTake = function (s, id) { return block(s, id) || can0.apply(this, arguments); };
    PERKS.take = function (s, id) { return block(s, id) || take0.apply(this, arguments); };
    words({ "Only Gate Wardens learn the Brand. Take their oath at Fort Greymoor.": "Piętna uczą się tylko Strażnicy Wyrw. Złóż ich przysięgę w Forcie Szara Przystań." });
  }
  function hookHush() {
    if (typeof NCHUSH === "undefined" || NCHUSH._facHooked) return;
    const h0 = NCHUSH.hush; NCHUSH._facHooked = true;
    NCHUSH.hush = function (f, turns) {
      try { if (f && f.s && on(f.s) && typeof TRINKETS !== "undefined" && TRINKETS.wornItems(f.s, f).some((it) => it && typeof D !== "undefined" && it === D.ITEMS.tk_fac_greyring)) return 0; } catch (e) { /* normal */ }
      return h0.apply(this, arguments);
    };
  }
  const RETIRED = ["companions", "thieves", "brotherhood", "college", "cw_imperial", "cw_stormcloak"];
  function retireOld() {
    if (typeof QUESTS === "undefined" || QUESTS._facRetire) return;
    QUESTS._facRetire = true;
    const can0 = QUESTS.canJoin, join0 = QUESTS.join;
    const gone = (s, id) => on(s) && RETIRED.includes(id) && !((s.quests || {})[id]);
    QUESTS.canJoin = function (s, id) { return gone(s, id) ? false : can0.apply(this, arguments); };
    QUESTS.join = function (s, id) { return gone(s, id) ? (lang() === "pl" ? "Ta historia potoczyła się inaczej. Popytaj na miejscu." : "That story went another way. Ask around here.") : join0.apply(this, arguments); };
  }
  /* the Lodge's oils at any alchemy lab: these two ingredients together make the oil instead of a potion */
  const OIL_RECIPES = { nc_oil_silver: ["ing_garlic", "ing_vampire_dust"], nc_oil_ember: ["ing_fire_salts", "ing_troll_fat"], nc_oil_hush: ["ing_void_salts", "ing_nightshade"] };
  function oilFor(S, rowIds) {
    if (!on(S) || typeof G === "undefined") return null;
    const items = [...new Set(rowIds)].map((id) => G.invRow(S, id)).filter(Boolean).map((r) => r.item).sort();
    for (const [oil, ing] of Object.entries(OIL_RECIPES)) if (items.length === 2 && [...ing].sort().every((x, i) => x === items[i]) && typeof D !== "undefined" && D.ITEMS[oil]) return oil;
    return null;
  }
  function hookOils() {
    if (typeof TOWNS === "undefined" || !TOWNS.brew || TOWNS._facOils) return;
    TOWNS._facOils = true;
    const brew0 = TOWNS.brew;
    TOWNS.brew = function (s, rowIds, opt = {}) {
      const oil = oilFor(s, rowIds || []);
      if (!oil || opt.botch) return brew0.apply(this, arguments);
      if (!s.location || !(typeof WORLD !== "undefined" && WORLD.places[s.location] && ["city", "town"].includes(WORLD.places[s.location][2]))) return brew0.apply(this, arguments);
      for (const id of [...new Set(rowIds)]) G.take(s, id);
      const n = 1 + (typeof PFX !== "undefined" && PFX.num(s, "alch") > 0.15 ? 1 : 0);
      G.give(s, oil, n);
      const skills = G.useSkill ? G.useSkill(s, "Alchemy", 18) : [];
      const nm = D.ITEMS[oil].name;
      return { text: lang() === "pl" ? `You brew ${nm}` + ` ×${n}.` : `You brew ${nm} ×${n}.`, skills };
    };
  }

  // ---------------------------------------------------------------- Journal: a factions card (NPCTASKS "info" rows)
  function tasks(S) {
    if (!S || !on(S)) return [];
    const out = [];
    for (const id of IDS) {
      const r = rank(S, id); if (!r) continue;
      const f = F[id], next = LINES[id].find((q) => !done(S, q));
      out.push({ key: "ncfac:" + id, title: L(f.name), giver: L(f.ranks[r - 1]), from: lang() === "pl" ? "Frakcje" : "Factions",
        objective: (lang() === "pl" ? "Ranga " : "Rank ") + r + "/5", text: next ? L(NCSIDE.Q[next] && NCSIDE.Q[next].name) : "", place: f.hall, tab: "misc", info: true });
    }
    return out;
  }
  function install() {
    defineTokens(); addPerk(); hookHush(); retireOld(); hookOils(); hookDungeons();
    if (typeof NPCTASKS !== "undefined") NPCTASKS.register("ncfac", tasks);
    if (typeof IMM !== "undefined" && IMM.tick && !IMM.tick._ncfac) {
      const tick0 = IMM.tick;
      IMM.tick = function (s, ...rest) { const r = tick0.call(this, s, ...rest); try { tick(s); } catch (e) { /* idle */ } return r; };
      IMM.tick._ncfac = true;
    }
    words({ "Factions": "Frakcje" });
    for (const f of Object.values(F)) words({ [f.name.en]: f.name.pl });
  }
  install();
  return { F, IDS, LINES, BOSSES, boss, bossDef, bossFor, quest, line, joined, rank, title, pfx, tick, act, actAtLeast, repOf, lodgeRank, OIL_RECIPES, oilFor, RETIRED, tasks, t, install };
})();
if (typeof module !== "undefined") module.exports = NCFAC;
