/*
 * Reads SVG files from drawing apps. Nothing of the file is passed on as it is: it is taken
 * apart, and only the shapes and attributes on the lists below are written out again. Runs
 * without a DOM, so it works the same in the browser, in Node and in React Native.
 */
import { attributes, escape } from './markup';
import type { Mood } from './types';

export const MOODS: readonly Mood[] = ['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'];
export type Pictures = { idle: string } & Partial<Record<Mood, string>>;

interface Part {
  tag: string;
  attributes: Record<string, string>;
  children: Part[];
  /** Only drawn in this mood. */
  mood?: Mood;
}

const words = (text: string) => text.split(' ');
const LOOKS = new Set(words('fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity opacity clip-path clip-rule mask display visibility stop-color stop-opacity'));
const GRADIENT = 'gradientUnits gradientTransform spreadMethod href';
const TAGS: Record<string, Set<string>> = Object.fromEntries(Object.entries({
  svg: '', g: '', defs: '', path: 'd', circle: 'cx cy r', ellipse: 'cx cy rx ry', rect: 'x y width height rx ry', line: 'x1 y1 x2 y2', polyline: 'points', polygon: 'points',
  linearGradient: `x1 y1 x2 y2 ${GRADIENT}`, radialGradient: `cx cy r fx fy ${GRADIENT}`, stop: 'offset', clipPath: 'clipPathUnits',
  mask: 'x y width height maskUnits maskContentUnits', image: 'x y width height preserveAspectRatio href',
}).map(([tag, own]) => [tag, new Set(words(`id transform ${own}`.trim()))]));

/** Parts that would leave a hole in the drawing when they are skipped. */
const HELP: Record<string, string> = {
  text: 'turn the text into outlines first', use: 'expand symbols and clones first', symbol: 'expand symbols and clones first',
  pattern: 'use plain colours or gradients instead of patterns', foreignObject: 'export it without embedded HTML',
};

const EMBEDDED = /^data:image\/(?:png|jpeg|webp|gif);base64,[\w+/=\s]+$/;
const LINK = /^https:\/\/[^\s"'<>]+$/;
/** About one megabyte of picture. */
const LONGEST = 1_500_000;
const DEEPEST = 60;
const MOST_PARTS = 5_000;
const MOST_RULES = 3_000;

export const isPicture = (value: string) => EMBEDDED.test(value) || LINK.test(value);

const COUNTS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** Whether every command of a path has the numbers it needs. React Native crashes on paths that do not. */
export function isPath(d: string): boolean {
  // Read piece by piece: files come from strangers, and one big pattern could be made to run for hours.
  const number = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/iy;
  const space = /[\s,]*/y;
  let at = 0;
  const skip = (pattern: RegExp) => {
    pattern.lastIndex = at;
    const found = pattern.test(d);
    if (found) at = pattern.lastIndex;
    return found;
  };
  for (let first = true; skip(space), at < d.length; first = false) {
    const command = d[at++]!.toLowerCase();
    if (!Object.hasOwn(COUNTS, command) || (first && command !== 'm')) return false;
    const count = COUNTS[command]!;
    let numbers = 0;
    for (; skip(space), at < d.length && !/[a-df-z]/i.test(d[at]!); numbers++) {
      // The two flags of an arc may be written without a space after them.
      const isFlag = command === 'a' && (numbers % 7 === 3 || numbers % 7 === 4);
      if (isFlag ? !/[01]/.test(d[at]!) : !skip(number)) return false;
      if (isFlag) at++;
    }
    if (count ? !numbers || numbers % count : numbers) return false;
  }
  return at > 0 && d.trim() !== '';
}

const decode = (value: string) =>
  value.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex?: string, decimal?: string, name?: string) => {
    if (name) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[name] ?? '';
    const code = parseInt(hex ?? decimal!, hex ? 16 : 10);
    return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : all;
  });

