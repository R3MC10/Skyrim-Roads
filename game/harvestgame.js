/* The harvest mini-game: 3-6 seconds of hands-on picking, touch first (harvest.js holds the rules and scoring).
   flower: swipe across the stem at the glowing mark       root: brush the soil away, then pull up slow and steady
   fungus: scrape along the glowing line                   nirn: ease it up very slowly, keep the strain out of the red
   berry:  tap the ripe red berries, leave the green ones  egg:  drag the egg to the basket without rushing
   clam:   hold to pry it open, let go in the green
   Painted plants (harvest-<kind>.webp, assets.js) when pictures are on; a drawn stand-in otherwise. Ends with a
   SkyUI-style list of what you got. [OURS] */
/* The harvest mini-game: hands-on picking on the shared mini-game core (mgcore.js + mg_gather.js), harvest.js holds the
   rules and the yields. Nothing is timed: you read the plant and pick it the way it wants. [OURS] [mgacts]
   flower: snip across the stem on the node, along the slant    root: a ring of spade cuts outside every root line
   fungus: scrape along the seam from the hinge, in one stroke  nirn: pull along the stalk's lean, straight and far enough
   berry:  twist each ripe berry off away from its stalk        egg:  guide it out through the gap to the basket
   clam:   slide the knife into the bubbles, along the seam
   PC has its own controls for each (mouse + keys: tilt the shears, click spade cuts, nudge the egg with the arrows ...).
   The painted plant (harvest-<kind>.webp) shows as a specimen in the corner. Ends with a SkyUI-style list of what you got. */
