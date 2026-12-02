/* campaign2.js: the hidden switch for the NEW campaign (Remigiusz's 100-question survey, Dec 2026). [OURS]
   Everything of the new campaign (demon gates, trinkets, companions, the new story…) is built behind this switch and
   released all at once; players don't see it until it's turned on. Remigiusz asked for a full surprise: don't show it.
   On for this device with ?nc2=1 in the address, or localStorage "rotn_nc2" = "1" (CAMPAIGN2.set(true)). Default OFF.
   API (keep identical in every branch that adds this file): CAMPAIGN2.on(S) · CAMPAIGN2.set(v) · CAMPAIGN2.KEY */
const CAMPAIGN2 = (() => {
  const KEY = "rotn_nc2";
  let forced = null;   // tests: CAMPAIGN2.set(true/false) without a browser
  function on(S) {   // S unused for now: one day the switch may be per world/save
    if (forced !== null) return forced;
    try {
      if (typeof location !== "undefined" && /[?&]nc2=1\b/.test(location.search || "")) return true;
      return typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "1";
    } catch (e) { return false; }
  }
  function set(v) {
    forced = v == null ? null : !!v;
    try { if (typeof localStorage !== "undefined") { if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } } catch (e) { /* private mode */ }
  }
  return { on, set, KEY };
})();
if (typeof module !== "undefined") module.exports = CAMPAIGN2;
