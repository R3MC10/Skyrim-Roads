"""Thief mini-games (mg_thief.js through lockgame.js / pickgame.js) on a phone and a PC, in English and Polish.
Usage:  node serve.js 8903 ../game &   then   python3 mgthief_ui.py 8903      (prints RESULT OK)

Phone (412x915, touch): every lock is worked with real touch pointer events: a finger on the tension wrench (held down
while a second finger works the pick, then lifted: the wrench stays), pins / wafers lifted in binding order to the line
and let go; the warded lock steered through its ward gaps and the bolt lifted; rune rings turned with a circular drag
and pressed on the Press stone. Bad technique (full tension, forcing) snaps every pick. The pocket is a slow drag
through the mouth and back to the sleeve (waiting when the mark looks round); a fast grab gets you caught.
PC (1280x800, mouse + keys: Settings → mini-game controls → PC): tension with E, the pin chosen by hovering the mouse, lifted with W (Shift+W fine)
and let go with Space; rune rings with Q/E/A/D (+Shift) and Space; the warded lock with a mouse drag; the pocket with a
Shift (careful hand) mouse drag; Escape walks away. Auto, Leave it, no clock (an untouched game waits), the dungeon
chest path (IMM.pick → the room's roll), the back button's #lpleave / #ppleave, Polish words. Screenshots go to $SHOTS
(default: a temp folder), never into the repo."""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8903"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
OUT = os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_mgthief_ui"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

