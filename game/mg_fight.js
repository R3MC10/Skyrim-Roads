/* mg_fight.js: the fight mini-games, rebuilt on mgcore.js. [OURS] [mgfight]
   Owner (3 Dec 2026): "not timed, mechanical to perform ... unique on mobile and PC"; then "AAA quality". Nothing here
   counts down: you read the foe, then do the move with your hands, at your own pace. (A party fight keeps its 12 s
   safety net in channel.js; a normal solve takes 1-4 s.)
     STRIKE (every weapon blow, power attacks, two blades, fists, claws, sneak openers)
       The foe stands in its guard. Weak spots glow where it is open; armoured foes only show gaps, and the gaps move
       with the guard. Phone: put your finger ON a weak spot and swipe AWAY from the guard (the length is your weapon's:
       a short jab for daggers and spears, a cut for blades and axes, a long heavy swing for maces and hammers).
       Power attack: then a follow-through (back the other way for a blade, the same way again for a thrust or smash).
       PC: click the weak spot, then the direction key away from the guard (WASD / arrows; Q E Z C diagonals), with
       Space to lunge (thrusts) or Shift held for a heavy swing (smash weapons). A mouse drag works like a swipe.
       Precision on the spot + the right side + the right form = the grade. Two blades / fists: two (three) blows.
       Sneak opener: the foe hasn't seen you; any side, but keep the stroke short and quiet.
     BOW / CROSSBOW / OIL FLASK
       Phone: hold anywhere to draw, drag to move the sight, let go to loose. PC: the sight follows the mouse, hold the
       left button to draw, let go to loose; hold Shift (or the right button) to hold your breath. The arrow drops with
       distance (use the range dots under the sight) and drifts with the wind (the pennant; one wind tick per mark).
       Holding still steadies your aim; moving and low stamina make it sway. A crossbow is braced (barely sways) but
       drops more. An oil flask is thrown: no sway, a big drop.
     SPELLS (runes)
       Trace the school's rune over its faint guide (finger, or the mouse). Bigger spells have harder runes. Staying on
       the line makes the ink glow and the rune fill with light; how close you stay is the grade. PC can also TYPE the
       rune: one direction key per straight stroke, Space between strokes, Enter to cast. Dual cast: two runes (both
       thumbs at once if you like; a school's Dual Casting perk mirrors the second for you). Rites: multi-stroke sigils.
       A school combo ready (spellsmod.js): a gold link appears; start your rune on it to chain the two (a bonus).
       Shouts: trace each Word of Power's claw marks.
     GUARD / SHIELD BASH
       The foe's blow shows its line (a blade's arc, an arrow's path, claws, a spell). Turn your shield to face it:
       phone drag around the circle and let go; PC move the mouse around and click, or Q / E to turn and Space. Clever
       foes feint (a dashed, hollow line): don't fall for it. Shield bash: the same, but you shove into the line.
     DODGE ROLL (combat mod)
       The blow's danger zone is shown hatched. Swipe (or press a direction key) toward safe ground, as far from the
       danger as you can. Perfect: +8% to roll clear; poor: -8%.
   Depth from perks (old ids, real effects, perkfx.js FX added below): "timing" perks (Duelist, Brute Force, Steady
   Hand, Disintegrate) widen every tolerance by 30%; Fighting Stance / Champion's Stance make weak spots bigger and
   show the open side; Eagle Eye halves bow sway; Quick Reflexes shows the blow's exact line and marks feints;
   <School> Dual Casting mirrors your second rune for you.
   Balance: grades and multipliers are minigame.js's (Good = today's normal hit). Each game's tolerances are set so the
   model average player (MGCORE.calibrate, skill 0.5) lands near the old spread (about 25% Perfect, 55% Good, 20% Miss):
   tests/test_mg_fight.js checks every game. Auto (Settings, or the Auto button in any game) = Good. */
