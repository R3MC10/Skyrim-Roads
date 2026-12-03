"""[rigfix] The painted hero's joints, drawn for real in the browser, on a phone (412x915) and a PC (1280x800) screen.

For several races and sexes, every armour set (leather/fur/rags -> leather, iron, steel), with and without a shield, in
idle, walk, swing and power (and mirrored, facing left):
  1. every joint meets its socket (PAINTRIG.last(who).parts): elbow, wrist, knee, ankle, waist <= 0.5 px; the neck within
     half a figure unit of the collar's socket (the shoulders' turn); the weapon's grip in the near fist, the shield's in
     the far fist (0.5 px)
  2. the shield shows its back (it hangs on the far arm with its face to the foe)
  3. the painted pictures agree with their measurements: every head's pivot sits in the middle of its neck (read from the
     picture's own pixels a little above the stump, within 12% of the neck width; a hair-covered nape is skipped) and
     every limb's joint points (a hand's pivot) lie inside the paint
Contact sheets go to $SHOTS (rigfix_*.png). Usage: python3 rigfix_ui.py PORT"""
import asyncio, sys, os, tempfile, json
from playwright.async_api import async_playwright
_SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(_SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8920"
FAILS = []
def ok(c, msg):
    print(("ok   " if c else "FAIL ") + msg)
    if not c: FAILS.append(msg)

LOOKS = [("nord", "m", "fur_armor", True), ("nord", "f", "leather_armor", False), ("dunmer", "m", "iron_armor", True),
         ("orc", "f", "steel_armor", True), ("redguard", "m", "rags", False), ("khajiit", "f", "iron_armor", False)]

JS = """async ([looks, flip]) => {
  const Ls = looks.map(([r, sx, chest, sh], i) => ({ L: { r, id: "rf" + i, sx: sx === "f" ? "f" : undefined, eq: Object.assign({ weapon: "iron_sword", chest }, sh ? { shield: "hide_shield" } : {}), gl: {} }, sh }));
  for (const k of Object.keys(RIGDATA.HEADS)) ASSETS.img(RIGDATA.headFile(k));
  for (const k of ["shield", "shield-kite", "sword-iron", "sword"]) ASSETS.img("rig-w-" + k);
  for (let t = 0; t < 200 && !Ls.every((x) => PAINTRIG.can(x.L)); t++) await new Promise((r) => setTimeout(r, 250));
  for (const x of Ls) { const c = document.createElement("canvas").getContext("2d"), sp = FIGART.specOf(FIGART.lookFor({ look: x.L }));
    for (let i = 0; i < 60 && sp.r && sp.r !== "nord" && !PAINTRIG.raceHead(sp); i++) { PAINTRIG.draw(c, x.L, { clip: "idle", u: 0 }); await new Promise((r) => setTimeout(r, 250)); } }
  await new Promise((r) => setTimeout(r, 800));
  const W = Math.min(innerWidth, 1280), cw = Math.floor((W - 8) / 4), ch = Math.round(cw * 1.3), k = ch / 72;
  document.body.innerHTML = '<div id=sheet style="background:#1b1712;display:flex;flex-wrap:wrap;gap:2px;padding:2px;width:' + W + 'px"></div>';
  const d = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 1e9), out = [];
  for (const x of Ls) for (const [clip, u] of [["idle", 0.2], ["walk", 0.6], ["swing", 0.44], ["power", 0.36]]) {
    const c = document.createElement("canvas"); c.width = cw; c.height = ch; c.style.background = "#6a5a50";
    const g = c.getContext("2d"); g.save(); g.translate(cw / 2, ch * 0.95); g.scale(flip ? -k : k, k);
    const who = "rf" + out.length, drew = PAINTRIG.draw(g, x.L, { clip, u, shield: x.sh, who }); g.restore();
    g.fillStyle = "#fff"; g.font = "10px sans-serif"; g.fillText(`${x.L.r} ${x.L.sx || "m"} ${x.L.eq.chest} ${clip}`, 3, 11);
    document.getElementById("sheet").appendChild(c);
    const L = PAINTRIG.last(who), P = (L && L.parts) || [], one = (p, t) => P.filter((q) => q.part === p && (t == null || q.tag === t)).slice(-1)[0];
    const gaps = {}, put = (n, v) => { gaps[n] = Math.max(gaps[n] || 0, v); };
    const torso = one("torso"), pelvis = one("pelvis"), head = one("head"), m = L && L.joints ? L.joints.m : k;
    if (torso && head) put("neck", d(head.pts.p, torso.pts.n) / m);
    if (torso && pelvis) put("waist", d(pelvis.pts.p, torso.pts.p));
    for (const s of ["near", "far"]) {
      const ua = one("uparm", s), fa = one("forearm", s), hd = P.filter((q) => /^hand/.test(q.part) && q.tag === s).slice(-1)[0];
      if (ua && fa) put("elbow", d(ua.pts.e, fa.pts.p)); if (fa && hd) put("wrist", d(fa.pts.e, hd.pts.p));
      const th = one("thigh", s), sh = one("shin", s), ft = one("foot", s);
      if (th && sh) put("knee", d(th.pts.e, sh.pts.p)); if (sh && ft) put("ankle", d(sh.pts.e, ft.pts.p));
    }
    if (L && L.hands.main) put("weapon grip", d(L.hands.main.grip, L.hands.mainFist));
    if (L && L.hands.shield) put("shield grip", d(L.hands.shield.grip, L.hands.offFist));
    out.push({ tag: `${x.L.r} ${x.L.sx || "m"} ${x.L.eq.chest} ${x.sh ? "+shield " : ""}${clip}`, drew, n: P.length, gaps, face: L && L.hands.shield ? L.hands.shield.face : null });
  }
  return out; }"""

# the pictures against their measurements: pixels read in the page
PICS = """async () => {
  const D = RIGDATA, res = [];
  const load = (f) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = f + ".webp"; });
  const alpha = (im) => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0); return { w: c.width, h: c.height, a: x.getImageData(0, 0, c.width, c.height).data }; };
  const heads = Object.entries(D.SETS).map(([s, S]) => [s, D.file(s, "head"), S.parts.head]).concat(Object.entries(D.HEADS).map(([k, q]) => [k, D.headFile(k), q]));
  for (const [k, f, q] of heads) {
    const im = await load(f); if (!im) { res.push({ k, err: "no picture" }); continue; }
    const A = alpha(im), s = A.w / q.w, y = Math.round((q.p[1] - 15) * s), at = (x) => A.a[(y * A.w + x) * 4 + 3];
    let a = Math.round(q.p[0] * s), b = a; if (at(a) < 128) { res.push({ k, err: "pivot outside the neck" }); continue; }
    while (a > 0 && at(a - 1) >= 128) a--; while (b < A.w - 1 && at(b + 1) >= 128) b++;
    res.push({ k, head: true, mid: (a + b) / 2 / s, wid: (b - a) / s, p0: q.p[0], nw: q.nw });
  }
  for (const [set, S] of Object.entries(D.SETS)) for (const part of ["uparm", "forearm", "hand-fist", "hand-open", "thigh", "shin"]) {
    const q = S.parts[part], im = await load(D.file(set, part)); if (!im) { res.push({ k: set + " " + part, err: "no picture" }); continue; }
    const A = alpha(im), s = A.w / q.w, inside = (pt) => A.a[(Math.round(pt[1] * s) * A.w + Math.round(pt[0] * s)) * 4 + 3] >= 128;
    res.push({ k: set + " " + part, limb: true, p: inside(q.p), e: /^hand/.test(part) || inside(q.e) });   // a hand's e only gives its direction (it may sit between fingers)
  }
  return res; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        for (vw, vh, dpr, name) in [(412, 915, 2.625, "phone"), (1280, 800, 1, "pc")]:
            ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=dpr)
            pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://127.0.0.1:{PORT}/index.html?released&nosamples&assets"); await pg.wait_for_timeout(1500)
            if name == "pc":
                pics = await pg.evaluate(PICS)
                for r in pics:
                    if r.get("err"): ok(False, f"{r['k']}: {r['err']}"); continue
                    if r.get("head"):
                        if r["wid"] > r["nw"] * 1.45: print(f"skip {r['k']}: hair over the nape ({r['wid']:.0f} px wide)"); continue
                        ok(abs(r["mid"] - r["p0"]) <= r["nw"] * 0.12, f"{r['k']}: head pivot {r['p0']} in the middle of the neck ({r['mid']:.0f})")
                    else: ok(r["p"] and r["e"], f"{r['k']}: joint points inside the paint")
            for flip in (False, True):
                res = await pg.evaluate(JS, [LOOKS, flip])
                tag0 = f"{name}{' mirrored' if flip else ''}"
                ok(all(r["drew"] and r["n"] >= 14 for r in res), f"{tag0}: {len(res)} painted figures drawn, every part placed")
                lim = {"waist": 0.5, "elbow": 0.5, "wrist": 0.5, "knee": 0.5, "ankle": 0.5, "weapon grip": 0.5, "shield grip": 0.5, "neck": 0.5}
                for j, L in lim.items():
                    w = max((r["gaps"].get(j, 0), r["tag"]) for r in res)
                    ok(w[0] <= L, f"{tag0}: {j} gap at most {w[0]:.2f}{' units' if j == 'neck' else ' px'} (limit {L}){'' if w[0] <= L else ' at ' + w[1]}")
                faces = {r["face"] for r in res if r["face"]}
                ok(faces == {"back"}, f"{tag0}: the shield shows its back ({faces})")
                await pg.locator("#sheet").screenshot(path=_SHOTS + f"rigfix_{name}{'_flip' if flip else ''}.png")
            ok(not errs, f"{name}: no page errors {errs[:2]}")
            await ctx.close()
        await b.close()
    print("ALL OK" if not FAILS else f"{len(FAILS)} FAILED")
    sys.exit(1 if FAILS else 0)

asyncio.run(main())