HELP = """() => {
  const T = MGTHIEF;
  window.__mgt = {
    ov: () => document.querySelector('.mcg:not(.hit)'),
    st: () => { const o = __mgt.ov(); return o && (o._lock || o._pocket); },
    px: (x, y) => { const s = document.querySelector('.mcg:not(.hit) svg.mcg-svg'), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal; return [r.left + (x - vb.x) / vb.width * r.width, r.top + (y - vb.y) / vb.height * r.height]; },
    ev: (t, p, id, pt = 'touch', extra = {}) => { const o = __mgt.ov(); if (!o) return; const [cx, cy] = __mgt.px(p[0], p[1]); o.dispatchEvent(new PointerEvent(t, Object.assign({ pointerId: id, pointerType: pt, isPrimary: id === 1, clientX: cx, clientY: cy, bubbles: true, cancelable: true, button: 0, buttons: t === 'pointerup' || t === 'pointermove' && extra.hover ? 0 : 1 }, extra))); },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    dense: (pts, step = 0.6) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; },
    stroke: async (pts, id, pt = 'touch', delay = 0, extra = {}) => { __mgt.ev('pointerdown', pts[0], id, pt, extra); for (const p of pts.slice(1)) { __mgt.ev('pointermove', p, id, pt, extra); if (delay) await __mgt.sleep(delay); } __mgt.ev('pointerup', pts[pts.length - 1], id, pt, extra); },
    lock: (o) => { window.__res = null; localStorage.setItem('rotn_mgtips', '{}'); LOCKGAME.open(Object.assign({ tier: 2, picks: 3, chance: 0.6, unbreakable: false, skill: 40, title: 'A locked chest', seed: 11 }, o), (r) => { window.__res = r; }); },
    pocket: (o) => { window.__res = null; localStorage.setItem('rotn_mgtips', '{}'); PICKGAME.open(Object.assign({ title: "Hulda's purse", sub: 'Pickpocket 30 · about 60% chance', chance: 0.6, seed: 5 }, o), (r) => { window.__res = r; }); },
    /* phone: pins and wafers, two fingers: the wrench finger stays down while the pick finger works */
    pins: async () => {
      const st = __mgt.st(), wafer = st.mech === 'wafer';
      const tm = st.mech === 'spool' ? st.tLo + (st.spoolMax - st.tLo) * 0.5 : (st.tLo + st.tHi) / 2;
      const ty = T.T_BOT - tm * (T.T_BOT - T.T_TOP);
      __mgt.ev('pointerdown', [8, ty], 21);
      let g = 0;
      while (!st.over && g++ < 20) {
        const b = wafer ? st.pins.findIndex((p) => p.state !== 'set') : T.bindIdx(st); if (b < 0) break;
        const P = st.pins[b], x = T.pinX(st, b), y0 = 90, pts = [];
        for (let v = 0; v < P.h; v += 0.02) pts.push([x, y0 - v * T.LIFT_DRAG]);
        pts.push([x, y0 - P.h * T.LIFT_DRAG]);
        await __mgt.stroke(pts, 30 + g); await __mgt.sleep(40);
      }
      __mgt.ev('pointerup', [8, ty], 21);
      return { opened: st.opened, broken: st.broken, mech: st.mech, n: st.n };
    },
    force: async () => {   // bad technique: the wrench cranked all the way, the pin shoved up again and again
      const st = __mgt.st(); await __mgt.stroke([[8, T.T_TOP - 1]], 22); let g = 0;
      while (!st.over && g++ < 40) { const b = Math.max(0, T.bindIdx(st)), x = T.pinX(st, b); await __mgt.stroke(__mgt.dense([[x, 92], [x, 50]], 1.5), 40 + g); await __mgt.sleep(20); }
      return { over: st.over, opened: st.opened, broken: st.broken, picks: st.picks };
    },
    warded: async (pt = 'touch') => {
      const st = __mgt.st(); const pts = [[T.wx(st.d), T.wy(st.y)]];
      for (const w of st.wards) { pts.push([T.wx(w.at - 0.04), T.wy(w.g)]); pts.push([T.wx(w.at + 0.04), T.wy(w.g)]); }
      pts.push([T.wx(0.97), T.wy(0.5)]); pts.push([T.wx(0.97), T.wy(1.02)]);
      await __mgt.stroke(__mgt.dense(pts, 0.5), 50, pt);
      return { opened: st.opened, broken: st.broken, d: st.d };
    },
    rune: async () => {
      const st = __mgt.st(), C = [54, 56]; let g = 0;
      while (!st.over && g++ < 10) {
        const R = st.rings[st.cur], d = ((R.gate - R.a + 540) % 360) - 180, pts = [];
        const steps = Math.max(2, Math.ceil(Math.abs(d) / 2)); for (let k = 0; k <= steps; k++) { const a = (-90 + d * k / steps) * Math.PI / 180; pts.push([C[0] + Math.cos(a) * 30, C[1] + Math.sin(a) * 30]); }
        await __mgt.stroke(pts, 60 + g); await __mgt.sleep(30);
        await __mgt.stroke([[12, 86]], 80 + g); await __mgt.sleep(30);
      }
      return { opened: st.opened, broken: st.broken, n: st.n };
    },
    /* the pocket, slowly (about 25 units a second) and round the leather, waiting when the mark looks round or grows uneasy */
    steal: async (pt = 'touch', extra = {}) => {
      const st = __mgt.st(), pk = st.pk, k = extra.shiftKey ? 0.4 : 1;
      const route = [st.hand.slice(), pk.via, [pk.mouth[0], pk.mouth[1] - 6], [pk.mouth[0], pk.mouth[1] + 1.5], pk.purse.slice(), [pk.mouth[0], pk.mouth[1] + 1.5], [pk.mouth[0], pk.mouth[1] - 6], pk.via, st.sleeve.slice()];
      let fp = [50, 50], h = st.hand.slice(); const id = 90; __mgt.ev('pointerdown', fp, id, pt, extra); let waited = 0; const log = [];
      for (let i = 1; i < route.length && !st.over; i++) {
        for (;;) {
          if (st.over) break;
          // a busy machine draws frames late: never get ahead of the hand on screen (a person watches it)
          if (Math.hypot(h[0] - st.hand[0], h[1] - st.hand[1]) > 1.2) { await __mgt.sleep(30); continue; }
          const a = h, b = route[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.08) break;
          if (st.A - st.sus > 0.12 || T.inCone(st, st.hand)) { await __mgt.sleep(400); waited++; if (waited > 200) break; continue; }
          const s = Math.min(0.42, L); fp = [fp[0] + (b[0] - a[0]) * s / L / k, fp[1] + (b[1] - a[1]) * s / L / k]; h = [h[0] + (b[0] - a[0]) * s / L, h[1] + (b[1] - a[1]) * s / L];
          __mgt.ev('pointermove', fp, id, pt, extra); await __mgt.sleep(17); if (log.length < 400) log.push([+st.hand[0].toFixed(1), +st.hand[1].toFixed(1), +st.A.toFixed(2), st.noise ? +st.noise.toFixed(3) : 0]);
        }
      }
      __mgt.ev('pointerup', fp, id, pt, extra);
      return { hit: st.hit, caught: st.caught, peak: +st.peak.toFixed(2), pid: st.pid, waited, log: st.hit ? [] : log.filter((x, i, a) => i > 0 && x[2] !== a[i - 1][2]).slice(0, 12) };
    },
    grab: async () => { const st = __mgt.st(), pk = st.pk; await __mgt.stroke(__mgt.dense([[50, 50], [50 + pk.purse[0] - st.hand[0], 50 + pk.purse[1] - st.hand[1]]], 6), 95, 'touch', 16); await __mgt.sleep(50); if (!st.over) await __mgt.stroke(__mgt.dense([[30, 30], [70, 80], [20, 90]], 8), 96, 'touch', 16); await __mgt.sleep(200); return { caught: st.caught, A: st.A }; },
  };
}"""

