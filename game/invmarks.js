/* The Items menu, SkyUI style, the bits the Hero tab redesign added: [OURS] [herotab]
   - two more categories in the column: ★ Favourites (things on your favourites wheel, or marked Keep) and Junk
     (things you marked Junk, plus loose gear worse than what you wear and plain trinkets: what "Sell all junk" sells);
   - the stat number in the list is green or red against what you wear (with the ▲ / ▼ arrows invqol.js already puts
     before the name), and says by how much in its tooltip;
   - at a shop with junk in your pack: a button pinned at the bottom sells all of it in one tap (you can buy it back
     in the shop for an in-game hour, invqol.js); away from shops it says how much junk you carry and what it's worth;
   - a big painted item picture on a lit stand when you pick an item (on a phone the details slide up as a sheet with
     a ✕, so the list never scrolls away).
   Marks live on the inventory rows (r.junk, r.keep: invqol.js); nothing here changes prices or rules. */
const INVMARK = (() => {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch { return false; } };
  const L = (en, p) => (pl() ? p : en);
  const CATS = [["favs", "Favourites"], ["junk", "Junk"]];
  const ICONS = { junk: '<circle cx="12" cy="12" r="7.5"/><path d="M7 17L17 7"/>' };
  const special = (cat) => cat === "favs" || cat === "junk";
  const has = () => typeof INVQOL !== "undefined";
  /* the rows of your pack that are junk right now (marked, or what "Sell all junk" would sell anywhere) */
  function junkIds(S, fence = true) { return has() ? new Set(INVQOL.junk(S, fence).map((j) => j.r.id)) : new Set(S.inv.filter((r) => r.junk).map((r) => r.id)); }
  function inCat(S, r, cat, jk) {
    if (cat === "favs") return has() ? INVQOL.isFav(S, r) || INVQOL.isKeep(r) : !!r.keep;
    if (cat === "junk") return (jk || junkIds(S)).has(r.id);
    return true;
  }
  function counts(S) { const jk = junkIds(S); return { favs: S.inv.filter((r) => inCat(S, r, "favs")).length, junk: jk.size }; }
  /* the list's stat cell against what you wear: { cls, tip } (cls "iq-up" / "iq-dn" / "") */
  function statCmp(S, r) {
    if (!has() || !r) return { cls: "", tip: "" };
    const c = INVQOL.compare(S, r.item, r); if (c == null || c === 0) return { cls: "", tip: "" };
    const it = D.ITEMS[r.item], w = G.equipment(S)[it.slot], a = INVQOL.statOf ? INVQOL.statOf(it, r) : null;
    const b = w && INVQOL.statOf ? INVQOL.statOf(D.ITEMS[w.item], w) : 0, d = a != null ? a - (b || 0) : 0;
    return { cls: c > 0 ? "iq-up" : "iq-dn", tip: d ? `${d > 0 ? "+" : ""}${d} ${L("against what you wear", "względem noszonego")}` : "" };
  }
  /* the strip pinned above the menu's foot: sell all junk in one tap at a shop */
  function footHTML(S, canShop) {
    if (!has()) return "";
    const fence = typeof TOWNS !== "undefined" && TOWNS.canFence && TOWNS.canFence(S);
    const j = INVQOL.junk(S, !!fence); if (!j.length) return "";
    const tot = j.reduce((a, x) => a + (x.price || 0), 0);
    if (canShop) return `<div class="iq-jbar"><button class="btn pri iq-jnow" data-act="iqjunknow" data-f="${fence ? 1 : 0}">${L(`Sell all junk · ${j.length} · ${tot} gold`, `Sprzedaj rupiecie · ${j.length} · ${tot} złota`)}</button><button class="btn ghost iq-jsee" data-act="skycat" data-id="junk">${L("See it", "Pokaż")}</button></div>`;
    return `<div class="iq-jbar off"><span>${L(`Junk in your pack: ${j.length}. Sell it in one tap at any shop.`, `Rupiecie w plecaku: ${j.length}. Sprzedasz je jednym dotknięciem w każdym sklepie.`)}</span><button class="btn ghost iq-jsee" data-act="skycat" data-id="junk">${L("See it", "Pokaż")}</button></div>`;
  }
  /* sell every piece of junk now (no list to confirm: the shop keeps it an hour, "Buy back" undoes it) */
  function sellNow(S, fence, t) {
    if (!has()) return "";
    const r = t != null ? INVQOL.sellJunk(S, !!fence, t) : INVQOL.sellJunk(S, !!fence);
    return r.n ? `${r.text} ${L("Changed your mind? Buy it back in the shop.", "Zmiana zdania? Odkup to w sklepie.")}` : r.text;
  }
  /* the big picture on a lit stand (the item's painted icon, drawn large) */
  function stage(r, picHTML) {
    const rar = typeof RARITY !== "undefined" ? RARITY.of(r.item, r) : "common";
    return `<div class="iq-stage q-${esc(rar)}" aria-hidden="true"><i class="iq-halo"></i>${picHTML}</div>`;
  }
  /* ui.js asks: a click this module handles (true = done). ctx: { say(msg), render() } */
  function onClick(b, S, ctx) {
    if (!b || !S || !ctx) return false;
    if (b.dataset.act === "iqjunknow") { ctx.say(sellNow(S, b.dataset.f === "1")); try { SOUND.fx("coin"); } catch { /* sound never breaks the game */ } return true; }
    return false;
  }
  return { CATS, ICONS, special, junkIds, inCat, counts, statCmp, footHTML, sellNow, stage, onClick };
})();
