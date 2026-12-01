/* menuhints.js: short pointers the first time you open each menu. [OURS]
   One small card with an arrow, right under the thing it explains ("Here you sell junk"), never covering a button:
   - the Menu hub (menuhub.js): what the search box, "Here in <town>" and "Where is…?" are for,
   - each main screen the first time (Hero, Area, Journal, Social, Places, Perks, Skills, Items list...).
   Each shows once per phone. "Got it" hides it, "No more hints" stops them all. Settings → "Show menu hints again"
   (and the hub's Game tile) brings them back. Seen hints live in localStorage (rotn_mhints), not in the save.
   Builds on onboard.js (first-time tips about game events) without repeating it: this file only explains menus. */
const MENUHINTS = (() => {
  const live = typeof document !== "undefined" && typeof document.createElement === "function" && typeof document.addEventListener === "function";
  const KEY = "rotn_mhints";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (en, v) => { try { return typeof I18N !== "undefined" ? I18N.t(en, v) : en; } catch { return en; } };
  let mem = null;
  function st() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { mem = {}; }
    mem.seen = mem.seen || {}; return mem;
  }
  function put() { try { localStorage.setItem(KEY, JSON.stringify(st())); } catch { /* private mode */ } }
  const off = () => !!st().off;
  const seen = (id) => !!st().seen[id];
  function mark(id) { st().seen[id] = 1; put(); }
  function stop() { st().off = true; put(); hide(); }
  function reset() { mem = { seen: {}, off: false }; put(); }

  /* the hub's steps: [target selector, text] in order; the first one not seen yet shows */
  const HUB = [
    ["hub1", ".mh-search", "Type anything here: an item, a place, a quest, or a screen like \"sell\" or \"forge\"."],
    ["hub2", ".mh-here", "Every place in the town you're in. Tap one to go straight there."],
    ["hub3", ".mh-g[data-g=gear]", "Everything is grouped by what you want to do. Each tile opens its screen in one tap."],
    ["hub4", ".mh-where", "Stuck? Quick answers to the usual questions, with a Show me button."],
  ];
  /* per screen: [screen id, text] (shown under the screen's header or sub-tab strip) */
  const SCREENS = {
    hero: "Your hero. The strip on top opens Items, Magic, Skills, Perks and more.",
    town: "Tap a place to go inside: shops, the inn, the forge… The Menu (top right) lists them too.",
    log: "Your quests. Tap ☆ Track on one to follow it on the map and compass.",
    social: "Party up with people nearby, add friends, chat and trade.",
    places: "Every place you know. Tap one, then Travel.",
    perks: "Pick a skill tree, then tap a glowing perk to take it.",
    stars: "Tap a skill to see what it does and how to raise it.",
    pack: "Your pack as a list: Keep marks favourites, Sell junk empties the rest at a shop.",
    follower: "Your companion: give them gear and tell them how to fight.",
  };
  /* (pure) which hub step to show now, or null */
  function hubStep(has) { if (off()) return null; for (const [id, sel, txt] of HUB) if (!seen(id) && has(sel)) return { id, sel, txt }; return null; }
  /* (pure) the hint for a screen now, or null */
  function screenHint(tab) { if (off() || !SCREENS[tab] || seen("s:" + tab)) return null; return { id: "s:" + tab, txt: SCREENS[tab] }; }

  function card(h, n, of) {
    return `<div class="mh-hint" role="note" data-hint="${esc(h.id)}"><span class="mh-arrow" aria-hidden="true"></span><p>${esc(T(h.txt))}</p><div class="mh-hb">${of ? `<small>${n}/${of}</small>` : ""}<button class="btn sm pri" data-mhint="ok">${esc(T(of && n < of ? "Next" : "Got it"))}</button><button class="linkbtn" data-mhint="stop">${esc(T("No more hints"))}</button></div></div>`;
  }
  function hide() { if (!live) return; document.querySelectorAll(".mh-hint").forEach((x) => x.remove()); }
  /* the hub opened: show its next step under its target */
  function hub(el) {
    if (!live || !el) return;
    hide();
    const h = hubStep((sel) => !!el.querySelector(sel)); if (!h) return;
    const avail = HUB.filter(([, sel]) => el.querySelector(sel)), n = avail.findIndex(([id]) => id === h.id) + 1;
    el.querySelector(h.sel).insertAdjacentHTML("afterend", card(h, n, avail.length));
  }
  /* a screen was drawn: its first-time hint under the header / sub-tab strip */
  function screen(tab) {
    if (!live) return;
    const side = document.getElementById("side"); if (!side) return;
    if (side.querySelector(".mh-hint")) return;
    const h = screenHint(tab); if (!h) return;
    const at = side.querySelector(":scope > .uxhead") || side.querySelector(":scope > .mn-sub");
    if (at) at.insertAdjacentHTML("afterend", card(h)); else side.insertAdjacentHTML("afterbegin", card(h));
  }
  const later = () => { if (live) setTimeout(() => { const t = window.__ui?.tab; if (t) screen(t); }, 60); };

  if (live) document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mhint]"); if (!b) return;
    const act = b.dataset.mhint, c = b.closest(".mh-hint");
    if (act === "reset") { reset(); try { window.__ui?.toast?.(T("Menu hints are back on.")); } catch { /* fine */ } b.textContent = T("Menu hints are back on."); return; }
    if (!c) return;
    if (act === "stop") return stop();
    mark(c.dataset.hint); c.remove();
    const h = document.getElementById("mhub"); if (h && c.dataset.hint.startsWith("hub")) hub(h);
  });
  return { HUB, SCREENS, hubStep, screenHint, hub, screen, later, hide, reset, stop, mark, seen, off };
})();
