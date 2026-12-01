import type { Artifact, ArtifactKind } from './types.js';
import { isKind } from './kinds.js';

/** Guess the output type from a user request, or null for an ordinary question. */
export function guessKind(request = ''): ArtifactKind | null {
  const q = request.toLowerCase();
  if (/\b(deck|slides?|pptx?|powerpoint|presentation)\b/.test(q)) return 'slides';
  if (/\b(excel|spreadsheet|xlsx|csv|workbook|budget)\b/.test(q)) return 'sheet';
  if (/\b(dashboard|charts?|visuali[sz]e|graphs?)\b/.test(q)) return 'dashboard';
  return null;
}

/** Problems with an artifact, as readable strings; empty when it can be rendered. */
export function validateArtifact(a: unknown): string[] {
  const e: string[] = [];
  if (!a || typeof a !== 'object') return ['artifact is not an object'];
  const o = a as Record<string, unknown>;
  if (!isKind(o.type)) return [`unknown type ${JSON.stringify(o.type)}`];
  const arr = (k: string, required: boolean) => {
    if (o[k] === undefined) { if (required) e.push(`${k} is missing`); return; }
    if (!Array.isArray(o[k])) e.push(`${k} must be an array`);
  };
  if (o.type === 'dashboard') { arr('kpis', false); arr('charts', false); }
  if (o.type === 'sheet') {
    arr('sheets', true);
    (Array.isArray(o.sheets) ? o.sheets : []).forEach((s: any, i: number) => {
      if (!Array.isArray(s?.columns)) e.push(`sheets[${i}].columns must be an array`);
      if (!Array.isArray(s?.rows)) e.push(`sheets[${i}].rows must be an array`);
    });
  }
  if (o.type === 'slides') arr('slides', true);
  return e;
}

export interface SplitResult { text: string; artifact: Artifact | null; error?: string }

/**
 * Pull a fenced artifact block out of an LLM reply:
 *   ```artifact
 *   {"type":"dashboard", ...}
 *   ```
 * Returns the remaining text and the parsed artifact. An unterminated fence (still streaming) is read to the end.
 */
export function splitArtifact(text: string, fence = 'artifact'): SplitResult {
  const re = new RegExp('```' + fence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]*\\n([\\s\\S]*?)(?:\\n```|$)');
  const m = text.match(re);
  if (!m) return { text, artifact: null };
  const rest = (text.slice(0, m.index) + text.slice(m.index! + m[0].length)).replace(/\n{3,}/g, '\n\n').trim();
  try {
    const a = JSON.parse(m[1]);
    const errs = validateArtifact(a);
    if (errs.length) throw new Error(errs.join('; '));
    return { text: rest, artifact: a as Artifact };
  } catch (err) {
    return { text: rest, artifact: null, error: 'Could not read the generated output: ' + (err as Error).message };
  }
}

/** Instructions to add to an LLM system prompt so its replies can be rendered with `splitArtifact`. */
export function artifactPrompt(fence = 'artifact'): string {
  return `If the user asks for a dashboard or charts, a spreadsheet or Excel file, or slides, a deck or PowerPoint, the UI renders it for them. Send one or two sentences of summary, then exactly one fenced code block whose info string is ${fence}, containing a single valid JSON object (no comments) in one of these shapes:
{"type":"dashboard","title":"...","kpis":[{"label":"...","value":"$1,234","delta":"+5% vs last month"}],"charts":[{"type":"line|bar|donut","title":"...","unit":"$ or % or empty","labels":["..."],"series":[{"name":"...","values":[1,2]}]}]}
{"type":"sheet","title":"...","filename":"Name.xlsx","sheets":[{"name":"...","columns":[{"name":"Category"},{"name":"Amount","format":"usd|pct|num"}],"rows":[["Rent",3200]],"total":true}]}
{"type":"slides","title":"...","filename":"Name.pptx","slides":[{"layout":"title","title":"...","subtitle":"..."},{"title":"...","bullets":["..."],"chart":{"type":"bar","unit":"$","labels":["..."],"series":[{"name":"...","values":[1]}]}}]}
Numbers in values and rows are plain JSON numbers (no $ or commas); pct cells are fractions (0.12 means 12%). Limits: 4 KPIs, 4 charts, 20 rows per sheet, 6 slides, 5 bullets per slide. Do not send the block for ordinary questions.`;
}
