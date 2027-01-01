# Changelog

## 1.2.1

- A second way to support Mascote, on Revolut: `npm fund`, the README and the website show it

## 1.2.0

- 104 new characters, 184 in all: 16 more animals, and six new groups with sea, jobs, things, play, wheels and seasons
- German next to English and Hungarian, and `registerLocale` for any other language
- `messages` takes a list per language
- Figures as plain data: `registerCharacter` takes JSON files, `parseCharacter` cleans SVG and pictures, `readCharacterFile` reads uploads, `toCharacterFile` hands out the built-in ones
- `mascote-kit/ai` draws figures and writes texts with Claude, ChatGPT, Gemini or any compatible service
- `npx mascote-kit` does the same from the command line, and checks files

## 1.1.0

- `registerCharacter` brings your own drawing to `<Mascote>`, `renderMascote` and `<mascote-figure>`

## 1.0.0

First release.

- 80 characters in 5 groups, each in 2D and 3D, with 6 moods and any two colours
- `<Mascote>` for React and React Native with three modes: `inline`, `peek` and `form`
- Texts bound to a time of day or to days of the week, with ready-made packs in English and Hungarian
- `renderMascote` for Node and `<mascote-figure>` for plain HTML, Vue, Svelte and Angular
