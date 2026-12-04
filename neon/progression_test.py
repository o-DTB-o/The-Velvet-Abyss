"""Verify rule settlement, branch costs, and no-cost Construct reviews in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'), args=['--no-sandbox'])
    for width in (1440,390):
        page = browser.new_page(viewport={'width':width,'height':950})
        errors=[]
        page.on('pageerror', lambda error:errors.append(str(error)))
        page.goto((Path(__file__).resolve().parent/'Velvet-Abyss-Neon-Edition.html').as_uri())
        page.get_by_text('Enter Casino',exact=True).click()
        page.get_by_role('button',name='Choose floor contract').click()
        page.get_by_role('button',name='Clean Exit · Voluntarily',exact=False).click()
        page.evaluate("""()=>{tab='hilo';pay(250);markCash(2.1);vaSettle();
            tab='mines';pay(250);markCash(1.5);vaSettle();render(true);}""")
        assert page.evaluate("floorJob().done && runSystems().burner && runSystems().charges===1")
        page.evaluate("S.bank=1e6;advance()")
        page.get_by_text('The Back Room',exact=True).click()
        assert page.evaluate("view==='shop' && S.turns===11")
        page.get_by_text('Reroll offer 1',exact=True).click()
        assert page.evaluate("runSystems().charges===0")
        page.evaluate("v10Continue();advance()")
        page.get_by_text('The Icebox',exact=True).click()
        assert page.evaluate("view==='floor' && S.turns===13 && !floorJob().id")
        page.locator('.va-tile.va-construct').click()
        page.locator('.construct-spin').click()
        page.evaluate("Construct.skip()")
        page.wait_for_function("!busy")
        snapshot=page.evaluate("[S.bank,S.turns,VA_history.length,JSON.stringify(runSystems().streams)]")
        page.locator('.round-slip summary').click()
        page.get_by_role('button',name='Review cascades').click()
        assert snapshot==page.evaluate("[S.bank,S.turns,VA_history.length,JSON.stringify(runSystems().streams)]")
        assert not errors,errors
        print(width,'contracts, shop charge, routes and read-only review passed',flush=True)
        page.close()
    browser.close()
