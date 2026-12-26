import type { Locale } from '../types';
import { en } from './en';
import { hu } from './hu';
import type { Templates } from './types';

export type { FormTemplates, Templates } from './types';

/** Ready-made texts per language. Spread the packs you like into `messages`. */
export const templates: Record<Locale, Templates> = { en, hu };

/** The texts of a language, or the English ones when there are none. */
export const textsFor = (locale: string | undefined): Templates => (locale === 'hu' ? hu : en);
