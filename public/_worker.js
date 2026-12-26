// The small server part. Passes requests on to the sources that a browser may not call directly.
// Only these fixed routes exist, so it cannot be used to fetch anything else.
const UA = 'manga-reader/0.1';
const ID = '[0-9a-f-]{36}';
const json = (d, s = 200, age = 300) => new Response(JSON.stringify(d), {status: s, headers: {'content-type': 'application/json', 'cache-control': s === 200 ? `public, max-age=${age}` : 'no-store'}});
const get = url => fetch(url, {headers: {'user-agent': UA}});
const pass = async (url, age) => { const r = await get(url); return new Response(r.body, {status: r.status, headers: {'content-type': r.headers.get('content-type') || 'application/octet-stream', 'cache-control': r.ok ? `public, max-age=${age}` : 'no-store', 'x-content-type-options': 'nosniff'}}); };

const LIVE = /^https:\/\/(?!(www\.)?(bilibilicomics\.com|mangadex\.org)\/)/; // a closed site, and MangaDex's own test links
const EN = 'translatedLanguage[]=en&contentRating[]=safe&contentRating[]=suggestive';
const keepFor = async (req, ctx, make) => { // kept for 6 hours, for everyone
  const kept = globalThis.caches?.default, old = await kept?.match(req.url); if (old) return old;
  const out = json(await make(), 200, 21600); if (kept) ctx?.waitUntil(kept.put(req.url, out.clone()));
  return out;
};
const ask = async path => { const r = await get('https://api.mangadex.org/' + path); if (!r.ok) throw new Error('source ' + r.status); return r.json(); };
// For search: where can this manga be read in English? In the app, or on which sites (groups = the publishers' MangaDex groups)
const where = id => async () => {
  if ((await ask(`manga/${id}/feed?limit=1&includeExternalUrl=0&includeEmptyPages=0&${EN}`)).total) return {app: true, groups: [], hosts: []};
  const live = (await ask(`manga/${id}/feed?limit=100&includeExternalUrl=1&order[chapter]=asc&${EN}`)).data.filter(c => LIVE.test(c.attributes.externalUrl || ''));
  return {app: false, groups: [...new Set(live.flatMap(c => c.relationships.filter(r => r.type === 'scanlation_group').map(r => r.id)))], hosts: [...new Set(live.map(c => new URL(c.attributes.externalUrl).hostname))]};
};

// Is there really a chapter in this language: one that opens in the app, or with a group one on that publisher's site? MangaDex still lists titles whose chapters were taken down.
// The answer is kept for 6 hours, for everyone, so MangaDex gets few of these questions.
const has = async (req, ctx, id, lang, group) => {
  const kept = globalThis.caches?.default, old = await kept?.match(req.url); if (old) return old;
  const q = `limit=30&translatedLanguage[]=${lang}&contentRating[]=safe&contentRating[]=suggestive`;
  const r = await get(`https://api.mangadex.org/${group ? `chapter?manga=${id}&groups[]=${group}&` : `manga/${id}/feed?includeExternalUrl=0&includeEmptyPages=0&`}${q}`);
  if (!r.ok) return json({error: 'source'}, r.status);
  const d = await r.json();
  const out = json({has: d.total > 30 || d.data.some(c => c.attributes.pages || LIVE.test(c.attributes.externalUrl || ''))}, 200, 21600);
  if (kept) ctx?.waitUntil(kept.put(req.url, out.clone()));
  return out;
};

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method !== 'GET') return json({error: 'GET only'}, 405);
    let m;
    try {
      if (p === '/api/pc/episodes') return await pass('https://www.peppercarrot.com/0_sources/episodes.json', 3600);
      if (p === '/api/md/statistics/manga') return await pass('https://api.mangadex.org/statistics/manga' + u.search, 3600);
      if (m = p.match(new RegExp(`^/api/md/where/(${ID})$`))) return await keepFor(req, ctx, where(m[1]));
      if (m = p.match(new RegExp(`^/api/md/has/(${ID})/(en|ja)(?:/(${ID}))?$`))) return await has(req, ctx, ...m.slice(1));
      if (new RegExp(`^/api/md/manga(/${ID}(/feed)?)?$`).test(p)) return await pass('https://api.mangadex.org' + p.slice(7) + u.search, 300);
      if (m = p.match(new RegExp(`^/api/md/cover/(${ID})/([\\w-]+\\.(?:jpe?g|png|gif|webp)\\.(?:256|512)\\.jpg)$`, 'i'))) return await pass(`https://uploads.mangadex.org/covers/${m[1]}/${m[2]}`, 604800);
      if (m = p.match(new RegExp(`^/api/md/pages/(${ID})$`))) {
        const r = await get('https://api.mangadex.org/at-home/server/' + m[1]);
        if (!r.ok) return json({error: 'source'}, r.status);
        const d = await r.json(), node = new URL(d.baseUrl);
        return json(d.chapter.dataSaver.map(f => `/api/md/img/${node.host}${node.pathname.replace(/\/$/, '')}/data-saver/${d.chapter.hash}/${f}`), 200, 300);
      }
      if (m = p.match(/^\/api\/md\/img\/((?:[a-z0-9-]+\.)*(?:mangadex\.network|mangadex\.org)(?::\d+)?)(\/(?:[\w=-]+\/)?data-saver\/[0-9a-f]+\/[\w-]+\.(?:jpe?g|png|gif|webp))$/i)) {
        // The page server MangaDex picked; if it fails, MangaDex's own server has the same file.
        const r = await pass(`https://${m[1]}${m[2]}`, 86400).catch(() => null);
        return r?.ok ? r : await pass('https://uploads.mangadex.org' + m[2].slice(m[2].indexOf('/data-saver/')), 86400);
      }
    } catch { return json({error: 'The source did not answer'}, 502); }
    return json({error: 'Not found'}, 404);
  },
};
