"""Optional browser smoke test. Set CHROMIUM_BIN to a local Chromium executable."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
GAME = (ROOT / "dist/Velvet-Abyss-Rewired-v1.html").as_uri()
SAVE = "velvet-abyss-rewired-v1"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_BIN"),
        args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader-webgl", "--enable-unsafe-swiftshader"],
    )
    for platform, width, height in [("desktop", 1440, 960), ("mobile", 390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(GAME)
        page.locator('[data-a="start"]').click()
        page.wait_for_selector("canvas.scene")
        page.screenshot(path=ROOT / f"qa/{platform}-lobby.jpg", type="jpeg", quality=76)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        def directory(action):
            if platform == "mobile":
                page.locator('[data-a="drawer"]').click()
            page.locator(f'nav [data-a="{action}"]').click()
        for game in ["slots","plinko","wheel","bj","crash","mines","hilo","roulette","sicbo","baccarat"]:
            # Each table starts with the same adequate bankroll and independent save.
            if game != "slots":
                page.evaluate("localStorage.clear()")
                page.reload()
                page.locator('[data-a="start"]').click()
            directory("go/" + game)
            page.locator('[data-a="rules"]').click()
            page.locator('[data-a="close"]').click()
            page.locator('[data-a="wager"]').click()
            page.wait_for_timeout(760)
            if game == "slots":
                page.screenshot(path=ROOT / f"qa/{platform}-slots.jpg", type="jpeg", quality=76)
                page.locator('[data-a="paytable"]').click()
                assert page.locator('.line-list button').count() == 25
                page.locator('dialog [data-a="line/24"]').click()
            for _ in range(5):
                state = page.evaluate("(k)=>JSON.parse(localStorage.getItem(k))", SAVE)
                q = state["round"]
                if q is None:
                    break
                if q.get("feature"): action = "bank"
                elif game == "bj": action = "stand"
                elif game == "mines": action = "cash" if q["safe"] else "tile-0"
                elif game == "crash": action = "cash" if q["steps"] else "send"
                else: action = "lower" if q["card"] % 13 == 12 else "higher"
                page.locator(f'[data-a="move/{q["id"]}/{action}"]').click()
                page.wait_for_timeout(190)
            assert state["round"] is None and state["last"]["game"] == game
            assert state["serial"] == 1 and state["turns"] == 11
        page.reload()
        page.locator('.hero [data-a="load"]').click()
        assert page.locator(".hud").is_visible()
        assert not errors, errors
        print(platform, "all ten tables, ledger, paytable, and reload passed", flush=True)
        page.close()
    browser.close()