const HARVESTGAME = (() => {
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TIME = { flower: 0, root: 0, fungus: 0, nirn: 0, berry: 0, egg: 0, clam: 0 };   // (kept for old callers: nothing is timed any more)
  const TIP = {
    flower: "Cut across the stem on the gold mark, along the dashed slant. Don't slice a leaf.",
    root: "Draw a ring of cuts round the root: outside every root line, but close.",
    fungus: "From the bright dot, run the knife along the seam in one stroke.",
    nirn: "Pull it out along the way its stalk leans: straight, and far enough to clear the mud.",
    berry: "Twist each red berry off away from its stalk. Leave the hatched green ones.",
    egg: "Drag the egg out through the gap in the twigs to the basket. Don't knock it.",
    clam: "Slide the knife into the lip where the bubbles rise, along the seam.",
  };
  const VERB = { flower: "Snip", root: "Dig up", fungus: "Scrape", nirn: "Ease out", berry: "Pick", egg: "Lift", clam: "Pry open" };
  const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  let cur = null;
  const ok = () => typeof document !== "undefined" && !!document.body && typeof MGCORE !== "undefined" && typeof MGGATHER !== "undefined" && !!MGGATHER.harvest;
  const isOpen = () => !!cur;
  /* the first time you pick each kind of plant, the ghost hand shows how (per kind, not once for all) */
  const SEEN = "rotn_mgacts_seen";
  function firstTime(key) { let s = {}; try { s = JSON.parse(localStorage.getItem(SEEN) || "{}"); } catch (e) { s = {}; } const f = !s[key]; if (f) { s[key] = 1; try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { /* storage blocked */ } } return f; }

  /* o: { ing, kind, name, tol (Sure Hands), fast, onDone(grade) -> result, onCancel } */
  function open(o) {
    close();
    const pc = MGCORE.pcOn();
    const g = cur = { ...o, over: false, el: null, tol: o.tol || 1 };
    const L = (t) => (typeof I18N !== "undefined" && I18N.tr ? I18N.tr(t) ?? t : t);
    g.run = MGCORE.play(MGGATHER.harvest, document.body, { kind: o.kind, ing: o.ing }, {
      label: `${L(VERB[o.kind] || "Gather")} · ${o.name}`, hint: MGGATHER.tipOf(o.kind, pc), w: g.tol, hold: false, leave: true, cls: "mcg-ov mga-ov",
      lesson: firstTime("harvest-" + o.kind + (pc ? ":pc" : "")),
      labelOf: (r) => ({ perfect: "Perfect harvest", good: "Good harvest", poor: "Rough harvest" }[r.tier]),
    });
    g.run.then((res) => {
      if (cur !== g || g.over) return;
      if (!res || res.cancelled) { close(); return; }
      finish(g, res.tier === "perfect" ? "perfect" : res.tier === "good" ? "good" : "fail");
    });
    return g;
  }
  function finish(g, grade, why = "") {
    if (g.over) return;
    g.over = true; g.grade = grade; g.why = why;
    if (g.run && !g.run._done) try { g.run.cancel("finish"); } catch (e) { /* already closed */ }
    const el = document.createElement("div");
    el.id = "hgame"; el.className = "hg-wrap hg-over"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Harvest");
    el.innerHTML = `<div class="hg-box"><div class="hg-head"><b class="hg-title">${esc(VERB[g.kind] || "Gather")} the ${esc(g.name)}</b><button class="hg-x" aria-label="Close">✕</button></div><div class="hg-res"></div></div>`;
    document.body.appendChild(el); g.el = el;
    el.querySelector(".hg-x").addEventListener("click", done);
    g.key = (e) => { if (e.key === "Escape" || (e.key === "Enter" && g.shown)) { e.preventDefault(); e.stopPropagation(); done(); } };
    document.addEventListener("keydown", g.key, true);
    let r = null; try { r = g.onDone ? g.onDone(grade) : null; } catch (e) { console.error(e); r = { err: "Couldn't gather that. Please try again." }; }
    results(g, r);
  }
  const GRADE = { perfect: ["Perfect harvest", "hg-perfect"], good: ["Good harvest", "hg-good"], fail: ["Rough harvest", "hg-fail"] };
  function results(g, r) {
    const box = g.el.querySelector(".hg-res"); if (!box) return;
    const [label, cls] = GRADE[g.grade] || GRADE.fail, icon = (id) => (typeof ICONART !== "undefined" ? ICONART.item(id, 26) : "");
    let rows = "";
    if (r && r.ok) {
      rows += `<div class="hg-row">${icon(r.item)}<span class="hg-nm">${esc(D.ITEMS[r.item]?.name || r.item)}</span><span class="hg-n">×${esc(r.n)}</span></div>`;
      if (r.thumb) rows += `<div class="hg-row hg-sub"><span class="hg-nm">Green Thumb</span><span class="hg-n">doubled</span></div>`;
      if (r.rare) rows += `<div class="hg-row hg-rare hg-${r.rare.k}">${icon(r.item)}<span class="hg-nm">${r.rare.k === "l" ? "✦" : "★"} ${esc(HARVEST.T(r.rare.k === "l" ? "Glowing {item}" : "Perfect {item}", { item: D.ITEMS[r.item]?.name || "" }))}</span><span class="hg-n">${esc(HARVEST.T("+{n}% potion", { n: Math.round((r.rare.mult - 1) * 100) }))}</span></div>`;
    } else rows = `<div class="hg-row hg-sub"><span class="hg-nm">${esc((r && r.err) || "Nothing gathered.")}</span></div>`;
    let note = "";
    if (r && r.after && !r.after.single) note = r.after.quick && !(r.before && r.before.quick) ? esc(HARVEST.T("Quick Gather unlocked for {item}.", { item: D.ITEMS[r.item]?.name || "" })) : r.after.quick ? "You can Quick Gather this one now." : esc(HARVEST.T("Hand-picked {n} of {m}: then Quick Gather opens.", { n: r.after.done, m: r.after.need }));
    box.innerHTML = `<div class="hg-result"><div class="hg-grade ${cls}">${esc(label)}</div>${g.why ? `<p class="hg-why">${esc(g.why)}</p>` : ""}<div class="hg-list"><div class="hg-cap">Harvest</div>${rows}</div>${note ? `<p class="hg-note">${note}</p>` : ""}<button class="btn pri hg-done">Done</button></div>`;
    g.el.classList.add("hg-over"); g.shown = true;
    const b = box.querySelector(".hg-done"); b.addEventListener("click", done); try { b.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  function done() { close(); try { window.__ui?.refresh?.(); } catch (e) { /* ignore */ } }
  function close() {
    if (!cur) return;
    const g = cur; cur = null;
    if (g.key) document.removeEventListener("keydown", g.key, true);
    if (g.run && !g.over) try { g.run.cancel("close"); } catch (e) { /* gone */ }
    if (g.el) g.el.remove();
    if (!g.over && g.onCancel) { try { g.onCancel(); } catch (e) { /* ignore */ } }
  }

  /* the prompt over the map when a ripe patch is in reach, also while walking or riding */
  function nearHTML(s) {
    const n = HARVEST.nearPrompt(s); if (!n) return "";
    if (n.kind !== "clam" && typeof ASSETS !== "undefined") ASSETS.img("harvest-" + n.kind);   // start loading the painting before Gather is tapped
    return `<div class="gnear">${typeof ICONART !== "undefined" ? ICONART.item(n.ing, 28) : ""}<span class="gn-t"><b>${esc(n.name)}</b><small>${n.riding ? "in reach as you pass" : "in reach"} · ${esc(HARVEST.howTo(n.ing))}</small></span>${n.quick ? `<button class="btn sm" data-act="gquick" data-id="${esc(n.id)}">Quick pick</button>` : ""}<button class="btn sm pri" data-act="gpick" data-id="${esc(n.id)}">Gather</button></div>`;
  }

  return { ok, open, close, isOpen, nearHTML, TIME, TIP, get cur() { return cur; }, _finish: (grade) => cur && finish(cur, grade) };
})();
