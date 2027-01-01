import type { Gradient, SceneNode } from './scene';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escape = (value: string) => value.replace(/[&<>"]/g, (char) => ESCAPES[char]!);
const number = (value: unknown) => (typeof value === 'number' ? Number(value.toFixed(3)) : value);

/** SVG attributes, with the names as they are given. */
export const attributes = (values: object) =>
  Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` ${name}="${escape(String(number(value)))}"`)
    .join('');

export const draw = (nodes: readonly SceneNode[]) =>
  nodes.map(({ tag, ...rest }) => {
    const { strokeWidth, ...values } = { strokeWidth: undefined, ...rest };
    return `<${tag}${attributes({ ...values, 'stroke-width': strokeWidth })}/>`;
  }).join('');

export function drawGradients(gradients: readonly Gradient[]): string {
  const items = gradients.map(({ id, cx, cy, r, userSpace, stops }) => {
    const units = userSpace ? { gradientUnits: 'userSpaceOnUse' } : {};
    const inner = stops.map(([offset, color, opacity]) => `<stop${attributes({ offset, 'stop-color': color, 'stop-opacity': opacity })}/>`).join('');
    return `<radialGradient${attributes({ id, cx, cy, r, ...units })}>${inner}</radialGradient>`;
  });
  return items.length ? `<defs>${items.join('')}</defs>` : '';
}
