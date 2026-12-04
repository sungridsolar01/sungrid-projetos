import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { assetTypes } from '../server/assets.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/server/', root);
const metadata = new URL('dist/.openai/', root);
mkdirSync(output, { recursive: true });
mkdirSync(metadata, { recursive: true });
copyFileSync(new URL('public/assets/demanda.js', root), new URL('demanda.mjs', output));
for (const name of ['app', 'catalog', 'pages', 'planta-eletrica', 'energia-solar', 'validation']) {
  const source = readFileSync(new URL('server/' + name + '.mjs', root), 'utf8');
  // The hosted Worker loads its JavaScript modules from the server directory.
  writeFileSync(new URL(name + '.mjs', output), source.replaceAll("'../public/assets/demanda.js'", "'./demanda.mjs'"));
}
const assets = Object.entries(assetTypes).map(([path, type]) => {
  const file = readFileSync(new URL('public' + path, root));
  const content = type === 'image/webp' || type.startsWith('font/')
    ? `Uint8Array.from(atob(${JSON.stringify(file.toString('base64'))}), char => char.charCodeAt(0))`
    : JSON.stringify(file.toString('utf8'));
  return `  ${JSON.stringify(path)}: [${JSON.stringify(type)}, () => ${content}]`;
}).join(',\n');
writeFileSync(new URL('index.js', output), `import { createApp } from './app.mjs';\n\nexport default createApp({\n${assets}\n});\n`);
copyFileSync(new URL('.openai/hosting.json', root), new URL('hosting.json', metadata));
mkdirSync(new URL('drizzle/meta/', metadata), { recursive: true });
for (const path of ['drizzle/0001_inicial.sql', 'drizzle/0002_anexos.sql', 'drizzle/meta/_journal.json']) {
  copyFileSync(new URL(path, root), new URL(path, metadata));
}
const { default: app } = await import(new URL('index.js', output));
const response = await app.fetch(new Request('https://site.test/'), {});
if (!response.ok || !(await response.text()).includes('disjuntores.webp')) throw new Error('A abertura do pacote falhou.');
console.log('Worker e arquivos do site prontos em dist/.');
