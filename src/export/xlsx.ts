import type { SheetArtifact } from '../artifact/types.js';
import { columnLetter, columnsOf } from '../artifact/format.js';
import { load } from './load.js';

const NUMFMT = { usd: '"$"#,##0.00;[Red]-"$"#,##0.00', pct: '0.0%', num: '#,##0.##' } as const;

/** Build an .xlsx with styled headers, number formats, SUM totals and frozen headers. Needs the `exceljs` peer dependency. */
export async function xlsxBlob(art: SheetArtifact): Promise<Blob> {
  const ExcelJS = await load<any>('exceljs', () => import('exceljs'));
  const wb = new ExcelJS.Workbook();
  wb.creator = 'orbforge'; wb.title = art.title || '';
  (art.sheets || []).forEach((sh, si) => {
    const cols = columnsOf(sh), rows = sh.rows || [];
    const ws = wb.addWorksheet((sh.name || `Sheet${si + 1}`).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.addRow(cols.map(c => c.name));
    rows.forEach(r => ws.addRow(cols.map((_, j) => r[j] ?? null)));
    if (sh.total && rows.length) {
      ws.addRow(cols.map((c, j) => j === 0 ? 'Total'
        : c.format === 'usd' || c.format === 'num' ? { formula: `SUM(${columnLetter(j)}2:${columnLetter(j)}${rows.length + 1})`, result: rows.reduce((a, r) => a + (typeof r[j] === 'number' ? (r[j] as number) : 0), 0) }
          : null));
      const t = ws.getRow(rows.length + 2);
      t.font = { bold: true };
      t.eachCell((c: any) => (c.border = { top: { style: 'thin', color: { argb: 'FF9CA3AF' } } }));
    }
    const hdr = ws.getRow(1);
    hdr.font = { bold: true, color: { argb: 'FF16161A' } };
    hdr.eachCell((c: any) => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F3EC' } };
      c.border = { bottom: { style: 'thin', color: { argb: 'FFC9C9D1' } } };
    });
    cols.forEach((c, j) => {
      const col = ws.getColumn(j + 1);
      const f = c.format && c.format !== 'text' ? NUMFMT[c.format] : undefined;
      if (f) col.eachCell((cell: any, rn: number) => { if (rn > 1) cell.numFmt = f; });
      const longest = Math.max(c.name.length, ...rows.map(r => String(r[j] ?? '').length + (f ? 4 : 0)));
      col.width = Math.min(40, Math.max(10, longest + 2));
    });
  });
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
