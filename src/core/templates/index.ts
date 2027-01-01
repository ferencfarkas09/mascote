import { ownTexts } from '../registry';
import type { BuiltInLocale, Locale } from '../types';
import { de } from './de';
import { en } from './en';
import { hu } from './hu';
import type { Templates } from './types';

export type { FormTemplates, Templates } from './types';

/** Ready-made texts per language. Spread the packs you like into `messages`. */
export const templates: Record<BuiltInLocale, Templates> = { en, hu, de };

/** The entry for a language: `de-AT` finds `de` when there is nothing closer. */
export function inLocale<T>(entries: { readonly [locale: string]: T | undefined }, locale: Locale): T | undefined {
  const find = (key: string) => (Object.hasOwn(entries, key) ? entries[key] : undefined);
  return find(locale) ?? find(locale.toLowerCase().split(/[-_]/)[0]!);
}

/** Teaches every figure another language, or replaces the texts of a built-in one. */
export function registerLocale(locale: string, texts: Templates): void {
  ownTexts.set(locale, texts);
}

/** The texts of a language, or the English ones when there are none. */
export const textsFor = (locale: Locale | undefined): Templates =>
  inLocale({ ...templates, ...Object.fromEntries(ownTexts) }, locale ?? 'en') ?? en;
