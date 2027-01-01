import { PAINT_NAMES, toCharacterFile } from '../core/character';
import type { CharacterFile } from '../core/character';

type Schema = Record<string, unknown>;

// Every key is required and optional ones may be null: the one form all providers accept.
const object = (properties: Record<string, Schema>): Schema => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const list = (items: Schema): Schema => ({ type: 'array', items });
const text = (description?: string): Schema => ({ type: 'string', ...(description && { description }) });
const number = (description?: string): Schema => ({ type: 'number', ...(description && { description }) });
const optional = (type: string, description: string): Schema => ({ type: [type, 'null'], description });

const PAINT = text(`A hex colour or one of: ${PAINT_NAMES.join(', ')}`);

export const CHARACTER: Schema = object({
  name: text('A short, friendly given name that is easy to say in any language'),
  kind: object({ en: text('What the figure is, one to three words in English'), hu: text('The same in Hungarian'), de: text('The same in German') }),
  color: text('Body colour as #rrggbb'),
  accent: text('Second colour as #rrggbb'),
  face: object({
    x: number('Middle between the eyes, usually 100'),
    y: number('Height of the eyes'),
    scale: number('1 for a face as wide as the cat in the example'),
    eyes: number('Distance of each eye from the middle, usually 16 to 26'),
    on: { type: 'string', enum: ['body', 'accent', 'light', 'white', 'dark'], description: 'What is right behind the face' },
    mouth: { type: 'boolean', description: 'false when the figure has a beak or a trunk' },
  }),
  arms: {
    anyOf: [object({ x: number('Distance of each shoulder from the middle, 69 at most'), y: number('Height of the shoulders') }), { type: 'null' }],
    description: 'Short arms in the body colour, drawn for you. null when the figure has wings, fins or arms of its own',
  },
  layers: list(object({
    d: text('SVG path data'),
    paint: PAINT,
    width: optional('number', 'Draws the path as a line this wide. null fills it'),
    round: optional('number', 'Rounds the corners of a filled path, 4 to 12. null keeps them'),
    raised: optional('string', 'The same path while the figure waves, for a wing or an arm. Usually null'),
  })),
  nose: {
    anyOf: [object({ d: text('SVG path around 0 0, which is the point between the eyes. A small nose sits at about 0 11'), paint: PAINT }), { type: 'null' }],
  },
});

const say = object({
  text: text(),
  mood: { type: 'string', enum: ['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'], description: 'How the figure looks while it says this' },
  from: optional('string', 'Only from this time on, as HH:MM. null for any time'),
  to: optional('string', 'Only until this time, as HH:MM. null for any time'),
});

export const MESSAGES: Schema = object({ languages: list(object({ locale: text('The language code, as it was asked for'), messages: list(say) })) });

const lines = list(text());
export const TEXTS: Schema = object({
  greetings: list(say), cheers: list(say), tips: list(say), waiting: list(say),
  form: object({ missing: lines, invalid: lines, email: lines, phone: lines, number: lines, date: lines, password: lines, fixed: lines }),
  labels: object({ close: text(), another: text() }),
});

const DRAWING = `You design mascots for the Mascote library: small, round, friendly figures that stand in a corner of an app. You answer with one figure as JSON data.

Canvas: a 200 × 200 box, x to the right, y down. The figure stands in the middle at x 100 and its feet rest at about y 188. It fills the box, from about y 15 to 188 and from about x 20 to 180. Nothing goes past the box.

Layers are drawn in order, the first one at the back. Use 6 to 16 of them:
1. What is behind the body: tail, ears, handles, leaves.
2. Feet: two small rounded shapes at y 178 to 190.
3. The body: one big, simple, closed shape that you could recognise by its outline alone. Head and body are usually one shape.
4. What is on the body: belly, patches, buttons, stripes. Keep the area of the face free.
Every filled layer gets a dark outline by itself, so never draw outlines. Lines with a width get none and work well for whiskers, seams and stems.

Paths: absolute commands M, L, H, V, C, S, Q, T, A and Z with plain numbers. An oval is two arcs, as in the examples. Close filled shapes with Z. Mirror both sides of the figure around x 100.

Paints: body, accent and their Dark and Light versions follow the colours of the figure, so users can recolour it. Use them for everything big. Fixed colours and hex values are for small details that must not change.

The face, with eyes, cheeks and mouth, is drawn for you and changes with the mood. Only say where it goes, and never draw eyes or a mouth yourself. It needs about 80 × 50 units of calm space at scale 1.

The figure has to be your own design. Never copy a character, logo or brand that exists, and leave out writing, flags, religious signs and the red cross emblem.`;

const example = (character: string) => {
  const { id: _, shine: __, shade: ___, ...file } = toCharacterFile(character);
  return JSON.stringify(file);
};

export const drawingGuide = () => `${DRAWING}\n\nTwo figures from the library, as examples of the style and the format:\n${example('miu')}\n${example('teki')}`;

export const WRITING = `You write the lines a small, friendly mascot says in an app. One or two short sentences each, 120 characters at most, warm and with a light touch of humour. Talk to one person, informally unless the language or the topic asks for more distance. Never promise anything, make up facts, prices or names, rush or guilt-trip people. No emojis, no hashtags. Write every language like a native speaker would: same spirit, never a word-for-word translation.`;

/** A prompt for any AI chat. Its answer can go straight into `parseCharacter`, or into a `.json` file to upload. */
export function characterPrompt(description: string): string {
  return `${drawingGuide()}\n\nAnswer with one JSON object in a code block, in the format of the examples and nothing else. Optional keys of a layer: "width", "round", "raised".\n\nThe figure to draw: ${description.trim()}`;
}

/** A prompt to change a figure. */
export const changePrompt = (character: CharacterFile, wish: string) => `Change this figure and answer with the whole figure again:\n${JSON.stringify(character)}\n\nWhat to change: ${wish}`;
