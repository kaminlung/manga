// Every source is one object with the same functions, so a new source is one more object in SOURCES:
//   check()              -> {ok, text}
//   rows                 -> [{key, title, icon}] other lists the source has (only 'popular' is shown now)
//   list(q, lang, from, n, key) -> {items:[{id, title, cover}], total}  (n manga from place `from` on)
//   rate                 -> with has(): roughly which part of the listed manga can be read (1 when left out)
//   has(id, lang)        -> true or false: are there really chapters to read, in the app or for an official source on its site (only for sources whose list can't be trusted)
//   manga(id)            -> {title, author, about, facts, cover, dir}
//   chapters(id, lang)   -> [{id, num, title, by, web}]  (web = opens on the publisher's own site; alt = also there)
//   newest(id)           -> {n, web} or null: how many newer chapters are only on the page of the manga itself (optional)
//   pages(chapterId, lang) -> [image address]
// In the test page the same functions answer from sample/data.json (SAMPLE: <html data-sample> or ?sample).
'use strict';
const SAMPLE = 'sample' in document.documentElement.dataset || new URLSearchParams(location.search).has('sample');
const getJSON = async u => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const LANGS = {en: 'English', ja: 'Japanese'};
const MAX_LIST = 10000; // MangaDex shows no more than this many of any list

const mdText = o => o ? o.en || o['ja-ro'] || Object.values(o)[0] || '' : '';
const mdTitle = a => (a.altTitles.find(t => t.en) && !a.title.en ? a.altTitles.find(t => t.en).en : mdText(a.title));
const mdRel = (m, type) => m.relationships.filter(r => r.type === type && r.attributes);
const mdCover = (m, size) => { const c = mdRel(m, 'cover_art')[0]; return c ? `/api/md/cover/${m.id}/${c.attributes.fileName}.${size}.jpg` : ''; };

const mdInfo = m => [mdRel(m, 'author')[0]?.attributes.name, m.attributes.year].filter(Boolean).join(' · ');

const dead = ['www.bilibilicomics.com', 'bilibilicomics.com', 'mangadex.org']; // closed sites MangaDex still links to, and its own test links
const webLink = u => { try { const l = new URL(u); return l.protocol === 'https:' && !dead.includes(l.hostname) ? l.href : ''; } catch { return ''; } };

const mangadex = {
  id: 'mangadex', rate: .8, name: 'MangaDex', site: 'mangadex.org', about: 'Large library, translated by fan groups',
  rows: [{key: 'popular', title: 'Popular', icon: 'flame'}, {key: 'updated', title: 'Recently updated', icon: 'spark'}, {key: 'rated', title: 'Top rated', icon: 'star'}, {key: 'finished', title: 'Finished stories', icon: 'done'}],
  query(q, lang, extra, key = 'popular') {
    const p = new URLSearchParams(extra);
    p.append('availableTranslatedLanguage[]', lang); p.append('hasAvailableChapters', 'true');
    p.append('contentRating[]', 'safe'); p.append('contentRating[]', 'suggestive');
    if (this.group) p.append('group', this.group);
    p.append('includes[]', 'cover_art');
    if (q) { p.append('title', q); p.append('order[relevance]', 'desc'); } else {
      p.append(`order[${{updated: 'latestUploadedChapter', rated: 'rating'}[key] || 'followedCount'}]`, 'desc');
      if (key === 'finished') p.append('status[]', 'completed');
    }
    return '/api/md/manga?' + p;
  },
  async check() {
    const d = await getJSON(this.query('', 'en', {limit: 1}));
    return {ok: true, text: d.total.toLocaleString('en') + ' manga listed'};
  },
  async list(q, lang, from, n, key) {
    const d = await getJSON(this.query(q, lang, {limit: n, offset: from}, key));
    return {items: d.data.map(m => ({id: m.id, title: mdTitle(m.attributes), cover: mdCover(m, 512)})), total: d.total};
  },
  async has(id, lang) { return (await getJSON(`/api/md/has/${id}/${lang}${this.group ? '/' + this.group : ''}`)).has; },
  async manga(id) {
    const m = (await getJSON(`/api/md/manga/${id}?includes[]=cover_art&includes[]=author`)).data, a = m.attributes;
    return {title: mdTitle(a), author: mdRel(m, 'author').map(r => r.attributes.name).join(', '), about: mdText(a.description).split(/\n-{3,}|\n\*\*/)[0].trim(),
      facts: [a.year, a.status].filter(Boolean).join(' · '), cover: mdCover(m, 512), dir: a.originalLanguage === 'ja' ? 'rtl' : 'ltr'};
  },
  async chapters(id, lang) {
    const out = new Map();
    for (let off = 0, total = 1; off < total; off += 500) {
      const d = await getJSON(`/api/md/manga/${id}/feed?limit=500&offset=${off}&translatedLanguage[]=${lang}&order[volume]=asc&order[chapter]=asc&includes[]=scanlation_group&contentRating[]=safe&contentRating[]=suggestive`);
      total = d.total;
      for (const c of d.data) {
        const a = c.attributes, web = webLink(a.externalUrl);
        if (this.group ? !web || !c.relationships.some(r => r.id === this.group) : !web && !a.pages) continue;
        const key = a.chapter ?? c.id, had = out.get(key);
        // the same chapter by another group: keep one, and rather one that opens here, but remember the official link
        if (had && (web || !had.web)) { if (web && !had.web) had.alt ||= web; continue; }
        out.set(key, {id: c.id, ...(web && {web}), ...(had && {alt: had.web}), num: a.chapter, title: a.title || '', by: mdRel(c, 'scanlation_group').map(r => r.attributes.name).join(', ')});
      }
    }
    return [...out.values()].sort((x, y) => (x.num ?? 1e9) - (y.num ?? 1e9));
  },
  pages: id => getJSON('/api/md/pages/' + id),
};

