'use strict';
{
const VERSION = '0.4.1'; // raise with every update, also behind ?v= in index.html (so no old file is used), and add a line to CHANGELOG.md
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', down: '<path d="m6 9 6 6 6-6"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2 2 2C10.5 8 11 5 12 3z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>', check: '<path d="m5 12 5 5 9-10"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', scroll: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13"/>',
  mark: '<path d="M6 4h12v17l-6-4.5L6 21z"/>', home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', you: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21a7.5 7.5 0 0 1 15 0"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>',
  prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>', again: '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5"/>',
  first: '<path d="m17 6-6 6 6 6M7 6v12"/>', last: '<path d="m7 6 6 6-6 6M17 6v12"/>',
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[n]; return s; };
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem('mr.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mr.' + k, JSON.stringify(v)); } catch {} }};

let src = SOURCES.find(s => s.id === store.get('src')) || SOURCES[0];
let lang = 'en'; // the language button (#langChip) is hidden until it gets a new place; then read store 'lang' again
let query = '', run = 0, stale = false;

let toastT;
const toast = (text, act, name = 'Undo') => {
  const n = $('toast'); (document.querySelector('dialog#reader[open]') || document.querySelector('dialog[open]') || document.body).append(n);
  const hide = () => { clearTimeout(toastT); n.hidden = true; refreshYou(); };
  n.replaceChildren(el('span', {textContent: text}), ...(act ? [Object.assign(el('button', {textContent: name}), {onclick: () => { act(); hide(); }})] : []));
  n.classList.toggle('act', !!act); n.hidden = false; clearTimeout(toastT); toastT = setTimeout(hide, act ? 5000 : 3200);
};

/* ---------- drawers: ✕, Esc, Back, tap outside and drag down all close ---------- */
const openStack = [];
const open = d => { if (d.sliding) d.sliding(); if (d.open) return; d.showModal(); d.focus({preventScroll: true}); /* no focus ring on the close button */ openStack.push(d); try { history.pushState({depth: openStack.length}, ''); } catch {} };
const drop = depth => {
  while (openStack.length > depth) { const d = openStack.pop(); if (d.id === 'reader') { d.close(); leaveReader(); } else slideClose(d); }
  refreshYou();
};
// Every way of closing a drawer slides it down first, from wherever the finger left it
function slideClose(d) {
  let t = 0;
  const done = () => { clearTimeout(t); d.sliding = null; d.style.transition = d.style.transform = ''; d.close(); refreshYou(); if (picked && d.id === 'acts') { const go = picked; picked = null; go(); } };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return done();
  d.sliding = done; d.style.transition = 'transform .25s cubic-bezier(.4,0,1,1)'; d.style.transform = `translateY(${innerHeight}px)`;
  t = setTimeout(done, 250);
}
/* The same drag as in Where to watch: a finger moving down from the upper 150px of a drawer, or from anywhere while its content is at the top, moves the drawer.
   It closes after 20% of its height or a quick flick, otherwise it springs back. With a mouse there is no drag. */
function dragClose(d, scroller) {
  let y0 = null, mode, high, outside, top0, lastY, lastT, speed, by; // speed: px per ms, down is positive
  d.addEventListener('touchstart', e => {
    y0 = null; if (d.sliding || e.touches.length !== 1 || e.target.closest('.x')) return;
    const r = d.getBoundingClientRect(), t = e.touches[0];
    y0 = lastY = t.clientY; lastT = e.timeStamp; speed = by = 0; mode = null; top0 = scroller.scrollTop; high = y0 - r.top < 150;
    outside = y0 < r.top || t.clientX < r.left || t.clientX > r.right;
  }, {passive: true});
  d.addEventListener('touchmove', e => {
    if (y0 == null) return;
    if (outside) return e.preventDefault(); // never scroll the page behind
    const y = e.touches[0].clientY, dy = y - y0;
    if (e.timeStamp > lastT) { speed = .6 * (y - lastY) / (e.timeStamp - lastT) + .4 * speed; lastY = y; lastT = e.timeStamp; }
    if (!mode && Math.abs(dy) > 4) { mode = dy > 0 && (high || top0 <= 0) ? 'drag' : 'scroll'; if (mode === 'drag') d.style.transition = 'none'; }
    if (mode === 'drag') { e.preventDefault(); by = Math.max(0, dy); d.style.transform = `translateY(${by}px)`; }
    else if (mode === 'scroll' && scroller.scrollHeight <= scroller.clientHeight + 1) e.preventDefault(); // nothing to scroll
  }, {passive: false});
  const end = (e, may) => {
    if (y0 == null) return; y0 = null; if (mode !== 'drag') return;
    d.style.transition = '';
    if (may && (by > d.offsetHeight * .2 || speed > .25 && e.timeStamp - lastT < 150)) shut(d); else d.style.transform = '';
  };
  d.addEventListener('touchend', e => end(e, true)); d.addEventListener('touchcancel', e => end(e, false));
}
const shut = d => { if (!d.open || d.sliding) return; const depth = openStack.indexOf(d); history.back(); setTimeout(() => { if (openStack[depth] === d) drop(depth); }, 300); };
try { history.replaceState(null, ''); } catch {} // a reload keeps the old drawer state
addEventListener('popstate', e => drop(e.state?.depth || 0));
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('cancel', e => { e.preventDefault(); shut(d); });
  d.addEventListener('click', e => { if (e.target === d && d.id !== 'reader') shut(d); });
  const x = d.querySelector('[data-close]'); x.append(icon('x')); x.onclick = () => shut(d);
  if (d.classList.contains('drawer')) dragClose(d, d.querySelector('.body'));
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

