import { parseHex } from './color';
import type { CustomCharacter } from './custom';
import { getFigure, isCharacter } from './figures';
import { draw, drawGradients } from './markup';
import { isPath, MOODS, placePicture, prefixIds, readPicture } from './picture';
import type { Pictures } from './picture';
import { drawFigure } from './scene';
import type { Figure, Layer, Mood, OwnKind, Paint } from './types';

/** Colours by name, so the figure can be recoloured. A hex colour stays as it is. */
export type PaintName =
  | 'body' | 'bodyDark' | 'bodyLight' | 'accent' | 'accentDark' | 'accentLight'
  | 'dark' | 'white' | 'green' | 'brown' | 'yellow' | 'red' | 'orange' | 'glass';

export interface CharacterLayer {
  /** SVG path in a 200 × 200 box. */
  d: string;
  paint: PaintName | `#${string}`;
  /** Draws the path as a line this wide instead of filling it. */
  width?: number;
  /** Rounds the corners of a filled shape. */
  round?: number;
  /** The path while the figure waves. */
  raised?: string;
}

export interface CharacterFace {
  /** Middle of the eyes. */
  x: number;
  y: number;
  /** @default 1 */
  scale?: number;
  /** Distance of each eye from the middle. @default 22 */
  eyes?: number;
  /** What is behind the face. Decides between dark and white lines. @default "body" */
  on?: 'body' | 'accent' | 'light' | 'white' | 'dark';
  /** `false` for a figure with a beak or a trunk. @default true */
  mouth?: boolean;
  /** Moves the mouth down. */
  mouthOffset?: number;
  /** Distance of the cheeks from the middle. Follows the eyes when left out. */
  cheeks?: number;
}

/** A soft, round light or shadow. */
export interface CharacterSpot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle?: number;
}

interface CharacterBase {
  /** Use it as `character`. */
  id: string;
  name: string;
  /** What the figure is, per language. Read out by screen readers. */
  kind: OwnKind;
  /** Body colour. With a picture: the colour behind the face. */
  color: string;
  accent: string;
}

/** A character drawn from layers. Takes colours, moods, 2D and 3D like the built-in ones. */
export interface DrawnCharacter extends CharacterBase {
  layers: CharacterLayer[];
  face: CharacterFace;
  /** Distance of the shoulders from the middle, and their height. Leave it out for no arms. */
  arms?: { x: number; y: number; paint?: PaintName | `#${string}`; width?: number };
  /** In face coordinates: 0, 0 is between the eyes. */
  nose?: { d: string; paint: PaintName | `#${string}` };
  /** The highlight in 3D. */
  shine?: CharacterSpot;
  /** A shadow on the figure in 3D, for example under the head. */
  shade?: CharacterSpot;
}

/** A character made of finished pictures: SVG code, embedded images or https addresses. */
export interface PictureCharacter extends CharacterBase {
  /** One picture is enough. Moods without their own fall back to `idle`. */
  pictures: Pictures;
  /** Draws the Mascote face on the picture, so it blinks and has moods. */
  face?: CharacterFace;
}

/** A character of your own as plain data. Safe to store, send and load as JSON. */
export type CharacterFile = DrawnCharacter | PictureCharacter;

const PAINTS: Record<PaintName, Paint> = {
  body: 'c', bodyDark: 'd', bodyLight: 'l', accent: 'a', accentDark: 'ad', accentLight: 'al',
  dark: 'k', white: 'w', green: 'e', brown: 'b', yellow: 'y', red: 'r', orange: 'o', glass: 'g',
};
export const PAINT_NAMES = Object.keys(PAINTS) as PaintName[];
const FACES: Record<NonNullable<CharacterFace['on']>, Partial<Figure>> = {
  body: {}, accent: { faceOn: 'accent' }, light: { faceOn: 'light' }, white: { faceOn: 'white' }, dark: { screen: true },
};

// Reading ---------------------------------------------------------------------

const fail = (message: string): never => {
  throw new Error(`mascote-kit: ${message}`);
};
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isSet = (value: unknown) => value !== undefined && value !== null;

function text(value: unknown, where: string, longest = 60): string {
  const words = typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim() : '';
  return words ? words.slice(0, longest) : fail(`${where} is missing`);
}

function amount(value: unknown, where: string, from: number, to: number, otherwise?: number): number {
  if (!isSet(value) && otherwise !== undefined) return otherwise;
  if (typeof value !== 'number' || !(value >= from && value <= to)) return fail(`${where} has to be a number from ${from} to ${to}`);
  return Math.round(value * 100) / 100;
}

