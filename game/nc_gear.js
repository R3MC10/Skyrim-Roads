/* nc_gear.js: NCGEAR, the new campaign's gear. [OURS, new campaign, HIDDEN behind CAMPAIGN2.on(S)]
   CAMPAIGN2.md §13: "power comes mostly from gear". Data in nc_gear_data.js (NCGEARDATA).

   1) UNIQUES REGISTRY  NCGEAR.REG[id] = { id, story:{en,pl}, src:{k, at, need?, mats?} | { k:"adopted", from }, fx:{p,on}, set? }
      - 36 new standalone uniques, 25 regional set pieces, 18 realm set pieces, + every unique the acts, side quests,
        arcs, contracts and sagas already hand out (adopted: their quest still gives them; the registry adds the effect).
      - Effects work like trinkets (same shape, same fight events): TRINKETS.addSource(NCGEAR.sources) — worn uniques,
        set bonuses and masterwork traits all reach PFX (always-on) and the fight events (hit/turn/kill/...).
      - Where they're found: "dungeon" (first clear of that dungeon), "secret" (arrive at the spot; some need a skill),
        "view" (a viewpoint), "recipe" (a rare page found at the spot, then forged at any forge), realm pieces
        (that Prince's gate heralds drop a missing piece, 35%). S.nc2.gear = { got: {id: t}, rec: [page ids] }.
   2) SETS  regional (5 pieces, bonuses at 2/4/5) and realm (3 pieces, bonuses at 2/3).
   3) SMITHING  new-material recipes (group "ncnew"), MASTERWORK: a 7th improvement step past +6 (Smithing 90, or 80 with
      Masterwork Hands) that needs a masterwork page + one rare material; it can fail (chance by skill/perk; the
      material is lost, the page kept); success adds +2 damage/+4 armour and a minor trait picked by the item's id
      (so it survives trading). Uniques improve with their own material (INGOT_RULES).
   4) ENCHANTING  combine a 2nd effect on worn gear you enchanted (Twin Runes perk at Enchanting 80 + a Greater or
      Hollow soul gem; the 2nd effect at 75%) — item id "ench|base|eff|mag|cap|eff2:mag2"; upgrade an enchantment to
      what you could make now (soul gem + 2 Hollow Ash); re-roll the 2nd effect of a combined piece (1 gate shard, or
      3 Hollow Ash + 150 gold). Trinkets already take one enchantment (trinkets.js). */
