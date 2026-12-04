/* gearmod.js: GEARMOD, the gear mod: 24 families of armour and weapons from the north's holds, regions and orders
   (217 pieces), 16 named uniques, set bonuses, forge recipes, shop stock, drops, and 4 Smithing/Enchanting perks. [OURS]
   Data in gearmod_data.js (GEARMOD_DATA), enchantments in gearmod_ench.js (GMENCH), the museum in museum.js.
   - ITEMS: ids mg_<family>_<piece> (head/chest/hands/feet/shield or a weapon kind, so G.wtype reads it) and mgu_<name>.
     Every number comes from the tier tables, so nothing climbs past the game's existing top gear.
   - SHOPS: only tiers 1-2 are sold, and only in the family's home town (shopcap.js: traders sell basic gear). Tier 3+
     comes from foes, bosses, the forge and the orders. SHOPCAP.ok/filter are wrapped so no trader ever lists them.
   - DROPS: engine.js rollLoot asks GEARMOD.loot(s, e): humanoids 3%, elites 8%, bosses 25% for a piece; the family is
     picked by the foe (bandits → Roadreaver, the barrow dead → Barrowborn...), by the hold you're in, and by your
     orders (members find their order's gear 3× more often); the tier follows your level. Uniques: elites/bosses, rare.
   - SETS: 3 pieces of one family (2 with Setwright) give its bonus through TRINKETS.addSource (like nc_gear.js).
   - FORGE: tiers 1-3 can be made (groups north1-3); the forge uses up the materials. Three uniques have recipes.
   - PERKS (old ids untouched): Kin-Forge Lore, Setwright (Smithing); Wayrunes, Runekeeper (Enchanting). */
