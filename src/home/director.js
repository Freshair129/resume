// The home page's scroll score.
//
// React renders the chapters once; this module drives everything that moves.
// On each frame it reads the scroll position, works out one blended scene key,
// draws the point field for that key, and writes a few CSS variables that the
// stylesheet turns into captions, word reveals and the film strip.
//
// Chapters describe themselves in markup:
//   data-room="d|p|m"        the flat colour field the chapter sits in
//   data-scenes="a,b,c"      formations shown while the chapter is on screen
//   data-holds="0-.2,.3-.5"  for pinned chapters: where each formation rests
//   data-progress="pin|pass" writes --p (0..1) on the element
//   data-steps="4"           writes data-step (0-based) from --p

import { buildFormations, buildTraits } from './formations';

const INK = { d: 'rgb(236 241 230)', p: 'rgb(14 42 36)', m: 'rgb(14 42 36)' };
const MARK = { d: 'rgb(245 179 1)', p: 'rgb(14 42 36)', m: 'rgb(14 42 36)' };

const FULL = [-0.04, -0.04, 1.04, 1.04];
const SUBJECT = { wide: [0.5, 0.18, 0.94, 0.84], narrow: [0.1, 0.105, 0.9, 0.39] };
const ANCHORS = {
  scatter: { wide: FULL, narrow: FULL },
  dust: { wide: FULL, narrow: FULL },
  holes: { wide: FULL, narrow: FULL },
  grid: { wide: [0.58, 0.4, 0.955, 0.84], narrow: [0.14, 0.335, 0.86, 0.535] },
  calendar: SUBJECT,
  floor: SUBJECT,
  bars: SUBJECT,
  piles: SUBJECT,
  ledger: SUBJECT,
  bloom: { wide: [0.56, 0, 1.5, 1.5], narrow: [0.3, 0.7, 1.5, 1.5] },
  rule: { wide: [0.05, 0.928, 0.9, 0.942], narrow: [0.055, 0.93, 0.78, 0.942] },
};

const MORPH_STAGGER = 0.34;
const INTRO_MS = 1900;
const POINTER_RADIUS = 140;
const POINTER_PUSH = 34;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mod = (a, n) => ((a % n) + n) % n;

const parseHolds = (value, count) => {
  if (!value) return null;
  const holds = value.split(',').map((pair) => pair.split('-').map(Number));
  return holds.length === count && holds.every((h) => h.length === 2 && h.every(Number.isFinite)) ? holds : null;
};

