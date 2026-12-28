// The wallpaper art, drawn as SVG. Each entry has an id (also its data-bg in
// wallpaper.css, which places it and has the colour sets) and draw(), which returns the artwork.
// Names are in messages/ta.json under "backgrounds".

const n1 = (value) => value.toFixed(1);
const n2 = (value) => value.toFixed(2);
const range = (count) => Array.from({ length: count }, (_, i) => i);
const svg = (className, viewBox, content) =>
  `<svg class="${className}" viewBox="${viewBox}" aria-hidden="true">${content}</svg>`;

/* ---------- Mandalas: rings around 0,0 with an outer radius near 100 ---------- */

const around = (count, shape, offset = 0) =>
  range(count).map(i => `<g transform="rotate(${n1((i + offset) * 360 / count)})">${shape}</g>`).join('');
const ring = (r, width = 0.6) => `<circle r="${r}" stroke-width="${width}"/>`;
const bead = (r, size) => `<circle cy="${-r}" r="${size}" class="solid"/>`;
const petal = (from, to, w) => {
  const h = to - from;
  const [low, high] = [-(from + h * 0.3), -(from + h * 0.72)].map(n1);
  return `<path d="M0 ${-from}C${-w} ${low} ${n1(-w * 0.8)} ${high} 0 ${-to}C${n1(w * 0.8)} ${high} ${w} ${low} 0 ${-from}Z"/>`;
};
const diamond = (r, w, h) => `<path d="M0 ${n1(-r - h)}L${w} ${-r}L0 ${n1(-r + h)}L${-w} ${-r}Z"/>`;
const bar = (from, to) => `<path d="M0 ${-from}V${-to}"/>`;
const curl = (r, s) => `<path d="M0 ${-r}c${-s} ${-s} ${-s * 1.6} ${-s * 2.6} 0 ${-s * 3}c${s * 1.3} 0 ${s * 1.2} ${s * 1.7} ${s * 0.1} ${s * 1.6}"/>`;

// Fine, dense line work, as in henna patterns
const hennaMandala = (className) => svg(`mandala ${className}`, '-100 -100 200 200',
  around(24, petal(2, 22, 4)) + around(24, petal(8, 24, 2.4), 0.5) + ring(25) + ring(27) +
  around(36, bead(29.5, 0.9)) + ring(32) + around(24, petal(32, 42, 4.4)) + around(24, petal(34, 39, 1.8)) +
  around(24, diamond(41, 1.4, 2.2), 0.5) + ring(43.5) + around(72, bar(43.5, 48)) + ring(48) +
  around(18, petal(48, 60, 8)) + around(18, petal(50, 57, 4)) + around(18, diamond(57.5, 2, 3), 0.5) +
  ring(61.5) + around(60, bead(63.5, 0.7)) + ring(65.5) + ring(67) +
  `<g class="faint">${around(18, petal(67, 86, 11))}${around(18, petal(70, 81, 5.5))}${around(18, diamond(75, 1.6, 2.6))}
    ${around(18, petal(74, 95, 7), 0.5)}${around(18, curl(86, 3.2))}${around(18, bead(99, 1.2), 0.5)}</g>`);

// Bold gold work, as on a wedding card
const goldMandala = (className) => svg(`mandala ${className}`, '-100 -100 200 200',
  ring(4, 1.2) + around(12, petal(5, 30, 7)) + around(12, petal(5, 40, 9), 0.5) + around(12, petal(14, 28, 3)) +
  around(12, diamond(41, 4, 6)) + around(12, diamond(41, 1.8, 2.8)) + around(12, bead(47, 1.1), 0.5) +
  ring(51, 1.4) + ring(54, 0.6) + around(24, bead(57, 1.3)) + around(24, bar(56, 58), 0.5) + ring(60, 0.6) + ring(62.5, 1.4) +
  around(20, petal(63, 90, 9.5)) + around(20, petal(66, 84, 5.5)) + around(20, diamond(75, 1.6, 3.4)) +
  around(20, petal(70, 98, 7), 0.5) + around(20, bead(88, 0.8), 0.5) + around(20, bead(94, 0.8)));

// An eight-petalled flower with sprigs, as in a floor kolam
const sprig = (from, to) => {
  const h = to - from;
  const leaf = (y, side) => `<path d="M0 ${n1(-from - h * y)}q${side * 1} ${n1(-h * 0.16)} ${side * h * 0.2} ${n1(-h * 0.2)}"/><circle class="solid" cx="${n1(side * h * 0.22)}" cy="${n1(-from - h * (y + 0.24))}" r="1.1"/>`;
  return bar(from, to) + leaf(0.35, 1) + leaf(0.35, -1) + leaf(0.6, 1) + leaf(0.6, -1) + bead(to + 1, 1.4);
};
const flowerMandala = (className) => svg(`mandala ${className}`, '-100 -100 200 200',
  `<g class="faint">${around(8, petal(40, 92, 24), 0.5)}${around(8, curl(66, 5), 0.5)}${around(8, bead(80, 1.6), 0.5)}</g>
  <g class="ground">${around(8, petal(28, 99, 34))}</g>${around(8, petal(32, 91, 27))}${around(8, bead(80, 3))}${around(8, sprig(56, 72))}
  <g class="ground">${around(8, petal(24, 62, 21))}</g>${around(8, petal(28, 56, 15))}
  <g class="ground">${ring(33, 1.6)}</g>${ring(29, 0.8)}${ring(27, 1.6)}${around(8, sprig(3, 21))}`);

/* ---------- Lotuses ---------- */

// A petal standing on 0,0. The veins repeat its outline, narrower each time
const lotusPetal = (length, w, angle, tone) => {
  const side = (k) => `C${n1(-w * k)} ${n1(-length * 0.28)} ${n1(-w * 0.85 * k)} ${n1(-length * 0.72)} 0 ${-length}`;
  const back = (k) => `C${n1(w * 0.85 * k)} ${n1(-length * 0.72)} ${n1(w * k)} ${n1(-length * 0.28)} 0 0`;
  return `<g transform="rotate(${angle})"><path class="${tone}" d="M0 0${side(1)}${back(1)}Z"/>
    <path class="vein" d="M0 0${side(0.62)}M0 0${side(0.25)}M0 ${-length}${back(0.62)}M0 ${-length}${back(0.25)}"/></g>`;
};
const lotus = (x, y, scale, turn = 0) => `<g class="lotus" transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">
  ${[-34, 34, -12, 12].map(a => lotusPetal(100, 22, a, 'deep')).join('')}
  ${[-86, 86].map(a => lotusPetal(84, 19, a, 'pale')).join('')}
  ${[-62, 62, -44, 44].map(a => lotusPetal(92, 23, a, 'mid')).join('')}
  ${[-24, 24, 0].map(a => lotusPetal(90, 25, a, 'pale')).join('')}</g>`;
const bud = (x, y, scale, turn) => `<g class="lotus" transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">
  ${lotusPetal(74, 24, -9, 'mid')}${lotusPetal(74, 24, 9, 'mid')}${lotusPetal(78, 20, 0, 'pale')}
  <path class="stem-fill" d="M0 6C-16 0-20-14-19-26-10-20-6-14-4-9-3-18-1-24 0-30 1-24 3-18 4-9 6-14 10-20 19-26 20-14 16 0 0 6Z"/></g>`;

