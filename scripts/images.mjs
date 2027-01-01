// Draws the pictures of the README from the built package: `npm run build && npm run images`.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { characters, parseCharacter, registerCharacter, renderMascote } from '../dist/node.js';
import { openChrome, sleep } from './chrome.mjs';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const only = process.argv.slice(2);
let count = 0;
const figure = (character, width, options = {}) =>
  `<div style="width:${width}px;flex:none">${renderMascote({ character, variant: '3d', size: width, idPrefix: `f${count++}`, ...options })}</div>`;

const page = (width, body, style = '') => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap">
<style>*{box-sizing:border-box;margin:0}body{width:${width}px;color:#161b33;font-family:Figtree,sans-serif}svg{display:block}
#sheet{border-radius:36px;overflow:hidden;position:relative}h1,h2,b{font-family:'Bricolage Grotesque';font-weight:800;letter-spacing:-.02em}code{font:500 16px 'JetBrains Mono';font-variant-ligatures:none}
.row{display:flex;align-items:flex-end;justify-content:center}${style}</style><div id="sheet">${body}</div>`;

const hero = () => page(1280, `
<div style="position:absolute;inset:auto 0 0;height:250px;background:#3044ba"></div><div style="position:absolute;inset:auto 0 0;height:104px;background:#24338f"></div>
<div style="position:absolute;left:64px;right:64px;top:44px;display:flex;align-items:flex-end;justify-content:space-between">
<h1 style="font-size:176px;line-height:.86;letter-spacing:-.055em">Mascote</h1>
<div style="width:400px"><p style="font-size:27px;font-weight:600;line-height:1.3;margin-bottom:18px">184 little characters that greet, cheer and point at the field you missed.</p>
<code style="display:inline-block;background:#161b33;border-radius:14px;padding:12px 20px;font-size:21px">npm install mascote-kit</code></div></div>
<div class="row" style="position:absolute;inset:auto 20px 214px">${[['napi', 146, 'happy'], ['buszi', 142, 'idle'], ['fagyi', 146, 'happy'], ['suni', 138, 'idle'], ['bip', 140, 'wave'], ['szuri', 146, 'wave'], ['rozi', 142, 'idle'], ['foci', 136, 'happy'], ['para', 132, 'wave']]
    .map(([id, width, mood]) => `<div style="margin:0 -2px">${figure(id, width, { mood })}</div>`).join('')}</div>
<div class="row" style="position:absolute;inset:auto 26px 16px">${[['burgi', 172, 'happy'], ['rexi', 214, 'wave'], ['pandi', 182, 'idle'], ['miu', 226, 'wave'], ['turbi', 202, 'happy'], ['hopp', 210, 'surprised'], ['sefi', 182, 'happy']]
    .map(([id, width, mood]) => `<div style="margin:0 -11px">${figure(id, width, { mood })}</div>`).join('')}</div>`, '#sheet{height:640px;background:#3a50cf;color:#fff;border-radius:0}');

const POSES = ['wave', 'idle', 'happy', 'idle', 'surprised', 'idle'];
const group = (id, columns, tint) => () => {
  const width = Math.min(168, Math.floor(1200 / columns) - 14);
  return page(1280, `<div style="display:grid;grid-template-columns:repeat(${columns},1fr);gap:26px 0;padding:40px">${characters.filter((item) => item.group === id)
    .map((item, index) => `<div style="display:flex;flex-direction:column;align-items:center">${figure(item.id, width, { mood: POSES[index % 6] })}<b style="font-size:23px;margin-top:4px">${item.name}</b><code>${item.id}</code></div>`).join('')}</div>`, `#sheet{background:${tint}}`);
};

const strip = (items, tint) => page(1280, `<div class="row" style="padding:36px 30px 32px;justify-content:space-evenly">${items}</div>`, `#sheet{background:${tint}}`);
const labelled = (picture, label) => `<div style="display:flex;flex-direction:column;align-items:center;gap:8px">${picture}<code>${label}</code></div>`;

