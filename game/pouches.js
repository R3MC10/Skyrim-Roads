/* pouches.js: belt pouches and bandoliers (the QoL mod). [OURS]
   Remigiusz's mod-style ask "Better map + pouches": more room in your pack without a menu maze.
   - Two kinds you wear: a belt pouch and a bandolier. Carry one and you wear it on its own, nothing to equip: the best
     belt pouch and the best bandolier in your pack both count (two pouches don't stack).
   - Tiers: Leather Belt Pouch +15, Double Belt Pouch +30, Traveller's Belt +50; Hunter's Bandolier +20, Ranger's
     Bandolier +40 carry weight.
   - Buy the plain ones at general stores and smiths; make any of them at a forge from leather and strips (Pouches &
     bandoliers group; the forge uses the materials up). The best two need iron or steel, Ranger's needs Steel Smithing.
   - Your follower wears one too: a pouch or bandolier put in their backpack makes the backpack bigger by its carry
     (followerrand.js bagCap), so the errand to sell your loot takes more.
   - Perk Strapwright (Smithing): what you and your follower wear holds half again as much (perkfx.js key "pouchx").
   engine.js capacity() adds POUCHES.carry(s). Polish: i18n_qolmod.js. */
const POUCHES = (() => {
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang() === "pl"; } catch { return false; } };
  const W = (en, pl) => (PL() ? pl : en);
  // id: [kind, carry, weight, value, name, desc, sold?]
  const LIST = {
    qol_pouch_leather: ["belt", 15, 0.5, 45, "Leather Belt Pouch", true],
    qol_pouch_double: ["belt", 30, 1, 140, "Double Belt Pouch", true],
    qol_pouch_travel: ["belt", 50, 1.5, 380, "Traveller's Belt", false],
    qol_band_hunter: ["band", 20, 1, 95, "Hunter's Bandolier", true],
    qol_band_ranger: ["band", 40, 1.5, 300, "Ranger's Bandolier", false],
  };
  const KIND_EN = { belt: "belt pouch", band: "bandolier" };
  const descOf = (id) => { const [kind, c] = LIST[id]; return `Worn on its own while it's in your pack: +${c} carry weight. Only your best ${KIND_EN[kind]} counts. Put it in your follower's backpack and their backpack holds ${c} more.`; };
  // forge recipes (smithing.js): [materials, perk]
  const RECIPES = {
    qol_pouch_leather: [[["mat_leather", 1], ["mat_strips", 1]], null],
    qol_pouch_double: [[["mat_leather", 2], ["mat_strips", 2]], null],
    qol_pouch_travel: [[["mat_leather", 3], ["mat_strips", 3], ["mat_iron", 1]], null],
    qol_band_hunter: [[["mat_leather", 2], ["mat_strips", 2]], null],
    qol_band_ranger: [[["mat_leather", 3], ["mat_strips", 2], ["mat_steel", 1]], "steel_smithing"],
  };
  const GROUP = ["pouches", "Pouches & bandoliers"];

  if (typeof D !== "undefined" && D.ITEMS) {
    for (const [id, [, , weight, value, name]] of Object.entries(LIST)) if (!D.ITEMS[id]) D.ITEMS[id] = { name, slot: "misc", weight, value, desc: descOf(id), pouch: true };
    if (D.SHOP_STOCK) for (const shop of ["general", "blacksmith"]) {
      const st = D.SHOP_STOCK[shop]; if (!Array.isArray(st)) continue;
      for (const [id, row] of Object.entries(LIST)) if (row[5] && !st.includes(id)) st.push(id);
    }
  }
  if (typeof SMITH !== "undefined" && SMITH.RECIPES) {
    if (SMITH.GROUPS && !SMITH.GROUPS.some((g) => g[0] === GROUP[0])) SMITH.GROUPS.push(GROUP.slice());
    for (const [id, [mats, perk]] of Object.entries(RECIPES)) if (!SMITH.RECIPES[id]) SMITH.RECIPES[id] = { group: GROUP[0], mats: mats.map((m) => m.slice()), perk };
  }

  const perkMul = (s) => 1 + (s && typeof PFX !== "undefined" ? +PFX.num(s, "pouchx") || 0 : 0);
  /* the best of each kind among rows ({item, qty}) */
  function bestOf(rows) {
    const out = {};
    for (const r of rows || []) {
      const row = r && LIST[r.item]; if (!row || !(r.qty > 0)) continue;
      const [kind, c] = row;
      if (!out[kind] || c > out[kind].carry) out[kind] = { id: r.item, kind, carry: c };
    }
    return out;
  }
  /* what you wear: { belt: {id, carry}, band: {...} } (things you have stolen count too: you wear them all the same) */
  const worn = (s) => bestOf(s && s.inv);
  /* extra carry weight from what you wear (engine.js capacity) */
  function carry(s) {
    const w = worn(s); let n = 0;
    for (const k of Object.keys(w)) n += w[k].carry;
    return Math.round(n * perkMul(s));
  }
  /* a follower's backpack (followerrand.js): the pouch and bandolier inside it are worn by them. s: your save (perk) */
  function bagBonus(bag, s) {
    const w = bestOf(bag); let n = 0;
    for (const k of Object.keys(w)) n += w[k].carry;
    return Math.round(n * perkMul(s));
  }
  const isPouch = (id) => !!LIST[id];
  /* the rows (by id) of the pouch and bandolier being worn out of a list (a follower's backpack keeps them on "all") */
  function wornRows(rows) {
    const best = bestOf(rows), out = new Set();
    for (const k of Object.keys(best)) { const r = (rows || []).find((x) => x && x.item === best[k].id && x.qty > 0); if (r && r.id != null) out.add(r.id); }
    return out;
  }
  /* a short line for the Items footer / item details: what you wear right now */
  function summary(s) {
    const w = worn(s), parts = [];
    for (const k of ["belt", "band"]) if (w[k]) parts.push(itemName(w[k].id));
    if (!parts.length) return W("No pouch or bandolier: general stores and smiths sell them.", "Bez sakiewki i bandoliera: sprzedają je sklepy wielobranżowe i kowale.");
    return W(`Wearing ${parts.join(" + ")}: +${carry(s)} carry weight.`, `Nosisz: ${parts.join(" + ")}. Udźwig +${carry(s)}.`);
  }
  const itemName = (id) => (typeof I18N !== "undefined" && I18N.name ? I18N.name("item", id, D.ITEMS[id].name) : D.ITEMS[id].name);
  /* the item details line ("Worn" or "Spare") */
  function detail(s, id) {
    if (!LIST[id]) return "";
    const w = worn(s)[LIST[id][0]];
    return w && w.id === id ? W(`Worn: +${Math.round(LIST[id][1] * perkMul(s))} carry weight.`, `Noszone: udźwig +${Math.round(LIST[id][1] * perkMul(s))}.`)
      : W("Spare: you already wear a better one of these.", "Zapasowe: nosisz już lepsze.");
  }
  return { LIST, RECIPES, GROUP, worn, carry, bagBonus, isPouch, wornRows, bestOf, summary, detail, descOf };
})();
if (typeof module !== "undefined") module.exports = POUCHES;
