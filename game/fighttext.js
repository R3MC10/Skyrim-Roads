/* Fight screen text on phones: long words in the move buttons break with a hyphen instead of being cut. [OURS] (fightread)
   Players said the fight screen was hard to read, so on phones the move labels went from 8.5 px to 12 px (index.html,
   [fightread]). A Polish label like "Wytrzymałość" or "Przedmioty" is then wider than its button (about 45 px on a
   360 px phone). Phone browsers don't hyphenate Polish, so a label that still doesn't fit gets soft hyphens at syllable
   breaks ("Wy-trzy-ma-łość"): the browser only shows one where the line actually breaks. Labels that fit are left alone.
   Only the move buttons' names (#tbf .fc .tbact b), only on screens under 700 px, after each redraw. */
const FIGHTTEXT = (() => {
  const DOM = typeof document !== "undefined" && typeof document.addEventListener === "function";   // node tests give a bare document
  const SHY = "­";
  const V = "aeiouyąęóAEIOUYĄĘÓéÉ";
  const DI = ["rz", "cz", "sz", "ch", "dz", "dż", "dź"];
  const isV = (c) => V.includes(c);
  const isL = (c) => /\p{L}/u.test(c);
  /* split a word into units (a digraph counts as one consonant) */
  function units(w) {
    const out = [];
    for (let i = 0; i < w.length;) {
      const two = w.slice(i, i + 2).toLowerCase();
      if (DI.includes(two)) { out.push(w.slice(i, i + 2)); i += 2; } else { out.push(w[i]); i++; }
    }
    return out;
  }
  /* soft hyphens at syllable breaks; at least 2 letters before a break and 3 after it */
  function hyph(word) {
    if (word.length < 7 || word.includes(SHY) || ![...word].every(isL)) return word;
    const u = units(word), cut = new Set();
    for (let i = 0; i < u.length; i++) {
      if (!isV(u[i][0])) continue;
      let j = i + 1; while (j < u.length && !isV(u[j][0])) j++;
      if (j >= u.length) break;
      const n = j - i - 1;   // consonant units between the two vowels
      // one consonant goes with the next syllable (Le-cze-nie); of two or more, the first stays (Przed-mioty) unless the
      // last is r / l / ł / w / rz, which keeps its neighbour (Wy-trzy-ma-łość, Za-klę-cie)
      if (n === 1) cut.add(i + 1); else if (n >= 2) cut.add(/^(r|l|ł|w|rz)$/i.test(u[j - 1]) ? j - 1 - 1 : i + 2);
      i = j - 1;
    }
    let s = "", len = 0; const total = word.length;
    u.forEach((x, k) => { if (cut.has(k) && len >= 2 && total - len >= 3) s += SHY; s += x; len += x.length; });
    return s;
  }
  function fix(root) {
    if (!DOM || innerWidth >= 700) return 0;
    let n = 0;
    for (const b of (root || document).querySelectorAll("#tbf .fc .tbact b")) {
      if (b.dataset.hy || !b.clientWidth) continue;
      b.dataset.hy = "1";
      b.style.wordBreak = "normal"; b.style.overflowWrap = "normal";   // other rules let a word break anywhere: measure it whole
      if (b.scrollWidth <= b.clientWidth + 1) continue;
      for (const t of [...b.childNodes]) if (t.nodeType === 3) { const h = t.textContent.replace(/[\p{L}]+/gu, hyph); if (h !== t.textContent) { t.textContent = h; n++; } }
      if (b.scrollWidth > b.clientWidth + 1) b.style.overflowWrap = "anywhere";   // no syllable break fits: break anywhere rather than cut
    }
    return n;
  }
  let queued = false;
  function init() {
    if (!DOM || typeof MutationObserver === "undefined") return;
    new MutationObserver(() => {
      if (queued || innerWidth >= 700 || !document.getElementById("tbf")) return;
      queued = true; requestAnimationFrame(() => { queued = false; try { fix(); } catch (e) { /* never break the fight */ } });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (DOM) { if (document.body) init(); else document.addEventListener("DOMContentLoaded", init); }
  return { hyph, fix };
})();
if (typeof module !== "undefined") module.exports = FIGHTTEXT;