const leaf = (x, y, scale, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">
  <path class="leaf" d="M-100 10C-110-25-75-48-45-42-25-60 10-62 30-48 60-55 95-30 100 5 104 30 80 45 55 40 30 62-10 60-30 44-60 52-92 40-100 10Z"/>
  <path class="leaf-vein" d="M5 14Q-40-8-84-14M5 14Q-20-20-48-36M5 14Q0-24-6-50M5 14Q25-16 38-42M5 14Q45-6 74-32M5 14Q50 8 92 0M-38 -8Q-52-20-66-24M-22-14Q-24-28-30-40M42-4Q60-10 84-16"/>
  <path class="leaf-under" d="M-100 10C-92 40-60 52-30 44-10 60 30 62 55 40 80 45 104 30 100 5 90 24 70 28 52 25 25 42-12 42-32 29-60 37-88 27-100 10Z"/>
  <path class="leaf-vein" d="M-32 29Q-34 38-30 44M12 40Q14 50 12 55M52 25Q58 34 55 40"/></g>`;

const stem = (d) => `<path class="stem-edge" d="${d}"/><path class="stem" d="${d}"/>`;

const pond = () => svg('pond', '0 0 600 600', `
  <defs>
    <linearGradient id="petal-pale" x2="0" y2="1"><stop class="t1"/><stop class="t2" offset="1"/></linearGradient>
    <linearGradient id="petal-mid" x2="0" y2="1"><stop class="t3"/><stop class="t4" offset="1"/></linearGradient>
    <linearGradient id="leaf-fill" x2="1" y2="1"><stop class="t5"/><stop class="t6" offset=".55"/><stop class="t7" offset="1"/></linearGradient>
  </defs>
  ${stem('M560 610C585 470 580 380 540 300')}${stem('M425 610C440 480 420 330 408 190')}
  ${leaf(500, 290, 1.35, -9)}${stem('M408 190C416 300 424 420 420 610')}
  ${lotus(408, 194, 1.35, -3)}
  ${stem('M232 610C228 520 246 440 268 392')}${bud(270, 386, 0.95, 17)}
  ${leaf(262, 520, 1.3, 7)}
  ${stem('M476 610C492 560 500 520 512 482')}${bud(514, 476, 0.8, 6)}`);

/* ---------- Paint ---------- */

// Drops of colour, always in the same places: x, y and radius out of 100
const drops = (className, places) => svg(`drops ${className}`, '0 0 100 100',
  places.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join(''));
const wash = (className) => svg(`wash ${className}`, '0 0 200 200', `
  <filter id="${className}-edge" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="8"/>
    <feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="7"/></filter>
  <g filter="url(#${className}-edge)"><ellipse cx="100" cy="100" rx="78" ry="62"/><ellipse cx="80" cy="85" rx="44" ry="36"/></g>`);
const mist = (className) => svg(`mist ${className}`, '0 0 300 130',
  range(2).map(i => `<path transform="translate(${i * 9} 0)" d="M150 4H215C262 4 262 34 215 36H70C22 38 22 72 70 74H175C222 76 222 108 180 114"/>`).join(''));

const speckles = [[8, 12, .5], [14, 20, .9], [19, 9, .35], [24, 26, .5], [31, 14, .4], [37, 21, .7], [6, 33, .4], [45, 8, .35], [52, 15, .5],
  [61, 6, .4], [11, 47, .8], [17, 55, .4], [70, 12, .6], [78, 22, .4], [86, 9, .8], [92, 27, .5], [88, 38, .9], [95, 46, .4], [81, 33, .35], [3, 62, .6]];
const lowSpeckles = [[4, 78, .9], [9, 90, .5], [15, 84, .4], [22, 95, 1], [28, 88, .4], [34, 93, .6], [41, 97, .9], [47, 86, .4],
  [58, 50, .8], [62, 44, .4], [69, 47, .5], [55, 56, .35], [73, 41, .4]];

// Rings of lotus petals with a dot at each tip, as in a kolam, around a sun of radius 240
function lotusKolam() {
  const petals = 16;
  const half = Math.PI / petals;
  const at = (radius, angle) => `${(radius * Math.sin(angle)).toFixed(1)} ${(-radius * Math.cos(angle)).toFixed(1)}`;
  let lines = '', dots = '';
  for (let ring = 0, r = 262; ring < 8; ring++, r *= 1.3) {
    const tip = r * 1.42;
    for (let i = 0; i < petals; i++) {
      const a = (i * 2 + ring % 2) * half;
      const petal = (inset) => `M${at(r, a - half * inset)}Q${at(r * 1.24, a - half * 1.25 * inset)} ${at(r + (tip - r) * inset, a)}Q${at(r * 1.24, a + half * 1.25 * inset)} ${at(r, a + half * inset)}`;
      lines += petal(1) + petal(0.62);
      dots += `<circle r="${(r * 0.014).toFixed(1)}" transform="translate(${at(tip * 1.035, a)})"/>`;
    }
  }
  return `<svg class="kolam" viewBox="-240 -240 480 480" aria-hidden="true"><circle class="sun" r="240"/><path d="${lines}"/>${dots}</svg>`;
}

// Valluvar seated on a stone slab, writing on a palm leaf with a stylus
function valluvar() {
  const limb = (d, width) => `<path class="edge" stroke-width="${width}" d="${d}"/><path class="limb" stroke-width="${width - 5}" d="${d}"/>`;
  const mirrored = (d) => `<path d="${d}"/><path transform="scale(-1 1)" d="${d}"/>`;
  const petals = Array.from({ length: 13 }, (_, i) => `<path class="cloth" d="M${i * 32 - 208} 200q16 34 32 0z"/>`).join('');
  return `<svg class="valluvar" viewBox="-240 -240 480 480" aria-hidden="true">
    <path class="cloth" d="M-222 184H222V201H-222Z"/><path class="ink" d="M-210 201H210V232H-210Z"/>${petals}
    <path class="skin" d="M-24 -76C-30 -58 -62 -56 -88 -44C-104 -34 -92 10 -76 44C-66 70 -62 92 -64 124H64C62 92 66 70 76 44C92 10 104 -34 88 -44C62 -56 30 -58 24 -76Z"/>
    <path class="cloth" d="M44 -57C62 -54 78 -50 90 -43C86 -4 40 60 -62 112L-68 74C-10 40 34 0 44 -57Z"/>
    <g class="fold"><path d="M58 -52C50 2 2 52 -64 86"/><path d="M74 -48C68 4 20 58 -63 98"/></g>
    <path class="cloth" d="M-62 104C-120 100 -190 128 -204 158C-212 182 -188 186 -150 186H150C188 186 212 182 204 158C190 128 120 100 62 104C30 114 -30 114 -62 104Z"/>
    <g class="fold">${mirrored('M-66 112C-110 116 -160 134 -188 164')}${mirrored('M-54 116C-90 126 -130 144 -152 176')}${mirrored('M-36 118C-54 132 -76 148 -84 160')}
      <path d="M0 118C-4 134 4 146 0 158M-14 118C-20 132 -14 146 -18 156M14 118C20 132 14 146 18 156"/></g>
    <path class="skin" d="M-96 184C-98 168 -72 158 -40 162C-14 165 6 172 8 184Z"/><path class="skin" d="M96 184C98 168 72 158 40 162C22 164 6 172 8 184Z"/>
    ${limb('M-88 -24C-106 10 -114 40 -112 66C-92 80 -64 74 -36 62', 33)}${limb('M88 -24C106 10 114 44 110 74C92 92 66 92 44 86', 33)}
    <g transform="rotate(-7 10 78)"><path class="leaf" d="M-74 66H92L98 72V88L92 94H-74L-80 88V72Z"/>
      <path class="script" d="M-66 74H40M54 74H86M-66 80H28M54 80H86M-66 86H8M54 86H86"/><circle class="ink" cx="47" cy="80" r="3"/></g>
    <path class="skin" d="M62 100C46 104 30 100 24 92C22 86 30 84 38 87L62 84Z"/>
    <path class="stylus" d="M-6 75L-46 14"/><circle class="ink" cx="-47" cy="12" r="5"/>
    <path class="skin" d="M-44 46C-32 40 -22 42 -16 50C-12 56 -14 62 -20 62C-16 66 -20 72 -28 71C-36 74 -44 74 -50 72Z"/><path class="line" d="M-20 62C-26 62 -30 60 -34 58"/>
    <path class="ink" d="M-20 -180C-34 -192 -30 -224 0 -226C30 -224 34 -192 20 -180Z"/><path class="shine" d="M-14 -190C-20 -202 -12 -214 0 -216M12 -190C18 -200 14 -210 8 -214"/>
    <path class="ink" d="M-47 -112C-58 -164 -34 -186 0 -186C34 -186 58 -164 47 -112Z"/><path class="cloth" d="M-19 -188Q0 -181 19 -188V-179Q0 -172 -19 -179Z"/>
    <g class="shine">${mirrored('M-10 -172C-28 -168 -42 -152 -44 -130')}${mirrored('M-4 -168C-20 -164 -34 -154 -38 -142')}</g>
    ${['', 'transform="scale(-1 1)"'].map(side => `<path class="skin" ${side} d="M-37 -130C-48 -138 -54 -124 -48 -112C-46 -102 -48 -90 -43 -88C-37 -88 -36 -100 -36 -110Z"/>`).join('')}
    <path class="skin" d="M-38 -134C-36 -156 -18 -164 0 -164C18 -164 36 -156 38 -134C39 -104 28 -80 0 -76C-28 -80 -39 -104 -38 -134Z"/>
    <path class="ink" d="M-39 -122C-36 -106 -28 -102 -20 -102C-14 -110 -6 -111 0 -107C6 -111 14 -110 20 -102C28 -102 36 -106 39 -122C48 -84 36 -34 0 -4C-36 -34 -48 -84 -39 -122Z"/>
    <path class="skin lips" d="M-9 -98Q0 -102 9 -98Q0 -90 -9 -98Z"/>
    <g class="shine">${mirrored('M-34 -98C-32 -70 -22 -46 -8 -28')}${mirrored('M-24 -92C-22 -70 -16 -54 -6 -42')}${mirrored('M-13 -86C-12 -72 -8 -62 -4 -56')}</g>
    <g class="line">${mirrored('M-28 -139Q-18 -146 -8 -140')}${mirrored('M-26 -128Q-18 -122 -9 -128')}<path d="M-4 -136C-3 -126 -8 -120 -6 -116Q0 -112 6 -116"/></g>
  </svg>`;
}

/* ---------- Arts with two drawings: .one, or .two in the second arrangement ---------- */

const place = (x, y, scale, content, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${content}</g>`;
const both = (shape) => shape + `<g transform="scale(-1 1)">${shape}</g>`;
const orb = () => svg('orb', '0 0 100 100', '<circle cx="50" cy="50" r="50"/>');
// Wide enough for any screen, as it keeps its shape
const land = () => svg('land', '0 0 6400 200', ['far', 'near'].map((name, i) =>
  `<path class="${name}" d="M${-i * 400} ${60 + i * 60}${range(6).map(() => `q300 ${-70 + i * 30} 640 0t640 0`).join('')}V200H${-i * 400}Z"/>`).join(''));

// A kolam: one line looping round every dot. rows says how many dots each row has. Neighbouring
// loops cross half way, except where apart() keeps them separate
function pulliKolam(className, rows, apart = () => false) {
  const across = Math.max(...rows), left = (across - 1) / 2, up = (rows.length - 1) / 2;
  const has = (x, y) => Math.abs(y) <= up && Math.abs(x) <= (rows[y + up] - 1) / 2;
  const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const crosses = (x, y, [dx, dy]) => has(x + dx, y + dy) && !apart(x + dx / 2, y + dy / 2);
  let line = '', dots = '';
  for (let y = -up; y <= up; y++) for (let x = -left; x <= left; x++) {
    if (!has(x, y)) continue;
    dots += `<circle class="solid" cx="${x * 40}" cy="${y * 40}" r="2.6"/>`;
    // A quarter of the loop, from the middle of one side to the next
    sides.forEach((from, i) => {
      const to = sides[(i + 1) % 4], open = [crosses(x, y, from), crosses(x, y, to)];
      const diagonal = [to[0] - from[0], to[1] - from[1]];
      const reach = open.map(o => o ? 20 : 15.5);
      const start = from.map(v => v * reach[0]), end = to.map(v => v * reach[1]);
      const pull = (o, straight) => (o ? diagonal.map(v => v * 7) : straight.map(v => v * 9.5));
      const a = pull(open[0], to), b = pull(open[1], from.map(v => -v));
      const at = (p, move = [0, 0], sign = 1) => p.map((v, k) => n1(v + sign * move[k] + (k ? y : x) * 40)).join(' ');
      line += `M${at(start)}C${at(start, a)} ${at(end, b, -1)} ${at(end)}`;
    });
  }
  const [w, h] = [across * 40, rows.length * 40];
  return svg(`pulli ${className}`, `${-w / 2} ${-h / 2} ${w} ${h}`, `<path d="${line}"/>${dots}`);
}

// A temple tower standing on 0,0, about 300 wide and 470 high
function tower() {
  const TIERS = 7;
  const half = (i) => 124 - i * 11.5;
  let y = -86;
  let parts = `<path class="stone" d="M-150 0V-14H-140V-74H-150V-86H150V-74H140V-14H150V0Z"/>
    <path class="dark" d="M-24 0V-58Q0 -78 24 -58V0Z"/>${both('<path d="M44 -14V-74M62 -14V-74M100 -14V-74M118 -14V-74M70 -20V-50Q81 -66 92 -50V-20Z"/>')}`;
  for (const i of range(TIERS)) {
    const h = 44 - i * 2.6, w = half(i), top = half(i + 1) + 4;
    const niches = range(3).map(k => {
      const x = w * (0.3 + k * 0.25), a = h * 0.15, b = h * 0.52;
      return `<path class="dark" d="M${n1(x - 5)} ${n1(y - 9)}V${n1(y - b)}Q${n1(x)} ${n1(y - b - a)} ${n1(x + 5)} ${n1(y - b)}V${n1(y - 9)}Z"/>`;
    }).join('');
    const domes = range(4).map(k => `<path class="stone" d="M${n1(w * (0.16 + k * 0.25))} ${n1(y - h + 6)}q${n1(w * 0.075)} -13 ${n1(w * 0.15)} 0Z"/>`).join('');
    parts += `<path class="stone" d="M${-w} ${n1(y)}L${n1(-top)} ${n1(y - h)}H${n1(top)}L${w} ${n1(y)}Z"/>${both(niches)}
      <path class="dark" d="M-9 ${n1(y - 7)}V${n1(y - h * 0.56)}Q0 ${n1(y - h * 0.8)} 9 ${n1(y - h * 0.56)}V${n1(y - 7)}Z"/>
      ${both(domes)}<path class="stone" d="M${-w - 7} ${n1(y)}V${n1(y - 6)}H${w + 7}V${n1(y)}Z"/>`;
    y -= h;
  }
  const w = half(TIERS) + 4;
  const pot = (x) => `<path class="gold" d="M${n1(x - 2)} ${n1(y - 45)}C${n1(x - 8)} ${n1(y - 52)} ${n1(x - 5)} ${n1(y - 59)} ${n1(x)} ${n1(y - 70)}C${n1(x + 5)} ${n1(y - 59)} ${n1(x + 8)} ${n1(y - 52)} ${n1(x + 2)} ${n1(y - 45)}Z"/>`;
  return `${parts}${range(5).map(i => pot((i - 2) * w * 0.4)).join('')}
    <path class="stone" d="M${-w - 5} ${n1(y)}C${-w - 16} ${n1(y - 26)} ${-w} ${n1(y - 46)} ${n1(-w * 0.86)} ${n1(y - 50)}Q0 ${n1(y - 42)} ${n1(w * 0.86)} ${n1(y - 50)}C${w} ${n1(y - 46)} ${w + 16} ${n1(y - 26)} ${w + 5} ${n1(y)}Z"/>
    <path class="dark" d="M-11 ${n1(y - 4)}V${n1(y - 20)}Q0 ${n1(y - 36)} 11 ${n1(y - 20)}V${n1(y - 4)}Z"/>${both(`<path d="M${n1(w * 0.36)} ${n1(y - 4)}V${n1(y - 42)}M${n1(w * 0.68)} ${n1(y - 4)}V${n1(y - 44)}"/>`)}`;
}
const birds = (className) => svg(`birds ${className}`, '0 0 200 90', [[20, 50, 1], [62, 26, 1.3], [104, 52, .8], [140, 20, .9], [176, 44, .7]]
  .map(([x, y, k]) => place(x, y, k, '<path d="M-16 -5Q-7 -11 0 0Q7 -11 16 -5"/>')).join(''));

// A palmyra palm standing on 0,0: a straight trunk and stiff leaves like open fans
function palmyra(height, lean = 0) {
  const fan = (angle, size) => {
    const at = (r, a) => `${n1(r * Math.sin(a))} ${n1(-26 - r * Math.cos(a))}`;
    const points = range(13).map(i => at(i % 2 ? 56 : 38, (i - 6) * 0.17)).join('L');
    return place(0, -height, size, `<path d="M0 0V-26"/><path class="frond" d="M0 -26L${points}Z"/><path class="rib" d="${range(5).map(i => `M0 -26L${at(38, (i - 2) * 0.34)}`).join('')}"/>`, angle);
  };
  return `<g transform="skewX(${lean})"><path class="trunk" d="M-12 0Q-7 -20 -6 ${n1(-height * 0.4)}L-6 ${-height}H6L6 ${n1(-height * 0.4)}Q7 -20 12 0Z"/>
    <path class="rib" d="${range(Math.floor(height / 26) - 1).map(i => `M-6 ${-24 - i * 26}q6 5 12 0`).join('')}"/>
    ${[[-128, 0.9], [128, 0.9], [-84, 1.05], [84, 1.05], [-42, 1.12], [42, 1.12], [0, 1.15]].map(([angle, size]) => fan(angle, size)).join('')}
    ${[[-9, 6], [9, 6], [0, 16]].map(([x, y]) => `<circle class="fruit" cx="${x}" cy="${y - height}" r="8"/>`).join('')}</g>`;
}

/* ---------- Lamps ---------- */

const flame = (x, y, scale) => place(x, y, scale, '<path class="flame" d="M0 4C-13 -4 -9 -22 0 -42C9 -22 13 -4 0 4Z"/>');
// Light, as dots in rings
const shine = (x, y, radii, count) => `<g transform="translate(${x} ${y})">${radii.map((r, k) => range(count).map(i =>
  `<circle class="solid" cy="${-r}" r="${n1(2.6 - k * 0.5)}" transform="rotate(${n1((i + k / 2 - (count - 1) / 2) * 180 / count)})"/>`).join('')).join('')}</g>`;
// A brass lamp standing on 0,0, with five wicks
const brassLamp = () => shine(0, -318, [150, 168, 186], 19) +
  `<path class="brass" d="M-82 0V-10C-80 -24 -62 -28 -48 -36C-32 -46 -22 -58 -18 -74H18C22 -58 32 -46 48 -36C62 -28 80 -24 82 -10V0Z"/>
    ${[[-94, 18, 20], [-167, 14, 21], [-250, 14, 20]].map(([y, w, h]) => `<rect class="brass" x="${-w - 6}" y="${y}" width="${w * 2 + 12}" height="${h}" rx="10"/>`).join('')}
    <path class="brass" d="M-15 -94C-9 -112 -9 -128 -13 -146H13C9 -128 9 -112 15 -94ZM-13 -167C-9 -190 -9 -210 -13 -230H13C9 -210 9 -190 13 -167Z"/>
    <path class="brass" d="M-15 -250C-20 -262 -34 -268 -52 -272C-86 -278 -108 -288 -114 -304H114C108 -288 86 -278 52 -272C34 -268 20 -262 15 -250Z"/>
    <path d="M-82 -10H82M-48 -36H48M-92 -290H92"/>${range(7).map(i => `<circle class="solid" cx="${(i - 3) * 20}" cy="-281" r="2"/>`).join('')}
    <path class="brass" d="M-14 -304C-8 -318 -8 -330 -13 -340H13C8 -330 8 -318 14 -304ZM-12 -360C-8 -376 -12 -390 -8 -402C-6 -414 -3 -424 0 -436C3 -424 6 -414 8 -402C12 -390 8 -376 12 -360Z"/><rect class="brass" x="-20" y="-360" width="40" height="20" rx="10"/>
    ${[-108, -60, 60, 108].map(x => flame(x, -306, 1)).join('')}`;
const clayLamp = () => shine(0, -46, [52, 66], 9) + `<path class="clay" d="M-62 -26C-54 6 -30 18 0 18C30 18 54 6 62 -26Z"/><path d="M-57 -14H57"/>
  ${range(5).map(i => `<circle class="solid" cx="${(i - 2) * 18}" cy="-2" r="2.4"/>`).join('')}${flame(0, -28, 1.1)}`;

/* ---------- Line ornaments ---------- */

// Points a step apart along a curve, given as at(t) for t from 0 to 1, with the way it is heading
function along(at, step) {
  const points = [];
  let [px, py] = at(0), gone = step;
  for (let i = 1; i <= 600; i++) {
    const [x, y] = at(i / 600);
    gone += Math.hypot(x - px, y - py);
    if (gone >= step) {
      points.push({ x, y, angle: Math.atan2(y - py, x - px) * 180 / Math.PI });
      gone = 0;
    }
    [px, py] = [x, y];
  }
  return points;
}
const trace = (at, steps = 60) => `M${range(steps + 1).map(i => at(i / steps).map(n1).join(' ')).join('L')}`;
// Cubic curves joined end to end: the first point, then two handles and an end for each
const joined = (points) => (t) => {
  const count = (points.length - 1) / 3, i = Math.min(count - 1, Math.floor(t * count)), u = t * count - i, v = 1 - u;
  const [a, b, c, d] = points.slice(i * 3, i * 3 + 4);
  return [0, 1].map(k => a[k] * v ** 3 + 3 * b[k] * v * v * u + 3 * c[k] * v * u * u + d[k] * u ** 3);
};
const spiral = (from, to, start, turns) => (t) => {
  const r = from + (to - from) * t ** 0.6, a = start + turns * 2 * Math.PI * t;
  return [r * Math.cos(a), r * Math.sin(a)];
};

const blossom = (r, count = 8) => `<g class="petals">${around(count, petal(r * 0.3, r, r * 0.42), 0.5)}${around(count, petal(r * 0.25, r * 0.92, r * 0.36))}</g>
  <g class="hairs">${around(count, bar(r * 0.38, r * 0.62))}</g><circle class="heart" r="${n1(r * 0.3)}"/><circle class="solid" r="${n1(r * 0.12)}"/>${around(8, bead(r * 0.21, r * 0.035))}`;
const flameLeaf = '<path class="blade" d="M0 0C-15 -8 -19 -30 -3 -54C1 -42 15 -34 13 -16C12 -7 7 -2 0 0Z"/><path class="hairs" d="M0 -3C-4 -16 -5 -28 -2 -42M-2 -18L-9 -26M-1 -13L8 -21"/>';

// A mango, as on saris and in mehndi: a scalloped rim, a flower inside, and a tip that curls over
const mangoRim = joined([[0, 62], [-60, 62], [-78, 4], [-48, -38], [-28, -68], [4, -74], [24, -98], [42, -118], [80, -110], [78, -82], [76, -62], [50, -62], [52, -80],
  [50, -66], [36, -62], [38, -44], [42, -26], [58, -18], [56, 12], [54, 44], [30, 62], [0, 62]]);
function mango() {
  const inner = (k) => (t) => { const [x, y] = mangoRim(t); return [x * k, 8 + (y - 8) * k]; };
  const rim = along(mangoRim, 15.5).filter(p => !(p.x > 34 && p.y < -36));
  return `${rim.map(({ x, y, angle }) => place(n1(x), n1(y), 1, '<path class="scallop" d="M-9 0C-11 -15 11 -15 9 0Z"/><circle class="solid" cy="-16.5" r="1.7"/>', n1(angle))).join('')}
    <path class="body" d="${trace(mangoRim, 120)}Z"/><path d="${trace((t) => inner(0.86)(t * 0.45), 60)}M${trace((t) => inner(0.86)(0.75 + t * 0.25), 30).slice(1)}"/>
    ${place(-1, 20, 1, blossom(27))}
    <path d="M-2 -10C0 -34 18 -48 34 -70M4 -28C-8 -30 -16 -38 -14 -48C-4 -48 2 -40 4 -28M14 -44C26 -40 30 -34 28 -28M20 -53C10 -58 8 -66 12 -72C20 -70 24 -62 20 -53"/>
    ${[[-24, -28, 2], [-30, -14, 1.6], [34, -14, 2], [40, 0, 1.6], [58, -88, 2.4]].map(([x, y, r]) => `<circle class="solid" cx="${x}" cy="${y}" r="${r}"/>`).join('')}`;
}
// A tendril with dots down its side
function tendril() {
  const at = joined([[0, 0], [40, -50], [120, -20], [150, -70], [176, -116], [120, -150], [96, -112], [84, -86], [116, -72], [124, -96]]);
  return `<path d="${trace(at)}"/>${along(at, 11).slice(1, 24).map(({ x, y, angle }) => place(n1(x), n1(y), 1, '<circle class="solid" cy="-9" r="1.9"/>', n1(angle))).join('')}`;
}

// A flowering creeper as carved on temple walls: a stem in waves, with a scroll and a flower in each
function creeper(waves) {
  const L = 220, A = 92;
  const scroll = spiral(97, 24, Math.PI, 1.3);
  const leaves = along(scroll, 44).slice(3, 11).map(({ x, y, angle }, i) =>
    place(n1(x), n1(y), n1(0.72 - i * 0.03), flameLeaf, n1(angle + (i % 2 ? 38 : 142)))).join('');
  const unit = `${leaves}<path class="vine" d="${trace(scroll)}"/>${place(0, 4, 1, blossom(33))}${place(-104, 26, 0.8, flameLeaf, -42)}${place(64, -72, 0.8, flameLeaf, 48)}${place(-58, -78, 0.75, flameLeaf, -20)}`;
  const wave = (t) => [(t * waves - 0.5) * L, -A * Math.cos(t * waves * Math.PI - Math.PI / 2)];
  return `<defs><g id="scroll">${unit}</g></defs><path class="vine" d="${trace(wave, waves * 24)}"/>${range(waves).map(i =>
    `<use href="#scroll" transform="translate(${i * L} 0)${i % 2 ? ' scale(1 -1)' : ''}"/>`).join('')}`;
}

// An annam, the swan of old poems, looking left at a lotus. It stands on a line at 46
const annam = () => `<path class="feather" d="M128 -8C166 -14 186 -52 164 -82C150 -98 126 -88 132 -70C136 -60 148 -62 146 -72C156 -58 150 -36 122 -28Z"/><path class="feather" d="M116 14C172 18 212 -28 196 -72C192 -46 172 -10 126 -10Z"/>
  <path d="M128 4C160 0 184 -20 192 -46M130 -18C146 -24 156 -36 158 -50"/>
  <path class="body" d="M24 -84L46 -80C58 -72 60 -60 50 -44C32 -18 34 8 58 22C86 36 124 26 136 -4C140 -16 138 -30 130 -40C122 -24 106 -18 94 -24C78 -32 74 -46 82 -62C92 -84 86 -110 62 -112C46 -112 40 -100 42 -91Z"/>
  <path d="M42 -91L46 -80M56 -46C40 -22 42 0 60 12M66 -48C52 -26 50 -14 56 -4"/><circle class="solid" cx="59" cy="-96" r="3.2"/>
  <path class="petals-line" d="M64 8C54 -14 84 -26 124 -16C116 12 86 24 64 8ZM72 5C70 -8 88 -14 110 -10C102 6 84 14 72 5ZM80 2C82 -4 90 -7 98 -6"/>
  <path d="M46 -70C52 -64 62 -62 72 -66M50 -62C56 -56 66 -54 74 -58"/>${[-24, -4, 16].map(a => place(64, -110, 1, `${bar(0, 15)}${bead(18.5, 2.8)}`, a)).join('')}
  <path d="M78 28V44M94 28V44M66 46H84M86 46H104"/>`;
// The lotus on its stem before the annam, and water under them
const annamLotus = '<path d="M0 44C-6 20 6 0 0 -28"/><g class="petals"><path d="M0 -28C-26 -28 -34 -44 -32 -58C-18 -54 -6 -46 0 -28ZM0 -28C26 -28 34 -44 32 -58C18 -54 6 -46 0 -28ZM0 -28C-18 -40 -20 -58 -12 -72C-2 -62 4 -46 0 -28ZM0 -28C18 -40 20 -58 12 -72C2 -62 -4 -46 0 -28ZM0 -28C-10 -44 -10 -64 0 -80C10 -64 10 -44 0 -28Z"/></g><path class="blade" d="M-2 18C-14 6 -30 8 -36 18C-26 26 -12 28 -2 18Z"/>';
const water = (from, to) => `<path d="${[54, 62].map((y, i) => `M${from + i * 14} ${y}${range(Math.floor((to - from - i * 28) / 28)).map(() => 'q7 -5 14 0t14 0').join('')}`).join('')}"/>`;
// One line in loops about a lotus
function knotKolam() {
  const knot = (size, loop, n) => (t) => [0, 1].map(k => [Math.cos, Math.sin][k](t * 2 * Math.PI) * size + [Math.cos, Math.sin][k](-(n - 1) * t * 2 * Math.PI) * loop);
  const bloom = [-58, 58, -30, 30, 0].map(a => `<path class="feather" transform="rotate(${a})" d="M0 0C-13 -10 -11 -26 0 -38C11 -26 13 -10 0 0Z"/>`).join('');
  return `<path d="${trace(knot(74, 26, 8), 240)}Z"/><path d="${trace(knot(56, 9, 8), 160)}Z"/>${place(0, 14, 1, bloom)}<path d="M-22 22Q0 30 22 22"/>
    ${around(8, bead(86, 3))}${around(8, bead(62, 2.2), 0.5)}${around(4, bead(110, 2.6))}`;
}

/* ---------- The lettering poster: the words of a kural set large, in one of a few layouts ---------- */

const ROW = 1.3; // the height of a row, to its letters
const dotted = (from, to, y = 0) => range(Math.max(0, Math.floor((to - from) / 20) + 1)).map(i => `<circle class="solid" cx="${n1(from + i * 20)}" cy="${n1(y)}" r="4.6"/>`).join('');
const swirl = '<path d="M0 26C-26 6 -78 -26 -92 -4C-100 16 -58 22 0 -16C58 22 100 16 92 -4C78 -26 26 6 0 26M0 -16C-20 -34 -42 -30 -40 -16C-36 0 -12 2 0 26C12 2 36 0 40 -16C42 -30 20 -34 0 -16"/>';
const swirlRule = (y) => place(500, n1(y), 1, dotted(-500, -140) + dotted(140, 500) + swirl);
const lineRule = (y) => `<path d="M0 ${n1(y)}H1000"/>`;
const beadRule = (y) => place(500, n1(y), 1, '<path d="M-486 0H-60M60 0H486M-40 0L0 -13L40 0L0 13Z"/><circle cx="-493" cy="0" r="7"/><circle cx="493" cy="0" r="7"/><circle class="solid" cx="-60" cy="0" r="6"/><circle class="solid" cx="60" cy="0" r="6"/><circle class="solid" cx="0" cy="0" r="5"/>');

// Every way to share out words, in order, over rows
const groupings = ([first, ...rest]) => rest.length
  ? groupings(rest).flatMap(([row, ...rows]) => [[first, row, ...rows], [`${first} ${row}`, ...rows]]) : [[first]];
// An English line has up to 16 words. Of its thousands of ways only a few are tried: rows of even
// length, and its first, longest or last word on a row of its own
function evenRows(words, count) {
  const length = (from, to) => words.slice(from, to).join(' ').length;
  const target = length(0) / count, rows = [];
  let start = 0;
  for (let left = count - 1; left > 0; left--) {
    let end = start + 1;
    while (end < words.length - left && Math.abs(length(start, end + 1) - target) <= Math.abs(length(start, end) - target)) end++;
    rows.push(words.slice(start, end).join(' '));
    start = end;
  }
  return [...rows, words.slice(start).join(' ')];
}
function fewGroupings(words) {
  const longest = words.reduce((best, word, i) => word.length > words[best].length ? i : best, 0);
  const around = (part) => part.length ? evenRows(part, part.length > 4 ? 2 : 1) : [];
  return [...[1, 2, 3, 4].map(count => evenRows(words, count)),
    [words[0], ...around(words.slice(1))], [...around(words.slice(0, -1)), words.at(-1)],
    [...around(words.slice(0, longest)), words[longest], ...around(words.slice(longest + 1))]];
}
const waysOf = (words) => words.length > 5 ? fewGroupings(words) : groupings(words);
// Each row is { text, line }: which line of the kural its words are from
const rowsOf = (lines) => lines.map((words, line) => waysOf(words.split(' ')).map(rows => rows.map(text => ({ text, line }))))
  .reduce((a, b) => a.flatMap(x => b.map(y => [...x, ...y])));

// Whether row i is one word, long enough to lead the others
const standsAlone = (rows, width, i) => !rows[i].includes(' ') && width(rows[i], i) > 0.9;
// The row that is one of the longest words, or -1
function longestAlone(rows, width) {
  const lengths = rows.map((text, i) => standsAlone(rows, width, i) ? width(text, i) : 0);
  const chief = lengths.indexOf(Math.max(...lengths));
  const longest = Math.max(...rows.join(' ').split(' ').map(word => width(word, chief)));
  return lengths[chief] > 0 && lengths[chief] >= longest * 0.7 ? chief : -1;
}

// Each layout lays out one choice of rows on a board 1000 wide. width(words, i) is how wide the words
// of row i are in letters of size 1, and lineOf(i) its line of the kural. Texts have the left and top of
// their row. A chief is the big word, and texts that are on something have the colour of the ground
const arrange = {
  // Every row as wide as the board. A short row stops growing and gets dots on both sides
  block(rows, width) {
    const natural = rows.map((text, i) => 1000 / width(text, i));
    const most = Math.min(Math.min(...natural) * 2.1, 340);
    let y = 75, art = swirlRule(37);
    const texts = rows.map((text, i) => {
      if (i) {
        art += (i % 2 ? beadRule : lineRule)(y + 19);
        y += 38;
      }
      const size = natural[i] < most * 1.15 ? natural[i] : most; // nearly wide enough is made so
      const x = (1000 - width(text, i) * size) / 2, top = y;
      if (x > 60) art += dotted(0, x - 30, y + size * ROW / 2) + `<g transform="translate(1000 0) scale(-1 1)">${dotted(0, x - 30, y + size * ROW / 2)}</g>`;
      y += size * ROW;
      return { text, size, x, y: top, i };
    });
    return { height: y + 75, texts, art: art + swirlRule(y + 37) };
  },

  // Rows as wide as a circle is at their height
  round(rows, width) {
    const R = 415;
    let sizes = rows.map(() => 100);
    for (let turn = 0; turn < 40; turn++) {
      const total = sizes.reduce((sum, size) => sum + size * ROW, 0);
      let y = -total / 2;
      sizes = sizes.map((size, i) => {
        const far = Math.max(Math.abs(y + size * 0.2), Math.abs(y + size * 1.15));
        y += size * ROW;
        const chord = 2 * Math.sqrt(Math.max(R * R * 0.02, R * R - far * far));
        return size * 0.6 + Math.min(chord / width(rows[i], i), 300) * 0.4;
      });
    }
    let y = 500 - sizes.reduce((sum, size) => sum + size * ROW, 0) / 2;
    const texts = rows.map((text, i) => {
      const top = y;
      y += sizes[i] * ROW;
      return { text, size: sizes[i], x: 500 - width(text, i) * sizes[i] / 2, y: top, i };
    });
    return {
      height: 1000, texts,
      art: place(500, 500, 1, `${ring(462, 3)}${ring(446, 3)}${around(60, '<path d="M-24 -462Q0 -508 24 -462"/><circle class="solid" cy="-476" r="4"/>')}`)
    };
  },

  // Each row a step further in, beside a stair
  steps(rows, width) {
    const step = Math.min(90, 300 / rows.length);
    const size = Math.min(230, ...rows.map((text, i) => (960 - i * step) / width(text, i)));
    let y = 20, stair = `M12 ${n1(y)}`;
    const texts = rows.map((text, i) => {
      const top = y;
      y += size * ROW + 22;
      stair += `V${n1(y - 8)}${i < rows.length - 1 ? `h${n1(step)}` : 'H1000'}`;
      return { text, size, x: 40 + i * step, y: top, i };
    });
    return { height: y + 12, texts, art: `<path d="${stair}"/><circle class="solid" cx="12" cy="14" r="8"/><circle class="solid" cx="992" cy="${n1(y - 8)}" r="8"/>` };
  },

  // The longest word, very large, between the rest
  big(rows, width) {
    const chief = longestAlone(rows, width);
    if (chief < 0) return null;
    const large = Math.min(1000 / width(rows[chief], chief), 360);
    let y = 10, art = '';
    const texts = rows.map((text, i) => {
      const size = i === chief ? large : Math.min(large * 0.46, 900 / width(text, i));
      if (i === chief) {
        art += beadRule(y + 22);
        y += 44;
      }
      const w = width(text, i) * size, x = (1000 - w) / 2, top = y;
      if (i !== chief && x > 110) art += `<path d="M${n1(x - 90)} ${n1(y + size * ROW / 2)}h60M${n1(x + w + 30)} ${n1(y + size * ROW / 2)}h60"/>`;
      y += size * ROW;
      if (i === chief) {
        art += beadRule(y + 22);
        y += 44;
      }
      return { text, size, x, y: top, i, chief: i === chief };
    });
    return { height: y + 10, texts, art };
  },

  // The first word very large. The rest hangs from it, beside a heavy line
  first(rows, width) {
    if (!standsAlone(rows, width, 0)) return null;
    const large = Math.min(1000 / width(rows[0], 0), 420), rest = rows.slice(1);
    const size = Math.min(large * 0.44, ...rest.map((text, i) => 900 / width(text, i + 1)));
    const end = width(rows[0], 0) * large, top = large * ROW + 26;
    const texts = [{ text: rows[0], size: large, x: 0, y: 0, i: 0, chief: true },
      ...rest.map((text, i) => ({ text, size, x: 90, y: top + i * size * ROW, i: i + 1 }))];
    const height = top + rest.length * size * ROW + 10;
    return {
      height, texts, art: (end < 900 ? dotted(end + 40, 996, large * ROW / 2) : '') +
        (rest.length ? `<path stroke-width="12" d="M30 ${n1(top)}V${n1(height - 10)}"/><path d="M52 ${n1(top)}V${n1(height - 10)}"/>` : '')
    };
  },

  // A word from the middle very large. What comes before is at its left, what comes after at its right
  middle(rows, width) {
    const inner = rows.map((_, i) => i).filter(i => i && i < rows.length - 1 && standsAlone(rows, width, i));
    const chief = inner.sort((a, b) => width(rows[b], b) - width(rows[a], a))[0];
    if (!chief) return null;
    const large = Math.min(1000 / width(rows[chief], chief), 400);
    const small = Math.min(large * 0.46, ...rows.map((text, i) => i === chief ? Infinity : 860 / width(text, i)));
    let y = 0, art = '';
    const texts = rows.map((text, i) => {
      const size = i === chief ? large : small, w = width(text, i) * size, top = y;
      const x = i === chief ? (1000 - w) / 2 : i < chief ? 0 : 1000 - w, middle = n1(y + size * ROW / 2);
      if (i !== chief) art += i < chief ? `<path d="M${n1(w + 30)} ${middle}H1000"/><circle class="solid" cx="992" cy="${middle}" r="8"/>`
        : `<path d="M0 ${middle}H${n1(x - 30)}"/><circle class="solid" cx="8" cy="${middle}" r="8"/>`;
      y += size * ROW;
      return { text, size, x, y: top, i, chief: i === chief };
    });
    return { height: y, texts, art };
  },

  // The rest leads down to the last word, very large on heavy lines
  last(rows, width) {
    const end = rows.length - 1;
    if (!standsAlone(rows, width, end)) return null;
    const large = Math.min(1000 / width(rows[end], end), 420), w = width(rows[end], end) * large;
    const rest = rows.slice(0, end), size = Math.min(large * 0.44, ...rest.map((text, i) => 960 / width(text, i)));
    const top = rest.length * size * ROW, height = top + large * ROW + 60;
    return {
      height,
      texts: [...rest.map((text, i) => ({ text, size, x: 1000 - width(text, i) * size, y: i * size * ROW, i })),
        { text: rows[end], size: large, x: 1000 - w, y: top, i: end, chief: true }],
      art: rest.map((text, i) => 1000 - width(text, i) * size > 90 ? dotted(4, 960 - width(text, i) * size, (i + 0.5) * size * ROW) : '').join('') +
        `<path stroke-width="12" d="M0 ${n1(height - 36)}H1000"/><path d="M0 ${n1(height - 14)}H1000"/>`
    };
  },

  // The longest word on a folded ribbon
  ribbon(rows, width) {
    const chief = longestAlone(rows, width);
    if (chief < 0) return null;
    const large = Math.min(760 / width(rows[chief], chief), 300);
    let y = 10, art = '';
    const texts = rows.map((text, i) => {
      const size = i === chief ? large : Math.min(large * 0.72, 900 / width(text, i), 230);
      const w = width(text, i) * size, x = (1000 - w) / 2;
      if (i !== chief) {
        y += size * ROW;
        return { text, size, x, y: y - size * ROW, i };
      }
      const high = size * ROW + 16, a = x - 50, b = 1000 - a, top = y + 14, low = top + high, drop = 34;
      for (const [edge, out] of [[a, -1], [b, 1]]) {
        const inner = edge - out * 46, tip = edge + out * 66;
        art += `<path class="tail" d="M${n1(inner)} ${n1(top + drop)}H${n1(tip)}L${n1(tip - out * 34)} ${n1(top + drop + high / 2)}L${n1(tip)} ${n1(low + drop)}H${n1(inner)}Z"/>`;
      }
      art += `<path class="solid" d="M${n1(a)} ${n1(top)}H${n1(b)}V${n1(low)}H${n1(a)}Z"/><path class="stitch" d="M${n1(a + 12)} ${n1(top + 10)}H${n1(b - 12)}M${n1(a + 12)} ${n1(low - 10)}H${n1(b - 12)}"/>`;
      y = low + drop + 10;
      return { text, size, x, y: top + 8, i, on: true };
    });
    return { height: y + 10, texts, art };
  },

  // Every row on a strip of cut paper
  paper(rows, width, lineOf) {
    const natural = rows.map((text, i) => 900 / width(text, i)), most = Math.min(Math.min(...natural) * 1.9, 330);
    let y = 6, art = '';
    const texts = rows.map((text, i) => {
      const size = Math.min(natural[i], most), w = width(text, i) * size, high = size * ROW + 26;
      const lean = [0, 14, -10, 8, -14, 10, -6][i % 7], x = Math.max(50, Math.min(950 - w, (1000 - w) / 2 + (w < 760 ? lean * 5 : 0)));
      const [a, b] = [x - 46, x + w + 46], up = i % 2 ? 12 : 0, down = i % 2 ? 0 : 12;
      art += `<path class="sheet-${lineOf(i) + 1}" d="M${n1(a + up)} ${n1(y + up)}L${n1(b - down)} ${n1(y + down)}L${n1(b)} ${n1(y + high - up)}L${n1(a)} ${n1(y + high - down)}Z"/>`;
      const top = y + 13;
      y += high + 12;
      return { text, size, x, y: top, i, on: true };
    });
    return { height: y - 6, texts, art };
  },

  // One line runs from row to row, round their ends, and curls up at both of its own
  loops(rows, width) {
    const natural = rows.map((text, i) => 780 / width(text, i)), most = Math.min(Math.min(...natural) * 1.9, 320);
    let y = 70;
    const texts = rows.map((text, i) => {
      const size = Math.min(natural[i], most), top = y;
      y += size * ROW + 16;
      return { text, size, x: (1000 - width(text, i) * size) / 2, y: top, i };
    });
    const middle = ({ y, size }) => y + size * ROW / 2, first = texts[0], last = texts.at(-1), end = texts.length % 2 ? 1 : -1;
    // It rises clear of the letters before it turns in over them
    const curlAt = (row, x, out, up) => {
      const high = row.size * ROW / 2 + 66, sweep = out * up > 0 ? 0 : 1;
      return `M${n1(x)} ${n1(middle(row))}H${500 + out * 420}a62 ${n1(high / 2)} 0 0 ${sweep} 0 ${n1(-high * up)}h${-out * 40}a24 22 0 0 ${sweep} 0 ${44 * up}h${out * 16}`;
    };
    const line = texts.slice(1).map((row, i) => {
      const out = i % 2 ? -1 : 1, before = texts[i], from = middle(before), to = middle(row);
      return `M${n1(500 + out * (500 - before.x + 18))} ${n1(from)}H${500 + out * 420}A72 ${n1((to - from) / 2)} 0 0 ${out > 0 ? 1 : 0} ${500 + out * 420} ${n1(to)}H${n1(500 + out * (500 - row.x + 18))}`;
    }).join('');
    return {
      height: y + 54, texts,
      art: `<path stroke-width="9" d="${line}${curlAt(first, first.x - 18, -1, 1)}${curlAt(last, 500 + end * (500 - last.x + 18), end, -1)}"/>`
    };
  },

  // Rising to the right, between heavy lines
  slant(rows, width) {
    let y = 40, art = '<path stroke-width="9" d="M0 8H1000"/><path d="M0 26H1000"/>';
    const most = Math.min(...rows.map((text, i) => 1000 / width(text, i))) * 2.3;
    const texts = rows.map((text, i) => {
      const size = Math.min(1000 / width(text, i), most, 340), top = y;
      const w = width(text, i) * size, x = i % 2 ? 1000 - w : 0;
      if (w < 850) art += i % 2 ? dotted(4, 1000 - w - 40, y + size * ROW / 2) : dotted(w + 40, 996, y + size * ROW / 2);
      y += size * ROW;
      return { text, size, x, y: top, i };
    });
    return { height: y + 40, texts, turn: -7, art: `${art}<path d="M0 ${n1(y + 14)}H1000"/><path stroke-width="9" d="M0 ${n1(y + 32)}H1000"/>` };
  }
};
export const layouts = Object.keys(arrange);

// Chooses the rows whose letters cover most of the room. width(words, line) is how wide words of a
// line of the kural are. Returns the board, 1000 wide, with scale to make it fit. Its texts have
// their line, as all words of a line are in one style. Only the big word (chief) has its own colour
export function lettering(layout, lines, width, room) {
  let best;
  for (const rows of rowsOf(lines)) {
    const widthIn = (text, i) => width(text, rows[i].line);
    const board = arrange[layout](rows.map(row => row.text), widthIn, (i) => rows[i].line);
    if (!board) continue;
    const turn = Math.abs(board.turn || 0) * Math.PI / 180; // a slanted board needs more room
    const wide = 1000 * Math.cos(turn) + board.height * Math.sin(turn), high = board.height * Math.cos(turn) + 1000 * Math.sin(turn);
    const scale = Math.min(room.width / wide, room.height / high);
    const least = Math.min(...board.texts.map(t => t.size));
    const score = scale * scale * (board.texts.reduce((sum, { text, size, i }) => sum + widthIn(text, i) * size * size, 0) + 400 * least * least);
    if (!best || score > best.score) best = { turn: 0, ...board, texts: board.texts.map(text => ({ ...text, line: rows[text.i].line })), scale, score };
  }
  return best || lettering(layout === 'big' ? 'block' : 'big', lines, width, room); // when no word there is long enough to be the big one
}

/* ---------- Soft shapes and lines ---------- */

// A smooth curve through the points, closed or open
function smooth(points, closed) {
  const at = (i) => points[closed ? (i + points.length) % points.length : Math.max(0, Math.min(points.length - 1, i))];
  const parts = range(points.length - (closed ? 0 : 1)).map(i => {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (d[0] - b[0]) / 6)} ${n1(c[1] - (d[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  });
  return `M${n1(points[0][0])} ${n1(points[0][1])}${parts.join('')}${closed ? 'Z' : ''}`;
}
// A round shape with an uneven edge; the seed gives its form
const pebble = (x, y, r, seed, uneven = 1) => smooth(range(12).map(i => {
  const a = i * Math.PI / 6, far = r * (1 + uneven * (0.1 * Math.sin(2 * a + seed) + 0.07 * Math.sin(3 * a + seed * 2.3)));
  return [x + far * Math.cos(a), y + far * Math.sin(a)];
}), true);

// Hills one behind another. Each is a wave: height, how steep, where it starts
const hills = () => svg('hills', '0 0 7200 700', [[90, 80, 0.4], [230, 92, 1.5], [340, 84, 2.9], [470, 74, 4.4]].map(([y, high, start], i) =>
  `<path class="h${i + 1}" d="${smooth(range(61).map(k => [k * 120, y + high * Math.sin(k * 0.62 + start) + high * 0.35 * Math.sin(k * 0.27 + start * 2)]), false)}V720H0Z"/>`).join(''));

// Lines of equal height, as on a map. The land is a sum of waves, looked at on a grid
let contourLines;
function contours() {
  if (contourLines) return contourLines;
  const STEP = 25, COLUMNS = 64, ROWS = 40;
  const height = (x, y) => Math.sin(x * 0.0061 + 1.3 * Math.sin(y * 0.0052)) + Math.sin(y * 0.0083 + 1.1 * Math.sin(x * 0.0047 + 1)) + 0.55 * Math.sin((x + y) * 0.0088 + 2);
  const heights = range(ROWS + 1).map(r => range(COLUMNS + 1).map(c => height(c * STEP, r * STEP)));
  const lines = [];
  for (let level = -2.1; level < 2.3; level += 0.22) {
    // Where the level crosses the sides of the squares, and which crossings each square joins
    const places = new Map(), joined = new Map();
    const cross = (c, r, down) => {
      const a = heights[r][c], b = down ? heights[r + 1][c] : heights[r][c + 1], part = (level - a) / (b - a), key = `${c} ${r} ${down}`;
      places.set(key, [(c + (down ? 0 : part)) * STEP, (r + (down ? part : 0)) * STEP]);
      return key;
    };
    const differ = (a, b) => (a > level) !== (b > level);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLUMNS; c++) {
      const [a, b, d, e] = [heights[r][c], heights[r][c + 1], heights[r + 1][c + 1], heights[r + 1][c]], found = [];
      if (differ(a, b)) found.push(cross(c, r, 0));
      if (differ(b, d)) found.push(cross(c + 1, r, 1));
      if (differ(e, d)) found.push(cross(c, r + 1, 0));
      if (differ(a, e)) found.push(cross(c, r, 1));
      for (let i = 0; i + 1 < found.length; i += 2) {
        for (const [from, to] of [[found[i], found[i + 1]], [found[i + 1], found[i]]]) joined.set(from, [...(joined.get(from) || []), to]);
      }
    }
    // Lines that end at the border first, then the closed ones
    const left = new Set([...joined.keys()].sort((a, b) => joined.get(a).length - joined.get(b).length));
    for (const start of left) {
      const line = [];
      for (let key = start; key; key = joined.get(key).find(next => left.has(next))) {
        left.delete(key);
        line.push(places.get(key));
      }
      const closed = joined.get(start).length === 2;
      if (line.length > 3) lines.push(smooth(line.filter((_, i) => i % 2 === 0 || (!closed && i === line.length - 1)), closed));
    }
  }
  contourLines = svg('contours', '0 0 1600 1000', `<path d="${lines.join('')}"/>`);
  return contourLines;
}

// Flowers and leaves in line, each standing on 0,0
const ribbed = (length, w) => `<path class="leafy" d="M0 0C${-w} ${n1(-length * 0.3)} ${n1(-w * 0.85)} ${n1(-length * 0.72)} 0 ${-length}C${n1(w * 0.85)} ${n1(-length * 0.72)} ${w} ${n1(-length * 0.3)} 0 0Z"/>
  <path class="hairs" d="M0 0V${n1(-length * 0.88)}${[0.2, 0.38, 0.56].map(y => [-1, 1].map(side =>
    `M0 ${n1(-length * y)}Q${n1(side * w * 0.3)} ${n1(-length * (y + 0.06))} ${n1(side * w * 0.55)} ${n1(-length * (y + 0.18))}`).join('')).join('')}"/>`;
// A stem that bends to one side, with leaves in turn left and right
const branch = (long, bend, leaves, size, top = '') => {
  const spot = (t) => [bend * t * t, -long * t], turn = (t) => Math.atan2(2 * bend * t, long) * 180 / Math.PI;
  return `<path d="M0 0Q0 ${n1(-long / 2)} ${bend} ${-long}"/>${range(leaves).map(i => {
    const t = 0.24 + 0.7 * i / leaves, side = i % 2 ? 1 : -1;
    return place(...spot(t), n1(1.1 - 0.35 * t), ribbed(size, size * 0.3), n1(turn(t) + side * 48));
  }).join('')}${place(...spot(1), 1, top || ribbed(size, size * 0.3), n1(turn(1)))}`;
};
const wavyPetal = (long, w) => `<path class="soft" d="M0 0C${n1(-0.9 * w)} ${n1(-0.25 * long)} ${n1(-1.1 * w)} ${n1(-0.8 * long)} ${n1(-0.55 * w)} ${n1(-0.97 * long)}C${n1(-0.3 * w)} ${n1(-1.05 * long)} ${n1(-0.14 * w)} ${-long} 0 ${n1(-0.93 * long)}C${n1(0.16 * w)} ${n1(-1.02 * long)} ${n1(0.3 * w)} ${n1(-1.04 * long)} ${n1(0.55 * w)} ${n1(-0.96 * long)}C${n1(1.1 * w)} ${n1(-0.8 * long)} ${n1(0.9 * w)} ${n1(-0.25 * long)} 0 0Z"/>
  <path class="hairs" d="${[-0.62, -0.36, -0.12, 0.14, 0.38, 0.64].map((x, i) => `M${n1(x * w * 0.3)} ${n1(-0.3 * long)}Q${n1(x * w * 0.95)} ${n1(-0.55 * long)} ${n1(x * w)} ${n1(-(i % 2 ? 0.86 : 0.74) * long)}`).join('')}"/>`;
const peony = () => around(7, wavyPetal(100, 46)) + around(6, wavyPetal(76, 36), 0.4) + around(5, wavyPetal(50, 26), 0.2) +
  around(14, '<path d="M0 -4V-17"/><circle class="solid" cy="-19" r="1.8"/>') + '<circle class="heart" r="6"/>';
const fanFlower = () => `<path class="soft" d="M0 0C-26-8-44-30-42-54-36-66-26-66-20-58-16-72-4-74 2-62 10-74 24-70 25-57 34-63 42-56 41-46 38-24 22-6 0 0Z"/>
  <path class="hairs" d="M0-4Q-20-22-31-50M0-4Q-12-28-17-56M0-4Q-4-30-6-58M0-4Q5-30 9-58M0-4Q14-28 23-54M0-4Q22-22 34-46"/><path class="leafy" d="M0 4C-9 2-11-6-9-12L0-6 9-12C11-6 9 2 0 4Z"/>`;
// Seeds scattered from a middle, smaller further out
const seeds = (className) => svg(`seeds ${className}`, '-60 -60 120 120', range(34).map(i => {
  const a = i * 2.4, far = 9.2 * Math.sqrt(i);
  return `<circle cx="${n1(far * Math.cos(a))}" cy="${n1(far * Math.sin(a))}" r="${n1(4.6 - i * 0.09)}"/>`;
}).join(''));
const blob = (className, seed, uneven) => svg(`blob ${className}`, '-120 -120 240 240', `<path d="${pebble(0, 0, 100, seed, uneven)}"/>`);

const bouquet = () => place(150, 300, 1.05, branch(250, -90, 6, 74), -14) + place(330, 250, 1, branch(230, 60, 6, 70), 4) + place(470, 330, 0.95, branch(250, 80, 6, 70), 26) +
  place(250, 430, 0.9, branch(170, -20, 4, 62), -4) + place(300, 380, 1.5, peony(), 10) + place(510, 440, 1.15, peony(), 40) + place(130, 440, 0.95, peony(), -20);
const meadow = () => place(70, 480, 1, branch(250, 60, 5, 62, fanFlower()), -10) + place(150, 480, 0.9, branch(170, -30, 3, 60, fanFlower()), 2) +
  place(250, 480, 1.1, branch(300, 70, 6, 62, fanFlower()), 0) + place(360, 480, 0.95, branch(210, -50, 4, 60, fanFlower()), 12) + place(430, 480, 0.8, branch(150, 40, 3, 60, fanFlower()), 6);
// Long thin loops that come in from the right and from below, clear of the words
const loops = (className) => svg(`loops ${className}`, '0 0 600 600', `<path d="M900 40C600-30 350 110 340 290 330 470 590 520 900 400M900 80C640 20 400 140 390 290 380 430 610 470 900 350M60 900C20 560 110 270 270 280 430 290 460 560 400 900M100 900C70 590 150 330 270 335 390 340 410 590 350 900"/>`);

/* ---------- Tamil crafts and places ---------- */

// A change of shade over the whole wallpaper, from the first class to the last
// extra: gradients of the other pieces. A browser finds none in a piece that is not displayed, so they are here
const cover = (id, stops, down = true, extra = '') => `<svg class="cover" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${extra}<linearGradient id="${id}" x2="${down ? 0 : 1}" y2="${down ? 1 : 0}">${stops.map((name, i) =>
  `<stop class="${name}" offset="${n1(i / (stops.length - 1))}"/>`).join('')}</linearGradient><path fill="url(#${id})" d="M0 0H100V100H0Z"/></svg>`;
const gold = (id) => `<linearGradient id="${id}" x2=".4" y2="1"><stop class="gold-1"/><stop class="gold-2" offset=".45"/><stop class="gold-3" offset="1"/></linearGradient>`;
const solidDiamond = (x, y, w, h) => `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;
const LONG = 4800; // of a strip 130 high, so that it reaches across any screen
const strip = (className, content) => svg(`strip ${className}`, `0 0 ${LONG} 130`, content);
const across = (step, draw) => range(LONG / step).map(i => draw(i * step, i)).join('');

// The border of a Kanchipuram sari: temple points over a band of gold flowers, or of diamonds
const sariBorder = (className, flowers) => strip(className, `<path class="zari" d="${across(40, x => `M${x} 34l20 -34 20 34z`)}"/>
  <path class="deep" d="${across(40, x => `M${x + 11} 34l9 -17 9 17z`)}"/><path class="sari" d="M0 34H${LONG}V130H0Z"/>
  <path class="zari" d="M0 34H${LONG}v4H0ZM0 50H${LONG}v3H0ZM0 112H${LONG}V130H0Z"/><path class="butta" fill-opacity="1" d="${across(20, x => solidDiamond(x + 10, 44, 5, 3))}"/>
  ${flowers ? `<path class="zari-line" d="${across(60, (x, i) => i % 2 ? '' : [0, 45, 90, 135, 180, 225, 270, 315].map(a => {
    const [sin, cos] = [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)], at = (r, w) => `${n1(x + 30 + r * sin + w * cos)} ${n1(82 - r * cos + w * sin)}`;
    return `M${at(6, 0)}Q${at(15, -8)} ${at(24, 0)}Q${at(15, 8)} ${at(6, 0)}`;
  }).join(''))}"/><path class="zari" d="${across(120, x => solidDiamond(x + 90, 82, 11, 21))}"/>`
    : `<path class="zari-line" d="${across(60, x => solidDiamond(x + 30, 82, 30, 25) + solidDiamond(x + 30, 82, 19, 16))}"/><path class="zari" d="${across(60, x => solidDiamond(x + 30, 82, 8, 7))}"/>`}`);
// Small gold motifs all over the silk
const buttas = () => svg('field-art two', '0 0 3600 900', `<path class="butta" d="${range(9).flatMap(r => range(30).map(c => {
  const x = 60 + c * 120 + r % 2 * 60, y = 50 + r * 100;
  return solidDiamond(x, y - 9, 3, 6) + solidDiamond(x, y + 9, 3, 6) + solidDiamond(x - 9, y, 6, 3) + solidDiamond(x + 9, y, 6, 3);
})).join('')}"/>`);

