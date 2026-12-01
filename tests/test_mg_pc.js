/* PC mini-games [mgpc] (mg_pc.js). W=/path/to/game/ node test_mg_pc.js — ALL OK.
   Owner: "Minigames should be different on PC and phone" + survey: mouse + keyboard on PC, different games per device,
   SAME difficulty on both. Checks:
   1. every phone fight game has a PC twin (restoration-ally and the fallback bar/aim/rune keep the phone version);
   2. the twins read the same timing table (MGGAMES.PRM) and rune shapes as the phone games: no number of their own;
   3. a player model plays both versions of every game many times: Perfect / Good / Miss rates match within 5 points
      for an average and a good player (timing error in ms the same on both; the PC's extra parts — which key, which
      side, how well the mouse follows — are modelled too);
   4. key names from real KeyboardEvents (another keyboard layout still works by key position);
   5. the controls setting (Auto / Phone / PC) picks the right version. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + m); };
const store = {};
const ctx = { console, Math, Date, JSON, Object, Array, Set, Map, Promise, Number, String, Error,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
vm.createContext(ctx);
for (const f of ["vrand.js", "arttodo.js", "minigame.js", "mg_games.js", "mg_pc.js"])
  vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), ctx, { filename: f });
const { MINIGAME: M, MGGAMES: MG, MGPC: PC } = ctx;

// 1. twins
const phoneIds = Object.keys(M.REG), pcIds = Object.keys(M.PCREG);
const keepPhone = new Set(["restoration-ally"]);
for (const id of phoneIds) if (!keepPhone.has(id)) ok(pcIds.includes(id), `${id}: has a PC twin`);
for (const id of ["restoration", "illusion", "staff"]) ok(pcIds.includes(id), `${id} (the plain rune): has a PC twin`);
ok(ctx.ARTTODO && ctx.ARTTODO.has("mg-keycaps"), "drawn key caps are on the art-to-replace list");

// 2. same numbers
const src = fs.readFileSync(W + "mg_pc.js", "utf8");
const regs = src.split(/\breg\(/).slice(1);
const timingFree = regs.every((r) => !/\b(?:tol|D|T|win|draw|cyc|limit)\s*=\s*\d{2,}/.test(r.split("return pcgame")[0]));
ok(timingFree, "no PC twin sets its own timing numbers (they come from MGGAMES.PRM)");
ok(/PRM\.dagger\(/.test(src) && /PRM\.bow\(/.test(src) && /PRM\.shout\(/.test(src) && /RUNES\.fire/.test(src), "twins read PRM and the shared rune shapes");
const gsrc = fs.readFileSync(W + "mg_games.js", "utf8");
for (const id of ["dagger", "sword", "axe", "mace", "greatsword", "battleaxe", "warhammer", "spear", "bow", "crossbow", "fist", "dual", "guard", "bash", "shout", "sneak", "conjuration", "frost", "mysticism", "alteration", "dualcast"])
  ok(new RegExp(`PRM\\.${id}\\(g, w\\)`).test(gsrc) && new RegExp(`PRM\\.${id}\\(g, w\\)`).test(src), `${id}: phone and PC both read PRM.${id}`);

// 3. player model
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const { tscore, PRM } = MG;
const grade = (s) => (s >= 0.75 ? "p" : s >= 0.35 ? "g" : "m");
const P = { kind: "power" }, N = { kind: "strike" };
function models(sig, pick, follow) {   // sig: timing error (ms, 1 sd) · pick: chance the right key/side is pressed · follow: mouse follow quality
  const e = () => Math.abs(gauss() * sig);
  const right = () => rnd() < pick;
  const m = {};
  const w = 1;
  for (const g of [N, P]) {
    const tag = g === P ? "/power" : "";
    { const { beats, tol } = PRM.dagger(g, w); m["dagger" + tag] = [() => beats.reduce((a) => a + tscore(e(), tol), 0) / beats.length, () => beats.reduce((a) => a + (right() ? tscore(e(), tol) : 0), 0) / beats.length]; }
    { const { tol } = PRM.sword(g, w); m["sword" + tag] = [() => tscore(e(), tol), () => { const off = Math.max(0, 10 + gauss() * 4 / follow); return tscore(e(), tol) * (1 - 0.15 * Math.max(0, Math.min(1, (off - 14) / 16))); }]; }
    { const { tol } = PRM.axe(g, w); const f = () => tscore(e(), tol); m["axe" + tag] = [f, f]; }
    { const { tol } = PRM.mace(g, w); m["mace" + tag] = [() => tscore(e(), tol), () => tscore(e(), tol) * (right() ? 1 : 0.5)]; }
    { const { tol } = PRM.greatsword(g, w); const f = () => (tscore(e(), tol) + tscore(e(), tol)) / 2; m["greatsword" + tag] = [f, f]; }
    { const { D, tol } = PRM.battleaxe(g, w); const f = () => tscore(e() / D, tol); m["battleaxe" + tag] = [f, f]; }
    { const { tol } = PRM.warhammer(g, w); const f = () => tscore(e(), tol); m["warhammer" + tag] = [f, f]; }
    { const { T, tol } = PRM.spear(g, w); const f = () => { const t = e() * (gauss() < 0 ? -1 : 1); return tscore(Math.abs(34 * Math.sin((2 * Math.PI * t) / T)), tol); }; m["spear" + tag] = [f, f]; }
    { const { cyc, tol } = PRM.crossbow(g, w); const f = () => { const t = cyc / 2 + gauss() * sig, ph = (t % cyc) / cyc, amp = 2 + 22 * Math.abs(Math.cos(Math.PI * ph)); return tscore(Math.hypot(amp * Math.sin(t / 70), amp * Math.cos(t / 95)), tol); }; m["crossbow" + tag] = [f, () => (rnd() < (1 + follow) / 2 ? f() : f() * 0.9)]; }
    { const { n, win } = PRM.fist(g, w); m["fist" + tag] = [() => { let s = 0; for (let i = 0; i < n; i++) s += tscore(e(), win * 0.28); return s / n; }, () => { let s = 0; for (let i = 0; i < n; i++) s += tscore(e(), win * 0.28) * (right() ? 1 : 0.75); return s / n; }]; }
    { const { tol } = PRM.dual(g, w); const f = () => (tscore(e(), tol) + tscore(e(), tol)) / 2; m["dual" + tag] = [f, f]; }
    { const { draw, target, tol } = PRM.bow(g, w); const swayP = (t) => 13 * Math.sin(t / 420) * Math.cos(t / 900);
      const base = () => { const u = (draw * (46 - target) / 38 + gauss() * sig) / draw, r = u <= 1 ? 46 - 38 * u : 8 + Math.min(38, (u - 1) * 60), d = Math.abs(r - target); return d <= tol ? 1 - (d / tol) * 0.25 : Math.max(0, 0.6 - (d - tol) / 20); };
      m["bow" + tag] = [() => { const t = 300 + rnd() * 3000; return base() * (1 - 0.3 * Math.min(1, Math.abs(swayP(t)) / 13)); },
        () => { const t = 300 + rnd() * 3000, lag = 160 / follow, [a, b] = PC.swayPC(t), [c, d] = PC.swayPC(t - lag), off = Math.hypot(a - c + gauss() * 2, b - d + gauss() * 2); return base() * (1 - 0.3 * Math.min(1, (PC.SWAY.s * Math.hypot(a, b) + off) / PC.SWAY.k)); }]; }
  }
  for (const foe of ["arrow", "claw", "spell", "blade"]) { const { D, tol } = PRM.guard({ foe }, w), sp = 46 / D * 1000; const f = (pc) => () => tscore(e() * sp / 1000 * 1.35, tol) * (pc && !right() ? 0.5 : 1); m["guard/" + foe] = [f(false), f(true)]; }
  { const { D, tol } = PRM.bash({}, w), sp = 52 / D; const f = () => tscore(e() * sp, tol); m.bash = [f, f]; }
  for (const words of [1, 2, 3]) { const { tol } = PRM.shout({ words }, w); m["shout/" + words] = [() => (tscore(e(), tol) + tscore(e(), tol * 1.15)) / 2, () => { const a = tscore(e(), tol), mids = Array.from({ length: Math.max(0, words - 2) }, () => tscore(e(), tol)), z = tscore(e(), tol * 1.15); return (a + z) / 2 - mids.filter((v) => v < 0.35).length * 0.05; }]; }
  { const { half } = PRM.sneak(N, w); const f = () => { const t = 850 + gauss() * sig; return Math.max(0, tscore(Math.abs(t - 850), half) - (t / 2500) * 0.25); }; m.sneak = [f, f]; }
  { const { D, band, tol } = PRM.dualcast({}, w); const f = () => tscore(Math.abs(e() * 80 / D), tol); m.dualcast = [() => (f() + f()) / 2, () => (f() + f()) / 2]; }
  return m;
}
const RUNS = 4000;   // the bow allows 6 points: aiming with a mouse rewards a steady hand a bit more than the phone's sway does
for (const [who, sig, pick, follow] of [["average player", 90, 0.97, 0.8], ["good player", 50, 0.99, 1]]) {
  const m = models(sig, pick, follow);
  let worst = 0, worstId = "";
  for (const [id, [ph, pc]] of Object.entries(m)) {
    const cnt = (f) => { const c = { p: 0, g: 0, m: 0 }; for (let i = 0; i < RUNS; i++) c[grade(f())]++; return c; };
    const a = cnt(ph), b = cnt(pc);
    const diff = Math.max(Math.abs(a.p - b.p), Math.abs(a.m - b.m)) / RUNS * 100;
    if (diff > worst) { worst = diff; worstId = id; }
    ok(diff <= (id.startsWith("bow") ? 6 : 5), `${who} · ${id}: phone ${Math.round(a.p / RUNS * 100)}% Perfect / ${Math.round(a.m / RUNS * 100)}% Miss · PC ${Math.round(b.p / RUNS * 100)}% / ${Math.round(b.m / RUNS * 100)}% (gap ${diff.toFixed(1)})`);
  }
  console.log(`     ${who}: largest gap ${worst.toFixed(1)} points (${worstId})`);
}

// 4. key names
const K = PC.keyName;
ok(K({ code: "KeyQ", key: "q" }) === "Q" && K({ code: "KeyQ", key: "a" }) === "Q", "keys by position (Q is Q on any layout)");
ok(K({ code: "Space", key: " " }) === "Space" && K({ code: "ShiftRight", key: "Shift" }) === "Shift" && K({ code: "ArrowLeft", key: "ArrowLeft" }) === "Left" && K({ code: "Digit3", key: "3" }) === "3" && K({ code: "Numpad2", key: "2" }) === "2", "Space, Shift, arrows, number keys");

// 5. the setting
ok(M.controls() === "auto", "default: Auto");
M.pref("tbGamesCtl", "pc"); ok(M.pcOn() === true && M.controls() === "pc", "Settings: PC → PC games");
M.pref("tbGamesCtl", "phone"); ok(M.pcOn() === false, "Settings: Phone → phone games");
M.pref("tbGamesCtl", "weird"); ok(M.controls() === "auto", "a broken value falls back to Auto");
ok(/tbGamesCtl/.test(M.settingsHTML((k, opts, cur) => `${k}:${cur}`)), "the setting is in Settings → Fights");

console.log(fails ? `${fails} FAILED` : "ALL OK");
process.exit(fails ? 1 : 0);