const PC = 'https://www.peppercarrot.com/0_sources/';
const pcLang = {en: 'en', ja: 'ja'};
const pepper = {
  id: 'pepper', name: 'Pepper&Carrot', site: 'peppercarrot.com', about: 'One free colour series by David Revoy',
  rows: [{key: 'popular', title: 'The series', icon: 'flame'}, {key: 'chapters', title: 'Chapters', icon: 'spark'}],
  eps: null,
  async episodes() { return this.eps ||= await getJSON('/api/pc/episodes'); },
  img: (ep, lang, p) => { const n = ep.match(/^ep(\d+)/)[1]; return `${PC}${ep}/low-res/${pcLang[lang]}_Pepper-and-Carrot_by-David-Revoy_E${n}${p == null ? '' : 'P' + String(p).padStart(2, '0')}.jpg`; },
  retry: u => u.endsWith('.jpg') ? u.replace(/jpg$/, 'gif') : '', // a few pages are animated
  async check() { const e = await this.episodes(); return {ok: true, text: e.length + ' chapters in English and Japanese'}; },
  async list(q, lang, from, n, key) {
    if (!q && key === 'chapters') { const all = await this.chapters('pc', lang); return {items: all.slice(from, from + n).map(c => ({id: 'pc', ch: c.id, title: c.num + ' · ' + c.title, cover: this.img(c.id, lang)})), total: all.length}; }
    const hit = !q || 'pepper&carrot pepper and carrot david revoy'.includes(q.toLowerCase());
    return {items: hit ? [{id: 'pc', title: 'Pepper&Carrot', cover: this.img((await this.episodes())[0].name, 'en')}] : [], total: hit ? 1 : 0};
  },
  async manga() {
    return {title: 'Pepper&Carrot', author: 'David Revoy', about: 'Pepper is a young witch who lives in the forest of Squirrel’s End with her cat Carrot. Free and open comic, licensed CC BY 4.0.',
      facts: '2014 · ongoing', cover: this.img((await this.episodes())[0].name, 'en'), dir: 'ltr'};
  },
  async chapters(id, lang) {
    return (await this.episodes()).filter(e => e.translated_languages.includes(pcLang[lang])).map(e => ({id: e.name, num: String(+e.name.slice(2, 4)), title: e.name.slice(5).replace(/-s-/g, '’s ').replace(/-/g, ' '), by: ''}));
  },
  async pages(id, lang) {
    const e = (await this.episodes()).find(x => x.name === id);
    return Array.from({length: e.total_pages + 1}, (_, i) => this.img(id, lang, i));
  },
};

