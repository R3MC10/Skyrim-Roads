/* nc_ember.js: EMBER POWERS for the NEW CAMPAIGN (CAMPAIGN2.md §13.6, Act III midpoint, §15.6 shout retirement). [OURS]
   Hidden: nothing changes unless CAMPAIGN2.on(S).

   The Ember (the player's secret nature) wakes at the midpoint. Its hearth powers take the fight bar's POWER place that
   dragon shouts used to hold; with the new campaign on, shouts are retired (they stay in old saves, just unusable).
     hearthlight — heal you and everyone beside you a little (allies: followers, pets, teammates' cards).
     speak_name  — speak a true name: clears Hushed / Veiled / Erased off you, breaks a foe's stolen face or sidestep
                   (a Smiler's disguise) and hurts Hollow tricksters.
     kindle      — light a fire in a frozen moment: fire damage, and a foe's "Stillness" wind-up is lost.
   Each can be used once per fight, costs stamina and 1 AP. Numbers grow with the Remembering (S.nc2.remembered, +1.5% a
   point, up to +50%) and the Restoration perk Ember Warmth (+15/30%). After the ending the Ember fades: S.nc2f.ending →
   60% strength (the doc's "weaker form"; the legend track takes over).
   Deterministic (no dice): every phone in a party fight runs the same numbers from the same state.

   Unlocks (data, story sets flags): POWERS[id].unlock = { flag } | { remembered: n }; also S.nc2f["ember:<id>"] or
   NCEMBER.unlock(S, id). API: list(S) → unlocked ids · known(S, id) · strength(S) · affordable(f, id) · act(f, id) →
   log line · preview(f, "ember:id") → { lo, hi, heal, note } · describe(a) · retired(S) (shouts off) · ACTIONS(f) →
   [[a, label]] for the fight bar. */
