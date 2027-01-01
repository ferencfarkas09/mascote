import { describe, expect, it } from 'vitest';
import { characterGroups, characters, isCharacter, isLive, liveMessages, pickMessage, randomCharacter, templates } from '../src/core';
import type { Message, Mood, Variant } from '../src/core';
import { brightness, mix, parseHex, shade } from '../src/core/color';
import { errorText, listErrors } from '../src/core/errors';
import { buildScene } from '../src/core/scene';
import { renderMascote } from '../src/node';

const MOODS: Mood[] = ['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'];
const VARIANTS: Variant[] = ['2d', '3d'];
// 2026-12-25 is a Friday.
const at = (time: string, day = 25) => new Date(2026, 11, day, Number(time.slice(0, 2)), Number(time.slice(3)));

describe('characters', () => {
  it('has 184 figures with unique ids and names in 11 groups', () => {
    expect(characters).toHaveLength(184);
    expect(new Set(characters.map((item) => item.id)).size).toBe(184);
    expect(new Set(characters.map((item) => item.name)).size).toBe(184);
    expect(characterGroups).toEqual(['animals', 'sea', 'plants', 'snacks', 'crew', 'tales', 'robots', 'things', 'play', 'wheels', 'seasons']);
    for (const group of characterGroups) expect(characters.filter((item) => item.group === group).length).toBeGreaterThanOrEqual(12);
  });

  it('describes every figure in every language', () => {
    for (const { kind, color, accent, id } of characters) {
      expect(kind.en, id).toBeTruthy();
      expect(kind.hu, id).toBeTruthy();
      expect(kind.de, id).toBeTruthy();
      expect(parseHex(color), id).toBeTruthy();
      expect(parseHex(accent), id).toBeTruthy();
    }
  });

  it('picks random figures, optionally from one group', () => {
    const plants = characters.filter((item) => item.group === 'plants').map((item) => item.id);
    for (let i = 0; i < 40; i++) expect(plants).toContain(randomCharacter('plants'));
    expect(isCharacter('miu')).toBe(true);
    expect(isCharacter('nobody')).toBe(false);
  });
});

describe('drawing', () => {
  it.each(VARIANTS)('draws all figures in every mood in %s', (variant) => {
    for (const { id } of characters) {
      for (const mood of MOODS) {
        const svg = renderMascote({ character: id, variant, mood });
        expect(svg, `${id} ${mood}`).not.toMatch(/undefined|NaN|null|\[object/);
        const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
        for (const [, used] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids.has(used), `${id} uses ${used}`).toBe(true);
      }
    }
  });

  it('uses the given colours, in short form too', () => {
    const svg = renderMascote({ character: 'miu', color: '#0af', accent: '#123456' });
    expect(svg).toContain('#00aaff');
    expect(svg).toContain('#123456');
    expect(renderMascote({ character: 'miu', color: '#0af', variant: '3d' })).not.toBe(renderMascote({ character: 'miu', variant: '3d' }));
  });

  it('falls back to the own colours and the default figure for bad values', () => {
    const plain = renderMascote();
    expect(renderMascote({ color: 'red"/><script>' })).toBe(plain);
    expect(renderMascote({ character: 'nobody' as never })).toBe(plain);
    expect(renderMascote({ mood: 'constructor' as never })).toBe(plain);
  });

  it('escapes the title and hides decorative pictures', () => {
    expect(renderMascote({ title: '<b>"Hi" & bye</b>' })).toContain('aria-label="&lt;b&gt;&quot;Hi&quot; &amp; bye&lt;/b&gt;"');
    expect(renderMascote({ title: '' })).toContain('aria-hidden="true"');
  });

  it('turns the face with the look only in 3D', () => {
    const face = (variant: Variant, x: number) => buildScene({ variant, look: { x, y: 0 } }).face.transform;
    expect(face('2d', 1)).toBe(face('2d', 0));
    expect(face('3d', 1)).not.toBe(face('3d', 0));
    expect(face('3d', 9)).toBe(face('3d', 1));
  });

  it('is well-formed XML', () => {
    for (const { id } of characters) {
      const parsed = new DOMParser().parseFromString(renderMascote({ character: id, variant: '3d', animated: true }), 'image/svg+xml');
      expect(parsed.querySelector('parsererror'), id).toBeNull();
    }
  });
});

describe('colours', () => {
  it('reads hex colours only', () => {
    expect(parseHex(' #FFF ')).toBe('#ffffff');
    for (const bad of ['fff', '#ffff', 'red', '', undefined, 12]) expect(parseHex(bad)).toBeUndefined();
  });

  it('mixes and shades', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    for (const color of ['#ff8a2a', '#4f7cff', '#ffffff', '#808080']) expect(brightness(shade(color, 0.4))).toBeLessThan(brightness(color));
  });
});