function path(value: unknown, where: string): string {
  if (typeof value !== 'string' || value.length > 20_000 || !isPath(value)) return fail(`${where} is not a valid SVG path`);
  if ((value.match(/\d+(?:\.\d*)?/g) ?? []).some((number) => Number(number) > 1_000)) return fail(`${where} leaves the 200 × 200 box`);
  return value.trim();
}

function paint(value: unknown, where: string): CharacterLayer['paint'] {
  if (typeof value === 'string' && Object.hasOwn(PAINTS, value)) return value as PaintName;
  return (parseHex(value) as `#${string}` | undefined) ?? fail(`${where} has to be a hex colour or one of: ${PAINT_NAMES.join(', ')}`);
}

const color = (value: unknown, where: string, otherwise: string) =>
  isSet(value) ? (parseHex(value) ?? fail(`${where} has to be a hex colour such as #ff8a4c`)) : otherwise;

const slug = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

function readKind(value: unknown, name: string): OwnKind {
  if (typeof value === 'string') return { en: text(value, 'kind') };
  if (!isObject(value)) return { en: name };
  const entries = Object.entries(value).filter(([locale, item]) => /^[a-z]{2,3}(?:[-_]\w{2,8})*$/i.test(locale) && typeof item === 'string' && item.trim());
  const kind = Object.fromEntries(entries.map(([locale, item]) => [locale, text(item, `kind.${locale}`)]));
  return { ...kind, en: kind.en ?? Object.values(kind)[0] ?? name };
}

function readFace(value: unknown): CharacterFace {
  if (!isObject(value)) return fail('face is missing: it needs at least x and y');
  const on = value.on ?? 'body';
  if (typeof on !== 'string' || !Object.hasOwn(FACES, on)) fail(`face.on has to be one of: ${Object.keys(FACES).join(', ')}`);
  return {
    x: amount(value.x, 'face.x', 0, 200),
    y: amount(value.y, 'face.y', 0, 200),
    scale: amount(value.scale, 'face.scale', 0.2, 4, 1),
    eyes: amount(value.eyes, 'face.eyes', 0, 80, 22),
    on: on as CharacterFace['on'],
    mouth: value.mouth !== false,
    mouthOffset: amount(value.mouthOffset, 'face.mouthOffset', -40, 80, 0),
    ...(isSet(value.cheeks) && { cheeks: amount(value.cheeks, 'face.cheeks', 0, 90) }),
  };
}

function readLayer(value: unknown, index: number): CharacterLayer {
  const where = `layers[${index}]`;
  if (!isObject(value)) return fail(`${where} has to be an object with d and paint`);
  return {
    d: path(value.d, `${where}.d`),
    paint: paint(value.paint, `${where}.paint`),
    ...(isSet(value.width) && { width: amount(value.width, `${where}.width`, 0.5, 80) }),
    ...(isSet(value.round) && value.round !== 0 && { round: amount(value.round, `${where}.round`, 0.5, 80) }),
    ...(isSet(value.raised) && { raised: path(value.raised, `${where}.raised`) }),
  };
}

const readSpot = (value: Record<string, unknown>, where: string): CharacterSpot => ({
  x: amount(value.x, `${where}.x`, 0, 200), y: amount(value.y, `${where}.y`, 0, 200),
  rx: amount(value.rx, `${where}.rx`, 0, 100), ry: amount(value.ry, `${where}.ry`, 0, 100), angle: amount(value.angle, `${where}.angle`, -360, 360, 0),
});

function readPictures(value: Record<string, unknown>): Pictures {
  const found: Partial<Record<Mood, string>> = {};
  for (const mood of MOODS) {
    const item = value[mood];
    if (!isSet(item)) continue;
    if (typeof item !== 'string') return fail(`pictures.${mood} has to be text`);
    const pictures = readPicture(item);
    // Mood layers only count in the main picture.
    if (mood === 'idle') Object.assign(found, pictures);
    else found[mood] = pictures.idle;
  }
  return found.idle ? (found as Pictures) : fail('pictures.idle is missing');
}

/** Understands JSON, also with a chat's words around it, SVG code and addresses of pictures. */
function open(input: string): unknown {
  const value = input.trim();
  const json = value.startsWith('<') || /^(?:data|https):/.test(value) ? -1 : value.indexOf('{');
  if (json < 0) return { pictures: { idle: value } };
  try {
    return JSON.parse(value.slice(json, value.lastIndexOf('}') + 1));
  } catch {
    return fail('this is not valid JSON');
  }
}

