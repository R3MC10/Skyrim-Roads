/* nc_legend.js: the LEGEND TRACK for the NEW CAMPAIGN (CAMPAIGN2.md §12.4, epilogue "A Name Again"). [OURS]
   Hidden: nothing changes unless CAMPAIGN2.on(S).

   After the ending the world forgets your name; every legend level is "the north remembering you again".
   It opens with the epilogue (S.nc2f.epilogue or S.nc2f.legend) or, for players who never finish the story, at
   character level OPEN_LEVEL. From then on every character level you gain is one legend level (levels keep coming
   thanks to Legendary skills, legendary.js). Each legend level offers 3 bonuses (the same 3 on every phone), you pick 1:
   small permanent bonuses that feed the perk-effect sums (perkfx.js) like a perk would.
   Legendary skills (legendary.js) also boost trinkets here: +1 trinket tier per 3 Legendary stars, max +2 (each tier
   +10% to every trinket number; trinkets.js lore()).
   Titles at legend 5 / 10 / 25 / 50. NPC greetings: known(S) → 0..1 (how much of your name the north remembers).
   State: S.nc2.legend = { base: level when it opened, picks: [bonusId per legend level] }.
   API: open(S) · level(S) · pending(S) → legend levels waiting for a pick · offer(S, n) → 3 bonus ids · pick(S, id) ·
   pfx(S) → [[key, value, cond]] · trinketMul(S) · tiers(S) · title(S) · known(S) · journal(S) */
