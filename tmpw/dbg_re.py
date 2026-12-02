import asyncio, sys
sys.path.insert(0,'/home/claude/stuck3/tests')
import interrupts_ui as T
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--no-sandbox"]); ctx=await b.new_context(viewport={"width":412,"height":915},has_touch=True)
    errs=[]; pg,url=await T.boot(ctx,"redbg",False,errs); await T.settle(pg)
    await T.case_road_event(pg)
    print("ev before:", await pg.evaluate("JSON.stringify({st:__dbg.save().trip&&__dbg.save().trip.status, ev:__dbg.save().trip&&__dbg.save().trip.event&&__dbg.save().trip.event.id})"))
    await pg.reload(); await T.continue_game(pg)
    print("after:", await pg.evaluate("JSON.stringify({st:__dbg.save().trip&&__dbg.save().trip.status, ev:__dbg.save().trip&&__dbg.save().trip.event&&__dbg.save().trip.event.id, modal:!!document.querySelector('#modal'), txt:(document.querySelector('#modal')||{}).innerText})"))
    print(await pg.evaluate("[...document.querySelectorAll('#modal button')].map(b=>b.className+'|'+(b.dataset.act||'')+'|'+b.textContent.trim().slice(0,30)).join('\\n')"))
    await pg.screenshot(path="/tmp/re_after.png")
    print(errs); await b.close()
asyncio.run(main())
