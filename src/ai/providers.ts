/** What a provider gets to answer. */
export interface AskRequest {
  system: string;
  prompt: string;
  /** JSON Schema of the answer. */
  schema: Record<string, unknown>;
  signal?: AbortSignal;
}

/** Answers with JSON text. Write your own to go through your server, so the key never leaves it. */
export type Ask = (request: AskRequest) => Promise<string>;

export type ProviderName = 'claude' | 'openai' | 'gemini' | 'compatible';

export interface ProviderOptions {
  /** `compatible` is every service that speaks OpenAI's chat format, such as Mistral, OpenRouter, Groq or Ollama. */
  provider: ProviderName;
  /** Your key. Anything in a public page can be read by its visitors, so keep yours on a server or in a build step. */
  apiKey?: string;
  /** Defaults to a current model of the provider. `compatible` needs one. */
  model?: string;
  /** Address of the API. `compatible` needs one, for example `http://localhost:11434/v1`. */
  baseUrl?: string;
  /** A `fetch` of your own, for a proxy or for tests. */
  fetch?: typeof fetch;
}

interface Provider {
  name: string;
  url: string;
  model: string;
  /** Where people get a key. */
  keys: string;
  request(options: { url: string; model: string; apiKey: string } & AskRequest): { url: string; headers: Record<string, string | undefined>; body: unknown };
  /** The text of the answer. Throws when there is none to use. */
  read(data: any): string | undefined;
}

const MOST_TOKENS = 16_000;
const CUT_OFF = 'the answer was cut off. Ask for less at once';
const DECLINED = 'the model declined the request. Try other words';

const stop = (message: string): never => {
  throw new Error(`mascote-kit: ${message}`);
};

export const PROVIDERS: Record<ProviderName, Provider> = {
  claude: {
    name: 'Claude',
    url: 'https://api.anthropic.com/v1',
    model: 'claude-opus-5-6',
    keys: 'https://platform.claude.com/settings/keys',
    request: ({ url, model, apiKey, system, prompt, schema }) => ({
      url: `${url}/messages`,
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2026-10-21',
        // Lets another model answer when the first one declines.
        'anthropic-beta': 'server-side-fallback-2026-07-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: {
        model, system, max_tokens: MOST_TOKENS, fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
        messages: [{ role: 'user', content: prompt }],
      },
    }),
    read(data) {
      if (data.stop_reason === 'refusal') stop(DECLINED);
      if (data.stop_reason === 'max_tokens') stop(CUT_OFF);
      if (data.stop_reason === 'schema_enforcement_failed') return undefined;
      return data.content?.filter((block: any) => block.type === 'text').at(-1)?.text;
    },
  },
  openai: {
    name: 'OpenAI',
    url: 'https://api.openai.com/v1',
    model: 'gpt-6.3-astra',
    keys: 'https://platform.openai.com/api-keys',
    request: ({ url, model, apiKey, system, prompt, schema }) => ({
      url: `${url}/responses`,
      headers: { authorization: `Bearer ${apiKey}` },
      body: {
        model, store: false, max_output_tokens: MOST_TOKENS,
        input: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
        text: { format: { type: 'json_schema', name: 'answer', strict: true, schema } },
      },
    }),
    read(data) {
      const parts = (data.output ?? []).filter((item: any) => item.type === 'message').flatMap((item: any) => item.content ?? []);
      if (parts.some((part: any) => part.type === 'refusal')) stop(DECLINED);
      if (data.status === 'incomplete') stop(data.incomplete_details?.reason === 'content_filter' ? DECLINED : CUT_OFF);
      return parts.find((part: any) => part.type === 'output_text')?.text;
    },
  },
  gemini: {
    name: 'Gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-3.8-flash',
    keys: 'https://aistudio.google.com/apikey',
    request: ({ url, model, apiKey, system, prompt, schema }) => ({
      url: `${url}/models/${encodeURIComponent(model)}:generateContent`,
      headers: { 'x-goog-api-key': apiKey },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: MOST_TOKENS, responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } } },
      },
    }),
    read(data) {
      const answer = data.candidates?.[0];
      if (data.promptFeedback?.blockReason || /SAFETY|BLOCKLIST|PROHIBITED|SPII|RECITATION/.test(answer?.finishReason ?? '')) stop(DECLINED);
      if (answer?.finishReason === 'MAX_TOKENS') stop(CUT_OFF);
      return answer?.content?.parts?.filter((part: any) => !part.thought && part.text).map((part: any) => part.text).join('');
    },
  },
  compatible: {
    name: 'The AI service',
    url: '',
    model: '',
    keys: '',
    request: ({ url, model, apiKey, system, prompt, schema }) => ({
      url: `${url}/chat/completions`,
      // Services on your own machine need no key.
      headers: { authorization: apiKey ? `Bearer ${apiKey}` : undefined },
      body: {
        model,
        messages: [
          // Not every service keeps to the schema, so the model gets to read it too.
          { role: 'system', content: `${system}\n\nAnswer with JSON only. Its JSON Schema:\n${JSON.stringify(schema)}` },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } },
      },
    }),
    read(data) {
      const choice = data.choices?.[0];
      if (choice?.message?.refusal || choice?.finish_reason === 'content_filter') stop(DECLINED);
      if (choice?.finish_reason === 'length') stop(CUT_OFF);
      return choice?.message?.content;
    },
  },
};

/** Names, default models and key pages, for a settings screen of your own. */
export const providers = Object.fromEntries(Object.entries(PROVIDERS).map(([id, { name, model, keys }]) => [id, { name, model, keys }])) as Record<ProviderName, { name: string; model: string; keys: string }>;

const REASONS: Record<number, string> = {
  401: 'it did not accept the API key', 403: 'this API key may not do that', 404: 'it does not know this model or address', 429: 'too many requests, or no credit left',
};

export function createAsk({ provider, apiKey = '', model, baseUrl, fetch: send = globalThis.fetch }: ProviderOptions): Ask {
  const service = Object.hasOwn(PROVIDERS, provider) ? PROVIDERS[provider] : stop(`there is no provider called "${provider}"`);
  const url = (baseUrl ?? service.url).replace(/\/+$/, '');
  const wanted = model ?? service.model;
  const key = apiKey.trim();
  if (provider === 'compatible' && !(url && wanted)) stop('a compatible service needs a baseUrl and a model');
  // With an address of your own, your server may add the key.
  if (!key && !baseUrl) stop(`${service.name} needs an apiKey`);

  return async (request) => {
    const { url: address, headers, body } = service.request({ url, model: wanted, apiKey: key, ...request });
    const given = Object.entries({ 'content-type': 'application/json', ...headers }).filter((entry): entry is [string, string] => Boolean(entry[1]));
    let response: Response;
    try {
      response = await send(address, { method: 'POST', headers: Object.fromEntries(given), body: JSON.stringify(body), signal: request.signal });
    } catch (error) {
      if (request.signal?.aborted) throw error;
      return stop(`${service.name} could not be reached`);
    }
    const data: any = await response.json().catch(() => undefined);
    if (!response.ok) {
      const detail = data?.error?.message ?? data?.message;
      const reason = REASONS[response.status] ?? `error ${response.status}`;
      // Some services repeat the key in their message.
      const said = typeof detail === 'string' ? ` (${(key ? detail.split(key).join('…') : detail).slice(0, 300)})` : '';
      return stop(`${service.name}: ${reason}${said}`);
    }
    return service.read(data ?? {}) ?? '';
  };
}
