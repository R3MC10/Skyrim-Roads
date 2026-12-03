/* daylight.js: DAYLIGHT, the time of day and the weather on the painted place scenes. [OURS, world mod]
   Owner's request: "dynamic lighting / day-night look: the place scenes, travel band and map tint with time of day and
   weather; lit windows, lanterns and torches at night, fires glow, interiors warm; smooth transitions". Rule: never
   lower the art; the paintings stay as they are, the light goes on top.
   - One light model for everything: LIGHTFX.light(hour, weather) (the map and place pictures already use it), so the
     scene, the travel band (diorama.js) and the map agree. DAYLIGHT.state(hour, wx) → { phase, night, gold, lights, mul }.
   - On a painted scene (locscreen.js) three layers sit inside the drifting picture, so they move with it:
       a colour grade (multiply: golden at dawn and dusk, blue at night, grey in storms, brown in ash),
       window and lantern glow (added light at the painted lights: LIGHTS per painting, % of the picture),
       fires and braziers that flicker (always a little, bright at night).
     The glow pictures are drawn once per painting and screen size (half resolution: they're soft anyway). The time of
     day only changes their opacity and the grade's colour through 4 s CSS transitions: smooth, and no drawing per frame.
     The flicker is a CSS opacity animation (compositor only; a filter animation made the blended layer repaint every frame). Lighting Off (Settings → Graphics) leaves the old tint;
     Low and Reduce motion keep the fires still.
   - Indoors (caves, barrows, temples): no sky, a warm torch-lit grade instead.
   - DAYLIGHT.blend(hour) → weights of dawn/day/dusk/night for the travel band, so it fades instead of jumping. */