const NCEMBER = (() => {
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const COST_SP = 15;
  const POWERS = {
    hearthlight: { name: { en: "Hearthlight", pl: "Blask Ogniska" }, target: "self", unlock: { flag: "midpoint" },
      desc: { en: "Warmth from a fire that isn't there: heals you and everyone beside you a little.", pl: "Ciepło ognia, którego tu nie ma: leczy trochę ciebie i wszystkich przy tobie." } },
    speak_name: { name: { en: "Speak the Name", pl: "Wypowiedz Imię" }, target: "foe", unlock: { remembered: 5 },
      desc: { en: "Say a true name aloud: shakes off Hush, Veil and Erase, and tears off a stolen face.", pl: "Wypowiedz na głos prawdziwe imię: zrzucasz Ciszę, Zasłonę i Wymazanie, a skradziona twarz pęka." } },
    kindle: { name: { en: "Kindle", pl: "Roznieć" }, target: "foe", unlock: { remembered: 12 },
      desc: { en: "Light a fire in a frozen moment: burns the foe and breaks its Stillness.", pl: "Rozpal ogień w zastygłej chwili: parzy wroga i łamie jego Bezruch." } },
  };
  const IDS = Object.keys(POWERS);
  const flag = (S, k) => !!(S && S.nc2f && S.nc2f[k]);
  const remembered = (S) => { const r = S && S.nc2 && S.nc2.remembered; return Array.isArray(r) ? r.length : +r || 0; };
  const midpoint = (S) => flag(S, "midpoint") || flag(S, "quest:nc_midpoint");
  function known(S, id) {
    const P = POWERS[id]; if (!P || !on(S)) return false;
    if (flag(S, "ember:" + id) || (S.nc2 && S.nc2.ember && S.nc2.ember[id])) return true;
    const u = P.unlock || {};
    if (!midpoint(S)) return false;   // the Ember sleeps until the midpoint
    if (u.flag) return u.flag === "midpoint" ? true : flag(S, u.flag);
    if (u.remembered != null) return remembered(S) >= u.remembered;
    return true;
  }
  const list = (S) => IDS.filter((id) => known(S, id));
  function unlock(S, id) { if (!POWERS[id]) return false; S.nc2 = S.nc2 || {}; S.nc2.ember = S.nc2.ember || {}; S.nc2.ember[id] = 1; return true; }
  const rank = (S, id) => { try { return typeof PERKS !== "undefined" && PERKS.rank ? PERKS.rank(S, id) || 0 : (S.perks && S.perks[id]) || 0; } catch (e) { return 0; } };
  function strength(S) {
    const px = typeof PFX !== "undefined" && PFX.num ? PFX.num(S, "ember") : [0, 0.15, 0.3][Math.min(2, rank(S, "ember_warmth"))];   // Ember Warmth + legend picks
    let k = 1 + Math.min(0.5, 0.015 * remembered(S)) + px;
    if (flag(S, "ending")) k *= 0.6;
    return k;
  }
  const retired = (S) => on(S);   // with the new campaign on, dragon shouts are gone (§15.6); old saves keep their words
  const maxHp = (f) => { try { return G.maxHealth(f.s); } catch (e) { return f.hp0 || 100; } };
  const allyMax = (al) => al.maxHp || al.hpMax || al.max || al.hp0 || (al._ncMax = Math.max(al._ncMax || 0, al.hp || 0));
  const foeMax = (f) => (f.e && f.e.health) || f.ehp0 || f.ehp || 1;
  const usedUp = (f, id) => !!(f.ncEmb && f.ncEmb[id]);

  function affordable(f, id) {
    if (!f || !f.s || !POWERS[id] || !known(f.s, id) || usedUp(f, id)) return false;
    return (f.sp || 0) >= COST_SP;
  }
  /* the numbers a power would give right now (preview and act share them) */
  function numbers(f, id) {
    const k = strength(f.s), lvl = (f.s && f.s.level) || 1;
    if (id === "hearthlight") return { heal: Math.round(maxHp(f) * 0.14 * k), allyPct: 0.14 * k };
    if (id === "speak_name") { const tr = trickster(f); return { dmg: tr ? Math.round(foeMax(f) * 0.1 * k) : 0, trick: tr }; }
    if (id === "kindle") {
      let d = (8 + lvl * 0.9) * k;
      try { if (typeof MAGIC !== "undefined" && MAGIC.elem && f.tags) d *= MAGIC.elem(f, "fire"); } catch (e) { /* no foe tags */ }
      return { dmg: Math.round(d), still: !!(f.kit && f.kit.windup === "stilled") };
    }
    return {};
  }
  function trickster(f) {
    const e = f.e || {};
    if (f.kit && f.kit.evade > 0) return true;
    return e.ncPrince === "vaskareth" || e.ncKind === "trickster" || /smiler|mask|façade|facade/i.test(e.name || "");
  }
  function act(f, id) {
    if (!affordable(f, id)) return L({ en: "The Ember doesn't answer.", pl: "Żarzewie nie odpowiada." });
    f.ncEmb = f.ncEmb || {}; f.ncEmb[id] = 1;
    f.sp -= COST_SP;
    const n = numbers(f, id), P = POWERS[id], name = L(P.name), foe = (f.e && f.e.name) || "";
    if (id === "hearthlight") {
      const before = f.hp; f.hp = Math.min(maxHp(f), f.hp + n.heal);
      let healed = 0;
      for (const al of f.allies || []) { if (!(al.hp > 0)) continue; const m = allyMax(al); const add = Math.round(m * n.allyPct); const b = al.hp; al.hp = Math.min(m, al.hp + add); if (al.hp > b) healed++; }
      return lang() === "pl" ? `${name}: ciepło rozlewa się wokół, +${Math.round(f.hp - before)} zdrowia${healed ? ` (i ${healed} sojusznik${healed > 1 ? "ów" : ""})` : ""}`
        : `${name}: warmth spreads around you, +${Math.round(f.hp - before)} health${healed ? ` (and ${healed} ${healed > 1 ? "allies" : "ally"})` : ""}`;
    }
    if (id === "speak_name") {
      const cleared = [];
      if (f.ncHush) { f.ncHush = 0; cleared.push(L({ en: "Hush", pl: "Cisza" })); }
      if (f.ncVeil) { f.ncVeil = 0; cleared.push(L({ en: "Veil", pl: "Zasłona" })); }
      if (f.ncErased) { f.ncErased = null; cleared.push(L({ en: "Erase", pl: "Wymazanie" })); }
      if (f.kit && f.kit.evade) f.kit.evade = 0;
      if (n.dmg > 0) f.ehp -= n.dmg;
      const parts = [];
      if (cleared.length) parts.push(lang() === "pl" ? `zrzucasz: ${cleared.join(", ")}` : `you shake off ${cleared.join(", ")}`);
      if (n.trick) parts.push(lang() === "pl" ? `skradziona twarz ${foe} pęka (${n.dmg})` : `${foe}'s stolen face cracks (${n.dmg})`);
      return `${name}: ${parts.length ? parts.join("; ") : L({ en: "the name hangs in the air, warm", pl: "imię zawisa w powietrzu, ciepłe" })}`;
    }
    if (id === "kindle") {
      f.ehp -= n.dmg;
      if (n.still && f.kit) f.kit.windup = null;
      return lang() === "pl" ? `${name}: ${foe} staje w ogniu (${n.dmg})${n.still ? ", Bezruch pęka" : ""}` : `${name}: ${foe} catches fire (${n.dmg})${n.still ? ", its Stillness breaks" : ""}`;
    }
    return name;
  }
  function preview(f, a) {
    const id = String(a).split(":")[1], out = { lo: 0, hi: 0, heal: 0, note: "" };
    if (!f || !POWERS[id]) return out;
    const n = numbers(f, id);
    if (n.heal) out.heal = n.heal;
    if (n.dmg) { out.lo = out.hi = n.dmg; }
    if (id === "speak_name") out.note = L({ en: "clears Hush, Veil and Erase", pl: "zdejmuje Ciszę, Zasłonę i Wymazanie" });
    if (id === "kindle" && n.still) out.note = L({ en: "breaks its Stillness", pl: "łamie jego Bezruch" });
    return out;
  }
  /* [nc-retire] the Magic list's detail card: what it does, how strong it is now, its cost and how you got it */
  function detail(S, id) {
    const P = POWERS[id]; if (!P) return null;
    const k = strength(S), lvl = (S && S.level) || 1, pl = lang() === "pl";
    const nums = id === "hearthlight" ? (pl ? `Leczy ok. ${Math.round(14 * k)}% zdrowia tobie i sojusznikom.` : `Heals about ${Math.round(14 * k)}% health for you and your allies.`)
      : id === "kindle" ? (pl ? `Ok. ${Math.round((8 + lvl * 0.9) * k)} obrażeń od ognia (wroga osłona je pochłania).` : `About ${Math.round((8 + lvl * 0.9) * k)} fire damage (a foe's ward soaks it).`)
      : (pl ? "Na wroga ze skradzioną twarzą: też ok. 10% jego zdrowia." : "On a foe wearing a stolen face: also about 10% of its health.");
    const u = P.unlock || {};
    const how = u.remembered != null ? (pl ? `Budzi się, gdy Północ pamięta ${u.remembered} rzeczy.` : `Wakes when the north remembers ${u.remembered} things.`) : (pl ? "Obudziło się w tobie." : "It woke in you.");
    return { name: L(P.name), desc: L(P.desc), nums, cost: pl ? `${COST_SP} wytrzymałości · raz na walkę` : `${COST_SP} stamina · once a fight`, how,
      strength: pl ? `Siła: ${Math.round(k * 100)}%` : `Strength: ${Math.round(k * 100)}%` };
  }
  const describe = (a) => { const P = POWERS[String(a).split(":")[1]]; return P ? `${L(P.name)}: ${L(P.desc)}` : a; };
  /* the fight bar's power place: Ember powers instead of shouts (racial power stays) */
  function ACTIONS(f) { return IDS.filter((id) => affordable(f, id)).map((id) => ["ember:" + id, L(POWERS[id].name)]); }

  // ---- the Restoration perk (only with the new campaign on; no existing id touched)
  function addPerk() {
    if (typeof PERKS === "undefined" || typeof PFX === "undefined" || !PERKS.TREES || PERKS.BY_ID.ember_warmth) return;
    if (!(typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on())) return;
    const tree = PERKS.TREES.Restoration; if (!tree) return;
    const desc = "Your Ember powers heal and burn 15/30% more. [OURS]";
    tree.push(["ember_warmth", "Ember Warmth", 2, [40, 70], ["novice_restoration"], desc]);
    PERKS.BY_ID.ember_warmth = { id: "ember_warmth", name: "Ember Warmth", ranks: 2, req: [40, 70], needs: ["novice_restoration"], desc, skill: "Restoration" };
    PFX.FX.ember_warmth = [["ember", [0.15, 0.3], {}]];   // read through strength() via the perk rank; the key documents it
  }
  addPerk();

  if (typeof ARTTODO !== "undefined") ARTTODO.add("icon-ember", { size: "128x128", file: "icon-ember-<hearthlight|speak_name|kindle>.webp", what: "Fight-bar icons for the three Ember powers (a warm hearth glow, a spoken word as sparks, a flame in ice)", where: "nc_ember.js (fight bar power place)" });

  /* [nc-screens] code-drawn Ember marks (placeholders, ARTTODO icon-ember-<id>): a hearth flame in a ring; Speak the Name adds a mouth line, Kindle a spark.
     Used by the Magic list (ui.js), the hotbar and the fight buttons (fightctl.js). */
  function icon(id, size = 24) {
    id = String(id).replace(/^ember:/, "");
    const extra = id === "speak_name" ? '<path d="M9 17.5q3 1.6 6 0" fill="none" stroke="#f6d6a0" stroke-width="1.3" stroke-linecap="round"/>'
      : id === "kindle" ? '<path d="M17.6 6.2l1.2-1.4M18.8 8.6l1.6-.4" stroke="#ffb35c" stroke-width="1.3" stroke-linecap="round"/>' : "";
    return `<svg class="ember-ico" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="#2a160c" stroke="#d98a3d" stroke-width="1.4"/><path d="M12 4.6c.8 2.6 3.9 4 3.9 7.5a3.9 3.9 0 0 1-7.8 0c0-1.7.9-2.6 1.6-3.5.2 1.3.8 2 1.6 2.3-.4-2.2.1-4.3.7-6.3z" fill="#e98a32" stroke="#ffcf7a" stroke-width=".9" stroke-linejoin="round"/>${extra}</svg>`;
  }
  if (typeof ARTTODO !== "undefined") for (const id of IDS) ARTTODO.add(`icon-ember-${id}`, { size: "128×128", file: `icon-ember-${id}.webp`, what: `Painted icon for the Ember power ${id.replace("_", " ")} (a hearth flame, hand-drawn style)`, where: "nc_ember.js icon(): Magic list, hotbar, fight bar power slot" });
  /* [nc-screens] the hotbar's name for an Ember slot */
  const nameOf = (a) => { const P = POWERS[String(a).split(":")[1]]; return P ? L(P.name) : String(a); };
  /* [nc-screens] the hotbar's short label (a slot is ~80 px: "Hearthlight" broke mid-word) */
  const SHORT = { hearthlight: { en: "Hearth", pl: "Blask" }, speak_name: { en: "The Name", pl: "Imię" }, kindle: { en: "Kindle", pl: "Roznieć" } };
  const shortOf = (a) => { const k = String(a).split(":")[1]; return SHORT[k] ? L(SHORT[k]) : nameOf(a); };
  return { icon, nameOf, shortOf, POWERS, IDS, COST_SP, detail, on, known, list, unlock, strength, retired, affordable, act, preview, describe, ACTIONS, numbers, addPerk };
})();
if (typeof module !== "undefined") module.exports = NCEMBER;
