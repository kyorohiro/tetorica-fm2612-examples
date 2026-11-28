import {Ym2612} from 'tetorica-fm2612/ym2612.js';
import createYmfm from 'tetorica-fm2612/generated/ym2612_wasm.js';

// CH1, algorithm 4: two modulator/carrier pairs. TL 0 is loudest.
const voice = {algorithm: 4, feedback: 2, multiple: [2, 1, 3, 1], level: [32, 12, 40, 18]};
const phrase = [
  {block: 5, fnum: 514, seconds: 0.060},
  {block: 5, fnum: 772, seconds: 0.145},
];

async function renderCoin(context) {
  const chip = await Ym2612.create({moduleFactory: createYmfm});
  try {
    const write = (address, value) => chip.writeRegister(address, value);
    write(0xb0, (voice.feedback << 3) | voice.algorithm);
    write(0xb4, 0xc0); // Both speakers.
    for (const [op, offset] of [0, 8, 4, 12].entries()) {
      write(0x30 + offset, voice.multiple[op]);
      write(0x40 + offset, voice.level[op]);
      write(0x50 + offset, 31);   // Attack
      write(0x60 + offset, 12);   // Decay
      write(0x70 + offset, 5);    // Sustain rate
      write(0x80 + offset, 0x59); // Sustain level and release rate
    }
    const rate = chip.sampleRate();
    const chunks = [];
    for (const {block, fnum, seconds} of phrase) {
      write(0xa4, (block << 3) | (fnum >> 8));
      write(0xa0, fnum & 255);
      write(0x28, 0xf0);
      chunks.push(chip.generateStereo(Math.round(seconds * rate)));
      write(0x28, 0);
      chunks.push(chip.generateStereo(Math.round(0.008 * rate)));
    }
    chunks.push(chip.generateStereo(Math.round(0.22 * rate)));
    const buffer = context.createBuffer(2, chunks.reduce((sum, ch) => sum + ch.left.length, 0), rate);
    let offset = 0;
    for (const {left, right} of chunks) {
      buffer.copyToChannel(left, 0, offset);
      buffer.copyToChannel(right, 1, offset);
      offset += left.length;
    }
    return buffer;
  } finally {
    chip.dispose();
  }
}

let context;
let coin;
document.querySelector('button').addEventListener('click', async () => {
  const errorMessage = document.querySelector('[role=alert]');
  try {
    context ??= new AudioContext();
    await context.resume();
    coin ??= renderCoin(context);
    const source = context.createBufferSource();
    source.buffer = await coin;
    source.connect(context.destination);
    source.start();
    errorMessage.hidden = true;
  } catch (error) {
    coin = undefined;
    errorMessage.textContent = '再生できませんでした。' + error.message;
    errorMessage.hidden = false;
  }
});
