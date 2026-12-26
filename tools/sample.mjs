// Builds public/sample from the live sources through the local server.
import {mkdir, writeFile} from 'node:fs/promises'; import vm from 'node:vm'; import {readFile} from 'node:fs/promises';
const B = 'http://localhost:8787', out = 'public/sample', wait = ms => new Promise(r => setTimeout(r, ms));
const ctx = vm.createContext({document: {documentElement: {dataset: {}}}, location: {hostname: 'x', search: ''}, URLSearchParams, console, fetch: async u => { await wait(260); return fetch(B + u); }});
vm.runInContext(await readFile('public/mangamillion.js', 'utf8') + await readFile('public/sources.js', 'utf8') + ';globalThis.S={mangadex,pepper}', ctx);
const {mangadex, pepper} = ctx.S; await mkdir(out, {recursive: true});
const save = async (url, name) => { const r = await fetch(url.startsWith('/') ? B + url : url, {headers: {'user-agent': 'manga-reader-test/0.1'}}); if (!r.ok) throw new Error(r.status + ' ' + url); await writeFile(`${out}/${name}`, Buffer.from(await r.arrayBuffer())); return 'sample/' + name; };
const BJ = '9fca3c19-ac41-4ebf-8735-f4e3becc2b3e', data = {};
{
  const st = (await mangadex.check()).text, pop = (await mangadex.list('', 'en', 0, 24)).items.filter(m => m.id !== BJ).slice(0, 23), manga = [], pages = {};
  for (const id of [BJ, ...pop.map(m => m.id)]) {
    const m = {id, ...await mangadex.manga(id)}, ch = await mangadex.chapters(id, 'en');
    m.cover = await save(m.cover, 'c-' + id.slice(0, 8) + '.jpg'); m.langs = ['en'];
    if (id === BJ) for (const c of ch.slice(0, 3)) { const list = await mangadex.pages(c.id), a = []; for (const [i, u] of list.entries()) { await wait(100); a.push(await save(u, `bj-${c.num}-${i}.jpg`)); } pages[c.id + '.en'] = a; }
    m.chapters = {en: ch.map(c => pages[c.id + '.en'] || c.web ? c : {...c, closed: true})}; manga.push(m); console.log(m.title, ch.length, m.dir);
  }
  data.mangadex = {status: st, manga, pages};
}
{
  const m = {id: 'pc', ...await pepper.manga()}, pages = {}; m.cover = await save(m.cover, 'c-pc.jpg'); m.langs = ['en', 'ja']; m.chapters = {};
  for (const l of m.langs) { const ch = await pepper.chapters('pc', l); for (const c of ch.slice(0, 4)) { const a = []; for (const [i, u] of (await pepper.pages(c.id, l)).entries()) a.push(await save(u, `pc-${l}-${c.num}-${i}.jpg`).catch(() => save(pepper.retry(u), `pc-${l}-${c.num}-${i}.gif`))); pages[c.id + '.' + l] = a; } m.chapters[l] = ch.map(c => pages[c.id + '.' + l] ? c : {...c, closed: true}); }
  data.pepper = {status: (await pepper.check()).text, manga: [m], pages};
}
await writeFile(out + '/data.json', JSON.stringify(data)); 
