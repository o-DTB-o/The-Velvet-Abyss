import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path, encoding) => readFile(new URL(path, root), encoding);
const types = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp', svg: 'image/svg+xml' };
const assets = {};
for (const file of await readdir(new URL('web/', root))) {
  const extension = file.split('.').at(-1);
  if (extension in types) {
    assets['/' + file] = { type: types[extension], base64: (await read('web/' + file)).toString('base64') };
  }
}
if (!assets['/game.html']) {
  assets['/game.html'] = {
    type: types.html,
    base64: (await read('../The Velvet Abyss.html')).toString('base64'),
  };
}
const code = await read('worker.js', 'utf8');
const sync = (await read('build-sync.js', 'utf8')).replace(/^export /gm, '');
const seed = JSON.parse(await read('web/seed.json', 'utf8'));
await mkdir(new URL('dist/server/', root), { recursive: true });
await mkdir(new URL('dist/.openai/', root), { recursive: true });
await copyFile(new URL('.openai/hosting.json', root), new URL('dist/.openai/hosting.json', root));
await writeFile(new URL('dist/server/index.js', root), `const assets = ${JSON.stringify(assets)};\nconst initialEntries = ${JSON.stringify(seed)};\n${sync}\n${code}`);
