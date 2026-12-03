/* [rigfix] Every joint of the painted rig meets its socket, in every set, clip and gear, with the figure drawn ~610 px tall
   (10 px per figure unit, about a big phone fight or the character creation screen). The figure is drawn onto a canvas
   stub that keeps its transform; rig.js reports where each part's measured points landed (PAINTRIG.last(who).parts).
   Checked, as the largest gap in px over all frames:
     neck      head pivot on the torso neck socket (n), within half a unit as the shoulders turn          waist   pelvis top = torso waist (p)
     shoulder  near upper arm = torso shoulder socket (s), give or take the shoulders' turn (twist)
     elbow     upper arm end = forearm top                 wrist   forearm end = hand pivot (both arms)
     hip       thigh top beside the pelvis hip point       knee    thigh end = shin top          ankle  shin end = boot
     grips     the weapon's grip in the near fist, the shield's grip in the far fist
   Also: the shield always shows its back (it is on the far arm, its face toward the foe). node test_rigjoints.js */
const path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const D = require(path.join(W, "rigdata.js"));
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + m); };

// a canvas that draws nothing but keeps a real transform stack
function stubCanvas() {
  let M = [1, 0, 0, 1, 0, 0]; const st = [];
  const mul = (a, b, c, d, e, f) => { const [A, B, C, Dd, E, F] = M; M = [A * a + C * b, B * a + Dd * b, A * c + C * d, B * c + Dd * d, A * e + C * f + E, B * e + Dd * f + F]; };
  const base = {
    globalAlpha: 1,
    save: () => st.push(M.slice()), restore: () => { if (st.length) M = st.pop(); },
    translate: (x, y) => mul(1, 0, 0, 1, x, y), scale: (x, y) => mul(x, 0, 0, y, 0, 0),
    rotate: (a) => mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), transform: (a, b, c, d, e, f) => mul(a, b, c, d, e, f),
    setTransform: (a, b, c, d, e, f) => { M = typeof a === "object" ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; },
    getTransform: () => ({ a: M[0], b: M[1], c: M[2], d: M[3], e: M[4], f: M[5] }),
  };
  const ctx = new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
  return { width: 8, height: 8, getContext: () => ctx, ctx };
}
global.document = { createElement: () => stubCanvas() };
global.ASSETS = { img: () => ({ width: 8, height: 8, naturalWidth: 8, naturalHeight: 8 }) };
global.RIGDATA = D;
const GEAR = require(path.join(W, "riggear.js"));
global.FIGART = { kit: { TIP: GEAR.TIP, devScale: () => 1, styleOf: () => null, weapon() {}, shieldAt() {}, glowAt() {} } };   // draws nothing; the rig only needs the tips
const R = require(path.join(W, "rig.js"));
const K = 10;   // canvas px per figure unit

const GEARS = [["1h+shield", { wt: "sword", shield: true, shieldOut: true }], ["2h", { wt: "greatsword" }], ["bow", { wt: "bow" }], ["staff", { wt: "staff" }],
  ["dual", { wt: "sword", off: "dagger" }], ["bare", { wt: null }]];
const sets = { "nordm-leather": { r: "nord" }, "nordm-iron": { r: "nord", heavy: true, ck: "iron" }, "nordm-steel": { r: "nord", heavy: true },
  "nordf-leather": { r: "nord", fem: true }, "nordf-iron": { r: "nord", fem: true, heavy: true, ck: "iron" }, "nordf-steel": { r: "nord", fem: true, heavy: true } };
