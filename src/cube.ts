// A self-solving Rubik's cube drawn as SVG polygons. No dependencies.
// It scrambles itself with random turns, then plays them back in reverse until solved, and repeats.
const NS = 'http://www.w3.org/2000/svg';
type Vec = [number, number, number];
type Axis = 0 | 1 | 2;

export interface CubeColors { px: string; nx: string; py: string; ny: string; pz: string; nz: string; body: string }
export const DEFAULT_COLORS: CubeColors = {
  px: '#e5484d', nx: '#f08c3a', py: '#fafaf9', ny: '#f2c94c', pz: '#2f7ef0', nz: '#22a06b', body: '#1d1d22',
};

export function rot(v: readonly number[], axis: Axis, a: number): Vec {
  const c = Math.cos(a), s = Math.sin(a), [x, y, z] = v;
  if (axis === 0) return [x, y * c - z * s, y * s + z * c];
  if (axis === 1) return [x * c + z * s, y, -x * s + z * c];
  return [x * c - y * s, x * s + y * c, z];
}
const snap = (v: Vec): Vec => v.map(n => Math.round(n * 100) / 100) as Vec;
const layerOf = (c: Vec, axis: Axis) => (c[axis] > 0.5 ? 1 : c[axis] < -0.5 ? -1 : 0);
const others = (axis: Axis) => ([0, 1, 2] as Axis[]).filter(a => a !== axis) as [Axis, Axis];
const QUAD = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

interface Sticker { center: Vec; n: Vec; base: Vec[]; face: Vec[]; color: string }
interface Move { axis: Axis; layer: number; dir: number }

function buildStickers(colors: CubeColors): Sticker[] {
  const st: Sticker[] = [];
  for (const axis of [0, 1, 2] as Axis[]) for (const sign of [1, -1]) {
    const [u, v] = others(axis);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const corner = (du: number, dv: number, inset: number): Vec => {
        const p: Vec = [0, 0, 0]; p[axis] = sign * 1.5; p[u] = i + du * inset; p[v] = j + dv * inset; return p;
      };
      const n: Vec = [0, 0, 0]; n[axis] = sign;
      const key = ((sign > 0 ? 'p' : 'n') + 'xyz'[axis]) as keyof CubeColors;
      st.push({
        center: corner(0, 0, 0), n,
        base: QUAD.map(([a, b]) => corner(a, b, 0.5)),
        face: QUAD.map(([a, b]) => corner(a, b, 0.4)),
        color: colors[key],
      });
    }
  }
  return st;
}

/** Camera used by the cube; shared with the forge so the orb dots line up with the stickers. */
export const VIEW = { sc: 15.5, pitch: -0.52, yaw: (now: number, speed = 1) => now * 0.00035 * speed + 0.6 };

export interface CubeOptions {
  /** Rendered width and height in px. Default 72. */
  size?: number;
  /** Scramble length. Default 14. */
  moves?: number;
  /** Animation speed multiplier. Default 1. */
  speed?: number;
  /** Draw the scrambled cube but do not turn until `start()`. */
  paused?: boolean;
  colors?: Partial<CubeColors>;
}
export interface ProjectedFace { pts: [number, number][]; color: string; shade: number }
export interface CubeController {
  /** Finish the current solve quickly, stop on a solved cube, then call `cb`. */
  finish(cb?: () => void): void;
  start(): void;
  /** Fraction of the current solve that is done, 0–1. */
  progress(): number;
  stickers(): { center: Vec; n: Vec; color: string }[];
  /** Visible sticker faces from the last frame, in viewBox (0–100) coordinates. */
  faces(): ProjectedFace[];
  destroy(): void;
}

