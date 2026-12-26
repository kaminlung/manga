'use strict';
{
const VERSION = '0.0.7'; // raise with every update, and add a line to CHANGELOG.md
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', down: '<path d="m6 9 6 6 6-6"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2 2 2C10.5 8 11 5 12 3z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>', check: '<path d="m5 12 5 5 9-10"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', scroll: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>',
  first: '<path d="m17 6-6 6 6 6M7 6v12"/>', last: '<path d="m7 6 6 6-6 6M17 6v12"/>',
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[n]; return s; };
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem('mr.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mr.' + k, JSON.stringify(v)); } catch {} }};

let src = SOURCES.find(s => s.id === store.get('src')) || SOURCES[0];
let lang = 'en'; // the language button (#langChip) is hidden until it gets a new place; then read store 'lang' again
let query = '', page = 0, run = 0;

let toastT;
const toast = t => { const n = $('toast'); (document.querySelector('dialog#reader[open]') || document.querySelector('dialog[open]') || document.body).append(n); n.textContent = t; n.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => n.hidden = true, 3200); };

/* ---------- drawers: ✕, Esc, Back, tap outside and drag down all close ---------- */
const openStack = [];
const open = d => { if (d.open) return; d.showModal(); openStack.push(d); try { history.pushState({depth: openStack.length}, ''); } catch {} };
const drop = depth => { while (openStack.length > depth) { const d = openStack.pop(); d.close(); if (d.id === 'reader') leaveReader(); } };
const shut = d => { if (!d.open) return; const depth = openStack.indexOf(d); history.back(); setTimeout(() => { if (openStack[depth] === d) drop(depth); }, 300); };
try { history.replaceState(null, ''); } catch {} // a reload keeps the old drawer state
addEventListener('popstate', e => drop(e.state?.depth || 0));
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('cancel', e => { e.preventDefault(); shut(d); });
  d.addEventListener('click', e => { if (e.target === d && d.id !== 'reader') shut(d); });
  const x = d.querySelector('[data-close]'); x.append(icon('x')); x.onclick = () => shut(d);
  const bar = d.querySelector('.bar'); if (!bar) continue;
  let y0 = null;
  bar.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; y0 = e.clientY; bar.setPointerCapture(e.pointerId); });
  bar.addEventListener('pointermove', e => { if (y0 != null) d.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  const end = e => { if (y0 == null) return; const far = e.clientY - y0; y0 = null; d.style.transform = ''; if (far > 100) shut(d); };
  bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
}

/* ---------- black and white switch ---------- */
const setTheme = white => { document.documentElement.classList.toggle('white', white); $('theme').replaceChildren(icon(white ? 'moon' : 'sun')); $('theme').ariaLabel = white ? 'Switch to black' : 'Switch to white'; document.querySelector('meta[name=theme-color]').content = white ? '#ffffff' : '#000000'; };
setTheme(store.get('white', false));
$('theme').onclick = () => { const w = !document.documentElement.classList.contains('white'); store.set('white', w); setTheme(w); };

/* ---------- home ---------- */
document.querySelector('#search .find').append(icon('search'));
$('clearQ').append(icon('x')); $('clearQ').onclick = () => { $('q').value = ''; search(); $('q').focus(); };
const cover = (url, alt = '') => { if (!url) return el('i', {className: 'cover'}); const i = el('img', {className: 'cover', alt, loading: 'lazy', decoding: 'async'}); i.src = url; return i; };
const sample = SAMPLE ? ' in this test' : '';
const say = (text, ...btns) => el('div', {className: 'note'}, text, ...btns);
const btn = (text, fn, cls = '') => { const b = el('button', {textContent: text, className: cls}); b.onclick = fn; return b; };
const chips = () => {
  $('srcChip').replaceChildren(src.name, icon('down')); $('srcChip').ariaLabel = 'Source: ' + src.name;
  $('langChip').replaceChildren(LANGS[lang], icon('down')); $('langChip').ariaLabel = 'Language: ' + LANGS[lang];
};

const card = m => { const b = el('button', {className: 'open'}, cover(m.cover), el('span', {textContent: m.title})); b.onclick = () => openManga(m); return el('div', {className: 'card'}, b); };

async function load(more = false) {
  const me = ++run, grid = $('grid');
  if (!more) { page = 0; grid.replaceChildren(); }
  const wait = n => { const now = [...grid.querySelectorAll('.wait')]; while (now.length > n) now.pop().remove(); for (let i = now.length; i < n; i++) grid.append(el('div', {className: 'card wait'}, el('i', {className: 'cover sk'}))); };
  wait(9);
  $('listIcon').replaceChildren(icon(query ? 'search' : 'flame')); $('listTitle').textContent = query ? `Results for “${query}”` : 'Popular on ' + src.name; $('more').hidden = true;
  try {
    const d = await src.list(query, lang, page); if (me !== run) return;
    // Only titles with chapters to read. Each card takes the first grey place as soon as it and those before it are known, so nothing moves.
    const list = d.items, from = src, ok = list.map(() => !from.has || null); let shown = 0, next = 0;
    const show = () => {
      for (; shown < list.length && ok[shown] !== null; shown++) if (ok[shown]) { const c = card(list[shown]), place = grid.querySelector('.wait'); place ? place.replaceWith(c) : grid.append(c); }
      wait(Math.min(9, list.length - shown));
    };
    show();
    const ask = async () => { while (me === run && next < list.length) { const i = next++; ok[i] = await from.has(list[i].id, lang).catch(() => from.has(list[i].id, lang)).catch(() => true); if (me === run) show(); } };
    if (from.has) await Promise.all([ask(), ask(), ask(), ask()]);
    if (me !== run) return;
    $('more').hidden = !d.more;
    if (!grid.children.length && d.more) { page++; return load(true); }
    if (!grid.children.length) { const o = SOURCES.find(s => s !== src && !s.official); grid.replaceChildren(say(query ? `Nothing found on ${src.name}${sample}.` : `${src.name} has nothing in ${LANGS[lang]}${sample}.`, btn('Try ' + o.name, () => setSource(o)))); }
  } catch {
    if (me !== run) return;
    wait(0);
    if (more) { page--; $('more').hidden = false; toast(src.name + ' is not responding.'); } else grid.replaceChildren(say(`${src.name} is not responding.`, btn('Try again', () => load())));
  }
}
$('more').onclick = () => { page++; load(true); };

let typeT;
const search = () => { clearTimeout(typeT); const v = $('q').value.trim(); if (v !== query) { query = v; load(); } };
$('q').oninput = () => { clearTimeout(typeT); typeT = setTimeout(search, 400); };
$('search').onsubmit = e => { e.preventDefault(); search(); $('q').blur(); };
const setSource = s => { src = s; store.set('src', s.id); chips(); load(); };

/* ---------- dropdowns: pick one, then it closes ---------- */
let closeMenu = () => {};
function openMenu(anchor, items, isOn, pick) { // items: [{value, label, small, dot, head}]
  const again = anchor.ariaExpanded === 'true'; closeMenu(); if (again) return;
  const m = el('div', {className: 'menu', role: 'menu'});
  for (const it of items) {
    if (it.head) { m.append(el('p', {textContent: it.head})); continue; }
    const b = el('button', {role: 'menuitemradio', ariaChecked: String(isOn(it.value))}, it.dot || '', el('span', {}, it.label, it.small || ''), icon('check'));
    b.onclick = () => { closeMenu(); anchor.focus({preventScroll: true}); if (!isOn(it.value)) pick(it.value); };
    m.append(b);
  }
  document.body.append(m); anchor.ariaExpanded = 'true';
  const r = anchor.getBoundingClientRect(), wide = document.documentElement.clientWidth;
  m.style.right = Math.max(8, wide - r.right) + 'px'; // held on the right, so it can't slide off screen when the counts arrive
  m.style.top = r.bottom + 8 + 'px'; m.style.maxHeight = Math.max(200, innerHeight - r.bottom - 20) + 'px';
  const stop = new AbortController(), on = (t, type, f, o) => t.addEventListener(type, f, {...o, signal: stop.signal});
  closeMenu = () => { stop.abort(); m.remove(); anchor.ariaExpanded = 'false'; closeMenu = () => {}; };
  on(document, 'pointerdown', e => { if (!m.contains(e.target) && !anchor.contains(e.target)) closeMenu(); }, {capture: true});
  on(document, 'keydown', e => {
    if (e.key === 'Escape') { closeMenu(); anchor.focus(); }
    const d = {ArrowDown: 1, ArrowUp: -1}[e.key]; if (!d) return;
    e.preventDefault(); const all = [...m.querySelectorAll('button')], i = all.indexOf(document.activeElement); all[i < 0 ? 0 : (i + d + all.length) % all.length].focus();
  });
  const y = scrollY; on(window, 'scroll', e => { if (!m.contains(e.target) && Math.abs(scrollY - y) > 8) closeMenu(); }, {capture: true, passive: true}); on(window, 'resize', () => closeMenu());
}
const known = {}; // what each source answered, so a second look is instant
$('srcChip').onclick = async () => {
  const items = SOURCES.map(s => ({value: s, label: s.name, small: el('small', {textContent: known[s.id] || 'Checking…'}), dot: el('i', {className: 'dot' + (known[s.id] ? ' ok' : '')})}));
  const here = items.filter(i => !i.value.official), there = items.filter(i => i.value.official);
  openMenu($('srcChip'), [{head: 'Read in this app'}, ...here, {head: 'Opens on its own site'}, ...there], s => s === src, setSource);
  for (const i of items) { // one by one, to stay within what the sources allow
    if (known[i.value.id]) continue;
    if (!i.small.isConnected) return;
    try { known[i.value.id] = i.small.textContent = (await i.value.check()).text; i.dot.classList.add('ok'); } catch { i.small.textContent = 'Not responding right now'; }
  }
};
$('langChip').onclick = () => openMenu($('langChip'), Object.entries(LANGS).map(([value, label]) => ({value, label})), k => k === lang, k => { lang = k; store.set('lang', k); chips(); load(); });

/* ---------- manga drawer ---------- */
let cur = null; // {src, lang, id, info, chapters}
const siteName = u => { const h = new URL(u).hostname; return SOURCES.find(s => s.official && s.site === h)?.name || h.replace('www.', ''); };
const label = c => c.num == null ? 'One-shot' : 'Chapter ' + c.num;
async function openManga(m) {
  const me = cur = {src, lang, id: m.id, key: src.id + '/' + m.id, info: null, chapters: null};
  const body = $('sheetBody'), title = el('h2', {id: 'sheetTitle', textContent: m.title.replaceAll('&', '&\u200b')}), side = el('div', {}, title);
  const rest = el('div', {className: 'note', textContent: 'Loading chapters…'});
  $('sheetBd').style.backgroundImage = m.cover ? `url("${m.cover}")` : '';
  body.replaceChildren(el('div', {className: 'info'}, cover(m.cover), side), rest); body.scrollTop = 0;
  open($('sheet'));
  try {
    [me.info, me.all] = await Promise.all([me.src.manga(m.id), me.src.chapters(m.id, me.lang)]);
    me.chapters = me.all.filter(c => !c.web);
    if (cur === me) drawManga(side, rest);
  } catch {
    if (cur !== me) return;
    const b = el('button', {textContent: 'Try again'}); b.onclick = () => openManga(m); rest.replaceChildren(`${me.src.name} is not responding.`, b);
  }
}
function drawManga(side, rest) {
  const {info, chapters, all, key} = cur, last = store.get('at:' + key, null);
  side.replaceChildren(side.firstChild, el('p', {textContent: info.author}), el('p', {textContent: info.facts}), el('p', {textContent: cur.src.name + (cur.src.official ? ' · list by MangaDex' : '')}));
  rest.className = '';
  const desc = el('p', {className: 'desc', textContent: info.about}); desc.onclick = () => desc.classList.toggle('open');
  if (!all.length) { rest.replaceChildren(desc, el('p', {className: 'note', textContent: cur.src.official ? `${cur.src.name} has no English chapters of this one right now.` : `No chapters to read in ${LANGS[cur.lang]} here.`})); return; }
  const i = last ? chapters.findIndex(c => c.id === last.ch) : -1;
  const go = el('button', {className: 'main', textContent: i >= 0 ? `Continue ${label(chapters[i]).toLowerCase()}` : 'Start reading'}); go.onclick = () => read(Math.max(i, 0), i >= 0 ? last.p : 0);
  // The official site: the chapter you are at when it is there too, otherwise the first one it has
  const site = (chapters[i]?.alt) || all.map(c => c.web || c.alt).find(Boolean);
  const out = site && el('a', {className: 'button' + (chapters.length ? '' : ' main'), href: site, target: '_blank', rel: 'noopener noreferrer'}, 'Read on ' + siteName(site), icon('out'));
  const rows = el('div'); rows.append(...all.map(c => {
    if (c.web) return el('a', {className: 'row', href: c.web, target: '_blank', rel: 'noopener noreferrer'}, el('span', {}, el('b', {textContent: label(c) + (c.title ? ' · ' + c.title : '')}), el('small', {textContent: 'Opens on ' + siteName(c.web)})), icon('out'));
    const n = chapters.indexOf(c);
    const b = el('button', {className: 'row' + (c.closed ? ' dim' : '')}, el('span', {}, el('b', {textContent: label(c) + (c.title ? ' · ' + c.title : '')}), c.by ? el('small', {textContent: c.by}) : '')); b.onclick = () => read(n, 0); return b; }));
  rest.replaceChildren(el('div', {className: 'go'}, chapters.length ? go : '', out || ''), desc, el('div', {className: 'sub'}, el('h2', {textContent: all.length + (all.length === 1 ? ' chapter' : ' chapters')})), rows);
}

/* ---------- reader ---------- */
const MODES = [['ltr', 'Left to right', 'right'], ['scroll', 'Scroll', 'scroll'], ['rtl', 'Right to left', 'left']];
const box = $('pages'), R = $('reader');
let ch = 0, urls = [], mode = 'rtl', slides = [], at = 0, reading = 0, jumping = false;
const two = () => mode !== 'scroll' && innerWidth >= 900 && innerWidth > innerHeight;

async function read(n, p) {
  const c = cur.chapters[n], me = ++reading;
  let list;
  const slow = setTimeout(() => toast('Loading chapter…'), 400);
  try { list = await cur.src.pages(c.id, cur.lang); } catch { return toast('This chapter is not loading. Try again.'); } finally { clearTimeout(slow); }
  $('toast').hidden = true;
  if (me !== reading) return;
  if (!list) return toast('This chapter opens once the app is live. Try Give My Regards to Black Jack.');
  ch = n; urls = list; mode = store.get('mode:' + cur.key, cur.info.dir);
  $('rTitle').textContent = cur.info.title; $('rChap').textContent = label(c) + (c.title ? ' · ' + c.title : '');
  if (!R.open) { R.classList.remove('quiet'); open(R); box.focus({preventScroll: true}); }
  layout(p);
}
function leaveReader() { reading++; box.replaceChildren(); slides = []; const [side, rest] = [document.querySelector('#sheetBody .info>div'), document.querySelector('#sheetBody').lastChild]; if (cur?.info && side) drawManga(side, rest); }

function layout(p = at) {
  box.className = mode === 'scroll' ? 'scroll' : 'paged ' + mode;
  const groups = []; let i = 0;
  if (two()) { groups.push([0]); for (i = 1; i < urls.length; i += 2) groups.push(i + 1 < urls.length ? [i, i + 1] : [i]); }
  else for (; i < urls.length; i++) groups.push([i]);
  slides = groups.map(g => { const d = el('div', {className: 'slide' + (g.length > 1 ? ' two' : '')}, ...g.map(k => { const im = el('img', {alt: 'Page ' + (k + 1), draggable: false}); im.dataset.u = urls[k]; im.onload = () => im.classList.add('done'); im.onerror = () => { const u = cur?.src.retry?.(urls[k]); if (u && !im.tried) { im.tried = true; im.src = u; } }; return im; })); d.first = g[0]; d.last = g.at(-1); return d; });
  const next = cur.chapters[ch + 1], b = el('button', {className: 'main', textContent: next ? 'Read ' + label(next).toLowerCase() : 'Back to manga'});
  b.onclick = () => next ? read(ch + 1, 0) : shut(R);
  const end = el('div', {className: 'slide end'}, el('div', {}, el('h2', {textContent: 'End of ' + label(cur.chapters[ch]).toLowerCase()}), el('p', {textContent: next ? '' : 'This was the last chapter.'}), b)); end.first = end.last = urls.length;
  box.replaceChildren(...slides, end); slides.push(end);
  const s = $('seek'); s.max = urls.length; s.className = mode === 'rtl' ? 'rtl' : '';
  const rtl = mode === 'rtl';
  for (const [id, dir] of [['chL', rtl ? 1 : -1], ['chR', rtl ? -1 : 1]]) { const k = $(id); k.replaceChildren(icon(id === 'chL' ? 'first' : 'last')); k.ariaLabel = dir > 0 ? 'Next chapter' : 'Previous chapter'; k.disabled = !cur.chapters[ch + dir]; k.onclick = () => read(ch + dir, 0); }
  $('modes').replaceChildren(...MODES.map(([k, t, ic]) => { const m = el('button', {className: k === mode ? 'on' : ''}, icon(ic), t); m.ariaPressed = k === mode; m.onclick = () => { mode = k; store.set('mode:' + cur.key, k); layout(at); }; return m; }));
  jump(p, false);
}
const slideOf = p => Math.max(0, slides.findIndex(s => p >= s.first && p <= s.last));
function fill(i) { for (let k = Math.max(0, i - 2); k <= Math.min(slides.length - 1, i + 4); k++) for (const im of slides[k].querySelectorAll('img')) if (!im.src) im.src = im.dataset.u; }
function jump(p, smooth) {
  const i = slideOf(p); fill(i); mark(i);
  const left = slides[i].offsetLeft, how = {behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'};
  box.scrollTo(mode === 'scroll' ? {top: slides[i].offsetTop, ...how} : {left: left, ...how});
}
function mark(i) {
  const s = slides[i]; at = Math.min(s.first, urls.length); fill(i);
  const from = Math.min(s.first + 1, urls.length), to = Math.min(s.last + 1, urls.length);
  $('pNow').textContent = (from === to ? from : from + '-' + to) + ' / ' + urls.length; $('seek').value = from;
  store.set('at:' + cur.key, at >= urls.length && cur.chapters[ch + 1] && !cur.chapters[ch + 1].closed ? {ch: cur.chapters[ch + 1].id, p: 0} : {ch: cur.chapters[ch].id, p: Math.min(at, urls.length - 1)});
}
const nowSlide = () => {
  if (mode !== 'scroll') return Math.min(slides.length - 1, Math.round(Math.abs(box.scrollLeft) / box.clientWidth));
  const y = box.scrollTop + box.clientHeight / 2; let i = slides.findIndex(s => s.offsetTop + s.offsetHeight > y); return i < 0 ? slides.length - 1 : i;
};
let raf = 0;
box.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (R.open && slides.length) mark(nowSlide()); }); }, {passive: true});
$('seek').oninput = e => jump(+e.target.value - 1, false);
const step = d => { const i = nowSlide() + d; if (i >= 0 && i < slides.length) jump(slides[i].first, true); };
box.addEventListener('click', e => {
  if (e.target.closest('button')) return;
  const x = e.clientX / innerWidth;
  if (mode !== 'scroll' && R.classList.contains('quiet') && (x < .28 || x > .72)) return step((x < .28) === (mode === 'rtl') ? 1 : -1);
  R.classList.toggle('quiet');
});
R.addEventListener('keydown', e => {
  if (e.target.id === 'seek') return;
  if (e.key === 'ArrowLeft' && mode !== 'scroll') { e.preventDefault(); step(mode === 'rtl' ? 1 : -1); }
  if (e.key === 'ArrowRight' && mode !== 'scroll') { e.preventDefault(); step(mode === 'rtl' ? -1 : 1); }
});
let rz; addEventListener('resize', () => { if (!R.open) return; const p = at; clearTimeout(rz); rz = setTimeout(() => layout(p), 120); });

$('ver').textContent = 'v' + VERSION;
chips(); load();
}
