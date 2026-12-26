import { textsFor } from './templates';
import type { FormTemplates } from './templates';
import type { FormErrors, Locale } from './types';

export interface FieldError {
  /** Field name, with dots for nested fields such as `address.city`. */
  name: string;
  /** The app's own text, when it gave one. */
  text?: string;
  /** Which template to use otherwise. */
  code: Exclude<keyof FormTemplates, 'fixed'>;
}

const CODES: Record<string, FieldError['code']> = {
  required: 'missing', missing: 'missing', empty: 'missing',
  email: 'email', phone: 'phone', tel: 'phone', number: 'number', date: 'date', password: 'password',
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function toError(name: string, value: unknown): FieldError | undefined {
  if (typeof value === 'string') return value.trim() ? { name, text: value, code: 'invalid' } : undefined;
  if (value === true) return { name, code: 'invalid' };
  if (Array.isArray(value)) return value.length && !isObject(value[0]) ? toError(name, value[0]) : undefined;
  if (!isObject(value)) return undefined;
  const { message, type } = value;
  if (typeof message !== 'string' && typeof type !== 'string') return undefined;
  const code = CODES[String(type)] ?? 'invalid';
  return typeof message === 'string' && message.trim() ? { name, text: message, code } : { name, code };
}

/** Flattens an errors object of any common form library into a list. */
export function listErrors(errors: FormErrors | null | undefined, path = ''): FieldError[] {
  if (!isObject(errors)) return [];
  return Object.entries(errors).flatMap(([key, value]) => {
    const name = path ? `${path}.${key}` : key;
    const error = toError(name, value);
    if (error) return [error];
    return isObject(value) ? listErrors(value, name) : [];
  });
}

/** Whether the figure is about to leave a field that has just become right, for another one. */
export const isMovingOn = (before: FieldError | undefined, next: FieldError | undefined, errors: readonly FieldError[]): boolean =>
  Boolean(before && next) && !errors.some((error) => error.name === before!.name);

/** What the figure says about a field. The same field always gets the same wording. */
export function errorText(error: FieldError, label: string, locale: Locale): string {
  if (error.text) return error.text;
  const texts = textsFor(locale).form[error.code];
  const index = [...error.name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % texts.length;
  return texts[index]!.split('{field}').join(label);
}
