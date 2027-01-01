// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { characters, parseCharacter, readCharacterFile, registerCharacter, renderMascote, toCharacterFile } from '../src/node';
import type { DrawnCharacter, Mood, PictureCharacter } from '../src/node';
import { Mascote } from '../src/react';

const DOT: DrawnCharacter = {
  id: 'dot', name: 'Dot', kind: { en: 'dot', hu: 'pötty' }, color: '#3366ff', accent: '#ffcc00',
  face: { x: 100, y: 100 }, layers: [{ d: 'M40 100a60 60 0 1 0 120 0a60 60 0 1 0 -120 0Z', paint: 'body' }],
};
const svg = (inner: string, start = 'viewBox="0 0 100 50"') => `<svg xmlns="http://www.w3.org/2000/svg" ${start}>${inner}</svg>`;
const SHAPE = '<path d="M0 0L10 0L10 10Z"/>';
const PIXEL = 'data:image/png;base64,iVBORw0KGgo=';
const idle = (input: string) => (parseCharacter(input) as PictureCharacter).pictures.idle;
const isXml = (text: string) => !new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('parsererror');

describe('a figure as data', () => {
  it('is drawn, recoloured and described like a built-in one', () => {
    registerCharacter(DOT);
    const markup = renderMascote({ character: 'dot', locale: 'hu' });
    expect(markup).toContain('aria-label="Dot, pötty"');
    expect(markup).toContain('fill="#3366ff"');
    expect(renderMascote({ character: 'dot', color: '#ff0000' })).toContain('fill="#ff0000"');
    expect(renderMascote({ character: 'dot', mood: 'sleepy' })).not.toBe(markup);
    // There is no German word, and the English one says nothing new.
    expect(renderMascote({ character: 'dot', locale: 'de' })).toContain('aria-label="Dot"');
  });

  it('survives JSON, and JSON with a chat around it', () => {
    const file = parseCharacter(DOT);
    expect(parseCharacter(JSON.stringify(file))).toEqual(file);
    expect(parseCharacter(`Here you go!\n\`\`\`json\n${JSON.stringify(DOT)}\n\`\`\`\nEnjoy.`)).toEqual(file);
  });

  it.each(characters.map(({ id }) => id))('%s can be taken apart and put together again', (id) => {
    const copy = parseCharacter(JSON.stringify(toCharacterFile(id)), { id: 'copy' });
    registerCharacter(copy);
    for (const variant of ['2d', '3d'] as const) {
      for (const mood of ['idle', 'wave'] as const) {
        const options = { variant, mood, idPrefix: 'same' };
        expect(renderMascote({ character: 'copy', ...options })).toBe(renderMascote({ character: id, ...options }));
      }
    }
  });

  it.each<[string, unknown, RegExp]>([
    ['no layers', { ...DOT, layers: [] }, /layers are missing/],
    ['a broken path', { ...DOT, layers: [{ d: 'M0 0L5', paint: 'body' }] }, /layers\[0\]\.d is not a valid SVG path/],
    ['an unknown paint', { ...DOT, layers: [{ d: 'M0 0L5 5', paint: 'url(#x)' }] }, /layers\[0\]\.paint/],
    ['a colour that is none', { ...DOT, color: 'red' }, /color has to be a hex colour/],
    ['no face', { ...DOT, face: undefined }, /face is missing/],
    ['a number out of range', { ...DOT, face: { x: 1e9, y: 0 } }, /face\.x has to be a number from 0 to 200/],
    ['a bad id', { ...DOT, id: '"><script>' }, /id may only have/],
    ['nonsense', 'hello', /has to be SVG code/],
    ['broken JSON', '{"name": ', /not valid JSON/],
  ])('says what is wrong: %s', (_, input, message) => {
    expect(() => parseCharacter(input)).toThrow(message);
  });

  it('never takes the place of a built-in figure by accident', () => {
    expect(parseCharacter({ ...DOT, id: undefined, name: 'Miu' }).id).toBe('miu-own');
    expect(() => registerCharacter({ ...DOT, id: 'miu' })).toThrow(/cannot be used/);
  });
});

