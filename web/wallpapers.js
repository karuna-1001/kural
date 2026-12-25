// The wallpaper art, drawn as SVG. Each entry has an id (also its data-bg in
// wallpaper.css, which places it and has the colour sets) and draw(), which returns the artwork.
// Names are in messages/ta.json under "backgrounds".

const n1 = (value) => value.toFixed(1);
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

// A palmyra palm standing on 0,0: a straight trunk under a ball of stiff fan leaves
function palmyra(height, lean = 0) {
  const fan = (angle, className, size) => {
    const at = (r, a) => `${n1(r * Math.sin(a))} ${n1(-34 - r * Math.cos(a))}`;
    const spikes = range(19).map(i => at(i % 2 ? 58 - Math.abs(i - 9) * 1.4 : 34, (i - 9) * 0.115)).join('L');
    const ribs = range(9).map(i => `M0 -34L${at(42, (i - 4) * 0.23)}`).join('');
    return place(0, -height, size, `<path class="stalk" d="M0 0V-36"/><path class="${className}" d="M0 -34L${spikes}Z"/><path class="rib" d="${ribs}"/>`, angle);
  };
  const fans = (className, leaves) => leaves.map(([angle, size]) => fan(angle, className, size)).join('');
  return `<g transform="skewX(${lean})"><path class="trunk" d="M-12 0Q-7 -20 -6 ${n1(-height * 0.4)}L-6 ${-height}H6L6 ${n1(-height * 0.4)}Q7 -20 12 0Z"/>
    <path class="rib" d="${range(Math.floor(height / 14) - 2).map(i => `M-6 ${-20 - i * 14}q6 4 12 0`).join('')}"/>
    <circle class="back" cy="${-height}" r="36"/>${fans('dry', [[-164, 0.72], [160, 0.8]])}${fans('back', [[-138, 0.85], [130, 0.9], [-100, 1.02], [96, 1], [-58, 1.08], [52, 1.1], [-16, 1.12], [24, 1.06]])}
    ${fans('frond', [[-118, 0.8], [112, 0.78], [-78, 0.86], [74, 0.88], [-38, 0.84], [36, 0.9], [2, 0.86]])}${fans('frond', [[-56, 0.55], [50, 0.58], [-8, 0.56]])}
    ${[[-13, 4], [12, 6], [-5, 14], [7, 17], [0, 2]].map(([x, y]) => `<circle class="fruit" cx="${x}" cy="${y - height}" r="7.5"/>`).join('')}</g>`;
}

const eye = (size) => `<ellipse class="eye-1" rx="${n1(size * 0.8)}" ry="${size}"/><ellipse class="eye-2" cy="${n1(size * 0.14)}" rx="${n1(size * 0.55)}" ry="${n1(size * 0.68)}"/>
  <path class="eye-3" d="M0 ${n1(size * 0.66)}C${n1(-size * 0.52)} ${n1(size * 0.4)} ${n1(-size * 0.4)} ${n1(-size * 0.3)} 0 ${n1(-size * 0.08)}C${n1(size * 0.4)} ${n1(-size * 0.3)} ${n1(size * 0.52)} ${n1(size * 0.4)} 0 ${n1(size * 0.66)}Z"/>`;
