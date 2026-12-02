/* trinkets.js: TRINKETS, two trinket slots and build-defining artifact effects. [OURS, new campaign, HIDDEN]
   Remigiusz (survey v2-23/27/57): "Players can wear artifacts as trinkets, 2 slots." Artifacts are unique and players
   build around them. Besides prince artifacts the slots take named-monster trophies, companion keepsakes and faction
   tokens (rank badges with powers).
   Everything here is behind CAMPAIGN2.on(S) (campaign2.js, OFF by default): with it off nobody can wear a trinket, the
   slots don't show, and the Enchanting perk below doesn't exist.

   ---- how content defines a trinket (data only, no code) ----
   TRINKETS.define({
     id: "tk_troll_heart",                 // item id (D.ITEMS key), prefix tk_
     name: "Trophy: Troll Heart (sample)",
     cat: "trophy",                        // "artifact" | "trophy" | "keepsake" | "token"
     desc: "Still warm. Still beating.",   // one plain line for the item card
     value: 400, weight: 0.5,
     owner: "…",                           // optional: the prince / monster / companion / faction it belongs to
     rank: 2,                              // optional, tokens: the faction rank it stands for
     pfx: [[key, value, cond], …],         // always-on effects through PFX (perkfx.js): any PFX key works
                                           //   (out, in, stag, bleed, extra, dodge, block, travel, hide, alch, temper,
                                           //    enctalk, prospect, gemfind, splash, regensp, crit, gold, …), cond = PFX
                                           //    conditions ({ sk, wt, power, tough, hpBelow, foeBelow, el, … })
     on: [                                 // event effects (see EVENTS), all optional
       { ev: "hit", ch: 0.25, if: { power: 1 }, do: { dmgPct: 0.3 }, say: "the heart roars" },
     ],
   });
   do: dmg (flat to the foe) · dmgPct (of what the move just dealt) · heal (flat) · healPct (of max health) · mp · sp ·
       ap (extra AP this turn, turn event only, max 1) · stagger (the foe falters: its planned blow is spoiled) ·
       bleed (per turn for 3 turns) · guard (0..0.5 extra guard until your next turn)
   if: the same conditions PFX.ok knows, plus { act: /regex on the move id/, school: "Destruction", kind: "heal" }
   Every number is scaled by Trinket Lore (Enchanting perk, +20/40%).

   EVENTS fired by the fight (tbfight.js): turn (your turn starts) · intent (a round starts, foes have planned) · hit
   (your move took health off the foe) · cast (you cast a spell) · kill (your move beat the foe) · block (you raised
   your guard) · heal (your move healed you) · area (your move also hit other foes in a group fight).
   Outside fights effects come through PFX keys: travel, alch/temper/ench (crafting), enctalk/bribe (talking your way
   through), prospect/gemfind/gyield (gathering). */
