/** Draws the LinkedIn cover (1584x396) in the profile's style. Run: npm run linkedin -- <folder> */
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Canvas, load, loadFont, textWidth, texture } from './canvas.ts';

if (!process.argv[2]) throw new Error('Say where to save: npm run linkedin -- <folder>');
const out = resolve(process.argv[2]);
const [W, H] = [396, 99];
/** What LinkedIn's round photo covers on a computer, in canvas pixels. Nothing important goes here. */
const PHOTO = { right: 90, top: 58 };
const icon = (name: string) => load(new URL(`icons/${name}.png`, import.meta.url).pathname);

await loadFont();

/** Raised letters. The gray side shows only below them: inside, it would close the notch that tells an R from an A. */
function title(c: Canvas, s: string, x: number, y: number, size: number, depth = 3) {
  for (let e = depth; e > 0; e--) c.text(s, x, y + e, '#0b0b0b', '', size);
  const side = new Canvas(textWidth(s) * size, 7 * size + depth);
  for (let e = depth - 1; e > 0; e--) side.text(s, 0, e, '#5a5a62', '', size);
  side.data.fill(0, 0, side.width * 7 * size * 4);
  c.draw(side, x, y);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]] as const) c.text(s, x + dx, y + dy, '#0b0b0b', '', size);
  c.text(s, x, y, '#f2f2f5', '', size);
}

/** The README's sunset, with the tools in the game's hotbar. */
async function landscape(): Promise<Canvas> {
  const c = new Canvas(W, H);
  ['#0f1a3c', '#16244d', '#20305f', '#2f3d70', '#474a80', '#6b578a', '#97648a', '#c67681', '#e8926f', '#f7b267'].forEach((color, i) => c.rect(0, i * 9, W, i === 9 ? H : 9, color));
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) c.rect(Math.floor(random() * W), Math.floor(random() * 42), 1, 1, '#ffffffb0');
  for (const [x, y, w] of [[8, 16, 34], [20, 20, 28], [352, 6, 36], [366, 10, 30]] as const) c.rect(x, y, w, 4, '#ffffff3d');
  for (let x = 0; x < 50; x++) c.rect(x * 8, 66 + Math.round(Math.sin(x * 0.4) * 1.3 + Math.sin(x * 0.19 + 1) * 1.6) * 4, 8, 60, '#4b3f63');
  const [grass, dirt, log, leaves, poppy, dandelion] = await Promise.all(['grass_block_side', 'dirt', 'oak_log', 'oak_leaves', 'poppy', 'dandelion'].map((n) => texture(`block/${n}`)));
  const top = (x: number) => (x >= 22 ? 67 : 83);
  for (const [dx, dy] of [[-2, 2], [-1, 2], [0, 2], [1, 2], [-1, 3], [0, 3], [1, 3]] as const) c.rect((23 + dx) * 16, 67 - dy * 16, 16, 16, '#25491a').draw(leaves!, (23 + dx) * 16, 67 - dy * 16, '#59ae30');
  c.draw(log!, 23 * 16, 51);
  for (let x = 0; x < 25; x++) { c.draw(grass!, x * 16, top(x)); for (let y = top(x) + 16; y < H; y += 16) c.draw(dirt!, x * 16, y); }
  c.draw(poppy!, 6 * 16, 67).draw(dandelion!, 7 * 16, 67);

  const name = 'VICTOR LIS BRONZO';
  title(c, name, Math.round((W - textWidth(name) * 3) / 2), 5, 3);
  c.centered('Back-end Developer | IoT', W / 2, 32, '#ffffff', '#2a2a2a', 2);
  // The game's hotbar, with slots large enough for the README's tool icons.
  const tools = ['nodedotjs', 'typescript', 'nestjs', 'postgresql', 'redis', 'docker', 'mqtt', 'python'];
  const [SLOT, y] = [27, 63];
  const x = 137;
  c.rect(x - 1, y - 1, tools.length * SLOT + 3, SLOT + 3, '#000000').rect(x, y, tools.length * SLOT + 1, SLOT + 1, '#8b8b8b');
  for (const [i, tool] of tools.entries()) c.rect(x + 1 + i * SLOT, y + 1, SLOT - 1, SLOT - 1, '#2b2b30').draw(await icon(tool), x + 3 + i * SLOT, y + 3);
  return c;
}

/** The composition of the 2024 cover: stack on the left, name on the right, purple edge. */
async function wall(): Promise<Canvas> {
  const c = new Canvas(W, H).tile(await texture('block/deepslate_tiles')).rect(0, 0, W, H, '#0f111eb8');
  const amethyst = await texture('block/amethyst_block');
  for (let y = 0; y < H; y += 16) c.draw(amethyst, 0, y);
  c.rect(16, 0, 2, H, '#000000');
  // On a phone the photo reaches higher, so the stack ends above the middle.
  c.text('TECH STACK', 28, 7, '#ffff55', '#3f3f15', 2);
  c.text('Node.js, TypeScript, PostgreSQL', 28, 25, '#ffffff', '#2a2a2a').text('Docker, CI/CD, IoT (MQTT)', 28, 36, '#ffffff', '#2a2a2a');
  const right = (s: string, size: number) => W - 14 - textWidth(s) * size;
  title(c, 'VICTOR', right('VICTOR', 3), 8, 3);
  c.text('LIS BRONZO', right('LIS BRONZO', 2), 38, '#ff7bff', '#3f1e3f', 2);
  c.text('Back-end Developer', right('Back-end Developer', 2), 70, '#ffffff', '#2a2a2a', 2);
  return c;
}

await mkdir(out, { recursive: true });
for (const [name, draw] of Object.entries({ landscape, wall })) await writeFile(`${out}/linkedin-${name}.png`, await (await draw()).png());
console.log(`Covers in ${out}. Keep ${PHOTO.right}x${H - PHOTO.top} free at the bottom left.`);
