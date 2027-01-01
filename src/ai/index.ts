import { parseCharacter } from '../core/character';
import type { CharacterDetails, CharacterFile } from '../core/character';
import { MOODS } from '../core/picture';
import { templates } from '../core/templates';
import type { FormTemplates, Templates } from '../core/templates';
import type { Locale, Message, Mood, TimedMessage } from '../core/types';
import { changePrompt, CHARACTER, drawingGuide, MESSAGES, TEXTS, WRITING } from './prompts';
import { createAsk } from './providers';
import type { Ask, ProviderOptions } from './providers';

export { characterPrompt } from './prompts';
export { providers } from './providers';
export type { Ask, AskRequest, ProviderName, ProviderOptions } from './providers';

export interface RunOptions {
  /** Stops waiting for the answer. */
  signal?: AbortSignal;
}

export interface CharacterOptions extends RunOptions, Pick<CharacterDetails, 'id' | 'name' | 'color' | 'accent'> {
  /** A figure to change instead of starting from nothing. */
  from?: CharacterFile;
}

export interface MessagesOptions extends RunOptions {
  /** What the app is, who uses it and what the texts are for. */
  about: string;
  /** Languages to write in. @default ["en"] */
  locales?: readonly Locale[];
  /** Texts per language, 50 at most. @default 8 */
  count?: number;
  /** For example "cheeky" or "calm and formal". */
  tone?: string;
}

export interface TextsOptions extends RunOptions {
  /** What the app is and who uses it. */
  about?: string;
  tone?: string;
}

export interface MascoteAI {
  /** Draws a figure from a description. Hand the result to `registerCharacter`, or save it as JSON. */
  createCharacter(description: string, options?: CharacterOptions): Promise<CharacterFile>;
  /** Writes texts in one go for several languages. Hand the result to `messages`. */
  createMessages(options: MessagesOptions): Promise<Record<string, TimedMessage[]>>;
  /** Puts texts you already have into other languages. */
  translateMessages(messages: readonly Message[], locales: readonly Locale[], options?: RunOptions): Promise<Record<string, TimedMessage[]>>;
  /** Writes every built-in text in a language. Hand the result to `registerLocale`. */
  createLocale(locale: Locale, options?: TextsOptions): Promise<Templates>;
}

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;
const LONGEST = 240;
const needed = (what: string): never => {
  throw new Error(`mascote-kit: ${what}`);
};

const line = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, LONGEST) : '');

function toLines(value: unknown, where: string): string[] {
  const lines = Array.isArray(value) ? value.map(line).filter(Boolean) : [];
  return lines.length ? lines : needed(`${where} has no texts`);
}

function toMessages(value: unknown, where: string): TimedMessage[] {
  const messages = (Array.isArray(value) ? value : []).flatMap((item): TimedMessage[] => {
    const text = line(item?.text);
    if (!text) return [];
    const mood = MOODS.includes(item.mood) && item.mood !== 'idle' ? { mood: item.mood as Mood } : {};
    return [{ text, ...mood, ...(TIME.test(item.from) && { from: item.from }), ...(TIME.test(item.to) && { to: item.to }) }];
  });
  return messages.length ? messages : needed(`${where} has no texts`);
}

function toTemplates(value: any): Templates {
  const form = Object.fromEntries((Object.keys(templates.en.form) as (keyof FormTemplates)[]).map((key) => [key, toLines(value?.form?.[key], `form.${key}`)])) as unknown as FormTemplates;
  for (const key of ['missing', 'invalid'] as const) {
    if (!form[key].every((text) => text.includes('{field}'))) needed(`every text in form.${key} has to contain {field}`);
  }
  const [close, another] = [line(value?.labels?.close), line(value?.labels?.another)];
  return {
    greetings: toMessages(value?.greetings, 'greetings'), cheers: toMessages(value?.cheers, 'cheers'),
    tips: toMessages(value?.tips, 'tips'), waiting: toMessages(value?.waiting, 'waiting'),
    form, labels: close && another ? { close, another } : needed('labels are missing'),
  };
}

