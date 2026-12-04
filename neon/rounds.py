"""Drive representative V15 outcomes through the Neon Edition's controls."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':950})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'Velvet-Abyss-Neon-Edition.html').as_uri())
    page.locator('#snd').uncheck()
    page.set_default_timeout(16000)
    def room(game):
        page.evaluate("startRun(); S.bank=15000; S.quota=50000; S.vip=true; render()")
        page.locator(f'.va-game-grid .va-{game}').click()
    def click(code):
        page.locator(f'[onclick="{code}"]').first.click()
    def receipt(game):
        page.wait_for_function("(game)=>VA_history[0]?.game===game",arg=game,timeout=18000)
        assert page.evaluate("S.played === 1 && VA_history[0].stake > 0")
    room('slots')
    click('spinSlots()')
    # A randomly triggered bonus must be played before receipt settlement.
    page.wait_for_function("VA_ARM || VA_history[0]?.game==='slots'")
    if page.evaluate("!!VA_ARM"):
        for i in range(3):click(f'vaPickCrate({i})')
        click('vaArmContinue()')
        page.wait_for_function("document.querySelector('.va-slot-banner')?.dataset.mode==='wheel'")
    else:receipt('slots')
    # Use an isolated browser session for timed bonus work to avoid stale callbacks.
    page.reload()
    room('slots')
    page.evaluate("startFS(3)")
    for i in range(3):click(f'vaPickCrate({i})')
    click('vaArmContinue()')
    page.wait_for_function("document.querySelector('.va-slot-banner')?.dataset.mode==='wheel'")
    page.screenshot(path=root/'bonus-1440.jpg',type='jpeg',quality=79)
    page.wait_for_function("document.querySelector('.va-slot-banner')?.dataset.mode==='free'",timeout=15000)
    page.reload()
    room('bj');click('bjDeal()')
    if page.evaluate("!!BJ?.offer"):click('vaBJInsurance(false)')
    if page.evaluate("!!BJ && !BJ.done"):click('bjAct(1)')
    receipt('bj')
    room('plinko');click('dropChip()');receipt('plinko')
    room('crash');click('crashStart()')
    if page.evaluate("!!CR"):click('crashCash()')
    receipt('crash')
    room('mines');click('minesStart()')
    tile=page.evaluate("Array.from({length:25},(_,i)=>i).find(i=>!MN.m.has(i))")
    click(f'minesPick({tile})');click('minesCash()');receipt('mines')
    room('hilo');click('hiloStart()')
    page.locator('.v10-actions button:not([disabled])').filter(has_text='HIGHER').first.click() if page.locator('.v10-actions button:not([disabled])').filter(has_text='HIGHER').count() else page.locator('.v10-actions button:not([disabled])').filter(has_text='LOWER').first.click()
    if page.evaluate("!!HL && !HL.over"):page.get_by_role('button',name='CASH OUT',exact=False).first.click()
    receipt('hilo')
    room('wheel');page.evaluate('S.floor=2;render(true)');click('Broadcast.play()');receipt('wheel')
    room('roul');page.locator('.rt .rc').get_by_text('RED',exact=True).click();click('rSpin()');receipt('roul')
    assert not errors,errors
    print('Slots, bonus wheel, free-spins mode, blackjack, Plinko, Crash, Mines, Hi-Lo, Wheel and Roulette exercised.')
    browser.close()