const card = (m, s = src) => { const b = el('button', {className: 'open'}, cover(m.cover), el('span', {textContent: m.title})); b.onclick = () => openManga(m, s); hold(b, () => actions(m, s)); return el('div', {className: 'card'}, b, markBtn(m, s)); };

/* ---------- what is saved on this device ----------
   readlist           [{src, id, title, cover}], newest first
   at:<src>/<id>      where you are: {ch, n: chapter number, p: page, t: time, end: nothing left, hide: taken off Continue reading until you read it again, title, cover}
   read:<src>/<id>    numbers of the chapters you have read */
let saved = store.get('readlist', []);
const isSaved = (s, id) => saved.some(x => x.src === s.id && x.id === id);
const keep = url => url?.startsWith('blob:') ? '' : url || ''; // the test page's covers only exist while it is open
const setSaved = l => { saved = l; store.set('readlist', l); document.querySelectorAll('.bmk,.save').forEach(paintMark); };
const paintMark = b => { const on = isSaved(b.from, b.manga.id); b.classList.toggle('on', on); b.ariaPressed = on; b.ariaLabel = (on ? 'Remove from readlist: ' : 'Add to readlist: ') + b.manga.title; b.closest('#saved .card')?.classList.toggle('gone', !on); };
function markBtn(m, s) {
  const b = el('button', {className: 'bmk', manga: m, from: s}, icon('mark')); b.onclick = () => toggleSaved(m, s);
  paintMark(b); return b;
}
function saveBtn(m, s) { // the same with a word, for the manga drawer
  const b = el('button', {className: 'save', manga: m, from: s}, icon('mark'), 'Readlist'); b.onclick = () => toggleSaved(m, s);
  paintMark(b); return b;
}
function toggleSaved(m, s) {
  const l = store.get('readlist', []), i = l.findIndex(x => x.src === s.id && x.id === m.id); // read again: another tab may have changed it
  if (i < 0) return setSaved([{src: s.id, id: m.id, title: m.title, cover: keep(m.cover)}, ...l]);
  const [gone] = l.splice(i, 1); setSaved(l); // on For you it stays, faded, until the message is gone
  toast('Removed from readlist.', () => { const now = store.get('readlist', []); if (!isSaved(s, m.id)) now.splice(i, 0, gone); setSaved(now); });
}
const keysOf = kind => { const k = 'mr.' + kind + ':'; try { return Object.keys(localStorage).filter(x => x.startsWith(k)).map(x => x.slice(k.length)); } catch { return []; } };
const fromKey = key => { const i = key.indexOf('/'), s = SOURCES.find(x => x.id === key.slice(0, i)); return s && {s, src: s.id, id: key.slice(i + 1)}; };

/* ---------- where a manga opens, and whether all its chapters are in the app ---------- */
const DAY = 864e5, asked = new Map(); let busy = 0; const waiting = [];
const partsOf = id => { // {have, of, missing, none}; kept for a day, two questions at a time to stay within what MangaDex allows
  const old = store.get('parts', {})[id]; if (old && Date.now() - old.t < DAY) return Promise.resolve(old);
  if (!asked.has(id)) asked.set(id, new Promise((yes, no) => {
    const go = async () => {
      busy++;
      try { const p = {...await getJSON('/api/md/parts/' + id), t: Date.now()}, all = Object.entries(store.get('parts', {})).filter(([, x]) => p.t - x.t < DAY); store.set('parts', {...Object.fromEntries(all), [id]: p}); yes(p); }
      catch (e) { no(e); } finally { asked.delete(id); busy--; waiting.shift()?.(); }
    };
    busy < 2 ? go() : waiting.push(go);
  }));
  return asked.get(id);
};
const lacks = p => p.of - p.have > 2; // one or two missing numbers are mostly just a different way of counting
const count = p => `${p.have} of ${p.of} chapters`;
const near = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { near.unobserve(e.target); e.target.ask(); } }, {rootMargin: '300px'});
function tags(c, m, s, where) { // the small lines under a title. where: also say if it opens in the app or outside
  const b = c.querySelector('.open'), line = (ic, text) => el('small', {className: 'at'}, icon(ic), el('i', {textContent: text}));
  let at = where && b.appendChild(s.official ? line('out', s.name) : line('book', 'In the app'));
  if (s !== mangadex) return c;
  c.ask = async () => {
    try {
      const p = await partsOf(m.id);
      if (lacks(p)) b.append(el('small', {className: 'few', textContent: `${p.have} of ${p.of} ch.`, ariaLabel: count(p)}));
      if (p.none && at) { const w = await whereIs({id: m.id}), site = w.src?.name || w.hosts[0]?.replace('www.', ''); at.replaceWith(site ? line('out', site) : line('x', 'No chapters')); }
    } catch {} // no answer: no mark
  };
  near.observe(c); return c;
}

/* ---------- For you: Continue reading and Readlist ---------- */
const cardIn = x => { const c = card(x, x.s); if (!x.cover) x.s.manga(x.id).then(i => { x.cover = i.cover; c.querySelector('.cover').replaceWith(cover(i.cover)); }).catch(() => {}); return c; };
const resume = async (m, s) => { await openManga(m, s); if (cur.id === m.id && $('sheet').open) cur.go?.(); }; // straight to the page where you stopped
const place = a => label({num: /^\d/.test(a.n) && a.n.length < 9 ? a.n : null}) + (a.p ? ' · page ' + (a.p + 1) : '');