const GEARMOD = (() => {
  const DATA = typeof GEARMOD_DATA !== "undefined" ? GEARMOD_DATA : null;
  const T = (t, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(t, v) : String(t).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const L = (b) => (b && typeof b === "object" ? (PL() && b.pl ? b.pl : b.en) : b || "");
  const addI18n = (en, pl) => { if (typeof I18N !== "undefined" && I18N.add && en && pl && en !== pl) I18N.add(null, { [en]: pl }); };
  const META = {};        // item id -> { fam, tier, piece }
  const BY_FAM = {};      // family -> [item ids]
  const UNIQ = {};        // unique id -> { src, name, story }
  const ARMOR_PIECES = ["head", "chest", "hands", "feet", "shield"];
  let built = false;

  // ------------------------------------------------------------------ items
  function build() {
    if (built || !DATA || typeof D === "undefined" || !D.ITEMS) return built;
    const pl = {};
    for (const [fam, [en, plg, tier, type, weapons]] of Object.entries(DATA.FAMILIES)) {
      const t = tier - 1, col = (DATA.LOOK[fam] || [])[1];
      BY_FAM[fam] = [];
      for (const slot of ARMOR_PIECES) {
        const id = `mg_${fam}_${slot}`, [nEn, nPl] = DATA.PIECE[slot][type], [arm, wt] = DATA.AR[type][slot];
        D.ITEMS[id] = { name: `${en} ${nEn}`, slot, type, armor: arm[t], weight: wt[t], value: Math.round(DATA.AV[slot][t] * DATA.TYPE_MUL[type]), mg: fam, mgt: tier, icCol: col };
        pl[`${en} ${nEn}`] = `${nPl} ${plg}`; META[id] = { fam, tier, piece: slot }; BY_FAM[fam].push(id);
      }
      for (const k of weapons) {
        const id = `mg_${fam}_${k}`, w = DATA.WK[k];
        D.ITEMS[id] = { name: `${en} ${w[5]}`, slot: "weapon", hands: w[0], skill: w[1], damage: w[2][t], weight: w[3][t], value: w[4][t], mg: fam, mgt: tier, icCol: col, ...(k === "mace" ? { type: "mace" } : {}) };
        pl[`${en} ${w[5]}`] = `${w[6]} ${plg}`; META[id] = { fam, tier, piece: k }; BY_FAM[fam].push(id);
      }
    }
    for (const [id, st, name, story, en, src] of DATA.UNIQUES) {
      const it = { ...st, name: name.en, desc: story.en, unique: true, mgu: true };
      if (st.slot === "weapon" && en && en.eff && typeof ENCH !== "undefined" && ENCH.WEAPON[en.eff]) {
        const W = ENCH.WEAPON[en.eff]; it.enchant = { effect: en.eff, magnitude: en.mag, max_magnitude: W[1], base_cost: W[2], capacity: en.cap };
      } else if (Array.isArray(en) && typeof ENCH !== "undefined") {
        const row = ([e, m]) => ({ key: ENCH.ARMOR[e][1], mag: m, name: ENCH.ARMOR[e][0], eff: e });
        const rows = en.filter(([e]) => ENCH.ARMOR[e]).map(row);
        if (rows.length) it.aenchant = { ...rows[0], more: rows.slice(1) };
      }
      D.ITEMS[id] = it; UNIQ[id] = { src, name, story };
      pl[name.en] = name.pl; pl[story.en] = story.pl;
    }
    if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, pl);
    for (const f of Object.values(DATA.FAMILIES)) addI18n(f[7].en, f[7].pl);
    for (const [, b] of DATA.GROUPS) addI18n(b.en, b.pl);
    built = true;
    return true;
  }

  // ------------------------------------------------------------------ looks: paper doll, icons, ingots
  function hookLooks() {
    if (typeof GEARLOOK !== "undefined" && GEARLOOK.EXPLICIT) {
      for (const [id, m] of Object.entries(META)) { const k = (DATA.LOOK[m.fam] || [])[0]; if (k && GEARLOOK.SETS[k]) GEARLOOK.EXPLICIT[id] = k; }
      const UL = { mgu_harrowsong_sword: "steel", mgu_kettlebreaker_warhammer: "dwarven", mgu_widows_wake_bow: "elven", mgu_tollkeeper_war_axe: "iron", mgu_saltfang_dagger: "stalhrim",
        mgu_emberwife_greatsword: "daedric", mgu_last_word_spear: "steel", mgu_hollowthorn_sword: "ebony", mgu_shepherds_coat: "fur", mgu_kingless_crown: "steelplate",
        mgu_bridgekeeper_shield: "steel", mgu_quietfoot_shoes: "guild", mgu_tinkers_bracers: "leather", mgu_wolfwinter_coif: "fur" };
      for (const [id, k] of Object.entries(UL)) if (GEARLOOK.SETS[k]) GEARLOOK.EXPLICIT[id] = k;
    }
    if (typeof NCGEARDATA !== "undefined" && NCGEARDATA && Array.isArray(NCGEARDATA.INGOT_RULES) && !NCGEARDATA.__gearmod) {
      for (const [fam, f] of Object.entries(DATA.FAMILIES)) { const ing = fam === "vaultglow" ? "mat_dwarven" : DATA.INGOT(f[2], f[3]); NCGEARDATA.INGOT_RULES.push([new RegExp(`^mg_${fam}_`), ing]); }
      NCGEARDATA.INGOT_RULES.push([/^mgu_.*(coat|shoes|bracers|coif)$/, "mat_leather"], [/^mgu_/, "mat_moonstone"]);
      NCGEARDATA.__gearmod = true;
    }
  }

  // ------------------------------------------------------------------ shops: tiers 1-2 in the home town, never tier 3+
  const isMg = (id) => /^mgu?_/.test(String(id).startsWith("ench|") ? String(id).split("|")[1] : String(id));
  const tierOf = (id) => { const b = String(id).startsWith("ench|") ? String(id).split("|")[1] : String(id); return META[b] ? META[b].tier : UNIQ[b] ? 9 : 0; };
  function hookShops() {
    D.TOWN_STOCK = D.TOWN_STOCK || {};
    for (const [fam, f] of Object.entries(DATA.FAMILIES)) {
      const town = f[5].town; if (!town || f[2] > 2) continue;
      let types = []; try { types = G.shopTypes(town) || []; } catch (e) { types = []; }
      const shop = types.includes("blacksmith") ? "blacksmith" : types.includes("general") ? "general" : null; if (!shop) continue;
      const cur = ((D.TOWN_STOCK[town] = D.TOWN_STOCK[town] || {})[shop] = D.TOWN_STOCK[town][shop] || []);
      for (const id of BY_FAM[fam]) if (!cur.includes(id)) cur.push(id);
    }
    if (typeof SHOPCAP !== "undefined" && !SHOPCAP.__gearmod) {
      const ok0 = SHOPCAP.ok, filter0 = SHOPCAP.filter;
      SHOPCAP.ok = (id) => (isMg(id) && tierOf(id) > 2 ? false : ok0(id));
      SHOPCAP.filter = (list) => filter0(list).filter((id) => !(isMg(id) && tierOf(id) > 2));
      SHOPCAP.__gearmod = true;
    }
  }

  // ------------------------------------------------------------------ forge
  function hookForge() {
    if (typeof SMITH === "undefined" || !SMITH.RECIPES) return;
    for (const [g, b] of DATA.GROUPS) if (!SMITH.GROUPS.some((x) => x[0] === g)) SMITH.GROUPS.push([g, b.en]);
    for (const [fam, f] of Object.entries(DATA.FAMILIES)) {
      const tier = f[2], type = f[3], C = DATA.CRAFT[tier]; if (!C) continue;
      const over = DATA.CRAFT_OVER[fam] || {}, main = over.main || C[type], perk = over.perk !== undefined ? over.perk : C.perk;
      for (const id of BY_FAM[fam]) {
        const it = D.ITEMS[id], isW = it.slot === "weapon";
        const n = Math.max(1, Math.min(tier >= 3 ? 6 : 5, Math.round(it.weight / (isW ? 5 : 6)) + (tier >= 2 ? 1 : 0)));
        const strips = isW ? 1 : it.slot === "chest" ? 3 : it.slot === "head" ? 1 : 2;
        const mats = [[main, n], ...(C.extra && C.extra !== main ? [[C.extra, 1]] : []), ["mat_strips", strips]];
        SMITH.RECIPES[id] = { group: C.group, mats, perk, mg: true };
      }
    }
    for (const [id, , , , , src] of DATA.UNIQUES) if (src.craft) SMITH.RECIPES[id] = { group: "north3", mats: src.craft.mats.map((m) => m.slice()), perk: src.craft.perk, mg: true, skill: src.craft.skill };
    if (SMITH.__gearmod) return;
    /* Kin-Forge Lore: one fewer of the main material; recipes with a skill need show it (the forge uses up what's listed) */
    const less = (s, id) => { const rc = SMITH.RECIPES[id]; return !!(rc && rc.mg && s && typeof PERKS !== "undefined" && PERKS.rank(s, "mg_kinforge")); };
    const withMats = (s, id, fn) => {
      const rc = SMITH.RECIPES[id]; if (!less(s, id)) return fn();
      const keep = rc.mats; rc.mats = keep.map(([m, n], i) => [m, i === 0 ? Math.max(1, n - 1) : n]);
      try { return fn(); } finally { rc.mats = keep; }
    };
    const info0 = SMITH.info, make0 = SMITH.make;
    SMITH.info = function (s, id) {
      const r = withMats(s, id, () => info0.apply(this, arguments)), rc = SMITH.RECIPES[id];
      if (r && rc && rc.mg && rc.skill && !r.block && typeof G !== "undefined" && G.skill(s, "Smithing") < rc.skill) return { ...r, block: T("Needs Smithing {n}.", { n: rc.skill }) };
      return r;
    };
    SMITH.make = function (s, id) {
      const rc = SMITH.RECIPES[id];
      if (rc && rc.mg && rc.skill && typeof G !== "undefined" && G.skill(s, "Smithing") < rc.skill) return T("Needs Smithing {n}.", { n: rc.skill });
      return withMats(s, id, () => make0.apply(this, arguments));
    };
    SMITH.__gearmod = true;
  }

  // ------------------------------------------------------------------ drops
  const maxTier = (lvl) => DATA.TIER_LVL.filter((l) => (lvl || 1) >= l).length;
  function whereAmI(s) {
    const out = new Set();
    try {
      const pos = [s.x, s.y];
      if (typeof G !== "undefined" && G.holdAt) { const h = G.holdAt(pos); if (h) out.add(h); }
      if (typeof NCREGIONS !== "undefined" && NCREGIONS) { const z = NCREGIONS.zoneAt && NCREGIONS.zoneAt(pos, s); if (z) out.add(z); if (NCREGIONS.inValley && NCREGIONS.inValley(pos)) out.add("Vaalheim"); }
      if (typeof WORLD !== "undefined" && WORLD.isSol && WORLD.isSol(pos)) out.add("Solstheim");
    } catch (e) { /* the wilds */ }
    return out;
  }
  const member = (s, fac) => { try { return !!fac && typeof NCFAC !== "undefined" && NCFAC.rank(s, fac) > 0; } catch (e) { return false; } };
  /* which family a foe gives at this level: [family, weight][] (exposed for tests) */
  function pool(s, e) {
    const hi = maxTier(s.level), lo = Math.max(1, hi - 2), name = String((e && e.name) || ""), here = whereAmI(s), out = [];
    for (const [fam, f] of Object.entries(DATA.FAMILIES)) {
      const tier = f[2]; if (tier < lo || tier > hi) continue;
      const w0 = f[5], foe = w0.foe && new RegExp(w0.foe, "i").test(name) || (fam === "hollowbound" && !!(e && e.nc));
      const hold = (w0.holds || []).some((h) => here.has(h));
      let w = 1 + (foe ? 6 : 0) + (hold ? 3 : 0);
      if (member(s, w0.fac)) w *= 3;
      out.push([fam, w]);
    }
    return out;
  }
  function pickW(list, rnd) { const tot = list.reduce((a, [, w]) => a + w, 0); let r = rnd() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list.length ? list[list.length - 1][0] : null; }
  function pickGear(s, e, rnd = Math.random) {
    const fam = pickW(pool(s, e), rnd); if (!fam) return null;
    const ids = BY_FAM[fam]; return ids[Math.floor(rnd() * ids.length)];
  }
  function pickUnique(s, e, rnd = Math.random) {
    const name = String((e && e.name) || ""), boss = !!(e && (e.boss || (e.tags || []).includes("boss")));
    const list = DATA.UNIQUES.filter(([id, , , , , src]) => !src.craft && !src.reward && (s.level || 1) >= src.lvl && (src.boss ? boss : !src.foe || new RegExp(src.foe, "i").test(name)));
    const fresh = list.filter(([id]) => !(s.inv || []).some((r) => r.item === id) && !(s.museum && s.museum.d && s.museum.d[id]));
    const pick = (fresh.length ? fresh : []); if (!pick.length) return null;
    return pick[Math.floor(rnd() * pick.length)][0];
  }
  function loot(s, e, rnd = Math.random) {
    if (!s || !e || e.fled || e.guard || !built) return [];
    const tags = new Set(e.tags || []), boss = !!(e.boss || tags.has("boss")), elite = tags.has("elite");
    const person = tags.has("humanoid") || tags.has("undead") || tags.has("dwemer") || !!e.nc;
    const got = [];
    if ((person || boss) && rnd() < (boss ? 0.25 : elite ? 0.08 : 0.03)) {
      const id = pickGear(s, e, rnd); if (id) { G.give(s, id, 1); got.push(D.ITEMS[id].name); }
    }
    if ((boss || elite) && (s.level || 1) >= 16 && rnd() < (boss ? 0.06 : 0.012)) {
      const id = pickUnique(s, e, rnd); if (id) { G.give(s, id, 1); got.push(D.ITEMS[id].name); }
    }
    return got;
  }

  // ------------------------------------------------------------------ set bonuses (worn: TRINKETS sources, like nc_gear.js)
  const P = (s, id) => (typeof PERKS !== "undefined" && s ? PERKS.rank(s, id) : 0);
  function equippedIds(s, f) {
    let eq = null;
    try { eq = f && f.eq ? f.eq : G.equipment(s); } catch (e) { return []; }
    const out = [];
    for (const [sl, row] of Object.entries(eq || {})) { if (!row || sl === "trinket" || sl === "trinket2") continue; const r = typeof row === "object" ? row : G.invRow(s, row); if (r) out.push(String(r.item).startsWith("ench|") ? String(r.item).split("|")[1] : r.item); }
    return out;
  }
  const need = (s) => (P(s, "mg_setwright") ? 2 : 3);
  function setCounts(s, f) { const c = {}; for (const id of equippedIds(s, f)) if (META[id]) c[META[id].fam] = (c[META[id].fam] || 0) + 1; return c; }
  function sources(s, f) {
    if (!s || !built) return [];
    const out = [], k = P(s, "mg_setwright") ? 1.25 : 1;
    for (const [fam, n] of Object.entries(setCounts(s, f))) {
      if (n < need(s)) continue;
      const F = DATA.FAMILIES[fam];
      out.push({ name: `${F[0]} (${n})`, tfx: { pfx: F[6].map(([key, v, c]) => [key, key === "tbinit" ? v : v * k, c]), on: [] }, noLore: true });
    }
    return out;
  }
  const mgWorn = (s, f) => equippedIds(s, f).filter((id) => META[id] || UNIQ[id]).length;

  // ------------------------------------------------------------------ perks (old ids untouched; effects through PFX)
  const PERK_ADD = [
    ["Smithing", "mg_kinforge", "Kin-Forge Lore", 1, [30], ["steel_smithing"], "Gear of the North costs one less of its main material at the forge, and with two or more pieces of it on, your armour is 5% stronger. [OURS · gear mod]",
      [["armorpct", 0.05, { fn: (s, f) => mgWorn(s, f) >= 2 }]], "Wiedza Rodowej Kuźni", "Sprzęt Północy kosztuje w kuźni o jeden główny materiał mniej, a gdy nosisz co najmniej dwie jego części, twój pancerz jest o 5% mocniejszy. [OURS · gear mod]"],
    ["Smithing", "mg_setwright", "Setwright", 1, [50], ["mg_kinforge"], "Set bonuses of the North's gear start at 2 pieces instead of 3, and they're 25% stronger. [OURS · gear mod]",
      [], "Mistrz Kompletów", "Premie za komplety sprzętu Północy działają już od 2 części zamiast 3 i są o 25% silniejsze. [OURS · gear mod]"],
    ["Enchanting", "mg_wayrunes", "Wayrunes", 1, [40], ["enchanter"], "The north's runes (Ember Brand, Rime Bite, Momentum, Ironhide, Bulwark, Last Breath and the rest of the 36 new enchantments) are 25% stronger when you make them. [OURS · gear mod]",
      [["ench", 0.25, { el: "mg" }]], "Runy Szlaku", "Runy północy (Żarowe Piętno, Szronowe Ukąszenie, Rozpęd, Żelazna Skóra, Bastion, Ostatni Oddech i reszta z 36 nowych zaklęć) są o 25% silniejsze, gdy je tworzysz. [OURS · gear mod]"],
    ["Enchanting", "mg_runekeeper", "Runekeeper", 1, [70], ["mg_wayrunes"], "Weapons with the north's runes hit 10% harder with their enchantment, and every kill puts 5% back into your enchanted weapon. [OURS · gear mod]",
      [["enchhit", 0.1, { fn: (s, f) => !!(f && f.weapon && f.weapon.enchant && typeof GMENCH !== "undefined" && GMENCH && GMENCH.WEAPON[f.weapon.enchant.effect]) }], ["siphon", 0.05, {}]], "Strażnik Run", "Broń z runami północy bije zaklęciem o 10% mocniej, a każde zabójstwo oddaje 5% ładunku twojej zaklętej broni. [OURS · gear mod]"],
  ];
  function addPerks() {
    if (typeof PERKS === "undefined" || typeof PFX === "undefined" || !PFX.FX) return;
    for (const [sk, id, name, ranks, req, needs, desc, fx, plName, plDesc] of PERK_ADD) {
      addI18n(name, plName); addI18n(desc, plDesc);
      const tree = PERKS.TREES[sk]; if (!tree || PERKS.BY_ID[id] || !needs.every((n) => PERKS.BY_ID[n])) continue;
      tree.push([id, name, ranks, req, needs, desc]); PERKS.BY_ID[id] = { id, name, ranks, req, needs, desc, skill: sk }; PFX.FX[id] = fx;
    }
  }

  // ------------------------------------------------------------------ item card lines (ui.js)
  const TPL_PL = {
    "Gear of the North: {f} (tier {t}).": "Sprzęt Północy: rodzina {f} (poziom {t}).",
    "Set ({n}/{m} worn): {b}": "Komplet ({n}/{m} założone): {b}",
    "Where: {w}.": "Gdzie: {w}.",
    "Needs Smithing {n}.": "Wymaga Kowalstwa {n}.",
    "Sold in {t}.": "Sprzedawane w: {t}.",
    "on outlaws and foes like them": "u banitów i im podobnych", "in its hold": "w swojej twierdzy", "with the order's members": "u członków zakonu",
    "on tough foes and bosses": "u twardych wrogów i bossów", "forged at a forge": "wykuwane w kuźni", "a reward from the Hall of Finds": "nagroda z Sali Znalezisk",
    "One of a kind. ": "Jedyny w swoim rodzaju. ",
  };
  function detailLines(S, row) {
    if (!row || !built) return [];
    const id = String(row.item).startsWith("ench|") ? String(row.item).split("|")[1] : row.item, out = [];
    if (META[id]) {
      const m = META[id], F = DATA.FAMILIES[m.fam], n = S ? (setCounts(S)[m.fam] || 0) : 0;
      out.push(T("Gear of the North: {f} (tier {t}).", { f: PL() ? F[1] : F[0], t: m.tier }));
      out.push(T("Set ({n}/{m} worn): {b}", { n: Math.min(n, S ? need(S) : 3), m: S ? need(S) : 3, b: L(F[7]) }));   // [qa_top] 6 pieces worn read 6/3
      if (F[5].town && F[2] <= 2) out.push(T("Sold in {t}.", { t: T(F[5].town) }));
    }
    if (UNIQ[id]) {
      const u = UNIQ[id];
      if (!(D.ITEMS[id] && D.ITEMS[id].desc === u.story.en)) out.push(L(u.story));   // [qa_top] the card already prints the item's desc (= its story): once is enough
      const src = u.src, where = src.reward ? "a reward from the Hall of Finds" : src.craft ? "forged at a forge" : "on tough foes and bosses";
      out.push(T("Where: {w}.", { w: T(where) }));
    }
    return out;
  }

  function install() {
    if (!build()) return false;
    hookLooks(); hookShops(); hookForge(); addPerks();
    if (typeof TRINKETS !== "undefined" && TRINKETS.addSource) TRINKETS.addSource(sources);
    if (typeof I18N !== "undefined" && I18N.add) I18N.add(TPL_PL, null);
    if (typeof ARTTODO !== "undefined") ARTTODO.add("icon-mg-unique", { size: "128x128", file: "icon-mgu-<id>.webp", what: "Painted icons for the gear mod's 16 named uniques (Harrowsong, Kettlebreaker, Emberwife, the Kingless Crown...). Until then the game's own drawn weapon/armour icon in the family colours shows. Stories in gearmod_data.js.", where: "gearmod.js / iconart.js" });
    return true;
  }
  const count = () => Object.keys(META).length + Object.keys(UNIQ).length;
  const api = { META, BY_FAM, UNIQ, DATA, PERK_ADD, build, install, loot, pool, pickGear, pickUnique, sources, setCounts, detailLines, maxTier, isMg, tierOf, count, whereAmI };
  return api;
})();
if (typeof module !== "undefined") module.exports = GEARMOD;
try { GEARMOD.install(); } catch (e) { /* the page can still load without it */ }
