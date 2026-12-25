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

function kuralField(kural, heading) {
  const { number, chapter, division } = kural;
  return `<section class="field" data-paal="${division.number}"><div class="wrap">
    <div class="where"><h1>${heading}</h1>
      <span>${esc(division.name)}</span>
      <a href="/adhikaram/${chapter.number}">${t.adhikaram} ${chapter.number}: ${esc(chapter.name)}</a></div>
    <p class="verse">${verse(linesOf(kural))}</p>
    <div class="tools">
      <div class="forms" role="group" aria-label="${t.formLabel}">
        ${['easy', 'traditional'].map(f => `<button type="button" data-form="${f}" aria-pressed="${f === form}">${t[f]}</button>`).join('')}
      </div>
      <div class="step">
        <a class="last" href="/wallpaper/${number}">${t.wallpaper}</a>
        <button type="button" data-copy>${t.copy}</button>
        ${number > 1 ? `<a rel="prev" href="/kural/${number - 1}">${t.previousKural}</a>` : ''}
        ${number < TOTAL ? `<a rel="next" href="/kural/${number + 1}">${t.nextKural}</a>` : ''}
      </div>
    </div></div></section>`;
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
addEventListener('resize', fitWall);
document.fonts.addEventListener('loadingdone', fitWall);

function wireField(kural) {
  fitVerse();
  const field = main.querySelector('.field');
  field.addEventListener('click', async ({ target }) => {
    if (target.dataset.form) {
      form = target.dataset.form;
      localStorage.setItem('form', form);
      field.querySelector('.verse').innerHTML = verse(linesOf(kural));
      fitVerse();
      field.querySelectorAll('[data-form]').forEach(b => b.setAttribute('aria-pressed', b === target));
    } else if ('copy' in target.dataset) {
      const text = `${linesOf(kural).join('\n')}\n(${t.kural} ${kural.number}, ${kural.chapter.name})\n${location.origin}/kural/${kural.number}`;
      const done = await navigator.clipboard.writeText(text).then(() => t.copied, () => t.copyFailed);
      target.textContent = status.textContent = done;
      setTimeout(() => { target.textContent = t.copy; }, 2000);
    }
  });
}

const paalButtons = (divisions, selected, withAll) => `<div class="paals" role="group" aria-label="${t.divisionFilter}">
  ${(withAll ? [{ number: 0, name: t.allDivisions }] : []).concat(divisions).map(d =>
    `<button type="button" data-paal="${d.number}" aria-pressed="${d.number === selected}">${esc(d.name)}</button>`).join('')}</div>`;

// Tabs for the three பால், each listing its இயல் and அதிகாரம்
function chapterBrowser(divisions, selected) {
  const section = document.createElement('section');
  section.className = 'block wrap';
  const draw = (number) => {
    section.innerHTML = `<h2>${t.chooseAdhikaram}</h2>${paalButtons(divisions, number)}
      <div data-paal="${number}">${divisions[number - 1].sections.map(s => `<div class="iyal"><h3>${esc(s.name)}</h3><ul>
        ${s.chapters.map(c => `<li><a href="/adhikaram/${c.number}"><i>${c.number}</i><span>${esc(c.name)}</span><small lang="en">${esc(c.translation)}</small></a></li>`).join('')}
      </ul></div>`).join('')}</div>`;
  };
  section.addEventListener('click', ({ target }) => {
    if (!target.matches('button[data-paal]')) return;
    draw(+target.dataset.paal);
    section.querySelector('[aria-pressed="true"]').focus();
  });
  draw(selected);
  return section;
}

const notice = (...lines) => `<div class="notice wrap">${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`;

/* ---------- Pages: each returns { title, html, ready } ---------- */

async function homePage() {
  const number = todaysNumber();
  const [divisions, kurals] = await Promise.all([getDivisions(), getChapter(chapterOf(number))]);
  const kural = kurals.find(k => k.number === number);
  return {
    title: t.siteName,
    html: `${kuralField(kural, `${t.today}, ${number}`)}
      <div class="examples wrap"><span>${t.examplesLabel}</span>
        ${t.examples.map(e => `<a href="${inRange(e, TOTAL) ? `/kural/${e}` : `/search?q=${encodeURIComponent(e)}`}">${esc(e)}</a>`).join('')}</div>`,
    ready() {
      wireField(kural);
      main.append(chapterBrowser(divisions, kural.division.number));
    }
  };
}

async function kuralPage(param) {
  if (!inRange(param, TOTAL)) return missingPage(t.badNumber);
  const number = +param;
  const kurals = await getChapter(chapterOf(number));
  const kural = kurals.find(k => k.number === number);
  return {
    title: `${t.kural} ${number}: ${kural.tamil[0]}`,
    html: `${kuralField(kural, `${t.kural} ${number}`)}
      <section class="block wrap"><h2>${t.inThisAdhikaram}</h2>${kuralList(kurals, { current: number })}</section>`,
    ready() { wireField(kural); }
  };
}

async function adhikaramPage(param) {
  if (!inRange(param, TOTAL / PER_CHAPTER)) return missingPage(t.badAdhikaram);
  const number = +param;
  const kurals = await getChapter(number);
  const { chapter, section, division } = kurals[0];
  return {
    title: `${chapter.name} (${t.adhikaram} ${number})`,
    html: `<section class="field" data-paal="${division.number}"><div class="wrap">
        <div class="where"><span>${esc(division.name)}</span><span>${esc(section.name)}</span><span>${t.adhikaram} ${number}</span></div>
        <h1 class="verse">${esc(chapter.name)}</h1>
        <div class="tools"><p lang="en">${esc(chapter.translation)}</p><div class="step">
          ${number > 1 ? `<a rel="prev" href="/adhikaram/${number - 1}">${t.previousAdhikaram}</a>` : ''}
          ${number < TOTAL / PER_CHAPTER ? `<a rel="next" href="/adhikaram/${number + 1}">${t.nextAdhikaram}</a>` : ''}
        </div></div></div></section>
      <section class="block wrap">${kuralList(kurals)}</section>`
  };
}

async function searchPage(params) {
  const q = (params.get('q') || '').trim().slice(0, 100);
  const paal = inRange(params.get('paal') || '', 3) ? +params.get('paal') : 0;
  const divisions = await getDivisions();
  if (q.length < 2) return { ...missingPage(t.tooShort), ready: () => main.append(chapterBrowser(divisions, 1)) };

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
      if (!total) main.append(chapterBrowser(divisions, paal || 1));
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
  if (!wall) return fitVerse();
  const art = wall.querySelector('.art');
  wall.classList.remove('long');
  const { paddingTop, paddingBottom } = getComputedStyle(wall);
  const top = parseFloat(paddingTop) - 1, bottom = wall.clientHeight - parseFloat(paddingBottom) + 1;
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

// One kural filling the screen. Without a number, a random one
async function wallpaperPage(param) {
  if (param && !inRange(param, TOTAL)) return missingPage(t.badNumber);
  const number = param ? +param : Math.floor(Math.random() * TOTAL) + 1;
  if (!param) history.replaceState(null, '', `/wallpaper/${number}`);
  const kural = (await getChapter(chapterOf(number))).find(k => k.number === number);
  const { background, choice } = pickBackground();
  return {
    title: `${t.kural} ${number}`,
    wallpaper: true,
    html: `<section class="wall" data-bg="${background.id}" data-paal="${kural.division.number}">
      ${background.draw()}
      <p class="verse">${verse(linesOf(kural))}</p>
      <div class="about"><h1>${t.siteName} ${number}<span>${esc(kural.chapter.name)}</span></h1><div class="extras"></div></div>
      <div class="controls">
        <label>${t.background}<select>${['random', ...wallpapers.map(w => w.id)].map(id =>
          `<option value="${id}"${id === choice ? ' selected' : ''}>${t.backgrounds[id]}</option>`).join('')}</select></label>
        ${extras.map(({ id }) => `<button type="button" data-extra="${id}">${t.extras[id]}</button>`).join('')}
        <a href="/wallpaper">${t.anotherKural}</a>
        ${document.fullscreenEnabled ? `<button type="button" data-full>${t.fullScreen}</button>` : ''}
        <a href="/kural/${number}" data-close>${t.close}</a>
      </div></section>`,
    ready() {
      const wall = main.querySelector('.wall');
      const drawExtras = () => {
        const chosen = chosenExtras();
        wall.querySelector('.extras').innerHTML = extrasHtml(kural);
        wall.classList.toggle('detailed', extras.some(e => chosen.includes(e.id)));
        wall.querySelectorAll('[data-extra]').forEach(b => b.setAttribute('aria-pressed', chosen.includes(b.dataset.extra)));
        fitWall();
      };
      drawExtras();
      showControls();
      wall.querySelector('.controls').addEventListener('click', ({ target }) => {
        const id = target.dataset.extra;
        if (!id) return;
        const chosen = chosenExtras();
        localStorage.setItem('extras', extras.map(e => e.id).filter(e => (e === id) !== chosen.includes(e)).join(' '));
        drawExtras();
      });
      main.querySelector('.controls select').addEventListener('change', async ({ target }) => {
        localStorage.setItem('background', target.value);
        await show();
        main.focus({ preventScroll: true });
      });
      main.querySelector('[data-full]')?.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      });
    }
  };
}

