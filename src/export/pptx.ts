import type { SlidesArtifact } from '../artifact/types.js';
import { PALETTE } from '../artifact/format.js';
import { load } from './load.js';

/** Build a 16:9 .pptx with native, editable charts. Needs the `pptxgenjs` peer dependency. */
export async function pptxBlob(art: SlidesArtifact, { palette = PALETTE }: { palette?: string[] } = {}): Promise<Blob> {
  const PptxGenJS = await load<any>('pptxgenjs', () => import('pptxgenjs'));
  const p = new PptxGenJS();
  p.layout = 'LAYOUT_WIDE'; p.title = art.title || 'Deck';
  const hex = palette.map(c => c.replace('#', '').toUpperCase()), accent = hex[0];
  (art.slides || []).forEach((s, i) => {
    const sl = p.addSlide();
    if (s.layout === 'title') {
      hex.forEach((c, j) => sl.addShape(p.ShapeType.rect, { x: 0.9 + j * 0.38, y: 2.3, w: 0.3, h: 0.3, fill: { color: c }, line: { color: c } }));
      sl.addText(s.title || '', { x: 0.85, y: 2.75, w: 11.5, h: 1.2, fontSize: 40, bold: true, color: '18181B', fontFace: 'Calibri' });
      sl.addText(s.subtitle || '', { x: 0.85, y: 3.9, w: 11.5, h: 0.6, fontSize: 18, color: '6B6B76', fontFace: 'Calibri' });
      return;
    }
    sl.addShape(p.ShapeType.rect, { x: 0.6, y: 0.62, w: 0.08, h: 0.56, fill: { color: accent }, line: { color: accent } });
    sl.addText(s.title || '', { x: 0.85, y: 0.5, w: 11.8, h: 0.8, fontSize: 28, bold: true, color: '18181B', fontFace: 'Calibri' });
    if (s.bullets?.length) {
      sl.addText(s.bullets.map(b => ({ text: b, options: { bullet: true, breakLine: true } })),
        { x: 0.8, y: 1.6, w: s.chart ? 5.6 : 11.6, h: 5, fontSize: 18, color: '33333B', valign: 'top', paraSpaceAfter: 12, fontFace: 'Calibri' });
    }
    if (s.chart) {
      const c = s.chart;
      const type = c.type === 'line' ? p.ChartType.line : c.type === 'donut' ? p.ChartType.doughnut : c.type === 'pie' ? p.ChartType.pie : p.ChartType.bar;
      const data = (c.series || []).map(se => ({ name: se.name, labels: c.labels || [], values: se.values || [] }));
      const round = type === p.ChartType.doughnut || type === p.ChartType.pie;
      sl.addChart(type, data, {
        x: s.bullets?.length ? 6.7 : 1, y: 1.5, w: s.bullets?.length ? 6 : 11.3, h: 5, barDir: 'col', chartColors: hex, holeSize: 60,
        showLegend: data.length > 1 || round, legendPos: 'b', catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, legendFontSize: 11, lineSize: 2,
      });
    }
    sl.addText(String(i + 1), { x: 12.2, y: 6.9, w: 0.7, h: 0.3, fontSize: 10, color: '9A9AA3', align: 'right' });
  });
  return (await p.write({ outputType: 'blob' })) as Blob;
}
