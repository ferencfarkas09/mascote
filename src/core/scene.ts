import { brightness, mix, parseHex, shade } from './color';
import { getFigure } from './figures';
import { ownDrawings } from './registry';
import { inLocale } from './templates';
import type { Figure, Locale, Look, Mood, OwnKind, Paint, Variant } from './types';

export interface FigureProps {
  character?: string;
  color?: string;
  accent?: string;
  variant?: Variant;
  mood?: Mood;
}

export interface SceneOptions extends FigureProps {
  /** Where the eyes look. In 3D the face turns along. */
  look?: Look;
  /** Draws the eyes closed for a moment. */
  blink?: boolean;
  /** Prefix of the gradient ids. Has to be unique per figure on a page. */
  idPrefix?: string;
  locale?: Locale;
}

export interface PathNode {
  tag: 'path';
  d: string;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  transform?: string;
}

export interface EllipseNode {
  tag: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill: string;
  opacity?: number;
  transform?: string;
}

export type SceneNode = PathNode | EllipseNode;

export interface Gradient {
  id: string;
  cx: number;
  cy: number;
  r: number;
  /** Lit in figure coordinates instead of per shape. */
  userSpace?: boolean;
  stops: readonly (readonly [offset: number, color: string, opacity?: number])[];
}

/** A figure as plain drawing instructions in a 200 × 200 box. Renderers only have to map the nodes. */
export interface Scene {
  label: string;
  gradients: Gradient[];
  shadow: SceneNode;
  body: SceneNode[];
  face: { transform: string; under: SceneNode[]; eyes: SceneNode[]; over: SceneNode[] };
}

const INK = '#161b33';
const DISPLAY = '#1b2140';
const WHITE = '#ffffff';
const TONGUE = '#8c1f3b';
const FIXED: Partial<Record<Paint, string>> = { w: WHITE, e: '#4e9f50', b: '#8a5a3c', y: '#ffc83d', r: '#e5484d', o: '#ff8a2a', g: WHITE, k: DISPLAY };

const MOUTHS: Record<Mood, string> = {
  idle: 'M-8 19Q0 27 8 19',
  happy: 'M-11 17H11Q10 31 0 31Q-10 31 -11 17Z',
  wave: 'M-11 17H11Q10 31 0 31Q-10 31 -11 17Z',
  worried: 'M-8 26Q0 17 8 26',
  surprised: 'M-5 23A5 6 0 1 0 5 23A5 6 0 1 0 -5 23Z',
  sleepy: 'M-4 21Q0 24 4 21',
};

const clamp = (value: number) => Math.max(-1, Math.min(1, value || 0));

/** "Miu, cat". A figure that is called what it is gets its name only. */
function named(name: string, kind: OwnKind, locale: Locale = 'en'): string {
  const what = inLocale(kind, locale) ?? kind.en;
  return what.toLowerCase() === name.toLowerCase() ? name : `${name}, ${what}`;
}

export function describeFigure(character: string | undefined, locale: Locale = 'en'): string {
  const { name, kind } = ownDrawings.get(character ?? '') ?? getFigure(character);
  return named(name, kind, locale);
}

export const buildScene = (options: SceneOptions = {}): Scene => drawFigure(getFigure(options.character), options);

