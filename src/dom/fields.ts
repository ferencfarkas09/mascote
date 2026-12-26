import type { FieldError } from '../core/errors';

export type Placement = 'auto' | 'top' | 'right';

const quote = (value: string) => `"${value.replace(/["\\]/g, '\\$&')}"`;

/** Finds the control of a field: `data-mascote-field`, then `name`, then `id`. */
export function findField(name: string, root: ParentNode): HTMLElement | undefined {
  // `items.0.city` and `items[0].city` are the same field in different form libraries.
  const names = [...new Set([name, name.replace(/\.(\d+)(?=\.|$)/g, '[$1]')])].map(quote);
  for (const attribute of ['data-mascote-field', 'name', 'id']) {
    for (const value of names) {
      for (const element of root.querySelectorAll<HTMLElement>(`[${attribute}=${value}]`)) {
        if (element.getAttribute('type') !== 'hidden') return element;
      }
    }
  }
  return undefined;
}

export interface FieldTarget {
  element: HTMLElement;
  error: FieldError;
}

/** The first wrong field in reading order. */
export function firstTarget(errors: readonly FieldError[], root: ParentNode): FieldTarget | undefined {
  let first: FieldTarget | undefined;
  for (const error of errors) {
    const element = findField(error.name, root);
    if (!element) continue;
    if (!first || element.compareDocumentPosition(first.element) & Node.DOCUMENT_POSITION_FOLLOWING) first = { element, error };
  }
  return first;
}

const tidy = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').replace(/[\s:*]+$/, '').trim() || undefined;

/** The name a person would use for the field. */
export function labelOf(element: HTMLElement, name: string): string {
  const labelledBy = element.getAttribute('aria-labelledby')?.split(/\s+/).map((id) => element.ownerDocument.getElementById(id)?.textContent).join(' ');
  const labels = (element as HTMLInputElement).labels;
  return (
    tidy(element.getAttribute('aria-label')) ??
    tidy(labelledBy) ??
    tidy(labels?.[0]?.textContent) ??
    tidy(element.getAttribute('placeholder')) ??
    name.split('.').pop()!.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ')
  );
}

function boxOf(element: HTMLElement): DOMRect {
  // Custom selects often hide the real control: point at the nearest visible parent instead.
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 1 && rect.height > 1) return rect;
  }
  return element.getBoundingClientRect();
}

export interface Spot {
  side: 'top' | 'right' | 'bottom';
  /** Position inside the layer. `right` is measured from the layer's origin to the left. */
  style: { left?: number; right?: number; top?: number; bottom?: number };
  /** Room for the bubble in pixels. */
  room: number;
}

/** Where the figure stands for a field, relative to the layer it is drawn in. */
export function placeAt(element: HTMLElement, layer: HTMLElement, size: number, placement: Placement): Spot {
  const field = boxOf(element);
  const origin = layer.getBoundingClientRect();
  const page = element.ownerDocument.documentElement.clientWidth;
  const free = page - field.right;
  const left = field.left - origin.left;
  const right = field.right - origin.left;
  const top = field.top - origin.top;

  if (placement === 'right' || (placement === 'auto' && free >= size + 160)) {
    return {
      side: 'right',
      style: { left: right + 12, bottom: -(top + field.height / 2 + size / 2) },
      room: Math.max(160, Math.min(280, free - 28)),
    };
  }
  const edge = Math.max(right - 6, left + Math.min(size + 160, page - field.left - 8));
  const room = Math.max(140, Math.min(290, edge - size - 20 - Math.max(8 - origin.left, left - 40)));
  // Sits on the field's top edge, or hangs below when there is no page above it.
  const above = field.top + element.ownerDocument.documentElement.scrollTop >= size * 0.9;
  return above
    ? { side: 'top', style: { right: -edge, bottom: -(top + size * 0.07) }, room }
    : { side: 'bottom', style: { right: -edge, top: top + field.height + 6 }, room };
}

/** Calls back whenever the field may have moved. */
export function watchField(element: HTMLElement, onMove: () => void): () => void {
  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(onMove);
  };
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule);
  observer?.observe(element);
  observer?.observe(element.ownerDocument.body);
  window.addEventListener('resize', schedule);
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  return () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    window.removeEventListener('resize', schedule);
    document.removeEventListener('scroll', schedule, { capture: true });
  };
}

/** Runs once when the focus leaves a field, or returns undefined when the field is not in use. */
export function whenLeft(element: HTMLElement, onLeave: () => void): (() => void) | undefined {
  if (!element.contains(element.ownerDocument.activeElement)) return undefined;
  element.addEventListener('focusout', onLeave, { once: true });
  return () => element.removeEventListener('focusout', onLeave);
}

/** Brings a field into view together with the figure above it, only when they are not visible already. */
export function revealField(element: HTMLElement, size: number, smooth: boolean): void {
  const rect = boxOf(element);
  if (rect.top >= size + 24 && rect.bottom <= window.innerHeight) return;
  element.scrollIntoView?.({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
}

/** Modal dialogs cover the page, so the figure has to be drawn inside them. */
export const layerParent = (element: HTMLElement): HTMLElement => element.closest<HTMLElement>('dialog[open]') ?? element.ownerDocument.body;
