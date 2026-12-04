"""Assemble the offline neon edition on top of the original V15 source."""
import base64
import argparse
import json
import re
from pathlib import Path

here = Path(__file__).resolve().parent
args = argparse.ArgumentParser(description=__doc__)
args.add_argument('--disable-construct-buys', action='store_true', help='Omit The Construct feature buys and reject attempts to invoke them.')
args.add_argument('--output', type=Path, help='Write the offline build to a different path.')
options = args.parse_args()
construct = here / 'construct'

def image_url(path):
    return 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode()

base = here.parent / 'The Velvet Abyss.html'
if not base.exists():
    base = here.parent / 'rew/The Velvet Abyss.html'
source = base.read_text()
css = (here / 'neon.css').read_text() + '\n' + (here / 'casino.css').read_text()
css += '\n' + (construct / 'table.css').read_text() + '\n' + (here / 'motion.css').read_text()
css += '\n:root{--construct-bunker:url(' + image_url(construct / 'bunker.webp') + ')}'
for portrait in range(6):
    css += f'\n.construct-symbol.symbol-{portrait}' + '{--portrait:url(' + image_url(construct / f'portrait-{portrait}.webp') + ')}'
for room in sorted((here/'rooms').glob('*.webp')):
    css += f'\n.va-{room.stem},.va-stage[data-g="{room.stem}"]' + '{--room-art:url('+image_url(room)+')}'
css += (here/'rooms.css').read_text()+(here/'broadcast.css').read_text()
css += (here/'nightshift/table.css').read_text()
for i in range(7):
    css += f'\n.ns-tile.art-{i}'+'{--ns-art:url('+image_url(here/'nightshift'/f'{i}.webp')+')}'
css += (here/'studio/table.css').read_text()
for host in ['iris','vic','kit']:
    css += f'\n.studio-host.{host}'+'{--host:url('+image_url(here/'studio'/f'{host}.webp')+')}'
art = here / 'arcade.webp'
if art.exists():
    css += "\n:root{--neon-hero:url('data:image/webp;base64," + base64.b64encode(art.read_bytes()).decode() + "')}"
# The index order remains the same, so artwork cannot affect scoring.
names = ['Cherry', 'Visor bust', 'Lucky Seven', 'Diamond', 'CRT terminal', 'Sunset', 'Wild', 'Data scatter']
paths = ['cherry', 'bust', 'seven', 'diamond', 'terminal', 'sunset', 'wild', 'scatter']
sprites = ['data:image/webp;base64,' + base64.b64encode((here / 'symbols' / (name + '.webp')).read_bytes()).decode() for name in paths]
source = re.sub(r'const VA_SYMBOLS=\[[^\n]+\];', lambda _: 'const VA_SYMBOLS=' + json.dumps(sprites) + ';', source, count=1)
source = re.sub(r'const VA_SYM_NAMES=\[[^\n]+\];', lambda _: 'const VA_SYM_NAMES=' + json.dumps(names) + ';', source, count=1)
source = source.replace('if(s<6&&VA_SPR[s]?.naturalWidth)', 'if(VA_SPR[s]?.naturalWidth)', 1)
# Read speed once when a round starts so the reels and settlement use one clock.
spin_start = source.index('function doSpin(fs) {')
spin_end = source.index('function resolve(fs, r)', spin_start)
spin = source[spin_start:spin_end]
spin = spin.replace('const t = performance.now()', "const pace = !fs && casinoOptions.speed === 'quick' ? .55 : 1; const t = performance.now()")
spin = spin.replace('900 + c * 280', '(900 + c * 280) * pace')
spin = spin.replace(' + 380', ' + 380 * pace')
spin = spin.replace('900 + 4 * 280 + (wc.length ? 850 : 350)', '(900 + 4 * 280 + (wc.length ? 850 : 350)) * pace')
spin = spin.replace('setTimeout(() => { snd.', 'neonAccent(() => { snd.')
spin = spin.replace('setTimeout(() => resolve(fs, r),', "neonTimedReveal('slots', () => resolve(fs, r),")
source = source[:spin_start] + spin + source[spin_end:]

def replace_once(old, new):
    assert source.count(old) == 1, old
    return source.replace(old, new, 1)

