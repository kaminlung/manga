// Adds the Home rows to the sample: node tools/lists.mjs (local server running), then python3 tools/covers.py
import {mkdir, writeFile, readFile} from 'node:fs/promises'; import vm from 'node:vm';
const B = 'http://localhost:8787', wait = ms => new Promise(r => setTimeout(r, ms));
let gate = Promise.resolve(); const slot = () => gate = gate.then(() => wait(230));
const ctx = vm.createContext({document: {documentElement: {dataset: {}}}, window: {}, location: {hostname: 'x', search: ''}, URLSearchParams, console, fetch: async u => { await slot(); return fetch(B + u); }});
vm.runInContext(await readFile('public/mangamillion.js', 'utf8') + await readFile('public/sources.js', 'utf8') + ';globalThis.S={mangadex,pepper}', ctx); const {mangadex, pepper} = ctx.S;
const d = JSON.parse(await readFile('public/sample/data.json')), BJ = d.mangadex.manga[0].id; await mkdir('raw/covers', {recursive: true});
const save = async (u, n) => { const r = await fetch(u[0] === '/' ? B + u : u, {headers: {'user-agent': 'manga-reader-test/0.1'}}); if (!r.ok) throw new Error(r.status + u); await writeFile(`raw/covers/${n}.jpg`, Buffer.from(await r.arrayBuffer())); };
const L = {}; await Promise.all(mangadex.rows.map(async r => { L[r.key] = (await mangadex.list('', 'en', 0, 24, r.key)).items.slice(0, r.key === 'popular' ? 24 : 12); }));
const bj = (await mangadex.list('Give My Regards to Black Jack', 'en', 0, 24)).items.find(m => m.id === BJ); L.popular = [bj, ...L.popular.filter(m => m.id !== BJ)].slice(0, 24); L.finished = [bj, ...L.finished.filter(m => m.id !== BJ)].slice(0, 12);
const all = [...new Map(Object.values(L).flat().map(m => [m.id, m])).values()];
const manga = await Promise.all(all.map(async m => { await save(m.cover, m.id); const old = d.mangadex.manga.find(x => x.id === m.id); if (old) return old;
  const info = await mangadex.manga(m.id), ch = await mangadex.chapters(m.id, 'en'); return {id: m.id, ...info, cover: '', langs: ['en'], chapters: {en: ch.map(c => c.web ? c : {...c, closed: true})}}; }));
manga.sort((a, b) => (b.id === BJ) - (a.id === BJ)); d.mangadex.manga = manga; d.mangadex.lists = Object.fromEntries(Object.entries(L).map(([k, l]) => [k, l.map(({id, title, rating}) => ({id, title, rating}))]));
const ch = (await pepper.list('', 'en', 0, 24, 'chapters')).items.slice(0, 12); await Promise.all(ch.map(c => save(c.cover, c.ch)));
await save(pepper.img(ch[0].ch, 'en'), 'pc');
d.pepper.lists = {popular: [{id: 'pc', title: 'Pepper&Carrot'}], chapters: ch.map(({id, ch, title}) => ({id, ch, title}))};
await writeFile('public/sample/data.json', JSON.stringify(d)); console.log(manga.length, Object.entries(L).map(([k, l]) => k + ' ' + l.length), manga.filter(m => !m.chapters.en.length).length, 'without chapters');
