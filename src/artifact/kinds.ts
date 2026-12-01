import type { ArtifactKind } from './types.js';

export interface KindInfo { label: string; verb: string; color: string; icon: string }
const tile = (bg: string, inner: string) => `<i class="of-icon" style="background:${bg}">${inner}</i>`;
export const KINDS: Record<ArtifactKind, KindInfo> = {
  dashboard: {
    label: 'Dashboard', verb: 'dashboard', color: '#2f7ef0',
    icon: tile('#2f7ef0', '<svg viewBox="0 0 10 10"><rect x="1" y="1" width="3.5" height="3.5" rx=".6"/><rect x="5.5" y="1" width="3.5" height="3.5" rx=".6"/><rect x="1" y="5.5" width="3.5" height="3.5" rx=".6"/><rect x="5.5" y="5.5" width="3.5" height="3.5" rx=".6"/></svg>'),
  },
  sheet: { label: 'Excel', verb: 'spreadsheet', color: '#1d7a46', icon: tile('#1d7a46', 'X') },
  slides: { label: 'PowerPoint', verb: 'deck', color: '#c8481f', icon: tile('#c8481f', 'P') },
};
export const isKind = (k: unknown): k is ArtifactKind => typeof k === 'string' && k in KINDS;
