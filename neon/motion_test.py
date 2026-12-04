"""Verify that fast-forward uses the same ledger settlement as normal playback."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

build = (Path(__file__).resolve().parent / 'Velvet-Abyss-Neon-Edition.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'), args=['--no-sandbox'])
    for width in (1440, 390):
        page = browser.new_page(viewport={'width':width,'height':950}, reduced_motion='no-preference')
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(build)
        page.get_by_role('button',name='Enter Casino',exact=True).click()
        assert page.locator('.neon-atmosphere').count()==1
        assert page.locator('#screen').evaluate("(e)=>e.classList.contains('neon-lobby-motion')")
        page.locator('.va-game-grid .va-roul').click()
        assert page.locator('.neon-event-signal').count()==1
        for game, action in (('roul','rSpin()'),('plinko','dropChip()'),('wheel','Broadcast.play()'),('slots','NightShift.play()')):
            outcomes=[]
            for mode in ('normal','skip','reduced'):
                page.evaluate("""([game,mode])=>{
                    startRun(); S.floor=2;runSystems().seed=163115;runSystems().streams={}; S.vip=true; S.bank=15000; S.quota=50000;
                    casinoSet('motion',mode==='reduced'?'off':'system');
                    vaNavigate(game);
                    if(game==='roul')rBet('red');
                    let state=163115;
                    Math.random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296;};
                }""",[game,mode])
                page.locator(f'button[onclick="{action}"]').first.click()
                if mode=='skip':
                    page.get_by_role('button',name='Show result' if game in ('slots','wheel') else 'Skip reveal').click()
                page.wait_for_function('!vaActive()',timeout=8000)
                outcomes.append(page.evaluate("""()=>({bank:S.bank,hits:VA_history.length,quota:S.quota,net:VA_last.net,
                    result:tab==='roul'?RW.last:tab==='wheel'?WZ.res:VA_history[0].returned,turns:S.turns})"""))
            assert outcomes[0]==outcomes[1]==outcomes[2],(game,outcomes)
            assert outcomes[0]['hits']==1
        page.evaluate("""()=>{startRun();S.quota=50000;casinoSet('motion','system');vaNavigate('bj');bjDeal();}""")
        if page.get_by_role('button',name='Skip reveal').is_visible():
            page.get_by_role('button',name='Skip reveal').click()
            assert not page.locator('.v13-motion-active').count()
        page.evaluate("""()=>{if(BJ?.offer)vaBJInsurance(false);if(BJ&&!BJ.done)bjAct(1);}""")
        page.wait_for_function('!vaActive()')
        page.evaluate("""()=>{startRun();S.bank=20000;S.quota=6500;advance();}""")
        page.get_by_text('The Icebox',exact=True).click()
        assert page.evaluate("view==='floor' && S.floor===1 && S.turns===13")
        assert not errors,errors
        print(width,'ambient and room effects, floor reveal, card skip, and equal roulette/plinko/wheel/slots settlements passed',flush=True)
        page.close()
    browser.close()
