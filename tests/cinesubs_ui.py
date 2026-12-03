"""Cinematic subtitles (scenes.js [subs]) on phones: python cinesubs_ui.py PORT
Serve game/ with node tests/serve.js PORT (8980-8989 keeps clear of the other screen tests).
At 412x915 and 360x640, Polish and English, ?released&nosamples&intro (the page as players get it, the escape on):
  - the escape's cold open plays through the shared story player with the cinematic style: letterbox bars slide in,
    the caption sits in the lower part on a soft band, warm off-white serif, at least 17 px, readable (light text, dark
    shadow), words fade in one by one and the whole caption is laid out from the start
  - Polish: no line ends in a one-letter word (w, z, i, a, o, u) or a dash: they stay on the next word's line
  - a quoted line in a shot with one named stranger gets the speaker's name in small caps above it
  - act cards ("Akt II: Głodne władztwa") show a small gold "AKT II" over the title and a thin ornamental rule
  - a tap goes to the next shot, holding skips the cold open (character creation comes up), Skip ends a scene
  - reduce motion: the words are simply there; Battery saver: the light style (no blur/glow)
No page errors. Screenshots go to /tmp/cinesubs/ (never commit them)."""
import asyncio, sys, os
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8980"
SHOTS = "/tmp/cinesubs/"
os.makedirs(SHOTS, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

# shots hold for a minute (dur) so a busy machine can't move on by itself while the test looks
# a small scene with the bits the real story uses: narration with one-letter Polish words, a quoted line by one
# named stranger, an act card
DEF = """({ id: "cine_test", title: { en: "Cine test", pl: "Próba" }, shots: [
  { kind: "still", art: "intro-cart", pan: "in", dur: 60000, lines: [
    { en: "The road was quiet and a cold wind came in from the north, over the hills and into the valley.",
      pl: "Droga była cicha, a zimny wiatr szedł z północy, przez wzgórza i w dół doliny, a potem w las i z powrotem." },
    { en: "Then, a sound.", pl: "I wtedy dźwięk." }] },
  { kind: "rig", paint: "night", dur: 60000, actors: [{ who: "party", x: 0.3 }, { who: "npc", name: { en: "Brenna", pl: "Brenna" }, x: 0.7, flip: true }],
    lines: [{ en: "\\"Stay close. Gates bite.\\"", pl: "„Trzymaj się blisko. Wyrwy gryzą.”" }] },
  { kind: "card", dur: 60000, title: { en: "Act II: The Hungry Holds", pl: "Akt II: Głodne władztwa" }, text: { en: "Winter comes early.", pl: "Zima przychodzi wcześnie." } },
] })"""

CAPINFO = """(() => {
  const c = document.querySelector('.sc .sc-cap'); if (!c) return null;
  const cs = getComputedStyle(c), r = c.getBoundingClientRect(), b = getComputedStyle(c, '::before');
  const ws = [...c.querySelectorAll('.sc-w')];
  const lit = ws.filter((w) => +getComputedStyle(w).opacity > 0.9).length;
  return { size: parseFloat(cs.fontSize), fam: cs.fontFamily, color: cs.color, shadow: cs.textShadow, top: r.top, bottom: r.bottom, h: innerHeight,
           band: b.backgroundImage, words: ws.length, lit, text: c.innerText, cine: !!c.closest('.sc-cine'),
           barsIn: document.querySelectorAll('.sc .sc-bar.in').length, still: !!document.querySelector('.sc.sc-still'), lite: !!document.querySelector('.sc.sc-lite') };
})()"""
# a one-letter word (or a dash) must sit on the same line as the word after it
ORPHANS = """(() => {
  const out = [];
  for (const ln of document.querySelectorAll('.sc .sc-cap .sc-ln')) {
    const ws = [...ln.querySelectorAll('.sc-w')];
    ws.forEach((w, i) => { if (/^(\\p{L}|[—–-])$/u.test(w.textContent) && ws[i + 1] && Math.abs(w.getBoundingClientRect().top - ws[i + 1].getBoundingClientRect().top) > 4) out.push(w.textContent + ' ' + ws[i + 1].textContent); });
  }
  return out;
})()"""
LUM = "(c) => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); }"

async def run(b, vp, lang, errs):
    tag = f"{lang}{vp['width']}"
    ctx = await b.new_context(viewport=vp, device_scale_factor=2, locale="pl-PL" if lang == "pl" else "en-US", has_touch=False)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"[{tag}] {e}"))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&intro&net=bc&p=cs{tag}"); await pg.wait_for_timeout(1800)
    if lang == "pl": await pg.evaluate("()=>{ try { I18N.set && I18N.set('pl'); } catch(e){} }")
    # ---- the escape's cold open
    await pg.click(".press"); await pg.click(".mi[data-t=new]")
    await pg.wait_for_selector("#ixcold", timeout=8000)
    await pg.wait_for_timeout(2600)
    ci = await pg.evaluate(CAPINFO)
    ok(ci and ci["cine"], f"[{tag}] cold open plays through the cinematic story player")
    if ci:
        ok(ci["barsIn"] == 2, f"[{tag}] letterbox bars slide in ({ci['barsIn']})")
        ok(ci["size"] >= 17, f"[{tag}] caption size {ci['size']:.1f}px >= 17")
        ok("Cormorant" in ci["fam"], f"[{tag}] elegant serif ({ci['fam'][:30]})")
        lum = await pg.evaluate(f"({LUM})({ci['color']!r})")
        ok(lum > 0.7, f"[{tag}] warm off-white text (luminance {lum:.2f})")
        ok("rgba(0, 0, 0" in ci["shadow"] or "rgb(0, 0, 0" in ci["shadow"], f"[{tag}] dark shadow under the letters")
        ok("gradient" in ci["band"], f"[{tag}] soft band under the caption" if vp["width"] > vp["height"] else f"[{tag}] band style present")
        ok(ci["bottom"] <= ci["h"] and ci["top"] > ci["h"] * 0.45, f"[{tag}] caption in the lower part ({ci['top']:.0f}..{ci['bottom']:.0f} of {ci['h']})")
        ok(ci["words"] > 3 and len(ci["text"]) > 3, f"[{tag}] the whole caption is laid out ({ci['words']} words): {ci['text'][:40]!r}")
        ok(0 < ci["lit"], f"[{tag}] words fade in one by one ({ci['lit']}/{ci['words']} in)")
        ok(not await pg.evaluate(ORPHANS), f"[{tag}] no line ends in a one-letter word")
    await pg.screenshot(path=f"{SHOTS}cold_{tag}.png")
    n0 = await pg.evaluate("+document.querySelector('#ixcold').dataset.shot")
    await pg.mouse.click(vp["width"] // 2, vp["height"] // 2); await pg.wait_for_timeout(500)
    n1 = await pg.evaluate("+(document.querySelector('#ixcold')?.dataset.shot ?? -1)")
    ok(n1 == n0 + 1, f"[{tag}] a tap goes to the next shot ({n0} -> {n1})")
    ok(await pg.evaluate("document.querySelectorAll('#ixcold .sc-bar.in').length") == 0, f"[{tag}] bars stay put between shots (slide in once)")
    await pg.mouse.move(vp["width"] // 2, vp["height"] // 2); await pg.mouse.down(); await pg.wait_for_timeout(900); await pg.mouse.up()
    await pg.wait_for_function("!!document.querySelector('#nm') && !document.querySelector('#ixcold')", timeout=15000)
    ok(True, f"[{tag}] holding skips the cold open, character creation comes up")
    # ---- a story scene with every caption kind
    await pg.evaluate(f"void (window.__cine = SCENES.play({DEF}, {{ id: 'cine' }}))"); await pg.wait_for_timeout(300)
    # the whole caption is laid out from the start (the words only fade in), so the line breaks can be checked now
    for _ in range(40):
        if await pg.evaluate("document.querySelectorAll('#cine .sc-w').length > 0"): break
        await pg.wait_for_timeout(250)
    ok(await pg.evaluate("document.querySelector('#cine')?.dataset.shot") == "0", f"[{tag}] the story shot holds while the test looks")
    ok(not await pg.evaluate(ORPHANS), f"[{tag}] long caption: no line ends in a one-letter word or dash")
    nb = await pg.evaluate("[...document.querySelectorAll('#cine .sc-w')].filter((w) => /^\\p{L}$/u.test(w.textContent)).every((w) => w.closest('.sc-nb'))")
    ok(nb, f"[{tag}] one-letter words are glued to the next word")
    lines = await pg.evaluate("(() => { const c = document.querySelector('#cine .sc-cap'); const tops = new Set([...c.querySelectorAll('.sc-w')].map((w) => Math.round(w.getBoundingClientRect().top))); return tops.size; })()")
    ok(lines <= 6, f"[{tag}] caption fits in a few lines ({lines})")
    await pg.wait_for_timeout(6000); await pg.screenshot(path=f"{SHOTS}still_{tag}.png")
    # (taps are checked on the cold open; here each shot is opened directly, so a busy machine can't skew it)
    await pg.evaluate(f"void (window.__cine = SCENES.play({DEF}, {{ id: 'cine', at: 1 }}))"); await pg.wait_for_timeout(1600)
    who = await pg.evaluate("document.querySelector('#cine .sc-who')?.textContent || ''")
    ok(who == "Brenna", f"[{tag}] speaker name above the spoken line ({who!r})")
    tt = await pg.evaluate("getComputedStyle(document.querySelector('#cine .sc-who')).textTransform") if who else ""
    ok(tt == "uppercase", f"[{tag}] speaker name in small caps")
    await pg.wait_for_timeout(1400); await pg.screenshot(path=f"{SHOTS}speaker_{tag}.png")
    await pg.evaluate(f"void (window.__cine = SCENES.play({DEF}, {{ id: 'cine', at: 2 }}))"); await pg.wait_for_timeout(2600)
    act = await pg.evaluate("document.querySelector('#cine .sc-act')?.textContent || ''")
    h1 = await pg.evaluate("document.querySelector('#cine .sc-card h1')?.textContent || ''")
    ok(act.lower() == ("akt ii" if lang == "pl" else "act ii"), f"[{tag}] act card eyebrow ({act!r})")
    ok(h1 == ("Głodne władztwa" if lang == "pl" else "The Hungry Holds"), f"[{tag}] act card title ({h1!r})")
    ok(await pg.evaluate("!!document.querySelector('#cine .sc-orn path')"), f"[{tag}] thin ornamental rule")
    hs = await pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#cine .sc-card h1')).fontSize)")
    ok(hs >= 26, f"[{tag}] act title is big ({hs:.0f}px)")
    await pg.wait_for_timeout(800); await pg.screenshot(path=f"{SHOTS}card_{tag}.png")
    # the Skip button
    await pg.click("#cine .sc-skip"); await pg.wait_for_timeout(700)
    ok(not await pg.evaluate("!!document.querySelector('#cine')"), f"[{tag}] Skip ends the scene")
    # reduce motion (the system setting) + Battery saver
    await pg.emulate_media(reduced_motion="reduce")
    await pg.evaluate("(() => { const p = JSON.parse(localStorage.getItem('rotn_prefs') || '{}'); p.battSaver = true; localStorage.setItem('rotn_prefs', JSON.stringify(p)); })()")
    await pg.wait_for_timeout(700)
    await pg.evaluate(f"void (window.__cine = SCENES.play({DEF}, {{ id: 'cine' }}))"); await pg.wait_for_timeout(250)
    ci = await pg.evaluate(CAPINFO)
    ok(ci and ci["lite"], f"[{tag}] Battery saver: light style")
    ok(ci and ci["still"] and ci["lit"] == ci["words"], f"[{tag}] reduce motion: the words are simply there ({ci and ci['lit']}/{ci and ci['words']})")
    await pg.evaluate("SCENES.stop(true)")
    await ctx.close()

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for vp in ({"width": 412, "height": 915}, {"width": 360, "height": 640}):
            if os.environ.get("CS_W") and str(vp["width"]) != os.environ["CS_W"]: continue   # CS_W=360 / CS_LANGS=pl: one phone or language
            for lang in (os.environ.get("CS_LANGS") or "pl,en").split(","):
                await run(b, vp, lang, errs)
        await b.close()
    ok(not errs, f"no page errors {errs[:3]}")
    print("cinesubs ok" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