const DAYLIGHT = (() => {
  const live = typeof document !== "undefined" && typeof document.createElement === "function" && typeof window !== "undefined";
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const PHASES = ["dawn", "day", "dusk", "night"];

  /* the same hours as the sky (skyart.js): night 20-5, dawn 5-8, day 8-18, dusk 18-20 */
  function phaseAt(h) { const x = ((h % 24) + 24) % 24; return x >= 20 || x < 5 ? "night" : x < 8 ? "dawn" : x < 18 ? "day" : "dusk"; }
  /* fallback when lightfx.js isn't loaded (node tests of this file alone) */
  function light0(h, wx) {
    const grey = { storm: 1, rain: 0.65, cloudy: 0.35, fog: 0.45, blizzard: 0.6, snow: 0.3, ashstorm: 0.85 }[wx] || 0;
    const night = h < 12 ? 1 - smooth(4.6, 7, h) : smooth(18.6, 21, h);
    const dawn = Math.exp(-(((h - 6.4) / 1.15) ** 2)), dusk = Math.exp(-(((h - 19) / 1.25) ** 2));
    const gold = Math.max(dawn, dusk) * (1 - night * 0.55) * (1 - grey * 0.85);
    let mul = mix([255, 255, 255], wx === "ashstorm" ? [176, 152, 128] : [146, 152, 166], grey * 0.55);
    mul = mix(mul, dawn > dusk ? [255, 218, 204] : [255, 208, 164], gold * 0.45);
    mul = mix(mul, [84, 104, 162], night * 0.8);
    const lights = Math.max(night, grey * 0.35 * (1 - night), Math.max(dawn, dusk) * 0.3);
    return { night, dawn, dusk, gold, grey, mul, lights };
  }
  const q = (x, n = 20) => Math.round(x * n) / n;
  /* hour (0..24) + weather → what the light is doing (rounded a little, so the screen only changes in small steps) */
  function state(hour, wx = "clear", indoor = false) {
    const h = ((hour % 24) + 24) % 24;
    const L = typeof LIGHTFX !== "undefined" && LIGHTFX.light ? safe(() => LIGHTFX.light(h, wx), null) || light0(h, wx) : light0(h, wx);
    let mul = L.mul.map((v) => Math.round(v));
    if (wx === "snow" || wx === "blizzard") mul = mix(mul, [228, 236, 250], 0.25).map(Math.round);
    const lights = indoor ? 1 : q(clamp(L.lights));
    if (indoor) mul = [255, 214, 170];   // torches and hearths: warm whatever the hour
    return { phase: phaseAt(h), hour: h, wx, indoor, night: q(L.night), gold: q(L.gold), grey: q(L.grey || 0), lights, fire: indoor ? 1 : q(Math.max(0.45, lights)), mul,
      key: `${mul.join(",")}|${lights}|${indoor ? 1 : 0}` };
  }
  /* weights of the four looks at this hour (they add up to 1) */
  function blend(hour) {
    const h = ((hour % 24) + 24) % 24, L = light0(h, "clear");
    const n = clamp(L.night), dw = L.dawn * (1 - n), dk = L.dusk * (1 - n), dy = Math.max(0, 1 - n - dw - dk), s = n + dw + dk + dy || 1;
    return { dawn: dw / s, day: dy / s, dusk: dk / s, night: n / s };
  }

  // ------------------------------------------------------------ the painted lights in each painting (% of the picture)
  /* w = a window (small, warm), l = a lantern (brighter, a pool of light), f = a fire or brazier (flickers),
     a = always lit (lava, a working forge): flickers and stays on by day */
  const LIGHTS = {
    "place-dawnstar": [[24, 25, "l"], [36, 49, "w"], [40, 47, "w"], [48, 50, "w"], [55, 52, "w"], [60, 52, "w"], [64, 53, "w"], [70, 52, "w"], [76, 53, "w"], [49, 27, "w"], [64, 22, "w"], [72, 40, "w"], [94, 35, "f"], [96, 93, "f"]],
    "place-falkreath": [[26, 36, "l"], [43, 53, "w"], [46, 53, "w"], [53, 53, "w"], [56, 54, "w"], [64, 55, "w"], [78, 61, "l"], [78, 38, "w"], [94, 54, "w"], [91, 53, "w"], [63, 57, "l"], [52, 55, "l"]],
    "place-markarth": [[8, 57, "f"], [55, 32, "w"], [52, 36, "w"], [58, 40, "w"], [30, 42, "w"], [62, 52, "w"], [70, 48, "w"], [45, 53, "w"], [39, 63, "w"], [51, 77, "w"], [37, 55, "w"], [32, 25, "w"], [48, 20, "w"]],
    "place-morthal": [[15, 37, "l"], [25, 53, "w"], [31, 52, "w"], [61, 55, "w"], [64, 55, "w"], [52, 54, "w"], [91, 54, "w"], [87, 54, "w"], [80, 57, "l"], [37, 57, "w"], [71, 46, "w"]],
    "place-ravenrock": [[6, 56, "f"], [48, 30, "w"], [25, 47, "w"], [30, 52, "w"], [35, 50, "w"], [42, 52, "w"], [53, 54, "w"], [23, 58, "w"], [57, 58, "w"], [68, 61, "w"], [78, 60, "w"], [85, 22, "a"]],
    "place-riften": [[30, 36, "l"], [19, 45, "w"], [22, 47, "w"], [54, 52, "w"], [64, 57, "w"], [71, 55, "w"], [84, 55, "w"], [90, 57, "w"], [93, 59, "w"], [44, 53, "w"]],
    "place-riverwood": [[32, 22, "l"], [13, 51, "a"], [78, 50, "w"], [80, 52, "w"], [72, 52, "w"], [43, 46, "w"], [35, 46, "w"]],
    "place-solitude": [[73, 25, "w"], [62, 28, "w"], [57, 28, "w"], [80, 28, "w"], [66, 28, "w"], [20, 65, "w"], [22, 68, "w"], [8, 62, "w"], [42, 68, "w"], [53, 85, "f"]],
    "place-whiterun": [[55, 22, "w"], [60, 22, "w"], [48, 47, "l"], [45, 47, "w"], [30, 47, "w"], [62, 30, "w"], [42, 32, "w"]],
    "place-windhelm": [[5, 42, "f"], [73, 44, "f"], [90, 43, "f"], [48, 50, "l"], [47, 42, "w"], [52, 38, "w"], [37, 42, "w"], [25, 40, "w"], [31, 17, "w"], [39, 17, "w"]],
    "place-winterhold": [[9, 33, "l"], [64, 27, "w"], [66, 27, "w"], [72, 25, "w"], [55, 45, "w"], [43, 42, "w"], [30, 38, "w"], [22, 38, "w"]],
    "bs-town": [[26, 52, "l"], [29, 53, "w"], [87, 53, "w"], [15, 47, "w"], [42, 60, "w"], [44, 60, "w"], [55, 47, "w"]],
  };
  /* width / height of each painting (cover maths); place-* are 1600x900 */
  const ASPECT = { "bs-town": 2808 / 1290 };
  const aspectOf = (k) => ASPECT[k] || 16 / 9;
  /* where a painted light lands in a box of w x h (background-size: cover, background-position: center 55%) */
  function spot(key, px, py, w, h) {
    const a = aspectOf(key), s = Math.max(w / a, h), dw = s * a, dh = s, ox = (w - dw) * 0.5, oy = (h - dh) * 0.55;
    return [ox + (px / 100) * dw, oy + (py / 100) * dh, dw];
  }
  /* glow sizes as a share of the painting's width: [core, pool] */
  const SIZE = { w: [0.006, 0.03], l: [0.01, 0.06], f: [0.014, 0.08], a: [0.02, 0.11] };
  const COL = { w: [255, 196, 120], l: [255, 204, 130], f: [255, 150, 70], a: [255, 120, 50] };
  function paint(g, key, w, h, kinds) {
    const list = (LIGHTS[key] || []).filter((x) => kinds.includes(x[2]));
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    for (const [px, py, k] of list) {
      const [x, y, dw] = spot(key, px, py, w, h), [c0, c1] = SIZE[k], c = COL[k];
      const r1 = Math.max(6, dw * c1), r0 = Math.max(2, dw * c0);
      let gr = g.createRadialGradient(x, y, 0, x, y, r1);   // the pool of light around it
      gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0.42)`); gr.addColorStop(0.35, `rgba(${c[0]},${c[1] - 30},${c[2] - 40},0.16)`); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
      gr = g.createRadialGradient(x, y, 0, x, y, r0);       // the bright heart
      gr.addColorStop(0, "rgba(255,244,214,0.95)"); gr.addColorStop(0.5, `rgba(${c[0]},${c[1]},${c[2]},0.55)`); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - r0, y - r0, r0 * 2, r0 * 2);
    }
    g.globalCompositeOperation = "source-over";
    return list.length;
  }

  // ------------------------------------------------------------ the scene layers (browser)
  const level = () => (typeof LIGHTFX !== "undefined" && LIGHTFX.level ? safe(() => LIGHTFX.level(), "high") : "high");
  const reduce = () => live && safe(() => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-rm"), false);
  let drawn = "", drawnFast = "", stat = { draws: 0, ms: 0, last: null };
  /* lay the light over an open place scene: r = #locs. Called by LOCSCREEN.show after every redraw (cheap when nothing changed). */
  function scene(r) {
    if (!live || !r) return null;
    const bg = r.querySelector(".ls-bg"), ls = r.querySelector(".ls");
    if (!bg || !ls) return null;
    if (level() === "off") { r.classList.remove("dl-on"); bg.querySelector(".dnl")?.remove(); drawn = ""; drawnFast = ""; return null; }
    const indoor = ls.classList.contains("indoor");
    const wx = ([...ls.classList].find((c) => c.startsWith("wx-")) || "wx-clear").slice(3);
    const hour = safe(() => G.clock(G.now()).hour, 12);
    const S = state(hour, wx, indoor);
    // the painting on top of the list of backdrops (the first that names a known painting)
    const m = /url\("([^"]+?)(?:\.webp)?"\)/.exec(bg.style.backgroundImage || ""), key = m ? m[1].replace(/^.*\//, "") : "";
    let box = bg.querySelector(".dnl");
    if (!box) {
      box = document.createElement("div"); box.className = "dnl"; box.setAttribute("aria-hidden", "true");
      box.innerHTML = `<i class="dl-grade on"></i><i class="dl-grade"></i><canvas class="dl-glow"></canvas><div class="dl-firew"><canvas class="dl-fire"></canvas></div>`;
      bg.appendChild(box); drawn = ""; drawnFast = "";
    }
    /* measure the picture only when the painting or the window changed (reading its size would force a layout) */
    const fast = `${key}|${innerWidth}x${innerHeight}|${r.style.getPropertyValue("--ls-bot")}`;
    if (fast !== drawnFast || !box.querySelector(".dl-glow").width) {
      const w = bg.clientWidth, h = bg.clientHeight, sc = Math.min(0.5, 900 / Math.max(1, w));
      const cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc)), dkey = `${key}|${cw}x${ch}`;
      if (w > 0) drawnFast = fast;
      if (dkey !== drawn && w > 0) {
      const t0 = performance.now();
      for (const [cls, kinds] of [["dl-glow", ["w", "l"]], ["dl-fire", ["f", "a"]]]) {
        const cv = box.querySelector("." + cls); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
        const g = cv.getContext("2d"); if (g) paint(g, key, cw, ch, kinds);
      }
      drawn = dkey; stat.draws++; stat.ms = performance.now() - t0;
      }
    }
    const still = level() === "low" || reduce(), sk = S.key + "|" + S.fire + "|" + still;
    if (box.dataset.k !== sk) {   // only touch the styles when the light really changed a step
      /* the grade cross-fades between two layers (opacity: the compositor does the fade, nothing repaints) */
      const col = `rgb(${S.mul.join(",")})`, gs = box.querySelectorAll(".dl-grade"), cur = box.querySelector(".dl-grade.on") || gs[0];
      if (cur.style.backgroundColor !== col) {
        if (!cur.style.backgroundColor) cur.style.backgroundColor = col;
        else { const nx = gs[0] === cur ? gs[1] : gs[0]; nx.style.backgroundColor = col; cur.classList.remove("on"); nx.classList.add("on"); }
      }
      box.style.setProperty("--dl-lights", String(S.lights));
      box.style.setProperty("--dl-fire", String(S.fire));
      box.classList.toggle("still", still); box.dataset.k = sk;
    }
    if (!r.classList.contains("dl-on")) r.classList.add("dl-on");
    stat.last = { key, phase: S.phase, lights: S.lights, mul: S.mul, indoor, wx, painted: (LIGHTS[key] || []).length };
    return S;
  }
  if (live) window.addEventListener("resize", () => { drawn = ""; drawnFast = ""; const r = document.getElementById("locs"); if (r && !r.hidden) scene(r); });

  return { PHASES, phaseAt, state, blend, LIGHTS, ASPECT, spot, paint, scene, get stat() { return { ...stat }; } };
})();
if (typeof module !== "undefined") module.exports = DAYLIGHT;
