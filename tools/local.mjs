// Runs the app on this computer: node tools/local.mjs, then open http://localhost:8787
import http from 'node:http'; import {readFile} from 'node:fs/promises'; import path from 'node:path';
import worker from '../public/_worker.js';
const root = path.resolve(import.meta.dirname, '../public');
const types = {html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', woff2: 'font/woff2', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', webmanifest: 'application/manifest+json'};
const ASSETS = {fetch: async r => { let p = decodeURIComponent(new URL(r.url).pathname); if (p === '/') p = '/index.html'; const f = path.join(root, p); if (!f.startsWith(root + path.sep)) return new Response('', {status: 404}); try { return new Response(await readFile(f), {headers: {'content-type': types[f.split('.').pop()] || 'application/octet-stream'}}); } catch { return new Response('', {status: 404}); } }};
http.createServer(async (q, s) => { try { const r = await worker.fetch(new Request('http://localhost:8787' + q.url, {method: q.method}), {ASSETS}); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer())); } catch (e) { s.destroy(); } }).listen(8787, '127.0.0.1', () => console.log('http://localhost:8787'));
