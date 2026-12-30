import { bigger, runsOf, flowerDot, kuralOn, layouts, lettering, lookOf, onEink, picturesOf, pictures, picturesIn, placedArt, placeIn, places, placesOf, sizes, spaced, tints, wallpapers } from './wallpapers.js';
import { qrPicture } from './qr.js';
import { meaningOf } from './commentary.js';
import { drawImage, makePdf, makePptx, makeZip, pngOf } from './export.js';
import { askPlay, playHtml, startPlay } from './play.js';

const TOTAL = 1330;
const PER_CHAPTER = 10;
const PAGE_SIZE = 20;

const main = document.querySelector('#main');
const status = document.querySelector('#status');
let texts, t; // messages/ta.json and en.json, and the one of the interface. The kurals themselves are always in Tamil
const language = localStorage.getItem('language') === 'en' ? 'en' : 'ta';
const nameOf = (part, inLanguage = language) => inLanguage === 'en' ? part.translation : part.name; // of a chapter or section
let form = localStorage.getItem('form') === 'traditional' ? 'traditional' : 'easy';

/* ---------- Helpers ---------- */

// Text from the API or the address bar is always escaped before it goes into HTML
const esc = (text) => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const squash = (text) => text.normalize('NFC').toLowerCase().replace(/[\s.,;:!?'"“”‘’]/g, '');
const chapterOf = (number) => Math.ceil(number / PER_CHAPTER);
const linesOf = (kural, which = form) => which === 'easy' ? kural.tamil : kural.tamil_traditional;
const inRange = (text, max) => /^\d{1,4}$/.test(text) && +text >= 1 && +text <= max;

const pause = (ms) => new Promise(done => setTimeout(done, ms));
async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw Object.assign(new Error(`${url} ${res.status}`), { status: res.status });
  return res.json();
}

// The API is at this address, or at the website's own when it is empty. On a free host it sleeps
// when nobody uses it, and takes about a minute to wake
const API = document.querySelector('meta[name="api"]').content;
const WAKING = 100000;
async function awake(url) {
  for (const start = Date.now(); ;) {
    try {
      return await getJson(url);
    } catch (err) {
      const waking = API && navigator.onLine && (!err.status || err.status >= 500) && Date.now() - start < WAKING;
      if (!waking) throw err;
      await pause(3000);
    }
  }
}
const cache = new Map();
function api(path) {
  if (!cache.has(path)) {
    const request = awake(`${API}/api/${path}`);
    request.catch(() => cache.delete(path));
    cache.set(path, request);
  }
  return cache.get(path);
}
// Wakes the API as soon as the site opens, and keeps it awake while the page is in use. What needs
// it, the search and the choice of commentary and translations, is shown once it has answered
async function wakeApi() {
  const call = () => awake(`${API}/api/couplets/1`);
  while (API && !await call().catch(() => false)) await pause(30000);
  document.documentElement.dataset.api = 'ready';
  if (API) setInterval(() => { if (!document.hidden) call().catch(() => {}); }, 10 * 60000);
}

// The kurals and the names of their chapters come in one file, and need no API
let divisions; // each with its sections, their chapters and those chapters' kurals
const chapters = new Map(); // number → its ten kurals, each with its chapter, section and division
async function loadBook() {
  ({ divisions } = await getJson('/kurals.json'));
  for (const division of divisions) for (const section of division.sections) for (const chapter of section.chapters) {
    chapters.set(chapter.number, chapter.kurals.map(kural => ({ ...kural, chapter, section, division })));
  }
}

// The commentary and translations of a chapter do come from the API, once they are wanted
const chapterPath = (number) => `couplets/search?chapter=${number}&limit=${PER_CHAPTER}`;
async function loadWorks(kurals) {
  if (kurals[0].translations) return;
  const { couplets } = await api(chapterPath(kurals[0].chapter.number));
  for (const { number, translations, tamil_interpretations } of couplets) {
    Object.assign(kurals.find(k => k.number === number), { translations, tamil_interpretations });
  }
}
const wantsWorks = () => chosenLead() === 'en' || extras.some(e => chosenExtras().includes(e.id));
const lacksWorks = ({ kural, part }) => kural && !kural.translations && (wantsWorks() || part?.which === 'e');
// Waits only a moment for them: a page is not held up by an API that has to wake
const worksSoon = async (subject) => {
  if (lacksWorks(subject)) await Promise.race([loadWorks(subject.kurals).catch(() => {}), pause(600)]);
};

// The same kural all day, then a different one
const todaysNumber = (now = new Date()) => kuralOn(now.getFullYear(), now.getMonth(), now.getDate());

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

// The number stands at the left. reading: what comes under the kural that is open
function kuralList(kurals, { current, query = '', showChapter = false, reading = () => '' } = {}) {
  return `<ol class="kurals">${kurals.map(k => {
    // Show the form that contains the searched text
    const lines = markLines(k.tamil, query) || markLines(k.tamil_traditional, query) || verse(linesOf(k));
    const mark = (name) => query && squash(name).includes(query) ? `<mark>${esc(name)}</mark>` : esc(name);
    const open = k.number === current;
    return `<li data-paal="${k.division.number}"><a href="/kural/${k.number}?mode=read"${open ? ' aria-current="true" data-focus' : ''}>
      <b>${k.number}</b><span class="lines" lang="ta">${lines}</span>
      ${showChapter ? `<small><span lang="ta">${mark(k.chapter.name)}</span>, <span lang="en">${mark(k.chapter.translation)}</span></small>` : ''}</a>${open ? reading(k) : ''}</li>`;
  }).join('')}</ol>`;
}

// The rows a line of the kural takes, also where some of its words are bigger: at each, the text is back at the left
function rowsIn(line) {
  const range = document.createRange(), texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  let rows = 0, x = Infinity;
  while (texts.nextNode()) {
    range.selectNodeContents(texts.currentNode);
    for (const { left, width } of range.getClientRects()) {
      if (!width) continue;
      if (left <= x) rows += 1;
      x = left;
    }
  }
  return rows;
}

// A kural keeps its two lines, so a long one gets smaller letters instead of wrapping
function fitVerse(wall) {
  const poster = wall.querySelector('.poster');
  if (poster) return fitPoster(poster);
  const verseEl = wall.querySelector('.verse');
  if (!verseEl) return;
  verseEl.style.fontSize = '';
  const size = parseFloat(getComputedStyle(verseEl).fontSize);
  if (verseEl.scrollWidth > verseEl.clientWidth) {
    verseEl.style.fontSize = `${size * verseEl.clientWidth / verseEl.scrollWidth - 0.1}px`;
  }
  // Where the lines wrap, letters a little smaller if that saves a line of the kural from a third row
  const usual = parseFloat(getComputedStyle(verseEl).fontSize);
  const long = (line) => rowsIn(line) > 2;
  for (let em = usual; em > usual * 0.7 && [...verseEl.children].some(long); em *= 0.96) verseEl.style.fontSize = `${em * 0.96}px`;
}

// The letters of a list are as large as its longest line allows, so that no line wraps
const SMALLEST = 12, LARGEST = 22, LARGEST_OF_DAY = 38;
function fitLists() {
  for (const list of main.querySelectorAll('.kurals, .day')) {
    list.style.setProperty('--letters', '16px');
    const range = document.createRange(), lines = [...list.querySelectorAll('.lines')];
    const longest = Math.max(...lines.flatMap(l => [...l.children]).map(line => {
      range.selectNodeContents(line);
      return range.getBoundingClientRect().width;
    }));
    if (longest) list.style.setProperty('--letters', `${Math.max(SMALLEST, Math.min(list.matches('.day') ? LARGEST_OF_DAY : LARGEST, 16 * (lines[0].clientWidth - 1) / longest))}px`);
  }
}
addEventListener('resize', fitLists);
document.fonts.addEventListener('loadingdone', fitLists);

const paalButtons = (divisions, selected, withAll) => `<div class="paals" role="group" aria-label="${t.divisionFilter}">
  ${(withAll ? [{ number: 0 }] : []).concat(divisions).map(d =>
    `<button type="button" data-paal="${d.number}" aria-pressed="${d.number === selected}">${t.paals[d.number] || t.allDivisions}</button>`).join('')}</div>`;

const notice = (...lines) => `<div class="notice wrap">${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`;

/* ---------- Pages: each returns { title, html, ready } ---------- */

/* The website has three modes for the same kural or chapter: the wall shows it, the workshop (edit) changes how it looks, and
   the book (read) is for reading. ?mode= says which, and without it, as in all older links, it is the wall */
const modes = ['wall', 'edit', 'read'];
let mode = 'wall';
let place = {}; // the subject last seen, which the other modes open. home: it is today's, on the home page
const pathOf = ({ kural, kurals }) => kural ? `/kural/${kural.number}` : `/adhikaram/${kurals[0].chapter.number}`;
function queryOf(part, inMode = 'wall') {
  const query = new URLSearchParams(partQuery(part));
  if (inMode !== 'wall') query.set('mode', inMode);
  return String(query) && `?${query}`;
}
// Today's kural stays at the home page, unless some of its words are chosen
const addressIn = (inMode, { home, ...subject }) => home && !subject.part || !subject.kurals ? `/${queryOf(null, inMode)}` : pathOf(subject) + queryOf(subject.part, inMode);
function showModes() {
  for (const id of modes) {
    const link = document.querySelector(`.modes [data-mode="${id}"]`);
    link.href = addressIn(id, place);
    link.toggleAttribute('aria-current', id === mode);
    if (id === mode) link.setAttribute('aria-current', 'page');
  }
  document.querySelector('.menu [data-fill]').href = place.kurals ? filledAddress(place) : '/wallpaper';
}
let kuralBefore; // to come back to after seeing all ten
const kuralIn = (kurals) => (kurals.find(k => k.number === kuralBefore) || kurals[0]).number;
function goTo(subject) {
  place = subject;
  if (subject.kural) kuralBefore = subject.kural.number;
  showModes();
}

const subjectOf = (number, { part, ten } = {}) => {
  const kurals = chapters.get(chapterOf(number));
  return ten ? { kurals } : { kurals, kural: kurals.find(k => k.number === number), part };
};
const nameOfPage = ({ kural, kurals }) => kural ? `${t.kural} ${kural.number}: ${kural.tamil[0]}` : `${t.adhikaram} ${kurals[0].chapter.number}: ${nameOf(kurals[0].chapter)}`;

// The wall or the workshop
async function kuralPage(subject, title = nameOfPage(subject)) {
  await worksSoon(subject);
  return mode === 'edit'
    ? { title, layout: 'edit', html: benchHtml(subject), ready() { wireBench(subject); } }
    : { title, layout: 'on-wall', html: viewHtml(subject, false), ready() { wireView(subject); } };
}

/* ---------- The book ---------- */

// All 133 chapters, in the column beside a chapter or, on a small screen, in a window of their own
const contentsHtml = (current) => divisions.map(d => `<section class="part" data-paal="${d.number}"><h2>${t.paalNames[d.number]}</h2>
  ${d.sections.map(sec => `<h3>${esc(nameOf(sec))}</h3><ol>${sec.chapters.map(c =>
    `<li><a href="/adhikaram/${c.number}?mode=read"${c.number === current ? ' aria-current="true"' : ''}><b>${c.number}</b> <span>${esc(nameOf(c))}</span></a></li>`).join('')}</ol>`).join('')}</section>`).join('');

function openContents(chapter) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet contents';
  dialog.setAttribute('aria-labelledby', 'contents');
  dialog.innerHTML = `<header><h2 id="contents">${t.contents}</h2>${iconButton('close', t.close, 'data-shut')}</header>
    <div class="paals">${divisions.map(d => `<button type="button" data-paal="${d.number}">${t.paals[d.number]}</button>`).join('')}</div>
    <nav class="parts">${contentsHtml(chapter.number)}</nav>`;
  main.querySelector('.book').append(dialog);
  dialog.showModal();
  const parts = dialog.querySelector('.parts');
  const goTo = (element, above) => { parts.scrollTop += element.getBoundingClientRect().top - parts.getBoundingClientRect().top - above; };
  goTo(parts.querySelector('[aria-current]'), parts.clientHeight / 2);
  dialog.addEventListener('click', ({ target }) => {
    if (target === dialog || target.closest('[data-shut]')) dialog.close();
    else if (target.closest('button')) goTo(parts.querySelector(`[data-paal="${target.dataset.paal}"]`), 0);
  });
  dialog.addEventListener('close', () => dialog.remove());
}