// A peacock with its tail spread, standing on 0,0
function peacock() {
  const row = (count, length, spread, size) => range(count).map(i => {
    const angle = (i / (count - 1) - 0.5) * 2 * spread;
    return `<g transform="rotate(${n1(angle)})"><path class="plume" d="M0 0C-9 ${-length * 0.5} -${size} ${-length * 0.8} 0 ${-length - size}C${size} ${-length * 0.8} 9 ${-length * 0.5} 0 0Z"/>
      <path class="barb" d="M0 0V${-length + size}${range(7).map(k => `M0 ${n1(-length * (0.42 + k * 0.07))}l${n1(-3 - k)} -9M0 ${n1(-length * (0.42 + k * 0.07))}l${n1(3 + k)} -9`).join('')}"/>
      <g transform="translate(0 ${-length})">${eye(size)}</g></g>`;
  }).join('');
  return `<g transform="translate(0 -92)">${row(21, 236, 100, 15)}${row(18, 192, 95, 13.5)}${row(15, 150, 90, 12)}${row(12, 110, 84, 10)}</g>
    <path class="leg" d="M-12 -44L-14 -3M12 -44L14 -3M-26 0L-14 -5L-4 0M26 0L14 -5L4 0"/>
    <path class="bird" d="M-7 -196C-14 -190 -16 -178 -12 -168C-8 -150 -20 -138 -30 -118C-44 -88 -30 -44 0 -36C30 -44 44 -88 30 -118C20 -138 6 -150 9 -170C12 -186 6 -200 -7 -196Z"/>
    <path class="scales" d="${range(5).map(r => range(5 - Math.abs(r - 1)).map(c => `M${(c - (4 - Math.abs(r - 1)) / 2) * 13 - 6} ${-116 + r * 14}q6 9 12 0`).join('')).join('')}"/>
    <path class="beak" d="M-13 -186L-27 -179L-12 -177Z"/><circle class="white" cx="-5" cy="-184" r="4"/><circle class="pupil" cx="-5.6" cy="-184" r="1.9"/>
    ${[-24, -8, 8, 24].map(a => place(0, -196, 1, '<path class="barb" d="M0 0V-22"/><circle class="eye-2" cy="-25" r="3.6"/>', a)).join('')}`;
}
// One feather growing from 0,0, bending to a side
function feather(bend) {
  const at = (t) => [bend * t * t, -400 * t];
  const barbs = range(46).map(i => {
    const t = 0.2 + i * 0.0165, [x, y] = at(t), long = 14 + 42 * Math.sin((t - 0.12) * 1.75);
    const tilt = Math.atan2(2 * bend * t, 400);
    return [-1, 1].map(side => {
      const a = tilt + side * 0.85, b = tilt + side * 0.5;
      return `M${n1(x)} ${n1(y)}Q${n1(x + long * 0.6 * Math.sin(a))} ${n1(y - long * 0.6 * Math.cos(a))} ${n1(x + long * Math.sin(b) * 1.25)} ${n1(y - long * Math.cos(b) * 1.25)}`;
    }).join('');
  }).join('');
  return `<path class="barb" d="${barbs}"/><path class="quill" d="M0 0Q0 -200 ${bend} -400"/>${place(bend, -404, 1, eye(36), Math.atan2(bend, 200) * 180 / Math.PI)}`;
}

/* ---------- Lamps ---------- */

const flame = (x, y, scale) => place(x, y, scale, '<path class="flame" d="M0 4C-13 -4 -9 -22 0 -42C9 -22 13 -4 0 4Z"/><path class="flame-in" d="M0 0C-6 -4 -4 -13 0 -22C4 -13 6 -4 0 0Z"/>');
const glow = (x, y, r) => `<circle class="glow" cx="${x}" cy="${y}" r="${r}" fill="url(#glow)"/>`;
const glowPaint = '<defs><radialGradient id="glow"><stop class="light"/><stop class="light" offset=".35" stop-opacity=".42"/><stop class="light" offset="1" stop-opacity="0"/></radialGradient></defs>';
// A brass lamp standing on 0,0, with five wicks
const brassLamp = () => glowPaint + glow(0, -330, 230) +
  both(`<path class="brass" d="M-1 0H82V-10C80 -24 62 -28 48 -36C32 -46 22 -58 18 -74C30 -78 30 -90 17 -94C10 -112 10 -128 14 -146C27 -150 27 -163 14 -167C9 -190 9 -210 14 -230C28 -234 28 -246 16 -250C20 -262 34 -268 52 -272C86 -278 108 -288 114 -304H-1"/>
    <path class="gleam" d="M0 -10H80M0 -36H47M0 -74H18M0 -94H17M0 -146H14M0 -167H14M0 -230H14M0 -250H16M30 -276C60 -282 82 -288 94 -296"/>`) +
  `<ellipse class="brass oil" cy="-304" rx="114" ry="15"/>${flame(-62, -314, 0.9)}${flame(62, -314, 0.9)}` +
  both(`<path class="brass" d="M-1 -300H15C9 -316 9 -330 15 -340C28 -346 28 -360 14 -366C9 -380 14 -392 10 -404C7 -414 3 -424 0 -440L-1 -438"/><path class="gleam" d="M0 -340H15M0 -366H14"/>`) +
  flame(-112, -303, 1) + flame(112, -303, 1) + flame(0, -289, 1.15);
