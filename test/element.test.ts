import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/element';

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const add = (html: string) => {
  document.body.innerHTML = html;
  return document.querySelector('mascote-figure')!;
};
const say = (element: Element) => element.shadowRoot!.querySelector('.mascote-text')?.textContent;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 12, 0) });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('<mascote-figure>', () => {
  it('reads attributes and reacts to changes', async () => {
    const element = add('<mascote-figure character="miu" size="90" message="Hi" bubble-color="#123456"></mascote-figure>');
    expect(say(element)).toBe('Hi');
    expect(element.shadowRoot!.querySelector<HTMLElement>('.mascote-figure')!.style.width).toBe('90px');
    element.setAttribute('message', 'Bye');
    await pass(1);
    expect(say(element)).toBe('Bye');
  });

  it('takes properties, also when set before it is connected', () => {
    const element = document.createElement('mascote-figure');
    element.messages = ['From a property'];
    expect(element.messages).toEqual(['From a property']);
    document.body.append(element);
    expect(say(element)).toBe('From a property');
  });

  it('never treats a text as markup', async () => {
    const element = add('<mascote-figure></mascote-figure>');
    element.message = '<img src=x onerror=alert(1)>';
    await pass(1);
    expect(element.shadowRoot!.querySelector('img')).toBeNull();
    expect(say(element)).toBe('<img src=x onerror=alert(1)>');
  });

  it('peeks and leaves', async () => {
    const element = add(`<mascote-figure mode="peek" delay="100" duration="2000" messages='["Boo"]'></mascote-figure>`);
    const dismissed = vi.fn();
    element.addEventListener('dismiss', dismissed);
    await pass(100);
    expect(say(element)).toBe('Boo');
    element.shadowRoot!.querySelector<HTMLElement>('.mascote-close')!.click();
    await pass(400);
    expect(say(element)).toBeUndefined();
    expect(dismissed).toHaveBeenCalledOnce();
  });

  it('points at a field and is happy at the end', async () => {
    const element = add('<input name="a" aria-label="First"><mascote-figure mode="form"></mascote-figure>');
    element.errors = { a: { type: 'required' } };
    await pass(1);
    expect(say(element)).toContain('“First”');
    element.errors = {};
    await pass(1);
    expect(say(element)).toBe("That's it! Everything is in place now.");
    await pass(3_000);
    expect(say(element)).toBeUndefined();
  });

  it('stays away after closing until the errors are gone', async () => {
    const element = add('<input name="a"><input name="b"><mascote-figure mode="form"></mascote-figure>');
    const set = async (errors: Record<string, string>) => {
      element.errors = errors;
      await pass(1);
    };
    await set({ a: 'A', b: 'B' });
    element.shadowRoot!.querySelector<HTMLElement>('.mascote-close')!.click();
    await set({ b: 'B' });
    expect(say(element)).toBeUndefined();
    await set({});
    expect(say(element)).toBeUndefined();
    await set({ b: 'Again' });
    expect(say(element)).toBe('Again');
  });

  it('does not cover a field that is still being typed in', async () => {
    const element = add('<input name="a"><input name="b"><mascote-figure mode="form"></mascote-figure>');
    const first = document.querySelector('input')!;
    element.errors = { a: 'A', b: 'B' };
    await pass(1);
    first.focus();
    element.errors = { b: 'B' };
    await pass(1);
    expect(say(element)).toBeUndefined();
    first.blur();
    await pass(1);
    expect(say(element)).toBe('B');
  });

  it('moves into an open dialog together with the field', async () => {
    const element = add('<dialog open><input name="a" aria-label="First"></dialog><mascote-figure mode="form"></mascote-figure>');
    const dialog = document.querySelector('dialog')!;
    element.errors = { a: 'Look here' };
    await pass(1);
    expect(dialog.lastElementChild!.shadowRoot!.querySelector('.mascote-text')!.textContent).toBe('Look here');
    element.remove();
    expect(dialog.children).toHaveLength(1);
  });

  it('stops its timers when removed', async () => {
    const element = add('<mascote-figure mode="peek" delay="100"></mascote-figure>');
    await pass(200);
    element.remove();
    await pass(400);
    expect(vi.getTimerCount()).toBe(0);
  });
});
