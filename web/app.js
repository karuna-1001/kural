import { wallpapers } from './wallpapers.js';

const TOTAL = 1330;
const PER_CHAPTER = 10;
const PAGE_SIZE = 20;

const main = document.querySelector('#main');
const status = document.querySelector('#status');
let t; // interface text, from messages/ta.json
let form = localStorage.getItem('form') === 'traditional' ? 'traditional' : 'easy';

/* ---------- Helpers ---------- */

// Text from the API or the address bar is always escaped before it goes into HTML
const esc = (text) => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const squash = (text) => text.normalize('NFC').toLowerCase().replace(/[\s.,;:!?'"“”‘’]/g, '');
const chapterOf = (number) => Math.ceil(number / PER_CHAPTER);
const linesOf = (kural, which = form) => which === 'easy' ? kural.tamil : kural.tamil_traditional;
const inRange = (text, max) => /^\d{1,4}$/.test(text) && +text >= 1 && +text <= max;

const cache = new Map();
function api(path) {
  if (!cache.has(path)) {
    const request = fetch(`/api/${path}`).then(res => {
      if (!res.ok) throw Object.assign(new Error(`API ${res.status}`), { status: res.status });
      return res.json();
    });
    request.catch(() => cache.delete(path));
    cache.set(path, request);
  }
  return cache.get(path);
}
const getDivisions = async () => (await api('chapters')).divisions;
const getChapter = async (number) =>
  (await api(`couplets/search?chapter=${number}&limit=${PER_CHAPTER}`)).couplets;

// The same kural all day, then a different one: 7919 is prime, so all 1330 come up in turn
function todaysNumber(now = new Date()) {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  return (day * 7919) % TOTAL + 1;
}

/* ---------- Pieces of a page ---------- */

const verse = (lines) => lines.map(line => `<span>${esc(line)}</span>`).join('');

// Marks whole words, because splitting a Tamil word in the middle breaks how its letters join
function markLines(lines, query) {
  const words = lines.map(line => line.split(' '));
  const all = words.flat().map(squash);
  const start = all.join('').indexOf(query);
  if (!query || start < 0) return null;
  let position = 0, i = 0;
  return words.map(line => `<span>${line.map(word => {
    const from = position;
    position += all[i++].length;
    return from < start + query.length && position > start ? `<mark>${esc(word)}</mark>` : esc(word);
  }).join(' ')}</span>`).join('');
}

function kuralList(kurals, { current, query = '', showChapter = false } = {}) {
  return `<ol class="kurals">${kurals.map(k => {
    // Show the form that contains the searched text
    const lines = markLines(k.tamil, query) || markLines(k.tamil_traditional, query) || verse(linesOf(k));
    const mark = (name) => query && squash(name).includes(query) ? `<mark>${esc(name)}</mark>` : esc(name);
    return `<li data-paal="${k.division.number}"><a href="/kural/${k.number}"${k.number === current ? ' aria-current="page"' : ''}>
      <b>${k.number}</b><span class="lines">${lines}</span>
      ${showChapter ? `<small>${mark(k.chapter.name)}, <span lang="en">${mark(k.chapter.translation)}</span></small>` : ''}</a></li>`;
  }).join('')}</ol>`;
}

// A kural keeps its two lines, so a long one gets smaller letters instead of wrapping
function fitVerse() {
  const verseEl = main.querySelector('p.verse');
  if (!verseEl) return;
  verseEl.style.fontSize = '';
  const size = parseFloat(getComputedStyle(verseEl).fontSize);
  if (verseEl.scrollWidth > verseEl.clientWidth) {
    verseEl.style.fontSize = `${size * verseEl.clientWidth / verseEl.scrollWidth - 0.1}px`;
  }
}

const paalButtons = (divisions, selected, withAll) => `<div class="paals" role="group" aria-label="${t.divisionFilter}">
  ${(withAll ? [{ number: 0, name: t.allDivisions }] : []).concat(divisions).map(d =>
    `<button type="button" data-paal="${d.number}" aria-pressed="${d.number === selected}">${esc(d.name)}</button>`).join('')}</div>`;

const notice = (...lines) => `<div class="notice wrap">${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`;

/* ---------- Pages: each returns { title, html, ready } ---------- */

// The reader: a chapter's ten kurals beside the selected one
async function readerPage(number, { heading = `${t.siteName} ${number}`, title } = {}) {
  const chapterNumber = chapterOf(number);
  const [divisions, kurals] = await Promise.all([getDivisions(), getChapter(chapterNumber)]);
  const kural = kurals.find(k => k.number === number);
  const last = TOTAL / PER_CHAPTER;
  return {
    title: title || `${t.kural} ${number}: ${kural.tamil[0]}`,
    layout: 'reader',
    html: `<div class="pick" data-paal="${kural.division.number}">
        ${iconLink('prev', `/adhikaram/${chapterNumber - 1}`, t.previousAdhikaram, chapterNumber > 1)}
        <select aria-label="${t.adhikaram}">${divisions.flatMap(d => d.sections.map(sec =>
          `<optgroup label="${esc(d.name)}: ${esc(sec.name)}">${sec.chapters.map(c =>
            `<option value="${c.number}"${c.number === chapterNumber ? ' selected' : ''}>${c.number}. ${esc(c.name)}</option>`).join('')}</optgroup>`)).join('')}</select>
        ${iconLink('next', `/adhikaram/${chapterNumber + 1}`, t.nextAdhikaram, chapterNumber < last)}
      </div>
      ${viewHtml(kural, heading, false)}
      <nav class="ten" aria-label="${t.inThisAdhikaram}">${kuralList(kurals, { current: number })}</nav>`,
    ready() {
      wireView(kural, kurals);
      main.querySelector('.pick select').addEventListener('change', ({ target }) => go(`/adhikaram/${target.value}`));
      const list = main.querySelector('.ten'), current = list.querySelector('[aria-current]');
      list.scrollTop = current.offsetTop - list.clientHeight / 2;
    }
  };
}

const homePage = () => {
  const number = todaysNumber();
  return readerPage(number, { heading: `${t.today}, ${number}`, title: t.siteName });
};
const kuralPage = async (param) => inRange(param, TOTAL) ? readerPage(+param) : missingPage(t.badNumber);
const adhikaramPage = async (param) => inRange(param, TOTAL / PER_CHAPTER)
  ? readerPage((param - 1) * PER_CHAPTER + 1) : missingPage(t.badAdhikaram);

async function searchPage(params) {
  const q = (params.get('q') || '').trim().slice(0, 100);
  const paal = inRange(params.get('paal') || '', 3) ? +params.get('paal') : 0;
  if (q.length < 2) return missingPage(t.tooShort);

  const divisions = await getDivisions();
  const load = (page) => api(`couplets/search?${new URLSearchParams({
    q, in: 'verse', page, limit: PAGE_SIZE, ...(paal && { division: paal })
  })}`);
  const list = (couplets) => kuralList(couplets, { query: squash(q), showChapter: true });
  const { couplets, pagination } = await load(1);
  const total = pagination.totalResults;
  const count = total === 1 ? t.resultCountOne : fill(t.resultCount, { n: total });

  return {
    title: fill(t.resultsFor, { q }),
    say: count,
    html: `<section class="block wrap"><h1>${esc(fill(t.resultsFor, { q }))}</h1>
      ${paalButtons(divisions, paal, true)}
      ${total ? `<p>${count}</p>${list(couplets)}${pagination.hasNext ? `<button type="button" class="plain" data-more>${t.more}</button>` : ''}` : ''}
      </section>${total ? '' : notice(fill(t.noResults, { q }), t.noResultsHint)}`,
    ready() {
      main.querySelector('.paals').addEventListener('click', ({ target }) => {
        if (target.dataset.paal) go(searchUrl(q, +target.dataset.paal));
      });
      let page = 1;
      const more = main.querySelector('[data-more]');
      more?.addEventListener('click', async () => {
        more.disabled = true;
        try {
          const next = await load(page + 1);
          page += 1;
          const items = document.createRange().createContextualFragment(list(next.couplets)).firstChild.children;
          const first = items[0];
          main.querySelector('.kurals').append(...items);
          first.querySelector('a').focus({ preventScroll: true });
          if (!next.pagination.hasNext) more.remove();
        } catch (err) {
          status.textContent = more.textContent = err.status === 429 ? t.limited : t.retry;
        }
        more.disabled = false;
      });
    }
  };
}

// The reader's chosen background, or a different one each time
let lastBackground;
function pickBackground() {
  const chosen = wallpapers.find(w => w.id === localStorage.getItem('background'));
  const others = wallpapers.filter(w => w !== lastBackground);
  lastBackground = chosen || others[Math.floor(Math.random() * others.length)];
  return { background: lastBackground, choice: chosen ? chosen.id : 'random' };
}

// Texts that can be added under the kural on the wallpaper. Only complete works are offered
const extras = [
  { id: 'parimelazhagar', lang: 'ta' },
  { id: 'gupope', lang: 'en' },
  { id: 'drewlazarus', lang: 'en' }
];

// Grey levels for e-ink screens. "colour" is for ordinary ones
const greys = ['2', '4', '16'];
const chosenGrey = () => greys.find(g => g === localStorage.getItem('grey')) || 'colour';

const chosenExtras = () => (localStorage.getItem('extras') || '').split(' ');

// Parimelazhagar's commentary reads "words of the kural = meaning; words = meaning"
const extraText = (text) => esc(text).split('; ').map(part => part.replace(/^(.+?) = /, '<b>$1</b> ')).join('; ').replace(/\n/g, '<br>');

function extrasHtml(kural) {
  const chosen = chosenExtras();
  return extras.filter(e => chosen.includes(e.id)).map(({ id, lang }) => {
    const work = (lang === 'ta' ? kural.tamil_interpretations : kural.translations[lang]).find(w => w.translator_id === id);
    return !work ? '' : `<p lang="${lang}">${extraText(work.text)} <cite>${esc(work.author)}</cite></p>`;
  }).join('');
}

// Shrinks the wallpaper's text until all of it fits inside the padding. If it would get too
// small to read, as on a phone held sideways, the text scrolls instead
function fitWall() {
  const wall = main.querySelector('.wall');
  if (!wall) return;
  const art = wall.querySelector('.art');
  wall.classList.remove('long');
  const { paddingTop, paddingBottom } = getComputedStyle(wall);
  const start = wall.getBoundingClientRect().top;
  const top = start + parseFloat(paddingTop) - 1, bottom = start + wall.clientHeight - parseFloat(paddingBottom) + 1;
  let size = 1;
  for (; size > 0.5; size -= 0.05) {
    wall.style.setProperty('--fit', size);
    fitVerse();
    if (wall.querySelector('.verse').getBoundingClientRect().top >= top &&
      wall.querySelector('.about').getBoundingClientRect().bottom <= bottom) break;
  }
  if (size <= 0.5) {
    wall.classList.add('long');
    wall.style.setProperty('--fit', 0.8);
    fitVerse();
  }
  art?.classList.toggle('tiny', art.clientHeight < 120);
}

const stageSize = new ResizeObserver(() => fitWall());
document.fonts.addEventListener('loadingdone', () => fitWall());

/* ---------- One kural as a wallpaper, in the reader or filling the window ---------- */

const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const icons = {
  prev: icon('<path d="M15 5l-7 7 7 7"/>'),
  next: icon('<path d="M9 5l7 7-7 7"/>'),
  copy: icon('<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>'),
  random: icon('<path d="M3 7h4l9 10h5M3 17h4l3-3.3M13 10.3L16 7h5M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  gear: icon(`<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a =>
    `<path stroke-width="3.5" d="M12 4.5v-2" transform="rotate(${a} 12 12)"/>`).join('')}`),
  fill: icon('<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>'),
  full: icon('<path d="M3 4h18v13H3zM8 21h8"/>'),
  close: icon('<path d="M5 5l14 14M19 5L5 19"/>')
};
const iconLink = (name, href, label, enabled = true, extra = '', text = '') => enabled
  ? `<a class="icon" href="${href}" title="${label}" aria-label="${label}" ${extra}>${icons[name]}${text}</a>`
  : `<span class="icon" aria-hidden="true">${icons[name]}</span>`;
const iconButton = (name, label, data, text = '') =>
  `<button type="button" class="icon" title="${label}" aria-label="${label}" ${data}>${icons[name]}${text}</button>`;

function settingsHtml(choice) {
  const option = (type, name, value, label, checked) =>
    `<label><input type="${type}" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
  const chosen = chosenExtras();
  return `<details class="settings"><summary class="icon" title="${t.settings}" aria-label="${t.settings}">${icons.gear}</summary><form>
    <fieldset><legend>${t.background}</legend>${['random', ...wallpapers.map(w => w.id)].map(id =>
      option('radio', 'background', id, t.backgrounds[id], id === choice)).join('')}</fieldset>
    <fieldset class="greys"><legend>${t.eink}</legend>${['colour', ...greys].map(g =>
      option('radio', 'grey', g, g === 'colour' ? t.colour : g, g === chosenGrey())).join('')}</fieldset>
    <fieldset class="one"><legend>${t.explanation}</legend>${extras.map(({ id }) =>
      option('checkbox', 'extras', id, t.extras[id], chosen.includes(id))).join('')}</fieldset>
    <fieldset class="switch">${option('checkbox', 'form', 'traditional', t.traditional, form === 'traditional')}</fieldset></form></details>`;
}

function viewHtml(kural, heading, filled) {
  const { number, chapter, division } = kural;
  const { background, choice } = pickBackground();
  const base = filled ? '/wallpaper' : '/kural';
  return `<section class="view" data-grey="${chosenGrey()}">
    <div class="stage"><div class="wall" data-bg="${background.id}" data-paal="${division.number}">
      <div class="scene">${background.draw()}</div>
      <p class="verse">${verse(linesOf(kural))}</p>
      <div class="about"><h1>${heading}<span>${esc(chapter.name)}</span></h1><div class="extras"></div></div>
    </div></div>
    <div class="controls">
      ${iconLink('prev', `${base}/${number - 1}`, t.previousKural, number > 1, 'rel="prev"')}
      ${iconLink('next', `${base}/${number + 1}`, t.nextKural, number < TOTAL, 'rel="next"')}
      ${filled ? iconLink('random', '/wallpaper', t.anotherKural) : iconButton('copy', t.copy, 'data-copy')}
      ${settingsHtml(choice)}
      ${filled ? '' : iconLink('fill', `/wallpaper/${number}`, t.fillScreen, true, '', `<span>${t.fillScreen}</span>`)}
      ${document.fullscreenEnabled ? iconButton('full', t.fullScreen, 'data-full', filled ? '' : `<span>${t.fullScreen}</span>`) : ''}
      ${filled ? iconLink('close', `/kural/${number}`, t.close, true, 'data-close') : ''}
    </div></section>`;
}

function wireView(kural, chapterKurals = []) {
  const view = main.querySelector('.view'), wall = view.querySelector('.wall');
  const drawText = () => {
    wall.querySelector('.verse').innerHTML = verse(linesOf(kural));
    const added = extrasHtml(kural);
    wall.querySelector('.extras').innerHTML = added;
    wall.classList.toggle('detailed', !!added);
    fitWall();
  };
  drawText();
  stageSize.disconnect();
  stageSize.observe(view.querySelector('.stage'));
  showControls();

  view.querySelector('.settings form').addEventListener('change', ({ target, currentTarget }) => {
    localStorage.setItem(target.name, new FormData(currentTarget).getAll(target.name).join(' '));
    if (target.name === 'background') {
      const { background } = pickBackground();
      wall.dataset.bg = background.id;
      wall.querySelector('.scene').innerHTML = background.draw();
    }
    if (target.name === 'grey') view.dataset.grey = target.value;
    if (target.name === 'form') {
      form = target.checked ? 'traditional' : 'easy';
      main.querySelectorAll('.ten .lines').forEach((el, i) => { el.innerHTML = verse(linesOf(chapterKurals[i])); });
    }
    drawText();
  });
  view.querySelector('[data-copy]')?.addEventListener('click', async ({ currentTarget: button }) => {
    const text = `${linesOf(kural).join('\n')}\n(${t.kural} ${kural.number}, ${kural.chapter.name})\n${location.origin}/kural/${kural.number}`;
    status.textContent = '';
    status.textContent = await navigator.clipboard.writeText(text).then(() => t.copied, () => t.copyFailed);
    button.dataset.said = status.textContent;
    setTimeout(() => { delete button.dataset.said; }, 2000);
  });
  view.querySelector('[data-full]')?.addEventListener('click', async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    await document.documentElement.requestFullscreen().catch(() => {});
    if (!document.body.classList.contains('filled')) go(`/wallpaper/${kural.number}`);
  });
}