// Athangudi floor tiles, 130 wide: a star of leaves with circles at the corners, or rounds in squares
const starTile = (x) => `<g transform="translate(${x} 0)"><path class="tile-1" d="M0 0H130V130H0Z"/><g transform="translate(65 65) scale(.65)">
  <g class="tile-2">${around(4, petal(10, 92, 32))}</g><g class="tile-4">${around(4, petal(16, 62, 15), 0.5)}</g><g class="tile-1">${around(4, petal(30, 72, 11))}</g><circle class="tile-3" r="12"/></g>
  ${[0, 130].flatMap(a => [0, 130].map(b => { const [u, v] = [a ? -1 : 1, b ? -1 : 1], corner = (r) => `M${a} ${b}h${u * r}A${r} ${r} 0 0 ${u * v > 0 ? 1 : 0} ${a} ${b + v * r}Z`; return `<path class="tile-3" d="${corner(34)}"/><path class="tile-1" d="${corner(25)}"/><path class="tile-2" d="${corner(14)}"/>`; })).join('')}</g>`;
const roundTile = (x, i) => `<g transform="translate(${x} 0)"><path class="${i % 2 ? 'tile-2' : 'tile-1'}" d="M0 0H130V130H0Z"/><g transform="translate(65 65)"><path class="${i % 2 ? 'tile-1' : 'tile-3'}" d="M0 -58L58 0L0 58L-58 0Z"/><circle class="tile-4" r="33"/><circle class="tile-1" r="27"/>
  <g class="${i % 2 ? 'tile-3' : 'tile-2'}">${around(8, petal(5, 25, 6))}</g></g></g>`;
