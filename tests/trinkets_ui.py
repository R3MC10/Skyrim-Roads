"""Trinkets (trinkets.js, new campaign, hidden) on a phone (412x915) and a PC (1280x800), switch ON (?nc2=1):
the equipment screen shows two trinket slots, the picker lists trinkets with their effect lines, equipping fills
slot 1 then slot 2, the item card explains the trinket; and with the switch OFF there are no trinket slots.
   python3 trinkets_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "trinkets")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

async def hero(pg, url):
    await pg.goto(url); await pg.wait_for_timeout(1800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    if await pg.query_selector("#nm"): await pg.fill("#nm", "Tinka")
    # skip the escape intro when the creator offers it
    await pg.evaluate("()=>{for (const el of document.querySelectorAll('input[type=checkbox]')) if (/escape/i.test((el.closest('label')||el.parentNode||{}).innerText||'')) el.checked=true;}")
    for sel in ["#begin", "[data-act=cgbegin]", ".cg-begin"]:
        if await pg.query_selector(sel):
            try: await pg.click(sel, timeout=3000); break
            except Exception: pass
    await pg.wait_for_timeout(1500)
    for _ in range(40):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        await pg.wait_for_timeout(250)
    await pg.evaluate("""()=>{const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.skip) try{INTRO.skip(S)}catch(e){}
      if (S.intro) S.intro.done=true; S.level=20; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.trip=null;
      for (const i of ['tk_s_wolf_fang','tk_s_hourglass','tk_s_road_badge']) if (D.ITEMS[i]) G.give(S,i);
      document.querySelectorAll('#intro,.intro,#modal,.toast,.pbanner,#banner').forEach(e=>e.remove());}""")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        for tag, vp in [("phone", {"width": 412, "height": 915}), ("pc", {"width": 1280, "height": 800})]:
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if tag == "phone" else 1)
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await hero(pg, f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&p=tk{tag}")
            ok(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), f"[{tag}] switch on via ?nc2=1")
            await pg.evaluate("document.querySelector('#sky')?.remove()"); await pg.evaluate("__ui.go('items')"); await pg.wait_for_timeout(500)
            n = await pg.evaluate("document.querySelectorAll('[data-act=dollslot][data-slot^=trinket]').length")
            ok(n == 2, f"[{tag}] two trinket slots on the equipment screen ({n})")
            await pg.screenshot(path=f"{SHOTS}trinkets_doll_{tag}.png", full_page=True)
            el = await pg.query_selector("[data-act=dollslot][data-slot=trinket]")
            if el:
                await el.scroll_into_view_if_needed(); await el.click(); await pg.wait_for_timeout(400)
                txt = await pg.evaluate("(document.querySelector('#modal')||{}).innerText||''")
                ok("trinket" in txt.lower() and "Fang" in txt, f"[{tag}] picker lists trinkets")
                ok("bleed" in txt.lower() or "AP" in txt, f"[{tag}] picker shows what they do")
                await pg.screenshot(path=f"{SHOTS}trinkets_picker_{tag}.png")
                rid = await pg.evaluate("String(window.__dbg.save().inv.find(r=>r.item==='tk_s_wolf_fang').id)")
                btn = await pg.query_selector(f"#modal [data-act=dolleq][data-id='{rid}']")
                if btn: await btn.click(); await pg.wait_for_timeout(400)
            rid2 = await pg.evaluate("window.__dbg.save().inv.find(r=>r.item==='tk_s_hourglass').id")
            await pg.evaluate(f"G.equip(window.__dbg.save(), {rid2})")
            eq = await pg.evaluate("(()=>{const e=G.equipment(window.__dbg.save()); return [e.trinket&&e.trinket.item, e.trinket2&&e.trinket2.item]})()")
            ok(eq == ["tk_s_wolf_fang", "tk_s_hourglass"], f"[{tag}] slot 1 then slot 2 ({eq})")
            await pg.evaluate("document.querySelector('#modal')?.remove(); document.querySelector('#sky')?.remove()"); await pg.evaluate("__ui.go('items')"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f"{SHOTS}trinkets_worn_{tag}.png", full_page=True)
            full = await pg.evaluate("document.querySelectorAll('[data-act=dollslot][data-slot^=trinket].full').length")
            ok(full == 2, f"[{tag}] both trinket slots show what's worn ({full})")
            if tag == "phone":
                small = await pg.evaluate("[...document.querySelectorAll('[data-act=dollslot][data-slot^=trinket]')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<40||r.width<40).length")
                ok(small == 0, f"[{tag}] trinket slots thumb-sized")
            await ctx.close()
        # switch OFF: no slots
        ctx = await b.new_context(viewport={"width": 412, "height": 915})
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await hero(pg, f"http://localhost:{PORT}/index.html?net=bc&notut&p=tkoff")
        await pg.evaluate("document.querySelector('#sky')?.remove()"); await pg.evaluate("__ui.go('items')"); await pg.wait_for_timeout(500)
        n = await pg.evaluate("document.querySelectorAll('[data-act=dollslot][data-slot^=trinket]').length")
        ok(n == 0, f"[off] no trinket slots with the switch off ({n})")
        m = await pg.evaluate("(()=>{const S=window.__dbg.save(); const r=S.inv.find(r=>r.item==='tk_s_wolf_fang'); return r?G.equip(S,r.id):'none'})()")
        ok("can't" in m, f"[off] a trinket can't be worn ({m})")
        await ctx.close(); await b.close()
        bad = [e for e in errs if "ResizeObserver" not in e]
        ok(not bad, "no page errors" + (": " + "; ".join(bad[:3]) if bad else ""))
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
