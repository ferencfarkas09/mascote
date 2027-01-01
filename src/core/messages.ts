import { inLocale } from './templates';
import type { Day, Locale, Message, Messages, TimedMessage } from './types';

const DAYS: readonly Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** Minutes since midnight for `HH:MM`, or undefined when it is not a time. `24:00` is midnight at the end of the day. */
export function parseTime(value: string | undefined): number | undefined {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value?.trim() ?? '');
  if (!match) return undefined;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return Number(match[2]) < 60 && minutes <= 1440 ? minutes : undefined;
}

/** The list for a language. A language without one gets the English texts, or else the first list. */
export function messagesIn(messages: Messages | undefined, locale: Locale): readonly Message[] | undefined {
  if (!messages || Array.isArray(messages)) return messages as readonly Message[] | undefined;
  const lists = messages as { readonly [locale: string]: readonly Message[] };
  return inLocale(lists, locale) ?? lists.en ?? Object.values(lists)[0];
}

const normalize = (message: Message): TimedMessage => (typeof message === 'string' ? { text: message } : message);

function onDay(days: TimedMessage['days'], day: number): boolean {
  if (!days) return true;
  const weekend = day === 0 || day === 6;
  if (days === 'weekdays') return !weekend;
  if (days === 'weekend') return weekend;
  return days.includes(DAYS[day]!);
}

const isBound = (message: TimedMessage) =>
  Boolean(message.days) || parseTime(message.from) !== undefined || parseTime(message.to) !== undefined;

/** Whether a message may be said at the given moment, in the device's own time zone. */
export function isLive(message: Message, now: Date = new Date()): boolean {
  const { text, from, to, days } = normalize(message);
  if (!text?.trim()) return false;
  const start = parseTime(from) ?? 0;
  const end = parseTime(to) ?? 1440;
  const minute = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  if (start === end) return onDay(days, today);
  if (start < end) return minute >= start && minute < end && onDay(days, today);
  // The window runs past midnight: the early hours still belong to the day before.
  if (minute >= start) return onDay(days, today);
  return minute < end && onDay(days, (today + 6) % 7);
}

/**
 * The messages to choose from right now. Texts bound to a time or a day win over
 * the ones that can be said any time.
 */
export function liveMessages(messages: readonly Message[], now: Date = new Date()): TimedMessage[] {
  const live = messages.map(normalize).filter((message) => isLive(message, now));
  const bound = live.filter(isBound);
  return bound.length ? bound : live;
}

/** Picks a message for this moment, avoiding the previous one when there is a choice. */
export function pickMessage(
  messages: readonly Message[],
  now: Date = new Date(),
  previous?: string,
  random: () => number = Math.random,
): TimedMessage | undefined {
  const live = liveMessages(messages, now);
  const fresh = live.filter((message) => message.text !== previous);
  const pool = fresh.length ? fresh : live;
  return pool[Math.floor(random() * pool.length)];
}