const tiles = (className, tile) => strip(className, `${across(130, tile)}<path class="joint" d="M0 1H${LONG}${across(130, x => `M${x} 0V130`)}"/>`);
// Their outlines on the ground, only below the kural and at the right, clear of the words
const tileLines = () => svg('field-art', '0 0 1800 900', range(5).flatMap(r => range(10).map(c => {
  const x = c * 180 + 90, y = r * 180 + 90, strength = Math.min(0.4, x / 1800 * 0.9 + y / 900 * 0.5 - 0.9);
  return strength < 0.04 ? '' : `<path stroke-width="2" stroke-opacity="${n2(strength)}" d="M${x} ${y - 90}Q${x + 38} ${y - 38} ${x + 90} ${y}Q${x + 38} ${y + 38} ${x} ${y + 90}Q${x - 38} ${y + 38} ${x - 90} ${y}Q${x - 38} ${y - 38} ${x} ${y - 90}M${x - 26} ${y}a26 26 0 1 0 52 0a26 26 0 1 0 -52 0"/>`;
})).join(''));

// The edge of a Pattamadai mat: coloured stripes with the weave across them. The ground stays plain for the words
const weave = `<path class="weave" stroke-dasharray="10 10" d="${range(13).map(r => `M${r % 2 * 10} ${r * 10 + 5}H${LONG}`).join('')}"/>`;
const matEdge = (className, wide) => strip(className, `<path class="tile-1" d="M0 0H${LONG}V130H0Z"/><path class="tile-3" d="M0 0H${LONG}V20H0ZM0 110H${LONG}V130H0Z"/><path class="tile-4" d="M0 26H${LONG}v5H0ZM0 99H${LONG}v5H0Z"/>
  <path class="tile-2" d="${across(80, x => wide ? solidDiamond(x + 40, 65, 38, 29) : `M${x} 38h40v13h13v28h-13v13h-40v-13h13v-28h-13z`)}"/><path class="tile-1" d="${across(80, x => wide ? solidDiamond(x + 40, 65, 24, 18) : '')}"/><path class="tile-3" d="${across(80, x => solidDiamond(x + (wide ? 40 : 66), 65, 11, wide ? 9 : 22))}"/>${weave}`);

