/* nc_hollow.js: the Hollowborn and Hollow-touched foes of the NEW CAMPAIGN (CAMPAIGN2.md §4, §12.1, §13.4). [OURS]
   HIDDEN: every source of these foes (gates, story, roads near an open gate) asks CAMPAIGN2.on(S) first, and the new items
   and forge recipes are only added when the campaign switch is on while the game loads. With it off this file only
   defines data and helpers that nothing calls.

   1) HOLLOWBORN: 4 creatures per Hollow Prince (soldier/knight, beast/hound, trickster/shapeshifter, and a giant SIEGE
      HORROR world boss). NCHOLLOW.make(id, level) → an encounter object scaled like any road foe (G.scaleEnemy), ready
      for a fight (new G.Fight(s, e)). Data shape (CREATURES[id]):
        { name, prince, kind: "soldier"|"beast"|"trickster"|"siege", health, damage, tags[], arch?, element?,
          ncKit: [FOEKIT move ids], art: picture slug it borrows until painted, text, bossProf? (siege: nc_bossphases.js) }
   2) HOLLOW-TOUCHED VARIANTS of every Skyrim monster family: NCHOLLOW.touch(e, prince) → a copy with the prince's mark
      (a name suffix, +25% health, +15% damage, +3 levels, tag "hollow", one prince move, a material drop).
      NCHOLLOW.maybeTouch(s, e, hold) (engine.js rollEncounter): near an open gate (GATES.corruption(hold) > 0) a road foe
      is sometimes touched (10% + 6% per corruption level, max 40%).
   3) MATERIALS (mat_hollow_ash + one per prince), a Hollow soul gem (stronger enchantments: magBoost), Hollowsteel
      (smelted from ash + steel) and 4 Hollowsteel pieces at the forge. NCHOLLOW.loot(s, e, give) (engine.js rollLoot).
   4) MOVES the Hollow use, registered into FOEKIT.MOVES / FIGHTREAD.INTENT (intent chips + damage previews come free).
   Placeholder art: every creature and siege horror is registered with ARTTODO (CAMPAIGN2.md §15.7); until painted
   each borrows a Skyrim foe's picture (ASSETS.FOE_ALIAS). Polish: i18n_ncfoes.js. Tests: tests/test_ncfoes.js. */
