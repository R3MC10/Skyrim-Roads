/* settabs.js: Settings in five groups on slidable tabs. [OURS]
   Owner survey (3 Dec): "Settings in groups: Game / Sound / Display / Controls / Account". Settings was one long list of
   folded sections (menuhub.js foldSettings). Now a tab row on top picks the group and only that group's sections show,
   opened (a long group keeps its folds), so there's little to scroll:
     Game      Language, Help & tips, Help (bug button, diagnostics), Phone, menu hints
     Sound     Sound and music
     Display   Look, Graphics, Performance, Accessibility (text size, colours, motion)
     Controls  Fights (controls, mini-games), Crafting, Gathering, Map
     Account   Your character (name, backups), updates, main menu
   A section this file doesn't know lands in Game. The tab you picked is kept while you play. Search (search.js) still
   finds every setting: SETTABS.reveal(el) switches to the group that holds it. The Guide and Patch notes buttons left
   Settings: they are big tiles in the Menu now (and search finds them). Only moves things around; no setting changed. */
const SETTABS = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (en) => { try { return typeof I18N !== "undefined" && I18N.t ? I18N.t(en) : en; } catch { return en; } };
  const GROUPS = [["game", "Game"], ["sound", "Sound"], ["display", "Display"], ["controls", "Controls"], ["account", "Account"]];
  /* section heading (English or Polish) → group */
  const OF = {
    sound: "sound", music: "sound", "dźwięk": "sound", muzyka: "sound",
    "your character": "account", "twoja postać": "account", "postać": "account", account: "account", konto: "account",
    language: "game", "język": "game", "help & tips": "game", "pomoc i wskazówki": "game", help: "game", pomoc: "game", phone: "game", telefon: "game", difficulty: "game", "trudność": "game", "poziom trudności": "game",
    look: "display", "wygląd": "display", graphics: "display", grafika: "display", performance: "display", "wydajność": "display", accessibility: "display", "dostępność": "display",
    fights: "controls", walki: "controls", walka: "controls", crafting: "controls", rzemiosło: "controls", "wytwarzanie": "controls", gathering: "controls", zbieractwo: "controls", zbieranie: "controls", map: "controls", mapa: "controls",
  };
  const groupOf = (key) => OF[String(key || "").trim().toLowerCase()] || "game";
  let cur = "game";
  /* root: the settings sheet after menuhub.js folded it */
  function apply(root) {
    if (!live || !root || root.dataset.sg) return;
    const secs = [...root.querySelectorAll(":scope > details.mh-set")]; if (!secs.length) return;
    root.dataset.sg = "1";
    for (const d of secs) { d.dataset.sg = groupOf(d.dataset.k); if (d.children.length <= 1) d.dataset.empty = "1"; }   // a heading with nothing under it (Look, when its rows moved on)
    /* the buttons after the sections: the hints switch goes to Game, updates and main menu to Account; Guide and Patch
       notes are Menu tiles now */
    root.querySelectorAll(":scope > button[data-act=guide], :scope > button[data-act=notes]").forEach((b) => b.remove());
    root.querySelectorAll(":scope > [data-mhint]").forEach((b) => { b.dataset.sg = "game"; });
    root.querySelectorAll(":scope > .grid2").forEach((g) => { if (g.querySelector("[data-act=totitle], [data-act=toupdate]")) g.dataset.sg = "account"; });
    const has = new Set([...root.querySelectorAll(":scope > [data-sg]")].map((x) => x.dataset.sg));
    const bar = document.createElement("div");
    bar.className = "seg settabs"; bar.setAttribute("role", "tablist"); bar.setAttribute("aria-label", T("Settings"));
    bar.innerHTML = GROUPS.filter(([id]) => has.has(id)).map(([id, l]) => `<button role="tab" data-sgtab="${id}">${esc(T(l))}</button>`).join("");
    const h2 = root.querySelector(":scope > h2");
    if (h2) h2.after(bar); else root.prepend(bar);
    if (!has.has(cur)) cur = "game";
    show(cur, root);
  }
  /* show one group (from the Menu's Account tile, a tab, or search) */
  function show(id, root) {
    if (!live) return;
    root = root || document.querySelector("#modal .sheet[data-sg]"); if (!root) { cur = id; return; }
    cur = id;
    const items = [...root.querySelectorAll(":scope > [data-sg]")], mine = items.filter((x) => x.dataset.sg === id);
    const secs = mine.filter((x) => x.matches("details.mh-set"));
    for (const x of items) x.hidden = x.dataset.sg !== id || !!x.dataset.empty;
    /* a short group opens all of its sections; a long one keeps them folded (tap a heading) */
    const rows = secs.reduce((a, d) => a + d.querySelectorAll(".setrow, label, .sndrow").length, 0);
    if (secs.length === 1 || rows <= 24) secs.forEach((d) => { d.open = true; });
    root.querySelectorAll("[data-sgtab]").forEach((b) => { const on = b.dataset.sgtab === id; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    const bar = root.querySelector(".settabs"); if (bar) { const b = bar.querySelector(".on"); if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  }
  /* search: bring the group holding this element up */
  function reveal(el) { if (!el || !el.closest) return; const it = el.closest("[data-sg]"); if (it && it.dataset.sg && it.dataset.sg !== "1") show(it.dataset.sg); }
  if (live) document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-sgtab]"); if (!b) return;
    if (typeof SOUND !== "undefined") { try { SOUND.fx("click"); } catch { /* quiet */ } }
    show(b.dataset.sgtab, b.closest(".sheet"));
  });
  return { GROUPS, OF, groupOf, apply, show, reveal, get cur() { return cur; } };
})();
if (typeof module !== "undefined") module.exports = SETTABS;