describe('an SVG as a figure', () => {
  it('keeps shapes, gradients and styles', () => {
    const result = idle(svg(`<style>.a,.b{fill:#ff0000;stroke:url(#g)}.b{opacity:.5}</style>
      <defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="5"><stop offset="0" stop-color="#fff"/></linearGradient></defs>
      <path class="b" style="fill-rule:evenodd" d="M0 0L10 0L10 10Z"/>`));
    expect(result).toContain('fill="#ff0000"');
    expect(result).toContain('stroke="url(#g)"');
    expect(result).toContain('opacity=".5"');
    expect(result).toContain('fill-rule="evenodd"');
    expect(result).toContain('<linearGradient id="g"');
    expect(isXml(result)).toBe(true);
  });

  it.each<[string, string]>([
    ['scripts', `<script>alert(1)</script>${SHAPE}`],
    ['scripts hidden in comments', `<!-- > <script> -->${SHAPE}<!--><script>alert(1)</script>-->`],
    ['handlers', '<path onclick="alert(1)" onload=\'alert(1)\' d="M0 0L10 0"/>'],
    ['links', `<a href="javascript:alert(1)">${SHAPE}</a>${SHAPE}`],
    ['outside files', `<image href="https://example.com/alert(1).png"/>${SHAPE}<path fill="url(https://example.com/alert(1)#a)" d="M0 0L1 1"/>`],
    ['SVG inside an image', `<image href="data:image/svg+xml;base64,YWxlcnQ="/><path id="alert(1)" d="M0 0L1 1"/>`],
    ['animations', `<set attributeName="onclick" to="alert(1)"/><animate attributeName="href" values="javascript:alert(1)"/>${SHAPE}`],
    ['quotes that break out', `<path fill='"/><script>alert(1)</script>' d="M0 0L10 0"/>`],
    ['entities that break out', '<path fill="&quot;/&gt;&lt;script&gt;alert(1)" d="M0 0L10 0"/>'],
    ['imports in styles', `<style>@import url(https://example.com/alert(1).css);.a{fill:url(https://example.com/alert(1))}</style><path class="a" d="M0 0L1 1"/>`],
  ])('drops %s', (_, inner) => {
    const result = idle(svg(inner));
    expect(result).not.toMatch(/alert|script|example\.com|javascript|svg\+xml|onclick|onload|@import/);
    expect(result).toContain('<path');
    expect(isXml(result)).toBe(true);
  });

  it('cleans the same whether it comes as a file or as a registered object', () => {
    registerCharacter({ id: 'sly', name: 'Sly', kind: { en: 'sly' }, color: '#fff', accent: '#fff', pictures: { idle: svg(`<script>alert(1)</script>${SHAPE}`) } });
    expect(renderMascote({ character: 'sly' })).not.toContain('script');
  });

  it('can be cleaned twice without losing anything', () => {
    const once = parseCharacter(svg(`<g id="eyes">${SHAPE}</g><g id="mood-happy"><circle r="3"/></g>${SHAPE}`), { name: 'Twice' });
    expect(parseCharacter(JSON.stringify(once))).toEqual(once);
  });

  it('blinks with a layer called eyes and changes with mood layers', () => {
    const text = svg(`${SHAPE}<g id="eyes"><circle r="2"/></g><g inkscape:label="mood-happy" style="display:none"><circle r="7"/></g><g id="mood_x5F_sleepy"><circle r="9"/></g>`);
    registerCharacter(parseCharacter(text, { id: 'moody', name: 'Moody' }));
    const draw = (mood: Mood) => renderMascote({ character: 'moody', mood });
    expect(draw('idle')).toContain('class="mascote-eyes"');
    expect(draw('idle')).not.toMatch(/r="7"|r="9"/);
    expect(draw('happy')).toContain('r="7"');
    // Waving is the nearest thing to happy.
    expect(draw('wave')).toContain('r="7"');
    expect(draw('sleepy')).toContain('r="9"');
  });

  it('fits into the box of a figure and stands on the ground', () => {
    registerCharacter(parseCharacter(svg(SHAPE, 'viewBox="10 20 100 50"'), { id: 'wide' }));
    expect(renderMascote({ character: 'wide' })).toContain('translate(-10.4 59.2) scale(1.84)');
    registerCharacter(parseCharacter(svg(SHAPE, 'width="40px" height="80px"'), { id: 'tall' }));
    expect(renderMascote({ character: 'tall' })).toContain('translate(54 4) scale(2.3)');
  });

  it('gets its own ids for every figure on a page', () => {
    registerCharacter(parseCharacter(svg('<defs><clipPath id="c"><circle r="5"/></clipPath></defs><path clip-path="url(#c)" d="M0 0L9 9"/>'), { id: 'clipped' }));
    const { container } = render(<><Mascote character="clipped" /><Mascote character="clipped" /></>);
    const ids = [...container.querySelectorAll('clipPath')].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    for (const [index, path] of [...container.querySelectorAll('path[clip-path]')].entries()) expect(path.getAttribute('clip-path')).toBe(`url(#${ids[index]})`);
  });

  it.each<[string, string, RegExp]>([
    ['text', svg('<text>Hi</text>'), /turn the text into outlines/],
    ['clones', svg('<use href="#a"/>'), /expand symbols/],
    ['no size', svg(SHAPE, ''), /needs a viewBox/],
    ['nothing inside', svg(''), /nothing to draw/],
    ['half a file', '<svg viewBox="0 0 9 9"><path d="M0', /cut off/],
    ['another kind of file', '<html><body>Hi</body></html>', /not an SVG/],
    ['a broken path', svg('<path d="M0 0L1"/>'), /path in the SVG is broken/],
  ])('says what to do about %s', (_, text, message) => {
    expect(() => parseCharacter(text)).toThrow(message);
  });

  it.each<[string, string]>([
    ['long numbers', `<path d="M0 0A${'1'.repeat(1_000_000)}!"/>`],
    ['open comments in styles', `<style>${'/*'.repeat(500_000)}</style>${SHAPE}`],
    ['many styles on many parts', `<style>.a{${'fill:red;'.repeat(50_000)}}</style>${'<path class="a" d="M0 0L1 1"/>'.repeat(4_000)}`],
    ['endless groups', '<g>'.repeat(300_000)],
  ])('is not slowed down by %s', (_, inner) => {
    const start = performance.now();
    try { parseCharacter(svg(inner)); } catch { /* An error is fine, hanging is not. */ }
    expect(performance.now() - start).toBeLessThan(3_000);
  });
});

