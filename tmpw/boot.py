import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--no-sandbox"]); ctx=await b.new_context(viewport={"width":412,"height":915},has_touch=True)
    pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.goto("http://localhost:8896/index.html?net=bc&notut&tb&games&p=boot1"); await pg.wait_for_selector(".press")
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(1500)
    print(await pg.evaluate("[...document.querySelectorAll('button,[data-t],#nm,#begin')].slice(0,40).map(e=>e.id||e.dataset.t||e.dataset.act||e.textContent.trim().slice(0,20)).join(' | ')"))
    await pg.fill("#nm","Boot"); await pg.click("#begin"); await pg.wait_for_timeout(4000)
    print("dbg", await pg.evaluate("!!(window.__dbg&&window.__dbg.save())"), await pg.evaluate("window.__dbg&&window.__dbg.save()&&JSON.stringify({loc:__dbg.save().location,intro:__dbg.save().intro})"))
    print(await pg.evaluate("[...document.querySelectorAll('#modal button, .sc-skip, button')].slice(0,30).map(e=>e.className+':'+e.textContent.trim().slice(0,25)).join(' | ')"))
    print("errs",errs); await b.close()
asyncio.run(main())
