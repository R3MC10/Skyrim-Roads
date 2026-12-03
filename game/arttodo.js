/* ARTTODO: list of placeholder art tagged "to replace".
   Standing rule (Remigiusz, 1 Dec 2026): whenever a feature needs a picture that doesn't exist yet,
   ship a simple hand-drawn/code-drawn PLACEHOLDER right away and register it here, so the feature
   works now and the art team (Kacper's Claude) can see what to paint.

   Register once, at load time, in the module that draws the placeholder:
     ARTTODO.add("origin-example", {
       size: "800×450", file: "origin-example.webp",
       what: "Painted card: a traveller on a snowy road at dusk",
       where: "chargen_origins.js (character creation → Origin)",
     });
   When the real file is dropped into game/ (see assets.js naming), remove the entry.

   ARTTODO.list()  → all entries (used by tests/test_arttodo.js to print the list)
   ARTTODO.has(key) → true while it's still a placeholder
   In the game: open with ?arttodo=1 to outline nothing but list them in the console. */
(function (g) {
  const todo = {};
  /* [p1-paint] painted and in game/ (Kacper's art, ART_NEEDS.md P1): add() ignores these keys, so the modules that register
     in a loop (intro scenes, companions, scene stills) need no exceptions of their own. Written-out ARTTODO.add lines for
     these keys are deleted instead. tests/test_artkeep.js checks every file here exists. */
  const PAINTED = new Set([
    "intro-dark", "intro-cart", "intro-dragon", "intro-cell", "intro-jailer", "intro-sneak", "intro-rack", "intro-chest", "intro-magic",
    "intro-gate", "intro-puzzle", "intro-hall", "intro-journal", "intro-exit", "intro-guide", "nc1-letter", "nc1-mask-map",
    "comp-nc_brenna", "comp-nc_odalys", "comp-nc_saska", "comp-nc_torb",
    "cg-scene-helgen", "cg-scene-college", "cg-scene-docks", "cg-scene-forest", "cg-scene-fort", "cg-scene-mine", "cg-scene-tavern", "cg-scene-temple",
    "origin-prisoner", "origin-acolyte", "origin-bard", "origin-college", "origin-cutpurse", "origin-hunter", "origin-legion", "origin-miner", "origin-stormcloak",
    "ui-bugbtn",
  ]);
  const ARTTODO = {
    PAINTED,
    add(key, info) {
      if (PAINTED.has(key)) return null;
      todo[key] = Object.assign({ key, tag: "to replace" }, info || {});
      return todo[key];
    },
    has(key) { return !!todo[key]; },
    get(key) { return todo[key] || null; },
    done(key) { delete todo[key]; },
    list() { return Object.keys(todo).sort().map((k) => todo[k]); },
  };
  g.ARTTODO = ARTTODO;
  try {
    if (g.location && /[?&]arttodo=1/.test(g.location.search || "")) {
      g.addEventListener("load", () => console.table(ARTTODO.list()));
    }
  } catch (e) {}
})(typeof window !== "undefined" ? window : globalThis);
