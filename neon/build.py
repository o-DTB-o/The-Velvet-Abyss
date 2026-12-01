"""Assemble the offline neon edition on top of the original V15 source."""
import base64
import json
import re
from pathlib import Path

here = Path(__file__).resolve().parent
base = here.parent / 'The Velvet Abyss.html'
if not base.exists():
    base = here.parent / 'rew/The Velvet Abyss.html'
source = base.read_text()
css = (here / 'neon.css').read_text()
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

script = (here / 'neon.js').read_text()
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
(here / 'Velvet-Abyss-Neon-Edition.html').write_text(source)
