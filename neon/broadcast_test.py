"""Exercise both permanent unlocks and each cabinet's normal controls."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'),args=['--no-sandbox'])
    for width in (1440,390):
        page=browser.new_page(viewport={'width':width,'height':920})
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto((Path(__file__).resolve().parent/'Velvet-Abyss-Neon-Edition.html').as_uri())
        page.get_by_text('Enter Casino',exact=True).click()
        page.locator('.va-tile.va-wheel').click()
        assert page.locator('.broadcast-go').is_disabled()
        page.evaluate('S.floor=2;render(true)')
        page.get_by_role('button',name='Cut One Wire',exact=True).click()
        page.locator('.broadcast-go').click()
        page.evaluate('Broadcast.finish();Broadcast.finish()')
        assert page.evaluate("VA_history.length===1 && VA_last.broadcast.mode===1 && S.turns===11")
        page.evaluate("vaNavigate('keno')")
        assert page.locator('.broadcast-go').is_disabled()
        page.evaluate('S.floor=4;render(true)')
        for address in (2,12,23,31):
            page.locator(f'[data-address="{address}"]').click()
        page.locator('.broadcast-go').click()
        page.wait_for_function('!busy')
        assert page.evaluate("VA_history.length===2 && new Set(VA_last.broadcast.draw).size===8 && S.turns===10")
        assert page.locator('.received').count()==8
        page.reload()
        page.get_by_text('Enter Casino',exact=True).click()
        assert page.evaluate("Broadcast.unlocked('keno') && Broadcast.unlocked('wheel')")
        assert not errors, errors
        print(width,'unlocks, wheel skip, eight packet reveals, ledger and persistence passed',flush=True)
        page.close()
    browser.close()
