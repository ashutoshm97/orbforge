import type { Artifact, Column, DashboardArtifact, Kpi, SheetArtifact, Slide, SlidesArtifact } from './types.js';
import { KINDS } from './kinds.js';
import { chartSVG } from './chart.js';
import { columnLetter, columnsOf, esc, formatValue, PALETTE } from './format.js';
import { downloadArtifact } from '../export/index.js';

export interface RenderOptions {
  palette?: string[];
  /** Replace the built-in download (for example, to build the file on your server). */
  onDownload?: (artifact: Artifact) => void | Promise<void>;
  /** Called when a download fails. Default: `console.error`. */
  onError?: (err: Error, artifact: Artifact) => void;
  /** Hide the download button. */
  noDownload?: boolean;
}

const head = (art: Artifact, extra = '') =>
  `<div class="of-head"><span class="of-kind">${KINDS[art.type].icon}${KINDS[art.type].label}</span><b title="${esc(('filename' in art && art.filename) || art.title)}">${esc(('filename' in art && art.filename) || art.title)}</b><span class="of-sp"></span>${extra}</div>`;
const tone = (k: Kpi) => k.tone || (/^\s*\+/.test(k.delta || '') ? 'pos' : /^\s*[-−]/.test(k.delta || '') ? 'neg' : 'flat');

function wireDownload(el: HTMLElement, art: Artifact, o: RenderOptions) {
  const btn = el.querySelector<HTMLButtonElement>('.of-dl');
  if (!btn) return;
  btn.onclick = async () => {
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Building…';
    try { await (o.onDownload ? o.onDownload(art) : downloadArtifact(art, { palette: o.palette })); }
    catch (e) { (o.onError || ((err: Error) => console.error('orbforge: download failed', err)))(e as Error, art); }
    finally { btn.disabled = false; btn.textContent = label; }
  };
}
const dlButton = (o: RenderOptions, ext: string) => (o.noDownload ? '' : `<button class="of-btn of-dl" type="button">Download .${ext}</button>`);

function dashboard(art: DashboardArtifact, el: HTMLElement, o: RenderOptions) {
  const charts = (art.charts || []).slice(0, 4), pal = o.palette || PALETTE;
  el.innerHTML = head(art) + `<div class="of-title">${esc(art.title)}</div>` +
    `<div class="of-kpis">${(art.kpis || []).slice(0, 4).map(k => `<div class="of-kpi" data-tile><span>${esc(k.label)}</span><b>${esc(k.value)}</b><em class="of-${tone(k)}">${esc(k.delta)}</em></div>`).join('')}</div>` +
    `<div class="of-charts">${charts.map((c, i) => {
      const wide = charts.length % 2 === 1 && i === 0;
      return `<div class="of-card${wide ? ' of-wide' : ''}" data-tile><div class="of-card-title">${esc(c.title)}</div>${chartSVG(c, wide ? 640 : 320, wide ? 170 : 150, pal)}</div>`;
    }).join('')}</div>`;
}

interface GridCell { v: unknown; f?: Column['format']; hd?: boolean; tot?: boolean; fx?: string }

