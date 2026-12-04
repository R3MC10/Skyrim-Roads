/* Fishing mini-game. [OURS rules; fish names from Skyrim's fishing update]
   Remigiusz: "There should be mini games everywhere." Replaces the old one-tap needle (cooking.js keeps the fish, recipes
   and the old bite/reel helpers; this file owns the game you play).
   - Cast: a power meter swings; tap to cast. A long cast reaches deeper water where rare fish swim.
   - Wait: the float bobs, small nibbles make it twitch. When it goes right under, tap to set the hook. Too soon scares it.
   - Reel: hold to reel in. The line's tension climbs while you reel and drops when you let go. Keep the needle in the safe
     band: over the top the line snaps, too slack for too long and the fish throws the hook. Fish make runs (they pull
     hard for a moment); ease off and let them tire.
   - What bites depends on the water (river, lake, sea), the hold (Arctic Char in the cold north, Brook Bass in the green
     south), the time (Glass Catfish and Vampire Fish at night) and the weather (Goldfish only in the rain).
   - Rods come in three tiers (general store, then the forge's Tools tab): a wider safe band, a stronger line, more rare bites.
   - Cleaning a catch sometimes gives alchemy ingredients (Salmon Roe, pearls, Slaughterfish Eggs). Fish cook and sell.
   Perks: Angler, Line Sense, Deep Waters (Alchemy, the gathering side). */
