/* lazyico.js — LAZYICO: a long list shows the icons it already has and draws the rest right after. [firstuse]
   WHY: the first time the Magic menu opened with a full spellbook, all 171 spell icons were drawn and encoded at once
   (~1.5 s frozen on a slow phone) before the menu showed up, although only a dozen rows fit on the screen.
   NOW: the first rows (and any icon already drawn before) go in at once; every other row gets an empty box of the
   same size, and those icons are drawn right after the menu is on screen: the rows you can see first, then the rest
   a few at a time while nothing else is happening (and at once when you scroll to them). Same icons, same sizes.
   Second and later opens find every icon drawn and show them all straight away.

     LAZYICO.begin()                  → call before building the list (forgets the last list's boxes)
     LAZYICO.icon(size, make, eager)  → make()'s HTML when eager or already drawn, else an empty box of that size
     LAZYICO.fill(root)               → call after the list is in the page: fills its boxes (visible ones first)
     LAZYICO.stats()                  → { boxed, filled, eager } (tests) */
const LAZYICO = (() => {
  const live = typeof document !== "undefined" && typeof window !== "undefined";
  const st = { boxed: 0, filled: 0, eager: 0 };
  let gen = 0, makers = new Map(), n = 0;
  const EMPTY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";   // 1x1, see-through
  function begin() { gen++; makers = new Map(); n = 0; }
  function icon(size, make, eager) {
    if (eager || !live || typeof ART === "undefined" || !ART.cachedOnly) { st.eager++; return make(); }
    const h = ART.cachedOnly(make);
    if (h) return h;
    const id = gen + "-" + n++; makers.set(id, make); st.boxed++;
    // an empty <img> with the same classes and size, so every rule for the icons (margins, alignment) holds for the box
    return `<img class="art ico sico lzi" data-lzi="${id}" src="${EMPTY}" width="${size}" height="${size}" alt="" aria-hidden="true">`;
  }
  function put(el) {
    const make = makers.get(el.dataset.lzi); if (!make || !el.isConnected) return;
    makers.delete(el.dataset.lzi);
    let h = ""; try { h = make(); } catch { h = ""; }
    if (!h) return;
    /* the box is an <img> of the same size: it takes the icon's picture and attributes in place, so nothing moves and
       the menu isn't laid out again for each icon (anything else replaces the box) */
    const tpl = document.createElement("template"); tpl.innerHTML = h.trim();
    const n = tpl.content.firstElementChild;
    if (n && n.tagName === "IMG" && tpl.content.childElementCount === 1) {
      for (const a of [...el.attributes]) if (!n.hasAttribute(a.name)) el.removeAttribute(a.name);
      for (const a of [...n.attributes]) if (el.getAttribute(a.name) !== a.value) el.setAttribute(a.name, a.value);
    } else { el.insertAdjacentHTML("beforebegin", h); el.remove(); }
    st.filled++;
  }
  const ric = (fn) => (live && typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 300 }) : setTimeout(() => fn({ timeRemaining: () => 8, didTimeout: true }), 16));
  function fill(root) {
    if (!live || !root) return;
    const my = gen;
    const boxes = () => [...root.querySelectorAll(".lzi[data-lzi]")];
    if (!root.querySelector(".lzi[data-lzi]")) return;
    const list = root.querySelector(".sky-list") || root;
    const seen = () => { const r = list.getBoundingClientRect(), top = Math.max(0, r.top) - 200, bot = Math.min(innerHeight, r.bottom) + 200; return boxes().filter((b) => { const q = b.getBoundingClientRect(); return q.bottom >= top && q.top <= bot; }); };
    const onScroll = () => { if (my !== gen) return list.removeEventListener("scroll", onScroll); requestAnimationFrame(() => { if (my === gen) seen().forEach(put); }); };
    list.addEventListener("scroll", onScroll, { passive: true });
    // the rows on screen in the next frame (after the menu has been painted), then the rest while idle
    requestAnimationFrame(() => setTimeout(() => {
      if (my !== gen) return;
      seen().forEach(put);
      const step = (dl) => {
        if (my !== gen) return;
        const left = boxes(); if (!left.length) { list.removeEventListener("scroll", onScroll); return; }
        const t0 = performance.now();
        const cap = dl && !dl.didTimeout ? Math.max(4, Math.min(12, dl.timeRemaining() - 1)) : 30;   // a page with no idle time still gets short slices
        for (const b of left) { put(b); if (performance.now() - t0 > cap) break; }
        ric(step);
      };
      ric(step);
    }, 0));
  }
  return { begin, icon, fill, stats: () => ({ ...st }) };
})();
if (typeof module !== "undefined") module.exports = LAZYICO;
