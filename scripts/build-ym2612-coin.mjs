import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {root} from './runtime.mjs';

const source = join(root, 'examples/embedding/13-ym2612-coin/web');
const runtime = join(root, 'node_modules/tetorica-fm2612');
const dist = join(root, 'output/ym2612-coin/dist');
await rm(dist, {recursive: true, force: true});
await mkdir(dist, {recursive: true});
const html = await readFile(join(source, 'index.html'), 'utf8');
await writeFile(join(dist, 'index.html'), html.replace('../../../../vendor/tetorica-fm2612/', './'));
await cp(join(source, 'main.js'), join(dist, 'main.js'));
for (const name of ['ym2612.js', 'generated/ym2612_wasm.js', 'generated/ym2612_wasm.wasm',
  'LICENSE', 'sources/LICENSE.tetorica']) {
  await cp(join(runtime, name), join(dist, name));
}
console.log(dist);
