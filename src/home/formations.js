// Point formations for the home-page stage.
//
// One set of points is rearranged into every shape on the page. Each formation
// stores, per point: x and y in its own 0..1 box, a size multiplier, an alpha
// and an accent flag. A frame is a pure function of scroll and time, so nothing
// here keeps state.
//
// The shapes are illustrations of kinds of work (a calendar, a floor team,
// ranked bars, piles of documents, a ledger). They do not plot real figures.

const TAU = Math.PI * 2;
const GOLDEN = 2.399963229728653;

const mulberry32 = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const make = (n, opts) => ({
  x: new Float32Array(n),
  y: new Float32Array(n),
  s: new Float32Array(n).fill(1),
  a: new Float32Array(n).fill(1),
  accent: new Uint8Array(n),
  aspect: 1,
  fit: 'contain',
  jitter: 0,
  ...opts,
});

// Spread `total` points over `weights` so the counts add up exactly.
const allot = (total, weights) => {
  const sum = weights.reduce((acc, w) => acc + w, 0);
  const counts = weights.map((w) => Math.floor((total * w) / sum));
  let left = total - counts.reduce((acc, c) => acc + c, 0);
  for (let i = 0; left > 0; i = (i + 1) % counts.length, left -= 1) counts[i] += 1;
  return counts;
};

// A w x h lattice holding `count` points, filled row by row.
const latticeDims = (count, ratio) => {
  const cols = Math.max(1, Math.round(Math.sqrt(count * ratio)));
  const rows = Math.max(1, Math.ceil(count / cols));
  return { cols, rows };
};

const scatter = (n, seed, alphaLow, alphaHigh, jitter) => {
  const f = make(n, { fit: 'fill', jitter });
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i += 1) {
    f.x[i] = rnd();
    f.y[i] = rnd();
    f.s[i] = 0.6 + rnd() * 1.5;
    f.a[i] = alphaLow + rnd() * (alphaHigh - alphaLow);
  }
  return f;
};

const grid = (n) => {
  const aspect = 1.2;
  const f = make(n, { aspect });
  const { cols, rows } = latticeDims(n, aspect);
  for (let i = 0; i < n; i += 1) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    f.x[i] = cols === 1 ? 0.5 : c / (cols - 1);
    f.y[i] = rows === 1 ? 0.5 : r / (rows - 1);
    f.a[i] = 0.92;
  }
  const mark = Math.floor(rows * 0.38) * cols + Math.floor(cols * 0.62);
  if (mark < n) {
    f.accent[mark] = 1;
    f.s[mark] = 3.4;
    f.a[mark] = 1;
  }
  return f;
};

// Seven days by five weeks. Booked days are solid, open days are faint.
const calendar = (n, seed) => {
  const aspect = 1.34;
  const f = make(n, { aspect });
  const rnd = mulberry32(seed);
  const cols = 7;
  const rows = 5;
  const cells = cols * rows;
  const counts = allot(n, new Array(cells).fill(1));
  const today = 2 * cols + 3;
  let i = 0;
  for (let cell = 0; cell < cells; cell += 1) {
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    const booked = cell === today || rnd() > 0.34;
    const dims = latticeDims(counts[cell], 1.25);
    for (let k = 0; k < counts[cell]; k += 1, i += 1) {
      const u = dims.cols === 1 ? 0.5 : (k % dims.cols) / (dims.cols - 1);
      const v = dims.rows === 1 ? 0.5 : Math.floor(k / dims.cols) / (dims.rows - 1);
      f.x[i] = (cx + 0.14 + u * 0.72) / cols;
      f.y[i] = (cy + 0.14 + v * 0.72) / rows;
      f.a[i] = booked ? 0.95 : 0.26;
      f.s[i] = booked ? 1 : 0.8;
      if (cell === today) f.accent[i] = 1;
    }
  }
  return f;
};

// Sixty-four people in four zones of sixteen. One of them is the manager.
const floor = (n) => {
  const aspect = 1.18;
  const f = make(n, { aspect });
  const people = 64;
  const counts = allot(n, new Array(people).fill(1));
  const pitch = 1 / 9.2;
  const radius = pitch * 0.34;
  let i = 0;
  for (let p = 0; p < people; p += 1) {
    const zone = Math.floor(p / 16);
    const inZone = p % 16;
    const zx = zone % 2;
    const zy = Math.floor(zone / 2);
    const gx = (zx * 5.2 + (inZone % 4) + 0.5) * pitch;
    const gy = (zy * 5.2 + Math.floor(inZone / 4) + 0.5) * pitch;
    const lead = p === 21;
    for (let k = 0; k < counts[p]; k += 1, i += 1) {
      const r = radius * Math.sqrt((k + 0.5) / counts[p]) * (lead ? 1.35 : 1);
      const th = k * GOLDEN;
      f.x[i] = gx + (Math.cos(th) * r) / aspect;
      f.y[i] = gy + Math.sin(th) * r;
      f.s[i] = 0.82;
      f.a[i] = 0.9;
      if (lead) f.accent[i] = 1;
    }
  }
  return f;
};

// Six ranked bars. Lengths are illustrative, not anyone's score.
const bars = (n) => {
  const aspect = 1.3;
  const f = make(n, { aspect });
  const lengths = [1, 0.8, 0.63, 0.47, 0.33, 0.2];
  const counts = allot(n, lengths);
  const lanes = 4;
  let i = 0;
  lengths.forEach((len, row) => {
    const perLane = Math.max(1, Math.ceil(counts[row] / lanes));
    const y0 = (row + 0.22) / lengths.length;
    const band = 0.5 / lengths.length;
    for (let k = 0; k < counts[row]; k += 1, i += 1) {
      const lane = k % lanes;
      const step = Math.floor(k / lanes);
      f.x[i] = perLane === 1 ? 0 : (step / (perLane - 1)) * len;
      f.y[i] = y0 + (lane / (lanes - 1)) * band;
      f.a[i] = 0.92;
      if (row === 0) f.accent[i] = 1;
    }
  });
  return f;
};

