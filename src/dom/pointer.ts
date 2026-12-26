import type { Look } from '../core/types';

type Listener = (x: number, y: number) => void;

const listeners = new Set<Listener>();
let frame = 0;
let point = { x: 0, y: 0 };

function onMove(event: PointerEvent) {
  point = { x: event.clientX, y: event.clientY };
  if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = 0;
      for (const listener of listeners) listener(point.x, point.y);
    });
  }
}

const step = (value: number) => Math.round(Math.max(-1, Math.min(1, value)) * 10) / 10;

/** Reports where an element should look to follow the pointer. All figures share one listener. */
export function followPointer(element: Element, onLook: (look: Look) => void): () => void {
  let last: Look = { x: 0, y: 0 };
  const listener: Listener = (x, y) => {
    const rect = element.getBoundingClientRect();
    const look = {
      x: step((x - rect.left - rect.width / 2) / (window.innerWidth / 3)),
      y: step((y - rect.top - rect.height / 2) / (window.innerHeight / 3)),
    };
    if (look.x !== last.x || look.y !== last.y) onLook((last = look));
  };
  if (!listeners.size) window.addEventListener('pointermove', onMove, { passive: true });
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('pointermove', onMove);
  };
}

/** The whole figure turns a little in 3D. */
export const tilt = (look: Look): string | undefined =>
  look.x || look.y ? `perspective(640px) rotateY(${look.x * 12}deg) rotateX(${look.y * -7}deg)` : undefined;