# Only shorten phases that already have a selected result. Crash retains its live clock.
source = replace_once('setTimeout(fsNext, win || e.sc', "neonTimedReveal('slots', fsNext, win || e.sc")
source = replace_once('setTimeout(() => startFS(8 + (e.sc', "neonTimedReveal('slots', () => startFS(8 + (e.sc")
source = replace_once("setTimeout(() => { SL.mode = 'grid'; st(); fsNext() ;}, 1600)",
                      "neonTimedReveal('slots', () => { SL.mode = 'grid'; st(); fsNext() ;}, 1600)")
source = replace_once('setTimeout(() => {    \nconst wd = WH[i];', "neonTimedReveal('slots', () => {    \nconst wd = WH[i];")
source = replace_once('const u = Math.min(1, (now - W.s) / 4500);', 'const u = neonMotionReduced()?1:Math.min(1, (now - W.s) / 4500);')
source = replace_once('PB2.balls.push(ball); setTimeout(() =>', "PB2.balls.push(ball); neonTimedReveal('plinko', () =>")
source = replace_once('setTimeout(() => {    \nRW.a = (RW.v13Start', "neonTimedReveal('roul', () => {    \nRW.a = (RW.v13Start")
source = replace_once('RW.s = 0; RW.last = r; let gross', 'RW.s = 0; RW.last = r; neonRouletteLand = performance.now(); let gross')
source = replace_once("WZ.res = '';\n  setTimeout(() => {", "WZ.res = '';\n  neonTimedReveal('wheel', () => {")
source = replace_once('setTimeout(()=>{if(id!==V13_sequence', 'neonCardLock(root,()=>{if(id!==V13_sequence')
source = replace_once("const V13_REDUCED=matchMedia('(prefers-reduced-motion: reduce)');", 'const V13_REDUCED={get matches(){return neonMotionReduced();}};')
source = replace_once("const V10_REDUCED=matchMedia('(prefers-reduced-motion: reduce)');", 'const V10_REDUCED={get matches(){return neonMotionReduced();}};')
source = replace_once("if(surface && !matchMedia('(prefers-reduced-motion: reduce)').matches)", "if(surface && !neonMotionReduced())")
burst_start = source.index('function burst(n = 45)')
burst_end = source.index('\n', burst_start)
burst = source[burst_start:burst_end]
burst = burst.replace('for (let i', 'if(neonMotionReduced())return; for (let i', 1)
burst = burst.replace('Math.random()', 'neonEffectsRandom()').replace('rnd(30)', 'Math.floor(neonEffectsRandom()*30)').replace('rnd(4)', 'Math.floor(neonEffectsRandom()*4)')
burst = burst.replace("pick(['#ffd75e', '#3dff8c', '#ff4d4d', '#4db8ff'])", "['#ffd75e', '#3dff8c', '#ff4d4d', '#4db8ff'][Math.floor(neonEffectsRandom()*4)]")
source = source[:burst_start] + burst + source[burst_end:]



source = replace_once('rnd = n => Math.floor(Math.random() * n)', 'rnd = n => Math.floor(tableRandom() * n)')
source = source.replace('80 + rnd(200)', '80 + Math.floor(Math.random()*200)').replace('100 + rnd(120)', '100 + Math.floor(Math.random()*120)')
source = replace_once('VA_last=q;VA_history.unshift(q);','VA_last=q;VA_history.unshift(q);contractSettlement(q);')
source = replace_once('const m = mMult(); MN.over = true;', 'const m = mMult(); markCash(m); MN.over = true;')
source = replace_once("h.over = 1; h.ts = performance.now(); h.msg = 'CASHED OUT", "markCash(m); h.over = 1; h.ts = performance.now(); h.msg = 'CASHED OUT")
source = replace_once('const m = c.m; crashEnd(c, true);','const m = c.m; if(!automatic)markCash(m); crashEnd(c, true);')
source = replace_once('function crashCash() { const c = CR;', 'function crashCash(automatic=false) { const c = CR;')
source = replace_once('c.m=CAC; return crashCash();','c.m=CAC; return crashCash(true);')
source=source.replace('g.gain.value = v;', "v*=audioScale(t==='music'?casinoOptions.musicLevel:casinoOptions.cues); if(!v)return; g.gain.value = v;")
source=source.replace("'triangle', .035", "'triangle', .035, true").replace("'square', .012); i++", "'square', .012, true); i++")
source=source.replace('t = "square", v = .04)', 't = "square", v = .04, musicCue=false)').replace("t==='music'?casinoOptions", "musicCue?casinoOptions")
# All remaining direct legacy draws here are game decisions except window position
# and the simulated spectators, which have their own visual randomness.
source = '\n'.join(line if 'w.style.left = (x ??' in line or 'const mkBots =' in line
                   else line.replace('Math.random()', 'tableRandom()') for line in source.split('\n'))
