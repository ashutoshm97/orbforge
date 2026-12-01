import 'orbforge/style.css';
import { createForge, mountCube, samples, type ArtifactKind } from 'orbforge';

const $ = (id: string) => document.getElementById(id)!;
const dly = $('dly') as HTMLInputElement, stage = $('stage');
dly.oninput = () => ($('dlyv').textContent = dly.value + 's');
mountCube($('mini') as unknown as SVGSVGElement, { size: 40 });

let run = 0;
document.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => (b.onclick = () => {
  const id = ++run, kind = b.dataset.k as ArtifactKind, forge = createForge(kind);
  document.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b));
  stage.replaceChildren(forge.el);
  setTimeout(() => { if (id === run) forge.complete(samples[kind]); }, +dly.value * 1000);
}));
