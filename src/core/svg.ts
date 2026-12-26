import { randomCharacter } from './figures';
import type { CharacterId } from './figures';
import { buildScene } from './scene';
import type { SceneNode, SceneOptions } from './scene';

export interface RenderOptions extends Omit<SceneOptions, 'blink' | 'character'> {
  /** One of the 80 characters, or `"random"`. @default "miu" */
  character?: CharacterId | 'random';
  /** Width and height in pixels. @default 200 */
  size?: number;
  /** Text for screen readers. Defaults to the character's name. Pass an empty string for a decorative picture. */
  title?: string;
  /** Adds breathing and blinking as CSS inside the SVG. Plays in `<img>` too. @default false */
  animated?: boolean;
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = (value: string) => value.replace(/[&<>"]/g, (char) => ESCAPES[char]!);
const kebab = (name: string) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
const number = (value: unknown) => (typeof value === 'number' ? Number(value.toFixed(3)) : value);

const attributes = (props: object) =>
  Object.entries(props)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` ${kebab(name)}="${escape(String(number(value)))}"`)
    .join('');

const draw = (nodes: readonly SceneNode[]) => nodes.map(({ tag, ...props }) => `<${tag}${attributes(props)}/>`).join('');

const MOTION =
  '<style>.mascote-bob{animation:mascote-bob 3.4s ease-in-out infinite}.mascote-eyes{transform-box:fill-box;transform-origin:center;animation:mascote-blink 4.8s infinite}' +
  '@keyframes mascote-bob{50%{transform:translateY(-6px)}}@keyframes mascote-blink{0%,94%,to{transform:scaleY(1)}97%{transform:scaleY(.08)}}' +
  '@media (prefers-reduced-motion:reduce){.mascote-bob,.mascote-eyes{animation:none}}</style>';

/** Renders a character to an SVG string. Runs anywhere, without React or a DOM. */
export function renderMascote({ size = 200, title, animated, ...options }: RenderOptions = {}): string {
  const character = options.character === 'random' ? randomCharacter() : options.character;
  const { label, gradients, shadow, body, face } = buildScene({ ...options, character });
  const name = title ?? label;
  const defs = gradients
    .map(({ id, cx, cy, r, userSpace, stops }) => {
      const units = userSpace ? ' gradientUnits="userSpaceOnUse"' : '';
      const colors = stops.map(([offset, stopColor, stopOpacity]) => `<stop${attributes({ offset, stopColor, stopOpacity })}/>`).join('');
      return `<radialGradient${attributes({ id, cx, cy, r })}${units}>${colors}</radialGradient>`;
    })
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"${attributes({ width: size, height: size })}` +
    `${name ? ` role="img" aria-label="${escape(name)}"` : ' aria-hidden="true"'}>` +
    `${animated ? MOTION : ''}${defs ? `<defs>${defs}</defs>` : ''}${draw([shadow])}` +
    `<g class="mascote-bob" stroke-linecap="round" stroke-linejoin="round">${draw(body)}<g transform="${face.transform}">` +
    `${draw(face.under)}<g class="mascote-eyes">${draw(face.eyes)}</g>${draw(face.over)}</g></g></svg>`
  );
}
