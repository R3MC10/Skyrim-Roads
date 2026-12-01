/* vrand.js: random numbers for pictures and sound only. [OURS] [fightrng]
   The fight's dice are Math.random: tbfight.js records them (Retry meets the same foes, the result is replayed after the
   fight screen closes) and tests seed them. Drawing code that also called Math.random (sparks, blood, shake, snow, the
   break-bar shards, music) ate numbers from that same stream, so how much got drawn (screen size, quality, GPU or
   Classic, frame rate, a skipped frame) changed what the dice said next.
   Everything that only decides how something LOOKS or SOUNDS calls VRAND() instead: its own stream, never Math.random.
   - VRAND(): a number in [0, 1), like Math.random().
   - VRAND.seed(n): start the stream over from n (fightart.js does it once per fight, so a fight looks the same each time).
   Loads first (index.html), so every file can use it; files that also load in node tests guard with typeof VRAND. */
var VRAND = (() => {
  let s = (Date.now() ^ 0x9e3779b9) >>> 0 || 1;
  function next() { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  next.seed = (n) => { s = (Number.isFinite(n) ? n : 1) >>> 0; };
  next.hash = (str) => { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  return next;
})();
if (typeof window !== "undefined") window.VRAND = VRAND;
