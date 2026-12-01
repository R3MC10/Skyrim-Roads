(() => {
  const S = __dbg.save(); S._test = true;
  // an OLD save: past the intro, no feature gating (featlock gates only heroes with S.flk)
  try { if (typeof INTRO !== "undefined" && INTRO.active(S)) INTRO.skip(S); } catch (e) { console.error("qa intro skip " + e); }
  document.querySelectorAll("#introx,.ixc").forEach((e) => e.remove());
  delete S.flk; try { FEATLOCK.apply && FEATLOCK.apply(S); } catch (e) {}
  S.level = 25; S.gold = 50000; S.perkPts = 6;
  for (const k of Object.keys(S.skills)) S.skills[k].lvl = Math.max(S.skills[k].lvl, 50);
  S.hpBonus = 150; S.spBonus = 60; S.mpBonus = 60;
  S.thaneWhiterun = true;
  S.location = "Whiterun"; [S.x, S.y] = WORLD.places.Whiterun;
  try { TOWNS.buyHome(S); } catch (e) { console.error("qa buyHome " + e); }
  S.location = "Solitude"; [S.x, S.y] = WORLD.places.Solitude; try { TOWNS.buyHome(S); } catch (e) {}
  S.location = "Whiterun"; [S.x, S.y] = WORLD.places.Whiterun;
  try { if (!S.follower) TOWNS.hire(S, "lydia"); } catch (e) { console.error("qa hire " + e); }
  try { if (!S.horse) HORSES.buy(S, "Frost"); } catch (e) { console.error("qa horse " + e); }
  const ids = ["steel_sword", "iron_sword", "elven_sword", "dwarven_sword", "steel_greatsword", "hunting_bow", "elven_bow", "iron_arrow", "steel_armor", "elven_armor", "hide_boots",
    "potion_health", "potion_magicka", "potion_stamina", "iron_ingot", "steel_ingot", "leather", "leather_strips", "firewood", "iron_ore", "corundum_ore",
    "blue_mountain_flower", "wheat", "salmon_meat", "venison", "soul_gem_petty", "soul_gem_common", "soul_gem_grand", "tome_firebolt", "tome_fast_healing", "pickaxe", "fishing_rod", "lockpick"];
  for (const id of ids) { try { G.give(S, id, 5); } catch (e) { /* not an item */ } }
  S.quests = S.quests || {};
  const q = (id, stage) => { if (!S.quests[id]) S.quests[id] = { stage, t: G.now() }; };
  q("main", 3); q("companions", 3); q("college", 2); q("thieves", 2); q("darkbrotherhood", 2); q("cw_choice", 0);
  S.words = ["fus", "ro", "dah", "wuld", "nah", "kest", "yol", "toor", "shul"]; S.souls = 4;
  S.discovered = [...new Set([...(S.discovered || []), ...Object.keys(WORLD.places).slice(0, 120)])];
  G.setHealth(S, G.maxHealth(S));
})();
