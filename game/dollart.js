/* Paper doll: your character in the middle of the Pack tab with the equipment slots around it, a picker sheet per
   slot with stat comparisons, and the race showcase on the character creation screen. Drawing
   goes through ART/HEROART/ICONART/UIART so everything is cached. [OURS] */
const DOLL = (() => {
  const LEFT = ["head", "chest", "hands", "feet"], RIGHT = ["weapon", "shield"], JEWEL = ["amulet", "ring", "ring2"];
  const SLOT_NAMES = { weapon: "Weapon", shield: "Shield", head: "Head", chest: "Chest", hands: "Hands", feet: "Feet", ammo: "Ammo", amulet: "Amulet", ring: "Ring", ring2: "Ring", trinket: "Trinket", trinket2: "Trinket" };
  const itemSlot = (slot) => (slot === "ring2" ? "ring" : slot === "trinket2" ? "trinket" : slot);   // both ring fingers take rings
  const isJewel = (slot) => JEWEL.includes(slot) || slot === "trinket" || slot === "trinket2";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* the one number that matters for a piece in its slot: damage for weapons, armor for everything else */
  function statOf(row) {
    if (!row) return 0;
    const it = D.ITEMS[row.item]; if (!it) return 0;
    if (it.slot === "ring" || it.slot === "amulet") return it.aenchant ? [it.aenchant, ...(it.aenchant.more || [])].reduce((a, e) => a + (e.mag || 0), 0) : 0;   // jewellery: how much magic it holds
    return it.slot === "weapon" ? (it.damage || 0) + (row.temper || 0) : (it.armor || 0) + (row.temper || 0);
  }
  /* compare a candidate row with what's worn in that slot: { val, cur, diff, dir: "up"|"down"|"same" } */
  function compare(row, curRow) {
    const val = statOf(row), cur = statOf(curRow), diff = val - cur;
    return { val, cur, diff, dir: diff > 0 ? "up" : diff < 0 ? "down" : "same" };
  }
  /* every item you could put in a slot, best first; the worn one is marked */
  function candidates(s, slot) {
    const eq = G.equipment(s), worn = eq[slot], other = slot === "ring" ? eq.ring2 : slot === "ring2" ? eq.ring : slot === "trinket" ? eq.trinket2 : slot === "trinket2" ? eq.trinket : null;
    return s.inv.filter((r) => D.ITEMS[r.item]?.slot === itemSlot(slot) && !(other && other.id === r.id))
      .map((r) => ({ row: r, worn: !!worn && worn.id === r.id, cmp: compare(r, worn) }))
      .sort((a, b) => b.worn - a.worn || b.cmp.val - a.cmp.val || D.ITEMS[a.row.item].name.localeCompare(D.ITEMS[b.row.item].name));
  }
  /* a faint outline for an empty slot, drawn once per slot and style */
  function emptyIcon(slot, size) {
    return ART.html(size, size, (g, H) => {
      g.fillStyle = "rgba(233,220,192,0.06)"; g.fillRect(0, 0, size, size);
      g.globalAlpha = 0.38; g.strokeStyle = "#cdb98f"; g.lineWidth = 1.6; g.lineJoin = "round"; g.lineCap = "round";
      const k = size / 40, P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.stroke(); };
      ({
        head: () => { g.beginPath(); g.arc(20 * k, 22 * k, 10 * k, Math.PI, 0); g.stroke(); P([[10, 22], [10, 28], [30, 28], [30, 22]]); },
        chest: () => P([[12, 10], [20, 13], [28, 10], [32, 16], [28, 18], [28, 32], [12, 32], [12, 18], [8, 16], [12, 10]]),
        hands: () => P([[14, 32], [14, 18], [17, 12], [20, 18], [23, 12], [26, 18], [26, 32], [14, 32]]),
        feet: () => { P([[12, 10], [12, 28], [20, 30], [20, 34], [8, 34], [8, 28]]); P([[26, 10], [26, 28], [34, 30], [34, 34], [22, 34]]); },
        weapon: () => { P([[12, 30], [28, 10]]); P([[10, 25], [17, 32]]); P([[11, 31], [8, 34]]); },
        shield: () => P([[12, 10], [28, 10], [28, 22], [20, 32], [12, 22], [12, 10]]),
        ammo: () => { P([[10, 30], [30, 10]]); P([[30, 10], [25, 11]]); P([[30, 10], [29, 15]]); P([[10, 30], [14, 30]]); },
        ring: () => { g.beginPath(); g.ellipse(20 * k, 24 * k, 9 * k, 8 * k, 0, 0, Math.PI * 2); g.stroke(); P([[16, 15], [20, 9], [24, 15]]); },
        ring2: () => { g.beginPath(); g.ellipse(20 * k, 24 * k, 9 * k, 8 * k, 0, 0, Math.PI * 2); g.stroke(); P([[16, 15], [20, 9], [24, 15]]); },
        trinket: () => { P([[20, 6], [30, 16], [26, 32], [14, 32], [10, 16], [20, 6]]); g.beginPath(); g.arc(20 * k, 19 * k, 3 * k, 0, Math.PI * 2); g.stroke(); },
        trinket2: () => { P([[20, 6], [30, 16], [26, 32], [14, 32], [10, 16], [20, 6]]); g.beginPath(); g.arc(20 * k, 19 * k, 3 * k, 0, Math.PI * 2); g.stroke(); },
        amulet: () => { g.beginPath(); g.moveTo(9 * k, 7 * k); g.quadraticCurveTo(20 * k, 30 * k, 31 * k, 7 * k); g.stroke(); P([[20, 24], [15, 29], [20, 35], [25, 29], [20, 24]]); },
      }[slot] || (() => {}))();
      g.globalAlpha = 1;
    }, { key: "doll-empty:" + slot, cls: "ico" });
  }
  /* a name in its rarity colour plus the rarity word (rarity.js); Common stays plain */
  const rarN = (row, text) => { if (typeof RARITY === "undefined") return esc(text); const r = RARITY.of(row.item, row); return (r === "common" ? esc(text) : `<span class="q-${r}">${esc(text)}</span>`) + RARITY.tag(row.item, row); };
  function slotBtn(s, slot, eq, size = 44) {
    const r = eq[slot], it = r && D.ITEMS[r.item];
    const label = it ? `${(typeof NAMES !== "undefined" ? NAMES.improved : String)(it.name, r)}${typeof RARITY !== "undefined" ? ` (${RARITY.line(r.item, r)})` : ""}` : `Nothing (${SLOT_NAMES[slot].toLowerCase()})`;   // the rarity word for screen readers; the icon has its rarity frame
    return `<button class="dslot ${r ? "full" : ""}" data-act="dollslot" data-slot="${slot}" aria-label="${esc(SLOT_NAMES[slot])}: ${esc(label)}">
      ${r ? ICONART.item(r.item, size, r) : emptyIcon(slot, size)}<span class="dsl">${SLOT_NAMES[slot]}</span>${r && !isJewel(slot) ? `<span class="dst num">${statOf(r)}</span>` : r && it.aenchant ? `<span class="dst dench">✦</span>` : ""}</button>`;
  }
  /* the equipment screen: slots | figure | slots, then the numbers. [dollrig] both columns start level with the top of
     the figure, so the weapon sits across from the head and the shield across from the chest */
  /* [dollrig2] your hero face-on with a calm idle (dollfront.js): the still figure now, the moving one once it lands */
  function figure(s) {
    const still = HEROART.figure(s, 200, 290);
    if (typeof DOLLFRONT === "undefined") return still;
    return DOLLFRONT.html(HEROART.lookOf(s), 200, 290, s, still, HEROART.figure(s, 200, 290, { back: true }));
  }
  function screen(s, stats) {
    const eq = G.equipment(s), am = typeof AMMO !== "undefined" ? AMMO.status(s) : null;
    const ammoRow = am ? (() => { const b = am.best && s.inv.find((x) => D.ITEMS[x.item]?.name === am.best); return `<div class="dammo ${am.best ? "" : "warn"}">${b ? ICONART.item(b.item, 28, b) : emptyIcon("ammo", 28)}<span>${am.best ? `${am.n} ${esc(am.best)}s <i>(best is used)</i>` : "No ammo for your bow"}</span></div>`; })() : "";
    return `<div class="doll">
      <div class="dcol">${LEFT.map((sl) => slotBtn(s, sl, eq)).join("")}</div>
      <div class="dfig">${figure(s)}${typeof AVATAR !== "undefined" ? AVATAR.badge(s, 50) : ""}</div>
      <div class="dcol">${RIGHT.map((sl) => slotBtn(s, sl, eq)).join("")}</div>
    </div>
    <div class="djewel" aria-label="Amulet and rings">${JEWEL.map((sl) => slotBtn(s, sl, eq, 40)).join("")}</div>${typeof TRINKETS !== "undefined" ? TRINKETS.dollRow(s, eq, slotBtn) : ""}${ammoRow}
    <div class="dsum"><span> Armor <b class="num">${stats.armor}</b></span><span> Damage <b class="num">${stats.dmg}</b></span><span> <b class="num">${stats.carried}</b>/${stats.cap}</span></div>`;
  }
  /* the picker sheet for one slot */
  function picker(s, slot) {
    const list = candidates(s, slot), worn = G.equipment(s)[slot];
    const arrow = (c) => c.dir === "up" ? `<b class="dup">▲ ${c.diff}</b>` : c.dir === "down" ? `<b class="ddown">▼ ${-c.diff}</b>` : `<b class="dsame">=</b>`;
    const unit = slot === "weapon" ? "damage" : "armor", jw = isJewel(slot);
    const fx = (row) => { const it = D.ITEMS[row.item]; const t = typeof ENCH !== "undefined" && ENCH.lines ? ENCH.lines(it).join(" ") : ""; return it && it.slot === "trinket" && typeof TRINKETS !== "undefined" ? [TRINKETS.describe(it).join(" · "), t].filter(Boolean).join(" · ") : t; };
    const TT = (t, v) => (typeof I18N !== "undefined" ? (v ? I18N.t(t, v) : I18N.lang() === "pl" ? I18N.tr(t) : t) : String(t).replace(/\{(\w+)\}/g, (m, k) => v[k]));
    if (slot === "trinket" || slot === "trinket2") return `<h2>${SLOT_NAMES[slot]}</h2><p class="sub">${worn ? esc(TT("Wearing {name}.", { name: D.ITEMS[worn.item].name })) : TT("Nothing here.")} ${TT("You can wear two trinkets: artifacts, trophies of named monsters, keepsakes and faction tokens. Builds grow around them.")}</p>
      <div class="list dpick">${list.length ? list.map((c) => { const it = D.ITEMS[c.row.item], t = fx(c.row);
        return `<button class="item ${c.worn ? "on" : ""}" data-act="${c.worn ? "dolloff" : "dolleq"}" data-id="${c.row.id}" data-slot="${slot}">${ICONART.item(c.row.item, 36, c.row)}<div class="t">${rarN(c.row, it.name)}${c.worn ? " ✓" : ""}<span>${esc(t || it.desc || "")} · ${it.weight} wt</span></div>
          <span class="dcmp">${c.worn ? `<i>worn</i>` : ""}</span></button>`; }).join("") : `<p class="sub">${TT("You have no trinkets yet. Named monsters, demon princes, friends and factions give them.")}</p>`}</div>
      <div class="evc">${worn ? `<button class="btn" data-act="dolloff" data-slot="${slot}">Take it off</button>` : ""}<button class="btn" data-act="close">Close</button></div>`;
    if (jw) return `<h2>${SLOT_NAMES[slot]}${slot === "ring2" ? " (second hand)" : slot === "ring" ? " (first hand)" : ""}</h2><p class="sub">${worn ? `Wearing ${esc(D.ITEMS[worn.item].name)}.` : "Nothing here."} You can wear one amulet and two rings. Their magic is what counts: enchant plain ones at an arcane enchanter.</p>
      <div class="list dpick">${list.length ? list.map((c) => { const it = D.ITEMS[c.row.item], t = fx(c.row);
        return `<button class="item ${c.worn ? "on" : ""}" data-act="${c.worn ? "dolloff" : "dolleq"}" data-id="${c.row.id}" data-slot="${slot}">${ICONART.item(c.row.item, 36, c.row)}<div class="t">${rarN(c.row, it.name)}${c.worn ? " ✓" : ""}<span>${esc(t || "No enchantment yet")} · ${it.weight} wt</span></div>
          <span class="dcmp">${c.worn ? `<i>worn</i>` : ""}</span></button>`; }).join("") : `<p class="sub">You have no ${slot === "amulet" ? "amulets" : "rings"}. Foes and dungeons drop them, general stores sell plain ones, and the forge makes them from ingots and gems.</p>`}</div>
      <div class="evc">${worn ? `<button class="btn" data-act="dolloff" data-slot="${slot}">Take it off</button>` : ""}<button class="btn" data-act="close">Close</button></div>`;
    const twoH = slot === "shield" && worn == null && G.equipment(s).weapon && D.ITEMS[G.equipment(s).weapon.item]?.hands === 2;
    return `<h2>${SLOT_NAMES[slot]}</h2><p class="sub">${worn ? `Wearing ${esc(D.ITEMS[worn.item].name)} (${statOf(worn)} ${unit}).` : "Nothing in this slot."} Tap one to put it on.${twoH ? ` Your ${esc(D.ITEMS[G.equipment(s).weapon.item].name)} needs both hands: it comes off if you put on a shield.` : ""}</p>
      <div class="list dpick">${list.length ? list.map((c) => { const it = D.ITEMS[c.row.item];
        return `<button class="item ${c.worn ? "on" : ""}" data-act="${c.worn ? "dolloff" : "dolleq"}" data-id="${c.row.id}" data-slot="${slot}">${ICONART.item(c.row.item, 36, c.row)}<div class="t">${rarN(c.row, (typeof NAMES !== "undefined" ? NAMES.improved : String)(it.name, c.row))}${c.worn ? " ✓" : ""}<span>${esc(G.itemStats(c.row.item))}${c.row.temper ? ` · +${c.row.temper}` : ""}${typeof CHARGE !== "undefined" && CHARGE.info(c.row.item, c.row) ? " · " + CHARGE.inline(c.row.item, c.row, s) : ""} · ${it.weight} wt</span></div>
          <span class="dcmp">${c.worn ? `<i>worn</i>` : arrow(c.cmp)}</span></button>`; }).join("") : `<p class="sub">You have nothing for this slot. Blacksmiths and the forge can help.</p>`}</div>
      <div class="evc">${worn ? `<button class="btn" data-act="dolloff" data-slot="${slot}">Take it off</button>` : ""}<button class="btn" data-act="close">Close</button></div>`;
  }

  // ---- character creation
  const POWER_DESC = (race) => (typeof POWERS !== "undefined" && POWERS.RACE?.[race]) ? POWERS.RACE[race][1] : "";
  const skillName = (sk) => (sk === "Speech" ? "Speechcraft" : sk);
  const starter = {};
  function starterSave(race) { if (!starter[race]) { try { starter[race] = G.newSave("preview-" + race, "", race); } catch { starter[race] = { race, id: "preview-" + race }; } } return starter[race]; }
  function racePicker(cur) {
    return `<div class="rgrid bustgrid">${Object.entries(D.RACES).map(([id, r]) => `<button class="rpick ${id === cur ? "on" : ""}" data-race="${id}" aria-pressed="${id === cur}">${typeof BUSTART !== "undefined" ? BUSTART.pick(id, HEROART.portrait({ race: id, id: "preview-" + id }, 52)) : HEROART.portrait({ race: id, id: "preview-" + id }, 52)}<span>${esc(r.name)}</span></button>`).join("")}</div>`;
  }
  function showcase(race) {
    const r = D.RACES[race], sk = r.skills.map(skillName);
    return `<div class="rshow"><div class="rfig heroprev">${HEROART.figure(starterSave(race), 150, 206)}</div>
      <div class="rtxt"><h3>${esc(r.name)}</h3><p class="sub">${esc(r.desc)}</p>
        <div class="rsk">${sk.map((k, i) => `<span class="rskill">${UIART.skill(k, 22)}<b>+${i === 0 ? 10 : 5}</b> ${esc(k)}</span>`).join("")}</div>
        <p class="rpow">${UIART.power(race, 24)}<span><b>${esc(r.power)}</b>${POWER_DESC(race) ? ` · ${esc(POWER_DESC(race))}` : ""}</span></p></div></div>`;
  }
  return { SLOTS_LEFT: LEFT, SLOTS_RIGHT: RIGHT, SLOTS_JEWEL: JEWEL, NAMES: SLOT_NAMES, statOf, compare, candidates, screen, picker, racePicker, showcase, starterSave };
})();
