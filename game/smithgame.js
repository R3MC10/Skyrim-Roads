/* smithgame.js: what forging well gives back. [OURS]
   The forging mini-game itself is now mg_craft.js "forge" (heat the bar to the swatch's colour, fold, hammer the blade
   onto its outline, quench it straight: no bars, no clock) [mgcraft]; craftgames.js runs it and hands the result here.
   Great forging (score ≥ 0.7) has a small chance to save one piece of the main material (never more than one, never
   above 20%, fading with the day's bonus crafts like the temper bonus); the forge still uses up everything else.
   Perk: Forge Sense (Smithing, perkfx.js, id kept): the forge games are 25% more forgiving per rank (forgeheat), the
   metal cools 20% slower per blow (forgecool, mg_craft.js) and great work saves material a little more often
   (forgesave). The painted art (mg-smithing-bg, mg-smith-hammer) is used by mg_craftview.js. */
const SMITHGAME = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const perk = (s, k) => { try { return s && typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  let pending = null;   // the last forge game's result, for the material-saving roll in smithMake
  /* the chance to save one piece of the main material: only for great forging (q ≥ 0.7), fades with the day's bonus
     crafts like the temper bonus (factor), Forge Sense adds a little; never above 20% */
  function saveChance(q, factor = 1, perkSave = 0) { return q < 0.7 ? 0 : clamp(((q - 0.7) * 0.4 + perkSave) * factor, 0, 0.2); }
  /* one more roll on top of CG.smithMake: great forging may save one piece of the main material */
  function saveRoll(s, id, q, rnd = Math.random) {
    const rc = SMITH.RECIPES[id]; if (!rc) return "";
    const ch = saveChance(q, CG.factor(s, "smith"), perk(s, "forgesave"));
    if (!(ch > 0) || rnd() >= ch) return "";
    const [mat] = rc.mats[0]; G.give(s, mat, 1);
    return ` Not a scrap wasted: you save 1 ${D.ITEMS[mat].name}.`;
  }
  if (typeof CG !== "undefined") {
    const rawMake = CG.smithMake;
    CG.smithMake = (s, id, g = CG.QUICK, rnd = Math.random) => {
      const p = pending; pending = null;
      const m = rawMake(s, id, g);
      if (!p || p.grade !== g || p.id !== id || !/^You make/.test(m)) return m;
      return m + saveRoll(s, id, p.q, rnd);
    };
  }
  /* craftgames.js hands the forge result in (only a forged item, o.id, can save a scrap) */
  const _pend = (p) => { pending = p; };
  return { saveChance, saveRoll, _pend };
})();
