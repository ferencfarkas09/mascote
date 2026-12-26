import type { TimedMessage } from '../types';

export interface FormTemplates {
  /** A required field is empty. `{field}` becomes the field's label. */
  missing: string[];
  /** Any other problem. */
  invalid: string[];
  email: string[];
  phone: string[];
  number: string[];
  date: string[];
  password: string[];
  /** Said once every error is gone. */
  fixed: string[];
}

export interface Templates {
  /** Hellos for the time of day. */
  greetings: TimedMessage[];
  /** Encouragement for any time. */
  cheers: TimedMessage[];
  tips: TimedMessage[];
  /** Lines for loading screens. */
  waiting: TimedMessage[];
  form: FormTemplates;
  /** Built-in labels for screen readers. */
  labels: { close: string; another: string };
}
