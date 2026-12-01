/* [mgfps] While a fight minigame is up, the fight underneath holds still.
   The minigame covers the whole screen with a dark veil, but the scene under it kept breathing, the camera kept drifting,
   the weather kept falling and the blurred backdrop kept being copied: on a phone that was most of every frame, and the
   minigame's own ring or bar stuttered. Now the scene simply keeps its last picture (nothing is redrawn, so it looks
   exactly the same) and every loop picks up again where it stopped the moment the minigame closes.
   FIGHTHOLD.hold(el): el is the minigame's overlay; the hold ends when it leaves the page (or FIGHTHOLD.drop(el)).
   held(): is the fight holding right now (cheap: loops ask every frame). onRelease(fn): run fn once when it ends. */
const FIGHTHOLD = (() => {
  const DOM = typeof document !== "undefined";
  const els = new Set(), waits = new Set();
  let timer = 0, paused = [];
  function check() {
    for (const el of els) if (!el.isConnected || el._fin) els.delete(el);   // a minigame that resolved (its grade showing) lets go at once
    if (els.size) return true;
    end(); return false;
  }
  function end() {
    if (timer) { clearInterval(timer); timer = 0; }
    const pa = paused; paused = [];
    for (const [a, r] of pa) try { if (a.playbackRate === 0) a.playbackRate = r; } catch (e) { /* gone */ }   // each picks up from the frame it held
    if (!waits.size) return;
    const w = [...waits]; waits.clear();
    for (const f of w) try { f(); } catch (e) { /* a loop that could not wake is woken by its own next tick */ }
  }
  function hold(el) {
    if (!DOM || !el) return;
    els.add(el);
    if (!timer && typeof setInterval === "function") timer = setInterval(check, 250);   // an overlay removed by someone else still lets go
    /* every animation on the page under it (the fight's glows and pulses, the HUD's, the weather icon's) holds its frame;
       the minigame's own keep running. Its speed goes to 0 (not pause(): a paused one would stop following the CSS) */
    if (typeof document.getAnimations === "function") try {
      for (const a of document.getAnimations()) {
        if (a.playState !== "running" || !a.playbackRate) continue;
        const t = a.effect && a.effect.target;
        if (t && t.closest && t.closest(".tbtime")) continue;
        paused.push([a, a.playbackRate]); a.playbackRate = 0;
      }
    } catch (e) { /* old browsers: they keep moving */ }
  }
  function drop(el) { els.delete(el); if (!els.size) end(); }
  const held = () => els.size > 0 && check();
  function onRelease(f) { if (typeof f === "function") waits.add(f); }
  return { hold, drop, held, onRelease };
})();
if (typeof module !== "undefined") module.exports = FIGHTHOLD;
