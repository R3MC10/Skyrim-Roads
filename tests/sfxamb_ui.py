"""sfxamb_ui.py: the ambience mixer switches between town, road, dungeon and the other places without errors, and our
recorded loops (tools/sfxgen.py, amb-bed-*.mp3) load lazily and take over. [sfxgen]
Run:  node tests/serve.js 8927 &   then   python3 tests/sfxamb_ui.py 8927      Prints "sfxamb_ui: ok"."""
import asyncio, os, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8927"
SCENES = [
    ("town", {"scene": "town", "weather": "clear", "tod": "day"}, ["town", "wind-calm"]),
    ("road", {"scene": "wild", "weather": "clear", "tod": "day", "leafy": True, "moving": True, "ground": "grass"}, ["wind-calm", "forest-day"]),
    ("dungeon", {"scene": "dungeon", "weather": "clear", "tod": "day"}, ["cave"]),
    ("inn", {"scene": "inn", "weather": "clear", "tod": "night"}, ["tavern", "hearth"]),
    ("forge", {"scene": "forge", "weather": "clear", "tod": "day"}, ["forge"]),
    ("storm", {"scene": "wild", "weather": "storm", "tod": "night", "water": True}, ["wind-strong", "rain-heavy", "river"]),
    ("blizzard", {"scene": "wild", "weather": "blizzard", "tod": "day", "coldLand": True, "ice": True}, ["blizzard", "ice"]),
    ("camp", {"scene": "wild", "weather": "clear", "tod": "night", "camp": True, "ash": True}, ["ashwind", "campfire"]),
    ("realm", {"scene": "dungeon", "weather": "clear", "tod": "day", "realm": True}, ["realm"]),
    ("marsh", {"scene": "wild", "weather": "clear", "tod": "day", "ground": "marsh", "gate": True, "water": True, "sea": True}, ["marsh", "gate", "sea"]),
]


async def main():
    bad = []
    async with async_playwright() as p:
        chrome = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        try:
            pg = await b.new_page(viewport={"width": 390, "height": 844})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?p=sfxamb&notut&audio")
            await pg.wait_for_timeout(1800)
            await pg.mouse.click(195, 400)   # the first tap wakes the sound
            await pg.wait_for_timeout(800)
            st = await pg.evaluate("SOUND.state")
            if st["ctx"] == "none":
                print("sfxamb_ui: no audio in this browser, skipped")
                return
            for name, w, want in SCENES:
                await pg.evaluate("(w) => SOUND.ambience(w)", w)
                beds = []
                for _ in range(40):   # loops load on first use: wait for them
                    await pg.wait_for_timeout(150)
                    beds = (await pg.evaluate("SOUND.state"))["beds"]
                    if all("f:" + k in beds for k in want):
                        break
                miss = [k for k in want if "f:" + k not in beds]
                print(f"{name:9s} beds: {', '.join(sorted(beds))}")
                if miss:
                    bad.append(f"{name}: loops not playing: {miss}")
            await pg.evaluate("SOUND.set('amb', 0)")   # the slider at zero silences everything
            await pg.wait_for_timeout(300)
            await pg.evaluate("SOUND.set('amb', 0.5)")
            await pg.evaluate("SOUND.ambience({ scene: 'title' })")
            await pg.wait_for_timeout(200)
            if errs:
                bad.append("page errors: " + " | ".join(errs[:5]))
        finally:
            await b.close()
    print("sfxamb_ui: " + ("ok" if not bad else "FAILED\n  " + "\n  ".join(bad)))
    sys.exit(1 if bad else 0)

asyncio.run(main())