/* ---------- tap and hold (or right-click) a cover: a drawer with what you can do ---------- */
function hold(b, menu) {
  let t, x, y, fired = false;
  const off = () => { clearTimeout(t); b.classList.remove('hold'); }, show = () => { off(); fired = true; menu(); };
  b.addEventListener('pointerdown', e => { off(); fired = false; if (e.button) return; [x, y] = [e.clientX, e.clientY]; b.classList.add('hold'); t = setTimeout(show, 450); });
  b.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) off(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
  b.addEventListener('contextmenu', e => { e.preventDefault(); show(); });
  b.addEventListener('touchend', e => { if (fired) e.preventDefault(); }); // letting go must not tap what is now under the finger
  b.addEventListener('click', e => { if (fired) { fired = false; e.stopImmediatePropagation(); } }, true);
}
let picked = null; // what was chosen in the drawer: runs once the drawer is closed
function actions(m, s, first = () => {}) {
  if ($('acts').open) return;
  const key = 'at:' + s.id + '/' + m.id, a = store.get(key, null), on = a && !a.end, app = !s.official; picked = null;
  $('actsTitle').textContent = m.title; $('actsAt').textContent = on ? place(a) : '';
  const row = (ic, text, fn) => { const b = el('button', {className: 'act'}, icon(ic), text); b.onclick = () => { picked = fn; shut($('acts')); }; return b; };
  $('actsBody').replaceChildren(...[
    app && !a?.end && row('book', on ? 'Continue reading' : 'Start reading', () => { first(); resume(m, s); }),
    app && on && a.p > 0 && row('again', 'Start this chapter again', async () => { first(); await openManga(m, s); if (cur.id === m.id && $('sheet').open) cur.restart?.(); }),
    row('info', 'Chapters and info', () => { first(); openManga(m, s); }),
    row('mark', isSaved(s, m.id) ? 'Remove from readlist' : 'Add to readlist', () => { const was = isSaved(s, m.id); toggleSaved(m, s); if (!was) { refreshYou(); toast('Added to readlist.'); } }),
    // Your place and the read chapters stay; it comes back once you read it again
    on && !a.hide && row('x', 'Remove from Continue reading', () => {
      store.set(key, {...a, hide: true, t: Date.now()}); refreshYou();
      toast('Removed from Continue reading.', () => { if (store.get(key, null)?.hide) store.set(key, a); });
    }),
  ].filter(Boolean));
  open($('acts'));
}
function drawYou() {
  const going = keysOf('at').map(k => ({...store.get('at:' + k, {}), ...fromKey(k)})).filter(x => x.s && x.title && !x.end && !x.hide).sort((a, b) => b.t - a.t).slice(0, 6);
  $('goingBox').hidden = !going.length;
  $('going').replaceChildren(...going.map(x => {
    const c = cardIn(x), b = c.querySelector('.open'); b.append(el('small', {textContent: place(x)}));
    b.onclick = () => resume(x, x.s);
    return c;
  }));
  const list = saved.map(x => ({...x, s: SOURCES.find(s => s.id === x.src)})).filter(x => x.s);
  $('saved').replaceChildren(...list.map(x => tags(cardIn(x), x, x.s, true)));
  if (!list.length) $('saved').append(say('Nothing saved yet. Tap the bookmark on a cover to add a manga.'));
}
const refreshYou = () => { if (page_ === 'you' && !openStack.length) drawYou(); };

/* ---------- the two pages: Home and For you ---------- */
let page_ = 'home'; const PAGES = {home: ['pgHome', 'Find a manga', 'home'], you: ['pgYou', 'For you', 'you']}, scrolls = {};
function showPage(p) {
  if (p === page_) return scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  closeMenu(); scrolls[page_] = scrollY; page_ = p; paintPage();
  if (p === 'you') drawYou();
  try { history.replaceState(history.state, '', p === 'home' ? location.pathname + location.search : '#' + p); } catch {}
  scrollTo({top: scrolls[p] || 0, behavior: 'instant'});
}
const paintPage = () => {
  for (const [k, [id]] of Object.entries(PAGES)) $(id).hidden = k !== page_;
  $('eyebrow').textContent = PAGES[page_][1];
  for (const t of document.querySelectorAll('#tabbar button')) t.dataset.p === page_ ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current');
};
for (const t of document.querySelectorAll('#tabbar button')) { t.prepend(icon(PAGES[t.dataset.p][2])); t.onclick = () => showPage(t.dataset.p); }
$('listMark').append(icon('mark')); $('goingMark').append(icon('book'));

/* ---------- the list on Home: numbered pages, with the same pager as Browse in Where to watch ----------
   A page is 8 rows on phones, 9 on tablets, 6 on a computer. Some listed manga turn out to have nothing to read and are left out, so page 5 does not start at a fixed place:
   `starts` remembers where each page begins in the source's list. A page you jump to starts at an estimate, and going back from there fills up backwards. */