const clayLamp = () => glow(0, -40, 105) + `<path class="clay" d="M-62 -26C-54 6 -30 18 0 18C30 18 54 6 62 -26Z"/><ellipse class="clay oil" cy="-26" rx="62" ry="11"/>
  <path class="gleam" d="M-50 -4Q0 16 50 -4"/>${flame(0, -20, 1.25)}`;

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
  {
    id: 'peacock',
    draw: () => svg('bird-one one', '-250 -345 500 345', peacock()) + svg('feathers two', '0 0 500 500',
      place(520, 500, 1, feather(-90), -52) + place(520, 510, 1.08, feather(-90), -27) + place(520, 520, 1, feather(-80), -4)) + drops('gold', lowSpeckles)
  },
  {
    id: 'lotus',
    draw: () => wash('w1') + svg('blooms', '0 0 400 400',
      lotus(118, 190, 0.95, -8) + lotus(80, 400, 2, 14) + lotus(300, 372, 0.6, 6)) + drops('red', lowSpeckles.slice(0, 7))
  },
  { id: 'valluvar', draw: () => `<div class="art">${lotusKolam()}${valluvar()}</div>` },
  {
    id: 'kolam',
    draw: () => pulliKolam('k1 one', [1, 3, 5, 7, 9, 7, 5, 3, 1], (x, y) => Math.abs(x) + Math.abs(y) === 2.5) + pulliKolam('k2 one', [1, 3, 5, 3, 1]) +
      pulliKolam('band two', Array(3).fill(61), (x, y) => y === 0 && Math.abs(x) % 3 === 1.5)
  },
  {
    id: 'pond',
    draw: () => '<div class="sun"></div>' + mist('mist-1') + mist('mist-2') + drops('red', speckles) + drops('green', lowSpeckles) + pond()
  },
  {
    id: 'lamp',
    draw: () => svg('lamps one', '-120 -440 240 440', brassLamp()) +
      svg('lamps two', '0 0 5200 130', glowPaint + range(26).map(i => place(100 + i * 200, 104, 1, clayLamp())).join(''))
  },
  {
    id: 'kumkum',
    draw: () => goldMandala('m1') + goldMandala('m2')
  },
  {
    id: 'palmyra',
    draw: () => orb() + birds('') + land() + svg('grove one', '0 0 460 470', place(120, 470, 0.8, palmyra(330), 0) + place(215, 462, 0.62, palmyra(300, -3)) + place(330, 470, 1, palmyra(370, 2))) +
      svg('grove two', '0 0 900 330', [[70, .5, 330, 2], [215, .72, 300, -2], [380, .45, 360, 0], [520, .6, 330, 3], [700, .8, 310, -2], [830, .5, 340, 2]].map(([x, k, h, lean]) => place(x, 330, k, palmyra(h, lean))).join(''))
  }
];

// The colour sets, in wallpaper.css
export const tints = ['sandal', 'turmeric', 'leaf', 'indigo', 'dusk', 'palm', 'kumkum', 'night'];

// A whole number gives one mix of art, colours and place, always the same one. Neighbouring
// numbers differ in art and colours, and 352 in a row are all different
export const mix = (seed) => {
  const place = seed + Math.floor(seed / (wallpapers.length * tints.length));
  return {
    art: wallpapers[seed % wallpapers.length].id,
    tint: tints[seed * 3 % tints.length],
    flip: place % 2 === 1,
    alt: (place >> 1) % 2 === 1
  };
};
