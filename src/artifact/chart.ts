import type { Chart } from './types.js';
import { esc, PALETTE, shortNumber } from './format.js';

/** Approximate width of one 9px legend character, used to keep labels clear of values. */
const CHAR_W = 5.4;

/** Render a line, bar, donut or pie chart as an SVG string. Marks carry `data-tile` so the forge can fly squares to them. */
export function chartSVG(ch: Chart, w = 320, h = 150, palette = PALETTE): string {
  const series = ch.series || [], labels = ch.labels || [], unit = ch.unit || '';
  const col = (i: number) => palette[i % palette.length];
  const o = [`<svg class="of-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(ch.title || ch.type + ' chart')}">`];
  if (ch.type === 'donut' || ch.type === 'pie') {
    const vals = series[0]?.values || [], tot = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1;
    const d = Math.min(h, w * 0.42), cx = d / 2, cy = h / 2, R = d / 2 - 6, r = ch.type === 'pie' ? 0 : R * 0.6;
    let a = -Math.PI / 2;
    const P = (rad: number, t: number) => `${(cx + rad * Math.cos(t)).toFixed(2)},${(cy + rad * Math.sin(t)).toFixed(2)}`;
    vals.forEach((v, i) => {
      const da = Math.min(Math.PI * 2 - 1e-4, (Math.max(0, v) / tot) * Math.PI * 2), b = a + da, L = da > Math.PI ? 1 : 0;
      if (Math.max(0, v) >= tot) {
        const ring = (rad: number, sw: number) => rad ? `M${P(rad, a)}A${rad},${rad} 0 1 ${sw} ${P(rad, a + Math.PI)}A${rad},${rad} 0 1 ${sw} ${P(rad, a)}Z` : '';
        o.push(`<path data-tile fill="${col(i)}" fill-rule="evenodd" d="${ring(R, 1)}${ring(r, 0)}" stroke="#fff" stroke-width="1.5"/>`);
        a = b;
        return;
      }
      o.push(`<path data-tile fill="${col(i)}" d="M${P(R, a)}A${R},${R} 0 ${L} 1 ${P(R, b)}L${P(r, b)}A${r},${r} 0 ${L} 0 ${P(r, a)}Z" stroke="#fff" stroke-width="1.5"/>`);
      a = b;
    });
    const lx = d + 14, step = Math.min(20, (h - 10) / Math.max(1, vals.length));
    vals.forEach((v, i) => {
      const y = h / 2 - (vals.length * step) / 2 + i * step + step / 2, val = shortNumber(v, unit);
      const fit = Math.max(3, Math.floor((w - 4 - lx - 14 - val.length * CHAR_W - 8) / CHAR_W));
      const full = String(labels[i] ?? ''), label = full.length > fit ? full.slice(0, fit - 1).trimEnd() + '…' : full;
      o.push(`<rect x="${lx}" y="${y - 4}" width="8" height="8" rx="2" fill="${col(i)}"/><text x="${lx + 14}" y="${y + 3.5}" class="of-cl">${esc(label)}${label !== full ? `<title>${esc(full)}</title>` : ''}</text><text x="${w - 4}" y="${y + 3.5}" class="of-cv" text-anchor="end">${val}</text>`);
    });
  } else {
    const all = series.flatMap(s => s.values || []), lo = Math.min(0, ...all), hi = Math.max(0, ...all) || 1;
    const legend = series.length > 1, L = 36, R = 8, T = legend ? 22 : 10, B = 20, pw = w - L - R, ph = h - T - B;
    const y = (v: number) => T + ((hi - v) / (hi - lo || 1)) * ph;
    for (const t of [hi, (hi + lo) / 2, lo].filter((t, i, a) => a.indexOf(t) === i)) {
      o.push(`<line x1="${L}" x2="${w - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" class="of-gl"/><text x="${L - 5}" y="${(y(t) + 3).toFixed(1)}" class="of-cl" text-anchor="end">${shortNumber(t, unit)}</text>`);
    }
    if (lo < 0) o.push(`<line x1="${L}" x2="${w - R}" y1="${y(0)}" y2="${y(0)}" class="of-zl"/>`);
    const n = Math.max(1, labels.length), gw = pw / n, every = Math.ceil(n / 12);
    labels.forEach((l, i) => { if (i % every === 0) o.push(`<text x="${(L + gw * i + gw / 2).toFixed(1)}" y="${h - 6}" class="of-cl" text-anchor="middle">${esc(l)}</text>`); });
    if (ch.type === 'line') {
      series.forEach((s, si) => {
        const pts = (s.values || []).map((v, i) => [L + gw * i + gw / 2, y(v)]);
        o.push(`<polyline fill="none" stroke="${col(si)}" stroke-width="2" stroke-linejoin="round" points="${pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}"/>`);
        const lp = pts[pts.length - 1];
        if (lp) o.push(`<circle data-tile cx="${lp[0].toFixed(1)}" cy="${lp[1].toFixed(1)}" r="3" fill="${col(si)}"/>`);
      });
    } else {
      const bw = (gw * 0.68) / Math.max(1, series.length);
      series.forEach((s, si) => (s.values || []).forEach((v, i) => {
        const bx = L + gw * i + gw * 0.16 + bw * si, top = Math.min(y(v), y(0)), bh = Math.max(1, Math.abs(y(v) - y(0)));
        const fill = series.length === 1 && v < 0 ? '#e5484d' : col(si);
        o.push(`<rect data-tile x="${bx.toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${fill}"/>`);
      }));
    }
    if (legend) {
      let lx = L;
      series.forEach((s, si) => {
        o.push(`<rect x="${lx}" y="5" width="8" height="8" rx="2" fill="${col(si)}"/><text x="${lx + 12}" y="12.5" class="of-cl">${esc(s.name)}</text>`);
        lx += 24 + String(s.name).length * 5.6;
      });
    }
  }
  return o.join('') + '</svg>';
}
