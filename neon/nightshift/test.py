from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox'])
    for width in (1440,390):
        page=b.new_page(viewport={'width':width,'height':900},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto((Path(__file__).resolve().parents[1]/'Velvet-Abyss-Neon-Edition.html').as_uri())
        page.get_by_text('Enter Casino',exact=True).click()
        page.locator('.va-tile.va-slots').click()
        assert page.locator('.ns-tile').count()==20
        assert page.evaluate("new Set(NightMath.lines.map(s=>s.join())).size===64")
        page.locator('.ns-start').click()
        page.wait_for_function('!busy')
        page.evaluate("vaNavigate('deck');vaNavigate('slots')")
        for i in range(3):
            page.locator('.ns-start').click()
            page.evaluate('NightShift.finish();NightShift.route(true);NightShift.finish();NightShift.finish()')
        assert page.evaluate("VA_history.length===4 && VA_last.shift.bonus && VA_last.shift.boards.length===4 && S.turns===8 && S.nightShift.progress===0")
        page.evaluate('S.fsp=1;S.fspBet=100;render(true);NightShift.play();NightShift.finish()')
        assert page.evaluate('VA_last.stake===0 && S.turns===8 && !S.fsp')
        page.evaluate('saveG()')
        assert page.evaluate("JSON.parse(localStorage.getItem('va-v14')).nightShift.progress===3")
        assert not errors,errors
        print(width,'boards, 64 lines, four-shift dividend, skip, stored shift and save passed',flush=True)
        page.close()
    b.close()
