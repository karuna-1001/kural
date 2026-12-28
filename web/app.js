import { bigger, runsOf, flowerDot, kuralOn, layouts, lettering, lookOf, onEink, picturesOf, pictures, picturesIn, placedArt, placeIn, places, placesOf, sizes, spaced, tints, wallpapers } from './wallpapers.js';
import { qrPicture } from './qr.js';
import { meaningOf } from './commentary.js';
import { drawImage, makePdf, makePptx, makeZip, pngOf } from './export.js';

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
  showMeaningToggle();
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

function kuralList(kurals, { current, query = '', showChapter = false } = {}) {
  return `<ol class="kurals">${kurals.map(k => {
    // Show the form that contains the searched text
    const lines = markLines(k.tamil, query) || markLines(k.tamil_traditional, query) || verse(linesOf(k));
    const mark = (name) => query && squash(name).includes(query) ? `<mark>${esc(name)}</mark>` : esc(name);
    return `<li data-paal="${k.division.number}"><a href="/kural/${k.number}"${k.number === current ? ' aria-current="page"' : ''}>
      <b>${k.number}</b><span class="lines" lang="ta">${lines}</span>
      ${showChapter ? `<small><span lang="ta">${mark(k.chapter.name)}</span>, <span lang="en">${mark(k.chapter.translation)}</span></small>` : ''}</a></li>`;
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

// The ten kurals fill the left side: the letters are as large as the longest line and, beside the
// wallpaper, the height allow. In a very low window they stop shrinking and the list scrolls
const SMALLEST = 12, LARGEST = 34, ROOMY = 22;
function fitList() {
  const list = document.querySelector('.ten');
  const lines = [...document.querySelectorAll('.ten .lines')];
  if (!lines.length) return;
  list.style.setProperty('--letters', '16px');
  const range = document.createRange();
  const longest = Math.max(...lines.flatMap(l => [...l.children]).map(line => {
    range.selectNodeContents(line);
    return range.getBoundingClientRect().width;
  }));
  const beside = getComputedStyle(list).overflowY === 'auto';
  // A row is two lines of 1.5 letters and its padding
  const tall = beside ? Math.max(SMALLEST, (list.clientHeight / lines.length - 14) / (2 * 1.5)) : ROOMY;
  // Once more, as a scroll bar may have taken some of the width
  for (let turn = 0; turn < 2; turn++) {
    list.style.setProperty('--letters', `${Math.min(LARGEST, tall, 16 * (lines[0].clientWidth - 1) / longest)}px`);
  }
}
addEventListener('resize', fitList);
document.fonts.addEventListener('loadingdone', fitList);

const paalButtons = (divisions, selected, withAll) => `<div class="paals" role="group" aria-label="${t.divisionFilter}">
  ${(withAll ? [{ number: 0 }] : []).concat(divisions).map(d =>
    `<button type="button" data-paal="${d.number}" aria-pressed="${d.number === selected}">${t.paals[d.number] || t.allDivisions}</button>`).join('')}</div>`;

const notice = (...lines) => `<div class="notice wrap">${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`;

/* ---------- Pages: each returns { title, html, ready } ---------- */

// The reader: a chapter's ten kurals beside the selected one
async function readerPage(number, { today, title, part, ten = false } = {}) {
  const chapterNumber = chapterOf(number);
  const kurals = chapters.get(chapterNumber);
  const kural = kurals.find(k => k.number === number);
  const paal = divisions.find(d => d.number === kural.division.number);
  const last = TOTAL / PER_CHAPTER;
  const subject = ten ? { kurals } : { kurals, kural, today, part };
  await worksSoon(subject);
  const chapterLink = (n) => ten ? `/adhikaram/${n}` : `/kural/${(n - 1) * PER_CHAPTER + 1}`;
  return {
    title: title || (ten ? `${t.adhikaram} ${chapterNumber}: ${nameOf(kural.chapter)}` : `${t.kural} ${number}: ${kural.tamil[0]}`),
    layout: 'reader',
    html: `<div class="pick" data-paal="${kural.division.number}">
        ${paalButtons(divisions, paal.number)}
        <select aria-label="${t.adhikaram}">${paal.sections.map(sec =>
          `<optgroup label="${esc(nameOf(sec))}">${sec.chapters.map(c =>
            `<option value="${c.number}"${c.number === chapterNumber ? ' selected' : ''}>${c.number}. ${esc(nameOf(c))}</option>`).join('')}</optgroup>`).join('')}</select>
        ${iconLink('prev', chapterLink(chapterNumber - 1), t.previousAdhikaram, chapterNumber > 1)}
        ${iconLink('next', chapterLink(chapterNumber + 1), t.nextAdhikaram, chapterNumber < last)}
      </div>
      ${viewHtml(subject, false)}
      <nav class="ten" aria-label="${t.inThisAdhikaram}">${kuralList(kurals, { current: ten ? 0 : number })}</nav>`,
    ready() {
      wireView(subject);
      // A பால் opens at its first chapter
      main.querySelector('.pick .paals').addEventListener('click', ({ target }) => {
        const chosen = divisions.find(d => d.number === +target.dataset.paal);
        if (chosen && chosen !== paal) go(chapterLink(chosen.sections[0].chapters[0].number));
      });
      main.querySelector('.pick select').addEventListener('change', ({ target }) => go(chapterLink(target.value)));
      fitList();
      const list = main.querySelector('.ten'), current = list.querySelector('[aria-current]');
      if (current) list.scrollTop = current.offsetTop - list.clientHeight / 2;
    }
  };
}

let dayShown; // the date on the home page, or null on any other page
const homePage = () => {
  const now = new Date(), number = todaysNumber(now);
  dayShown = now.toDateString();
  return readerPage(number, {
    today: now,
    title: t.siteName
  });
};
// A home page left open, or an app brought back, turns to the new day's kural
function checkDay() {
  const busy = document.hidden || document.querySelector('dialog[open], .settings[open]');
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

const kuralPage = async (param, part) => inRange(param, TOTAL) ? readerPage(+param, { part }) : missingPage(t.badNumber);
const adhikaramPage = async (param) => inRange(param, TOTAL / PER_CHAPTER)
  ? readerPage((param - 1) * PER_CHAPTER + 1, { ten: true }) : missingPage(t.badAdhikaram);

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
    document.body.className = '';
    status.textContent = t.waking;
  }, 2500);
  const { couplets, pagination } = await load(1).finally(() => clearTimeout(slow));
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

// How a wallpaper looks: { art, tint, flip, alt, layout, place, turn, trim, ground, band, font }. The kural's number decides, so it
// looks the same to everyone; the shuffle button gives another seed. The reader can fix each of the
// art, colours, layout and typeface
const chosenArt = () => wallpapers.map(w => w.id).find(id => id === localStorage.getItem('background'));
const chosenTint = () => tints.find(id => id === localStorage.getItem('tint'));
const chosenLayout = () => layouts.find(id => id === localStorage.getItem('layout'));
const chosenPlace = () => places.find(id => id === localStorage.getItem('place'));
const seedOf = ({ kural, kurals }) => kural ? kural.number : TOTAL + kurals[0].chapter.number;
function lookFor(seed) {
  return { ...lookOf(seed, { art: chosenArt(), tint: chosenTint(), layout: chosenLayout(), place: chosenPlace() }),
    font: chosenFont() === 'random' ? fonts[(seed + Math.floor(seed / wallpapers.length) * 2) % fonts.length] : chosenFont() };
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
const chosenFont = () => ['random', ...fonts].find(f => f === localStorage.getItem('font')) || fonts[0];
const shadows = ['none', 'soft', 'solid', 'glow'];
const chosenShadow = () => shadows.find(s => s === localStorage.getItem('shadow')) || shadows[0];
// The website's own colours. Wallpapers keep theirs
const themes = ['auto', 'light', 'dark', 'palm', 'midnight'];
const chosenTheme = () => themes.find(id => id === localStorage.getItem('theme')) || themes[0];
function showTheme() {
  document.documentElement.dataset.theme = chosenTheme();
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.querySelector('.top')).backgroundColor;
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

const fitAll = () => document.querySelectorAll('.wall').forEach(fitWall);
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
  theme: icon('<circle cx="12" cy="12" r="8.5"/><path fill="currentColor" stroke="none" d="M12 3.5a8.5 8.5 0 0 1 0 17z"/>'),
  prev: icon('<path d="M15 5l-7 7 7 7"/>'),
  next: icon('<path d="M9 5l7 7-7 7"/>'),
  share: icon('<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.7l7-4M8.3 13.3l7 4"/>'),
  random: icon('<path d="M3 7h4l9 10h5M3 17h4l3-3.3M13 10.3L16 7h5M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  ten: icon('<path d="M9 5h12M9 12h12M9 19h12"/><circle cx="4" cy="5" r=".9"/><circle cx="4" cy="12" r=".9"/><circle cx="4" cy="19" r=".9"/>'),
  meaning: icon('<path d="M12 6.5C9.5 4.6 6.3 4.2 3 4.6v13.6c3.3-.4 6.5 0 9 1.9 2.5-1.9 5.7-2.3 9-1.9V4.6c-3.3-.4-6.5 0-9 1.9zM12 6.5v13.6"/>'),
  qr: icon('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5M20 14v3M14 20h2.5M20 20h-.5M7 6.8v.4M17 6.8v.4M7 16.8v.4"/>'),
  gear: icon(`<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a =>
    `<path stroke-width="3.5" d="M12 4.5v-2" transform="rotate(${a} 12 12)"/>`).join('')}`),
  fill: icon('<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>'),
  hide: icon('<path d="M4 4h16M6 16l6-6 6 6"/>'),
  show: icon('<path d="M4 4h16M6 10l6 6 6-6"/>'),
  shrink: icon('<path d="M10 5v5H5M14 19v-5h5M10 10L4 4M14 14l6 6"/>'),
  full: icon('<path d="M3 4h18v13H3zM8 21h8"/>'),
  window: icon('<path d="M3 4h18v13H3zM8 21h8M9.5 8l5 5M14.5 8l-5 5"/>'),
  shuffle: icon('<path d="M12 3a9 9 0 1 0 0 18c1.7 0 2.2-1.2 1.5-2.5-.8-1.5.2-3 1.9-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><circle cx="7.5" cy="11.5" r=".6"/><circle cx="11" cy="7.5" r=".6"/><circle cx="15.7" cy="8.7" r=".6"/>')
};
const iconLink = (name, href, label, enabled = true, extra = '') => enabled
  ? `<a class="icon" href="${href}" title="${label}" aria-label="${label}" ${extra}>${icons[name]}</a>`
  : `<span class="icon" aria-hidden="true">${icons[name]}</span>`;
const iconButton = (name, label, data) =>
  `<button type="button" class="icon" title="${label}" aria-label="${label}" ${data}>${icons[name]}</button>`;

// At the top of the settings, with its name
const tile = (name, label, data) => `<button type="button" class="tile" ${data}>${icons[name]}<span>${label}</span></button>`;
const tileToggle = (name, label, on) => tile(name, label, `data-toggle="${name}" aria-pressed="${on}"`); // on or off
const hasMeaning = () => chosenExtras().some(Boolean);

// It is disabled, not taken away, where there is no explanation, so that the other buttons stay in place:
// for ten kurals, and until the API answers
function showMeaningToggle() {
  const button = main.querySelector('[data-toggle="meaning"]');
  if (!button) return;
  button.disabled = !document.documentElement.dataset.api || !!main.querySelector('.stage .decade');
  button.ariaPressed = !button.disabled && hasMeaning();
}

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

// A setting is a list between two buttons that go to the choice before or after
function pickerHtml(name, label, names, options, chosen, className = '') {
  const step = (by, icon, text) => iconButton(icon, `${label}: ${text}`, `data-step="${by}"`);
  return `<div class="picker ${className}"><label for="set-${name}">${label}</label><select id="set-${name}" name="${name}">${options.map(id =>
    `<option value="${id}"${id === chosen ? ' selected' : ''}>${names[id]}</option>`).join('')}</select>${step(-1, 'prev', t.previous)}${step(1, 'next', t.next)}</div>`;
}

function settingsHtml(subject) {
  const ten = !subject.kural;
  const chosen = chosenExtras();
  const tick = (name, value, label, checked) =>
    `<label><input type="checkbox" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
  return `<details class="settings"><summary class="icon" title="${t.settings}" aria-label="${t.settings}">${icons.gear}</summary><form>
    <div class="tiles">
      ${tileToggle('ten', t.adhikaram, ten)}
      ${tileToggle('meaning', t.explanation, false)}
      ${tileToggle('qr', t.qr, chosenQr())}
      ${tile('shuffle', t.newLook, 'data-shuffle')}
    </div>
    ${ten ? '' : `<fieldset class="words">${wordsHtml(subject)}</fieldset>`}
    ${ten ? '' : `<div class="with-api">${pickerHtml('lead', t.lead, t.leads, leads, chosenLead())}</div>`}
    ${pickerHtml('background', t.background, t.backgrounds, ['random', ...wallpapers.map(w => w.id)], chosenArt() || 'random', 'paints')}
    ${ten ? '' : pickerHtml('place', t.place, t.places, ['random', ...places], chosenPlace() || 'random', 'places')}
    ${pickerHtml('layout', t.layout, t.layouts, ['random', ...layouts], chosenLayout() || 'random', 'layouts')}
    ${pickerHtml('tint', t.colours, t.tints, ['random', ...tints], chosenTint() || 'random', 'paints')}
    ${pickerHtml('font', t.font, t.fonts, ['random', ...fonts], chosenFont())}
    ${pickerHtml('shadow', t.shadow, t.shadows, shadows, chosenShadow(), 'shadows')}
    ${pickerHtml('grey', t.eink, { colour: t.colour, 4: '4 (2-bit)', 16: '16 (4-bit)' }, ['colour', ...greys], chosenGrey())}
    ${ten ? '' : `<fieldset class="with-api meanings"><legend>${t.explanation}</legend>${extras.map(({ id }) => tick('extras', id, t.extras[id], chosen.includes(id))).join('')}</fieldset>`}
    <fieldset class="switch">${tick('form', 'traditional', t.traditional, form === 'traditional')}${ten ? '' : tick('small', 'on', t.small, chosenSmall())}</fieldset></form></details>`;
}