// Under an open kural: its commentary and translations, and ways to the other modes
const readingHtml = (kural) => `<div class="reading">${!kural.translations ? `<p class="quiet">${t.worksWaiting}</p>` : extras.map(({ id, lang }) => {
  const work = (lang === 'ta' ? kural.tamil_interpretations : kural.translations[lang]).find(w => w.translator_id === id);
  return !work ? '' : `<p lang="${lang}">${extraText(work.text)} <cite>${esc(work.author)}</cite></p>`;
}).join('')}
  <p class="onward"><a class="act" href="/kural/${kural.number}">${icons.wall}<span>${t.seeOnWall}</span></a><a class="act" href="/kural/${kural.number}?mode=edit">${icons.gear}<span>${t.change}</span></a>
    <button type="button" class="act" data-copy>${icons.copy}<span>${t.copy}</span></button></p></div>`;

let readBefore; // the chapter on show, so that opening another of its kurals does not move the page
// The book opens with the kural of the day (home), large and with its meanings, and its chapter below it
function chapterPage(subject) {
  const { kurals, kural, home, today } = subject, { chapter, section, division } = kurals[0], last = TOTAL / PER_CHAPTER;
  const list = () => kuralList(kurals, { current: home ? null : kural?.number, reading: readingHtml });
  const day = () => home ? `<h1>${t.today}</h1><p class="quiet">${today.toLocaleDateString(`${language}-IN`, { day: 'numeric', month: 'long' })}, ${t.kural} ${kural.number}</p>
    <p class="lines" lang="ta">${verse(linesOf(kural))}</p>${readingHtml(kural)}` : '';
  const link = (n) => `/adhikaram/${n}?mode=read`, stays = !home && readBefore === chapter.number;
  const other = language === 'en' ? chapter.name : chapter.translation, title = home ? 'h2' : 'h1';
  return {
    title: home ? `${t.modes.read}: ${t.today}` : nameOfPage(subject),
    layout: 'read',
    stays,
    html: `<div class="book" data-paal="${division.number}"><nav class="rail" aria-label="${t.contents}">${contentsHtml(chapter.number)}</nav>
      <article class="chapter"><p class="to-all"><button type="button" class="act" data-contents>${icons.menu}<span>${t.allAdhikarams}</span></button></p>
        ${home ? `<section class="day">${day()}</section>` : ''}
        <div class="heading"><div><p>${esc(t.paalNames[division.number])}, ${esc(nameOf(section))}</p><${title}>${chapter.number}. ${esc(nameOf(chapter))}</${title}><p lang="${language === 'en' ? 'ta' : 'en'}">${esc(other)}</p></div>
          <div class="turn">${iconLink('prev', link(chapter.number - 1), t.previousAdhikaram, chapter.number > 1, 'rel="prev"')}${iconLink('next', link(chapter.number + 1), t.nextAdhikaram, chapter.number < last, 'rel="next"')}</div></div>
        <label class="switch"><span>${t.traditional}</span><input type="checkbox" name="form"${form === 'traditional' ? ' checked' : ''}></label>
        <div class="ten">${list()}</div></article>
      <aside class="beside"><div class="view" data-grey="${chosenGrey()}"><div class="hold"><div class="stage"></div></div></div>
        <p class="onward"><a class="act" href="${pathOf(subject)}">${icons.wall}<span>${t.seeOnWall}</span></a><a class="act" href="${pathOf(subject)}?mode=edit">${icons.gear}<span>${t.change}</span></a></p></aside></div>`,
    ready() {
      readBefore = home ? null : chapter.number;
      const stage = main.querySelector('.beside .stage'), article = main.querySelector('.chapter'), rail = main.querySelector('.rail');
      const look = lookKeeper(subject, stage, (now) => {
        stage.innerHTML = wallHtml(subject, now);
        fitWall(stage.firstElementChild);
      });
      stageSize.disconnect();
      stageSize.observe(stage);
      look.redraw();
      fitLists();
      const here = rail.querySelector('[aria-current]');
      rail.scrollTop += here.getBoundingClientRect().top - rail.getBoundingClientRect().top - rail.clientHeight / 2;
      const redrawList = () => {
        article.querySelector('.ten').innerHTML = list();
        if (home) article.querySelector('.day').innerHTML = day();
        fitLists();
      };
      article.addEventListener('click', async ({ target }) => {
        if (target.closest('[data-contents]')) return openContents(chapter);
        const button = target.closest('[data-copy]');
        if (button) status.textContent = button.querySelector('span').textContent = await copyText(subject);
      });
      article.querySelector('.switch input').addEventListener('change', ({ target }) => {
        form = target.checked ? 'traditional' : 'easy';
        localStorage.setItem('form', target.checked ? form : '');
        redrawList();
        look.redraw();
      });
      article.querySelector('.ten [aria-current]')?.closest('li').scrollIntoView({ block: 'nearest' });
      if (kural && !kural.translations) {
        loadWorks(kurals).then(redrawList, () => {
          const waiting = article.querySelector('.reading .quiet');
          if (waiting) waiting.textContent = t.worksMissing;
        });
      }
    }
  };
}

let dayShown; // the date on the home page, or null on any other page
const homePage = () => {
  const today = new Date(), subject = { ...subjectOf(todaysNumber(today)), today, home: true };
  if (mode !== 'edit') dayShown = today.toDateString();
  goTo(subject);
  if (mode === 'read') return chapterPage(subject);
  return kuralPage(subject, t.siteName);
};
// A home page left open, or an app brought back, turns to the new day's kural
function checkDay() {
  const busy = document.hidden || document.querySelector('dialog[open], .menu[open]');
  if (dayShown && dayShown !== new Date().toDateString() && !busy) show({ keepScroll: true });
}
document.addEventListener('visibilitychange', checkDay);
setInterval(checkDay, 60000);

// Has sw.js keep the kurals, and the coming week's commentary if it is on show, for use without internet.
// What this page loaded before sw.js was running is asked for again
async function keepWeek() {
  const worker = navigator.serviceWorker;
  await worker.register('/sw.js');
  if (!worker.controller) await new Promise(done => worker.addEventListener('controllerchange', done, { once: true }));
  for (let ahead = 0; ahead < 7; ahead++) { // the typefaces of the coming week
    const day = new Date();
    day.setDate(day.getDate() + ahead);
    await loadFont(lookFor(todaysNumber(day)).font);
  }
  const urls = ['/kurals.json', ...performance.getEntriesByType('resource').map(r => r.name).filter(url => /^https:\/\/(fonts\.|cdn\.jsdelivr\.net\/)/.test(url))];
  for (let ahead = 0; ahead < 7 && wantsWorks(); ahead++) {
    const day = new Date();
    day.setDate(day.getDate() + ahead);
    urls.push(`${API}/api/${chapterPath(chapterOf(todaysNumber(day)))}`);
  }
  for (let ahead = 0; ahead < 7; ahead++) { // and the drawings of those days
    const day = new Date();
    day.setDate(day.getDate() + ahead);
    urls.push(...picturesIn(lookFor(todaysNumber(day))).map(name => `/art/${name}.svg`));
  }
  for (const url of urls) if (!await caches.match(url)) await fetch(url);
}

function subjectPage(param, { part, ten } = {}) {
  if (!inRange(param || '', ten ? TOTAL / PER_CHAPTER : TOTAL)) return missingPage(ten ? t.badAdhikaram : t.badNumber);
  const subject = subjectOf(ten ? (param - 1) * PER_CHAPTER + 1 : +param, { part, ten });
  goTo(subject);
  return mode === 'read' ? chapterPage(subject) : kuralPage(subject);
}

