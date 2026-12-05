"""Assemble the game with the previous release's settlement and save implementation."""
from pathlib import Path
import shutil,sys,subprocess,tempfile
here=Path(__file__).resolve().parent
root=here.parent
target=Path(sys.argv[1])
target.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as temp:
 base=Path(temp)/'engine.html'
 subprocess.run([sys.executable,str(root/'neon/build.py'),'--output',str(base)],check=True)
 page=base.read_text()
def swap(old,new):
 global page
 if page.count(old)!=1:raise ValueError(old[:80])
 page=page.replace(old,new,1)
for name in ('engine','table'):
 old=(root/f'neon/nightshift/{name}.js').read_text()
 swap(old,(here/f'nightshift/{name}.js').read_text())
swap("}else if(frame.stage!=='Total Breach')cap?.remove();","}else if(frame.stage!=='Total Breach')cap?.remove();\n    window.velvetConstructFrame?.(frame,duration);")
swap('newRun(); S = null; render();\n</script>',"""</script>
<script src="vendor/pixi.min.js"></script>
<script src="card-stage.js"></script>
<script src="reel-stage.js"></script>
<script src="shell.js"></script>
<script src="manifest/engine.js"></script>
<script src="manifest/stage.js"></script>
<script src="manifest/table.js"></script>
<script>newRun(); S=null; render();</script>""")
swap('</head>','<link rel="stylesheet" href="card-stage.css"><link rel="stylesheet" href="reel-stage.css"><link rel="stylesheet" href="shell.css"><link rel="stylesheet" href="manifest/table.css"></head>')
page=page.replace('<title>The Velvet Abyss · Neon Edition</title>','<title>The Velvet Abyss · Hacked Feed</title>')
(target/'index.html').write_text(page)
for name in ['shell.js','shell.css','card-stage.js','card-stage.css','reel-stage.js','reel-stage.css']:shutil.copy2(here/name,target/name)
for folder in ['art','vendor']:shutil.copytree(here/folder,target/folder,dirs_exist_ok=True)

(target/'manifest').mkdir(exist_ok=True)
for name in ['engine.js','stage.js','table.js','table.css']:
 shutil.copy2(here/'manifest'/name,target/'manifest'/name)