async def res(pg, ms=6000):
    for _ in range(ms // 100):
        r = await pg.evaluate("window.__res")
        if r: return r
        await pg.wait_for_timeout(100)
    return None
async def shot(pg, name):
    try: await pg.screenshot(path=os.path.join(OUT, name), timeout=60000)
    except Exception: print("note: screenshot skipped:", name, flush=True)
async def gone(pg, sel):
    for _ in range(30):
        if not await pg.query_selector(sel): return True
        await pg.wait_for_timeout(100)
    return False

async def page(b, lang, pc):
    if pc: ctx = await b.new_context(viewport={"width": 1280, "height": 800})
    else: ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True, is_mobile=True, device_scale_factor=2)
    ctl = ", tbGamesCtl: 'pc'" if pc else ""   # Settings → Fights → Mini-game controls: Mouse + keys
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs', JSON.stringify({{ lang: '{lang}'{ctl} }}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait&lockgame&pickgame", timeout=120000)
    await pg.wait_for_timeout(2500); await pg.evaluate(HELP)
    return ctx, pg, errs

async def phone(b, lang):
    ctx, pg, errs = await page(b, lang, False); tag = f"phone/{lang}"
    full = lang == "en"
    for mech, tier, face in (("pin", 2, "steel"), ("wafer", 1, "iron"), ("spool", 3, "steel")) if full else (("pin", 2, "steel"),):
        await pg.evaluate(f"__mgt.lock({{ mech: '{mech}', tier: {tier}, face: '{face}' }})"); await pg.wait_for_timeout(500)
        if mech == "pin": await shot(pg, f"pin_phone_{lang}.png")
        r = await pg.evaluate("__mgt.pins()"); out = await res(pg)
        ok(r["opened"] and out and out.get("opened") and out.get("broken") == 0 and r["mech"] == mech, f"{tag}: {mech} lock ({r['n']} parts), two fingers, binding order, set on the line -> {out}")
        ok(await gone(pg, "#lockpick"), f"{tag}: {mech}: the overlay closes")
    if full:
        await pg.evaluate("__mgt.lock({ mech: 'warded', tier: 0, face: 'iron' })"); await pg.wait_for_timeout(500); await shot(pg, f"warded_phone_{lang}.png")
        r = await pg.evaluate("__mgt.warded()"); out = await res(pg)
        ok(out and out.get("opened") and out.get("broken") == 0, f"{tag}: warded lock steered through its gaps, bolt lifted -> {out} {r}")
        await pg.evaluate("__mgt.lock({ mech: 'rune', tier: 4, face: 'dwemer' })"); await pg.wait_for_timeout(500); await shot(pg, f"rune_phone_{lang}.png")
        r = await pg.evaluate("__mgt.rune()"); out = await res(pg)
        ok(out and out.get("opened") and out.get("broken") == 0, f"{tag}: rune lock ({r['n']} rings) turned by dragging round, pressed on the stone -> {out}")
        # bad technique: every pick snaps
        await pg.evaluate("__mgt.lock({ mech: 'pin', tier: 2, face: 'steel', seed: 4 })"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("__mgt.force()"); out = await res(pg)
        ok(r["over"] and not r["opened"] and out and not out.get("opened") and out.get("broken") == 3, f"{tag}: forcing with the wrench cranked snaps every pick -> {out} {r}")
        # no clock: an untouched lock just waits
        await pg.evaluate("__mgt.lock({ mech: 'pin' })"); await pg.wait_for_timeout(7000)
        ok(await pg.query_selector("#lockpick") is not None and not await pg.evaluate("window.__res"), f"{tag}: an untouched lock waits (no clock)")
        await pg.click("#lpleave"); out = await res(pg)
        ok(out and out.get("left") and not out.get("opened") and await gone(pg, "#lockpick"), f"{tag}: Leave it walks away -> {out}")
        await pg.evaluate("__mgt.lock({ mech: 'spool', tier: 3 })"); await pg.wait_for_timeout(400)
        await pg.click("#lockpick .mcg-auto"); out = await res(pg)
        ok(out and out.get("auto") and await gone(pg, "#lockpick"), f"{tag}: Auto -> the old roll ({out})")
        # the dungeon chest path: IMM.pick → the room's own roll, forced open
        r = await pg.evaluate("""async () => { const S = G.newSave('Thief', 'Thief', 'nord'); S.dungeon = {}; S.dungeon.room = { type: 'treasure', tier: 2, tries: 3, text: 'A chest.' }; S.dungeon.theme = 'cave';
          window.__runs = []; IMM.pick('dungeon', (c) => { window.__runs.push([c, S._lockForce]); }, S); await __mgt.sleep(400); const o = await __mgt.pins(); for (let i = 0; i < 80 && !window.__runs.length; i++) await __mgt.sleep(100); return { o, runs: window.__runs }; }""")
        ok(r is not None and r["o"]["opened"] and r["runs"] == [["pick", True]], f"{tag}: a dungeon chest: opened → the room's pick is forced open ({r and r['runs']}, {r and r['o']})")
    # pockets
    for pid in (("pouch", "satchel", "pocket") if full else ("pouch",)):
        await pg.evaluate(f"__mgt.pocket({{ pocket: '{pid}', seed: 9 }})"); await pg.wait_for_timeout(500)
        if pid == "pouch": await shot(pg, f"pocket_phone_{lang}.png")
        r = await pg.evaluate("__mgt.steal()"); out = await res(pg, 9000)
        ok(r["hit"] and out and out.get("hit"), f"{tag}: pickpocket ({pid}): slow hand through the mouth and back, waiting when looked at -> {out} {r}")
        ok(await gone(pg, "#pickgame"), f"{tag}: the pocket overlay closes")
    if full:
        await pg.evaluate("__mgt.pocket({ pocket: 'pocket', chance: 0.4 })"); await pg.wait_for_timeout(500)
        r = await pg.evaluate("__mgt.grab()"); out = await res(pg)
        ok(r["caught"] and out and out.get("hit") is False, f"{tag}: a fast grab gets you caught -> {out}")
        await pg.evaluate("__mgt.pocket({})"); await pg.wait_for_timeout(400); await pg.click("#ppleave"); out = await res(pg)
        ok(out and out.get("left"), f"{tag}: Walk away -> {out}")
    else:
        await pg.evaluate("__mgt.lock({ mech: 'rune', tier: 4, face: 'nordic' })"); await pg.wait_for_timeout(600)
        h = await pg.evaluate("document.querySelector('#lockpick .mcg-hint').textContent + ' | ' + document.querySelector('#lockpick .tl').textContent + ' | ' + document.querySelector('#lpleave').textContent")
        ok("pierścień" in h and "Zamek runiczny" in h and "Zostaw" in h, f"{tag}: Polish on the lock: {h[:120]}")
        await shot(pg, f"rune_phone_{lang}.png"); await pg.click("#lpleave"); await res(pg)
        await pg.evaluate("__mgt.pocket({ pocket: 'satchel' })"); await pg.wait_for_timeout(600)
        h = await pg.evaluate("document.querySelector('#pickgame .mcg-hint').textContent + ' | ' + document.querySelector('#ppleave').textContent + ' | ' + document.querySelector('#pickgame .mgq-word').textContent")
        ok("kieszeni" in h and "Odejdź" in h and "Nieświadomy" in h, f"{tag}: Polish on the pocket: {h[:120]}")
        await shot(pg, f"pocket_phone_{lang}.png"); await pg.click("#ppleave"); await res(pg)
    ok(not errs, f"{tag}: no page errors {' | '.join(errs[:3])}")
    await ctx.close()

async def pc(b, lang):
    ctx, pg, errs = await page(b, lang, True); tag = f"pc/{lang}"
    kb = pg.keyboard
    async def press(k, n=1, shift=False):
        for _ in range(n):
            if shift: await kb.down("Shift")
            await kb.press(k)
            if shift: await kb.up("Shift")
    # a pin lock with the keyboard: E for tension, the mouse hovers a pin, W / Shift+W to lift, Space to let go
    await pg.evaluate("__mgt.lock({ mech: 'pin', tier: 2, face: 'steel', seed: 21 })"); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("document.querySelector('#lockpick').classList.contains('mcg-pc') && !!document.querySelector('#lockpick .mcg-hint kbd')"), f"{tag}: PC controls with key caps in the hint")
    await shot(pg, f"pin_pc_{lang}.png")
    st = await pg.evaluate("(() => { const s = __mgt.st(); return { tLo: s.tLo, tHi: s.tHi }; })()")
    await press("E", int(((st["tLo"] + st["tHi"]) / 2) / 0.03) + 1)
    for g in range(12):
        info = await pg.evaluate("(() => { const s = __mgt.st(); if (s.over) return null; const b = MGTHIEF.bindIdx(s); return { b, h: s.pins[b].h, x: MGTHIEF.pinX(s, b) }; })()")
        if not info: break
        await pg.evaluate(f"__mgt.ev('pointermove', [{info['x']}, 85], 1, 'mouse', {{ hover: true }})")
        n = int(info["h"] / 0.025); await press("W", n); await press("W", round((info["h"] - n * 0.025) / 0.006), True); await press("Space")
        await pg.wait_for_timeout(30)
    out = await res(pg)
    ok(out and out.get("opened") and out.get("broken") == 0, f"{tag}: pin lock with E, mouse hover, W / Shift+W, Space -> {out}")
    # rune rings with the keys
    await pg.evaluate("__mgt.lock({ mech: 'rune', tier: 4, face: 'noble', seed: 8 })"); await pg.wait_for_timeout(500)
    for g in range(6):
        d = await pg.evaluate("(() => { const s = __mgt.st(); if (s.over) return null; const R = s.rings[s.cur]; return ((R.gate - R.a + 540) % 360) - 180; })()")
        if d is None: break
        big = int(abs(d) // 10); await press("E" if d > 0 else "Q", big); rest = abs(d) - big * 10
        await press("D" if d > 0 else "A", int(rest // 2)); rest -= int(rest // 2) * 2
        await press("D" if d > 0 else "A", round(rest / 0.5), True); await press("Space"); await pg.wait_for_timeout(30)
    out = await res(pg)
    ok(out and out.get("opened") and out.get("broken") == 0, f"{tag}: rune lock with Q/E/A/D (+Shift) and Space -> {out}")
    # warded with a mouse drag
    await pg.evaluate("__mgt.lock({ mech: 'warded', tier: 0, seed: 3 })"); await pg.wait_for_timeout(500)
    await pg.evaluate("__mgt.warded('mouse')"); out = await res(pg)
    ok(out and out.get("opened"), f"{tag}: warded lock with a mouse drag -> {out}")
    # Escape walks away
    await pg.evaluate("__mgt.lock({ mech: 'wafer', tier: 1 })"); await pg.wait_for_timeout(500); await kb.press("Escape"); out = await res(pg)
    ok(out and out.get("left") and await gone(pg, "#lockpick"), f"{tag}: Escape walks away -> {out}")
    # the pocket: a careful (Shift) mouse drag
    await pg.evaluate("__mgt.pocket({ pocket: 'pocket', seed: 2 })"); await pg.wait_for_timeout(500); await shot(pg, f"pocket_pc_{lang}.png")
    r = await pg.evaluate("__mgt.steal('mouse', { shiftKey: true })"); out = await res(pg, 9000)
    ok(r["hit"] and out and out.get("hit"), f"{tag}: pickpocket with a careful (Shift) mouse drag -> {out} {r}")
    if lang == "pl":
        await pg.evaluate("__mgt.lock({ mech: 'pin' })"); await pg.wait_for_timeout(500)
        h = await pg.evaluate("document.querySelector('#lockpick .mcg-hint').textContent")
        ok("bolec" in h and "Kółko" in h, f"{tag}: Polish PC hint: {h[:120]}"); await kb.press("Escape"); await res(pg)
    ok(not errs, f"{tag}: no page errors {' | '.join(errs[:3])}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        part = os.environ.get("PART", "")   # PART=pc or PART=phone runs just one (the full run takes a while on a busy machine)
        for lang in os.environ.get("LANGS", "en,pl").split(","):   # LANGS=en for one language
            if part != "pc": await phone(b, lang)
            if part != "phone": await pc(b, lang)
        await b.close()
    print("RESULT", "OK" if not fails else f"FAILED {len(fails)}: " + " | ".join(fails[:6]))
    if fails: sys.exit(1)
asyncio.run(main())