async function searchPage(params) {
  const q = (params.get('q') || '').trim().slice(0, 100);
  const paal = inRange(params.get('paal') || '', 3) ? +params.get('paal') : 0;
  if (q.length < 2) return missingPage(t.tooShort);

  const load = (page) => api(`couplets/search?${new URLSearchParams({
    q, in: 'verse', page, limit: PAGE_SIZE, ...(paal && { division: paal })
  })}`);
  const list = (couplets) => kuralList(couplets, { query: squash(q), showChapter: true });
  const mine = visit, slow = setTimeout(() => {
    if (mine !== visit) return;
    main.innerHTML = notice(t.waking);
    document.body.className = 'read';
    status.textContent = t.waking;
  }, 2500);
  const { couplets, pagination } = await load(1).finally(() => clearTimeout(slow));
  const total = pagination.totalResults;
  const count = total === 1 ? t.resultCountOne : fill(t.resultCount, { n: total });

  return {
    title: fill(t.resultsFor, { q }),
    say: count,
    layout: 'read',
    html: `<section class="found wrap"><h1>${esc(fill(t.resultsFor, { q }))}</h1>
      ${paalButtons(divisions, paal, true)}
      ${total ? `<p>${count}</p>${list(couplets)}${pagination.hasNext ? `<button type="button" class="plain" data-more>${t.more}</button>` : ''}` : `<div class="notice"><p>${esc(fill(t.noResults, { q }))}</p><p>${t.noResultsHint}</p></div>`}
      </section>`,
    ready() {
      fitLists();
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
          fitLists();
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

// How a wallpaper looks: { art, tint, flip, alt, layout, place, turn, trim, ground, band, font }. The kural's number decides, so it
// looks the same to everyone; the shuffle button gives another seed. The reader can fix each of the
// art, colours, layout and typeface
/* Every kural and chapter has a look of its own, and a new look is another one by chance. What is chosen in the design stays there:
   it is kept for that kural until the browser is closed, and the wall and the book do not show it.
   made: { its number: { seed, tint, font … } } */
const parts = ['background', 'place', 'layout', 'tint', 'font', 'shadow'];
for (const name of parts) localStorage.removeItem(name); // they once held for all kurals
let made = JSON.parse(sessionStorage.getItem('made') || '{}');
function make(of, changes) {
  if (changes) made[of] = changes; else delete made[of];
  sessionStorage.setItem('made', JSON.stringify(made));
}
const seedOf = ({ kural, kurals }) => kural ? kural.number : TOTAL + kurals[0].chapter.number;
const shuffled = {}; // { its number: the seed of its last new look }
const seedNow = (of) => (mode === 'edit' ? made[of]?.seed : null) ?? shuffled[of] ?? of;
const chosenOf = (of) => {
  const pick = (name, ids) => mode === 'edit' ? ids.find(id => id === made[of]?.[name]) : null;
  return { art: pick('background', wallpapers.map(w => w.id)), place: pick('place', places), layout: pick('layout', layouts), tint: pick('tint', tints),
    font: pick('font', fonts), shadow: pick('shadow', shadows) || shadows[0] };
};
// of: the number of a kural, or 1330 and that of a chapter
function lookFor(of) {
  const seed = seedNow(of), { art, place, layout, tint, font, shadow } = chosenOf(of);
  return { ...lookOf(seed, { art, tint, layout, place }), shadow, font: font || fonts[(seed + Math.floor(seed / wallpapers.length) * 2) % fonts.length] };
}
// The letters are measured, so an unusual typeface comes before its kural where there is time
function loadFont(font) {
  const probe = document.createElement('i');
  probe.dataset.font = font;
  document.body.append(probe);
  const family = getComputedStyle(probe).getPropertyValue('--kural');
  probe.remove();
  return document.fonts.load(`700 1em ${family}`, 'குறள்').catch(() => {});
}

// Gets the drawings of these names that are not here yet. True if any came
async function loadPictures(names) {
  const missing = names.filter(name => !pictures[name]);
  await Promise.all(missing.map(async (name) => {
    const response = await fetch(`/art/${name}.svg`).catch(() => {}); // without internet the words stand alone
    if (response?.ok) pictures[name] = await response.text();
  }));
  return missing.some(name => pictures[name]);
}

// Sets the lettering poster for the room there is. Each line of the kural has one typeface and one
// colour for all its words. These are the two typefaces, .f1 to .f5, that go with each layout
const faces = { block: [1, 2], round: [3, 5], steps: [4, 1], big: [5, 3], slant: [2, 4],
  first: [3, 1], middle: [1, 5], last: [2, 3], ribbon: [5, 1], paper: [3, 4], loops: [4, 5] };
function fitPoster(poster) {
  const lines = JSON.parse(poster.dataset.lines);
  const words = [...new Set(lines.join(' ').replaceAll('*', '').split(' '))];
  const pair = faces[poster.dataset.layout];
  poster.innerHTML = pair.map(f => `<b class="row f${f}" style="visibility:hidden;font-size:400px">${
    [...words, '&nbsp;'].map(word => `<span>${word === '&nbsp;' ? word : esc(word)}</span>`).join('')}</b>`).join('');
  const widths = [...poster.children].map(row => [...row.children].map(word => word.offsetWidth / 400));
  const width = (text, line) => {
    const face = widths[line], parts = text.split(' ');
    return parts.reduce((sum, word) => sum + face[words.indexOf(word)], (parts.length - 1) * face.at(-1)) * 1.01;
  };
  const { height, texts, art, turn, scale } = lettering(poster.dataset.layout, lines, width, { width: poster.clientWidth, height: poster.clientHeight });
  poster.innerHTML = `<span class="board" style="width:${1000 * scale}px;height:${height * scale}px;rotate:${turn}deg"><svg viewBox="0 0 1000 ${height}" aria-hidden="true">${art}</svg>${
    texts.map(({ text, size, x, y, line, chief, on }) => `<span class="row f${pair[line]} line-${line + 1}${chief ? ' chief' : ''}${on ? ' on' : ''}" style="left:${x * scale}px;top:${y * scale}px;font-size:${size * scale}px">${esc(text)}</span>`).join(' ')}</span>`;
}

// Texts that can be added under the kural on the wallpaper. Only complete works are offered
const extras = [
  { id: 'parimelazhagar', lang: 'ta' },
  { id: 'gupope', lang: 'en' },
  { id: 'drewlazarus', lang: 'en' }
];

// Grey levels for e-ink screens, of 2 and 4 bits. "colour" is for ordinary ones. Those who once chose 2 levels have 4
const greys = ['4', '16'];
const chosenGrey = () => greys.find(g => g === localStorage.getItem('grey')?.replace(/^2$/, '4')) || 'colour';

// The typefaces are named in wallpaper.css, and loaded only when one is on screen
const fonts = ['anek', 'serif', 'catamaran', 'baloo', 'arima', 'kavivanar', 'tiro', 'coiny', 'hind', 'karla', 'azhagu', 'thendral', 'katagami', 'thimir', 'turtle'];
const shadows = ['none', 'soft', 'solid', 'glow'];
// The website's own colours. Wallpapers keep theirs
const themes = ['auto', 'light', 'dark', 'palm', 'midnight'];
const chosenTheme = () => themes.find(id => id === localStorage.getItem('theme')) || themes[0];
function showTheme() {
  document.documentElement.dataset.theme = chosenTheme();
  tintBars(main.querySelector('.stage > .wall')?.dataset.tint);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', showTheme);
// Which verse is large at the top: the Tamil, or Pope's English with the Tamil under it
const leads = ['ta', 'en'];
const chosenLead = () => leads.find(l => l === localStorage.getItem('lead')) || leads[0];
// Until something is chosen, one explanation in the wallpaper's language
const chosenExtras = () => (localStorage.getItem('extras') ?? { ta: 'parimelazhagar', en: 'drewlazarus' }[chosenLead()]).split(' ');

const extraText = (text) => esc(meaningOf(text)).replace(/\n/g, '<br>');

const popeOf = (kural) => kural.translations.en.find(w => w.translator_id === 'gupope');
// lead: the language of the large words. partial: the chosen words, when only those are large. Pope's whole verse is under them then
function extrasHtml(kural, lead, partial) {
  if (!kural.translations) return ''; // not here yet
  const chosen = chosenExtras(), english = lead === 'en';
  const under = partial ? `<p class="under all" lang="en">${partial.whole}</p>` : `<p class="under" lang="ta">${verse(linesOf(kural))}</p>`;
  const verses = english ? `${under}<p><cite>${texts.en.leads.by} ${esc(popeOf(kural).author)}, ${popeOf(kural).year}</cite></p>` : '';
  return verses + extras.filter(e => chosen.includes(e.id) && !(english && e.id === 'gupope')).map(({ id, lang }) => {
    const work = (lang === 'ta' ? kural.tamil_interpretations : kural.translations[lang]).find(w => w.translator_id === id);
    return !work ? '' : `<p lang="${lang}">${extraText(work.text)} <cite>${esc(work.author)}</cite></p>`;
  }).join('');
}

// In one row, or in two without the flower between them, and smaller where even those are too wide
function fitTitle(title, most) {
  title.classList.remove('rows');
  title.style.fontSize = '';
  const [one, two] = title.querySelectorAll('span');
  if (!two || two.offsetTop <= one.offsetTop + 4) return;
  title.classList.add('rows');
  const { fontSize, maxWidth } = getComputedStyle(title), room = Math.min(parseFloat(maxWidth) || Infinity, most);
  const wide = Math.max(one.scrollWidth, two.scrollWidth);
  if (wide > room) title.style.fontSize = `${parseFloat(fontSize) * room / wide}px`;
}
// Sets out a scene: the names at the top, the band with the code at the bottom, and the words in the middle between
// them, as large as there is room for. False if there are too many
function fitPlaced(wall, look) {
  const { clientWidth: width, clientHeight: height } = wall, side = width > height;
  const [scene, title, verseEl, about, base] = ['.scene', '.title', '.verse', '.about', '.base'].map(name => wall.querySelector(name));
  wall.classList.remove('long', 'detailed');
  wall.classList.add('placed');
  wall.classList.toggle('side', side);
  wall.style.paddingTop = wall.style.paddingBottom = title.style.top = '';
  wall.style.setProperty('--shift', '0px');
  const start = title.offsetLeft, column = width - 2 * start;
  title.style.maxWidth = `${column}px`;
  fitTitle(title, column);

  // The code and the small kural, on the band
  const small = base?.querySelector('.whole'), edge = base ? parseFloat(getComputedStyle(base).bottom) : 0;
  if (small) {
    small.style.fontSize = '';
    const room = column - small.offsetLeft;
    if (small.offsetWidth > room) small.style.fontSize = `${parseFloat(getComputedStyle(small).fontSize) * room / small.offsetWidth}px`;
  }
  const floor = height - (base ? base.offsetHeight + 2 * edge : height * 0.05), top = title.offsetTop + title.offsetHeight;
  let size = 1, space;
  for (; size > 0.55; size -= 0.05) {
    wall.style.setProperty('--fit', size);
    fitVerse(wall);
    space = spaced(floor - top, verseEl.offsetHeight, about.offsetHeight, height);
    if (space) break;
  }
  if (!space) {
    title.style.maxWidth = '';
    return false;
  }
  wall.style.paddingTop = `${top + space.edge}px`;
  wall.style.setProperty('--between', `${space.between}px`);

  // The scenes drawn in wallpapers.js can be as high as the second line at the right of a wide wallpaper, where that is
  // short. On a tall one they are behind the explanation, but never behind the kural
  const range = document.createRange(), second = [...verseEl.children].at(-1), verseEnd = verseEl.offsetTop + verseEl.offsetHeight;
  range.selectNodeContents(second);
  const tall = side ? Math.min(floor - verseEnd - height * 0.02, height * 0.66) : Math.min(height * 0.36, floor - verseEnd - height * 0.01);
  const beside = side && verseEl.children.length > 1 && {
    taller: Math.min(floor - verseEl.offsetTop - second.offsetTop - height * 0.02, height * 0.66), reach: range.getBoundingClientRect().right - wall.getBoundingClientRect().left
  };
  scene.innerHTML = `<svg class="placing" viewBox="0 0 ${width} ${height}" aria-hidden="true">${placedArt(look, +wall.dataset.number, { width, height, floor, low: space.edge - height * 0.015, tall, ...beside, head: title.offsetTop, above: top, verse: verseEl.offsetTop, left: start })}</svg>`;
  return true;
}

// Shrinks the wallpaper's text until all of it fits inside the padding. If it would get too
// small to read, as on a phone held sideways, the text scrolls instead
function fitWall(wall) {
  const { number, alt } = wall.dataset, look = { art: wall.dataset.bg, alt: alt !== undefined, ground: wall.dataset.ground, turn: +wall.dataset.turn, trim: wall.dataset.trim, band: wall.dataset.band !== undefined };
  // Ten kurals and a lettering poster have no .verse, and are always open
  const place = wall.querySelector('.verse') ? placeIn({ ...look, place: wall.dataset.place }, wall.clientWidth, wall.clientHeight) : 'open';
  if (place === 'scene' && wall.clientHeight && fitPlaced(wall, look)) return;
  if (wall.classList.contains('placed')) {
    wall.classList.remove('placed', 'side');
    wall.querySelector('.title').style.maxWidth = '';
    wall.querySelector('.scene').innerHTML = artOf(look.art, +number, look.alt);
  }
  wall.classList.toggle('detailed', wall.dataset.detailed !== undefined);
  const art = wall.querySelector('.art'), ten = wall.querySelector('.couplets');
  const first = wall.querySelector('.scene').nextElementSibling, last = wall.lastElementChild;
  wall.classList.remove('long');
  const title = wall.querySelector('.title');
  // The text starts below the title, which on the page is level with the buttons or below them
  const clearTitle = () => {
    wall.style.paddingTop = title.style.top = '';
    fitTitle(title, wall.clientWidth * 0.92);
    const end = title.offsetTop + title.offsetHeight + Math.min(16, wall.clientHeight * 0.02);
    if (parseFloat(getComputedStyle(wall).paddingTop) < end) wall.style.paddingTop = `${end}px`;
  };
  clearTitle();
  // and ends above the code and the small kural. With ten kurals the code is in the
  // corner above them, and only their list has to start below it
  const code = ten && wall.querySelector('.base');
  if (ten) first.style.minHeight = code ? `${Math.max(0, code.offsetTop + code.offsetHeight - parseFloat(getComputedStyle(wall).paddingTop))}px` : '';
  const base = !ten && wall.querySelector('.base'), small = base && base.querySelector('.whole');
  wall.style.paddingBottom = '';
  wall.style.setProperty('--foot', '0px');
  if (base) {
    if (small) {
      small.style.fontSize = '';
      const room = wall.clientWidth - 2 * base.offsetLeft - small.offsetLeft;
      if (small.offsetWidth > room) small.style.fontSize = `${parseFloat(getComputedStyle(small).fontSize) * room / small.offsetWidth}px`;
    }
    const foot = wall.clientHeight - base.offsetTop + Math.min(20, wall.clientHeight * 0.02), usual = parseFloat(getComputedStyle(wall).paddingBottom);
    // On a long wall the art stands between the text and the base
    const artBetween = wall.clientWidth / wall.clientHeight <= 0.6 && !['letters', 'valluvar'].includes(wall.dataset.bg);
    wall.style.paddingBottom = `${artBetween ? usual + foot : Math.max(usual, foot)}px`;
    wall.style.setProperty('--foot', `${foot}px`);
    wall.style.setProperty('--sink', `${Math.max(0, foot - usual)}px`);
  }
  const { paddingTop, paddingBottom } = getComputedStyle(wall);
  const top = parseFloat(paddingTop) - 1, bottom = wall.clientHeight - parseFloat(paddingBottom) + 1;
  const tooWide = () => {
    if (!ten) return false;
    const { firstElementChild: a, lastElementChild: b } = ten;
    return b.offsetLeft + b.offsetWidth - a.offsetLeft > ten.clientWidth + 1;
  };
  // On a tall wall Valluvar sits under the words, which make room for him
  const crowded = () => art && !ten && wall.clientHeight > wall.clientWidth && art.clientHeight < wall.clientHeight * 0.22;
  wall.style.setProperty('--spread', '0px');
  wall.style.setProperty('--shift', '0px');
  const name = ten && first.querySelector('h1');
  if (name) name.style.fontSize = '';
  let size = ten ? 1.2 : 1; // ten kurals are as large as there is room for
  for (; size > 0.5; size -= ten ? 0.02 : 0.05) {
    wall.style.setProperty('--fit', size);
    fitVerse(wall);
    if (first.offsetTop >= top && last.offsetTop + last.offsetHeight <= bottom && !tooWide() && !(size > 0.7 && crowded())) break;
  }
  if (size <= 0.5) {
    wall.classList.add('long');
    wall.style.paddingBottom = '';
    clearTitle();
    wall.style.setProperty('--fit', ten ? 0.6 : 0.8);
    fitVerse(wall);
  }
  // The longest line sets the size of ten kurals, so the height left over goes between them
  else if (ten) {
    // A name of one long word, as of chapter 109, cannot wrap, so it is smaller where it would touch the code
    const room = first.clientWidth - parseFloat(getComputedStyle(first).paddingRight), wide = Math.max(name.scrollWidth, name.offsetWidth);
    if (wide > room) name.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(name).fontSize) * room / wide)}px`;
    const rows = Math.round(ten.children.length / (wall.clientWidth > wall.clientHeight ? 2 : 1)), left = bottom - last.offsetTop - last.offsetHeight + first.offsetTop - top;
    wall.style.setProperty('--spread', `${Math.min(left / rows, parseFloat(getComputedStyle(ten).fontSize) * 0.9)}px`);
  }
  // On a tall wallpaper the words are in the middle, between the names at the top and the code
  if (size > 0.5 && !ten && !art && first.matches('.verse') && wall.clientHeight >= wall.clientWidth) {
    const above = first.offsetTop - title.offsetTop - title.offsetHeight, end = Math.max(first.offsetTop + first.offsetHeight, last.offsetHeight && last.offsetTop + last.offsetHeight);
    wall.style.setProperty('--shift', `${((base ? base.offsetTop : wall.clientHeight * 0.95) - end - above) / 2}px`);
  }
  art?.classList.toggle('tiny', art.clientHeight < 120);
  if (art) art.style.visibility = art.clientHeight < 60 ? 'hidden' : ''; // only a smudge
}

const fitAll = () => document.querySelectorAll('.wall:has(> .title)').forEach(fitWall);
const stageSize = new ResizeObserver(() => main.querySelectorAll('.view .wall').forEach(fitWall));
document.fonts.addEventListener('loadingdone', fitAll);

/* ---------- Only some words of a kural ---------- */

// ?words=1-2 has the first two words large and the whole kural small. A letter before the numbers says
// which text they count in, as each has its own words: t the traditional spelling, e Pope's English.
// With &whole=1 the other words are there too, in their usual size: part.whole
const textFor = () => chosenLead() === 'en' ? 'e' : form === 'traditional' ? 't' : '';
const linesIn = (kural, which) => which === 'e' ? kural.translations && popeOf(kural).text.split('\n').map(line => line.trim())
  : linesOf(kural, which === 't' ? 'traditional' : 'easy');
function readPart(params) {
  const [, which, from, to = from] = (params.get('words') || '').match(/^([te]?)([1-9]\d?)(?:-([1-9]\d?))?$/) || [];
  return from && +from <= +to ? { which, from: +from, to: +to, whole: params.get('whole') === '1' } : null;
}
const partQuery = (part) => part ? `?words=${part.which}${part.from}${part.to > part.from ? `-${part.to}` : ''}${part.whole ? '&whole=1' : ''}` : '';
// The kural's lines, each a list of { word, number, strong }; strong words are the chosen ones
function wordsOf(kural, which, part) {
  let number = 0;
  return linesIn(kural, which)?.map(line => line.split(/\s+/).map(word => {
    number += 1;
    return { word, number, strong: !!part && number >= part.from && number <= part.to };
  }));
}
// The chosen words, the small lines, and the lines with a star before the chosen words for lettering() and
// mixedVerse(). Nothing when no words are chosen
function chosenWords({ kural, part }) {
  const lines = part && wordsOf(kural, part.which, part);
  const large = lines?.map(words => words.filter(w => w.strong).map(w => w.word).join(' ')).filter(Boolean);
  if (!large?.length) return null;
  return { large, mixed: lines.map(words => words.map(({ word, strong }) => strong ? `*${word}` : word).join(' ')), whole: lines.map(words => `<span>${words.map(({ word, strong }) => strong ? `<b>${esc(word)}</b>` : esc(word)).join(' ')}</span>`).join('') };
}
const mixedVerse = (lines) => lines.map(line => `<span>${runsOf(line).map(({ text, strong }) =>
  strong ? `<b style="font-size:${bigger}em">${esc(text)}</b>` : esc(text)).join(' ')}</span>`).join('');
// Kept for the next words that are chosen. A link has its own
const chosenWhole = () => localStorage.getItem('whole') === 'on';
// The words as buttons, for the settings
function wordsHtml({ kural, part }) {
  const which = part ? part.which : textFor(), lines = wordsOf(kural, which, part) || [];
  return `<legend>${t.words}</legend><p>${t.wordsHint}</p>${lines.map(words => `<div lang="${which === 'e' ? 'en' : 'ta'}">${words.map(({ word, number, strong }) =>
    `<button type="button" data-word="${number}" aria-pressed="${strong}">${esc(word)}</button>`).join('')}</div>`).join('')}
    <button type="button" class="whole-kural" data-word="0"${part ? '' : ' hidden'}>${t.wholeKural}</button>
    <label${part ? '' : ' hidden'}><input type="checkbox" name="whole" value="on"${(part ? part.whole : chosenWhole()) ? ' checked' : ''}><span>${t.otherWords}</span></label>`;
}
// A press outside the chosen words adds all up to there; inside, it leaves only that word, and then none
function pressWord(part, number, which) {
  if (!number) return null;
  if (!part) return { which, from: number, to: number, whole: chosenWhole() };
  if (number < part.from) return { ...part, from: number };
  if (number > part.to) return { ...part, to: number };
  return part.from === part.to ? null : { ...part, from: number, to: number };
}

// The code that opens this kural or chapter on the website. ?qr tells the page that it was scanned
const chosenQr = () => localStorage.getItem('qr') !== '';
const addressOf = ({ kural, kurals, part }) => `${location.origin}/${kural ? `kural/${kural.number}` : `adhikaram/${kurals[0].chapter.number}`}${partQuery(part)}`;
function qrHtml(subject) {
  if (!chosenQr()) return '';
  const { size, content } = qrPicture(addressOf(subject) + (subject.part ? '&qr' : '?qr'));
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" role="img" aria-label="${t.qr}">${content}</svg>`;
}
// Beside the code the Tamil kural is small: whole when only some of its words are on the wallpaper, or else in its other
// spelling, which is the traditional one unless that is large already, with a note of what that is
const chosenSmall = () => localStorage.getItem('small') !== '';
function smallHtml({ kural, part }, chosen, lead) {
  const english = part?.which === 'e';
  if (chosen && !part.whole && !english) return `<p lang="ta">${chosen.whole}</p>`;
  if (!kural || !chosenSmall()) return '';
  const large = chosen && !english ? (part.which === 't' ? 'traditional' : 'easy') : form; // a link can have the other form
  const other = large === 'easy' ? 'traditional' : 'easy';
  return `<p lang="ta">${verse(linesOf(kural, other))}</p><p class="note" lang="${lead}">${texts[lead].forms[other]}</p>`;
}

/* ---------- The wallpaper, in the reader or filling the window ---------- */

const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const icons = {
  search: icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'),
  globe: icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.6 4.2 5.6 4.2 9S15 18.4 12 21c-3-2.6-4.2-5.6-4.2-9S9 5.6 12 3z"/>'),
  prev: icon('<path d="M15 5l-7 7 7 7"/>'),
  next: icon('<path d="M9 5l7 7-7 7"/>'),
  share: icon('<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.7l7-4M8.3 13.3l7 4"/>'),
  random: icon('<path d="M3 7h4l9 10h5M3 17h4l3-3.3M13 10.3L16 7h5M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  gear: icon(`<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a =>
    `<path stroke-width="3.5" d="M12 4.5v-2" transform="rotate(${a} 12 12)"/>`).join('')}`),
  fill: icon('<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>'),
  hide: icon('<path d="M4 4h16M6 16l6-6 6 6"/>'),
  show: icon('<path d="M4 4h16M6 10l6 6 6-6"/>'),
  shrink: icon('<path d="M10 5v5H5M14 19v-5h5M10 10L4 4M14 14l6 6"/>'),
  full: icon('<path d="M3 4h18v13H3zM8 21h8"/>'),
  window: icon('<path d="M3 4h18v13H3zM8 21h8M9.5 8l5 5M14.5 8l-5 5"/>'),
  wall: icon('<path d="M4 4h16v16H4zM7.5 10h9M7.5 14h5"/>'),
  book: icon('<path d="M12 6.5C9.5 4.6 6.3 4.2 3 4.6v13.6c3.3-.4 6.5 0 9 1.9 2.5-1.9 5.7-2.3 9-1.9V4.6c-3.3-.4-6.5 0-9 1.9zM12 6.5v13.6"/>'),
  ten: icon('<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>'),
  one: icon('<path d="M4 10h16M4 14h10"/>'),
  reset: icon('<path d="M4 4v6h6M4.6 10a8 8 0 1 1-.4 4.5"/>'),
  save: icon('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16"/>'),
  copy: icon('<path d="M9 8h11v12H9zM15 8V4H4v12h5"/>'),
  play: icon('<path fill="currentColor" d="M7 4.5v15l12-7.5z"/>'),
  pause: icon('<path stroke-width="3" d="M8.5 5v14M15.5 5v14"/>'),
  stop: icon('<path fill="currentColor" d="M6 6h12v12H6z"/>'),
  sound: icon('<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6M18 6a8.5 8.5 0 0 1 0 12"/>'),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  shuffle: icon('<path d="M12 3a9 9 0 1 0 0 18c1.7 0 2.2-1.2 1.5-2.5-.8-1.5.2-3 1.9-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><circle cx="7.5" cy="11.5" r=".6"/><circle cx="11" cy="7.5" r=".6"/><circle cx="15.7" cy="8.7" r=".6"/>')
};
const iconLink = (name, href, label, enabled = true, extra = '') => enabled
  ? `<a class="icon" href="${href}" title="${label}" aria-label="${label}" ${extra}>${icons[name]}</a>`
  : `<span class="icon" aria-hidden="true">${icons[name]}</span>`;
const iconButton = (name, label, data) =>
  `<button type="button" class="icon" title="${label}" aria-label="${label}" ${data}>${icons[name]}</button>`;

// A button with its name
const act = (name, label, data, className = '') => `<button type="button" class="act ${className}" ${data}>${icons[name]}<span>${label}</span></button>`;

// Shows whether a click goes to the full screen or back to the window
const fullButton = () => document.fullscreenElement ? iconButton('window', t.leaveFullScreen, 'data-full') : iconButton('full', t.fullScreen, 'data-full');

// Where the wallpaper fills the window the bar with the buttons can be hidden. This one button stays, to bring it back
const barHidden = () => (sessionStorage.getItem('bar') || localStorage.getItem('bar')) === 'hidden';
// Who scanned a code first sees only the wallpaper. This is not kept for their next visit
function welcomeScan() {
  const { pathname, searchParams } = new URL(location.href);
  if (!searchParams.has('qr')) return;
  searchParams.delete('qr');
  sessionStorage.setItem('bar', 'hidden');
  const query = String(searchParams);
  history.replaceState(null, '', pathname.replace(/^\/kural\//, '/wallpaper/').replace(/^\/adhikaram\//, '/wallpaper/adhikaram/') + (query && `?${query}`));
}
const barButton = () => iconButton(barHidden() ? 'show' : 'hide', barHidden() ? t.showBar : t.hideBar, `data-bar aria-expanded="${!barHidden()}"`);

// Keeps how the wallpaper of a page looks, and has draw(look) show it again when a drawing or an explanation comes later
function lookKeeper(subject, element, draw, onWorks) {
  const of = seedOf(subject);
  const keep = {
    // After a setting has changed
    renew() {
      keep.look = lookFor(of);
      keep.redraw();
    },
    redraw() {
      draw(keep.look);
      fetchWorks();
      fetchArt();
    },
    // Another background, typeface and colours at every press, and any layout. None stays fixed
    shuffle() {
      const before = keep.look;
      do {
        const seed = Math.floor(Math.random() * 10000);
        if (mode === 'edit') make(of, { seed, shadow: before.shadow }); else shuffled[of] = seed;
        keep.look = lookFor(of);
      } while (['art', 'tint', 'font'].some(part => keep.look[part] === before[part]));
      keep.redraw();
    }
  };
  keep.look = lookFor(of);
  const fetchArt = async () => { if (await loadPictures(picturesIn(shownLook(keep.look))) && element.isConnected) keep.redraw(); };
  // Adds the commentary and translations when they come later than the kural
  const fetchWorks = async () => {
    if (!lacksWorks(subject)) return;
    await loadWorks(subject.kurals).catch(console.error);
    if (!element.isConnected || !subject.kural.translations) return;
    onWorks?.();
    keep.redraw();
  };
  return keep;
}

// Until the reader chooses a theme, the bars of the wall have the colours of its wallpaper
function tintBars(tint) {
  const own = mode === 'wall' && chosenTheme() === 'auto' && chosenGrey() === 'colour' && tint;
  for (const bar of document.querySelectorAll('.top, .dock')) {
    if (own) bar.dataset.tint = tint; else delete bar.dataset.tint;
  }
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.querySelector('.top')).backgroundColor;
}

// What a wallpaper shows: one kural with the added texts, or a chapter's ten kurals
// The words on it are in the wallpaper's own language, whatever the interface is in
// Between the names is a small flower, as at a dot of a kolam. draw.js has the same one
const dot = `<svg class="dot" viewBox="0 0 12 12" aria-hidden="true">${flowerDot}</svg>`;
const names = (...parts) => parts.map(esc).join(dot);
const artOf = (art, number, alt) => wallpapers.find(w => w.id === art)?.draw(number, alt) || '';
const shownLook = (look) => chosenGrey() === 'colour' ? look : onEink(look);
function wallHtml(subject, look) {
  let { art, tint, flip, alt, layout, place, turn, trim, ground, band, font, shadow } = shownLook(look);
  const { kurals, kural = kurals[0] } = subject;
  const { chapter, section, division } = kural;
  const chosen = subject.kural && chosenWords(subject), partial = subject.part?.whole ? null : chosen;
  const lead = chosen ? (subject.part.which === 'e' ? 'en' : 'ta') : subject.kural?.translations ? chosenLead() : 'ta', words = texts[lead];
  const small = smallHtml(subject, chosen, lead);
  if (small || chosenQr()) flip = ['lotus', 'valluvar'].includes(art); // the art stands at the right, clear of the code
  const base = small || chosenQr() ? `<div class="base">${qrHtml(subject)}${small ? `<div class="whole">${small}</div>` : ''}</div>` : '';
  // For ten kurals and for a lettering poster there is only the open wallpaper
  if (!subject.kural) place = 'open';
  else if (art === 'none') place = 'scene';
  let className = 'wall', content, title;
  if (subject.kural) {
    const added = extrasHtml(kural, lead, partial);
    if (added || (partial && art !== 'letters')) className += ' detailed';
    if (partial) className += ' partial';
    const day = subject.today?.toLocaleDateString(lead === 'en' ? 'en-IN' : 'ta', { day: 'numeric', month: 'long' });
    // In one row, or in two where that is too wide
    title = `<span>${names(words.paalNames[division.number], nameOf(section, lead))}</span>${dot}<span>${names(nameOf(chapter, lead), `${words.kural} ${kural.number}`)}</span>${day ? `<small>${words.today}, ${day}</small>` : ''}`;
    const large = partial ? chosen.large : chosen ? chosen.mixed : lead === 'en' ? popeOf(kural).text.split('\n').map(line => line.trim()) : linesOf(kural);
    content = `${art === 'letters' ? `<p class="poster" lang="${lead}" data-layout="${layout}" data-lines="${esc(JSON.stringify(large))}"></p>` : `<p class="verse${large.length === 1 ? ' single' : ''}" lang="${lead}">${chosen && !partial ? mixedVerse(large) : verse(large)}</p>`}
      <div class="about"><div class="extras">${added}</div></div>`;
  } else {
    className += ' decade';
    title = `${words.siteName} ${kurals[0].number}–${kurals.at(-1).number}`;
    content = `<div class="about"><h1>${esc(nameOf(chapter, lead))} <span>${names(words.paalNames[division.number], nameOf(section, lead))}</span></h1></div>
      <ol class="couplets" lang="ta">${kurals.map(k => `<li><b>${k.number}</b><p>${verse(linesOf(k))}</p></li>`).join('')}</ol>`;
  }
  return `<div class="${className}" lang="${lead}" data-bg="${art}" data-tint="${tint}" data-place="${place}" data-ground="${ground}" data-turn="${turn}" data-trim="${trim}"${band ? ' data-band' : ''} data-number="${subject.kural ? kural.number : TOTAL + chapter.number}"${className.includes('detailed') ? ' data-detailed' : ''}${flip ? ' data-flip' : ''}${alt ? ' data-alt' : ''} data-paal="${division.number}" data-font="${font}" data-shadow="${shadow}">
    <p class="title"${subject.kural ? ' role="heading" aria-level="1"' : ''}>${title}</p>${base}<div class="scene">${artOf(art, subject.kural ? kural.number : TOTAL + chapter.number, alt)}</div>${content}</div>`;
}

/* ---------- The wall ---------- */

// subject: { kurals: the chapter's ten, kural: the one to show, or none for all ten }. filled: nothing else is in the window, and
// the buttons lie over the wallpaper
function viewHtml(subject, filled) {
  const { kurals, kural, part } = subject;
  const number = kural ? kural.number : kurals[0].chapter.number;
  const last = kural ? TOTAL : TOTAL / PER_CHAPTER;
  const base = `${filled ? '/wallpaper' : ''}${kural ? filled ? '' : '/kural' : '/adhikaram'}`;
  const another = `${base}/${Math.floor(Math.random() * last) + 1}`, anotherName = kural ? t.anotherKural : t.anotherAdhikaram;
  const turn = `${iconLink('prev', `${base}/${number - 1}`, kural ? t.previousKural : t.previousAdhikaram, number > 1, 'rel="prev"')}
    <b>${number}</b>${iconLink('next', `${base}/${number + 1}`, kural ? t.nextKural : t.nextAdhikaram, number < last, 'rel="next"')}`;
  if (filled) return `<section class="view${barHidden() ? ' bare' : ''}" data-grey="${chosenGrey()}">
    <div class="stage"></div>
    <div class="controls">
      ${barButton()}
      <div class="group">${turn}</div>
      <div class="group">
        ${iconLink('random', another, anotherName)}
        ${iconButton('share', t.shareOrSave, 'data-share')}
        ${document.fullscreenEnabled ? fullButton() : ''}
        ${iconLink('shrink', pathOf(subject) + queryOf(part), t.shrink, true, 'data-close')}
        ${iconLink('gear', pathOf(subject) + queryOf(part, 'edit'), t.change)}
      </div>
    </div></section>`;
  return `<section class="view" data-grey="${chosenGrey()}">
    <div class="dock">
      <div class="group turn">${turn}</div>
      <a class="act" href="${another}">${icons.random}<span>${anotherName}</span></a>
      ${kural ? `<a class="act" href="/adhikaram/${kurals[0].chapter.number}">${icons.ten}<span>${t.tenKurals}</span></a>` : `<a class="act" href="/kural/${kuralIn(kurals)}">${icons.one}<span>${t.oneKural}</span></a>`}
      <div class="group acts">
        ${act('shuffle', t.newLook, 'data-shuffle')}
        <a class="act wide" href="${filledAddress(subject)}">${icons.fill}<span>${t.fillScreen}</span></a>
        ${act('play', t.play.play, 'data-play-all')}
        ${act('save', t.save, `data-share title="${t.shareOrSave}"`, 'main')}
      </div>
    </div>
    <div class="hold"><div class="stage"></div></div></section>`;
}

function wireView(subject) {
  const view = main.querySelector('.view'), stage = view.querySelector('.stage');
  const keep = lookKeeper(subject, stage, (look) => {
    stage.innerHTML = wallHtml(subject, look);
    const controls = view.querySelector('.controls');
    if (controls) controls.dataset.tint = look.tint;
    fitWall(stage.firstElementChild);
    tintBars(look.tint);
  });
  keep.redraw();
  stageSize.disconnect();
  stageSize.observe(stage);
  showControls();
  view.querySelector('[data-shuffle]')?.addEventListener('click', keep.shuffle);
  view.querySelector('[data-share]').addEventListener('click', () => openShare(subject, keep.look));
  view.querySelector('[data-play-all]')?.addEventListener('click', () => askPlay({
    t, icons, holder: view, begin: (chosen) => playFrom((subject.kural || subject.kurals[0]).number, chosen)
  }));
  view.querySelector('.controls')?.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-bar]');
    if (!button) return;
    localStorage.setItem('bar', barHidden() ? 'shown' : 'hidden');
    sessionStorage.removeItem('bar');
    view.classList.toggle('bare', barHidden());
    button.outerHTML = barButton();
    view.querySelector('[data-bar]').focus();
    fitWall(stage.firstElementChild); // the title moves up or down
  });
  wireFull(view);
}
const wireFull = (view) => view.querySelector('[data-full]')?.addEventListener('click', async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  await document.documentElement.requestFullscreen().catch(() => {});
});

/* ---------- Autoplay, on the wall ---------- */

let player;
function playFrom(number, chosen) {
  const calm = chosen.move === 'gentle' && chosenGrey() === 'colour' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  visit += 1; // a page that is still loading does not replace it
  document.body.className = 'playing';
  main.innerHTML = `<section class="view${calm ? ' gentle' : ''}" data-grey="${chosenGrey()}" aria-label="${t.autoplay}"><div class="walls"></div>${playHtml({ t, icons, chosen, full: document.fullscreenEnabled ? fullButton() : '' })}</section>`;
  const root = main.querySelector('.view'), walls = root.querySelector('.walls');
  const getReady = async (next) => {
    const subject = subjectOf(next);
    await Promise.all([loadPictures(picturesIn(shownLook(lookFor(next)))), Promise.race([loadFont(lookFor(next).font), pause(4000)]), wantsWorks() && Promise.race([loadWorks(subject.kurals).catch(() => {}), pause(4000)])]);
    return subject;
  };
  stageSize.disconnect();
  stageSize.observe(walls);
  player = startPlay({
    root, number, chosen, t, icons,
    ready: getReady,
    async show(next) {
      const subject = await getReady(next), look = lookFor(next);
      const hold = Object.assign(document.createElement('div'), { className: 'hold', innerHTML: `<div class="stage">${wallHtml(subject, look)}</div>` });
      if (!walls.isConnected) return hold;
      walls.append(hold);
      fitWall(hold.querySelector('.wall'));
      root.dataset.tint = look.tint;
      status.textContent = `${t.kural} ${next}`;
      return hold;
    },
    end(last) {
      player = null;
      history.replaceState(null, '', `/kural/${last}`);
      show().then(() => main.querySelector('[data-play-all]')?.focus());
    }
  });
  root.querySelector('[data-play="pause"]').focus();
  wireFull(root);
  showControls();
}

/* ---------- The workshop: the wallpaper as it will be saved, and all that can be changed about it ---------- */

const pill = (name, id, label, chosen) => `<label class="pill"><input type="radio" name="${name}" value="${id}"${id === chosen ? ' checked' : ''}><span>${label}</span></label>`;
const choiceHtml = (name, label, names, options, chosen, className = '') =>
  `<fieldset class="choice ${className}"><legend>${label}</legend>${options.map(id => pill(name, id, names[id], chosen)).join('')}</fieldset>`;
// Choices that are seen and not read. The name of the one on show is beside the heading
const pictured = (name, label, names, options, chosen, picture, className = '') => `<fieldset class="choice pictured ${className}"><legend>${label}: <output data-name="${name}"></output></legend>
  <div class="shelf">${options.map(id => `<label title="${names[id]}" data-id="${id}"><input type="radio" name="${name}" value="${id}"${id === chosen ? ' checked' : ''} aria-label="${names[id]}">${picture(id)}</label>`).join('')}</div></fieldset>`;
const tickHtml = (name, value, label, checked) =>
  `<label class="switch"><span>${label}</span><input type="checkbox" name="${name}" value="${value}"${checked ? ' checked' : ''}></label>`;

function benchHtml(subject) {
  const { kurals, kural } = subject, ten = !kural, chapter = kurals[0].chapter, any = ['random'], anyIcon = `<i class="any">${icons.shuffle}</i>`;
  const number = kural ? kural.number : chapter.number, last = kural ? TOTAL : TOTAL / PER_CHAPTER, base = kural ? '/kural' : '/adhikaram';
  const tabs = [...(ten ? [] : ['words']), 'look', 'general', 'size'], looks = ['colours', 'background', 'font'];
  const openOf = (ids, key) => ids.includes(sessionStorage.getItem(key)) ? sessionStorage.getItem(key) : ids[0], open = openOf(tabs, 'tab'), openLook = openOf(looks, 'look');
  const panel = (id, content) => `<div class="panel" role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}"${id === open || id === openLook ? '' : ' data-off'}>${content}</div>`;
  const tabsHtml = (ids, names, chosen, label, className = '') => `<div class="tabs ${className}" role="tablist" aria-label="${label}">${ids.map(id =>
    `<button type="button" role="tab" id="tab-${id}" data-tab="${id}" aria-controls="panel-${id}" aria-selected="${id === chosen}"${id === chosen ? '' : ' tabindex="-1"'}>${names[id]}</button>`).join('')}</div>`;
  const own = chosenOf(seedOf(subject));
  return `<div class="bench" data-grey="${chosenGrey()}">
    <div class="room"><div class="group turn">${iconLink('prev', `${base}/${number - 1}?mode=edit`, kural ? t.previousKural : t.previousAdhikaram, number > 1, 'rel="prev"')}<b>${number}</b>
      ${iconLink('next', `${base}/${number + 1}?mode=edit`, kural ? t.nextKural : t.nextAdhikaram, number < last, 'rel="next"')}</div>
      <nav class="which" aria-label="${t.what}"><a href="/kural/${ten ? kuralIn(kurals) : number}${ten ? '?mode=edit' : queryOf(subject.part, 'edit')}"${ten ? '' : ' aria-current="page"'}>${t.oneKural}</a><a href="/adhikaram/${chapter.number}?mode=edit"${ten ? ' aria-current="page"' : ''}>${t.tenKurals}</a></nav>
      ${previewHtml()}</div>
    ${tabsHtml(tabs, t.tabs, open, t.settings)}
    <form class="settings">
      ${ten ? '' : panel('words', `<div class="with-api">${choiceHtml('lead', t.lead, t.leads, leads, chosenLead())}</div><fieldset class="words">${wordsHtml(subject)}</fieldset>`)}
      ${panel('look', `${tabsHtml(looks, t, openLook, t.tabs.look, 'inner')}
        ${panel('colours', pictured('tint', t.colours, t.tints, any.concat(tints), own.tint || 'random', id => id === 'random' ? anyIcon : `<i class="swatch" data-tint="${id}"></i>`))}
        ${panel('background', pictured('background', t.background, t.backgrounds, any.concat(wallpapers.map(w => w.id)), own.art || 'random', id => id === 'random' ? anyIcon : '<i class="sample"></i>', 'backgrounds'))}
        ${panel('font', pictured('font', t.font, t.fonts, any.concat(fonts), own.font || 'random', id => id === 'random' ? anyIcon : `<i class="face" data-font="${id}" lang="ta">குறள்</i>`, 'faces'))}`)}
      ${panel('general', `<h3>${ten ? t.forThese : t.forThis}</h3>
        ${ten ? '' : choiceHtml('place', t.place, t.places, any.concat(places), own.place || 'random', 'places')}
        ${choiceHtml('layout', t.layout, t.layouts, any.concat(layouts), own.layout || 'random', 'layouts')}
        ${choiceHtml('shadow', t.shadow, t.shadows, shadows, own.shadow, 'shadows')}
        <h3>${t.forAll}</h3>
        ${ten ? '' : `<fieldset class="with-api switches"><legend>${t.explanation}</legend>${extras.map(({ id }) => tickHtml('extras', id, t.extras[id], chosenExtras().includes(id))).join('')}</fieldset>`}
        <fieldset class="switches">${tickHtml('form', 'traditional', t.traditional, form === 'traditional')}${ten ? '' : tickHtml('small', 'on', t.small, chosenSmall())}${tickHtml('qr', 'on', t.qr, chosenQr())}</fieldset>
        ${choiceHtml('grey', t.eink, { colour: t.colour, 4: '4 (2-bit)', 16: '16 (4-bit)' }, ['colour', ...greys], chosenGrey())}`)}
      <div class="undo">${act('reset', t.reset, `data-reset title="${t.resetHint}"`)}<p role="status"></p></div>
    </form>
    <form class="export">${panel('size', `${exportHtml(subject)}<div class="finish">${finishHtml()}${act('shuffle', t.newLook, 'data-shuffle')}</div>`)}</form></div>`;
}

