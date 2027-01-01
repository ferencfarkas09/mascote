import { parseHex } from './color';
import { getCustomCharacter } from './custom';
import { randomCharacter } from './figures';
import type { CharacterId } from './figures';
import { attributes, draw, drawGradients, escape } from './markup';
import { buildScene, describeFigure } from './scene';
import type { SceneOptions } from './scene';

export interface RenderOptions extends Omit<SceneOptions, 'blink' | 'character'> {
  /** One of the built-in characters, `"random"`, or the id of one you registered. @default "miu" */
  character?: CharacterId | 'random' | (string & {});
  /** Width and height in pixels. @default 200 */
  size?: number;
  /** Text for screen readers. Defaults to the character's name. Pass an empty string for a decorative picture. */
  title?: string;
  /** Adds breathing and blinking as CSS inside the SVG. Plays in `<img>` too. @default false */
  animated?: boolean;
}

const MOTION =
  '<style>.mascote-bob{animation:mascote-bob 3.4s ease-in-out infinite}.mascote-eyes{transform-box:fill-box;transform-origin:center;animation:mascote-blink 4.8s infinite}' +
  '@keyframes mascote-bob{50%{transform:translateY(-6px)}}@keyframes mascote-blink{0%,94%,to{transform:scaleY(1)}97%{transform:scaleY(.08)}}' +
  '@media (prefers-reduced-motion:reduce){.mascote-bob,.mascote-eyes{animation:none}}</style>';

/** Renders a character to an SVG string. Runs anywhere, without React or a DOM. */
export function renderMascote({ size = 200, title, animated, ...options }: RenderOptions = {}): string {
  const character = options.character === 'random' ? randomCharacter() : options.character;
  const own = getCustomCharacter(character);
  const open = (name: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"${attributes({ width: size, height: size })}` +
    `${name ? ` role="img" aria-label="${escape(name)}"` : ' aria-hidden="true"'}>${animated ? MOTION : ''}`;

  if (own) {
    const { mood = 'idle', variant = '2d', look = { x: 0, y: 0 }, locale, idPrefix = `mascote-${own.id}-${mood}-${variant}` } = options;
    const colors = { color: parseHex(options.color), accent: parseHex(options.accent) };
    const drawing = own.draw({ mood, variant, look, blink: false, idPrefix, ...colors });
    return `${open(title ?? describeFigure(own.id, locale))}${drawing.shadow ?? ''}<g class="mascote-bob">${drawing.body}</g></svg>`;
  }

  const { label, gradients, shadow, body, face } = buildScene({ ...options, character });
  return (
    `${open(title ?? label)}${drawGradients(gradients)}${draw([shadow])}` +
    `<g class="mascote-bob" stroke-linecap="round" stroke-linejoin="round">${draw(body)}<g transform="${face.transform}">` +
    `${draw(face.under)}<g class="mascote-eyes">${draw(face.eyes)}</g>${draw(face.over)}</g></g></svg>`
  );
}
