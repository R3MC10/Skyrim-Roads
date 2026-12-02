/* wipenotice.js: the heads-up on the title screen before the new campaign's release (RELEASE.md). [OURS]
   LIVE now: "Big update on Friday 4 Dec (evening): a brand-new campaign; all characters start fresh."
   - shown on the title's main menu, above the buttons, in English or Polish (no campaign spoilers)
   - "Got it" hides it for the rest of that day (Europe/Amsterdam date); it comes back each day until Friday
   - gone once the release is out: after Friday 4 Dec 2026 18:00 Amsterdam (17:00 UTC) + a grace night,
     or as soon as the server switches the release on (NCRELEASE.config().wipe)
   WIPENOTICE.show(now?) → true while it should show; WIPENOTICE.html(now?) → markup or "" */
const WIPENOTICE = (() => {
  const RELEASE_AT = Date.UTC(2026, 11, 4, 17, 0, 0);      // Fri 4 Dec 2026, 18:00 Europe/Amsterdam (UTC+1 in December)
  const GONE_AT = Date.UTC(2026, 11, 5, 11, 0, 0);         // stop showing the next day around noon even if the flag never came
  const KEY = "rotn_wipenotice_seen";                       // the Amsterdam date it was last dismissed
  const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);
  const dayOf = (t) => new Date(t + 3600e3).toISOString().slice(0, 10);   // Amsterdam date (UTC+1 in December; no DST then)
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  function released() { try { if (typeof NCRELEASE === "undefined") return false; const c = NCRELEASE.config(); return !!(c.wipe || c.live); } catch (e) { return false; } }
  function show(now = Date.now()) {
    if (now >= GONE_AT || released()) return false;
    try { if (ls() && ls().getItem(KEY) === dayOf(now)) return false; } catch (e) { /* storage blocked: just show it */ }
    return true;
  }
  function dismiss(now = Date.now()) { try { ls() && ls().setItem(KEY, dayOf(now)); } catch (e) { /* ignore */ } }
  /* the words: on Friday itself "tonight", before that "on Friday 4 December (evening)", after 18:00 "any moment now" */
  function text(now = Date.now()) {
    const today = dayOf(now) === dayOf(RELEASE_AT), late = now >= RELEASE_AT;
    if (pl()) return {
      head: late ? "Wielka aktualizacja lada chwila" : today ? "Dziś wieczorem: wielka aktualizacja" : "Wielka aktualizacja w piątek 4 grudnia (wieczorem)",
      body: "Wjeżdża zupełnie nowa kampania. Wszystkie postacie zaczną od nowa, więc baw się swoim bohaterem do tego czasu!",
      ok: "Jasne" };
    return {
      head: late ? "Big update any moment now" : today ? "Tonight: a big update" : "Big update on Friday 4 December (evening)",
      body: "A brand-new campaign is coming. All characters will start fresh, so enjoy your hero until then!",
      ok: "Got it" };
  }
  function html(now = Date.now()) {
    if (!show(now)) return "";
    const t = text(now);
    return `<div class="wipenote" role="status" aria-live="polite"><b>${t.head}</b><p>${t.body}</p><button class="btn sm" data-wn="ok">${t.ok}</button></div>`;
  }
  /* one listener for the "Got it" button, wherever the notice is drawn */
  try {
    if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", (e) => {
      const b = e.target && e.target.closest && e.target.closest("[data-wn]"); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      dismiss(); const n = b.closest(".wipenote"); if (n) n.remove();
    }, true);
  } catch (e) { /* no page (node tests) */ }
  /* in the game itself: the same card floating at the top once a day (many players skip the title menu) */
  function float(now = Date.now()) {
    try {
      if (typeof document === "undefined" || !show(now) || document.querySelector(".wipenote.wnfloat")) return false;
      const d = document.createElement("div"); d.innerHTML = html(now);
      const n = d.firstElementChild; if (!n) return false;
      n.classList.add("wnfloat");
      // sit just under the top bar (name, level, Search/Menu) so that bar stays usable
      let top = 0;
      try { const bar = document.querySelector(".top"); const r = bar && bar.getBoundingClientRect(); if (r && r.height) top = Math.max(0, r.bottom); } catch (e) { /* no bar yet */ }
      if (top) n.style.top = (top + 8) + "px";
      document.body.appendChild(n);
      // it's a heads-up, not a wall: it fades on its own after a while (and counts as seen for today)
      setTimeout(() => { try { if (n.isConnected) { dismiss(); n.classList.add("wngone"); setTimeout(() => n.remove(), 400); } } catch (e) { /* ignore */ } }, 20000);
      return true;
    } catch (e) { return false; }
  }
  return { show, dismiss, text, html, float, RELEASE_AT, GONE_AT, dayOf };
})();
if (typeof module !== "undefined") module.exports = WIPENOTICE;