// What a wallpaper shows: one kural with the added texts, or a chapter's ten kurals
// The words on it are in the wallpaper's own language, whatever the interface is in
// Between the names is a small flower, as at a dot of a kolam. draw.js has the same one
const dot = `<svg class="dot" viewBox="0 0 12 12" aria-hidden="true">${flowerDot}</svg>`;
const names = (...parts) => parts.map(esc).join(dot);
const artOf = (art, number, alt) => wallpapers.find(w => w.id === art)?.draw(number, alt) || '';
const shownLook = (look) => chosenGrey() === 'colour' ? look : onEink(look);
function wallHtml(subject, look) {
  let { art, tint, flip, alt, layout, place, turn, trim, ground, band, font } = shownLook(look);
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
  return `<div class="${className}" lang="${lead}" data-bg="${art}" data-tint="${tint}" data-place="${place}" data-ground="${ground}" data-turn="${turn}" data-trim="${trim}"${band ? ' data-band' : ''} data-number="${subject.kural ? kural.number : TOTAL + chapter.number}"${className.includes('detailed') ? ' data-detailed' : ''}${flip ? ' data-flip' : ''}${alt ? ' data-alt' : ''} data-paal="${division.number}" data-font="${font}" data-shadow="${chosenShadow()}">
    <p class="title"${subject.kural ? ' role="heading" aria-level="1"' : ''}>${title}</p>${base}<div class="scene">${artOf(art, subject.kural ? kural.number : TOTAL + chapter.number, alt)}</div>${content}</div>`;
}

