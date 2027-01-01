import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { characterPrompt, createMascoteAI } from '../src/ai';
import type { AskRequest, ProviderName } from '../src/ai';
import { run } from '../src/cli/run';
import { templates } from '../src/core';
import type { DrawnCharacter } from '../src/core';

const FIGURE = {
  name: 'Kanna', kind: { en: 'teapot', hu: 'teáskanna', de: 'Teekanne' }, color: '#3366FF', accent: '#ffcc00',
  face: { x: 100, y: 110, scale: 1.1, eyes: 22, on: 'body', mouth: true }, arms: null, nose: null,
  layers: [{ d: 'M40 100L160 100L150 188L50 188Z', paint: 'body', width: null, round: 8, raised: null }],
};
const LINES = { languages: [
  { locale: 'hu', messages: [{ text: 'Szia!', mood: 'wave', from: null, to: null }, { text: 'Jó reggelt!', mood: 'idle', from: '06:00', to: '10:00' }] },
  { locale: 'en', messages: [{ text: 'Hi!', mood: 'wave', from: null, to: null }, { text: 'Good morning!', mood: 'idle', from: '6am', to: '10:00' }] },
] };

/** Answers the way each service does. */
const ANSWERS: Record<ProviderName, (text: string) => unknown> = {
  claude: (text) => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }] }),
  openai: (text) => ({ status: 'completed', output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text }] }] }),
  gemini: (text) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'hm', thought: true }, { text }] } }] }),
  compatible: (text) => ({ choices: [{ finish_reason: 'stop', message: { content: `\`\`\`json\n${text}\n\`\`\`` } }] }),
};
const service = (data: unknown, status = 200) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(data), { status }));
const KEY = 'test-key-123';