// The drawing of a background by itself, for its button. Only those that come into sight are drawn
async function drawTiny(label) {
  const art = label.dataset.id;
  await loadPictures(picturesOf(art).slice(0, 1));
  const scene = placesOf(art).includes('scene');
  label.querySelector('.sample').innerHTML = `<i class="stage"><i class="wall" data-bg="${art}" data-place="${scene ? 'scene' : 'open'}" data-ground="flat">${scene
    ? `<svg viewBox="0 0 240 320">${placedArt({ art, ground: 'flat', turn: 0, trim: '' }, 1, { width: 240, height: 320, floor: 306, low: 250, tall: 120, head: 14, above: 40, verse: 80, left: 14 })}</svg>`
    : `<i class="scene">${artOf(art, 1, false)}</i>`}</i></i>`;
}

function wireBench(subject) {
  const bench = main.querySelector('.bench'), form = bench.querySelector('.settings'), { kural } = subject;
  stageSize.disconnect();
  tintBars();

  const files = wireExport(bench, subject, () => keep.look, 700);
  const names = { tint: 'tint', background: 'art', font: 'font' }, called = { tint: t.tints, background: t.backgrounds, font: t.fonts };
  const keep = lookKeeper(subject, bench, (look) => {
    bench.dataset.grey = chosenGrey();
    bench.querySelector('.backgrounds .shelf').dataset.tint = look.tint;
    for (const [name, part] of Object.entries(names)) bench.querySelector(`[data-name="${name}"]`).textContent = called[name][look[part]];
    files.prepare();
  }, () => {
    if (textFor() === 'e' || subject.part?.which === 'e') showWords();
  });
  function showWords() {
    const box = form.querySelector('.words'), focused = document.activeElement?.dataset?.word, onBox = document.activeElement?.name === 'whole';
    box.innerHTML = wordsHtml(subject);
    if (focused !== undefined) (box.querySelector(`[data-word="${focused}"]:not([hidden])`) || box.querySelector('[data-word]')).focus();
    else if (onBox) box.querySelector('[name="whole"]').focus();
  }
  // Chosen words go into the address, so a link or a reload shows them again
  const choose = (part) => {
    subject.part = part;
    goTo({ ...place, part });
    history.replaceState(null, '', addressIn('edit', place));
    bench.querySelector('.which a').href = addressIn('edit', place);
    showWords();
    files.rename();
  };
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-word]');
    if (!button) return;
    choose(pressWord(subject.part, +button.dataset.word, textFor()));
    keep.redraw();
  });
  form.addEventListener('change', ({ target }) => {
    const { elements } = form;
    const of = seedOf(subject), change = (name, value) => make(of, { seed: seedNow(of), ...made[of], [name]: value });
    if (parts.includes(target.name)) change(target.name, target.value);
    else localStorage.setItem(target.name, new FormData(form).getAll(target.name).join(' '));
    if (target.name === 'whole') choose({ ...subject.part, whole: target.checked });
    // The usual explanation follows the language
    if (target.name === 'lead') form.querySelectorAll('[name="extras"]').forEach(box => { box.checked = chosenExtras().includes(box.value); });
    // Not every background has every arrangement. What was chosen last stays
    const other = { background: 'place', place: 'background' }[target.name];
    const { art, place: placed } = chosenOf(of);
    if (other && elements[other] && art && placed && !placesOf(art).includes(placed)) {
      change(other, 'random');
      elements[other].value = 'random';
    }
    if (target.name === 'form') spelling(target.checked);
    if (kural && ['lead', 'form'].includes(target.name)) choose(null); // its words are others
    keep.renew();
  });
  bench.querySelector('[data-shuffle]').addEventListener('click', () => {
    keep.shuffle();
    for (const name of ['background', 'place', 'layout', 'font', 'tint']) if (form.elements[name]) form.elements[name].value = 'random'; // ten kurals have no place
  });

  // Everything as it was before anything was chosen
  bench.querySelector('[data-reset]').addEventListener('click', async () => {
    make(seedOf(subject), null);
    for (const name of ['lead', 'extras', 'form', 'small', 'qr', 'grey', 'whole']) localStorage.removeItem(name);
    spelling(false);
    place = { ...place, part: null };
    history.replaceState(null, '', addressIn('edit', place));
    await show({ keepScroll: true });
    main.querySelector('[data-reset]')?.focus();
    main.querySelector('.undo p').textContent = t.resetDone;
  });

  // The tabs, and those inside the look: a press, or the arrow keys on them
  const showChosen = () => {
    const edge = form.getBoundingClientRect().bottom - form.querySelector('.undo').offsetHeight;
    const chosen = [...form.querySelectorAll('.shelf :checked')].find(input => input.offsetParent);
    if (chosen) form.scrollTop += chosen.getBoundingClientRect().bottom + 20 - Math.max(edge, chosen.getBoundingClientRect().bottom + 20);
  };
  for (const [list, key] of [['.tabs:not(.inner)', 'tab'], ['.inner', 'look']]) {
    const row = bench.querySelector(list), tabs = [...row.children];
    const openTab = (tab) => {
      for (const each of tabs) {
        each.ariaSelected = each === tab;
        each.tabIndex = each === tab ? 0 : -1;
        bench.querySelector(`#panel-${each.dataset.tab}`).toggleAttribute('data-off', each !== tab);
      }
      sessionStorage.setItem(key, tab.dataset.tab);
      form.scrollTop = 0;
      showChosen();
    };
    row.addEventListener('click', ({ target }) => { if (target.matches('[role="tab"]')) openTab(target); });
    row.addEventListener('keydown', (event) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!by) return;
      event.preventDefault();
      const inSight = tabs.filter(tab => tab.offsetParent);
      const next = inSight[(inSight.indexOf(document.activeElement) + by + inSight.length) % inSight.length];
      next.focus();
      openTab(next);
    });
  }
  const sight = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    sight.unobserve(target);
    drawTiny(target);
  }), { rootMargin: '100px' });
  bench.querySelectorAll('.backgrounds label:has(.sample)').forEach(label => sight.observe(label));
  showChosen();
  keep.redraw();
}
function spelling(traditional) {
  form = traditional ? 'traditional' : 'easy';
}

