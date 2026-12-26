// Adds the publishers' own sites to the sample: node tools/official.mjs (local server running with live data), then python3 tools/covers.py
import {writeFile, readFile} from 'node:fs/promises'; import vm from 'node:vm';
const B = 'http://localhost:8787', wait = ms => new Promise(r => setTimeout(r, ms));
let gate = Promise.resolve(); const slot = () => gate = gate.then(() => wait(230));
const ctx = vm.createContext({document: {documentElement: {dataset: {}}}, location: {search: ''}, URLSearchParams, URL, console, fetch: async u => { for (let n = 1; ; n++) { await slot(); const r = await fetch(B + u); if (r.ok || n === 4) return r; await wait(1500 * n); } }});
vm.runInContext(await readFile('public/mangamillion.js', 'utf8') + await readFile('public/sources.js', 'utf8') + ';globalThis.S=SOURCES', ctx); const [mangadex, , , ...sites] = ctx.S;
const d = JSON.parse(await readFile('public/sample/data.json'));
const save = async m => { const r = await fetch(B + m.cover); if (!r.ok) throw new Error(r.status + m.cover); await writeFile(`raw/covers/${m.id}.jpg`, Buffer.from(await r.arrayBuffer())); };
const closed = l => l.map(c => c.web ? c : {...c, closed: true}); // saved without pages
await Promise.all([
  ...sites.map(async s => {
    const list = (await s.list('', 'en', 0, 24, 'popular')).items.slice(0, 12);
    const manga = await Promise.all(list.map(async m => { await save(m); const [info, ch] = [await s.manga(m.id), await s.chapters(m.id, 'en')]; return {id: m.id, ...info, cover: '', langs: ['en'], chapters: {en: ch}}; }));
    d[s.id] = {status: (await s.check()).text, manga, lists: {popular: list.map(({id, title}) => ({id, title}))}, pages: {}};
    console.log(s.name, d[s.id].status, manga.map(m => m.chapters.en.length).join(' '));
  }),
  ...d.mangadex.manga.slice(1).map(async m => { m.chapters.en = closed(await mangadex.chapters(m.id, 'en')); }), // refresh, now with official links
]);
await writeFile('public/sample/data.json', JSON.stringify(d));
console.log('MangaDex titles with an official link:', d.mangadex.manga.filter(m => m.chapters.en.some(c => c.web || c.alt)).length, 'of', d.mangadex.manga.length);
