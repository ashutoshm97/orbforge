// The forge: an orb of dots flies together into a scrambled cube, the cube solves itself while
// output is generated, then its stickers unfold into the finished artifact.
import { mountCube, rot, VIEW, type CubeColors } from './cube.js';
import { renderArtifact, type RenderOptions } from './artifact/render.js';
import { KINDS } from './artifact/kinds.js';
import type { Artifact, ArtifactKind } from './artifact/types.js';

const NS = 'http://www.w3.org/2000/svg', SIZE = 140;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const rgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clock = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function tileColor(t: Element) {
  if (t instanceof SVGElement) return t.getAttribute('fill') || '#eef0f3';
  const bg = getComputedStyle(t).backgroundColor;
  return !bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent' ? '#f1f2f4' : bg;
}

export type ForgePhase = 'orb' | 'morph' | 'cube' | 'solving' | 'unfolding' | 'done' | 'cancelled';
export interface ForgeOptions extends RenderOptions {
  /** Shorter orb and morph phases, for when the output is already known. */
  quick?: boolean;
  /** Animation speed multiplier. Default 1. */
  speed?: number;
  /** Orb dot color, as #rrggbb. Default #18181b. */
  ink?: string;
  colors?: Partial<CubeColors>;
  /** Override the caption text for each phase. */
  captions?: Partial<Record<'orb' | 'morph' | 'cube' | 'solving' | 'solved', string>>;
  onPhase?: (phase: ForgePhase) => void;
}
export interface Forge {
  el: HTMLElement;
  kind: ArtifactKind;
  phase(): ForgePhase;
  /** Finish the solve and unfold into the artifact. Resolves when the artifact is shown. */
  complete(artifact: Artifact): Promise<void>;
  /** Fade out and remove. */
  cancel(): void;
}

