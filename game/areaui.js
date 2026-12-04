/* areaui.js: the Area tab laid out like a place. [OURS]
   Instead of one long scroll (every place's buttons, then the first shop's whole stock), the Area tab opens on a
   board of small tiles grouped the way a town is: Inn, Market, Services & trainers, Work & jobs, Your home, Events & fun.
   Each tile says in a few words what's there right now (open/closed, jobs taken, garden ripe...). Things that are
   ready for you in this town sit on top under "Right now". Tap a tile to open that place; a back button and a row
   of its neighbours (same group) keep everything one tap away. Long how-it-works notes fold into "More".
   ui.js still draws every place's insides; this file only sorts and frames them. Nothing here changes game rules.
   Sections added by other modules (homesteads, Solstheim, world events...) land in a group by id, or in Events & fun. */
const AREAUI = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (fn, d) => { try { return fn(); } catch { return d; } };

  /* [group id, label, section ids in the order they show] — the most used places first in each group */
  const GROUPS = [
    ["inn", "Inn", ["inn", "cook", "hire"]],
    ["districts", "Districts", []],   // the town's quarters (towndistricts.js: d_<town>_<kind>), filled by group()
    ["market", "Shops", ["general", "blacksmith", "wizard", "market", "stables", "fence"]],   // [menus] "Market" → "Shops": players looked for shops
    ["services", "Services", ["train", "forge", "alchemy", "enchanter", "temple", "craft", "carriage", "docks"]],
    ["work", "Jobs & work", ["jobs", "notice", "ncjobs", "jmstage", "jmtrade", "hmlodge", "nclodge", "hunts", "heist", "caravans", "mine", "streets"]],   // [menus] careers and lodges were under Events & fun
    ["home", "Your places", ["home", "homestead", "homes", "halls", "hall"]],
    ["events", "Fun & events", ["festival", "pit", "arena", "fish", "hunt", "museum"]],
  ];
  const GROUP_OF = {};
  for (const [g, , ids] of GROUPS) for (const id of ids) GROUP_OF[id] = g;
  const ICON = { ncjobs: "\uE103", jmstage: "\uE175", jmtrade: "\uE13B", hmlodge: "\uE10C", nclodge: "\uE10C", hunts: "\uE10C", museum: "\uE133", inn: "\uE15A", cook: "\uE148", hire: "\uE102", general: "\uE197", blacksmith: "\uE14E", wizard: "\uE15D", market: "\uE133", stables: "\uE12D", fence: "\uE134", train: "\uE109", forge: "\uE104", alchemy: "\uE15B", enchanter: "\uE10A",
    craft: "\uE15C", carriage: "\uE13B", docks: "\uE12F", jobs: "\uE103", notice: "\uE103", caravans: "\uE13B", mine: "\uE12A", streets: "\uE119", home: "\uE11D", homestead: "\uE17A", homes: "\uE11C", halls: "\uE119", hall: "⚑", arena: "\uE101", fish: "\uE146", hunt: "\uE10C", festival: "\uE175", pit: "\uE11F", heist: "\uE10D", temple: "\uE11B" };
  /* short tile names where the screen's own name is long */
  const SHORT = { hunts: "Legendary hunts", heist: "Heist", fence: "Fence", hire: "Hirelings", wizard: "Court wizard", general: "General goods", cook: "Cooking pot", craft: "Spell crafting", homes: "Neighbours", hall: "Hall of the North", halls: "Halls & shops", notice: "Jarl's bounty", market: "Market stalls" };
  /* a few words when there's no live status */
  const TAG = { ncjobs: "Careers and ranks", jmstage: "Play for tips and fame", jmtrade: "Buy cheap, sell dear", hmlodge: "Pelts, bounties, trophies", nclodge: "Monster contracts", museum: "Show what you found", hunts: "Jarl's beast contracts", temple: "Reset your perks", heist: "Rob a rich house", inn: "Sleep, rumours", cook: "Meals that buff", hire: "Fight beside you", general: "Food, potions, kit", blacksmith: "Weapons, armor, metal", wizard: "Tomes, staffs, soul gems",
    market: "Players' stalls", stables: "Horses and carts", fence: "Buys stolen goods", train: "Raise a skill", forge: "Make, smelt, improve", alchemy: "Brew potions", enchanter: "Enchant gear",
    craft: "Your own spells", carriage: "Safe, fast rides", docks: "Boats", jobs: "Small paid work", notice: "This week's goals", caravans: "Guard for pay", mine: "Dig ore", streets: "Pickpocket, bounty",
    home: "Your house", homestead: "Build your own", homes: "Players' houses", halls: "Build a hall", hall: "Everyone builds it", arena: "Duel for a stake", fish: "Cast a line", hunt: "Stalk deer and elk", festival: "Contests and prizes", pit: "Monster rounds" };
  /* [menus] Fun & events and Districts start folded (their names still show on the folded heading); a tap opens them and that is remembered */
  const DEFAULT_OPEN = { inn: true, market: true, services: true, work: true, home: true, events: false };
  /* [menus] "Popular here": the places you open most (counted on this phone), else the usual first stops */
  const POPULAR = ["general", "inn", "blacksmith", "forge", "train", "alchemy", "wizard", "home"];
  const POP_N = 4;
  function uses() { try { return JSON.parse(localStorage.getItem("ux_aupop") || "{}") || {}; } catch { return {}; } }
  function used(id) { if (!id) return; try { const u = uses(); u[id] = Math.min(999, (u[id] || 0) + 1); localStorage.setItem("ux_aupop", JSON.stringify(u)); } catch { /* storage blocked */ } }
  /* the popular row for these sections (pure: counts passed in for tests) */
  function popular(sections, counts = {}) {
    const list = [...new Set(sections)], base = (id) => { const i = POPULAR.indexOf(id); return i < 0 ? 99 : i; };
    return list.filter((id) => (counts[id] || 0) > 0 || POPULAR.includes(id)).sort((a, b) => ((counts[b] || 0) - (counts[a] || 0)) || (base(a) - base(b))).slice(0, POP_N);
  }

  // ------------------------------------------------------------ pure helpers (tested in node)
  /* sections of this town → [[group id, label, [ids]]]; anything unknown goes to the last group */
  function group(sections) {
    const list = [...new Set(sections)], out = GROUPS.map(([g, label, ids]) => [g, label, ids.filter((id) => list.includes(id))]);
    const known = new Set(GROUPS.flatMap(([, , ids]) => ids));
    const dg = out.find(([g]) => g === "districts"); if (dg) dg[2].push(...list.filter((id) => /^d_/.test(id) && !known.has(id)));   // world mod: districts
    const rest = list.filter((id) => !known.has(id) && !/^d_/.test(id));
    out[out.length - 1][2].push(...rest);
    return out.filter(([, , ids]) => ids.length);
  }
  const groupOf = (id) => GROUP_OF[id] || (/^d_/.test(id) ? "districts" : "events");
  /* the other places in the same group (for the row under a place's header) */
  function siblings(sections, id) { const g = group(sections).find(([, , ids]) => ids.includes(id)); return g ? g[2] : [id]; }
  /* a tile's name without the emoji some screen names start with */
  const plain = (name) => String(name || "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
  const label = (id, names) => SHORT[id] && plain(names[id]).length > 18 ? SHORT[id] : plain(names[id]) || SHORT[id] || id;
  /* a long how-it-works note: the first sentence shows, the rest folds into "More" (plain text only) */
  function note(txt) {
    if (!txt) return "";
    let s = String(txt);
    /* [qa_top] fold AFTER translating: the page translator only knows the whole note, not its two halves (the Hall of Finds' note stayed English) */
    try { if (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" && I18N.tr && !/</.test(s)) { const r = I18N.tr(s); if (r) s = r; } } catch (e) { /* as it is */ }
    if (s.length < 120 || /</.test(s)) return `<p class="sub au-note">${s}</p>`;
    const m = s.match(/^(.+?[.!?])\s+(.+)$/s);
    if (!m) return `<p class="sub au-note">${s}</p>`;
    return `<details class="au-more"><summary class="sub au-note">${m[1]} <span class="au-mt">More</span></summary><p class="sub">${m[2]}</p></details>`;
  }

  // ------------------------------------------------------------ live bits (each one safe on its own)
  /* a few words on what's going on at a place right now: { text, hot } (hot = worth a look) */
  function status(S, l, id, o = {}) {
    const r = safe(() => {
      const open = o.open !== false;
      switch (id) {
        case "general": case "blacksmith": case "wizard": case "fence": return { text: open ? (G.shopsOpen() ? (typeof TDIST !== "undefined" ? TDIST.openText(id) : "") || "Open" : "Night prices") : (typeof TDIST !== "undefined" ? TDIST.openText(id) : "") || "Closed till 06:00", dim: !open, closed: !open };
        case "inn": { const n = typeof TDIST !== "undefined" ? TDIST.openText("inn") : ""; return { text: n || `Room ${TOWNS.roomPrice(S)} gold` }; }   // inns never close (world mod)
        case "hire": return S.follower ? { text: "You have a follower" } : null;
        case "train": { const n = 5 - TOWNS.trainedThisLevel(S); return { text: n > 0 ? `${n} lesson${n > 1 ? "s" : ""} left` : "None left this level", dim: n <= 0 }; }
        case "jobs": { const mine = (S.jobs || []), ready = mine.filter((j) => j.type === "gather" && TOWNS.countItem(S, j.item) >= j.n).length;
          return ready ? { text: `${ready} to hand in`, hot: true } : { text: `${mine.length} of 3 taken` }; }
        case "home": { const h = TOWNS.home(S, l); if (!h) return { text: `For sale · ${TOWNS.HOMES[l][1]} gold` };
          return TOWNS.gardenReady(S) ? { text: "Garden ripe", hot: true } : { text: "Your house" }; }
        case "stables": return S.horse ? (typeof HORSES !== "undefined" && HORSES.downed(S) ? { text: "Horse downed", warn: true } : { text: S.horse.name || "Your horse" }) : null;
        case "streets": { const b = TOWNS.bounty(S, o.hold); return b ? { text: `Bounty ${b} gold`, warn: true } : null; }
        case "festival": case "pit": return typeof TOURNEYUI !== "undefined" ? TOURNEYUI.status(S, l, id) : null;
        case "docks": return typeof NCRLIFE !== "undefined" ? NCRLIFE.dockStatus(l) : null;   // [nc-regpol] Stair / Lift / Ship
        case "temple": return typeof PERKRESET !== "undefined" ? PERKRESET.status(S) : null;   // perkreset.js
        case "museum": return typeof MUSEUM !== "undefined" ? MUSEUM.status(S) : null;   // museum.js
        default: return typeof TDIST !== "undefined" && TDIST.isSection(id) ? TDIST.status(S, l, id) : null;   // a district (towndistricts.js)
      }
    }, null);
    return r || { text: TAG[id] || "" };
  }
  /* reminders (remind.js) that point at a place in this town */
  function readyHere(S, l, sections) {
    if (typeof REMIND === "undefined") return [];
    return safe(() => REMIND.list(S).filter((x) => x.state !== "soon" && x.go && x.go.shop && sections.includes(x.go.shop) && (!x.place || x.place === l)), []);
  }

  // ------------------------------------------------------------ the board
  function fold() { try { return { ...DEFAULT_OPEN, ...JSON.parse(localStorage.getItem("ux_aufold") || "{}") }; } catch { return { ...DEFAULT_OPEN }; } }
  /* o = { S, l, sections, names, open, hold } */
  function hub(o) {
    const { S, l, sections, names } = o, f = fold();
    const ready = readyHere(S, l, sections), hotShop = new Set(ready.map((x) => x.go.shop));
    const tile = (id) => { const st = status(S, l, id, o), hot = st.hot || hotShop.has(id);
      return `<button class="au-tile${hot ? " hot" : ""}${st.dim ? " dim" : ""}${st.warn ? " warn" : ""}" data-act="shop" data-id="${esc(id)}" aria-label="${esc(label(id, names))}"><span class="au-ic" aria-hidden="true">${ICON[id] || "•"}</span><b>${esc(label(id, names))}</b><small>${esc(st.text)}</small>${hot ? '<i class="au-dot" aria-hidden="true"></i>' : ""}</button>`; };
    const now = ready.slice(0, 4).map((x) => `<button class="au-now${x.state === "ready" ? " hot" : ""}" data-act="shop" data-id="${esc(x.go.shop)}"><span aria-hidden="true">${esc(x.icon)}</span><span class="t"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span><span class="au-go">Open</span></button>`).join("");
    /* [menus] "Popular here": the usual stops one tap away, plus Sell junk when a shop here would take it */
    const pop = popular(sections, uses());
    const junk = safe(() => { if (typeof INVQOL === "undefined" || !G.shopsOpen() || !sections.some((x) => x === "general" || x === "blacksmith" || x === "wizard")) return null; const j = INVQOL.junk(S, false); return j.length ? { n: j.length, g: j.reduce((a, x) => a + (x.price || 0), 0) } : null; }, null);
    const popRow = pop.length >= 2 || junk ? `<div class="au-pop" role="group" aria-label="Popular here"><div class="au-gh">Popular here</div><div class="au-popr">${junk ? `<button class="au-pb au-junk" data-act="iqjunk" data-f="0"><span class="au-ic" aria-hidden="true">\uE197</span><b>Sell junk</b><small>${junk.n} · ${junk.g} gold</small></button>` : ""}${pop.slice(0, junk ? POP_N - 1 : POP_N).map((id) => `<button class="au-pb" data-act="shop" data-id="${esc(id)}"><span class="au-ic" aria-hidden="true">${ICON[id] || "•"}</span><b>${esc(label(id, names))}</b></button>`).join("")}</div></div>` : "";
    /* open places first; shut ones fold away under "Closed (N)" at the end of their group */
    const groups = group(sections).map(([g, lab, ids]) => {
      const st = ids.map((id) => [id, status(S, l, id, o)]), shut = st.filter(([id, x]) => x.closed && !hotShop.has(id)).map(([id]) => id), on = ids.filter((id) => !shut.includes(id));
      const closed = shut.length ? `<details class="au-closed" data-g="${g}" ${f["c_" + g] ? "open" : ""}><summary><span class="au-cl">Closed</span><span class="au-gn">${shut.length}</span></summary><div class="au-tiles">${shut.map(tile).join("")}</div></details>` : "";
      const peek = ids.slice(0, 4).map((id) => esc(label(id, names))).join(" · ") + (ids.length > 4 ? " …" : "");   // [menus] a folded group still says what's inside
      return `<details class="au-g" data-g="${g}" ${f[g] ? "open" : ""}><summary><span class="au-gh">${esc(lab)}</span><span class="au-gn">${ids.length}</span><span class="au-peek">${peek}</span></summary>${on.length ? `<div class="au-tiles">${on.map(tile).join("")}</div>` : ""}${closed}</details>`;
    }).join("");
    return `<div class="au">${now ? `<div class="au-nowl"><div class="au-gh">Right now</div>${now}</div>` : ""}${popRow}${groups}</div>`;
  }
  /* the strip on top of an open place: back to the board, its name and what it's for, and its neighbours */
  const PN = (n) => { const e = typeof NAMES !== "undefined" ? NAMES.place(n) : n; return typeof I18N !== "undefined" && I18N.name ? I18N.name("place", n, e) : e; };   // the place's shown name (names.js); l stays its id
  function head(o) {
    const { l, sections, names, cur, desc } = o, sibs = siblings(sections, cur);
    const lab = GROUPS.find(([g]) => g === groupOf(cur))?.[1] || "";
    return `<div class="au-head"><button class="btn sm au-back" data-act="areahub" aria-label="Back to all of ${esc(PN(l))}">‹ ${esc(PN(l))}</button><div class="au-ht"><small>${esc(lab)}</small><b class="au-name" role="button" tabindex="0" data-act="shop" data-id="${esc(cur)}">${ICON[cur] ? `<span aria-hidden="true">${ICON[cur]}</span> ` : ""}${esc(plain(names[cur]))}</b></div></div>
      ${sibs.length > 1 ? `<div class="au-sibs" role="tablist">${sibs.map((id) => `<button class="${id === cur ? "on" : ""}" role="tab" aria-selected="${id === cur}" data-act="shop" data-id="${esc(id)}">${esc(label(id, names))}</button>`).join("")}</div>` : ""}
      ${desc ? `<p class="tg-desc">${esc(desc)}</p>` : ""}`;
  }

  /* [menus] count which places get opened from the board, its popular row or a neighbour tab (the popular row learns from it) */
  if (live) document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#side .au [data-act=shop][data-id], #side .au-sibs [data-act=shop][data-id]"); if (b) used(b.dataset.id); }, true);
  /* [menus] the Area button on the tab bar always lands on the town's board (players got lost inside the last shop they
     had open); inside a place, ‹ and the neighbours row move around as before */
  if (live) document.addEventListener("click", (e) => {
    if (!(e.target.closest && e.target.closest("#tabs [data-tab=town]"))) return;
    setTimeout(() => { const side = document.getElementById("side"); if (!side || !side.querySelector(".au-head [data-act=areahub]")) return;
      const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = "areahub"; side.appendChild(b); b.click(); b.remove(); }, 0);
  }, true);
  if (live) document.addEventListener("toggle", (e) => {
    const d = e.target; if (!d || !d.classList) return;
    const k = d.classList.contains("au-g") ? d.dataset.g : d.classList.contains("au-closed") ? "c_" + d.dataset.g : null; if (!k) return;
    const f = fold(); f[k] = d.open; try { localStorage.setItem("ux_aufold", JSON.stringify(f)); } catch { /* storage blocked */ }
    if (d.open) fit(d);
  }, true);

  /* phones: full-width rows; two columns only when every name in the group fits on one line (no "Blacksmit/h").
     Tries two columns, measures, and falls back to one. Runs after the board is drawn and when the screen turns. */
  function fit(root) {
    if (!live || !root || !root.querySelectorAll) return;
    root.querySelectorAll(".au-tiles").forEach((t) => {
      if (!t.offsetParent) return;   // folded away: measured when it opens
      t.classList.add("au-two");
      const two = [...t.querySelectorAll(".au-tile b")].every((b) => b.scrollWidth <= b.clientWidth + 1);
      if (!two) t.classList.remove("au-two");
    });
  }
  /* again once the Polish screen translator and the fonts have had their turn (names change width) */
  function fitSoon(root) { fit(root); setTimeout(() => fit(root), 90); try { document.fonts.ready.then(() => fit(root)); } catch { /* no font API */ } }
  if (live && typeof window !== "undefined") window.addEventListener("resize", () => fit(document.getElementById("side")));

  return { GROUPS, ICON, POPULAR, popular, uses, used, group, groupOf, siblings, plain, label, note, status, readyHere, hub, head, fit, fitSoon };
})();
if (typeof module !== "undefined") module.exports = AREAUI;
