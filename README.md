<p align="center">
  <img src="docs/hero.png" alt="Mascote: 80 little characters that greet, cheer and point at the field you missed" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/mascote-kit"><img src="https://img.shields.io/npm/v/mascote-kit?color=3a50cf&label=npm" alt="npm version"></a>
  <a href="https://github.com/ferencfarkas09/mascote/actions/workflows/ci.yml"><img src="https://github.com/ferencfarkas09/mascote/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2bb3a3" alt="MIT license"></a>
</p>

<p align="center"><strong>Give your app a friendly face.</strong><br>
One tag for React, React Native, Node and plain HTML.</p>

<p align="center"><a href="https://ferencfarkas09.github.io/mascote/"><strong>Try it live: dress up a character and copy the code</strong></a></p>

<p align="center">
  <img src="docs/live/miu.svg" width="120" alt="Miu the cat, waving">
  <img src="docs/live/bip.svg" width="120" alt="Bip the robot, smiling">
  <img src="docs/live/napi.svg" width="120" alt="Napi the sunflower, smiling">
  <img src="docs/live/fagyi.svg" width="120" alt="Fagyi the ice cream, waving">
  <img src="docs/live/rexi.svg" width="120" alt="Rexi the dinosaur, waving">
</p>

```bash
npm install mascote-kit
```

```jsx
import { Mascote } from 'mascote-kit';

<Mascote character="miu" variant="3d" message="Hi! So glad you are here." />
```

- **80 characters in 5 groups**, all drawn as vectors, sharp at every size
- **2D or 3D**, in any two colours you choose, with six moods
- **Points at form errors.** Pass your `errors` object and it finds the field by itself
- **Drops by now and then** to greet, cheer or remind, on your schedule
- **Says what you want, when you want**, like "Enjoy your lunch!" between 11:00 and 13:00
- **No dependencies**, typed, works with server rendering, respects reduced motion

## Three ways to use it

### It stands where you put it

```jsx
<Mascote character="rexi" color="#2BB3A3" mood="happy" size={160} />
```

Give it several `messages` and it says another one each time it is pressed.

### It points at the field that needs attention

```jsx
<Mascote mode="form" character="hopp" errors={errors} />
```

<img src="docs/form.webp" alt="A pink bunny next to the e-mail field of a form says: This e-mail address is limping a little. An @ or a dot must have rolled away." width="100%">

Put it anywhere in the page. It goes to the first wrong field, waits while someone types, moves on to the next one, and is happy when everything is in place. Fields are found by `name`, `id` or `data-mascote-field`.

`errors` takes the object your form library already gives you:

```jsx
// React Hook Form
const { formState: { errors } } = useForm();
<Mascote mode="form" errors={errors} />

// Formik
<Mascote mode="form" errors={formik.submitCount > 0 ? formik.errors : null} />

// Your own
<Mascote mode="form" errors={{ email: 'Please check this address', phone: { type: 'required' } }} />
```

Your text always wins. Without one, the built-in text for the `type` is used: `required`, `email`, `phone`, `number`, `date`, `password`, or a general one.

### It drops by now and then

```jsx
<Mascote mode="peek" character="miu" position="right" frequency="sometimes" />
```

<img src="docs/peek.webp" alt="An orange cat peeks in at the bottom right corner of a page and says: Good evening! The finish line is near." width="100%">

It peeks in at the bottom, says something and leaves. It waits while the pointer is over it, and never shows up in a background tab. `frequency` is `rare` (every 30 minutes), `sometimes` (10), `often` (3), or any number of minutes.

## What it says, and when

`messages` is a list as long as you like. Mix plain texts, timed ones and the ready-made packs:

```jsx
import { Mascote, templates } from 'mascote-kit';

<Mascote
  mode="peek"
  character="buksi"
  messages={[
    ...templates.en.greetings,
    'Coffee on the terrace at 3!',
    { text: 'Enjoy your lunch!', from: '11:00', to: '13:00' },
    { text: 'Night shift? You are a hero.', from: '22:00', to: '05:00', days: 'weekdays' },
    { text: 'It is Friday!', days: ['fri'], mood: 'happy' },
  ]}
/>
```

<img src="docs/messages.webp" alt="The demo's text editor: a list of texts with their time windows on a 24 hour bar, and a dog that says the one for 11:45" width="100%">

- Texts bound to a time or a day win over the ones that fit any time.
- `from` is included, `to` is not. Windows may run past midnight.
- `days` takes `'weekdays'`, `'weekend'` or a list such as `['mon', 'fri']`.
- When nothing fits the moment, a peeking figure simply stays away.

Packs: `greetings`, `cheers`, `tips` and `waiting`, in `templates.en` and `templates.hu`.

## Make it yours

`variant` switches between a flat drawing and soft light and shadow:

<img src="docs/variants.webp" alt="A fox, a robot and a tomato, on the left in flat 2D, on the right in 3D" width="100%">

`color` and `accent` take any hex colour. Highlights and shadows follow:

<img src="docs/colors.webp" alt="The same robot in six colour pairs" width="100%">

`mood` changes the face:

<img src="docs/moods.webp" alt="A dinosaur in six moods: idle, happy, wave, worried, surprised and sleepy" width="100%">

Set shared defaults once for the whole app:

```jsx
import { MascoteProvider } from 'mascote-kit';

<MascoteProvider character="bip" color="#5B7CFA" variant="3d" locale="en">
  <App />
</MascoteProvider>
```

## Meet the team

Use the name under each figure as `character`, or `"random"` for a surprise. The `characters` export lists them all with their names, groups and colours, handy for a picker in your settings.

