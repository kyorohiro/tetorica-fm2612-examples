import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {root} from './runtime.mjs';

const dist = join(root, 'output/ym2612-coin/dist');
const expected = ['index.html', 'main.js', 'ym2612.js', 'generated/ym2612_wasm.js',
  'generated/ym2612_wasm.wasm', 'LICENSE', 'sources/LICENSE.tetorica'].sort();
const files = await readdir(dist, {recursive: true, withFileTypes: true});
assert.deepEqual(files.filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(dist.length + 1)).sort(), expected);

const requests = [];
const server = createServer(async (req, res) => {
  const file = req.url === '/coin/' ? 'index.html' : req.url.slice('/coin/'.length);
  if (!req.url.startsWith('/coin/') || !expected.includes(file)) return res.writeHead(404).end();
  requests.push(file);
  const type = file.endsWith('.wasm') ? 'application/wasm' : file.endsWith('.js') ? 'text/javascript' : 'text/html';
  res.writeHead(200, {'Content-Type': type}).end(await readFile(join(dist, file)));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.coinStarts = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        start.apply(this, args);
        const pcm = this.buffer.getChannelData(0);
        window.coinStarts.push({running: this.context.state, stereo: this.buffer.numberOfChannels,
          audible: pcm.some(value => Math.abs(value) > 0.001), finite: pcm.every(Number.isFinite)});
      };
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/coin/');
    const button = page.getByRole('button', {name: 'コインを鳴らす'});
    await button.click();
    await button.click();
    await page.waitForFunction(() => window.coinStarts.length === 2);
    for (const sound of await page.evaluate(() => window.coinStarts)) {
      assert.deepEqual(sound, {running: 'running', stereo: 2, audible: true, finite: true});
    }
    assert.deepEqual(errors, []);
    assert.equal(requests.filter(file => file.endsWith('.wasm')).length, 1);
    console.log('Verified 7 distribution files, one YM2612 WASM load and two audible stereo buffers.');
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
