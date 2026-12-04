/* warbeat_fx.js: the Warbeat's big moments on screen. [OURS] (warbeat stages 3 + 5) Design: COMBAT2.md §3, §5.
   One fixed layer over the fight screen (#wbfx, pointer-events none: it never takes a tap and the fight screen's
   redraws never wipe it). The Drive's events (warbeat.js fire) drive it:
     crack   → an ink-flash cut-in naming the foe ("Cracked!"), the gauge flashes, a heavy sound
     down    → "Knocked down!" stamp
   Reduce motion / Battery saver: a short plain fade instead of the sweep. */
const WBFX = (() => {
  const DOM = typeof document !== "undefined";
  const T = (t) => { if (typeof I18N === "undefined" || !I18N.tr || !I18N.lang || I18N.lang() !== "pl") return t; const r = I18N.tr(t); return r == null ? t : r; };
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const still = () => { try { if (typeof MOTION !== "undefined" && MOTION.reduced && MOTION.reduced()) return true; if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return true; } catch (e) { /* motion */ } return false; };
  const saver = () => { try { return typeof PERFMODE !== "undefined" && PERFMODE.saver && PERFMODE.saver(); } catch (e) { return false; } };
  const sfx = (n, dl) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx(n, dl || 0); } catch (e) { /* no sound */ } };
  let cur = null;   // { d, off }

  /* the layer over the fight screen */
  function layer() {
    if (!DOM) return null;
    let el = document.getElementById("wbfx");
    if (!el) { el = document.createElement("div"); el.id = "wbfx"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
    return el;
  }
  /* put a short-lived piece on the layer; it removes itself */
  function put(html, ms, cls) {
    const L = layer(); if (!L) return null;
    const w = document.createElement("div"); w.className = "wbfxp " + (cls || ""); w.innerHTML = html;
    L.appendChild(w);
    setTimeout(() => w.remove(), ms);
    return w;
  }
  const nameOf = (d, id) => { const x = d.F.get(id); let n = (x && x.name) || ""; try { if (typeof NAMES !== "undefined" && NAMES.foe) n = NAMES.foe(n); } catch (e) { /* old name */ } return T(n); };

  // ------------------------------------------------------------------ the moments
  function crackIn(d, info) {
    const calm = still() || saver();
    put(`<div class="wbcrackin${calm ? " still" : ""}"><svg class="wbcrks" viewBox="0 0 200 60" aria-hidden="true"><path d="M8 34 L48 26 L66 40 L98 18 L124 36 L150 22 L192 30" /><path d="M66 40 L72 54 M124 36 L130 50 M98 18 L94 6" /></svg><b>${esc(T("Cracked!"))}</b><small>${esc(nameOf(d, info.id))}</small></div>`, calm ? 700 : 1000, "crack");
    sfx("hit-crit"); sfx("clang", 0.06);
  }
  function downIn(d, info) {
    if (!info.ok) return;
    put(`<div class="wbdownin${still() ? " still" : ""}"><b>${esc(T("Knocked down!"))}</b></div>`, 900, "down");
    sfx("knockdown");
  }

  // ------------------------------------------------------------------ wiring
  function attach(d) {
    detach();
    const on = (kind, info) => {
      if (!cur || cur.d !== d) return;
      try {
        if (kind === "crack") crackIn(d, info);
        else if (kind === "down") downIn(d, info);
      } catch (e) { console.warn("warbeat fx", e); }
    };
    d.on(on);
    cur = { d };
  }
  function detach() { cur = null; if (DOM) document.getElementById("wbfx")?.replaceChildren(); }

  return { attach, detach, layer, put };
})();
