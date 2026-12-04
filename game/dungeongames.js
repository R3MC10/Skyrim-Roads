/* Dungeon mini-games: the dice rolls in dungeon rooms become short PUZZLES on the shared mini-game core. [OURS] [mgacts]
   Owner (3 Dec 2026): not timed, mechanical, real puzzles; unique on phone and PC. Nothing here counts down: every move
   is a turn, and how well you solve it is the result.
   - Trap: Read the blades (dash): a corridor of pendulum blades, each on its own beat (its dial shows when it comes
     down). Every move is one beat: Step or Wait. Cross unhurt within the corridor's beats; perks show more beats ahead.
     Find the trigger: probe the floor with your pole. A wrong stone shows how many paces it is from the plate (straight
     lines only), so two or three probes pin it down; too many wrong probes and the darts fly.
   - Chest: Break it open (smash): strike the lid's weak seam (the gap by the hasp), along the seam: three blows.
   - Foe: Sneak past: three lanes to the far door, a sentry's lantern sweeps one lane per beat (its next sweeps are
     shown); dark alcoves hide you. Up / down / forward / wait, one beat each.
     Run for it (flee): draw your way to the door round the tables and pillars; the straighter the line that stays clear,
     the better.
   - Rest room: Search the place: dig the rubble; each dug spot tells how many caches lie next to it (and rustles when a
     nest is near). Find the three caches before your digs run out; dig the nest and it bites.
   Each game is sized from the old dice odds (DUNGEONS.odds): your skills and perks make it easier. The result is a quality
   0..1 that rides on the choice ("dash@0.82"); 0.5 or more is a pass. DUNGEONS.act reads it instead of rolling.
   Every game is deterministic: a seed plus a list of moves [tick, key, a, b] replays it exactly (tick = the move's
   number). Party play: while the leader plays (these games, the lock and the pillar/claw rings), the seed, the moves and
   the result go to the shared "dgame" collection, and party members in the same dungeon watch the same game, move by
   move, then read the result. Live cursor (livecursor.js) shows the leader's pointer. Party traps (partytraps.js):
   play(s, c, run, { seed, party }) opens the same puzzle for every hero at once (LIMIT = the party's safety net, s).
   Automated tests and simulations keep the old roll unless the URL has ?dgame. */