function toLanguages(value: any, locales: readonly string[]): Record<string, TimedMessage[]> {
  const given: any[] = Array.isArray(value?.languages) ? value.languages : [];
  return Object.fromEntries(locales.map((locale) => {
    const found = given.find((item) => String(item?.locale).toLowerCase() === locale.toLowerCase());
    return [locale, toMessages(found?.messages, `the language ${locale}`)];
  }));
}

const readJson = (text: string): unknown => {
  try {
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {
    return needed('the answer is not valid JSON');
  }
};

/** Connects Claude, OpenAI, Gemini or any compatible service, or your own function that asks one. */
export function createMascoteAI(options: ProviderOptions | { ask: Ask }): MascoteAI {
  const ask = 'ask' in options ? options.ask : createAsk(options);

  /** Asks, checks the answer, and tells the model once what was wrong with it. */
  async function run<T>(system: string, prompt: string, schema: Record<string, unknown>, check: (answer: string) => T, signal?: AbortSignal): Promise<T> {
    const first = await ask({ system, prompt, schema, signal });
    try {
      return check(first);
    } catch (error) {
      const problem = (error as Error).message.replace(/^mascote-kit: /, '');
      const second = await ask({ system, prompt: `${prompt}\n\nYour last answer could not be used: ${problem}. Answer again, in full.`, schema, signal });
      return check(second);
    }
  }

  const languages = (locales: readonly string[]) => {
    const wanted = [...new Set(locales.map((locale) => locale.trim()).filter(Boolean))];
    return wanted.length ? wanted : needed('at least one language is needed');
  };
  const notes = (about?: string, tone?: string) => `${about ? `\nThe app: ${about}` : ''}${tone ? `\nTone: ${tone}` : ''}`;

  return {
    async createCharacter(description, { id, name, color, accent, from, signal } = {}) {
      const wish = description.trim() || needed('describe the figure first');
      const details = { id: id ?? from?.id, name, color, accent };
      const colors = `${color ? `\nIts body colour is ${color}.` : ''}${accent ? `\nIts accent colour is ${accent}.` : ''}`;
      const prompt = (from ? changePrompt(from, wish) : `The figure to draw: ${wish}`) + colors;
      return run(drawingGuide(), prompt, CHARACTER, (answer) => parseCharacter(answer, details), signal);
    },

    async createMessages({ about, locales = ['en'], count = 8, tone, signal }) {
      const wanted = languages(locales);
      const many = Math.min(50, Math.max(1, Math.round(count)));
      const prompt = `Write ${many} different lines in each of these languages: ${wanted.join(', ')}.${notes(about.trim() || needed('say what the texts are about first'), tone)}\nGive a line a time window only when it speaks of a time of day.`;
      return run(WRITING, prompt, MESSAGES, (answer) => toLanguages(readJson(answer), wanted), signal);
    },

    async translateMessages(messages, locales, { signal } = {}) {
      const wanted = languages(locales);
      const own = messages.map((item) => (typeof item === 'string' ? { text: item } : item));
      if (!own.length) needed('there are no texts to translate');
      const prompt = `Say these lines in each of these languages: ${wanted.join(', ')}. Keep their number and order.\n${JSON.stringify(own.map(({ text }) => text))}`;
      return run(WRITING, prompt, MESSAGES, (answer) => {
        const result = toLanguages(readJson(answer), wanted);
        for (const locale of wanted) {
          if (result[locale]!.length !== own.length) needed(`the language ${locale} needs exactly ${own.length} texts`);
          // Times, days and moods are yours. Only the words come from the model.
          result[locale] = own.map((item, index) => ({ ...item, text: result[locale]![index]!.text }));
        }
        return result;
      }, signal);
    },

    async createLocale(locale, { about, tone, signal } = {}) {
      const [wanted] = languages([locale]);
      const prompt = `Write the built-in texts of the mascot in the language "${wanted}". Keep the number of lines, the time windows and the placeholder {field}, which becomes the label of a form field.${notes(about, tone)}\nThe English texts:\n${JSON.stringify(templates.en)}`;
      return run(WRITING, prompt, TEXTS, (answer) => toTemplates(readJson(answer)), signal);
    },
  };
}
