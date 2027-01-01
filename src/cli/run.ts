import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import { characterPrompt, createMascoteAI } from '../ai';
import type { MascoteAI, ProviderName } from '../ai';
import { parseCharacter, readCharacterFile } from '../core/character';
import type { CharacterFile } from '../core/character';
import { registerCharacter } from '../core/custom';
import { renderMascote } from '../core/svg';
import type { Message } from '../core/types';

export const HELP = `Mascote: figures and texts of your own

  npx mascote-kit figure "a cheerful teapot" -o teapot.json     draws a figure with AI
  npx mascote-kit figure "give it a hat" --from teapot.json -o teapot.json
  npx mascote-kit texts "a bakery's web shop" --lang en,hu,de -o texts.json
  npx mascote-kit translate texts.json --lang hu,de -o texts.json
  npx mascote-kit language fr -o fr.json                        every built-in text in a language
  npx mascote-kit prompt "a cheerful teapot"                    a prompt for any AI chat, no key needed
  npx mascote-kit check my-figure.svg -o figure.json            checks a figure: JSON, SVG, PNG, JPG, WebP

Options
  -o, --out <file>       where the JSON goes, otherwise it is printed
  --preview <file.svg>   draws the figure too (figure, check)
  --lang <a,b>           languages, English by default
  --count <number>       texts per language, 8 by default
  --tone <words>         for example "calm and formal"
  --about <words>        what the app is (language)
  --name, --id           name and id of the figure

Connection
  The key comes from the environment: ANTHROPIC_API_KEY, OPENAI_API_KEY or GEMINI_API_KEY.
  --provider <claude|openai|gemini|compatible>   when there are several
  --model <id>           another model than the default one
  --base-url <address>   for a compatible service, whose key is MASCOTE_API_KEY
`;

const KEYS: Record<ProviderName, string> = { claude: 'ANTHROPIC_API_KEY', openai: 'OPENAI_API_KEY', gemini: 'GEMINI_API_KEY', compatible: 'MASCOTE_API_KEY' };

export interface Surroundings {
  env: Record<string, string | undefined>;
  print(text: string): void;
  note(text: string): void;
  fetch?: typeof fetch;
}

const stop = (message: string): never => {
  throw new Error(`mascote-kit: ${message}`);
};

export async function run(args: string[], { env, print, note, fetch }: Surroundings): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      out: { type: 'string', short: 'o' }, help: { type: 'boolean', short: 'h' },
      preview: { type: 'string' }, from: { type: 'string' }, lang: { type: 'string' }, count: { type: 'string' }, tone: { type: 'string' }, about: { type: 'string' },
      name: { type: 'string' }, id: { type: 'string' }, provider: { type: 'string' }, model: { type: 'string' }, 'base-url': { type: 'string' },
    },
  });
  const [command, ...rest] = positionals;
  const words = rest.join(' ').trim();
  if (values.help || !command) return print(HELP);

  const connect = (): MascoteAI => {
    const names = Object.keys(KEYS) as ProviderName[];
    const provider = (values.provider as ProviderName | undefined) ?? (values['base-url'] ? 'compatible' : names.find((name) => env[KEYS[name]]));
    if (!provider) return stop(`no API key found. Set ${KEYS.claude}, ${KEYS.openai} or ${KEYS.gemini}`);
    if (!names.includes(provider)) return stop(`--provider has to be one of: ${names.join(', ')}`);
    const apiKey = env[KEYS[provider]];
    if (!apiKey && provider !== 'compatible') return stop(`set ${KEYS[provider]} first`);
    note(`Asking ${provider}, this can take a minute …`);
    return createMascoteAI({ provider, apiKey, model: values.model, baseUrl: values['base-url'], fetch });
  };
  const save = async (data: unknown) => {
    const json = `${JSON.stringify(data, null, 2)}\n`;
    if (!values.out) return print(json);
    await writeFile(values.out, json);
    note(`Saved ${values.out}`);
  };
  const saveFigure = async (figure: CharacterFile) => {
    await save(figure);
    if (!values.preview) return;
    await writeFile(values.preview, renderMascote({ character: registerCharacter(figure), variant: '3d', size: 400 }));
    note(`Saved ${values.preview}`);
  };
  const readJson = async (file: string): Promise<unknown> => {
    const text = await readFile(file, 'utf8');
    try {
      return JSON.parse(text);
    } catch {
      return stop(`${file} is not valid JSON`);
    }
  };
  const locales = (values.lang ?? 'en').split(',').map((locale) => locale.trim()).filter(Boolean);
  const { name, id, tone, about } = values;

  switch (command) {
    case 'figure': {
      if (!words) return stop('describe the figure, for example: npx mascote-kit figure "a cheerful teapot"');
      const from = values.from ? parseCharacter(await readJson(values.from)) : undefined;
      return saveFigure(await connect().createCharacter(words, { name, id, from }));
    }
    case 'texts':
      if (!words) return stop('say what the texts are about, for example: npx mascote-kit texts "a bakery\'s web shop"');
      return save(await connect().createMessages({ about: words, locales, tone, count: values.count ? Number(values.count) || stop('--count has to be a number') : undefined }));
    case 'translate': {
      const data = await readJson(words || stop('name the file with the texts'));
      // A plain list, or the list of the first language.
      const list = Array.isArray(data) ? data : Object.values(data as Record<string, unknown>)[0];
      if (!Array.isArray(list)) return stop(`${words} has no list of texts`);
      const translated = await connect().translateMessages(list as Message[], locales);
      return save(Array.isArray(data) ? translated : { ...(data as object), ...translated });
    }
    case 'language':
      return save(await connect().createLocale(words || stop('name the language, for example: npx mascote-kit language fr'), { about, tone }));
    case 'prompt':
      return print(`${characterPrompt(words || stop('describe the figure first'))}\n`);
    case 'check': {
      const file = words || stop('name the file to check');
      const figure = await readCharacterFile(Object.assign(new Blob([await readFile(file)]), { name: basename(file) }), { name, id });
      note(`${figure.name} is fine: ${'layers' in figure ? `${figure.layers.length} layers` : `moods with a picture: ${Object.keys(figure.pictures).join(', ')}`}. Use it as character="${figure.id}"`);
      return values.out || values.preview ? saveFigure(figure) : undefined;
    }
    default:
      return stop(`there is no command called "${command}". See npx mascote-kit --help`);
  }
}
