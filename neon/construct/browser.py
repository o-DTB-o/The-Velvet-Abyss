"""Browser integration checks against the current offline build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

build = (Path(__file__).resolve().parents[1] / "Velvet-Abyss-Neon-Edition.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"), args=["--no-sandbox"])
    for width, height in [(1440, 950), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="no-preference")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(build)
        page.get_by_role("button", name="Enter Casino", exact=True).click()
        page.locator(".va-tile.va-construct").click()
        assert page.locator(".construct-reel").count() == 6
        assert page.locator(".construct-reel .construct-cell").count() == 24
        assert page.get_by_text("4,096 WAYS", exact=True).is_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if width == 1440:
            assert page.locator(".construct-spin").bounding_box()["y"] < height - 80
        page.get_by_role("button", name="Paytable", exact=True).click()
        assert page.locator(".construct-help tbody tr").count() == 12
        page.locator(".win95").last.get_by_role("button", name="Close", exact=True).click()
        page.locator(".construct-spin").click()
        page.evaluate("Construct.skip()")
        page.wait_for_function("!busy")
        assert page.evaluate("VA_history[0].game === 'construct' && VA_history[0].stake === 250")
        page.evaluate("S.bank=100000; S.quota=900000; render()")
        page.get_by_role("button", name="Overclock 3×", exact=True).click()
        page.locator(".construct-spin").click()
        page.evaluate("Construct.skip()")
        page.wait_for_function("!busy")
        assert page.evaluate("VA_history[0].stake === 750")
        page.get_by_role("button", name="Buy Breach", exact=True).click()
        page.get_by_role("button", name="10 spins · $25,000", exact=True).click()
        page.evaluate("Construct.skip()")
        page.wait_for_function("!busy")
        assert page.evaluate("VA_history[0].stake === 25000 && S.turns === 9")
        assert page.evaluate("S.construct.last.frame.feature")
        page.locator("nav").get_by_role("button", name="Save", exact=True).click()
        assert page.evaluate("JSON.parse(localStorage.getItem('va-v14')).construct.last.frame.feature")
        assert not errors, errors
        print(width, "ways, paytable, base/overclock/buy settlement and save passed", flush=True)
        page.close()
    browser.close()