const DGAMES = (() => {
  const LX = (x) => (typeof I18N_SWEEP !== "undefined" ? I18N_SWEEP.c(x) : x);   // words drawn on canvas, in the player's language
  const DOM = typeof document !== "undefined";
  const params = () => (DOM ? new URLSearchParams(location.search) : new URLSearchParams(""));
  const automated = () => DOM && (navigator.webdriver || params().has("notut"));
  const reduce = () => DOM && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sfx = (n) => { try { if (typeof SOUND !== "undefined") SOUND.fx(n); } catch { /* sound is optional */ } };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const HZ = 30, TICK = 1 / HZ;
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const wants = () => DOM && (params().has("dgame") || !automated());   // always on for players
  const KINDS = ["dash", "trigger", "smash", "sneak", "flee", "search"];
  const PERK = { dash: "dgdash", trigger: "dgspot", smash: "dgsmash", sneak: "dgsneak", flee: "dgflee", search: "dgsearch" };   // perkfx.js keys
  const LIMIT = { dash: 60, trigger: 45, smash: 45, sneak: 60, flee: 45, search: 60 };   // seconds: only the PARTY's safety net (partytraps.js); solo nothing is timed
  const INFO = {
    dash: { title: "Read the blades", hint: "Each blade's dial shows the beat it comes down. Step or wait: every move is one beat." },
    trigger: { title: "Find the trigger", hint: "Probe a stone. A wrong one tells how many paces it is to the plate." },
    smash: { title: "Break it open", hint: "Strike the lid's weak seam, along it. Three blows." },
    sneak: { title: "Sneak past", hint: "The lantern sweeps one lane each beat (its next sweeps are shown). Stay out of its light or in the dark alcoves." },
    flee: { title: "Run for it", hint: "Draw your way to the door, round the tables and pillars. Straight and clear is best." },
    search: { title: "Search the place", hint: "Dig the rubble. A dug spot tells how many caches lie next to it; a rustle means the nest is near." },
  };

  // ====================================================================== the rules (pure: no DOM, no Math.random)
  /* o: { d: 0..1 difficulty (1 - the old odds), ease: 0..0.6 from perks, hl: 1 = a perk shows the answer (Light Foot),
         tm: 1..2 Easy timing (Settings → Accessibility): a little more room in each puzzle (beats, probes, tolerance) } */
  const BFS_CAP = 4000;
  const R = {
    dash: {
      make(st, r) {
        st.N = 8; st.x = 0; st.beat = 0; st.hits = 0; st.lastHit = -1;
        const cells = st.d >= 0.55 ? [2, 3, 5, 6] : [2, 4, 6];
        st.blades = cells.map((x) => { const P = 3 + Math.floor(r() * 2) + (st.d < 0.3 ? 1 : 0) + (st.ease >= 0.3 ? 1 : 0); return { x, P, ph: Math.floor(r() * P) }; });
        st.ahead = 1 + (st.ease > 0 ? 1 : 0) + (st.tm > 1 ? 1 : 0);
        st.opt = R.dash.opt(st);
        st.budget = st.opt + Math.round(5 * (1 - st.d) + 3 * st.ease + 2 * ((st.tm || 1) - 1));
      },
      down: (b, beat) => (beat + b.ph) % b.P === 0,
      hitAt: (st, x, beat) => st.blades.some((b) => b.x === x && R.dash.down(b, beat)),
      /* the fewest beats to cross unhurt (breadth-first over cell × beat) */
      opt(st) {
        const seen = new Set(), q = [[0, 0]];
        while (q.length && seen.size < BFS_CAP) {
          const [x, t] = q.shift(); if (x >= st.N) return t;
          for (const nx of [x + 1, x]) { const k = nx + "|" + (t + 1); if (seen.has(k) || (nx < st.N && R.dash.hitAt(st, nx, t + 1))) continue; seen.add(k); q.push([nx, t + 1]); }
        }
        return st.N + 6;
      },
      input(st, ev) {
        const k = ev[1]; if (k !== "s" && k !== "w") return;
        if (k === "s") st.x++;
        st.beat++;
        if (st.x < st.N && R.dash.hitAt(st, st.x, st.beat)) { st.hits++; st.lastHit = st.beat; st.x = Math.max(0, st.x - 1); }
        if (st.x >= st.N) return end(st, clamp(1 - 0.4 * st.hits - 0.05 * Math.max(0, st.beat - st.opt), 0, 1));
        if (st.hits >= 3) return end(st, 0.25);
        if (st.beat >= st.budget) return end(st, Math.min(0.45, 0.4 * st.x / st.N));
      },
      say: (st) => (st.q >= 0.5 ? (st.hits ? "Through, with a scratch." : "Clean through!") : st.x >= st.N ? "Through, but cut up." : st.hits >= 3 ? "The blades cut you up." : "Too slow: the trap resets on you."),
    },
    trigger: {
      make(st, r) {
        st.cols = 5; st.rows = 4; st.plate = Math.floor(r() * 20); st.wrong = 0; st.marks = []; st.clue = {};
        st.maxWrong = 2 + (st.ease >= 0.15 ? 1 : 0) + (st.ease >= 0.45 ? 1 : 0) + (st.d < 0.3 ? 1 : 0) + ((st.tm || 1) > 1 ? 1 : 0);
        st.coarse = st.d >= 0.6;   // hard traps: the far stones only say "far"
        st.foundAt = -1;
      },
      dist: (st, i) => Math.abs((i % st.cols) - (st.plate % st.cols)) + Math.abs(Math.floor(i / st.cols) - Math.floor(st.plate / st.cols)),
      input(st, ev) {
        if (ev[1] !== "tap") return;
        const i = ev[2] | 0;
        if (i < 0 || i >= 20 || st.marks.includes(i)) return;
        if (i === st.plate) { st.foundAt = st.tick; return end(st, clamp(1 - 0.17 * st.wrong, 0.5, 1)); }
        st.marks.push(i); st.wrong++;
        const d = R.trigger.dist(st, i); st.clue[i] = st.coarse && d > 2 ? 9 : d;
        if (st.wrong > st.maxWrong) end(st, 0.15);
      },
      say: (st) => (st.q >= 0.5 ? "There it is!" : "Wrong stones. Click."),
    },
    smash: {
      make(st, r) {
        st.blows = 3; st.pts = 0; st.last = null; st.n = 0;
        st.tol = (0.77 - 0.42 * st.d) * (1 + st.ease) * (st.tm || 1);
        st.spots = Array.from({ length: 3 }, () => ({ x: 60 + r() * 40, y: 38 + r() * 14, a: [0, 45, 135, 180, 90][Math.floor(r() * 5)] + (r() - 0.5) * 20 }));
      },
      /* ev: [tick, "hit", x×10, y×10, ang] */
      input(st, ev) {
        if (ev[1] !== "hit" || st.blows <= 0) return;
        const sp = st.spots[st.n], x = (ev[2] | 0) / 10, y = (ev[3] | 0) / 10, a = +ev[4] || 0;
        const ad = Math.abs((((a - sp.a) % 360) + 540) % 360 - 180), e = Math.hypot(Math.hypot(x - sp.x, y - sp.y) / 3.2, ad / 18) / st.tol;
        const k = e <= 1 ? 2 : e <= 2.6 ? 1 : 0;
        st.pts += k; st.blows--; st.last = { k, x, y }; if (k === 2 && st.n < 2) st.n++;
        if (st.blows <= 0) end(st, R.smash.q(st));
      },
      q: (st) => (st.pts >= 3 ? Math.min(1, 0.5 + (st.pts - 3) / 6) : st.pts / 6),
      say: (st) => (st.q >= 0.9 ? "Clean blows!" : st.q >= 0.5 ? "It gives way." : "Not enough cracks."),
    },
    sneak: {
      make(st, r) {
        st.C = 8; st.x = 0; st.y = 1; st.beat = 0; st.det = 0;
        st.maxDet = (st.d >= 0.7 ? 1 : 2) + (st.ease >= 0.3 ? 1 : 0);
        const pat = [[0, 1, 2, 1], [0, 2, 1, 2], [2, 1, 0, 1], [1, 0, 1, 2]][Math.floor(r() * 4)];
        st.looks = Array.from({ length: 80 }, (_, i) => (st.d < 0.4 && i % 5 === 4 ? -1 : pat[i % pat.length]));   // -1: it looks away
        st.dark = []; for (let c = 2; c < st.C - 1; c++) if (r() < 0.32 - 0.12 * st.d + 0.15 * st.ease) st.dark.push(c * 3 + Math.floor(r() * 3));
        st.ahead = 2 + (st.ease > 0 ? 1 : 0);
        st.opt = R.sneak.opt(st);
        st.budget = st.opt + Math.round(2 + 4 * (1 - st.d) + 3 * st.ease + 2 * ((st.tm || 1) - 1));
      },
      lit: (st, x, y, beat) => x >= 2 && st.looks[beat % st.looks.length] === y && !st.dark.includes(x * 3 + y),
      opt(st) {
        const seen = new Set(), q = [[0, 1, 0]];
        while (q.length && seen.size < BFS_CAP * 2) {
          const [x, y, t] = q.shift(); if (x >= st.C - 1) return t;
          for (const [nx, ny] of [[x + 1, y], [x, y - 1], [x, y + 1], [x, y]]) { if (ny < 0 || ny > 2) continue; const k = nx + "|" + ny + "|" + ((t + 1) % st.looks.length); if (seen.has(k) || R.sneak.lit(st, nx, ny, t + 1)) continue; seen.add(k); q.push([nx, ny, t + 1]); }
        }
        return st.C + 6;
      },
      input(st, ev) {
        const k = ev[1]; if (!/^[rudw]$/.test(k)) return;
        if (k === "r") st.x++; else if (k === "u") st.y = Math.max(0, st.y - 1); else if (k === "d") st.y = Math.min(2, st.y + 1);
        st.beat++;
        if (R.sneak.lit(st, st.x, st.y, st.beat)) st.det++;
        if (st.det >= st.maxDet) return end(st, Math.min(0.45, 0.25 + 0.2 * st.x / (st.C - 1)));
        if (st.x >= st.C - 1) return end(st, clamp(1 - 0.3 * st.det - 0.04 * Math.max(0, st.beat - st.opt), 0.5, 1));
        if (st.beat >= st.budget) return end(st, 0.3 * st.x / (st.C - 1));
      },
      say: (st) => (st.q >= 0.5 ? "Past it, unseen." : st.det >= st.maxDet ? "Spotted!" : "Too slow: it notices you."),
    },
    flee: {
      make(st, r) {
        st.start = [10, 50]; st.door = [150, 30 + r() * 40]; st.obs = [];
        const n = 4 + Math.round(3 * st.d);
        for (let i = 0, t = 0; st.obs.length < n && t < 300; t++) { const o = [32 + r() * 96, 12 + r() * 76, 6 + r() * 5]; if (Math.hypot(o[0] - st.start[0], o[1] - st.start[1]) < o[2] + 8 || Math.hypot(o[0] - st.door[0], o[1] - st.door[1]) < o[2] + 8 || st.obs.some((p) => Math.hypot(p[0] - o[0], p[1] - o[1]) < p[2] + o[2] + 6)) continue; st.obs.push(o.map((v) => Math.round(v * 10) / 10)); i++; }
        st.opt = R.flee.optLen(st); st.trips = 0; st.len = 0;
        st.slack = 0.03 + 0.12 * (1 - st.d) + 0.12 * st.ease + 0.05 * ((st.tm || 1) - 1);
      },
      /* the shortest clear way (grid search round the obstacles, then smoothed by line of sight) */
      optLen(st) { const p = R.flee.route(st); let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return Math.round(L * 10) / 10; },
      /* the shortest clear way: a grid search round the obstacles, then pulled straight where nothing is in the way */
      route(st) {
        const S = 4, W = 41, H = 26, idx = (x, y) => y * W + x, free = (x, y) => !st.obs.some((o) => Math.hypot(x * S - o[0], y * S - o[1]) < o[2] + 1.5);
        const D = new Array(W * H).fill(Infinity), P = new Array(W * H).fill(-1), sx = Math.round(st.start[0] / S), sy = Math.round(st.start[1] / S), tx = Math.round(st.door[0] / S), ty = Math.round(st.door[1] / S);
        D[idx(sx, sy)] = 0; const q = [[sx, sy]];
        while (q.length) { let bi = 0; for (let i = 1; i < q.length; i++) if (D[idx(q[i][0], q[i][1])] < D[idx(q[bi][0], q[bi][1])]) bi = i; const [x, y] = q.splice(bi, 1)[0]; if (x === tx && y === ty) break;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || !free(nx, ny)) continue; const nd = D[idx(x, y)] + Math.hypot(dx, dy) * S; if (nd < D[idx(nx, ny)]) { if (D[idx(nx, ny)] === Infinity) q.push([nx, ny]); D[idx(nx, ny)] = nd; P[idx(nx, ny)] = idx(x, y); } } }
        const cells = []; for (let v = idx(tx, ty); v >= 0; v = P[v]) cells.unshift([(v % W) * S, Math.floor(v / W) * S]);
        if (cells.length < 2) return [st.start.slice(), st.door.slice()];
        cells[0] = st.start.slice(); cells[cells.length - 1] = st.door.slice();
        const clear = (a, b) => { for (let t = 0; t <= 1; t += 0.05) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (st.obs.some((o) => Math.hypot(p[0] - o[0], p[1] - o[1]) < o[2] + 1)) return false; } return true; };
        const out = [cells[0]]; let i = 0;
        while (i < cells.length - 1) { let j = cells.length - 1; while (j > i + 1 && !clear(cells[i], cells[j])) j--; out.push(cells[j]); i = j; }
        return out;
      },
      /* ev: [tick, "p", x0, y0, x1, y1, ...] (the whole drawn line, in tenths) */
      input(st, ev) {
        if (ev[1] !== "p") return;
        const pts = []; for (let i = 2; i + 1 < ev.length; i += 2) pts.push([(ev[i] | 0) / 10, (ev[i + 1] | 0) / 10]);
        if (pts.length < 2) return;
        let L = 0, inside = false; st.trips = 0;
        for (let i = 1; i < pts.length; i++) {
          L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          const hit = st.obs.some((o) => Math.hypot(pts[i][0] - o[0], pts[i][1] - o[1]) < o[2]);
          if (hit && !inside) st.trips++; inside = hit;
        }
        st.len = Math.round(L * 10) / 10;
        const start = Math.hypot(pts[0][0] - st.start[0], pts[0][1] - st.start[1]), reach = Math.hypot(pts[pts.length - 1][0] - st.door[0], pts[pts.length - 1][1] - st.door[1]);
        if (start > 12 || reach > 10) return end(st, 0.2, "s");
        const over = Math.max(0, L / st.opt - 1);
        end(st, clamp(1 - 0.5 * over / st.slack - 0.3 * st.trips, 0, 1));
      },
      say: (st) => (st.q >= 0.5 ? "You got away!" : st.fl === "s" ? "You ran the wrong way." : st.trips ? "You stumble into the furniture. It catches up." : "Too far round: it catches up."),
    },
    search: {
      make(st, r) {
        st.W = 6; st.H = 4; st.dug = []; st.info = {};
        const cells = Array.from({ length: 24 }, (_, i) => i).sort(() => r() - 0.5);
        st.items = cells.slice(0, 3).map((i) => ({ i, kind: ["coin", "coin", "flask"][cells.indexOf(i)], found: false }));
        st.nest = r() < 0.3 + 0.15 * st.d ? cells[3] : -1; st.woke = false;
        st.rad = st.ease >= 0.3 ? 2 : 1;   // Keen Searcher: two more digs
        st.digs = Math.floor(8.6 - 5 * st.d) + (st.rad > 1 ? 2 : 0) + ((st.tm || 1) > 1 ? 1 : 0);
      },
      near: (st, i, j) => i !== j && Math.abs((i % st.W) - (j % st.W)) <= 1 && Math.abs(Math.floor(i / st.W) - Math.floor(j / st.W)) <= 1,
      input(st, ev) {
        if (ev[1] !== "m") return;
        const cx = ev[2] | 0, cy = ev[3] | 0; if (cx < 0 || cy < 0 || cx >= st.W || cy >= st.H) return;
        const i = cy * st.W + cx; if (st.dug.includes(i)) return;
        st.dug.push(i); st.digs--;
        if (i === st.nest) { st.woke = true; return end(st, R.search.q(st) * 0.6, "n"); }
        const it = st.items.find((x) => x.i === i); if (it) it.found = true;
        st.info[i] = { n: st.items.filter((x) => R.search.near(st, i, x.i)).length, rustle: st.nest >= 0 && R.search.near(st, i, st.nest) };
        if (st.items.every((x) => x.found)) return end(st, 1);
        if (st.digs <= 0) end(st, R.search.q(st));
      },
      q: (st) => st.items.filter((it) => it.found).length / st.items.length,
      say: (st) => (st.woke ? "Something in the nest bites!" : `Found ${st.items.filter((i) => i.found).length} of ${st.items.length}.`),
    },
  };
  function end(st, q, fl = "") { if (st.over) return; st.over = true; st.q = Math.round(clamp(q, 0, 1) * 1000) / 1000; st.fl = fl; st.endTick = st.tick; }
  function make(kind, seed, o = {}) {
    const r = rng(seed);
    const st = { kind, seed, d: clamp(+o.d || 0, 0, 1), ease: clamp(+o.ease || 0, 0, 0.6), hl: o.hl ? 1 : 0, tm: clamp(+o.tm || 1, 1, 2), tick: 0, over: false, q: 0, fl: "", ev: [] };
    Object.defineProperty(st, "r", { value: r, enumerable: false });
    R[kind].make(st, r);
    return st;
  }
  /* ev: [tick, key, a, b, ...]: one move. Applied at the start of its tick (before that tick's step). */
  function input(st, ev) { if (st.over) return; st.ev.push(ev); R[st.kind].input(st, ev, st.r); }
  /* a step: nothing happens by itself any more (puzzles wait for you); the tick only numbers the moves */
  function step(st) { if (st.over) return; st.tick++; }
  /* advance st to tick `to`, feeding events (sorted by tick) from list starting at index st._ei */
  function advance(st, events, to) {
    st._ei = st._ei || 0;
    while (!st.over && st.tick < to) {
      while (st._ei < events.length && events[st._ei][0] <= st.tick) { input(st, events[st._ei++]); if (st.over) return st; }
      step(st);
    }
    return st;
  }
  function replay(kind, seed, o, events, maxTicks = 1e6) { const st = make(kind, seed, o), ev = events || []; return advance(st, ev, Math.min(maxTicks, ev.length ? ev[ev.length - 1][0] + 1 : 0)); }
  const choiceOf = (st) => `${st.kind}@${st.q.toFixed(3)}${st.fl || ""}`;
  const say = (st) => R[st.kind].say(st);

  // ====================================================================== the model player (balance sims, tests, the core's sim)
  /* moves a player of skill 0..1 makes on this puzzle (pure, from rnd): [[key, a, b, ...], ...] */
  const SIM = {
    dash(st, skill, rnd) {
      const out = [], s = make("dash", st.seed, st), k = 1.1 - skill;
      for (let n = 0; n < 60 && !s.over; n++) {
        const goSafe = !(s.x + 1 < s.N && R.dash.hitAt(s, s.x + 1, s.beat + 1)), staySafe = !R.dash.hitAt(s, s.x, s.beat + 1) || s.x === 0;
        let m = goSafe ? "s" : staySafe ? "w" : "s";
        if (rnd() < 0.32 * k) m = m === "s" ? "w" : "s";   // misread a dial
        out.push([m]); input(s, [s.tick, m]); step(s);
      }
      return out;
    },
    trigger(st, skill, rnd) {
      const out = [], s = make("trigger", st.seed, st), k = 1.1 - skill;
      for (let n = 0; n < 20 && !s.over; n++) {
        const cand = []; for (let i = 0; i < 20; i++) if (!s.marks.includes(i) && s.marks.every((m) => { const d = Math.abs((i % 5) - (m % 5)) + Math.abs(Math.floor(i / 5) - Math.floor(m / 5)); return s.clue[m] === 9 ? d > 2 : d === s.clue[m]; })) cand.push(i);
        let pick;
        if (rnd() < 0.6 * k || !cand.length) { const free = Array.from({ length: 20 }, (_, i) => i).filter((i) => !s.marks.includes(i)); pick = free[Math.floor(rnd() * free.length)]; }
        else if (cand.length > 2 && rnd() < skill) {   // a sharp player probes where the answer splits the candidates best
          const clue = (i, p) => { const d = Math.abs((i % 5) - (p % 5)) + Math.abs(Math.floor(i / 5) - Math.floor(p / 5)); return s.coarse && d > 2 ? 9 : d; };
          let bv = Infinity; pick = cand[0];
          for (let i = 0; i < 20; i++) { if (s.marks.includes(i)) continue; const b = {}; for (const p of cand) { const k = p === i ? "hit" : clue(i, p); b[k] = (b[k] || 0) + 1; } const v = Math.max(...Object.entries(b).filter(([k]) => k !== "hit").map(([, n]) => n), 0) - (cand.includes(i) ? 0.5 : 0); if (v < bv) { bv = v; pick = i; } }
        } else pick = cand[Math.floor(rnd() * cand.length)];
        out.push(["tap", pick]); input(s, [s.tick, "tap", pick]); step(s);
      }
      return out;
    },
    smash(st, skill, rnd) {
      const out = [], s = make("smash", st.seed, st), k = 1.15 - skill, g = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };
      while (!s.over) { const sp = s.spots[s.n], ev = ["hit", Math.round((sp.x + g() * 3.4 * k) * 10), Math.round((sp.y + g() * 3.4 * k) * 10), Math.round(sp.a + g() * 19 * k)]; out.push(ev); input(s, [s.tick, ...ev]); step(s); }
      return out;
    },
    sneak(st, skill, rnd) {
      const out = [], s = make("sneak", st.seed, st), k = 1.1 - skill;
      for (let n = 0; n < 60 && !s.over; n++) {
        const t = s.beat + 1, opts = [["r", s.x + 1, s.y], ["u", s.x, Math.max(0, s.y - 1)], ["d", s.x, Math.min(2, s.y + 1)], ["w", s.x, s.y]];
        let m = opts.find(([, x, y]) => !R.sneak.lit(s, x, y, t)) || opts[0];
        if (rnd() < 0.34 * k) m = opts[Math.floor(rnd() * 4)];
        out.push([m[0]]); input(s, [s.tick, m[0]]); step(s);
      }
      return out;
    },
    flee(st, skill, rnd) {
      const s = make("flee", st.seed, st), k = 1.15 - skill, path = R.flee.route(s), g = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };
      const fine = []; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let j = 0; j < n; j++) fine.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } fine.push(path[path.length - 1]);
      let wx = 0, wy = 0; const pts = fine.map((p, i) => { wx = wx * 0.85 + g() * 2.4 * k; wy = wy * 0.85 + g() * 2.4 * k; return i === 0 || i === fine.length - 1 ? p : [p[0] + wx, p[1] + wy]; });
      return [["p", ...pts.flatMap((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)])]];
    },
    search(st, skill, rnd) {
      const out = [], s = make("search", st.seed, st), k = 1.1 - skill;
      for (let n = 0; n < 30 && !s.over; n++) {
        const free = Array.from({ length: 24 }, (_, i) => i).filter((i) => !s.dug.includes(i));
        // how likely each spot hides a cache, from the dug spots' counts (all 3-sets of hidden spots that fit them)
        const w = new Array(24).fill(0), known = s.items.filter((x) => x.found).map((x) => x.i), left = 3 - known.length, rust = Object.entries(s.info).filter(([, v]) => v.rustle).map(([i]) => +i);
        const pool = free;
        if (left > 0) for (let a = 0; a < pool.length; a++) for (let b = left > 1 ? a + 1 : a; b < (left > 1 ? pool.length : a + 1); b++) for (let c = left > 2 ? b + 1 : b; c < (left > 2 ? pool.length : b + 1); c++) {
          const set = [pool[a], left > 1 ? pool[b] : null, left > 2 ? pool[c] : null].filter((x) => x != null);
          const all = set.concat(known); if (Object.entries(s.info).every(([i, v]) => all.filter((j) => R.search.near(s, +i, j)).length === v.n)) for (const j of set) w[j]++;
        }
        let pick = free.slice().sort((a, b) => w[b] - w[a] || (rust.some((r) => R.search.near(s, r, a)) ? 1 : 0) - (rust.some((r) => R.search.near(s, r, b)) ? 1 : 0))[0];
        if (rnd() < 0.4 * k) pick = free[Math.floor(rnd() * free.length)];
        const ev = ["m", pick % 6, Math.floor(pick / 6)]; out.push(ev); input(s, [s.tick, ...ev]); step(s);
      }
      return out;
    },
  };
  /* play the model player through: the finished state */
  function simPlay(kind, seed, o, skill, rnd) { const st = make(kind, seed, o), moves = SIM[kind](st, skill, rnd); return replay(kind, seed, o, moves.map((m, i) => [i, ...m])); }

  /* how hard a game is for this hero: from the old dice odds, eased by the game's perk */
  function optsFor(s, kind) {
    const ch = typeof DUNGEONS !== "undefined" && DUNGEONS.odds ? DUNGEONS.odds(s, kind) : 0.5;
    const ease = typeof PFX !== "undefined" ? Math.min(0.6, PFX.num(s, PERK[kind]) || 0) : 0;
    const tm = typeof A11Y !== "undefined" && A11Y.timingEase ? Math.round(A11Y.timingEase() * 100) / 100 : 1;   // Easy timing
    return { d: Math.round(clamp(1 - ch, 0.05, 0.95) * 100) / 100, ease: Math.round(ease * 100) / 100, hl: kind === "trigger" && typeof G !== "undefined" && G.P(s, "light_foot") ? 1 : 0, ...(tm > 1 ? { tm } : {}) };
  }
  function handles(s, c) {
    const r = s?.dungeon?.room;
    if (!wants() || !r || !KINDS.includes(c)) return false;
    if (c === "search") return r.type === "rest";
    if (c === "dash" || c === "trigger") return r.type === "trap";
    if (c === "smash") return r.type === "treasure";
    return !!r.enemy && r.type !== "boss";
  }

  // ====================================================================== drawing
  const PAL = {
    ink: { bg: "#1d1a16", floor: "#3b3329", stone: "#4d4335", line: "#100c08", ink: "#e9dcc0", gold: "#d6b25e", red: "#c4572e", shade: "rgba(0,0,0,.55)", hero: "#d9c9a3", foe: "#8a3a2a" },
  };
  /* canvas: 300×200 logical */
  function prep(cv) {
    const w = 300, h = 200;
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    const g = cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true;
    return { g, C: PAL.ink };
  }
  function figure(g, C, x, y, s, col) {   // a little hooded figure (hero or foe)
    g.fillStyle = col; g.strokeStyle = C.line; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - 7 * s, y); g.quadraticCurveTo(x - 6 * s, y - 20 * s, x, y - 24 * s); g.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 7 * s, y); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(x, y - 27 * s, 5 * s, 0, 7); g.fill(); g.stroke();
  }
  function frame(g, C) {
    g.fillStyle = C.bg; g.fillRect(0, 0, 300, 200);
    { const v = g.createRadialGradient(150, 100, 40, 150, 100, 190); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = v; g.fillRect(0, 0, 300, 200); }
  }

  // ---- the puzzles in ink (SVG, 160×100): the player's screen and the watchers' copy draw the same picture
  const F1 = (v) => (+v).toFixed(1);
  const fig = (x, y, s, cls) => `<g class="dgv-fig ${cls}" transform="translate(${F1(x)} ${F1(y)}) scale(${s})"><path d="M-4 0Q-3.5 -11 0 -13Q3.5 -11 4 0Z"/><circle cy="-15" r="2.8"/></g>`;
  const SVG = {
    dash(st) {
      const cw = 140 / st.N, X = (x) => 12 + x * cw + cw / 2;
      let h = `<rect class="dgv-floor" x="10" y="56" width="${F1(140 + 4)}" height="22"/><rect class="dgv-door" x="${F1(12 + st.N * cw - 2)}" y="44" width="8" height="34"/>`;
      for (let x = 0; x < st.N; x++) h += `<rect class="dgv-cell${x === st.x ? " me" : ""}" x="${F1(12 + x * cw)}" y="58" width="${F1(cw - 1)}" height="18"/>`;
      for (const b of st.blades) {
        const dn = R.dash.down(b, st.beat), nx = R.dash.down(b, st.beat + 1), cx = X(b.x);
        const ang = dn ? 0 : ((st.beat + b.ph) % b.P) * (180 / b.P) - 90 > 0 ? 34 : -34;
        h += `<g class="dgv-blade${dn ? " down" : ""}${nx ? " next" : ""}"><path class="arm" d="M${F1(cx)} 6L${F1(cx + Math.sin((ang * Math.PI) / 180) * 44)} ${F1(6 + Math.cos((ang * Math.PI) / 180) * 44)}"/><path class="edge" d="M${F1(cx - 9)} 52Q${F1(cx)} ${dn ? 64 : 58} ${F1(cx + 9)} 52Z" transform="rotate(${-ang} ${F1(cx)} 6)"/>`
          + `<g class="dial" transform="translate(${F1(cx)} 90)">${Array.from({ length: b.P }, (_, i) => { const a = -90 + (i * 360) / b.P, k = (b.P - ((st.beat + b.ph) % b.P)) % b.P === i; return `<circle cx="${F1(Math.cos((a * Math.PI) / 180) * 4.5)}" cy="${F1(Math.sin((a * Math.PI) / 180) * 4.5)}" r="${i === 0 ? 1.5 : 1}" class="${i === 0 ? "z" : ""}${k ? " now" : ""}"/>`; }).join("")}</g></g>`;
        for (let a = 1; a <= st.ahead; a++) if (R.dash.down(b, st.beat + a)) h += `<text class="dgv-warn" x="${F1(cx)}" y="${F1(54 - a * 6)}">${a === 1 ? "!" : a}</text>`;
      }
      h += fig(X(Math.min(st.x, st.N - 1)) - (st.x >= st.N ? -cw : 0), 74, 0.9, st.lastHit === st.beat ? "hurt" : "me");
      h += `<text class="dgv-info" x="12" y="98">${esc(LX(`Beats ${st.beat}/${st.budget}`))} · ${esc(LX(`Hits ${st.hits}`))}</text>`;
      return h;
    },
    trigger(st) {
      let h = "";
      for (let i = 0; i < 20; i++) {
        const x = 20 + (i % 5) * 24, y = 8 + Math.floor(i / 5) * 20, cl = st.clue[i];
        h += `<g class="dgv-tile${st.marks.includes(i) ? " probed" : ""}${st.over && i === st.plate ? " plate" : ""}${st.hl && i === st.plate ? " sunk" : ""}" data-i="${i}"><rect x="${x}" y="${y}" width="22" height="18" rx="1.5"/><path class="crack" d="M${x + 4 + (i * 7) % 10} ${y + 3}l3 6 -2 5"/>${cl != null ? `<text x="${x + 11}" y="${y + 12}">${cl === 9 ? "far" : cl}</text>` : ""}</g>`;
      }
      return h + `<text class="dgv-info" x="20" y="97">${esc(LX(`Wrong probes left: ${Math.max(0, st.maxWrong - st.wrong)}`))}</text>`;
    },
    smash(st) {
      const sp = st.spots[Math.min(st.n, 2)];
      let h = `<rect class="dgv-chest" x="44" y="34" width="76" height="40" rx="3"/><rect class="dgv-lid" x="40" y="24" width="84" height="14" rx="4"/><rect class="dgv-hasp" x="78" y="34" width="8" height="10"/>`;
      if (!st.over) { const a = (sp.a * Math.PI) / 180, e = [sp.x + Math.cos(a) * 12, sp.y + Math.sin(a) * 12]; h += `<path class="dgv-seam" d="M${F1(sp.x - Math.sin(a) * 1.5)} ${F1(sp.y + Math.cos(a) * 1.5)}L${F1(e[0])} ${F1(e[1])}L${F1(sp.x + Math.sin(a) * 1.5)} ${F1(sp.y - Math.cos(a) * 1.5)}"/><circle class="dgv-mouth" cx="${F1(sp.x)}" cy="${F1(sp.y)}" r="1.2"/>`; }
      for (let i = 0; i < Math.min(8, st.pts); i++) { const a = 50 + ((i * 37) % 64), b = 40 + ((i * 23) % 28); h += `<path class="dgv-crk" d="M${a} ${b}l6 5 -3 7"/>`; }
      if (st.last) h += `<text class="dgv-pop k${st.last.k}" x="${F1(st.last.x)}" y="${F1(st.last.y - 6)}">${esc(LX(st.last.k === 2 ? "CRACK!" : st.last.k ? "thud" : "clang"))}</text>`;
      return h + `<text class="dgv-info" x="44" y="90">${esc(LX(`Blows left ${st.blows}`))}</text>`;
    },
    sneak(st) {
      const cw = 140 / st.C, X = (x) => 12 + x * cw, Y = (y) => 22 + y * 20;
      let h = `<rect class="dgv-door" x="${F1(X(st.C - 1))}" y="20" width="${F1(cw)}" height="62"/>`;
      const look = st.looks[st.beat % st.looks.length];
      for (let x = 0; x < st.C - 1; x++) for (let y = 0; y < 3; y++) h += `<rect class="dgv-cell${st.dark.includes(x * 3 + y) ? " dark" : ""}${R.sneak.lit(st, x, y, st.beat) ? " lit" : ""}" x="${F1(X(x))}" y="${Y(y)}" width="${F1(cw - 1)}" height="19"/>`;
      h += fig(152, 18, 0.9, "foe") + (look >= 0 ? `<path class="dgv-beam" d="M150 10L${F1(X(2))} ${Y(look)}L${F1(X(2))} ${Y(look) + 19}Z"/>` : "");
      h += `<g class="dgv-next">${Array.from({ length: st.ahead }, (_, a) => { const l = st.looks[(st.beat + 1 + a) % st.looks.length]; return `<g transform="translate(${16 + a * 12} 8)"><rect width="10" height="10" rx="2"/>${l >= 0 ? `<rect class="ln" x="2" y="${1 + l * 3}" width="6" height="2"/>` : `<path d="M2 5h6"/>`}<text x="5" y="16">${a + 1}</text></g>`; }).join("")}</g>`;
      h += fig(X(st.x) + cw / 2, Y(st.y) + 17, 0.75, "me");
      return h + `<text class="dgv-info" x="70" y="96">${esc(LX(`Noticed ${st.det}/${st.maxDet}`))} · ${esc(LX(`Beats ${st.beat}/${st.budget}`))}</text>`;
    },
    flee(st, extra) {
      let h = `<rect class="dgv-floor2" x="2" y="2" width="156" height="96" rx="3"/><rect class="dgv-door" x="${F1(st.door[0] - 3)}" y="${F1(st.door[1] - 8)}" width="8" height="16"/>`;
      h += st.obs.map((o, i) => (i % 2 ? `<circle class="dgv-obs" cx="${o[0]}" cy="${o[1]}" r="${o[2]}"/>` : `<rect class="dgv-obs" x="${F1(o[0] - o[2])}" y="${F1(o[1] - o[2] * 0.7)}" width="${F1(o[2] * 2)}" height="${F1(o[2] * 1.4)}" rx="1.5"/>`)).join("");
      h += fig(st.start[0], st.start[1] + 6, 0.8, "me") + fig(st.start[0] - 6, st.start[1] + 8, 0.95, "foe");
      const ev = st.ev.find((e) => e[1] === "p"), pts = extra || (ev ? (() => { const p = []; for (let i = 2; i + 1 < ev.length; i += 2) p.push([ev[i] / 10, ev[i + 1] / 10]); return p; })() : null);
      if (pts && pts.length > 1) h += `<path class="dgv-run" d="M${pts.map((p) => F1(p[0]) + " " + F1(p[1])).join(" L")}"/>`;
      return h;
    },
    search(st) {
      let h = "";
      for (let i = 0; i < 24; i++) {
        const x = 14 + (i % 6) * 22, y = 6 + Math.floor(i / 6) * 20, dug = st.dug.includes(i), it = st.items.find((t) => t.i === i), inf = st.info[i];
        h += `<g class="dgv-rub${dug ? " dug" : ""}" data-i="${i}"><rect x="${x}" y="${y}" width="20" height="18" rx="2"/>`
          + (dug ? (it ? (it.kind === "flask" ? `<path class="dgv-find" d="M${x + 8} ${y + 4}h4v3l3 6q0 3 -3 3h-4q-3 0 -3 -3l3 -6z"/>` : `<circle class="dgv-find" cx="${x + 10}" cy="${y + 9}" r="4"/><circle class="dgv-find in" cx="${x + 10}" cy="${y + 9}" r="2"/>`) : i === st.nest ? `<path class="dgv-nest" d="M${x + 10} ${y + 3}l1.6 4 4.4 .4 -3.4 2.8 1.2 4.3 -3.8 -2.4 -3.8 2.4 1.2 -4.3 -3.4 -2.8 4.4 -.4z"/>` : `<text x="${x + 10}" y="${y + 12}">${inf ? inf.n : ""}</text>${inf && inf.rustle ? `<path class="dgv-rustle" d="M${x + 3} ${y + 15}q2 -3 4 0t4 0"/>` : ""}`) : `<path class="pile" d="M${x + 3} ${y + 15}q7 -10 14 0"/>`) + `</g>`;
      }
      return h + `<text class="dgv-info" x="14" y="97">${esc(LX(`Digs left ${st.digs}`))} · ${esc(LX(`Found ${st.items.filter((i) => i.found).length}/3`))}</text>`;
    },
  };
  const svgOf = (st, extra) => `<rect class="dgv-bg" x="0" y="0" width="160" height="100"/>` + SVG[st.kind](st, extra);
  const D = {
    // ---- mirrors of the other mini-games (watch-only)
    lock(g, m, C) {
      if (typeof LOCKGAME !== "undefined") return LOCKGAME.drawWatch(g, m, 300, 200);   // the painted lock (lockgame.js)
      const cx = 150, cy = 100;
      g.fillStyle = "#6b5530"; g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 3; g.stroke();
      g.save(); g.translate(cx, cy); g.rotate((m.rot || 0) * Math.PI / 2); g.fillStyle = "#8a7448"; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill(); g.fillStyle = "#120e09"; g.fillRect(-4, -12, 8, 24); g.restore();
      const phi = Math.PI + ((m.angle || 90) / 180) * Math.PI;
      g.strokeStyle = "#d9dde0"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + Math.cos(phi) * 100, cy + Math.sin(phi) * 100); g.stroke();
      g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(20, 186, 260, 5); g.fillStyle = C.red; g.fillRect(20, 186, 260 * clamp((m.strain || 0) / 0.5, 0, 1), 5);
      g.fillStyle = C.ink; g.font = "12px sans-serif"; g.fillText(LX(m.unb ? "Unbreakable pick" : `Picks left: ${m.picks ?? "?"}`), 10, 18);
    },
    ring(g, m, C) {
      const rings = m.rings || [], n = rings.length || 3;
      rings.forEach((ring, i) => {
        const x = 300 / (n + 1) * (i + 1), y = 100, tok = ring[(m.idx || [])[i] || 0] || "?";
        g.fillStyle = C.stone; g.strokeStyle = C.gold; g.lineWidth = 3;
        g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); g.stroke();
        g.fillStyle = C.ink; g.font = "28px GameIcons, sans-serif"; g.textAlign = "center"; g.fillText((typeof EXPLORE !== "undefined" && EXPLORE.SYM?.[tok]) || "◆", x, y + 6); g.font = "12px sans-serif"; g.fillText(tok, x, y + 54); g.textAlign = "left";
      });
    },
  };
  /* draw a puzzle into an element (an <svg> with viewBox 0 0 160 100) */
  function draw(el, st) { if (el && st && SVG[st.kind]) el.innerHTML = svgOf(st); }
  function drawMirror(cv, kind, m) { const { g, C } = prep(cv); frame(g, C); D[kind](g, m || {}, C); }

  // ====================================================================== streaming to the party ("dgame" collection)
  let ctx = null, out = null, mirrorT = null, mirrorCur = null;
  const LC = () => (typeof LIVECURSOR !== "undefined" ? LIVECURSOR : null);
  const chan = (gid) => "dg-" + gid;
  const me = () => ctx?.S?.();
  function streaming() {
    const s = me(), p = ctx?.party?.();
    return !!(ctx && ctx.Store?.online && s?.dungeon && p && p.leader === s.id && (p.members || []).length > 1);
  }
  function streamStart(base) {
    out = null;
    if (!streaming()) return;
    const s = me();
    out = { id: "dg-" + s.id, last: 0, doc: { ...base, gid: `${s.id.slice(-6)}-${Date.now().toString(36)}`, by: s.id, byName: s.name, place: s.dungeon.place, run: s.dungeon.run || null, at: Date.now(), tick: 0, ev: [], done: false, text: "" } };
    push(true);
  }
  function push(force) {
    if (!out || !ctx) return;
    const now = Date.now();
    if (!force && now - out.last < 300) return;
    out.last = now; out.doc.at = now;
    try { ctx.Store.put("dgame", out.id, { ...out.doc, ev: out.doc.ev.slice() }); } catch (e) { console.warn(e); }
  }
  /* the leader's room result: shown to the watchers under the game */
  function result(r) {
    if (!out || !r) return;
    if (!out.doc.done && !out.doc.mirror) return;
    out.doc.text = String(r.text || "").slice(0, 400); out.doc.died = !!r.died;
    push(true);
    if (!out.doc.mirror) out = null;
  }
  /* lockpicking (IMM.lock) and the pillar/claw rings (EXPLORE.game): send what's on screen a few times a second */
  function mirror(kind) {
    clearInterval(mirrorT);
    streamStart({ kind, mirror: true, m: null, title: kind === "lock" ? "Picking the lock" : "The rings" });
    if (!out) return;
    let gone = 0;
    if (mirrorCur) mirrorCur();
    const target = DOM ? document.querySelector(kind === "lock" ? "#lpc" : "#xgame") : null;
    mirrorCur = LC() && target ? LC().send(target, chan(out.doc.gid)) : null;
    const stopCur = () => { if (mirrorCur) { mirrorCur(); mirrorCur = null; } };
    mirrorT = setInterval(() => {
      if (!out) { stopCur(); return clearInterval(mirrorT); }
      let m = null;
      if (kind === "lock" && typeof IMM !== "undefined" && IMM.lock) { const L = IMM.lock; m = { angle: Math.round(L.angle), rot: Math.round(L.rot * 100) / 100, strain: Math.round(L.strain * 100) / 100, picks: L.picks, unb: !!L.unbreakable, face: L.face }; }
      if (kind === "ring" && typeof EXPLORE !== "undefined" && EXPLORE.game) { const x = EXPLORE.game; m = { rings: x.rings, idx: x.idx.slice(), claw: !!x.claw }; }
      if (m) { gone = 0; out.doc.m = m; push(); return; }
      if (++gone >= 2) { out.doc.done = true; push(true); clearInterval(mirrorT); stopCur(); setTimeout(() => { if (out?.doc.mirror) out = null; }, 4000); }
    }, 200);
  }

  // ====================================================================== the leader's game screen (the shared mini-game core)
  /* one core game per puzzle: setup makes the puzzle from the seed, the answer is the list of moves, the score is the
     replay's quality. The core gives the ink stage, the ghost-hand lesson, Auto (an average result, 0.5: a narrow pass),
     sounds, haptics, Reduce motion and the PC / phone switch. */
  const HINT = {
    pc: { dash: "D / → step · Space wait", trigger: "Click a stone to probe it", smash: "Q / E turn · click to strike", sneak: "W / S change lane · D forward · Space wait", flee: "Draw with the mouse, or click turns and press Enter", search: "Click a pile to dig it" },
    touch: { dash: "Tap Step or Wait (or swipe right)", trigger: "Tap a stone to probe it", smash: "Swipe into the seam, along it", sneak: "Swipe up, down or right; tap yourself to wait", flee: "Draw your way to the door", search: "Tap a pile to dig it" },
  };
  const DEFS = {};
  const defOf = (kind) => DEFS[kind] || (typeof MGCORE === "undefined" ? null : (DEFS[kind] = MGCORE.define({
    id: "dg-" + kind, tip: INFO[kind].hint,
    setup: (ctx) => ({ kind, seed: ctx.g.seed, o: ctx.g.o, st: make(kind, ctx.g.seed, ctx.g.o), vb: [0, 0, 160, 100] }),
    score: (pz, ans) => { const st = replay(kind, pz.seed, pz.o, (ans && ans.ev) || []); return { score: st.over ? st.q : 0, parts: { q: st.q, fl: st.fl } }; },
    sim: (pz, skill, rnd) => ({ ev: SIM[kind](pz.st, skill, rnd).map((m, i) => [i, ...m]) }),
    demo: (pz, pc) => demoOf(kind, pz.st, pc),
    view: (api, pz) => dgView(api, pz, false),
    viewPC: (api, pz) => dgView(api, pz, true),
  })));
  function demoOf(kind, st, pc) {
    const line = { dash: "Step when the next blade's dial isn't on its mark", trigger: "Probe a stone: the number is paces to the plate", smash: "Swipe into the seam's mouth, along it", sneak: "Move out of the lantern's next lane", flee: "Draw your way round the furniture to the door", search: "Dig: the numbers count the caches next door" }[kind];
    if (kind === "dash") return { taps: [[138, 84]], keys: pc ? ["D", "Space"] : [], line };
    if (kind === "trigger") return { taps: [[31, 17]], keys: pc ? ["LMB"] : [], line };
    if (kind === "smash") { const sp = st.spots[0], a = (sp.a * Math.PI) / 180; return { strokes: [[[sp.x - Math.cos(a) * 14, sp.y - Math.sin(a) * 14], [sp.x, sp.y]]], keys: pc ? ["Q", "E", "LMB"] : [], line }; }
    if (kind === "sneak") return { strokes: [[[29, 49], [48, 49]]], keys: pc ? ["W", "S", "D", "Space"] : [], line };
    if (kind === "flee") return { strokes: [R.flee.route(st)], line };
    return { taps: [[47, 35]], line };
  }
  function dgView(api, pz, pc) {
    const st = pz.st, kind = st.kind;
    const paint = (extra) => { api.svg.innerHTML = svgOf(st, extra); api.progress(st.over ? 1 : progressOf(st)); };
    const move = (...m) => {
      if (st.over) return;
      const before = { hits: st.hits, det: st.det, wrong: st.wrong, pts: st.pts, found: st.items ? st.items.filter((x) => x.found).length : 0 };
      input(st, [st.tick, ...m]); step(st);
      if (live && live.st === st && out) { out.doc.ev = st.ev.slice(); out.doc.tick = st.tick; push(true); }
      paint(); feel(before);
      if (st.over) setTimeout(() => api.done({ ev: st.ev.map((e) => e.slice()) }), api.reduced ? 80 : 420);
    };
    const feel = (b) => {
      if (kind === "dash") { if (st.hits > b.hits) api.impact(80, 64, { power: 0.8, kind: "spark", col: [230, 120, 90], sound: "hit", haptic: "poor" }); else api.sfx("mg-tick"); }
      else if (kind === "trigger") { if (st.over && st.q >= 0.5) api.impact(80, 40, { power: 1.1, kind: "spark", sound: "lock-open" }); else if (st.wrong > b.wrong) { api.sfx("mg-tick"); api.haptic("tick"); } if (st.over && st.q < 0.5) api.sfx("trap"); }
      else if (kind === "smash") { const k = st.last ? st.last.k : 0; api.impact(st.last.x, st.last.y, { power: k === 2 ? 1.3 : k ? 0.8 : 0.4, kind: k === 2 ? "spark" : "fleck", sound: k === 2 ? "mg-spark" : k ? "hit-mace" : "clang", haptic: k === 2 ? "clang" : "impact" }); }
      else if (kind === "sneak") { if (st.det > b.det) { api.haptic("poor"); api.sfx("mg-creak"); api.fx.bloom(150, 12, { r: 12, c: [230, 140, 90], a: 0.6 }); } else api.sfx("mg-tick"); }
      else if (kind === "search") { const f = st.items.filter((x) => x.found).length; if (st.woke) api.impact(80, 40, { power: 1, kind: "fleck", col: [200, 90, 80], sound: "hit", haptic: "poor" }); else if (f > b.found) api.impact(80, 40, { power: 1, kind: "mote", sound: "coin" }); else api.sfx("mg-dig"); }
    };
    paint();
    api.setHint(esc(LX(HINT[pc ? "pc" : "touch"][kind])));
    const btn = (label, fn, cls) => (typeof MGGATHER !== "undefined" && MGGATHER.addBtn ? MGGATHER.addBtn(api, LX(label), fn, cls) : null);
    if (kind === "dash") {
      btn("Wait", () => move("w")); btn("Step", () => move("s"), "pri");
      api.pointer({ up(sk) { const sw = MGCORE.swipe(sk); if (sw.len > 6) return move(sw.dir === "R" || sw.dir === "UR" || sw.dir === "DR" ? "s" : "w"); move(sk[0][0] > 80 ? "s" : "w"); } });
      if (pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "D" || k === "Right") move("s"); else move("w"); }, (k) => /^(D|Right|Space|S|Down)$/.test(k));
    } else if (kind === "trigger") {
      api.pointer({ up(sk) { const p = sk[sk.length - 1], cx = Math.floor((p[0] - 20) / 24), cy = Math.floor((p[1] - 8) / 20); if (cx >= 0 && cx < 5 && cy >= 0 && cy < 4) move("tap", cy * 5 + cx); } });
    } else if (kind === "smash") {
      let at = [80, 40], ang = 0;
      const tool = () => { const g = api.svg.querySelector(".dgv-tool"); if (g) g.setAttribute("transform", `translate(${F1(at[0])} ${F1(at[1])}) rotate(${F1(ang)})`); };
      const strike = (p, a) => move("hit", Math.round(p[0] * 10), Math.round(p[1] * 10), Math.round(a));
      if (pc) {
        api.svg.insertAdjacentHTML("beforeend", `<g class="dgv-tool"><path d="M0 0L-5 -2L-5 2Z"/><path d="M-5 0H-20"/></g>`);
        api.pointer({ hover(p) { at = p; tool(); }, wheel(d) { ang = (ang + d * 8 + 360) % 360; tool(); }, up(sk) { const p = sk[sk.length - 1]; if (sk.length > 3 && MGCORE.dist(sk[0], p) > 6) ang = MGCORE.swipe(sk).ang; strike(p, ang); if (!st.over) { api.svg.insertAdjacentHTML("beforeend", `<g class="dgv-tool"><path d="M0 0L-5 -2L-5 2Z"/><path d="M-5 0H-20"/></g>`); tool(); } } });
        api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Q") ang = (ang - 8 + 360) % 360; if (k === "E") ang = (ang + 8) % 360; tool(); if (k === "Space") strike(at, ang); }, (k) => /^(Q|E|Space)$/.test(k));
      } else api.pointer({ up(sk) { if (sk.length < 2 || MGCORE.dist(sk[0], sk[sk.length - 1]) < 4) return; const sw = MGCORE.swipe(sk); strike(sw.to, sw.ang); } });
    } else if (kind === "sneak") {
      api.pointer({ up(sk) { const sw = MGCORE.swipe(sk); if (sw.len < 5) return move("w"); move(sw.dir === "U" || sw.dir === "UL" ? "u" : sw.dir === "D" || sw.dir === "DL" ? "d" : sw.dir === "L" ? "w" : sw.dir === "UR" ? (Math.abs(sw.to[1] - sw.from[1]) > Math.abs(sw.to[0] - sw.from[0]) ? "u" : "r") : sw.dir === "DR" ? (Math.abs(sw.to[1] - sw.from[1]) > Math.abs(sw.to[0] - sw.from[0]) ? "d" : "r") : "r"); } });
      if (pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); const m = { W: "u", Up: "u", S: "d", Down: "d", D: "r", Right: "r", Space: "w" }[k]; if (m) move(m); }, (k) => /^(W|S|D|Up|Down|Right|Space)$/.test(k));
      btn("Wait", () => move("w"));
    } else if (kind === "flee") {
      let pts = null; const wp = [st.start.slice()];
      api.pointer({
        down(p) { if (!pc || MGCORE.dist(p, st.start) < 10) pts = [st.start.slice(), p]; },
        move(p) { if (pts) { pts.push(p); paint(pts); } },
        up(sk) {
          if (pts && pts.length > 4 && MGCORE.pathLen(pts) > 30) { const P = pts; pts = null; return move("p", ...P.flatMap((q) => [Math.round(q[0] * 10), Math.round(q[1] * 10)])); }
          pts = null;
          if (pc) { wp.push(sk[sk.length - 1]); paint(wp); api.sfx("mg-tick"); }
        },
      });
      if (pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Enter" && wp.length > 1) move("p", ...wp.concat([st.door]).flatMap((q) => [Math.round(q[0] * 10), Math.round(q[1] * 10)])); if (k === "Backspace" && wp.length > 1) { wp.pop(); paint(wp); } }, (k) => /^(Enter|Backspace)$/.test(k));
    } else if (kind === "search") {
      api.pointer({ up(sk) { const p = sk[sk.length - 1], cx = Math.floor((p[0] - 14) / 22), cy = Math.floor((p[1] - 6) / 20); if (cx >= 0 && cx < 6 && cy >= 0 && cy < 4) move("m", cx, cy); } });
    }
  }
  const progressOf = (st) => (st.kind === "dash" ? st.x / st.N : st.kind === "sneak" ? st.x / (st.C - 1) : st.kind === "search" ? st.items.filter((x) => x.found).length / 3 : st.kind === "smash" ? (3 - st.blows) / 3 : 0);

  let live = null;
  /* opt (party traps): { seed: the shared seed, party: { by, n, trap } } — no streaming, everyone plays their own */
  function play(s, c, run, opt = {}) {
    close();
    const o = optsFor(s, c), seed = opt.seed != null ? opt.seed >>> 0 : (Math.random() * 2147483647) | 0;
    const def = defOf(c); if (!def) return run(c);
    if (opt.party) out = null; else streamStart({ kind: c, seed, o, title: INFO[c].title });
    const L = live = { run, c, over: false, party: !!opt.party, st: null };
    const sub0 = sub(s, c, o) + (out ? " · \uE14B " + LX("your party is watching") : "") + (opt.party ? ` · \uE123 ${LX("the whole party plays this trap")}` : "");
    L.mg = MGCORE.play(def, document.body, { seed, o }, { label: LX(INFO[c].title) + (opt.party ? " · \uE123 " + LX("the whole party") : out ? " · \uE14B" : ""), hint: sub0, hold: false, leave: true, cls: "mcg-ov mga-ov dgv-ov" + (opt.party ? " dgv-party" : "") + (out ? " dgv-live" : ""), lesson: false,
      labelOf: (r) => (r.auto ? "" : r.score >= 0.5 ? (r.score >= 0.9 ? "Clean!" : "Made it") : "Failed") });
    // the puzzle's state lives in the core's view; reach it for streaming and the live cursor
    const el = document.querySelector(".mcg.mcg-dg-" + c + ":last-of-type") || [...document.querySelectorAll(".mcg")].pop();
    if (el && el._mg) { L.st = el._mg.puzzle.st; if (out && LC()) L.cur = LC().send(el.querySelector(".mcg-stage"), chan(out.doc.gid)); }
    L.mg.then((r) => {
      if (live !== L || L.over) return;
      L.over = true; L.cur?.();
      let st = L.st;
      if (!r || r.cancelled) {   // left with the ✕ (or the back button): the old dice roll decides, as before the puzzles
        live = null; if (out) { out.doc.done = true; push(true); }
        if (r && r.why === "leave") run(c);
        return;
      }
      if (r.auto || !st || !st.over) { st = make(c, seed, o); end(st, r.auto ? 0.5 : r.score || 0); }
      finishWith(L, st);
    });
  }
  function sub(s, c, o) {
    const sk = { dash: "Acrobatics", trigger: "Sneak", smash: "Two-Handed", sneak: "Sneak", flee: "Athletics", search: "" }[c];
    const lvl = sk && typeof G !== "undefined" ? ` ${sk} ${Math.round(G.skill(s, sk))}` : "";
    const how = o.d < 0.3 ? "easy" : o.d < 0.55 ? "tricky" : o.d < 0.75 ? "hard" : "very hard";
    return `${lvl ? lvl.trim() + " · " : ""}${how}${o.ease ? " · perks help" : ""}`;
  }
  function finishWith(L, st) {
    const pass = st.q >= 0.5;
    sfx(pass ? "coin" : "clang");
    if (out) { out.doc.tick = st.tick; out.doc.ev = st.ev; out.doc.done = true; out.doc.q = st.q; out.doc.fl = st.fl; out.doc.endTick = st.tick; push(true); }
    live = null;
    L.run(choiceOf(st));
  }
  function finish() { if (live && live.mg) live.mg.cancel("finish"); }
  function close() {
    const L = live; live = null;
    if (L) { L.over = true; L.cur?.(); if (L.mg) try { L.mg.cancel("close"); } catch (e) { /* gone */ } }
    document.querySelector("#dgame")?.remove();
  }

  // ====================================================================== the members' watch view
  let watch = null; const hidden = new Set();
  function onDocs(docs) {
    const s = me(), p = ctx?.party?.();
    if (!s?.dungeon || !p || p.leader === s.id) { if (watch && !s?.dungeon) closeWatch(); return; }
    const doc = (docs || []).filter((d) => d && d.by === p.leader && d.place === s.dungeon.place && (!d.run || !s.dungeon.run || d.run === s.dungeon.run) && Date.now() - (d.at || 0) < 90e3).sort((a, b) => b.at - a.at)[0];
    if (!doc || hidden.has(doc.gid)) return;
    if (watch && watch.gid === doc.gid) { watch.doc = doc; return; }
    if (doc.done && (doc.text || Date.now() - doc.at > 15e3)) return;   // came in late: nothing to watch
    openWatch(doc);
  }
  function openWatch(doc) {
    closeWatch();
    if (!DOM) return;
    const el = document.createElement("div");
    el.id = "dgwatch"; el.className = "lockpick dgame dgwatch";
    el.innerHTML = `<div class="lpcard" role="dialog" aria-label="Watching the leader">
      <h3>\uE14B ${esc(doc.byName || "The leader")}</h3><p class="lpsub">${esc(LX(doc.title || INFO[doc.kind]?.title || ""))} · ${esc(LX("watching"))}</p>
      ${doc.mirror ? `<canvas id="dgwc" width="300" height="200" aria-hidden="true"></canvas>` : `<svg id="dgwc" class="dgv-watch" viewBox="0 0 160 100" aria-hidden="true"></svg>`}
      <p class="lphint" id="dgwtxt">${esc(doc.byName || "The leader")} is playing. What happens, happens to you too.</p>
      <div class="lprow"><button class="btn" id="dgwhide">Hide</button></div></div>`;
    document.body.appendChild(el);
    el.querySelector("#dgwhide").onclick = () => { hidden.add(watch?.gid); closeWatch(); };
    watch = { gid: doc.gid, doc, el, cv: el.querySelector("#dgwc"), st: doc.mirror ? null : make(doc.kind, doc.seed, doc.o || {}), shown: false, closeAt: 0, drawn: -1 };
    watch.cur = LC() ? LC().attach(watch.cv, chan(doc.gid), doc.byName || "") : null;   // their pointer, named, always on screen
    const loop = (now) => {
      const W = watch; if (!W || W.el !== el) return;
      const d = W.doc;
      if (W.st) {
        // a puzzle moves only when the leader moves: replay the moves we have (no clock to catch up with)
        const known = d.done ? d.endTick + 1 : d.tick || 0;
        advance(W.st, d.ev || [], known);
        if (!W.st.over && d.done) { W.st.over = true; W.st.q = d.q; W.st.fl = d.fl || ""; }
        if (W.drawn !== W.st.ev.length + (W.st.over ? 1000 : 0)) { W.drawn = W.st.ev.length + (W.st.over ? 1000 : 0); draw(W.cv, W.st); }
      } else drawMirror(W.cv, d.kind, d.m);
      const over = W.st ? W.st.over : d.done;
      if (over) {
        const t = el.querySelector("#dgwtxt");
        const head = W.st ? `<b class="${(d.q ?? W.st.q) >= 0.5 ? "dgok" : "dgbad"}">${esc(LX(say(W.st)))}</b> ` : "";
        const html = head + (d.text ? esc(d.text) : `<span class="dgwait">Waiting for what happens…</span>`);
        if (t && t.innerHTML !== html) t.innerHTML = html;
        if (!W.shown) { W.shown = true; const b = el.querySelector("#dgwhide"); if (b) { b.textContent = "Continue"; b.classList.add("pri"); } }
        if (d.text && !W.closeAt) W.closeAt = now + 9000;
        if (W.closeAt && now > W.closeAt) return closeWatch();
      }
      W.raf = requestAnimationFrame(loop);
    };
    watch.raf = requestAnimationFrame(loop);
  }
  function closeWatch() { if (watch) { cancelAnimationFrame(watch.raf); watch.cur?.(); } document.querySelector("#dgwatch")?.remove(); watch = null; }

  /* ctx: { S(), party(), Store } */
  function mount(c) { ctx = c; if (c?.Store?.watch) c.Store.watch("dgame", onDocs); }

  return { HZ, TICK, KINDS, PERK, LIMIT, INFO, R, SIM, simPlay, defOf, svgOf, rng, make, input, step, advance, replay, choiceOf, say, optsFor, handles, wants, play, close, mirror, result, mount, onDocs, closeWatch, draw, drawMirror,
    get live() { return live; }, get watching() { return watch; } };
})();
if (typeof module !== "undefined") module.exports = DGAMES;