// subject: { kurals: the chapter's ten, kural: the one to show, or none for all ten }
function viewHtml(subject, filled) {
  const { kurals, kural } = subject;
  const number = kural ? kural.number : kurals[0].chapter.number;
  const last = kural ? TOTAL : TOTAL / PER_CHAPTER;
  const page = kural ? '/kural' : '/adhikaram', filledPage = kural ? '/wallpaper' : '/wallpaper/adhikaram';
  const base = filled ? filledPage : page, look = lookFor(seedOf(subject));
  return `<section class="view${filled && barHidden() ? ' bare' : ''}" data-grey="${chosenGrey()}">
    <div class="stage">${wallHtml(subject, look)}</div>
    <div class="controls" data-tint="${look.tint}">
      ${filled ? barButton() : ''}
      <div class="group">
        ${iconLink('prev', `${base}/${number - 1}`, kural ? t.previousKural : t.previousAdhikaram, number > 1, 'rel="prev"')}
        <b>${number}</b>
        ${iconLink('next', `${base}/${number + 1}`, kural ? t.nextKural : t.nextAdhikaram, number < last, 'rel="next"')}
      </div>
      <div class="group">
        ${iconLink('random', `${base}/${Math.floor(Math.random() * last) + 1}`, kural ? t.anotherKural : t.anotherAdhikaram)}
        ${iconButton('share', t.shareOrSave, 'data-share')}
        ${filled && document.fullscreenEnabled ? fullButton() : ''}
        ${filled ? iconLink('shrink', `${page}/${number}${partQuery(subject.part)}`, t.shrink, true, 'data-close') : iconLink('fill', `${filledPage}/${number}${partQuery(subject.part)}`, t.fillScreen, true, 'data-open')}
        ${settingsHtml(subject)}
      </div>
    </div></section>`;
}

