# Your own character

Three ways lead to a figure of your own. All of them end in a file that `registerCharacter` or an upload field takes.

1. [Draw it](#draw-it) in Figma, Illustrator, Inkscape or anything else that saves SVG
2. [Use a picture](#use-a-picture): PNG, JPG, WebP or GIF
3. [Let AI draw it](#let-ai-draw-it), with an API key or in any AI chat

Check the result at any time. Nothing is uploaded anywhere:

```bash
npx mascote-kit check bear.svg -o bear.json --preview preview.svg
```

Or drop it on the [Mascote site](https://ferencfarkas09.github.io/mascote/#workshop) and look at it in every mood.

## Draw it

**The canvas.** Square, for example 512 × 512, with nothing behind the figure. Let it stand at the bottom edge. Any size works, it is scaled to fit.

**The layers.** Names decide what a layer does:

| Layer name | What happens |
| --- | --- |
| `eyes` | Blinks |
| `mood-idle`, `mood-happy`, `mood-wave`, `mood-worried`, `mood-surprised`, `mood-sleepy` | Shows only in that mood |
| anything else | Always shows |

Draw only what changes into the mood layers, usually the mouth and the eyebrows. Moods you leave out look like `mood-idle`. `happy` and `wave` stand in for each other.

[`examples/figures/bear.svg`](../examples/figures/bear.svg) is a small, complete example.

**Before you export.** Turn text into outlines, and expand symbols, clones and patterns.

| App | Export |
| --- | --- |
| Figma | Export as SVG, and tick *Include "id" attribute* in the export options |
| Illustrator | File, Export, Export As, SVG. Object IDs: *Layer Names* |
| Inkscape | Save as *Inkscape SVG*. *Plain SVG* loses the layer names |

Shapes, groups, gradients, clipping, masks and embedded PNG or JPG pictures are kept. Scripts, links, filters, animations and everything loaded from elsewhere are left out.

## Use a picture

512 × 512 pixels and a see-through background are ideal, 1 MB is the limit. A single picture has one look. For more, either give it a face (below), or list a picture per mood in a JSON file:

```json
{
  "id": "bear",
  "name": "Bear",
  "kind": { "en": "bear", "hu": "maci", "de": "Bär" },
  "pictures": {
    "idle": "https://example.com/bear.webp",
    "happy": "https://example.com/bear-happy.webp"
  }
}
```

A picture is SVG code, an embedded image (`data:image/png;base64,…`) or an `https` address.

## Lend it a face

A logo or a drawing without a face can borrow the Mascote face. It blinks and has all six moods:

```js
import { parseCharacter, registerCharacter } from 'mascote-kit';

registerCharacter(parseCharacter(logoSvg, {
  id: 'logo',
  name: 'Logo',
  color: '#5b7cfa', // What is behind the face. Decides between dark and white lines
  face: { x: 100, y: 102, scale: 1.1 }, // In a 200 × 200 box
}));
```

## Let AI draw it

With a key for Claude, ChatGPT or Gemini:

```bash
npx mascote-kit figure "a cheerful teapot" -o teapot.json --preview teapot.svg
```

Without one, print a prompt, paste it into any AI chat, and save the answer as a `.json` file:

```bash
npx mascote-kit prompt "a cheerful teapot"
```

Say what the figure is, what makes it special and what it wears or holds. One or two details are plenty: "a lighthouse with a red striped scarf" works better than a long list. Not quite right? Change it in words: `npx mascote-kit figure "a rounder body" --from teapot.json -o teapot.json`.

Ask for your own idea, not for a character, logo or brand that belongs to somebody else.

## The JSON format

A figure made of layers does everything the built-in ones do: it takes `color` and `accent`, all moods, 2D and 3D. [`examples/figures/teapot.json`](../examples/figures/teapot.json) is a complete one, and `toCharacterFile('miu')` gives you any built-in figure to start from.

Everything is drawn in a 200 × 200 box. Feet rest at about y 188.

| Key | What it is |
| --- | --- |
| `id`, `name` | What you write as `character`, and what people call it |
| `kind` | What it is, per language. Screen readers say it. `en` is needed |
| `color`, `accent` | Two hex colours |
| `face` | `x`, `y` of the point between the eyes, `scale`, `eyes` (distance of each eye from the middle), `on` (what is behind it: `body`, `accent`, `light`, `white` or `dark`), `mouth: false` for a beak |
| `arms` | `x` (distance from the middle) and `y` of the shoulders. Leave it out for no arms |
| `layers` | From back to front, 80 at most |
| `nose` | `d` and `paint`, drawn around the point between the eyes |

Each layer has a path `d` and a `paint`. `width` draws the path as a line instead of filling it, `round` softens its corners, and `raised` is the path while the figure waves.

`paint` is a hex colour or one of `body`, `bodyDark`, `bodyLight`, `accent`, `accentDark`, `accentLight`, `dark`, `white`, `green`, `brown`, `yellow`, `red`, `orange` and `glass`. Use the first six for everything big, so the figure can be recoloured.

## Draw with code

For full control, register an object with a `draw` function. It returns SVG elements in the 200 × 200 box:

```js
registerCharacter({
  id: 'blob',
  name: 'Blob',
  kind: { en: 'blob', hu: 'paca', de: 'Klecks' },
  // `mood`, `variant`, `blink`, `color` and `accent` say what to draw.
  draw: ({ mood }) => ({ body: `<circle cx="100" cy="120" r="70" fill="${mood === 'worried' ? '#f59e0b' : '#38bdf8'}"/>` }),
});
```

This markup is inserted as it is, so never build it from text your users type. Files go through `parseCharacter`, which cleans them.

## Showing figures from strangers

`parseCharacter`, `readCharacterFile` and `registerCharacter` check every file and keep only known shapes and attributes, so an uploaded SVG cannot run code. Two things stay up to you:

- A picture with an `https` address is loaded from that server, which sees the visit. Refuse addresses in your upload if that matters.
- Whether the figure is something you want to show, and whether its maker may use it.