// The wallpaper's buttons fade out when nobody is using them
let idle;
function showControls() {
  const wall = main.querySelector('.wall');
  if (!wall) return;
  wall.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => wall.classList.add('idle'), 3000);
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
  document.body.classList.toggle('wallpaper', !!page.wallpaper);
  if (!page.wallpaper && document.fullscreenElement) document.exitFullscreen();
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

function drawFrame() {
  document.querySelector('.top').innerHTML = `<a class="name" href="/">${t.siteName}</a>
    <form class="search" role="search" action="/search">
      <input type="search" name="q" maxlength="100" autocomplete="off" aria-label="${t.searchLabel}" placeholder="${t.searchPlaceholder}">
      <button>${t.searchButton}</button></form>
    <p class="hint" role="alert"></p>`;
  document.querySelector('.foot').innerHTML = `<a href="/">${t.home}</a><a href="/wallpaper">${t.wallpaper}</a><a href="/api-docs/">${t.api}</a>`;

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
  if (event.key === 'Escape') main.querySelector('[data-close]')?.click();
  const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
  main.querySelector(`.field a[rel="${rel}"]`)?.click();
});

addEventListener('popstate', () => show({ keepScroll: true }));

t = await (await fetch('/messages/ta.json')).json();
drawFrame();
show();
