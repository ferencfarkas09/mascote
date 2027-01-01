// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { registerCharacter } from '../src/core';
import type { CustomCharacter, DrawState } from '../src/core';
import { renderMascote } from '../src/node';
import { Mascote } from '../src/react';
import { Mascote as NativeMascote } from '../src/native';

const asked: DrawState[] = [];
const blob: CustomCharacter = {
  id: 'blob',
  name: 'Blob',
  kind: { en: 'blob', hu: 'paca' },
  draw: (state) => {
    asked.push(state);
    return { shadow: '<ellipse data-part="shadow"/>', body: `<circle id="${state.idPrefix}-dot" data-mood="${state.mood}"/>` };
  },
};

afterEach(cleanup);

describe('characters of your own', () => {
  registerCharacter(blob);

  it('is drawn by renderMascote with the same frame as the built-in ones', () => {
    const svg = renderMascote({ character: 'blob', mood: 'happy', locale: 'hu', size: 64 });
    expect(svg).toContain('viewBox="0 0 200 200" width="64" height="64"');
    expect(svg).toContain('aria-label="Blob, paca"');
    expect(svg).toContain('<g class="mascote-bob"><circle');
    expect(svg).toContain('data-mood="happy"');
  });

  it('is drawn by the React component', () => {
    const { container } = render(<Mascote character="blob" mood="worried" />);
    expect(screen.getByRole('img', { name: 'Blob' })).toBeTruthy();
    expect(container.querySelector('circle')?.getAttribute('data-mood')).toBe('worried');
  });

  it('is drawn by the React Native component', () => {
    const { container } = render(<NativeMascote character="blob" mood="sleepy" />);
    expect(container.querySelector('circle')?.getAttribute('data-mood')).toBe('sleepy');
    expect(container.querySelector('[data-part="shadow"]')).toBeTruthy();
  });

  it('gives every figure on a page its own id prefix', () => {
    const { container } = render(
      <>
        <Mascote character="blob" />
        <Mascote character="blob" />
      </>,
    );
    const ids = [...container.querySelectorAll('circle')].map((node) => node.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('cannot take the place of a built-in character', () => {
    expect(() => registerCharacter({ ...blob, id: 'miu' })).toThrow('miu');
    expect(() => registerCharacter({ ...blob, id: 'random' })).toThrow('random');
  });
});