let lastKural; // to come back to after seeing all ten
function wireView(subject) {
  const view = main.querySelector('.view'), stage = view.querySelector('.stage');
  let seed = seedOf(subject), look = lookFor(seed);
  const redraw = () => {
    stage.innerHTML = wallHtml(subject, look);
    view.querySelector('.controls').dataset.tint = look.tint;
    fitWall(stage.firstElementChild);
    showMeaningToggle();
    fetchWorks();
    fetchArt();
  };
  const fetchArt = async () => { if (await loadPictures(picturesIn(shownLook(look))) && view.isConnected) redraw(); };
  // Adds the commentary and translations when they come later than the kural
  const fetchWorks = async () => {
    if (!lacksWorks(subject)) return;
    await loadWorks(subject.kurals).catch(console.error);
    if (!view.isConnected || !subject.kural.translations) return;
    if (textFor() === 'e' || subject.part?.which === 'e') settingsForm.querySelector('.words').innerHTML = wordsHtml(subject);
    redraw();
  };
  fitWall(stage.firstElementChild);
  showMeaningToggle();
  fetchWorks();
  fetchArt();
  stageSize.disconnect();
  stageSize.observe(stage);
  showControls();

  const { kurals, kural } = subject;
  if (kural) lastKural = kural.number;
  const settingsForm = document.querySelector('.settings form');
  settingsForm.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-step]');
    if (!button) return;
    // “Any” is left for what comes before or after the look on show, so that every press changes something
    const list = button.parentElement.querySelector('select');
    const choices = [...list.options].map(o => o.value).filter(value => value !== 'random');
    const shown = list.value === 'random' ? look[{ background: 'art' }[list.name] || list.name] : list.value;
    list.value = choices[(choices.indexOf(shown) + +button.dataset.step + choices.length) % choices.length];
    list.dispatchEvent(new Event('change', { bubbles: true }));
  });
  // Chosen words go into the address, so a link or a reload shows them again
  const choose = (part) => {
    subject.part = part;
    const link = view.querySelector('[data-open], [data-close]'), where = new URL(link.href);
    link.href = where.pathname + partQuery(part);
    if (location.pathname !== '/') history.replaceState(null, '', location.pathname + partQuery(part)); // tomorrow / has another kural
    const box = settingsForm.querySelector('.words'), focused = document.activeElement?.dataset?.word, onBox = document.activeElement?.name === 'whole';
    box.innerHTML = wordsHtml(subject);
    if (focused !== undefined) (box.querySelector(`[data-word="${focused}"]:not([hidden])`) || box.querySelector('[data-word]')).focus();
    else if (onBox) box.querySelector('[name="whole"]').focus();
  };
  settingsForm.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-word]');
    if (!button) return;
    choose(pressWord(subject.part, +button.dataset.word, textFor()));
    redraw();
  });
  settingsForm.addEventListener('change', ({ target, currentTarget }) => {
    localStorage.setItem(target.name, new FormData(currentTarget).getAll(target.name).join(' '));
    if (target.name === 'whole') choose({ ...subject.part, whole: target.checked });
    // The usual explanation follows the language
    if (target.name === 'lead') currentTarget.querySelectorAll('[name="extras"]').forEach(box => { box.checked = chosenExtras().includes(box.value); });
    // Not every background has every arrangement. What was chosen last stays
    const other = { background: 'place', place: 'background' }[target.name], otherList = currentTarget.elements[other];
    if (otherList && chosenArt() && chosenPlace() && !placesOf(chosenArt()).includes(chosenPlace())) {
      localStorage.setItem(other, 'random');
      otherList.value = 'random';
    }
    look = lookFor(seed);
    const newText = kural && ['lead', 'form'].includes(target.name); // its words are others
    if (target.name === 'grey') view.dataset.grey = target.value;
    if (target.name === 'form') {
      form = target.checked ? 'traditional' : 'easy';
      main.querySelectorAll('.ten .lines').forEach((el, i) => { el.innerHTML = verse(linesOf(subject.kurals[i])); });
    }
    if (target.name === 'extras' || target.name === 'lead') showToggles();
    if (newText) choose(null);
    redraw();
  });
  const showToggles = () => {
    view.querySelector('[data-toggle="qr"]').ariaPressed = chosenQr();
    showMeaningToggle();
  };
  const toggles = {
    ten() {
      const number = kural ? kurals[0].chapter.number : (kurals.find(k => k.number === lastKural) || kurals[0]).number;
      const filled = document.body.classList.contains('filled');
      go(`${filled ? '/wallpaper' : ''}${kural ? '/adhikaram' : filled ? '' : '/kural'}/${number}`).then(() => main.querySelector('.settings summary')?.focus({ preventScroll: true }));
    },
    qr() {
      localStorage.setItem('qr', chosenQr() ? '' : 'on');
      redraw();
    },
    // The texts that were ticked come back when it is turned on again
    meaning() {
      const before = localStorage.getItem('extrasBefore'), now = localStorage.getItem('extras');
      if (hasMeaning()) {
        localStorage.setItem('extrasBefore', now || '');
        localStorage.setItem('extras', '');
      } else if (before) localStorage.setItem('extras', before);
      else localStorage.removeItem('extras'); // the usual one
      settingsForm.querySelectorAll('[name="extras"]').forEach(box => { box.checked = chosenExtras().includes(box.value); });
      redraw();
    }
  };
  view.querySelectorAll('[data-toggle]').forEach(button => button.addEventListener('click', () => {
    toggles[button.dataset.toggle]();
    if (view.isConnected) showToggles();
  }));
  // Another background, typeface and colours at every press, and any layout. None stays fixed
  const shuffle = () => {
    for (const name of ['background', 'place', 'layout', 'font', 'tint']) {
      localStorage.setItem(name, 'random');
      if (settingsForm.elements[name]) settingsForm.elements[name].value = 'random'; // ten kurals have no place
    }
    const before = look;
    while (['art', 'tint', 'font'].some(part => look[part] === before[part])) {
      seed = Math.floor(Math.random() * 10000);
      look = lookFor(seed);
    }
    redraw();
  };
  view.querySelectorAll('[data-shuffle]').forEach(button => button.addEventListener('click', shuffle));
  view.querySelector('.controls').addEventListener('click', ({ target }) => {
    const button = target.closest('[data-bar]');
    if (!button) return;
    localStorage.setItem('bar', barHidden() ? 'shown' : 'hidden');
    sessionStorage.removeItem('bar');
    view.classList.toggle('bare', barHidden());
    view.querySelector('.settings').open = false;
    button.outerHTML = barButton();
    view.querySelector('[data-bar]').focus();
    fitWall(stage.firstElementChild); // the title moves up or down
  });
  view.querySelector('[data-share]').addEventListener('click', () => openShare(subject, look));
  view.querySelector('[data-full]')?.addEventListener('click', async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    await document.documentElement.requestFullscreen().catch(() => {});
  });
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