/** What you can say about a character next to its file. Wins over what is in the file. */
export type CharacterDetails = Partial<Pick<PictureCharacter, 'id' | 'name' | 'kind' | 'color' | 'accent' | 'face'>>;

/**
 * Checks and cleans a character of any origin: a file, a database, an AI or your users.
 * Takes the data itself, JSON text, SVG code, an embedded picture or its https address.
 * Throws an error that says what to fix.
 */
export function parseCharacter(input: unknown, details: CharacterDetails = {}): CharacterFile {
  const data = typeof input === 'string' ? open(input) : input;
  if (!isObject(data)) return fail('a character has to be an object, JSON, SVG code or a picture');
  const given = { ...data, ...Object.fromEntries(Object.entries(details).filter(([, value]) => value !== undefined)) } as Record<string, unknown>;
  const name = text(given.name ?? given.id ?? 'Mascote', 'name', 40);
  const made = slug(name) || 'mascote';
  const id = isSet(given.id) ? String(given.id) : isCharacter(made) || made === 'random' ? `${made}-own` : made;
  if (!/^[a-z0-9][\w-]{0,63}$/i.test(id)) fail('id may only have letters, numbers, - and _');
  const base = { id, name, kind: readKind(given.kind, name), color: color(given.color, 'color', '#7c8db5'), accent: color(given.accent, 'accent', '#ffc83d') };

  if (isObject(given.pictures)) {
    try {
      return { ...base, pictures: readPictures(given.pictures), ...(isSet(given.face) && { face: readFace(given.face) }) };
    } catch (error) {
      const { message } = error as Error;
      return fail(message.replace(/^mascote-kit: /, ''));
    }
  }

  const { layers, arms, nose, shine, shade } = given;
  if (!Array.isArray(layers) || !layers.length) return fail('layers are missing');
  if (layers.length > 80) return fail('80 layers are the most a figure can have');
  return {
    ...base,
    layers: layers.map(readLayer),
    face: readFace(given.face),
    ...(isObject(arms) && {
      arms: {
        x: amount(arms.x, 'arms.x', 0, 100), y: amount(arms.y, 'arms.y', 0, 200),
        ...(isSet(arms.paint) && { paint: paint(arms.paint, 'arms.paint') }), ...(isSet(arms.width) && { width: amount(arms.width, 'arms.width', 1, 40) }),
      },
    }),
    ...(isObject(nose) && { nose: { d: path(nose.d, 'nose.d'), paint: paint(nose.paint, 'nose.paint') } }),
    ...(isObject(shine) && { shine: readSpot(shine, 'shine') }),
    ...(isObject(shade) && { shade: readSpot(shade, 'shade') }),
  };
}

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

/** Reads a file your user picked: JSON, SVG, PNG, JPG, WebP or GIF. Its name becomes the character's name. */
export async function readCharacterFile(file: Blob & { name?: string }, details: CharacterDetails = {}): Promise<CharacterFile> {
  const [, title = '', ending = ''] = /^(.*?)(?:\.(\w+))?$/.exec(file.name ?? '') ?? [];
  const type = TYPES[ending.toLowerCase()] ?? (Object.values(TYPES).includes(file.type) ? file.type : undefined);
  if (file.size > 1_100_000) fail('the file is bigger than 1 MB: 512 × 512 pixels are plenty');
  let source: string;
  if (type) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let at = 0; at < bytes.length; at += 8192) binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
    source = `data:${type};base64,${btoa(binary)}`;
  } else if (/^(?:json|svg)$/i.test(ending) || /json|svg/.test(file.type)) {
    source = await file.text();
  } else {
    return fail('only JSON, SVG, PNG, JPG, WebP and GIF files can be a character');
  }
  // A JSON file says itself what it is called.
  const name = type || source.trimStart().startsWith('<') ? title.replace(/[_-]+/g, ' ').trim() || undefined : undefined;
  return parseCharacter(source, { ...details, name: details.name ?? name });
}

// Drawing ---------------------------------------------------------------------

