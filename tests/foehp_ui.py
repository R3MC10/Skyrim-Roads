"""Combat HUD regression. Run tests/serve.js, then python tests/foehp_ui.py PORT."""
import asyncio
import os
import sys

from playwright.async_api import async_playwright, expect

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
FOE_HP = "#tbf.c2 .c2ov .tbu.foe .tbbar.hp .num"

async def check(browser, width, height, phone):
    context = await browser.new_context(
        viewport={"width": width, "height": height}, has_touch=phone, is_mobile=phone
    )
    try:
        page = await context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        await page.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&tb&p=foehp")
        await page.click(".press")
        await page.click(".mi[data-t=new]")
        await page.fill("#nm", "Tester")
        await page.click("#begin")
        await page.wait_for_function("() => !!window.__dbg?.save()")
        await page.evaluate("""() => {
            document.querySelectorAll('#modal').forEach(m => m.remove());
            const hero = window.__dbg.save();
            const foe = D.ENCOUNTERS.find(e => e.name === 'Skeever');
            const session = new TB.Session(new G.Fight(hero, { ...foe, noGroup: true }));
            session.ehpMax = session.f.ehp0 = session.f.ehp = 70;
            TB.play(session, {}, () => {});
        }""")
        hp = page.locator(FOE_HP)
        await expect(page.locator("#tbf.c2 .c2ov .tbu.foe")).to_be_visible()
        await expect(hp).to_have_text("70 / 70")
        await page.wait_for_function("() => !!document.querySelector('#tbf [data-tba=attack]')")
        await page.evaluate("""() => {
            const session = TB.session;
            session.f.ehp = 0.25;
            TB.redraw(session, { turn: 'me' });
        }""")
        await expect(hp).to_have_text("1 / 70")
        assert await page.evaluate("TB.session.f.ehp === 0.25 && !TB.session.over")

        # Enqueue a living snapshot and then a lethal one. The paced HUD must
        # read the living snapshot even though the simulation is already at zero.
        paced_hp = await page.evaluate("""selector => {
            const session = TB.session;
            session.emit('me', 'First hit', 'me');
            session.f.ehp = 0;
            session.emit('me', 'Final hit', 'me');
            TB.redraw(session, session.advance());
            return document.querySelector(selector)?.textContent;
        }""", FOE_HP)
        assert paced_hp == "1 / 70", paced_hp
        await expect(hp).to_have_text("0 / 70", timeout=10000)
        await expect(page.locator("#tbf .tbdone")).to_be_visible()
        assert await page.evaluate("TB.session.f.ehp === 0 && TB.session.done")
        assert not errors, errors
        print(f"{width}x{height}: live and paced HP, true zero, victory, no page errors")
    finally:
        await context.close()

async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=os.environ.get("CHROME"))
        try:
            await check(browser, 1920, 1080, False)
            await check(browser, 360, 780, True)
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
