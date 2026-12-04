/* spellnames.js: puts OUR OWN magic names (worldnames_magic.js, MAGICNAMES) into the data. [OURS] Remigiusz, 3 Dec 2026:
   "Magic and spells should also have new original names."
   Only with the new campaign on (CAMPAIGN2), like every other new name. Ids never change (saves, hotbars, perks, network
   messages): only the shown names do.
     - spells: D.SPELLS[id].name, the tomes that teach them ("Spell Tome: <name>", the screen layer turns that into a
       Grimoire), the Polish name by id and by the new English name;
     - perks: PERKS.TREES / PERKS.BY_ID names, Polish by id;
     - shouts: POWERS.SHOUTS[id][0], Polish by id.
   The old English name is kept as .en0 on a spell (code that read a look from the name, like "storm" for the sky effects,
   reads that instead). Load after every spell, perk and shout is defined and after i18n_names_spells.js / i18n_names_perks.js.
   SPELLNAMES.on() → renamed; SPELLNAMES.en(id) / .pl(id) → a spell's new names. */
const SPELLNAMES = (() => {
  const M = typeof MAGICNAMES !== "undefined" ? MAGICNAMES : null;
  const on = () => { try { return typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(); } catch (e) { return false; } };
  const SP = {}, PK = {}, SH = {};
  if (M) {
    for (const [id, , en, pl] of M.SPELL) SP[id] = { en, pl };
    for (const [id, , en, pl] of M.PERK) PK[id] = { en, pl };
    for (const [id, , en, pl] of M.SHOUT) SH[id] = { en, pl };
  }
  let done = false;
  function apply() {
    if (done || !M || !on() || typeof D === "undefined") return;
    done = true;
    const exact = {}, spl = {}, ppl = {}, shpl = {};
    for (const [id, n] of Object.entries(SP)) {
      const sp = D.SPELLS && D.SPELLS[id]; if (!sp) continue;
      sp.en0 = sp.en0 || sp.name;
      sp.name = n.en; exact[n.en] = n.pl; spl[id] = n.pl;
      const tome = D.ITEMS && D.ITEMS[`tome_${id}`];
      if (tome) { tome.name = `Spell Tome: ${n.en}`; }
    }
    if (typeof PERKS !== "undefined") {
      for (const list of Object.values(PERKS.TREES || {})) for (const p of list) {
        const n = PK[p[0]]; if (!n) continue;
        p[1] = n.en; if (PERKS.BY_ID && PERKS.BY_ID[p[0]]) PERKS.BY_ID[p[0]].name = n.en;
        exact[n.en] = n.pl; ppl[p[0]] = n.pl;
      }
    }
    if (typeof POWERS !== "undefined" && POWERS.SHOUTS) for (const [id, n] of Object.entries(SH)) {
      const sh = POWERS.SHOUTS[id]; if (!sh) continue;
      sh[0] = n.en; exact[n.en] = n.pl; shpl[id] = n.pl;
    }
    if (typeof I18N !== "undefined") {
      try {
        if (I18N.add) I18N.add(null, exact);
        if (I18N.names) { I18N.names("spell", spl); I18N.names("perk", ppl); I18N.names("shout", shpl); }
      } catch (e) { /* English only */ }
    }
  }
  apply();
  return { on, apply, en: (id) => SP[id]?.en || null, pl: (id) => SP[id]?.pl || null, SP, PK, SH };
})();
if (typeof globalThis !== "undefined") globalThis.SPELLNAMES = SPELLNAMES;
