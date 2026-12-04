"""Phone cabinet geometry, live touch drops, hosts and the service ledger."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'),args=['--no-sandbox'])
 for w in (320,390):
    g=b.new_page(viewport={'width':w,'height':820},is_mobile=True,has_touch=True,reduced_motion='reduce')
    errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    g.goto((Path(__file__).resolve().parents[1]/'Velvet-Abyss-Neon-Edition.html').as_uri())
    g.get_by_text('Enter Casino',exact=True).tap()
    for room in g.evaluate('NEON_DIRECTORY.slice()'):
        g.evaluate('room=>vaNavigate(room)',room)
        assert g.locator('.studio-host').count()==1,room
    g.evaluate("vaNavigate('plinko')")
    for n in (8,12,16):
        g.locator(f'button[onclick="plCfg({n},-1)"]').tap()
        board=g.locator('#pb').bounding_box()
        assert 0<=board['x'] and board['x']+board['width']<=w,(w,board)
        assert g.locator('.casino-pockets span').count()==n+1
        g.locator('button[onclick="dropChip()"]').tap()
        g.wait_for_function('!busy && !PB2.balls.length')
    assert g.evaluate("VA_history.filter(r=>r.game==='plinko').length===3")
    g.evaluate("startRun();vaNavigate('slots')")
    for i in range(5):
        g.locator('.ns-start').tap();g.evaluate('NightShift.finish()')
        if i==3:
            g.get_by_role('button',name='Take $30 guaranteed').tap()
            assert g.evaluate("VA_last.shift.route==='cash'")
        assert g.evaluate('VA_last.shift.service')==(300 if i<4 else 0)
    assert not errors,errors
    print(w,'all room hosts, three touch drops, contract cap and cash choice passed',flush=True)
    g.close()
 b.close()