// Without a number, a random kural
async function wallpaperPage(param) {
  if (param && !inRange(param, TOTAL)) return missingPage(t.badNumber);
  const number = param ? +param : Math.floor(Math.random() * TOTAL) + 1;
  if (!param) history.replaceState(null, '', `/wallpaper/${number}`);
  const kural = (await getChapter(chapterOf(number))).find(k => k.number === number);
  return {
    title: `${t.kural} ${number}`,
    layout: 'filled',
    html: viewHtml(kural, `${t.siteName} ${number}`, true),
    ready() { wireView(kural); }
  };
}

// When the wallpaper fills the window, its buttons fade out while nobody is using them
let idle;
function showControls() {
  const view = document.querySelector('.filled .view');
  if (!view) return;
  view.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => view.classList.add('idle'), 3000);
}
for (const type of ['pointermove', 'pointerdown', 'keydown']) addEventListener(type, showControls);

const missingPage = (message) => ({ title: t.siteName, html: notice(message) });

/* ---------- Moving between pages ---------- */

const searchUrl = (q, paal) => `/search?${new URLSearchParams({ q, ...(paal && { paal }) })}`;

let visit = 0;
async function show({ keepScroll = false } = {}) {
  const mine = ++visit;
  const { pathname, search } = location;
  const [, name, param] = pathname.split('/');
  const params = new URLSearchParams(search);
  let page;
  try {
    page = await (
      name === 'kural' ? kuralPage(param) :
      name === 'adhikaram' ? adhikaramPage(param) :
      name === 'search' ? searchPage(params) :
      name === 'wallpaper' ? wallpaperPage(param) : homePage());
  } catch (err) {
    console.error(err);
    page = {
      title: t.siteName,
      html: `${notice(err.status === 429 ? t.limited : t.error)}<div class="wrap"><button type="button" class="plain" data-retry>${t.retry}</button></div>`,
      ready() { main.querySelector('[data-retry]').onclick = () => show(); }
    };
  }
  if (mine !== visit) return; // a newer page was asked for meanwhile

  document.title = page.title === t.siteName ? t.siteName : `${page.title} | ${t.siteName}`;
  main.innerHTML = page.html;
  document.body.className = page.layout || '';
  if (page.layout !== 'filled' && document.fullscreenElement) document.exitFullscreen();
  page.ready?.();
  document.querySelector('.search input').value = name === 'search' ? params.get('q') || '' : '';
  document.querySelector('.hint').textContent = '';
  status.textContent = page.say || '';
  if (!keepScroll) scrollTo(0, 0);
}