const NCHOLLOW = (() => {
  const on = (s) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------------ the six princes (CAMPAIGN2.md §4.1)
  const PRINCES = {
    vaskareth: { name: "Vaskareth, the Hollow Smile", mark: "of Masks", mat: "mat_mask_lacquer", move: "mimic", el: "shock" },
    ourgrim: { name: "Ourgrim, the Gnawing King", mark: "of Hunger", mat: "mat_rot_amber", move: "gnaw", el: "frost" },
    morrowane: { name: "Morrowane, Keeper of the Thousand Debts", mark: "of Debts", mat: "mat_debt_silver", move: "tally", el: "shock" },
    kaelhurn: { name: "Kaelhurn, the Burning Want", mark: "of Embers", mat: "mat_kiln_gold", move: "ember_blow", el: "fire" },
    ithrael: { name: "Ithrael, the Last Frost", mark: "of Rime", mat: "mat_stilled_ice", move: "still", el: "frost" },
    nhal: { name: "Nhal, the Quiet That Eats", mark: "of Silence", mat: "mat_blank_vellum", move: "hush_howl", el: "frost" },
  };

  // ------------------------------------------------------------------ Hollowborn (CAMPAIGN2.md §4.2)
  //  numbers on the same scale as dungeon foes (dungeons.js E()): a soldier like a draugr wight, a siege horror like a big boss
  const C = (name, prince, kind, health, damage, ncKit, art, text, extra = {}) => ({ name, prince, kind, health, damage, ncKit, art, text,
    tags: kind === "beast" ? ["beast", "hollow"] : kind === "siege" ? ["hollow", "elite", "big"] : kind === "soldier" ? ["humanoid", "hollow", "elite"] : ["humanoid", "hollow"], ...extra });
  const CREATURES = {
    // Vaskareth: lies, masks, stolen faces
    smiler: C("Smiler", "vaskareth", "trickster", 75, 13, ["mimic", "shadowstep"], "dremora", "Someone you know steps out of the crowd, smiling a beat too late.", { arch: "rogue" }),
    masked_knight: C("Masked Knight", "vaskareth", "soldier", 115, 17, ["raise_shield", "war_cry"], "dremora", "A knight in a porcelain mask bows, and the mask's smile changes.", { arch: "warrior" }),
    laughing_hound: C("Laughing Hound", "vaskareth", "beast", 70, 13, ["lure", "pounce"], "wolf", "Something laughs in the dark with your mother's voice. Then it runs at you."),
    grand_facade: C("The Grand Façade", "vaskareth", "siege", 300, 26, ["mimic", "lure"], "centurion", "A palace front forty metres tall walks out of the fog. Its doors open.", { bossProf: "ncb_grand_facade" }),
    // Ourgrim: hunger, rot
    gnawhound: C("Gnawhound", "ourgrim", "beast", 72, 12, ["gnaw", "maul"], "wolf", "A hound with too many teeth gnaws on the snow itself, then on you."),
    glutton: C("Glutton", "ourgrim", "soldier", 125, 16, ["swallow", "war_cry"], "troll", "It eats, and eats, and is still hungry. It turns to you.", { arch: "brute" }),
    rot_swarm: C("Rot-Swarm", "ourgrim", "trickster", 65, 11, ["rot_cloud", "venom"], "chaurus", "A cloud of fat winter flies hums out of a cracked grain store."),
    swollen_feast: C("The Swollen Feast", "ourgrim", "siege", 320, 25, ["gnaw", "swallow", "rot_cloud"], "troll", "A banquet table the size of a longhouse crawls toward you on a hundred legs.", { bossProf: "ncb_swollen_feast" }),
    // Morrowane: debts, oaths
    tallyman: C("Tallyman", "morrowane", "trickster", 70, 12, ["tally", "foe_ward"], "necromancer", "A clerk without eyes opens a ledger and finds your name.", { arch: "mage" }),
    oathbound: C("Oathbound", "morrowane", "soldier", 120, 17, ["oath_rage", "shield_bash"], "dremora", "A knight in chains of broken promises. Every link is someone's word.", { arch: "warrior" }),
    debt_hound: C("Debt-Hound", "morrowane", "beast", 70, 13, ["debt_bite", "pounce"], "wolf", "It always goes for whoever is bleeding most."),
    the_collector: C("The Collector", "morrowane", "siege", 330, 26, ["tally", "debt_bite"], "giant", "A giant with a sack full of stolen villages counts you twice.", { bossProf: "ncb_the_collector" }),
    // Kaelhurn: fire, envy, gold
    cinder_brute: C("Cinder Brute", "kaelhurn", "soldier", 120, 15, ["ember_blow", "wind_up"], "flameatronach", "A brute of cooling slag. Where it steps, the snow hisses.", { arch: "brute", element: "fire" }),
    coin_wyrm: C("Coin-Wyrm", "kaelhurn", "beast", 80, 13, ["coin_gorge", "maul"], "chaurus", "A worm of fused coins. It grows when gold falls.", { element: "fire" }),
    envy_flame: C("Envy Flame", "kaelhurn", "trickster", 65, 12, ["envy", "bolt"], "flameatronach", "A flame that looks at your weapon the way a thief looks at a purse.", { arch: "mage", element: "fire" }),
    kiln_colossus: C("The Kiln Colossus", "kaelhurn", "siege", 330, 27, ["ember_blow", "envy"], "centurion", "A walking furnace. Its belly door glows white.", { bossProf: "ncb_kiln_colossus", element: "fire" }),
    // Ithrael: stillness, frozen time
    stillwraith: C("Stillwraith", "ithrael", "soldier", 105, 16, ["still", "frost_breath"], "icewraith", "It doesn't move. Then it has moved.", { element: "frost" }),
    rime_hound: C("Rime Hound", "ithrael", "beast", 70, 12, ["frost_bite", "pounce"], "wolf", "Its breath freezes mid-air and hangs there.", { element: "frost" }),
    moment_thief: C("Moment Thief", "ithrael", "trickster", 65, 12, ["rewind", "shadowstep"], "icewraith", "A grey shape steals the second you just lived and keeps it.", { arch: "rogue", element: "frost" }),
    glacier_that_walks: C("The Glacier That Walks", "ithrael", "siege", 340, 25, ["still", "frost_bite"], "frosttroll", "A cliff of blue ice takes one step a minute. It is closer than it was.", { bossProf: "ncb_glacier", element: "frost" }),
    // Nhal: silence, forgetting
    blank: C("Blank", "nhal", "soldier", 110, 16, ["erase"], "draugr", "A figure with no face, no sound and no name.", { arch: "warrior", nameless: true }),
    eraser: C("Eraser", "nhal", "trickster", 65, 12, ["erase", "veil"], "necromancer", "Its fingers leave white gaps in the air.", { arch: "mage" }),
    hush_hound: C("Hush Hound", "nhal", "beast", 70, 12, ["hush_howl", "pounce"], "wolf", "A dog that nobody ever named. It makes no sound at all."),
    the_unmaking: C("The Unmaking", "nhal", "siege", 340, 26, ["erase", "hush_howl", "veil"], "icewraith", "A moving hole in the world. The names on your map flicker where it walks.", { bossProf: "ncb_the_unmaking" }),
  };
  /* gate heralds (gate bosses, one pool per prince; nc_gates.js picks): a creature made a boss with its prince's phases */
  const HERALDS = { vaskareth: ["masked_knight", "smiler"], ourgrim: ["glutton", "gnawhound"], morrowane: ["oathbound", "tallyman"], kaelhurn: ["cinder_brute", "envy_flame"], ithrael: ["stillwraith", "moment_thief"], nhal: ["blank", "eraser"] };

  // ------------------------------------------------------------------ the moves (FOEKIT.MOVES) and their intent chips (FIGHTREAD.INTENT)
  const base = (f) => Math.max(1, f.e.damage || 5);
  function hit(f, et, mul, o = {}) {
    const hpB = f.hp; f.eMagic = !!o.magic;
    let t; try { t = et(); } finally { f.eMagic = false; }
    const nm = String(f.e.name || ""); if (nm && t.startsWith(nm + " ")) t = t.slice(nm.length + 1);
    const rage = f.kit?.rage > 0 ? 1.25 : 1, gn = 1 + 0.08 * Math.min(5, f.kit?.gnaw || 0);
    let loss = hpB - f.hp;
    if (loss > 0) { f.hp = hpB - loss * mul * rage * gn; loss = hpB - f.hp; }
    return { t, loss };
  }
  const dot = (f, name, dmg, turns, magic) => { if (typeof STACKS !== "undefined") STACKS.add(f, "me", name === "bleeding" ? "bleed" : "poison", turns, { per: STACKS.perFor(Math.max(1, dmg), turns), name, magic }); else f.kitDot = { name, dmg: Math.max(1, dmg), turns, magic: !!magic }; };
  const healFoe = (f, h) => { if (typeof FOECAP !== "undefined") return FOECAP.heal(f, h, { noCd: true }); const b = f.ehp; f.ehp = Math.min(f.ehp0 || f.ehp + h, f.ehp + h); return Math.round(f.ehp - b); };
  const heroSwing = (f) => { try { return typeof COMBATAI !== "undefined" && COMBATAI.swing ? COMBATAI.swing(f, false) : f.weaponDamage(); } catch (e) { return base(f); } };
  const MOVES = {
    mimic: { label: "Stolen Face", cd: 3, w: 3, run(f, et, n) { const r = hit(f, et, 1.0); f.kit.evade = 0.4; return `${n} wears your face and strikes like you: ${r.t} (your next blow may miss it)`; } },
    lure: { label: "Lure", cd: 4, w: 2, run(f, et, n) { const r = hit(f, et, 0.8); if (typeof FOEKIT !== "undefined") FOEKIT.wind(f, 1); return `${n} calls you in a friend's voice, then bites: ${r.t} (winded)`; } },
    gnaw: { label: "Gnaw", cd: 2, w: 4, run(f, et, n) { const r = hit(f, et, 0.9); if (r.loss > 0) f.kit.gnaw = Math.min(5, (f.kit.gnaw || 0) + 1); return `${n} gnaws at you: ${r.t} (it grows hungrier: +${8 * (f.kit.gnaw || 0)}% to its blows)`; } },
    swallow: { label: "Swallow", cd: 4, w: 3, run(f, et, n) {
      let what = "";
      if (f.ward > 0) { what = "your ward"; f.ward = 0; } else if (f.imbue) { what = "your weapon's glow"; f.imbue = null; }
      const h = healFoe(f, Math.round((f.ehp0 || f.ehp) * (what ? 0.08 : 0.04)));
      const r = hit(f, et, 0.7);
      return what ? `${n} swallows ${what} (+${h}): ${r.t}` : `${n} gulps the air and swells (+${h}): ${r.t}`;
    } },
    rot_cloud: { label: "Rot Cloud", cd: 4, w: 3, run(f, et, n) { const r = hit(f, et, 0.6, { magic: true }); dot(f, "poison", base(f) * 0.3, 3, true); return `${n} breathes a cloud of rot: ${r.t} (you're poisoned)`; } },
    tally: { label: "Collect", cd: 4, w: 3, run(f, et, n) {
      const r = hit(f, et, 0.7, { magic: true });
      const b = f.mp, c = f.sp; f.mp = Math.max(0, f.mp - G.maxMagicka(f.s) * 0.12); f.sp = Math.max(0, f.sp - G.maxStamina(f.s) * 0.12);
      return `${n} writes you down in its ledger and collects: ${r.t} (−${Math.round(b - f.mp)} magicka, −${Math.round(c - f.sp)} stamina)`;
    } },
    oath_rage: { label: "Broken Oath", cd: 5, w: 2, buff: true, run(f, et, n) { f.kit.rage = 3; return `${n} pulls a broken promise tight around its fist (hits 25% harder for 3 turns)`; } },
    debt_bite: { label: "Debt Bite", cd: 3, w: 3, run(f, et, n) { const r = hit(f, et, 1.1); if (r.loss > 0) dot(f, "bleeding", base(f) * 0.12, 2); return `${n} goes for the weakest throat: ${r.t}${r.loss > 0 ? " (you're bleeding)" : ""}`; } },
    ember_blow: { label: "Ember Blow", cd: 3, w: 3, run(f, et, n) { const r = hit(f, et, 1.0, { magic: true }); if (r.loss > 0) dot(f, "burning", base(f) * 0.25, 2, true); return `${n} strikes with a fist of embers: ${r.t}${r.loss > 0 ? " (you're burning)" : ""}`; } },
    coin_gorge: { label: "Gorge", cd: 5, w: 2, when: (f) => f.ehp < (f.ehp0 || f.ehp) * 0.85, run(f, et, n) { const h = healFoe(f, Math.round((f.ehp0 || f.ehp) * 0.07)); f.kit.rage = 2; return `${n} gorges on fallen coins (+${h}, and it hits 25% harder for 2 turns)`; } },
    envy: { label: "Envy", cd: 3, w: 3, run(f, et, n) { const mul = clamp(heroSwing(f) / base(f), 0.8, 1.4); const r = hit(f, et, mul, { magic: true }); return `${n} burns with your own weapon's strength: ${r.t}`; } },
    still: { label: "Stillness", cd: 4, w: 3, tele: true, wind: "stilled", run(f, et, n) { f.kit.windup = "stilled"; return `${n} goes perfectly still. Time pools around it... Hit it, or guard!`; } },
    frost_bite: { label: "Rime Bite", cd: 3, w: 3, run(f, et, n) { const r = hit(f, et, 0.9, { magic: true }); const b = f.sp; f.sp = Math.max(0, f.sp - G.maxStamina(f.s) * 0.15); return `${n} bites with frozen teeth: ${r.t} (−${Math.round(b - f.sp)} stamina)`; } },
    rewind: { label: "Rewind", cd: 5, w: 3, when: (f) => (f.ncLastDealt || 0) > 0 && f.ehp < (f.ehp0 || f.ehp), run(f, et, n) { const h = healFoe(f, Math.round(Math.min(f.ncLastDealt || 0, (f.ehp0 || f.ehp) * 0.12))); f.ncLastDealt = 0; return `${n} takes back the moment you hit it (+${h})`; } },
  };
  const WIND = { stilled: { mul: 1.8, text: (n, t) => `${n} moves all at once, two blows in one: ${t}` } };
  const INTENTS = {
    mimic: { ic: "", label: "Stolen Face", mul: 1.0, note: "then your next blow may miss" },
    lure: { ic: "", label: "Lure", mul: 0.8, note: "and winds you", stk: 1, st: "Winded" },
    gnaw: { ic: "", label: "Gnaw", mul: 0.9, note: "each bite makes it hit harder" },
    swallow: { ic: "", label: "Swallow", mul: 0.7, note: "eats your ward or glow and heals" },
    rot_cloud: { ic: "✦", label: "Rot Cloud", mul: 0.6, dot: "poison", stk: 3 },
    tally: { ic: "✦", label: "Collect", mul: 0.7, note: "and takes magicka and stamina" },
    oath_rage: { ic: "", label: "Broken Oath", buff: true, note: "hits 25% harder for 3 turns" },
    debt_bite: { ic: "", label: "Debt Bite", mul: 1.1, dot: "bleeding", stk: 2 },
    ember_blow: { ic: "✦", label: "Ember Blow", mul: 1.0, dot: "burning", stk: 2 },
    coin_gorge: { ic: "", label: "Gorge", heal: 0.07, note: "and hits harder for 2 turns" },
    envy: { ic: "✦", label: "Envy", mul: 1.1, note: "as strong as your own weapon" },
    still: { ic: "", label: "Stillness", tele: true, note: "a double blow comes after" },
    stilled: { ic: "", label: "Double Blow", mul: 1.8, big: true },
    frost_bite: { ic: "", label: "Rime Bite", mul: 0.9, note: "and −stamina" },
    rewind: { ic: "", label: "Rewind", heal: 0.12, note: "takes back your last blow" },
  };
  function registerMoves() {
    if (typeof FOEKIT !== "undefined") {
      for (const [k, m] of Object.entries(MOVES)) if (!FOEKIT.MOVES[k]) FOEKIT.MOVES[k] = m;
      for (const [k, w] of Object.entries(WIND)) if (!FOEKIT.WIND[k]) FOEKIT.WIND[k] = w;
    }
    if (typeof FIGHTREAD !== "undefined" && FIGHTREAD.INTENT) for (const [k, it] of Object.entries(INTENTS)) if (!FIGHTREAD.INTENT[k]) FIGHTREAD.INTENT[k] = it;
    if (typeof FOEKIT !== "undefined" && !FOEKIT._ncDefend) {   // a Moment Thief remembers your last blow (Rewind)
      const d0 = FOEKIT.defend; FOEKIT._ncDefend = true;
      FOEKIT.defend = (f, a, before) => { const t = d0(f, a, before); if (f && f.e && f.e.nc && before > f.ehp) f.ncLastDealt = before - f.ehp; return t; };
    }
    if (typeof TB !== "undefined" && Array.isArray(TB.FOE_KEYS) && !TB.FOE_KEYS.includes("ncLastDealt")) TB.FOE_KEYS.push("ncLastDealt");
  }

  // ------------------------------------------------------------------ making them
  function template(id) {
    const c = CREATURES[id]; if (!c) return null;
    const siege = c.kind === "siege";
    return { name: c.name, danger: siege || c.kind === "soldier" ? "high" : "medium", level: siege ? 25 : c.kind === "soldier" ? 14 : 10,
      tags: c.tags.slice(), health: c.health, damage: c.damage, gold: siege ? [120, 260] : c.kind === "soldier" ? [15, 50] : [0, 20], holds: null, text: c.text,
      nc: c.prince, ncId: id, ncKit: c.ncKit.slice(), ...(c.arch ? { arch: c.arch } : {}), ...(c.element ? { element: c.element } : {}),
      ...(siege ? { boss: true, bossProf: c.bossProf, epithet: PRINCES[c.prince].name } : {}), ...(c.nameless ? { nameless: true } : {}) };
  }
  /* a creature at a level (like G.scaleEnemy for any road foe). opts.boss: a gate herald (boss with its prince's phases) */
  function make(id, level, opts = {}) {
    const t = template(id); if (!t) return null;
    if (opts.boss && !t.boss) { const k = (opts.herald && HERALD_TUNE[t.nc]) || [1, 1]; t.boss = true; t.bossProf = "ncb_herald_" + t.nc; t.health = Math.round(t.health * 1.6 * k[0]); t.damage = Math.round(t.damage * 1.1 * k[1]); t.epithet = "Herald of " + PRINCES[t.nc].name.split(",")[0]; }
    const e = typeof G !== "undefined" && G.scaleEnemy ? G.scaleEnemy(t, level) : t;
    if (opts.boss || e.boss) { e.health = Math.round(e.health * 0.85); e.hp = e.health; }   // like a dungeon's end boss (bossfight.js adds its own bit)
    return e;
  }
  /* [balance] per-prince herald tuning from the whole-campaign sims (test_ncbalance.js): [health, damage] */
  const HERALD_TUNE = { kaelhurn: [1, 0.85], ithrael: [1.5, 1.15] };
  const heraldOf = (prince, level, i = 0) => { const L = HERALDS[prince] || HERALDS.vaskareth; return make(L[i % L.length], level, { boss: true, herald: true }); };
  const byPrince = (prince) => Object.keys(CREATURES).filter((k) => CREATURES[k].prince === prince);

  // ------------------------------------------------------------------ Hollow-touched variants of every monster family
  //  which family a foe belongs to (for the prince that usually touches it, the material and the art); anything else: "beast"/"humanoid"
  const FAMILIES = [
    [/draugr|wight|scourge|deathlord|restless|skeleton|lich/i, "undead", "nhal"],
    [/falmer|chaurus/i, "falmer", "ithrael"], [/dwarven|centurion|sphere|construct/i, "dwemer", "kaelhurn"],
    [/troll/i, "troll", "ourgrim"], [/giant|mammoth/i, "giant", "morrowane"], [/hagraven|briarheart|forsworn|reachman/i, "forsworn", "vaskareth"],
    [/spriggan/i, "spriggan", "ourgrim"], [/vampire|thrall/i, "vampire", "morrowane"], [/werewolf/i, "werewolf", "ourgrim"],
    [/necromancer|mage|warlock|witch|conjurer/i, "mage", "nhal"], [/bandit|outlaw|thug|marauder|chief|mercenar|smuggler/i, "bandit", "vaskareth"],
    [/wolf|bear|sabre|cat|hound|dog|skeever|spider|frostbite|mudcrab|horker|elk|goat/i, "beast", "ithrael"],
  ];
  function familyOf(e) {
    const n = String(e && e.name || "");
    for (const [re, fam, pr] of FAMILIES) if (re.test(n)) return { fam, prince: pr };
    const tags = new Set(e && e.tags || []);
    return { fam: tags.has("undead") ? "undead" : tags.has("construct") ? "dwemer" : tags.has("beast") ? "beast" : "humanoid", prince: tags.has("undead") ? "nhal" : "vaskareth" };
  }
  const MARK_NAME = (e, pr) => `${e.name} ${PRINCES[pr].mark}`;
  function touch(e, prince) {
    if (!e || e.nc || e.player || e.ally || e.boss || e.kind === "event" || e.pool) return e;
    const fam = familyOf(e), pr = PRINCES[prince] ? prince : fam.prince, P = PRINCES[pr];
    const x = { ...e, tags: [...new Set([...(e.tags || []), "hollow"])], name: MARK_NAME(e, pr), baseName: e.name, nc: pr, ncTouched: fam.fam,
      ncKit: [...new Set([...(e.ncKit || []), P.move])], level: (e.level || 1) + 3,
      health: Math.round((e.health || 50) * 1.25), damage: Math.round((e.damage || 8) * 1.15 * 10) / 10,
      text: (e.text ? e.text + " " : "") + "Its eyes are wrong: the Hollow is in it." };
    if (e.hp != null) x.hp = x.health;
    return x;
  }
  /* engine.js rollEncounter: on the road near an open gate, sometimes a touched one (only with the new campaign on) */
  function maybeTouch(s, e, hold, rnd = Math.random) {
    if (!e || !on(s) || e.nc) return e;
    let cor = 0;
    try { if (typeof GATES !== "undefined" && GATES.corruption) cor = +GATES.corruption(hold) || 0; } catch (x) { cor = 0; }
    if (cor <= 0) return e;
    const ch = Math.min(0.4, 0.1 + 0.06 * cor);
    if (rnd() >= ch) return e;
    let pr = null;
    try { if (typeof GATES !== "undefined" && GATES.princeNear) pr = GATES.princeNear(hold); } catch (x) { pr = null; }
    return touch(e, pr);
  }

  // ------------------------------------------------------------------ the gates' own Hollowborn (nc_gatedata.js) fight with these moves
  //  nc_gates.js spawns the creatures (inside a gate, and demon-touched foes on the roads around it); adopt() gives them
  //  their prince's moves (e.ncKit) and, for its heralds and young siege horrors, this file's boss phases (e.bossProf).
  let gateNames = null;
  function gateIndex() {
    if (gateNames) return gateNames;
    gateNames = {};
    const GD = typeof GATEDATA !== "undefined" ? GATEDATA : null; if (!GD || !GD.KINDS || !GD.CREATURES) return gateNames;
    for (const [pr, K] of Object.entries(GD.KINDS)) {
      for (const [role, key] of Object.entries(K.creatures || {})) if (GD.CREATURES[key]) gateNames[GD.CREATURES[key].name.toLowerCase()] = { pr, role };
      (K.boss || []).forEach((key, i) => { if (GD.CREATURES[key]) gateNames[GD.CREATURES[key].name.toLowerCase()] = { pr, role: "boss" + i }; });
    }
    return gateNames;
  }
  const kitOf = (pr, kind) => { const id = byPrince(pr).find((k) => CREATURES[k].kind === kind); return id ? CREATURES[id].ncKit.slice() : []; };
  const SIEGE_OF = (pr) => byPrince(pr).find((k) => CREATURES[k].kind === "siege");
  function roleKit(pr, role) {
    const P = PRINCES[pr];
    switch (role) {
      case "knight": return kitOf(pr, "soldier");
      case "hound": return kitOf(pr, "beast");
      case "trickster": return kitOf(pr, "trickster");
      case "boss0": case "boss1": return [...new Set([...kitOf(pr, "soldier"), kitOf(pr, "trickster")[0], P.move].filter(Boolean))];
      case "boss2": return CREATURES[SIEGE_OF(pr)] ? CREATURES[SIEGE_OF(pr)].ncKit.slice() : [P.move];
      default: return [P.move];   // the plain soldier, and demon-touched road foes
    }
  }
  function adopt(e) {
    if (!e || e.ncKit || e.player || e.ally) return e;
    let pr = null, role = null;
    const nm = String(e.name || "").replace(/\s*\(young\)$/i, "").toLowerCase(), hit = gateIndex()[nm] || gateIndex()[String(e.name || "").toLowerCase()];
    if (e.demon && hit) { pr = hit.pr; role = hit.role; }
    else if ((e.tags || []).includes("demontouched") && typeof GATEDATA !== "undefined") {
      for (const [p, K] of Object.entries(GATEDATA.KINDS || {})) if (K.touched && String(e.name || "").startsWith(K.touched.en + " ")) { pr = p; role = "touched"; break; }
    }
    if (!pr || !PRINCES[pr]) return e;
    e.nc = pr; e.ncRole = role; e.ncKit = roleKit(pr, role);
    if (e.boss && !e.bossProf) e.bossProf = role === "boss2" && CREATURES[SIEGE_OF(pr)] ? CREATURES[SIEGE_OF(pr)].bossProf : "ncb_herald_" + pr;
    return e;
  }

  // ------------------------------------------------------------------ materials, the soul gem, Hollowsteel and its forge recipes
  const ITEMS = {
    mat_hollow_ash: { name: "Hollow Ash", slot: "material", weight: 0.2, value: 25, desc: "Grey ash that is cold to the touch. It falls where the Hollow comes through." },
    mat_mask_lacquer: { name: "Mask Lacquer", slot: "material", weight: 0.2, value: 60, desc: "Glossy flakes from a Hollow mask. In the light they show a face that isn't yours." },
    mat_rot_amber: { name: "Rot Amber", slot: "material", weight: 0.3, value: 60, desc: "Hard golden rot with a fly inside. It smells of bread." },
    mat_debt_silver: { name: "Debt Silver", slot: "material", weight: 0.3, value: 70, desc: "A coin stamped with a name. Someone still owes it." },
    mat_kiln_gold: { name: "Kiln Gold", slot: "material", weight: 0.4, value: 80, desc: "Gold that never quite cools down." },
    mat_stilled_ice: { name: "Stilled Ice", slot: "material", weight: 0.3, value: 70, desc: "Ice with a moment frozen inside it. It doesn't melt." },
    mat_blank_vellum: { name: "Blank Vellum", slot: "material", weight: 0.1, value: 90, desc: "A page nobody can write on. Your eyes slide off it." },
    mat_hollowsteel: { name: "Hollowsteel Ingot", slot: "material", weight: 1, value: 120, desc: "Steel smelted with Hollow ash. Dark, light, and always a little cold." },
    soulgem_hollow: { name: "Hollow Soul Gem", slot: "soulgem", charge: 3500, magBoost: 1.1, weight: 1, value: 1200, desc: "Torn from a gate herald. Enchantments made with it are 10% stronger." },
    hollowsteel_dagger: { name: "Hollowsteel Dagger", slot: "weapon", hands: 1, skill: "One-Handed", damage: 9, weight: 4, value: 420 },
    hollowsteel_sword: { name: "Hollowsteel Sword", slot: "weapon", hands: 1, skill: "One-Handed", damage: 13, weight: 12, value: 640 },
    hollowsteel_armor: { name: "Hollowsteel Armor", slot: "chest", type: "light", armor: 39, weight: 9, value: 900 },
    hollowsteel_helmet: { name: "Hollowsteel Helmet", slot: "head", type: "light", armor: 17, weight: 2, value: 400 },
  };
  const RECIPES = {
    hollowsteel_dagger: { group: "hollow", mats: [["mat_hollowsteel", 1], ["mat_blank_vellum", 1], ["mat_strips", 1]], perk: null },
    hollowsteel_sword: { group: "hollow", mats: [["mat_hollowsteel", 2], ["mat_kiln_gold", 1], ["mat_strips", 1]], perk: null },
    hollowsteel_armor: { group: "hollow", mats: [["mat_hollowsteel", 3], ["mat_stilled_ice", 1], ["mat_mask_lacquer", 1], ["mat_strips", 3]], perk: null },
    hollowsteel_helmet: { group: "hollow", mats: [["mat_hollowsteel", 1], ["mat_mask_lacquer", 1], ["mat_strips", 1]], perk: null },
  };
  const REFINE = [["mat_hollowsteel", 1, [["mat_hollow_ash", 2], ["mat_steel", 1]], "smelt"]];
  let installed = false;
  /* add the items and recipes (only with the campaign on, or a test asking for it) */
  /* the gates (nc_gatedata.js) already have one shard per prince: use those instead of a second set */
  const OWN_MAT = { vaskareth: "mat_mask_lacquer", ourgrim: "mat_rot_amber", morrowane: "mat_debt_silver", kaelhurn: "mat_kiln_gold", ithrael: "mat_stilled_ice", nhal: "mat_blank_vellum" };
  function unifyMats() {
    const GD = typeof GATEDATA !== "undefined" ? GATEDATA : null; if (!GD || !GD.KINDS) return false;
    const map = {};
    for (const [pr, own] of Object.entries(OWN_MAT)) { const g = GD.KINDS[pr] && GD.KINDS[pr].mat; if (g) { map[own] = g; PRINCES[pr].mat = g; delete ITEMS[own]; if (GD.ITEMS && GD.ITEMS[g] && !ITEMS[g]) ITEMS[g] = GD.ITEMS[g]; } }   // (nc_gates.js adds the same items; whoever loads first)
    for (const r of Object.values(RECIPES)) r.mats = r.mats.map(([id, q]) => [map[id] || id, q]);
    return true;
  }
  function install(force) {
    if (installed || !(force || on())) return installed;
    unifyMats();
    if (typeof D !== "undefined" && D.ITEMS) for (const [k, v] of Object.entries(ITEMS)) if (!D.ITEMS[k]) D.ITEMS[k] = { ...v };
    if (typeof SMITH !== "undefined") {
      if (SMITH.GROUPS && !SMITH.GROUPS.some((g) => g[0] === "hollow")) SMITH.GROUPS.push(["hollow", "Hollowsteel"]);
      if (SMITH.RECIPES) for (const [k, r] of Object.entries(RECIPES)) if (!SMITH.RECIPES[k]) SMITH.RECIPES[k] = { ...r, mats: r.mats.map((m) => m.slice()) };
      if (Array.isArray(SMITH.REFINE)) for (const r of REFINE) if (!SMITH.REFINE.some((x) => x[0] === r[0])) SMITH.REFINE.push(r);
    }
    if (typeof ASSETS !== "undefined" && ASSETS.FOE_ALIAS) for (const c of Object.values(CREATURES)) ASSETS.FOE_ALIAS[c.name.toLowerCase()] = c.art;
    installed = true;
    return true;
  }
  /* engine.js rollLoot: what a Hollow foe leaves (ash always; its prince's material often; a boss: a soul gem) */
  function loot(s, e, give, rnd = Math.random) {
    if (!e || !e.nc || !installed) return [];
    const got = [], P = PRINCES[e.nc];
    const add = (id, q = 1) => { if (!D.ITEMS[id]) return; give(s, id, q); got.push(D.ITEMS[id].name + (q > 1 ? ` ×${q}` : "")); };
    add("mat_hollow_ash", e.boss ? 3 : 1 + (rnd() < 0.4 ? 1 : 0));
    if (P && !e.gateMat && rnd() < (e.boss ? 1 : e.ncTouched ? 0.35 : 0.5)) add(P.mat, e.boss ? 2 : 1);   // a gate's foes drop its shard through nc_gates.js
    if (e.boss && rnd() < (CREATURES[e.ncId]?.kind === "siege" || e.ncRole === "boss2" ? 1 : 0.5)) add("soulgem_hollow");
    return got;
  }

  // ------------------------------------------------------------------ placeholder art (CAMPAIGN2.md §15.7)
  if (typeof ARTTODO !== "undefined") {
    for (const [id, c] of Object.entries(CREATURES)) {
      const slug = "foe-" + id.replace(/_/g, "-");
      ARTTODO.add(slug, c.kind === "siege"
        ? { size: "2048×1536, transparent", file: slug + ".webp", what: `${c.name}: siege horror world boss of ${PRINCES[c.prince].name.split(",")[0]} (new campaign, hidden). ${c.text}`, where: `nc_hollow.js CREATURES.${id} (borrows foe-${c.art})` }
        : { size: "1254×1254, transparent, full body facing right", file: slug + ".webp", what: `${c.name} (${c.kind}) of ${PRINCES[c.prince].name.split(",")[0]} (new campaign, hidden). ${c.text}`, where: `nc_hollow.js CREATURES.${id} (borrows foe-${c.art})` });
    }
    ARTTODO.add("icon-hollow-materials", { size: "128×128 each, transparent", file: "icon-mat-hollow-ash.webp, icon-mat-mask-lacquer.webp, … (7) + icon-soulgem-hollow.webp", what: "Item icons for Hollow materials and the Hollow soul gem (new campaign, hidden)", where: "nc_hollow.js ITEMS" });
  }

  registerMoves();
  install();
  return { adopt, roleKit, gateIndex, unifyMats, PRINCES, CREATURES, HERALDS, MOVES, INTENTS, WIND, ITEMS, RECIPES, REFINE, FAMILIES, template, make, heraldOf, byPrince, familyOf, touch, maybeTouch, loot, install, registerMoves, get installed() { return installed; } };
})();
if (typeof module !== "undefined") module.exports = NCHOLLOW;
