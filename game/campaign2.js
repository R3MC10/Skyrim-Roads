/* campaign2.js: the one switch for the NEW CAMPAIGN (Remigiusz's 100-question survey, 2 Dec 2026). [OURS]
   Everything built for it (trinkets, demon gates, companions, the new story…) stays hidden until it is released all at
   once: Remigiusz wants a full surprise, so it is OFF for everyone by default.
   Turn it on for testing (any one of these):
     - localStorage "rotn_nc2" = "1"
     - the page address has ?nc2=1
     - a save with S.dev.nc2 = true (a dev setting)
     - window.NC2_FORCE = true (node tests)
   CAMPAIGN2.on(S)  → true when the new campaign is on (S is optional).
   CAMPAIGN2.on()   → the global switch only (used while scripts load, e.g. to add perks). */
const CAMPAIGN2 = (() => {
  let cached = null;
  function global() {
    try { if (typeof window !== "undefined" && window.NC2_FORCE != null) return !!window.NC2_FORCE; } catch (e) { /* no window */ }
    try { if (typeof globalThis !== "undefined" && globalThis.NC2_FORCE != null) return !!globalThis.NC2_FORCE; } catch (e) { /* fine */ }
    if (cached != null) return cached;
    let on = false;
    /* emergency OFF for one phone: ?nc2=0 or localStorage rotn_nc2 = "0" (wins over everything else) */
    try { if (typeof location !== "undefined" && /[?&]nc2=0\b/.test(location.search || "")) { cached = false; return false; } } catch (e) { /* no page */ }
    try { if (typeof localStorage !== "undefined" && localStorage.getItem("rotn_nc2") === "0") { cached = false; return false; } } catch (e) { /* storage blocked */ }
    try { if (typeof location !== "undefined" && /[?&]nc2=1\b/.test(location.search || "")) on = true; } catch (e) { /* no page */ }
    try { if (!on && typeof localStorage !== "undefined" && localStorage.getItem("rotn_nc2") === "1") on = true; } catch (e) { /* storage blocked */ }
    /* RELEASED: the server's flag (cached by ncrelease.js in rotn_ncrelease) turns the campaign on for everyone at the
       next start, so the release needs no app update (RELEASE.md). Read straight from storage: this file loads first. */
    /* released in the build itself (release_build.js) */
    try { if (!on && typeof window !== "undefined" && window.ROTN_RELEASE && window.ROTN_RELEASE.live) on = true; } catch (e) { /* no window */ }
    try { if (!on && typeof localStorage !== "undefined") { const r = JSON.parse(localStorage.getItem("rotn_ncrelease") || "null"); if (r && r.live) on = true; } } catch (e) { /* ignore */ }
    cached = on;
    return on;
  }
  function on(S) {
    if (S && S.dev && S.dev.nc2) return true;
    return global();
  }
  /* for tests and a dev panel: flip the stored switch (takes effect at once for on(); perks need a reload) */
  function set(v) {
    cached = !!v;
    try { if (typeof localStorage !== "undefined") { if (v) localStorage.setItem("rotn_nc2", "1"); else localStorage.removeItem("rotn_nc2"); } } catch (e) { /* storage blocked */ }
  }
  return { on, set };
})();
if (typeof module !== "undefined") module.exports = CAMPAIGN2;