// The full screen can also be left with the Escape key
document.addEventListener('fullscreenchange', () => {
  const button = main.querySelector('[data-full]');
  if (!button) return;
  const full = !!document.fullscreenElement;
  button.innerHTML = icons[full ? 'window' : 'full'];
  button.title = button.ariaLabel = full ? t.leaveFullScreen : t.fullScreen;
});

/* ---------- Saving and sharing ---------- */

const MIN_SIDE = 200, MAX_SIDE = 4096;

// The wallpaper laid out at a comfortable reading size in the shape asked for. If the text
// cannot fit, it is laid out larger, which makes everything smaller in the finished picture
function makeShot(subject, look, width, height, holder) {
  const shot = Object.assign(document.createElement('div'), { className: 'shot', innerHTML: `<div class="stage">${wallHtml(subject, look)}</div>` });
  shot.dataset.grey = chosenGrey();
  holder.replaceChildren(shot);
  const wall = shot.querySelector('.wall');
  let short = width > height ? 720 : 480;
  for (let tries = 0; tries < 8; tries++, short *= 1.2) {
    const scale = short / Math.min(width, height);
    shot.style.width = `${Math.round(width * scale)}px`;
    shot.style.height = `${Math.round(height * scale)}px`;
    fitWall(wall);
    if (!wall.classList.contains('long')) break;
  }
  return shot;
}

