/* ARTTODO: list of placeholder art tagged "to replace".
   Standing rule (Remigiusz, 1 Dec 2026): whenever a feature needs a picture that doesn't exist yet,
   ship a simple hand-drawn/code-drawn PLACEHOLDER right away and register it here, so the feature
   works now and the art team (Kacper's Claude) can see what to paint.

   Register once, at load time, in the module that draws the placeholder:
     ARTTODO.add("origin-prisoner", {
       size: "800×1000", file: "origin-prisoner.webp",
       what: "Painted card: prisoner in a cart on the road to Helgen",
       where: "chargen_origins.js (character creation → Origin)",
     });
   When the real file is dropped into game/ (see assets.js naming), remove the entry.

   ARTTODO.list()  → all entries (used by tests/test_arttodo.js to print the list)
   ARTTODO.has(key) → true while it's still a placeholder
   In the game: open with ?arttodo=1 to outline nothing but list them in the console. */
(function (g) {
  const todo = {};
  const ARTTODO = {
    add(key, info) {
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