let S; // the open list: {from: source, size, step: listed manga needed for a full page, total, pages, page, starts, kept: pages by their start}
const pageSize = () => matchMedia('(min-width:600px)').matches ? 36 : 24; // both fill whole rows of 3, 4 and 6, so turning a tablet leaves no gap either
// `size` readable manga from place `at` on, or with `back` the ones just before it. show(items so far) is called as they become known.
async function collect(L, at, back, asks, show = () => {}) {
  let out = [], start = at, end = at;
  while (out.length < L.size && (back ? start > 0 : end < L.total)) {
    const need = L.size - out.length, n = Math.min(100, Math.ceil(need * L.step / L.size), back ? start : MAX_LIST - end), from = back ? start - n : end;
    if (n < 1) break;
    const d = await L.from.list('', lang, from, n); if (L !== S) return;
    L.total = Math.min(d.total, MAX_LIST, L.cut); const list = d.items; if (!list.length) break;
    const ok = list.map(() => !L.from.has || null), order = [...list.keys()]; if (back) order.reverse();
    // what is certain: in order, up to the first one still being checked, and never more than fits
    const sure = () => { const got = []; let used = 0; for (const i of order) { if (ok[i] === null || got.length === need) break; used++; if (ok[i]) got.push(list[i]); } return {got, used}; };
    const todo = order.values(), has = i => L.from.has(list[i].id, lang);
    const ask = async () => { for (const i of todo) { ok[i] = await has(i).catch(() => has(i)).catch(() => true); if (L !== S) return; const now = sure(); if (!back) show([...out, ...now.got]); if (now.got.length === need) return; } };
    if (L.from.has) await Promise.all(Array.from({length: asks}, ask));
    if (L !== S) return;
    const {got, used} = sure(); if (back) { out = [...got.reverse(), ...out]; start -= used; } else { out = [...out, ...got]; end += used; show(out); }
  }
  return {items: out, start, end};
}
const forward = (L, at, asks, show) => {
  if (!L.kept.has(at)) { const p = collect(L, at, false, asks, show); L.kept.set(at, p); p.catch(() => L.kept.delete(at)); }
  return L.kept.get(at);
};
function newList() { S = {from: src, size: pageSize(), total: MAX_LIST, cut: MAX_LIST, pages: 0, page: 0, starts: {1: 0}, kept: new Map()}; S.step = Math.round(S.size / (src.rate || 1)); }
const greys = n => Array.from({length: n}, () => el('div', {className: 'card wait'}, el('i', {className: 'cover sk'})));
const homeCard = (m, s) => tags(card(m, s), m, s);
async function load(p = 1, fresh = true) {
  const me = ++run, grid = $('grid');
  if (fresh) {
    newList(); grid.replaceChildren(...greys(S.size)); grid.classList.remove('loading'); $('pager').replaceChildren();
    $('listIcon').replaceChildren(icon('flame')); $('listTitle').textContent = 'Popular on ' + src.name;
  } else {
    grid.classList.add('loading'); // the old page stays, faded, until the new one is complete
    if (S.size !== pageSize()) { const old = S; newList(); p = p > 1 ? Math.floor((p - 1) * old.size / S.size) + 1 : 1; Object.assign(S, {total: old.total, cut: old.cut, page: p}); }
  }
  const L = S, mine = () => me === run && L === S;
  // On the first page every card takes a grey place as soon as it and those before it are known, so nothing moves
  let shown = 0; const show = items => { if (!fresh || !mine()) return; for (; shown < items.length; shown++) grid.querySelector('.wait')?.replaceWith(homeCard(items[shown], L.from)); };
  try {
    let d; const back = L.from.has && L.starts[p] == null && (p === L.pages || L.starts[p + 1] != null);
    if (back) d = await collect(L, p === L.pages ? L.total : L.starts[p + 1], true, 4);
    else {
      if (L.starts[p] == null) { let q = p; while (L.starts[q] == null) q--; L.starts[p] = Math.max(0, Math.min(L.starts[q] + (p - q) * L.step, L.total - 1)); }
      d = await forward(L, L.starts[p], 4, show);
    }
    if (!mine() || !d) return;
    if (!d.items.length && p > 1) { L.cut = L.total = L.starts[p]; L.pages = p - 1; delete L.starts[p]; return load(p - 1, false); } // the last few listed manga had nothing to read
    L.page = p; L.starts[p] = d.start; L.starts[p + 1] = d.end; L.kept.set(d.start, Promise.resolve(d));
    if (!L.pages || !back && p > L.pages - 8) L.pages = p + Math.ceil((L.total - d.end) / L.step); // near the end the number of pages is exact
    if (fresh) { show(d.items); for (const w of grid.querySelectorAll('.wait')) w.remove(); } else grid.replaceChildren(...d.items.map(m => homeCard(m, L.from)));
    grid.classList.remove('loading'); renderPager(p, L.pages, $('pager'), goPage);
    if (!d.items.length) { const o = SOURCES.find(s => s !== src && !s.official); return grid.replaceChildren(say(`${src.name} has nothing in ${LANGS[lang]}${sample}.`, btn('Try ' + o.name, () => setSource(o)))); }
    if (p < L.pages) forward(L, d.end, 2).catch(() => {}); // the next page, quietly, so Next is quick
  } catch {
    if (!mine()) return;
    grid.classList.remove('loading');
    if (fresh) return grid.replaceChildren(say(`${src.name} is not responding.`, btn('Try again', () => load())));
    if (L.page) renderPager(L.page, L.pages, $('pager'), goPage); toast(src.name + ' is not responding.');
  }
}
const goPage = p => { load(p, false); if ($('listHead').getBoundingClientRect().top < 0) $('listHead').scrollIntoView({block: 'start'}); };