**Animals**
<img src="docs/animals.webp" alt="18 animals: miu, buksi, hopp, mano, pandi, rozi, huhu, kvak, rofi, totyi, ormi, leo, csimpi, koa, cini, csipi, zumi, okto" width="100%">

**Robots**
<img src="docs/robots.webp" alt="15 robots: volt, bip, kocka, turbi, talpi, orbi, csati, pixi, presszo, propi, lampi, csavi, radi, zeta, kupi" width="100%">

**Plants**
<img src="docs/plants.webp" alt="15 plants: pip, szuri, napi, tuli, rozsi, marga, bambu, feni, makki, luca, moni, suki, palmi, lavi, csengi" width="100%">

**Snacks**
<img src="docs/snacks.webp" alt="16 snacks: para, citro, avo, epi, dini, bana, almi, repa, fanki, pizzi, fagyi, burgi, kavi, susi, tojo, mufi" width="100%">

**Tales**
<img src="docs/tales.webp" alt="16 characters from tales: rexi, boo, pofi, uni, sarki, jeti, zorp, kuku, mago, csili, holdi, felho, trutyi, vampi, hoci, tuzi" width="100%">

## Works everywhere

| Where | Import | Also needed |
| --- | --- | --- |
| React, Next.js, Remix | `mascote-kit` | React 18 or newer |
| React Native, Expo | `mascote-kit` | `react-native-svg` |
| Node and other JavaScript runtimes | `mascote-kit/node` | nothing |
| HTML, Vue, Svelte, Angular | `mascote-kit/element` | nothing |

### React Native

```bash
npx expo install react-native-svg
```

<img src="docs/native.webp" alt="Two iPhone screens: a bunny points at the empty e-mail field, then is happy when both fields are filled in" width="100%">

The tag is the same. Two things are different:

- Put `peek` and `form` figures at the end of your screen, outside of the `ScrollView`, so they can cover it.
- Native fields have no names, so tell the figure where they are:

```jsx
import { Mascote, useMascoteField } from 'mascote-kit';

<TextInput {...useMascoteField('email', 'E-mail')} />
<Mascote mode="form" errors={errors} />
```

A complete app is in [`examples/expo`](examples/expo).

### Node

Draw a character as an SVG string for e-mails, avatars, social images or static pages:

```js
import { renderMascote } from 'mascote-kit/node';

const svg = renderMascote({ character: 'miu', variant: '3d', mood: 'wave', size: 240, animated: true });
```

The moving figures at the top of this page are made this way.

### Plain HTML, Vue, Svelte, Angular

```html
<script type="module">
  import 'mascote-kit/element';
</script>

<mascote-figure mode="peek" character="miu" variant="3d" frequency="often"></mascote-figure>
```

Settings are attributes in kebab-case, such as `bubble-color`. Lists and objects are best set as properties: `figure.errors = { email: true }`. Closing the figure fires a `dismiss` event.

## Settings

| Name | What it sets | Default |
| --- | --- | --- |
| `character` | One of the 80 characters, or `"random"` | `"miu"` |
| `color` | Body colour, any hex | the character's own |
| `accent` | Accent colour, any hex | the character's own |
| `variant` | `"2d"` or `"3d"` | `"2d"` |
| `mood` | `idle`, `happy`, `wave`, `worried`, `surprised`, `sleepy` | `"idle"` |
| `mode` | `"inline"` stands still, `"peek"` drops by, `"form"` points at errors | `"inline"` |
| `size` | Width and height in pixels | `120` |
| `messages` | List of texts and timed texts | greetings and cheers in `peek` |
| `message` | One fixed text, wins over `messages` | none |
| `locale` | Language of the built-in texts, `"en"` or `"hu"` | `"en"` |
| `enabled` | `false` hides it | `true` |
| `animated` | Breathing, blinking and hopping | `true` |
| `bubbleColor`, `bubbleTextColor` | Colours of the speech bubble | `"#161b33"`, `"#ffffff"` |
| `onDismiss` | Runs when the user closes the figure | none |
| **Peek** | | |
| `position` | `"left"`, `"center"` or `"right"` | `"right"` |
| `frequency` | `"rare"`, `"sometimes"`, `"often"` or minutes | `"sometimes"` |
| `delay` | Milliseconds before the first visit | `5000` |
| `duration` | Milliseconds a visit lasts, `0` stays until closed | `9000` |
| `bottomInset` | React Native: distance from the bottom, for a tab bar | `0` |
| **Form** | | |
| `errors` | Field errors by field name | none |
| `placement` | Web: `"auto"`, `"top"` or `"right"` of the field | `"auto"` |
| `scope` | React: ref of the form, when a page has several | whole page |
| **Web** | | |
| `follow` | The eyes follow the pointer, in 3D the whole figure turns | `false` |
| `zIndex` | React: stacking order of `peek` and `form` | `1000` |
| `className`, `style` | React: your own styling | none |

## Good manners

- **Accessible.** Every figure has a name for screen readers, texts are announced politely, and everything works from the keyboard.
- **Calm.** Nothing moves when the user prefers reduced motion.
- **Never in the way.** On the web the form figure lets clicks through to your fields, and one press sends it off.
- **Private.** No network requests, no storage, no tracking.
- **Light.** About 25 kB gzipped on the web, with all 80 characters, both looks and all texts.

## Development

```bash
npm install
npm run demo     # the playground
npm test
npm run check    # types, tests, build and package check
npm run images   # redraws the pictures of this page, needs Chrome
```

## License

[MIT](LICENSE) © [Ferenc Farkas](https://github.com/ferencfarkas09)