// Publishers' own sites. MangaDex knows which chapters they have; reading happens on the site itself, never in this app.
const official = (id, name, site, group) => ({...mangadex, id, name, site, group, official: true, rate: 1, rows: mangadex.rows.slice(0, 1),
  async check() { return {ok: true, text: (await getJSON(this.query('', 'en', {limit: 1}))).total.toLocaleString('en') + ' manga listed'}; },
  async list(q, lang, from, n, key) { return lang === 'en' ? mangadex.list.call(this, q, lang, from, n, key) : {items: [], total: 0}; },
});

// Its titles come from mangamillion.js, their chapters from millionchapters.js, covers and descriptions from MangaDex.
const million = {
  id: 'mangamillion', name: 'MANGA MILLION', site: 'mangamillion.shueisha.co.jp', official: true, ownList: true, rows: mangadex.rows.slice(0, 1),
  row: id => MILLION.find(m => m[0] === +id),
  async items(rows) {
    const ids = [...new Set(rows.map(m => m[3]).filter(Boolean))], p = new URLSearchParams({limit: 100});
    for (const x of ids) p.append('ids[]', x); for (const x of ['safe', 'suggestive']) p.append('contentRating[]', x); for (const x of ['cover_art', 'author']) p.append('includes[]', x);
    const known = new Map(ids.length ? (await getJSON('/api/md/manga?' + p)).data.map(m => [m.id, m]) : []);
    return rows.map(([id, , title, md, by]) => { const m = known.get(md); return {id: String(id), title, cover: m ? mdCover(m, 512) : '', info: m ? mdInfo(m) : by || ''}; });
  },
  async check() { return {ok: true, text: MILLION.length + ' manga listed'}; },
  async list(q, lang, from, n) { return lang === 'en' ? {items: await this.items(MILLION.slice(from, from + n)), total: MILLION.length} : {items: [], total: 0}; },
  async manga(id) { const [, , title, md, by] = this.row(id); return {...(md ? await mangadex.manga(md) : {author: by || '', about: '', facts: '', cover: '', dir: 'rtl'}), title}; },
  async chapters(id, lang) {
    const out = [], chapter = n => out.push({id: String(n), num: String(out.length + 1), title: '', by: '', web: `https://${this.site}/en/title/${id}/chapter/${n}`});
    if (lang === 'en') for (const run of MILLION_CH[id]?.[1].split(' ') || []) { const [, first, count = 1, step = 3] = run.match(/^(\d+)(?:\*(\d+))?(?:\/(-?\d+))?$/); for (let k = 0; k < count; k++) chapter(+first + k * step); }
    return out;
  },
  newest(id) { const n = MILLION_CH[id]?.[0]; return n ? {n, web: `https://${this.site}/en/title/${id}`} : null; },
};

const SOURCES = [mangadex, pepper, million,
  official('mangaplus', 'MANGA Plus', 'mangaplus.shueisha.co.jp', '4f1de6a2-f0c5-4ac5-bce5-02c7dbb67deb'),
  official('kmanga', 'K MANGA', 'kmanga.kodansha.com', '7c5fb223-aa64-4eb8-955f-762d5bfd5ab7'),
  official('mangaup', 'Manga UP!', 'global.manga-up.com', '32908541-c7ec-40d4-b129-d4f0ce85884b'),
  official('alphamanga', 'Alpha Manga', 'www.alpha-manga.com', 'c57745d1-c602-43bd-b293-e6884a8cf9f5'),
  official('namicomi', 'NamiComi', 'namicomi.com', '9771ebfe-204f-41f9-8ff5-0f9e0ba38009'),
];

