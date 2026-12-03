/* ARTFALL: keep the real art. [OURS]
   Standing rule (Remigiusz, 2 Dec 2026): "Keep the art we had and only make placeholder art where it is missing."
   Many new screens list a picture in ARTTODO that hasn't been painted yet. When the game already has a real
   painting that fits (a dungeon room, a town, a biome, a raid, a painted icon…), show that painting instead of the
   code-drawn placeholder. The code-drawn placeholder is only the last fallback.

   ARTFALL.keys(key)      → the asset keys to try for a placeholder key, best first (its own file first)
   ARTFALL.img(key)       → a loaded Image of the first real picture, or null (asks for the files the first time)
   ARTFALL.url(key)       → the URL of that picture, or ""
   ARTFALL.real(key)      → the asset key that's showing, or null
   ARTFALL.npc(key, name, extra) → an NPCART person ({ name, race, sex, role }) for a portrait key, or null (creatures)
   ARTFALL.MAP            → the fallback table (tests/test_artkeep.js checks every target file exists) */
const ARTFALL = (() => {
  /* placeholder key → real paintings in game/ (first that loads wins) */
  const MAP = {
    // escape intro (introart.js)
    "intro-cart": ["road-roadside-caravan"], "intro-dragon": ["raid-dragon"], "intro-cell": ["room-rest-cave"],
    "intro-rack": ["room-elite-barrow"], "intro-jailer": ["room-fight-cave"], "intro-chest": ["room-treasure-cave"],
    "intro-sneak": ["room-rest-barrow"], "intro-gate": ["bs-fort"], "intro-puzzle": ["room-puzzle-barrow"],
    "intro-hall": ["room-fight-barrow"], "intro-exit": ["biome-snowfield"],
    // character creation backdrops (chargen_scene.js) and origin cards (chargen_origins.js)
    "cg-scene-helgen": ["raid-dragon"], "cg-scene-forest": ["biome-pineforest"], "cg-scene-fort": ["bs-fort"],
    "cg-scene-college": ["place-winterhold"], "cg-scene-docks": ["place-riften"], "cg-scene-mine": ["bs-mine"],
    "cg-scene-tavern": ["shop-inn"], "cg-scene-temple": ["bs-temple"],
    "origin-prisoner": ["raid-dragon"], "origin-hunter": ["biome-pineforest"], "origin-legion": ["bs-fort"],
    "origin-stormcloak": ["place-windhelm"], "origin-college": ["place-winterhold"], "origin-cutpurse": ["place-riften"],
    "origin-miner": ["bs-mine"], "origin-bard": ["place-solitude"], "origin-acolyte": ["bs-temple"],
    // treasure chest, gathering markers, trinket icons
    "tx-chest-dug": ["mg-lockpick-chest-bg"], "gnode-vein": ["ore-iron"], "gnode-wood": ["icon-mat-firewood"],
    "icon-trinket-artifact": ["icon-hs-torc"], "icon-trinket-keepsake": ["icon-hs-brooch"], "icon-trinket-token": ["icon-hs-signet"],
    // new regions (place screens), gates and realms
    "place-ashfold": ["biome-ashlands"], "place-deepvault": ["biome-falmercave", "biome-cave"], "place-farnorth": ["biome-coast", "biome-snowfield"],
    "place-vaalheim": ["biome-hotsprings", "biome-pineforest"],
    "realm-ourgrim": ["bs-vampire"], "realm-larder": ["bs-vampire"], "realm-vaskareth": ["bs-ash"], "realm-masquerade": ["bs-ash"],
    "realm-morrowane": ["room-treasure-barrow"], "realm-kaelhurn": ["bs-ash"], "realm-ithrael": ["bs-snow", "biome-snowfield"], "realm-nhal": ["bs-ash"],
    // story stills with an obvious real painting
    "nc3-riften-night": ["place-riften"], "nc4-vaalheim": ["biome-hotsprings"], "nc5-glass-sea": ["biome-coast", "biome-snowfield"],
    "nc6-ashfold": ["biome-ashlands"], "nc6-dragons": ["raid-dragon"], "nc3-first-sight": ["biome-cave"], "nc4-rorikstead": ["biome-tundra"],
    // the hunters' lodge (huntmod.js): the hunters on the road, then the hunting clearing
    // [rigfix] the painted hero's shield seen from behind (riggear.js makes its stand-in from the painted front)
    "rig-w-shield-back": ["rig-w-shield"], "rig-w-shield-kite-back": ["rig-w-shield-kite"],
    "hm-lodge": ["road-hunters", "mg-hunting-bg"],
    // the homes mod (homesmod.js): the cabin's clearing (a farm painting), a room in a home (the house painting, the longhouse)
    "hmo-cabin": ["dio-place-farm", "road-camp"], "hmo-room": ["shop-home", "longhouse-plate-wide"],
    // gear mod: the Hall of Finds (museum.js)
    "museum-hall": ["room-treasure-barrow", "shop-hall"],
    // the jobs mod (jobsmod.js): the bard on the road and the inn, the merchants' fair
    "jm-bard": ["road-bard", "shop-inn"], "jm-trade": ["wev-fest-merchants", "shop-market"],
    "nc-mural": ["room-puzzle-barrow"], "nc3-falmer-mural": ["biome-falmercave"], "nc4-priest-mural": ["room-elite-barrow"],
  };
  /* key patterns (gates per prince: gate-<p>, gate-<p>-outpost/-fortress, gate room backdrops) */
  const PATTERNS = [
    [/^gate-[a-z]+-fortress$/, ["bs-fort", "bs-ash"]], [/^gate-[a-z]+(-outpost)?$/, ["bs-ash", "biome-ashlands"]],
    [/^room-x-gate_/, ["room-fight-cave", "bs-ash"]],
  ];
  const own = (key) => (typeof ARTTODO !== "undefined" && ARTTODO.has(key) ? null : key);
  function keys(key) {
    const k = String(key || ""); const out = [];
    const o = own(k); if (o) out.push(o);
    for (const x of MAP[k] || []) out.push(x);
    for (const [re, xs] of PATTERNS) if (re.test(k)) out.push(...xs);
    return [...new Set(out)];
  }
  const A = () => (typeof ASSETS !== "undefined" ? ASSETS : null);
  /* asks for every candidate once (so a later one is ready when an earlier one turns out missing) */
  function real(key) {
    const a = A(); if (!a) return null;
    const ks = keys(key);
    for (const k of ks) { const st = a.stateOf(k); if (st === "ok") return k; }
    return null;
  }
  const img = (key) => { const k = real(key); return k ? A().img(k) : null; };
  const url = (key) => { const k = real(key); return k ? A().url(k) : ""; };

  /* portraits: a person for NPCART (the game's own drawn faces), read from the ARTTODO note when we can */
  const CREATURE = /\b(goat|cat|fish|troll|giant|spriggan|wraith|ghost|draugr|falmer|door|hound|wolf|beast|skeleton|lich|mammoth|chaurus|spider|riekling|dragon|horror|swarm|machine|construct|automaton|bear|horse|wight|spirit|shade|echo)\b/i;
  const FEM = /\b(woman|women|girl|wife|widow|mother|she|her|lady|queen|matron|grandmother|grandma|bride|sister|daughter|maiden|aunt|countess|duchess|priestess|witch|crone)\b/i;
  const RACE = [["nord", /\bnord\b/i], ["imperial", /\bimperial\b/i], ["breton", /\bbreton\b/i], ["redguard", /\bredguard\b/i],
    ["altmer", /\b(altmer|high elf)\b/i], ["bosmer", /\b(bosmer|wood elf)\b/i], ["dunmer", /\b(dunmer|dark elf)\b/i], ["orc", /\b(orc|orsimer)\b/i],
    ["khajiit", /\bkhajiit\b/i], ["argonian", /\bargonian\b/i]];
  function note(key) { try { return (typeof ARTTODO !== "undefined" && ARTTODO.get ? ARTTODO.get(key) : null) || null; } catch (e) { return null; } }
  function npc(key, name, extra = {}) {
    const n = note(key), what = (n && n.what) || "";
    if (CREATURE.test(what) && !/\b(man|woman|person|nord|elf|human)\b/i.test(what)) return null;
    const race = extra.race || (RACE.find(([, re]) => re.test(what)) || ["nord"])[0];
    const MAS = /\b(man|men|boy|husband|father|son|king|lord|brother|old man|monk|priest\b(?!ess)|he|his|him)\b/i;
    const first = String(name || "").split(/[ ,]/).filter((w) => !/^(elder|old|young|lady|lord|sir|captain|brother|sister|mother|father|the|a|an)$/i.test(w))[0] || "";
    const sex = extra.sex || (FEM.test(what) ? "f" : MAS.test(what) ? "m" : /(a|e|ja|hild|dis|run|rid|id|gun|ny)$/i.test(first) ? "f" : "m");
    const more = {}; for (const [k, v] of Object.entries(extra || {})) if (v !== undefined && v !== null && v !== "") more[k] = v;
    return { ...more, name: name || key, race, sex, role: extra.role || "" };
  }
  /* foes of the new campaign that had no painted picture: borrow the nearest real one (nc_hollow.js does the same
     for its creatures). Runs once ASSETS exists. */
  const FOES = {
    "avatar of the hollow smile": "dremora", "avatar of the gnawing king": "dremora", "avatar of the thousand debts": "dremora",
    "avatar of the burning want": "dremora", "avatar of the last frost": "dremora", "avatar of the quiet that eats": "dremora",
    "the ember jester": "flameatronach", "the frost-crowned wight": "draugr",
  };
  function aliasFoes() { try { if (typeof ASSETS !== "undefined" && ASSETS.FOE_ALIAS) for (const [n, s] of Object.entries(FOES)) if (!ASSETS.FOE_ALIAS[n]) ASSETS.FOE_ALIAS[n] = s; } catch (e) { /* fine */ } }
  if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("load", aliasFoes);
  return { MAP, PATTERNS, FOES, keys, real, img, url, npc, aliasFoes };
})();
if (typeof module !== "undefined") module.exports = ARTFALL;
