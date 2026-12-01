import { describe, expect, it } from 'vitest';
import { chartSVG, columnLetter, formatValue, renderArtifact, renderCard, samples, shortNumber } from '../src/index';

describe('format', () => {
  it('formats values', () => {
    expect(formatValue(1234.5, 'usd')).toBe('$1,234.50');
    expect(formatValue(-40, 'usd')).toBe('-$40');
    expect(formatValue(0.123, 'pct')).toBe('12.3%');
    expect(formatValue(null)).toBe('');
    expect(shortNumber(8900, '$')).toBe('$8.9k');
    expect(shortNumber(-0.6, '%')).toBe('-0.6%');
    expect([0, 25, 26, 701].map(columnLetter)).toEqual(['A', 'Z', 'AA', 'ZZ']);
  });
});

describe('chartSVG', () => {
  it('draws one bar per value and escapes labels', () => {
    const svg = chartSVG({ type: 'bar', labels: ['<a>', 'b'], series: [{ name: 's', values: [1, -2] }] });
    expect(svg.match(/<rect data-tile/g)).toHaveLength(2);
    expect(svg).toContain('&lt;a&gt;');
    expect(svg).toContain('class="of-zl"');
  });
  it('keeps donut legend labels clear of their values', () => {
    const svg = chartSVG({ type: 'donut', labels: ['Food & dining', 'A very long category name here'], series: [{ name: 's', values: [14, 86] }], unit: '%' }, 300, 200);
    const div = document.createElement('div'); div.innerHTML = svg;
    const lx = +div.querySelector('text.of-cl')!.getAttribute('x')!;
    expect(lx).toBeLessThan(170);
    const labels = [...div.querySelectorAll('text.of-cl')].map(t => t.childNodes[0].textContent!);
    expect(labels[0]).toBe('Food & dining');
    expect(labels[1]).toMatch(/…$/);
    for (const l of labels) expect(lx + l.length * 5.4).toBeLessThan(296 - 3 * 5.4);
    expect(div.querySelectorAll('title')[0].textContent).toBe('A very long category name here');
  });
  it('keeps the hole when one donut slice is 100%', () => {
    const svg = chartSVG({ type: 'donut', labels: ['All'], series: [{ name: 's', values: [5] }] }, 300, 200);
    const d = svg.match(/<path data-tile[^>]* d="([^"]+)"/)![1];
    expect(d.match(/A/g)).toHaveLength(4);
    expect(svg).toContain('fill-rule="evenodd"');
    const pie = chartSVG({ type: 'pie', labels: ['All'], series: [{ name: 's', values: [5] }] }, 300, 200);
    expect(pie.match(/<path data-tile[^>]* d="([^"]+)"/)![1].match(/A/g)).toHaveLength(2);
  });
  it('only uses a full ring when a single slice has the whole total', () => {
    const svg = chartSVG({ type: 'donut', labels: ['a', 'b'], series: [{ name: 's', values: [1, 9999] }] }, 300, 200);
    expect(svg).not.toContain('fill-rule="evenodd"');
    expect(svg.match(/<path data-tile/g)).toHaveLength(2);
  });
  it('draws donut slices and a legend', () => {
    const svg = chartSVG({ type: 'donut', labels: ['a', 'b', 'c'], series: [{ name: 's', values: [1, 2, 3] }] });
    expect(svg.match(/<path data-tile/g)).toHaveLength(3);
  });
});

describe('renderArtifact', () => {
  it('dashboard: KPIs and charts', () => {
    const el = renderArtifact(samples.dashboard);
    expect(el.querySelectorAll('.of-kpi')).toHaveLength(samples.dashboard.kpis!.length);
    expect(el.querySelectorAll('.of-card')).toHaveLength(samples.dashboard.charts!.length);
    expect(el.querySelector('.of-kpi .of-pos')).not.toBeNull();
  });

  it('sheet: grid, totals, formula bar and tabs', () => {
    const el = renderArtifact(samples.sheet);
    const sh = samples.sheet.sheets[0];
    expect(el.querySelectorAll('tbody tr').length).toBe(sh.rows.length + 1 + (sh.total ? 1 : 0) + 2);
    const tot = [...el.querySelectorAll<HTMLElement>('td.of-tot')].find(td => td.dataset.fx?.startsWith('=SUM'))!;
    tot.click();
    expect(el.querySelector('.of-xl-name')!.textContent).toBe(tot.dataset.ref);
    expect(el.querySelector('.of-xl-fv')!.textContent).toMatch(/^=SUM\([A-Z]2:[A-Z]\d+\)$/);
    const tabs = el.querySelectorAll<HTMLElement>('.of-xl-tabs span');
    expect(tabs).toHaveLength(samples.sheet.sheets.length);
    tabs[1].click();
    expect(el.querySelector('.of-xl-tabs .of-on')!.textContent).toBe(samples.sheet.sheets[1].name);
  });

  it('slides: thumbnails and navigation', () => {
    const el = renderArtifact(samples.slides);
    const n = samples.slides.slides.length;
    expect(el.querySelectorAll('.of-thumb')).toHaveLength(n);
    expect(el.querySelector('.of-pn')!.textContent).toBe(`1 / ${n}`);
    el.querySelector<HTMLElement>('.of-next')!.click();
    expect(el.querySelector('.of-pn')!.textContent).toBe(`2 / ${n}`);
    el.querySelectorAll<HTMLElement>('.of-thumb')[n - 1].click();
    expect(el.querySelector('.of-pp-main h2')!.textContent).toBe(samples.slides.slides[n - 1].title);
    el.querySelector<HTMLElement>('.of-next')!.click();
    expect(el.querySelector('.of-pn')!.textContent).toBe(`${n} / ${n}`);
  });

  it('uses a custom download handler and can hide the button', async () => {
    let got: unknown = null;
    const el = renderArtifact(samples.sheet, { onDownload: a => { got = a; } });
    el.querySelector<HTMLButtonElement>('.of-dl')!.click();
    await Promise.resolve();
    expect(got).toBe(samples.sheet);
    expect(renderArtifact(samples.slides, { noDownload: true }).querySelector('.of-dl')).toBeNull();
  });

  it('renderCard wraps in a finished forge card', () => {
    expect(renderCard(samples.dashboard).className).toBe('of-forge of-done');
  });
});
