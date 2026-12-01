import { describe, expect, it } from 'vitest';
import { act, render } from '@testing-library/react';
import { ArtifactView, Cube, Forge } from '../src/react';
import { samples } from '../src/index';

describe('react', () => {
  it('ArtifactView renders the card', () => {
    const { container } = render(<ArtifactView artifact={samples.slides} />);
    expect(container.querySelector('.of-forge.of-done .of-art-slides')).not.toBeNull();
  });
  it('Cube mounts an svg cube', () => {
    const { container } = render(<Cube size={30} />);
    expect(container.querySelectorAll('svg g').length).toBe(56);
  });
  it('Forge unfolds when the artifact arrives', async () => {
    let done = false;
    const { container, rerender } = render(<Forge kind="sheet" speed={20} onDone={() => (done = true)} />);
    expect(container.querySelector('.of-forge.of-building')).not.toBeNull();
    rerender(<Forge kind="sheet" speed={20} artifact={samples.sheet} onDone={() => (done = true)} />);
    await act(async () => { for (let i = 0; i < 100 && !done; i++) await new Promise(r => setTimeout(r, 50)); });
    expect(done).toBe(true);
    expect(container.querySelector('.of-art-sheet')).not.toBeNull();
  }, 15000);
});
