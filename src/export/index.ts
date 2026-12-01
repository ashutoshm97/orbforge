import type { Artifact } from '../artifact/types.js';
import { xlsxBlob } from './xlsx.js';
import { pptxBlob } from './pptx.js';

export { xlsxBlob, pptxBlob };
export interface ExportOptions { palette?: string[] }

/** Save a Blob as a file in the browser. */
export function saveBlob(blob: Blob, filename: string) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const fileName = (art: Artifact, ext: string) => {
  const base = ('filename' in art && art.filename) || art.title || (ext === 'xlsx' ? 'workbook' : 'deck');
  return base.toLowerCase().endsWith('.' + ext) ? base : `${base}.${ext}`;
};

/** Build the .xlsx or .pptx for an artifact and download it. Dashboards have no file. */
export async function downloadArtifact(art: Artifact, opts: ExportOptions = {}) {
  if (art.type === 'sheet') saveBlob(await xlsxBlob(art), fileName(art, 'xlsx'));
  else if (art.type === 'slides') saveBlob(await pptxBlob(art, opts), fileName(art, 'pptx'));
  else throw new Error('dashboards have no file export');
}