const MGFIGHT = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, { fromError, blend, clamp, angDiff, angOf, dist, gauss } = C;
  const R1 = (v) => (+v).toFixed(1);
  const tr = C.tr, esc = C.esc;
  const has = (x) => typeof x !== "undefined";
  const pow = (g) => g.kind === "power" || !!g.hard;

  /* every game's tolerances in one table (×w: skill, perks, difficulty, Easy timing). Calibrated in test_mg_fight.js so
     the average player at a typical mid-game hero (w ≈ 1.15) gets the old spread: 25% Perfect, 55% Good, 20% Miss. */
  const TOL = {
    spot: 0.546,     // strike: distance from the weak spot's centre, in spot radii
    ang: 14.96,        // strike: degrees off the open side
    len: 0.3,       // strike: outside the weapon's length band, in band widths
    bow: 0.308,      // bow: miss distance in bullseye radii
    rune: 0.026,    // rune: shape error (unit box)
    seq: 0.088,       // typed rune: edit share
    parry: 4.576,      // guard: degrees off the blow's line
    dodge: 6.16,      // dodge: degrees off the safest way (past the free 8°)
  };
  const FREE = 0;          // dodge: degrees from straight away from the danger that count as straight (the pads sit on the 8 key directions)
  const ANG_GOOD = 5.5;   // guard and dodge: Good reaches 5.5 tolerances out (a near miss is still a guard)

  // ================================================================== reading the foe
  const foeOf = (f) => (f && f.e) || {};
  const tagsOf = (f) => { const e = foeOf(f), t = new Set(e.tags || []); if (f && f.tags && f.tags.forEach) f.tags.forEach((x) => t.add(x)); return t; };
  function plan(f) {
    const e = foeOf(f), n = String(e.name || ""), t = tagsOf(f);
    if (t.has("dragon") || /dragon|wyrm/i.test(n)) return "dragon";
    if (t.has("spirit") || /wisp|ghost|wraith|spirit|spectr|shade/i.test(n)) return "spirit";
    if (/troll|giant|mammoth|centurion|atronach|ogre|gargoyle|lurker|hulk|colossus/i.test(n)) return "big";
    if (t.has("beast") || t.has("animal") || /wolf|bear|cat|skeever|spider|chaurus|mudcrab|horker|sabre|hound|boar|elk|fox|dog|deer|slaughterfish|netch/i.test(n)) return "beast";
    return "humanoid";
  }
  const armoured = (f) => { const e = foeOf(f), n = String(e.name || ""), t = tagsOf(f); return t.has("armored") || t.has("armoured") || t.has("heavy") || /knight|guard|legion|thalmor|draugr|dwarven|dwemer|centurion|deathlord|warlord|chief|captain|templar|soldier|warden|sentinel|automaton|sphere/i.test(n); };
  const clever = (f) => { const e = foeOf(f), t = tagsOf(f); return !!(e.boss || f?.bf || t.has("elite") || t.has("boss") || /lord|master|chief|captain|champion|assassin|blade|duelist/i.test(String(e.name || ""))); };
  /* weak spots: [x, y, r, side, name] in a 100×100 picture. side: high / low / left / right / centre */
  const SPOTS = {
    humanoid: [[50, 16, 5.5, "high", "head"], [50, 27.5, 3.8, "high", "throat"], [33, 37, 5, "left", "sword arm"], [66, 44, 5.5, "right", "ribs"], [47, 40, 5, "centre", "heart"], [50, 55, 6.5, "centre", "gut"], [41, 80, 5, "low", "knee"], [59, 80, 5, "low", "knee"]],
    beast: [[80, 38, 6, "right", "head"], [70, 52, 4.5, "right", "throat"], [48, 34, 4.5, "high", "spine"], [50, 53, 8, "centre", "flank"], [25, 47, 6, "left", "haunch"], [63, 75, 4.5, "low", "foreleg"], [33, 75, 4.5, "low", "hind leg"]],
    big: [[50, 13, 5, "high", "head"], [50, 36, 8.5, "centre", "chest"], [50, 56, 7.5, "centre", "belly"], [21, 52, 5, "left", "hand"], [79, 52, 5, "right", "hand"], [40, 81, 6, "low", "knee"], [60, 81, 6, "low", "knee"]],
    dragon: [[80, 24, 5.5, "high", "head"], [67, 40, 5, "right", "neck"], [41, 27, 6, "high", "wing joint"], [50, 57, 8, "centre", "belly"], [17, 56, 5, "left", "tail"], [59, 79, 5, "low", "leg"]],
    spirit: [[50, 28, 4.5, "high", "eyes"], [50, 48, 7, "centre", "core"], [30, 58, 4.2, "left", "wisp"], [70, 58, 4.2, "right", "wisp"], [50, 78, 5, "low", "tail"]],
  };
  const SIDES = ["high", "low", "left", "right"];
  const OPP = { high: "low", low: "high", left: "right", right: "left" };
  const SIDE_ANG = { right: 0, low: 90, left: 180, high: 270 };   // screen angles: swipe AWAY from the guard = toward the open side
  /* hand-drawn silhouettes (ink outline over dark wash; placeholder art, ARTTODO "mg-foe-silhouettes") */
  const SIL = {
    humanoid: "M50 7c5 0 8.5 4 8.5 9s-3.5 9-8.5 9-8.5-4-8.5-9 3.5-9 8.5-9zM43 26c-6 1-11 3-13 7l-5 17c-1 4 1 6 4 5l4-14 1 18-3 26c0 3 2 5 5 5l5-1 3-24h4l3 24 5 1c3 0 5-2 5-5l-3-26 1-18 4 14c3 1 5-1 4-5l-5-17c-2-4-7-6-13-7z",
    beast: "M95 36c-1-3-5-5-9-6l-2-8-4 7c-6 0-10 2-13 5-11 2-24 2-35 0-7-1-13 1-17 6-4-2-8-6-10-10 0 6 3 11 7 14-1 5 0 10 2 14l-2 24h5l3-19c3 2 6 3 10 3l1 16h5l1-16c7 1 15 1 22 0l2 16h5l1-17c4-1 7-4 9-8l2 25h5l1-28c3-4 6-8 7-12 4 0 8-1 10-3z",
    big: "M50 3c6 0 10 4 10 10s-4 9-10 9-10-3-10-9 4-10 10-10zM35 23c-8 2-13 6-15 12l-6 20c-1 4 2 7 6 5l6-16-1 22-4 26c0 3 3 5 6 5h7l4-26h4l4 26h7c3 0 6-2 6-5l-4-26-1-22 6 16c4 2 7-1 6-5l-6-20c-2-6-7-10-15-12z",
    dragon: "M84 16c4 2 6 6 4 10l-8 4-8 10c-3 6-5 11-6 18l3 14 6 9h-5l-7-9-12 3-2 9h-5l-1-12c-8-2-14-6-18-12l-14 4c-4 1-7-1-6-4l18-6c2-6 5-10 9-13l-10-14 14 7 6-10 4 12c6 0 10-2 14-6l6-10c3-4 8-5 11-4z",
    spirit: "M50 18c10 0 17 8 17 19 0 9-3 15-6 21 3 7 2 14-3 20-2 3-5 6-8 8-3-2-6-5-8-8-5-6-6-13-3-20-3-6-6-12-6-21 0-11 7-19 17-19z",
  };
  if ((typeof ARTTODO !== "undefined") && ARTTODO.add) try {
    ARTTODO.add("mg-foe-silhouettes", { size: "512×512 each, transparent", file: "mg-sil-humanoid.webp, mg-sil-beast.webp, mg-sil-big.webp, mg-sil-dragon.webp, mg-sil-spirit.webp", what: "Hand-drawn ink silhouettes of a foe in a guard stance (front for people and giants, side for beasts and dragons), dark wash with gold-ink rim, matching the weak-spot layout in mg_fight.js SPOTS", where: "Fight strike mini-game (mg_fight.js)" });
    ARTTODO.add("mg-keycaps", { size: "64×64 each (keys) · 64×80 (mouse)", file: "mg-key-<name>.webp", what: "Painted key caps for the PC mini-game prompts (W A S D Q E Z C, arrows, Space, Shift, Enter) and a mouse", where: "Every PC mini-game prompt (mgcore.js cap)" });
  } catch (e) { /* art list unavailable */ }
  function foePic(f) {
    try { if (!(typeof ASSETS !== "undefined") || !ASSETS.foeKey) return ""; const e = foeOf(f); const k = ASSETS.foeKey(e.name, e.kind || (e.tags || [])[0], e.arch); const u = k && ASSETS.url ? ASSETS.url(k) : ""; return typeof u === "string" ? u : ""; } catch (e) { return ""; }
  }
  const perk = (s, id) => { try { return !!(s && s.perks && s.perks[id]); } catch (e) { return false; } };
  const pfx = (s, key) => { try { return (typeof PFX !== "undefined") && s ? PFX.num(s, key) || 0 : 0; } catch (e) { return 0; } };

  // ================================================================== shared drawing bits (hand-drawn ink)
  const DEFS_SVG = `<defs>
    <pattern id="mgHatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V3" stroke="rgba(241,230,200,.28)" stroke-width="1"/></pattern>
    <pattern id="mgDanger" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 0V4" stroke="rgba(213,94,0,.75)" stroke-width="1.6"/></pattern>
    <radialGradient id="mgVig" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#2b2418" stop-opacity=".55"/><stop offset="1" stop-color="#0b0a08" stop-opacity="0"/></radialGradient>
    <filter id="mgInk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale=".9"/></filter>
  </defs>`;
  const arrowHead = (x, y, ang, s = 4, cls = "") => { const a = (ang * Math.PI) / 180, l = [x - Math.cos(a - 0.5) * s, y - Math.sin(a - 0.5) * s], r = [x - Math.cos(a + 0.5) * s, y - Math.sin(a + 0.5) * s]; return `<path class="${cls}" d="M${R1(l[0])} ${R1(l[1])}L${R1(x)} ${R1(y)}L${R1(r[0])} ${R1(r[1])}"/>`; };
  const polar = (cx, cy, r, ang) => [cx + Math.cos((ang * Math.PI) / 180) * r, cy + Math.sin((ang * Math.PI) / 180) * r];
  const arcD = (cx, cy, r, a0, a1) => { const p0 = polar(cx, cy, r, a0), p1 = polar(cx, cy, r, a1), big = ((a1 - a0 + 360) % 360) > 180 ? 1 : 0; return `M${R1(p0[0])} ${R1(p0[1])}A${r} ${r} 0 ${big} 1 ${R1(p1[0])} ${R1(p1[1])}`; };
  const SCHOOL_COL = { Destruction: [255, 138, 61], Restoration: [255, 229, 138], Alteration: [138, 209, 255], Illusion: [201, 155, 255], Conjuration: [157, 255, 181], Mysticism: [127, 224, 214] };
  const ELEM_COL = { fire: [255, 138, 61], frost: [156, 216, 255], shock: [185, 168, 255] };

  // ================================================================== STRIKE
  const CLASS = { dagger: "thrust", spear: "thrust", fist: "thrust", sword: "slash", greatsword: "slash", axe: "slash", battleaxe: "slash", claw: "slash", dual: "slash", mace: "smash", warhammer: "smash", staff: "smash", sneak: "quiet" };
  const BAND = { thrust: [6, 24], slash: [22, 52], smash: [36, 78], quiet: [4, 20] };
  const FORM_WORD = { thrust: "a short jab", slash: "a cut", smash: "a long heavy swing", quiet: "a short, quiet stroke" };
  const strike = C.define({
    id: "strike",
    tip: "Start your swipe ON a glowing weak spot and swipe away from the guard",
    tipPC: "Click a glowing weak spot, then the direction key away from the guard",
    setup(ctx) {
      const { g, w, rnd } = ctx, f = g.f || null, id = g.id || "sword";
      const pl = plan(f), sneak = id === "sneak", arm = !sneak && armoured(f);
      const cls = sneak ? "quiet" : CLASS[id] || (g.wt && CLASS[g.wt]) || "slash";
      const guard = sneak ? null : SIDES[Math.floor(rnd() * 4)];
      const grow = (1 + (g.read ? 0.25 : 0)) * (sneak ? 1.2 : 1);
      const flip = (pl === "beast" || pl === "dragon") && rnd() < 0.5;   // beasts face either way
      const SW = { left: "right", right: "left" };
      const spots = SPOTS[pl].map(([x, y, r, side, name]) => { if (flip) { x = 100 - x; side = SW[side] || side; } return { x, y, r: r * grow, side, name, open: sneak || (side !== guard && !(arm && side === "centre")) }; });
      const n = ctx.quick ? 1 : id === "dual" ? 2 : id === "fist" ? (pow(g) ? 3 : 2) : 1;   // quick (real-time): one blow, no follow-through
      const follow = pow(g) && n === 1 && !sneak && !ctx.quick;
      const want = guard ? SIDE_ANG[OPP[guard]] : null;
      const followAng = follow ? (cls === "slash" ? (want + 180) % 360 : want) : null;
      const b = BAND[cls], ext = (w - 1) * 6;
      return { pl, arm, cls, guard, spots, n, follow, want, followAng, band: [Math.max(2, b[0] - ext), b[1] + ext], w, sneak, flip, pc: ctx.pc, read: !!g.read, foe: g.foeName || "", pic: g.pic || "" };
    },
    score(pz, ans) {
      const w = pz.w, used = new Set(), parts = { spot: 0, side: 0, form: 0, follow: null, armour: 0 };
      const blows = (ans && ans.blows) || [];
      if (!blows.length) return { score: 0, parts };
      let tot = 0;
      for (const b of blows.slice(0, pz.n)) {
        const p = b.p || [50, 50];
        let best = null, bd = Infinity, any = null, ad = Infinity;
        pz.spots.forEach((s, i) => { const d = Math.hypot(p[0] - s.x, p[1] - s.y) / s.r; if (d < ad) { ad = d; any = s; } if (s.open && !used.has(i) && d < bd) { bd = d; best = i; } });
        if (best != null) used.add(best);
        let sp = fromError(bd, TOL.spot * w * (pz.n > 1 ? 1.3 : 1));   // two blades / fists: each blow a little looser
        if (any && !any.open && ad < 1 && ad < bd) { sp = Math.min(sp, 0.2); parts.armour++; }   // struck the guard / armour
        const sa = pz.want == null ? 1 : b.ang == null ? 0.2 : fromError(angDiff(b.ang, pz.want), TOL.ang * w);
        let sf;
        if (b.pc) sf = b.fin === false ? 0.3 : 1;
        else { const [lo, hi] = pz.band, L = +b.len || 0, e = Math.max(0, lo - L, L - hi) / Math.max(1, hi - lo); sf = fromError(e, TOL.len * w); }
        parts.spot += sp / pz.n; parts.side += sa / pz.n; parts.form += sf / pz.n;
        tot += sp * (0.55 + 0.45 * sa) * (0.85 + 0.15 * sf);   // precision first; the wrong side or form takes a share of it
      }
      let score = tot / pz.n * Math.min(1, blows.length / pz.n);
      if (pz.follow) {
        const fo = ans.follow;
        let fs = 0;
        if (fo) { const fa = fo.ang == null ? 0.2 : fromError(angDiff(fo.ang, pz.followAng), TOL.ang * 1.3 * w); const ff = fo.pc ? (fo.fin === false ? 0.3 : 1) : fromError(Math.max(0, pz.band[0] * 0.7 - (+fo.len || 0)) / Math.max(1, pz.band[1] - pz.band[0]), TOL.len * w); fs = fa * (0.8 + 0.2 * ff); }
        parts.follow = fs; score = 0.75 * score + 0.25 * fs;
      }
      return { score, parts };
    },
    sim(pz, skill, rnd) {
      const blows = [], open = pz.spots.filter((s) => s.open), shut = pz.spots.filter((s) => !s.open);
      const readOk = () => rnd() < 0.6 + 0.4 * skill;
      const angFor = (want) => (readOk() ? want : (want + 90 * (1 + Math.floor(rnd() * 3))) % 360) + gauss(rnd) * (26 - 18 * skill);
      const lenFor = () => { const [lo, hi] = pz.band; return (lo + hi) / 2 + gauss(rnd) * (hi - lo) * (0.62 - 0.4 * skill); };
      for (let i = 0; i < pz.n; i++) {
        const s = rnd() < 0.7 + 0.3 * skill || !shut.length ? open[Math.floor(rnd() * open.length)] : shut[Math.floor(rnd() * shut.length)];
        const sg = s.r * (0.78 - 0.5 * skill);
        blows.push({ p: [s.x + gauss(rnd) * sg, s.y + gauss(rnd) * sg], ang: pz.want == null ? 0 : angFor(pz.want), len: lenFor() });
      }
      return { blows, follow: pz.follow ? { ang: angFor(pz.followAng), len: lenFor() } : null };
    },
    demo(pz, pc) {
      const s = pz.spots.find((x) => x.open) || pz.spots[0], a = pz.want == null ? 0 : pz.want, L = (pz.band[0] + pz.band[1]) / 2;
      const e = polar(s.x, s.y, L, a);
      if (pc) return { taps: [[s.x, s.y]], keys: [pz.want == null ? "D" : C.KEY_OF_DIR[C.dir8(a)]].concat(pz.cls === "thrust" ? ["Space"] : pz.cls === "smash" ? ["Shift"] : []), line: pz.sneak ? "Click a weak spot, then any direction key" : "Click a gap, then the key away from the guard" };
      return { strokes: [[[s.x, s.y], e]], line: pz.sneak ? "Short and quiet, right on a weak spot" : "On a weak spot, away from the guard" };
    },
    view: (api, pz) => strikeView(api, pz, false),
    viewPC: (api, pz) => strikeView(api, pz, true),
  });
  function strikeSvg(pz) {
    const tx = pz.flip ? "translate(100 0) scale(-1 1)" : "";
    const spot = (s, i) => {
      const x = s.x;
      return s.open
        ? `<g class="mgf-spot open" data-i="${i}"><circle class="mgf-halo" cx="${R1(x)}" cy="${s.y}" r="${R1(s.r * 1.55)}"/><circle class="mgf-ring" cx="${R1(x)}" cy="${s.y}" r="${R1(s.r)}"/><path class="mgf-cross" d="M${R1(x - s.r * 0.45)} ${s.y}h${R1(s.r * 0.9)}M${R1(x)} ${R1(s.y - s.r * 0.45)}v${R1(s.r * 0.9)}"/></g>`
        : `<g class="mgf-spot shut" data-i="${i}"><circle class="mgf-plate" cx="${R1(x)}" cy="${s.y}" r="${R1(s.r * 0.95)}"/><circle class="mgf-rivet" cx="${R1(x)}" cy="${s.y}" r=".9"/></g>`;
    };
    let guard = "";
    if (pz.guard) {
      const gx = { left: 15, right: 85, high: 50, low: 50 }[pz.guard], gy = { left: 30, right: 30, high: 6.5, low: 97 }[pz.guard];
      const a0 = { left: 120, right: -60, high: 210, low: 30 }[pz.guard];
      guard = `<g class="mgf-guard"><path class="mgf-guard-arc" d="${arcD(50, 49, 43, a0, a0 + 120)}"/><path class="mgf-guard-hatch" d="${arcD(50, 49, 39, a0 + 8, a0 + 112)}"/><text class="mgf-guard-t" x="${gx}" y="${gy}">${esc(tr("Guard"))}</text></g>`;
      const oa = SIDE_ANG[OPP[pz.guard]];
      if (pz.read) { const [ax, ay] = polar(50, 49, 44, oa); guard += `<g class="mgf-open">${arrowHead(ax, ay, oa, 5, "mgf-open-a")}</g>`; }   // Fighting Stance: the open side is marked
    }
    return `${DEFS_SVG}<rect x="-20" y="-20" width="140" height="140" fill="url(#mgVig)"/>`
      + `<ellipse class="mgf-shadow" cx="50" cy="94" rx="26" ry="3.5"/>`
      + `<g class="mgf-foe${pz.sneak ? " unaware" : ""}" filter="url(#mgInk)"><path class="mgf-sil" d="${SIL[pz.pl]}" transform="${tx}"/><path class="mgf-sil-hatch" d="${SIL[pz.pl]}" transform="${tx}"/></g>`
      + guard + `<g class="mgf-spots">${pz.spots.map(spot).join("")}</g>`
      + `<g class="mgf-live"><circle class="mgf-band lo" r="0"/><circle class="mgf-band hi" r="0"/><path class="mgf-dir" d=""/><circle class="mgf-ret" r="0"/></g>`;
  }
  function strikeView(api, pz, pc) {
    api.draw(strikeSvg(pz));
    const q = (s) => api.svg.querySelector(s);
    const ret = q(".mgf-ret"), dirP = q(".mgf-dir"), lo = q(".mgf-band.lo"), hi = q(".mgf-band.hi");
    const blows = [];
    let follow = null, phase = "blow", pick = null, trail = null, shiftDown = false, pendingThrust = null;
    const formKey = pz.cls === "thrust" ? "Space" : pz.cls === "smash" ? "Shift" : null;
    const hintPhone = () => (phase === "follow" ? tr("Follow through: ") + (pz.cls === "slash" ? tr("swipe back the other way") : tr("swipe the same way again")) : (pz.sneak ? tr("Short, quiet stroke on a weak spot") : tr("On a weak spot, swipe away from the guard")) + (pz.n > 1 ? ` (${blows.length + 1}/${pz.n})` : "") + ` · ${tr(FORM_WORD[pz.cls])}`);
    const hintPC = () => {
      const dirs = ["W", "A", "S", "D"].map((k) => api.cap(k)).join("");
      if (phase === "follow") return `${tr("Follow through")}: ${dirs}`;
      if (!pick) return `${api.cap("LMB")} ${tr("a weak spot")}${pz.n > 1 ? ` (${blows.length + 1}/${pz.n})` : ""}`;
      return `${dirs}${formKey ? " + " + api.cap(formKey) : ""} ${pz.sneak ? tr("any way, no Shift") : tr("away from the guard")}`;
    };
    const setHint = () => api.setHint(pc ? hintPC() : esc(hintPhone()));
    setHint();
    const showBand = (p, on) => { for (const [c, r] of [[lo, pz.band[0]], [hi, pz.band[1]]]) { c.setAttribute("cx", R1(p[0])); c.setAttribute("cy", R1(p[1])); c.setAttribute("r", on ? R1(r) : "0"); } };
    const showDir = (a, b) => { if (!a) { dirP.setAttribute("d", ""); return; } const ang = angOf(b[0] - a[0], b[1] - a[1]); dirP.setAttribute("d", `M${R1(a[0])} ${R1(a[1])}L${R1(b[0])} ${R1(b[1])}`); dirP.setAttribute("data-a", Math.round(ang)); };
    const spotAt = (p) => { let best = null, bd = Infinity; pz.spots.forEach((s) => { const d = Math.hypot(p[0] - s.x, p[1] - s.y) / s.r; if (d < bd) { bd = d; best = s; } }); return bd < 1.6 ? best : null; };
    const land = (b) => {
      const s = spotAt(b.p), open = s && s.open;
      const col = open ? C.INK.gold : [200, 205, 215];
      api.impact(b.p[0], b.p[1], { power: pz.cls === "smash" ? 1.4 : pz.cls === "thrust" ? 0.8 : 1, kind: open ? "fleck" : "spark", col, ang: b.ang, spread: 120, sound: open ? (pz.cls === "smash" ? "hit-mace" : "mg-slash") : "mg-spark", haptic: open ? "impact" : "clang" });
      const el = s && api.svg.querySelector(`.mgf-spot[data-i="${pz.spots.indexOf(s)}"]`); if (el) { el.classList.remove("struck"); void el.getBBox(); el.classList.add("struck"); }
      api.progress((blows.length + (follow ? 1 : 0)) / (pz.n + (pz.follow ? 1 : 0)));
    };
    const next = () => {
      if (blows.length < pz.n) { phase = "blow"; pick = null; setHint(); return; }
      if (pz.follow && !follow) { phase = "follow"; setHint(); return; }
      api.done({ blows, follow });
    };
    // ---- touch (and mouse drags on PC): one gesture per blow
    api.pointer({
      down(p) {
        trail = api.fx.trail(); trail.add(p); trail.q = 0.6;
        if (phase === "blow" && !pc) { showBand(p, true); ret.setAttribute("cx", R1(p[0])); ret.setAttribute("cy", R1(p[1])); ret.setAttribute("r", "3"); const s = spotAt(p); ret.setAttribute("class", "mgf-ret" + (s ? (s.open ? " on" : " shut") : "")); if (s) api.haptic("tick"); }
      },
      move(p, id, st) { if (trail) trail.add(p); showDir(st[0], p); const L = Math.hypot(p[0] - st[0][0], p[1] - st[0][1]); if (trail) trail.q = L >= pz.band[0] && L <= pz.band[1] ? 1 : 0.35; },
      up(st) {
        if (trail) { trail.end(); trail = null; }
        showBand([0, 0], false); showDir(null); ret.setAttribute("r", "0");
        const sw = C.swipe(st);
        if (pc && sw.len < 5) {   // a click: pick the weak spot (keys finish the blow)
          if (phase === "blow") { pick = st[0]; ret.setAttribute("cx", R1(pick[0])); ret.setAttribute("cy", R1(pick[1])); ret.setAttribute("r", "3.4"); const s = spotAt(pick); ret.setAttribute("class", "mgf-ret locked" + (s ? (s.open ? " on" : " shut") : "")); api.sfx("mg-tick"); api.haptic("tick"); setHint(); }
          return;
        }
        if (sw.len < 3) { api.html(".mcg-hint").classList.remove("nudge"); void api.html(".mcg-hint").offsetWidth; api.html(".mcg-hint").classList.add("nudge"); return; }   // a tap on a phone: show the rule again
        if (phase === "follow") { follow = { ang: sw.ang, len: sw.len }; api.impact(sw.to[0], sw.to[1], { power: 1.2, ang: sw.ang, spread: 90, sound: "mg-slash" }); return next(); }
        const b = { p: st[0], ang: sw.ang, len: sw.len }; blows.push(b); land(b); next();
      },
      hover(p) { if (pc && phase === "blow" && !pick) { ret.setAttribute("cx", R1(p[0])); ret.setAttribute("cy", R1(p[1])); ret.setAttribute("r", "2.6"); const s = spotAt(p); ret.setAttribute("class", "mgf-ret aim" + (s ? (s.open ? " on" : " shut") : "")); } },
    });
    if (!pc) return;
    // ---- PC keys: a direction (+ Space lunge / Shift heavy)
    const dirKey = (k) => C.DIR_KEYS[k];
    api.keys((k, ev, down) => {
      if (k === "Shift") { shiftDown = down; api.press("Shift", down); return; }
      if (!down) { api.press(k, false); return; }
      api.press(k, true);
      const d = dirKey(k);
      if (k === "Space" && pendingThrust) { const b = pendingThrust; pendingThrust = null; b.fin = true; blows.push(b); land(b); return next(); }
      if (!d) return;
      const ang = C.DIR_ANG[d];
      if (phase === "follow") { follow = { ang, pc: true, fin: true }; api.impact(50, 50, { power: 1.2, ang, spread: 90, sound: "mg-slash" }); return next(); }
      if (!pick) { const h = api.html(".mcg-hint"); h.classList.remove("nudge"); void h.offsetWidth; h.classList.add("nudge"); return; }
      const b = { p: pick, ang, pc: true };
      if (pz.cls === "thrust") { b.fin = false; pendingThrust = b; api.setHint(`${api.cap("Space")} ${tr("to lunge")}`); return; }
      b.fin = pz.cls === "smash" ? shiftDown : pz.cls === "quiet" ? !shiftDown : true;
      blows.push(b); land(b); next();
    }, (k) => !!C.DIR_KEYS[k] || k === "Space" || k === "Shift" || k === "Enter");
  }

  // ================================================================== BOW (and crossbow, oil flask)
  const BULL = 4.2;
  const bow = C.define({
    id: "bow",
    tip: "Hold to draw, drag the sight, let go to loose. Mind the drop and the wind",
    tipPC: "Aim with the mouse, hold to draw, let go to loose. Shift holds your breath",
    setup(ctx) {
      const { g, w, rnd } = ctx, kind = g.toss ? "toss" : g.id === "crossbow" ? "crossbow" : "bow", hard = pow(g);
      // [mgacts] a caller may set the range (g.d 0.2..1) and the wind (g.wind ticks), e.g. the hunt after a stalk; the rolls still happen
      const d0 = 0.35 + rnd() * 0.55 + (hard ? 0.1 : 0), d = g.d != null ? clamp(+g.d, 0.2, 1.05) : d0;
      const w0 = kind === "toss" ? 0 : Math.round((rnd() * 2 - 1) * (ctx.quick ? 1 : hard ? 3 : 2));   // ticks: -3..3 (quick: -1..1)
      const wind = g.wind != null && kind !== "toss" ? Math.max(-3, Math.min(3, Math.round(g.wind))) : w0;
      const dropK = kind === "toss" ? 30 : kind === "crossbow" ? 24 : 18;
      const tgt = [50 + (rnd() - 0.5) * 24, 44 + (rnd() - 0.5) * 10];
      const sp = clamp(g.spFrac ?? 1);
      const floor = (kind === "toss" ? 0 : kind === "crossbow" ? 0.06 : (0.14 + 0.42 * (1 - sp)) * (g.steady ? 0.5 : 1)) * (ctx.quick ? 0.5 : 1);
      return { kind, d, wind, dropK, windK: kind === "crossbow" ? 2.6 : 4, tgt, floor, w, hard, sway: kind === "toss" ? 0 : 6.5, sil: g.sil || null };   // sil: [mgacts] another target: { d, tf, cls } an ink path, or { img, x, y, w, h, flip, filter } a painting (+ bg: a backdrop painting)
    },
    drop: (pz) => pz.dropK * pz.d * pz.d,
    drift: (pz) => pz.wind * pz.windK * pz.d,
    score(pz, ans) {
      if (!ans || !ans.aim) return { score: 0, parts: {} };
      const imp = [ans.aim[0] + (ans.sway ? ans.sway[0] : 0) + bow.drift(pz), ans.aim[1] + (ans.sway ? ans.sway[1] : 0) + bow.drop(pz)];
      const e = Math.hypot(imp[0] - pz.tgt[0], imp[1] - pz.tgt[1]) / BULL;
      return { score: fromError(e, TOL.bow * pz.w), parts: { miss: e, impact: imp } };
    },
    sim(pz, skill, rnd) {
      const k = 1.1 - skill;
      const ex = Math.abs(bow.drift(pz)) * 0.4 * k + 0.95 * k, ey = bow.drop(pz) * 0.3 * k + 0.95 * k;
      const wrongWind = rnd() < 0.2 - 0.18 * skill, wrongRange = rnd() < 0.14 - 0.12 * skill;   // a misread pennant or range dot
      const aim = [pz.tgt[0] - bow.drift(pz) * (wrongWind ? -1 : 1) + gauss(rnd) * ex, pz.tgt[1] - bow.drop(pz) * (wrongRange ? 0.35 : 1) + gauss(rnd) * ey];
      const amp = pz.sway * (pz.floor + (1 - skill) * 0.25), a = rnd() * 6.28;
      return { aim, sway: [Math.cos(a) * amp * rnd(), Math.sin(a) * amp * 0.55 * rnd()] };
    },
    demo(pz, pc) {
      const a = [pz.tgt[0] - bow.drift(pz), pz.tgt[1] - bow.drop(pz)];
      if (pc) return { taps: [a], keys: ["LMB", "Shift"], line: "Put the right range dot on the target, lean into the wind" };
      return { strokes: [[[50, 80], [50 + (a[0] - 50) * 0.7, 80 + (a[1] - 50) * 0.7]]], line: "Hold, drag the sight, let go" };
    },
    view: (api, pz) => bowView(api, pz, false),
    viewPC: (api, pz) => bowView(api, pz, true),
  });
  function bowView(api, pz, pc) {
    const toss = pz.kind === "toss", sc = 1.25 - pz.d * 0.55;
    const flag = pz.wind ? `<g class="mgb-wind" transform="translate(12 12)"><path class="mgb-pole" d="M0 0V16"/><path class="mgb-flag" d="M0 1 ${pz.wind > 0 ? "L" + 4 * Math.abs(pz.wind) + 4 : "L" + (-4 * Math.abs(pz.wind) - 4)} 4L0 7Z"/><text class="mgb-wt" x="0" y="22">${"›".repeat(Math.abs(pz.wind))}</text></g>` : `<g class="mgb-wind calm" transform="translate(12 12)"><path class="mgb-pole" d="M0 0V16"/><text class="mgb-wt" x="0" y="22">${esc(tr("calm"))}</text></g>`;
    const paces = Math.round(10 + pz.d * 40);
    const dots = [0.4, 0.6, 0.8, 1.0].map((d, i) => `<circle class="mgb-hold${Math.abs(d - pz.d) < 0.1 ? " near" : ""}" cx="0" cy="${R1(pz.dropK * d * d)}" r="${i === 3 ? 0.9 : 0.75}"/>`).join("");
    const ticks = [-3, -2, -1, 1, 2, 3].map((t) => `<path class="mgb-wtick" d="M${R1(t * pz.windK * pz.d)} -1.2v2.4"/>`).join("");
    api.draw(`${DEFS_SVG}<rect x="0" y="0" width="100" height="100" class="mgb-sky"/>${pz.sil && pz.sil.bg ? `<image class="mgb-bgpic" href="${pz.sil.bg}" x="-40" y="0" width="180" height="101" preserveAspectRatio="xMidYMid slice"/>` : `<path class="mgb-hill" d="M0 58C20 52 40 56 60 53S90 55 100 52V100H0Z"/><path class="mgb-field" d="M0 66C30 62 70 64 100 61V100H0Z"/>`}`
      + `<g class="mgb-tgt" transform="translate(${R1(pz.tgt[0])} ${R1(pz.tgt[1])}) scale(${R1(sc)})"><ellipse class="mgf-shadow" cx="0" cy="13" rx="8" ry="1.4"/>${pz.sil && pz.sil.img ? `<image class="mgb-pic" href="${pz.sil.img}" x="${pz.sil.x}" y="${pz.sil.y}" width="${pz.sil.w}" height="${pz.sil.h}"${pz.sil.flip ? ' transform="scale(-1 1)"' : ""}${pz.sil.filter ? ` style="filter:${pz.sil.filter}"` : ""}/>` : pz.sil ? `<path class="mgf-sil ${pz.sil.cls || ""}" d="${pz.sil.d}" transform="${pz.sil.tf}"/>` : `<path class="mgf-sil" d="${SIL.humanoid}" transform="translate(-13 -11) scale(.26)"/>`}<circle class="mgb-bull o" r="${R1(BULL * 2.2 / sc)}"/><circle class="mgb-bull" r="${R1(BULL / sc)}"/><circle class="mgb-bull c" r=".7"/></g>`
      + `<text class="mgb-range" x="${R1(pz.tgt[0])}" y="${R1(pz.tgt[1] - 16 * sc)}">${paces} ${esc(tr("paces"))}</text>` + flag
      + `<g class="mgb-arc"><path class="mgb-arcp" d=""/></g>`
      + `<g class="mgb-sight" transform="translate(50 50)"><circle class="mgb-ring" r="7"/><path class="mgb-x" d="M-10 0h7M3 0h7M0 -10v7"/>${ticks}${dots}</g>`
      + `<g class="mgb-bowart" transform="translate(50 100)"><path class="mgb-limb" d="M-26 -2Q0 -16 26 -2"/><path class="mgb-string" d="M-26 -2L0 -2L26 -2"/></g>`
      + `<g class="mgb-arrow" style="display:none"><path d="M-3 0H3"/></g>`);
    const sight = api.svg.querySelector(".mgb-sight"), str = api.svg.querySelector(".mgb-string"), arcP = api.svg.querySelector(".mgb-arcp"), bowArt = api.svg.querySelector(".mgb-bowart"), arrow = api.svg.querySelector(".mgb-arrow");
    if (toss) bowArt.style.display = "none";
    let aim = [50, 50], drawn = false, drawT = 0, drawAt = 0, breath = false, moved = 0, startP = null, startAim = null, fired = false, creaked = false;
    const st = C.steady({ start: pz.floor + 0.6, floor: pz.floor, settle: 700 });
    let sway = [0, 0];
    api.setHint(pc ? `${api.cap("LMB")} ${tr("hold to draw, let go to loose")} · ${api.cap("Shift")} ${tr("hold your breath")}` : esc(tr(toss ? "Hold, drag to aim, let go to throw" : "Hold to draw, drag the sight, let go to loose")));
    const place = () => {
      sight.setAttribute("transform", `translate(${R1(aim[0] + sway[0])} ${R1(aim[1] + sway[1])})`);
      const pull = drawn ? Math.min(1, drawT / 260) : 0;
      str.setAttribute("d", `M-26 -2L0 ${R1(-2 + pull * 12)}L26 -2`);
      bowArt.setAttribute("transform", `translate(${R1(50 + (aim[0] - 50) * 0.25)} 100) rotate(${R1((aim[0] - 50) * 0.15)})`);
      if (toss && drawn) { const p0 = [50, 96], p1 = [aim[0], aim[1]]; const mid = [(p0[0] + p1[0]) / 2, Math.min(p0[1], p1[1]) - 18]; arcP.setAttribute("d", `M${R1(p0[0])} ${R1(p0[1])}Q${R1(mid[0])} ${R1(mid[1])} ${R1(p1[0])} ${R1(p1[1])}`); }   // the throw's arc (start only: the drop is yours to read)
      else arcP.setAttribute("d", "");
    };
    place();
    api.frame((t, dt) => {
      if (fired) return;
      if (drawn) drawT = performance.now() - drawAt;   // wall time (a slow phone's frames don't stretch it)
      const hold = breath ? 0.4 : 1;
      st.floor = pz.floor * hold; st.settle = breath ? 380 : 700;
      const a = C.steadyStep(st, moved, dt); moved = 0;
      if (api.reduced) sway = [pz.sway * pz.floor * 0.7, 0];   // reduce motion: a still offset (read it like the wind)
      else { const s = C.swayAt(t, drawn ? a : a * 0.5, pz.sway); sway = s; }
      if (drawn && !creaked && drawT > 120 && !toss) { creaked = true; api.sfx("mg-creak"); api.haptic("draw"); }
      place();
    });
    const loose = () => {
      if (!drawn || fired) return;
      if (performance.now() - drawAt < 160) { drawn = false; drawT = 0; creaked = false; place(); return; }   // not drawn yet: the string just relaxes
      fired = true;
      const ans = { aim: aim.slice(), sway: sway.slice() };
      const imp = [ans.aim[0] + ans.sway[0] + bow.drift(pz), ans.aim[1] + ans.sway[1] + bow.drop(pz)];
      api.sfx(toss ? "mg-slash" : "mg-loose"); api.haptic("tap");
      // the flight: a quick eased arc from the bow to where it lands, then the hit
      arrow.style.display = ""; const p0 = [50, 96], apex = [(p0[0] + imp[0]) / 2, Math.min(p0[1], imp[1]) - 14 - pz.d * 10];
      const T = api.reduced ? 1 : 260; let t0 = null;
      api.frame((t) => {
        if (t0 == null) t0 = t; const u = Math.min(1, (t - t0) / T), e = C.EASE.out(u);
        const x = (1 - e) * (1 - e) * p0[0] + 2 * (1 - e) * e * apex[0] + e * e * imp[0], y = (1 - e) * (1 - e) * p0[1] + 2 * (1 - e) * e * apex[1] + e * e * imp[1];
        const dx = 2 * (1 - e) * (apex[0] - p0[0]) + 2 * e * (imp[0] - apex[0]), dy = 2 * (1 - e) * (apex[1] - p0[1]) + 2 * e * (imp[1] - apex[1]);
        arrow.setAttribute("transform", `translate(${R1(x)} ${R1(y)}) rotate(${R1(angOf(dx, dy))}) scale(${R1(1.6 - 0.9 * e)})`);
        if (u >= 1 && !arrow._hit) {
          arrow._hit = true;
          const e2 = Math.hypot(imp[0] - pz.tgt[0], imp[1] - pz.tgt[1]) / BULL;
          api.impact(imp[0], imp[1], { power: e2 < 1 ? 1.3 : 0.7, kind: toss ? "mote" : "fleck", col: toss ? [232, 194, 122] : e2 < 1 ? C.INK.gold : [170, 160, 140], sound: e2 < 3 ? "hit-bow" : "miss", n: e2 < 1 ? 20 : 8 });
          setTimeout(() => api.done(ans), api.reduced ? 60 : 140);
        }
      });
    };
    api.pointer({
      right: true,
      down(p, id, ev) {
        if (fired) return;
        if (pc && ev && ev.button === 2) { breath = true; api.press("Shift", true); return; }
        drawn = true; drawT = 0; drawAt = performance.now(); creaked = false; startP = p; startAim = aim.slice();
        if (pc) aim = [clamp(p[0], 2, 98), clamp(p[1], 2, 98)];
        place();
      },
      move(p, id, s, ev) {
        if (fired) return;
        if (pc) { const n = [clamp(p[0], 2, 98), clamp(p[1], 2, 98)]; moved += Math.hypot(n[0] - aim[0], n[1] - aim[1]); aim = n; return; }
        const n = [clamp(startAim[0] + (p[0] - startP[0]) * 0.75, 2, 98), clamp(startAim[1] + (p[1] - startP[1]) * 0.75, 2, 98)];
        moved += Math.hypot(n[0] - aim[0], n[1] - aim[1]); aim = n;
      },
      hover(p) { if (pc && !fired) { const n = [clamp(p[0], 2, 98), clamp(p[1], 2, 98)]; moved += Math.hypot(n[0] - aim[0], n[1] - aim[1]); aim = n; } },
      up(s, id, ev) { if (pc && ev && ev.button === 2) { breath = false; api.press("Shift", false); return; } loose(); },
    });
    if (pc) api.keys((k, ev, down) => { if (k === "Shift") { breath = down; api.press("Shift", down); } }, (k) => k === "Shift");
  }

  // ================================================================== RUNES (spells, staffs, scrolls, rites, shouts)
  const circ = (cx, cy, r, a0 = -90, turns = 1, n = 24, dir = 1) => Array.from({ length: n + 1 }, (_, i) => polar(cx, cy, r, a0 + dir * (360 * turns * i) / n));
  const smooth = (pts, n = 6) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } out.push(pts[pts.length - 1]); return out; };
  const star = (k, step, r = 36, cx = 50, cy = 52) => { const pts = []; for (let i = 0; i <= k; i++) pts.push(polar(cx, cy, r, -90 + (360 * ((i * step) % k)) / k)); return pts; };
  /* the runes: each school three tiers (Novice-Apprentice, Adept-Expert, Master), Destruction per element */
  const T = (id, ...strokes) => ({ id, strokes });
  const RUNES = {
    fire: [T("fire0", [[28, 82], [42, 38], [55, 62], [72, 16]]), T("fire1", smooth([[30, 84], [36, 52], [50, 64], [48, 30], [62, 46], [70, 18]])), T("fire2", star(5, 2))],
    frost: [T("frost0", [[20, 24], [50, 82], [80, 24]]), T("frost1", [[50, 12], [82, 50], [50, 88], [18, 50], [50, 12]]), T("frost2", [[50, 12], [82, 50], [50, 88], [18, 50], [50, 12], [50, 88]])],
    shock: [T("shock0", [[30, 14], [66, 40], [34, 60], [70, 88]]), T("shock1", [[24, 14], [70, 30], [30, 50], [76, 68], [40, 88]]), T("shock2", [[18, 14], [60, 32], [28, 52], [74, 72], [44, 90], [86, 60]])],
    Restoration: [T("rest0", circ(50, 52, 34)), T("rest1", circ(50, 46, 28).concat([[50, 86]])), T("rest2", smooth([[50, 50], [70, 30], [50, 14], [30, 30], [50, 50], [70, 70], [50, 88], [30, 70], [50, 50]], 5))],
    Alteration: [T("alt0", [[22, 22], [78, 22], [78, 78], [22, 78], [22, 22]]), T("alt1", [[22, 22], [78, 22], [22, 78], [78, 78], [22, 22]]), T("alt2", [[20, 20], [80, 20], [80, 80], [20, 80], [20, 36], [64, 36], [64, 64], [36, 64], [36, 50]])],
    Illusion: [T("ill0", smooth([[70, 18], [34, 26], [50, 50], [68, 72], [30, 84]])), T("ill1", smooth([[16, 52], [50, 26], [84, 52], [50, 76], [16, 52]], 7)), T("ill2", Array.from({ length: 41 }, (_, i) => polar(50, 52, 4 + i * 0.85, -90 + i * 22)))],
    Conjuration: [T("con0", [[50, 14], [84, 80], [16, 80], [50, 14]]), T("con1", star(5, 2)), T("con2", star(7, 3, 38))],
    Mysticism: [T("mys0", [[20, 80], [32, 20], [50, 60], [68, 20], [80, 80]]), T("mys1", [[22, 16], [78, 16], [22, 86], [78, 86], [22, 16]]), T("mys2", smooth([[50, 50], [70, 30], [88, 50], [70, 70], [50, 50], [30, 30], [12, 50], [30, 70], [50, 50]], 5))],
  };
  /* rites: multi-stroke sigils (order and direction free) */
  const SIGILS = {
    Destruction: T("riteD", circ(50, 52, 36, -90, 1, 28), [[50, 16], [50, 88]], [[22, 40], [78, 64]], [[22, 64], [78, 40]]),
    Restoration: T("riteR", circ(50, 52, 36, -90, 1, 28), [[50, 26], [50, 78]], [[24, 52], [76, 52]]),
    Alteration: T("riteA", [[18, 18], [82, 18], [82, 82], [18, 82], [18, 18]], circ(50, 50, 22, -90, 1, 20), [[18, 18], [82, 82]]),
    Illusion: T("riteI", smooth([[14, 52], [50, 24], [86, 52], [50, 80], [14, 52]], 7), circ(50, 52, 9, -90, 1, 14), [[50, 12], [50, 30]]),
    Conjuration: T("riteC", circ(50, 52, 38, -90, 1, 30), star(5, 2, 36)),
    Mysticism: T("riteM", [[50, 12], [86, 80], [14, 80], [50, 12]], [[50, 90], [14, 22], [86, 22], [50, 90]]),
  };
  /* shouts: a Word of Power is three claw marks; each word its own set */
  const WORDS = [T("w1", [[30, 18], [44, 84]], [[52, 18], [66, 84]], [[24, 50], [76, 42]]), T("w2", [[22, 22], [50, 80], [78, 22]], [[50, 14], [50, 50]]), T("w3", [[20, 30], [80, 30]], [[30, 30], [46, 86]], [[70, 30], [54, 86]])];
  const tierOf = (sp) => { const L = String((sp && sp.level) || "Novice"); return /Master/.test(L) ? 2 : /Adept|Expert/.test(L) ? 1 : 0; };
  function runeFor(g) {
    const sp = g.spell || {}, sch = g.school || sp.school || "Destruction";
    if (sp.kind === "ritual") return SIGILS[sch] || SIGILS.Destruction;
    const set = sch === "Destruction" ? RUNES[sp.element === "frost" || sp.element === "shock" ? sp.element : "fire"] : RUNES[sch] || RUNES.Conjuration;
    return set[g.staff ? 0 : tierOf(sp)];
  }
  /* every rune is as fair as the next: its tolerance is scaled by how much an ordinary hand wobbles on THAT shape (the
     median trace error of the model player, measured once with MGCORE.noisy at the average hand, sigma 3.45), and a
     Master rune is a little stricter. Re-measure when a rune changes (tests/test_mg_fight.js checks every one). */
  const RUNE_REF = {"fire0": 0.0458, "fire1": 0.0462, "fire2": 0.0417, "frost0": 0.0328, "frost1": 0.0299, "frost2": 0.0328, "shock0": 0.0329, "shock1": 0.0341, "shock2": 0.0343, "rest0": 0.0242, "rest1": 0.0328, "rest2": 0.0336, "alt0": 0.028, "alt1": 0.0357, "alt2": 0.0329, "ill0": 0.0301, "ill1": 0.0291, "ill2": 0.0377, "con0": 0.03, "con1": 0.0417, "con2": 0.0433, "mys0": 0.0338, "mys1": 0.0302, "mys2": 0.033, "riteD": 0.032, "riteR": 0.0312, "riteA": 0.0329, "riteI": 0.0389, "riteC": 0.0309, "riteM": 0.0318, "w1": 0.0512, "w2": 0.0442, "w3": 0.0404};
  const runeTol = (t) => { const id = String(t.id).replace(/m$/, ""); return (RUNE_REF[id] || 0.034) / 0.034 * (/2$/.test(id) ? 0.92 : 1); };
  const shift = (tpl, dx, mirror) => ({ id: tpl.id + (mirror ? "m" : ""), strokes: tpl.strokes.map((s) => s.map(([x, y]) => [(mirror ? 100 - x : x) + dx, y])) });
  const rune = C.define({
    id: "rune",
    tip: "Trace the rune over its guide from the bright dot. Stay on the line: it glows",
    tipPC: "Draw the rune with the mouse, or type it: a direction key per stroke, Space between strokes",
    setup(ctx) {
      const { g, w } = ctx, sp = g.spell || {};
      let words = null, tpls;
      if (g.kind === "shout") { words = ctx.quick ? 1 : Math.max(1, Math.min(3, g.words || 1)); tpls = WORDS.slice(0, words); }
      else if (ctx.quick) tpls = [runeFor(Object.assign({}, g, { staff: true, spell: Object.assign({}, sp, { kind: "" }) }))];   // quick (real-time): the school's simplest rune, one panel
      else if (g.dual) { const t = runeFor(g); tpls = [t, shift(t, 100, true)]; }
      else tpls = [runeFor(g)];
      const col = (sp.school === "Destruction" && ELEM_COL[sp.element]) || SCHOOL_COL[g.school || sp.school] || C.INK.gold;
      let link = null;
      if (g.combo && !g.dual && !words && !ctx.quick) { const s0 = tpls[0].strokes[0][0]; link = [clamp(s0[0] + (s0[0] < 50 ? 18 : -18), 8, 92), clamp(s0[1] + (s0[1] < 50 ? 14 : -14), 8, 92)]; }
      return { tpls, words, dual: !!g.dual && !ctx.quick, mirror: !!(g.dual && g.mirror && !ctx.quick), multi: tpls[0].strokes.length > 1, link, col, w, vb: g.dual && !ctx.quick ? [0, 0, 200, 100] : [0, 0, 100, 100], school: g.school || sp.school || "", glyphs: tpls.map(C.glyphOf) };
    },
    score(pz, ans) {
      const w = pz.w;
      if (ans && ans.typed) {   // PC: typed glyphs (one list per panel / word)
        const errs = pz.glyphs.map((gl, i) => C.seqErr(ans.typed[i] || [], gl));
        const each = errs.map((e) => fromError(e, TOL.seq * w));
        const m = each.reduce((a, b) => a + b, 0) / each.length;
        return { score: pz.dual ? 0.65 * m + 0.35 * Math.min(...each) : m, parts: { typed: errs } };
      }
      const panels = (ans && ans.strokes) || [];
      const each = pz.tpls.map((t, i) => {
        const st = panels[i] || [];
        if (pz.mirror && i === 1 && panels[0]) return null;   // mirrored for you (Dual Casting perk): scores as the first
        let err = C.compare(st, t).err, chain = false;
        if (pz.link && i === 0 && st[0] && Math.hypot(st[0][0][0] - pz.link[0], st[0][0][1] - pz.link[1]) < 8) {
          const linked = { id: t.id + "+", strokes: [[pz.link].concat(t.strokes[0])].concat(t.strokes.slice(1)) };
          const e2 = C.compare(st, linked).err; if (e2 <= err + 0.01) { err = e2; chain = true; }
        }
        return { err, chain, s: fromError(err, TOL.rune * w * runeTol(t)) + (chain ? 0.08 : 0) };
      }).filter(Boolean);
      const ss = each.map((x) => clamp(x.s)), m = ss.reduce((a, b) => a + b, 0) / Math.max(1, ss.length);
      return { score: pz.dual && ss.length > 1 ? 0.65 * m + 0.35 * Math.min(...ss) : m, parts: { errs: each.map((x) => +x.err.toFixed(3)), chain: each.some((x) => x.chain) } };
    },
    sim(pz, skill, rnd) {
      const sig = (5.4 - 3.9 * skill) * (rnd() < 0.24 - 0.22 * skill ? 2.3 : 1);   // now and then a rushed, shaky trace
      return { strokes: pz.tpls.map((t) => { const st = C.noisy(t, sig * (0.7 + rnd() * 0.6), rnd, { cut: rnd() < 0.05 * (1 - skill) ? 0.3 : 0 }); if (st.length > 1 && rnd() < 0.14 - 0.12 * skill) st.splice(Math.floor(rnd() * st.length), 1, st[0].slice(0, 3)); return st; }) };   // a sigil: now and then a stroke botched
    },
    demo(pz, pc) {
      const t = pz.tpls[0];
      return { strokes: t.strokes, keys: pc ? pz.glyphs[0].slice(0, 6).map((d) => (d === "|" ? "Space" : C.KEY_OF_DIR[d])) : null, line: pc ? "Draw it with the mouse, or type its strokes" : pz.multi ? "Every stroke, any order" : "From the bright dot, along the line" };
    },
    view: (api, pz) => runeView(api, pz, false),
    viewPC: (api, pz) => runeView(api, pz, true),
  });
  function runeView(api, pz, pc) {
    const col = `rgb(${pz.col.join(",")})`;
    api.stage.style.setProperty("--mcg-col", col);
    let wi = 0;   // shouts: which word
    const panelsOf = () => (pz.words ? [pz.tpls[wi]] : pz.tpls);
    const strokes = pz.tpls.map(() => []);
    const typed = pz.tpls.map(() => []);
    const lens = pz.tpls.map((t) => t.strokes.map(C.pathLen));
    const draw = () => {
      const ps = panelsOf();
      let s = DEFS_SVG + `<rect x="${pz.vb[0] - 10}" y="-10" width="${pz.vb[2] + 20}" height="120" fill="url(#mgVig)"/>`;
      ps.forEach((t, k) => {
        const i = pz.words ? wi : k;
        if (pz.mirror && i === 1) s += `<g class="mgr-panel mirror"><text class="mgr-note" x="150" y="96">${esc(tr("mirrored for you"))}</text>`; else s += `<g class="mgr-panel">`;
        t.strokes.forEach((st, j) => {
          const d = "M" + st.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L");
          s += `<path class="mgr-guide" d="${d}"/><path class="mgr-fill" data-i="${i}" data-j="${j}" d="${d}" style="opacity:0"/>`;
          const a = st[0], b = st[Math.min(st.length - 1, 1)], ang = angOf(b[0] - a[0], b[1] - a[1]);
          s += `<circle class="mgr-start" cx="${R1(a[0])}" cy="${R1(a[1])}" r="3.2"/>` + arrowHead(a[0] + Math.cos(ang * Math.PI / 180) * 8, a[1] + Math.sin(ang * Math.PI / 180) * 8, ang, 3, "mgr-chev");
          if (t.strokes.length > 1) s += `<text class="mgr-num" x="${R1(a[0] + 4)}" y="${R1(a[1] - 4)}">${j + 1}</text>`;
          st.forEach((p, vi) => { if (vi && vi < st.length - 1 && st.length < 12) s += `<circle class="mgr-node" data-k="${i}-${j}-${vi}" cx="${R1(p[0])}" cy="${R1(p[1])}" r="1.3"/>`; });
        });
        s += `</g>`;
      });
      if (pz.link) s += `<g class="mgr-link"><circle cx="${R1(pz.link[0])}" cy="${R1(pz.link[1])}" r="5"/><path d="M${R1(pz.link[0] - 2.5)} ${R1(pz.link[1])}h5M${R1(pz.link[0])} ${R1(pz.link[1] - 2.5)}v5"/><text x="${R1(pz.link[0])}" y="${R1(pz.link[1] + 11)}">${esc(tr("combo link"))}</text></g>`;
      if (pz.words) s += `<text class="mgr-word" x="50" y="97">${esc(tr("Word"))} ${wi + 1}/${pz.words}</text>`;
      s += `<g class="mgr-typed"></g>`;
      api.draw(s);
      // the light that fills the guide: a dash as long as the path, slid along it (real lengths: no pathLength tricks)
      for (const el of api.svg.querySelectorAll(".mgr-fill")) { let L = 100; try { L = el.getTotalLength() || 100; } catch (e) { /* not laid out */ } el._L = L; el.style.strokeDasharray = `${L.toFixed(1)} ${(L + 1).toFixed(1)}`; el.style.strokeDashoffset = L.toFixed(1); el._u = 0; el.style.opacity = ""; }
    };
    draw();
    const hint = () => api.setHint(pc ? `${api.cap("LMB")} ${tr("draw")} · ${tr("or type")} ${["W", "A", "S", "D", "Q", "E", "Z", "C"].map((k) => api.cap(k)).join("")} ${api.cap("Space")} ${api.cap("Enter")}` : esc(tr(pz.multi ? "Trace every stroke (any order)" : pz.dual ? "Trace both runes (two thumbs work)" : "Trace the rune from the bright dot")));
    hint();
    const panelAt = (p) => (pz.dual ? (p[0] < 100 ? 0 : 1) : pz.words ? wi : 0);
    const needOf = (i) => pz.tpls[i].strokes.length;
    const doneOf = (i) => (pz.mirror && i === 1) || strokes[i].length >= needOf(i);
    const allDone = () => (pz.words ? wi >= pz.words : pz.tpls.every((_, i) => doneOf(i)));
    const ticked = new Set(), live = new Map();
    // the guide fills with light as you trace along it: how far along each stroke you've followed, on the line
    const follow = (i, p) => {
      const t = pz.tpls[i]; let bestJ = 0, bestK = 0, bd = Infinity;
      t.strokes.forEach((st, j) => { const r = C.resample(st, 40); r.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bestJ = j; bestK = k; } }); });
      return { j: bestJ, u: bestK / 39, d: bd };
    };
    const fillTo = (i, j, u, force) => { const el = api.svg.querySelector(`.mgr-fill[data-i="${i}"][data-j="${j}"]`); if (el && el._L) { if (force || (u > el._u && u - el._u < 0.35)) { el._u = u; el.style.strokeDashoffset = (el._L * (1 - u)).toFixed(1); } } };
    const nodes = (p) => { for (const n of api.svg.querySelectorAll(".mgr-node:not(.hit)")) { const x = +n.getAttribute("cx"), y = +n.getAttribute("cy"); if (Math.hypot(x - p[0], y - p[1]) < 5.5) { n.classList.add("hit"); api.sfx("mg-ink"); api.haptic("tick"); api.fx.burst(x, y, { n: 6, kind: "mote", speed: 25, c: pz.col, life: 420 }); } } };
    const finishPanel = (i) => {
      const box = pz.dual ? [i ? 150 : 50, 50] : [50, 50];
      api.fx.bloom(box[0], box[1], { r: 46, c: pz.col, a: 0.55 });
      api.fx.burst(box[0], box[1], { n: 24, kind: "mote", speed: 55, c: pz.col, life: 700, g: -30 });
      for (const el of api.svg.querySelectorAll(`.mgr-fill[data-i="${i}"]`)) { el._u = 1; el.style.strokeDashoffset = "0"; }
      api.svg.querySelector(".mgr-panel")?.classList.add("lit");
      api.sfx("mg-rune"); api.haptic("good");
    };
    const maybeEnd = () => {
      if (pz.words) {
        if (strokes[wi].length >= needOf(wi) || typed[wi].filter((x) => x === "|").length + 1 >= needOf(wi) && typedDone(wi)) {
          finishPanel(wi); wi++;
          api.progress(wi / pz.words);
          if (wi < pz.words) { setTimeout(() => { api.fx.clearTrails(); draw(); }, api.reduced ? 0 : 260); return; }
        } else return;
      }
      if (!allDone()) { api.progress(pz.tpls.reduce((a, t, i) => a + Math.min(1, strokes[i].length / needOf(i)), 0) / pz.tpls.length); return; }
      if (!pz.words) pz.tpls.forEach((_, i) => { if (!(pz.mirror && i === 1)) finishPanel(i); });
      setTimeout(() => api.done({ strokes }), api.reduced ? 80 : 340);
    };
    // mirrored second rune (Dual Casting perk): the right trail draws itself from the left one
    const mirrorTrail = (st) => { if (!pz.mirror) return; const tr2 = api.fx.trail(true); for (const p of st) tr2.add([200 - p[0], p[1]]); tr2.q = 1; tr2.end(); };
    api.pointer({
      down(p, id) {
        if (allDone()) return;
        const i = panelAt(p); if (pz.mirror && i === 1) return;
        if (doneOf(i) && !pz.words) return;
        const tl = api.fx.trail(true); tl.add(p); live.set(id, { i, tl });
      },
      move(p, id, st) {
        const L = live.get(id); if (!L) return;
        L.tl.add(p);
        const f = follow(L.i, p); L.tl.q = clamp(1 - (f.d - 2) / 9);
        if (f.d < 7) fillTo(L.i, f.j, f.u);
        nodes(p);
        if (st.length % 3 === 0) api.progress(Math.min(0.95, C.pathLen(st) / (lens[L.i].reduce((a, b) => a + b, 0) || 1)) / (pz.dual ? 2 : 1));
      },
      up(st, id) {
        const L = live.get(id); live.delete(id); if (!L) return;
        L.tl.end();
        const len = C.pathLen(st), need = lens[L.i][Math.min(strokes[L.i].length, lens[L.i].length - 1)];
        if (len < Math.max(6, need * (pz.multi ? 0.4 : 0.35))) { L.tl.t.keep = false; const h = api.html(".mcg-hint"); h.classList.remove("nudge"); void h.offsetWidth; h.classList.add("nudge"); return; }   // too short: not a stroke yet
        strokes[L.i].push(st);
        if (L.i === 0) mirrorTrail(st);
        maybeEnd();
      },
    });
    if (!pc) return;
    // ---- PC: type the rune. Each direction key draws one straight stroke of the rune's own length; Space lifts the pen.
    const typedDone = (i) => typed[i].length >= pz.glyphs[i].length;
    let pen = null, seg = 0;
    const tg = () => api.svg.querySelector(".mgr-typed");
    const cur = () => (pz.words ? wi : pz.tpls.findIndex((_, i) => !(pz.mirror && i === 1) && !typedDone(i)));
    const showTyped = () => {
      const i = cur(); if (i < 0) return;
      const glyph = pz.glyphs[i], have = typed[i];
      api.setHint(`<span class="mgr-tseq">${glyph.map((_, k) => `<i class="${k < have.length ? (have[k] === glyph[k] ? "ok" : "bad") : k === have.length ? "next" : ""}">${k < have.length ? C.ARROW[have[k]] : "·"}</i>`).join("")}</span> ${api.cap("Backspace")} ${api.cap("Enter")}`);
    };
    const segLen = (i, k) => { const t = pz.tpls[i]; const all = []; t.strokes.forEach((s, si) => { if (si) all.push(null); for (let v = 1; v < s.length; v++) all.push(Math.hypot(s[v][0] - s[v - 1][0], s[v][1] - s[v - 1][1])); }); const real = all.filter((x) => x == null || x >= 4); return real[k] || 20; };
    api.keys((k, ev, down) => {
      if (!down) { api.press(k, false); return; }
      const i = cur(); if (i < 0) return;
      api.press(k, true);
      if (k === "Backspace") { typed[i].pop(); pen = null; showTyped(); return; }
      if (k === "Enter") { if (typed[i].length) { while (typed[i].length < pz.glyphs[i].length) typed[i].push("·"); } }
      else if (k === "Space") { typed[i].push("|"); pen = null; }
      else { const d = C.DIR_KEYS[k]; if (!d) return; typed[i].push(d);
        // the virtual pen: draw this stroke in ink, the rune's own length, from where the pen is
        const t = pz.tpls[i], start = pen || (() => { let n = 0; for (let s = 0; s < t.strokes.length; s++) { if (n === typed[i].filter((x) => x === "|").length) return t.strokes[s][0]; n++; } return t.strokes[0][0]; })();
        const L = segLen(i, typed[i].length - 1), a = C.DIR_ANG[d], end = [start[0] + Math.cos(a * Math.PI / 180) * L, start[1] + Math.sin(a * Math.PI / 180) * L];
        const tl = api.fx.trail(true); tl.add(start); tl.add([(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]); tl.add(end); tl.q = typed[i][typed[i].length - 1] === pz.glyphs[i][typed[i].length - 1] ? 1 : 0.25; tl.end();
        if (pz.mirror && i === 0) { const t2 = api.fx.trail(true); t2.add([200 - start[0], start[1]]); t2.add([200 - end[0], end[1]]); t2.q = tl.t.q; t2.end(); }
        pen = end; api.sfx("mg-ink");
        fillTo(i, typed[i].filter((x) => x === "|").length, Math.min(1, typed[i].length / pz.glyphs[i].length));
      }
      showTyped();
      if (typedDone(i)) {
        if (pz.words) { finishPanel(wi); wi++; pen = null; api.progress(wi / pz.words); if (wi < pz.words) { setTimeout(() => { api.fx.clearTrails(); draw(); showTyped(); }, api.reduced ? 0 : 260); return; } }
        else finishPanel(i);
        if (cur() < 0 || (pz.words && wi >= pz.words)) setTimeout(() => api.done({ typed }), api.reduced ? 80 : 340);
      }
    }, (k) => !!C.DIR_KEYS[k] || k === "Space" || k === "Enter" || k === "Backspace");
  }

  // ================================================================== GUARD / SHIELD BASH
  const parry = C.define({
    id: "parry",
    tip: "Turn your shield to face the blow's line. Dashed lines are feints",
    tipPC: "Move the mouse around to turn your shield, click to brace (or Q / E and Space)",
    setup(ctx) {
      const { g, w, rnd } = ctx, kind = g.foe || "blade";
      const fam = { blade: [270, 225, 315, 180, 0], claw: [225, 315, 200, 340], arrow: null, spell: null }[kind];
      const A0 = fam ? fam[Math.floor(rnd() * fam.length)] + (rnd() - 0.5) * 30 : rnd() * 360;
      const A = ((Math.round(A0 / 15) * 15) % 360 + 360) % 360;   // on the 15° steps Q / E turn in, so a keyboard can be exact too
      const feint = g.clever && !ctx.quick && rnd() < 0.45 ? (A + 90 + rnd() * 180) % 360 : null;
      return { A, kind, feint, w, shove: !!g.shove, read: !!g.read, cone: g.read ? 0 : 14 };
    },
    score(pz, ans) {
      if (!ans || ans.ang == null) return { score: 0, parts: {} };
      const e = angDiff(ans.ang, pz.A);
      let s = fromError(e, TOL.parry * pz.w, ANG_GOOD);
      const fooled = pz.feint != null && angDiff(ans.ang, pz.feint) < e;
      if (fooled) s *= 0.5;
      if (pz.shove && ans.push != null && ans.push < 0.35) s *= 0.85;   // a bash with no shove behind it
      return { score: s, parts: { off: Math.round(e), fooled } };
    },
    sim(pz, skill, rnd) {
      const fooled = pz.feint != null && rnd() < 0.3 - 0.22 * skill, misjudged = rnd() < 0.24 - 0.22 * skill;
      return { ang: ((fooled ? pz.feint : pz.A) + (misjudged ? (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 50) : 0) + gauss(rnd) * (21 - 14 * skill) + 360) % 360, push: 1 };
    },
    demo(pz, pc) { const p = polar(50, 56, 26, pz.A); return pc ? { taps: [p], keys: ["Q", "E", "Space"], line: "Face the solid line" } : { strokes: [[polar(50, 56, 26, pz.A + 70), polar(50, 56, 26, pz.A + 35), p]], line: "Drag the shield onto the solid line, let go" }; },
    view: (api, pz) => parryView(api, pz, false),
    viewPC: (api, pz) => parryView(api, pz, true),
  });
  const CX = 50, CY = 56, RD = 26;
  function blowLine(A, kind, cls) {
    const o = polar(CX, CY, 49, A), i = polar(CX, CY, RD + 3, A), ang = angOf(i[0] - o[0], i[1] - o[1]);
    const perp = ((A + 90) * Math.PI) / 180, px = Math.cos(perp), py = Math.sin(perp);
    let d;
    if (kind === "claw") d = [-4, 0, 4].map((k) => `M${R1(o[0] + px * k)} ${R1(o[1] + py * k)}L${R1(i[0] + px * k)} ${R1(i[1] + py * k)}`).join("");
    else if (kind === "spell") { const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10, w2 = Math.sin(u * Math.PI * 4) * 2.4; pts.push([o[0] + (i[0] - o[0]) * u + px * w2, o[1] + (i[1] - o[1]) * u + py * w2]); } d = "M" + pts.map((p) => R1(p[0]) + " " + R1(p[1])).join("L"); }
    else if (kind === "blade") { const m = [(o[0] + i[0]) / 2 + px * 7, (o[1] + i[1]) / 2 + py * 7]; d = `M${R1(o[0])} ${R1(o[1])}Q${R1(m[0])} ${R1(m[1])} ${R1(i[0])} ${R1(i[1])}`; }
    else d = `M${R1(o[0])} ${R1(o[1])}L${R1(i[0])} ${R1(i[1])}M${R1(o[0] + px * 2)} ${R1(o[1] + py * 2)}l${R1(-px * 4)} ${R1(-py * 4)}`;
    return `<g class="mgp-blow ${cls}"><path class="mgp-line" d="${d}"/>${arrowHead(i[0], i[1], ang, 4.5, "mgp-head")}</g>`;
  }
  function parryView(api, pz, pc) {
    const cone = pz.cone ? `<path class="mgp-cone" d="M${CX} ${CY}L${polar(CX, CY, 47, pz.A - pz.cone).map(R1).join(" ")}A47 47 0 0 1 ${polar(CX, CY, 47, pz.A + pz.cone).map(R1).join(" ")}Z"/>` : "";
    api.draw(`${DEFS_SVG}<rect x="-10" y="-10" width="120" height="120" fill="url(#mgVig)"/><circle class="mgp-dial" cx="${CX}" cy="${CY}" r="${RD}"/>`
      + Array.from({ length: 8 }, (_, k) => { const [x, y] = polar(CX, CY, RD, k * 45); return `<circle class="mgp-tick" cx="${R1(x)}" cy="${R1(y)}" r=".8"/>`; }).join("")
      + cone + (pz.feint != null ? blowLine(pz.feint, pz.kind, "feint" + (pz.read ? " marked" : "")) : "") + blowLine(pz.A, pz.kind, "real")
      + `<g class="mgp-me"><circle cx="${CX}" cy="${CY}" r="6"/><path d="M${CX - 3} ${CY + 1}h6M${CX} ${CY - 2}v6"/></g>`
      + `<g class="mgp-shield" transform="rotate(0 ${CX} ${CY})"><path class="mgp-sh" d="${arcD(CX, CY, RD, -32, 32)}"/><path class="mgp-sh-in" d="${arcD(CX, CY, RD - 3, -26, 26)}"/></g>`);
    const sh = api.svg.querySelector(".mgp-shield");
    // the blow's line draws itself in (the foe winding up), then waits for you: no clock
    if (!api.reduced) for (const ln of api.svg.querySelectorAll(".mgp-blow.real .mgp-line")) { try { const L = ln.getTotalLength(); ln.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" }); } catch (e) { /* no WAAPI */ } }
    let ang = pz.A + 180, locked = false;
    const set = (a) => { ang = ((a % 360) + 360) % 360; sh.setAttribute("transform", `rotate(${R1(ang)} ${CX} ${CY})`); const near = angDiff(ang, pz.A) < 10; sh.classList.toggle("near", near); };
    set(ang);
    api.setHint(pc ? `${tr("Mouse")}, ${api.cap("LMB")} · ${api.cap("Q")}${api.cap("E")} ${api.cap("Space")}` : esc(tr(pz.shove ? "Drag the shield onto the line, let go to shove" : "Drag the shield onto the line, let go to brace")));
    let lastTick = Math.round(ang / 15);
    const tickSound = () => { const t = Math.round(ang / 15); if (t !== lastTick) { lastTick = t; api.haptic("tick"); } };
    const brace = (push = 1) => {
      if (locked) return; locked = true;
      const ans = { ang, push };
      const e = angDiff(ang, pz.A), good = e < TOL.parry * pz.w * ANG_GOOD;
      // the blow comes in now: it meets the shield (clang + sparks) or slips past (a red-ink splash)
      const real = api.svg.querySelector(".mgp-blow.real"); if (real) real.classList.add("go");
      const hit = polar(CX, CY, RD, pz.A);
      if (pz.shove) sh.classList.add("shove");
      setTimeout(() => {
        if (good) api.impact(hit[0], hit[1], { power: e < TOL.parry * pz.w ? 1.4 : 1, kind: "spark", col: [255, 226, 150], ang: pz.A, spread: 140, sound: "mg-parry", haptic: "clang" });
        else api.impact(CX, CY, { power: 0.8, kind: "fleck", col: [213, 94, 0], sound: "hit", haptic: "poor" });
        setTimeout(() => api.done(ans), api.reduced ? 40 : 160);
      }, api.reduced ? 0 : 150);
    };
    let startP = null;
    api.pointer({
      down(p) { if (locked) return; startP = p; if (Math.hypot(p[0] - CX, p[1] - CY) > 4) set(angOf(p[0] - CX, p[1] - CY)); },
      move(p) { if (locked) return; if (Math.hypot(p[0] - CX, p[1] - CY) > 4) { set(angOf(p[0] - CX, p[1] - CY)); tickSound(); } },
      hover(p) { if (pc && !locked && Math.hypot(p[0] - CX, p[1] - CY) > 4) { set(angOf(p[0] - CX, p[1] - CY)); tickSound(); } },
      up(st) { if (locked) return; const sw = C.swipe(st); brace(pz.shove ? clamp(Math.hypot(st[st.length - 1][0] - CX, st[st.length - 1][1] - CY) / RD) : 1); },
    });
    if (pc) api.keys((k, ev, down) => {
      if (!down) { api.press(k, false); return; }
      api.press(k, true);
      if (k === "Q") { set(ang - 15); api.sfx("mg-tick"); }
      else if (k === "E") { set(ang + 15); api.sfx("mg-tick"); }
      else if (k === "Space" || k === "Enter") brace(1);
      else if (C.DIR_KEYS[k]) { set(C.DIR_ANG[C.DIR_KEYS[k]]); api.sfx("mg-tick"); }
    }, (k) => k === "Space" || k === "Enter" || !!C.DIR_KEYS[k]);
  }

  // ================================================================== DODGE ROLL
  const dodge = C.define({
    id: "dodge",
    tip: "Swipe toward safe ground, away from the hatched danger",
    tipPC: "Press the direction key toward safe ground (W A S D, Q E Z C)",
    setup(ctx) {
      const { g, w, rnd } = ctx, kind = g.foe || "blade";
      const D = Math.floor(rnd() * 8) * 45, width = kind === "arrow" ? 70 : kind === "spell" ? 170 : kind === "claw" ? 130 : 150;
      return { D, width, w, kind };
    },
    score(pz, ans) {
      if (!ans || ans.ang == null) return { score: 0, parts: {} };
      if (angDiff(ans.ang, pz.D) < pz.width / 2 + 8) return { score: 0.12, parts: { inDanger: true } };
      const e = Math.max(0, angDiff(ans.ang, pz.D + 180) - FREE);
      return { score: fromError(e, TOL.dodge * pz.w, ANG_GOOD), parts: { off: Math.round(e) } };
    },
    sim(pz, skill, rnd) { const lost = rnd() < 0.28 - 0.26 * skill; return { ang: lost ? rnd() * 360 : (pz.D + 180 + gauss(rnd) * (30 - 18 * skill) + 720) % 360 }; },
    demo(pz, pc) { const p = polar(50, 55, 26, pz.D + 180); return pc ? { keys: [C.KEY_OF_DIR[C.dir8(pz.D + 180)]], taps: [p], line: "Away from the hatched danger" } : { strokes: [[[50, 55], p]], line: "Swipe to safe ground" }; },
    view: (api, pz) => dodgeView(api, pz, false),
    viewPC: (api, pz) => dodgeView(api, pz, true),
  });
  function dodgeView(api, pz, pc) {
    const a0 = pz.D - pz.width / 2, a1 = pz.D + pz.width / 2;
    const sector = `M50 55L${polar(50, 55, 44, a0).map(R1).join(" ")}A44 44 0 ${pz.width > 180 ? 1 : 0} 1 ${polar(50, 55, 44, a1).map(R1).join(" ")}Z`;
    const pads = Array.from({ length: 8 }, (_, k) => { const a = k * 45, [x, y] = polar(50, 55, 30, a), bad = angDiff(a, pz.D) < pz.width / 2 + 8; return `<g class="mgd-pad${bad ? " bad" : ""}" data-a="${a}"><circle cx="${R1(x)}" cy="${R1(y)}" r="4.5"/>${pc ? `<text x="${R1(x)}" y="${R1(y + 1.6)}">${C.KEY_OF_DIR[C.dir8(a)]}</text>` : ""}</g>`; }).join("");
    api.draw(`${DEFS_SVG}<rect x="-10" y="-10" width="120" height="120" fill="url(#mgVig)"/><path class="mgd-danger" d="${sector}" fill="url(#mgDanger)"/><path class="mgd-edge" d="${sector}"/>${pads}<g class="mgd-me" transform="translate(50 55)"><circle r="5.5"/><path d="M-2.5 0h5M0 -2.5v5"/></g><path class="mgd-path" d=""/>`);
    const me = api.svg.querySelector(".mgd-me"), path = api.svg.querySelector(".mgd-path");
    api.setHint(pc ? `${["Q", "W", "E", "A", "D", "Z", "S", "C"].map((k) => api.cap(k)).join("")} ${tr("toward safe ground")}` : esc(tr("Swipe toward safe ground")));
    let gone = false;
    const roll = (ang) => {
      if (gone) return; gone = true;
      const [x, y] = polar(50, 55, 30, ang), bad = angDiff(ang, pz.D) < pz.width / 2 + 8;
      api.sfx("mg-slash"); api.haptic("tap");
      const T = api.reduced ? 1 : 240; let t0 = null;
      api.frame((t) => {
        if (t0 == null) t0 = t; const u = Math.min(1, (t - t0) / T), e = C.EASE.out(u);
        me.setAttribute("transform", `translate(${R1(50 + (x - 50) * e)} ${R1(55 + (y - 55) * e)}) rotate(${R1(e * 360)})`);
        if (u >= 1 && !me._d) { me._d = true; api.svg.querySelector(".mgd-danger").classList.add("strike"); api.impact(bad ? x : 50 + Math.cos(pz.D * Math.PI / 180) * 20, bad ? y : 55 + Math.sin(pz.D * Math.PI / 180) * 20, { power: 0.9, kind: bad ? "fleck" : "mote", col: bad ? [213, 94, 0] : [200, 190, 160], sound: bad ? "hit" : "miss", haptic: bad ? "poor" : "tap" }); setTimeout(() => api.done({ ang }), api.reduced ? 40 : 200); }
      });
    };
    api.pointer({
      move(p, id, st) { path.setAttribute("d", `M50 55L${R1(50 + (p[0] - st[0][0]))} ${R1(55 + (p[1] - st[0][1]))}`); },
      up(st) { path.setAttribute("d", ""); const sw = C.swipe(st); if (sw.len < 4) { if (pc) { const p = st[0]; if (Math.hypot(p[0] - 50, p[1] - 55) > 8) roll(angOf(p[0] - 50, p[1] - 55)); } return; } roll(sw.ang); },
    });
    if (pc) api.keys((k, ev, down) => { if (!down) { api.press(k, false); return; } const d = C.DIR_KEYS[k]; if (!d) return; api.press(k, true); roll(C.DIR_ANG[d]); }, (k) => !!C.DIR_KEYS[k]);
  }

  // ================================================================== from a fight move to a game
  /* a spells-mod combo is ready: the last spell (this round or the last) and this one would make one */
  function comboReady(f, sp) {
    try {
      if (!(typeof SPELLSMOD !== "undefined") || !f || !f.smLast || !sp || f.smLast.e !== f.e) return false;
      const r = f._tbs ? f._tbs.round || 0 : f.turn || 0; if (f.smLast.r < r - 1) return false;
      const cur = SPELLSMOD.tagOf(sp);
      return SPELLSMOD.COMBOS.some(([, , , when]) => { try { return when(f.smLast, cur, f); } catch (e) { return false; } });
    } catch (e) { return false; }
  }
  /* what the game needs to know (g from MINIGAME.kindFor + the fight) */
  function describe(f, a, g, o = {}) {
    const s = f && f.s, wt = f && f.wt;
    const x = Object.assign({}, g, { f, wt, foeName: (f && f.e && f.e.name) || "" });
    if (g.kind === "strike" || g.kind === "power") { x.read = !!(perk(s, "fighting_stance") || perk(s, "champions_stance")); return { def: g.toss ? bow : strike, g: x }; }
    if (g.kind === "aim") { let spF = 1; try { spF = f.sp / Math.max(1, G.maxStamina ? G.maxStamina(s) : f.sp0 || f.sp); } catch (e) { spF = 1; } x.spFrac = Number.isFinite(spF) ? spF : 1; x.steady = perk(s, "eagle_eye") || pfx(s, "mgsteady") > 0; return { def: bow, g: x }; }
    if (g.kind === "rune" || g.kind === "shout") {
      const sp = g.spell; x.combo = g.kind === "rune" && comboReady(f, sp);
      if (g.dual && sp) x.mirror = perk(s, String(sp.school || "").toLowerCase() + "_dual_casting");
      return { def: rune, g: x };
    }
    if (g.kind === "parry") { x.clever = clever(f); x.read = perk(s, "quick_reflexes") || pfx(s, "mgread") > 0; return { def: parry, g: x }; }
    if (g.kind === "dodge") { x.foe = (typeof MINIGAME !== "undefined") ? MINIGAME.incoming(f) : "blade"; return { def: dodge, g: x }; }
    return null;
  }

  // ================================================================== perks: real effects on old perk ids
  const PERK_FX = [
    ["fighting_stance", [["mgread", 1, {}]], "In the strike mini-game weak spots are 25% bigger and the open side is marked."],
    ["champions_stance", [["mgread", 1, {}]], "In the strike mini-game weak spots are 25% bigger and the open side is marked."],
    ["eagle_eye", [["mgsteady", 1, {}]], "Your bow sways half as much while you aim."],
    ["quick_reflexes", [["mgread", 1, {}]], "When you guard, the blow's line is exact and feints are marked."],
  ];
  if ((typeof PFX !== "undefined") && PFX.FX) for (const [id, fx] of PERK_FX) { const cur = PFX.FX[id] || []; if (!cur.some(([k]) => k === fx[0][0])) PFX.FX[id] = cur.concat(fx); }
  /* the new sentence goes before the trailing [...] source note; Polish (PERKDESC_PL, keyed without that note) gets
     the old Polish plus the new sentence's Polish, so a translated description never falls back to English */
  const PERK_PL = {
    "In the strike mini-game weak spots are 25% bigger and the open side is marked.": "W minigrze ciosu słabe punkty są o 25% większe, a odsłonięta strona jest zaznaczona.",
    "Your bow sways half as much while you aim.": "Podczas celowania twój łuk chwieje się o połowę mniej.",
    "When you guard, the blow's line is exact and feints are marked.": "Gdy się bronisz, linia ciosu jest dokładna, a zwody są oznaczone.",
    "Dual cast runes: you trace one, the second mirrors it.": "Runy podwójnego czaru: obrysowujesz jedną, druga odbija się sama.",
  };
  function addLine(id, line) {
    const p = (typeof PERKS !== "undefined") && PERKS.BY_ID ? PERKS.BY_ID[id] : null; if (!p || String(p.desc).includes(line)) return;
    const m = String(p.desc).match(/^(.*?)\s*(\[[^\]]*\])?\s*$/), body = m[1], tag = m[2] || "";
    p.desc = `${body} ${line}${tag ? " " + tag : ""}`;
    try { for (const tree of Object.values(PERKS.TREES || {})) for (const row of tree) if (row[0] === id) row[5] = p.desc; } catch (e) { /* tree layout differs */ }
    if (typeof PERKDESC_PL !== "undefined" && PERKDESC_PL[body] && PERK_PL[line]) PERKDESC_PL[`${body} ${line}`] = `${PERKDESC_PL[body]} ${PERK_PL[line]}`;
  }
  for (const [id, , line] of PERK_FX) addLine(id, line);
  for (const sch of ["destruction", "restoration", "alteration", "illusion", "conjuration", "mysticism"]) addLine(sch + "_dual_casting", "Dual cast runes: you trace one, the second mirrors it.");

  // ================================================================== Polish
  if (typeof I18N_EXTRA === "undefined" && typeof globalThis !== "undefined") globalThis.I18N_EXTRA = { words: {}, pat: [] };
  if ((typeof I18N_EXTRA !== "undefined")) {
    Object.assign(I18N_EXTRA.words, {
      "Start your swipe ON a glowing weak spot and swipe away from the guard": "Zacznij przeciągnięcie NA świecącym słabym punkcie i przeciągnij z dala od gardy",
      "Click a glowing weak spot, then the direction key away from the guard": "Kliknij świecący słaby punkt, potem klawisz kierunku z dala od gardy",
      "Click a weak spot, then any direction key": "Kliknij słaby punkt, potem dowolny klawisz kierunku",
      "Click a gap, then the key away from the guard": "Kliknij lukę, potem klawisz z dala od gardy",
      "Short and quiet, right on a weak spot": "Krótko i cicho, prosto w słaby punkt",
      "On a weak spot, away from the guard": "Na słabym punkcie, z dala od gardy",
      "On a weak spot, swipe away from the guard": "Na słabym punkcie przeciągnij z dala od gardy",
      "Short, quiet stroke on a weak spot": "Krótki, cichy ruch na słabym punkcie",
      "Follow through: ": "Dociągnij: ", "swipe back the other way": "przeciągnij z powrotem w drugą stronę", "swipe the same way again": "przeciągnij jeszcze raz w tę samą stronę",
      "Follow through": "Dociągnij", "a weak spot": "słaby punkt", "any way, no Shift": "w dowolną stronę, bez Shift", "away from the guard": "z dala od gardy", "to lunge": "aby pchnąć",
      "a short jab": "krótkie pchnięcie", "a cut": "cięcie", "a long heavy swing": "długi, ciężki zamach", "a short, quiet stroke": "krótki, cichy ruch",
      "Guard": "Garda",
      "Hold to draw, drag the sight, let go to loose. Mind the drop and the wind": "Przytrzymaj, by naciągnąć, przeciągnij celownik, puść, by strzelić. Uważaj na opad i wiatr",
      "Aim with the mouse, hold to draw, let go to loose. Shift holds your breath": "Celuj myszą, przytrzymaj, by naciągnąć, puść, by strzelić. Shift wstrzymuje oddech",
      "Put the right range dot on the target, lean into the wind": "Ustaw właściwą kropkę odległości na celu, wychyl się pod wiatr",
      "Hold, drag the sight, let go": "Przytrzymaj, przeciągnij celownik, puść",
      "calm": "cisza", "paces": "kroków", "hold to draw, let go to loose": "przytrzymaj, by naciągnąć, puść, by strzelić", "hold your breath": "wstrzymaj oddech",
      "Hold, drag to aim, let go to throw": "Przytrzymaj, przeciągnij, by wycelować, puść, by rzucić",
      "Hold to draw, drag the sight, let go to loose": "Przytrzymaj, by naciągnąć, przeciągnij celownik, puść, by strzelić",
      "Trace the rune over its guide from the bright dot. Stay on the line: it glows": "Obrysuj runę po jej śladzie od jasnej kropki. Trzymaj się linii: wtedy świeci",
      "Draw the rune with the mouse, or type it: a direction key per stroke, Space between strokes": "Narysuj runę myszą albo ją wpisz: klawisz kierunku na każdą kreskę, Spacja między pociągnięciami",
      "Draw it with the mouse, or type its strokes": "Narysuj ją myszą albo wpisz jej kreski",
      "Every stroke, any order": "Każde pociągnięcie, w dowolnej kolejności", "From the bright dot, along the line": "Od jasnej kropki, wzdłuż linii",
      "mirrored for you": "odbita za ciebie", "combo link": "łącznik kombinacji", "Word": "Słowo",
      "draw": "rysuj", "or type": "albo wpisz",
      "Trace every stroke (any order)": "Obrysuj każde pociągnięcie (dowolna kolejność)", "Trace both runes (two thumbs work)": "Obrysuj obie runy (możesz dwoma kciukami)", "Trace the rune from the bright dot": "Obrysuj runę od jasnej kropki",
      "Turn your shield to face the blow's line. Dashed lines are feints": "Obróć tarczę w stronę linii ciosu. Przerywane linie to zwody",
      "Move the mouse around to turn your shield, click to brace (or Q / E and Space)": "Ruszaj myszą wokół, by obrócić tarczę, kliknij, by się zaprzeć (albo Q / E i Spacja)",
      "Face the solid line": "Zwróć się ku ciągłej linii", "Drag the shield onto the solid line, let go": "Przeciągnij tarczę na ciągłą linię, puść",
      "Mouse": "Mysz", "Drag the shield onto the line, let go to shove": "Przeciągnij tarczę na linię, puść, by pchnąć", "Drag the shield onto the line, let go to brace": "Przeciągnij tarczę na linię, puść, by się zaprzeć",
      "Swipe toward safe ground, away from the hatched danger": "Przeciągnij ku bezpiecznemu miejscu, z dala od zakreskowanego zagrożenia",
      "Press the direction key toward safe ground (W A S D, Q E Z C)": "Naciśnij klawisz kierunku ku bezpiecznemu miejscu (W A S D, Q E Z C)",
      "Away from the hatched danger": "Z dala od zakreskowanego zagrożenia", "Swipe to safe ground": "Przeciągnij na bezpieczne miejsce", "toward safe ground": "ku bezpiecznemu miejscu", "Swipe toward safe ground": "Przeciągnij ku bezpiecznemu miejscu",
      "How to play": "Jak grać", "Auto: an average result": "Auto: przeciętny wynik", "Auto": "Auto",
      "Off guard": "Odsłonięty", "Stumbled": "Potknięcie",
      "In the strike mini-game weak spots are 25% bigger and the open side is marked.": "W minigrze ciosu słabe punkty są o 25% większe, a odsłonięta strona jest zaznaczona.",
      "Your bow sways half as much while you aim.": "Podczas celowania twój łuk chwieje się o połowę mniej.",
      "When you guard, the blow's line is exact and feints are marked.": "Gdy się bronisz, linia ciosu jest dokładna, a zwody są oznaczone.",
      "Dual cast runes: you trace one, the second mirrors it.": "Runy podwójnego czaru: obrysowujesz jedną, druga odbija się sama.",
      "Your mini-games are 30% more forgiving.": "Twoje minigry wybaczają o 30% więcej.",
      "(perfect strike!)": "(idealny cios!)", "(off the mark)": "(nie w punkt)",
      "Mechanical": "Mechaniczne", "Auto (average result)": "Auto (przeciętny wynik)", "Vibration in mini-games": "Wibracje w minigrach", "to roll clear": "szans na przewrót",
      "Click": "Klik", "Right click": "Prawy klik", "Space": "Spacja", "Enter": "Enter", "Backspace": "Backspace",
    });
    I18N_EXTRA.pat.push([/^Word (\d)\/(\d)$/, (m) => `Słowo ${m[1]}/${m[2]}`], [/^(\d+) paces$/, (m) => `${m[1]} kroków`]);
  }

  return { TOL, RUNE_REF, runeTol, SPOTS, SIDES, SIL, RUNES, SIGILS, WORDS, plan, armoured, clever, runeFor, describe, comboReady, strike, bow, rune, parry, dodge, PERK_FX, foePic };
})();
if (typeof module !== "undefined") module.exports = MGFIGHT;