source=replace_once("if(c.id==='payload')done=", "if(c.id==='exit')done=q.game==='hilo'&&q.manualCash>=2;if(c.id==='payload')done=")
source=replace_once("if(done){c.done=true;S.bank+=200;", "if(done){c.done=true;rewardJob();S.bank+=200;")
source=source.replace('VA_current={id:++VA_round','VA_current={...roundStamp(),id:++VA_round')
source=replace_once('function v11Quote(base,game,mk){base=Math.max(0,Math.round(base));const q=VA_current;', 'function v11Quote(base,game,mk,q=VA_current){base=Math.max(0,Math.round(base));')
# Replace only the old painted backing. The existing peg, ball and pocket
# renderer remains in charge of gameplay geometry for every row setting.
plinko_start = source.index("  let g = x.createLinearGradient", source.index("const W = 760, H = 450, n = PB2.n"))
plinko_end = source.index("  for (let r = 0; r < n; r++)", plinko_start)
source = source[:plinko_start] + "  paintRelayGlass(x,n,dx,y0,rh,by);\n" + source[plinko_end:]
plinko_panel = source.index("  const b = bt('plinko'), mx = M[0];", plinko_start)
plinko_panel_end = source.index("  // V13: a guided collision sequence", plinko_panel)
panel = source[plinko_panel:plinko_panel_end].replace("'#061428'", "'#150f1be8'").replace("'#1a7aff'", "'#977550'")
source = source[:plinko_panel] + panel + source[plinko_panel_end:]
result = 'data.results[g]={...result,choice,returned};'
assert source.count(result) == 1
source = source.replace(result, result + '''
    const trail = (data.trail ||= {});
    trail[g] = [...(trail[g] || []).slice(-17), result.winner];
''', 1)

script = '\n'.join(path.read_text() for path in (here / 'neon.js', here / 'casino.js', construct / 'engine.js', construct / 'table.js', here / 'motion.js', here / 'progression.js', here / 'broadcast.js', here/'nightshift/engine.js', here/'nightshift/table.js', here/'studio/table.js',here/'studio/plinko.js'))
script = script.replace('__CONSTRUCT_BUYS__', str(not options.disable_construct_buys).lower())
# Settle through the existing ledger, with a room-specific ceiling after relic effects.
quote = 'const r=v11Quote(res.base,game,mk);S.bank+=r.v;'
assert source.count(quote) == 1
source = source.replace(quote, 'const r=v11Quote(res.base,game,mk);if(Number.isFinite(res.cap))r.v=Math.min(r.v,res.cap);S.bank+=r.v;', 1)

mount = "$('#view').innerHTML=vaNavBar()+`"
assert source.count(mount) == 1
source = source.replace(mount, "neonMountFloor(vaNavBar()+`", 1)
source = source.replace("${vaWire()}</div>`;reglog();vaLedger();vaBookmarks();if(tab!==", "${vaWire()}</div>`);reglog();vaLedger();vaBookmarks();if(tab!==", 1)
source = source.replace('<title>The Velvet Abyss · The Satin Wire</title>', '<title>The Velvet Abyss · Neon Edition</title>', 1)
source = source.replace('</head>', '<style>\n' + css + '\n</style>\n</head>', 1)
source = source.replace('<div id="app">', '<div id="app">\n<div id="neon-title"><strong>The Velvet Abyss</strong><span aria-hidden="true">MIRAGE NAVIGATOR</span></div>', 1)
boot = 'newRun(); S = null; render();'
assert source.count(boot) == 1
# The Neon hero already has its own artwork. Drop the inherited Satin Wire
# marquee and the two presentation wrappers that insert it.
marquee = '// Pixel marquee drawn once per lobby render.'
assert source.count(marquee) == 1
marquee_start = source.index(marquee)
boot_start = source.index(boot)
assert marquee_start < boot_start
source = source[:marquee_start] + source[boot_start:]
source = re.sub(r'^#view \.satin-sign\{[^\n]*\}\n', '', source, count=1, flags=re.M)
source = source.replace(boot, script + '\n' + boot)
(options.output or here / 'Velvet-Abyss-Neon-Edition.html').write_text(source)