export function drawFigure(figure: Figure, options: SceneOptions): Scene {
  const color = parseHex(options.color) ?? figure.color.toLowerCase();
  const accent = parseHex(options.accent) ?? figure.accent.toLowerCase();
  const mood: Mood = options.mood && Object.hasOwn(MOUTHS, options.mood) ? options.mood : 'idle';
  const deep = options.variant === '3d';
  const prefix = options.idPrefix ?? `mascote-${figure.id}-${color.slice(1)}-${accent.slice(1)}`;
  const look = { x: clamp(options.look?.x ?? 0), y: clamp(options.look?.y ?? 0) };
  const turn = deep ? look : { x: 0, y: 0 };

  const light = mix(color, WHITE, figure.faceOn === 'light' ? 0.8 : 0.6);
  const behindFace = { accent, light, white: WHITE, body: color }[figure.faceOn ?? 'body'];

  // Paints -------------------------------------------------------------------
  const flat = (paint: Paint): string => {
    switch (paint) {
      case 'c': return color;
      case 'd': return mix(color, INK, 0.22);
      case 'l': return light;
      case 'a':
      case 'u': return accent;
      case 'ad': return mix(accent, INK, 0.2);
      case 'al': return mix(accent, WHITE, 0.45);
      default: return FIXED[paint] ?? paint;
    }
  };

  const gradients = new Map<string, Gradient>();
  const use = (name: string, make: () => Omit<Gradient, 'id'>) => {
    const id = `${prefix}-${name}`;
    if (!gradients.has(id)) gradients.set(id, { id, ...make() });
    return `url(#${id})`;
  };
  const lit = (...stops: Gradient['stops'][number][]) => ({ cx: 0.35, cy: 0.26, r: 0.85, stops });
  const litAcross = (cy: number, ...stops: Gradient['stops'][number][]) => ({ cx: 72, cy, r: 152, userSpace: true, stops });
  const tone = (hex: string) => lit([0, mix(hex, WHITE, 0.5)], [0.45, hex], [1, shade(hex, 0.36)]);

  const fillOf = (paint: Paint): string => {
    if (!deep || paint === 'k' || paint === 'o' || paint === 'g') return flat(paint);
    return use(paint.replace('#', ''), () => {
      switch (paint) {
        case 'c': return litAcross(50, [0, mix(color, WHITE, 0.5)], [0.36, mix(color, WHITE, 0.06)], [0.86, shade(color, 0.44)], [1, shade(color, 0.3)]);
        case 'd': return litAcross(50, [0, mix(color, WHITE, 0.06)], [0.9, shade(color, 0.6)]);
        case 'u': return litAcross(20, [0, mix(accent, WHITE, 0.5)], [0.5, accent], [1, shade(accent, 0.36)]);
        case 'l': return lit([0, mix(light, WHITE, 0.55)], [1, mix(light, shade(color, 0.2), 0.4)]);
        case 'ad': return lit([0, accent], [1, shade(accent, 0.5)]);
        case 'al': return lit([0, WHITE], [1, accent]);
        case 'w': return lit([0.3, WHITE], [1, '#c6cfea']);
        default: return tone(flat(paint));
      }
    });
  };
  // Straight lines have no box to light, so strokes only use figure-wide gradients.
  const strokeOf = (paint: Paint): string => {
    if (!deep) return flat(paint);
    if (paint === 'c' || paint === 'd') return fillOf(paint);
    return paint === 'a' || paint === 'u' ? fillOf('u') : flat(paint);
  };

  // Body ---------------------------------------------------------------------
  const raised = mood === 'wave' || mood === 'surprised';
  const body: SceneNode[] = [];
  const line = (d: string, stroke: string, strokeWidth: number) => body.push({ tag: 'path', d, fill: 'none', stroke, strokeWidth });
  const glint = (d: string) => body.push({ tag: 'path', d, fill: 'none', stroke: WHITE, strokeWidth: 5, opacity: 0.26, transform: 'translate(-2 -3)' });

  if (figure.arms) {
    const [x, y] = figure.arms;
    const paint = figure.armPaint ?? 'c';
    const width = figure.armWidth ?? 14;
    const stroke = paint === 'c' && !deep ? mix(color, INK, 0.12) : paint === 'l' && deep ? mix(light, '#2a1248', 0.1) : strokeOf(paint);
    const arms = `M${100 - x} ${y}q-16 6 -15 22M${100 + x} ${y}${raised ? 'q22 -4 24 -32' : 'q16 6 15 22'}`;
    line(arms, stroke, width);
    if (deep && width >= 14) glint(arms);
  }

  for (const [d, paint, edge, whenRaised] of figure.layers) {
    const path = raised && whenRaised ? whenRaised : d;
    if (typeof edge === 'number') {
      line(path, strokeOf(paint), edge);
      if (deep && edge >= 14) glint(path);
    } else if (edge) {
      const paintValue = strokeOf(paint);
      body.push({ tag: 'path', d: path, fill: paintValue, stroke: paintValue, strokeWidth: Number(edge.slice(1)) });
    } else if (paint !== 'g') {
      body.push({ tag: 'path', d: path, fill: fillOf(paint) });
    } else if (deep) {
      body.push({ tag: 'path', d: path, fill: WHITE, opacity: 0.1 });
    }
  }

  const dark = () => use('dark', () => ({ cx: 0.5, cy: 0.5, r: 0.5, stops: [[0, '#1b0f35', 0.42], [1, '#1b0f35', 0]] }));
  if (deep) {
    const spot = ([x = 0, y = 0, rx = 0, ry = 0, angle = 0]: readonly number[], fill: string): EllipseNode =>
      ({ tag: 'ellipse', cx: 0, cy: 0, rx, ry, fill, transform: `translate(${x} ${y}) rotate(${angle})` });
    if (figure.shade) body.push(spot(figure.shade, dark()));
    body.push(spot(figure.shine, use('shine', () => ({ cx: 0.5, cy: 0.5, r: 0.5, stops: [[0, WHITE, 0.9], [0.45, WHITE, 0.5], [1, WHITE, 0]] }))));
  }

  // Face ---------------------------------------------------------------------
  const [faceX, faceY, scale, distance] = figure.face;
  const offset = figure.mouthOffset ?? 0;
  const cheekX = figure.cheeks ?? distance + 9;
  const pen = figure.screen || brightness(behindFace) < 0.36 ? WHITE : INK;
  const cheek = mix(figure.screen ? DISPLAY : behindFace, '#ff4f6d', 0.4);
  const eyeXs = figure.oneEye ? [0] : [-distance, distance];
  const drawn = (d: string, extra?: Partial<PathNode>): PathNode => ({ tag: 'path', d, fill: 'none', stroke: pen, strokeWidth: 4, ...extra });

  const under: SceneNode[] = [-cheekX, cheekX].map((cx) => ({ tag: 'ellipse', cx, cy: 15 + offset * 0.5, rx: 7, ry: 4.5, fill: cheek }));
  const eyes: SceneNode[] = [];
  const over: SceneNode[] = [];

  if (mood === 'sleepy' || options.blink) {
    over.push(drawn(eyeXs.map((x) => `M${x - 8} 0Q${x} 7 ${x + 8} 0`).join('')));
  } else {
    // A worried figure looks down at the thing it is worried about.
    const dx = (mood === 'worried' ? -1 : look.x) * 3;
    const dy = mood === 'worried' ? 3 : look.y * 2.5;
    const white = deep ? use('eye', () => lit([0.5, WHITE], [1, '#c9d1ec'])) : WHITE;
    const pupil = deep ? use('pupil', () => ({ cx: 0.4, cy: 0.78, r: 0.8, stops: [[0, '#4a5488'], [0.7, INK]] })) : INK;
    for (const x of eyeXs) {
      eyes.push(
        { tag: 'ellipse', cx: x, cy: 0, rx: 10, ry: 12, fill: white },
        { tag: 'ellipse', cx: x + dx, cy: dy, rx: 6, ry: 7.5, fill: pupil },
        { tag: 'ellipse', cx: x + dx + 2, cy: dy - 3, rx: 2.2, ry: 2.2, fill: WHITE },
      );
    }
  }

  if (mood === 'worried') {
    over.push(drawn(figure.oneEye ? 'M-9 -19Q0 -13 9 -21' : `M${-distance - 9} -14L${-distance + 6} -20M${distance + 9} -14L${distance - 6} -20`));
  } else if (mood === 'surprised') {
    over.push(drawn(eyeXs.map((x) => `M${x - 7} -18Q${x} -24 ${x + 7} -18`).join('')));
  }
  if (!figure.beak) {
    const open = mood === 'happy' || mood === 'wave' || mood === 'surprised';
    over.push(drawn(MOUTHS[mood], { strokeWidth: 3.5, fill: open ? TONGUE : 'none', ...(offset ? { transform: `translate(0 ${offset})` } : {}) }));
  }
  if (figure.nose) over.push({ tag: 'path', d: figure.nose[0], fill: flat(figure.nose[1]) });

  const shadow: SceneNode = deep
    ? { tag: 'ellipse', cx: 100, cy: 189, rx: 74, ry: 10, fill: dark() }
    : { tag: 'ellipse', cx: 100, cy: 190, rx: 52, ry: 6, fill: INK, opacity: 0.14 };

  return {
    label: named(figure.name, figure.kind, options.locale),
    gradients: [...gradients.values()],
    shadow,
    body,
    face: { transform: `translate(${faceX + turn.x * 5} ${faceY + turn.y * 3}) scale(${scale})`, under, eyes, over },
  };
}
