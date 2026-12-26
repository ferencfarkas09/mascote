import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useImperativeHandle } from 'react';
import type { Ref } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mascote, MascoteProvider, useMascoteField } from '../src/native';
import type { MascoteProps } from '../src/native';
import type { Measurable } from '../src/native/fields';

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 12, 0) });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Stands in for a TextInput at a known height on the screen. */
function Probe({ y, ref }: { y: number; ref?: Ref<Measurable> }) {
  useImperativeHandle(ref, () => ({ measureInWindow: (callback) => callback(16, y, 300, 48) }), [y]);
  return null;
}
function Field({ name, label, y }: { name: string; label?: string; y: number }) {
  const { ref } = useMascoteField(name, label);
  return <Probe ref={ref} y={y} />;
}

describe('React Native', () => {
  it('draws a labelled figure', () => {
    render(<Mascote character="miu" variant="3d" />);
    expect(screen.getByLabelText('Miu, cat').querySelectorAll('path').length).toBeGreaterThan(5);
  });

  it('talks, and says something else when pressed', () => {
    render(<MascoteProvider locale="hu"><Mascote messages={['Egy', 'Kettő']} /></MascoteProvider>);
    const first = screen.queryByText('Egy') ? 'Egy' : 'Kettő';
    fireEvent.click(screen.getByRole('button', { name: /Mondj mást/ }));
    expect(screen.queryByText(first)).toBeNull();
  });

  it('peeks, leaves and comes back', async () => {
    render(<Mascote mode="peek" messages={['Hello']} delay={500} duration={2_000} frequency={1} />);
    expect(screen.queryByText('Hello')).toBeNull();
    await pass(500);
    expect(screen.getByText('Hello')).toBeTruthy();
    await pass(2_500);
    expect(screen.queryByText('Hello')).toBeNull();
    await pass(60_000);
    expect(screen.getByText('Hello')).toBeTruthy();
  });

  it('points at the topmost wrong field, then is happy', async () => {
    const Form = (props: MascoteProps) => (
      <>
        <Field name="email" y={400} />
        <Field name="fullName" label="Name" y={300} />
        <Mascote mode="form" {...props} />
      </>
    );
    const { rerender } = render(<Form errors={{ email: 'Bad e-mail', fullName: { type: 'required' } }} />);
    await pass(100);
    expect(screen.getByText(/“Name”/)).toBeTruthy();
    rerender(<Form errors={{ email: 'Bad e-mail' }} />);
    await pass(400);
    expect(screen.getByText('Bad e-mail')).toBeTruthy();
    rerender(<Form errors={{}} />);
    await pass(100);
    expect(screen.queryByText('Bad e-mail')).toBeNull();
    expect(screen.getByLabelText('Miu, cat')).toBeTruthy();
    await pass(3_000);
    expect(screen.queryByLabelText('Miu, cat')).toBeNull();
  });
});