export function createForge(kind: ArtifactKind, opts: ForgeOptions = {}): Forge {
  const K = KINDS[kind] || KINDS.dashboard, speed = opts.speed || 1, ink = rgb(opts.ink || '#18181b');
  const cap = { orb: 'Thinking…', morph: `Building your ${K.verb}…`, cube: 'Solving…', solving: 'Solving…', solved: 'Solved', ...opts.captions };
  const el = document.createElement('div');
  el.className = 'of-forge of-building';
  el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="of-stage"><div class="of-box"><svg class="of-dots" viewBox="0 0 100 100" width="${SIZE}" height="${SIZE}" aria-hidden="true"></svg><svg class="of-cube" aria-hidden="true"></svg></div>
    <div class="of-cap"><span class="of-kind">${K.icon}${K.label}</span><span class="of-label"></span><span class="of-time"></span></div></div>`;
  const stage = el.querySelector<HTMLElement>('.of-stage')!, dotsSvg = el.querySelector<SVGSVGElement>('.of-dots')!, cubeSvg = el.querySelector<SVGSVGElement>('.of-cube')!;
  const label = el.querySelector<HTMLElement>('.of-label')!, time = el.querySelector<HTMLElement>('.of-time')!;
  let phase: ForgePhase = 'orb';
  const setPhase = (p: ForgePhase, text?: string) => { phase = p; if (text != null) label.textContent = text; opts.onPhase?.(p); };
  label.textContent = cap.orb;
  const cube = mountCube(cubeSvg, { size: SIZE, moves: 12, paused: true, speed, colors: opts.colors });
  cubeSvg.style.opacity = '0';

  // Four dots per sticker, starting on a sphere and ending on the scrambled cube's stickers.
  const dots = cube.stickers().flatMap(s => {
    const ax = s.n.findIndex(x => Math.abs(x) > 0.5), [u, v] = [0, 1, 2].filter(a => a !== ax);
    const out = [];
    for (const du of [-1, 1]) for (const dv of [-1, 1]) {
      const t = s.center.slice(); t[u] += du * 0.22; t[v] += dv * 0.22;
      const len = Math.hypot(...t);
      const c = document.createElementNS(NS, 'circle'); dotsSvg.appendChild(c);
      out.push({ t, sp: t.map(x => (x / len) * 2.0), n: s.n, col: rgb(s.color), c });
    }
    return out;
  });

  const t0 = performance.now(), orbMs = (opts.quick ? 450 : 1400) / speed, morphMs = (opts.quick ? 700 : 1100) / speed;
  let dead = false, raf = 0, readyRes!: () => void;
  const ready = new Promise<void>(r => (readyRes = r));
  function frame(now: number) {
    if (dead) return;
    const dt = now - t0, k = dt < orbMs ? 0 : Math.min(1, (dt - orbMs) / morphMs), e = ease(k);
    if (k > 0 && phase === 'orb') setPhase('morph', cap.morph);
    const yaw = VIEW.yaw(now, speed), view = (p: number[]) => rot(rot(p, 1, yaw), 0, VIEW.pitch);
    const breathe = 1 + 0.05 * Math.sin(now / 240) * (1 - e);
    for (const d of dots) {
      const q = view(d.sp.map((x, i) => x * breathe * (1 - e) + d.t[i] * e));
      const depth = Math.max(0, Math.min(1, (q[2] / 2 + 1) / 2)), front = view(d.n)[2] > 0.02 ? 1 : 0;
      d.c.setAttribute('cx', (50 + q[0] * VIEW.sc).toFixed(2));
      d.c.setAttribute('cy', (50 - q[1] * VIEW.sc).toFixed(2));
      d.c.setAttribute('r', ((1.0 + depth * 0.6) * (1 - e) + 2.75 * e).toFixed(2));
      d.c.setAttribute('fill', `rgb(${ink.map((x, i) => Math.round(x * (1 - e) + d.col[i] * e))})`);
      d.c.setAttribute('opacity', ((0.15 + 0.85 * depth) * (1 - e) + front * e).toFixed(3));
    }
    if (k >= 1) {
      cube.start();
      cubeSvg.style.transition = dotsSvg.style.transition = 'opacity .28s';
      cubeSvg.style.opacity = '1'; dotsSvg.style.opacity = '0';
      setPhase('cube', cap.cube);
      setTimeout(readyRes, 280);
      return;
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  const timer = setInterval(() => {
    if (!el.isConnected && performance.now() - t0 > 1500) return destroy();
    if (phase !== 'unfolding' && phase !== 'done') time.textContent = clock(performance.now() - t0);
  }, 500);
  function destroy() { dead = true; cancelAnimationFrame(raf); clearInterval(timer); cube.destroy(); }

  async function unfold(art: Artifact) {
    setPhase('unfolding');
    el.classList.add('of-unfolding');
    const er = el.getBoundingClientRect(), cr = cubeSvg.getBoundingClientRect(), s = cr.width / 100;
    const faces = cube.faces();
    el.style.height = er.height + 'px';
    const out = renderArtifact(art, opts);
    out.style.opacity = '0'; el.appendChild(out);
    const H = out.offsetHeight;
    const targets = [...out.querySelectorAll('[data-tile]')].map(t => {
      const r = t.getBoundingClientRect();
      return { x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height, bg: tileColor(t) };
    }).filter(t => t.w > 2 && t.h > 2 && t.y < H);
    const sq = faces.map(f => {
      const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]);
      const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      const d = document.createElement('i'); d.className = 'of-sq';
      Object.assign(d.style, {
        left: cr.left - er.left + (x + w * 0.12) * s + 'px', top: cr.top - er.top + (y + h * 0.12) * s + 'px',
        width: w * 0.76 * s + 'px', height: h * 0.76 * s + 'px', background: f.color, filter: `brightness(${f.shade.toFixed(2)})`,
      });
      el.appendChild(d); return d;
    });
    cubeSvg.style.transition = 'none'; cubeSvg.style.opacity = '0';
    stage.classList.add('of-out');
    void el.offsetHeight; // commit start positions before transitioning
    sq.forEach((d, i) => {
      const t = targets[Math.floor((i * targets.length) / sq.length)];
      d.style.transitionDelay = i * 14 + 'ms';
      if (!t) { d.style.opacity = '0'; return; }
      Object.assign(d.style, { left: t.x + 'px', top: t.y + 'px', width: t.w + 'px', height: t.h + 'px', background: t.bg, filter: 'none', borderRadius: '8px', opacity: '0.9' });
    });
    el.style.height = H + 'px';
    await sleep(720 + sq.length * 14);
    out.style.transition = 'opacity .35s'; out.style.opacity = '1';
    sq.forEach(d => { d.style.transitionDelay = '0ms'; d.style.opacity = '0'; });
    await sleep(380);
    sq.forEach(d => d.remove()); stage.remove(); destroy();
    el.style.height = ''; el.classList.remove('of-building', 'of-unfolding'); el.classList.add('of-done');
    el.removeAttribute('aria-live');
    setPhase('done');
  }

  return {
    el, kind,
    phase: () => phase,
    async complete(art) {
      await ready;
      if (dead) return;
      setPhase('solving', cap.solving);
      await new Promise<void>(r => cube.finish(r));
      if (dead) return;
      label.textContent = cap.solved; time.textContent = '';
      await sleep(350 / speed);
      if (!dead) await unfold(art);
    },
    cancel() {
      if (phase === 'cancelled') return;
      setPhase('cancelled');
      el.style.transition = 'opacity .3s'; el.style.opacity = '0';
      setTimeout(() => { el.remove(); destroy(); }, 320);
    },
  };
}
