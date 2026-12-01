import { describe, expect, it } from 'vitest';
import { createForge, mountCube, samples, type ForgePhase } from '../src/index';

describe('mountCube', () => {
  it('draws the cube and solves on finish', async () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const cube = mountCube(svg, { size: 50, moves: 4, speed: 20 });
    expect(svg.querySelectorAll('g')).toHaveLength(56);
    await new Promise<void>(r => cube.finish(r));
    expect(cube.progress()).toBe(1);
    expect(cube.faces()).toHaveLength(27);
    cube.destroy();
    expect(svg.childElementCount).toBe(0);
  });
});

describe('createForge', () => {
  it('runs orb → cube → artifact', async () => {
    const phases: ForgePhase[] = [];
    const f = createForge('dashboard', { speed: 20, onPhase: p => phases.push(p) });
    document.body.appendChild(f.el);
    expect(f.el.querySelectorAll('.of-dots circle')).toHaveLength(216);
    await f.complete(samples.dashboard);
    expect(phases).toEqual(['morph', 'cube', 'solving', 'unfolding', 'done']);
    expect(f.el.classList.contains('of-done')).toBe(true);
    expect(f.el.querySelector('.of-stage')).toBeNull();
    expect(f.el.querySelector('.of-art-dashboard')).not.toBeNull();
    expect(f.el.querySelectorAll('.of-sq')).toHaveLength(0);
  }, 15000);

  it('cancel removes the element', async () => {
    const f = createForge('sheet', { quick: true });
    document.body.appendChild(f.el);
    f.cancel();
    await new Promise(r => setTimeout(r, 400));
    expect(f.el.isConnected).toBe(false);
    expect(f.phase()).toBe('cancelled');
  });
});
