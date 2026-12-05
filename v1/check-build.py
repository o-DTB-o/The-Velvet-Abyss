"""Exercise the assembled game in Chromium, including mobile and floor settlement."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files'])
 for width in [1366,390]:
  pg=b.new_page(viewport={'width':width,'height':850});errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto(Path(sys.argv[1]).resolve().as_uri());pg.get_by_role('button',name='Enter Casino').click(timeout=4000)
  assert pg.locator('.vault-tile').count()==13,errors
  for room in ['bj','hilo','baccarat','roul','slots','construct','manifest','crash','plinko','mines','wheel','sicbo','keno']:
   pg.evaluate('(r)=>vaNavigate(r)',room);assert pg.locator('.casino-game').count()==1,(room,errors)
   assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),room
  pg.evaluate("vaNavigate('deck');velvetFilters('Slots',true)"); assert pg.locator('.vault-tile').count()==2
  pg.evaluate("vaNavigate('construct')")
  pg.locator('.construct-spin').click();pg.evaluate("Construct.skip()");pg.wait_for_function('!busy');assert pg.evaluate("VA_history[0].game==='construct'")
  pg.evaluate("vaNavigate('bj')");pg.locator('button[onclick="bjDeal()"]').click()
  pg.evaluate("if(BJ?.offer)vaBJInsurance(false);if(BJ&&!BJ.done)bjAct(1)")
  pg.evaluate("vaNavigate('mines')")
  increase=pg.get_by_role('button',name='+ RISK',exact=True)
  decrease=pg.get_by_role('button',name='− RISK',exact=True)
  alarms=pg.locator('.va-data p').filter(has_text='SILENT ALARMS').locator('strong')
  minimum=int(alarms.inner_text())
  assert decrease.is_disabled()
  for offset in (1,2,3):
   increase.click()
   assert int(alarms.inner_text())==minimum+offset
  assert increase.is_disabled()
  decrease.click()
  pg.get_by_role('button',name='TAP THE CAGE',exact=True).click()
  assert increase.is_disabled() and decrease.is_disabled()
  assert pg.evaluate('MN.m.size')==minimum+2
  pg.evaluate("minesPick([...Array(25).keys()].find(i=>!MN.m.has(i)));minesCash()")
  pg.evaluate("saveG();document.querySelectorAll('.win95').forEach(w=>w.remove());loadG()")
  assert pg.evaluate("S.bank>0 && S.turns<12")
  pg.evaluate("v14Choose('exit');tab='hilo';pay(250);markCash(2.1);vaSettle();render(true)")
  assert pg.evaluate('floorJob().done')
  pg.evaluate("S.bank=100000;advance()");pg.get_by_text('The Back Room',exact=True).click()
  assert pg.evaluate("view==='shop' && S.turns===11");pg.evaluate("v10Continue();vaNavigate('deck')")
  assert not errors,errors
  print(width,'13 rooms, filters, cashouts, save/load, floor contract, ransom and shop passed',flush=True);pg.close()
