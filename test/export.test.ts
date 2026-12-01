import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { pptxBlob, samples, xlsxBlob } from '../src/index';

const bytes = (b: Blob) => new Promise<ArrayBuffer>((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result as ArrayBuffer); r.onerror = rej; r.readAsArrayBuffer(b);
});

describe('exports', () => {
  it('xlsx: sheets, number formats and SUM totals', async () => {
    const blob = await xlsxBlob(samples.sheet);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await bytes(blob));
    expect(wb.worksheets.map(w => w.name)).toEqual(samples.sheet.sheets.map(s => s.name));
    const ws = wb.worksheets[0], sh = samples.sheet.sheets[0];
    expect(ws.getRow(1).getCell(1).value).toBe('Category');
    const usdCol = sh.columns.findIndex(c => typeof c !== 'string' && c.format === 'usd') + 1;
    expect(ws.getRow(2).getCell(usdCol).numFmt).toContain('$');
    const total = ws.getRow(sh.rows.length + 2).getCell(usdCol).value as { formula: string };
    expect(total.formula).toMatch(/^SUM\(/);
    expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
  });

  it('pptx: one slide per entry with native charts', async () => {
    const blob = await pptxBlob(samples.slides);
    const zip = await JSZip.loadAsync(await bytes(blob));
    const slides = Object.keys(zip.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f));
    expect(slides).toHaveLength(samples.slides.slides.length);
    const charts = Object.keys(zip.files).filter(f => /^ppt\/charts\/chart\d+\.xml$/.test(f));
    expect(charts.length).toBe(samples.slides.slides.filter(s => s.chart).length);
    expect(await zip.file('ppt/slides/slide1.xml')!.async('string')).toContain(samples.slides.slides[0].title!);
  });
});
