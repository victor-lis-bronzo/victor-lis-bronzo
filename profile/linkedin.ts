/** Draws the LinkedIn cover (1584x396) in the profile's style. Run: npm run linkedin -- <folder> */
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Canvas, load, loadFont, textWidth, texture } from './canvas.ts';

if (!process.argv[2]) throw new Error('Say where to save: npm run linkedin -- <folder>');
const out = resolve(process.argv[2]);
const [W, H] = [396, 99];
/**
 * LinkedIn's round photo with its white border, in canvas pixels, measured on the owner's profile. It sits at x 52, but
 * LinkedIn stretches the cover and moves it about 0.7 to the left, so the drawing is moved to the right to match.
 * Another layout shows the photo smaller and lower (48, 96.5, radius 36), and phones show it larger.
 */
const PHOTO = { x: 52.5, y: 91, radius: 40 };
const icon = (name: string) => load(new URL(`icons/${name}.png`, import.meta.url).pathname);

await loadFont();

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
  c.title(name, Math.round((W - textWidth(name) * 3) / 2), 5, 3);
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
  // A ring around the photo. Solid inside, so a layout with a smaller photo shows a thicker ring instead of a gap.
  const stone = new Canvas(W, H).tile(amethyst);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const outside = Math.hypot(x + 0.5 - PHOTO.x, y + 0.5 - PHOTO.y) - PHOTO.radius;
    if (outside > 6) continue;
    const at = (y * W + x) * 4;
    c.set(x, y, outside > 4.8 ? [0, 0, 0, 255] : [...stone.data.subarray(at, at + 4)]);
    if (outside > 3.6 && outside <= 4.8) c.set(x, y, [255, 255, 255, 90]);
  }
  // The stack stays above the ring.
  c.text('TECH STACK', 28, 5, '#ffff55', '#3f3f15', 2);
  c.text('Node.js, TypeScript, PostgreSQL', 28, 22, '#ffffff', '#2a2a2a').text('Docker, CI/CD, IoT (MQTT)', 28, 32, '#ffffff', '#2a2a2a');
  const right = (s: string, size: number) => W - 14 - textWidth(s) * size;
  c.title('VICTOR', right('VICTOR', 3), 8, 3);
  c.text('LIS BRONZO', right('LIS BRONZO', 2), 38, '#ff7bff', '#3f1e3f', 2);
  c.text('Back-end Developer', right('Back-end Developer', 2), 70, '#ffffff', '#2a2a2a', 2);
  return c;
}

await mkdir(out, { recursive: true });
for (const [name, draw] of Object.entries({ landscape, wall })) await writeFile(`${out}/linkedin-${name}.png`, await (await draw()).png());
console.log(`Covers in ${out}`);