// Always 7 places on a computer: 1 2 3 … 98 99 100
function pageSlots(p, n) {
  if (n <= 7) return Array.from({length: n}, (_, i) => i + 1);
  const end = [n - 2, n - 1, n];
  if (p <= 3 || p >= n - 2) return [1, 2, 3, '…', ...end];
  if (p === 4) return [1, 2, 3, 4, '…', n - 1, n];
  if (p === n - 3) return [1, 2, '…', p, ...end];
  return [1, 2, '…', p, '…', n - 1, n];
}
// Phones and tablets: Previous, a page box you can type in, Next. From 1024px: the numbers with arrows.
function renderPager(p, n, into, go) {
  into.replaceChildren(); if (n <= 1) return;
  const nav = (to, name, ...kids) => { const b = el('button', {className: 'pg', ariaLabel: name, disabled: to < 1 || to > n}, ...kids); b.onclick = () => go(to); return b; };
  const input = el('input', {type: 'text', inputMode: 'numeric', pattern: '[0-9]*', value: p, autocomplete: 'off', ariaLabel: 'Page number, of ' + n});
  const fit = () => { input.style.width = Math.max(1, input.value.length) + .6 + 'ch'; }; fit(); input.oninput = fit; // as wide as what is typed, so "4 / 36" stays centred
  input.onfocus = () => input.select();
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } };
  input.onchange = () => { const v = parseInt(input.value.replace(/\D/g, ''), 10), to = v ? Math.min(n, v) : p; input.value = to; fit(); if (to !== p) go(to); }; // nothing sensible typed: stay here
  into.append(
    el('div', {className: 'pmobile'}, nav(p - 1, 'Previous page', 'Previous'), el('label', {className: 'pjump'}, input, el('span', {textContent: '/ ' + n})), nav(p + 1, 'Next page', 'Next')),
    el('div', {className: 'pdesktop'}, nav(p - 1, 'Previous page', icon('prev')), ...pageSlots(p, n).map(k => {
      if (k === '…') return el('span', {textContent: k});
      const b = nav(k, 'Page ' + k, String(k)); if (k === p) { b.classList.add('on'); b.setAttribute('aria-current', 'page'); b.onclick = null; } return b;
    }), nav(p + 1, 'Next page', icon('next'))));
}