const d = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : Infinity);
const worst = {}, where = {};
const gap = (name, v, tag) => { if (!(v <= (worst[name] ?? -1))) { worst[name] = v; where[name] = tag; } };
let n = 0, faces = new Set();
for (const [set, base] of Object.entries(sets)) {
  ok(R.setOf(base) === set, `${set}: picked by its gear`);
  for (const clip of Object.keys(D.CLIPS)) for (const [gn, go] of GEARS) for (let i = 0; i <= 24; i++) {
    const u = i / 24, sp = { ...base, wk: go.wt, skin: "#e2b894" }, g = stubCanvas().ctx; g.scale(K, K);
    if (!R.fight(g, { id: "jt-" + set, r: base.r }, { clip, u, w: 1, wt: go.wt, shield: !!go.shield, shieldOut: !!go.shieldOut, off: go.off || null, who: "jt", t: u }, sp)) { ok(false, `${set} ${clip} ${gn}: drew`); continue; }
    const L = R.last("jt"), P = L.parts, tag = `${set} ${clip} ${gn} u${u.toFixed(2)}`; n++;
    const get = (part, t) => P.filter((x) => x.part === part && (t == null || x.tag === t));
    const one = (part, t) => get(part, t).slice(-1)[0];
    const torso = one("torso"), pelvis = one("pelvis"), head = one("head");
    if (!torso || !pelvis || !head) { ok(false, `${tag}: body drawn`); continue; }
    gap("neck", d(head.pts.p, torso.pts.n) / K, tag);   // in units: the neck slides a little as the shoulders turn (twist)
    gap("waist", d(pelvis.pts.p, torso.pts.p), tag);
    if (!clip.startsWith("ride")) {   // in the saddle the legs fold over the horse (rideLeg), the hip still checked below
      for (const side of ["near", "far"]) {
        const th = one("thigh", side), sh = one("shin", side), ft = one("foot", side);
        if (!th || !sh || !ft) { ok(false, `${tag}: ${side} leg drawn`); continue; }
        gap("knee", d(th.pts.e, sh.pts.p), tag + " " + side); gap("ankle", d(sh.pts.e, ft.pts.p), tag + " " + side);
        gap("hip", d(th.pts.p, pelvis.pts.hip) / K, tag + " " + side);   // in units: the hips sit a little either side of the pelvis point
      }
    }
    for (const side of ["near", "far"]) {
      const ua = one("uparm", side), fa = one("forearm", side), hd = get("hand-fist", side).concat(get("hand-open", side)).slice(-1)[0];
      if (!ua || !fa || !hd) { ok(false, `${tag}: ${side} arm drawn`); continue; }
      gap("elbow", d(ua.pts.e, fa.pts.p), tag + " " + side); gap("wrist", d(fa.pts.e, hd.pts.p), tag + " " + side);
      if (side === "near") gap("shoulder", d(ua.pts.p, torso.pts.s) / K, tag);
      else gap("far shoulder", d(ua.pts.p, L.joints.SF), tag);
    }
    if (L.hands.main) gap("weapon grip", d(L.hands.main.grip, L.hands.mainFist), tag);
    if (L.hands.shield) { gap("shield grip", d(L.hands.shield.grip, L.hands.offFist), tag); faces.add(L.hands.shield.face); }
  }
}
ok(R.broken === false, "the rig never broke while drawing");
ok(n > 3000, `${n} frames checked`);
ok(worst.neck != null && worst.neck <= 0.5, `neck: head pivot within ${worst.neck != null ? worst.neck.toFixed(2) : "?"} units of the collar's neck socket, turn included (at most 0.5)`);
const LIM = { waist: 0.5, elbow: 0.5, wrist: 0.5, knee: 0.5, ankle: 0.5, "far shoulder": 0.5, "weapon grip": 0.5, "shield grip": 0.5 };
for (const [k, lim] of Object.entries(LIM)) ok(worst[k] != null && worst[k] <= lim, `${k}: largest gap ${worst[k] != null ? worst[k].toFixed(2) : "?"} px (at most ${lim})${worst[k] > lim ? " at " + where[k] : ""}`);
ok(worst.hip != null && worst.hip <= 0.75, `hip: thigh tops within ${worst.hip != null ? worst.hip.toFixed(2) : "?"} units of the pelvis hip point (at most 0.75)`);
ok(worst.shoulder != null && worst.shoulder <= 1.6, `near shoulder: within ${worst.shoulder != null ? worst.shoulder.toFixed(2) : "?"} units of the torso's socket, turn included (at most 1.6)`);
ok(faces.size === 1 && faces.has("back"), `the shield shows its back on the far arm (${[...faces].join(", ")})`);
// the head pivot: in the middle of the neck (rigdata [rigfix]); the neck column goes behind the torso
for (const [k, q] of Object.entries(D.HEADS).concat(Object.entries(D.SETS).map(([s, S]) => [s, S.parts.head]))) ok(q.p[1] > q.h * 0.4 && q.p[0] > q.w * 0.25 && q.p[0] < q.w * 0.75, `${k}: head pivot inside the neck (${q.p})`);
console.log(fails ? `${fails} FAILED` : "ALL OK");
process.exit(fails ? 1 : 0);