// Search in every source at once: [{id, title, cover, info, src}]. MangaDex knows the manga of the official sites too.
let findAll = async q => {
  // MangaDex's own order puts spin-offs first, so: an exact title, then the most followed, then its best matches, and fan-made comics last
  const ask = (order, limit) => {
    const p = new URLSearchParams({limit, title: q, [`order[${order}]`]: 'desc'});
    for (const x of ['safe', 'suggestive']) p.append('contentRating[]', x); for (const x of ['cover_art', 'author']) p.append('includes[]', x);
    return getJSON('/api/md/manga?' + p).then(d => d.data);
  };
  const plain = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const [own, followed, best] = await Promise.all([pepper.list(q, 'en', 0, 1).then(l => l.items, () => []), ask('followedCount', 9), ask('relevance', 4)]);
  const all = [...new Map([...followed, ...best].map(m => [m.id, m])).values()];
  // MANGA MILLION titles that MangaDex did not find
  const extra = MILLION.filter(m => plain(m[2]).includes(plain(q) || '?') && !all.some(x => x.id === m[3])).slice(0, 5), onMillion = extra.length ? await million.items(extra).catch(() => []) : [];
  const exact = m => [m.attributes.title, ...m.attributes.altTitles].some(t => Object.values(t).some(x => plain(x) === plain(q)));
  const rank = m => exact(m) ? 0 : m.attributes.tags.some(t => t.attributes.name.en === 'Doujinshi') ? 2 : 1;
  return [...own.map(m => ({...m, info: 'David Revoy · 2014', src: pepper})), ...all.sort((a, b) => rank(a) - rank(b)).map(m => ({id: m.id, title: mdTitle(m.attributes), cover: mdCover(m, 256), info: mdInfo(m)})), ...onMillion.map(m => ({...m, src: million}))];
};
// Where a found manga can be read: {src: the source to use, or null, hosts: sites that are not a source here}
let whereIs = async m => {
  if (m.src) return {src: m.src, hosts: []};
  const w = await getJSON('/api/md/where/' + m.id), free = MILLION.find(x => x[3] === m.id);
  if (!w.app && free) return {src: million, id: String(free[0]), hosts: []}; // has more chapters from the start than the publishers' other sites
  return {src: w.app ? mangadex : SOURCES.find(s => w.groups.includes(s.group)) || null, hosts: w.hosts};
};

if (SAMPLE) {
  SOURCES.splice(SOURCES.indexOf(million), 1); // not in the saved test data
  const blob = b => URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], {type: b.startsWith('R0lG') ? 'image/gif' : 'image/jpeg'}));
  let data; const load = () => data ||= Promise.all([getJSON('sample/data.json'), getJSON('sample/covers.json')]).then(([d, covers]) => {
    for (const s of Object.values(d)) {
      for (const m of s.manga) m.cover = blob(covers[m.id]);
      for (const l of Object.values(s.lists)) for (const m of l) m.cover = m.ch ? blob(covers[m.ch]) : s.manga.find(x => x.id === m.id).cover;
    }
    return d;
  });
  findAll = async q => {
    const d = await load(), k = q.toLowerCase(), seen = new Map();
    for (const s of SOURCES) for (const m of d[s.id].manga) if (!seen.has(m.id) && (m.title + ' ' + m.author).toLowerCase().includes(k)) seen.set(m.id, {id: m.id, title: m.title, cover: m.cover, info: [m.author, m.facts.split(' · ')[0]].filter(Boolean).join(' · ')});
    return [...seen.values()].slice(0, 10);
  };
  whereIs = async m => {
    const d = await load(), all = s => d[s.id].manga.find(x => x.id === m.id)?.chapters.en || [], web = all(mangadex).filter(c => c.web);
    return {src: SOURCES.find(s => all(s).some(c => s.official || !c.web)) || null, hosts: [...new Set(web.map(c => new URL(c.web).hostname))]};
  };
  const opened = {};
  for (const s of SOURCES) Object.assign(s, {
    has: null, // the saved lists are filtered below
    async check() { return {ok: true, text: (await load())[s.id].status}; },
    async list(q, lang, from, n, key = 'popular') {
      const d = (await load())[s.id], k = q.toLowerCase();
      const has = id => !!d.manga.find(m => m.id === id).chapters[lang]?.some(c => s.official || !c.web);
      const all = k ? d.manga.filter(m => has(m.id) && (m.title + ' ' + m.author).toLowerCase().includes(k)) : (d.lists[key] || []).filter(m => has(m.id));
      return {items: all.slice(from, from + n), total: all.length};
    },
    async manga(id) { return (await load())[s.id].manga.find(m => m.id === id); },
    async chapters(id, lang) { return (await load())[s.id].manga.find(m => m.id === id).chapters[lang] || []; },
    async pages(id, lang) { const f = (await load())[s.id].pages[id + '.' + lang]; return f ? opened[f] ||= (await getJSON(f)).map(blob) : null; },
  });
}
