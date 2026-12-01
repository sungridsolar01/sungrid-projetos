import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createApp } from './app.mjs';
import { assetTypes } from './assets.mjs';
import { openDatabase } from './sqlite.mjs';

const dataPath = process.env.SUNGRID_LOCAL_DATA_DIR
  ? pathToFileURL(resolve(process.env.SUNGRID_LOCAL_DATA_DIR) + sep)
  : new URL('../.data/', import.meta.url);
mkdirSync(dataPath, { recursive: true });
const keyPath = new URL('admin-key.txt', dataPath);
let key = process.env.ADMIN_KEY;
if (!key) {
  try { writeFileSync(keyPath, randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  key = readFileSync(keyPath, 'utf8').trim();
}
if (key.length < 24) throw new Error('ADMIN_KEY deve ter pelo menos 24 caracteres.');

const DB = openDatabase(fileURLToPath(new URL('sungrid.sqlite', dataPath)));
const assets = Object.fromEntries(Object.entries(assetTypes).map(([path, type]) => [
  path, [type, () => readFileSync(new URL('../public' + path, import.meta.url))]
]));
const app = createApp(assets);
const port = Number(process.env.PORT || 4173);
// Em produção: ALLOWED_HOSTS=projetoeletrico.online,www.projetoeletrico.online e HOST=0.0.0.0
const allowedHosts = ['127.0.0.1', 'localhost', '[::1]', ...String(process.env.ALLOWED_HOSTS || '').split(',').map(h => h.trim().toLowerCase()).filter(Boolean)];
const bindHost = process.env.HOST || '127.0.0.1';
const server = createServer(async (incoming, outgoing) => {
  try {
    const host = incoming.headers['x-forwarded-host'] || incoming.headers.host;
    const proto = String(incoming.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() === 'https' ? 'https' : 'http';
    const target = new URL(proto + '://' + host);
    if (!allowedHosts.includes(target.hostname)) {
      outgoing.writeHead(421).end();
      return;
    }
    const method = incoming.method;
    const body = ['GET', 'HEAD'].includes(method) ? undefined : Readable.toWeb(incoming);
    const request = new Request(target.origin + incoming.url, { headers: incoming.headers, method, body, duplex: 'half' });
    const response = await app.fetch(request, { DB, ADMIN_KEY: key });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (method === 'HEAD' || !response.body) outgoing.end();
    else Readable.fromWeb(response.body).pipe(outgoing);
  } catch (error) {
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
    console.error(error.message);
  }
});
server.on('close', () => DB.close());
server.listen(port, bindHost, () => {
  const origin = 'http://' + (bindHost === '0.0.0.0' ? '127.0.0.1' : bindHost) + ':' + server.address().port;
  console.log('Local  ' + origin);
  console.log('Painel ' + origin + '/equipe');
  if (!process.env.ADMIN_KEY) console.log('Chave em ' + fileURLToPath(keyPath));
});