/** The value when it is harmless, undefined when it is not. */
function clean(tag: string, name: string, value: string): string | undefined {
  if (name === 'd') {
    if (!isPath(value)) throw new Error(`a path in the SVG is broken: "${value.slice(0, 40)}"`);
    return value.trim();
  }
  if (name === 'href') {
    if (tag === 'image') return EMBEDDED.test(value) ? value.replace(/\s/g, '') : undefined;
    return /^#[\w.:-]+$/.test(value) ? value : undefined;
  }
  if (name === 'id') return /^[\w.:-]+$/.test(value) ? value : undefined;
  const link = /^\s*url\(\s*["']?#([\w.:-]+)["']?\s*\)/.exec(value);
  if (link) return `url(#${link[1]})`;
  return /^[\w\s#.,()%+-]*$/.test(value) && !/url\s*\(/i.test(value) ? value.trim() : undefined;
}

const declarations = (css: string): [string, string][] =>
  css.split(';').flatMap((item): [string, string][] => {
    const at = item.indexOf(':');
    const name = item.slice(0, at).trim().toLowerCase();
    return at > 0 && LOOKS.has(name) ? [[name, item.slice(at + 1).replace(/!important/i, '').trim()]] : [];
  });

/** The `.name { … }` rules Illustrator writes. */
function readStyles(svg: string): Map<string, Record<string, string>> {
  const styles = new Map<string, Record<string, string>>();
  let rules = 0;
  for (const block of svg.split(/<style\b/i).slice(1)) {
    const css = block.slice(block.indexOf('>') + 1).split(/<\/style/i)[0]!.replace(/<!\[CDATA\[|\]\]>/g, '');
    const plain = css.split('/*').map((part, index) => (index ? part.slice(part.indexOf('*/') + 2) : part)).join('');
    for (const rule of plain.split('}')) {
      const [selectors = '', body = ''] = rule.split('{');
      for (const selector of selectors.split(',')) {
        const name = /^\s*\.([\w-]+)\s*$/.exec(selector)?.[1];
        if (!name) continue;
        styles.set(name, Object.assign(styles.get(name) ?? {}, Object.fromEntries(declarations(body))));
        if (++rules > MOST_RULES) throw new Error('the SVG has too many styles: simplify it');
      }
    }
  }
  return styles;
}

function readAttributes(text: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [, name, double, single] of text.matchAll(/\s([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) found[name!] = decode(double ?? single ?? '');
  return found;
}

/** Where the tag that starts at `from` ends, minding `>` inside quotes. */
function endOf(svg: string, from: number): number {
  let quote = '';
  for (let at = from; at < svg.length; at++) {
    const char = svg[at]!;
    if (quote) quote = char === quote ? '' : quote;
    else if (char === '"' || char === "'") quote = char;
    else if (char === '>') return at;
  }
  throw new Error('the SVG is cut off in the middle of a tag');
}

function parse(svg: string): Part {
  const styles = readStyles(svg);
  const top: Part = { tag: '', attributes: {}, children: [] };
  const open = [top];
  // While skipping a part that is not allowed: how many tags are open inside it.
  let skipping = 0;
  let parts = 0;
  for (let at = svg.indexOf('<'); at >= 0; at = svg.indexOf('<', at)) {
    const special = ([['<!--', '-->'], ['<![CDATA[', ']]>'], ['<?', '?>']] as const).find(([start]) => svg.startsWith(start, at));
    if (special) {
      const end = svg.indexOf(special[1], at);
      if (end < 0) break;
      at = end + special[1].length;
      continue;
    }
    if (svg.startsWith('<!', at)) {
      // A document type may carry a list in brackets.
      const end = svg.indexOf('>', at);
      const hasList = svg.slice(at, end).includes('[');
      at = hasList ? svg.indexOf('>', svg.indexOf(']', at)) : end;
      if (at < 0) break;
      continue;
    }
    const end = endOf(svg, at + 1);
    const inside = svg.slice(at + 1, end);
    at = end + 1;
    const closing = inside[0] === '/';
    const single = inside.endsWith('/');
    const tag = /^\/?([\w:.-]+)/.exec(inside)?.[1]?.replace(/^svg:/, '') ?? '';
    if (closing) {
      if (skipping) skipping--;
      else if (open.length > 1) open.pop();
      continue;
    }
    if (skipping) {
      if (!single) skipping++;
      continue;
    }
    if (Object.hasOwn(HELP, tag)) throw new Error(`the SVG has a <${tag}> part: ${HELP[tag]}`);
    if (++parts > MOST_PARTS) throw new Error('the SVG has too many parts: simplify it');
    const known = Object.hasOwn(TAGS, tag) ? TAGS[tag]! : undefined;
    const given = known ? readAttributes(` ${inside.slice(tag.length)}`) : {};
    const label = (given['inkscape:label'] ?? given['data-name'] ?? given.id ?? '')
      // Illustrator writes `_x20_` for a space.
      .replace(/_x([\da-f]{2,4})_/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
      .toLowerCase();
    const mood = MOODS.find((name) => new RegExp(`^mood[\\s_-]*${name}\\b|^mood[\\s_-]*${name}_`).test(label));
    const looks = [
      ...Object.entries(given),
      ...[...new Set((given.class ?? '').split(/\s+/))].flatMap((name) => Object.entries(styles.get(name) ?? {})),
      ...declarations(given.style ?? ''),
    ];
    const hidden = !mood && looks.some(([name, value]) => name === 'display' && value === 'none');
    if (!known || hidden) {
      if (!single) skipping = 1;
      continue;
    }
    const part: Part = { tag: tag === 'svg' && open.length > 1 ? 'g' : tag, attributes: {}, children: [], mood };
    for (const [full, value] of looks) {
      const name = full === 'xlink:href' ? 'href' : full;
      // A mood layer is often hidden while the file is being drawn.
      if (mood && (name === 'display' || name === 'visibility')) continue;
      if (!known.has(name) && !LOOKS.has(name)) continue;
      const safe = clean(tag, name, value);
      if (safe) part.attributes[name] = safe;
    }
    // The name has done its job. Cleaning a cleaned picture again must not take its layer away.
    if (mood) delete part.attributes.id;
    if (tag !== 'svg' && (/^eyes(?:\b|_)/.test(label) || given.class === 'mascote-eyes')) part.attributes.class = 'mascote-eyes';
    if (tag === 'svg' && open.length === 1) part.attributes.viewBox = given.viewBox ?? `0 0 ${parseFloat(given.width ?? '')} ${parseFloat(given.height ?? '')}`;
    open.at(-1)!.children.push(part);
    if (!single) open.push(part);
    if (open.length > DEEPEST) throw new Error('the SVG has too many groups inside each other');
  }
  const root = top.children.find((part) => part.tag === 'svg');
  if (!root) throw new Error('this is not an SVG file');
  return root;
}

const write = ({ tag, attributes: values, children, mood }: Part, wanted: Mood): string => {
  if (mood && mood !== wanted) return '';
  const inner = children.map((child) => write(child, wanted)).join('');
  return inner || !(tag === 'g' || tag === 'defs') ? `<${tag}${attributes(values)}${inner ? `>${inner}</${tag}>` : '/>'}` : '';
};

const moodsIn = (part: Part): Mood[] => [...(part.mood ? [part.mood] : []), ...part.children.flatMap(moodsIn)];

/** Cleans an SVG file. Layers named `mood-happy` and so on become pictures of their own. */
export function readSvg(svg: string): Pictures {
  if (svg.length > LONGEST) throw new Error('the SVG is too big: simplify it, or use smaller pictures in it');
  const root = parse(svg);
  const box = root.attributes.viewBox!.trim().split(/[\s,]+/).map(Number);
  if (box.length !== 4 || box.some((value) => !Number.isFinite(value)) || box[2]! <= 0 || box[3]! <= 0) {
    throw new Error('the SVG has no size: it needs a viewBox, or a width and a height');
  }
  // Looks set on the whole drawing, such as Figma's fill="none", move to a group.
  const looks = Object.fromEntries(Object.entries(root.attributes).filter(([name]) => LOOKS.has(name)));
  const parts = Object.keys(looks).length ? [{ tag: 'g', attributes: looks, children: root.children }] : root.children;
  const picture = (mood: Mood) => `<svg viewBox="${box.join(' ')}">${parts.map((part) => write(part, mood)).join('')}</svg>`;
  const idle = picture('idle');
  if (!/<(?:path|circle|ellipse|rect|line|polyline|polygon|image)\b/.test(idle)) throw new Error('there is nothing to draw in the SVG');
  const pictures: Pictures = { idle };
  for (const mood of moodsIn(root)) pictures[mood] ??= picture(mood);
  return pictures;
}

/** Cleans one picture: SVG code, an embedded picture or an https address. */
export function readPicture(value: string): Pictures {
  const text = value.trim();
  if (text.startsWith('<')) return readSvg(text);
  if (text.length > LONGEST) throw new Error('the picture is too big: 512 × 512 pixels are plenty');
  if (!isPicture(text)) throw new Error('a picture has to be SVG code, an embedded PNG, JPG, WebP or GIF, or an https address');
  return { idle: text.startsWith('data:') ? text.replace(/\s/g, '') : text };
}

// The picture stands on the same ground as the built-in figures.
const AREA = { x: 8, y: 4, size: 184 };

/** Fits a cleaned picture into the 200 × 200 box of a figure. */
export function placePicture(picture: string): string {
  const { x, y, size } = AREA;
  if (!picture.startsWith('<')) return `<image${attributes({ href: picture, x, y, width: size, height: size, preserveAspectRatio: 'xMidYMax meet' })}/>`;
  const start = picture.indexOf('>') + 1;
  const [left, top, width, height] = /viewBox="([^"]+)"/.exec(picture)![1]!.split(' ').map(Number) as [number, number, number, number];
  const scale = size / Math.max(width, height);
  const round = (value: number) => Number(value.toFixed(4));
  const move = `translate(${round(x + (size - width * scale) / 2 - left * scale)} ${round(y + size - height * scale - top * scale)}) scale(${round(scale)})`;
  return `<g transform="${move}">${picture.slice(start, -'</svg>'.length)}</g>`;
}

/** Gives the ids of a cleaned picture a prefix, so two figures on a page do not clash. */
export const prefixIds = (markup: string, prefix: string) =>
  markup.replace(/ id="|="url\(#| href="#/g, (start) => `${start}${escape(prefix)}-`);
