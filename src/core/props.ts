import type { CharacterId } from './figures';
import type { FormErrors, Frequency, Locale, Messages, Mode, Mood, Position, Variant } from './types';

/** Everything that works the same on the web and in React Native. */
export interface CommonProps {
  /** One of the built-in characters, `"random"`, or the id of one you registered. @default "miu" */
  character?: CharacterId | 'random' | (string & {});
  /** Body colour as hex. Defaults to the character's own colour. */
  color?: string;
  /** Accent colour as hex. Defaults to the character's own accent. */
  accent?: string;
  /** Flat drawing or soft 3D light and shadow. @default "2d" */
  variant?: Variant;
  /** @default "idle" */
  mood?: Mood;
  /** `inline` stands where you put it, `peek` drops by now and then, `form` points at the first wrong field. @default "inline" */
  mode?: Mode;
  /** Width and height in pixels. @default 120 */
  size?: number;
  /** Texts the figure can say, as many as you like, or a list per language. Defaults to the built-in greetings and cheers in `peek`. */
  messages?: Messages;
  /** One fixed text to say. Wins over `messages`. */
  message?: string;
  /** Language of the built-in texts and labels. @default "en" */
  locale?: Locale;
  /** Switches the figure off without unmounting it. @default true */
  enabled?: boolean;
  /** Breathing, blinking and hopping. Always off when the user prefers reduced motion. @default true */
  animated?: boolean;
  /** @default "#161b33" */
  bubbleColor?: string;
  /** @default "#ffffff" */
  bubbleTextColor?: string;

  /** `form`: field errors by field name. Works with the errors object of common form libraries. */
  errors?: FormErrors | null;

  /** `peek`: where it shows up along the bottom. @default "right" */
  position?: Position;
  /** `peek`: how often it drops by, in words or minutes. @default "sometimes" */
  frequency?: Frequency;
  /** `peek`: milliseconds before the first visit. @default 5000 */
  delay?: number;
  /** `peek`: milliseconds a visit lasts, 0 stays until closed. @default 9000 */
  duration?: number;
  /** Called when the user closes the figure. */
  onDismiss?: () => void;
}

type Defaulted = 'variant' | 'mood' | 'mode' | 'size' | 'locale' | 'enabled' | 'animated' | 'bubbleColor' | 'bubbleTextColor' | 'position' | 'frequency' | 'delay' | 'duration';

export const DEFAULTS: Required<Pick<CommonProps, Defaulted>> = {
  variant: '2d', mood: 'idle', mode: 'inline', size: 120, locale: 'en', enabled: true, animated: true,
  bubbleColor: '#161b33', bubbleTextColor: '#ffffff', position: 'right', frequency: 'sometimes', delay: 5_000, duration: 9_000,
};

/** Copies the entries of `props` that are set over `base`, so `undefined` never hides a default. */
export function withDefaults<T extends object, U extends object>(base: T, props: U): T & U {
  const result = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(props)) if (value !== undefined) result[key] = value;
  return result as T & U;
}
