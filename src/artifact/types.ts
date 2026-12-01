export type ArtifactKind = 'dashboard' | 'sheet' | 'slides';

export interface Series { name: string; values: number[] }
export interface Chart {
  type: 'line' | 'bar' | 'donut' | 'pie';
  title?: string;
  /** '$' or '%' adds the unit to axis labels; anything else is shown as a plain number. */
  unit?: string;
  labels?: string[];
  series?: Series[];
}
export interface Kpi { label: string; value: string; delta?: string; tone?: 'pos' | 'neg' | 'flat' }
export interface DashboardArtifact { type: 'dashboard'; title?: string; kpis?: Kpi[]; charts?: Chart[] }

/** usd: currency; pct: a fraction shown as a percentage (0.12 → 12.0%); num: a plain number. */
export type CellFormat = 'usd' | 'pct' | 'num' | 'text';
export interface Column { name: string; format?: CellFormat }
export type Cell = string | number | null;
export interface Sheet { name?: string; columns: (Column | string)[]; rows: Cell[][]; total?: boolean }
export interface SheetArtifact { type: 'sheet'; title?: string; filename?: string; sheets: Sheet[] }

export interface Slide { layout?: 'title' | 'content'; title?: string; subtitle?: string; bullets?: string[]; chart?: Chart }
export interface SlidesArtifact { type: 'slides'; title?: string; filename?: string; slides: Slide[] }

export type Artifact = DashboardArtifact | SheetArtifact | SlidesArtifact;
