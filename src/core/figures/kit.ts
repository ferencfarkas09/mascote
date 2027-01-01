import type { Figure, FigureOptions, Kind, Layer } from '../types';

/*
 * The parts kit every figure is built from. All paths live in a 200 × 200 box
 * and are plain strings, so the same data drives the DOM, react-native-svg and
 * the Node string renderer.
 */

const round = (value: number) => Number(value.toFixed(1));

/** Ellipse (or circle when `ry` is left out). */
export const oval = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

/** The same ellipse on both sides of the vertical axis. */
export const ovals = (cx: number, cy: number, rx: number, ry = rx) => oval(cx, cy, rx, ry) + oval(200 - cx, cy, rx, ry);

/** Rounded rectangle. */
export const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;

/** The same rounded rectangle on both sides of the vertical axis. */
export const boxes = (x: number, y: number, w: number, h: number, r: number) => box(x, y, w, h, r) + box(200 - x - w, y, w, h, r);

/** A path plus its mirror image. Only for absolute M, L, Q, C and Z commands. */
export const both = (d: string) => {
  let index = 0;
  return d + d.replace(/-?[\d.]+/g, (value) => (index++ % 2 ? value : String(200 - Number(value))));
};

const around = (n: number, point: (angle: number, index: number) => string) =>
  Array.from({ length: n }, (_, i) => point((i / n) * Math.PI * 2 - Math.PI / 2, i));

/** `n` circles of radius `r` on a ring of radius `distance`. */
export const ring = (cx: number, cy: number, distance: number, n: number, r: number) =>
  around(n, (t) => oval(round(cx + Math.cos(t) * distance), round(cy + Math.sin(t) * distance), r)).join('');

export const star = (cx: number, cy: number, outer: number, inner: number, points = 5) =>
  `M${around(points * 2, (t, i) => {
    const r = i % 2 ? inner : outer;
    return `${round(cx + Math.cos(t) * r)} ${round(cy + Math.sin(t) * r)}`;
  }).join('L')}Z`;

export const petals = (cx: number, cy: number, n: number, length: number, spread: number) =>
  around(n, (t) => {
    const at = (r: number, offset: number) => `${round(cx + Math.cos(t + offset) * r)} ${round(cy + Math.sin(t + offset) * r)}`;
    return `M${at(30, -spread)}Q${at(length * 0.82, -spread)} ${at(length, 0)}Q${at(length * 0.82, spread)} ${at(30, spread)}Z`;
  }).join('');

export const heart = (x: number, y: number, s: number) =>
  `M${x} ${y + 10 * s}C${x - 15 * s} ${y} ${x - 12 * s} ${y - 10 * s} ${x - 6 * s} ${y - 10 * s}C${x - 2 * s} ${y - 10 * s} ${x} ${y - 6 * s} ${x} ${y - 5 * s}` +
  `C${x} ${y - 6 * s} ${x + 2 * s} ${y - 10 * s} ${x + 6 * s} ${y - 10 * s}C${x + 12 * s} ${y - 10 * s} ${x + 15 * s} ${y} ${x} ${y + 10 * s}Z`;

export const drop = (x: number, y: number, s: number) =>
  `M${x} ${y - 12 * s}C${x + 9 * s} ${y} ${x + 7 * s} ${y + 8 * s} ${x} ${y + 8 * s}C${x - 7 * s} ${y + 8 * s} ${x - 9 * s} ${y} ${x} ${y - 12 * s}Z`;

// Shared bodies and parts
export const EGG = 'M100 50C140 50 160 78 160 106C160 124 154 132 154 148C154 174 132 184 100 184C68 184 46 174 46 148C46 132 40 124 40 106C40 78 60 50 100 50Z';
export const BEAN = 'M100 44C144 44 164 74 162 108C161 124 158 134 158 150C158 176 134 184 100 184C66 184 42 176 42 150C42 134 39 124 38 108C36 74 56 44 100 44Z';
export const ROUND = 'M100 40C142 40 160 72 160 112C160 158 136 184 100 184C64 184 40 158 40 112C40 72 58 40 100 40Z';
export const TALL = 'M96 36C132 36 154 60 154 92C154 108 150 118 152 138C154 172 132 184 100 184C66 184 46 172 48 140C49 122 42 112 42 90C42 58 62 36 96 36Z';
export const LEAVES = 'M100 176C78 146 52 150 42 164C58 184 86 186 100 176Z';
export const INK = oval(0, 10, 6, 4.5);
export const BEAK = 'M-7 8Q0 3 7 8L0 21Z';

export const BELLY: Layer = [oval(100, 164, 31, 18), 'l'];
export const FEET: Layer = [ovals(74, 184, 18, 7), 'd'];
export const NECK: Layer = [box(86, 126, 28, 18, 3), 'd'];
export const ROBOT_FEET: Layer = [boxes(70, 176, 24, 12, 6), 'd'];
export const POT: Layer[] = [
  ['M58 154L142 154L134 183Q133 188 127 188L73 188Q67 188 66 183Z', 'ad'],
  [box(50, 142, 100, 18, 7), 'a'],
];
/** Faces drawn on a dark display get white lines. */
export const ON_SCREEN = { screen: true } as const;

/** A dark display with a diagonal reflection. */
export const screen = (x: number, y: number, w: number, h: number, r: number): Layer[] => [
  [box(x, y, w, h, r), 'k'],
  [`M${x + r} ${y}L${x + w * 0.55} ${y}L${x + w * 0.3} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`, 'g'],
];

export const figure = <Id extends string>(
  id: Id,
  name: string,
  kind: Kind,
  [color, accent]: [string, string],
  face: Figure['face'],
  arms: Figure['arms'],
  layers: Layer[],
  options: FigureOptions,
): Figure & { id: Id; kind: Kind } => ({ id, name, kind, color, accent, face, arms, layers, ...options });