const SHEETS = {
  'hero.png': hero,
  'animals.webp': group('animals', 7, '#ffe4d6'),
  'sea.webp': group('sea', 5, '#d3eef5'),
  'plants.webp': group('plants', 5, '#dff1df'),
  'snacks.webp': group('snacks', 8, '#ffeec9'),
  'crew.webp': group('crew', 5, '#fbe3ea'),
  'tales.webp': group('tales', 8, '#eae1fb'),
  'robots.webp': group('robots', 5, '#dfe6fb'),
  'things.webp': group('things', 8, '#f1e8dc'),
  'play.webp': group('play', 7, '#e1f3e4'),
  'wheels.webp': group('wheels', 6, '#e6ecfa'),
  'seasons.webp': group('seasons', 8, '#dcebfa'),
  'variants.webp': () => page(1280, `<div style="display:flex">${['2d', '3d'].map((variant, side) =>
    `<div style="flex:1;padding:34px 24px 30px;text-align:center;background:${side ? '#f9c8ae' : '#ffe0cf'}"><div class="row">${['rozi', 'volt', 'para'].map((id) => figure(id, 190, { variant, mood: 'wave' })).join('')}</div><code style="font-size:20px">variant="${variant}"</code></div>`).join('')}</div>`),
  'own.webp': async () => {
    const read = (name) => readFile(new URL(`../examples/figures/${name}`, import.meta.url), 'utf8');
    registerCharacter(parseCharacter(await read('teapot.json')));
    registerCharacter(parseCharacter(await read('bear.svg'), { name: 'Bear' }));
    registerCharacter(parseCharacter(await read('logo.svg'), { name: 'Logo', color: '#5b7cfa', face: { x: 100, y: 102, scale: 1.1 } }));
    return page(1280, `<div style="display:flex">${[['kanna', 'teapot.json', '#ece5fd'], ['bear', 'bear.svg', '#ddd2f9'], ['logo', 'logo.svg, with a face', '#ece5fd']].map(([id, label, tint]) =>
      `<div style="flex:1;padding:34px 10px 30px;text-align:center;background:${tint}"><div class="row">${['happy', 'worried'].map((mood) => figure(id, 200, { mood })).join('')}</div><code style="font-size:20px">${label}</code></div>`).join('')}</div>`);
  },
  'moods.webp': () => strip(['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'].map((mood) => labelled(figure('rexi', 184, { mood }), mood)).join(''), '#d8f0ea'),
  'colors.webp': () => strip([['#FF8A4C', '#F9597A'], ['#5B7CFA', '#FFC83D'], ['#2BB3A3', '#FF7A59'], ['#8E4FD0', '#FFB3DA'], ['#252B4A', '#7FE0C3'], ['#F7A8C4', '#7C4DFF']]
    .map(([color, accent]) => labelled(figure('bip', 184, { color, accent, mood: 'happy' }), color)).join(''), '#eef1fb'),
};

/** Scenes photographed in the running demo. */
const SCENES = {
  'form.webp': [1120, 900, '.rose', "document.querySelector('.rose .primary').click()"],
  'messages.webp': [1120, 900, '.sun', ''],
  'peek.webp': [1120, 540, null, "document.querySelector('.mint').scrollIntoView({ block: 'end' }); document.querySelector('.mint .primary').click()"],
};

const wanted = (name) => !only.length || only.some((part) => name.includes(part));
await mkdir(`${docs}live`, { recursive: true });
if (wanted('live')) {
  for (const [character, mood] of [['miu', 'wave'], ['bip', 'happy'], ['napi', 'happy'], ['fagyi', 'wave'], ['rexi', 'wave'], ['kavi', 'happy']]) {
    await writeFile(`${docs}live/${character}.svg`, renderMascote({ character, mood, variant: '3d', size: 160, animated: true }));
  }
}

const chrome = await openChrome();
let server;
try {
  await Promise.all(Object.entries(SHEETS).filter(([name]) => wanted(name)).map(async ([name, make]) => {
    const tab = await chrome.open(1280, 640, name === 'hero.png' ? 1.5 : 2);
    await tab.show(`data:text/html;base64,${Buffer.from(await make()).toString('base64')}`);
    const height = await tab.run("return Math.ceil(document.getElementById('sheet').getBoundingClientRect().height)");
    await tab.save(docs + name, { x: 0, y: 0, width: 1280, height });
    tab.close();
  }));

  const scenes = Object.entries(SCENES).filter(([name]) => wanted(name));
  if (scenes.length) {
    server = await createServer({ configFile: fileURLToPath(new URL('../demo/vite.config.ts', import.meta.url)), server: { port: 5190 }, logLevel: 'error' });
    await server.listen();
  }
  for (const [name, [width, height, section, act]] of scenes) {
    const tab = await chrome.open(width, height);
    await tab.show(server.resolvedUrls.local[0]);
    await tab.run(`document.querySelector('.top button').click(); document.head.insertAdjacentHTML('beforeend', '<style>.top, .pitch { display: none !important } .rose { justify-content: center } .rose form { flex: 0 1 660px }</style>'); await new Promise((r) => setTimeout(r, 400)); ${act}`);
    await sleep(1_400);
    const clip = section && (await tab.run(`const box = document.querySelector('${section}').getBoundingClientRect(); return { x: 0, y: Math.ceil(box.top + scrollY) + 1, width: ${width}, height: Math.floor(Math.min(box.height, 860)) - 2 };`));
    await tab.save(docs + name, clip || undefined);
    tab.close();
  }
} finally {
  await server?.close();
  await chrome.close();
}
process.exit(0);