const TRINKETS = (() => {
  const SLOTS = ["trinket", "trinket2"];
  const CATS = { artifact: "Artifact", trophy: "Trophy", keepsake: "Keepsake", token: "Faction token" };
  const EVENTS = ["turn", "intent", "hit", "cast", "kill", "block", "heal", "area"];
  const DEFS = {};
  const isOn = (s) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(s);
  /* plain words go through the dictionary (I18N.tr); lines with {values} through the templates (I18N.t) */
  const T = (t, v) => (typeof I18N === "undefined" ? String(t).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m))
    : !v && I18N.tr && I18N.lang && I18N.lang() === "pl" ? I18N.tr(t) : I18N.t ? I18N.t(t, v) : t);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function define(d) {
    if (!d || !d.id) return null;
    const it = { name: d.name, slot: "trinket", cat: CATS[d.cat] ? d.cat : "trophy", desc: d.desc || "", value: d.value || 100, weight: d.weight ?? 0.5,
      owner: d.owner || null, rank: d.rank || null, tfx: { pfx: d.pfx || [], on: d.on || [] }, unique: true };
    const rar = d.rarity || (d.cat === "keepsake" ? "rare" : null);   // [nc-final] a keepsake is priceless to you even if a trader won't pay for it
    if (rar) it.rarity = rar;
    DEFS[d.id] = it;
    if (typeof D !== "undefined" && D.ITEMS) D.ITEMS[d.id] = it;
    return it;
  }
  const isTrinket = (it) => !!it && it.slot === "trinket";
  /* worn trinket items (an enchanted trinket "ench|tk_…|…" keeps its tfx through the spread in enchanting.js make) */
  function wornItems(s, f) {
    if (!s || !isOn(s)) return [];
    let eq = null;
    try { eq = f && f.eq ? f.eq : G.equipment(s); } catch (e) { return []; }
    const out = [];
    for (const sl of SLOTS) { const r = eq && eq[sl], it = r && D.ITEMS[r.item]; if (isTrinket(it)) out.push(it); }
    return out;
  }
  /* [nc-gear] other worn things with trinket-shaped effects (named uniques, set bonuses, masterwork traits: nc_gear.js).
     A source is fn(s, f) -> [{ name, tfx: { pfx, on }, noLore? }]. Only used with the campaign on. */
  const EXTRA = [];
  function addSource(fn) { if (typeof fn === "function" && !EXTRA.includes(fn)) EXTRA.push(fn); }
  function allItems(s, f) {
    const out = wornItems(s, f);
    if (!EXTRA.length || !s || !isOn(s)) return out;
    for (const fn of EXTRA) { try { out.push(...(fn(s, f) || [])); } catch (e) { /* a broken source never breaks a fight */ } }
    return out;
  }
  /* Trinket Lore (Enchanting): +20/40% to every trinket number */
  const lore = (s) => (typeof PERKS !== "undefined" ? 1 + [0, 0.2, 0.4][Math.min(2, PERKS.rank(s, "trinket_lore") || 0)] : 1) * (typeof NCLEGEND !== "undefined" && NCLEGEND.trinketMul ? NCLEGEND.trinketMul(s) : 1);   // [nc-remember] Legendary skills: +10% a tier

  /* the always-on part, read by PFX.each (perkfx.js) like a perk: [[key, value, cond]] */
  function pfx(s, f) {
    if (f && f._tkPfx) return f._tkPfx;
    const k = lore(s), list = [];
    for (const it of allItems(s, f)) { const kk = it.noLore ? 1 : k; for (const [key, v, c] of it.tfx.pfx) list.push([key, typeof v === "number" ? v * kk : v, c || {}]); }
    if (f) f._tkPfx = list;
    return list;
  }

  // ---- events (fights)
  function match(s, f, cond, x) {
    if (!cond) return true;
    const { act, school, kind, ...rest } = cond;
    if (act && !new RegExp(act).test(String(x.a || ""))) return false;
    if (school && x.school !== school) return false;
    if (kind && x.kind !== kind) return false;
    if (typeof PFX !== "undefined" && PFX.ok && Object.keys(rest).length) return PFX.ok(s, rest, f, x);
    return true;
  }
  /* fire an event for the hero of fight f. x: { a (the move), dealt, sess, school, kind }. Returns log text ("" when
     nothing happened). rnd: the fight's dice (Math.random during fights), injectable for tests. */
  function fire(f, ev, x = {}, rnd = Math.random) {
    const s = f && f.s; if (!s || !isOn(s)) return "";
    const items = allItems(s, f); if (!items.length) return "";
    const k0 = lore(s), said = [];
    for (const it of items) for (const e of it.tfx.on) {
      const k = it.noLore ? 1 : k0;
      if (e.ev !== ev || !match(s, f, e.if, x)) continue;
      if (e.ch != null && !(rnd() < Math.min(1, e.ch * k))) continue;
      const bits = apply(f, e.do || {}, k, x);
      if (bits.length) said.push(`${it.name.replace(/\s*\(sample\)$/, "")}: ${e.say ? T(e.say) + ", " : ""}${bits.join(", ")}`);
    }
    return said.length ? " · " + said.join(" · ") : "";
  }
  function apply(f, d, k, x) {
    const s = f.s, bits = [];
    const mh = (() => { try { return G.maxHealth(s); } catch (e) { return 100; } })();
    if (d.dmg || d.dmgPct) {
      const n = Math.round((d.dmg || 0) * k + (d.dmgPct || 0) * k * Math.max(0, x.dealt || 0));
      if (n > 0 && f.ehp > 0) { f.ehp = Math.max(0, f.ehp - n); bits.push(T("{n} more damage", { n })); }
    }
    if (d.heal || d.healPct) {
      const n = Math.round((d.heal || 0) * k + (d.healPct || 0) * k * mh), before = f.hp;
      f.hp = Math.min(mh, f.hp + n); if (f.hp > before) bits.push(T("+{n} health", { n: Math.round(f.hp - before) }));
    }
    if (d.mp) { let m = 100; try { m = G.maxMagicka(s); } catch (e) { /* fine */ } const b = f.mp; f.mp = Math.min(m, (f.mp || 0) + d.mp * k); if (f.mp > b) bits.push(T("+{n} magicka", { n: Math.round(f.mp - b) })); }
    if (d.sp) { let m = 100; try { m = G.maxStamina(s); } catch (e) { /* fine */ } const b = f.sp; f.sp = Math.min(m, (f.sp || 0) + d.sp * k); if (f.sp > b) bits.push(T("+{n} stamina", { n: Math.round(f.sp - b) })); }
    if (d.ap && x.sess && x.sess.myActs != null && !x.sess._tkAp) { x.sess.myActs -= 1; x.sess._tkAp = 1; bits.push(T("+1 AP")); }
    if (d.stagger && f.ehp > 0 && !f.stagger) { f.stagger = true; bits.push(T("the foe falters")); }
    if (d.bleed && f.ehp > 0) { (f.bleed = f.bleed || []).push({ dmg: d.bleed * k, turns: 3 }); bits.push(T("the wound bleeds")); }
    if (d.guard) { f.tbGuard = clamp((f.tbGuard || 0) + d.guard * k, 0, 0.5); bits.push(T("guard up")); }
    return bits;
  }
  /* a fight's turn starts: the AP bonus can come once per turn */
  function turn(sess) { if (!sess || !sess.f) return ""; sess._tkAp = 0; return fire(sess.f, "turn", { sess }); }

  // ---- equipping (G.SLOTS gets "trinket"; two slots, like the two ring fingers)
  function hookEquip() {
    if (typeof G === "undefined" || !G.equip || G._tkHooked) return;
    G._tkHooked = true;
    if (G.SLOTS && !G.SLOTS.includes("trinket")) G.SLOTS.push("trinket");
    const orig = G.equip;
    G.equip = function (s, id, hint) {
      const r = G.invRow(s, id), it = r && D.ITEMS[r.item];
      if (!isTrinket(it)) return orig.apply(this, arguments);
      if (!isOn(s)) return "That can't be equipped.";
      const eq = G.loadout(s).equipment, other = (k) => (k === "trinket" ? "trinket2" : "trinket");
      const at = SLOTS.includes(hint) ? hint : eq.trinket == null ? "trinket" : eq.trinket2 == null ? "trinket2" : "trinket";
      if (eq[other(at)] === id) delete eq[other(at)];   // one trinket can't sit in both slots
      eq[at] = id;
      return `Equipped ${it.name}.`;
    };
  }

  // ---- screens
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /* plain lines for the item card */
  function detailLines(s, row) {
    const it = row && D.ITEMS[row.item]; if (!isTrinket(it)) return [];
    const out = [T("Trinket · {cat}", { cat: T(CATS[it.cat]) })];
    if (it.desc) out.push(T(it.desc));
    for (const line of describe(it)) out.push(line);
    if (!isOn(s)) out.push(T("You can't wear this yet."));
    else out.push(T("You can wear two trinkets at once."));
    return out;
  }
  const PFXWORD = { out: "damage", in: "damage taken", stag: "chance to stagger", bleed: "bleeding", extra: "chance of a second strike", dodge: "chance to dodge",
    block: "more from blocking", travel: "faster travel", hide: "harder to spot", alch: "stronger potions", temper: "better forge improvements", enctalk: "better odds when talking",
    prospect: "more ore from veins", gemfind: "more gems from veins", gyield: "more from gathering", splash: "more to the others an area attack catches", regensp: "faster stamina",
    crit: "critical chance", gold: "more gold found", bribe: "cheaper bribes", ench: "stronger enchantments" };
  const EVWORD = { turn: "when your turn starts", intent: "when a round starts", hit: "when you hit", cast: "when you cast a spell", kill: "when you beat a foe", block: "when you raise your guard", heal: "when you heal", area: "when an area attack lands" };
  function describe(it) {
    const out = [];
    for (const [k, v] of it.tfx.pfx) {
      const w = PFXWORD[k]; if (!w) continue;
      const pct = Math.abs(v) < 1.01 && !["hide", "temper"].includes(k) ? `${v > 0 ? "+" : ""}${Math.round(v * 100)}%` : `${v > 0 ? "+" : ""}${Math.round(v * 10) / 10}`;
      out.push(`${pct} ${T(w)}`);
    }
    for (const e of it.tfx.on) {
      const d = e.do || {}, parts = [];
      if (d.dmg) parts.push(T("{n} more damage", { n: d.dmg })); if (d.dmgPct) parts.push(T("{n}% more damage", { n: Math.round(d.dmgPct * 100) }));
      if (d.heal) parts.push(T("+{n} health", { n: d.heal })); if (d.healPct) parts.push(T("+{n}% health", { n: Math.round(d.healPct * 100) }));
      if (d.mp) parts.push(T("+{n} magicka", { n: d.mp })); if (d.sp) parts.push(T("+{n} stamina", { n: d.sp }));
      if (d.ap) parts.push(T("+1 AP")); if (d.stagger) parts.push(T("the foe falters")); if (d.bleed) parts.push(T("the wound bleeds"));
      if (d.guard) parts.push(T("guard up"));
      if (parts.length) out.push(`${T(EVWORD[e.ev] || e.ev)}${e.ch != null && e.ch < 1 ? ` (${Math.round(e.ch * 100)}%)` : ""}: ${parts.join(", ")}`);
    }
    return out;
  }
  /* other players' cards (ui.js publishCard / Travellers list) */
  function cardBits(s) { if (!isOn(s)) return {}; const n = wornItems(s).map((it) => it.name); return n.length ? { trk: n } : {}; }
  function cardText(c) { return c && Array.isArray(c.trk) && c.trk.length ? ` · ✧ ${c.trk.map(esc).join(", ")}` : ""; }
  /* the equipment screen's trinket row (dollart.js) */
  function dollRow(s, eq, slotBtn) {
    if (!isOn(s)) return "";
    return `<div class="djewel dtrink" aria-label="${esc(T("Trinkets"))}">${SLOTS.map((sl) => slotBtn(s, sl, eq, 40)).join("")}</div>`;
  }

  // ---- placeholder icons per category (hand-drawn in code, to replace: ARTTODO)
  function drawIcon(g, it) {
    const INK = "#2a1d12", st = (w = 1.4) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; };
    const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); st(); g.stroke(); };
    const circ = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); st(); g.stroke(); };
    const cat = it && it.cat;
    /* [artkeep] a painted icon of the same kind from the game (torc, brooch, signet) before the drawn stand-in */
    const pic = typeof ARTFALL !== "undefined" ? ARTFALL.img("icon-trinket-" + (cat || "trophy")) : null;
    if (pic) { g.drawImage(pic, 0, 0, 40, 40); return; }
    if (cat === "artifact") { poly([[20, 5], [31, 16], [26, 34], [14, 34], [9, 16]], "#6a3a8a"); poly([[20, 10], [26, 17], [23, 28], [17, 28], [14, 17]], "#c890f0"); circ(20, 19, 2.6, "#fff4c8"); }
    else if (cat === "keepsake") { g.beginPath(); g.moveTo(14, 6); g.quadraticCurveTo(20, 2, 26, 6); st(1.2); g.stroke(); circ(20, 22, 11, "#d8b060"); circ(20, 22, 6.5, "#f0dca0"); g.beginPath(); g.moveTo(20, 26); g.bezierCurveTo(13, 20, 17, 15, 20, 19); g.bezierCurveTo(23, 15, 27, 20, 20, 26); g.fillStyle = "#b8403a"; g.fill(); }
    else if (cat === "token") { poly([[20, 4], [33, 10], [31, 26], [20, 36], [9, 26], [7, 10]], "#4a5a6a"); poly([[20, 10], [27, 13], [26, 24], [20, 30], [14, 24], [13, 13]], "#c8a046"); circ(20, 19, 3, "#f4e8c0"); }
    else if (typeof P1ART !== "undefined" && P1ART.trophyIcon) { try { P1ART.trophyIcon(g, 40, 40); } catch (e) { /* plain fang */ } }   // [p1art] a fang on a cord
    else { poly([[11, 34], [15, 8], [21, 4], [24, 12], [21, 34]], "#e8dcc0"); g.beginPath(); g.moveTo(16, 16); g.lineTo(21, 15); g.moveTo(15, 23); g.lineTo(21, 22); st(1); g.stroke(); poly([[23, 34], [27, 20], [31, 22], [29, 34]], "#a8986a"); }
  }
  if (typeof ARTTODO !== "undefined") {
    for (const [c, w] of [["artifact", "a demon prince's artifact (gem in a dark setting)"], ["trophy", "a named monster's trophy (fang, horn, claw)"], ["keepsake", "a companion's keepsake (locket, ribbon)"], ["token", "a faction token / rank badge"]])
      ARTTODO.add("icon-trinket-" + c, { size: "128x128", file: `icon-trinket-${c}.webp`, what: `Trinket icon (fallback per category): ${w}. Hand-drawn, transparent.`, where: "trinkets.js drawIcon (new campaign trinket slots)" });
  }

  // ---- the Enchanting perk (only exists with the new campaign on; old ids untouched)
  function addPerk() {
    if (typeof PERKS === "undefined" || typeof PFX === "undefined" || !PERKS.TREES || PERKS.BY_ID.trinket_lore) return;
    if (!(typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on())) return;
    const tree = PERKS.TREES.Enchanting; if (!tree) return;
    const desc = "Every effect of the trinkets you wear is 20/40% stronger: more damage, more healing, better odds. [OURS]";
    tree.push(["trinket_lore", "Trinket Lore", 2, [30, 60], ["enchanter"], desc]);
    PERKS.BY_ID.trinket_lore = { id: "trinket_lore", name: "Trinket Lore", ranks: 2, req: [30, 60], needs: ["enchanter"], desc, skill: "Enchanting" };
    PFX.FX.trinket_lore = [["trinket", [0.2, 0.4], {}]];
  }

  // ---- ~12 sample trinkets (generic placeholders; the real campaign's artifacts come with the design doc)
  const SAMPLES = [
    { id: "tk_s_troll_heart", name: "Trophy: Troll Heart (sample)", cat: "trophy", desc: "Still warm. Still beating.", value: 450,
      pfx: [["regensp", 0.15, {}]], on: [{ ev: "turn", if: { hpBelow: 50 }, do: { healPct: 0.05 }, say: "it beats faster" }] },
    { id: "tk_s_wolf_fang", name: "Trophy: Pack Leader's Fang (sample)", cat: "trophy", desc: "Hunts with you.", value: 300,
      on: [{ ev: "hit", ch: 0.25, do: { bleed: 4 } }] },
    { id: "tk_s_bear_claw", name: "Trophy: Cave Bear Claw (sample)", cat: "trophy", desc: "Heavy blows land heavier.", value: 320,
      on: [{ ev: "hit", if: { power: 1 }, do: { dmgPct: 0.25 }, say: "the claw tears" }] },
    { id: "tk_s_hourglass", name: "Artifact: Sandless Hourglass (sample)", cat: "artifact", desc: "Time stumbles around you.", value: 2400,
      on: [{ ev: "turn", ch: 0.2, do: { ap: 1 }, say: "a moment stands still" }] },
    { id: "tk_s_ember_crown", name: "Artifact: Ember Circlet (sample)", cat: "artifact", desc: "Fire answers fire.", value: 2200,
      pfx: [["out", 0.1, { el: "fire" }]], on: [{ ev: "cast", if: { act: "^(spell|dual):" }, do: { mp: 8 }, say: "embers flow back" }] },
    { id: "tk_s_mirror_eye", name: "Artifact: Mirror Eye (sample)", cat: "artifact", desc: "It sees the blow before it comes.", value: 2600,
      on: [{ ev: "intent", ch: 0.15, do: { stagger: true }, say: "it stares the foe down" }] },
    { id: "tk_s_last_breath", name: "Artifact: Vial of Last Breath (sample)", cat: "artifact", desc: "Every ending feeds you.", value: 2000,
      on: [{ ev: "kill", do: { healPct: 0.15, sp: 20 }, say: "you breathe in" }] },
    { id: "tk_s_iron_ribbon", name: "Keepsake: Iron Ribbon (sample)", cat: "keepsake", desc: "A friend's gift: stand your ground.", value: 150,
      on: [{ ev: "block", do: { guard: 0.1, sp: 10 } }] },
    { id: "tk_s_mothers_locket", name: "Keepsake: Locket (sample)", cat: "keepsake", desc: "A small portrait, a smaller lock of hair.", value: 120,
      on: [{ ev: "heal", do: { heal: 8 }, say: "you think of home" }] },
    { id: "tk_s_storm_sigil", name: "Artifact: Storm Sigil (sample)", cat: "artifact", desc: "When it rains, it pours.", value: 2300,
      pfx: [["splash", 0.25, {}]], on: [{ ev: "area", do: { dmg: 6 }, say: "thunder rolls" }] },
    { id: "tk_s_road_badge", name: "Token: Wayfarers' Badge (sample)", cat: "token", rank: 1, desc: "Doors open, roads shorten.", value: 200,
      pfx: [["travel", 0.06, {}], ["enctalk", 0.08, {}]] },
    { id: "tk_s_guild_seal", name: "Token: Crafters' Seal (sample)", cat: "token", rank: 2, desc: "Proof you learned from the best.", value: 260,
      pfx: [["alch", 0.1, {}], ["temper", 1, {}], ["prospect", 1, {}], ["gyield", 0.25, {}]] },
  ];
  function init() {
    for (const d of SAMPLES) define(d);
    hookEquip();
    addPerk();
    try { if (typeof ENCH !== "undefined" && ENCH.JEWEL_SLOTS && !ENCH.JEWEL_SLOTS.includes("trinket")) ENCH.JEWEL_SLOTS.push("trinket"); } catch (e) { /* enchanting optional */ }
  }
  init();
  return { SLOTS, CATS, EVENTS, DEFS, SAMPLES, define, addSource, allItems, isTrinket, wornItems, pfx, fire, turn, lore, detailLines, describe, cardBits, cardText, dollRow, drawIcon, hookEquip, addPerk };
})();
if (typeof module !== "undefined") module.exports = TRINKETS;