describe('a picture as a figure', () => {
  it('takes one picture per mood and can carry the built-in face', () => {
    registerCharacter({ id: 'photo', name: 'Photo', kind: { en: 'photo' }, color: '#ffffff', accent: '#000000', pictures: { idle: PIXEL, worried: 'https://example.com/worried.webp' }, face: { x: 100, y: 90 } });
    expect(renderMascote({ character: 'photo' })).toContain(`<image href="${PIXEL}"`);
    expect(renderMascote({ character: 'photo' })).toContain('class="mascote-eyes"');
    expect(renderMascote({ character: 'photo', mood: 'worried' })).toContain('https://example.com/worried.webp');
    expect(isXml(renderMascote({ character: 'photo', variant: '3d' }))).toBe(true);
  });

  it.each(['http://example.com/a.png', 'javascript:alert(1)', 'data:text/html;base64,AAAA', 'https://example.com/"><script>'])('refuses %s', (idlePicture) => {
    expect(() => parseCharacter({ ...DOT, layers: undefined, pictures: { idle: idlePicture } })).toThrow(/picture has to be/);
  });
});

describe('a file the user picked', () => {
  const file = (content: BlobPart, name: string, type = '') => new File([content], name, { type });

  it('becomes a figure with the name of the file', async () => {
    const drawn = await readCharacterFile(file(svg(SHAPE), 'my_happy-bear.svg'));
    expect(drawn).toMatchObject({ id: 'my-happy-bear', name: 'my happy bear' });
    const picture = (await readCharacterFile(file(new Uint8Array([1, 2, 3]), 'Bear.PNG'))) as PictureCharacter;
    expect(picture.pictures.idle).toBe('data:image/png;base64,AQID');
    expect(await readCharacterFile(file(JSON.stringify(DOT), 'anything.json'))).toMatchObject({ id: 'dot', name: 'Dot' });
  });

  it('refuses other files and big ones', async () => {
    await expect(readCharacterFile(file('x', 'virus.exe'))).rejects.toThrow(/only JSON, SVG/);
    await expect(readCharacterFile(file(new Uint8Array(1_200_000), 'big.png'))).rejects.toThrow(/bigger than 1 MB/);
  });
});

afterEach(() => document.body.replaceChildren());
