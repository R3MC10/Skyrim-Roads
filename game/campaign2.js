/* campaign2.js: the hidden switch for the NEW campaign (Remigiusz's 100-question survey, Dec 2026). [OURS]
   Everything of the new campaign (companions, dialogue2, trinkets, demon gates, story) is built behind this switch and
   released all at once; players must not see it before then ("surprise me at release").
   CAMPAIGN2.on(S)  -> true only when switched on for this device: localStorage "rotn_nc2" = "1" or the page has ?nc2=1.
   CAMPAIGN2.set(v) -> switch it on/off for this device (tests and the team).
   Default OFF. Other new-campaign modules (nc-trinkets, nc-gates) ship this same file: same API, keep it identical. */
const CAMPAIGN2 = (() => {
  const KEY = "rotn_nc2";
  let forced = null;   // tests (node) set it with CAMPAIGN2.set
  function on(S) {
    if (forced != null) return forced;
    try { if (typeof location !== "undefined" && /[?&]nc2=1\b/.test(location.search || "")) return true; } catch (e) { /* no page */ }
    try { if (typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "1") return true; } catch (e) { /* storage blocked */ }
    return false;
  }
  function set(v) {
    forced = v == null ? null : !!v;
    try { if (typeof localStorage !== "undefined") { if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } } catch (e) { /* storage blocked */ }
    return on();
  }
  return { KEY, on, set };
})();
if (typeof module !== "undefined") module.exports = CAMPAIGN2;
