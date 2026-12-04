/* huntmod.js: the hunting mod: tracks, skinning, pelts, trophies and the hunters' lodge. [OURS design, after Skyrim's hunting
   and hunting mods; kept simple like Skyrim: no menu maze, a few taps, phone first]
   Builds on what's there: hunting.js (animals on the road), huntgame.js (stalk, shoot, skin), survival.js (warmth, food),
   cooking.js (dishes) and smithing.js (the forge's tanning rack).
   1. Tracks. Out in the wilds, fresh tracks turn up near you: prints on the map and a card in the Area tab ("Fresh tracks:
      Wolf, heading north-east"). "Follow" walks you along the trail (a short trip on the map); at its end the animal is
      there: prey gives you "Stalk and shoot" (or fight it), predators fight. Now and then the tracks are pale: a white beast.
   2. Skinning. Every carcass (the hunting game or a fight) gives a pelt graded torn / normal / prime by how cleanly it
      died and how good you are at skinning (it grows with every animal you skin), plus bones, fat, sinew, antlers and
      horns and sometimes a head for your wall. What you get depends on the animal.
   3. Uses. The hunters' lodge buys pelts and bones at a fair price; the forge tans prime pelts into more leather and makes
      fur clothes (the warmest you can wear), fur cloaks, bone arrows and bone meal; fat and bones go into pemmican,
      crackling and bone broth at the cooking pot (survival food).
   4. The hunters' lodge in every town: a bounty board (cull wolves, bring pelts or meat, a rare white pelt) that shows in
      the Journal (npctasks.js), the pelt buyer, and your trophy wall: heads and antlers hung there give small bonuses.
   5. Perks (perkfx.js): Field Dresser, Trail Reader, Furrier, Taxidermist. Races: Wood Elves skin better, Khajiit read
      tracks better at night, Nords wear furs warmer.
   Everything a player reads comes in English and Polish (W(en, pl) here, item and perk names in i18n_huntmod.js). */
