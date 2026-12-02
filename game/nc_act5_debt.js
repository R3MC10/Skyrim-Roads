/* nc_act5_debt.js: the DEBT HUNT of Act V (CAMPAIGN2.md §6.4 Act V.1). [OURS] Hidden behind CAMPAIGN2.
   While Morrowane's account in your name is open (Act V from stage 2 until the debt is broken: nc5_debt_void):
     - Tallymen ambush you on the road: engine.js rollEncounter asks NCDEBT.roadFoe(s, e, t) and fights what it returns
       (at most one ambush per in-game half day, about one road fight in five);
     - the Journal shows the DEBT CLOCK (Active tab, trackable like any task): days on the account, the names that have
       started to forget you (one a day, Delphine first), and the ambushes you've survived.
   When the debt breaks the clock stops, and the names come back (the Journal says so once, under Completed).
   State: S.nc2.debt = { last, ambush }. Deterministic list of names (the same on every phone). */
const NCDEBT = (() => {
  const DAY = 86400, GAP = DAY / 2, CHANCE = 0.2;
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const L = (x) => (x && typeof x === "object" ? (pl() ? x.pl : x.en) : x);
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const flag = (S, f) => !!(S && S.nc2f && S.nc2f[f]);
  const st = (S) => { S.nc2 = S.nc2 || {}; return (S.nc2.debt = S.nc2.debt || { last: 0, ambush: 0 }); };
  // the people who forget you first (one a day): people the story already made you know
  const NAMES = [
    { en: "Delphine, the Sleeping Giant", pl: "Delphine, Śpiący Olbrzym" },
    { en: "Hilde of Riverwood", pl: "Hilde z Rzecznej Puszczy" },
    { en: "the guard at Whiterun's gate", pl: "strażnik przy bramie Białej Grani" },
    { en: "Brenna's quartermaster at Fort Greymoor", pl: "kwatermistrz Brenny w Forcie Szarowrzos" },
    { en: "the blacksmith of Falkreath", pl: "kowal z Falkrethu" },
    { en: "the miners of Markarth", pl: "górnicy z Markartu" },
    { en: "the ferryman at Morthal", pl: "przewoźnik z Morthal" },
    { en: "the trolls' jar-keeper", pl: "strażnik słojów u trolli" },
    { en: "the bard at the Bee and Barb", pl: "bard w Pszczole i Kolcu" },
    { en: "Sigrún's grandchildren in Vaalheim", pl: "wnuki Sigrún w Vaalheimie" },
    { en: "the Falmer Who Remember", pl: "Falmerowie, Którzy Pamiętają" },
    { en: "the innkeeper at Dawnstar", pl: "karczmarz z Gwiazdy Zarannej" },
  ];
  /* is the account open? (Act V running, the first collectors already met, the debt not broken yet) */
  function active(S) {
    if (!S || !on(S) || flag(S, "nc5_debt_void")) return false;
    const q = S.quests && S.quests.nc_act5;
    return !!(q && !q.done && (q.stage >= 2 || flag(S, "nc5_hounds")));
  }
  function days(S, t = nowS()) {
    const q = S.quests && S.quests.nc_act5; if (!q) return 0;
    return Math.max(0, Math.floor((t - (q.t || t)) / DAY));
  }
  const forgotten = (S, t = nowS()) => NAMES.slice(0, Math.min(NAMES.length, 1 + days(S, t)));

  /* engine.js rollEncounter: a Tallyman ambush instead of the road foe, now and then */
  function roadFoe(s, e, t = nowS()) {
    if (!e || !active(s) || e.player || e.bountyHold || e.gateMat || s.dungeon) return null;
    const d = st(s);
    if (d.last && t - d.last < GAP) return null;
    if (Math.random() >= CHANCE) return null;
    const lvl = Math.max(e.level || 1, (s.level || 1) - 2);
    let f = null;
    try { if (typeof NCHOLLOW !== "undefined" && NCHOLLOW.make) f = NCHOLLOW.make("tallyman", lvl); } catch (err) { f = null; }
    if (!f) f = { name: "Tallyman", danger: "high", level: lvl, tags: ["demon", "humanoid"], health: 90 + lvl * 6, damage: 10 + lvl * 0.6, gold: [10, 40] };
    f = { ...f, name: "Morrowane's Tallymen", tags: [...new Set([...(f.tags || []), "demon", "humanoid"])], hold: e.hold, ncDebt: true,
      health: Math.round((f.health || 100) * 1.25), damage: Math.round((f.damage || 12) * 1.05 * 10) / 10, gold: [20, 60],
      text: "Two clerks without eyes step out of the snow with a little folding table between them. They set it down in the road, open a ledger and look at you. \"Your account is overdue.\"" };
    f.hp = f.health;
    d.last = t; d.ambush = (d.ambush || 0) + 1;
    return f;
  }

  /* the debt clock in the Journal */
  function entries(S) {
    if (!active(S)) return [];
    const n = days(S), names = forgotten(S), d = st(S);
    const who = names.map(L).join(", ");
    return [{
      key: "ncdebt", title: L({ en: "Morrowane's Account", pl: "Rachunek Morrowane" }), giver: L({ en: "the Tallymen", pl: "Rachmistrze" }),
      objective: L({ en: "Break the debt: find proof it was signed under a lie.", pl: "Zerwij dług: znajdź dowód, że podpisano go pod fałszem." }),
      text: (pl()
        ? `Dni na rachunku: ${n}. Zapominają o tobie: ${who}. Zasadzki Rachmistrzów, które przetrwałeś: ${d.ambush || 0}.`
        : `Days on the account: ${n}. Forgetting you: ${who}. Tallyman ambushes survived: ${d.ambush || 0}.`),
      prog: { have: names.length, need: NAMES.length }, tab: "active",
    }];
  }
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("ncdebt", entries);
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Morrowane's Tallymen": "Rachmistrze Morrowane",
    "Two clerks without eyes step out of the snow with a little folding table between them. They set it down in the road, open a ledger and look at you. \"Your account is overdue.\"":
      "Dwóch urzędników bez oczu wychodzi ze śniegu z małym składanym stolikiem. Stawiają go na drodze, otwierają księgę i patrzą na ciebie. „Twój rachunek jest zaległy.”",
  });
  return { active, days, forgotten, roadFoe, entries, NAMES, CHANCE, GAP };
})();
if (typeof module !== "undefined") module.exports = NCDEBT;
