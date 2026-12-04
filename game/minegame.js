/* Mining mini-game. [OURS]
   Remigiusz: "Mining should have a mini game. There should be mini games everywhere."
   - The rock face is a 4×4 wall. Some stones hide ore, sometimes a gem. Veins you can spot glint; the better your
     Smithing, the more of them you spot. Blank rock breaks in one blow (and wastes the swing).
   - [mgacts] No meter: each ore stone shows a crack with a wide mouth; strike into the mouth along the crack (mg_gather.js).
     Perfect hits for 3, Good for 2, a glancing blow for 1. Ore takes 3, a gem 4. A Perfect blow can split ore in two.
   - You get a few swings (more with Smithing and the Prospector perk). Stop any time and keep what you dug out.
   - Auto (before the first blow) is the quick dig: the plain result, same as mining always gave. Nothing is timed.
   Screen tests skip it unless the page has ?minegame. */
const MINEGAME = (() => {
  const DOM = typeof document !== "undefined";
  const COLS = 4, ROWS = 4;
  const HP = { stone: 1, ore: 3, gem: 4 };
  const PERFECT = 3, GOOD = 2, POOR = 1;
  const SPEED = 0.95;                       // meter sweeps per second (there and back is two)
  const params = () => (DOM ? new URLSearchParams(location.search) : new URLSearchParams(""));
  const automated = () => DOM && (navigator.webdriver || params().has("notut"));
  const PREFS = "rotn_prefs";
  const pref = (k, d) => { try { const v = JSON.parse(localStorage.getItem(PREFS) || "{}")[k]; return v === undefined ? d : v; } catch { return d; } };
  const setPref = (k, v) => { try { const p = JSON.parse(localStorage.getItem(PREFS) || "{}"); p[k] = v; localStorage.setItem(PREFS, JSON.stringify(p)); } catch { /* ignore */ } };
  const wants = () => DOM && (params().has("minegame") || (!automated() && pref("mineGame", true)));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sfx = (n) => { try { if (typeof SOUND !== "undefined") SOUND.fx(n); } catch { /* no audio */ } };
  const perk = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);

  // ====================================================================== the rules (pure, tested in Node)
  /* a fresh rock face for this mine */
  function plan(s, place, rnd = Math.random) {
    const skill = G.skill(s, "Smithing"), bag = SMITH.oreBag(place), n = SMITH.oreCount(s, rnd);
    const cells = Array.from({ length: COLS * ROWS }, () => ({ kind: "stone", item: null, hp: HP.stone, max: HP.stone, glint: false, broken: false }));
    const free = [...cells.keys()].sort(() => rnd() - 0.5);
    const spot = perk(s, "prospect") > 0 ? 1 : Math.min(0.95, 0.55 + skill / 200);   // Prospector: every vein glints
    for (let k = 0; k < n && free.length; k++) {
      const c = cells[free.pop()];
      Object.assign(c, { kind: "ore", item: bag[Math.floor(rnd() * bag.length)], hp: HP.ore, max: HP.ore, glint: rnd() < spot });
    }
    if (rnd() < 0.15 + perk(s, "gemfind") && free.length) {
      const c = cells[free.pop()];
      Object.assign(c, { kind: "gem", item: "gem_" + SMITH.GEM_BAG[Math.floor(rnd() * SMITH.GEM_BAG.length)], hp: HP.gem, max: HP.gem, glint: rnd() < spot * 0.6 });
    }
    const swings = 15 + Math.floor(skill / 25) + Math.round(perk(s, "mineswing"));
    return { place, cells, swings, swings0: swings, got: {}, log: [], over: false, rnd };
  }
  /* the bright band on the meter: wider with skill */
  const ez = (k) => (typeof A11Y !== "undefined" && A11Y[k] ? A11Y[k]() : 1);   // Settings → Accessibility → Easy timing
  function zone(skill, rnd = Math.random) {
    const good = Math.min(0.56, Math.min(0.4, 0.2 + Math.max(0, skill - 15) / 100 * 0.16) * ez("zoneEase")), perfect = good * 0.36;
    const mid = good / 2 + 0.05 + rnd() * (0.9 - good);
    return { mid, good, perfect };
  }
  /* how hard the blow lands, for a needle at pos (0..1) */
  function power(z, pos) {
    if (pos == null) return POOR;
    const d = Math.abs(pos - z.mid);
    return d <= z.perfect / 2 ? PERFECT : d <= z.good / 2 ? GOOD : POOR;
  }
  const left = (g) => g.cells.some((c) => !c.broken && c.kind !== "stone");
  /* swing at stone i with this much power. Returns what happened: {broke, item, n, kind} or null if nothing to hit */
  function strike(g, i, dmg) {
    const c = g.cells[i];
    if (g.over || !c || c.broken || g.swings <= 0) return null;
    g.swings--;
    c.hp = Math.max(0, c.hp - dmg);
    const out = { i, dmg, broke: false, kind: c.kind, item: null, n: 0 };
    if (c.hp <= 0) {
      c.broken = true; out.broke = true;
      if (c.kind !== "stone") {
        out.item = c.item; out.n = 1 + (c.kind === "ore" && dmg === PERFECT && g.rnd() < 0.5 ? 1 : 0);   // a clean split
        g.got[c.item] = (g.got[c.item] || 0) + out.n;
      }
    }
    if (g.swings <= 0 || !left(g)) g.over = true;
    return out;
  }
  /* how many pieces in all */
  const total = (got) => Object.values(got || {}).reduce((a, b) => a + b, 0);

  // ====================================================================== the screen (mg_gather.js on the shared core)
  /* [mgacts] No meter any more: each ore stone shows a crack with a wide mouth. Swipe into the mouth along the crack
     (phone), or put the pick on it, turn it with Q / E or the wheel and click (PC). On the mouth and along the crack =
     a Perfect blow (3), near it Good (2), off it a glancing blow (1): strike(), the haul and the clean split are as before.
     Auto before the first blow = the old Quick dig; Done (or running out of swings) keeps what you dug out. Smithing
     widens the tolerance a little (as it widened the old band); Prospector shows every vein and its crack. */
  let st = null;
  const skillW = (skill) => Math.min(1.35, 1 + Math.max(0, skill - 15) / 250);
  /* play(s, place, done(got|null|"cancel")): done gets the dug-out items, null for a quick dig */
  function play(s, place, done) {
    if (!wants() || typeof MGCORE === "undefined" || typeof MGGATHER === "undefined" || !MGGATHER.mine) return done(null);
    close();
    const g = plan(s, place), skill = G.skill(s, "Smithing"), mine = SMITH.MINES[place];
    const S = st = { g, done, skill, run: null };
    S.run = MGCORE.play(MGGATHER.mine, document.body, { plan: g, spot: perk(s, "prospect") > 0 }, {
      label: mine ? mine[0] : place, w: skillW(skill), hold: false, leave: true, cls: "mcg-ov mga-ov mga-mineov",
      labelOf: (r) => (r.auto ? "" : !total(g.got) ? "Nothing but rubble" : total(g.got) >= 6 ? "A rich haul" : "A good haul"),
    });
    S.run.then((res) => {
      if (st !== S) return;
      st = null;
      if (!res || res.cancelled) return done(S.keep ? g.got : "cancel");
      const swung = g.swings0 - g.swings;
      if (res.auto && !swung) return done(null);   // Auto before any blow: the quick dig (the plain result, as mining always gave)
      done(g.got);
    });
  }
  /* tests: one blow on stone i with this power (no screen needed) */
  const hit = (i, pw = GOOD) => (st ? strike(st.g, i, pw) : null);
  function finish() { if (st && st.run) { st.keep = true; st.run.cancel("finish"); } }
  function close() { if (st && st.run) { const S = st; st = null; try { S.run.cancel("close"); } catch (e) { /* gone */ } } st = null; }
  return { COLS, ROWS, HP, PERFECT, GOOD, POOR, plan, zone, power, strike, total, play, close, wants, state: () => st, _hit: hit, _finish: finish, skillW };
})();
if (typeof module !== "undefined") module.exports = MINEGAME;
