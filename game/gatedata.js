/* gatedata.js: the data behind demon gates (gates.js). [OURS] New campaign, hidden behind CAMPAIGN2.
   Everything here is data so the campaign's demon princes and realms can plug in later: give a realm its prince id,
   its own creatures, boss and materials, and gates.js uses them. Names are PLACEHOLDERS ("Ash Gate"…) until the
   campaign design doc (CAMPAIGN2.md) names the princes and realms.

   REALMS[id] = {
     id, name ("Ash Gate"), fort ("Ash Fortress"), citadel ("Ash Citadel"), realm ("the Ashen Reach"),
     prince: null | prince id (filled in by the campaign later),
     tint/glow: map colours, touched: prefix for corrupted local beasts ("Ash-touched"),
     creatures: { soldier, knight, hound, trickster } → keys in CREATURES,
     boss: [gate boss, fortress boss, citadel boss] → keys in CREATURES (bossfight.js gives them 2–3 phases),
     mat: the realm's shard (dropped inside and by corrupted beasts), traps: [..], enter: line at the threshold }
   CREATURES[key] = a foe on the dungeon scale (dungeons.js ENEMY): name, health, damage, tags, gold, text, level, danger
   TIERS[i] = how a gate grows when nobody closes it: Gate → Fortress → Citadel */