const NCLEGEND = (() => {
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const OPEN_LEVEL = 50;
  /* bonus id → [pfx key, value per pick, label] */
  const BONUS = {
    carry: ["carry", 15, { en: "+15 carry weight", pl: "+15 udźwigu" }],
    gold: ["gold", 0.04, { en: "+4% gold found", pl: "+4% znalezionego złota" }],
    trinket: ["trinket", 0.05, { en: "+5% to trinket effects", pl: "+5% do efektów talizmanów" }],
    allies: ["allies", 0.05, { en: "Your companion and allies fight 5% harder", pl: "Twój towarzysz i sojusznicy walczą o 5% mocniej" }],
    might: ["out", 0.02, { en: "+2% damage", pl: "+2% obrażeń" }],
    price: ["price", 0.02, { en: "Prices 2% better", pl: "Ceny lepsze o 2%" }],
    road: ["travel", 0.02, { en: "Travel 2% faster", pl: "Podróżujesz o 2% szybciej" }],
    ember: ["ember", 0.04, { en: "+4% to your Ember powers", pl: "+4% do mocy Żarzewia" }],
  };
  const IDS = Object.keys(BONUS);
  const TITLES = [[5, { en: "Remembered", pl: "{g:Zapamiętany|Zapamiętana}" }], [10, { en: "Hearth-Named", pl: "{g:Nazwany|Nazwana} przy Ognisku" }], [25, { en: "Song of the North", pl: "Pieśń Północy" }], [50, { en: "Legend of the North", pl: "Legenda Północy" }]];
  const flag = (S, k) => !!(S && S.nc2f && S.nc2f[k]);
  const st = (S) => { S.nc2 = S.nc2 || {}; return S.nc2.legend; };
  function open(S) {
    if (!on(S)) return false;
    if (S.nc2 && S.nc2.legend) return true;
    if (flag(S, "epilogue") || flag(S, "legend") || (S.level || 1) >= OPEN_LEVEL) { st(S); S.nc2.legend = { base: S.level || 1, picks: [] }; return true; }
    return false;
  }
  const level = (S) => (open(S) ? Math.max(0, (S.level || 1) - S.nc2.legend.base) : 0);
  const pending = (S) => Math.max(0, level(S) - ((S.nc2 && S.nc2.legend && S.nc2.legend.picks.length) || 0));
  /* the 3 bonuses offered at legend level n (1-based): a fixed rotation, so every phone and every reload shows the same */
  function offer(S, n) { const out = []; for (let i = 0; out.length < 3; i++) { const id = IDS[(n * 3 + i * 5) % IDS.length]; if (!out.includes(id)) out.push(id); } return out; }
  function pick(S, id) {
    if (!pending(S) || !BONUS[id]) return false;
    const lg = S.nc2.legend, n = lg.picks.length + 1;
    if (!offer(S, n).includes(id)) return false;
    lg.picks.push(id);
    const t = titleEn(S); if (t) { S.titles = S.titles || []; if (!S.titles.includes(t)) S.titles.push(t); }   // [endgame QA] kept in English like every other title (the screen says it in Polish)
    return true;
  }
  /* for perkfx.js each(): the sum of everything picked so far */
  function pfx(S) {
    if (!on(S) || !(S.nc2 && S.nc2.legend)) return [];
    const tot = {};
    for (const id of S.nc2.legend.picks) { const b = BONUS[id]; if (b) tot[b[0]] = (tot[b[0]] || 0) + b[1]; }
    return Object.entries(tot).map(([k, v]) => [k, v, {}]);
  }
  /* Legendary skills: +1 trinket tier per 3 stars, max +2 (each tier +10%) */
  const tiers = (S) => { if (!on(S)) return 0; const n = typeof LEGEND !== "undefined" && LEGEND.total ? LEGEND.total(S) : 0; return Math.min(2, Math.floor(n / 3)); };
  const trinketMul = (S) => 1 + 0.1 * tiers(S);
  function titleEn(S) { const lv = level(S); let t = ""; for (const [n, x] of TITLES) if (lv >= n) t = x.en; return t; }
  try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, Object.fromEntries(TITLES.map(([, x]) => [x.en, x.pl]))); } catch (e) { /* English only */ }
  function title(S) { const lv = level(S); let t = ""; for (const [n, x] of TITLES) if (lv >= n) t = L(x); return t; }
  /* how much of your name the north remembers again after the ending (greetings code reads this) */
  const known = (S) => (flag(S, "ending") ? Math.min(1, level(S) / 20) : 1);
  function journal(S) {
    if (!S || !open(S)) return "";
    const lv = level(S), pend = pending(S), n = S.nc2.legend.picks.length + 1, t = title(S);
    const tot = pfx(S).map(([k, v]) => { const id = IDS.find((i) => BONUS[i][0] === k); return id ? `<span class="chip">${esc(L(BONUS[id][2]).replace(/[0-9.]+/, (m) => String(Math.round((v / BONUS[id][1]) * +m * 100) / 100)))}</span>` : ""; }).join(" ");
    return `<div class="panel ncl-j"><h2>${esc(L({ en: "Legend", pl: "Legenda" }))} ${lv}</h2>${t ? `<p class="sub">${esc(t)}</p>` : ""}
      ${pend ? `<p><b>${esc(L({ en: "Choose a bonus", pl: "Wybierz premię" }))}</b> (${pend})</p><div class="row ncl-pick">${offer(S, n).map((id) => `<button class="btn sm pri" data-ncl="${id}">${esc(L(BONUS[id][2]))}</button>`).join("")}</div>` : ""}
      ${tot ? `<p class="sub">${tot}</p>` : `<p class="sub">${esc(L({ en: "Every level from now on: the north remembers you a little more.", pl: "Z każdym kolejnym poziomem północ pamięta cię trochę lepiej." }))}</p>`}
      ${tiers(S) ? `<p class="sub">${esc(L({ en: `Legendary skills: trinkets +${tiers(S) * 10}%`, pl: `Legendarne umiejętności: talizmany +${tiers(S) * 10}%` }))}</p>` : ""}</div>`;
  }
  return { BONUS, IDS, TITLES, OPEN_LEVEL, on, open, level, pending, offer, pick, pfx, tiers, trinketMul, title, known, journal };
})();
if (typeof module !== "undefined") module.exports = NCLEGEND;
