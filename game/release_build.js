/* release_build.js: the new campaign is RELEASED in this build (Remigiusz, 2 Dec 2026 evening: "release now", full wipe confirmed).
   Same effect as the server flag NC_RELEASE=nc2-r1:wipe (RELEASE.md), but shipped with the game so it doesn't depend on Railway.
   ROLLBACK: set live:false, wipe:false here (or delete this file and its <script> tag) and ship an update. */
(typeof window !== "undefined" ? window : globalThis).ROTN_RELEASE = { id: "nc2-r1", wipe: true, live: true, build: true };   // same as window.ROTN_RELEASE in the app; no crash in node tests and tools
