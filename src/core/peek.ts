import type { Frequency, TimedMessage } from './types';

const MINUTES = { rare: 30, sometimes: 10, often: 3 } as const;
const MINUTE = 60_000;
const LONGEST_TIMER = 2_147_483_647;

/** Milliseconds between two visits. */
export function toInterval(frequency: Frequency | undefined): number {
  const minutes = typeof frequency === 'number' ? frequency : MINUTES[frequency ?? 'sometimes'];
  return Number.isFinite(minutes) && minutes > 0 ? minutes * MINUTE : MINUTES.sometimes * MINUTE;
}

export interface PeekOptions {
  /** Milliseconds before the first visit. */
  delay: number;
  interval: number;
  /** Milliseconds a visit lasts. 0 stays until dismissed. */
  duration: number;
  getMessage: () => TimedMessage | undefined;
  /** False while the app is in the background. */
  isActive: () => boolean;
  onChange: (message: TimedMessage | null) => void;
}

export interface Peek {
  start(): void;
  stop(): void;
  /** Sends the figure away until its next visit. */
  dismiss(): void;
  /** Says something else and stays a full visit longer. */
  next(): void;
  /** Keeps the figure in place, for example while it is hovered. */
  hold(held: boolean): void;
}

/** The visiting schedule of `mode="peek"`, shared by every platform. */
export function createPeek({ delay, interval, duration, getMessage, isActive, onChange }: PeekOptions): Peek {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let visible = false;

  const plan = (ms: number, run: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(run, Math.min(Math.max(0, ms), LONGEST_TIMER));
  };
  const change = (message: TimedMessage | null) => {
    visible = message !== null;
    onChange(message);
  };
  const leave = () => {
    change(null);
    plan(interval, visit);
  };
  const stay = () => {
    if (duration > 0) plan(duration, leave);
    else clearTimeout(timer);
  };
  const visit = () => {
    if (!isActive()) return plan(5_000, visit);
    const message = getMessage();
    // Nothing to say now: look again soon, so the start of a time window is not missed.
    if (!message) return plan(Math.min(interval, MINUTE), visit);
    change(message);
    stay();
  };

  return {
    start: () => plan(delay, visit),
    stop: () => {
      clearTimeout(timer);
      if (visible) change(null);
    },
    dismiss: leave,
    next: () => {
      const message = getMessage();
      if (message) change(message);
      stay();
    },
    hold: (held) => {
      if (!visible) return;
      if (held) clearTimeout(timer);
      else stay();
    },
  };
}
