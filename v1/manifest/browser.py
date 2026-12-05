"""Verify committed features, resume and shared-ledger settlement in the assembled game."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files'])
    for width,route in [(390,'low'),(1366,'high')]:
        page=browser.new_page(viewport={'width':width,'height':850})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(Path(sys.argv[1]).resolve().as_uri())
        page.get_by_role('button',name='Enter Casino').click()
        page.evaluate("vaNavigate('manifest');Manifest.play()")
        assert page.evaluate('!VA_current && !busy')
        page.evaluate("""S.floor=2;S.turns=1;S.bank=4000;render(true);
        for(let seed=0;;seed++){
          if(ManifestMath.spin(replayRandom(seed)).scatters>=3){
            runSystems().streams.manifest=(seed-0x6d2b79f5)>>>0;break;
          }
        }""")
        page.get_by_role('button',name='Dispatch',exact=True).click()
        page.evaluate('Manifest.play();Manifest.skip()')
        assert page.locator('.mf-routes button').count()==2,errors
        assert page.evaluate("S.bank===3940 && S.turns===0 && VA_history.length===0")
        page.reload();page.get_by_role('button',name='Load session').click()
        assert page.locator('.mf-routes button').count()==2,errors
        page.locator('.mf-routes button').nth(0 if route=='low' else 1).click()
        expected=page.evaluate("JSON.stringify(S.manifest.pending.bonus)")
        page.reload();page.get_by_role('button',name='Load session').click()
        assert page.evaluate('JSON.stringify(S.manifest.pending.bonus)')==expected
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.evaluate('Manifest.skip();Manifest.skip()')
        assert page.evaluate("VA_history.filter(r=>r.game==='manifest').length===1 && !S.manifest.pending && VA_last.stake===60"),errors
        assert not errors,errors
        print(width,route,'lock, final-turn trigger, both reloads, one receipt',flush=True)
        page.close()