const toFace = ({ x, y, scale = 1, eyes = 22, on = 'body', mouth, mouthOffset, cheeks }: CharacterFace): Pick<Figure, 'face'> & Partial<Figure> =>
  ({ face: [x, y, scale, eyes], ...FACES[on], ...(eyes === 0 && { oneEye: true, cheeks: 16 }), ...(cheeks !== undefined && { cheeks }), beak: mouth === false, mouthOffset });
const toSpot = ({ x, y, rx, ry, angle = 0 }: CharacterSpot) => [x, y, rx, ry, angle];
const toPaint = (name: CharacterLayer['paint']): Paint => PAINTS[name as PaintName] ?? (name as Paint);

export function toFigure({ layers, face, arms, nose, shine, shade, ...base }: DrawnCharacter): Figure {
  return {
    ...base,
    ...toFace(face),
    arms: arms ? [arms.x, arms.y] : null,
    armPaint: arms?.paint && toPaint(arms.paint),
    armWidth: arms?.width,
    layers: layers.map(({ d, paint: name, width, round, raised }): Layer => [d, toPaint(name), width ?? (round ? `r${round}` : undefined), raised]),
    nose: nose && [nose.d, toPaint(nose.paint)],
    shine: shine ? toSpot(shine) : [face.x - 28, face.y - 26, 14, 7, -34],
    shade: shade && toSpot(shade),
  };
}

const INSTEAD: Partial<Record<Mood, Mood>> = { wave: 'happy', happy: 'wave' };

/** Turns finished pictures into a character that draws itself. */
export function toDrawing({ pictures, face, ...base }: PictureCharacter): CustomCharacter {
  const placed = Object.fromEntries(Object.entries(pictures).map(([mood, picture]) => [mood, placePicture(picture)])) as Pictures;
  const figure: Figure = { ...base, ...toFace(face ?? { x: 100, y: 100 }), arms: null, layers: [], shine: [] };
  return {
    id: base.id,
    name: base.name,
    kind: base.kind,
    draw({ mood, variant, look, blink, idPrefix }) {
      const scene = drawFigure(figure, { mood, variant, look, blink, idPrefix });
      const isShadow = (id: string) => id.endsWith('-dark');
      const { transform, under, eyes, over } = scene.face;
      const gradients = scene.gradients.filter(({ id }) => !isShadow(id) && !id.endsWith('-shine'));
      const features = face
        ? `${drawGradients(gradients)}<g stroke-linecap="round" stroke-linejoin="round" transform="${transform}">${draw(under)}<g class="mascote-eyes">${draw(eyes)}</g>${draw(over)}</g>`
        : '';
      const picture = placed[mood] ?? placed[INSTEAD[mood] ?? 'idle'] ?? placed.idle;
      return {
        shadow: drawGradients(scene.gradients.filter(({ id }) => isShadow(id))) + draw([scene.shadow]),
        body: prefixIds(picture, `${idPrefix}-p`) + features,
      };
    },
  };
}

/** A built-in or registered character as plain data: a good start for one of your own. */
export function toCharacterFile(character: string): DrawnCharacter {
  const figure = getFigure(character);
  const named = (value: Paint) => (value === 'u' ? 'accent' : (PAINT_NAMES.find((name) => PAINTS[name] === value) ?? (value as `#${string}`)));
  const [x, y, scale, eyes] = figure.face;
  const spot = ([left = 0, top = 0, rx = 0, ry = 0, angle = 0]: readonly number[]): CharacterSpot => ({ x: left, y: top, rx, ry, angle });
  return {
    id: figure.id, name: figure.name, kind: { ...figure.kind }, color: figure.color, accent: figure.accent,
    face: { x, y, scale, eyes, on: figure.screen ? 'dark' : (figure.faceOn ?? 'body'), mouth: !figure.beak, mouthOffset: figure.mouthOffset ?? 0, ...(figure.cheeks !== undefined && { cheeks: figure.cheeks }) },
    ...(figure.arms && {
      arms: { x: figure.arms[0], y: figure.arms[1], ...(figure.armPaint && { paint: named(figure.armPaint) }), ...(figure.armWidth && { width: figure.armWidth }) },
    }),
    layers: figure.layers.map(([d, value, edge, raised]) => ({
      d, paint: named(value), ...(typeof edge === 'number' ? { width: edge } : edge && { round: Number(edge.slice(1)) }), ...(raised && { raised }),
    })),
    ...(figure.nose && { nose: { d: figure.nose[0], paint: named(figure.nose[1]) } }),
    shine: spot(figure.shine),
    ...(figure.shade && { shade: spot(figure.shade) }),
  };
}
