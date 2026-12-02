"""Browser checks for the offline build. CHROMIUM_BIN can select a local executable."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox'])
    for width,height in [(1440,950),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.set_default_timeout(7000)
        page.goto((root/'Velvet-Abyss-Neon-Edition.html').as_uri())
        page.get_by_role('button',name='Enter Casino',exact=True).click()
        assert page.locator('.va-game-grid button').count()==11
        assert page.locator('#va-bookmarks').is_visible()
        assert page.locator('#log').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for room in ['slots','bj','roul','crash','plinko','mines','hilo','wheel','sicbo','baccarat']:
            page.locator('.va-game-grid .va-'+room).click()
            assert page.locator('.va-stage').get_attribute('data-g')==room
            if room=='slots':
                page.get_by_role('button',name='PAYTABLE',exact=True).click()
                assert page.locator('.v14-pay-grid button').count()==25
                page.locator('.v14-pay-grid button').last.click()
                page.locator('.v14-pay-window').get_by_role('button',name='CLOSE',exact=True).click()
                page.screenshot(path=root/f'slots-{width}.jpg',type='jpeg',quality=82)
            page.locator('nav.va-nav').get_by_role('button',name='Casino Floor',exact=True).click()
        page.screenshot(path=root/f'lobby-{width}.jpg',type='jpeg',quality=82)
        page.locator('.va-game-grid .va-sicbo').click()
        page.get_by_role('button',name='ROLL DICE',exact=True).click()
        assert page.evaluate('VA_history[0]?.game')=='sicbo'
        page.locator('nav.va-nav').get_by_role('button',name='Ghost Baccarat',exact=True).click()
        page.get_by_role('button',name='DEAL COUP',exact=True).click()
        assert page.evaluate('VA_history[0]?.game')=='baccarat'
        page.locator('nav.va-nav').get_by_role('button',name='Save',exact=True).click()
        assert page.evaluate('JSON.parse(localStorage.getItem("va-v14")).vaPreview.last.game')=='baccarat'
        assert not errors,errors
        print(width,'ten rooms, paytable, two live wagers, save and shell passed',flush=True)
        page.close()
    browser.close()