export function mountCube(svg: SVGSVGElement, opts: CubeOptions = {}): CubeController {
  const { size = 72, moves = 14, speed = 1 } = opts;
  let paused = !!opts.paused;
  const colors = { ...DEFAULT_COLORS, ...opts.colors };
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('width', String(size)); svg.setAttribute('height', String(size));
  svg.classList.add('of-cubesvg');
  const stickers = buildStickers(colors);
  // One polygon pair per sticker plus two for the cut planes of a turning layer.
  const polys = Array.from({ length: stickers.length + 2 }, () => {
    const g = document.createElementNS(NS, 'g');
    const b = document.createElementNS(NS, 'polygon'), f = document.createElementNS(NS, 'polygon');
    b.setAttribute('fill', colors.body); b.setAttribute('stroke', colors.body); b.setAttribute('stroke-width', '1.2'); b.setAttribute('stroke-linejoin', 'round');
    f.setAttribute('stroke-linejoin', 'round'); f.setAttribute('stroke-width', '1.6');
    g.append(b, f); svg.appendChild(g); return { g, b, f };
  });

  const turn = (m: Move, a: number) => stickers.forEach(s => {
    if (layerOf(s.center, m.axis) !== m.layer) return;
    const r = (p: Vec) => snap(rot(p, m.axis, a));
    s.center = r(s.center); s.n = r(s.n); s.base = s.base.map(r); s.face = s.face.map(r);
  });
  const randomMoves = (n: number) => {
    const out: Move[] = []; let last = -1;
    while (out.length < n) {
      const axis = Math.floor(Math.random() * 3) as Axis; if (axis === last) continue; last = axis;
      out.push({ axis, layer: Math.random() < 0.5 ? -1 : 1, dir: Math.random() < 0.5 ? 1 : -1 });
    }
    return out;
  };

  // Phases: solving -> solved (hold) -> scrambling -> solving ...
  // history holds the moves applied since the solved state; solving replays it in reverse.
  type Phase = 'solving' | 'solved' | 'scrambling';
  let lastFaces: ProjectedFace[] = [];
  let phase: Phase = 'solving', cur: (Move & { kind: Phase }) | null = null, t0 = 0, hold = 0;
  let finishing = false, onDone: (() => void) | null = null, raf = 0, dead = false;
  const history = randomMoves(moves);
  history.forEach(m => turn(m, (m.dir * Math.PI) / 2));
  const inverse = () => history.slice().reverse().map(m => ({ ...m, dir: -m.dir }));
  let queue: Move[] = inverse(), solvedCount = 0;
  const total = () => solvedCount + queue.length + (cur ? 1 : 0);
  const dur = () => (phase === 'scrambling' ? 140 : finishing ? 120 : 420) / speed;
  const gap = () => (phase === 'scrambling' ? 20 : finishing ? 20 : 160) / speed;
  const done = () => { if (onDone) { const cb = onDone; onDone = null; cb(); } };

  function frame(now: number) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (paused) { draw(now, null); return; }
    if (!cur && now >= hold) {
      if (queue.length) { cur = { ...queue.shift()!, kind: phase }; t0 = now; }
      else if (phase === 'solving' && history.length) queue = inverse();
      else if (phase === 'solving') { phase = 'solved'; hold = now + (finishing ? 1e12 : 1100); if (finishing) done(); }
      else if (phase === 'solved') { phase = 'scrambling'; queue = randomMoves(moves); }
      else { phase = 'solving'; solvedCount = 0; queue = inverse(); }
    }
    let partial: { m: Move; a: number } | null = null;
    if (cur) {
      const k = Math.min(1, (now - t0) / dur()), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      partial = { m: cur, a: (cur.dir * e * Math.PI) / 2 };
      if (k >= 1) {
        turn(cur, (cur.dir * Math.PI) / 2);
        if (cur.kind === 'solving') { history.pop(); solvedCount++; } else history.push(cur);
        partial = null; cur = null; hold = now + gap();
      }
    }
    draw(now, partial);
  }

  interface Item { n: Vec; z: number; base: Vec[]; face?: Vec[]; color?: string; plane?: boolean }
  function draw(now: number, partial: { m: Move; a: number } | null) {
    const yaw = VIEW.yaw(now, speed);
    const view = (p: Vec) => rot(rot(p, 1, yaw), 0, VIEW.pitch);
    const items: Item[] = stickers.map(s => {
      const live = partial && layerOf(s.center, partial.m.axis) === partial.m.layer;
      const tf = (p: Vec) => view(live ? rot(p, partial!.m.axis, partial!.a) : p);
      const n = tf(s.n), c = tf(s.center);
      return { n, z: c[2] + n[2] * 0.01, base: s.base.map(tf), face: s.face.map(tf), color: s.color };
    });
    if (partial) {
      // Dark cut planes so the turning layer never shows a hole.
      const { axis, layer } = partial.m, [u, v] = others(axis);
      const quad = QUAD.map(([a, b]) => { const q: Vec = [0, 0, 0]; q[axis] = layer * 0.5; q[u] = a * 1.5; q[v] = b * 1.5; return q; });
      for (const moving of [true, false]) {
        const pts = quad.map(q => view(moving ? rot(q, axis, partial.a) : q));
        items.push({ plane: true, n: [0, 0, 1], z: pts.reduce((t, q) => t + q[2], 0) / 4, base: pts });
      }
    }
    items.sort((a, b) => a.z - b.z);
    lastFaces = [];
    const sc = VIEW.sc, pt = (p: Vec) => `${(50 + p[0] * sc).toFixed(2)},${(50 - p[1] * sc).toFixed(2)}`;
    items.forEach((it, i) => {
      const P = polys[i];
      if (!it.plane && it.n[2] <= 0.02) { P.g.style.display = 'none'; return; }
      P.g.style.display = '';
      P.b.setAttribute('points', it.base.map(pt).join(' '));
      if (it.plane) { P.f.style.display = 'none'; return; }
      P.f.style.display = '';
      P.f.setAttribute('points', it.face!.map(pt).join(' '));
      P.f.setAttribute('fill', it.color!); P.f.setAttribute('stroke', it.color!);
      const shade = 0.72 + 0.28 * Math.max(0, it.n[2]);
      P.f.style.filter = `brightness(${shade.toFixed(2)})`;
      lastFaces.push({ pts: it.face!.map(p => [50 + p[0] * sc, 50 - p[1] * sc] as [number, number]), color: it.color!, shade });
    });
    for (let i = items.length; i < polys.length; i++) polys[i].g.style.display = 'none';
  }
  raf = requestAnimationFrame(frame);

  return {
    finish(cb) {
      finishing = true; onDone = cb || null;
      if (phase === 'scrambling') { phase = 'solving'; solvedCount = 0; queue = []; }
      if (phase === 'solved') { hold = 1e12; done(); }
    },
    start() { paused = false; },
    progress: () => (phase === 'solving' ? solvedCount / Math.max(1, total()) : phase === 'solved' ? 1 : 0),
    stickers: () => stickers.map(s => ({ center: s.center.slice() as Vec, n: s.n.slice() as Vec, color: s.color })),
    faces: () => lastFaces,
    destroy() { dead = true; cancelAnimationFrame(raf); svg.innerHTML = ''; },
  };
}