const HUNTMOD = (() => {
  const DOM = typeof document !== "undefined";
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang() === "pl"; } catch { return false; } };
  const PAIRS = [];   // every EN/PL pair this file shows (tests check none is missing)
  const W = (en, pl) => { if (PAIRS.length < 400 && !PAIRS.some((p) => p[0] === en)) PAIRS.push([en, pl]); return PL() ? pl : en; };
  const esc0 = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);
  const now = () => (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
  const dayLen = () => 24 * 3600 / ((typeof G !== "undefined" && G.GAME_SPEED) || 12);
  const today = (t = now()) => Math.floor(t / dayLen());
  const nameOf = (id) => { const it = typeof D !== "undefined" && D.ITEMS[id]; if (!it) return id; try { if (PL() && typeof I18N !== "undefined") return I18N.name ? I18N.name("item", id, it.name) : I18N.tr(it.name) ?? it.name; } catch { /* fine */ } return it.name; };
  const rngOf = (seed) => (typeof HUNTGAME !== "undefined" ? HUNTGAME.rng(seed) : Math.random);
  const count = (s, id) => (s.inv || []).filter((r) => r.item === id && !r.stolen).reduce((a, r) => a + r.qty, 0);
  function takeN(s, id, n) {
    let left = n;
    for (const r of (s.inv || []).filter((x) => x.item === id && !x.stolen)) { if (left <= 0) break; const k = Math.min(left, r.qty); G.take(s, r.id, k); left -= k; }
    return n - left;
  }

  // ====================================================================== state (s.hmod, per player, saved with the hero)
  function st(s) {
    if (!s.hmod || typeof s.hmod !== "object") s.hmod = {};
    const h = s.hmod;
    h.skins = h.skins || 0; h.kills = h.kills || {}; h.wall = Array.isArray(h.wall) ? h.wall : []; h.bnt = Array.isArray(h.bnt) ? h.bnt : [];
    h.done = h.done || {}; h.next = h.next || 0;
    return h;
  }

  // ====================================================================== items
  const PRIME = { wolf: ["pelt_wolf", "Prime Wolf Pelt"], bear: ["pelt_bear", "Prime Bear Pelt"], sabre: ["pelt_sabre", "Prime Sabre Cat Pelt"],
    deer: ["pelt_deer", "Prime Deer Hide"], elk: ["pelt_elk", "Prime Elk Hide"], goat: ["pelt_goat", "Prime Goat Hide"], fox: ["pelt_fox", "Prime Fox Pelt"],
    snowfox: ["pelt_snowfox", "Prime Snow Fox Pelt"], boar: ["pelt_boar", "Prime Boar Hide"] };
  const primeOf = (pelt) => { for (const k in PRIME) if (PRIME[k][0] === pelt) return "pelt_prime_" + k; return null; };
  // trophies you can hang on your wall: [name, value, weight, bonus fx list, plain bonus line EN, PL]
  const TROPHY = {
    trophy_wolf: ["Wolf Head", 30, 3, [["out", 0.04, { tag: ["beast"] }]], "You hit beasts 4% harder.", "Bijesz bestie o 4% mocniej."],
    trophy_bear: ["Bear Head", 60, 6, [["in", -0.04, { tag: ["beast"] }]], "Beasts hit you 4% softer.", "Bestie biją cię o 4% słabiej."],
    trophy_sabre: ["Sabre Cat Head", 55, 4, [["hit", 0.03, { tag: ["beast"] }]], "Your blows land 3% more often on beasts.", "Twoje ciosy trafiają bestie o 3% częściej."],
    trophy_stag: ["Stag Antlers", 25, 2, [["huntrate", 0.15, {}]], "While hunting you find game 15% more often.", "Na polowaniu trafiasz na zwierzynę o 15% częściej."],
    trophy_elk: ["Elk Antler Rack", 40, 4, [["carry", 10, {}]], "You carry 10 more.", "Uniesiesz o 10 więcej."],
    trophy_horker: ["Horker Skull", 30, 3, [["coldslow", 0.1, {}]], "The cold creeps in 10% slower.", "Zimno dopada cię o 10% wolniej."],
    trophy_goathorn: [null, 0, 0, [["travel", 0.02, {}]], "You travel 2% faster.", "Podróżujesz o 2% szybciej."],
    trophy_foxtail: [null, 0, 0, [["hmskin", 5, {}]], "Your skinning counts 5 points higher.", "Twoje skórowanie liczy się o 5 punktów wyżej."],
    trophy_rabbitfoot: [null, 0, 0, [["gold", 0.03, {}]], "You find 3% more gold.", "Znajdujesz o 3% więcej złota."],
    trophy_boartusk: [null, 0, 0, [["hmtrack", 0.15, {}]], "Tracks turn up 15% more often.", "Tropy pojawiają się o 15% częściej."],
    trophy_white: ["White Beast Head", 200, 4, [["svwarm", 0.1, {}], ["out", 0.03, { tag: ["animal"] }]], "Your clothes keep you 10% warmer, and you hit animals 3% harder.", "Ubranie grzeje cię o 10% lepiej, a zwierzęta bijesz o 3% mocniej."],
  };
  const FUR = {   // fur clothes: the warmest you can wear (survival.js reads .warmth)
    hm_fur_hood: { name: "Fur Hood", slot: "head", type: "light", armor: 9, weight: 1.5, value: 45, warmth: 15 },
    hm_fur_coat: { name: "Fur Coat", slot: "chest", type: "light", armor: 19, weight: 5, value: 110, warmth: 36 },
    hm_fur_mittens: { name: "Fur Mittens", slot: "hands", type: "light", armor: 4, weight: 0.5, value: 30, warmth: 11 },
    hm_fur_boots: { name: "Fur Boots", slot: "feet", type: "light", armor: 5, weight: 1.5, value: 30, warmth: 11 },
  };
  function addItems() {
    if (typeof D === "undefined") return;
    const I = D.ITEMS;
    Object.assign(I, {
      hm_bone: { name: "Animal Bones", slot: "material", weight: 0.5, value: 2, desc: "Grind them into bone meal or make bone arrows at the forge, or boil a broth." },
      hm_fat: { name: "Animal Fat", slot: "material", weight: 0.3, value: 3, desc: "Goes into pemmican and crackling at the cooking pot." },
      hm_sinew: { name: "Sinew", slot: "material", weight: 0.1, value: 4, desc: "Strong thread: you need it to sew fur clothes at the forge." },
      pelt_white: { name: "White Pelt", slot: "material", weight: 2, value: 150, desc: "The pelt of a white beast. Hunters' lodges pay a lot for one, and some bounties ask for it." },
    });
    for (const [k, [base, name]] of Object.entries(PRIME)) {
      const b = I[base]; if (!b) continue;
      I["pelt_prime_" + k] = { name, slot: "material", weight: b.weight, value: Math.round(b.value * 2.5), desc: "A flawless pelt: no holes, no tears. Worth much more, and it tans into twice the leather." };
    }
    for (const [id, [name, value, weight, , en]] of Object.entries(TROPHY)) {
      if (name && !I[id]) I[id] = { name, slot: "valuable", weight, value };
      if (I[id]) I[id].desc = `A trophy. Hang it on your wall at a hunters' lodge: ${en}`;
    }
    for (const [id, it] of Object.entries(FUR)) if (!I[id]) I[id] = { ...it };
    if (!I.arrow_bone) I.arrow_bone = { name: "Bone Arrow", slot: "ammo", ammo: "arrow", damage: 9, weight: 0, value: 1 };
    if (typeof SURV !== "undefined" && SURV.DISH) Object.assign(SURV.DISH, { hm_pemmican: [60, 0], hm_crackling: [45, 0], hm_bone_soup: [30, 35] });
  }

  // ====================================================================== carcasses: what each animal gives
  // pelt (graded), bones/fat/sinew (base counts), head or antlers for the wall [item, chance]
  const CARCASS = {
    deer: { bone: 2, fat: 1, sinew: 1, head: ["trophy_stag", 0.2] },
    elk: { bone: 3, fat: 1, sinew: 2, head: ["trophy_elk", 0.2] },
    goat: { bone: 1, fat: 1, sinew: 1, head: null },
    hare: { bone: 0, fat: 0, sinew: 0, head: null },
    fox: { bone: 1, fat: 0, sinew: 0, head: null },
    snowfox: { bone: 1, fat: 0, sinew: 0, head: null },
    boar: { bone: 1, fat: 2, sinew: 1, head: null },
    horker: { bone: 2, fat: 3, sinew: 0, head: ["trophy_horker", 0.25] },
    wolf: { pelt: "pelt_wolf", bone: 1, fat: 0, sinew: 1, head: ["trophy_wolf", 0.18], pred: "Lone wolf" },
    bear: { pelt: "pelt_bear", bone: 3, fat: 3, sinew: 2, head: ["trophy_bear", 0.22], pred: "Black bear" },
    sabre: { pelt: "pelt_sabre", bone: 2, fat: 1, sinew: 2, head: ["trophy_sabre", 0.22], pred: "Sabre cat" },
  };
  /* which carcass a fight foe is (null = not an animal you can skin) */
  function carcassOf(e) {
    const n = String((e && e.name) || "").trim();
    if (!n || (e && (e.summon || e.legend || e.boss))) return null;
    if (/^(lone |white |ice |grey |gray |timber )?wolf( pack)?$/i.test(n) || /^wolves$/i.test(n)) return "wolf";
    if (/^(black |cave |snow |brown )?bear$/i.test(n)) return "bear";
    if (/^(snowy |plains |vale )?sabre cat$/i.test(n)) return "sabre";
    if (/^(white stag|deer|stag)$/i.test(n)) return "deer";
    const m = { elk: "elk", "mountain goat": "goat", horker: "horker", fox: "fox", "snow fox": "snowfox", hare: "hare", bristleback: "boar" }[n.toLowerCase()];
    return m || null;
  }
  const owns = (e) => !!(carcassOf(e) && CARCASS[carcassOf(e)].pelt);   // engine.js: this module hands out the pelt (graded), not the old 70% roll

  /* your skinning: grows with every animal you skin, plus perks, knife and race */
  function skinScore(s) {
    const h = st(s), knife = typeof HUNTGAME !== "undefined" ? HUNTGAME.knifeTier(s) : 0;
    return Math.round(Math.min(100, 10 + 1.5 * h.skins) + num(s, "hmskin") + 10 * knife);
  }
  /* how the pelt comes off: "torn" | "fine" | "prime". quality: "clean" (a heart shot), "rough" (tracked down), "fight" */
  function gradeChances(s, quality) {
    const k = skinScore(s);
    const torn = quality === "clean" ? 0.03 : quality === "rough" ? Math.max(0.05, 0.4 - k / 300) : Math.max(0.03, 0.25 - k / 400);
    const prime = quality === "clean" ? Math.min(0.65, 0.15 + k / 200) : quality === "rough" ? Math.min(0.08, k / 1500) : Math.min(0.3, 0.03 + k / 500);
    return { torn, prime, fine: Math.max(0, 1 - torn - prime) };
  }
  function grade(s, quality, rnd = Math.random) {
    const c = gradeChances(s, quality), r = rnd();
    return r < c.torn ? "torn" : r < c.torn + c.prime ? "prime" : "fine";
  }
  /* bones, fat, sinew and the head; adds into got {item: n}. Shared by the hunting game and fights. */
  function byproducts(s, id, quality, got, rnd) {
    const c = CARCASS[id]; if (!c) return got;
    const add = (i, n) => { if (n > 0 && D.ITEMS[i]) got[i] = (got[i] || 0) + n; };
    const extra = Math.round(num(s, "hmyield")), roll = (b) => (b ? Math.max(0, Math.round(b * (0.6 + 0.6 * rnd()))) : 0);
    add("hm_bone", roll(c.bone) + (c.bone ? extra : 0));
    add("hm_fat", roll(c.fat) + (c.fat ? extra : 0));
    add("hm_sinew", roll(c.sinew) + (c.sinew ? extra : 0));
    if (c.head && rnd() < Math.min(0.9, c.head[1] * (quality === "clean" ? 1.5 : quality === "rough" ? 0.5 : 1) * (1 + num(s, "trophy")))) add(c.head[0], 1);
    return got;
  }
  /* grade one pelt already in got (from huntgame.js) or add one (fights): torn → leather strips, prime → the prime pelt */
  function gradePelt(s, pelt, quality, got, rnd, add = false) {
    if (!pelt || !D.ITEMS[pelt]) return null;
    if (!add && !got[pelt]) return null;
    if (add) got[pelt] = (got[pelt] || 0) + 1;
    const g = grade(s, quality, rnd), pr = primeOf(pelt);
    if (g === "torn") { got[pelt]--; got.mat_strips = (got.mat_strips || 0) + 2; }
    else if (g === "prime" && pr && D.ITEMS[pr]) { got[pelt]--; got[pr] = (got[pr] || 0) + 1; }
    if (got[pelt] <= 0) delete got[pelt];
    return g;
  }
  function counted(s, id, n = 1) { const h = st(s); h.skins += n; h.kills[id] = (h.kills[id] || 0) + n; }
  /* the white beast you tracked: its pelt is white, and its head is yours on a clean kill */
  function whiteOut(s, id, quality, got, rnd) {
    const h = st(s); if (!h.white || h.white !== id) return;
    h.white = null;
    const pelt = (CARCASS[id] && CARCASS[id].pelt) || (typeof HUNTGAME !== "undefined" && HUNTGAME.ANIMALS[id]?.pelt?.[0]);
    for (const k of [pelt, primeOf(pelt), "mat_strips"]) if (k && got[k]) { delete got[k]; break; }
    got.pelt_white = (got.pelt_white || 0) + 1;
    if (quality === "clean" || rnd() < 0.5) got.trophy_white = 1;
  }
  /* huntgame.js calls this at the end of its skinning (same seeded rnd, so a party sees the same result) */
  function onSkin(s, id, quality, got, rnd = Math.random) {
    if (!s || !id) return got;
    counted(s, id);
    const pelt = typeof HUNTGAME !== "undefined" ? HUNTGAME.ANIMALS[id]?.pelt?.[0] : null;
    if (pelt) { const g = gradePelt(s, pelt, quality, got, rnd); if (g) st(s).last = g; }
    byproducts(s, id, quality, got, rnd);
    whiteOut(s, id, quality, got, rnd);
    return got;
  }
  /* engine.js rollLoot: a beast you beat in a fight. Gives its graded pelt (predators), bones, fat, sinew, a head. -> names */
  function fightCarcass(s, e, rnd = Math.random) {
    if (e && e.hmStory && !e.fled) { const sd = STORY.find((x) => x.id === e.hmStory); try { if (sd && sd.won) sd.won(s, e); } catch { /* the pelts still come */ } }
    const id = carcassOf(e); if (!id || !e || e.fled) return [];
    const c = CARCASS[id], many = /pack|wolves/i.test(e.name) ? 2 : 1, got = {};
    counted(s, id, many);
    for (let k = 0; k < many; k++) {
      if (c.pelt) gradePelt(s, c.pelt, "fight", got, rnd, true);
      byproducts(s, id, "fight", got, rnd);
    }
    if (e.hmWhite) { st(s).white = id; whiteOut(s, id, "fight", got, rnd); }
    const out = [];
    for (const [i, n] of Object.entries(got)) if (n > 0) { G.give(s, i, n); out.push(D.ITEMS[i].name + (n > 1 ? ` ×${n}` : "")); }
    return out;
  }

  // ====================================================================== tracks
  const GAP = 150, LIFE = 600, WALK = 0.8, LOOK_GAP = 45;   // seconds between trails, how long one stays fresh, minutes of walking, "Look for tracks" cooldown
  const PRED_W = { wolf: 2, bear: 0.7, sabre: 0.5 };
  const COLD = new Set(["The Pale", "Winterhold", "Eastmarch", "Solstheim", "Haafingar"]);
  const PRINT = { deer: "hoof", elk: "hoof", goat: "hoof", boar: "hoof", hare: "hop", fox: "paw", snowfox: "paw", wolf: "paw", bear: "bigpaw", sabre: "bigpaw", horker: "drag" };
  const SIGN = {
    hoof: ["Hoof prints and nibbled shoots", "Odciski kopyt i obgryzione pędy"], paw: ["Paw prints in the mud", "Ślady łap w błocie"],
    bigpaw: ["Huge paw prints and claw marks on a tree", "Ogromne ślady łap i ślady pazurów na drzewie"], hop: ["Little hopping prints", "Małe, skaczące ślady"],
    drag: ["A wide drag mark from the water", "Szeroki ślad wleczenia od wody"],
  };
  const ANAME = { deer: ["Deer", "Jeleń"], elk: ["Elk", "Łoś"], goat: ["Mountain goat", "Kozica"], hare: ["Hare", "Zając"], fox: ["Fox", "Lis"], snowfox: ["Snow fox", "Lis polarny"],
    boar: ["Bristleback", "Szczeciniak"], horker: ["Horker", "Horker"], wolf: ["Wolf", "Wilk"], bear: ["Bear", "Niedźwiedź"], sabre: ["Sabre cat", "Tygrys szablozębny"] };
  const aName = (id, white) => (white ? (id === "deer" ? W("White stag", "Biały jeleń") : W("White wolf", "Biały wilk")) : W(...(ANAME[id] || [id, id])));
  const DIRS = [["east", "wschód"], ["south-east", "południowy wschód"], ["south", "południe"], ["south-west", "południowy zachód"], ["west", "zachód"], ["north-west", "północny zachód"], ["north", "północ"], ["north-east", "północny wschód"]];
  const dirOf = (a) => DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  const holdOf = (pos) => { try { return G.holdAt(pos) || ""; } catch { return ""; } };
  const inTown = (s) => !!(s.location && typeof TOWNS !== "undefined" && TOWNS.isTown(s.location));
  const atLodgeOf = (s, b) => inTown(s) && !s.trip && (!b || !b.town || s.location === b.town);   // [journal] hand in where you took it
  const canTrack = (s) => !!s && !s.dungeon && !inTown(s) && (!s.trip || (s.trip.status === "travel" && !!s.hunting && !s.trip.carriage && !s.trip.boat));
  const night = () => { try { return G.isNight(); } catch { return false; } };
  const trackMult = (s) => 1 + num(s, "hmtrack");
  /* what made the tracks: game of the hold (huntgame.js habitat) plus the predators */
  function pickAnimal(s, pos, rnd = Math.random) {
    const h = { ...(typeof HUNTGAME !== "undefined" ? HUNTGAME.habitat(s, pos) : { deer: 3, hare: 2, fox: 2 }), ...PRED_W };
    const list = Object.entries(h).filter(([id]) => CARCASS[id]), tot = list.reduce((a, [, w]) => a + w, 0);
    let r = rnd() * tot;
    for (const [id, w] of list) if ((r -= w) < 0) return id;
    return list[0][0];
  }
  /* a walkable spot about `min` minutes away in some direction */
  function trailEnd(s, from, rnd = Math.random) {
    let v = 40; try { v = G.speed ? G.speed(s) : 40; } catch { /* fine */ }
    const px = Math.max(12, Math.min(60, v * WALK)), a0 = rnd() * Math.PI * 2;
    for (let k = 0; k < 8; k++) {
      const a = a0 + k * Math.PI / 4, p = [from[0] + Math.cos(a) * px / G.MAP_W, from[1] + Math.sin(a) * px / G.MAP_H];
      if (p[0] < 0.02 || p[0] > 0.98 || p[1] < 0.02 || p[1] > 0.98) continue;
      try { if (typeof Terrain !== "undefined" && (Terrain.SPEED[Terrain.typeAtPos(p)] || 0) < 0.5) continue; } catch { /* no terrain: fine */ }
      try { if (typeof WORLD !== "undefined" && WORLD.same && !WORLD.same(from, p)) continue; } catch { /* fine */ }
      return { pos: p, ang: a };
    }
    return null;
  }
  /* story trails: a quest lays its own trail (nc_trail.js). def: { id, want(s) -> bool, animal (print + carcass id),
     label/sign/note: [en, pl], end?(s) -> {pos, ang}, foe(s, trail) -> encounter, won?(s, e) }. While want(s) is true the
     next tracks you find are that trail; at its end foe() replaces the animal; a won fight calls won() (fightCarcass). */
  const STORY = [];
  function addStory(def) { if (def && def.id && typeof def.want === "function" && !STORY.some((x) => x.id === def.id)) STORY.push(def); return def; }
  const storyOf = (tr) => (tr && tr.sk ? STORY.find((x) => x.id === tr.sk) || null : null);
  function storyFor(s) { for (const d of STORY) { try { if (d.want(s)) return d; } catch { /* a broken quest never blocks tracks */ } } return null; }
  const tName = (tr) => { const d = storyOf(tr); return d && d.label ? W(...d.label) : aName(tr.id, tr.white); };
  /* fresh tracks near you -> the trail, or null */
  function spawn(s, t = now(), rnd = Math.random) {
    const sd = storyFor(s);
    if (sd) {
      const h = st(s), pos = [s.x, s.y]; let end = null;
      try { end = sd.end ? sd.end(s) : null; } catch { end = null; }
      end = end || trailEnd(s, pos, rnd); if (!end) return null;
      h.white = null;
      h.trail = { id: sd.animal || "bear", sk: sd.id, white: false, x: pos[0], y: pos[1], tx: end.pos[0], ty: end.pos[1], ang: end.ang, t, until: t + LIFE * 2 };
      h.next = t + GAP;
      return h.trail;
    }
    const h = st(s), pos = [s.x, s.y], id = pickAnimal(s, pos, rnd), end = trailEnd(s, pos, rnd);
    if (!end) return null;
    const hold = holdOf(pos), board = h.bnt.some((b) => b.kind === "white");
    const whiteCh = (COLD.has(hold) ? 0.05 : 0.012) * (board ? 3 : 1) * trackMult(s);
    const white = (id === "wolf" || id === "deer") && rnd() < whiteCh;
    h.white = null;   // a white beast you walked away from is gone
    h.trail = { id, white, x: pos[0], y: pos[1], tx: end.pos[0], ty: end.pos[1], ang: end.ang, t, until: t + LIFE * Math.min(2, trackMult(s)) };
    h.next = t + GAP / trackMult(s) / (night() && s.race === "khajiit" ? 1.5 : 1);
    return h.trail;
  }
  const trail = (s, t = now()) => { const h = st(s); return h.trail && h.trail.until > t ? h.trail : null; };
  /* [pacing] tracks open after your first hunt or a visit to the hunters' lodge (pacing.js, PACING.md) */
  const tracksOn = (s) => typeof FEATLOCK === "undefined" || !FEATLOCK.gate || FEATLOCK.gate(s, "hm_tracks");
  /* ui tick: tracks turn up when you've been out in the wilds a while. -> a line to show, or "" */
  function tick(s, t = now()) {
    if (!s || !canTrack(s) || !tracksOn(s)) return "";
    const h = st(s);
    if (h.trail && (h.trail.until <= t || G.pxDist([s.x, s.y], [h.trail.x, h.trail.y]) > 80)) h.trail = null;   // gone cold, or you walked off
    expire(s, t);
    const sd = storyFor(s);
    if (sd && h.trail && !h.trail.sk && !s.trip) h.trail = null;   // the story's trail goes over an ordinary one
    if (h.trail || s.trip) return "";
    if (sd) { const tr = spawn(s, t); return tr ? (sd.note ? W(...sd.note) : `${W("Fresh tracks nearby:", "Świeże tropy w pobliżu:")} ${tName(tr)}. ${W("Area tab: Follow.", "Zakładka Okolica: Idź tropem.")}`) : ""; }
    if (!h.next) { h.next = t + GAP / 2; return ""; }
    if (t < h.next) return "";
    const tr = spawn(s, t);
    return tr ? (tr.white ? W("Pale tracks nearby: something white passed this way. Area tab: Follow.", "Blade tropy w pobliżu: przeszło tędy coś białego. Zakładka Okolica: Idź tropem.")
      : `${W("Fresh tracks nearby:", "Świeże tropy w pobliżu:")} ${aName(tr.id).toLowerCase()}. ${W("Area tab: Follow.", "Zakładka Okolica: Idź tropem.")}`) : "";
  }
  /* "Look for tracks": search now instead of waiting (a short cooldown) */
  function look(s, t = now()) {
    if (!canTrack(s) || s.trip) return { err: inTown(s) ? W("No tracks in town. Head out into the wilds.", "W mieście nie ma tropów. Wyjdź w dzicz.") : W("Stop somewhere in the wilds first.", "Najpierw zatrzymaj się gdzieś w dziczy.") };
    const h = st(s);
    if (trail(s, t)) return { err: W("You already have fresh tracks to follow.", "Masz już świeży trop.") };
    if (h.looked && t - h.looked < LOOK_GAP) return { err: W("Nothing fresh around here yet. Give it a minute.", "Na razie nic świeżego. Daj temu chwilę.") };
    h.looked = t;
    const tr = spawn(s, t);
    if (!tr) return { err: W("The ground here is too rough to read. Try somewhere else.", "Tu ziemia jest zbyt twarda, żeby coś odczytać. Spróbuj gdzie indziej.") };
    return { text: tr.white ? W("You find pale tracks. Something white passed this way.", "Znajdujesz blade tropy. Przeszło tędy coś białego.") : `${W("You find tracks:", "Znajdujesz tropy:")} ${tr.sk ? tName(tr) : aName(tr.id).toLowerCase()}.` };
  }
  /* "Follow": -> {go: {name, pos}} for ui.js travelTo (party rules apply there), or {err} */
  function follow(s, t = now()) {
    const tr = trail(s, t);
    if (!tr) return { err: W("The tracks have gone cold.", "Trop wystygł.") };
    if (s.trip || s.dungeon) return { err: W("Stop walking first.", "Najpierw się zatrzymaj.") };
    try { if (typeof PARTYPLAY !== "undefined" && !PARTYPLAY.canDecide(s)) return { err: W("In a party your leader picks the way.", "W drużynie drogę wybiera przywódca.") }; } catch { /* fine */ }
    return { go: { name: W("Fresh tracks", "Świeże tropy"), pos: [tr.tx, tr.ty] } };
  }
  /* ui.js after travelTo: this trip follows the trail */
  function mark(s) { if (s.trip && trail(s)) s.trip.hmTrail = 1; }
  /* engine.js: the trip reached the end of the trail -> the animal (an unscaled encounter), or null */
  function found(s) {
    const h = st(s), tr = h.trail; h.trail = null;
    if (!tr) return null;
    const sd = storyOf(tr);
    if (sd && sd.foe) { let e = null; try { e = sd.foe(s, tr); } catch { e = null; } if (e) { e.hunt = true; e.hmStory = sd.id; return e; } }
    const id = tr.id, c = CARCASS[id];
    h.white = tr.white ? id : null;
    h.followed = (h.followed || 0) + 1;
    if (c.pred) {
      const base = D.ENCOUNTERS.find((e) => e.name === c.pred); if (!base) return null;
      const e = JSON.parse(JSON.stringify(base));
      e.hunt = true; e.hmTrack = id; e.tags = [...new Set([...(e.tags || []), "beast", "animal"])];
      if (tr.white) { e.name = "White wolf"; e.hmWhite = true; e.health = Math.round(e.health * 1.4); e.damage = Math.round(e.damage * 1.2 * 10) / 10; e.text = "At the end of the trail a white wolf lifts its head from a kill. It's bigger than any wolf you've seen, and it doesn't run."; }
      else e.text = `You follow the tracks into a hollow. ${e.text || ""}`.trim();
      return e;
    }
    const row = typeof HUNT !== "undefined" ? HUNT.PREY.find((p) => (ANAME[id] || [])[0] === p[0] || (id === "goat" && p[0] === "Mountain goat")) : null;
    const A = typeof HUNTGAME !== "undefined" ? HUNTGAME.ANIMALS[id] : null;
    const name = tr.white ? "White stag" : row ? row[0] : (A && A.name) || ANAME[id][0];
    const small = { hare: [1, 8, 1], fox: [1, 14, 2], snowfox: [1, 14, 2], boar: [3, 40, 7] }[id] || [2, 30, 4];
    const game = row ? row[5] : A && A.meat ? [[A.meat[0], A.meat[1], A.meat[2], 1]] : [];
    return { name, danger: "low", level: row ? row[2] : small[0], health: row ? row[3] : small[1], damage: row ? row[4] : small[2], tags: ["beast", "animal", "prey"], gold: [0, 0], holds: null,
      text: tr.white ? "The tracks end at a frozen stream. A white stag stands there drinking, pale as the snow around it." : `The tracks lead you to it: a ${name.toLowerCase()}, not far off, and it hasn't seen you yet.`,
      hunt: true, prey: true, game, hmTrack: id, hmWhite: !!tr.white };
  }

  // ====================================================================== the bounty board (hunters' lodge, every town)
  const PELT_FOR = { deer: "pelt_deer", elk: "pelt_elk", goat: "pelt_goat", fox: "pelt_fox", snowfox: "pelt_snowfox", hare: "pelt_hare", boar: "pelt_boar" };
  const MEAT_FOR = { deer: "food_venison", elk: "food_venison", goat: "food_goat", horker: "food_horker", boar: "food_boar", hare: "food_rabbit" };
  const lvlPay = (s) => 1 + 0.03 * Math.min(50, s.level || 1);
  /* today's offers in this town (the same for everyone: seeded by town and day) */
  function offers(s, town, t = now()) {
    if (!town || typeof WORLD === "undefined" || !WORLD.places[town]) return [];
    const day = today(t), rnd = rngOf(`hmb|${town}|${day}`), pos = WORLD.places[town];
    let hab = {}; try { hab = HUNTGAME.habitat(s, pos); } catch { hab = { deer: 3, fox: 2 }; }
    const pick = (o) => { const l = Object.entries(o).filter(([, w]) => w > 0); const tot = l.reduce((a, [, w]) => a + w, 0); let r = rnd() * tot; for (const [k, w] of l) if ((r -= w) < 0) return k; return l[0] && l[0][0]; };
    const pay = lvlPay(s) * (1 + num(s, "hmbounty"));
    const out = [];
    const nw = 3 + Math.floor(rnd() * 3);
    out.push({ key: `${town}|${day}|cull`, kind: "cull", animal: "wolf", n: nw, reward: Math.round((60 + 30 * nw) * pay), town });
    const pk = pick(Object.fromEntries(Object.entries(hab).filter(([k]) => PELT_FOR[k] && D.ITEMS[PELT_FOR[k]]))) || "deer";
    const np = 2 + Math.floor(rnd() * 3), pid = PELT_FOR[pk];
    out.push({ key: `${town}|${day}|pelt`, kind: "pelt", item: pid, n: np, reward: Math.round((35 + np * D.ITEMS[pid].value * 2.2) * pay), town });
    const cold = COLD.has(holdOf(pos));
    if (rnd() < (cold ? 0.9 : 0.3)) out.push({ key: `${town}|${day}|white`, kind: "white", item: "pelt_white", n: 1, reward: Math.round(320 * pay), town });
    else {
      const mk = pick(Object.fromEntries(Object.entries(hab).filter(([k]) => MEAT_FOR[k] && D.ITEMS[MEAT_FOR[k]]))) || "deer", mid = MEAT_FOR[mk], nm = 3 + Math.floor(rnd() * 3);
      out.push({ key: `${town}|${day}|meat`, kind: "meat", item: mid, n: nm, reward: Math.round((25 + nm * Math.max(3, D.ITEMS[mid].value) * 3) * pay), town });
    }
    return out;
  }
  const MAX_B = Infinity;   // [journal] no cap on lodge bounties (owner: jobs unlimited)
  function bTitle(b) {
    if (b.kind === "cull") return `${W("Cull the wolves", "Przetrzebić wilki")} (${b.n})`;
    if (b.kind === "white") return W("A white pelt", "Biała skóra");
    if (b.kind === "meat") return `${W("Meat for the larder", "Mięso do spiżarni")}: ${b.n} × ${nameOf(b.item)}`;
    return `${b.n} × ${nameOf(b.item)}`;
  }
  function bText(b) {
    if (b.kind === "cull") return W("Wolves have been at the sheep. Kill them on the road or follow their tracks.", "Wilki dobierają się do owiec. Zabijaj je na drodze albo idź ich tropem.");
    if (b.kind === "white") return W("A buyer wants a white pelt. White beasts walk the cold north: look for pale tracks there.", "Kupiec chce białej skóry. Białe bestie chodzą po zimnej północy: tam szukaj bladych tropów.");
    if (b.kind === "meat") return W("The innkeeper's larder is empty. Any fresh meat will do.", "Spiżarnia karczmarza jest pusta. Każde świeże mięso się przyda.");
    return W("The tanner is short of hides. Prime ones count too.", "Garbarzowi brakuje skór. Wyborne też się liczą.");
  }
  /* how far along: {have, need} */
  function progress(s, b) {
    const h = st(s);
    if (b.kind === "cull") return { have: Math.min(b.n, Math.max(0, (h.kills.wolf || 0) - (b.base || 0))), need: b.n };
    const pr = primeOf(b.item);
    return { have: Math.min(b.n, count(s, b.item) + (pr ? count(s, pr) : 0)), need: b.n };
  }
  function take(s, key, t = now()) {
    const h = st(s);
    if (h.bnt.some((b) => b.key === key)) return { err: W("You already have that one.", "Już to masz.") };
    if (h.done[key]) return { err: W("You've already done that one today.", "To już dziś zrobione.") };
    const o = offers(s, s.location, t).find((x) => x.key === key);
    if (!o) return { err: W("That bounty is gone.", "Tego zlecenia już nie ma.") };
    h.bnt.push({ ...o, base: o.kind === "cull" ? h.kills.wolf || 0 : 0, t });   // [journal] no time limit on a taken bounty
    return { text: `${W("Bounty taken:", "Zlecenie przyjęte:")} ${bTitle(o)}. ${W("It's in your Journal.", "Masz je w Dzienniku.")}` };
  }
  function handIn(s, key) {
    const h = st(s), b = h.bnt.find((x) => x.key === key);
    if (!b) return { err: W("That bounty is over.", "To zlecenie już się skończyło.") };
    if (!atLodgeOf(s, b)) return { err: `${W("Hand it in at the hunters' lodge in", "Oddaj je w chacie myśliwych:")} ${b.town}.` };   // [journal] the lodge that posted it pays
    const p = progress(s, b);
    if (p.have < p.need) return { err: `${W("Not yet:", "Jeszcze nie:")} ${p.have}/${p.need}.` };
    if (b.kind !== "cull") { const got = takeN(s, b.item, b.n); const pr = primeOf(b.item); if (got < b.n && pr) takeN(s, pr, b.n - got); }
    s.gold = (s.gold || 0) + b.reward;
    h.bnt = h.bnt.filter((x) => x !== b); h.done[key] = today();
    if (typeof JOBSMOD !== "undefined") JOBSMOD.onBounty(s);   // the jobs mod: lodge renown (jobsmod.js)
    try { if (typeof G !== "undefined" && G.useSkill) G.useSkill(s, "Archery", 10); } catch { /* fine */ }
    return { text: `${W("Bounty done:", "Zlecenie wykonane:")} ${bTitle(b)}. +${b.reward} ${W("gold", "złota")}.`, gold: b.reward };
  }
  function drop(s, key) { const h = st(s), n = h.bnt.length; h.bnt = h.bnt.filter((b) => b.key !== key); return h.bnt.length < n ? W("You tear the bounty off your list.", "Skreślasz zlecenie z listy.") : { err: W("That bounty is over.", "To zlecenie już się skończyło.") }; }
  function expire(s, t = now()) {
    const h = st(s), d = today(t);
    for (const b of h.bnt) if (b.due) delete b.due;   // [journal] old saves: bounties taken before keep going, no time-out
    for (const k of Object.keys(h.done)) if (h.done[k] < d - 1) delete h.done[k];
  }

  // ====================================================================== the lodge: selling, the trophy wall
  const SELL_PELT = (id) => /^pelt_/.test(id);
  const SELL_PART = (id) => id === "hm_bone" || id === "hm_fat" || id === "hm_sinew";
  /* what the lodge pays for one: about what it's worth (hunters know a good pelt), more with Furrier */
  function lodgePrice(s, id) {
    const it = D.ITEMS[id]; if (!it) return 0;
    let base = Math.round(it.value * 0.75);
    try { if (typeof G !== "undefined" && G.sellPrice && s.location) base = Math.max(base, G.sellPrice(s, { item: id }, s.location)); } catch { /* fine */ }
    return Math.max(1, Math.round(base * (1 + num(s, "hmprice"))));
  }
  function sellable(s, test) { const m = {}; for (const r of s.inv || []) if (!r.stolen && test(r.item) && D.ITEMS[r.item]) m[r.item] = (m[r.item] || 0) + r.qty; return m; }
  function sellAll(s, which) {
    if (!inTown(s) || s.trip) return { err: W("The hunters' lodge is in town.", "Chata myśliwych jest w mieście.") };
    const m = sellable(s, which === "parts" ? SELL_PART : SELL_PELT);
    let gold = 0, n = 0;
    for (const [id, q] of Object.entries(m)) { const k = takeN(s, id, q); gold += k * lodgePrice(s, id); n += k; }
    if (!n) return { err: W("You have nothing they want.", "Nie masz nic, czego by chcieli.") };
    s.gold = (s.gold || 0) + gold;
    return { text: `${W("You sell", "Sprzedajesz")} ${n} × ${which === "parts" ? W("bones, fat and sinew", "kości, tłuszcz i ścięgna") : W("pelts and hides", "futer i skór")}: +${gold} ${W("gold", "złota")}.`, gold };
  }
  const slots = (s) => 4 + Math.round(num(s, "hmwall"));
  function hang(s, id) {
    const h = st(s);
    if (!TROPHY[id] || !D.ITEMS[id]) return { err: W("That's not a trophy.", "To nie jest trofeum.") };
    if (!inTown(s) || s.trip) return { err: W("Your trophy wall is at any hunters' lodge or in your house.", "Twoja ściana trofeów jest w każdej chacie myśliwych i w twoim domu.") };
    if (h.wall.includes(id)) return { err: W("You already have one of those on the wall.", "Takie już wisi na ścianie.") };
    if (h.wall.length >= slots(s)) return { err: W("Your wall is full. Take one down first.", "Ściana jest pełna. Najpierw coś zdejmij.") };
    if (!takeN(s, id, 1)) return { err: W("You don't have it with you.", "Nie masz go przy sobie.") };
    h.wall.push(id); bust();
    return { text: `${W("You hang it up:", "Wieszasz:")} ${nameOf(id)}. ${W(TROPHY[id][4], TROPHY[id][5])}` };
  }
  function takeDown(s, id) {
    const h = st(s), i = h.wall.indexOf(id);
    if (i < 0) return { err: W("It's not on your wall.", "Tego nie ma na ścianie.") };
    if (!inTown(s) || s.trip) return { err: W("Your trophy wall is at any hunters' lodge or in your house.", "Twoja ściana trofeów jest w każdej chacie myśliwych i w twoim domu.") };
    h.wall.splice(i, 1); G.give(s, id, 1); bust();
    return { text: `${W("You take it down:", "Zdejmujesz:")} ${nameOf(id)}.` };
  }
  /* perkfx.js: the trophy wall and race touches, in the same [key, value, condition] form as perks */
  let cacheK = "", cacheV = [];
  const bust = () => { cacheK = ""; };
  const furOn = (s) => { try { const eq = G.equipment(s); return Object.values(eq || {}).some((r) => r && /^hm_fur_|fur_cloak/.test(String(r.item))); } catch { return false; } };
  function pfx(s) {
    const h = s && s.hmod; if (!h && !(s && s.race)) return [];
    const wall = (h && Array.isArray(h.wall) ? h.wall : []), key = wall.join(",") + "|" + (s.race || "") + "|" + ((s.perks || {}).hm_taxidermist || 0);
    if (key === cacheK) return cacheV;
    const tx = (s.perks || {}).hm_taxidermist && typeof PFX !== "undefined" ? ((PFX.FX.hm_taxidermist || []).find((r) => r[0] === "hmtrophy") || [0, 0])[1] : 0;   // "hmtrophy" read here, not via PFX.num (that would ask this function again)
    const mult = 1 + (+tx || 0), out = [];
    for (const id of wall) for (const [k, v, c] of (TROPHY[id] || [])[3] || []) out.push([k, v * mult, c]);
    if (s.race === "bosmer") out.push(["hmskin", 10, {}]);
    if (s.race === "khajiit") out.push(["hmtrack", 0.5, { fn: () => night() }]);
    if (s.race === "nord") out.push(["svwarm", 0.1, { fn: (s2) => furOn(s2) }]);
    cacheK = key; cacheV = out;
    return out;
  }
  const RACE_LINE = { bosmer: ["Wood Elf: your skinning counts 10 higher.", "Leśny elf: twoje skórowanie liczy się o 10 wyżej."],
    khajiit: ["Khajiit: at night tracks turn up half again as often.", "Khajiit: nocą tropy pojawiają się o połowę częściej."],
    nord: ["Nord: in furs you keep 10% warmer.", "Nord: w futrach jest ci o 10% cieplej."] };

  // ====================================================================== the forge, the cooking pot
  function addCrafting() {
    if (typeof SMITH !== "undefined") {
      if (!SMITH.GROUPS.some(([g]) => g === "furs")) SMITH.GROUPS.push(["furs", "Furs & bone"]);
      Object.assign(SMITH.RECIPES, {
        hm_fur_hood: { group: "furs", mats: [["pelt_wolf", 1], ["hm_sinew", 1]], perk: null },
        hm_fur_coat: { group: "furs", mats: [["pelt_bear", 1], ["pelt_wolf", 1], ["hm_sinew", 2]], perk: null },
        hm_fur_mittens: { group: "furs", mats: [["pelt_fox", 1], ["hm_sinew", 1]], perk: null },
        hm_fur_boots: { group: "furs", mats: [["pelt_deer", 1], ["hm_sinew", 1], ["mat_strips", 1]], perk: null },
        arrow_bone: { group: "furs", mats: [["hm_bone", 2], ["mat_firewood", 1]], perk: null, out: 12 },
        ing_bone_meal: { group: "furs", mats: [["hm_bone", 2]], perk: null },
      });
      if (D.ITEMS.fur_cloak && !SMITH.RECIPES.fur_cloak) SMITH.RECIPES.fur_cloak = { group: "furs", mats: [["pelt_wolf", 2], ["hm_sinew", 1]], perk: null };
      // tanning: a prime pelt gives twice the leather of a normal one
      for (const k of Object.keys(PRIME)) {
        const pid = "pelt_prime_" + k, base = PRIME[k][0]; if (!D.ITEMS[pid] || SMITH.REFINE.some((x) => x[2][0][0] === pid)) continue;
        const row = SMITH.REFINE.find((x) => x[2][0][0] === base);
        SMITH.REFINE.push([row ? row[0] : "mat_leather", 2 * (row ? row[1] : 1), [[pid, 1]], "tan"]);
      }
    }
    if (typeof COOK !== "undefined") {
      const R = {
        hm_pemmican: ["Hunter's Pemmican", [["food_venison", 1], ["hm_fat", 1], ["food_salt", 1]], [["max:stamina", 20, 60], ["regen:stamina", 25, 60]], "+20 stamina for an hour, stamina comes back faster"],
        hm_crackling: ["Goat Crackling", [["food_goat", 1], ["hm_fat", 1]], [["max:health", 20, 30]], "+20 health"],
        hm_bone_soup: ["Bone Broth", [["hm_bone", 2], ["food_salt", 1], ["food_leek", 1]], [["warmth", 1, 30], ["regen:health", 25, 30]], "Warms you; snow slows you half as much and health comes back faster"],
      };
      for (const [id, rc] of Object.entries(R)) if (!COOK.RECIPES[id]) {
        COOK.RECIPES[id] = rc;
        D.ITEMS["dish_" + id] = { name: rc[0], slot: "food", value: 20 + rc[2].length * 10, weight: 0.5, dish: id, desc: rc[3] };
      }
    }
    if (D.SHOP_STOCK && D.SHOP_STOCK.blacksmith && !D.SHOP_STOCK.blacksmith.includes("arrow_bone")) D.SHOP_STOCK.blacksmith.push("arrow_bone");
  }

  // ====================================================================== the screens
  const glyph = { hoof: "", paw: "", bigpaw: "", hop: "", drag: "" };
  /* the Area tab out in the wilds: fresh tracks with Follow, or "Look for tracks" */
  function wildHTML(s, esc = esc0) {
    if (!s || s.dungeon || inTown(s) || (s.trip && s.trip.status) || !tracksOn(s)) return "";
    const tr = trail(s), h = st(s);
    let body;
    if (tr) {
      const sd = storyOf(tr), sign = sd && sd.sign ? W(...sd.sign) : W(...SIGN[PRINT[tr.id] || "paw"]), d = dirOf(tr.ang);
      const mins = Math.max(1, Math.round((tr.until - now()) / 60));
      body = `<div class="item hm-track${tr.white ? " white" : ""}"><div class="t">${glyph[PRINT[tr.id]] || ""} <b>${esc(tName(tr))}</b>
        <span>${esc(tr.white ? W("Pale hairs on a branch, and prints in the snow", "Blade włosy na gałęzi i ślady w śniegu") : sign)} · ${esc(W("heading", "na"))} ${esc(W(...d))} · ${esc(W("fresh for", "świeże jeszcze"))} ${mins} min</span></div>
        <button class="btn sm pri" data-act="hmact" data-id="follow">${esc(W("Follow", "Idź tropem"))}</button></div>`;
    } else {
      body = `<div class="item"><div class="t"> ${esc(W("Tracks", "Tropy"))}<span>${esc(W("No fresh tracks yet. They turn up near you in the wilds, and show on your map.", "Na razie brak świeżych tropów. Pojawiają się koło ciebie w dziczy i widać je na mapie."))}</span></div>
        <button class="btn sm" data-act="hmact" data-id="look">${esc(W("Look", "Szukaj"))}</button></div>`;
    }
    return `<div class="panel hm-wild"><h2>${esc(W("Tracking", "Tropienie"))}</h2>${body}<p class="sub">${esc(W("Your skinning", "Twoje skórowanie"))}: <b>${skinScore(s)}</b> · ${esc(W("animals skinned", "oskórowane zwierzęta"))}: ${h.skins}</p></div>`;
  }
  function bountyRow(s, b, esc, mine) {
    const p = mine ? progress(s, b) : null, done = p && p.have >= p.need;
    const btn = mine ? (done && atLodgeOf(s, b) ? `<button class="btn sm pri" data-act="hmact" data-id="hand" data-c="${esc(b.key)}">${esc(W("Hand in", "Oddaj"))}</button>` : done ? `<span class="hm-prog jr-ready">${esc(W("Ready: back to", "Gotowe: wróć do"))} ${esc(b.town)}</span>` : `<span class="hm-prog">${p.have}/${p.need}</span>`)
      : st(s).done[b.key] ? `<span class="hm-prog">✓</span>` : `<button class="btn sm" data-act="hmact" data-id="take" data-c="${esc(b.key)}">${esc(W("Take", "Weź"))}</button>`;
    return `<div class="item hm-bounty"><div class="t"><b>${esc(bTitle(b))}</b><span>${esc(bText(b))}</span><span> <b class="gold">${b.reward}</b> ${esc(W("gold", "złota"))}${mine && b.town !== s.location ? ` · ${esc(W("from", "z"))} ${esc(b.town)}` : ""}</span></div>${btn}</div>`;
  }
  /* your trophy wall: at any hunters' lodge, and in your own house (ui.js home section) */
  function wallHTML(s, esc = esc0) {
    const h = st(s), wall = h.wall, inPack = Object.keys(TROPHY).filter((id) => count(s, id) > 0 && !wall.includes(id));
    return `<h3> ${esc(W("Trophy wall", "Ściana trofeów"))} (${wall.length}/${slots(s)})</h3>
      ${wall.map((id) => `<div class="item hm-trophy"><div class="t"><b>${esc(nameOf(id))}</b><span>${esc(W(TROPHY[id][4], TROPHY[id][5]))}</span></div><button class="btn sm" data-act="hmact" data-id="down" data-c="${id}">${esc(W("Take down", "Zdejmij"))}</button></div>`).join("")}
      ${inPack.map((id) => `<div class="item hm-trophy"><div class="t">${esc(nameOf(id))}<span>${esc(W(TROPHY[id][4], TROPHY[id][5]))}</span></div><button class="btn sm pri" data-act="hmact" data-id="hang" data-c="${id}" ${wall.length >= slots(s) ? "disabled" : ""}>${esc(W("Hang it", "Powieś"))}</button></div>`).join("")}
      ${!wall.length && !inPack.length ? `<p class="sub">${esc(W("Heads, antlers, horns and tails you bring back from a hunt go here.", "Tu trafiają łby, poroża, rogi i ogony przyniesione z polowania."))}</p>` : ""}`;
  }
  /* the town section: bounty board, pelt buyer, trophy wall */
  function townHTML(s, esc = esc0) {
    const h = st(s), l = s.location;
    h.lv = 1;   // [pacing] you've been to a hunters' lodge
    const mine = h.bnt, offer = offers(s, l).filter((o) => !mine.some((b) => b.key === o.key));
    const url = (typeof ARTFALL !== "undefined" && ARTFALL.url("hm-lodge")) || "road-hunters.webp";   // the hunters on the road (real painting); ARTFALL picks it once loaded
    const pelts = sellable(s, SELL_PELT), parts = sellable(s, SELL_PART);
    const sum = (m) => Object.entries(m).reduce((a, [id, q]) => a + q * lodgePrice(s, id), 0), cnt = (m) => Object.values(m).reduce((a, q) => a + q, 0);
    const note = W("Hunters swap stories here. Take a bounty off the board, sell your pelts for a fair price, and hang your best trophies on your wall: each one gives a small bonus.",
      "Tu myśliwi wymieniają się opowieściami. Weź zlecenie z tablicy, sprzedaj futra po uczciwej cenie i powieś najlepsze trofea na swojej ścianie: każde daje mały bonus.");
    const body = `${url ? `<div class="hm-banner"><img src="${url}" alt=""></div>` : ""}
      ${mine.length ? `<h3>${esc(W("Your bounties", "Twoje zlecenia"))}</h3>${mine.map((b) => bountyRow(s, b, esc, true)).join("")}` : ""}
      <h3> ${esc(W("Bounty board", "Tablica zleceń"))}</h3>${offer.length ? offer.map((b) => bountyRow(s, b, esc, false)).join("") : `<p class="sub">${esc(W("Nothing new today.", "Dziś nic nowego."))}</p>`}
      <h3> ${esc(W("Sell to the hunters", "Sprzedaj myśliwym"))}</h3>
      <div class="item"><div class="t">${esc(W("Pelts and hides", "Futra i skóry"))}<span>${cnt(pelts)} · ${sum(pelts)} ${esc(W("gold", "złota"))}</span></div><button class="btn sm" data-act="hmact" data-id="sellp" ${cnt(pelts) ? "" : "disabled"}>${esc(W("Sell all", "Sprzedaj"))}</button></div>
      <div class="item"><div class="t">${esc(W("Bones, fat and sinew", "Kości, tłuszcz i ścięgna"))}<span>${cnt(parts)} · ${sum(parts)} ${esc(W("gold", "złota"))}</span></div><button class="btn sm" data-act="hmact" data-id="sellb" ${cnt(parts) ? "" : "disabled"}>${esc(W("Sell all", "Sprzedaj"))}</button></div>
      ${wallHTML(s, esc)}${typeof JOBSMOD !== "undefined" ? JOBSMOD.hunterHTML(s, esc) : ""}
      <p class="sub">${esc(W("Your skinning", "Twoje skórowanie"))}: <b>${skinScore(s)}</b>${RACE_LINE[s.race] ? ` · ${esc(W(...RACE_LINE[s.race]))}` : ""}</p>`;
    return { note, body };
  }
  const sections = (l) => (l && typeof TOWNS !== "undefined" && TOWNS.isTown(l) ? ["hmlodge"] : []);
  const names = () => ({ hmlodge: " " + W("Hunters' lodge", "Chata myśliwych") });
  /* ui.js data-act="hmact": -> {text} | {err} | {go} */
  function act(s, id, c) {
    if (id === "look") return look(s);
    if (id === "follow") return follow(s);
    if (id === "take") return take(s, c);
    if (id === "hand") return handIn(s, c);
    if (id === "sellp") return sellAll(s, "pelts");
    if (id === "sellb") return sellAll(s, "parts");
    if (id === "hang") return hang(s, c);
    if (id === "down") return takeDown(s, c);
    return { err: W("Nothing to do.", "Nic do zrobienia.") };
  }

  // ====================================================================== the map: prints near you, leading off along the trail
  let ctx = null;
  function mount(c) { ctx = c; }
  function drawPrint(g, kind, x, y, a, k, alpha) {
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.globalAlpha = alpha; g.fillStyle = "#3a2414";
    if (kind === "hoof") { for (const dx of [-1.6, 1.6]) { g.beginPath(); g.ellipse(dx * k, 0, 1.2 * k, 2.4 * k, 0, 0, 7); g.fill(); } }
    else if (kind === "hop") { g.beginPath(); g.ellipse(0, 0, 1 * k, 2.6 * k, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-2.4 * k, 2 * k, 1 * k, 0, 7); g.arc(2.4 * k, 2 * k, 1 * k, 0, 7); g.fill(); }
    else if (kind === "drag") { g.fillRect(-3 * k, -3 * k, 6 * k, 6 * k); }
    else { const b = kind === "bigpaw" ? 1.5 : 1; g.beginPath(); g.ellipse(0, 1.2 * k * b, 2 * k * b, 1.6 * k * b, 0, 0, 7); g.fill(); for (const dx of [-2, -0.7, 0.7, 2]) { g.beginPath(); g.arc(dx * k * b, -1.6 * k * b - (Math.abs(dx) < 1 ? 0.6 * k * b : 0), 0.75 * k * b, 0, 7); g.fill(); } }
    g.restore();
  }
  function drawMap(g, P, sc, t, rm, s) {
    s = s || (ctx && ctx.S && ctx.S()); if (!s || !s.hmod) return;
    const tr = trail(s); if (!tr) return;
    const [x0, y0] = P([tr.x, tr.y]), [x1, y1] = P([tr.tx, tr.ty]), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
    const kind = PRINT[tr.id] || "paw", k = 1.6 * (sc || 1), n = Math.max(4, Math.min(12, Math.round(L / (9 * k)))), pu = rm ? 0.5 : (Math.sin((t || 0) * 2.5) + 1) / 2;
    for (let i = 0; i < n; i++) {
      const f = 0.08 + 0.62 * i / n, side = (i % 2 ? 1 : -1) * 2.4 * k;
      drawPrint(g, kind, x0 + dx * f - Math.sin(a) * side, y0 + dy * f + Math.cos(a) * side, a, k, Math.max(0.15, (0.9 - f) * (0.75 + 0.25 * pu)));
    }
    g.save(); g.font = `bold ${Math.round(10 * (sc || 1))}px serif`; g.textAlign = "center"; g.fillStyle = tr.white ? "rgba(240,240,250,0.95)" : "rgba(40,24,12,0.9)";
    g.fillText(tName(tr), x0 + dx * 0.35, y0 + dy * 0.35 - 8 * (sc || 1)); g.restore();
  }

  // ====================================================================== the Journal (npctasks.js)
  function hookTasks() {
    if (typeof NPCTASKS === "undefined") return;
    NPCTASKS.register("hmbounty", (S) => st(S).bnt.map((b) => {
      const p = progress(S, b), atLodge = atLodgeOf(S, b);
      return { key: `hmb:${b.key}`, title: bTitle(b), giver: W("The hunters' lodge", "Chata myśliwych"), giverPic: () => "", from: b.town,
        objective: b.kind === "cull" ? `${W("Kill wolves:", "Zabij wilki:")} ${p.have}/${p.need}. ${W("Then hand it in at the hunters' lodge in", "Potem oddaj zlecenie w chacie myśliwych:")} ${b.town}.`
          : `${W("Bring", "Przynieś")} ${b.n} × ${nameOf(b.item)} ${W("to the hunters' lodge in", "do chaty myśliwych:")} ${b.town}.`,
        text: bText(b), prog: p, due: null, ready: p.have >= p.need, giverAt: b.town, reward: `${b.reward} ${W("gold", "złota")}`, place: null, tab: "active", cat: "Jobs",
        abandon: (s2) => drop(s2, b.key),
        act: atLodge && p.have >= p.need ? { label: W("Hand it in", "Oddaj"), run: (s2) => handIn(s2, b.key).text || "" } : null };
    }));
  }

  // ====================================================================== wiring
  function init() { addItems(); addCrafting(); hookTasks(); }
  init();
  return { CARCASS, PRIME, TROPHY, FUR, PRINT, PAIRS, GAP, LIFE, LOOK_GAP, MAX_B, W, st, carcassOf, owns, skinScore, gradeChances, grade, byproducts, onSkin, fightCarcass,
    pickAnimal, trailEnd, spawn, trail, tick, addStory, storyFor, STORY, look, follow, mark, found, offers, progress, take, handIn, drop, expire, lodgePrice, sellAll, slots, hang, takeDown, pfx,
    wildHTML, townHTML, wallHTML, sections, names, act, mount, drawMap, primeOf, canTrack };
})();
if (typeof module !== "undefined") module.exports = HUNTMOD;
