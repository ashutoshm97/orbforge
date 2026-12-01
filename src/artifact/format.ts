import type { CellFormat, Column, Sheet } from './types.js';

export const PALETTE = ['#2f7ef0', '#22a06b', '#f08c3a', '#e5484d', '#8b5cf6', '#f2c94c'];

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Display a cell value: usd → $1,234.50, pct → 12.0% (from 0.12), num → 1,234. */
export function formatValue(v: unknown, f?: CellFormat): string {
  if (typeof v !== 'number') return v == null ? '' : String(v);
  if (f === 'usd') return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
  if (f === 'pct') return (v * 100).toFixed(1) + '%';
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** Compact axis label: 8900 → 8.9k, with '$' or '%' units. */
export function shortNumber(v: number, unit = ''): string {
  const a = Math.abs(v), s = a >= 1e6 ? +(a / 1e6).toFixed(1) + 'M' : a >= 1e3 ? +(a / 1e3).toFixed(1) + 'k' : String(+a.toFixed(1));
  return (v < 0 ? '-' : '') + (unit === '$' ? '$' : '') + s + (unit === '%' ? '%' : '');
}

/** 0 → A, 25 → Z, 26 → AA. */
export function columnLetter(i: number): string {
  let s = ''; i++;
  while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
  return s;
}

export const columnsOf = (sh: Sheet): Column[] => (sh.columns || []).map(c => (typeof c === 'string' ? { name: c } : c));