async function go(url) {
  history.pushState(null, '', url);
  await show();
  main.focus({ preventScroll: true });
}

// Turns the wallpaper into exactly this many greys, evenly spaced from black to white
const greyFilter = (levels) => {
  const table = Array.from({ length: levels }, (_, i) => (i / (levels - 1)).toFixed(4)).join(' ');
  const luminance = '.2126 .7152 .0722 0 0 ';
  return `<filter id="grey-${levels}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feColorMatrix values="${luminance.repeat(3)}0 0 0 1 0"/><feComponentTransfer>${['R', 'G', 'B'].map(c =>
      `<feFunc${c} type="discrete" tableValues="${table}"/>`).join('')}</feComponentTransfer></filter>`;
};

function drawFrame() {
  document.body.insertAdjacentHTML('beforeend', `<svg class="sr" aria-hidden="true">${greys.map(greyFilter).join('')}</svg>`);
  document.querySelector('.top').innerHTML = `<a class="name" href="/">${t.siteName}</a>
    <form class="search" role="search" action="/search">
      <input type="search" name="q" maxlength="100" autocomplete="off" aria-label="${t.searchLabel}" placeholder="${t.searchPlaceholder}">
      <button>${t.searchButton}</button></form>
    <p class="hint" role="alert"></p>`;
  document.querySelector('.foot').innerHTML = `<a href="/">${t.home}</a><a href="/wallpaper">${t.wallpaper}</a><a href="/api-docs/">${t.api}</a>
    <p>${t.sources} <a href="https://ta.wikisource.org/wiki/திருக்குறள்_பரிமேலழகர்_உரை">${t.wikisource}</a>, <a href="https://www.projectmadurai.org/">Project Madurai</a></p>`;

  document.querySelector('.search').addEventListener('submit', (event) => {
    event.preventDefault();
    const q = event.target.q.value.trim();
    const isNumber = /^\d+$/.test(q);
    const problem = isNumber ? !inRange(q, TOTAL) && t.badNumber : q.length < 2 && t.tooShort;
    document.querySelector('.hint').textContent = problem || '';
    if (!problem) go(isNumber ? `/kural/${+q}` : searchUrl(q));
  });
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.origin !== location.origin || link.pathname.startsWith('/api')) return;
  event.preventDefault();
  go(link.href);
});

// Left and right arrows turn the page
document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.target.matches('input, select')) return;
  const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
  if (rel) main.querySelector(`.controls a[rel="${rel}"]`)?.click();
});

// Escape closes the settings, or else the filled view. So does clicking outside the settings
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const settings = main.querySelector('.settings[open]');
  if (settings) {
    settings.open = false;
    settings.querySelector('summary').focus();
  } else main.querySelector('[data-close]')?.click();
});
document.addEventListener('pointerdown', ({ target }) => {
  const settings = main.querySelector('.settings[open]');
  if (settings && !settings.contains(target)) settings.open = false;
});

addEventListener('popstate', () => show({ keepScroll: true }));

t = await (await fetch('/messages/ta.json')).json();
drawFrame();
show();