// A kolam of steps, 800 wide, with a flower in the middle and at each corner
function stepKolam(className) {
  const steps = (a, b, c) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([p, q], i) => {
    const corner = [[-c, a], [c, a], [c, b], [b, b], [b, c]].map(([x, y]) => i % 2 ? [y, -x] : [x, y]).map(([x, y]) => i > 1 ? [-x, -y] : [x, y]);
    return corner.map(([x, y]) => `${x} ${y}`).join('L');
  }).join('L');
  const flower = `${around(8, petal(8, 46, 13))}<circle class="solid" r="6"/>`;
  return svg(`steps ${className}`, '-400 -400 800 800', `${[0, 15, 30].map(d => `<path d="M${steps(330 - d, 235 - d, 130 - d)}Z"/>`).join('')}${[0, 14].map(d => `<path d="M0 ${d - 196}L${196 - d} 0L0 ${196 - d}L${d - 196} 0Z"/>`).join('')}
    ${around(8, petal(22, 112, 28))}${around(8, petal(24, 80, 14))}<circle class="solid" r="12"/>${around(4, `<g transform="translate(0 -355)">${around(8, petal(5, 36, 10))}</g>`)}${around(4, `<g transform="translate(0 -372)">${flower}</g>`, 0.5)}`);
}

// Rings of tied dots, in rows or in big squares on their points. They are fainter near the words
function ties(className, rows) {
  const ring = (x, y) => [[0, 1], [22, 8], [44, 16], [66, 24]].flatMap(([r, count]) => range(count).map(i => [x + r * Math.cos(i * 2 * Math.PI / count), y + r * Math.sin(i * 2 * Math.PI / count), 5]));
  const square = (x, y) => range(5).flatMap(k => [66 - k * 15].flatMap(r => range(4).flatMap(side => range(5 - k).map(i => {
    const f = i / (5 - k), [a, b] = [[1 - f, f], [-f, 1 - f], [f - 1, -f], [f, f - 1]][side];
    return [x + a * r, y + b * r, 5];
  }))));
  const groups = range(6).flatMap(r => range(12).map(c => [90 + c * 170 + r % 2 * 85, 80 + r * 152]));
  return svg(`ties ${className}`, '300 0 1700 900', groups.map(([x, y]) => {
    const strength = Math.min(0.75, x / 2000 * 0.6 + y / 900 * 1.1 - 0.85);
    if (strength < 0.06) return '';
    return `<path fill-opacity="${n2(strength)}" d="${[...(rows ? ring : square)(x, y), [x + 85, y, 5], [x + 85, y - 17, 3.5], [x + 85, y + 17, 3.5]].map(([a, b, size]) => `M${n1(a - size)} ${n1(b)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0`).join('')}"/>`;
  }).join(''));
}

// A palm leaf with writing scratched on it, from 0,0 to the right
const palmLeaf = (w, h) => `<path class="palm-leaf" d="M8 ${h * 0.08}Q${w / 2} ${-h * 0.05} ${w - 8} ${h * 0.05}L${w} ${h / 2}L${w - 8} ${h * 0.95}Q${w / 2} ${h * 1.05} 8 ${h * 0.94}L0 ${h / 2}Z"/>
  <path class="written" stroke-dasharray="9 4 5 3 13 5 6 4 10 7" d="${[0.28, 0.52, 0.76].map((f, i) => `M${w * 0.06} ${n1(h * f)}H${n1(w * 0.44)}M${n1(w * 0.55)} ${n1(h * f)}H${n1(w * (i === 2 ? 0.8 : 0.94))}`).join('')}"/><circle class="hole" cx="${w / 2}" cy="${h / 2}" r="6"/>`;
const leafGold = '<linearGradient id="leaf-gold" y2="1"><stop class="palm-1"/><stop class="palm-2" offset="1"/></linearGradient>';
const leafFan = () => svg('olai two', '0 0 640 480', `${range(7).map(i => place(590, 470, 1, `<g transform="translate(-610 -46)">${palmLeaf(620, 78)}</g>`, 4 + i * 12)).join('')}<circle class="hole" cx="588" cy="463" r="9"/><path class="cord" d="M588 463C620 420 660 500 612 520"/>`);

// Valluvar's statue on its rock off Kanyakumari: the hand shows three fingers, for the three books
const statue = (className) => svg(`statue ${className}`, '-130 -430 260 430', `<path class="rock" d="M-190 6C-170 -24 -140 -22 -118 -40L-92 -44L-80 -58H82L98 -42C130 -36 160 -16 190 6Z"/>
  <path class="rock" d="M-74 -56V-70H-64V-122H-72V-134H-52V-146H52V-134H72V-122H64V-70H74V-56ZM-40 -146V-158H40V-146Z"/>
  <path class="rock" d="M-26 -158C-30 -196 -27 -226 -24 -252C-32 -262 -36 -284 -32 -308C-28 -324 -16 -330 -9 -333L-8 -342C-16 -350 -17 -368 -11 -377C-8 -383 -5 -385 -4 -388C-9 -394 -6 -404 0 -404C6 -404 9 -394 4 -388C5 -385 8 -383 11 -377C17 -368 16 -350 8 -342L9 -333C18 -330 28 -324 32 -310L42 -282L38 -318L34 -326L35 -341L38 -329L40 -344L43 -329L47 -342L47 -324L45 -316C50 -296 52 -276 48 -266C44 -258 36 -262 32 -270L26 -282C28 -268 26 -258 24 -250C28 -222 31 -194 27 -158Z"/>`);
const dawn = () => svg('dawn', '0 0 400 400', '<radialGradient id="halo"><stop class="halo-1"/><stop class="halo-2" offset="1"/></radialGradient><circle class="halo" fill="url(#halo)" cx="200" cy="200" r="200"/><circle class="disc" cx="200" cy="200" r="78"/>');
const sea = () => svg('sea', '0 0 7200 180', `<linearGradient id="water" y2="1"><stop class="water-1"/><stop class="water-2" offset="1"/></linearGradient><path fill="url(#water)" d="M0 0H7200V190H0Z"/>
  ${range(6).map(r => `<path class="wave" d="M${-r % 2 * 40} ${18 + r * 27}${range(90).map(() => `q20 ${-5 - r} 40 0t40 0`).join('')}"/>`).join('')}`);
const boats = () => svg('boats', '0 0 260 120', [[60, 1], [190, 0.62]].map(([x, k]) => place(x, 112, k, '<path class="rock" d="M-46 -12Q0 4 50 -16Q36 6 0 6Q-34 6 -46 -12ZM-3 -10V-100L2 -100V-10ZM6 -96Q50 -60 40 -20H6ZM-7 -84Q-34 -50 -32 -20H-7Z"/>')).join(''));

// The five lands of old Tamil poems, one before the other
const fiveLands = () => {
  const edge = (y, high, start) => range(61).map(k => [k * 120, y + high * Math.sin(k * 0.62 + start) + high * 0.35 * Math.sin(k * 0.27 + start * 2)]);
  const lands = [[110, 88, 0.4], [250, 46, 1.9], [360, 28, 3.2], [450, 30, 4.6], [560, 9, 1]].map(line => edge(...line));
  const on = (i, step, draw) => range(60).filter(k => k % step === 0).map(k => draw(lands[i][k][0], lands[i][k][1], k)).join('');
  const things = ['', `<path class="tree" d="${on(1, 1, (x, y, k) => range(2 + k % 2).map(j => { const h = 46 + (k * 7 + j * 13) % 26, at = x + j * 40 - 30; return `M${at} ${n1(y + 12)}l-17 ${-h * 0.45}h9l-13 ${-h * 0.35}h9l12 ${-h * 0.4}l12 ${h * 0.4}h9l-13 ${h * 0.35}h9l-17 ${h * 0.45}z`; }).join(''))}"/>`,
    `<path class="sprouts" d="${on(2, 1, (x, y) => range(3).map(j => `M${x + j * 40} ${n1(y + 42 + j % 2 * 18)}q-2 -12 -9 -17M${x + j * 40} ${n1(y + 42 + j % 2 * 18)}v-22M${x + j * 40} ${n1(y + 42 + j % 2 * 18)}q2 -12 9 -17`).join(''))}"/>`, '',
    `<path class="wave" d="${range(3).map(r => `M0 ${596 + r * 32}${range(90).map(() => 'q20 -9 40 0t40 0').join('')}`).join('')}"/>`];
  return svg('lands', '0 0 7200 700', lands.map((line, i) => `<path class="land-${i + 1}" d="${smooth(line, false)}V720H0Z"/>${things[i]}`).join(''));
};

// An arch as in a Thanjavur painting, 480 wide: gold set with stones, and a gold lotus inside
function goldArch(className) {
  const turn = (r, a) => [n1(r * Math.cos(a)), n1(-r * Math.sin(a) - 240)];
  const stones = [...range(23).map(i => turn(192, Math.PI * i / 22)), ...range(6).flatMap(i => [[-192, -204 + i * 38], [192, -204 + i * 38]])];
  const flames = range(19).map(i => { const a = Math.PI * i / 18, [x, y] = turn(218, a); return place(x, y, 1, '<path class="gold" d="M-13 0C-16 -14 -5 -20 0 -38C5 -20 16 -14 13 0Z"/>', 90 - i * 10); }).join('');
  return svg(`arch ${className}`, '-250 -500 500 500', `<path class="niche" d="M-170 0V-240A170 170 0 0 1 170 -240V0Z"/>${flames}
    <path class="gold" fill-rule="evenodd" d="M-220 0V-240A220 220 0 0 1 220 -240V0H166V-240A166 166 0 0 0 -166 -240V0Z"/>${stones.map(([x, y], i) => `<circle class="${i % 2 ? 'pearl' : i % 4 ? 'stone-2' : 'stone-1'}" cx="${x}" cy="${y}" r="${i % 2 ? 6 : 9.5}"/>`).join('')}
    <g transform="translate(0 -78)">${[-78, 78, -52, 52, -26, 26, 0].map(a => `<g class="gold" transform="rotate(${a})">${petal(0, 138, 30)}</g>`).join('')}</g><path class="gold" d="M-120 -78H120L104 -58H-104ZM-86 -58H86V-46H-86ZM-134 -46H134V-26H-134ZM-166 -26H166V0H-166Z"/>`);
}

/* ---------- Festival and home ---------- */

// Drawings in web/art, each an <svg> of its own (made by scripts/trace-art.js from pictures free to use). They are not part
// of this file, so that a page loads only those it shows: whoever draws puts their text in pictures first, by name
export const pictures = {};
const picturesByArt = {
  pongal: ['pongal'], bull: ['bull'], kalasam: ['kalasam', 'garland'], music: ['music'], feast: ['feast'], dancer: ['dancer'], car: ['car'],
  elephants: ['elephant'], olai: ['leaves']
};
export const picturesOf = (art) => picturesByArt[art] || [];
const inside = (name) => `<g class="picture${name === 'dancer' ? ' person' : ''}">${(pictures[name] || '').replace(/^[^>]*>|<\/svg>\s*$/g, '')}</g>`;
const picture = (className, name) => svg(className, pictures[name]?.match(/viewBox="([^"]+)"/)[1] || '0 0 100 100', inside(name));

const procession = () => strip('', `<defs><g id="elephant">${inside('elephant')}</g></defs><path class="sari" d="M0 0H${LONG}V8H0ZM0 122H${LONG}V130H0Z"/><path class="zari-line" d="M0 13H${LONG}M0 117H${LONG}"/>${
  range(30).map(i => `<use href="#elephant" transform="translate(${i * 160 + 10} 19) scale(.94)"/><path class="flame" d="${solidDiamond(i * 160 + 152, 66, 6, 9)}"/>`).join('')}`);

// Lotuses in a lattice: faint lines beside the words, or a whole panel
const smallLotus = () => `${[-78, 78, -52, 52, -26, 26, 0].map(a => `<g class="petals" transform="rotate(${a})">${petal(2, 44, 11)}</g>`).join('')}<path class="blade" d="M-34 4Q0 -8 34 4Q0 18 -34 4Z"/>`;
const latticeLines = () => svg('field-art', '0 0 1800 900', range(7).flatMap(r => range(14).map(c => {
  const x = c * 140 + r % 2 * 70, y = r * 150 + 20, strength = Math.min(0.55, x / 1800 * 0.9 + y / 900 * 0.6 - 0.8);
  return strength < 0.06 ? '' : `<path stroke-width="2.2" stroke-opacity="${n2(strength)}" d="M${x} ${y - 100}L${x + 70} ${y}L${x} ${y + 100}L${x - 70} ${y}Z${[-60, -30, 0, 30, 60].map(a => { const k = a * Math.PI / 180, [u, v] = [Math.sin(k), Math.cos(k)]; return `M${x} ${y + 18}Q${n1(x + 20 * u - 9 * v)} ${n1(y + 18 - 20 * v - 9 * u)} ${n1(x + 42 * u)} ${n1(y + 18 - 42 * v)}Q${n1(x + 20 * u + 9 * v)} ${n1(y + 18 - 20 * v + 9 * u)} ${x} ${y + 18}`; }).join('')}"/>`;
})).join(''));
const lattice = () => svg('craft hidden', '0 0 560 1120', `<defs><g id="lotus">${smallLotus()}</g></defs>${range(9).flatMap(r => range(6).map(c => {
  const x = c * 140 + r % 2 * 70 - 70, y = r * 140;
  return `<path class="${(r >> 1) % 2 ? 'cloth' : 'brass'}" d="M${x} ${y - 140}L${x + 70} ${y}L${x} ${y + 140}L${x - 70} ${y}Z"/><circle class="heart" cx="${x + 70}" cy="${y}" r="6"/>`;
})).join('')}${range(9).flatMap(r => range(6).map(c => `<use href="#lotus" transform="translate(${c * 140 + r % 2 * 70 - 70} ${r * 140 + 16})"/>`)).join('')}`);

const leafCircles = () => svg('craft hidden circles', '0 0 560 1120', `<path class="brass" d="M0 0H560V1120H0Z"/><defs><g id="leaves">${around(4, petal(4, 95, 24), 0.5).replaceAll('<path', '<path class="blade"')}<circle class="cloth" r="13"/></g></defs>${
  range(9).flatMap(r => range(5).map(c => `<use href="#leaves" transform="translate(${c * 140} ${r * 140})"/><path class="cloth" d="${solidDiamond(c * 140 + 70, r * 140, 12, 20)}${solidDiamond(c * 140, r * 140 + 70, 20, 12)}"/>`)).join('')}`);

/* ---------- The wallpapers ---------- */

export const wallpapers = [
  {
    id: 'mandala',
    draw: () => ['m1', 'm2', 'm3', 'm4'].map(hennaMandala).join('')
  },
  {
    id: 'gopuram',
    draw: () => orb() + birds('') + land() + svg('towers one', '-160 -475 320 475', tower()) +
      svg('towers two', '-420 -475 840 475', place(-270, 0, 0.62, tower()) + place(270, 0, 0.62, tower()) + place(0, 0, 0.94, tower()))
  },
  {
    id: 'sandal',
    draw: () => wash('w1') + wash('w2') + ['m1', 'm2', 'm3', 'm4', 'm5'].map(flowerMandala).join('') + drops('gold', speckles)
  },
  { id: 'hills', draw: () => orb() + hills() },
  {
    id: 'lotus',
    draw: () => wash('w1') + svg('blooms', '0 0 400 400',
      lotus(118, 190, 0.95, -8) + lotus(80, 400, 2, 14) + lotus(300, 372, 0.6, 6)) + drops('red', lowSpeckles.slice(0, 7))
  },
  { id: 'valluvar', draw: () => `<div class="art">${lotusKolam()}${valluvar()}</div>` },
  { id: 'contour', draw: contours },
  {
    id: 'kolam',
    // Every kural has a kolam of its own: its number picks how the dots lie and where the line turns back
    draw: (number = 0) => {
      const shapes = [[1, 3, 5, 7, 9, 7, 5, 3, 1], [3, 5, 7, 9, 7, 5, 3], [3, 3, 9, 9, 9, 3, 3], [5, 7, 9, 9, 9, 7, 5], [1, 3, 9, 7, 9, 7, 9, 3, 1]];
      const turns = (salt) => (x, y) => { // the same in all four quarters
        const [a, b] = [Math.abs(x), Math.abs(y)].sort((p, q) => p - q);
        return (Math.imul(number * 31 + salt + a * 14 + b * 226, 2654435761) >>> 8) % 100 < 30;
      };
      return pulliKolam('k1 one', shapes[number % shapes.length], turns(7)) + pulliKolam('k2 one', [1, 3, 5, 3, 1], turns(5)) +
        pulliKolam('band two', Array(3).fill(61), (x, y) => turns(3)(Math.abs((x + 300) % 6 - 3), y));
    }
  },
  {
    id: 'pond',
    draw: () => '<div class="sun"></div>' + mist('mist-1') + mist('mist-2') + drops('red', speckles) + drops('green', lowSpeckles) + pond()
  },
  {
    id: 'lamp',
    draw: () => svg('lamps one', '-120 -440 240 440', brassLamp()) +
      svg('lamps two', '0 0 5200 130', range(26).map(i => place(100 + i * 200, 104, 1, clayLamp())).join(''))
  },
  {
    id: 'shapes',
    draw: () => blob('b1', 0.6) + blob('b2', 2.2) + blob('b3', 4) + blob('b4', 5.2) + seeds('s1') + seeds('s2') + svg('meadow', '0 0 480 480', meadow())
  },
  {
    id: 'mango',
    draw: () => svg('mangoes one', '0 0 560 460', `<g transform="translate(560 0) scale(-1 1)">${place(130, 320, 1.75, mango())}${place(300, 392, 0.95, mango(), 16)}${place(66, 124, 0.72, mango(), -8)}
        ${place(228, 300, 0.95, tendril())}${place(398, 436, 0.62, tendril(), 12)}${place(402, 330, 1, blossom(19))}</g>`) +
      svg('mangoes two', '0 0 5600 150', `<defs><g id="mango">${mango()}</g></defs>` + range(20).map(i => place(110 + i * 280, 84, 0.72, '<use href="#mango"/>') + place(250 + i * 280, 84, 1, blossom(38))).join('') +
        '<path d="M0 146H5600M0 4H5600"/>')
  },
  {
    id: 'kumkum',
    draw: () => goldMandala('m1') + goldMandala('m2')
  },
  {
    id: 'palmyra',
    draw: () => orb() + birds('') + land() + svg('grove one', '0 0 460 470', place(120, 470, 0.8, palmyra(330), 0) + place(215, 462, 0.62, palmyra(300, -3)) + place(330, 470, 1, palmyra(370, 2))) +
      svg('grove two', '0 0 900 330', [[70, .5, 330, 2], [215, .72, 300, -2], [380, .45, 360, 0], [520, .6, 330, 3], [700, .8, 310, -2], [830, .5, 340, 2]].map(([x, k, h, lean]) => place(x, 330, k, palmyra(h, lean))).join(''))
  },
  {
    id: 'flora',
    draw: () => wash('w1') + wash('w2') + svg('bouquet', '0 0 640 520', bouquet())
  },
  {
    id: 'letters',
    draw: () => [['c1', 0], ['c2', 180]].map(([c, turn]) => svg(`corner two ${c}`, '0 0 300 300',
      `<g transform="rotate(${turn} 150 150)">${place(66, 66, 1, blossom(44))}${place(112, 66, 0.9, tendril(), 24)}<g transform="matrix(0 1 1 0 0 0)">${place(112, 66, 0.9, tendril(), 24)}</g>${[-90, -45, 0, 45].map(a => place(66 + 50 * Math.cos((a + 45) * Math.PI / 180), 66 + 50 * Math.sin((a + 45) * Math.PI / 180), 0.8, flameLeaf, a + 135)).join('')}</g>`)).join('')
  },
  {
    id: 'vine',
    draw: () => svg('creeper one', '-110 -112 4400 224', creeper(20)) + ['side-1', 'side-2'].map(side => svg(`creeper two ${side}`, '-112 -110 224 11000', `<g transform="matrix(0 1 1 0 0 0)">${creeper(50)}</g>`)).join('')
  },
  {
    id: 'rings',
    draw: () => blob('b1', 1.2, 0.5) + blob('b2', 3.1, 0.6) + blob('b3', 0.2, 0.5) + blob('b4', 4.4, 0.7) + blob('b5', 2.5, 0.4) + loops('one') + loops('two')
  },
  {
    id: 'annam',
    draw: () => svg('pair one', '-44 -140 256 210', annam() + annamLotus + water(-40, 210)) + svg('knot one', '-118 -118 236 236', knotKolam()) +
      svg('pair two', '-212 -140 424 210', both(annam()) + annamLotus + water(-210, 210))
  },
  { id: 'silk', draw: () => cover('sheen', ['shade-2', 'shade-1', 'shade-2'], false, gold('zari')) + buttas() + sariBorder('one', true) + sariBorder('two', false) },
  { id: 'olai', draw: () => cover('dusk', ['shade-1', 'shade-2'], true, leafGold) + picture('olai stand one', 'leaves') + leafFan() },
  { id: 'tiles', draw: () => tileLines() + tiles('one', starTile) + tiles('two', roundTile) },
  { id: 'thinai', draw: fiveLands },
  { id: 'padi', draw: () => cover('earth', ['shade-1', 'shade-2'], false) + stepKolam('stand one') + stepKolam('two') },
  { id: 'kumari', draw: () => cover('sky', ['shade-1', 'shade-1', 'shade-3']) + dawn() + sea() + statue('stand one') + statue('two') + boats() },
  { id: 'sungudi', draw: () => cover('dye', ['shade-1', 'shade-3'], false) + ties('one', true) + ties('two', false) },
  { id: 'thanjavur', draw: () => cover('glow', ['shade-1', 'shade-2'], false, gold('gold')) + goldArch('stand one') + goldArch('two') },
  { id: 'mat', draw: () => cover('straw', ['shade-1', 'shade-2']) + matEdge('one', true) + matEdge('two', false) },
  { id: 'pongal', draw: () => picture('craft stand', 'pongal') },
  { id: 'bull', draw: () => picture('craft stand', 'bull') },
  { id: 'kalasam', draw: () => picture('craft stand', 'kalasam') + picture('craft hidden', 'garland') },
  { id: 'music', draw: () => picture('craft stand', 'music') },
  { id: 'feast', draw: () => picture('craft stand', 'feast') },
  { id: 'dancer', draw: () => picture('craft stand', 'dancer') },
  { id: 'car', draw: () => picture('craft stand', 'car') },
  { id: 'elephants', draw: () => procession() + picture('craft hidden', 'elephant') },
  { id: 'lattice', draw: () => latticeLines() + lattice() + leafCircles() }
];

/* ---------- Where the art stands ---------- */

// open: the words over the whole ground, with the art placed by wallpaper.css. scene: the art large on a dark band
// that has the code and the small kural. panel: the art in a block of its own, at the right or on top.
// Each art's places, which its kurals take in turn
const OPEN = ['open'], SCENE = ['open', 'scene'], PANEL = ['open', 'panel'], ALL = ['open', 'scene', 'panel'];
const placesByArt = {
  gopuram: ALL, palmyra: ALL, kumari: ALL, pond: ALL, lamp: ALL, annam: ALL, shapes: ALL, lotus: ALL, flora: ALL, valluvar: ALL,
  pongal: ALL, bull: ALL, kalasam: ALL, music: ALL, feast: ALL, dancer: ALL, car: ALL, elephants: ALL, lattice: PANEL, olai: ALL,
  hills: SCENE, thinai: SCENE, mandala: PANEL, kumkum: PANEL, sandal: PANEL, kolam: PANEL, mango: PANEL, vine: PANEL, silk: PANEL,
  tiles: PANEL, mat: PANEL, padi: PANEL, thanjavur: PANEL
};
export const places = ALL;
export const placesOf = (art) => placesByArt[art] || OPEN;
// On a tall wallpaper these would be small or end in a straight line above the code, so there they always stand on the band
const GROUNDED = ['gopuram', 'palmyra', 'hills', 'kumari', 'thinai', 'pond', 'lotus', 'flora', 'shapes', 'lamp', 'annam', 'olai',
  'pongal', 'bull', 'kalasam', 'music', 'feast', 'dancer', 'car'];
export const placeIn = ({ art, place }, width, height) => place === 'open' && height >= width && GROUNDED.includes(art) ? 'scene' : place;

// The block of a panel: at the right, or on top of a tall wallpaper
export const panelBox = (width, height) => width > height * 0.85
  ? { side: true, x: width * 0.69, y: 0, width: width * 0.31, height } : { side: false, x: 0, y: 0, width, height: height * 0.3 };

// The art of a scene or panel as the content of an <svg> of width by height, the same on the website and in the
// server's pictures. A scene stands on floor; low is the room under all words and tall the room at the right,
// where the second line is short. box is a panel's block
export function placedArt({ art, place, alt }, number, { width, height, floor, low, tall, box }) {
  const pieces = {};
  for (const [, name, viewBox, content] of wallpapers.find(w => w.id === art).draw(number).matchAll(/<svg class="([^"]+)" viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g)) {
    pieces[name.trim()] = { view: viewBox.split(' ').map(Number), content };
  }
  const gradients = (pieces.cover?.content.match(/<linearGradient[\s\S]*?<\/linearGradient>/g) || []).join('');
  // Only the kind of piece is kept as its class, as .one, .two and .m1 have places in the stylesheet
  const put = (name, high, x, bottom, align = 0.5) => {
    const { view: [left, top, w, h], content } = pieces[name], scale = high / h;
    return `<g class="${name.split(' ')[0]}" style="translate:none" transform="translate(${n1(x - align * w * scale - left * scale)} ${n1(bottom - high - top * scale)}) scale(${scale.toFixed(4)})">${content}</g>`;
  };
  // A long piece, at least as wide as the wallpaper. What is too high goes on below the floor
  const along = (name, high, from = 0) => {
    const [, , w, h] = pieces[name].view, scale = Math.max(high / h, width / (w - from));
    return put(name, h * scale, -from * scale, floor - high + h * scale, 0);
  };
  const disc = (size, x, bottom, kind = 'orb') => `<circle class="${kind}" cx="${n1(x)}" cy="${n1(bottom - size / 2)}" r="${n1(size / 2)}"/>`;
  const highIn = (name, room, wide) => Math.min(room, wide * pieces[name].view[3] / pieces[name].view[2]);

  if (place === 'scene') {
    const wide = width > height, x = width * (wide ? 0.8 : 0.68), most = width * (wide ? 0.36 : 0.6);
    const hero = (name, part = 1, room = most) => highIn(name, tall * part, room);
    const land = () => along('land', Math.min(low * 0.6, floor * 0.2), 160);
    const drawn = {
      gopuram() {
        const name = alt ? 'towers two' : 'towers one', high = hero(name, 0.97, alt && !wide ? width * 0.8 : most), at = alt && !wide ? width / 2 : x;
        return disc(high * (alt ? 0.8 : 0.6), at - high * (alt ? 0 : 0.36), floor - high * (alt ? 0.28 : 0.16)) + land() + put(name, high, at, floor);
      },
      palmyra() {
        const name = alt ? 'grove two' : 'grove one', high = hero(name, 0.97, alt && !wide ? width * 0.88 : most), at = alt && !wide ? width / 2 : x;
        return disc(high * (alt ? 0.9 : 0.58), at - high * 0.24, floor - high * 0.16) + land() + put(name, high, at, floor);
      },
      hills: () => (alt ? disc(low * 0.6, x, floor - low * 0.42) : '') + along('hills', low * 1.02, alt ? 2100 : 500),
      thinai: () => along('lands', low * 1.02, alt ? 1500 : 200),
      kumari() {
        const water = Math.min(low * 0.4, floor * 0.16), high = Math.min(tall - water * 0.6, most * 1.4), at = alt ? x - most * 0.12 : x;
        return put('dawn', high * 1.7, at, floor - water + high * 0.85) + along('sea', water) + put('statue stand one', high, at, floor - water * 0.6) +
          put('boats', Math.min(low * 0.5, high * 0.4), wide ? width * 0.54 : width * 0.22, floor - water * 0.55);
      },
      pond() {
        const high = hero('pond', 1);
        return disc(high * (alt ? 0.66 : 0.5), width - high * (alt ? 0.6 : 0.68), floor - high * (alt ? 0.12 : 0.42)) + put('pond', high, width, floor, 1);
      },
      lamp: () => alt ? along('lamps two', Math.min(low * 0.85, floor * 0.22), 60) : put('lamps one', hero('lamps one', 0.96), wide ? x + width * 0.04 : width / 2, floor),
      annam: () => put('pair two', hero('pair two', 0.96, wide ? most : width * 0.8), wide ? x : width / 2, floor - low * 0.03),
      shapes() {
        const high = hero('meadow', 0.95);
        return put('blob b2', high * 1.25, x + high * 0.1, floor + high * 0.5) + put('blob b3', high * 0.6, x - high * 0.42, floor + high * 0.08) + put('seeds s1', high * 0.24, x - high * 0.62, floor - high * 0.62) + put('meadow', high, x, floor);
      },
      lotus() {
        const high = hero('blooms', 1.15, most * 1.1);
        return put('blooms', high, alt ? width - high * 0.32 : width - high * 0.5, floor + high * 0.16);
      },
      flora: () => { const high = hero('bouquet', 1.1, most * 1.15); return put('bouquet', high, width + high * (alt ? 0.2 : 0.06), floor + high * 0.12, 1); },
      pongal: () => { const high = hero('craft stand', 0.97, wide ? most : width * 0.8), at = wide ? x : width / 2; return disc(high * 0.74, at, floor - high * 0.12, 'glow') + put('craft stand', high, at, floor); },
      bull: () => { const high = hero('craft stand', 0.94, wide ? most : width * 0.8), at = wide ? x : width / 2; return disc(high * 0.8, at - high * 0.2, floor - high * 0.14, 'glow') + put('craft stand', high, at, floor); },
      kalasam: () => put('craft stand', hero('craft stand', 0.96), wide ? x : width / 2, floor),
      music: () => put('craft stand', hero('craft stand', 0.92, wide ? most : width * 0.72), wide ? x : width / 2, floor - low * 0.04),
      feast: () => put('craft stand', hero('craft stand', 0.9, wide ? most * 1.1 : width * 0.84), wide ? x : width / 2, floor - low * 0.06),
      dancer: () => { const high = hero('craft stand', 0.97), at = wide ? x : width / 2; return disc(high * 0.8, at, floor - high * 0.1, 'glow') + put('craft stand', high, at, floor - low * 0.02); },
      car: () => { const high = hero('craft stand', 0.97), at = wide ? x : width / 2; return disc(high * 0.8, at, floor - high * 0.12, 'glow') + put('craft stand', high, at, floor); },
      olai: () => put('olai stand one', hero('olai stand one', 0.92, wide ? most : width * 0.72), wide ? x : width / 2, floor - low * 0.05),
      elephants: () => along('strip', Math.min(low * 0.95, floor * 0.26), 40),
      valluvar() {
        const high = hero('valluvar', 1, wide ? most : width * 0.8), at = wide ? x : width / 2;
        return `<g class="art">${put('kolam', high, at, floor + high * 0.018)}${put('valluvar', high, at, floor + high * 0.018)}</g>`;
      }
    };
    // One fine row of diamonds along the top of the band
    const size = Math.min(width, height) * 0.0065, step = size * 5;
    return `${gradients}${drawn[art]()}<path class="band" d="M0 ${n1(floor)}H${n1(width)}V${n1(height)}H0Z"/><path class="band-edge" d="${range(Math.ceil(width / step)).map(i => {
      const x = (i + 0.5) * width / Math.ceil(width / step), y = floor + size * 2.4;
      return `M${n1(x)} ${n1(y - size)}l${n1(size)} ${n1(size)} ${n1(-size)} ${n1(size)} ${n1(-size)} ${n1(-size)}z`;
    }).join('')}"/>`;
  }

  const { x: left, y: top, width: w, height: h } = box, x = left + w / 2, end = top + h, middle = top + h / 2, short = Math.min(w, h);
  const fit = (name, wide, high) => highIn(name, h * high, w * wide);
  const centred = (name, wide, high) => { const size = fit(name, wide, high); return put(name, size, x, middle + size / 2); };
  // Rows of one strip, which is drawn once and used again
  const rows = (name, high) => {
    const { view: [, , , tallness], content } = pieces[name], scale = high / tallness, start = left - (130 * scale - w % (130 * scale)) / 2;
    return `<defs><g id="row">${content}</g></defs><g class="strip">${range(Math.ceil(h / high)).map(i => `<use href="#row" transform="translate(${n1(start)} ${n1(top + i * high)}) scale(${scale.toFixed(4)})"/>`).join('')}</g>`;
  };
  const drawn = {
    gopuram: () => { const high = fit('towers one', 0.96, 0.84); return disc(Math.min(w * 0.86, high * 0.72), x, end - high * 0.42) + put('towers one', high, x, end); },
    palmyra: () => { const high = fit('grove one', 1.35, 0.86); return disc(Math.min(w * 0.7, high * 0.6), x - high * 0.14, end - high * 0.3) + put('grove one', high, x + high * 0.04, end); },
    kumari() {
      const water = h * 0.16, high = Math.min(h * 0.7, w * 1.35);
      return put('dawn', high * 1.6, x, end - water + high * 0.8) + put('sea', water, left, end, 0) + put('statue stand one', high, x, end - water * 0.55);
    },
    pond: () => { const high = fit('pond', 1.15, 0.8); return disc(high * 0.5, x - w * 0.16, end - high * 0.62) + put('pond', high, left + w, end, 1); },
    lamp: () => put('lamps one', fit('lamps one', 0.92, 0.84), x, end - h * 0.05),
    annam: () => box.side ? centred('pair one', 0.8, 0.8) : centred('pair two', 0.8, 0.8),
    shapes: () => { const high = fit('meadow', 1, 0.8); return put('blob b1', short * 0.9, left + w * 0.2, top + short * 0.55) + put('blob b2', high * 1.2, x + w * 0.2, end + high * 0.45) + put('blob b3', high * 0.6, x - w * 0.2, end - high * 0.1) + put('meadow', high, x, end); },
    lotus: () => { const high = fit('blooms', 1.25, 1); return put('blooms', high, x + w * 0.06, end + high * 0.13); },
    flora: () => { const high = fit('bouquet', 1.5, 0.95); return put('bouquet', high, x + high * 0.06, end + high * 0.09); },
    valluvar() {
      const high = fit('valluvar', 0.98, 0.96), bottom = box.side ? middle + high / 2 : end + high * 0.018;
      return `<g class="art">${put('kolam', high, x, bottom)}${put('valluvar', high, x, bottom)}</g>`;
    },
    // One great flower, cut by the edges, or two
    mandala: () => put('mandala m1', Math.max(w, h) * 0.98, alt ? left + w : x, middle + Math.max(w, h) * 0.49),
    kumkum: () => alt ? put('mandala m1', short * 1.3, left + w, top + short * 0.65) + put('mandala m2', short * 1.3, left, end + short * 0.65) : put('mandala m1', Math.max(w, h) * 0.98, x, middle + Math.max(w, h) * 0.49),
    sandal: () => put('mandala m1', short * 0.8, left + w * 0.1, top + short * 0.5) + put('mandala m2', short * 0.8, left + w, top + h * 0.35 + short * 0.4) + put('mandala m3', short * 1.5, x, end + short * 0.6),
    kolam: () => box.side ? put('pulli k1 one', w * 1.02, x, middle + w * 0.51) : put('pulli k1 one', h * 0.94, x, end - h * 0.03),
    mango: () => centred('mangoes one', 0.96, 0.92),
    vine() {
      if (!box.side) return put('creeper one', h * 0.7, left - w * 0.1, middle + h * 0.35, 0);
      return put('creeper two side-1', w * 0.62 * 11000 / 224, x, top + w * 0.62 * 11000 / 224 - w * 0.3);
    },
    silk() {
      const edge = Math.min(h * 0.24, w * 0.42), row = Math.min(w * 1.1, h) / 4;
      return `<path class="sari" d="M${n1(left)} ${n1(top)}h${n1(w)}v${n1(h)}h${n1(-w)}Z"/>${put('field-art two', row * 9, left, top + row * 9, 0)}${put(alt ? 'strip two' : 'strip one', edge, left, end, 0)}`;
    },
    olai: () => centred('olai stand one', 0.9, 0.86),
    tiles: () => rows(alt ? 'strip two' : 'strip one', box.side ? w / 3 : h / 2),
    mat: () => rows(alt ? 'strip two' : 'strip one', box.side ? w * 0.42 : h / 2),
    pongal: () => { const high = fit('craft stand', box.side ? 1.3 : 0.9, 0.86); return disc(Math.min(w * 0.84, high * 0.9), x, end - high * 0.24, 'glow') + put('craft stand', high, x, end); },
    bull: () => { const high = fit('craft stand', 0.94, 0.84); return disc(Math.min(w * 0.7, high), x - w * 0.06, end - (box.side ? h * 0.2 + high * 0.2 : high * 0.1), 'glow') + put('craft stand', high, x, box.side ? end - h * 0.2 : end); },
    kalasam: () => put('craft stand', fit('craft stand', 0.8, 0.62), x, end - h * 0.04) + put('craft hidden', w * (box.side ? 0.47 : 0.24), x, top + w * (box.side ? 0.47 : 0.24)),
    music: () => centred('craft stand', 0.94, 0.88),
    feast: () => centred('craft stand', 0.96, 0.92),
    dancer: () => { const high = fit('craft stand', 0.86, 0.84); return disc(Math.min(w * 0.84, high * 0.8), x, middle + high * 0.3, 'glow') + put('craft stand', high, x, middle + high / 2); },
    car: () => centred('craft stand', 0.86, 0.88),
    elephants: () => centred('craft hidden', 0.92, 0.8),
    lattice: () => { const high = w * 2.02; return put(alt ? 'craft hidden circles' : 'craft hidden', Math.max(high, h * 1.02), x, top + Math.max(high, h * 1.02)); },
    padi: () => centred('steps stand one', 0.98, 0.98),
    thanjavur: () => put('arch stand one', fit('arch stand one', 0.92, 0.9), x, end)
  };
  // Last the ground of the words, which covers what stands out of the block
  const words = box.side ? `M0 0H${n1(left)}V${n1(height)}H0Z` : `M0 ${n1(end)}H${n1(width)}V${n1(height)}H0Z`;
  return `${gradients}<path class="panel" d="M${n1(left)} 0H${n1(left + w)}V${n1(end)}H${n1(left)}Z"/>${drawn[art]()}<path class="page" d="${words}"/>`;
}

