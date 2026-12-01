// Gera a versão estática do site em docs/ para o GitHub Pages.
// Uso: node scripts/static.mjs
// Formulários e painel dependem do servidor Node e não funcionam no Pages.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { publicPage } from '../server/pages.mjs';
import { assetTypes } from '../server/assets.mjs';

const out = new URL('../docs/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(new URL('assets/', out), { recursive: true });

const routes = ['/', '/como-funciona', '/pedir-projeto', '/arquitetos', '/arquitetos/estimativa', '/arquitetos/indicar', '/faq', '/contato', '/privacidade', '/termos', '/cookies'];
for (const route of routes) {
  const html = publicPage(route, new URL('https://projetoeletrico.online' + route));
  const dir = new URL('.' + (route === '/' ? '/' : route + '/'), out);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), html);
}
writeFileSync(new URL('404.html', out), publicPage('/404', new URL('https://projetoeletrico.online/404')));
for (const path of Object.keys(assetTypes)) cpSync(new URL('../public' + path, import.meta.url), new URL('.' + path, out));
writeFileSync(new URL('CNAME', out), 'projetoeletrico.online\n');
writeFileSync(new URL('.nojekyll', out), '');
console.log(`docs/: ${routes.length} páginas + 404`);