describe('messages', () => {
  const lunch: Message = { text: 'Lunch', from: '11:00', to: '13:00' };

  it('keeps to the time window, end excluded', () => {
    expect([at('10:59'), at('11:00'), at('12:59'), at('13:00')].map((now) => isLive(lunch, now))).toEqual([false, true, true, false]);
  });

  it('accepts windows with one end and 24:00', () => {
    expect(isLive({ text: 'x', from: '18:00' }, at('23:59'))).toBe(true);
    expect(isLive({ text: 'x', to: '09:00' }, at('09:00'))).toBe(false);
    expect(isLive({ text: 'x', from: '22:00', to: '24:00' }, at('23:59'))).toBe(true);
  });

  it('runs past midnight and counts the early hours to the day before', () => {
    const night: Message = { text: 'Night', from: '22:00', to: '02:00', days: ['fri'] };
    expect(isLive(night, at('23:00'))).toBe(true);
    expect(isLive(night, at('01:00', 26))).toBe(true);
    expect(isLive(night, at('01:00', 25))).toBe(false);
    expect(isLive(night, at('02:00', 26))).toBe(false);
  });

  it('knows weekdays and weekends', () => {
    expect(isLive({ text: 'x', days: 'weekdays' }, at('12:00'))).toBe(true);
    expect(isLive({ text: 'x', days: 'weekend' }, at('12:00'))).toBe(false);
    expect(isLive({ text: 'x', days: 'weekend' }, at('12:00', 26))).toBe(true);
  });

  it('prefers bound texts and skips empty ones', () => {
    const list: Message[] = ['Any time', '  ', lunch];
    expect(liveMessages(list, at('12:00')).map((item) => item.text)).toEqual(['Lunch']);
    expect(liveMessages(list, at('15:00')).map((item) => item.text)).toEqual(['Any time']);
    expect(pickMessage([lunch], at('15:00'))).toBeUndefined();
  });

  it('does not repeat itself when there is a choice', () => {
    for (let i = 0; i < 20; i++) expect(pickMessage(['a', 'b'], at('12:00'), 'a')?.text).toBe('b');
    expect(pickMessage(['a'], at('12:00'), 'a')?.text).toBe('a');
  });

  it('has the same packs in every language', () => {
    const shape = (value: unknown): unknown =>
      Array.isArray(value) ? value.length : typeof value === 'object' && value ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value;
    expect(shape(templates.hu)).toEqual(shape(templates.en));
    expect(shape(templates.de)).toEqual(shape(templates.en));
  });
});

describe('form errors', () => {
  it('reads the shapes of common form libraries', () => {
    expect(listErrors({ a: 'Text', b: true, c: ['First', 'Second'], d: { type: 'required', message: '' }, e: { type: 'x', message: 'Hey' } })).toEqual([
      { name: 'a', text: 'Text', code: 'invalid' },
      { name: 'b', code: 'invalid' },
      { name: 'c', text: 'First', code: 'invalid' },
      { name: 'd', code: 'missing' },
      { name: 'e', text: 'Hey', code: 'invalid' },
    ]);
  });

  it('skips fields without an error', () => {
    expect(listErrors({ a: undefined, b: '', c: null, d: false, e: [] })).toEqual([]);
    expect(listErrors(null)).toEqual([]);
  });

  it('finds nested and listed fields', () => {
    const errors = { address: { city: 'City?' }, items: [undefined, { price: { type: 'number' } }] };
    expect(listErrors(errors).map((error) => error.name)).toEqual(['address.city', 'items.1.price']);
  });

  it('prefers the own text and always uses the same template otherwise', () => {
    expect(errorText({ name: 'a', text: 'Mine', code: 'missing' }, 'Name', 'en')).toBe('Mine');
    const first = errorText({ name: 'city', code: 'missing' }, 'Város', 'hu');
    expect(first).toContain('„Város”');
    expect(errorText({ name: 'city', code: 'missing' }, 'Város', 'hu')).toBe(first);
  });

  it('keeps special characters of the label', () => {
    expect(errorText({ name: 'x', code: 'invalid' }, 'Price $& $1', 'en')).toContain('Price $& $1');
  });
});
