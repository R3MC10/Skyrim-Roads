/* survival.js: warmth, food, drink, rest, wet clothes and camping on the road. [OURS, after the Frostfall / iNeed /
   Campfire / Wet and Cold mods for Skyrim]
   Always on (it can't be switched off). Made for a turn-based travel game, so it's gentle:
   - needs only drop while you play (each step counts at most 10 real minutes, so a closed app never starves you),
     slowly in town, faster on the road and in dungeons;
   - nothing here ever hurts your health or kills you: low needs only give small, clear minuses (timed effects in s.fx,
     src "surv", shown as "Hungry", "Thirsty"...), and full ones give a small plus;
   - the cold meter itself still lives in weatherfx.js (WFX.cold); this file feeds it clothing warmth, the regions, wet
     clothes, races, perks, campfires and tents.
   State: s.sv = { food, drink, rest, wet (0..100; 100 = full / soaked), t (last update), rd (last bed seen), tent, meal, seen, fw }.
   Old saves get s.sv on first look (fed, not thirsty, fairly rested, dry). */
const SURV = (() => {
  const nowS = () => Date.now() / 1000;
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const pnum = (s, k) => (typeof PFX !== "undefined" && s ? PFX.num(s, k) : 0);
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const DAY = 2 * 3600;              // one in-game day in real seconds
  const STEP_CAP = 10;               // real minutes one update may count at most
  const NEAR = 12;                   // map pixels: "at the same camp"
  /* [pacing] a new hero starts with warmth and food only; drink, rest and camping open as they go (pacing.js, PACING.md) */
  const on = (s, k) => typeof FEATLOCK === "undefined" || !FEATLOCK.gate || FEATLOCK.gate(s, "surv_" + k);

  // ---------------------------------------------------------------- items: water, travel food, tents
  const ITEMS = {
    water_skin: { name: "Waterskin", slot: "food", value: 4, weight: 1, drink: 45, ready: true, desc: "Fresh water. Drink it when you're thirsty, then fill it again at a river, a lake or in town." },
    water_skin_empty: { name: "Empty Waterskin", slot: "misc", value: 1, weight: 0.5, desc: "Fill it at a river, a lake or in any town." },
    food_bread: { name: "Bread", slot: "food", value: 3, weight: 0.2, ready: true, desc: "Travel food. Fills you up a bit." },
    food_dried_meat: { name: "Dried Meat", slot: "food", value: 4, weight: 0.2, ready: true, desc: "Salted strips of meat that keep for weeks on the road." },
    food_mead: { name: "Honningbrew Mead", slot: "food", value: 8, weight: 0.5, drink: 30, ready: true, warm: 15, desc: "A warming drink. Takes the edge off the cold." },
    sv_bedroll: { name: "Bedroll", slot: "misc", value: 15, weight: 3, desc: "Sleep a little better on the road. Better still next to a fire." },
    sv_tent: { name: "Hide Tent", slot: "misc", value: 55, weight: 7, desc: "Pitch it when you stop on the road: it keeps off the wind, rain and snow, and you sleep properly in it." },
  };
  // how filling food is: [food, drink]; anything else from the larder gets the slot default
  const NUTRI = {
    food_bread: [25, 0], food_dried_meat: [30, -4], food_mead: [6, 30], water_skin: [0, 45],
    food_potato: [8, 0], food_leek: [6, 2], food_cabbage: [8, 3], food_carrot: [6, 2], food_tomato: [6, 4], food_salt: [0, -3],
    food_horker: [14, 0], food_venison: [14, 0],
    fish_salmon: [10, 0], fish_perch: [10, 0], fish_betty: [8, 0], fish_histcarp: [10, 0], fish_spadetail: [10, 0], fish_longfin: [12, 0],
    fish_slaughterfish: [3, 0], fish_mudcrab: [3, 0],
  };
  // cooked dishes: hearty and (soups, stews) wet the throat too
  const DISH = { veg_soup: [40, 25], salmon_steak: [40, 5], horker_stew: [55, 20], venison_stew: [55, 20], fish_stew: [50, 20], fish_soup: [40, 25] };
  function nutrition(id) {
    const it = (typeof D !== "undefined" && D.ITEMS[id]) || {};
    if (it.dish) return DISH[it.dish] || [40, 10];
    if (NUTRI[id]) return NUTRI[id];
    if (it.nutri) return it.nutri;
    if (it.slot === "food") return [10, 0];
    if (it.slot === "ingredient") return [3, 0];
    if (it.slot === "potion") return [0, 6];
    return [0, 0];
  }

  // ---------------------------------------------------------------- clothing warmth (every piece of armour and clothing)
  const WARMRX = /hide|fur|pelt|stalhrim|nordic|ancient_nord|skaal|stormcloak|bear|wolf_armor|forsworn|guard|wool|fox|snow/;
  const HEAVYRX = /iron|steel|dwarven|orcish|ebony|daedric|dragonplate|plate|imperial_heavy|banded|chainmail|ebonsteel|dawnguard_heavy/;
  const PART = { chest: 30, head: 12, hands: 9, feet: 9 };   // the most each slot can give
  const CLOAK = 40;                                             // a fur cloak over everything
  const FULL = 80;                                              // this many points = as warm as you can be
  const baseId = (id) => (String(id || "").startsWith("ench|") ? String(id).split("|")[1] : String(id || ""));
  /* warmth points of one item (0..30): fur and hide are warm, cloth is fair, cold metal plate the least */
  function itemWarmth(id) {
    const b = baseId(id), it = (typeof D !== "undefined" && D.ITEMS[id]) || (typeof D !== "undefined" && D.ITEMS[b]) || null;
    if (b === "fur_cloak") return CLOAK;
    if (!it) return 0;
    if (typeof it.warmth === "number") return it.warmth;
    const top = PART[it.slot]; if (!top) return 0;
    const k = WARMRX.test(b) ? 1 : it.type === "cloth" || /robe|clothes|hood|boots|gloves|shoes|cap|outfit/.test(b) && !HEAVYRX.test(b) ? 0.5
      : it.type === "heavy" || HEAVYRX.test(b) ? 0.4 : 0.6;
    return Math.round(top * k);
  }
  /* your warmth: {pts, of: FULL, frac 0..1, parts: [[slot, item, pts]]} */
  function warmthInfo(s) {
    const parts = [];
    try { const eq = G.equipment(s); for (const sl of Object.keys(PART)) if (eq[sl]) parts.push([sl, eq[sl].item, itemWarmth(eq[sl].item)]); } catch { /* no gear */ }
    if ((s.inv || []).some((r) => r.item === "fur_cloak")) parts.push(["cloak", "fur_cloak", CLOAK]);
    let pts = parts.reduce((a, p) => a + p[2], 0);
    pts *= 1 + Math.min(0.5, pnum(s, "svwarm"));
    return { pts: Math.round(pts), of: FULL, frac: Math.min(1, pts / FULL), parts };
  }
  const warmth = (s) => warmthInfo(s).frac;

  // ---------------------------------------------------------------- races
  /* cold: exposure multiplier; heat: how much heat dries you out; wet: how much wet clothes chill you; food/rest: how fast those drop */
  const RACE = {
    nord: { cold: 0.6, note: "Nords shrug off the cold: it creeps in 40% slower." },
    dunmer: { heat: 0.4, note: "Dark Elves are made for ash and heat: heat makes them only a little thirsty." },
    redguard: { heat: 0.55, rest: 0.9, note: "Redguards handle heat well and tire 10% slower." },
    khajiit: { heat: 0.6, food: 0.9, note: "Khajiit handle heat well and get hungry 10% slower." },
    argonian: { wet: 0.4, drink: 0.85, note: "Argonians don't mind being wet: wet clothes barely chill them, and they get thirsty 15% slower." },
    orc: { cold: 0.85, rest: 0.85, note: "Orcs are hardy: the cold creeps in 15% slower and they tire 15% slower." },
    bosmer: { food: 0.85, note: "Wood Elves live off the land: they get hungry 15% slower." },
    imperial: { food: 0.95, drink: 0.95, note: "Imperials travel light and well: hunger and thirst creep up 5% slower." },
    breton: { rest: 0.9, note: "Bretons keep their wits: they tire 10% slower." },
    altmer: { note: "High Elves have no help here, but no trouble either." },
  };
  const race = (s, k) => { const r = RACE[s && s.race]; return r && typeof r[k] === "number" ? r[k] : 1; };

  // ---------------------------------------------------------------- where you are
  const posOf = (s) => (s && s.x != null ? [s.x, s.y] : null);
  function zone(s) {
    const p = posOf(s); if (!p) return null;
    try { if (typeof NCREGIONS !== "undefined" && NCREGIONS.zoneAt) return NCREGIONS.zoneAt(p, s) || null; } catch { /* fine */ }
    return null;
  }
  const wxId = (s, t) => { try { return typeof WEVENTS !== "undefined" && posOf(s) ? WEVENTS.weather(posOf(s), t).id : "clear"; } catch { return "clear"; } };
  const ground = (s) => { try { return typeof Terrain !== "undefined" && posOf(s) ? Terrain.typeAtPos(posOf(s)) : -1; } catch { return -1; } };
  const TT = () => (typeof Terrain !== "undefined" && Terrain.T) || {};
  const travelling = (s) => !!(s.trip && (s.trip.status === "travel" || s.trip.status === "encounter"));
  const inTown = (s) => !!(s.location && !travelling(s) && (() => { try { return G.shopTypes(s.location).length || (typeof TOWNS !== "undefined" && TOWNS.INNS && TOWNS.INNS[s.location]); } catch { return false; } })());
  const atInn = (s) => !!(s.location && !travelling(s) && typeof TOWNS !== "undefined" && TOWNS.INNS && TOWNS.INNS[s.location]);
  const outdoors = (s) => !s.dungeon && !inTown(s);
  const dist = (a, b) => (typeof G !== "undefined" && G.pxDist ? G.pxDist(a, b) : Math.hypot((a[0] - b[0]) * 1000, (a[1] - b[1]) * 1000));
  const sameLayer = (a, b) => typeof WORLD === "undefined" || !WORLD.same || WORLD.same(a, b);
  const nearPt = (s, p) => !!(p && posOf(s) && sameLayer(posOf(s), p) && dist(posOf(s), p) < NEAR);
  function waterHere(s) {
    if (inTown(s)) return "well";
    try { return typeof COOK !== "undefined" && posOf(s) ? COOK.waterNear(posOf(s)) : null; } catch { return null; }
  }

  // ---------------------------------------------------------------- camps: your fire, your tent, your party's fire
  let ctx = null;   // ui hooks: { S, party, cardOf, toast, persist, render }
  const ownFire = (s, t = nowS()) => !!(s.camp && s.camp.until > t && nearPt(s, s.camp.pos) && !travelling(s));
  const tentHere = (s) => !!(s.sv && s.sv.tent && nearPt(s, s.sv.tent) && !travelling(s) && outdoors(s));
  /* the party mates (cards) camped right here with a fire still burning */
  function mates(s) {
    if (!ctx || !ctx.party || !ctx.cardOf) return [];
    const p = ctx.party(); if (!p || !p.members) return [];
    return p.members.map((m) => (m.id === s.id ? null : ctx.cardOf(m.id))).filter(Boolean);
  }
  function partyFire(s, t = nowS()) {
    if (travelling(s) || s.dungeon || !posOf(s)) return null;
    for (const c of mates(s)) { const f = c.sv && c.sv.fire; if (f && f[2] > t && nearPt(s, [f[0], f[1]])) return c; }
    return null;
  }
  const fireNear = (s, t = nowS()) => ownFire(s, t) || !!partyFire(s, t);
  const campMinutes = (s) => Math.round((typeof COOK !== "undefined" ? COOK.CAMP_MIN : 10) * (1 + Math.min(1, pnum(s, "svfire"))));
  /* bits for the party card: where my fire burns, whether my tent is up, my last shared meal */
  function cardBits(s, t = nowS()) {
    const v = s && s.sv; const out = {};
    if (s && s.camp && s.camp.until > t && s.camp.pos) out.fire = [s.camp.pos[0], s.camp.pos[1], Math.round(s.camp.until)];
    if (v && v.tent && !travelling(s)) out.tent = 1;
    if (v && v.meal && t - v.meal[1] < 600) out.meal = v.meal;
    return { sv: Object.keys(out).length ? out : null };
  }

  // ---------------------------------------------------------------- the state
  function st(s, t = nowS()) {
    if (!s) return { food: 100, drink: 100, rest: 100, wet: 0, t };
    if (!s.sv || typeof s.sv !== "object") s.sv = { food: 80, drink: 80, rest: 85, wet: 0, t, rd: s.rested || 0 };
    const v = s.sv;
    for (const [k, d] of [["food", 80], ["drink", 80], ["rest", 85], ["wet", 0]]) if (typeof v[k] !== "number" || !isFinite(v[k])) v[k] = d;
    if (typeof v.t !== "number" || !isFinite(v.t) || v.t > t + 60) v.t = t;
    if (typeof v.rd !== "number") v.rd = s.rested || 0;
    return v;
  }
  /* heat 0..1.5: the Ashfold, ash storms, volcanic ground */
  function heat(s, t = nowS()) {
    if (!s || s.dungeon) return 0;
    let h = 0;
    if (zone(s) === "Ashfold") h += 1;
    const w = wxId(s, t); if (w === "ashstorm") h += 0.5;
    const g = ground(s), T = TT(); if (g === T.VOLCANIC || g === T.ASH) h += 0.5;
    if (inTown(s)) h *= 0.5;
    return Math.min(1.5, h);
  }
  /* rates per real minute right now (how fast each need drops; wet: how fast you get wet (+) or dry (-)) */
  function rates(s, t = nowS()) {
    const v = st(s, t), town = inTown(s), act = town ? 0.35 : s.dungeon ? 1.1 : travelling(s) ? 1 : 0.6;
    const keep = 1 - Math.min(0.6, pnum(s, "svneeds"));
    const hot = heat(s, t) * race(s, "heat");
    const cold = (s.coldV || 0) >= 40 ? 1.3 : 1;
    let food = 0.28 * act * keep * cold * race(s, "food");
    let drink = !on(s, "drink") ? 0 : 0.4 * act * keep * race(s, "drink") * (1 + 1.5 * hot + 0.5 * hot * warmth(s));
    let rest = !on(s, "rest") ? 0 : 0.2 * (town ? 0.5 : act) * keep * race(s, "rest") * (travelling(s) && typeof G !== "undefined" && G.isNight(t) ? 1.2 : 1);
    try { if (G.overweight && G.overweight(s)) rest *= 1.3; } catch { /* fine */ }
    // wet: rain and snow soak you outdoors; fires, towns and the sun dry you
    let wet = 0;
    const w = wxId(s, t), sheltered = town || !!s.dungeon || tentHere(s);
    if (!sheltered) wet += ({ rain: 3, storm: 5, snow: 0.8, blizzard: 1.5 })[w] || 0;
    if (s.trip && s.trip.boat) wet += 1.5;
    const dryK = 1 + Math.min(1, pnum(s, "svdry"));
    if (fireNear(s, t)) wet -= 12 * dryK; else if (town) wet -= 8 * dryK; else if (s.dungeon) wet -= 1 * dryK; else if (wet <= 0) wet -= (1.5 + 6 * Math.min(1, heat(s, t))) * dryK;
    return { food, drink, rest, wet, hot, act };
  }
  /* bring everything up to time t (call often; cheap) */
  function update(s, t = nowS()) {
    if (!s || s.x == null) return null;
    const v = st(s, t);
    // a bed anywhere (inn, house, hall, homestead...) sets s.rested: a full night's sleep and dry clothes
    if ((s.rested || 0) > (v.rd || 0) + 1) { v.rd = s.rested; v.rest = 100; v.wet = 0; }
    const mins = Math.max(0, Math.min(STEP_CAP, (t - v.t) / 60));
    v.t = t;
    if (mins > 0) {
      const r = rates(s, t);
      v.food = clamp(v.food - r.food * mins); v.drink = clamp(v.drink - r.drink * mins); v.rest = clamp(v.rest - r.rest * mins);
      v.wet = clamp(v.wet + r.wet * mins);
      // wading a river or lake on the road soaks you (on horseback less)
      const g = ground(s), T = TT();
      if (travelling(s) && !(s.trip && s.trip.boat) && (g === T.RIVER || g === T.LAKE || g === T.SEA)) {
        let riding = false; try { riding = typeof HORSES !== "undefined" && HORSES.riding(s); } catch { /* fine */ }
        v.wet = clamp(v.wet + (riding ? 15 : 40));
      }
    }
    for (const k of ["food", "drink", "rest", "wet"]) v[k] = Math.round(v[k] * 10) / 10;
    apply(s, t);
    return v;
  }

  // ---------------------------------------------------------------- what your state does (small, clear, never deadly)
  const TIER = {
    food: [[75, "Well fed", [["max:stamina", 10]]], [40, "", []], [15, "Hungry", [["max:stamina", -10]]], [-1, "Starving", [["max:stamina", -25], ["max:health", -10]]]],
    drink: [[75, "Refreshed", [["max:magicka", 10]]], [40, "", []], [15, "Thirsty", [["max:magicka", -10]]], [-1, "Parched", [["max:magicka", -25], ["max:stamina", -10]]]],
    rest: [[75, "", []], [40, "", []], [15, "Tired", [["max:health", -10]]], [-1, "Exhausted", [["max:health", -20], ["max:magicka", -10]]]],
  };
  const tierOf = (k, val) => { const L = TIER[k]; for (let i = 0; i < L.length; i++) if (val >= L[i][0]) return i; return L.length - 1; };
  const WORD = {
    food: ["Well fed", "Fed", "Hungry", "Starving"], drink: ["Refreshed", "Fine", "Thirsty", "Parched"],
    rest: ["Rested", "Awake", "Tired", "Exhausted"], wet: ["Dry", "Damp", "Wet", "Soaked"], cold: ["Warm", "Chilly", "Freezing", "Numb"],
  };
  const wetTier = (w) => (w >= 70 ? 3 : w >= 35 ? 2 : w >= 10 ? 1 : 0);
  const coldTier = (c) => (c >= 90 ? 3 : c >= 70 ? 2 : c >= 40 ? 1 : 0);
  function effects(s, t = nowS()) {
    const v = st(s, t), out = [];
    for (const k of ["food", "drink", "rest"]) { if (k !== "food" && !on(s, k)) continue; const [, name, fx] = TIER[k][tierOf(k, v[k])]; if (name && fx.length) out.push({ name, fx }); }
    if ((s.coldV || 0) >= 90) out.push({ name: "Numb with cold", fx: [["max:health", -10]] });
    return out;
  }
  function apply(s, t = nowS()) {
    const fx = (s.fx || []).filter((f) => f.src !== "surv");
    for (const e of effects(s, t)) for (const [key, mag] of e.fx) fx.push({ key, mag, until: t + 600, name: e.name, src: "surv" });
    s.fx = fx;
  }
  /* plain lines for the fight note and the details sheet */
  function effectLines(s, t = nowS()) {
    const L = { "max:stamina": "stamina", "max:magicka": "magicka", "max:health": "health" };
    return effects(s, t).map((e) => `${e.name}: ${e.fx.map(([k, m]) => `${m > 0 ? "+" : ""}${m} ${L[k]}`).join(", ")}.`);
  }

  // ---------------------------------------------------------------- exposure (called by WFX.exposure with its weather/terrain score)
  /* base: WFX's raw cold score (cold holds, night up north, snow, blizzard, mountains). Returns points per real minute. */
  function exposure(s, t, base) {
    if (!s || s.dungeon) return 0;                         // indoors
    const z = zone(s);
    if (z === "Deepvault" || z === "Ashfold") return 0;  // deep underground it's still and mild; the ash is hot
    let r = base || 0;
    if (z === "Far-North") { r += 1.2; if (typeof G !== "undefined" && G.isNight(t)) r += 0.5; }   // the bitter far north
    const g = ground(s), T = TT(); if (g === T.PEAK) r += 0.4;                                     // high up the wind bites more
    if (!r) return 0;
    const v = st(s, t);
    r *= 1 + 0.8 * (v.wet / 100) * race(s, "wet");                                                 // wet clothes chill you
    if (tentHere(s)) r *= 0.4;                                                                     // out of the wind
    r *= 1 - 0.8 * warmth(s);
    r *= race(s, "cold");
    r *= 1 - Math.min(0.75, pnum(s, "coldslow"));
    return Math.max(0, r);
  }
  /* how fast a fire next to you warms you (points per real minute) */
  const fireWarm = (s, t = nowS()) => (fireNear(s, t) ? 12 * (1 + Math.min(1, pnum(s, "svfire"))) : 0);

  // ---------------------------------------------------------------- eating and drinking
  function feed(s, id, opts = {}) {
    const v = st(s), [f, d] = nutrition(id), it = (typeof D !== "undefined" && D.ITEMS[id]) || {};
    const mult = it.dish ? 1 + Math.min(1, pnum(s, "svmeal")) : 1;
    v.food = clamp(v.food + f * mult); v.drink = clamp(v.drink + d);
    if (it.warm && typeof WFX !== "undefined") WFX.warmUp(s, it.warm);
    if (it.dish && /soup|stew/.test(it.dish) && typeof WFX !== "undefined") WFX.warmUp(s, 20);
    if (!opts.silent) apply(s, nowS());
    return [f * mult, d];
  }
  /* after eating a dish at a camp, the party mates at the same fire get a share (shared camp food) */
  function shareMeal(s, id, t = nowS()) {
    const it = D.ITEMS[id]; if (!it || !it.dish || !fireNear(s, t) || !mates(s).length) return "";
    st(s).meal = [`${s.id || "me"}:${Math.round(t)}`, Math.round(t), it.dish];
    return " You share it around the fire with your party.";
  }
  /* mates' shared meals reach you when you sit at the same camp */
  function takeShares(s, t = nowS()) {
    const v = st(s, t); v.seen = v.seen || {};
    let got = "";
    for (const c of mates(s)) {
      const m = c.sv && c.sv.meal; if (!m || v.seen[c.id] === m[0] || t - m[1] > 600) continue;
      const atSame = c.sv.fire ? nearPt(s, [c.sv.fire[0], c.sv.fire[1]]) : nearPt(s, [c.x, c.y]);
      if (!atSame || travelling(s)) continue;
      v.seen[c.id] = m[0];
      const share = Math.round(25 * (1 + Math.min(1, pnum(s, "svmeal"))));
      v.food = clamp(v.food + share); v.drink = clamp(v.drink + 10);
      if (typeof WFX !== "undefined") WFX.warmUp(s, 15, t);
      got = `${c.name || "A party mate"} shares a hot meal with you at the fire.`;
    }
    return got;
  }
  const isDrink = (id) => !!((typeof D !== "undefined" && D.ITEMS[id]) || {}).drink;
  /* drink a waterskin / mead (the pack's Drink button goes through COOK.eatFood) */
  function drinkRow(s, rowId) {
    const r = G.invRow(s, rowId), it = r && D.ITEMS[r.item];
    if (!it || !it.drink) return null;
    G.take(s, rowId, 1);
    feed(s, r.item);
    if (r.item === "water_skin") G.give(s, "water_skin_empty");
    return r.item === "water_skin" ? "You drink deep from your waterskin. Fill it again at a river, a lake or in town." : `You drink the ${it.name}. It warms you up.`;
  }

  // ---------------------------------------------------------------- actions (buttons on the camp card and the survival sheet)
  const countOf = (s, id) => (s.inv || []).filter((r) => r.item === id).reduce((a, r) => a + (r.qty || 1), 0);
  const rowOf = (s, id) => (s.inv || []).find((r) => r.item === id);
  /* the food you'd most like to eat now: cheapest ready food first, raw last, dishes are kept for buffs */
  function bestFood(s) {
    const rows = (s.inv || []).filter((r) => { const it = D.ITEMS[r.item]; return it && it.slot === "food" && !it.drink && r.item !== "fishing_rod" && nutrition(r.item)[0] > 0; });
    rows.sort((a, b) => { const A = D.ITEMS[a.item], B = D.ITEMS[b.item]; return (!!A.dish - !!B.dish) || (!B.ready - !A.ready) || (A.value - B.value); });
    return rows[0] || null;
  }
  function bestDrink(s) { return rowOf(s, "water_skin") || rowOf(s, "food_mead") || null; }
  function canSleep(s, t = nowS()) {
    if (travelling(s)) return { err: "Stop walking first." };
    if (s.dungeon) return { err: "Not in a dungeon. Find a quiet spot outside." };
    if (inTown(s)) return { err: atInn(s) ? "Rent a room at the inn." : "Find an inn to sleep in town." };
    const v = st(s, t), fire = fireNear(s, t), tent = tentHere(s), roll = countOf(s, "sv_bedroll") > 0;
    if (!fire && !tent) return { err: roll ? "Light a fire or pitch a tent first: it's too raw out here." : "Light a fire or pitch a tent first." };
    const cap = fire && tent ? 100 : tent || (fire && roll) ? 85 : 65;
    if (v.rest >= cap - 2) return { err: "You're not tired enough to sleep here." };
    return { cap, fire, tent, roll };
  }
  function act(s, k, t = nowS()) {
    update(s, t);
    const v = st(s, t);
    if (k === "eat") {
      const r = bestFood(s); if (!r) return "You have nothing to eat. General stores sell bread and dried meat.";
      return COOK.eatFood(s, r.id, t);
    }
    if (k === "drink") {
      const r = bestDrink(s);
      if (r) return drinkRow(s, r.id);
      if (waterHere(s)) return act(s, "sip", t);
      return "You have nothing to drink. Fill a waterskin at a river, a lake or in town.";
    }
    if (k === "sip") {
      const w = waterHere(s); if (!w) return "There's no water close enough.";
      v.drink = 100; apply(s, t);
      return w === "well" ? "You drink your fill at the well." : "You kneel and drink your fill of cold water.";
    }
    if (k === "fill") {
      if (!waterHere(s)) return "There's no water close enough to fill a waterskin.";
      const n = countOf(s, "water_skin_empty"); if (!n) return "You have no empty waterskins. General stores sell them full.";
      const r = rowOf(s, "water_skin_empty"); G.take(s, r.id, n); G.give(s, "water_skin", n);
      v.drink = Math.max(v.drink, 100); apply(s, t);
      return n === 1 ? "You fill your waterskin and drink your fill." : `You fill ${n} waterskins and drink your fill.`;
    }
    if (k === "fire") return typeof COOK !== "undefined" ? COOK.makeCamp(s, t) : "";
    if (k === "tent") {
      if (travelling(s)) return "Stop walking first.";
      if (!outdoors(s)) return "Pitch your tent out in the wilds.";
      if (!countOf(s, "sv_tent")) return "You need a Hide Tent. General stores sell them.";
      if (tentHere(s)) return "Your tent is already up.";
      v.tent = [s.x, s.y]; return "You pitch your tent. Out of the wind at last.";
    }
    if (k === "untent") { if (!v.tent) return "Your tent isn't up."; v.tent = null; return "You pack up your tent."; }
    if (k === "sleep") {
      const c = canSleep(s, t); if (c.err) return c.err;
      v.rest = Math.max(v.rest, c.cap);
      const heal = c.cap >= 100 ? 1 : c.cap >= 85 ? 0.6 : 0.3;
      try { G.setHealth(s, Math.min(G.maxHealth(s), G.curHealth(s, t) + G.maxHealth(s) * heal), t); } catch { /* fine */ }
      if (c.fire && typeof WFX !== "undefined") WFX.warmUp(s, 60, t);
      if (c.fire) v.wet = Math.max(0, v.wet - 50);
      apply(s, t);
      const fol = s.follower ? " Your follower keeps watch." : "";
      return (c.cap >= 100 ? "You sleep soundly in your tent by the fire." : c.tent ? "You sleep in your tent. A fire would make it cosier." : c.roll ? "You sleep on your bedroll by the fire." : "You doze by the fire. A bedroll or a tent would help.") + fol;
    }
    if (k === "meal") {
      if (!atInn(s)) return "Hot meals are served at inns.";
      const p = mealPrice(s); if ((s.gold || 0) < p) return `A hot meal costs ${p} gold.`;
      s.gold -= p; v.food = 100; v.drink = 100; if (typeof WFX !== "undefined") WFX.warmUp(s, 100, t); apply(s, t);
      return "You sit by the hearth with a bowl of stew and a mug of mead. Full and warm.";
    }
    return "";
  }
  const mealPrice = (s) => 6;

  // ---------------------------------------------------------------- hooks into cooking / alchemy / quick potion
  function hook() {
    if (typeof COOK !== "undefined" && !COOK.svHooked) {
      const eat0 = COOK.eatFood;
      COOK.eatFood = (s, rowId, t = nowS()) => {
        const r = G.invRow(s, rowId);
        if (r && isDrink(r.item)) return drinkRow(s, rowId) || "You can't drink that.";
        const id = r && r.item, it = (id && D.ITEMS[id]) || {}, msg = eat0(s, rowId, t);
        if (!id || /^You can't/.test(msg)) return msg;
        feed(s, id);
        return (it.ready && !it.dish ? `You eat the ${it.name}. That hits the spot.` : msg) + shareMeal(s, id, t);
      };
      COOK.svHooked = true;
    }
    if (typeof TOWNS !== "undefined" && !TOWNS.svHooked) {
      const e0 = TOWNS.eat, d0 = TOWNS.drink;
      const used = (fn, slot) => (s, rowId, ...a) => {
        const r = G.invRow(s, rowId), id = r && r.item, q = r ? r.qty || 1 : 0, m = fn(s, rowId, ...a), r2 = G.invRow(s, rowId);
        if (id && D.ITEMS[id] && D.ITEMS[id].slot === slot && (!r2 || (r2.qty || 1) < q)) feed(s, id);
        return m;
      };
      TOWNS.eat = used(e0, "ingredient"); TOWNS.drink = used(d0, "potion");
      TOWNS.svHooked = true;
    }
    // food and drink say how filling they are in shops and the pack
    if (typeof G !== "undefined" && G.itemStats && !G.itemStats.svWrapped) {
      const is0 = G.itemStats;
      G.itemStats = (item) => {
        const out = is0(item), it = D.ITEMS[item];
        if (out || !it || it.slot !== "food" || item === "fishing_rod") return out;
        const [f, d] = nutrition(item);
        return f > 0 && d > 0 ? `Food +${f} · Drink +${d}` : d > 0 ? `Drink +${d}` : f > 0 ? `Food +${f}` : "";
      };
      G.itemStats.svWrapped = true;
    }
    if (typeof PARTY !== "undefined" && PARTY.cardBits && !PARTY.cardBits.svWrapped) {
      const cb0 = PARTY.cardBits;
      PARTY.cardBits = (s, party, ...rest) => ({ ...cb0(s, party, ...rest), ...cardBits(s) });
      PARTY.cardBits.svWrapped = true;
    }
  }
  function addItems() {
    if (typeof D === "undefined") return;
    for (const [id, it] of Object.entries(ITEMS)) if (!D.ITEMS[id]) D.ITEMS[id] = { ...it };
    if (D.ITEMS.fur_cloak && !D.ITEMS.fur_cloak.svDesc) { D.ITEMS.fur_cloak.desc = "Keeps the cold out: carry it and it's as warm as a whole set of furs."; D.ITEMS.fur_cloak.svDesc = 1; }
    const g = D.SHOP_STOCK && D.SHOP_STOCK.general;
    if (g) for (const id of ["water_skin", "water_skin_empty", "food_bread", "food_dried_meat", "food_mead", "sv_bedroll", "sv_tent", "fur_cloak"]) if (!g.includes(id)) g.push(id);
  }

  // ---------------------------------------------------------------- the tick (ui.js calls it every second)
  let lastTick = 0;
  function tick(s, t = nowS()) {
    if (!s || t - lastTick < 5) return "";
    lastTick = t;
    update(s, t);
    const msg = takeShares(s, t);
    if (msg) apply(s, t);
    return msg || warn(s, t);
  }
  /* one gentle heads-up when a need first slips into its low tier (not again until it's been fixed) */
  function warn(s, t) {
    const v = st(s, t); v.told = v.told || {};
    const lines = { food: "You're getting hungry. Eat something (tap the meters).", drink: "You're thirsty. Drink some water (tap the meters).", rest: "You're tired. Sleep at an inn, at home or at a camp." };
    for (const k of ["drink", "food", "rest"]) {
      if (k !== "food" && !on(s, k)) continue;
      const low = v[k] < 40;
      if (low && !v.told[k] && !(t - (v.tw || 0) < 45 * 60)) { v.told[k] = 1; v.tw = t; return lines[k]; }   // at most one heads-up every 45 minutes
      if (!low && v[k] >= 50) v.told[k] = 0;
    }
    return "";
  }
  function mount(c) { ctx = c; hook(); }

  // ---------------------------------------------------------------- HUD and the details sheet
  const cls = (x) => (x < 15 ? "bad" : x < 40 ? "low" : "");
  const PL_LBL = { Warmth: "Ciepło", Food: "Jedzenie", Drink: "Picie", Rest: "Sen", Dry: "Suchość" };
  const lbl = (x) => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" && PL_LBL[x] ? PL_LBL[x] : x; } catch { return x; } };
  /* the small strip on the main panel: warmth, food, drink, rest (+ wet / hot when it matters). Tap it for details. */
  function hudHTML(s, t = nowS()) {
    if (!s || s.x == null) return "";
    const v = st(s, t), cold = s.coldV || 0, warm = 100 - cold, hot = heat(s, t) >= 0.5;
    const cell = (label, val, word) => `<span class="svc ${cls(val)}"><b>${lbl(label)}</b><i><u style="width:${Math.round(val)}%"></u></i><em>${word}</em></span>`;
    const wt = wetTier(v.wet);
    const chips = `${wt >= 2 ? `<span class="svchip wet">${WORD.wet[wt]}</span>` : ""}${hot ? `<span class="svchip hot">Hot</span>` : ""}`;
    return `<button class="svhud" data-act="survinfo" title="Survival">${cell("Warmth", warm, WORD.cold[coldTier(cold)])}${cell("Food", v.food, WORD.food[tierOf("food", v.food)])}${on(s, "drink") ? cell("Drink", v.drink, WORD.drink[tierOf("drink", v.drink)]) : ""}${on(s, "rest") ? cell("Rest", v.rest, WORD.rest[tierOf("rest", v.rest)]) : ""}${chips}</button>`;
  }
  const btn = (k, label, dis = false) => `<button class="btn sm ${dis ? "" : "pri"}" data-act="surv" data-k="${k}" ${dis ? "disabled" : ""}>${label}</button>`;
  /* buttons that make sense where you stand */
  function actionsHTML(s, t = nowS()) {
    const v = st(s, t), out = [];
    if (bestFood(s)) out.push(btn("eat", "Eat something"));
    if (bestDrink(s) && on(s, "drink")) out.push(btn("drink", "Drink"));
    if (waterHere(s) && !travelling(s) && on(s, "drink")) { out.push(btn("sip", inTown(s) ? "Drink at the well" : "Drink from the water")); if (countOf(s, "water_skin_empty")) out.push(btn("fill", "Fill waterskins")); }
    if (atInn(s)) out.push(btn("meal", `Hot meal (${mealPrice(s)} gold)`, (s.gold || 0) < mealPrice(s)));
    if (outdoors(s) && !travelling(s) && on(s, "camp")) {
      if (!ownFire(s, t) && (countOf(s, "mat_firewood") || s.follower)) out.push(btn("fire", "Light a fire"));
      if (countOf(s, "sv_tent")) out.push(tentHere(s) ? btn("untent", "Pack up the tent") : btn("tent", "Pitch the tent"));
      const c = canSleep(s, t); if (!c.err) out.push(btn("sleep", "Sleep here"));
    }
    return out.join(" ");
  }
  function infoHTML(s, t = nowS()) {
    update(s, t);
    const v = st(s, t), cold = s.coldV || 0, w = warmthInfo(s), r = rates(s, t), h = heat(s, t);
    const row = (label, val, word, tip) => `<div class="svrow ${cls(val)}"><b>${lbl(label)}</b><i><u style="width:${Math.round(val)}%"></u></i><span>${word}</span>${tip ? `<p class="sub">${tip}</p>` : ""}</div>`;
    const fx = effectLines(s, t);
    const rn = RACE[s.race] && RACE[s.race].note;
    const where = s.dungeon ? "Indoors: no wind, no weather." : zone(s) === "Far-North" ? "Bitter cold up here, even by day." : zone(s) === "Deepvault" ? "Deep underground the air is still and mild." : h >= 1 ? "The heat dries you out: drink more often." : inTown(s) ? "In town your needs drop slowly." : travelling(s) ? "On the road." : "Out in the wilds.";
    const wtxt = w.parts.length ? w.parts.map(([sl, id, p]) => `<span>${esc((D.ITEMS[id] || {}).name || id)}</span> <span>${p}</span>`).join(" · ") : "Nothing warm on";
    return `<div class="svsheet"><h2>Survival</h2><p class="sub">${esc(where)}</p>
      ${row("Warmth", 100 - cold, WORD.cold[coldTier(cold)], fireNear(s, t) ? "The fire warms you." : "")}
      ${row("Food", v.food, WORD.food[tierOf("food", v.food)], "")}
      ${on(s, "drink") ? row("Drink", v.drink, WORD.drink[tierOf("drink", v.drink)], h >= 0.5 ? "It's hot: you get thirsty faster." : "") : ""}
      ${on(s, "rest") ? row("Rest", v.rest, WORD.rest[tierOf("rest", v.rest)], "") : ""}
      ${row("Dry", 100 - v.wet, WORD.wet[wetTier(v.wet)], v.wet >= 10 ? (r.wet < 0 ? "Drying out." : "Wet clothes let the cold in faster. Dry off by a fire or in town.") : "")}
      <p class="svwarm"><b>Clothing warmth</b> <span>${w.pts} / ${w.of}</span></p><p class="sub">${wtxt}</p>
      ${fx.length ? `<p class="svfx">${fx.map(esc).join("<br>")}</p>` : `<p class="sub">No effects right now.</p>`}
      ${typeof CMOD !== "undefined" ? CMOD.sheetHTML(s) : ""}
      <div class="svacts">${actionsHTML(s, t)}</div>
      ${rn ? `<p class="sub">${esc(rn)}</p>` : ""}
      <details class="faq"><summary>How it works</summary>${HELP.map((x) => `<p class="sub">${esc(x)}</p>`).join("")}</details>
      <button class="btn" data-act="close" style="width:100%;margin-top:10px">Close</button></div>`;
  }
  const HELP = [
    "Warmth: cold places, nights up north, snow, blizzards and high mountains chill you. Fur and hide keep you warm; metal plate barely does. A fur cloak in your pack counts a lot. Fires, inns and towns warm you up.",
    "Food and drink drop slowly while you play: faster on the road and in dungeons, slowly in town, not at all while the game is closed. Bread, dried meat and waterskins are cheap at general stores; cooked meals fill you most.",
    "Rest: sleep at an inn, in your own house or at a camp. On the road, light a fire and pitch a tent for a full night's sleep.",
    "Wet: rain, storms and wading rivers soak you, and wet clothes let the cold in. Dry off by a fire or in town.",
    "Nothing here can kill you. Being hungry, thirsty, tired or numb with cold only gives small minuses until you fix it, and being well fed gives a small plus.",
    "In a party you share camps: sit at a mate's fire to warm up, cook and sleep, and a meal cooked at the fire is shared with everyone there.",
  ];
  /* the extra lines for the Camp card (ui.js wildsFood) */
  function campHTML(s, t = nowS()) {
    if (!s || travelling(s) || s.dungeon) return "";
    if (typeof FEATLOCK !== "undefined" && FEATLOCK.gate && !FEATLOCK.gate(s, "surv_camp", { discover: true })) return "";   // [pacing] the first stop in the wilds teaches camping
    const pf = !ownFire(s, t) && partyFire(s, t);
    const tent = countOf(s, "sv_tent"), up = tentHere(s), c = canSleep(s, t);
    return `${pf ? `<p class="sub">You sit at ${esc(pf.name || "your party")}'s fire: it warms you, dries you and you can cook and sleep here.</p>` : ""}
      <div class="item"><div class="t">Tent<span>${up ? "Your tent is up: out of the wind, rain and snow." : tent ? "Pitch it to sleep properly out here." : "General stores sell Hide Tents."}</span></div>${tent ? (up ? btn("untent", "Pack up") : btn("tent", "Pitch")) : ""}</div>
      <div class="item"><div class="t">Sleep<span>${c.err ? esc(c.err) : c.cap >= 100 ? "A full night's sleep." : "You'll get some rest."}</span></div>${btn("sleep", "Sleep", !!c.err)}</div>
      ${waterHere(s) ? `<div class="item"><div class="t">Water<span>Drink, and fill your empty waterskins.</span></div>${btn("sip", "Drink")}${countOf(s, "water_skin_empty") ? " " + btn("fill", "Fill") : ""}</div>` : ""}`;
  }

  // ---------------------------------------------------------------- tips (loading screen + first-time tips) and questions (Guide)
  function addHelp() {
    if (typeof GUIDE !== "undefined" && GUIDE.FAQ && !GUIDE.FAQ.some((q) => q[0] === "How do warmth, food, drink and rest work?"))
      GUIDE.FAQ.push(["How do warmth, food, drink and rest work?", HELP.slice(0, 5).join(" ")], ["How do I camp on the road?", "Stop somewhere in the wilds and open the Camp card: light a fire with Firewood (blacksmiths sell it), pitch a Hide Tent (general stores), cook, sleep and dry off. Near water you can drink and fill your waterskins. A follower gathers wood for you once a day."]);
    if (typeof IMM !== "undefined" && IMM.TIPS) for (const x of ["Tap the warmth, food, drink and rest meters to see what helps.", "A fur cloak in your pack keeps out the worst of the cold.", "Pack bread and a waterskin before a long trip. They're cheap at general stores.", "Wet clothes let the cold in. Dry off by a fire."]) if (!IMM.TIPS.includes(x)) IMM.TIPS.push(x);
    if (typeof ONBOARD !== "undefined" && ONBOARD.TIPS && !ONBOARD.TIPS.some((x) => x[0] === "survival"))
      ONBOARD.TIPS.push(["survival", (s) => !!s && !!s.sv && (s.sv.food < 45 || s.sv.drink < 45 || s.sv.rest < 45 || (s.coldV || 0) >= 40), "Warmth, food, drink and rest", () => "The small meters at the top show how warm, fed, watered and rested you are. Tap them to eat, drink or see what helps. Nothing here can kill you: low meters only give small minuses."]);
  }

  addItems();
  hook();
  addHelp();
  return { ITEMS, NUTRI, DISH, RACE, TIER, WORD, FULL, CLOAK, nutrition, itemWarmth, warmthInfo, warmth, zone, heat, rates, st, update, effects, apply, effectLines,
    exposure, fireWarm, fireNear, partyFire, ownFire, tentHere, campMinutes, cardBits, feed, shareMeal, takeShares, drinkRow, bestFood, bestDrink, canSleep, act,
    mealPrice, tick, warn, mount, hudHTML, infoHTML, campHTML, actionsHTML, waterHere, inTown, HELP, set ctx(c) { ctx = c; }, get ctx() { return ctx; } };
})();