/* ---------- search: every source at once, like Where to watch. The list takes the place of the home list ---------- */
let typeT, finding = 0;
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
const hit = (m, w) => {
  const line = w.src ? (w.src.official ? 'Opens on ' : 'Read in the app · ') + w.src.name : w.failed ? 'Could not check' : w.hosts.length ? 'Only on ' + w.hosts[0].replace('www.', '') : 'No English chapters';
  const b = el('button', {className: 'hit' + (w.src ? '' : ' off')}, cover(m.cover), el('span', {}, el('b', {textContent: m.title}), m.info ? el('small', {textContent: m.info}) : '', el('small', {className: 'where', textContent: line})));
  if (w.id) m = {...m, id: w.id}; // this source has its own number for the manga
  // With something to read, its source becomes the chosen one; the home list follows when the search is closed
  const use = () => { if (w.src && w.src !== src) { src = w.src; store.set('src', src.id); chips(); stale = true; } };
  b.onclick = () => { use(); openManga(m, w.src || mangadex); };
  if (w.src) hold(b, () => actions(m, w.src, use));
  if (w.src === mangadex) partsOf(m.id).then(p => { if (lacks(p)) b.querySelector('.where').textContent = 'In the app · ' + count(p); }, () => {});
  return b;
};
async function find() {
  const me = ++finding, box = $('results'); $('homeList').hidden = true;
  if (box.hidden || !box.querySelector('.hit')) box.replaceChildren(...Array.from({length: 6}, () => el('div', {className: 'hit'}, el('i', {className: 'cover sk'}), el('span', {}, el('i', {className: 'bar1 sk'}), el('i', {className: 'bar1 half sk'})))));
  box.hidden = false; box.ariaBusy = 'true';
  try {
    const list = await findAll(query); if (me !== finding) return;
    const at = [], todo = list.keys(), check = async () => { for (const i of todo) { if (me !== finding) return; at[i] = await inTime(whereIs(list[i]), 6000).catch(() => ({src: null, hosts: [], failed: true})); } };
    await Promise.all([check(), check(), check(), check()]); if (me !== finding) return;
    const part = f => list.map((m, i) => [m, at[i]]).filter(([, w]) => f(w)).map(([m, w]) => hit(m, w));
    const yes = part(w => w.src), no = part(w => !w.src);
    box.replaceChildren(...(yes.length ? [el('p', {className: 'part yes', textContent: 'On your sources'}), ...yes] : []), ...(no.length ? [el('p', {className: 'part', textContent: 'Not on your sources'}), ...no] : []));
    if (!list.length) box.append(say(`Nothing found${sample}. Try another title.`));
  } catch { if (me === finding) box.replaceChildren(say('Search is not responding.', btn('Try again', find))); }
  if (me === finding) box.ariaBusy = 'false';
}
const search = () => {
  clearTimeout(typeT); const v = $('q').value.trim(); if (v === query) return;
  query = v; if (v.length > 1) return find();
  finding++; $('results').hidden = true; $('results').replaceChildren(); $('homeList').hidden = false; if (stale) { stale = false; load(); }
};
$('q').oninput = () => { clearTimeout(typeT); typeT = setTimeout(search, $('q').value.trim() ? 300 : 0); };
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
const readKey = c => String(c.num ?? c.id);
const setRead = (...l) => { const k = 'read:' + cur.key; store.set(k, [...new Set([...store.get(k, []), ...l.map(readKey)])]); };
const setAt = (c, p, end = false) => store.set('at:' + cur.key, {ch: c.id, n: readKey(c), p, t: Date.now(), ...(end && {end}), title: cur.info?.title || cur.title, cover: cur.cover});
const label = c => c.num == null ? 'One-shot' : 'Chapter ' + c.num;
const sh = style => { const n = el('div', {className: 'sk sh'}); n.style.cssText = style; return n; }; // one shimmering block
function glow(url) { // the cover behind the drawer fades in once it has loaded
  const bd = $('sheetBd'), img = new Image(); bd.classList.remove('in'); bd.style.backgroundImage = '';
  if (!url) return;
  const me = cur; img.onload = () => { if (cur === me) { bd.style.backgroundImage = `url("${url}")`; bd.classList.add('in'); } }; img.src = url;
}
async function openManga(m, s = src) {
  const me = cur = {src: s, lang, id: m.id, key: s.id + '/' + m.id, title: m.title, cover: keep(m.cover), info: null, chapters: null};
  const body = $('sheetBody'), title = el('h2', {id: 'sheetTitle', textContent: m.title.replaceAll('&', '&\u200b')}), side = el('div', {className: 'side'}, title);
  const rest = el('div', {}, sh('height:44px;margin:16px 0 24px'), sh('width:45%;height:20px;margin-bottom:16px'), ...Array.from({length: 6}, () => sh('height:44px;margin-bottom:16px')));
  const about = el('div', {className: 'about'}, sh('height:14px;margin:4px 0 9px'), sh('height:14px;width:85%'));
  side.append(...[80, 60, 45].map(w => sh(`height:14px;width:${w}%;margin-top:10px`))); // grey shimmering blocks in the same places, so nothing jumps when the answer arrives
  body.ariaBusy = 'true'; glow(m.cover);
  body.replaceChildren(el('div', {className: 'info'}, el('div', {className: 'pic'}, cover(m.cover)), side, saveBtn(m, s), about), rest); body.scrollTop = 0;
  open($('sheet'));
  try {
    [me.info, me.all] = await Promise.all([me.src.manga(m.id), me.src.chapters(m.id, me.lang)]);
    me.chapters = me.all.filter(c => !c.web);
    if (cur === me) { drawManga(side, rest); rest.classList.add('fresh'); }
  } catch {
    if (cur !== me) return;
    body.ariaBusy = 'false';
    const b = el('button', {textContent: 'Try again'}); b.onclick = () => openManga(m, s); side.replaceChildren(title); about.remove(); rest.className = 'note'; rest.replaceChildren(`${me.src.name} is not responding.`, b);
  }
}
function drawManga(side, rest) {
  const me = cur, {info, chapters, all, key} = me, last = store.get('at:' + key, null), done = new Set(store.get('read:' + key, []));
  const again = () => { if (cur === me && !R.open) drawManga(side, rest); }, top = $('sheetBody').scrollTop;
  side.replaceChildren(side.firstChild, el('p', {textContent: info.author}), el('p', {textContent: info.facts}), el('p', {textContent: me.src.name + (me.src.official && !me.src.whole ? ' · list by MangaDex' : '')}));
  rest.className = ''; $('sheetBody').ariaBusy = 'false';
  const about = side.parentElement.querySelector('.about');
  if (!about.querySelector('.desc')) { const desc = el('p', {className: 'desc', textContent: info.about}); desc.onclick = () => desc.classList.toggle('open'); about.replaceChildren(desc); about.hidden = !info.about; } // drawn once, so an opened text stays open
  if (!all.length) { rest.replaceChildren(el('p', {className: 'note', textContent: me.src.official ? `${me.src.name} has no English chapters of this one right now.` : `No chapters to read in ${LANGS[me.lang]} here.`})); return; }
  if (me.src.whole) { // only the page of the manga is known, not its chapters
    const [c] = all, out = el('a', {className: 'button main', href: c.web, target: '_blank', rel: 'noopener noreferrer'}, 'Read on ' + me.src.name, icon('out'));
    rest.replaceChildren(el('div', {className: 'go'}, out), el('p', {className: 'note', textContent: c.count === 1 ? `1 free chapter on ${me.src.name}.` : `${c.count ? c.count + ' free' : 'Free'} chapters on ${me.src.name}. For most manga that is only the start of the story.`}));
    return;
  }
  const pool = chapters.length ? chapters : all; // what you read here, or on the publisher's site when nothing opens in the app
  let here = last && (all.find(c => c.id === last.ch) || all.find(c => readKey(c) === last.n)), page = last?.p || 0;
  if (last?.end) { here = pool[pool.indexOf(here) + 1]; page = 0; } // everything was read: go on only if there is a newer chapter
  const i = chapters.indexOf(here);
  const go = btn(i >= 0 ? `Continue ${label(here).toLowerCase()}` : last?.end ? 'Read again' : 'Start reading', () => read(Math.max(i, 0), i >= 0 ? page : 0), 'main'); me.go = chapters.length ? go.onclick : null; me.restart = i >= 0 ? () => read(i, 0) : null;
  // On the publisher's site the app can't see how far you get, so the last chapter you opened is where you are
  const opened = c => { if (chapters.length) setRead(c); else { if (here && here !== c) setRead(here); setAt(c, 0); } setTimeout(again, 300); };
  const siteCh = [here, ...all].find(c => c && (c.web || c.alt)), site = siteCh && (siteCh.web || siteCh.alt); // the chapter you are at if it is there, otherwise the first one
  const out = site && el('a', {className: 'button' + (chapters.length ? '' : ' main'), href: site, target: '_blank', rel: 'noopener noreferrer'}, (here && !chapters.length ? 'Continue on ' : 'Read on ') + siteName(site), icon('out'));
  if (out && !chapters.length) out.onclick = () => opened(siteCh);
  // The tick: mark a chapter as read or not read by hand
  const tick = c => {
    if (done.has(readKey(c))) { store.set('read:' + key, [...done].filter(x => x !== readKey(c))); if (last?.end) setAt(c, 0); return again(); }
    const add = l => { setRead(...l); if (pool.includes(c) && (!here || all.indexOf(here) <= all.indexOf(c))) { const next = pool[pool.indexOf(c) + 1]; setAt(next || c, 0, !next); } again(); };
    const early = all.slice(0, all.indexOf(c)).filter(x => !done.has(readKey(x)));
    add([c]); if (early.length) toast(label(c) + ' marked as read.', () => { setRead(...early); again(); }, 'Earlier ones too');
  };
  let at = null; const rows = el('div', {}, ...all.map(c => {
    const now = c === here, was = done.has(readKey(c));
    const small = [now && 'You are here' + (page ? ' · page ' + (page + 1) : ''), c.web ? 'Opens on ' + siteName(c.web) : c.by].filter(Boolean).join(' · ');
    const inside = [el('span', {}, el('b', {textContent: label(c) + (c.title ? ' · ' + c.title : '')}), small ? el('small', {textContent: small}) : ''), c.web ? icon('out') : ''];
    const a = c.web ? el('a', {href: c.web, target: '_blank', rel: 'noopener noreferrer'}, ...inside) : el('button', {}, ...inside);
    a.classList.add('ch'); a.onclick = c.web ? () => opened(c) : () => read(chapters.indexOf(c), now ? page : 0);
    const t = el('button', {className: 'tick', ariaPressed: String(was), ariaLabel: label(c) + ' read'}, icon('check')); t.onclick = () => tick(c);
    const row = el('div', {className: 'row' + (now ? ' now' : was ? ' was' : '')}, a, t);
    if (now) { at = row; a.setAttribute('aria-current', 'true'); }
    return row;
  }));
  const lack = el('p', {className: 'lack', hidden: true});
  const jumpTo = at && all.indexOf(here) > 4 && el('button', {className: 'chip'}, label(here), icon('down')); // a long list: straight to where you are
  if (jumpTo) { jumpTo.ariaLabel = 'Go to ' + label(here).toLowerCase() + ' in the list'; jumpTo.onclick = () => at.scrollIntoView({block: 'center'}); }
  rest.replaceChildren(el('div', {className: 'go'}, chapters.length ? go : '', out || ''), el('div', {className: 'sub'}, el('h2', {textContent: all.length + (all.length === 1 ? ' chapter' : ' chapters')}), jumpTo || ''), lack, rows);
  if (me.src === mangadex && chapters.length) partsOf(me.id).then(p => { if (lacks(p)) { lack.textContent = `Not complete: ${count(p)} open in the app. Missing: ${p.missing}.`; lack.hidden = false; } }, () => {});
  $('sheetBody').scrollTop = top;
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
function leaveReader() { reading++; box.replaceChildren(); slides = []; const [side, rest] = [document.querySelector('#sheetBody .side'), document.querySelector('#sheetBody').lastChild]; if (cur?.info && side) drawManga(side, rest); }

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
  for (const [id, dir] of [['pgL', rtl ? 1 : -1], ['pgR', rtl ? -1 : 1]]) { const k = $(id); k.replaceChildren(icon(id === 'pgL' ? 'prev' : 'next')); k.ariaLabel = dir > 0 ? 'Next page' : 'Previous page'; k.onclick = () => step(dir, false); }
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
  const [back, on] = mode === 'rtl' ? ['pgR', 'pgL'] : ['pgL', 'pgR']; $(back).disabled = !i; $(on).disabled = i === slides.length - 1;
  const c = cur.chapters[ch], next = cur.chapters[ch + 1], end = s.last >= urls.length - 1; // the last page counts as read
  if (end) setRead(c);
  if (end && next && !next.closed) setAt(next, 0); else setAt(c, Math.min(at, urls.length - 1), end && !next);
}
const nowSlide = () => {
  if (mode !== 'scroll') return Math.min(slides.length - 1, Math.round(Math.abs(box.scrollLeft) / box.clientWidth));
  const y = box.scrollTop + box.clientHeight / 2; let i = slides.findIndex(s => s.offsetTop + s.offsetHeight > y); return i < 0 ? slides.length - 1 : i;
};
let raf = 0;
box.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (R.open && slides.length) mark(nowSlide()); }); }, {passive: true});
$('seek').oninput = e => jump(+e.target.value - 1, false);
const step = (d, smooth = true) => { const i = nowSlide() + d; if (i >= 0 && i < slides.length) jump(slides[i].first, smooth); };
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
/* ---------- backup: readlist and reading progress as a short code, put back by merging ----------
   MR1;r=<manga>,...;p=<manga>:<chapter>:<page>:<time>:<1 = nothing left, 2 = taken off Continue reading>:<read chapters>,...   <manga> = source letter + short id; names and covers are looked up again */
