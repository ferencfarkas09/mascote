import { useCallback, useRef } from 'react';
import { TextInput } from 'react-native';
import type { FieldError } from '../core/errors';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Any native view. Described here, because the type of `View` differs between React Native versions. */
export interface Measurable {
  measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
}

interface Entry {
  node: Measurable;
  label?: string;
}

const fields = new Map<string, Entry>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Calls back when a field appears, disappears or changes its size. */
export function watchFields(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Tells the figure where a field is: `<TextInput {...useMascoteField('email', 'E-mail')} />`.
 * The label is used in the built-in texts.
 */
export function useMascoteField(name: string, label?: string) {
  const entry = useRef<Entry | null>(null);
  const ref = useCallback(
    (node: Measurable | null) => {
      if (node) {
        entry.current = { node, label };
        fields.set(name, entry.current);
      } else if (fields.get(name) === entry.current) {
        // Only its own entry: another field may have taken the name in the meantime.
        fields.delete(name);
      }
      notify();
    },
    [name, label],
  );
  return { ref, onLayout: notify };
}

export const measure = (node: Measurable): Promise<Box | undefined> =>
  new Promise((resolve) => {
    node.measureInWindow((x, y, width, height) => resolve(width > 0 && height > 0 ? { x, y, width, height } : undefined));
  });

/** Whether someone is typing in a field. */
export function isInUse(name: string): boolean {
  const node = fields.get(name)?.node;
  return node !== undefined && (TextInput.State.currentlyFocusedInput?.() as unknown) === node;
}

export interface NativeTarget {
  error: FieldError;
  label: string;
  box: Box;
}

const spoken = (name: string) => name.split('.').pop()!.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ');

/** The topmost wrong field that is on screen. */
export async function firstTarget(errors: readonly FieldError[]): Promise<NativeTarget | undefined> {
  const found = await Promise.all(
    errors.map(async (error): Promise<NativeTarget | undefined> => {
      const entry = fields.get(error.name);
      const box = entry && (await measure(entry.node));
      return box && { error, label: entry.label ?? spoken(error.name), box };
    }),
  );
  return found
    .filter((target) => target !== undefined)
    .sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)[0];
}