// stale() says that the files are no longer wanted
async function makeFiles(subjects, look, width, height, format, name, stale) {
  const workshop = document.querySelector('.workshop');
  const grey = +chosenGrey() || 0;
  const canvases = [];
  await loadPictures(grey ? picturesIn(onEink(look)) : [...picturesOf(look.art), ...picturesIn(look)]);
  for (const [i, subject] of subjects.entries()) {
    if (stale()) return null;
    const pageLook = { ...look, ...(i % 2 && { flip: !look.flip }), ...((i >> 1) % 2 && { alt: !look.alt }), turn: look.turn + (i >> 1) }; // a set in one style, moving about
    let shot = makeShot(subject, pageLook, width, height, workshop);
    if (document.fonts.status === 'loading') {
      await document.fonts.ready;
      shot = makeShot(subject, pageLook, width, height, workshop);
    }
    canvases.push(await drawImage(shot, width, height, grey));
  }
  workshop.replaceChildren();
  const caption = ({ kural, kurals }) => (kural ? [kural] : kurals).map(k => `${linesOf(k).join('\n')} (${k.number})`).join('\n');
  const file = (blob, end) => new File([blob], `${name}${end}`, { type: blob.type });
  if (format === 'pdf') return [file(await makePdf(canvases, grey), '.pdf')];
  if (format === 'pptx') return [file(await makePptx(canvases, subjects.map(caption), grey), '.pptx')];
  const blobs = await Promise.all(canvases.map(canvas => pngOf(canvas, grey)));
  return blobs.map((blob, i) => file(blob, blobs.length > 1 ? `-${subjects[i].kural.number}.png` : '.png'));
}