const CODE = 'MR1', LETTER = {mangadex: 'd', pepper: 'p', mangaplus: 's', kmanga: 'k', mangaup: 'u', alphamanga: 'a', namicomi: 'n', mangamillion: 'm'}, UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const pack = id => UUID.test(id) ? btoa(String.fromCharCode(...id.replaceAll('-', '').match(/../g).map(h => parseInt(h, 16)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '') : id;
const unpack = t => { if (t === 'pc' || /^\d{1,6}$/.test(t)) return t; try { const id = [...atob(t.replaceAll('-', '+').replaceAll('_', '/'))].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); return UUID.test(id) ? id : null; } catch { return null; } };
const short = key => { const m = fromKey(key); return m && LETTER[m.src] ? LETTER[m.src] + pack(m.id) : null; };
const long = t => { const src = Object.keys(LETTER).find(k => LETTER[k] === t[0]), id = src && unpack(t.slice(1)); return id ? src + '/' + id : null; };
const ranges = l => { // 1,2,3,5 -> 1~3+5
  const whole = l.filter(x => /^\d{1,6}$/.test(x) && String(+x) === x).map(Number).sort((a, b) => a - b), out = l.filter(x => !/^\d{1,6}$/.test(x) || String(+x) !== x).map(encodeURIComponent);
  for (let i = 0; i < whole.length;) { let j = i; while (whole[j + 1] === whole[j] + 1) j++; out.push(j > i ? whole[i] + '~' + whole[j] : '' + whole[i]); i = j + 1; }
  return out.join('+');
};
const unrange = t => t.split('+').filter(Boolean).flatMap(x => { const m = x.match(/^(\d{1,6})~(\d{1,6})$/); return m ? Array.from({length: Math.max(0, Math.min(+m[2] - +m[1] + 1, 5000))}, (_, i) => String(+m[1] + i)) : [decodeURIComponent(x)]; });
function backupCode() {
  const keys = [...new Set([...keysOf('at'), ...keysOf('read')])];
  return [CODE, 'r=' + saved.map(x => short(x.src + '/' + x.id)).filter(Boolean).join(','), 'p=' + keys.map(k => {
    const a = store.get('at:' + k, null), m = short(k); if (!m) return null;
    return [m, ...(a?.n ? [encodeURIComponent(a.n), a.p, Math.round(a.t / 1000).toString(36), a.hide ? 2 : a.end ? 1 : ''] : ['', '', '', '']), ranges(store.get('read:' + k, []))].join(':');
  }).filter(Boolean).join(',')].join(';');
}
function parseBackup(text) {
  const [head, ...parts] = text.trim().split(';'); if (head !== CODE) return null;
  try {
    const f = Object.fromEntries(parts.map(x => [x.slice(0, 1), x.slice(2)])), list = k => (f[k] || '').split(',').filter(Boolean);
    return {list: list('r').map(long).filter(Boolean), progress: list('p').map(x => { const [m, n, p, t, end, done = ''] = x.split(':'); return {key: long(m), at: n ? {n: decodeURIComponent(n), p: Math.max(0, parseInt(p) || 0), t: (parseInt(t, 36) || 0) * 1000, ...(end === '2' ? {hide: true} : end && {end: true})} : null, read: unrange(done)}; }).filter(x => x.key)};
  } catch { return null; }
}
$('bkCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(backupCode()); toast('Backup code copied. Paste it somewhere safe, or into the other device.'); } catch { toast('Couldn’t copy the backup. Try again.'); }
};
$('bkRestore').onclick = async () => {
  let text; try { text = await navigator.clipboard.readText(); } catch { return toast('Couldn’t read the clipboard. Allow pasting and try again.'); }
  const b = parseBackup(text); if (!b) return toast('No backup found. Copy a backup first, then tap Restore.');
  const have = new Set(saved.map(x => x.src + '/' + x.id)), add = b.list.filter(k => !have.has(k));
  const newer = b.progress.filter(x => x.at && x.at.t > Math.floor((store.get('at:' + x.key, null)?.t || 0) / 1000) * 1000);
  const need = [...new Set([...add, ...newer.map(x => x.key).filter(k => !store.get('at:' + k, null)?.title)])], info = {};
  if (need.length) toast(`Restoring ${need.length} manga…`);
  const jobs = [...need]; await Promise.all([1, 2, 3, 4].map(async () => { for (let k; k = jobs.shift();) { const m = fromKey(k); try { const i = await m.s.manga(m.id); info[k] = {title: i.title, cover: keep(i.cover)}; } catch {} } }));
  const failed = need.filter(k => !info[k]).length; if (need.length && failed === need.length) return toast('Couldn’t load the manga. Check your connection and try again.');
  const before = {}, put = (k, v) => { if (!(k in before)) before[k] = store.get(k, null); store.set(k, v); }; // merges, never deletes
  const fresh = add.filter(k => info[k]).map(k => { const m = fromKey(k); return {src: m.src, id: m.id, ...info[k]}; });
  if (fresh.length) { put('readlist', [...saved, ...fresh]); setSaved(store.get('readlist', [])); }
  for (const x of b.progress) { const old = store.get('read:' + x.key, []), all = [...new Set([...old, ...x.read])]; if (all.length > old.length) put('read:' + x.key, all); }
  for (const x of newer) { const old = store.get('at:' + x.key, null), i = info[x.key] || (old?.title && {title: old.title, cover: old.cover}); if (i) put('at:' + x.key, {...x.at, ...i}); }
  drawYou();
  if (!Object.keys(before).length) return toast('Nothing new in that backup.');
  toast((fresh.length ? `Restored ${fresh.length} manga` : 'Backup restored') + (failed ? ` (${failed} couldn’t load).` : '.'), () => { for (const [k, v] of Object.entries(before)) v === null ? localStorage.removeItem('mr.' + k) : store.set(k, v); setSaved(store.get('readlist', [])); drawYou(); });
};

if (location.hash === '#you') { page_ = 'you'; drawYou(); }
paintPage(); chips(); load();
}
