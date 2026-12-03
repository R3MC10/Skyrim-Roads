/* perks2x.js: the big perk overhaul (Ordinator / Vokrii style). [OURS]
   Remigiusz (2 Dec 2026 survey, "the things the most popular Skyrim mods give"): "Huge perk overhaul (more,
   build-defining perks)". Every skill tree gets new perks that change HOW you fight, not just +10%:
   - STYLES: in most trees you pick ONE style out of two or three (parry or fury or spellsword; quick-shot or sniper;
     pyromancer, cryomancer or stormcaller; lightbringer or necromantic healing...). Taking one locks the others in
     that tree (a perk reset frees them again). They are marked "Style" in the perk text.
   - NEW MECHANICS, all real in the turn-based fight (engine.js / tbfight.js hooks, state in f.p2x):
     momentum (hits in a row stack up, a blow on you resets it), fury / grit (blows on you stack up, quiet turns cool
     them), marks (a marked foe takes more from you), sunder (dents in its guard: its blows get weaker), parry and
     mirror images (a blow that never lands), a foe that hesitates (talked or tricked out of its move), spikes (blows
     on you bite back), adrenaline (stamina from the hurt), a last stand (once a fight under 35% health), leech and
     life-drain spells, echoing spells, elemental focus, elemental weapon edges, overflowing healing that becomes a
     ward, summon bonds, culling blows on beaten (non-boss) foes.
   - Old perk ids never change. New perks are pushed into PERKS.TREES / BY_ID with their effects in PFX.FX, exactly
     like perkfx.js does, so the Perks screen, the constellation, the move previews and the Smart AI all see them.
   - Once after this update everyone with perks gets a FREE perk reset they can use anywhere outside a fight
     (the Character screen card, perkreset.js hint).
   Balance (tests/test_perks2x.js, test_perks.js, test_ncbalance.js): every new number is capped (parry 30%, mirror
   25%, hesitate 20%, spikes 50%, culls only under 15% and never on bosses or players, echoes capped on strong foes).
   Pure parts work in node. */