export function createDirector({ root, canvas, header }) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const navLinks = header ? Array.from(header.querySelectorAll('[data-chapter]')) : [];

  let width = 0;
  let height = 0;
  let count = 0;
  let forms = null;
  let traits = null;
  let chapters = [];
  let stops = [];
  let progressEls = [];
  let key = 0;
  let frame = 0;
  let last = 0;
  let started = 0;
  let disposed = false;
  let measureQueued = false;
  let activeChapter = '';
  let headerRoom = '';
  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, on: false };

  const sizeCanvas = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    width = w;
    height = h;
    const wanted = Math.max(700, Math.min(2100, Math.round((w * h) / 820)));
    if (!forms || Math.abs(wanted - count) / count > 0.18) {
      count = wanted;
      forms = buildFormations(count);
      traits = buildTraits(count);
    }
  };

  const measure = () => {
    measureQueued = false;
    if (disposed) return;
    sizeCanvas();
    const scrollY = window.scrollY;

    chapters = Array.from(root.querySelectorAll('.hm-sec[data-room]')).map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        el,
        id: el.id,
        room: el.dataset.room,
        top: rect.top + scrollY,
        height: rect.height,
        scenes: (el.dataset.scenes || '').split(',').map((name) => name.trim()).filter((name) => forms[name]),
        holds: el.dataset.holds,
        pinned: el.dataset.progress === 'pin',
      };
    });

    const raw = [];
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - height);
    for (const chapter of chapters) {
      const { scenes, top } = chapter;
      if (scenes.length === 0) continue;
      const holds = parseHolds(chapter.holds, scenes.length);
      if (scenes.length === 1 || !holds) {
        let a = top - height * 0.45;
        let b = top + chapter.height - height * 0.55;
        if (b < a) a = b = (a + b) / 2;
        raw.push({ scene: scenes[0], a, b });
      } else {
        // A pinned chapter is scored over its pin travel. A flowing one is scored from the
        // moment it takes over the screen to the last scroll position that shows it.
        const from = chapter.pinned ? top : top - height * 0.45;
        const to = Math.max(from + 1, Math.min(top + chapter.height - height, maxScroll));
        scenes.forEach((scene, i) => {
          raw.push({ scene, a: from + (to - from) * holds[i][0], b: from + (to - from) * holds[i][1] });
        });
      }
    }
    stops = [];
    for (const stop of raw) {
      const prev = stops[stops.length - 1];
      if (prev && prev.scene === stop.scene) {
        prev.b = Math.max(prev.b, stop.b);
      } else {
        if (prev && stop.a <= prev.b) stop.a = prev.b + 1;
        if (stop.b < stop.a) stop.b = stop.a;
        stops.push(stop);
      }
    }

    progressEls = Array.from(root.querySelectorAll('[data-progress]')).map((el) => {
      const rect = el.getBoundingClientRect();
      const strip = el.querySelector('[data-strip]');
      if (strip) {
        const travel = Math.max(0, strip.offsetWidth - el.clientWidth);
        el.style.setProperty('--travel', `${travel}px`);
      }
      return {
        el,
        mode: el.dataset.progress,
        top: rect.top + scrollY,
        height: rect.height,
        steps: Number(el.dataset.steps) || 0,
        scale: Number(el.dataset.scale) || 0,
        value: -1,
        step: -1,
      };
    });
  };

  const queueMeasure = () => {
    if (measureQueued) return;
    measureQueued = true;
    window.requestAnimationFrame(measure);
  };

  const keyAt = (y) => {
    if (stops.length === 0) return 0;
    for (let i = 0; i < stops.length; i += 1) {
      if (y < stops[i].a) {
        if (i === 0) return 0;
        const gap = stops[i].a - stops[i - 1].b;
        return y <= stops[i - 1].b ? i - 1 : i - 1 + (y - stops[i - 1].b) / gap;
      }
    }
    return stops.length - 1;
  };

  // Turn a formation and its anchor into numbers the point loop can use.
  const frameOf = (name, time, scrollY) => {
    const form = forms[name];
    const anchor = (ANCHORS[name] || ANCHORS.scatter)[width < 820 ? 'narrow' : 'wide'];
    const x0 = anchor[0] * width;
    const y0 = anchor[1] * height;
    const w = (anchor[2] - anchor[0]) * width;
    const h = (anchor[3] - anchor[1]) * height;
    const out = { form, kind: form.fit, ox: x0, oy: y0, sx: w, sy: h, cos: 1, sin: 0, cx: 0, cy: 0 };
    if (form.fit === 'contain') {
      const boxH = Math.min(h, w / form.aspect);
      const boxW = boxH * form.aspect;
      out.ox = x0 + (w - boxW) / 2;
      out.oy = y0 + (h - boxH) / 2;
      out.sx = boxW;
      out.sy = boxH;
      if (form.spin && !reduced.matches) {
        const angle = time * 0.00004 + scrollY * 0.0007;
        out.kind = 'spin';
        out.cos = Math.cos(angle);
        out.sin = Math.sin(angle);
        out.cx = out.ox + boxW / 2;
        out.cy = out.oy + boxH / 2;
      }
    } else if (form.fit === 'holes') {
      const wide = width >= 820;
      out.pitch = wide ? 28 : 22;
      out.margin = wide ? 24 : 9;
      out.radius = wide ? 3.8 : 2.6;
      out.rows = Math.ceil(height / out.pitch) + 2;
      out.span = out.rows * out.pitch;
      out.shift = scrollY;
    }
    return out;
  };

  const place = (f, i, baseRadius, into) => {
    const { form } = f;
    if (f.kind === 'holes') {
      const slots = f.rows * 2;
      const slot = i % slots;
      const row = slot >> 1;
      into.x = slot & 1 ? width - f.margin : f.margin;
      into.y = mod(row * f.pitch - f.shift, f.span) - f.pitch;
      into.a = i < slots ? 0.94 : 0;
      into.s = f.radius / baseRadius;
      into.accent = 0;
      into.paperOnly = 1;
      return;
    }
    into.paperOnly = 0;
    into.a = form.a[i];
    into.s = form.s[i];
    into.accent = form.accent[i];
    let x = f.ox + form.x[i] * f.sx;
    let y = f.oy + form.y[i] * f.sy;
    if (f.kind === 'spin') {
      const dx = x - f.cx;
      const dy = y - f.cy;
      x = f.cx + dx * f.cos - dy * f.sin;
      y = f.cy + dx * f.sin + dy * f.cos;
    }
    into.x = x;
    into.y = y;
  };

  const A = { x: 0, y: 0, a: 0, s: 0, accent: 0, paperOnly: 0 };
  const B = { x: 0, y: 0, a: 0, s: 0, accent: 0, paperOnly: 0 };
  const S = { x: 0, y: 0, a: 0, s: 0, accent: 0, paperOnly: 0 };

  const draw = (time, scrollY, intro) => {
    ctx.clearRect(0, 0, width, height);
    if (stops.length === 0) return;

    const index = Math.min(stops.length - 1, Math.floor(key));
    const next = Math.min(stops.length - 1, index + 1);
    const t = next === index ? 0 : key - index;
    const fa = frameOf(stops[index].scene, time, scrollY);
    const fb = t > 0 ? frameOf(stops[next].scene, time, scrollY) : fa;
    const fs = intro < 1 ? frameOf('scatter', time, scrollY) : null;
    const still = reduced.matches;
    const baseRadius = width < 820 ? 1.15 : 1.4;
    const jitter = still ? 0 : fa.form.jitter + (fb.form.jitter - fa.form.jitter) * t;
    const seconds = time / 1000;

    // Rooms on screen, top to bottom, in viewport coordinates.
    const rooms = [];
    for (const chapter of chapters) {
      const bottom = chapter.top + chapter.height - scrollY;
      if (bottom <= 0 || chapter.top - scrollY >= height) continue;
      rooms.push({ bottom, room: chapter.room });
    }
    const lastRoom = rooms.length ? rooms[rooms.length - 1].room : 'd';

    const usePointer = pointer.on && !still;
    let fill = '';
    const { delay, curl, phase } = traits;

    for (let i = 0; i < count; i += 1) {
      place(fa, i, baseRadius, A);
      let x = A.x;
      let y = A.y;
      let alpha = A.a;
      let size = A.s;
      let accent = A.accent;
      let paperOnly = A.paperOnly;

      if (t > 0) {
        place(fb, i, baseRadius, B);
        const local = ease(clamp01((t - delay[i] * (still ? 0 : 1)) / (1 - MORPH_STAGGER)));
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        x = A.x + dx * local;
        y = A.y + dy * local;
        if (!still && local > 0 && local < 1) {
          const bend = Math.sin(Math.PI * local) * curl[i] * 0.14;
          x -= dy * bend;
          y += dx * bend;
        }
        alpha = A.a + (B.a - A.a) * local;
        size = A.s + (B.s - A.s) * local;
        accent = local > 0.5 ? B.accent : A.accent;
        paperOnly = A.paperOnly * (1 - local) + B.paperOnly * local;
      }

      if (jitter > 0) {
        x += Math.sin(seconds * 0.5 + phase[i]) * jitter;
        y += Math.cos(seconds * 0.43 + phase[i] * 1.7) * jitter;
      }

      if (fs) {
        place(fs, i, baseRadius, S);
        const local = ease(clamp01((intro - delay[i] * 0.9) / (1 - MORPH_STAGGER * 0.9)));
        x = S.x + Math.sin(seconds * 0.5 + phase[i]) * 5 * (1 - local) + (x - S.x) * local;
        y = S.y + (y - S.y) * local;
        alpha = S.a + (alpha - S.a) * local;
        size = S.s + (size - S.s) * local;
        if (local < 0.6) accent = 0;
      }

      if (usePointer) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < POINTER_RADIUS * POINTER_RADIUS && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / POINTER_RADIUS) ** 2 * POINTER_PUSH;
          x += (dx / dist) * force;
          y += (dy / dist) * force;
        }
      }

      if (alpha <= 0.01 || x < -8 || x > width + 8 || y < -8 || y > height + 8) continue;

      let room = lastRoom;
      for (let r = 0; r < rooms.length; r += 1) {
        if (y < rooms[r].bottom) {
          room = rooms[r].room;
          break;
        }
      }
      if (paperOnly > 0 && room !== 'p') alpha *= 1 - paperOnly;
      if (alpha <= 0.01) continue;

      const colour = accent ? MARK[room] : INK[room];
      if (colour !== fill) {
        fill = colour;
        ctx.fillStyle = colour;
      }
      ctx.globalAlpha = alpha;
      const radius = baseRadius * size;
      if (radius < 1.7) {
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };

  const writeInterface = (scrollY) => {
    const max = Math.max(1, document.documentElement.scrollHeight - height);
    if (header) {
      header.style.setProperty('--prog', clamp01(scrollY / max).toFixed(4));
      const barLine = scrollY + header.offsetHeight / 2;
      let room = 'd';
      let current = '';
      const middle = scrollY + height * 0.5;
      for (const chapter of chapters) {
        if (barLine >= chapter.top && barLine < chapter.top + chapter.height) room = chapter.room;
        if (middle >= chapter.top && middle < chapter.top + chapter.height) current = chapter.id;
      }
      if (room !== headerRoom) {
        headerRoom = room;
        header.dataset.room = room;
      }
      if (current !== activeChapter) {
        activeChapter = current;
        for (const link of navLinks) {
          if (link.dataset.chapter === current) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
      }
    }

    for (const item of progressEls) {
      const p = item.mode === 'pin'
        ? clamp01((scrollY - item.top) / Math.max(1, item.height - height))
        : clamp01((scrollY + height - item.top) / Math.max(1, item.height + height));
      if (Math.abs(p - item.value) > 0.0004) {
        item.value = p;
        item.el.style.setProperty('--p', p.toFixed(4));
        if (item.scale) item.el.style.setProperty('--pw', (p * item.scale).toFixed(3));
      }
      if (item.steps) {
        const step = Math.min(item.steps - 1, Math.floor(p * item.steps));
        if (step !== item.step) {
          item.step = step;
          item.el.dataset.step = String(step);
        }
      }
    }
  };

  const tick = (time) => {
    if (disposed) return;
    frame = window.requestAnimationFrame(tick);
    if (document.hidden) return;
    if (!started) started = time;
    const dt = Math.min(64, time - (last || time));
    last = time;
    const scrollY = window.scrollY;

    const target = keyAt(scrollY);
    key = reduced.matches ? target : key + (target - key) * (1 - Math.exp(-dt * 0.011));
    if (Math.abs(target - key) < 0.0005) key = target;

    if (pointer.on) {
      pointer.x += (pointer.tx - pointer.x) * 0.2;
      pointer.y += (pointer.ty - pointer.y) * 0.2;
    }

    const intro = reduced.matches ? 1 : clamp01((time - started - 250) / INTRO_MS);
    writeInterface(scrollY);
    draw(time, scrollY, intro);
  };

  const onPointerMove = (event) => {
    if (!finePointer.matches) return;
    pointer.tx = event.clientX;
    pointer.ty = event.clientY;
    if (!pointer.on) {
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
      pointer.on = true;
    }
  };
  const onPointerLeave = () => {
    pointer.on = false;
  };

  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(queueMeasure);
  observer?.observe(root);
  window.addEventListener('resize', queueMeasure);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  document.fonts?.ready.then(queueMeasure).catch(() => {});

  measure();
  key = keyAt(window.scrollY);
  frame = window.requestAnimationFrame(tick);

  return {
    destroy() {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', queueMeasure);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    },
  };
}
