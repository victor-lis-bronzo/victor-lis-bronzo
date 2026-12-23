/**
 * Redraws a logo as a Minecraft-like item: npm run icon -- <simple-icons slug> [#color] [#fill for enclosed holes]
 * The result is a plain 22x22 PNG in profile/icons, meant to be touched up by hand when a logo needs it.
 */
import sharp from 'sharp';

const [slug, color = '', hole = ''] = process.argv.slice(2);
if (!slug) throw new Error('Usage: npm run icon -- <simple-icons slug> [#color] [#hole]');
const response = await fetch(`https://cdn.jsdelivr.net/npm/simple-icons@15/icons/${slug}.svg`);
if (!response.ok) throw new Error(`simple-icons has no "${slug}"`);

const SIZE = 22;
const INNER = 20; // one pixel is left on each side for the outline
const svg = (await response.text()).replace('<svg', `<svg width="${INNER * 8}" height="${INNER * 8}"`);
const { data } = await sharp(Buffer.from(svg)).resize(INNER, INNER, { kernel: 'cubic' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < INNER && y < INNER && data[(y * INNER + x) * 4 + 3]! > 118;

// Whatever the outside cannot reach is a hole in the logo, such as the letters in TypeScript's.
// The flood keeps one pixel away from the logo, so it cannot leak through thin gaps in an outline.
const near = (x: number, y: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => filled(x + i, y + j)));
const reached = new Set<string>();
const queue: [number, number][] = [[-2, -2]];
for (const [x, y] of queue) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][]) {
  if (a < -2 || b < -2 || a > INNER + 1 || b > INNER + 1 || near(a, b) || reached.has(`${a},${b}`)) continue;
  reached.add(`${a},${b}`);
  queue.push([a, b]);
}
const outside = { has: (x: number, y: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => reached.has(`${x + i},${y + j}`))) };
const body = (x: number, y: number) => filled(x, y) || (!!hole && !outside.has(x, y) && x >= 0 && y >= 0 && x < INNER && y < INNER);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const shade = (c: number[], f: number) => c.map((v) => Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f));

const base = rgb(color || '#c6c6c6');
const out = Buffer.alloc(SIZE * SIZE * 4);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
  const [a, b] = [x - 1, y - 1];
  let c: number[] | undefined;
  if (filled(a, b)) {
    // Light comes from the top left, as on the game's items.
    if (!body(a - 1, b) || !body(a, b - 1)) c = shade(base, 1.38);
    else if (!body(a + 1, b) || !body(a, b + 1)) c = shade(base, 0.7);
    else c = base;
  } else if (body(a, b)) c = rgb(hole);
  else if (body(a - 1, b) || body(a + 1, b) || body(a, b - 1) || body(a, b + 1)) c = shade(base, 0.28);
  if (c) out.set([...c, 255], (y * SIZE + x) * 4);
}
await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png().toFile(`profile/icons/${slug}.png`);
console.log(`profile/icons/${slug}.png`);