function saveFile(file) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

const previewHtml = () => `<div class="preview"><div class="frame"><div></div><button type="button" class="handle" title="${t.dragSize}" aria-label="${t.dragSize}"></button></div><output></output></div>`;
const finishHtml = () => `${act('save', t.save, 'data-save', 'main')}${navigator.canShare ? act('share', t.share, 'data-send') : ''}${act('copy', t.copy, 'data-copy')}<p class="state" role="status"></p>`;
const screenSize = () => [screen.width, screen.height].map(side => Math.min(MAX_SIDE, Math.round(side * devicePixelRatio)));
const savedShare = () => Object.fromEntries(new URLSearchParams(localStorage.getItem('share') || ''));
const nameOfOne = ({ kural, part }) => `${t.kural} ${kural.number}${part && chosenWords({ kural, part }) ? `: ${esc(chosenWords({ kural, part }).large.join(' '))}` : ''}`;

const popular = ['screen', 'story', 'square', 'tall', 'phone', 'computer']; // the other sizes come with a press
// The sizes, what is on the picture, and the type of file
function exportHtml(subject) {
  const { kural, kurals } = subject, chapter = kurals[0].chapter, saved = savedShare(), all = { screen: screenSize(), ...sizes };
  const option = (value, label, chosen) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${label}</option>`;
  // Each size has an outline of its shape
  const chosenSize = saved.size === 'custom' || all[saved.size] ? saved.size : 'story';
  const sizeChoice = (id, [w, h] = []) => {
    const part = 22 / Math.max(w, h), [a, b] = [w * part, h * part];
    return `<label${popular.includes(id) ? '' : ' class="extra"'}${w ? ` title="${w} × ${h}"` : ''}><input type="radio" name="size" value="${id}"${id === chosenSize ? ' checked' : ''}><svg viewBox="0 0 26 26" aria-hidden="true">${w
      ? `<rect x="${13 - a / 2}" y="${13 - b / 2}" width="${a}" height="${b}" rx="1.5"/>` : '<path d="M3 9V3h6M23 17v6h-6M3 3l20 20"/>'}</svg>${t.sizes[id]}</label>`;
  };
  return `<div class="sizing"><fieldset class="sizes"><legend>${t.size}</legend>${popular.map(id => sizeChoice(id, all[id])).join('')}${Object.keys(all).filter(id => !popular.includes(id)).map(id => sizeChoice(id, all[id])).join('')}${sizeChoice('custom')}
      <button type="button" data-sizes aria-expanded="false">${t.moreSizes}</button></fieldset>
    <div class="custom">${['width', 'height'].map((side, i) =>
      `<label>${t[side]}<input name="${side}" type="number" inputmode="numeric" min="${MIN_SIDE}" max="${MAX_SIDE}" value="${esc(saved[side] || [1080, 1080][i])}"></label>`).join('')}</div></div>
    <fieldset class="making"><legend>${t.whatToSave}</legend><select name="what" aria-label="${t.what}">${kural ? option('one', nameOfOne(subject)) : ''}
      ${option('together', fill(t.together, { n: nameOf(chapter) }), kural ? '' : 'together')}${option('separate', fill(t.separate, { n: nameOf(chapter) }))}</select>
      <select name="format" aria-label="${t.format}">${['png', 'pdf', 'pptx'].map(f => option(f, t.formats[f], saved.format)).join('')}</select></fieldset>`;
}

async function copyText({ kural, kurals, part }) {
  const lines = (kural ? [kural] : kurals).map(k => `${linesOf(k).join('\n')}\n(${t.kural} ${k.number})`).join('\n\n');
  return navigator.clipboard.writeText(`${lines}\n${nameOf(kurals[0].chapter)}\n${addressOf({ kural, kurals, part })}`).then(() => t.copied, () => t.copyFailed);
}

let making = Promise.resolve(); // files are made one set after another, as they are laid out in the same place
// The preview, the sizes and the buttons in root, which has previewHtml(), exportHtml() in a form, and finishHtml(). lookNow() gives
// the look; wait: how long nothing may change before the files are made. Returns prepare(), rename() and stop()
function wireExport(root, subject, lookNow, wait) {
  const { kural, kurals } = subject, chapter = kurals[0].chapter, all = { screen: screenSize(), ...sizes };
  const controls = root.querySelector('.export'), state = root.querySelector('.state');
  const [save, send, copy] = ['save', 'send', 'copy'].map(name => root.querySelector(`[data-${name}]`));
  const holder = root.querySelector('.frame > div'), handle = root.querySelector('.handle'), room = root.querySelector('.preview'), text = room.querySelector('output');
  let files = [], turn = 0, timer;
  let shown = [], scale = 1, drag; // the size on show, how large it looks, and where a drag began

  // As large as there is room for
  function fitFrame() {
    const [w, h] = shown, shot = holder.firstElementChild;
    if (!shot) return;
    scale = Math.max(0.01, Math.min(room.clientWidth / w, (room.clientHeight - text.offsetHeight) / h, drag ? drag.scale : Infinity));
    Object.assign(holder.style, { width: `${w * scale}px`, height: `${h * scale}px` });
    shot.style.transform = `scale(${w * scale / shot.offsetWidth})`;
  }
  const roomSize = new ResizeObserver(() => root.isConnected ? fitFrame() : roomSize.disconnect());
  roomSize.observe(room);

  // The files are made ahead, because a browser only opens its share menu straight after a click
  function prepare() {
    const mine = ++turn;
    const { what, size, format, width, height } = Object.fromEntries(new FormData(controls));
    localStorage.setItem('share', new URLSearchParams({ size, format, width, height }));
    root.querySelector('.custom').hidden = size !== 'custom';
    files = [];
    save.disabled = true;
    if (send) send.disabled = true;
    clearTimeout(timer);
    const [w, h] = size === 'custom' ? [+width, +height] : all[size];
    if (![w, h].every(side => Number.isInteger(side) && side >= MIN_SIDE && side <= MAX_SIDE)) {
      state.textContent = fill(t.badSize, { min: MIN_SIDE, max: MAX_SIDE });
      return;
    }
    const look = lookNow();
    const subjects = what === 'one' ? [subject] : what === 'together' ? [{ kurals }] : kurals.map(k => ({ kural: k, kurals }));
    const first = what === 'separate' && kural ? { kural, kurals } : subjects[0];
    makeShot(first, look, w, h, holder);
    shown = [w, h];
    text.textContent = `${w} × ${h}`;
    fitFrame();
    state.textContent = t.preparing;
    const name = what === 'one' ? `kural-${kural.number}` : `adhikaram-${chapter.number}`;
    timer = setTimeout(async () => {
      try {
        // The picture waits for its explanation, or goes without if the API does not answer
        if (lacksWorks(first) && navigator.onLine) {
          await loadWorks(kurals).catch(console.error);
          if (mine !== turn) return;
          if (kurals[0].translations) {
            makeShot(first, look, w, h, holder);
            fitFrame();
          }
        }
        const made = await (making = making.catch(() => {}).then(() => mine === turn && makeFiles(subjects, look, w, h, format, `${name}-${w}x${h}`, () => mine !== turn)));
        if (mine !== turn || !made) return;
        files = made;
        save.disabled = false;
        const canSend = !!navigator.canShare?.({ files });
        if (send) send.disabled = !canSend;
        state.textContent = canSend ? t.ready : t.saveThenPost;
      } catch (err) {
        console.error(err);
        if (mine === turn) state.textContent = t.exportFailed;
      }
    }, wait);
  }
  controls.addEventListener('change', prepare);

  // Dragging the corner of the preview, or arrow keys on it, sets a size of one's own
  function resize(...sides) {
    const next = sides.map(side => Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(side / 10) * 10)));
    if (next.join() === shown.join()) return;
    controls.elements.size.value = 'custom';
    [controls.elements.width.value, controls.elements.height.value] = next;
    prepare();
  }
  handle.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    drag = { x: event.clientX, y: event.clientY, from: shown, scale };
    handle.setPointerCapture(event.pointerId);
  });
  let frame;
  handle.addEventListener('pointermove', (event) => {
    cancelAnimationFrame(frame);
    // The preview stays centred, so its corner moves half as far as it grows
    if (drag) frame = requestAnimationFrame(() => drag && resize(drag.from[0] + (event.clientX - drag.x) * 2 / drag.scale, drag.from[1] + (event.clientY - drag.y) * 2 / drag.scale));
  });
  handle.addEventListener('lostpointercapture', () => {
    drag = null;
    prepare(); // as large as there is room for again
  });
  handle.addEventListener('keydown', (event) => {
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] || [];
    if (x === undefined) return;
    event.preventDefault();
    const step = event.shiftKey ? 100 : 10;
    resize(shown[0] + x * step, shown[1] + y * step);
  });
  save.addEventListener('click', async () => {
    if (files.length === 1) return saveFile(files[0]);
    const zip = await makeZip(files.map(file => [file.name, file]));
    saveFile(new File([zip], files[0].name.replace(/-\d+\.png$/, '.zip')));
  });
  // Opens the share menu of the phone or computer. Not every browser has one
  send?.addEventListener('click', () => navigator.share({ files, text: addressOf(subject) }).catch((err) => {
    if (err.name !== 'AbortError') state.textContent = t.exportFailed;
  }));
  copy.addEventListener('click', async () => { state.textContent = await copyText(subject); });
  controls.addEventListener('submit', (event) => event.preventDefault());
  controls.querySelector('[data-sizes]').addEventListener('click', ({ target }) => {
    target.ariaExpanded = target.parentElement.classList.toggle('all-sizes');
    target.textContent = target.ariaExpanded === 'true' ? t.fewerSizes : t.moreSizes;
  });
  return {
    prepare,
    // Other words are chosen
    rename() { controls.elements.what.options[0].textContent = new DOMParser().parseFromString(nameOfOne(subject), 'text/html').body.textContent; },
    stop() {
      turn++;
      clearTimeout(timer);
      roomSize.disconnect();
    }
  };
}

// On the wall, saving and sharing are in a window of their own
function openShare(subject, look) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet share';
  dialog.setAttribute('aria-labelledby', 'sharing');
  dialog.innerHTML = `<div class="inside"><header><h2 id="sharing">${t.shareOrSave}</h2>${iconButton('close', t.close, 'data-shut')}</header>
    ${previewHtml()}<form class="export">${exportHtml(subject)}</form><div class="finish">${finishHtml()}</div></div>`;
  main.querySelector('.view').append(dialog);
  dialog.showModal();
  const files = wireExport(dialog, subject, () => look, 300);
  dialog.querySelector('[data-shut]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    files.stop();
    dialog.remove();
  });
  dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); });
  files.prepare();
}

// The wallpaper alone in the window. Without a number, a random kural. /wallpaper/adhikaram/N shows a whole chapter
const filledAddress = ({ kural, kurals, part }) => `/wallpaper${kural ? `/${kural.number}` : `/adhikaram/${kurals[0].chapter.number}`}${partQuery(part)}`;
async function filledPage(param, chapterParam, part) {
  const ten = param === 'adhikaram';
  if (ten ? !inRange(chapterParam || '', TOTAL / PER_CHAPTER) : param && !inRange(param, TOTAL)) return missingPage(ten ? t.badAdhikaram : t.badNumber);
  const number = param ? +param : Math.floor(Math.random() * TOTAL) + 1;
  if (!param) history.replaceState(null, '', `/wallpaper/${number}`);
  const subject = subjectOf(ten ? (chapterParam - 1) * PER_CHAPTER + 1 : number, { part, ten });
  goTo(subject);
  await worksSoon(subject);
  return {
    title: ten ? nameOf(subject.kurals[0].chapter) : `${t.kural} ${number}`,
    layout: 'filled',
    html: viewHtml(subject, true),
    ready() { wireView(subject); }
  };
}

// When the wallpaper fills the window, its buttons fade out while nobody is using them
let idle;
function showControls() {
  const view = document.querySelector(':is(.filled, .playing) .view');
  if (!view) return;
  view.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => view.classList.add('idle'), 3000);
}
for (const type of ['pointermove', 'pointerdown', 'keydown']) addEventListener(type, showControls);

const missingPage = (message) => ({ title: t.siteName, layout: 'read', html: notice(message) });

/* ---------- Moving between pages ---------- */

const searchUrl = (q, paal) => `/search?${new URLSearchParams({ q, ...(paal && { paal }) })}`;

let visit = 0;
async function show({ keepScroll = false } = {}) {
  const mine = ++visit;
  dayShown = null;
  player?.stop(true);
  player = null;
  const { pathname, search } = location;
  const [, name, param, detail] = pathname.split('/');
  const params = new URLSearchParams(search);
  mode = name === 'search' ? 'read' : name === 'wallpaper' ? 'wall' : modes.find(id => id === params.get('mode')) || 'wall';
  let page;
  try {
    if (!divisions) await loadBook();
    page = await (
      name === 'kural' ? subjectPage(param, { part: readPart(params) }) :
      name === 'adhikaram' ? subjectPage(param, { ten: true }) :
      name === 'search' ? searchPage(params) :
      name === 'wallpaper' ? filledPage(param, detail, readPart(params)) : homePage());
  } catch (err) {
    console.error(err);
    page = {
      title: t.siteName,
      layout: 'read',
      html: `${notice(err.status === 429 ? t.limited : t.error)}<div class="wrap"><button type="button" class="plain" data-retry>${t.retry}</button></div>`,
      ready() { main.querySelector('[data-retry]').onclick = () => show(); }
    };
  }
  if (mine !== visit) return; // a newer page was asked for meanwhile

  document.title = page.title === t.siteName ? t.siteName : `${page.title} | ${t.siteName}`;
  main.innerHTML = page.html;
  document.body.className = page.layout || '';
  if (!['filled', 'on-wall'].includes(page.layout) && document.fullscreenElement) document.exitFullscreen();
  if (mode !== 'read') readBefore = null;
  showModes();
  if (page.layout === 'read') tintBars();
  page.ready?.();
  document.querySelector('.search input').value = name === 'search' ? params.get('q') || '' : '';
  document.querySelector('.hint').textContent = '';
  status.textContent = page.say || '';
  if (!keepScroll && !page.stays && !main.querySelector('.ten [aria-current]')) scrollTo(0, 0);
}

async function go(url) {
  history.pushState(null, '', url);
  await show();
  (main.querySelector('[data-focus]') || main).focus({ preventScroll: true });
}

// Turns the wallpaper into exactly this many greys, evenly spaced from black to white
const greyFilter = (levels) => {
  const table = Array.from({ length: levels }, (_, i) => (i / (levels - 1)).toFixed(4)).join(' ');
  const luminance = '.2126 .7152 .0722 0 0 ';
  return `<filter id="grey-${levels}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feColorMatrix values="${luminance.repeat(3)}0 0 0 1 0"/><feComponentTransfer>${['R', 'G', 'B'].map(c =>
      `<feFunc${c} type="discrete" tableValues="${table}"/>`).join('')}</feComponentTransfer></filter>`;
};

// The four and three feet of a kural's lines, as on the icon
const mark = `<svg class="mark" viewBox="0 0 43 20" aria-hidden="true">${[0, 11, 22, 33, 0, 11, 22].map((x, i) => `<rect x="${x}" y="${i < 4 ? 0 : 11}" width="9" height="8" rx="1.6"/>`).join('')}</svg>`;
const sourcesHtml = () => `${t.sources} <a href="https://ta.wikisource.org/wiki/திருக்குறள்_பரிமேலழகர்_உரை">${t.wikisource}</a>, <a href="https://www.projectmadurai.org/">Project Madurai</a>. ${t.music} <a href="https://archive.org/details/LR_kIravANI">${t.veenaBy}</a>`;

function drawFrame() {
  document.body.insertAdjacentHTML('beforeend', `<svg class="sr" aria-hidden="true">${greys.map(greyFilter).join('')}</svg><div class="workshop" aria-hidden="true"></div>`);
  const other = language === 'en' ? ['ta', 'தமிழ்', 'த'] : ['en', 'English', 'EN'];
  const modeIcons = { wall: 'wall', edit: 'gear', read: 'book' };
  document.querySelector('.top').innerHTML = `<a class="name" href="/">${mark}<span>${t.siteName}</span></a>
    <nav class="modes" aria-label="${t.modesLabel}">${modes.map(id => `<a data-mode="${id}" href="/" title="${t.modeHints[id]}">${icons[modeIcons[id]]}<span>${t.modes[id]}</span></a>`).join('')}</nav>
    <div class="tools">
      <button type="button" class="icon finder" aria-expanded="false" title="${t.searchLabel}" aria-label="${t.searchLabel}">${icons.search}</button>
      <button type="button" class="language" lang="${other[0]}" title="${other[1]}" aria-label="${other[1]}">${icons.globe}<span aria-hidden="true">${other[2]}</span></button>
      <details class="menu"><summary class="icon" title="${t.menu}" aria-label="${t.menu}">${icons.menu}</summary><div>
        <label>${t.theme}<select name="theme">${themes.map(id => `<option value="${id}"${id === chosenTheme() ? ' selected' : ''}>${t.themes[id]}</option>`).join('')}</select></label>
        <a href="/wallpaper" data-fill>${t.fillScreen}</a>
        <button type="button" data-install hidden>${t.install}</button>
        <a href="${API}/api-docs/">${t.api}</a>
        <p>${sourcesHtml()}</p></div></details>
    </div>
    <div class="searching"><p class="starting">${t.starting}</p>
    <form class="search with-api" role="search" action="/search">
      <input type="search" name="q" maxlength="100" autocomplete="off" aria-label="${t.searchLabel}" placeholder="${t.searchPlaceholder}">
      <button title="${t.searchButton}" aria-label="${t.searchButton}">${icons.search}</button></form></div>
    <p class="hint" role="alert"></p>`;
  document.querySelector('.foot').innerHTML = `<p>${sourcesHtml()}</p>`;

  tintBars();
  document.querySelector('.menu select').addEventListener('change', (event) => {
    localStorage.setItem('theme', event.target.value);
    showTheme();
  });
  // On a small screen the search is behind its icon
  const top = document.querySelector('.top'), finder = document.querySelector('.finder');
  finder.addEventListener('click', () => {
    finder.ariaExpanded = top.classList.toggle('finding');
    if (top.classList.contains('finding')) document.querySelector('.search input').focus();
  });
  document.querySelector('.language').addEventListener('click', () => {
    localStorage.setItem('language', language === 'en' ? 'ta' : 'en');
    location.reload();
  });
  document.querySelector('.search').addEventListener('submit', (event) => {
    event.preventDefault();
    const q = event.target.q.value.trim();
    const isNumber = /^\d+$/.test(q);
    const problem = isNumber ? !inRange(q, TOTAL) && t.badNumber : q.length < 2 && t.tooShort;
    document.querySelector('.hint').textContent = problem || '';
    if (problem) return;
    document.querySelector('.top').classList.remove('finding');
    document.querySelector('.finder').ariaExpanded = 'false';
    go(isNumber ? `/kural/${+q}${queryOf(null, mode)}` : searchUrl(q));
  });
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.origin !== location.origin || link.pathname.startsWith('/api')) return;
  event.preventDefault();
  document.querySelector('.menu').open = false;
  go(link.href);
});

// Left and right arrows turn the page
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.target.matches('input, select') || document.querySelector('dialog[open]')) return;
  const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
  if (rel && player) player.turn(rel === 'next' ? 1 : -1);
  else if (rel) main.querySelector(`a[rel="${rel}"]`)?.click();
  // The space bar holds autoplay, unless it presses a button
  if (event.key === ' ' && player && !event.target.closest('button')) {
    event.preventDefault();
    player.toggle();
  }
});

// Escape closes the menu, or else stops autoplay or leaves the filled view. So does clicking outside the menu
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  const menu = document.querySelector('.menu[open]');
  if (menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  } else if (player) player.stop();
  else main.querySelector('[data-close]')?.click();
});
document.addEventListener('pointerdown', ({ target }) => {
  const menu = document.querySelector('.menu[open]');
  if (menu && !menu.contains(target)) menu.open = false;
});

addEventListener('popstate', () => show({ keepScroll: true }));

/* ---------- On the phone's home screen ---------- */

// Android hands over its own question to ask. On an iPhone the reader has to use Safari's menu
function offerInstall() {
  const button = document.querySelector('[data-install]');
  let question;
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    question = event;
    button.hidden = false;
  });
  addEventListener('appinstalled', () => { button.hidden = true; });
  if (navigator.standalone === false) button.hidden = false;
  button.addEventListener('click', async () => {
    if (!question) {
      button.replaceWith(t.installOnIphone);
      return;
    }
    question.prompt();
    await question.userChoice;
    question = null; // it can be asked only once
    button.hidden = true;
  });
}

document.documentElement.lang = language;
const [ta, en] = await Promise.all(['ta', 'en'].map(name => getJson(`/messages/${name}.json`)));
texts = { ta, en };
t = texts[language];
wakeApi();
drawFrame();
offerInstall();
welcomeScan();
await show();
if ('serviceWorker' in navigator) keepWeek().catch(console.error);
