/* spellresearch.js: research your own spells at the College. [OURS: spells mod]
   Spell crafting (spellcraft.js) mixes effects of spells you already know; the Rune table (runecraft.js) builds
   Destruction and Restoration spells from runes. Research is the third way, open to every school: pick a school, an
   effect from that school (fire, healing, hexes, summons, drains...) and a shape (Bolt: one foe; Burst: the whole row,
   a bit weaker; Lingering: over time, or more stacks), then pay gold and reagents and wait while the College's scholars
   work on it (in-game hours). The tier comes from your skill in that school; the strength is 85% of what a bought spell
   of that tier does, so a researched spell is yours, never better than the best tomes.
   Results are saved like crafted spells (s.customSpells with rs: true, ids "cs_…"), so they show in the Magic menu,
   work in both fight systems, with tactics, dual casting and in party fights (partyspells.js), and come back on load.
   One research at a time; up to 6 researched spells. The Arcane Scholar perk halves the time and cuts the gold. */
const SPELLRESEARCH = (() => {
  const TIERS = ["Novice", "Apprentice", "Adept", "Expert", "Master"];
  const MAX = 6, BUDGET = 0.85, NAME_MAX = 28;
  const GOLD = [120, 300, 700, 1500, 2600], HOURS = [2, 4, 8, 12, 24];
  const RCOUNT = [1, 2, 2, 3, 4], SALTS = [1, 1, 2, 2, 3];
  //  effect: [label, school, kind, amounts by tier, magicka by tier, extra, shapes, reagent]
  const EFFECTS = {
    fire: ["Fire", "Destruction", "damage", [9, 25, 40, 60, 110], [18, 45, 110, 135, 460], { element: "fire" }, ["bolt", "burst", "linger"], "ing_fire_salts"],
    frost: ["Frost", "Destruction", "damage", [9, 25, 40, 60, 110], [19, 48, 106, 129, 480], { element: "frost" }, ["bolt", "burst", "linger"], "ing_frost_salts"],
    shock: ["Shock", "Destruction", "damage", [9, 25, 40, 60, 120], [20, 51, 100, 140, 500], { element: "shock" }, ["bolt", "burst", "linger"], "ing_void_salts"],
    heal: ["Healing", "Restoration", "heal", [12, 50, 100, 200, 240], [14, 73, 140, 287, 420], {}, ["bolt", "linger"], "ing_blue_flower"],
    sun: ["Sunlight", "Restoration", "damage", [25, 34, 40, 75, 95], [24, 60, 190, 240, 420], { element: "sun" }, ["bolt", "burst"], "ing_blue_flower"],
    ward: ["Ward", "Restoration", "ward", [40, 60, 80, 120, 200], [34, 61, 97, 210, 380], {}, ["bolt"], "ing_blue_flower"],
    armor: ["Stone skin", "Alteration", "armor", [40, 60, 80, 100, 160], [103, 194, 312, 492, 400], {}, ["bolt"], "ing_glowing_mushroom"],
    expose: ["Expose", "Alteration", "expose", [2, 3, 4, 5, 6], [24, 55, 125, 190, 380], {}, ["bolt", "linger"], "ing_glowing_mushroom"],
    summon: ["Summon", "Conjuration", "summon", [6, 12, 20, 32, 45], [70, 100, 150, 260, 430], { turns: 40 }, ["bolt"], "ing_bone_meal"],
    bound: ["Bound blade", "Conjuration", "bound", [8, 14, 22, 28, 36], [45, 80, 120, 180, 300], { skill: "One-Handed", wt: "sword" }, ["bolt"], "ing_bone_meal"],
    fear: ["Fear", "Illusion", "fear", [2, 3, 4, 5, 6], [35, 89, 170, 270, 400], {}, ["bolt"], "ing_luna_moth"],
    hex: ["Hex", "Illusion", "hex", [2, 3, 4, 5, 6], [24, 55, 125, 190, 380], {}, ["bolt", "linger"], "ing_luna_moth"],
    empower: ["Empower", "Illusion", "empower", [2, 3, 4, 5, 6], [30, 55, 125, 190, 380], {}, ["bolt", "linger"], "ing_luna_moth"],
    drain: ["Drain life", "Mysticism", "drain", [8, 18, 32, 46, 80], [24, 58, 120, 180, 400], {}, ["bolt"], "ing_ectoplasm"],
    absorb: ["Absorb magicka", "Mysticism", "absorb", [20, 26, 36, 55, 75], [40, 60, 150, 190, 330], {}, ["bolt"], "ing_ectoplasm"],
  };
  const FEAR_LVL = [5, 10, 20, 30, 40];
  const SHAPES = { bolt: ["Bolt", 1, 1, 1], burst: ["Burst", 0.75, 1.35, 1.3], linger: ["Lingering", 1, 1.25, 1.2] };   // [label, power, magicka, gold]
  const SCHOOLS = ["Destruction", "Restoration", "Alteration", "Conjuration", "Illusion", "Mysticism"];
  const PL = {
    Fire: "Ogień", Frost: "Mróz", Shock: "Porażenie", Healing: "Leczenie", Sunlight: "Słońce", Ward: "Osłona", "Stone skin": "Kamienna skóra", Expose: "Odsłonięcie",
    Summon: "Przyzwanie", "Bound blade": "Przywołane ostrze", Fear: "Strach", Hex: "Klątwa", Empower: "Wzmocnienie", "Drain life": "Wysysanie życia", "Absorb magicka": "Pochłonięcie magii",
    Bolt: "pocisk", Burst: "wybuch", Lingering: "trwanie", Novice: "nowicjusz", Apprentice: "uczeń", Adept: "adept", Expert: "ekspert", Master: "mistrz",
  };
  const tierOf = (s, school) => Math.max(0, Math.min(4, Math.floor(G.skill(s, school) / 25)));
  const effectsOf = (school) => Object.keys(EFFECTS).filter((k) => EFFECTS[k][1] === school);
  const cut = (s) => (typeof PFX !== "undefined" ? Math.min(1, PFX.sum(s, "researchcut", null, {})) : 0);
  const hourSec = () => 3600 / (G.GAME_SPEED || 12);
  const R = Math.round;

  /* what a choice would make: { part, level, base, gold, reagents, hours, name, pl } or { err } */
  function design(s, c) {
    c = c || {};
    if (!SCHOOLS.includes(c.school)) return { err: "Pick a school." };
    const e = EFFECTS[c.effect]; if (!e || e[1] !== c.school) return { err: "Pick an effect." };
    const shape = e[6].includes(c.shape) ? c.shape : null; if (!shape) return { err: "Pick a shape." };
    const [label, school, kind, amts, costs, extra, , reagent] = e, [shLabel, pw, mc, gm] = SHAPES[shape];
    const ti = tierOf(s, school), level = TIERS[ti];
    let amount = amts[ti] * BUDGET * pw, partKind = kind, more = { ...extra };
    if (shape === "burst") more.area = true;
    if (shape === "linger") {
      if (kind === "damage") { partKind = "dot"; amount = Math.max(2, amts[ti] * BUDGET * 0.4); more.turns = 4; }
      else if (kind === "heal") { partKind = "regen"; amount = Math.max(2, amts[ti] * BUDGET * 0.18); more.turns = 6; }
      else amount = amts[ti] * 1.5;   // stacks: half as many again
    }
    if (["hex", "expose", "empower", "fear"].includes(kind) && shape !== "linger") amount = amts[ti];
    if (kind === "fear") more.max_level = FEAR_LVL[ti];
    amount = kind === "dot" || partKind === "dot" || partKind === "regen" ? Math.round(amount * 10) / 10 : Math.max(1, R(amount));
    const cost = Math.max(1, R(costs[ti] * mc * (["hex", "expose", "empower", "fear", "summon", "bound", "armor"].includes(kind) ? 1 : BUDGET)));
    const k = cut(s);
    const gold = R(GOLD[ti] * gm * (1 - 0.25 * k)), hours = HOURS[ti] * (k ? 0.5 : 1);
    const n = school === "Destruction" ? SALTS[ti] : RCOUNT[ti];
    const name = `${level} ${label} ${shLabel}`, pl = `${PL[label] || label}: ${PL[shLabel] || shLabel} (${PL[level] || level})`;
    const part = { kind: partKind, amount, cost, school, level, xp: Math.max(5, R(cost * 0.5)), label: `${label} ${shLabel.toLowerCase()}`, key: `rs:${c.effect}:${shape}`, ...more };
    return { part, school, level, base: cost, gold, reagents: [[reagent, n]], hours, name, pl, effect: c.effect, shape };
  }
  const have = (s, item) => (s.inv || []).filter((r) => r.item === item).reduce((a, r) => a + (r.qty || 1), 0);
  const mine = (s) => (s.customSpells || []).filter((c) => c.rs);
  const where = () => (typeof SPELLCRAFT !== "undefined" ? SPELLCRAFT.TOWN : "Winterhold");
  /* start researching. Pays gold and reagents now; the spell is ready after the hours pass */
  function start(s, c, name, t = G.now()) {
    if (s.location !== where()) return { err: "Spells are researched only at the mages' College." };
    if (s.research) return { err: "The scholars are already working on one of your spells." };
    if (mine(s).length >= MAX) return { err: `You can keep ${MAX} researched spells. Forget one first.` };
    const d = design(s, c); if (d.err) return d;
    if (s.gold < d.gold) return { err: `The research costs ${d.gold} gold. You have ${s.gold}.` };
    for (const [it, n] of d.reagents) if (have(s, it) < n) return { err: `The research needs ${n}× ${D.ITEMS[it]?.name || it} (you have ${have(s, it)}).` };
    s.gold -= d.gold;
    for (const [it, n] of d.reagents) { let left = n; for (const r of [...s.inv]) { if (r.item !== it || left <= 0) continue; const k = Math.min(left, r.qty || 1); G.take(s, r.id, k); left -= k; } }
    const own = String(name || "").replace(/[<>"`]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    s.research = { school: d.school, effect: d.effect, shape: d.shape, name: own || d.name, pl: own ? null : d.pl, t, until: t + d.hours * hourSec(), d: { part: d.part, level: d.level, base: d.base } };
    const sk = G.useSkill(s, d.school, 10 + d.base / 8);
    return { text: `The College's scholars start work on "${s.research.name}" (${d.gold} gold). It will be ready in ${d.hours} in-game hour${d.hours === 1 ? "" : "s"}.` + (sk.length ? " " + sk.join(". ") : "") };
  }
  /* finished research becomes a spell (on load, and whenever the screen or the game checks). Returns a message or "" */
  function check(s, t = G.now()) {
    const r = s && s.research; if (!r || t < r.until) return "";
    if (mine(s).length >= MAX) return "";
    s.csNext = (s.csNext || 0) + 1;
    const id = `cs_${s.id || "me"}_${s.csNext}`.replace(/[^\w]/g, "_");
    let name = r.name;
    if (Object.values(D.SPELLS).some((x) => !x.hidden && x.name && x.name.toLowerCase() === name.toLowerCase())) name += " II";
    const rec = { id, name, pl: r.pl ? r.pl + (name !== r.name ? " II" : "") : null, school: r.school, level: r.d.level, base: r.d.base, parts: [r.d.part], t, rs: true };
    s.customSpells = [...(s.customSpells || []), rec];
    s.research = null;
    if (typeof SPELLCRAFT !== "undefined") SPELLCRAFT.register(s);
    return `Research done: "${name}" is in your spellbook.`;
  }
  function cancel(s) {
    if (!s.research) return { err: "Nothing is being researched." };
    const n = s.research.name; s.research = null;
    return { text: `You call off the research on "${n}". The gold and reagents are spent.` };
  }
  const left = (s, t = G.now()) => (s.research ? Math.max(0, s.research.until - t) : 0);

  // ---- registering: Polish names for researched spells, and finished research picked up on load
  if (typeof SPELLCRAFT !== "undefined") {
    const def0 = SPELLCRAFT.define, reg0 = SPELLCRAFT.register;
    SPELLCRAFT.define = (c) => {
      const sp = def0(c);
      if (c.pl && typeof I18N !== "undefined" && I18N.add) { try { I18N.add({}, { [c.name]: c.pl }); } catch (e) { /* English */ } }
      if (c.rs) sp.rs = true;
      return sp;
    };
    SPELLCRAFT.register = (s) => { const out = reg0(s); if (s && s.research && !s._regBusy) { s._regBusy = true; try { check(s); } finally { delete s._regBusy; } } return out; };
  }

  // ---- the screen (College → Spellcrafting): tap chips to choose, like SkyUI lists
  const draft = { school: "Destruction", effect: "fire", shape: "bolt" };
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const chip = (k, id, label, on) => `<button class="sb-tier ${on ? "on" : ""}" data-act="srch" data-k="${k}" data-id="${esc(id)}">${esc(label)}</button>`;
  function html(s) {
    if (typeof FEATLOCK !== "undefined" && FEATLOCK.gate && !FEATLOCK.gate(s, "spl_research")) return "";   // [pacing] opens once you join the College (pacing.js)
    const t = G.now(), done = check(s, t), out = [];
    out.push(`<h3 style="margin-top:14px">Spell research</h3><p class="sub">Pick a school, an effect and a shape. The scholars need gold, reagents and time; your skill sets how strong it gets.</p>`);
    if (done) out.push(`<p class="sub sr-done">${esc(done)}</p>`);
    if (s.research) {
      const l = left(s, t), mins = Math.ceil(l * G.GAME_SPEED / 60);
      out.push(`<div class="item"><div class="t">${esc(s.research.name)}<span>${esc(s.research.school)} · ${esc(s.research.d.level)} · ready in about ${mins >= 60 ? Math.ceil(mins / 60) + " in-game hours" : mins + " in-game minutes"}</span></div><button class="btn sm" data-act="srch" data-k="cancel">Call off</button></div>`);
    } else {
      const eff = effectsOf(draft.school); if (!eff.includes(draft.effect)) draft.effect = eff[0];
      const shapes = EFFECTS[draft.effect][6]; if (!shapes.includes(draft.shape)) draft.shape = shapes[0];
      out.push(`<div class="sb-tiers sr-row">${SCHOOLS.map((sc) => chip("school", sc, sc, sc === draft.school)).join("")}</div>`);
      out.push(`<div class="sb-tiers sr-row">${eff.map((k) => chip("effect", k, EFFECTS[k][0], k === draft.effect)).join("")}</div>`);
      out.push(`<div class="sb-tiers sr-row">${shapes.map((k) => chip("shape", k, SHAPES[k][0] + (k === "burst" ? " (row)" : k === "linger" ? " (over time)" : ""), k === draft.shape)).join("")}</div>`);
      const d = design(s, draft);
      if (d.err) out.push(`<p class="sub">${esc(d.err)}</p>`);
      else {
        const sp = { ...d.part, name: d.name };
        const what = typeof MAGIC !== "undefined" ? MAGIC.describe(sp) : "";
        const reag = d.reagents.map(([it, n]) => `${n}× ${D.ITEMS[it]?.name || it} (${have(s, it)})`).join(", ");
        const ok = s.gold >= d.gold && d.reagents.every(([it, n]) => have(s, it) >= n) && mine(s).length < MAX;
        out.push(`<div class="item"><div class="t">${esc(d.name)}<span>${esc(d.school)} · ${esc(d.level)} · ${d.base} magicka</span><span>${esc(what)}</span><span>Needs ${esc(reag)} · ${d.hours} in-game hours</span></div><span class="num gold">${d.gold}</span></div>
          <input id="srName" maxlength="${NAME_MAX}" placeholder="Name it (optional)" autocomplete="off" aria-label="Spell name" style="margin:6px 0">
          <button class="btn pri" data-act="srch" data-k="go" style="width:100%" ${ok ? "" : "disabled"}>Research for ${d.gold} gold</button>`);
      }
    }
    const list = mine(s);
    out.push(`<h3 style="margin-top:12px">Your researched spells · ${list.length}/${MAX}</h3>`);
    out.push(list.length ? list.map((c) => `<div class="item">${typeof UIART !== "undefined" ? UIART.spell(c.id, 34) : ""}<div class="t">${esc(c.name)}<span>${esc(c.school)} · ${esc(c.level)} · ${D.SPELLS[c.id] ? G.spellCost(s, D.SPELLS[c.id]) : c.base} magicka</span></div><button class="btn sm" data-act="craftdel" data-id="${esc(c.id)}">Forget</button></div>`).join("") : `<p class="sub">None yet.</p>`);
    return `<div class="sr-box">${out.join("")}</div>`;
  }
  /* a tap on the research screen: { text } or { err } or {} (just redraw) */
  function act(s, k, id) {
    if (k === "school" && SCHOOLS.includes(id)) { draft.school = id; return {}; }
    if (k === "effect" && EFFECTS[id]) { draft.effect = id; return {}; }
    if (k === "shape" && SHAPES[id]) { draft.shape = id; return {}; }
    if (k === "cancel") return cancel(s);
    if (k === "go") { const nm = typeof document !== "undefined" ? document.getElementById("srName")?.value : ""; return start(s, draft, nm); }
    return {};
  }
  return { TIERS, MAX, EFFECTS, SHAPES, SCHOOLS, PL, design, start, check, cancel, left, html, act, draft, effectsOf, tierOf };
})();
