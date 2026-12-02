import asyncio, sys
sys.path.insert(0,'/home/claude/stuck3/tests')
import interrupts_ui as T
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--no-sandbox"]); ctx=await b.new_context(viewport={"width":412,"height":915},has_touch=True)
    await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({tbFast:true, tips:false}))")
    errs=[]; pg,url=await T.boot(ctx,"ftdbg",False,errs); await T.settle(pg)
    print(await T.case_fight_turn(pg))
    await T.interrupt(pg,"close"); await T.settle(pg)
    print("after reload:", await pg.evaluate("JSON.stringify({tbf:!!document.getElementById('tbf'), modal:!!document.querySelector('#modal'), trip:__dbg.save().trip&&__dbg.save().trip.status, ev:__dbg.save().trip&&__dbg.save().trip.event&&__dbg.save().trip.event.id})"))
    print("fought", await T.finish_fight(pg)); await T.settle(pg)
    print("later:", await pg.evaluate("JSON.stringify({tbf:!!document.getElementById('tbf'), modal:!!document.querySelector('#modal'), trip:__dbg.save().trip&&__dbg.save().trip.status})"))
    el=await pg.query_selector(".tab[data-tab=log]")
    bb=await el.bounding_box(); print(bb)
    print(await pg.evaluate("([x,y])=>{const e=document.elementFromPoint(x,y); const c=e&&e.closest('[id]'); return e&&(e.id+'.'+e.className+' <'+(c?c.id:''));}", [bb['x']+bb['width']/2, bb['y']+bb['height']/2]))
    await pg.screenshot(path="/tmp/ft_dbg.png"); print(errs); await b.close()
asyncio.run(main())
