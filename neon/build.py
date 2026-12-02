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
css += '\n' + (construct / 'table.css').read_text()
css += '\n:root{--construct-bunker:url(' + image_url(construct / 'bunker.webp') + ')}'
for portrait in range(6):
    css += f'\n.construct-symbol.symbol-{portrait}' + '{--portrait:url(' + image_url(construct / f'portrait-{portrait}.webp') + ')}'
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
source = source[:spin_start] + spin + source[spin_end:]


result = 'data.results[g]={...result,choice,returned};'
assert source.count(result) == 1
source = source.replace(result, result + '''
    const trail = (data.trail ||= {});
    trail[g] = [...(trail[g] || []).slice(-17), result.winner];
''', 1)

script = '\n'.join(path.read_text() for path in (here / 'neon.js', here / 'casino.js', construct / 'engine.js', construct / 'table.js'))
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
