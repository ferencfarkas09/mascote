import { useEffect, useRef, useState } from 'react';
import { listErrors } from '../core/errors';
import type { FieldError } from '../core/errors';
import { randomCharacter } from '../core/figures';
import { liveMessages, messagesIn, pickMessage } from '../core/messages';
import { createPeek, toInterval } from '../core/peek';
import type { Peek } from '../core/peek';
import { DEFAULTS } from '../core/props';
import type { CommonProps } from '../core/props';
import { textsFor } from '../core/templates';
import type { FormErrors, Locale, Message, TimedMessage } from '../core/types';

export type Resolved<Props extends CommonProps> = Omit<Props, 'character'> &
  Required<Pick<CommonProps, keyof typeof DEFAULTS>> & {
    /** Empty until a random character has been picked. */
    character: string;
  };

export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Resolves `"random"` after mounting, so server and client render the same markup. */
export function useCharacter(character: string | undefined): string {
  const [picked, setPicked] = useState('');
  const random = character === 'random';
  useEffect(() => {
    if (random) setPicked(randomCharacter());
  }, [random]);
  return random ? picked : (character ?? 'miu');
}

/** What a standing figure says: one of the texts that fit the moment. */
export function useTalk(messages: readonly Message[] | undefined, active: boolean) {
  const [said, setSaid] = useState<TimedMessage>();
  const texts = useLatest(messages);
  useEffect(() => {
    if (!active) return undefined;
    const refresh = () =>
      setSaid((current) => {
        const live = liveMessages(texts.current ?? []);
        return live.find((item) => item.text === current?.text) ?? pickMessage(live);
      });
    refresh();
    // Time windows open and close while the figure is on screen.
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [active, messages, texts]);
  return {
    said: active ? said : undefined,
    next: () => setSaid((current) => pickMessage(texts.current ?? [], new Date(), current?.text)),
  };
}

/** Runs the visiting schedule. `leaving` stays true for `leaveMs` before the visit ends. */
export function usePeek(props: Resolved<CommonProps>, isActive: () => boolean, leaveMs: () => number) {
  const { message, messages, locale, frequency, delay, duration } = props;
  const [visit, setVisit] = useState<TimedMessage | null>(null);
  const [leaving, setLeaving] = useState(false);
  const peek = useRef<Peek | null>(null);
  const last = useRef<string | undefined>(undefined);
  const latest = useLatest({
    // Without texts of its own, a visiting figure greets and cheers.
    texts: message !== undefined ? [message] : (messagesIn(messages, locale) ?? [...textsFor(locale).greetings, ...textsFor(locale).cheers]),
    isActive,
    leaveMs,
  });
  const interval = toInterval(frequency);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = createPeek({
      delay,
      interval,
      duration,
      isActive: () => latest.current.isActive(),
      getMessage: () => pickMessage(latest.current.texts, new Date(), last.current),
      onChange: (next) => {
        clearTimeout(timer);
        if (next) {
          last.current = next.text;
          setLeaving(false);
          setVisit(next);
        } else {
          setLeaving(true);
          timer = setTimeout(() => setVisit(null), latest.current.leaveMs());
        }
      },
    });
    peek.current = schedule;
    schedule.start();
    return () => {
      schedule.stop();
      clearTimeout(timer);
      setVisit(null);
    };
  }, [delay, interval, duration, latest]);

  return { visit, leaving, peek };
}

/** The errors as a list that only changes when an error really changed. */
export function useErrorList(errors: FormErrors | null | undefined): readonly FieldError[] {
  const list = listErrors(errors);
  const ref = useRef(list);
  if (JSON.stringify(ref.current) !== JSON.stringify(list)) ref.current = list;
  return ref.current;
}

export function fixedText(name: string, locale: Locale): string {
  const texts = textsFor(locale).form.fixed;
  return texts[name.length % texts.length]!;
}
