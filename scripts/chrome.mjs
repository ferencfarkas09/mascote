// The few browser commands the image script needs, without a dependency.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PATHS = {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: 'google-chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
};
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function openChrome() {
  const profile = await mkdtemp(join(tmpdir(), 'mascote-'));
  const chrome = spawn(process.env.CHROME ?? PATHS[process.platform], ['--headless=new', '--hide-scrollbars', '--lang=en-US', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank']);
  const address = await new Promise((resolve, reject) => {
    let output = '';
    chrome.on('error', reject);
    chrome.stderr.on('data', (data) => {
      output += data;
      const match = /ws:\/\/[^\s]+/.exec(output);
      if (match) resolve(new URL(match[0]).host);
    });
  });

  async function open(width, height, scale = 2) {
    const target = await (await fetch(`http://${address}/json/new?about:blank`, { method: 'PUT' })).json();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve) => (socket.onopen = resolve));
    const waiting = new Map();
    let id = 0;
    socket.onmessage = ({ data }) => {
      const { id: answered, result, error } = JSON.parse(data);
      waiting.get(answered)?.[error ? 1 : 0](error ? new Error(error.message) : result);
      waiting.delete(answered);
    };
    const send = (method, params = {}) => new Promise((...callbacks) => {
      waiting.set(++id, callbacks);
      socket.send(JSON.stringify({ id, method, params }));
    });
    const run = async (code) => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
    await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    return {
      run,
      async show(url) {
        await send('Page.navigate', { url });
        await sleep(400);
        await run("while (document.readyState !== 'complete') await new Promise((r) => setTimeout(r, 50)); await document.fonts.ready;");
        await sleep(300);
      },
      async save(file, clip) {
        const format = file.endsWith('.png') ? 'png' : 'webp';
        const { data } = await send('Page.captureScreenshot', { format, ...(format === 'webp' && { quality: 90 }), ...(clip && { clip: { ...clip, scale: 1 }, captureBeyondViewport: true }) });
        await writeFile(file, Buffer.from(data, 'base64'));
      },
      close: () => socket.close(),
    };
  }

  return {
    open,
    async close() {
      chrome.kill('SIGKILL');
      await sleep(300);
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
