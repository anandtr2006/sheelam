// SVG strings for the home screen widget. Pure, so node --test can run it.

/** Lucide's icon data: a list of [tag, attributes]. */
export type IconNode = [string, Record<string, string | number | undefined>][];

const esc = (v: string | number) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function attrs(a: Record<string, string | number | undefined>): string {
  return Object.entries(a)
    .filter(([k, v]) => v !== undefined && k !== 'key')
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${esc(v as string | number)}"`)
    .join(' ');
}

/** The icon's shapes, drawn into a 24×24 box placed at (x, y) and scaled to `size`. */
function iconGroup(node: IconNode, color: string, size: number, x: number, y: number): string {
  const s = size / 24;
  const shapes = node.map(([tag, a]) => `<${tag} ${attrs(a)}/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${shapes}</g>`;
}

/**
 * One habit bubble: a track, a progress arc and (optionally) the Lucide icon
 * in the middle. Done habits are a filled circle with a dark icon.
 */
export function bubbleSvg(opts: {
  size: number; progress: number; color: string; track: string; fill: string; done: boolean; skipped?: boolean;
  icon?: IconNode; iconColor?: string; doneIconColor?: string;
}): string {
  const { size, color, track, fill, done } = opts;
  const p = Math.max(0, Math.min(1, opts.progress));
  const stroke = Math.max(2.5, size * 0.075);
  const c = size / 2;
  const r = c - stroke / 2 - 0.5;
  const circ = 2 * Math.PI * r;
  const parts: string[] = [];
  if (done) {
    parts.push(`<circle cx="${c}" cy="${c}" r="${r + stroke / 2}" fill="${color}"/>`);
  } else {
    parts.push(`<circle cx="${c}" cy="${c}" r="${r}" fill="${fill}" stroke="${track}" stroke-width="${stroke}"/>`);
    if (p > 0) {
      parts.push(`<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(circ * p).toFixed(2)} ${circ.toFixed(2)}" transform="rotate(-90 ${c} ${c})"/>`);
    }
  }
  if (opts.icon) {
    const iconSize = size * 0.46;
    const at = (size - iconSize) / 2;
    const ic = done ? opts.doneIconColor ?? '#062C31' : opts.skipped ? track : opts.iconColor ?? color;
    parts.push(iconGroup(opts.icon, ic, iconSize, at, at));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${parts.join('')}</svg>`;
}

/** A small ring for the widget header. */
export function ringSvg(size: number, progress: number, color: string, track: string): string {
  return bubbleSvg({ size, progress, color, track, fill: 'none', done: false });
}