function sheet(art: SheetArtifact, el: HTMLElement, o: RenderOptions) {
  const sheets = art.sheets || [];
  el.innerHTML = head(art, dlButton(o, 'xlsx')) +
    '<div class="of-xl-bar"><span class="of-xl-name">A1</span><span class="of-xl-fx">fx</span><span class="of-xl-fv"></span></div><div class="of-xl-grid"></div><div class="of-xl-tabs" role="tablist"></div>';
  const grid = el.querySelector<HTMLElement>('.of-xl-grid')!, nm = el.querySelector('.of-xl-name')!, fv = el.querySelector('.of-xl-fv')!, tabs = el.querySelector<HTMLElement>('.of-xl-tabs')!;
  const L = columnLetter;
  const show = (k: number) => {
    const sh = sheets[k] || { columns: [], rows: [] }, cols = columnsOf(sh), rows = sh.rows || [], nc = cols.length + 1;
    const cells: GridCell[][] = [cols.map(c => ({ v: c.name, hd: true }))];
    rows.forEach(r => cells.push(cols.map((c, j) => ({ v: r[j], f: c.format }))));
    if (sh.total) cells.push(cols.map((c, j) => j === 0 ? { v: 'Total', tot: true }
      : c.format === 'usd' || c.format === 'num'
        ? { v: rows.reduce((a, r) => a + (typeof r[j] === 'number' ? (r[j] as number) : 0), 0), f: c.format, tot: true, fx: `=SUM(${L(j)}2:${L(j)}${rows.length + 1})` }
        : { v: '', tot: true }));
    cells.push([], []);
    grid.innerHTML = `<table><thead><tr><th class="of-cn"></th>${Array.from({ length: nc }, (_, j) => `<th>${L(j)}</th>`).join('')}</tr></thead><tbody>${cells.map((r, i) =>
      `<tr><th class="of-rn">${i + 1}</th>${Array.from({ length: nc }, (_, j) => {
        const c = r[j];
        if (!c) return '<td></td>';
        const num = typeof c.v === 'number';
        const cls = [c.hd && 'of-hd', c.tot && 'of-tot', num && 'of-num', num && (c.v as number) < 0 && 'of-neg'].filter(Boolean).join(' ');
        return `<td data-ref="${L(j)}${i + 1}" data-fx="${esc(c.fx ?? c.v)}" class="${cls}"${i < 6 ? ' data-tile' : ''}>${esc(formatValue(c.v, c.f))}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table>`;
    grid.querySelectorAll<HTMLElement>('td[data-ref]').forEach(td => (td.onclick = () => {
      grid.querySelector('.of-sel')?.classList.remove('of-sel');
      td.classList.add('of-sel'); nm.textContent = td.dataset.ref!; fv.textContent = td.dataset.fx!;
    }));
    grid.querySelector<HTMLElement>('td[data-ref]')?.click();
    tabs.innerHTML = sheets.map((s, i) => `<span role="tab" aria-selected="${i === k}" class="${i === k ? 'of-on' : ''}" data-i="${i}">${esc(s.name || 'Sheet' + (i + 1))}</span>`).join('');
    tabs.querySelectorAll<HTMLElement>('span').forEach(t => (t.onclick = () => show(+t.dataset.i!)));
  };
  show(0);
  wireDownload(el, art, o);
}

function slideHTML(s: Slide, i: number, pal: string[]) {
  if (s.layout === 'title') {
    return `<div class="of-slide of-slide-title"><div class="of-swatch">${pal.map(c => `<i style="background:${c}"></i>`).join('')}</div><h2>${esc(s.title)}</h2><p>${esc(s.subtitle)}</p></div>`;
  }
  const bl = (s.bullets || []).slice(0, 6).map(b => `<li>${esc(b)}</li>`).join('');
  return `<div class="of-slide"><h2>${esc(s.title)}</h2><div class="of-slide-body${s.chart ? ' of-two' : ''}"><ul>${bl}</ul>${s.chart ? `<div class="of-slide-chart">${chartSVG(s.chart, 300, 200, pal)}</div>` : ''}</div><span class="of-pg">${i + 1}</span></div>`;
}

function slides(art: SlidesArtifact, el: HTMLElement, o: RenderOptions) {
  const list = art.slides || [], pal = o.palette || PALETTE;
  el.innerHTML = head(art, `<span class="of-nav"><span class="of-pn"></span><button class="of-btn of-prev" type="button" aria-label="Previous slide">‹</button><button class="of-btn of-next" type="button" aria-label="Next slide">›</button></span>${dlButton(o, 'pptx')}`) +
    `<div class="of-pp"><div class="of-thumbs">${list.map((s, i) => `<div class="of-thumb" data-i="${i}" data-tile>${slideHTML(s, i, pal)}</div>`).join('')}</div><div class="of-pp-main"></div></div>`;
  let k = 0;
  const show = (i: number) => {
    k = Math.max(0, Math.min(list.length - 1, i));
    const main = el.querySelector<HTMLElement>('.of-pp-main')!;
    main.innerHTML = list.length ? slideHTML(list[k], k, pal) : '';
    main.querySelector('.of-slide')?.setAttribute('data-tile', '');
    main.querySelectorAll('h2,li,.of-slide-chart,.of-swatch i').forEach(n => n.setAttribute('data-tile', ''));
    el.querySelectorAll<HTMLElement>('.of-thumb').forEach(t => t.classList.toggle('of-on', +t.dataset.i! === k));
    el.querySelector('.of-pn')!.textContent = `${k + 1} / ${list.length}`;
  };
  el.querySelectorAll<HTMLElement>('.of-thumb').forEach(t => (t.onclick = () => show(+t.dataset.i!)));
  el.querySelector<HTMLElement>('.of-prev')!.onclick = () => show(k - 1);
  el.querySelector<HTMLElement>('.of-next')!.onclick = () => show(k + 1);
  el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(k - 1); if (e.key === 'ArrowRight') show(k + 1); });
  el.tabIndex = 0;
  wireDownload(el, art, o);
  show(0);
}

/** Render an artifact as an interactive element (no outer card). */
export function renderArtifact(art: Artifact, opts: RenderOptions = {}): HTMLElement {
  const el = document.createElement('div');
  el.className = 'of-art of-art-' + art.type;
  if (art.type === 'dashboard') dashboard(art, el, opts);
  else if (art.type === 'sheet') sheet(art, el, opts);
  else slides(art, el, opts);
  return el;
}

/** Render an artifact inside the same card the forge unfolds into, without the animation. */
export function renderCard(art: Artifact, opts: RenderOptions = {}): HTMLElement {
  const c = document.createElement('div');
  c.className = 'of-forge of-done';
  c.appendChild(renderArtifact(art, opts));
  return c;
}