describe('the connection', () => {
  it.each<[ProviderName, string, string]>([
    ['claude', 'https://api.anthropic.com/v1/messages', 'x-api-key'],
    ['openai', 'https://api.openai.com/v1/responses', 'authorization'],
    ['gemini', 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', 'x-goog-api-key'],
    ['compatible', 'http://localhost:11434/v1/chat/completions', 'authorization'],
  ])('asks %s and reads its answer', async (provider, address, header) => {
    const fetch = service(ANSWERS[provider](JSON.stringify(FIGURE)));
    const ai = createMascoteAI({ provider, apiKey: ` ${KEY}\n`, fetch, ...(provider === 'compatible' && { baseUrl: 'http://localhost:11434/v1/', model: 'some-model' }) });
    const figure = (await ai.createCharacter('a teapot')) as DrawnCharacter;
    expect(figure).toMatchObject({ id: 'kanna', name: 'Kanna', color: '#3366ff' });
    expect(figure.layers).toEqual([{ d: FIGURE.layers[0]!.d, paint: 'body', round: 8 }]);
    expect(figure).not.toHaveProperty('arms');

    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(address);
    expect((init!.headers as Record<string, string>)[header]).toContain(KEY);
    // The key travels in a header only.
    expect(url).not.toContain(KEY);
    expect(init!.body).not.toContain(KEY);
    expect(init!.body).toContain('a teapot');
  });

  it.each<[ProviderName, unknown, RegExp]>([
    ['claude', { stop_reason: 'refusal', content: [] }, /declined/],
    ['claude', { stop_reason: 'max_tokens', content: [] }, /cut off/],
    ['openai', { status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }] }, /declined/],
    ['openai', { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: [] }, /cut off/],
    ['gemini', { promptFeedback: { blockReason: 'SAFETY' } }, /declined/],
    ['gemini', { candidates: [{ finishReason: 'MAX_TOKENS' }] }, /cut off/],
  ])('%s: says so when there is no answer to use', async (provider, data, message) => {
    const fetch = service(data);
    await expect(createMascoteAI({ provider, apiKey: KEY, fetch }).createCharacter('x')).rejects.toThrow(message);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('explains errors without repeating the key', async () => {
    const fetch = service({ error: { message: `Incorrect API key provided: ${KEY}.` } }, 401);
    const error: Error = await createMascoteAI({ provider: 'openai', apiKey: KEY, fetch }).createCharacter('x').catch((reason) => reason);
    expect(error.message).toContain('did not accept the API key');
    expect(error.message).not.toContain(KEY);
  });

  it('needs a key, or an address of your own', () => {
    expect(() => createMascoteAI({ provider: 'claude' })).toThrow(/needs an apiKey/);
    expect(() => createMascoteAI({ provider: 'claude', baseUrl: '/api/ai' })).not.toThrow();
    expect(() => createMascoteAI({ provider: 'compatible', apiKey: KEY })).toThrow(/needs a baseUrl and a model/);
    expect(() => createMascoteAI({ provider: 'nobody' as never, apiKey: KEY })).toThrow(/no provider called/);
  });

  it('only sends schemas every service accepts', async () => {
    const seen: AskRequest[] = [];
    const ai = createMascoteAI({ ask: async (request) => { seen.push(request); return '{}'; } });
    await Promise.allSettled([ai.createCharacter('x'), ai.createMessages({ about: 'x' }), ai.createLocale('fr')]);
    const check = (schema: any, path: string) => {
      const allowed = ['type', 'properties', 'required', 'additionalProperties', 'items', 'description', 'enum', 'anyOf'];
      expect(Object.keys(schema).filter((key) => !allowed.includes(key)), path).toEqual([]);
      if (schema.properties) {
        expect(schema.additionalProperties, path).toBe(false);
        expect(schema.required, path).toEqual(Object.keys(schema.properties));
        for (const [key, item] of Object.entries(schema.properties)) check(item, `${path}.${key}`);
      }
      if (schema.items) check(schema.items, `${path}[]`);
      schema.anyOf?.forEach((item: unknown) => check(item, `${path}?`));
    };
    expect(seen.length).toBe(6);
    for (const { schema } of seen) check(schema, 'answer');
  });
});

describe('what it makes', () => {
  const answering = (...answers: unknown[]) => {
    const asked: AskRequest[] = [];
    const ai = createMascoteAI({ ask: async (request) => { asked.push(request); return JSON.stringify(answers[asked.length - 1]); } });
    return { ai, asked };
  };

  it('tells the model once what was wrong', async () => {
    const broken = { ...FIGURE, layers: [{ d: 'M0 0L5', paint: 'body' }] };
    const { ai, asked } = answering(broken, FIGURE);
    expect(await ai.createCharacter('a teapot')).toMatchObject({ name: 'Kanna' });
    expect(asked[1]!.prompt).toContain('layers[0].d is not a valid SVG path');
    await expect(answering(broken, broken).ai.createCharacter('a teapot')).rejects.toThrow(/layers\[0\]/);
  });

  it('changes a figure and keeps its id', async () => {
    const { ai, asked } = answering(FIGURE);
    const from = { ...FIGURE, id: 'my-pot', arms: undefined, nose: undefined, layers: [{ d: FIGURE.layers[0]!.d, paint: 'body' }] } as unknown as DrawnCharacter;
    expect(await ai.createCharacter('give it a hat', { from, color: '#ff0000' })).toMatchObject({ id: 'my-pot', color: '#ff0000' });
    expect(asked[0]!.prompt).toContain('give it a hat');
  });

  it('writes texts per language, in the order they were asked for', async () => {
    const { ai } = answering(LINES);
    expect(await ai.createMessages({ about: 'a bakery', locales: ['en', 'hu'] })).toEqual({
      en: [{ text: 'Hi!', mood: 'wave' }, { text: 'Good morning!', to: '10:00' }],
      hu: [{ text: 'Szia!', mood: 'wave' }, { text: 'Jó reggelt!', from: '06:00', to: '10:00' }],
    });
    await expect(answering(LINES, LINES).ai.createMessages({ about: 'a bakery', locales: ['de'] })).rejects.toThrow(/language de/);
  });

  it('translates only the words', async () => {
    const own = [{ text: 'Lunch!', from: '11:00', to: '13:00', days: ['mon' as const] }, 'Bye'];
    const { ai } = answering(LINES);
    expect(await ai.translateMessages(own, ['hu'])).toEqual({ hu: [{ text: 'Szia!', from: '11:00', to: '13:00', days: ['mon'] }, { text: 'Jó reggelt!' }] });
  });

  it('writes a whole language and checks the placeholders', async () => {
    expect(await answering(templates.de).ai.createLocale('de-CH')).toMatchObject({ labels: templates.de.labels, form: templates.de.form });
    const broken = { ...templates.de, form: { ...templates.de.form, missing: ['Leer!'] } };
    await expect(answering(broken, broken).ai.createLocale('de-CH')).rejects.toThrow(/form\.missing has to contain \{field\}/);
  });

  it('offers the same as a prompt for any chat', () => {
    const prompt = characterPrompt('a teapot');
    expect(prompt).toContain('200 × 200');
    expect(prompt).toMatch(/a teapot$/);
  });
});

describe('the command line', () => {
  let folder: string;
  beforeEach(async () => { folder = await mkdtemp(join(tmpdir(), 'mascote-')); });
  afterEach(() => rm(folder, { recursive: true }));
  const start = async (args: string[], env = {}, fetch?: typeof globalThis.fetch) => {
    const printed: string[] = [];
    await run(args, { env, fetch, print: (text) => printed.push(text), note: () => {} });
    return printed.join('');
  };

  it('draws a figure with the key it finds, and a preview', async () => {
    const [out, preview] = [join(folder, 'pot.json'), join(folder, 'pot.svg')];
    await start(['figure', 'a', 'teapot', '-o', out, '--preview', preview], { GEMINI_API_KEY: KEY }, service(ANSWERS.gemini(JSON.stringify(FIGURE))));
    expect(JSON.parse(await readFile(out, 'utf8'))).toMatchObject({ id: 'kanna' });
    expect(await readFile(preview, 'utf8')).toContain('Kanna, teapot');
  });

  it('writes and translates texts', async () => {
    const env = { ANTHROPIC_API_KEY: KEY };
    const fetch = () => service(ANSWERS.claude(JSON.stringify(LINES)));
    expect(JSON.parse(await start(['texts', 'a bakery', '--lang', 'en, hu'], env, fetch()))).toHaveProperty('hu');
    const file = join(folder, 'texts.json');
    await writeFile(file, JSON.stringify({ en: ['One', 'Two'] }));
    expect(JSON.parse(await start(['translate', file, '--lang', 'hu'], env, fetch()))).toEqual({ en: ['One', 'Two'], hu: [{ text: 'Szia!' }, { text: 'Jó reggelt!' }] });
  });

  it('checks a file without a key', async () => {
    const [file, out] = [join(folder, 'bear.svg'), join(folder, 'bear.json')];
    await writeFile(file, '<svg viewBox="0 0 9 9"><script>x</script><path d="M0 0L9 9"/></svg>');
    await start(['check', file, '-o', out]);
    expect(await readFile(out, 'utf8')).not.toContain('script');
    expect(JSON.parse(await readFile(out, 'utf8'))).toMatchObject({ id: 'bear', name: 'bear' });
  });

  it('helps when something is missing', async () => {
    expect(await start([])).toContain('npx mascote-kit figure');
    expect(await start(['prompt', 'a', 'teapot'])).toContain('a teapot');
    await expect(start(['figure', 'x'])).rejects.toThrow(/no API key found/);
    await expect(start(['figure'])).rejects.toThrow(/describe the figure/);
    await expect(start(['dance'])).rejects.toThrow(/no command called "dance"/);
  });
});
