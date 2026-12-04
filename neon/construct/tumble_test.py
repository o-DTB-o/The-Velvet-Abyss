"""Play back the same seeded three-tumble round at multiple speeds."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

build = (Path(__file__).resolve().parents[1] / 'Velvet-Abyss-Neon-Edition.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'), args=['--no-sandbox'])
    for width in [1440, 390]:
        snapshots = []
        for mode in ['normal', 'quick', 'reduced', 'skip']:
            page = browser.new_page(viewport={'width':width,'height':950},reduced_motion='reduce' if mode=='reduced' else 'no-preference')
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(build)
            page.get_by_role('button',name='Enter Casino',exact=True).click()
            page.locator('.va-tile.va-construct').click()
            page.evaluate("""mode=>{
              runSystems().seed=60;runSystems().streams={};
              casinoSet('speed',mode==='quick'?'quick':'normal');
              const original=ConstructMath.createRound;
              ConstructMath.createRound=options=>{
                let seed=60;
                const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
                const result=original({...options,rng});
                window.tumbleFixture=result;
                return result;
              };
              window.cabinet=document.querySelector('.construct-cabinet');
              window.seen=[];
              window.tileBefore={};
              new MutationObserver(()=>{
                const stage=cabinet.className;
                const cells=[...cabinet.querySelectorAll('[data-tile]')];
                if(stage.includes('phase-code-purge')){
                  tileBefore=Object.fromEntries(cells.filter(e=>!e.classList.contains('marked')).map(e=>[e.dataset.tile,e]));
                }
                if(stage.includes('phase-gravity-drop')){
                  const stable=Object.entries(tileBefore).every(([id,el])=>cabinet.querySelector('[data-tile="'+id+'"]')===el);
                  seen.push(stable);
                }
              }).observe(cabinet,{attributes:true,attributeFilter:['class']});
            }""",mode)
            page.locator('.construct-spin').click()
            if mode=='skip':
                page.get_by_role('button',name='Show result').click()
                page.evaluate('Construct.skip();Construct.skip()')
            if mode=='normal':
                page.wait_for_function("cabinet.classList.contains('phase-gravity-drop')")
                page.set_viewport_size({'width':width-15,'height':900})
                # Exercise the visibility recovery handler even in headless Chromium.
                page.evaluate("""()=>{
                  Object.defineProperty(document,'hidden',{configurable:true,value:true});
                  document.dispatchEvent(new Event('visibilitychange'));
                  delete document.hidden;
                  document.dispatchEvent(new Event('visibilitychange'));
                }""")
            page.wait_for_function('!busy',timeout=20000)
            assert page.evaluate("cabinet===document.querySelector('.construct-cabinet')")
            if mode!='skip':
                assert page.evaluate('seen.length>=3 && seen.every(Boolean)')
            assert page.evaluate("""()=> {
              const shown=[...cabinet.querySelectorAll('.construct-reel')].map(reel=>[...reel.querySelectorAll('[data-symbol]')].map(el=>+el.dataset.symbol));
              return JSON.stringify(shown)===JSON.stringify(S.construct.last.frame.grid);
            }""")
            assert not errors,errors
            snapshots.append(page.evaluate("""()=>({grid:S.construct.last.frame.grid,win:S.construct.last.win,
            bank:S.bank, turns:S.turns, ledger:VA_history, bonus:tumbleFixture.state,
            wins:tumbleFixture.frames.filter(f=>f.stage==='Evaluate Ways').map(f=>f.amount)})"""))
            assert len(snapshots[-1]['ledger'])==1
            page.close()
        assert all(snapshot==snapshots[0] for snapshot in snapshots)
        print(width,'three real tumbles, stable DOM cells, final board, and identical settlement in all modes',flush=True)
    browser.close()
