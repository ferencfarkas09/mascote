/**
 * Paint keys used by the figure data.
 *
 * `c` body · `d` darker body · `l` lighter body · `a` accent · `ad` darker accent ·
 * `al` lighter accent · `u` accent lit across the whole figure · `k` dark display ·
 * `w` white · `e` leaf · `b` bark · `y` yellow · `r` red · `o` orange · `g` reflection ·
 * or any hex colour that should stay as it is
 */
export type Paint = 'c' | 'd' | 'l' | 'a' | 'ad' | 'al' | 'u' | 'k' | 'w' | 'e' | 'b' | 'y' | 'r' | 'o' | 'g' | `#${string}`;

/**
 * One painted path. The third entry is a stroke width, or `rN` for a filled
 * shape with its edges rounded by N. The fourth is the path used while waving.
 */
export type Layer = readonly [d: string, paint: Paint, edge?: number | `r${number}`, raised?: string];

/** Name of the figure's kind per language, such as "cat". */
export type Kind = { en: string; hu: string; de: string };

/** The same for a character of your own: English is a must, the rest is up to you. */
export type OwnKind = { en: string } & { [locale in string]?: string };

export interface FigureOptions {
  /** Position of the 3D highlight: x, y, rx, ry, rotation. */
  shine: readonly number[];
  /** Position of a soft contact shadow on the figure: x, y, rx, ry. */
  shade?: readonly number[];
  nose?: readonly [d: string, paint: Paint];
  /** Distance of the cheeks from the middle of the face. */
  cheeks?: number;
  mouthOffset?: number;
  /** Beaked figures and trunks have no mouth. */
  beak?: boolean;
  oneEye?: boolean;
  /** What the face is drawn on, when it is not the body colour. */
  faceOn?: 'accent' | 'light' | 'white';
  /** The face is on a dark display. */
  screen?: boolean;
  armPaint?: Paint;
  armWidth?: number;
}

export interface Figure extends FigureOptions {
  id: string;
  name: string;
  kind: OwnKind;
  color: string;
  accent: string;
  /** x, y, scale, distance of the eyes from the middle. */
  face: readonly [number, number, number, number];
  /** Shoulder distance from the middle and height, or null for no arms. */
  arms: readonly [number, number] | null;
  layers: readonly Layer[];
}

export type Variant = '2d' | '3d';
export type Mood = 'idle' | 'happy' | 'wave' | 'worried' | 'surprised' | 'sleepy';
export type Mode = 'inline' | 'peek' | 'form';
export type Position = 'left' | 'center' | 'right';
export type Frequency = 'rare' | 'sometimes' | 'often' | number;
/** Languages that come with the package. */
export type BuiltInLocale = 'en' | 'hu' | 'de';
/** One of the built-in languages, or one you registered. `de-AT` finds `de`. */
export type Locale = BuiltInLocale | (string & {});
export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface Look {
  /** −1 (left) to 1 (right). */
  x: number;
  /** −1 (up) to 1 (down). */
  y: number;
}

/** A text that is only said at certain times or on certain days. */
export interface TimedMessage {
  text: string;
  /** Start of the time window as `HH:MM`, inclusive. */
  from?: string;
  /** End of the time window as `HH:MM`, exclusive. May be past midnight. */
  to?: string;
  days?: readonly Day[] | 'weekdays' | 'weekend';
  /** Mood while saying it. Waves by default. */
  mood?: Mood;
}

export type Message = string | TimedMessage;

/** One list for everybody, or a list per language, such as `{ en: […], de: […] }`. */
export type Messages = readonly Message[] | { readonly [locale: string]: readonly Message[] };

/**
 * Field errors by field name. Accepts plain strings, `true`, arrays of strings,
 * and the error objects of React Hook Form, Formik, Final Form and friends.
 */
export type FormErrors = Record<string, unknown>;
