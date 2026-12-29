// Calm sounds for autoplay, made here and not from recordings, so they need no files, no licence and no internet.
// Each is a loop without a seam: whatever rings on past its end goes on at its start
const RATE = 22050;

// The same numbers every time, so a sound is always the same
const randomFrom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
};

// Adds a tone that begins at once and dies away. swell: the seconds until it is loudest
function ring(loop, at, { pitch, loudness, fade, swell = 0.004, seconds, rise = 0 }) {
  const start = Math.round(at * RATE), length = Math.round(seconds * RATE);
  let phase = 0;
  for (let i = 0; i < length; i++) {
    const time = i / RATE, left = 1 - i / length;
    phase += 2 * Math.PI * (pitch + rise * time) / RATE;
    loop[(start + i) % loop.length] += Math.sin(phase) * loudness * Math.min(1, time / swell) * Math.exp(-time / fade) * Math.min(1, left * 12);
  }
}

// Noise with the high sounds taken out above a pitch. The filter goes round twice, so its end fits its beginning
function hush(length, pitch, random) {
  const noise = Float32Array.from({ length }, () => random() * 2 - 1), out = new Float32Array(length);
  const share = 1 - Math.exp(-2 * Math.PI * pitch / RATE);
  let last = 0;
  for (let i = 0; i < length * 2; i++) out[i % length] = last += share * (noise[i % length] - last);
  return out;
}

const makers = {
  // Four strings one after another. Their high tones come a little after the low ones, which gives the tanpura its buzz
  tanpura() {
    const loop = new Float32Array(RATE * 6.4);
    for (const [at, pitch, loudness] of [[0, 103.8, 0.8], [1.5, 138.6, 0.75], [2.8, 138.9, 0.75], [4.1, 69.3, 1]]) {
      for (let tone = 1; tone <= 30 && tone * pitch < 4200; tone++) {
        ring(loop, at, { pitch: pitch * tone, loudness: loudness / tone ** 0.95, fade: 3.2 / (1 + tone * 0.09), swell: 0.02 + tone * 0.022, seconds: 6 });
      }
    }
    return loop;
  },
  rain() {
    const random = randomFrom(7), length = RATE * 12;
    const all = hush(length, 5200, random), low = hush(length, 420, random), deep = hush(length, 160, random);
    const loop = all.map((value, i) => (value - low[i]) * 0.5 + deep[i] * 1.1);
    for (let drop = 0; drop < 420; drop++) ring(loop, random() * 12, { pitch: 1100 + random() * 2600, loudness: 0.02 + random() ** 3 * 0.12, fade: 0.008 + random() * 0.014, swell: 0.001, seconds: 0.08 });
    return loop;
  },
  stream() {
    const random = randomFrom(3), length = RATE * 12;
    const water = hush(length, 900, random), low = hush(length, 220, random);
    // Its waves fit into the loop a whole number of times
    const wave = (i, times, start) => Math.sin(2 * Math.PI * (times * i / length + start));
    const loop = water.map((value, i) => (value - low[i] * 0.6) * (1 + 0.22 * wave(i, 3, 0.1) + 0.16 * wave(i, 7, 0.4) + 0.12 * wave(i, 13, 0.7)));
    for (let bubble = 0; bubble < 260; bubble++) {
      const pitch = 320 + random() * 620;
      ring(loop, random() * 12, { pitch, rise: pitch * (2 + random() * 5), loudness: 0.03 + random() ** 2 * 0.13, fade: 0.03 + random() * 0.04, swell: 0.008, seconds: 0.16 });
    }
    return loop;
  },
  // A temple bell every 14 seconds
  bell() {
    const loop = new Float32Array(RATE * 14);
    for (const [ratio, loudness, fade] of [[0.5, 0.5, 5], [1, 1, 4.2], [1.004, 0.5, 4], [1.19, 0.45, 3], [1.5, 0.3, 2.2], [2, 0.5, 2.4], [2.52, 0.22, 1.4], [3.01, 0.18, 1], [4.17, 0.1, 0.6]]) {
      ring(loop, 0.4, { pitch: 294 * ratio, loudness, fade, swell: 0.006, seconds: 13 });
    }
    return loop;
  }
};
export const soundNames = ['tanpura', 'rain', 'stream', 'bell', 'none'];

// One is as loud as another, and none is so loud that it crackles
const LOUDNESS = { tanpura: 0.13, rain: 0.09, stream: 0.09, bell: 0.1 };
export function soundOf(name) {
  const loop = makers[name]();
  let sum = 0, peak = 0;
  for (const value of loop) {
    sum += value * value;
    peak = Math.max(peak, Math.abs(value));
  }
  const scale = Math.min(LOUDNESS[name] / Math.sqrt(sum / loop.length), 0.95 / peak);
  return loop.map(value => value * scale);
}

/* ---------- Playing ---------- */

let context, gain, source;
const buffers = new Map();
const volumeOf = (level) => level ** 2; // the ear hears it so

// Browsers allow a sound only straight after a press, so this is called from one, before anything else is awaited
export function startSound(name, level) {
  stopSound(0);
  if (name === 'none') return;
  if (navigator.audioSession) navigator.audioSession.type = 'playback'; // on an iPhone, also with the ringer off
  context ??= new AudioContext();
  context.resume();
  if (!buffers.has(name)) {
    const loop = soundOf(name), buffer = context.createBuffer(1, loop.length, RATE);
    buffer.copyToChannel(loop, 0);
    buffers.set(name, buffer);
  }
  gain = context.createGain();
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(volumeOf(level), context.currentTime + 2.5);
  source = Object.assign(context.createBufferSource(), { buffer: buffers.get(name), loop: true });
  source.connect(gain).connect(context.destination);
  source.start();
}
function slide(level, seconds) {
  if (!gain) return;
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(level, now + seconds);
}
export const setVolume = (level) => slide(volumeOf(level), 0.2);
export const pauseSound = () => context?.suspend();
export const resumeSound = () => context?.resume();
export function stopSound(seconds = 1) {
  if (!source) return;
  slide(0, seconds);
  source.stop(context.currentTime + seconds + 0.05);
  context.resume(); // a paused one would never end
  source = gain = null;
}