// Three unsorted piles of documents.
const piles = (n, seed) => {
  const aspect = 1.3;
  const f = make(n, { aspect, jitter: 2.2 });
  const rnd = mulberry32(seed);
  const centres = [
    [0.24, 0.3, 0.13, 0.5],
    [0.7, 0.36, 0.16, 0.3],
    [0.44, 0.76, 0.11, 0.2],
  ];
  const counts = allot(n, centres.map((c) => c[3]));
  let i = 0;
  centres.forEach(([cx, cy, spread], pile) => {
    for (let k = 0; k < counts[pile]; k += 1, i += 1) {
      const r = spread * Math.sqrt(-2 * Math.log(1 - rnd() * 0.985)) * 0.62;
      const th = rnd() * TAU;
      f.x[i] = cx + (Math.cos(th) * r) / aspect;
      f.y[i] = cy + Math.sin(th) * r;
      f.s[i] = 0.7 + rnd() * 1.1;
      f.a[i] = 0.5 + rnd() * 0.45;
    }
  });
  return f;
};

// A ledger: a ruled head, then rows of cells. One row is marked.
const ledger = (n, seed) => {
  const aspect = 1.3;
  const f = make(n, { aspect });
  const rnd = mulberry32(seed);
  const widths = [0.3, 0.14, 0.2, 0.18, 0.18];
  const rows = 13;
  const marked = 5;
  const headCount = Math.round(n * 0.1);
  let i = 0;
  for (let k = 0; k < headCount; k += 1, i += 1) {
    const half = Math.ceil(headCount / 2);
    const line = k < half ? 0 : 1;
    const along = line === 0 ? k / Math.max(1, half - 1) : (k - half) / Math.max(1, headCount - half - 1);
    f.x[i] = along;
    f.y[i] = line === 0 ? 0 : 0.028;
    f.a[i] = 0.95;
  }
  const cellSpecs = [];
  for (let r = 0; r < rows; r += 1) {
    let x0 = 0;
    widths.forEach((w, c) => {
      const fill = c === 0 ? 0.5 + rnd() * 0.42 : 0.34 + rnd() * 0.5;
      cellSpecs.push({ r, x0: c === 0 ? x0 : x0 + w * (1 - fill) - w * 0.08, len: w * fill, c });
      x0 += w;
    });
  }
  const counts = allot(n - headCount, cellSpecs.map((cell) => cell.len));
  cellSpecs.forEach((cell, index) => {
    const y = 0.1 + (cell.r / (rows - 1)) * 0.9;
    for (let k = 0; k < counts[index]; k += 1, i += 1) {
      f.x[i] = cell.x0 + (counts[index] === 1 ? 0 : (k / (counts[index] - 1)) * cell.len);
      f.y[i] = y;
      f.a[i] = 0.9;
      if (cell.r === marked) f.accent[i] = 1;
    }
  });
  return f;
};

// Feed holes down both edges of continuous paper. Positions are worked out
// per frame in the stage, because the holes travel with the page.
const holes = (n) => make(n, { fit: 'holes' });

// A flower head: the same count of points on a golden-angle spiral.
const bloom = (n) => {
  const f = make(n, { aspect: 1, spin: true });
  for (let i = 0; i < n; i += 1) {
    const r = Math.sqrt((i + 0.5) / n) * 0.5;
    const th = i * GOLDEN;
    f.x[i] = 0.5 + Math.cos(th) * r;
    f.y[i] = 0.5 + Math.sin(th) * r;
    f.s[i] = 0.75 + (i / n) * 1.5;
    f.a[i] = 0.9;
  }
  return f;
};

// The double rule that closes a ledger, ending in one marked point.
const rule = (n) => {
  const f = make(n, { fit: 'fill' });
  const half = Math.ceil(n / 2);
  for (let i = 0; i < n; i += 1) {
    const row = i < half ? 0 : 1;
    const k = row === 0 ? i : i - half;
    const span = row === 0 ? half : n - half;
    f.x[i] = span <= 1 ? 0 : k / (span - 1);
    f.y[i] = row;
    f.a[i] = 0.95;
  }
  f.accent[n - 1] = 1;
  f.s[n - 1] = 3.2;
  f.y[n - 1] = 0.5;
  return f;
};

export const buildFormations = (n) => ({
  scatter: scatter(n, 11, 0.22, 0.9, 5),
  grid: grid(n),
  calendar: calendar(n, 23),
  floor: floor(n),
  bars: bars(n),
  piles: piles(n, 37),
  ledger: ledger(n, 41),
  holes: holes(n),
  bloom: bloom(n),
  dust: scatter(n, 53, 0.08, 0.34, 7),
  rule: rule(n),
});

// Per-point constants shared by every formation: a morph delay, a curl for the
// path between two shapes, and a phase for idle drift.
export const buildTraits = (n) => {
  const rnd = mulberry32(71);
  const delay = new Float32Array(n);
  const curl = new Float32Array(n);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    delay[i] = rnd() * 0.34;
    curl[i] = rnd() * 2 - 1;
    phase[i] = rnd() * TAU;
  }
  return { delay, curl, phase };
};
