// Autoplay: one kural after another fills the screen, with a calm sound. app.js draws the kurals
import { fetchMusic, pauseSound, resumeSound, setVolume, soundNames, startSound, stopSound } from './sounds.js';

const TOTAL = 1330, PER_CHAPTER = 10;
const FADE = 8; // the seconds in which the sound dies away at the end

// What can be chosen, the usual one first
const options = {
  order: ['next', 'random', 'chapter'],
  stay: ['30', '15', '60'],
  sound: soundNames,
  move: ['gentle', 'still'],
  until: ['30', '15', '60', '0']
};
const inOrder = { ...options, stay: ['15', '30', '60'], until: ['15', '30', '60', '0'] };
function chosenPlay() {
  const saved = new URLSearchParams(localStorage.getItem('play') || '');
  const chosen = Object.fromEntries(Object.entries(options).map(([name, ids]) => [name, ids.find(id => id === saved.get(name)) || ids[0]]));
  const volume = Number(saved.get('volume') ?? 0.6);
  return { ...chosen, volume: volume >= 0 && volume <= 1 ? volume : 0.6 };
}
const keep = (chosen) => localStorage.setItem('play', new URLSearchParams(chosen));

export function followerOf(number, order, random = Math.random) {
  if (order === 'random') return (number + Math.floor(random() * (TOTAL - 1))) % TOTAL + 1; // never the same again
  if (order === 'chapter') return number % PER_CHAPTER ? number + 1 : number - PER_CHAPTER + 1;
  return number % TOTAL + 1;
}

// Asks how to play. begin(chosen) is called straight from the press, as the sound needs one
export function askPlay({ t, icons, holder, begin }) {
  fetchMusic();
  const chosen = chosenPlay(), dialog = document.createElement('dialog');
  dialog.className = 'sheet asking';
  dialog.setAttribute('aria-labelledby', 'asking');
  dialog.innerHTML = `<form method="dialog"><header><h2 id="asking">${t.autoplay}</h2><button class="icon" title="${t.close}" aria-label="${t.close}">${icons.close}</button></header>
    ${Object.keys(options).map(name => `<fieldset class="choice"><legend>${t.play[name]}</legend>${inOrder[name].map(id =>
      `<label class="pill"><input type="radio" name="${name}" value="${id}"${id === chosen[name] ? ' checked' : ''}><span>${t.play[`${name}s`][id]}</span></label>`).join('')}</fieldset>`).join('')}
    <button type="button" class="act main" data-start>${icons.play}<span>${t.play.start}</span></button></form>`;
  holder.append(dialog);
  const form = dialog.querySelector('form');
  dialog.querySelector('[data-start]').addEventListener('click', () => {
    const now = { ...chosen, ...Object.fromEntries(new FormData(form)) };
    keep(now);
    startSound(now.sound, now.volume);
    dialog.close();
    begin(now);
  });
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); });
  dialog.showModal();
}

export const playHtml = ({ t, icons, chosen, full }) => {
  const button = (name, icon, label) => `<button type="button" class="act" data-play="${name}" title="${label}" aria-label="${label}">${icons[icon]}</button>`;
  return `<div class="passing" aria-hidden="true"><i></i></div><div class="playbar">
    ${button('back', 'prev', t.previousKural)}${button('pause', 'pause', t.play.pause)}${button('on', 'next', t.nextKural)}
    ${chosen.sound === 'none' ? '' : `<label class="volume">${icons.sound}<input type="range" min="0" max="1" step="0.05" value="${chosen.volume}" aria-label="${t.play.volume}"></label>`}
    ${full}<button type="button" class="act main" data-play="stop">${icons.stop}<span>${t.play.stop}</span></button></div>`;
};

// root holds playHtml(). show(number) puts a kural over the last one and gives its element; ready(number) gets one before its
// turn; end(number) is called when it is over. Returns { stop, toggle, turn }
export function startPlay({ root, number, chosen, t, icons, show, ready, end }) {
  const line = root.querySelector('.passing'), pause = root.querySelector('[data-play="pause"]');
  const before = [], stay = chosen.stay * 1000;
  let current = number, ahead, shown, timer, began, left, paused = false, over = false, turns = 0, lock;

  const run = () => {
    began = performance.now();
    timer = setTimeout(() => turn(1), left);
  };
  async function goTo(next) {
    const mine = ++turns;
    clearTimeout(timer);
    left = began = 0;
    const made = await show(next);
    if (mine !== turns || over) return made.remove();
    const last = shown;
    [current, shown] = [next, made];
    if (last) setTimeout(() => last.remove(), 1800); // once the new one covers it
    ahead = followerOf(current, chosen.order);
    ready(ahead);
    line.innerHTML = `<i style="animation-duration:${stay}ms"></i>`;
    left = stay;
    if (!paused) run();
  }
  function turn(by) {
    if (by < 0 && !before.length) return goTo(chosen.order === 'chapter' && current % PER_CHAPTER === 1 ? current + PER_CHAPTER - 1 : (current + TOTAL - 2) % TOTAL + 1);
    if (by < 0) return goTo(before.pop());
    before.push(current);
    return goTo(ahead ?? followerOf(current, chosen.order));
  }
  function toggle() {
    paused = !paused;
    root.classList.toggle('paused', paused);
    pause.innerHTML = icons[paused ? 'play' : 'pause'];
    pause.title = pause.ariaLabel = paused ? t.play.resume : t.play.pause;
    if (paused) {
      clearTimeout(timer);
      if (began) left -= performance.now() - began;
      began = 0;
      pauseSound();
    } else {
      if (left) run(); // or else the kural is still on its way
      resumeSound();
    }
  }
  // Without this the screen would go dark after a while. Another tab takes it away
  const stayAwake = async () => {
    if (!over && !document.hidden) lock = await navigator.wakeLock?.request('screen').catch(() => {});
    if (over) lock?.release();
  };
  document.addEventListener('visibilitychange', stayAwake);
  stayAwake();

  const minutes = +chosen.until;
  const enough = minutes && setTimeout(() => {
    stopSound(FADE);
    setTimeout(() => stop(), FADE * 1000);
  }, minutes * 60000 - FADE * 1000);
  // silent: another page is already on its way
  function stop(silent = false) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    clearTimeout(enough);
    document.removeEventListener('visibilitychange', stayAwake);
    lock?.release();
    stopSound();
    if (!silent) end(current);
  }

  root.addEventListener('click', ({ target }) => {
    const what = target.closest('[data-play]')?.dataset.play;
    ({ back: () => turn(-1), on: () => turn(1), pause: toggle, stop: () => stop() })[what]?.();
  });
  root.querySelector('.volume input')?.addEventListener('input', ({ target }) => {
    setVolume(+target.value);
    keep({ ...chosenPlay(), volume: target.value });
  });
  goTo(number);
  return { stop, toggle, turn };
}