const NCGEAR = (() => {
  const DATA = typeof NCGEARDATA !== "undefined" ? NCGEARDATA : null;
  const isOn = (s) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(s);
  const T = (t, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(t, v) : String(t).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const L = (b) => (b && typeof b === "object" ? (PL() && b.pl ? b.pl : b.en) : b || "");
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now());
  const hash = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const baseOf = (id) => (String(id).startsWith("ench|") ? String(id).split("|")[1] : String(id));

  const REG = {}, SETOF = {}, SETS = {};   // SETOF[itemId] = setId; SETS[setId] = { name, b, pieces:[ids], size, realm? }
  const PAGES = {};                         // recipe page id -> { kind: "unique"|"mw", unique?, kinds?, name, at, k }
  let installed = false;

  // ------------------------------------------------------------------ build the registry (data only, safe before install)
  function build() {
    if (!DATA || Object.keys(REG).length) return;
    for (const [id, slot, st, name, story, fx, src] of DATA.UNIQUES) {
      REG[id] = { id, name, story, fx: fx || {}, src, item: { ...st, slot: st.slot || slot } };
      if (src.k === "recipe") PAGES["ncrec_" + id.replace(/^ncu_/, "")] = { kind: "unique", unique: id, name: { en: "Recipe: " + name.en, pl: "Przepis: " + name.pl }, at: src.at, k: "secret" };
    }
    for (const [sid, st] of Object.entries(DATA.SETS)) {
      SETS[sid] = { name: st.name, b: st.b, pieces: st.pieces.map((p) => p[0]), size: st.pieces.length };
      for (const [id, stats, name, src] of st.pieces) { REG[id] = { id, name, story: st.story, fx: {}, src, set: sid, item: stats }; SETOF[id] = sid; }
    }
    for (const [sid, st] of Object.entries(DATA.REALM_SETS)) {
      SETS[sid] = { name: st.name, b: st.b, pieces: st.pieces.map((p) => p[0]), size: st.pieces.length, realm: st.prince };
      for (const [id, stats, name] of st.pieces) { REG[id] = { id, name, story: st.story, fx: {}, src: { k: "realm", prince: st.prince }, set: sid, item: stats }; SETOF[id] = sid; }
    }
    for (const [id, [from, fx]] of Object.entries(DATA.ADOPT)) REG[id] = { id, adopted: true, story: null, fx: fx || {}, src: { k: "adopted", from } };
    for (const [id, p] of Object.entries(DATA.MW_PAGES)) PAGES[id] = { kind: "mw", kinds: p.kinds, name: p.name, at: p.at, k: p.k };
  }

  // ------------------------------------------------------------------ install (items, recipes, perks, hooks) — campaign on only
  function addI18n(en, pl) { if (typeof I18N !== "undefined" && I18N.add && en && pl && en !== pl) I18N.add({ [en]: pl }, { [en]: pl }); }
  /* Polish for this module's own lines (t() templates) */
  const TPL_PL = {
    "You found a rare page: {n}. You learn it at once.": "Znajdujesz rzadką kartę: {n}. Od razu ją przyswajasz.", "You found {n}.": "Znajdujesz: {n}.",
    "Something is hidden here, but you'd need {s} {n} to get at it.": "Coś tu jest ukryte, ale żeby się do tego dostać, potrzebujesz umiejętności {s} na poziomie {n}.",
    "a gate herald of {p}": "herold wyrwy księcia {p}", "forged from a recipe page found at {p}": "wykuwane z karty przepisu znalezionej w: {p}",
    "the end of {p}": "koniec: {p}", "hidden at {p}": "ukryte w: {p}", "the viewpoint at {p}": "punkt widokowy: {p}",
    "It's already a masterwork. Nothing left to give it.": "To już dzieło mistrzowskie. Nie da się mu dać nic więcej.",
    "Masterwork needs Smithing {n}.": "Kunszt mistrzowski wymaga Kowalstwa {n}.",
    "Masterwork needs a masterwork page for {k}. They're hidden in the world.": "Kunszt mistrzowski wymaga mistrzowskiej karty ({k}). Są ukryte w świecie.",
    weapons: "broń", armour: "zbroja",
    "Masterwork needs one rare material: Glowsteel, Rime-Iron, Whalebone, Ash-Glass, Hollowsteel, Valley Oak or Hearthwool.": "Kunszt mistrzowski wymaga jednego rzadkiego materiału: jarzącej stali, szronowego żelaza, fiszbinu, popielnego szkła, stali pustki, dębu z doliny albo ogniskowej wełny.",
    "You need 1 {m}.": "Potrzebujesz: 1 × {m}.",
    "The metal fights you and wins. The {m} is ruined, but you learned something. ({c}% chance next time)": "Metal stawia opór i wygrywa. {m} przepada, ale czegoś się nauczyłeś. (szansa następnym razem: {c}%)",
    "A masterwork. {n} is now Masterwork (+{p}) and {t}.": "Dzieło mistrzowskie. {n} jest teraz mistrzowski (+{p}) i {t}.",
    "You need the recipe page for this. It's hidden somewhere in the world.": "Potrzebujesz do tego karty przepisu. Jest ukryta gdzieś w świecie.",
    and: "i", "Pick a piece you enchanted yourself, with one effect on it.": "Wybierz rzecz, którą sam zakląłeś, z jednym efektem.",
    "Weapons hold one enchantment. Armour, jewellery and trinkets can take a second.": "Broń utrzyma jedno zaklęcie. Zbroja, biżuteria i talizmany przyjmą drugie.",
    "Combining needs Enchanting 80 and the Twin Runes perk.": "Łączenie wymaga Zaklinania 80 i atutu Bliźniacze runy.", "{e} can't go on that.": "{e} nie da się na to nałożyć.",
    "It already has that effect.": "Ma już ten efekt.", "Combining needs a Greater or Hollow soul gem.": "Łączenie wymaga większego klejnotu duszy albo klejnotu pustki.",
    "Two runes settle side by side. You made {n}: {d}": "Dwie runy układają się obok siebie. Powstało: {n}: {d}",
    "Only gear you enchanted yourself can be upgraded.": "Ulepszyć można tylko sprzęt, który sam zakląłeś.", "Upgrading needs 2 Hollow Ash.": "Ulepszenie wymaga 2 popiołów pustki.",
    "Your skill can't make it any stronger yet.": "Twoja umiejętność nie pozwala jeszcze zrobić tego mocniejszym.",
    "The old runes drink the new soul. {n} is stronger.": "Stare runy piją nową duszę. {n} jest silniejszy.",
    "Only a piece with two effects can be re-rolled.": "Przelosować można tylko rzecz z dwoma efektami.",
    "You don't know another effect that fits. Learn more by breaking enchanted gear.": "Nie znasz innego pasującego efektu. Poznaj więcej, rozbijając zaklęty sprzęt.",
    "Re-rolling needs 1 gate shard, or 3 Hollow Ash and 150 gold.": "Przelosowanie wymaga 1 odłamka wyrwy albo 3 popiołów pustki i 150 sztuk złota.",
    "The second rune melts and sets again: {d}": "Druga runa topnieje i zastyga na nowo: {d}",
    "Deeper enchanting": "Głębsze zaklinanie", "Add second effect": "Dodaj drugi efekt", Upgrade: "Ulepsz", "Re-roll second effect": "Przelosuj drugi efekt",
    "Add a second effect to worn gear you enchanted (Enchanting 80 + Twin Runes, a Greater or Hollow soul gem). Upgrade an old enchantment to your skill now (soul gem + 2 Hollow Ash). Re-roll a second effect (1 gate shard, or 3 Hollow Ash + 150 gold).":
      "Dodaj drugi efekt do zaklętego przez siebie sprzętu do noszenia (Zaklinanie 80 + Bliźniacze runy, większy klejnot duszy albo klejnot pustki). Ulepsz stare zaklęcie do obecnej umiejętności (klejnot duszy + 2 popioły pustki). Przelosuj drugi efekt (1 odłamek wyrwy albo 3 popioły pustki + 150 sztuk złota).",
    "Set: {s} ({n}/{m} worn)": "Komplet: {s} ({n}/{m} założone)", "Masterwork: {t}": "Mistrzowski: {t}",
    "Arcane enchanter": "Magiczny zaklinacz",
  };
  function addTpl() { if (typeof I18N !== "undefined" && I18N.add) I18N.add(TPL_PL, null); }
  function install(force) {
    if (installed) return true;
    if (!(force || isOn())) return false;
    build();
    if (typeof D === "undefined" || !D.ITEMS) return false;
    for (const r of Object.values(REG)) {
      if (r.adopted) continue;
      D.ITEMS[r.id] = { ...r.item, name: r.name.en, desc: r.story.en, unique: true, ncu: true, ...(r.set ? { ncset: r.set } : {}) };
      addI18n(r.name.en, r.name.pl); addI18n(r.story.en, r.story.pl);
    }
    for (const [id, p] of Object.entries(PAGES)) {
      const desc = p.kind === "mw" ? { en: "Lets a master smith take gear past +6, to Masterwork.", pl: "Pozwala mistrzowi kowalstwa wynieść sprzęt ponad +6, do poziomu mistrzowskiego." }
        : { en: "A rare forge recipe. Learned as soon as you pick it up.", pl: "Rzadki przepis kowalski. Uczysz się go, gdy tylko go podniesiesz." };
      D.ITEMS[id] = { name: p.name.en, slot: "misc", weight: 0.2, value: 250, desc: desc.en, ncpage: true, noTrade: true };
      addI18n(p.name.en, p.name.pl); addI18n(desc.en, desc.pl);
    }
    for (const [id, [st, name]] of Object.entries(DATA.MAT_ITEMS)) { if (!D.ITEMS[id]) D.ITEMS[id] = { ...st, name: name.en }; addI18n(name.en, name.pl); }
    for (const sid of Object.keys(SETS)) addI18n(SETS[sid].name.en, SETS[sid].name.pl);
    for (const t of DATA.TRAITS) addI18n(t.n.en, t.n.pl);
    addTpl();
    if (typeof SMITH !== "undefined" && SMITH.RECIPES) {
      if (SMITH.GROUPS && !SMITH.GROUPS.some((g) => g[0] === "ncnew")) SMITH.GROUPS.push(["ncnew", "New north"]);
      for (const [id, [, , mats]] of Object.entries(DATA.MAT_ITEMS)) if (!SMITH.RECIPES[id]) SMITH.RECIPES[id] = { group: "ncnew", mats: mats.map((m) => m.slice()), perk: null };
      for (const p of Object.values(PAGES)) if (p.kind === "unique") { const u = REG[p.unique]; SMITH.RECIPES[u.id] = { group: "ncnew", mats: u.src.mats.map((m) => m.slice()), perk: null, ncPage: pageOf(u.id) }; }
      hookSmith();
    }
    if (typeof TOWNS !== "undefined" && TOWNS.QUALITY && TOWNS.QUALITY.length < 8) TOWNS.QUALITY[7] = "Masterwork";
    addI18n("Masterwork", "Mistrzowski"); addI18n("New north", "Nowa północ");
    hookNames(); hookEnchItems(); hookDungeons(); hookLoot(); addPerks();
    if (typeof TRINKETS !== "undefined" && TRINKETS.addSource) TRINKETS.addSource(sources);
    if (typeof ARTTODO !== "undefined") {
      ARTTODO.add("icon-nc-unique", { size: "128x128", file: "icon-nc-unique-<id>.webp", what: "Item icons for the new campaign's 79 named uniques and set pieces (fall back to the slot's drawn icon). Hand-drawn, transparent; see nc_gear_data.js for each story.", where: "nc_gear.js / iconart.js" });
      ARTTODO.add("icon-nc-page", { size: "128x128", file: "icon-nc-page.webp", what: "A rare forge recipe / masterwork page: a smith's sketch on scorched vellum.", where: "nc_gear.js recipe and masterwork pages" });
    }
    installed = true;
    return true;
  }
  const pageOf = (uid) => Object.keys(PAGES).find((k) => PAGES[k].unique === uid);

  // ------------------------------------------------------------------ state
  function st(S) { S.nc2 = S.nc2 || {}; const g = (S.nc2.gear = S.nc2.gear || {}); g.got = g.got || {}; g.rec = g.rec || []; return g; }
  const knowsPage = (S, id) => !!S && st(S).rec.includes(id);

  // ------------------------------------------------------------------ effects (worn uniques, sets, masterwork traits)
  function equipped(s, f) {
    let eq = null;
    try { eq = f && f.eq ? f.eq : G.equipment(s); } catch (e) { return []; }
    const out = [];
    for (const [sl, row] of Object.entries(eq || {})) { if (!row || sl === "trinket" || sl === "trinket2") continue; const r = typeof row === "object" ? row : G.invRow(s, row); if (r) out.push(r); }
    return out;
  }
  const traitFor = (itemId) => (DATA ? DATA.TRAITS[hash(baseOf(itemId)) % DATA.TRAITS.length] : null);
  /* pseudo-items for TRINKETS (always-on pfx + fight events); numbers are not boosted by Trinket Lore (noLore) */
  function sources(s, f) {
    if (!s || !isOn(s) || !install()) return [];
    const out = [], count = {};
    for (const r of equipped(s, f)) {
      const id = baseOf(r.item), u = REG[id];
      if (u && (u.fx.p || u.fx.on)) out.push({ name: (D.ITEMS[id] && D.ITEMS[id].name) || id, tfx: { pfx: u.fx.p || [], on: u.fx.on || [] }, noLore: true });
      if (SETOF[id]) count[SETOF[id]] = (count[SETOF[id]] || 0) + 1;
      if ((r.tq || 0) >= 7) { const t = traitFor(r.item); if (t) out.push({ name: L(t.n), tfx: { pfx: t.p || [], on: [] }, noLore: true }); }
    }
    for (const [sid, n] of Object.entries(count)) for (const [need, b] of Object.entries(SETS[sid].b)) if (n >= +need) out.push({ name: `${L(SETS[sid].name)} (${need})`, tfx: { pfx: b.p || [], on: b.on || [] }, noLore: true });
    return out;
  }
  function setCount(s, sid) { let n = 0; for (const r of equipped(s)) if (SETOF[baseOf(r.item)] === sid) n++; return n; }

  // ------------------------------------------------------------------ finding things
  function give(S, id, how) {
    const g = st(S); if (g.got[id]) return null;
    g.got[id] = now();
    if (PAGES[id]) { if (!g.rec.includes(id)) g.rec.push(id); }
    if (typeof G !== "undefined" && G.give && D.ITEMS[id]) G.give(S, id, 1); else (S.inv = S.inv || []).push({ item: id, qty: 1 });
    const nm = D.ITEMS[id] ? T(D.ITEMS[id].name) : id;
    return how === "page" ? T("You found a rare page: {n}. You learn it at once.", { n: nm }) : T("You found {n}.", { n: nm });
  }
  /* entries that sit at a place for this kind of find */
  function at(place, kinds) {
    const list = [];
    for (const u of Object.values(REG)) if (u.src && kinds.includes(u.src.k === "recipe" ? "secret" : u.src.k) && u.src.at === place) list.push(u.src.k === "recipe" ? { id: pageOf(u.id), need: u.src.need, page: true } : { id: u.id, need: u.src.need });
    for (const [pid, p] of Object.entries(PAGES)) if (p.kind === "mw" && kinds.includes(p.k) && p.at === place) list.push({ id: pid, page: true });
    return list;
  }
  const skillOk = (S, need) => !need || (typeof G !== "undefined" ? G.skill(S, need.skill) : 0) >= need.lvl;
  /* arriving somewhere (ui.js arrival hook): secret spots, recipe pages, viewpoints */
  function arrive(S, place) {
    if (!S || !isOn(S) || !install()) return null;
    const msgs = [], hints = [];
    for (const e of at(place, ["secret", "view"])) {
      if (st(S).got[e.id]) continue;
      if (!skillOk(S, e.need)) { hints.push(T("Something is hidden here, but you'd need {s} {n} to get at it.", { s: T(e.need.skill), n: e.need.lvl })); continue; }
      const m = give(S, e.id, e.page ? "page" : "item"); if (m) msgs.push(m);
    }
    if (!msgs.length && !hints.length) return null;
    return { msg: [...msgs, ...hints].join(" ") };
  }
  /* a dungeon was just cleared */
  function cleared(S, place) {
    if (!S || !isOn(S) || !install()) return "";
    const msgs = [];
    for (const e of at(place, ["dungeon"])) { const m = give(S, e.id, e.page ? "page" : "item"); if (m) msgs.push(m); }
    return msgs.join(" ");
  }
  function hookDungeons() {
    if (typeof DUNGEONS === "undefined" || DUNGEONS.__ncgear || !DUNGEONS.act) return;
    const a0 = DUNGEONS.act;
    DUNGEONS.act = function (s, ...rest) {
      const d0 = s && s.dungeon, was = d0 && s.cleared ? s.cleared[d0.place] : undefined, r = a0.call(this, s, ...rest);
      try { if (d0 && s.cleared && s.cleared[d0.place] != null && s.cleared[d0.place] !== was) { const m = cleared(s, d0.place); if (m && r && typeof r.text === "string") r.text += " " + m; } } catch (e) { /* never break a dungeon */ }
      return r;
    };
    DUNGEONS.__ncgear = true;
  }
  /* a Prince's gate heralds drop a missing piece of that Prince's realm set */
  function realmDrop(S, e, rnd = Math.random) {
    if (!S || !e || !e.boss || !e.nc || !isOn(S)) return null;
    const sid = Object.keys(SETS).find((k) => SETS[k].realm === e.nc); if (!sid) return null;
    const miss = SETS[sid].pieces.filter((id) => !st(S).got[id]); if (!miss.length || rnd() >= 0.35) return null;
    return give(S, miss[Math.floor(rnd() * miss.length)], "item");
  }
  function hookLoot() {
    if (typeof NCHOLLOW === "undefined" || NCHOLLOW.__ncgear || !NCHOLLOW.loot) return;
    const l0 = NCHOLLOW.loot;
    NCHOLLOW.loot = function (s, e, give2, rnd) { const got = l0.apply(this, arguments); try { const m = realmDrop(s, e, rnd || Math.random); if (m) got.push(m.replace(/^You found |\.$/g, "")); } catch (x) { /* fine */ } return got; };
    NCHOLLOW.__ncgear = true;
  }
  /* how to get every registered unique (tests + the register page) */
  function sourceText(id) {
    const u = REG[id]; if (!u) return "";
    const s = u.src;
    if (s.k === "adopted") return T(s.from);
    if (s.k === "realm") return T("a gate herald of {p}", { p: s.prince });
    if (s.k === "recipe") return T("forged from a recipe page found at {p}", { p: T(s.at) });
    return T({ dungeon: "the end of {p}", secret: "hidden at {p}", view: "the viewpoint at {p}" }[s.k] || "{p}", { p: T(s.at) });
  }

  // ------------------------------------------------------------------ smithing: masterwork, special ingots, page-gated recipes
  function ingotFor(id) {
    if (!installed || !DATA) return null;
    const b = baseOf(id);
    for (const [re, mat] of DATA.INGOT_RULES) if (re.test(b) && D.ITEMS[mat]) return mat;
    if (REG[b] && !REG[b].adopted) { const it = D.ITEMS[b]; return it && it.type === "light" ? "mat_leather" : "mat_steel"; }
    return null;
  }
  const kindOf = (it) => (it.slot === "weapon" ? "weapon" : "armour");
  /* chance a masterwork attempt works: 40% at Smithing 90 (+2%/point), +20% with Masterwork Hands, max 90% */
  function mwChance(S) {
    const sk = typeof G !== "undefined" ? G.skill(S, "Smithing") : 0, perk = typeof PERKS !== "undefined" && PERKS.rank(S, "masterwork_hands") ? 0.2 : 0;
    return clamp(0.4 + (sk - 90) * 0.02 + perk, 0.2, 0.9);
  }
  const mwSkill = (S) => (typeof PERKS !== "undefined" && PERKS.rank(S, "masterwork_hands") ? 80 : 90);
  /* towns.js temperInfo asks this first: returns a full info object for the masterwork step (row at +6), else null */
  function temperHook(S, row) {
    if (!S || !isOn(S) || !installed || !row) return null;
    const it = D.ITEMS[row.item];
    if (!it || !(it.slot === "weapon" || (G.ARMOR_SLOTS || []).includes(it.slot)) || it.type === "cloth") return null;
    if ((row.tq || 0) < 6) return null;
    const q = row.tq || 0;
    if (q >= 7) return { q, maxQ: 7, per: 0, ingot: null, have: 0, block: T("It's already a masterwork. Nothing left to give it.") };
    const page = st(S).rec.find((p) => PAGES[p] && PAGES[p].kind === "mw" && PAGES[p].kinds.includes(kindOf(it)));
    const mat = DATA.MW_MATS.find((m) => G.invRow && S.inv.some((r) => r.item === m));
    let block = null;
    if (G.skill(S, "Smithing") < mwSkill(S)) block = T("Masterwork needs Smithing {n}.", { n: mwSkill(S) });
    else if (!page) block = T("Masterwork needs a masterwork page for {k}. They're hidden in the world.", { k: T(kindOf(it) === "weapon" ? "weapons" : "armour") });
    else if (!mat) block = T("Masterwork needs one rare material: Glowsteel, Rime-Iron, Whalebone, Ash-Glass, Hollowsteel, Valley Oak or Hearthwool.");
    else if ((it.enchant || it.aenchant) && !G.P(S, "arcane_blacksmith")) block = "Enchanted gear needs the Arcane Blacksmith perk.";
    return { q, maxQ: 7, per: it.slot === "weapon" ? 2 : 4, ingot: mat || DATA.MW_MATS[0], have: mat ? 1 : 0, block, mw: true, chance: mwChance(S) };
  }
  function masterwork(S, row, info, rnd = Math.random) {
    if (info.block) return info.block;
    const ing = S.inv.find((x) => x.item === info.ingot); if (!ing) return T("You need 1 {m}.", { m: T(D.ITEMS[info.ingot].name) });
    G.take(S, ing.id);
    const sk = G.useSkill(S, "Smithing", 60 + 3 * D.ITEMS[row.item].value ** 0.65);
    if (rnd() >= info.chance) return T("The metal fights you and wins. The {m} is ruined, but you learned something. ({c}% chance next time)", { m: T(D.ITEMS[info.ingot].name), c: Math.round(mwChance(S) * 100) }) + (sk.length ? " " + sk.join(". ") : "");
    row.tq = 7; row.temper = (row.temper || 0) + info.per;
    const t = traitFor(row.item);
    return T("A masterwork. {n} is now Masterwork (+{p}) and {t}.", { n: T(D.ITEMS[row.item].name), p: row.temper, t: L(t.n) }) + (sk.length ? " " + sk.join(". ") : "");
  }
  function hookSmith() {
    if (typeof SMITH === "undefined" || SMITH.__ncgear || !SMITH.info) return;
    const i0 = SMITH.info;
    SMITH.info = function (s, id) {
      const r = i0.apply(this, arguments); const rc = SMITH.RECIPES[id];
      if (r && rc && rc.ncPage && !knowsPage(s, rc.ncPage)) return { ...r, block: T("You need the recipe page for this. It's hidden somewhere in the world.") };
      if (r && rc && rc.group === "ncnew" && !isOn(s)) return { ...r, block: "You can't make that." };
      return r;
    };
    SMITH.__ncgear = true;
  }
  function hookNames() {
    if (typeof NAMES === "undefined" || NAMES.__ncgear || !NAMES.improved) return;
    const i0 = NAMES.improved;
    NAMES.improved = (name, row) => ((+(row && row.tq) || 0) >= 7 ? `${name} ✦ ${T("Masterwork")}` : i0(name, row));
    NAMES.__ncgear = true;
  }

  // ------------------------------------------------------------------ enchanting: combine / upgrade / re-roll
  /* "ench|base|eff|mag|cap|eff2:mag2": the 5-part item (enchanting.js) plus a second worn effect */
  function hookEnchItems() {
    if (typeof D === "undefined" || D.__ncgear2) return;
    const inner = D.ITEMS;
    D.ITEMS = new Proxy(inner, { get(t, k) {
      if (typeof k === "string" && k.startsWith("ench|") && !(k in t)) {
        const parts = k.split("|");
        if (parts.length === 6 && typeof ENCH !== "undefined") {
          const first = t[parts.slice(0, 5).join("|")], [e2, m2] = parts[5].split(":"), A2 = ENCH.ARMOR[e2];
          if (first && A2) {
            const more = { key: A2[1], mag: +m2, name: A2[0], eff: e2 };
            const aen = first.aenchant ? { ...first.aenchant, more: [...(first.aenchant.more || []), more] } : more;
            t[k] = { ...first, name: `${first.name} ${T("and")} ${A2[6]}`, value: Math.round(first.value * 1.6), aenchant: aen, ench2: true };
          }
        }
      }
      return t[k];
    } });
    D.__ncgear2 = true;
  }
  const isCombined = (id) => String(id).startsWith("ench|") && String(id).split("|").length === 6;
  const GEMS2 = ["soulgem_hollow", "soul_gem_greater"];
  function combineCheck(S, rowId, eff2) {
    const r = G.invRow(S, rowId), it = r && D.ITEMS[r.item];
    if (!isOn(S)) return "You can't do that yet.";
    if (!ENCH.atEnchanter(S)) return "You need an arcane enchanter.";
    if (!r || !String(r.item).startsWith("ench|") || isCombined(r.item)) return T("Pick a piece you enchanted yourself, with one effect on it.");
    if (it.slot === "weapon") return T("Weapons hold one enchantment. Armour, jewellery and trinkets can take a second.");
    if (G.skill(S, "Enchanting") < 80 || !(typeof PERKS !== "undefined" && PERKS.rank(S, "twin_runes"))) return T("Combining needs Enchanting 80 and the Twin Runes perk.");
    if (!ENCH.known(S).includes(eff2) || !ENCH.ARMOR[eff2]) return "You don't know that enchantment.";
    if (!ENCH.canTake(it, eff2)) return T("{e} can't go on that.", { e: ENCH.ARMOR[eff2][0] });
    if (ENCH.effectOf(r.item) === eff2) return T("It already has that effect.");
    return null;
  }
  function combine(S, rowId, eff2, gemRowId) {
    const bad = combineCheck(S, rowId, eff2); if (bad) return bad;
    const r = G.invRow(S, rowId), g = G.invRow(S, gemRowId);
    if (!g || !GEMS2.includes(g.item)) return T("Combining needs a Greater or Hollow soul gem.");
    const p = ENCH.preview(S, rowId, eff2, gemRowId); if (!p) return "You can't do that.";
    let mag = Math.max(1, Math.round(p.mag * 0.75)); const gb = D.ITEMS[g.item].magBoost; if (gb > 1) mag = Math.round(mag * gb);
    const id = `${r.item}|${eff2}:${mag}`, keep = { temper: r.temper, tq: r.tq };
    G.take(S, rowId); G.take(S, gemRowId);
    const nid = G.give(S, id, 1), nr = G.invRow(S, nid); if (nr && keep.temper) Object.assign(nr, keep);
    const sk = G.useSkill(S, "Enchanting", 2);
    return T("Two runes settle side by side. You made {n}: {d}", { n: T(D.ITEMS[id].name), d: ENCH.describe(eff2, mag) }) + (sk.length ? " " + sk.join(". ") : "");
  }
  /* raise an enchantment to what you could make now with that gem (both effects; the second at 75%) */
  function upgrade(S, rowId, gemRowId) {
    if (!isOn(S)) return "You can't do that yet.";
    if (!ENCH.atEnchanter(S)) return "You need an arcane enchanter.";
    const r = G.invRow(S, rowId), g = G.invRow(S, gemRowId);
    if (!r || !String(r.item).startsWith("ench|")) return T("Only gear you enchanted yourself can be upgraded.");
    if (!g || D.ITEMS[g.item].slot !== "soulgem") return "You need a filled soul gem.";
    const ash = S.inv.find((x) => x.item === "mat_hollow_ash" && (x.qty || 1) >= 2); if (!ash) return T("Upgrading needs 2 Hollow Ash.");
    const parts = r.item.split("|"), [, base, eff, magS, cap] = parts, isW = !!ENCH.WEAPON[eff];
    const k = ENCH.strength(S, g.item) * (1 + ENCH.perkBoost(S, eff, D.ITEMS[base])) * ((D.ITEMS[g.item].magBoost) || 1);
    const m1 = Math.max(+magS, Math.round((isW ? ENCH.WEAPON[eff][1] : ENCH.ARMOR[eff][2]) * k));
    let tail = "";
    if (parts[5]) { const [e2, m2] = parts[5].split(":"); tail = `|${e2}:${Math.max(+m2, Math.round(ENCH.ARMOR[e2][2] * k * 0.75))}`; }
    const id = `ench|${base}|${eff}|${m1}|${cap}${tail}`;
    if (id === r.item) return T("Your skill can't make it any stronger yet.");
    const keep = { temper: r.temper, tq: r.tq };
    G.take(S, rowId); G.take(S, gemRowId); G.take(S, ash.id, 2);
    const nid = G.give(S, id, 1), nr = G.invRow(S, nid); if (nr && keep.temper) Object.assign(nr, keep);
    const sk = G.useSkill(S, "Enchanting", 1);
    return T("The old runes drink the new soul. {n} is stronger.", { n: T(D.ITEMS[id].name) }) + (sk.length ? " " + sk.join(". ") : "");
  }
  const SHARDS = () => (typeof GATEDATA !== "undefined" && GATEDATA.KINDS ? Object.values(GATEDATA.KINDS).map((k) => k.mat).filter(Boolean) : []);
  /* re-roll the second effect of a combined piece: keep the first, pick another known effect that fits */
  function reroll(S, rowId, rnd = Math.random) {
    if (!isOn(S)) return "You can't do that yet.";
    if (!ENCH.atEnchanter(S)) return "You need an arcane enchanter.";
    const r = G.invRow(S, rowId);
    if (!r || !isCombined(r.item)) return T("Only a piece with two effects can be re-rolled.");
    const parts = r.item.split("|"), base = D.ITEMS[parts[1]], [e2, m2] = parts[5].split(":");
    const pool = ENCH.known(S).filter((e) => ENCH.ARMOR[e] && e !== e2 && e !== parts[2] && ENCH.canTake(base, e));
    if (!pool.length) return T("You don't know another effect that fits. Learn more by breaking enchanted gear.");
    const shard = S.inv.find((x) => SHARDS().includes(x.item)), ash = S.inv.find((x) => x.item === "mat_hollow_ash" && (x.qty || 1) >= 3);
    if (!shard && !(ash && (S.gold || 0) >= 150)) return T("Re-rolling needs 1 gate shard, or 3 Hollow Ash and 150 gold.");
    if (shard) G.take(S, shard.id); else { G.take(S, ash.id, 3); S.gold -= 150; }
    const e3 = pool[Math.floor(rnd() * pool.length)], frac = +m2 / ENCH.ARMOR[e2][2], m3 = Math.max(1, Math.round(ENCH.ARMOR[e3][2] * frac));
    const id = `ench|${parts.slice(1, 5).join("|")}|${e3}:${m3}`, keep = { temper: r.temper, tq: r.tq };
    G.take(S, rowId);
    const nid = G.give(S, id, 1), nr = G.invRow(S, nid); if (nr && keep.temper) Object.assign(nr, keep);
    return T("The second rune melts and sets again: {d}", { d: ENCH.describe(e3, m3) });
  }
  /* the enchanter's extra section (ui.js) */
  function enchanterHTML(S) {
    if (!isOn(S) || !install()) return "";
    const eq = Object.values(G.loadout(S).equipment);
    const single = S.inv.filter((r) => String(r.item).startsWith("ench|") && !isCombined(r.item) && D.ITEMS[r.item] && D.ITEMS[r.item].slot !== "weapon" && !eq.includes(r.id));
    const combined = S.inv.filter((r) => isCombined(r.item) && !eq.includes(r.id));
    const mine = S.inv.filter((r) => String(r.item).startsWith("ench|") && !eq.includes(r.id));
    const gems = S.inv.filter((r) => D.ITEMS[r.item] && D.ITEMS[r.item].slot === "soulgem");
    const effs = ENCH.known(S).filter((e) => ENCH.ARMOR[e]);
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    const row = (r, op, label) => `<div class="item"><div class="t">${esc(T(D.ITEMS[r.item].name))}</div><button class="btn" data-act="ncgear" data-op="${op}" data-id="${r.id}">${esc(T(label))}</button></div>`;
    return `<h3 style="margin-top:10px">${esc(T("Deeper enchanting"))}</h3>
      <p class="sub">${esc(T("Add a second effect to worn gear you enchanted (Enchanting 80 + Twin Runes, a Greater or Hollow soul gem). Upgrade an old enchantment to your skill now (soul gem + 2 Hollow Ash). Re-roll a second effect (1 gate shard, or 3 Hollow Ash + 150 gold)."))}</p>
      <div class="row" style="gap:6px;flex-wrap:wrap"><select id="ncgEff">${effs.map((e) => opt(e, ENCH.ARMOR[e][0])).join("")}</select><select id="ncgGem">${gems.map((g) => opt(g.id, T(D.ITEMS[g.item].name))).join("")}</select></div>
      ${single.map((r) => row(r, "combine", "Add second effect")).join("")}${mine.map((r) => row(r, "upgrade", "Upgrade")).join("")}${combined.map((r) => row(r, "reroll", "Re-roll second effect")).join("")}`;
  }
  function act(S, op, id) {
    const doc = typeof document !== "undefined" ? document : null, val = (q) => (doc && doc.querySelector(q) ? doc.querySelector(q).value : null);
    if (op === "combine") return combine(S, +id, val("#ncgEff"), +val("#ncgGem"));
    if (op === "upgrade") return upgrade(S, +id, +val("#ncgGem"));
    if (op === "reroll") return reroll(S, +id);
    return "";
  }

  // ------------------------------------------------------------------ perks (only with the campaign on; old ids untouched)
  function addPerks() {
    if (typeof PERKS === "undefined" || !PERKS.TREES) return;
    const add = (tree, id, name, req, needs, desc) => {
      if (PERKS.BY_ID[id] || !PERKS.TREES[tree]) return;
      PERKS.TREES[tree].push([id, name, 1, [req], needs, desc]);
      PERKS.BY_ID[id] = { id, name, ranks: 1, req: [req], needs, desc, skill: tree };
    };
    add("Smithing", "masterwork_hands", "Masterwork Hands", 80, ["arcane_blacksmith"], "Masterwork needs Smithing 80 instead of 90, and every attempt is 20% more likely to work. [OURS]");
    add("Enchanting", "twin_runes", "Twin Runes", 80, ["enchanter"], "Put a second enchantment on armour, jewellery or trinkets you enchanted (the second at 75% strength). [OURS]");
    addI18n("Masterwork Hands", "Mistrzowskie dłonie"); addI18n("Twin Runes", "Bliźniacze runy");
    addI18n("Masterwork needs Smithing 80 instead of 90, and every attempt is 20% more likely to work. [OURS]", "Kunszt mistrzowski wymaga Kowalstwa 80 zamiast 90, a każda próba udaje się o 20% częściej. [OURS]");
    addI18n("Put a second enchantment on armour, jewellery or trinkets you enchanted (the second at 75% strength). [OURS]", "Nałóż drugie zaklęcie na zbroję, biżuterię lub błyskotki, które sam zakląłeś (drugie z siłą 75%). [OURS]");
  }

  // ------------------------------------------------------------------ item card lines (ui.js)
  function detailLines(S, row) {
    if (!S || !row || !isOn(S) || !installed) return [];
    const id = baseOf(row.item), u = REG[id], out = [];
    if (u) {
      if (!u.adopted && u.story && !(typeof D !== "undefined" && D.ITEMS[id] && D.ITEMS[id].desc === u.story.en)) out.push(L(u.story));   // [qa_top] not twice: the card prints the item's desc already
      if (typeof TRINKETS !== "undefined" && TRINKETS.describe && (u.fx.p || u.fx.on)) out.push(...TRINKETS.describe({ tfx: { pfx: u.fx.p || [], on: u.fx.on || [] } }));
      if (u.set) { const S2 = SETS[u.set]; out.push(T("Set: {s} ({n}/{m} worn)", { s: L(S2.name), n: setCount(S, u.set), m: S2.size })); for (const [need, b] of Object.entries(S2.b)) out.push(`${need}: ${(typeof TRINKETS !== "undefined" ? TRINKETS.describe({ tfx: { pfx: b.p || [], on: b.on || [] } }) : []).join(", ")}`); }
    }
    if ((row.tq || 0) >= 7) { const t = traitFor(row.item); out.push(T("Masterwork: {t}", { t: L(t.n) })); }
    return out;
  }
  const count = () => { build(); return Object.keys(REG).length; };

  build();
  return { REG, SETS, SETOF, PAGES, install, sources, arrive, cleared, realmDrop, give, st, sourceText, ingotFor, temperHook, masterwork, mwChance, traitFor,
    combine, combineCheck, upgrade, reroll, enchanterHTML, act, detailLines, count, setCount, isCombined, on: isOn, get installed() { return installed; } };
})();
if (typeof module !== "undefined") module.exports = NCGEAR;
try { NCGEAR.install(); } catch (e) { /* the page can still load without it */ }