const PERKS2X = (() => {
  const T = (en) => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? I18N.tr(en) || en : en; } catch (e) { return en; } };
  const PX = typeof PFX !== "undefined" ? PFX : null;
  const sum = (s, k, f, x) => (PX && s ? PX.sum(s, k, f, x || {}) : 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const G0 = () => (typeof G !== "undefined" ? G : null);
  const maxH = (s) => (G0() ? G.maxHealth(s) : 100), maxM = (s) => (G0() ? G.maxMagicka(s) : 100), maxS = (s) => (G0() ? G.maxStamina(s) : 100);

  // ------------------------------------------------------------ per-fight state
  const st = (f) => f.p2x || (f.p2x = { mom: 0, rage: 0, grit: 0, sund: 0, sundE: null, markE: null, markT: 0, lastEl: null, focus: 0, afterPa: false, counter: false, hurt: false, hurts: 0, last: false, hesT: -9 });
  const mom = (s, f) => (f ? Math.min(5, st(f).mom) : 0);
  const rage = (s, f) => (f ? Math.min(5, st(f).rage) : 0);
  const grit = (s, f) => (f ? Math.min(5, st(f).grit) : 0);
  const sund = (s, f) => (f && st(f).sundE === f.e ? Math.min(5, st(f).sund) : 0);
  const marked = (s, f) => !!f && st(f).markE === f.e && st(f).markT > 0;
  const afterPa = (s, f) => !!f && st(f).afterPa;
  const counter = (s, f) => !!f && st(f).counter;
  const firstHurt = (s, f) => !!f && st(f).hurts === 0;
  const focusPer = (s, f, x) => (f && x && x.el && st(f).lastEl === x.el ? Math.min(3, st(f).focus) : 0);
  const foeHalf = (s, f) => !!f && f.ehp > 0 && f.ehp < 0.5 * (f.ehp0 || f.e?.health || 1);
  const foeFresh = (s, f) => !!f && f.ehp > 0.75 * (f.ehp0 || f.e?.health || 1);
  const ohInHand = (s, f) => !!f && !!f.weapon && f.weapon.skill === "One-Handed";
  const bound = (s, f) => !!f && !!f.bound;
  const notEl = (el) => (s, f, x) => !!x && !!x.el && x.el !== el && x.el !== "sun";
  const anyArmor = (s, f) => { if (!PX) return false; const w = PX.worn(s, f); return !w.bare; };
  const strong = (f) => { const e = f.e || {}; return !!(e.boss || e.qboss || e.danger === "high" || f.bf || (f.tags && (f.tags.has("elite") || f.tags.has("dragon") || f.tags.has("boss")))); };
  const noCull = (f) => { const e = f.e || {}; return !!(e.boss || e.qboss || f.bf || e.player || e.pvp || e.friendly); };
  const caster = (f) => (typeof MAGIC !== "undefined" && MAGIC.isCaster ? MAGIC.isCaster(f) : false) || !!(f.tags && (f.tags.has("mage") || f.tags.has("dragon"))) || !!(f.fp && f.fp.caster) || !!f.eMagic;

  /* [skill, id, name, ranks, req by rank, needs (any one), desc, fx, Polish name, Polish desc, style group] */
  const H = ["humanoid"], UNDEAD = ["undead"], CONSTRUCT = ["construct"];
  const LIST = [
    // ================================================================ One-Handed
    ["One-Handed", "oh_parry", "Parry Master", 3, [30, 50, 70], ["armsman"], "Style. With a one-handed weapon and no shield you parry 8/12/16% of blows from foes that aren't casting: no damage, and your next strike is a riposte (+50%).", [["parry", [0.08, 0.12, 0.16], { sk: "One-Handed", noShield: 1 }]], "Mistrz parowania", "Styl. Z bronią jednoręczną i bez tarczy parujesz 8/12/16% ciosów wrogów, którzy nie rzucają czarów: zero obrażeń, a twój następny cios to riposta (+50%).", "oh"],
    ["One-Handed", "oh_fury", "Berserker's Fury", 2, [30, 60], ["armsman"], "Style. Every blow you take builds Fury (up to 5 stacks); each stack gives one-handed attacks 6/10% more damage. Fury cools by one each turn nobody hits you.", [["ragegain", 1, {}], ["out", [0.06, 0.1], { sk: "One-Handed", per: rage }]], "Szał berserkera", "Styl. Każdy cios, który przyjmujesz, buduje Szał (do 5 ładunków); każdy daje atakom jednoręcznym 6/10% więcej obrażeń. Szał stygnie o jeden w każdej turze, w której nikt cię nie trafi.", "oh"],
    ["One-Handed", "oh_spellsword", "Spellsword", 2, [30, 60], ["armsman"], "Style. One-handed hits give back 3/6 magicka, and Destruction spells do 10/20% more while a one-handed weapon is in your hand.", [["hitmp", [3, 6], { sk: "One-Handed" }], ["spout", [0.1, 0.2], { school: "Destruction", fn: ohInHand }]], "Miecz i czar", "Styl. Trafienia bronią jednoręczną oddają 3/6 Magii, a czary Zniszczenia zadają 10/20% więcej, gdy trzymasz broń jednoręczną.", "oh"],
    ["One-Handed", "oh_flow", "Blade Flow", 3, [40, 60, 80], ["fighting_stance"], "Every one-handed hit in a row builds momentum (up to 5): 3/5/7% more damage per stack. A blow on you resets it.", [["momgain", 1, { sk: "One-Handed" }], ["out", [0.03, 0.05, 0.07], { sk: "One-Handed", per: mom }]], "Płynne ostrze", "Każde kolejne trafienie bronią jednoręczną buduje rozpęd (do 5): 3/5/7% więcej obrażeń na ładunek. Cios w ciebie go zeruje.", ""],
    ["One-Handed", "oh_vital", "Vital Strike", 2, [50, 80], ["bladesman", "bone_breaker", "hack_and_slash"], "One-handed power attacks open a wound that bleeds 4/8 a turn, and finish off a foe (not a boss) left under 8/12% health.", [["bleed", [4, 8], { sk: "One-Handed", power: 1 }], ["cull", [0.08, 0.12], { sk: "One-Handed", power: 1 }]], "Cios w serce", "Potężne ataki bronią jednoręczną otwierają ranę krwawiącą za 4/8 na turę i dobijają wroga (nie bossa), któremu zostało mniej niż 8/12% zdrowia.", ""],
    ["One-Handed", "oh_feint", "Feint", 1, [60], ["fighting_stance"], "After a one-handed power attack lands, your next normal attack does 30% more.", [["chain", 1, { sk: "One-Handed" }], ["out", 0.3, { sk: "One-Handed", normal: 1, fn: afterPa }]], "Zwód", "Gdy potężny atak bronią jednoręczną trafi, twój następny zwykły atak zadaje 30% więcej.", ""],
    ["One-Handed", "oh_sunder", "Sunder Guard", 2, [50, 75], ["bone_breaker", "hack_and_slash"], "Each one-handed hit dents the foe's guard (up to 5 dents): its blows on you are 2/3% weaker per dent.", [["sunder", 1, { sk: "One-Handed" }], ["in", [-0.02, -0.03], { per: sund }]], "Rozbita garda", "Każde trafienie bronią jednoręczną robi wgniecenie w gardzie wroga (do 5): jego ciosy w ciebie są o 2/3% słabsze na wgniecenie.", ""],

    // ================================================================ Two-Handed
    ["Two-Handed", "th_reaver", "Reaver", 2, [30, 60], ["barbarian"], "Style. Two-handed hits drink 6/10% of the damage back as health.", [["leech", [0.06, 0.1], { sk: "Two-Handed" }]], "Żniwiarz", "Styl. Trafienia bronią dwuręczną oddają ci 6/10% zadanych obrażeń jako zdrowie.", "th"],
    ["Two-Handed", "th_executioner", "Executioner", 2, [30, 60], ["barbarian"], "Style. Two-handed blows do 15/25% more to foes under half health, and finish off a foe (not a boss) under 8/12%.", [["out", [0.15, 0.25], { sk: "Two-Handed", fn: foeHalf }], ["cull", [0.08, 0.12], { sk: "Two-Handed" }]], "Kat z toporem", "Styl. Ciosy bronią dwuręczną zadają 15/25% więcej wrogom poniżej połowy zdrowia i dobijają wroga (nie bossa) poniżej 8/12%.", "th"],
    ["Two-Handed", "th_irontide", "Iron Tide", 2, [30, 60], ["barbarian"], "Style. With a two-handed weapon you take 6/10% less damage, and power attacks cost 10/20% less stamina.", [["in", [-0.06, -0.1], { sk: "Two-Handed" }], ["pa", [-0.1, -0.2], { sk: "Two-Handed" }]], "Żelazny przypływ", "Styl. Z bronią dwuręczną dostajesz 6/10% mniej obrażeń, a potężne ataki kosztują o 10/20% mniej Wytrzymałości.", "th"],
    ["Two-Handed", "th_bloodrage", "Blood Rage", 3, [40, 60, 80], ["champions_stance"], "Every blow you take builds Rage (up to 5 stacks): 4/6/8% more two-handed damage per stack. It cools by one each turn nobody hits you.", [["ragegain", 1, {}], ["out", [0.04, 0.06, 0.08], { sk: "Two-Handed", per: rage }]], "Krwawy gniew", "Każdy przyjęty cios buduje Gniew (do 5 ładunków): 4/6/8% więcej obrażeń bronią dwuręczną na ładunek. Stygnie o jeden w każdej turze bez ciosu w ciebie.", ""],
    ["Two-Handed", "th_crush", "Crushing Blows", 2, [50, 75], ["skullcrusher", "limbsplitter", "deep_wounds"], "Two-handed power attacks stagger the foe 15/25% of the time and dent its guard twice (each dent: its blows 3% weaker, up to 5).", [["stag", [0.15, 0.25], { sk: "Two-Handed", power: 1 }], ["sunder", 2, { sk: "Two-Handed", power: 1 }], ["in", -0.03, { per: sund }]], "Miażdżące ciosy", "Potężne ataki bronią dwuręczną ogłuszają wroga w 15/25% przypadków i dwa razy wgniatają jego gardę (każde wgniecenie: jego ciosy o 3% słabsze, do 5).", ""],
    ["Two-Handed", "th_swing", "Unstoppable Swing", 2, [50, 80], ["heavy_momentum", "champions_stance"], "Every two-handed hit in a row builds momentum (up to 5): 4/6% more damage per stack. A blow on you resets it.", [["momgain", 1, { sk: "Two-Handed" }], ["out", [0.04, 0.06], { sk: "Two-Handed", per: mom }]], "Niepowstrzymany zamach", "Każde kolejne trafienie bronią dwuręczną buduje rozpęd (do 5): 4/6% więcej obrażeń na ładunek. Cios w ciebie go zeruje.", ""],
    ["Two-Handed", "th_thunder", "Rolling Thunder", 2, [60, 85], ["devastating_blow", "sweep"], "Two-handed power attacks give back 12/20 stamina when they land.", [["hitsp", [12, 20], { sk: "Two-Handed", power: 1 }]], "Toczący się grzmot", "Potężne ataki bronią dwuręczną oddają 12/20 Wytrzymałości, gdy trafią.", ""],
    ["Two-Handed", "th_titan", "Titan's Grip", 1, [90], ["warmaster", "unstoppable"], "Two-handed attacks do 25% more to big foes: giants, trolls, mammoths, dragons.", [["out", 0.25, { sk: "Two-Handed", big: 1 }]], "Chwyt tytana", "Ataki bronią dwuręczną zadają 25% więcej wielkim wrogom: olbrzymom, trollom, mamutom, smokom.", ""],

    // ================================================================ Archery
    ["Archery", "ar_quickshot", "Quick-Shot Style", 2, [30, 60], ["overdraw"], "Style. Normal shots in a row build momentum (up to 5): 4/7% more damage per stack. Power shots cost 15/25% less stamina.", [["momgain", 1, { sk: "Archery", normal: 1 }], ["out", [0.04, 0.07], { sk: "Archery", normal: 1, per: mom }], ["pa", [-0.15, -0.25], { sk: "Archery" }]], "Styl szybkiego strzału", "Styl. Kolejne zwykłe strzały budują rozpęd (do 5): 4/7% więcej obrażeń na ładunek. Potężne strzały kosztują o 15/25% mniej Wytrzymałości.", "ar"],
    ["Archery", "ar_sniper", "Sniper Style", 2, [30, 60], ["overdraw"], "Style. Power shots mark the foe for 2 turns, and all your hits on a marked foe do 15/25% more. Your first shot of a fight does 20/35% more.", [["markon", 1, { sk: "Archery", power: 1 }], ["out", [0.15, 0.25], { fn: marked }], ["out", [0.2, 0.35], { sk: "Archery", first: 1 }]], "Styl snajpera", "Styl. Potężne strzały oznaczają wroga na 2 tury, a wszystkie twoje trafienia w oznaczonego zadają 15/25% więcej. Pierwszy strzał w walce zadaje 20/35% więcej.", "ar"],
    ["Archery", "ar_barbed", "Barbed Arrows", 2, [40, 70], ["critical_shot", "eagle_eye"], "Your arrows and bolts leave barbs that bleed for 3/6 a turn.", [["bleed", [3, 6], { sk: "Archery" }]], "Zadziorne groty", "Twoje strzały i bełty zostawiają zadziory, które krwawią za 3/6 na turę.", ""],
    ["Archery", "ar_elemental", "Elemental Arrows", 3, [50, 70, 90], ["steady_hand", "power_shot"], "Each arrow has a 8/12/16% chance to burn, chill or jolt the foe (the elements take turns).", [["edge", [0.08, 0.12, 0.16], { sk: "Archery" }]], "Żywiołowe strzały", "Każda strzała ma 8/12/16% szansy, by podpalić, zmrozić lub porazić wroga (żywioły na zmianę).", ""],
    ["Archery", "ar_headhunter", "Headhunter", 1, [80], ["power_shot", "marksman"], "Power shots finish off a foe (not a boss) left under 10% health.", [["cull", 0.1, { sk: "Archery", power: 1 }]], "Łowca głów", "Potężne strzały dobijają wroga (nie bossa), któremu zostało mniej niż 10% zdrowia.", ""],
    ["Archery", "ar_rhythm", "Hunter's Rhythm", 2, [40, 70], ["hunters_discipline", "quick_shot"], "Arrows that land give back 4/8 stamina.", [["hitsp", [4, 8], { sk: "Archery" }]], "Rytm łowcy", "Strzały, które trafią, oddają 4/8 Wytrzymałości.", ""],
    ["Archery", "ar_pin", "Pinning Shot", 1, [60], ["power_shot"], "Power shots pin the foe in place 8% of the time (it loses its next moves).", [["para", 0.08, { sk: "Archery", power: 1 }]], "Przyszpilenie", "Potężne strzały w 8% przypadków przyszpilają wroga (traci kolejne ruchy).", ""],
    ["Archery", "ar_deadeye", "Dead Eye", 2, [60, 90], ["eagle_eye"], "Bows and crossbows hit 5/10% more often, and do 10/20% more to a marked foe.", [["hit", [0.05, 0.1], { sk: "Archery" }], ["out", [0.1, 0.2], { sk: "Archery", fn: marked }]], "Martwe oko", "Łuki i kusze trafiają o 5/10% częściej i zadają 10/20% więcej oznaczonemu wrogowi.", ""],

    // ================================================================ Blocking
    ["Blocking", "bl_counter", "Counter-Bash Style", 2, [30, 60], ["shield_wall"], "Style. When you block a blow, 20/35% of the time you bash back for 60% of your weapon damage.", [["bcounter", [0.2, 0.35], {}]], "Styl kontry tarczą", "Styl. Gdy zablokujesz cios, w 20/35% przypadków oddajesz uderzeniem za 60% obrażeń twojej broni.", "bl"],
    ["Blocking", "bl_turtle", "Turtle Style", 2, [30, 60], ["shield_wall"], "Style. With a shield you block 8/12% more, blocking costs 20/35% less stamina, and every blocked blow gives back 5/8 stamina.", [["block", [0.08, 0.12], { shield: 1 }], ["blockcost", [0.2, 0.35], {}], ["blocksp", [5, 8], {}]], "Styl żółwia", "Styl. Z tarczą blokujesz o 8/12% więcej, blok kosztuje o 20/35% mniej Wytrzymałości, a każdy zablokowany cios oddaje 5/8 Wytrzymałości.", "bl"],
    ["Blocking", "bl_spite", "Spiteful Guard", 2, [30, 60], ["shield_wall"], "Style. After you block a blow, your next attack does 25/40% more.", [["spite", 1, {}], ["out", [0.25, 0.4], { fn: counter }]], "Złośliwa garda", "Styl. Po zablokowaniu ciosu twój następny atak zadaje 25/40% więcej.", "bl"],
    ["Blocking", "bl_spellshield", "Spell Shield", 2, [40, 70], ["elemental_protection", "deflect_arrows"], "Blocking magic: you take 8/15% less from mages and dragons while blocking, and each blocked spell gives back 6/12 magicka.", [["in", [-0.08, -0.15], { blocking: 1, magic: 1 }], ["blockmp", [6, 12], {}]], "Tarcza zaklęć", "Blok przeciw magii: podczas bloku dostajesz 8/15% mniej od magów i smoków, a każdy zablokowany czar oddaje 6/12 Magii.", ""],
    ["Blocking", "bl_slam", "Shield Slam", 2, [50, 80], ["power_bash"], "Every blow you block has a 8/12% chance to stagger the foe.", [["blockstag", [0.08, 0.12], {}]], "Uderzenie tarczą", "Każdy zablokowany cios ma 8/12% szansy, by ogłuszyć wroga.", ""],
    ["Blocking", "bl_bulwark", "Living Bulwark", 1, [80], ["guardian", "block_runner"], "With a shield on your arm, blows hurt you 6% less and your followers hit 10% harder.", [["in", -0.06, { shield: 1 }], ["allies", 0.1, { shield: 1 }]], "Żywy bastion", "Z tarczą na ręce ciosy ranią cię o 6% mniej, a twoi towarzysze biją o 10% mocniej.", ""],

    // ================================================================ Heavy Armor
    ["Heavy Armor", "ha_spikes", "Spiked Plate", 2, [30, 60], ["juggernaut"], "Style. In heavy armor, foes that strike you take 10/18% of the blow back.", [["thorns", [0.1, 0.18], { heavy: 1 }]], "Kolczasta zbroja", "Styl. W ciężkiej zbroi wrogowie, którzy cię uderzą, dostają z powrotem 10/18% ciosu.", "ha"],
    ["Heavy Armor", "ha_charge", "Unstoppable Charge", 2, [30, 60], ["juggernaut"], "Style. In heavy armor, your first strike of a fight does 25/40% more and staggers the foe 20/35% of the time.", [["out", [0.25, 0.4], { heavy: 1, first: 1 }], ["stag", [0.2, 0.35], { heavy: 1, first: 1 }]], "Niepowstrzymana szarża", "Styl. W ciężkiej zbroi twój pierwszy cios w walce zadaje 25/40% więcej i ogłusza wroga w 20/35% przypadków.", "ha"],
    ["Heavy Armor", "ha_bastion", "Bastion", 2, [30, 60], ["juggernaut"], "Style. In heavy armor, once a fight when you drop under 35% health you heal 15/25% of your max.", [["laststand", [0.15, 0.25], { heavy: 1 }]], "Bastion", "Styl. W ciężkiej zbroi raz na walkę, gdy spadniesz poniżej 35% zdrowia, leczysz 15/25% maksimum.", "ha"],
    ["Heavy Armor", "ha_ironwill", "Iron Will", 3, [40, 60, 80], ["well_fitted"], "In heavy armor every blow you take hardens you (up to 5 stacks): 1/2/3% less damage per stack. Quiet turns soften it again.", [["gritgain", 1, { heavy: 1 }], ["in", [-0.01, -0.02, -0.03], { heavy: 1, per: grit }]], "Żelazna wola", "W ciężkiej zbroi każdy przyjęty cios cię hartuje (do 5 ładunków): 1/2/3% mniej obrażeń na ładunek. Spokojne tury znów to osłabiają.", ""],
    ["Heavy Armor", "ha_weight", "Weight of Steel", 2, [50, 80], ["cushioned", "fists_of_steel"], "In heavy armor your hits dent the foe's guard (up to 5 dents): its blows on you are 2/3% weaker per dent.", [["sunder", 1, { heavy: 1 }], ["in", [-0.02, -0.03], { per: sund }]], "Ciężar stali", "W ciężkiej zbroi twoje trafienia wgniatają gardę wroga (do 5): jego ciosy w ciebie są o 2/3% słabsze na wgniecenie.", ""],
    ["Heavy Armor", "ha_dragonplate", "Dragonplate Discipline", 1, [90], ["tower_of_strength", "fortress"], "In heavy armor, burns, chills and jolts on you end a turn sooner, and mages and dragons hurt you 10% less.", [["statusshort", 1, { heavy: 1 }], ["in", -0.1, { heavy: 1, magic: 1 }]], "Dyscyplina smoczej płyty", "W ciężkiej zbroi oparzenia, mróz i porażenia na tobie kończą się turę wcześniej, a magowie i smoki ranią cię o 10% mniej.", ""],

    // ================================================================ Light Armor
    ["Light Armor", "la_skirmisher", "Skirmisher", 2, [30, 60], ["agile_defender"], "Style. In light armor, every blow that misses you gives back 8/15 stamina and readies a riposte (+50%).", [["missp", [8, 15], { light: 1 }], ["missriposte", 1, { light: 1 }]], "Harcownik", "Styl. W lekkiej zbroi każdy chybiony cios w ciebie oddaje 8/15 Wytrzymałości i szykuje ripostę (+50%).", "la"],
    ["Light Armor", "la_shadowmail", "Shadow Mail", 2, [30, 60], ["agile_defender"], "Style. In light armor, sneak attacks do 15/30% more, and when a foe misses you, 10/20% of the time you slip back into the shadows.", [["out", [0.15, 0.3], { light: 1, sneak: 1 }], ["vanish", [0.1, 0.2], { light: 1 }]], "Kolczuga cieni", "Styl. W lekkiej zbroi ataki z ukrycia zadają 15/30% więcej, a gdy wróg chybi, w 10/20% przypadków wtapiasz się z powrotem w cień.", "la"],
    ["Light Armor", "la_duelist", "Swift Duelist", 2, [30, 60], ["agile_defender"], "Style. In light armor you dodge 5/8% more often, and every dodge readies a riposte (+50%).", [["dodge", [0.05, 0.08], { light: 1 }], ["riposte", 1, { light: 1 }]], "Zwinny szermierz", "Styl. W lekkiej zbroi unikasz o 5/8% częściej, a każdy unik szykuje ripostę (+50%).", "la"],
    ["Light Armor", "la_windrunner", "Windrunner", 2, [40, 70], ["custom_fit"], "In light armor, every hit you land gives back 3/6 stamina.", [["hitsp", [3, 6], { light: 1 }]], "Biegnący z wiatrem", "W lekkiej zbroi każde twoje trafienie oddaje 3/6 Wytrzymałości.", ""],
    ["Light Armor", "la_dance", "Dance of Blades", 2, [50, 80], ["unhindered"], "In light armor every hit in a row builds momentum (up to 5): 3/5% more damage per stack. A blow on you resets it.", [["momgain", 1, { light: 1 }], ["out", [0.03, 0.05], { light: 1, per: mom }]], "Taniec ostrzy", "W lekkiej zbroi każde kolejne trafienie buduje rozpęd (do 5): 3/5% więcej obrażeń na ładunek. Cios w ciebie go zeruje.", ""],
    ["Light Armor", "la_secondskin", "Second Skin", 1, [80], ["wind_walker", "deft_movement"], "In light armor, once a fight when you drop under 35% health you heal 15% of your max.", [["laststand", 0.15, { light: 1 }]], "Druga skóra", "W lekkiej zbroi raz na walkę, gdy spadniesz poniżej 35% zdrowia, leczysz 15% maksimum.", ""],

    // ================================================================ Medium Armor
    ["Medium Armor", "ma_balance", "Battle Balance", 2, [30, 60], ["chain_drills"], "Style. In medium armor you take 5/8% less damage and deal 5/8% more.", [["in", [-0.05, -0.08], { medium: 1 }], ["out", [0.05, 0.08], { medium: 1 }]], "Bitewna równowaga", "Styl. W średniej zbroi dostajesz 5/8% mniej obrażeń i zadajesz 5/8% więcej.", "ma"],
    ["Medium Armor", "ma_scout", "Scout's Harness", 2, [30, 60], ["chain_drills"], "Style. In medium armor, bows, crossbows and spears do 10/18% more, and landed hits give back 3/5 stamina.", [["out", [0.1, 0.18], { medium: 1, sk: "Archery" }], ["out", [0.1, 0.18], { medium: 1, sk: "Spear" }], ["hitsp", [3, 5], { medium: 1 }]], "Uprząż zwiadowcy", "Styl. W średniej zbroi łuki, kusze i włócznie zadają 10/18% więcej, a trafienia oddają 3/5 Wytrzymałości.", "ma"],
    ["Medium Armor", "ma_adaptive", "Adaptive Plates", 2, [30, 60], ["chain_drills"], "Style. In medium armor every blow you take hardens you (up to 5 stacks): 2/3% less damage per stack.", [["gritgain", 1, { medium: 1 }], ["in", [-0.02, -0.03], { medium: 1, per: grit }]], "Płyty adaptacyjne", "Styl. W średniej zbroi każdy przyjęty cios cię hartuje (do 5 ładunków): 2/3% mniej obrażeń na ładunek.", "ma"],
    ["Medium Armor", "ma_fieldplates", "Field Plates", 1, [60], ["layered", "riveted"], "In medium armor, once a fight when you drop under 35% health you heal 15% of your max.", [["laststand", 0.15, { medium: 1 }]], "Płyty polowe", "W średniej zbroi raz na walkę, gdy spadniesz poniżej 35% zdrowia, leczysz 15% maksimum.", ""],
    ["Medium Armor", "ma_barbs", "Riveted Barbs", 2, [50, 80], ["riveted", "glancing_blows"], "In medium armor, foes that strike you take 6/10% of the blow back.", [["thorns", [0.06, 0.1], { medium: 1 }]], "Nitowane zadziory", "W średniej zbroi wrogowie, którzy cię uderzą, dostają z powrotem 6/10% ciosu.", ""],

    // ================================================================ Spear
    ["Spear", "sp_hoplite", "Hoplite", 2, [20, 50], ["long_reach"], "Style. With a spear and a shield you block 6/10% more and take 5/8% less damage.", [["block", [0.06, 0.1], { sk: "Spear", shield: 1 }], ["in", [-0.05, -0.08], { sk: "Spear", shield: 1 }]], "Hoplita", "Styl. Z włócznią i tarczą blokujesz o 6/10% więcej i dostajesz 5/8% mniej obrażeń.", "sp"],
    ["Spear", "sp_dragoon", "Dragoon", 2, [20, 50], ["long_reach"], "Style. Spear hits in a row build momentum (up to 5): 4/6% more damage per stack, and 10/20% more from the saddle.", [["momgain", 1, { sk: "Spear" }], ["out", [0.04, 0.06], { sk: "Spear", per: mom }], ["out", [0.1, 0.2], { sk: "Spear", mounted: 1 }]], "Dragon", "Styl. Kolejne trafienia włócznią budują rozpęd (do 5): 4/6% więcej obrażeń na ładunek, i 10/20% więcej z siodła.", "sp"],
    ["Spear", "sp_impaler", "Impaler", 2, [50, 80], ["impale", "skewer"], "Spear power attacks bleed the foe for 4/7 a turn and dent its guard twice (its blows 3% weaker per dent, up to 5).", [["bleed", [4, 7], { sk: "Spear", power: 1 }], ["sunder", 2, { sk: "Spear", power: 1 }], ["in", -0.03, { per: sund }]], "Nadziewacz", "Potężne ataki włócznią wywołują krwawienie za 4/7 na turę i dwa razy wgniatają gardę wroga (jego ciosy o 3% słabsze na wgniecenie, do 5).", ""],
    ["Spear", "sp_holdline", "Hold the Line", 1, [60], ["keep_away", "spear_wall"], "With a spear, the first blow that lands on you each fight is 40% softer.", [["in", -0.4, { sk: "Spear", fn: firstHurt }]], "Utrzymać szyk", "Z włócznią pierwszy cios, który cię trafi w walce, jest o 40% słabszy.", ""],
    ["Spear", "sp_whirl", "Whirling Shaft", 2, [40, 70], ["long_reach"], "Normal spear attacks strike twice 6/10% of the time, and landed spear hits give back 3/5 stamina.", [["extra", [0.06, 0.1], { sk: "Spear", normal: 1 }], ["hitsp", [3, 5], { sk: "Spear" }]], "Wirujące drzewce", "Zwykłe ataki włócznią w 6/10% przypadków trafiają dwa razy, a trafienia włócznią oddają 3/5 Wytrzymałości.", ""],

    // ================================================================ Hand-to-Hand
    ["Hand-to-Hand", "hh_openhand", "Way of the Open Hand", 2, [20, 50], ["iron_fists"], "Style. Bare-handed hits give back 4/8 stamina and 2/4 magicka.", [["hitsp", [4, 8], { sk: "Hand-to-Hand" }], ["hitmp", [2, 4], { sk: "Hand-to-Hand" }]], "Droga otwartej dłoni", "Styl. Trafienia gołymi rękami oddają 4/8 Wytrzymałości i 2/4 Magii.", "hh"],
    ["Hand-to-Hand", "hh_pitfighter", "Pit Fighter", 2, [20, 50], ["iron_fists"], "Style. Every blow you take builds Fury (up to 5 stacks): 5/8% more fist damage per stack.", [["ragegain", 1, {}], ["out", [0.05, 0.08], { sk: "Hand-to-Hand", per: rage }]], "Wojownik z areny", "Styl. Każdy przyjęty cios buduje Szał (do 5 ładunków): 5/8% więcej obrażeń pięściami na ładunek.", "hh"],
    ["Hand-to-Hand", "hh_nerve", "Nerve Strikes", 2, [20, 50], ["iron_fists"], "Style. Bare-handed hits dent the foe's guard (up to 5 dents): its blows are 4/6% weaker per dent.", [["sunder", 1, { sk: "Hand-to-Hand" }], ["in", [-0.04, -0.06], { per: sund }]], "Ciosy w nerwy", "Styl. Trafienia gołymi rękami wgniatają gardę wroga (do 5): jego ciosy są o 4/6% słabsze na wgniecenie.", "hh"],
    ["Hand-to-Hand", "hh_hundred", "Hundred Fists", 2, [50, 80], ["brawler", "flurry"], "Bare-handed hits in a row build momentum (up to 5): 4/6% more damage per stack.", [["momgain", 1, { sk: "Hand-to-Hand" }], ["out", [0.04, 0.06], { sk: "Hand-to-Hand", per: mom }]], "Sto pięści", "Kolejne trafienia gołymi rękami budują rozpęd (do 5): 4/6% więcej obrażeń na ładunek.", ""],
    ["Hand-to-Hand", "hh_thunderpalm", "Thunder Palm", 2, [60, 90], ["knockout", "uppercut"], "Bare-handed hits jolt the foe 10/15% of the time.", [["edgeshock", [0.1, 0.15], { sk: "Hand-to-Hand" }]], "Gromowa dłoń", "Trafienia gołymi rękami porażają wroga w 10/15% przypadków.", ""],
    ["Hand-to-Hand", "hh_unbroken", "Unbroken", 1, [70], ["iron_body"], "Fighting bare-handed, once a fight when you drop under 35% health you heal 20% of your max.", [["laststand", 0.2, { sk: "Hand-to-Hand" }]], "Niezłomny", "Walcząc gołymi rękami, raz na walkę, gdy spadniesz poniżej 35% zdrowia, leczysz 20% maksimum.", ""],

    // ================================================================ Unarmored
    ["Unarmored", "un_manaskin", "Mana Skin", 2, [30, 60], ["monks_grace"], "Style. With no armor, 10/18% of every blow from mages and dragons turns into magicka instead of hurting you.", [["absorb", [0.1, 0.18], { bare: 1 }]], "Skóra many", "Styl. Bez zbroi 10/18% każdego ciosu od magów i smoków zamienia się w Magię zamiast cię ranić.", "un"],
    ["Unarmored", "un_formless", "Formless", 2, [30, 60], ["monks_grace"], "Style. With no armor you dodge 5/8% more often and every dodge readies a riposte (+50%).", [["dodge", [0.05, 0.08], { bare: 1 }], ["riposte", 1, { bare: 1 }]], "Bezkształtny", "Styl. Bez zbroi unikasz o 5/8% częściej, a każdy unik szykuje ripostę (+50%).", "un"],
    ["Unarmored", "un_mirror", "Mirror Robes", 2, [30, 60], ["monks_grace"], "Style. With no armor, 8/12% of blows hit a mirror image instead of you (it costs 10 magicka).", [["mirror", [0.08, 0.12], { bare: 1 }]], "Lustrzane szaty", "Styl. Bez zbroi 8/12% ciosów trafia w lustrzane odbicie zamiast w ciebie (kosztuje 10 Magii).", "un"],
    ["Unarmored", "un_meditate", "Meditation", 2, [40, 70], ["iron_skin", "light_body"], "With no armor you get back 2/4% of your magicka every turn.", [["tickmp", [0.02, 0.04], { bare: 1 }]], "Medytacja", "Bez zbroi odzyskujesz 2/4% Magii w każdej turze.", ""],
    ["Unarmored", "un_innerfire", "Inner Fire", 1, [80], ["flowing_water", "empty_mind"], "With no armor, once a fight when you drop under 35% health you heal 20% of your max.", [["laststand", 0.2, { bare: 1 }]], "Wewnętrzny ogień", "Bez zbroi raz na walkę, gdy spadniesz poniżej 35% zdrowia, leczysz 20% maksimum.", ""],

    // ================================================================ Destruction
    ["Destruction", "de_pyro", "Pyromancer", 2, [30, 60], ["novice_destruction"], "Style. Fire spells do 15/25% more and every burn you cause adds an extra stack; frost and shock spells do 10% less.", [["spout", [0.15, 0.25], { el: "fire" }], ["spout", -0.1, { fn: notEl("fire") }], ["stk", 1, { el: "burn" }]], "Piromanta", "Styl. Czary ognia zadają 15/25% więcej, a każde podpalenie dokłada dodatkowy ładunek; czary mrozu i błyskawic zadają 10% mniej.", "de"],
    ["Destruction", "de_cryo", "Cryomancer", 2, [30, 60], ["novice_destruction"], "Style. Frost spells do 15/25% more and freeze the foe solid 10/15% more often; fire and shock spells do 10% less.", [["spout", [0.15, 0.25], { el: "frost" }], ["spout", -0.1, { fn: notEl("frost") }], ["freeze", [0.1, 0.15], {}]], "Kriomanta", "Styl. Czary mrozu zadają 15/25% więcej i o 10/15% częściej zamrażają wroga na kość; czary ognia i błyskawic zadają 10% mniej.", "de"],
    ["Destruction", "de_storm", "Stormcaller", 2, [30, 60], ["novice_destruction"], "Style. Shock spells do 15/25% more and every jolt adds an extra stack; fire and frost spells do 10% less.", [["spout", [0.15, 0.25], { el: "shock" }], ["spout", -0.1, { fn: notEl("shock") }], ["stk", 1, { el: "shock" }]], "Przywoływacz burz", "Styl. Czary błyskawic zadają 15/25% więcej, a każde porażenie dokłada dodatkowy ładunek; czary ognia i mrozu zadają 10% mniej.", "de"],
    ["Destruction", "de_chaos", "Chaos Magic", 2, [50, 80], ["apprentice_destruction"], "Destruction spells echo 10/18% of the time, striking again for a third of the damage.", [["echo", [0.1, 0.18], { school: "Destruction" }]], "Magia chaosu", "Czary Zniszczenia w 10/18% przypadków odbijają się echem i uderzają ponownie za jedną trzecią obrażeń.", ""],
    ["Destruction", "de_focus", "Elemental Focus", 3, [40, 60, 80], ["augmented_flames", "augmented_frost", "augmented_shock"], "Casting the same element again and again builds focus (up to 3 stacks): 3/5/7% more damage per stack. Switching elements starts over.", [["spout", [0.03, 0.05, 0.07], { per: focusPer }]], "Żywiołowe skupienie", "Rzucanie raz za razem tego samego żywiołu buduje skupienie (do 3 ładunków): 3/5/7% więcej obrażeń na ładunek. Zmiana żywiołu zaczyna od nowa.", ""],
    ["Destruction", "de_conduit", "Mana Conduit", 2, [30, 60], ["novice_destruction"], "Destruction spells cost 8/15% less magicka.", [["scost", [0.08, 0.15], { school: "Destruction" }]], "Przewodnik many", "Czary Zniszczenia kosztują o 8/15% mniej Magii.", ""],
    ["Destruction", "de_overload", "Overload", 1, [90], ["master_destruction", "disintegrate"], "Your Destruction spells do 15% more to foes still above 75% health.", [["spout", 0.15, { school: "Destruction", fn: foeFresh }]], "Przeładowanie", "Twoje czary Zniszczenia zadają 15% więcej wrogom, którzy mają jeszcze ponad 75% zdrowia.", ""],
    ["Destruction", "de_battlemage", "Battlemage", 2, [40, 70], ["novice_destruction"], "Destruction spells that hit give back 6/12 stamina, and weapon hits give back 3/6 magicka.", [["spsp", [6, 12], { school: "Destruction" }], ["hitmp", [3, 6], {}]], "Mag bitewny", "Trafione czary Zniszczenia oddają 6/12 Wytrzymałości, a trafienia bronią oddają 3/6 Magii.", ""],
    ["Destruction", "de_markspell", "Searing Brand", 1, [60], ["impact", "rune_master"], "Destruction spells brand the foe 25% of the time: for 2 turns all your hits on it do 10% more.", [["markspell", 0.25, { school: "Destruction" }], ["out", 0.1, { fn: marked }], ["spout", 0.1, { fn: marked }]], "Palące piętno", "Czary Zniszczenia w 25% przypadków piętnują wroga: przez 2 tury wszystkie twoje trafienia w niego zadają 10% więcej.", ""],

    // ================================================================ Restoration
    ["Restoration", "re_light", "Lightbringer", 2, [30, 60], ["novice_restoration"], "Style. Healing spells heal 15/30% more, and sun spells do 20/35% more to the undead.", [["healout", [0.15, 0.3], {}], ["spout", [0.2, 0.35], { el: "sun" }]], "Niosący światło", "Styl. Czary leczące leczą o 15/30% więcej, a czary słońca zadają nieumarłym 20/35% więcej.", "re"],
    ["Restoration", "re_necro", "Necromantic Healing", 2, [30, 60], ["novice_restoration"], "Style. Your damage spells drain life: 10/18% of their damage heals you. Healing spells heal 10% less.", [["spleech", [0.1, 0.18], {}], ["healout", -0.1, {}]], "Nekromantyczne leczenie", "Styl. Twoje czary obrażeń wysysają życie: 10/18% ich obrażeń cię leczy. Czary leczące leczą o 10% mniej.", "re"],
    ["Restoration", "re_warden", "Warden of Light", 2, [30, 60], ["novice_restoration"], "Style. Healing past full health becomes a ward that soaks magic: 60/100% of the extra.", [["healward", [0.6, 1], {}]], "Strażnik światła", "Styl. Leczenie ponad pełne zdrowie staje się barierą, która chłonie magię: 60/100% nadmiaru.", "re"],
    ["Restoration", "re_resolve", "Resolute Soul", 1, [60], ["respite", "recovery"], "Once a fight, when you drop under 35% health, a burst of light heals 20% of your max.", [["laststand", 0.2, {}]], "Niezłomna dusza", "Raz na walkę, gdy spadniesz poniżej 35% zdrowia, rozbłysk światła leczy 20% maksimum.", ""],
    ["Restoration", "re_aura", "Healing Aura", 2, [50, 80], ["regeneration"], "You get back 1/2% of your health every turn of a fight.", [["regenhp", [0.01, 0.02], {}]], "Lecząca aura", "W każdej turze walki odzyskujesz 1/2% zdrowia.", ""],
    ["Restoration", "re_shepherd", "Shepherd", 2, [40, 70], ["apprentice_restoration"], "Your healing spells heal your followers and teammates 15/30% more.", [["healally", [0.15, 0.3], {}]], "Pasterz", "Twoje czary leczące leczą towarzyszy i drużynę o 15/30% więcej.", ""],
    ["Restoration", "re_purge", "Purging Light", 1, [70], ["necromage", "bane_of_night"], "Your weapons and spells do 15% more to the undead.", [["out", 0.15, { tag: UNDEAD }], ["spout", 0.15, { tag: UNDEAD }]], "Oczyszczające światło", "Twoja broń i czary zadają nieumarłym 15% więcej.", ""],

    // ================================================================ Alteration
    ["Alteration", "al_wardmage", "Ward Mage", 2, [30, 60], ["novice_alteration"], "Style. Your wards are 20/35% stronger and mend 5/10% every turn.", [["wardpow", [0.2, 0.35], {}], ["wardregen", [0.05, 0.1], {}]], "Mag barier", "Styl. Twoje bariery są o 20/35% silniejsze i odnawiają się o 5/10% w każdej turze.", "al"],
    ["Alteration", "al_transmuter", "Transmuter", 2, [30, 60], ["novice_alteration"], "Style. Your armor spells are 20/40% stronger, and with no armor worn you get 10/20 extra armor.", [["armorspell", [0.2, 0.4], {}], ["armor", [10, 20], { bare: 1 }]], "Transmutator", "Styl. Twoje czary pancerza są o 20/40% silniejsze, a bez zbroi dostajesz 10/20 dodatkowego pancerza.", "al"],
    ["Alteration", "al_blink", "Blinkstep", 2, [30, 60], ["novice_alteration"], "Style. 8/12% of blows hit a mirror image instead of you (it costs 10 magicka).", [["mirror", [0.08, 0.12], {}]], "Mignięcie", "Styl. 8/12% ciosów trafia w lustrzane odbicie zamiast w ciebie (kosztuje 10 Magii).", "al"],
    ["Alteration", "al_flow", "Arcane Flow", 2, [40, 70], ["apprentice_alteration"], "You get back 1.5/3% of your magicka every turn of a fight.", [["tickmp", [0.015, 0.03], {}]], "Tajemny przepływ", "W każdej turze walki odzyskujesz 1.5/3% Magii.", ""],
    ["Alteration", "al_nullfield", "Null Field", 2, [50, 80], ["magic_resistance"], "Mages and dragons hurt you 8/15% less.", [["in", [-0.08, -0.15], { magic: 1 }]], "Pole zerowe", "Magowie i smoki ranią cię o 8/15% mniej.", ""],
    ["Alteration", "al_timeslip", "Time Slip", 1, [90], ["master_alteration", "stability"], "Once a fight, when a blow drops you under 10% health, time slips and you heal 40.", [["avoiddeath", 40, {}]], "Poślizg czasu", "Raz na walkę, gdy cios zbije cię poniżej 10% zdrowia, czas się przesuwa i leczysz 40.", ""],

    // ================================================================ Conjuration
    ["Conjuration", "co_legion", "Summoner Lord", 2, [30, 60], ["novice_conjuration"], "Style. Your summons hit 25/45% harder.", [["minion", [0.25, 0.45], {}]], "Władca przywołań", "Styl. Twoje przywołańce biją o 25/45% mocniej.", "co"],
    ["Conjuration", "co_bond", "Soul Bond", 2, [30, 60], ["novice_conjuration"], "Style. While your summon stands, you heal 2/3% of your health every turn.", [["minheal", [0.02, 0.03], {}]], "Więź dusz", "Styl. Dopóki twój przywołaniec stoi, leczysz 2/3% zdrowia w każdej turze.", "co"],
    ["Conjuration", "co_binder", "Spirit Binder", 2, [30, 60], ["novice_conjuration"], "Style. Bound weapons hit 20/35% harder and each hit with one gives back 4/8 magicka.", [["bound", [0.2, 0.35], {}], ["hitmp", [4, 8], { fn: bound }]], "Zaklinacz duchów", "Styl. Przyzwana broń bije o 20/35% mocniej, a każde jej trafienie oddaje 4/8 Magii.", "co"],
    ["Conjuration", "co_pact", "Lasting Pact", 2, [40, 70], ["summoner", "apprentice_conjuration"], "Your summons stay 1/2 turns longer.", [["summonturns", [1, 2], {}]], "Trwały pakt", "Twoje przywołańce zostają o 1/2 tury dłużej.", ""],
    ["Conjuration", "co_bloodpact", "Blood Pact", 2, [50, 80], ["atromancy", "necromancy"], "Calling up a summon heals you 8/15% of your max health.", [["sumheal", [0.08, 0.15], {}]], "Pakt krwi", "Przywołanie przywołańca leczy cię o 8/15% maksymalnego zdrowia.", ""],
    ["Conjuration", "co_gravelord", "Grave Lord", 1, [80], ["dark_souls", "necromancy"], "Your summons hit 15% harder and stay a turn longer.", [["summon", 0.15, {}], ["summonturns", 1, {}]], "Pan grobów", "Twoje przywołańce biją o 15% mocniej i zostają o turę dłużej.", ""],

    // ================================================================ Illusion
    ["Illusion", "il_mindthief", "Mind Thief", 2, [30, 60], ["novice_illusion"], "Style. People (bandits, soldiers, mages...) hesitate 8/12% of the time and lose their move.", [["hesit", [0.08, 0.12], { tag: H }]], "Złodziej umysłów", "Styl. Ludzie (bandyci, żołnierze, magowie...) wahają się w 8/12% przypadków i tracą ruch.", "il"],
    ["Illusion", "il_dread", "Dread Lord", 2, [30, 60], ["novice_illusion"], "Style. Your fear spells are 4/8 levels stronger and last 1/2 turns longer.", [["fear", [4, 8], {}], ["calmturns", [1, 2], {}]], "Pan grozy", "Styl. Twoje czary strachu są o 4/8 poziomów silniejsze i trwają o 1/2 tury dłużej.", "il"],
    ["Illusion", "il_phantom", "Phantasmal Blades", 2, [30, 60], ["novice_illusion"], "Style. Sneak attacks do 20/35% more, and when a foe misses you 10/15% of the time you fade from sight again.", [["out", [0.2, 0.35], { sneak: 1 }], ["vanish", [0.1, 0.15], {}]], "Widmowe ostrza", "Styl. Ataki z ukrycia zadają 20/35% więcej, a gdy wróg chybi, w 10/15% przypadków znów znikasz z oczu.", "il"],
    ["Illusion", "il_mirror", "Mirror Image", 2, [50, 80], ["apprentice_illusion"], "6/10% of blows hit a mirror image instead of you (it costs 10 magicka).", [["mirror", [0.06, 0.1], {}]], "Lustrzane odbicie", "6/10% ciosów trafia w lustrzane odbicie zamiast w ciebie (kosztuje 10 Magii).", ""],
    ["Illusion", "il_velvet", "Velvet Voice", 2, [40, 70], ["animage", "kindred_mage"], "Calm spells work on foes 4/8 levels higher.", [["calm", [4, 8], {}]], "Aksamitny głos", "Czary uspokojenia działają na wrogów o 4/8 poziomów wyższych.", ""],
    ["Illusion", "il_bewilder", "Bewilder", 1, [70], ["hypnotic_gaze", "aspect_of_terror"], "Your weapon hits daze the foe 6% of the time (it loses its next moves).", [["para", 0.06, {}]], "Oszołomienie", "Twoje trafienia bronią w 6% przypadków oszałamiają wroga (traci kolejne ruchy).", ""],

    // ================================================================ Mysticism
    ["Mysticism", "my_eater", "Spell Eater", 2, [30, 60], ["spell_absorption"], "10/15% of every blow from mages and dragons becomes magicka instead of hurting you.", [["absorb", [0.1, 0.15], {}]], "Pożeracz czarów", "10/15% każdego ciosu od magów i smoków staje się Magią zamiast cię ranić.", ""],
    ["Mysticism", "my_mark", "Mystic Mark", 2, [40, 70], ["detect_life"], "Your spells mark the foe 20/35% of the time: for 2 turns all your hits on it do 12% more.", [["markspell", [0.2, 0.35], {}], ["out", 0.12, { fn: marked }], ["spout", 0.12, { fn: marked }]], "Mistyczny znak", "Twoje czary w 20/35% przypadków oznaczają wroga: przez 2 tury wszystkie twoje trafienia w niego zadają 12% więcej.", ""],
    ["Mysticism", "my_soulwell", "Soul Well", 2, [50, 80], ["soul_trap"], "You get back 2/3% of your magicka every turn of a fight.", [["tickmp", [0.02, 0.03], {}]], "Studnia dusz", "W każdej turze walki odzyskujesz 2/3% Magii.", ""],
    ["Mysticism", "my_mirror", "Mirror of Souls", 2, [50, 80], ["spell_reflection"], "Mages' and dragons' magic bounces back at them 5/10% of the time.", [["reflect", [0.05, 0.1], {}]], "Zwierciadło dusz", "Magia magów i smoków w 5/10% przypadków odbija się z powrotem w nich.", ""],
    ["Mysticism", "my_thirdeye", "Third Eye", 1, [40], ["detect_life", "telekinetic_ward"], "You see blows coming: you hit 5% more often and dodge 3% more often.", [["hit", 0.05, {}], ["dodge", 0.03, {}]], "Trzecie oko", "Widzisz nadchodzące ciosy: trafiasz o 5% częściej i unikasz o 3% częściej.", ""],

    // ================================================================ Sneak
    ["Sneak", "sn_assassin", "Silent Assassin", 2, [30, 60], ["stealth"], "Style. Sneak attacks do 20/35% more and finish off a foe left under 10/15% health.", [["out", [0.2, 0.35], { sneak: 1 }], ["sneakexec", [0.1, 0.15], {}]], "Cichy zabójca", "Styl. Ataki z ukrycia zadają 20/35% więcej i dobijają wroga, któremu zostało mniej niż 10/15% zdrowia.", "sn"],
    ["Sneak", "sn_shadowstep", "Shadowstep", 2, [30, 60], ["stealth"], "Style. When a foe misses you, 15/25% of the time you slip into the shadows: your next attack is a sneak attack.", [["vanish", [0.15, 0.25], {}]], "Krok w cień", "Styl. Gdy wróg chybi, w 15/25% przypadków wślizgujesz się w cień: twój następny atak jest atakiem z ukrycia.", "sn"],
    ["Sneak", "sn_ambusher", "Ambush Master", 2, [30, 60], ["stealth"], "Style. Your first strike of a fight does 20/35% more, even when they've seen you.", [["out", [0.2, 0.35], { first: 1 }]], "Mistrz zasadzek", "Styl. Twój pierwszy cios w walce zadaje 20/35% więcej, nawet gdy cię zauważyli.", "sn"],
    ["Sneak", "sn_shadows", "Embrace of Shadows", 2, [40, 70], ["muffled_movement", "light_foot"], "At night, in fog or in the dark, your attacks do 8/15% more and you dodge 4/6% more often.", [["out", [0.08, 0.15], { dark: 1 }], ["dodge", [0.04, 0.06], { dark: 1 }]], "Objęcia cieni", "W nocy, we mgle lub w ciemności twoje ataki zadają 8/15% więcej i unikasz o 4/6% częściej.", ""],
    ["Sneak", "sn_venom", "Envenomed", 2, [40, 70], ["backstab"], "Poisons on your weapon are 20/40% stronger.", [["poison", [0.2, 0.4], {}]], "Zatruty", "Trucizny na twojej broni są o 20/40% silniejsze.", ""],
    ["Sneak", "sn_deathmark", "Death Mark", 1, [70], ["assassins_blade", "deadly_aim"], "Sneak attacks mark the foe: for 2 turns all your hits on it do 20% more.", [["markon", 1, { sneak: 1 }], ["out", 0.2, { fn: marked }]], "Znak śmierci", "Ataki z ukrycia oznaczają wroga: przez 2 tury wszystkie twoje trafienia w niego zadają 20% więcej.", ""],
    ["Sneak", "sn_ghost", "Ghost", 2, [50, 80], ["stalker", "silent_roll"], "You are 5/10% harder to notice when you sneak up on foes.", [["hide", [5, 10], {}]], "Duch", "Gdy podkradasz się do wrogów, trudniej cię zauważyć o 5/10%.", ""],

    // ================================================================ Lockpicking
    ["Lockpicking", "lp_scavenger", "Scavenger", 2, [30, 60], ["novice_locks"], "You find 10/20% more gold in dungeons and on the road.", [["gold", [0.1, 0.2], {}]], "Padlinożerca", "Znajdujesz o 10/20% więcej złota w lochach i na drodze.", ""],
    ["Lockpicking", "lp_feather", "Feather Touch", 2, [40, 70], ["apprentice_locks"], "In the lock game you feel the sweet spot 10/20% more easily.", [["lockfeel", [0.1, 0.2], {}]], "Piórkowy dotyk", "W grze z zamkiem o 10/20% łatwiej wyczuwasz właściwe miejsce.", ""],
    ["Lockpicking", "lp_luck", "Locksmith's Luck", 2, [50, 80], ["adept_locks"], "Loot votes at the end of a dungeon roll 1/2 higher for you.", [["lootroll", [1, 2], {}]], "Szczęście ślusarza", "Głosowania o łup na końcu lochu rzucają dla ciebie o 1/2 wyżej.", ""],
    ["Lockpicking", "lp_trapwise", "Trapwise", 2, [30, 60], ["novice_locks"], "Traps hurt you 15/30% less.", [["trapdmg", [0.15, 0.3], {}]], "Znawca pułapek", "Pułapki ranią cię o 15/30% mniej.", ""],
    ["Lockpicking", "lp_breaker", "Lockbreaker", 1, [60], ["adept_locks"], "Picking a lock works 10% more often.", [["lock", 0.1, {}]], "Łamacz zamków", "Otwieranie zamków udaje się o 10% częściej.", ""],
    ["Lockpicking", "lp_tinker", "Gear Saboteur", 2, [40, 70], ["dwemer_lore", "trap_tinkerer"], "You know where machines are weak: 10/20% more damage to Dwemer constructs.", [["out", [0.1, 0.2], { tag: CONSTRUCT }], ["spout", [0.1, 0.2], { tag: CONSTRUCT }]], "Sabotażysta mechanizmów", "Wiesz, gdzie maszyny są słabe: 10/20% więcej obrażeń dwemerskim konstruktom.", ""],

    // ================================================================ Pickpocket
    ["Pickpocket", "pp_sleight", "Sleight of Hand", 2, [30, 60], ["light_fingers"], "Pickpocketing works 10/20% more often.", [["pick", [0.1, 0.2], {}]], "Sztuczka dłoni", "Kieszonkostwo udaje się o 10/20% częściej.", ""],
    ["Pickpocket", "pp_hotgoods", "Hot Goods", 2, [40, 70], ["cutpurse"], "You buy 5/10% cheaper and sell 5/10% dearer.", [["price", [0.05, 0.1], {}]], "Gorący towar", "Kupujesz o 5/10% taniej i sprzedajesz o 5/10% drożej.", ""],
    ["Pickpocket", "pp_dirtytricks", "Dirty Tricks", 2, [30, 60], ["light_fingers"], "Your first hit of a fight steals the foe's balance: it staggers 25/40% of the time.", [["stag", [0.25, 0.4], { first: 1 }]], "Brudne sztuczki", "Twoje pierwsze trafienie w walce wytrąca wroga z równowagi: w 25/40% przypadków go ogłusza.", ""],
    ["Pickpocket", "pp_cutthroat", "Cutthroat", 2, [40, 70], ["night_thief", "cutpurse"], "Daggers open wounds that bleed 3/6 a turn.", [["bleed", [3, 6], { wt: ["dagger"] }]], "Rzezimieszek", "Sztylety otwierają rany krwawiące za 3/6 na turę.", ""],
    ["Pickpocket", "pp_purse", "Purse Snatcher", 2, [50, 80], ["extra_pockets", "misdirection"], "You find 8/15% more gold in dungeons and on the road.", [["gold", [0.08, 0.15], {}]], "Wyrywacz sakiewek", "Znajdujesz o 8/15% więcej złota w lochach i na drodze.", ""],
    ["Pickpocket", "pp_slipped", "Slipped Poison", 1, [70], ["poisoned"], "Poisons on your weapon are 25% stronger.", [["poison", 0.25, {}]], "Podrzucona trucizna", "Trucizny na twojej broni są o 25% silniejsze.", ""],

    // ================================================================ Speechcraft
    ["Speechcraft", "sc_silver", "Silver Words", 2, [30, 60], ["silver_tongue"], "Style. People you fight hesitate 8/12% of the time, swayed by your words, and lose their move.", [["hesit", [0.08, 0.12], { tag: H }]], "Srebrne słowa", "Styl. Ludzie, z którymi walczysz, w 8/12% przypadków wahają się, przekonani twoimi słowami, i tracą ruch.", "sc"],
    ["Speechcraft", "sc_dread", "Dread Voice", 2, [30, 60], ["silver_tongue"], "Style. People you fight are cowed: their blows on you are 6/10% weaker.", [["in", [-0.06, -0.1], { tag: H }]], "Groźny głos", "Styl. Ludzie, z którymi walczysz, są onieśmieleni: ich ciosy w ciebie są o 6/10% słabsze.", "sc"],
    ["Speechcraft", "sc_warcaller", "Warcaller", 2, [30, 60], ["silver_tongue"], "Style. Your followers hit 10/20% harder and your healing spells heal them 10/20% more.", [["allies", [0.1, 0.2], {}], ["healally", [0.1, 0.2], {}]], "Wołający do boju", "Styl. Twoi towarzysze biją o 10/20% mocniej, a twoje czary leczące leczą ich o 10/20% więcej.", "sc"],
    ["Speechcraft", "sc_honey", "Honeyed Deals", 2, [40, 70], ["persuasion", "bribery"], "You buy 5/10% cheaper and sell 5/10% dearer.", [["price", [0.05, 0.1], {}]], "Słodkie układy", "Kupujesz o 5/10% taniej i sprzedajesz o 5/10% drożej.", ""],
    ["Speechcraft", "sc_openpalm", "Open Palm", 2, [40, 70], ["bribery"], "Bribes and fines cost you 10/20% less.", [["bribe", [0.1, 0.2], {}]], "Otwarta dłoń", "Łapówki i grzywny kosztują cię o 10/20% mniej.", ""],
    ["Speechcraft", "sc_negotiator", "Negotiator", 2, [50, 80], ["persuasion", "smooth_talker"], "Jobs and contracts pay 10/20% more.", [["job", [0.1, 0.2], {}]], "Negocjator", "Zlecenia i kontrakty płacą o 10/20% więcej.", ""],
    ["Speechcraft", "sc_skyvoice", "Voice of the Sky", 1, [80], ["commanding_voice", "thuum_mastery"], "Shouts come back 15% sooner.", [["shoutcd", 0.15, {}]], "Głos nieba", "Okrzyki wracają o 15% szybciej.", ""],

    // ================================================================ Etiquette
    ["Etiquette", "et_guest", "Welcome Guest", 2, [30, 60], ["courtly_manners"], "Inns and lodging cost you 10/20% less.", [["inn", [0.1, 0.2], {}]], "Mile widziany gość", "Karczmy i noclegi kosztują cię o 10/20% mniej.", ""],
    ["Etiquette", "et_mentor", "Mentor", 2, [40, 70], ["good_host", "proud_heritage"], "Your followers learn 10/20% faster.", [["folxp", [0.1, 0.2], {}]], "Mentor", "Twoi towarzysze uczą się o 10/20% szybciej.", ""],
    ["Etiquette", "et_banner", "Banner Bearer", 1, [50], ["courtly_manners", "noble_friends"], "Your followers hit 10% harder.", [["allies", 0.1, {}]], "Chorąży", "Twoi towarzysze biją o 10% mocniej.", ""],
    ["Etiquette", "et_runner", "Court Runner", 2, [40, 70], ["favour_of_the_court", "jarls_agent"], "Errands you send followers on take 15/30% less time.", [["errand", [0.15, 0.3], {}]], "Goniec dworu", "Sprawunki, na które wysyłasz towarzyszy, trwają o 15/30% krócej.", ""],
    ["Etiquette", "et_duello", "Code Duello", 2, [30, 60], ["courtly_manners"], "Against people, your first strike of a fight does 15/25% more.", [["out", [0.15, 0.25], { first: 1, tag: H }]], "Kodeks pojedynku", "Przeciw ludziom twój pierwszy cios w walce zadaje 15/25% więcej.", ""],
    ["Etiquette", "et_pardon", "Courtly Pardon", 1, [70], ["pardon", "diplomat"], "Fines and bribes cost you 15% less.", [["bribe", 0.15, {}]], "Dworskie ułaskawienie", "Grzywny i łapówki kosztują cię o 15% mniej.", ""],

    // ================================================================ Streetwise
    ["Streetwise", "sw_gutter", "Gutter Brawler", 2, [30, 60], ["alley_cat", "dirty_fighting"], "Normal attacks stagger the foe 6/10% of the time.", [["stag", [0.06, 0.1], { normal: 1 }]], "Rynsztokowy zabijaka", "Zwykłe ataki ogłuszają wroga w 6/10% przypadków.", ""],
    ["Streetwise", "sw_fencering", "Fence Ring", 2, [40, 70], ["underworld_contacts"], "You buy 4/8% cheaper and sell 4/8% dearer.", [["price", [0.04, 0.08], {}]], "Siatka paserów", "Kupujesz o 4/8% taniej i sprzedajesz o 4/8% drożej.", ""],
    ["Streetwise", "sw_ear", "Ear to the Ground", 2, [30, 60], ["rumour_monger"], "Rumours you hear are false 20/40% less often.", [["rumtrue", [0.2, 0.4], {}]], "Ucho przy ziemi", "Plotki, które słyszysz, są fałszywe o 20/40% rzadziej.", ""],
    ["Streetwise", "sw_shank", "Shank", 2, [40, 70], ["dirty_fighting"], "Daggers and short blades bleed the foe for 3/5 a turn.", [["bleed", [3, 5], { wt: ["dagger", "sword"] }]], "Kosa pod żebro", "Sztylety i krótkie ostrza wywołują krwawienie za 3/5 na turę.", ""],
    ["Streetwise", "sw_agents", "Street Agents", 2, [50, 80], ["fence_network", "lookout"], "Errands your followers run for you pay 10/20% better.", [["errandprice", [0.1, 0.2], {}]], "Uliczni agenci", "Sprawunki towarzyszy przynoszą o 10/20% więcej.", ""],
    ["Streetwise", "sw_grease", "Grease the Guards", 2, [40, 70], ["bribe_master", "low_profile"], "Bribes and fines cost you 10/20% less.", [["bribe", [0.1, 0.2], {}]], "Posmarowani strażnicy", "Łapówki i grzywny kosztują cię o 10/20% mniej.", ""],

    // ================================================================ Mercantile
    ["Mercantile", "me_ledger", "Ledger Keeper", 2, [30, 60], ["haggling"], "You buy 5/10% cheaper and sell 5/10% dearer.", [["price", [0.05, 0.1], {}]], "Księgowy", "Kupujesz o 5/10% taniej i sprzedajesz o 5/10% drożej.", ""],
    ["Mercantile", "me_contracts", "Contract Haggler", 2, [40, 70], ["merchant", "fence"], "Jobs and contracts pay 10/20% more.", [["job", [0.1, 0.2], {}]], "Targujący kontrakty", "Zlecenia i kontrakty płacą o 10/20% więcej.", ""],
    ["Mercantile", "me_caravan", "Caravan Master", 2, [30, 60], ["haggling"], "You carry 25/50 more.", [["carry", [25, 50], {}]], "Mistrz karawany", "Udźwigniesz o 25/50 więcej.", ""],
    ["Mercantile", "me_coinsense", "Coin Sense", 2, [50, 80], ["investor", "bargain_hunter"], "You find 10/15% more gold in dungeons and on the road.", [["gold", [0.1, 0.15], {}]], "Nos do monet", "Znajdujesz o 10/15% więcej złota w lochach i na drodze.", ""],
    ["Mercantile", "me_paidsteel", "Paid Steel", 2, [40, 70], ["merchant"], "Followers you hire and pay hit 10/15% harder.", [["allies", [0.1, 0.15], {}]], "Opłacona stal", "Najemni towarzysze, których opłacasz, biją o 10/15% mocniej.", ""],

    // ================================================================ Athletics
    ["Athletics", "at_breath", "Second Breath", 2, [30, 60], ["endurance", "second_wind"], "You get back 2/4% of your stamina every turn of a fight.", [["ticksp", [0.02, 0.04], {}]], "Drugi oddech", "W każdej turze walki odzyskujesz 2/4% Wytrzymałości.", ""],
    ["Athletics", "at_longroad", "Long Road", 2, [40, 70], ["long_strider"], "You travel 5/10% faster.", [["travel", [0.05, 0.1], {}]], "Długa droga", "Podróżujesz o 5/10% szybciej.", ""],
    ["Athletics", "at_strongback", "Strong Back", 2, [30, 60], ["pack_mule"], "You carry 25/50 more.", [["carry", [25, 50], {}]], "Mocny grzbiet", "Udźwigniesz o 25/50 więcej.", ""],
    ["Athletics", "at_tireless", "Tireless Swings", 2, [50, 80], ["endurance"], "Power attacks cost 8/15% less stamina.", [["pa", [-0.08, -0.15], {}]], "Niestrudzone zamachy", "Potężne ataki kosztują o 8/15% mniej Wytrzymałości.", ""],
    ["Athletics", "at_adrenaline", "Adrenaline", 2, [40, 70], ["second_wind", "runners_high"], "Blows you take give back 15/25% of the damage as stamina.", [["adren", [0.15, 0.25], {}]], "Adrenalina", "Przyjęte ciosy oddają 15/25% obrażeń jako Wytrzymałość.", ""],
    ["Athletics", "at_lastsprint", "Last Sprint", 1, [80], ["marathon", "iron_lungs"], "Once a fight, when you drop under 35% health, you catch your breath and heal 12% of your max.", [["laststand", 0.12, {}]], "Ostatni sprint", "Raz na walkę, gdy spadniesz poniżej 35% zdrowia, łapiesz oddech i leczysz 12% maksimum.", ""],

    // ================================================================ Acrobatics
    ["Acrobatics", "ac_acrobat", "Acrobat", 2, [30, 60], ["sure_footed", "roll"], "You dodge 4/7% more often.", [["dodge", [0.04, 0.07], {}]], "Akrobata", "Unikasz o 4/7% częściej.", ""],
    ["Acrobatics", "ac_springback", "Spring Back", 1, [50], ["roll", "tumbler"], "Every dodge, and every blow that misses you, readies a riposte (+50%).", [["riposte", 1, {}], ["missriposte", 1, {}]], "Odbicie", "Każdy unik i każdy chybiony cios w ciebie szykuje ripostę (+50%).", ""],
    ["Acrobatics", "ac_fromabove", "Death From Above", 2, [50, 80], ["leap_attack"], "Your first power attack of a fight does 25/40% more.", [["out", [0.25, 0.4], { first: 1, power: 1 }]], "Śmierć z góry", "Twój pierwszy potężny atak w walce zadaje 25/40% więcej.", ""],
    ["Acrobatics", "ac_tuck", "Tuck and Roll", 2, [40, 70], ["cat_fall", "roll"], "Big blows (over 20% of your health) are 15/25% softer.", [["in", [-0.15, -0.25], { bigHit: 0.2 }]], "Przewrót", "Wielkie ciosy (ponad 20% twojego zdrowia) są o 15/25% słabsze.", ""],
    ["Acrobatics", "ac_blur", "Blur", 2, [40, 70], ["evasion", "quick_start"], "Every blow that misses you gives back 6/12 stamina.", [["missp", [6, 12], {}]], "Rozmycie", "Każdy chybiony cios w ciebie oddaje 6/12 Wytrzymałości.", ""],
    ["Acrobatics", "ac_flow", "Acrobatic Flow", 2, [60, 90], ["blade_dancer", "feather_step"], "Hits in a row with any weapon build momentum (up to 5): 2/3% more damage per stack. A blow on you resets it.", [["momgain", 1, {}], ["out", [0.02, 0.03], { per: mom }]], "Akrobatyczny przepływ", "Kolejne trafienia dowolną bronią budują rozpęd (do 5): 2/3% więcej obrażeń na ładunek. Cios w ciebie go zeruje.", ""],

    // ================================================================ Smithing
    ["Smithing", "sm_temper", "Master Temper", 2, [40, 70], ["steel_smithing"], "Tempering at the grindstone or workbench gives 1/2 more per use.", [["temper", [1, 2], {}]], "Mistrzowskie hartowanie", "Hartowanie przy kamieniu szlifierskim lub warsztacie daje 1/2 więcej za użycie.", ""],
    ["Smithing", "sm_gemcutter", "Gem Cutter", 2, [30, 60], ["steel_smithing", "prospector"], "You find 15/30% more gems and jewellery.", [["jewelfind", [0.15, 0.3], {}]], "Szlifierz kamieni", "Znajdujesz o 15/30% więcej klejnotów i biżuterii.", ""],
    ["Smithing", "sm_commission", "Commission Smith", 2, [50, 80], ["advanced_armors", "elven_smithing"], "Crafting commissions pay 10/20% more gold.", [["cmgold", [0.1, 0.2], {}]], "Kowal na zamówienie", "Zamówienia rzemieślnicze płacą o 10/20% więcej złota.", ""],
    ["Smithing", "sm_honed", "Honed Edge", 2, [30, 60], ["steel_smithing"], "A tempered weapon does 5/10% more damage.", [["out", [0.05, 0.1], { tempered: 1 }]], "Naostrzona krawędź", "Zahartowana broń zadaje 5/10% więcej obrażeń.", ""],
    ["Smithing", "sm_plates", "Reinforced Plates", 2, [50, 80], ["advanced_armors", "dwarven_smithing"], "Your armor rating is 3/6% higher.", [["armorpct", [0.03, 0.06], {}]], "Wzmocnione płyty", "Twój pancerz jest o 3/6% wyższy.", ""],
    ["Smithing", "sm_emberforged", "Ember-Forged", 2, [60, 90], ["orcish_smithing", "ebony_smithing", "daedric_smithing"], "Exotic smithing: a tempered weapon sets the foe burning 8/12% of the time.", [["edgefire", [0.08, 0.12], { tempered: 1 }]], "Wykuty w żarze", "Egzotyczne kowalstwo: zahartowana broń w 8/12% przypadków podpala wroga.", ""],
    ["Smithing", "sm_dwemer", "Dwemer Mechanics", 2, [40, 70], ["dwarven_smithing", "dwemer_tinkerer"], "You know how the machines are put together: 10/20% more damage to Dwemer constructs.", [["out", [0.1, 0.2], { tag: CONSTRUCT }]], "Dwemerska mechanika", "Wiesz, jak złożone są maszyny: 10/20% więcej obrażeń dwemerskim konstruktom.", ""],

    // ================================================================ Enchanting
    ["Enchanting", "en_chaos", "Chaos Enchanter", 2, [30, 60], ["enchanter"], "Style. Your weapon hits burn, chill or jolt the foe 6/10% of the time (the elements take turns).", [["edge", [0.06, 0.1], { weapon: 1 }]], "Zaklinacz chaosu", "Styl. Twoje trafienia bronią w 6/10% przypadków podpalają, mrożą lub porażają wroga (żywioły na zmianę).", "en"],
    ["Enchanting", "en_runeweaver", "Rune Weaver", 2, [30, 60], ["enchanter"], "Style. Your runes hit 20/35% harder and your wards are 10/20% stronger.", [["spell", [0.2, 0.35], { kind: "rune" }], ["wardpow", [0.1, 0.2], {}]], "Tkacz run", "Styl. Twoje runy biją o 20/35% mocniej, a bariery są o 10/20% silniejsze.", "en"],
    ["Enchanting", "en_chargemaster", "Charge Master", 2, [30, 60], ["enchanter"], "Style. Enchanted weapon effects are 15/25% stronger and use 10/20% less charge.", [["enchhit", [0.15, 0.25], {}], ["enchcost", [0.1, 0.2], {}]], "Mistrz ładunku", "Styl. Zaklęcia na broni są o 15/25% silniejsze i zużywają o 10/20% mniej ładunku.", "en"],
    ["Enchanting", "en_weave", "Arcane Weave", 2, [50, 80], ["insightful_enchanter", "corpus_enchanter"], "Enchantments you make are 5/10% stronger.", [["ench", [0.05, 0.1], {}]], "Tajemny splot", "Zaklęcia, które tworzysz, są o 5/10% silniejsze.", ""],
    ["Enchanting", "en_lingering", "Lingering Charge", 1, [60], ["fire_enchanter", "frost_enchanter", "storm_enchanter"], "Burns, chills and jolts from your enchanted blows last a turn longer.", [["enchstatus", 1, {}]], "Trwały ładunek", "Oparzenia, mróz i porażenia z twoich zaklętych ciosów trwają o turę dłużej.", ""],
    ["Enchanting", "en_soulspark", "Soul Spark", 2, [40, 70], ["soul_squeezer", "soul_siphon"], "Every foe you slay tops up your weapon's charge 5/10% more.", [["siphon", [0.05, 0.1], {}]], "Iskra duszy", "Każdy zabity wróg doładowuje twoją broń o 5/10% więcej.", ""],

    // ================================================================ Alchemy
    ["Alchemy", "alc_mutagen", "Mutagenic Draughts", 2, [30, 60], ["alchemist"], "Style. Health potions you drink in a fight heal 20/35% more, and the mix lingers in your blood: 1/2% health back every turn.", [["potion", [0.2, 0.35], {}], ["regenhp", [0.01, 0.02], {}]], "Mutagenne mikstury", "Styl. Mikstury zdrowia wypite w walce leczą o 20/35% więcej, a mieszanka zostaje we krwi: 1/2% zdrowia z powrotem w każdej turze.", "alc"],
    ["Alchemy", "alc_toxic", "Toxicologist", 2, [30, 60], ["alchemist"], "Style. Poisons on your weapon are 25/50% stronger, and venomous foes hurt you 10/15% less.", [["poison", [0.25, 0.5], {}], ["in", [-0.1, -0.15], { venom: 1 }]], "Toksykolog", "Styl. Trucizny na twojej broni są o 25/50% silniejsze, a jadowici wrogowie ranią cię o 10/15% mniej.", "alc"],
    ["Alchemy", "alc_volatile", "Volatile Mixtures", 2, [30, 60], ["alchemist"], "Style. Alchemical fire on your blade: weapon hits set the foe burning 6/10% of the time.", [["edgefire", [0.06, 0.1], { weapon: 1 }]], "Lotne mieszanki", "Styl. Alchemiczny ogień na ostrzu: trafienia bronią w 6/10% przypadków podpalają wroga.", "alc"],
    ["Alchemy", "alc_brewer", "Master Brewer", 2, [50, 80], ["benefactor", "poisoner"], "Potions you brew are 5/10% stronger.", [["alch", [0.05, 0.1], {}]], "Mistrz warzenia", "Mikstury, które warzysz, są o 5/10% silniejsze.", ""],
    ["Alchemy", "alc_stims", "Stimulants", 2, [40, 70], ["physician", "field_medic"], "You get back 2/3% of your stamina every turn of a fight.", [["ticksp", [0.02, 0.03], {}]], "Stymulanty", "W każdej turze walki odzyskujesz 2/3% Wytrzymałości.", ""],
    ["Alchemy", "alc_mithridate", "Mithridate", 2, [40, 70], ["poisoner", "snakeblood"], "Burns, chills and jolts on you are 10/20% weaker.", [["statusres", [0.1, 0.2], {}]], "Mitrydat", "Oparzenia, mróz i porażenia na tobie są o 10/20% słabsze.", ""],
  ];

  // ------------------------------------------------------------ registration (old ids are never touched)
  const STYLE = {};   // id -> style group key "skill|grp"
  const ADDED = [];
  const PL_NAMES = {}, PL_DESC = {};
  const clean0 = (d) => String(d || "").replace(/\s*\[[^\]]*\]\s*$/, "");
  if (typeof PERKS !== "undefined" && PX) for (const [sk, id, name, ranks, req, needs, desc0, fx, plName, plDesc, grp] of LIST) {
    const tree = PERKS.TREES[sk];
    if (!tree || PERKS.BY_ID[id] || !needs.every((n) => PERKS.BY_ID[n])) continue;
    const desc = desc0 + " [OURS]";
    tree.push([id, name, ranks, req, needs, desc]);
    PERKS.BY_ID[id] = { id, name, ranks, req, needs, desc, skill: sk, style: grp ? sk + "|" + grp : null };
    PX.FX[id] = ranks > 1 ? fx.map(([k, v, c]) => [k, Array.isArray(v) ? v : Array(ranks).fill(v), c]) : fx;   // a plain number stays the same at every rank (perkfx.js would multiply it)
    if (grp) STYLE[id] = sk + "|" + grp;
    ADDED.push(id);
    if (plName) PL_NAMES[name] = plName;
    if (plDesc) PL_DESC[clean0(desc0)] = plDesc;
  }
  if (typeof PERKDESC_PL !== "undefined") Object.assign(PERKDESC_PL, PL_DESC);

  // ------------------------------------------------------------ styles: one per tree
  /* the style perk of the same group you already have, or null */
  function styleTaken(s, id) {
    const g = STYLE[id]; if (!g || !s || !s.perks) return null;
    for (const o in s.perks) if (o !== id && s.perks[o] > 0 && STYLE[o] === g) return o;
    return null;
  }
  const lockText = (o) => (typeof PERKS !== "undefined" && PERKS.BY_ID[o] ? T("You follow {perk} already: one style per tree (a perk reset frees it).").replace("{perk}", T(PERKS.BY_ID[o].name)) : T("One style per tree."));
  if (typeof PERKS !== "undefined" && !PERKS._p2x) {
    PERKS._p2x = true;
    const can0 = PERKS.canTake, take0 = PERKS.take;
    PERKS.canTake = function (s, id) { const e = can0(s, id); if (e) return e; const o = styleTaken(s, id); return o ? lockText(o) : null; };
    PERKS.take = function (s, id) { const o = styleTaken(s, id); if (o) return lockText(o); return take0(s, id); };
    PERKS.styleOf = (id) => STYLE[id] || null;
    PERKS.styleTaken = styleTaken;
  }

  // ------------------------------------------------------------ fight hooks
  const fin = (f, d) => Math.round(Math.max(0, d));
  /* a weapon hit landed (perkfx.js onHit). x = { power, sneak, sk, wt } */
  function onHit(f, x, dmg) {
    const s = f.s; if (!s || !s.perks) return "";
    const S = st(f); let label = "";
    S.counter = false;
    if (sum(s, "momgain", f, x) > 0) S.mom = Math.min(5, S.mom + 1);
    if (sum(s, "chain", f, x) > 0) S.afterPa = !!x.power; else S.afterPa = false;
    if (f.ehp > 0 && Math.random() < sum(s, "markon", f, x)) { const was = st(f).markE === f.e && S.markT > 0; S.markE = f.e; S.markT = 2; if (!was) label += " · marked"; }
    const sn = Math.floor(sum(s, "sunder", f, x));
    if (sn > 0) { if (S.sundE !== f.e) { S.sundE = f.e; S.sund = 0; } const b = S.sund; S.sund = Math.min(5, S.sund + sn); if (S.sund > b) label += ` · guard dented (${S.sund})`; }
    const lv = Math.min(0.25, sum(s, "leech", f, x));
    if (lv > 0 && dmg > 0 && f.hp > 0) { const h = Math.min(maxH(s) - f.hp, dmg * lv); if (h >= 1) { f.hp += h; label += ` · drinks ${fin(f, h)}`; } }
    const sp = sum(s, "hitsp", f, x); if (sp > 0) f.sp = Math.min(maxS(s), (f.sp || 0) + sp);
    const mp = sum(s, "hitmp", f, x); if (mp > 0) f.mp = Math.min(maxM(s), (f.mp || 0) + mp);
    // elemental edges: a fixed element, or the three taking turns
    if (f.ehp > 0 && PX) {
      for (const el of ["fire", "frost", "shock"]) { const c = Math.min(0.3, sum(s, "edge" + el, f, x)); if (c > 0 && Math.random() < c) label += PX.hitFoe(f, el, dmg, "weapon"); }
      const c = Math.min(0.3, sum(s, "edge", f, x));
      if (c > 0 && Math.random() < c) { S.edgeN = ((S.edgeN || 0) + 1) % 3; label += PX.hitFoe(f, ["fire", "frost", "shock"][S.edgeN], dmg, "weapon"); }
    }
    // culling blow: only a beaten foe, never a boss, a story foe or a player
    const t = Math.min(0.15, sum(s, "cull", f, x));
    if (t > 0 && f.ehp > 0 && !noCull(f) && f.ehp < t * (strong(f) ? 0.5 : 1) * (f.ehp0 || f.e?.health || 1)) { f.ehp = 0; label += " · finished off"; }
    return label;
  }
  /* a foe is about to swing at you (engine enemyTurnInner, after allies and misses are sorted): a string ends its move */
  function beforeHit(f) {
    const s = f.s; if (!s || !s.perks) return "";
    const S = st(f), n = f.e?.name || "The foe", mag = caster(f);
    const h = Math.min(0.2, sum(s, "hesit", f, {}));
    if (h > 0 && (f.turn || 0) - S.hesT >= 2 && Math.random() < h) { S.hesT = f.turn || 0; return `${n} hesitates and lets the moment pass`; }
    const p = Math.min(0.3, sum(s, "parry", f, {}));
    if (p > 0 && !mag && Math.random() < p) { f.riposte = true; S.momKeep = true; return `You parry ${n}'s blow · riposte ready`; }
    const m = Math.min(0.25, sum(s, "mirror", f, {}));
    if (m > 0 && (f.mp || 0) >= 10 && Math.random() < m) { f.mp -= 10; return `${n} strikes your mirror image, and it shatters`; }
    return "";
  }
  /* a foe missed you */
  function onMiss(f) {
    const s = f.s; if (!s || !s.perks) return "";
    let out = "";
    const sp = sum(s, "missp", f, {}); if (sp > 0) { f.sp = Math.min(maxS(s), (f.sp || 0) + sp); out += ` · +${Math.round(sp)} stamina`; }
    if (sum(s, "missriposte", f, {}) > 0 && !f.riposte) { f.riposte = true; out += " · riposte ready"; }
    return out;
  }
  /* a blow landed on you for dmg (after armor, blocks and wards) */
  function afterHurt(f, dmg, blocking, magic) {
    const s = f.s; if (!s || !s.perks || !(dmg > 0)) return "";
    const S = st(f); let out = "";
    S.hurt = true; S.hurts++;
    if (S.momKeep) S.momKeep = false; else S.mom = 0;
    if (sum(s, "ragegain", f, {}) > 0) S.rage = Math.min(5, S.rage + 1);
    if (sum(s, "gritgain", f, {}) > 0) S.grit = Math.min(5, S.grit + 1);
    const th = Math.min(0.5, sum(s, "thorns", f, {}));
    if (th > 0 && !magic && f.ehp > 0) { const d = dmg * th; f.ehp -= d; out += ` · spikes bite back ${fin(f, d)}`; }
    const ad = Math.min(0.5, sum(s, "adren", f, {})); if (ad > 0) f.sp = Math.min(maxS(s), (f.sp || 0) + dmg * ad);
    if (blocking) {
      if (sum(s, "spite", f, {}) > 0) S.counter = true;
      const bs = sum(s, "blocksp", f, {}); if (bs > 0) f.sp = Math.min(maxS(s), (f.sp || 0) + bs);
      const bm = magic ? sum(s, "blockmp", f, {}) : 0; if (bm > 0) f.mp = Math.min(maxM(s), (f.mp || 0) + bm);
      const bc = Math.min(0.5, sum(s, "bcounter", f, {}));
      if (bc > 0 && f.ehp > 0 && Math.random() < bc) { let d = 0; try { d = f.weaponDamage() * 0.6; } catch (e) { d = 0; } if (d > 0) { f.ehp -= d; out += ` · you bash back ${fin(f, d)}`; } }
      const bst = Math.min(0.3, sum(s, "blockstag", f, {}));
      if (bst > 0 && f.ehp > 0 && !f.stagger && Math.random() < bst) { f.stagger = true; out += " · your shield staggers it"; }
    }
    const ls = Math.min(0.3, sum(s, "laststand", f, {}));
    if (ls > 0 && !S.last && f.hp > 0 && f.hp < 0.35 * maxH(s)) { S.last = true; const hh = Math.min(maxH(s) - f.hp, maxH(s) * ls); f.hp += hh; out += ` · last stand: you rally (+${fin(f, hh)})`; }
    return out;
  }
  /* once a turn (perkfx.js tick): fury and grit cool, marks fade, mana and breath flow back */
  function tick(f, parts) {
    const s = f.s; if (!s || !s.perks) return;
    const S = st(f);
    if (!S.hurt) { if (S.rage) S.rage--; if (S.grit) S.grit--; }
    S.hurt = false;
    if (S.markT > 0) S.markT--;
    if (f.hp > 0) {
      const tm = Math.min(0.06, sum(s, "tickmp", f, {})); if (tm > 0) f.mp = Math.min(maxM(s), (f.mp || 0) + maxM(s) * tm);
      const ts = Math.min(0.06, sum(s, "ticksp", f, {})); if (ts > 0) f.sp = Math.min(maxS(s), (f.sp || 0) + maxS(s) * ts);
      const mh = Math.min(0.05, sum(s, "minheal", f, {}));
      if (mh > 0 && (f.summonTurns > 0 || (f.allies || []).some((a) => a && a.fsum))) { const h = Math.min(maxH(s) - f.hp, Math.max(1, Math.round(maxH(s) * mh))); if (h > 0) { f.hp += h; parts.push(`your bond heals you ${h}`); } }
    }
  }
  /* damage spells: x for the conditions */
  const spx = (f, sp) => ({ el: sp.element, school: sp.school, kind: "damage", magic: true });
  function spellMult(f, sp, preview) {
    const s = f && f.s; if (!s || !s.perks || !sp) return 1;
    return 1 + clamp(sum(s, "spout", f, spx(f, sp)), -0.3, 1);
  }
  function onSpell(f, sp, amt) {
    const s = f.s; if (!s || !s.perks || !(amt > 0)) return "";
    const S = st(f), x = spx(f, sp); let out = "";
    if (sp.element) { S.focus = S.lastEl === sp.element ? S.focus + 1 : 1; S.lastEl = sp.element; }
    const lv = Math.min(0.3, sum(s, "spleech", f, x));
    if (lv > 0 && f.hp > 0) { const h = Math.min(maxH(s) - f.hp, amt * lv); if (h >= 1) { f.hp += h; out += ` · drains ${fin(f, h)} life`; } }
    const ss = sum(s, "spsp", f, x); if (ss > 0) f.sp = Math.min(maxS(s), (f.sp || 0) + ss);
    if (f.ehp > 0 && Math.random() < sum(s, "markspell", f, x)) { S.markE = f.e; S.markT = 2; out += " · marked"; }
    const ec = Math.min(0.3, sum(s, "echo", f, x));
    if (ec > 0 && f.ehp > 0 && Math.random() < ec) {
      let d = amt / 3; if (strong(f)) d = Math.min(d, 0.08 * (f.ehp0 || f.e?.health || d));
      f.ehp -= d; out += ` · the spell echoes (${fin(f, d)})`;
    }
    return out;
  }
  function healMult(f) { const s = f && f.s; return s && s.perks ? 1 + clamp(sum(s, "healout", f, {}), -0.3, 1) : 1; }
  function onHeal(f, amt, over) {
    const s = f.s; if (!s || !s.perks || !(over > 0)) return;
    const w = Math.min(1, sum(s, "healward", f, {}));
    if (w > 0) { const add = over * w; f.ward = Math.max(f.ward || 0, 0) + add; f.wardMax = Math.max(f.wardMax || 0, f.ward); }
  }
  function onSummon(f) {
    const s = f.s; if (!s || !s.perks) return;
    const m = Math.min(0.6, sum(s, "minion", f, {})); if (m > 0) f.summonDmg *= 1 + m;
    const h = Math.min(0.2, sum(s, "sumheal", f, {})); if (h > 0 && f.hp > 0) f.hp = Math.min(maxH(s), f.hp + maxH(s) * h);
  }
  /* what's going on right now, for the fight's buff row: [{ k, n, text }] */
  function status(f) {
    if (!f || !f.p2x) return [];
    const S = f.p2x, o = [];
    if (S.mom) o.push({ k: "mom", n: S.mom, text: "Momentum" });
    if (S.rage) o.push({ k: "rage", n: S.rage, text: "Fury" });
    if (S.grit) o.push({ k: "grit", n: S.grit, text: "Grit" });
    if (S.sund && S.sundE === f.e) o.push({ k: "sund", n: S.sund, text: "Guard dented" });
    if (S.markT > 0 && S.markE === f.e) o.push({ k: "mark", n: S.markT, text: "Marked" });
    if (S.lastEl && S.focus > 1) o.push({ k: "focus", n: Math.min(3, S.focus - 1), text: "Focus" });
    return o;
  }

  /* small chips for the fight screen: side "me" (momentum, fury, grit, focus) or "foe" (marked, dented guard) */
  const ICONS = { mom: "»", rage: "✶", grit: "◆", focus: "◎", mark: "⌖", sund: "✕" };
  const TIPS = { mom: "Momentum: hits in a row hit harder. A blow on you resets it.", rage: "Fury: every blow you take makes you hit harder. Cools on quiet turns.", grit: "Grit: every blow you take hardens you. Softens on quiet turns.", focus: "Focus: the same element again hits harder.", mark: "Marked: your hits on it do more, for a few turns.", sund: "Guard dented: its blows on you are weaker." };
  function chipsHTML(f, side) {
    const foeSide = side === "foe";
    const h = status(f).filter((x) => (x.k === "mark" || x.k === "sund") === foeSide).map((x) => `<i class="st p2x p2x-${x.k}" data-tip="${esc(T(TIPS[x.k]))}" aria-label="${esc(T(x.text))} ${x.n}">${ICONS[x.k]}${x.n}</i>`).join("");
    return h && !foeSide ? `<div class="tbst p2x-me">${h}</div>` : h;
  }

  // ------------------------------------------------------------ the free reset after this update
  const RESPEC_KEY = "p2x1";
  const respecOpen = (s) => !!s && !!s.perks && Object.values(s.perks).some((v) => v > 0) && !(s.perkFree && s.perkFree[RESPEC_KEY]);
  /* take every perk point back for free (once). ctx.fight: a fight is on screen */
  function respec(s, ctx = {}) {
    if (!respecOpen(s)) return { err: T("Nothing to take back.") };
    if (ctx.fight || (typeof TB !== "undefined" && TB.open && ctx.fight !== false)) return { err: T("Not in the middle of a fight.") };
    const n = Object.values(s.perks).reduce((a, b) => a + (+b > 0 ? +b : 0), 0);
    s.perks = {};
    s.perkFree = { ...(s.perkFree || {}), [RESPEC_KEY]: typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000 };
    if (typeof PERKRESET !== "undefined" && PERKRESET.tidy) try { PERKRESET.tidy(s); } catch (e) { /* tidy is best effort */ }
    return { text: T("The perk trees have grown: all {n} perk points are back to spend.").replace("{n}", n), n };
  }
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function card(s) {
    if (!respecOpen(s)) return "";
    return `<div class="panel p2x-card"><h3>${esc(T("The perk trees have grown"))}</h3><p class="sub">${esc(T("Every skill now has new perks and styles to pick from. Take all your perk points back for free, once, and build again. No shrine needed."))}</p><button class="btn pri" data-act="perkreset" data-id="p2x">${esc(T("Free perk reset"))}</button></div>`;
  }
  if (typeof PERKRESET !== "undefined" && !PERKRESET._p2x) {
    PERKRESET._p2x = true;
    const hint0 = PERKRESET.hint, click0 = PERKRESET.onClick;
    PERKRESET.hint = (s) => card(s) + hint0(s);
    PERKRESET.onClick = (b, s, ui) => {
      if (b.dataset.id !== "p2x") return click0(b, s, ui);
      const r = respec(s, { fight: !!ui.fight });
      if (r.err) return ui.toast(r.err);
      if (typeof G !== "undefined" && G.note) G.note(s, r.text);
      ui.toast(r.text); ui.persist(true); ui.renderPanel(true);
    };
  }

  const count = () => ADDED.length;
  return { LIST, ADDED, STYLE, PL_NAMES, PL_DESC, count, styleTaken, onHit, beforeHit, onMiss, afterHurt, tick, spellMult, onSpell, healMult, onHeal, onSummon, status, chipsHTML, respec, respecOpen, card, RESPEC_KEY };
})();
if (typeof module !== "undefined") module.exports = PERKS2X;
