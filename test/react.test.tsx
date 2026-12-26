import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mascote, MascoteProvider, useMascoteField } from '../src/react';
import type { MascoteProps } from '../src/react';

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const bubble = () => document.querySelector('.mascote-text')?.textContent;

beforeEach(() => {
  // A Friday at noon.
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 12, 0) });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('inline', () => {
  it('shows a labelled figure without a bubble', () => {
    render(<Mascote character="miu" />);
    expect(screen.getByRole('img', { name: 'Miu, cat' })).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('says something else when pressed', () => {
    render(<Mascote messages={['One', 'Two']} />);
    const first = bubble();
    fireEvent.click(screen.getByRole('button', { name: /Say something else/ }));
    expect(['One', 'Two']).toContain(first);
    expect(bubble()).not.toBe(first);
  });

  it('changes its text when a time window closes', async () => {
    render(<Mascote messages={['Any time', { text: 'Lunch', from: '11:00', to: '12:30' }]} />);
    expect(bubble()).toBe('Lunch');
    await pass(31 * 60_000);
    expect(bubble()).toBe('Any time');
  });

  it('gives every figure its own gradient ids', () => {
    const { container } = render(<><Mascote variant="3d" /><Mascote variant="3d" color="#00ff00" /></>);
    const ids = [...container.querySelectorAll('radialGradient')].map((item) => item.id);
    expect(ids.length).toBeGreaterThan(4);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders on the server, without a random pick that would not match', () => {
    expect(renderToString(<Mascote character="miu" message="Hi" />)).toContain('Miu, cat');
    expect(renderToString(<Mascote character="random" />)).not.toContain('<svg');
    expect(renderToString(<Mascote mode="peek" />)).toBe('');
  });

  it('survives an unknown language', () => {
    render(<Mascote locale={'de' as never} messages={['Hallo']} />);
    expect(screen.getByRole('button', { name: /Say something else/ })).toBeTruthy();
  });

  it('shows nothing when switched off', () => {
    const { container } = render(<Mascote enabled={false} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('provider', () => {
  it('shares settings, and own props win', () => {
    render(
      <MascoteProvider character="miu" locale="hu" size={80}>
        <Mascote size={undefined} />
        <MascoteProvider size={50}><Mascote locale="en" /></MascoteProvider>
      </MascoteProvider>,
    );
    expect(screen.getByRole('img', { name: 'Miu, macska' }).style.width).toBe('80px');
    expect(screen.getByRole('img', { name: 'Miu, cat' }).style.width).toBe('50px');
  });
});

describe('peek', () => {
  const props: MascoteProps = { mode: 'peek', messages: ['Hello'], delay: 1_000, duration: 4_000, frequency: 1 };

  it('comes, leaves and comes back', async () => {
    render(<StrictMode><Mascote {...props} /></StrictMode>);
    expect(bubble()).toBeUndefined();
    await pass(1_000);
    expect(bubble()).toBe('Hello');
    await pass(4_400);
    expect(bubble()).toBeUndefined();
    await pass(60_000);
    expect(bubble()).toBe('Hello');
  });

  it('stays while the pointer is over it', async () => {
    render(<Mascote {...props} />);
    await pass(1_000);
    fireEvent.pointerEnter(document.querySelector('.mascote-peek')!);
    await pass(20_000);
    expect(bubble()).toBe('Hello');
    fireEvent.pointerLeave(document.querySelector('.mascote-peek')!);
    await pass(4_400);
    expect(bubble()).toBeUndefined();
  });

  it('leaves when closed and tells the app', async () => {
    const onDismiss = vi.fn();
    render(<Mascote {...props} onDismiss={onDismiss} />);
    await pass(1_000);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await pass(400);
    expect(bubble()).toBeUndefined();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('waits for the time window to open', async () => {
    render(<Mascote {...props} duration={0} messages={[{ text: 'Late', from: '12:05', to: '13:00' }]} />);
    await pass(4 * 60_000);
    expect(bubble()).toBeUndefined();
    await pass(2 * 60_000);
    expect(bubble()).toBe('Late');
  });

  it('is not interrupted when the page renders again', async () => {
    const { rerender } = render(<Mascote {...props} messages={['Hello']} />);
    await pass(900);
    rerender(<Mascote {...props} messages={['Hello']} />);
    await pass(100);
    expect(bubble()).toBe('Hello');
  });

  it('greets by the time of day without texts of its own', async () => {
    render(<Mascote mode="peek" delay={0} />);
    await pass(10);
    expect(['Hello! Halfway there, keep going.', "It's Friday! Just a few taps to the weekend."]).toContain(bubble());
  });

  it('cleans up after itself', async () => {
    const { unmount } = render(<Mascote {...props} />);
    await pass(1_000);
    unmount();
    expect(document.querySelector('.mascote-peek')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('form', () => {
  function Country() {
    return <div {...useMascoteField('country')} aria-label="Country">Pick one</div>;
  }
  const Form = (props: MascoteProps) => (
    <form>
      <label htmlFor="n">Full name *</label><input id="n" name="name" />
      <input name="email" placeholder="E-mail" />
      <input name="items[0].city" aria-label="City" />
      <Country />
      <Mascote mode="form" {...props} />
    </form>
  );

  it('points at the first wrong field in reading order', async () => {
    render(<Form errors={{ email: 'Bad e-mail', name: 'Name please' }} />);
    await pass(20);
    expect(bubble()).toBe('Name please');
  });

  it('moves on, is happy at the end and goes away', async () => {
    const { rerender } = render(<Form errors={{ name: 'Name please', email: 'Bad e-mail' }} />);
    rerender(<Form errors={{ email: 'Bad e-mail' }} />);
    await pass(20);
    expect(bubble()).toBe('Bad e-mail');
    rerender(<Form errors={{}} />);
    await pass(20);
    expect(["That's it! Everything is in place now.", "Great, that's what I was waiting for."]).toContain(bubble());
    await pass(3_000);
    expect(bubble()).toBeUndefined();
  });

  it('does not cover a field that is still being typed in', async () => {
    const { rerender } = render(<Form errors={{ name: 'Name please', email: 'Bad e-mail' }} />);
    const name = screen.getByLabelText('Full name *');
    act(() => name.focus());
    rerender(<Form errors={{ email: 'Bad e-mail' }} />);
    await pass(20);
    expect(bubble()).toBeUndefined();
    act(() => name.blur());
    await pass(20);
    expect(bubble()).toBe('Bad e-mail');
  });

  it('uses the label in the built-in texts', async () => {
    render(<Form errors={{ name: { type: 'required' } }} />);
    await pass(20);
    expect(bubble()).toContain('“Full name”');
  });

  it('finds listed fields and marked controls', async () => {
    const { rerender } = render(<Form errors={{ items: [{ city: 'City?' }] }} />);
    await pass(20);
    expect(bubble()).toBe('City?');
    rerender(<Form errors={{ country: true }} />);
    await pass(20);
    expect(bubble()).toContain('“Country”');
  });

  it('stays away after closing until the errors are gone', async () => {
    const { rerender } = render(<Form errors={{ name: 'A' }} />);
    await pass(20);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    rerender(<Form errors={{ email: 'B' }} />);
    await pass(20);
    expect(bubble()).toBeUndefined();
    rerender(<Form errors={null} />);
    await pass(3_000);
    rerender(<Form errors={{ email: 'B' }} />);
    await pass(20);
    expect(bubble()).toBe('B');
  });

  it('is drawn inside an open dialog, which covers the rest of the page', async () => {
    render(<><dialog open><input name="a" /></dialog><Mascote mode="form" errors={{ a: 'Look here' }} /></>);
    await pass(20);
    expect(document.querySelector('dialog .mascote-text')?.textContent).toBe('Look here');
  });

  it('does not celebrate when nothing was wrong, or when the field is unknown', async () => {
    const { rerender } = render(<Form errors={{}} />);
    await pass(20);
    expect(bubble()).toBeUndefined();
    rerender(<Form errors={{ nowhere: 'x' }} />);
    await pass(20);
    expect(bubble()).toBeUndefined();
  });

  it('scrolls only for a fresh batch of errors', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5_000, bottom: 5_040, left: 0, right: 200, width: 200, height: 40 } as DOMRect);
    const { rerender } = render(<Form errors={{ name: 'A', email: 'B' }} />);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    rerender(<Form errors={{ email: 'B' }} />);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