const GATEDATA = (() => {
  const C = (name, health, damage, tags, gold, text, level, danger, extra) => ({ name, health, damage, tags, gold, text, level, danger, demon: true, ...(extra || {}) });

  // ---- creatures. Roles: soldier/knight (armed servants), hound (beasts), trickster (shapeshifter), bosses.
  //      Numbers sit on the dungeon scale ([OURS], checked in tests/test_gates.js): soldier ≈ Falmer, knight ≈ draugr wight,
  //      gate boss ≈ deathlord, citadel boss ≈ a dragon. foe() in dungeons.js levels them to you and scales by tier.
  const CREATURES = {
    // Ash
    ash_soldier: C("Cinder thrall", 70, 14, ["demon", "humanoid"], [5, 20], "A thing of cracked black stone shuffles out of the haze, embers in its eye sockets.", 6, "medium"),
    ash_knight: C("Ashen knight", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "A knight in fused, smoking plate raises a blade still glowing from the forge.", 12, "high"),
    ash_hound: C("Ember hound", 60, 13, ["demon", "beast"], [0, 0], "A hound made of coals and smoke circles you, panting sparks.", 6, "medium"),
    ash_trickster: C("Smoke mimic", 80, 15, ["demon", "humanoid"], [5, 25], "A figure in the smoke wears a face you almost know. It smiles with too many teeth.", 9, "medium"),
    ash_boss0: C("Warden of Cinders", 210, 23, ["demon", "humanoid", "elite"], [60, 140], "The gate's keeper turns, a slab of burning iron in each hand.", 18, "high", { epithet: "Keeper of the Ash Gate" }),
    ash_boss1: C("Cinder Marshal", 270, 26, ["demon", "humanoid", "elite", "big"], [90, 200], "From the fortress wall a marshal of ash jumps down, cracking the stone where it lands.", 24, "high", { epithet: "Lord of the Ash Fortress" }),
    ash_boss2: C("The Ember Colossus", 330, 29, ["demon", "elite", "big"], [140, 300], "The citadel's heart stands up. It is taller than the gate it came through.", 30, "high", { epithet: "Heart of the Ash Citadel" }),
    // Frost
    frost_soldier: C("Rime husk", 70, 14, ["demon", "humanoid"], [5, 20], "A frozen body walks on, breath hissing out of a split chest.", 6, "medium"),
    frost_knight: C("Hoarfrost knight", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "Armour of black ice, and nothing inside but cold.", 12, "high"),
    frost_hound: C("Whiteout wolf", 60, 13, ["demon", "beast"], [0, 0], "A wolf you only see when it moves, white on white.", 6, "medium"),
    frost_trickster: C("Snow-wearer", 80, 15, ["demon", "humanoid"], [5, 25], "A traveller waves you closer through the snow. Its feet leave no tracks.", 9, "medium"),
    frost_boss0: C("The Pale Keeper", 210, 23, ["demon", "humanoid", "mage", "elite"], [60, 140], "A tall figure of ice turns the gate's cold on you like a weapon.", 18, "high", { epithet: "Keeper of the Frost Gate" }),
    frost_boss1: C("Winter's Marshal", 270, 26, ["demon", "humanoid", "mage", "elite", "big"], [90, 200], "The fortress's lord steps out of a blizzard it carries with it.", 24, "high", { epithet: "Lord of the Frost Fortress" }),
    frost_boss2: C("The Long Night", 330, 29, ["demon", "mage", "elite", "big"], [140, 300], "The light in the citadel goes out. Something vast breathes in the dark.", 30, "high", { epithet: "Heart of the Frost Citadel" }),
    // Rot
    rot_soldier: C("Blightborn", 70, 14, ["demon", "humanoid"], [5, 20], "Moss grows over its armour as you watch. It doesn't seem to mind.", 6, "medium"),
    rot_knight: C("Thorn knight", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "Thorns burst through the knight's joints; it fights like it feels nothing.", 12, "high"),
    rot_hound: C("Carrion hound", 60, 13, ["demon", "beast"], [0, 0], "A hound stitched from three dead dogs drags itself towards you, hungry.", 6, "medium"),
    rot_trickster: C("Mould-mother", 80, 15, ["demon", "humanoid"], [5, 25], "An old woman sits in the rot, humming. Spores rise every time she breathes.", 9, "medium"),
    rot_boss0: C("The Gardener", 210, 23, ["demon", "beast", "elite"], [60, 140], "Roots tear out of the floor and stand up as one tall, patient thing.", 18, "high", { epithet: "Keeper of the Rot Gate" }),
    rot_boss1: C("Blight Marshal", 270, 26, ["demon", "beast", "elite", "big"], [90, 200], "The fortress's walls are its body. One of them steps forward.", 24, "high", { epithet: "Lord of the Rot Fortress" }),
    rot_boss2: C("The Hungry Bloom", 330, 29, ["demon", "beast", "elite", "big"], [140, 300], "A flower the size of a longhouse opens. Inside, a mouth.", 30, "high", { epithet: "Heart of the Rot Citadel" }),
    // Mirror (tricksters)
    mirror_soldier: C("Glass soldier", 70, 14, ["demon", "humanoid"], [5, 20], "A soldier of cracked mirror moves exactly as you do, a beat too late.", 6, "medium"),
    mirror_knight: C("Facet knight", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "A knight of mirror shards; in every shard you see yourself losing.", 12, "high"),
    mirror_hound: C("Reflection hound", 60, 13, ["demon", "beast"], [0, 0], "Your own shadow peels off the wall and drops to four legs.", 6, "medium"),
    mirror_trickster: C("Your double", 80, 15, ["demon", "humanoid"], [5, 25], "Someone wearing your face and your gear blocks the way. It knows your next move.", 9, "medium"),
    mirror_boss0: C("The Gilded Liar", 210, 23, ["demon", "humanoid", "mage", "elite"], [60, 140], "A smiling noble in a mask of mirror bows: \"Shall we pretend you can win?\"", 18, "high", { epithet: "Keeper of the Mirror Gate" }),
    mirror_boss1: C("Marshal of Faces", 270, 26, ["demon", "humanoid", "mage", "elite", "big"], [90, 200], "Its face changes with every blow: a jarl, a beggar, your mother, you.", 24, "high", { epithet: "Lord of the Mirror Fortress" }),
    mirror_boss2: C("The Thousand Selves", 330, 29, ["demon", "humanoid", "mage", "elite", "big"], [140, 300], "The citadel's halls fill with copies of everyone who ever died here.", 30, "high", { epithet: "Heart of the Mirror Citadel" }),
    // Storm
    storm_soldier: C("Thunder-born", 70, 14, ["demon", "humanoid"], [5, 20], "Lightning crawls along a soldier made of stormcloud and iron nails.", 6, "medium"),
    storm_knight: C("Tempest knight", 130, 19, ["demon", "humanoid", "elite"], [20, 55], "The knight's spear hums; the air smells of burnt hair.", 12, "high"),
    storm_hound: C("Gale hound", 60, 13, ["demon", "beast"], [0, 0], "Wind howls with a throat. The hound is mostly teeth and gusts.", 6, "medium"),
    storm_trickster: C("Echo", 80, 15, ["demon", "humanoid"], [5, 25], "A voice from every direction calls your name. One of them is close.", 9, "medium"),
    storm_boss0: C("The Thunder Warden", 210, 23, ["demon", "humanoid", "mage", "elite"], [60, 140], "Bolts fork from the gate into the warden's raised hands.", 18, "high", { epithet: "Keeper of the Storm Gate" }),
    storm_boss1: C("Marshal of Gales", 270, 26, ["demon", "humanoid", "mage", "elite", "big"], [90, 200], "The fortress's lord rides a stormcloud down the stairs.", 24, "high", { epithet: "Lord of the Storm Fortress" }),
    storm_boss2: C("The Endless Storm", 330, 29, ["demon", "mage", "elite", "big"], [140, 300], "The citadel's sky tears open and looks at you.", 30, "high", { epithet: "Heart of the Storm Citadel" }),
  };

  // ---- materials: realm shards (from inside a gate and from corrupted beasts on the roads) and a gate's heart (fortress+)
  const ITEMS = {
    mat_gate_ash: { name: "Ash Shard", slot: "material", weight: 0.5, value: 60 },
    mat_gate_frost: { name: "Rime Shard", slot: "material", weight: 0.5, value: 60 },
    mat_gate_rot: { name: "Blight Shard", slot: "material", weight: 0.5, value: 60 },
    mat_gate_mirror: { name: "Mirror Shard", slot: "material", weight: 0.5, value: 60 },
    mat_gate_storm: { name: "Storm Shard", slot: "material", weight: 0.5, value: 60 },
    mat_gate_heart: { name: "Gate Heart", slot: "material", weight: 2, value: 450 },
  };

  const R = (id, o) => ({ id, prince: null, ...o, creatures: { soldier: `${id}_soldier`, knight: `${id}_knight`, hound: `${id}_hound`, trickster: `${id}_trickster` }, boss: [`${id}_boss0`, `${id}_boss1`, `${id}_boss2`], mat: `mat_gate_${id}` });
  const REALMS = {
    ash: R("ash", { name: "Ash Gate", fort: "Ash Fortress", citadel: "Ash Citadel", realm: "the Ashen Reach", tint: "196,70,40", glow: "#ff9a4a", touched: "Ash-touched",
      traps: ["a floor of glowing cinders", "a jet of fire from a crack in the wall", "falling burning rubble"],
      enter: "The air tastes of soot. Everything is grey, and the sky is the colour of a dying forge." }),
    frost: R("frost", { name: "Frost Gate", fort: "Frost Fortress", citadel: "Frost Citadel", realm: "the White Silence", tint: "120,170,220", glow: "#cfe9ff", touched: "Frost-touched",
      traps: ["ice so thin you hear water under it", "a curtain of frozen spikes", "a wind that freezes the breath in your chest"],
      enter: "Every sound dies here. Snow falls up from the ground and never lands." }),
    rot: R("rot", { name: "Rot Gate", fort: "Rot Fortress", citadel: "Rot Citadel", realm: "the Overgrowth", tint: "110,140,60", glow: "#b7d36a", touched: "Rot-touched",
      traps: ["a carpet of spore pods", "grasping roots across the path", "a pool of something that used to be water"],
      enter: "It smells sweet and wrong. The walls breathe, slowly, like something asleep." }),
    mirror: R("mirror", { name: "Mirror Gate", fort: "Mirror Fortress", citadel: "Mirror Citadel", realm: "the Gilded Hall", tint: "200,180,230", glow: "#efe2ff", touched: "Mirror-touched",
      traps: ["a corridor of mirrors that lies about where the floor is", "a reflection that reaches out of the glass", "a floor of mirror over a long drop"],
      enter: "Gold and glass everywhere, and in every surface, someone who looks like you is watching." }),
    storm: R("storm", { name: "Storm Gate", fort: "Storm Fortress", citadel: "Storm Citadel", realm: "the Shattered Sky", tint: "140,120,210", glow: "#c7b8ff", touched: "Storm-touched",
      traps: ["a bridge between floating rocks in a gale", "lightning that strikes wherever metal shines", "a pull of wind towards a long drop"],
      enter: "Islands of rock float in a purple sky. The thunder never stops; you stop hearing it." }),
  };

  /* how a gate grows when nobody closes it ([OURS] hours since it opened; need = points to close; rows = rooms before the boss;
     radius = corruption around it (map units, Skyrim is about 1 wide); foe = extra toughness on top of dungeons.js tiers) */
  const TIERS = [
    { id: 0, key: "gate", from: 0, rows: 3, dtier: 1, need: 14, per: 8, radius: [0.03, 0.06], foe: 1, gold: 150, shards: 2, heart: 0 },
    { id: 1, key: "fortress", from: 8, rows: 5, dtier: 2, need: 34, per: 12, radius: [0.06, 0.1], foe: 1.08, gold: 350, shards: 4, heart: 1 },
    { id: 2, key: "citadel", from: 20, rows: 6, dtier: 3, need: 60, per: 16, radius: [0.1, 0.15], foe: 1.16, gold: 700, shards: 6, heart: 2 },
  ];
  const LIFE = 36;          // hours: a citadel nobody closed burns out by itself (and the corruption fades)
  const PTS = { fight: 2, elite: 4, boss: [12, 20, 30] };   // points for a won fight inside, and for the boss per tier

  return { CREATURES, ITEMS, REALMS, TIERS, LIFE, PTS };
})();
if (typeof module !== "undefined") module.exports = GATEDATA;