const FISHGAME = (() => {
  const DOM = typeof document !== "undefined";
  const perk = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const L = (x) => { try { if (typeof I18N !== "undefined" && I18N.lang() === "pl") return I18N.tr(x) ?? x; } catch { /* no translator */ } return x; };
  const sfx = (n) => { try { if (typeof SOUND !== "undefined") SOUND.fx(n); } catch { /* no audio */ } };
  const buzz = (p) => { try { if (DOM && navigator.vibrate) navigator.vibrate(p); } catch { /* not allowed */ } };

  // ====================================================================== rods
  // tier, wider safe band, line strength (tension climbs slower), more rare bites
  const RODS = {
    fishing_rod: { tier: 1, band: 0, line: 1, rare: 0 },
    rod_fine: { tier: 2, band: 0.15, line: 1.15, rare: 0.3 },
    rod_master: { tier: 3, band: 0.3, line: 1.3, rare: 0.6 },
  };
  Object.assign(D.ITEMS, {
    rod_fine: { name: "Fine Fishing Rod", slot: "misc", weight: 3, value: 120, desc: "Fishing: a wider safe band, a stronger line and more rare bites." },
    rod_master: { name: "Master Angler's Rod", slot: "misc", weight: 3, value: 400, desc: "Fishing: a much wider safe band, the strongest line, and rare fish bite far more often." },
  });
  if (D.ITEMS.fishing_rod && !D.ITEMS.fishing_rod.desc) D.ITEMS.fishing_rod.desc = "Fishing: cast near a river, lake or the sea.";
  if (!D.SHOP_STOCK.general.includes("rod_fine")) D.SHOP_STOCK.general.push("rod_fine");
  /* the best rod in the pack */
  function rodOf(s) {
    let best = null;
    for (const r of s.inv || []) { const R = RODS[r.item]; if (R && (!best || R.tier > best.tier)) best = { id: r.item, ...R, name: D.ITEMS[r.item].name }; }
    return best;
  }

  // ====================================================================== fish
  const COLD = ["Winterhold", "The Pale", "Solstheim"];
  const WARM = ["Falkreath", "The Rift", "Whiterun", "Eastmarch", "Hjaalmarch", "The Reach"];
  // id: [name, value, weight, {river, lake, sea: bite weight}, opts]
  //   opts: str 1-5 (how hard it fights), rare, time "day"|"night", holds (only there), cold (only cold holds),
  //         wx {weather id: weight ×}, wxOnly (only in that weather), holdX {hold: ×}, gut [[ingredient, chance]]
  const NEW = {
    fish_char: ["Arctic Char", 15, 0.3, { river: 14, lake: 14, sea: 10 }, { str: 3, cold: 1 }],
    fish_grayling: ["Arctic Grayling", 25, 0.3, { river: 8 }, { str: 3, cold: 1, rare: 1 }],
    fish_brookbass: ["Brook Bass", 12, 0.3, { river: 14, lake: 8 }, { str: 2, holds: WARM, time: "day" }],
    fish_carp: ["Carp", 8, 0.4, { lake: 20, river: 4 }, { str: 2 }],
    fish_sunfish: ["Pygmy Sunfish", 6, 0.1, { lake: 12, river: 6 }, { str: 1, holds: ["Eastmarch", "The Rift", "Hjaalmarch"], time: "day" }],
    fish_glasscat: ["Glass Catfish", 40, 0.3, { lake: 5, river: 3 }, { str: 3, rare: 1, time: "night" }],
    fish_vampire: ["Vampire Fish", 45, 0.3, { river: 3, lake: 4 }, { str: 4, rare: 1, time: "night", holdX: { Hjaalmarch: 2 }, wx: { fog: 2, storm: 2 } }],
    fish_pearlfish: ["Pearlfish", 25, 0.3, { sea: 8 }, { str: 2, gut: [["ing_small_pearl", 0.5], ["ing_pearl", 0.15]] }],
    fish_glassfish: ["Glassfish", 35, 0.3, { sea: 5 }, { str: 3, rare: 1, cold: 1 }],
    fish_lyretail: ["Lyretail Anthias", 35, 0.2, { sea: 4 }, { str: 2, rare: 1, time: "day" }],
    fish_pogfish: ["Pogfish", 30, 0.4, { lake: 4, river: 2 }, { str: 3, rare: 1, wx: { rain: 2.5, storm: 2 } }],
    fish_goldfish: ["Goldfish", 120, 0.2, { river: 0.8, lake: 0.8, sea: 0.8 }, { str: 5, rare: 1, wxOnly: ["rain", "storm"] }],
  };
  // the fish cooking.js already had: how they bite here
  const OLD = {
    fish_salmon: [{ river: 30, sea: 12 }, { str: 2, gut: [["ing_salmon_roe", 0.35]] }],
    fish_betty: [{ river: 16 }, { str: 1 }],
    fish_perch: [{ river: 16, lake: 18 }, { str: 2 }],
    fish_histcarp: [{ lake: 26 }, { str: 2 }],
    fish_spadetail: [{ lake: 10 }, { str: 3, rare: 1 }],
    fish_longfin: [{ sea: 26 }, { str: 3 }],
    fish_slaughterfish: [{ river: 7, lake: 9, sea: 12 }, { str: 4, gut: [["ing_slaughterfish_egg", 0.4]] }],
    fish_mudcrab: [{ river: 5, lake: 6, sea: 12 }, { str: 1, gut: [["ing_mudcrab", 0.5]] }],
  };
  const FISH = {};
  for (const [id, [w, o]] of Object.entries(OLD)) FISH[id] = { id, w, ...o };
  for (const [id, [name, value, weight, w, o]] of Object.entries(NEW)) {
    FISH[id] = { id, w, ...o };
    if (!D.ITEMS[id]) D.ITEMS[id] = { name, slot: "food", value, weight, raw: true };
    if (typeof COOK !== "undefined" && !COOK.FISH.includes(id)) COOK.FISH.push(id);   // counts as "any fish" in recipes
  }
  // [Skyrim] Slaughterfish Egg, an alchemy ingredient
  if (typeof TOWNS !== "undefined" && TOWNS.INGREDIENT_FX && !TOWNS.INGREDIENT_FX.ing_slaughterfish_egg) {
    TOWNS.INGREDIENT_FX.ing_slaughterfish_egg = ["Slaughterfish Egg", ["Resist Poison", "Fortify Sneak", "Lingering Damage Health", "Fortify Stamina"], 3, 0.2];
    D.ITEMS.ing_slaughterfish_egg = { name: "Slaughterfish Egg", slot: "ingredient", weight: 0.2, value: 3 };
  }

  // ====================================================================== the rules (pure, tested in Node)
  const nowS = () => Date.now() / 1000;
  /* seeded rolls: a cast is decided by shared things (the water, the hold, the weather, the in-game hour, which cast of the sitting
     it is), so friends fishing side by side get the same fish, bite and fight on every phone */
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = typeof seed === "number" ? seed >>> 0 : hash(String(seed)); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const HOUR = () => 3600 / ((typeof G !== "undefined" && G.GAME_SPEED) || 12);
  function castSeed(ctx, n = 0, t = (typeof G !== "undefined" ? G.now() : nowS())) {
    return ["fish", ctx.water || "", ctx.hold || "", ctx.wx || "", ctx.night ? 1 : 0, Math.floor(t / HOUR()), Math.round((ctx.cast || 0.5) * 4), n].join("|");
  }
  /* where and when you're fishing */
  function context(s, pos, t = nowS()) {
    const water = typeof COOK !== "undefined" ? COOK.waterNear(pos) : null;
    let hold = "", wx = "clear", night = false;
    try { hold = G.holdAt(pos); } catch { /* no map */ }
    try { night = G.isNight(t); } catch { /* no clock */ }
    try { if (typeof WEVENTS !== "undefined") wx = WEVENTS.weather(pos, t).id; } catch { /* fine */ }
    return { water, hold, night, wx, cast: 0.5 };
  }
  /* can you fish here: {err} or {water} */
  function canFish(s, pos) {
    if (s.trip?.status === "travel" || s.trip?.status === "encounter") return { err: "Stop walking first." };
    if (s.dungeon) return { err: "No fishing in a dungeon." };
    const w = typeof COOK !== "undefined" ? COOK.waterNear(pos) : null;
    if (!w) return { err: "There's no water close enough. Try a town by a lake, river or the sea." };
    if (!rodOf(s)) return { err: "You need a fishing rod. General stores sell them." };
    return { water: w };
  }
  /* the weight of each fish biting here: [[id, weight]] */
  function table(s, ctx) {
    const rod = rodOf(s) || RODS.fishing_rod, out = [];
    const rareX = (1 + rod.rare + perk(s, "fishrare")) * (ctx.wx === "rain" || ctx.wx === "storm" ? 1.5 : 1) * (1 + Math.max(0, (ctx.cast ?? 0.5) - 0.6) * 1.5);
    for (const f of Object.values(FISH)) {
      let w = f.w[ctx.water] || 0;
      if (!w) continue;
      if (f.holds && !f.holds.includes(ctx.hold)) continue;
      if (f.cold && !COLD.includes(ctx.hold)) continue;
      if (f.wxOnly && !f.wxOnly.includes(ctx.wx)) continue;
      if (f.time === "day" && ctx.night) w *= 0.15;
      if (f.time === "night" && !ctx.night) w *= ctx.wx === "fog" || ctx.wx === "storm" ? 0.3 : 0;
      if (f.holdX?.[ctx.hold]) w *= f.holdX[ctx.hold];
      if (f.wx?.[ctx.wx]) w *= f.wx[ctx.wx];
      if (f.rare) w *= rareX;
      if (w > 0) out.push([f.id, w]);
    }
    return out;
  }
  function roll(s, ctx, rnd = Math.random) {
    const list = table(s, ctx), tot = list.reduce((a, [, w]) => a + w, 0);
    let r = rnd() * tot;
    for (const [id, w] of list) if ((r -= w) < 0) return id;
    return list.length ? list[list.length - 1][0] : "fish_salmon";
  }
  /* how long until the real bite, and how many nibbles before it (seconds) */
  function waitFor(ctx, rnd = Math.random) {
    const k = ctx.wx === "rain" || ctx.wx === "storm" ? 0.7 : ctx.wx === "snow" || ctx.wx === "blizzard" ? 1.3 : 1;
    const at = (2.2 + rnd() * 3.6) * k * (1 + Math.max(0, (ctx.cast ?? 0.5) - 0.6));
    const nib = [];
    for (let k2 = 0, n = Math.floor(rnd() * 3); k2 < n; k2++) nib.push(0.6 + rnd() * Math.max(0.2, at - 1.4));
    return { at, nib: nib.sort((a, b) => a - b) };
  }
  const BITE = 0.9;   // seconds the float stays under
  const ease = () => (typeof A11Y !== "undefined" ? A11Y : { timingEase: () => 1, zoneEase: () => 1 });   // Settings: Easy timing (access.js)
  const biteWindow = (s) => BITE * (1 + perk(s, "fishbite")) * ease().timingEase();
  /* a fresh fight on the line */
  function hook(s, id, rnd = Math.random) {
    const f = FISH[id] || { str: 2 }, rod = rodOf(s) || RODS.fishing_rod, str = f.str || 2;
    const hw = Math.max(0.08, (0.17 - str * 0.012) * (1 + rod.band + perk(s, "fishband"))) * ease().zoneEase();   // Easy timing: a wider safe band
    const c = 0.56;
    return { id, str, line: rod.line, band: [Math.max(0.12, c - hw), Math.min(0.94, c + hw)], tension: 0.3, dist: 1, stam: 1, slack: 0,
      slackMax: 1.6 * (1 + perk(s, "fishslack")) * ease().timingEase(), tire: 1 + perk(s, "fishtire"), run: 0, runIn: 1 + rnd() * 1.5, t: 0, over: null, rnd };
  }
  /* one step of the fight: holding = reeling in. Sets g.over to "landed" | "snap" | "slip" */
  function step(g, holding, dt) {
    if (g.over) return g;
    g.t += dt;
    if (g.run > 0) g.run -= dt;
    else if ((g.runIn -= dt) <= 0) { g.run = (0.5 + g.rnd() * 0.9) * (0.6 + g.str / 5) * (0.5 + 0.5 * g.stam); g.runIn = 1.2 + g.rnd() * 2.4; }
    const running = g.run > 0, pull = (0.22 + 0.12 * g.str) * (running ? 2 : 0.55) * (0.35 + 0.65 * g.stam);
    if (holding) {
      g.tension += (0.3 + pull * 0.55) * dt / g.line;
      g.dist -= Math.max(0.02, 0.2 - pull * (running ? 0.2 : 0.1)) * dt;
    } else {
      g.tension -= (0.5 - pull * 0.3) * dt;
      g.dist = Math.min(1.25, g.dist + pull * 0.05 * dt);
    }
    g.tension = Math.max(0, g.tension);
    const [lo, hi] = g.band;
    if (g.tension >= 1) { g.over = "snap"; return g; }
    if (g.tension < lo) { g.slack += dt; if (g.slack > g.slackMax) { g.over = "slip"; return g; } }
    else { g.slack = Math.max(0, g.slack - dt * 2); g.stam = Math.max(0, g.stam - 0.05 * g.tire * dt * (holding ? 1.4 : 1) * (g.tension > hi ? 2 : 1)); }
    if (g.dist <= 0) g.over = "landed";
    else if (g.t > 60) g.over = "slip";
    return g;
  }
  /* what cleaning the catch gives */
  function gut(s, id, rnd = Math.random) {
    const got = [], k = 1 + perk(s, "fishgut");
    for (const [ing, ch] of FISH[id]?.gut || []) if (D.ITEMS[ing] && rnd() < Math.min(0.95, ch * k)) got.push(ing);
    const water = Object.keys(FISH[id]?.w || {});
    if (water.length === 1 && water[0] === "sea" && D.ITEMS.ing_small_pearl && rnd() < 0.04 * k) got.push("ing_small_pearl");
    return got;
  }
  /* land it: into the pack */
  function land(s, id, rnd = Math.random) {
    G.give(s, id);
    const extra = gut(s, id, rnd);
    for (const i of extra) G.give(s, i);
    s.stats = { ...(s.stats || {}), fish: ((s.stats || {}).fish || 0) + 1 };
    s.fishLog = { ...(s.fishLog || {}), [id]: ((s.fishLog || {})[id] || 0) + 1 };
    const nm = D.ITEMS[id].name, first = s.fishLog[id] === 1;
    return { item: id, extra, first, text: `You land it: ${nm}!` + (extra.length ? ` Cleaning it gives you ${extra.map((i) => D.ITEMS[i].name).join(" and ")}.` : "") + (first ? " First of its kind for you." : "") };
  }
  const isRare = (id) => !!FISH[id]?.rare;

  // ====================================================================== the screen (mg_wild.js on the shared core)
  /* [mgacts] Nothing is timed: read the water and cast with aim (land the lure where the fish lies: upstream of it in a
     river, just beyond it on a lake, on the swell at sea; the wind pushes long casts), then play the line round by round
     against the fish's runs (rod angle against the run, crank turns, Pull). The fish that bites is rolled from the same
     table as before (table / roll), with the lie you hit standing in for the old cast power: a deep pool brings rare fish.
     The fish's fight numbers come from hook() (rod, Angler, Easy timing). The result card offers Cast again / Done. */
  const W = 640, H = 360;
  let st = null;
  const WATER = { river: "A river", lake: "A lake", sea: "The Sea of Ghosts" };
  /* open the game. done() runs when the player closes it */
  function play(s, pos, opts = {}) {
    if (!DOM) return;
    const c = canFish(s, pos);
    if (c.err) return c.err;
    close();
    if (typeof MGCORE === "undefined" || typeof MGWILD === "undefined" || !MGWILD.fish) return "The fishing game isn't ready. Try again.";
    const ctx = context(s, pos), rod = rodOf(s);
    st = { s, pos, ctx, rod, phase: "cast", opts, caught: 0, casts: 0, result: null, g: null };
    one();
    return "";
  }
  function one() {
    const S = st; if (!S) return;
    if (S.key) { removeEventListener("keydown", S.key); S.key = null; }
    S.phase = "cast"; S.result = null;
    const seed = S.seed = castSeed(S.ctx, S.casts = (S.casts || 0) + 1);
    let windStr = 0; try { windStr = /storm|blizzard/.test(S.ctx.wx) ? 3 : /rain|snow/.test(S.ctx.wx) ? 2 : 1; } catch (e) { windStr = 1; }
    const roll1 = (castQ, lie) => {
      const c2 = { ...S.ctx, cast: castQ }, id = roll(S.s, c2, rng(seed + "|fish|" + lie)), h = hook(S.s, id, rng(seed + "|hook"));
      S.fish = id; S.g = h;
      if (typeof FISHART !== "undefined") try { FISHART.warm(id); } catch (e) { /* fine */ }
      return { id, str: h.str, line: h.line, band: h.band, tire: h.tire, slackR: 1 + (perk(S.s, "fishslack") > 0 ? 1 : 0) };
    };
    const wxName = typeof WEVENTS !== "undefined" ? (() => { try { return WEVENTS.weather(S.pos).name; } catch { return ""; } })() : "";
    S.run = MGCORE.play(MGWILD.fish, document.body, { water: S.ctx.water, windStr, roll: roll1, bite: perk(S.s, "fishbite") }, {
      rnd: rng(seed + "|water"), hold: false, leave: true, cls: "mcg-ov mga-ov mgw-ov mgw-fishov", label: [L(WATER[S.ctx.water] || "Water"), S.ctx.hold, wxName].filter(Boolean).join(" · "),
      labelOf: (r) => (r.auto ? "" : r.answer && r.answer.over === "landed" ? "Landed!" : r.answer && r.answer.over === "snap" ? "Snap!" : "Gone"),
    });
    S.run.then((r) => {
      if (st !== S) return;
      if (!r || r.cancelled) return finish();
      let over = r.answer && r.answer.over;
      if (r.auto) { if (!S.fish) roll1(0.5, "auto"); over = rng(seed + "|auto")() < 0.8 ? "landed" : "slip"; }   // Auto: an average angler lands four in five
      if (over === "landed") {
        const res = land(S.s, S.fish, rng(seed + "|land")); S.caught++; S.landed = res.item;
        sfx("coin"); buzz([20, 30, 60]);
        if (typeof GUIDE !== "undefined") try { GUIDE.mark(S.s, "fish"); } catch { /* fine */ }
        S.opts.onCatch?.(res);
        end(res.text, res);
      } else if (over === "snap") { sfx("miss"); end(["Snap! The line breaks.", "Too tight: the line parts with a crack."][hash(seed) % 2]); }
      else end(["The line goes slack. It threw the hook.", "A flick of the tail and it's gone."][hash(seed) % 2]);
    });
  }
  function end(text, ok) {
    const S = st; if (!S) return;
    S.result = ok || null; S.msg = text; S.phase = "done";
    document.querySelector("#fishgame")?.remove();
    const el = document.createElement("div");
    el.id = "fishgame"; el.className = "craftgame fhgame";
    const pic = ok?.item && typeof FISHART !== "undefined" && FISHART.SPR && FISHART.SPR[ok.item] && typeof ASSETS !== "undefined" ? ASSETS.url("fish-" + FISHART.SPR[ok.item][0]) : "";
    el.innerHTML = `<div class="cgcard fhcard" role="dialog" aria-label="${esc(L("Fishing"))}"><h3>\uE146 ${esc(L("Fishing"))}</h3>
      ${pic ? `<img class="fhpic" src="${pic}" alt="" style="filter:${FISHART.SPR[ok.item][1] || "none"}">` : ""}<p class="fhmsg" id="fhmsg" aria-live="polite">${esc(L(text))}</p>
      <div class="cgrow"><button class="btn pri fhbig" id="fhbtn">${esc(L("Cast again"))}</button><button class="btn" id="fhdone">${esc(L("Done"))}</button></div></div>`;
    document.body.appendChild(el);
    if (ok?.item && typeof RTIP !== "undefined") { const m = el.querySelector("#fhmsg"); if (m) m.insertAdjacentHTML("beforeend", RTIP.strip(0, [[ok.item, 1], ...(ok.extra || []).map((i) => [i, 1])], { size: 30, cls: "fh-got" })); }
    el.querySelector("#fhbtn").onclick = () => { el.remove(); one(); };
    el.querySelector("#fhdone").onclick = () => finish();
    S.key = (e) => { if (e.code === "Escape") { e.preventDefault(); finish(); } else if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); removeEventListener("keydown", S.key); el.remove(); one(); } };
    addEventListener("keydown", S.key);
  }
  function finish() {
    if (!st) return;
    const S = st; close();
    S.opts.onClose?.({ caught: S.caught });
  }
  function close() {
    const S = st; st = null;
    if (S?.run && S.phase !== "done") try { S.run.cancel("close"); } catch (e) { /* gone */ }
    if (S?.key && DOM) removeEventListener("keydown", S.key);
    if (DOM) document.querySelector("#fishgame")?.remove();
  }
  return { hash, rng, castSeed, RODS, FISH, COLD, WARM, BITE, rodOf, context, canFish, table, roll, waitFor, biteWindow, hook, step, gut, land, isRare, play, close, state: () => st };
})();
if (typeof module !== "undefined") module.exports = FISHGAME;