// Sizes of a saved picture: width and height in pixels
export const sizes = {
  story: [1080, 1920], square: [1080, 1080], tall: [1080, 1350], wide: [1200, 675],
  phone: [1170, 2532], tablet: [2048, 2732], computer: [1920, 1080], laptop: [2560, 1600], ultrawide: [3440, 1440], large: [3840, 2160], kindle: [1072, 1448]
};

// The number of the kural of the day: 7919 is prime, so all 1330 come up in turn. month is from 0
export const kuralOn = (year, month, date) => (Math.floor(Date.UTC(year, month, date) / 864e5) * 7919) % 1330 + 1;

// The colour sets, in wallpaper.css
export const tints = ['sandal', 'turmeric', 'leaf', 'indigo', 'dusk', 'palm', 'kumkum', 'night'];

// A whole number gives one mix of art, colours and place, always the same one. Neighbouring
// numbers differ in art and colours, and 296 in a row are all different. layout is for the lettering
export const mix = (seed) => {
  const round = Math.floor(seed / wallpapers.length), place = seed + round + Math.floor(seed / (wallpapers.length * tints.length));
  const art = wallpapers[seed % wallpapers.length].id;
  return {
    art,
    tint: tints[(seed * 3 + 3) % tints.length],
    flip: place % 2 === 1,
    alt: (place >> 1) % 2 === 1,
    layout: layouts[round % layouts.length],
    place: placesOf(art)[(seed + round) % placesOf(art).length]
  };
};

// The flower between the names at the top, in a square of 12
export const flowerDot = '<path fill="currentColor" d="M6 5.6C3.6 4 3.9 1.6 6 0 8.1 1.6 8.4 4 6 5.6ZM6.4 6C8 3.6 10.4 3.9 12 6 10.4 8.1 8 8.4 6.4 6ZM6 6.4C8.4 8 8.1 10.4 6 12 3.9 10.4 3.6 8 6 6.4ZM5.6 6C4 8.4 1.6 8.1 0 6 1.6 3.9 4 3.6 5.6 6Z"/>';

// The look of a kural with what is chosen in place of its own: any of art, tint, layout and place. Where the
// art is not chosen, it is the next one that has the chosen place
export function lookOf(seed, { art, tint, layout, place } = {}) {
  let look = mix(seed);
  if (!art && place) for (let next = seed; !placesOf(look.art).includes(place); next++) look = { ...look, art: mix(next).art };
  look = { ...look, ...(tint && { tint }), ...(layout && { layout }), art: art || look.art };
  const own = placesOf(look.art);
  return { ...look, place: own.includes(place) ? place : own[(seed + Math.floor(seed / wallpapers.length)) % own.length] };
}