async function makeFiles(subjects, look, width, height, format, name) {
  const workshop = document.querySelector('.workshop');
  const grey = +chosenGrey() || 0;
  const canvases = [];
  await loadPictures(grey ? picturesIn(onEink(look)) : [...picturesOf(look.art), ...picturesIn(look)]);
  for (const [i, subject] of subjects.entries()) {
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

function openShare({ kural, kurals, part }, look) {
  const chapter = kurals[0].chapter;
  const saved = Object.fromEntries(new URLSearchParams(localStorage.getItem('share') || ''));
  const screenSize = [screen.width, screen.height].map(side => Math.min(MAX_SIDE, Math.round(side * devicePixelRatio)));
  const all = { screen: screenSize, ...sizes };
  const option = (value, label, chosen) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${label}</option>`;
  const dialog = document.createElement('dialog');
  dialog.className = 'share';
  dialog.setAttribute('aria-label', t.shareOrSave);
  // Each size has an outline of its shape
  const chosenSize = saved.size === 'custom' || all[saved.size] ? saved.size : 'story';
  const sizeChoice = (id, [w, h] = []) => {
    const part = 22 / Math.max(w, h), [a, b] = [w * part, h * part];
    return `<label${w ? ` title="${w} × ${h}"` : ''}><input type="radio" name="size" value="${id}"${id === chosenSize ? ' checked' : ''}><svg viewBox="0 0 26 26" aria-hidden="true">${w
      ? `<rect x="${13 - a / 2}" y="${13 - b / 2}" width="${a}" height="${b}" rx="1.5"/>` : '<path d="M3 9V3h6M23 17v6h-6M3 3l20 20"/>'}</svg>${t.sizes[id]}</label>`;
  };
  dialog.innerHTML = `<div class="preview"><div class="frame"><div></div><button type="button" class="handle" title="${t.dragSize}" aria-label="${t.dragSize}"></button></div><output></output></div><form method="dialog">
    <fieldset class="sizes"><legend class="sr">${t.size}</legend>${Object.entries(all).map(([id, sides]) => sizeChoice(id, sides)).join('')}${sizeChoice('custom')}</fieldset>
    <div class="custom">${['width', 'height'].map((side, i) =>
      `<label>${t[side]}<input name="${side}" type="number" inputmode="numeric" min="${MIN_SIDE}" max="${MAX_SIDE}" value="${esc(saved[side] || [1080, 1080][i])}"></label>`).join('')}</div>
    <div class="making"><select name="what" aria-label="${t.what}">${kural ? option('one', `${t.kural} ${kural.number}${part && chosenWords({ kural, part }) ? `: ${esc(chosenWords({ kural, part }).large.join(' '))}` : ''}`) : ''}
      ${option('together', fill(t.together, { n: nameOf(chapter) }), kural ? '' : 'together')}${option('separate', fill(t.separate, { n: nameOf(chapter) }))}</select>
      <select name="format" aria-label="${t.format}">${['png', 'pdf', 'pptx'].map(f => option(f, t.formats[f], saved.format)).join('')}</select>
      <div class="actions"><button type="button" class="main" data-save>${t.save}</button><button type="button" data-send>${t.share}</button>
        <button type="button" data-copy>${t.copy}</button><button>${t.close}</button></div></div>
    <p class="state" role="status"></p></form>`;
  main.querySelector('.view').append(dialog);

  const controls = dialog.querySelector('form'), state = dialog.querySelector('.state');
  const [save, send, copy] = ['save', 'send', 'copy'].map(name => dialog.querySelector(`[data-${name}]`));
  const holder = dialog.querySelector('.frame > div'), handle = dialog.querySelector('.handle');
  const address = addressOf({ kural, kurals, part });
  let files = [], turn = 0, timer;
  let shown = [], scale = 1, drag; // the size on show, how large it looks, and where a drag began

  // The files are made ahead, because a browser only opens its share menu straight after a click
  function prepare() {
    const mine = ++turn;
    const { what, size, format, width, height } = Object.fromEntries(new FormData(controls));
    localStorage.setItem('share', new URLSearchParams({ size, format, width, height }));
    dialog.querySelector('.custom').hidden = size !== 'custom';
    files = [];
    save.disabled = send.disabled = true;
    clearTimeout(timer);
    const [w, h] = size === 'custom' ? [+width, +height] : all[size];
    if (![w, h].every(side => Number.isInteger(side) && side >= MIN_SIDE && side <= MAX_SIDE)) {
      state.textContent = fill(t.badSize, { min: MIN_SIDE, max: MAX_SIDE });
      return;
    }
    const subjects = what === 'one' ? [{ kural, kurals, part }] : what === 'together' ? [{ kurals }] : kurals.map(k => ({ kural: k, kurals }));
    const first = what === 'separate' && kural ? { kural, kurals } : subjects[0];
    const shot = makeShot(first, look, w, h, holder);
    const room = dialog.querySelector('.preview'), text = room.querySelector('output');
    shown = [w, h];
    text.textContent = `${w} × ${h}`;
    scale = Math.min(room.clientWidth / w, (room.clientHeight - text.offsetHeight) / h, drag ? drag.scale : Infinity);
    Object.assign(holder.style, { width: `${w * scale}px`, height: `${h * scale}px` });
    const fitShot = (made) => { made.style.transform = `scale(${w * scale / made.offsetWidth})`; };
    fitShot(shot);
    state.textContent = t.preparing;
    const name = what === 'one' ? `kural-${kural.number}` : `adhikaram-${chapter.number}`;
    timer = setTimeout(async () => {
      try {
        // The picture waits for its explanation, or goes without if the API does not answer
        if (lacksWorks(first) && navigator.onLine) {
          await loadWorks(kurals).catch(console.error);
          if (mine !== turn) return;
          if (kurals[0].translations) fitShot(makeShot(first, look, w, h, holder));
        }
        const made = await makeFiles(subjects, look, w, h, format, `${name}-${w}x${h}`);
        if (mine !== turn) return;
        files = made;
        save.disabled = false;
        send.disabled = !navigator.canShare?.({ files });
        state.textContent = send.disabled ? t.saveThenPost : t.ready;
      } catch (err) {
        console.error(err);
        if (mine === turn) state.textContent = t.exportFailed;
      }
    }, 300);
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
  send.addEventListener('click', () => navigator.share({ files, text: address }).catch((err) => {
    if (err.name !== 'AbortError') state.textContent = t.exportFailed;
  }));
  copy.addEventListener('click', async () => {
    const lines = (kural ? [kural] : kurals).map(k => `${linesOf(k).join('\n')}\n(${t.kural} ${k.number})`).join('\n\n');
    state.textContent = await navigator.clipboard.writeText(`${lines}\n${nameOf(chapter)}\n${address}`).then(() => t.copied, () => t.copyFailed);
  });
  dialog.addEventListener('close', () => { turn++; clearTimeout(timer); dialog.remove(); });
  // Beside the wallpaper, as outside a window, a press closes
  dialog.addEventListener('click', ({ target }) => { if (target === dialog || target.matches('.preview')) dialog.close(); });
  dialog.showModal();
  dialog.querySelector('.sizes :checked').parentElement.scrollIntoView({ inline: 'center', block: 'nearest' });
  prepare();
}

// Without a number, a random kural. /wallpaper/adhikaram/N shows a whole chapter
async function wallpaperPage(param, chapterParam, part) {
  const ten = param === 'adhikaram';
  if (ten ? !inRange(chapterParam || '', TOTAL / PER_CHAPTER) : param && !inRange(param, TOTAL)) return missingPage(ten ? t.badAdhikaram : t.badNumber);
  const number = param ? +param : Math.floor(Math.random() * TOTAL) + 1;
  if (!param) history.replaceState(null, '', `/wallpaper/${number}`);
  const kurals = chapters.get(ten ? +chapterParam : chapterOf(number));
  const subject = ten ? { kurals } : { kurals, kural: kurals.find(k => k.number === number), part };
  await worksSoon(subject);
  return {
    title: ten ? nameOf(kurals[0].chapter) : `${t.kural} ${number}`,
    layout: 'filled',
    html: viewHtml(subject, true),
    ready() { wireView(subject); }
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
  dayShown = null;
  const { pathname, search } = location;
  const [, name, param, detail] = pathname.split('/');
  const params = new URLSearchParams(search);
  let page;
  try {
    if (!divisions) await loadBook();
    page = await (
      name === 'kural' ? kuralPage(param, readPart(params)) :
      name === 'adhikaram' ? adhikaramPage(param) :
      name === 'search' ? searchPage(params) :
      name === 'wallpaper' ? wallpaperPage(param, detail, readPart(params)) : homePage());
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
  document.body.insertAdjacentHTML('beforeend', `<svg class="sr" aria-hidden="true">${greys.map(greyFilter).join('')}</svg><div class="workshop" aria-hidden="true"></div>`);
  const other = language === 'en' ? ['ta', 'தமிழ்', 'த'] : ['en', 'English', 'EN'];
  document.querySelector('.top').innerHTML = `<a class="name" href="/">${t.siteName}</a>
    <p class="starting">${t.starting}</p>
    <form class="search with-api" role="search" action="/search">
      <input type="search" name="q" maxlength="100" autocomplete="off" aria-label="${t.searchLabel}" placeholder="${t.searchPlaceholder}">
      <button title="${t.searchButton}" aria-label="${t.searchButton}">${icons.search}</button></form>
    <div class="choices">
      <button type="button" class="language" lang="${other[0]}" title="${other[1]}" aria-label="${other[1]}">${icons.globe}<span aria-hidden="true">${other[2]}</span></button>
      <label class="theme" title="${t.theme}">${icons.theme}<select aria-label="${t.theme}">${themes.map(id => `<option value="${id}"${id === chosenTheme() ? ' selected' : ''}>${t.themes[id]}</option>`).join('')}</select></label>
    </div>
    <p class="hint" role="alert"></p>`;
  document.querySelector('.foot').innerHTML = `<a href="/">${t.home}</a><a href="/wallpaper">${t.wallpaper}</a><a href="${API}/api-docs/">${t.api}</a>
    <button type="button" data-install hidden>${t.install}</button>
    <p>${t.sources} <a href="https://ta.wikisource.org/wiki/திருக்குறள்_பரிமேலழகர்_உரை">${t.wikisource}</a>, <a href="https://www.projectmadurai.org/">Project Madurai</a></p>`;

  showTheme();
  document.querySelector('.theme').addEventListener('change', (event) => {
    localStorage.setItem('theme', event.target.value);
    showTheme();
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
  if (event.metaKey || event.ctrlKey || event.altKey || event.target.matches('input, select') || document.querySelector('dialog[open]')) return;
  const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
  if (rel) main.querySelector(`.controls a[rel="${rel}"]`)?.click();
});

// Escape closes the settings, or else the filled view. So does clicking outside the settings
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  const settings = document.querySelector('.settings[open]');
  if (settings) {
    settings.open = false;
    settings.querySelector('summary').focus();
  } else main.querySelector('[data-close]')?.click();
});
document.addEventListener('pointerdown', ({ target }) => {
  const settings = document.querySelector('.settings[open]');
  if (settings && !settings.contains(target)) settings.open = false;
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
