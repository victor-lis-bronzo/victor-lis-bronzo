/** A pixel canvas. One canvas pixel is one Minecraft pixel; files are written four times larger. */
import sharp from 'sharp';
import { asset } from './mojang.ts';

export const SCALE = 4;
export interface Picture { width: number; height: number; data: Buffer }

export async function load(source: Buffer | string): Promise<Picture> {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data };
}

const textures = new Map<string, Promise<Picture>>();
/** A game texture, for example block/dirt or item/redstone. */
export function texture(name: string): Promise<Picture> {
  if (!textures.has(name)) textures.set(name, asset(`textures/${name}.png`).then(load));
  return textures.get(name)!;
}

interface Glyph { width: number; pixels: [number, number][] }
const glyphs = new Map<string, Glyph>([[' ', { width: 3, pixels: [] }]]);
/** The game's own font, accents included. Call once before drawing text. */
export async function loadFont() {
  const { providers } = JSON.parse(String(await asset('font/include/default.json'))) as { providers: { type: string; file: string; ascent: number; chars: string[] }[] };
  for (const { type, file, ascent, chars } of providers) {
    if (type !== 'bitmap' || !/ascii|accented/.test(file)) continue;
    const sheet = await texture(file.replace('minecraft:', '').replace('.png', ''));
    const rows = chars.map((row) => [...row]);
    const [w, h] = [sheet.width / rows[0]!.length, sheet.height / rows.length];
    rows.forEach((row, r) => row.forEach((char, c) => {
      if (char === '\0' || glyphs.has(char)) return;
      const glyph: Glyph = { width: 0, pixels: [] };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!sheet.data[((r * h + y) * sheet.width + c * w + x) * 4 + 3]) continue;
        glyph.pixels.push([x, y + 7 - ascent]);
        glyph.width = Math.max(glyph.width, x + 1);
      }
      glyphs.set(char, glyph);
    }));
  }
}

export function textWidth(s: string): number {
  return [...s].reduce((n, char) => {
    const glyph = glyphs.get(char);
    if (!glyph) throw new Error(`The game's font has no "${char}" (in "${s}")`);
    return n + glyph.width + 1;
  }, -1);
}

export function wrap(s: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of s.split(' ')) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && textWidth(longer) <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Wraps into lines of similar length, so a paragraph never ends in one lonely word. */
export function balance(s: string, width: number): string[] {
  const { length } = wrap(s, width);
  let narrow = width;
  while (narrow > 20 && wrap(s, narrow - 1).length === length && Math.max(...wrap(s, narrow - 1).map(textWidth)) <= width) narrow--;
  return wrap(s, narrow);
}

const parse = (color: string) => [1, 3, 5, 7].map((i) => (i < color.length ? parseInt(color.slice(i, i + 2), 16) : 255));

export class Canvas implements Picture {
  data: Buffer;
  width: number;
  height: number;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
  }

  set(x: number, y: number, [r, g, b, a]: number[]) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || !a) return;
    const i = (y * this.width + x) * 4;
    const under = this.data[i + 3]! / 255;
    const over = a / 255;
    const alpha = over + under * (1 - over);
    [r, g, b].forEach((v, c) => { this.data[i + c] = Math.round((v! * over + this.data[i + c]! * under * (1 - over)) / alpha); });
    this.data[i + 3] = Math.round(alpha * 255);
  }

  /** Colors are #rrggbb or #rrggbbaa. */
  rect(x: number, y: number, w: number, h: number, color: string): this {
    const c = parse(color);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  draw(p: Picture, x: number, y: number, tint = '#ffffff'): this {
    const t = parse(tint);
    for (let j = 0; j < p.height; j++) for (let i = 0; i < p.width; i++) {
      const at = (j * p.width + i) * 4;
      this.set(x + i, y + j, [0, 1, 2, 3].map((c) => (p.data[at + c]! * t[c]!) / 255));
    }
    return this;
  }

  /** Draws a texture with each of its pixels enlarged. */
  enlarged(p: Picture, x: number, y: number, size: number): this {
    for (let j = 0; j < p.height * size; j++) for (let i = 0; i < p.width * size; i++) {
      const at = (Math.floor(j / size) * p.width + Math.floor(i / size)) * 4;
      this.set(x + i, y + j, [...p.data.subarray(at, at + 4)]);
    }
    return this;
  }

  /** Fills the canvas with a texture; the offset keeps neighbouring images seamless. */
  tile(p: Picture, dx = 0, dy = 0): this {
    for (let y = -(dy % p.height); y < this.height; y += p.height) for (let x = -(dx % p.width); x < this.width; x += p.width) this.draw(p, x, y);
    return this;
  }

  text(s: string, x: number, y: number, color: string, shadow = '', size = 1): this {
    if (shadow) this.text(s, x + size, y + size, shadow, '', size);
    for (const char of s) {
      const glyph = glyphs.get(char)!;
      for (const [a, b] of glyph.pixels) this.rect(x + a * size, y + b * size, size, size, color);
      x += (glyph.width + 1) * size;
    }
    return this;
  }

  centered(s: string, cx: number, y: number, color: string, shadow = '', size = 1): this {
    return this.text(s, Math.round(cx - (textWidth(s) * size) / 2), y, color, shadow, size);
  }

  /** The game's raised title. The gray side shows only below the letters: inside, it would close the notch that tells an R from an A. */
  title(s: string, x: number, y: number, size: number, depth = 3): this {
    for (let e = depth; e > 0; e--) this.text(s, x, y + e, '#0b0b0b', '', size);
    const side = new Canvas(textWidth(s) * size, 7 * size + depth);
    for (let e = depth - 1; e > 0; e--) side.text(s, 0, e, '#5a5a62', '', size);
    side.data.fill(0, 0, side.width * 7 * size * 4);
    this.draw(side, x, y);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]] as const) this.text(s, x + dx, y + dy, '#0b0b0b', '', size);
    return this.text(s, x, y, '#f2f2f5', '', size);
  }

  /** The gray window the game draws around inventories. */
  panel(x = 0, y = 0, w = this.width, h = this.height): this {
    return this.rect(x, y, w, h, '#000000').rect(x + 2, y + 2, w - 4, h - 4, '#c6c6c6')
      .rect(x + 2, y + 2, w - 4, 2, '#ffffff').rect(x + 2, y + 2, 2, h - 4, '#ffffff')
      .rect(x + 2, y + h - 4, w - 4, 2, '#555555').rect(x + w - 4, y + 2, 2, h - 4, '#555555');
  }

  slot(x: number, y: number, size: number): this {
    return this.rect(x, y, size, size, '#373737').rect(x + 1, y + 1, size - 1, size - 1, '#ffffff').rect(x + 1, y + 1, size - 2, size - 2, '#8b8b8b');
  }

  image(): sharp.Sharp {
    return sharp(this.data, { raw: { width: this.width, height: this.height, channels: 4 } }).resize(this.width * SCALE, this.height * SCALE, { kernel: 'nearest' });
  }
  png(): Promise<Buffer> {
    return this.image().png({ compressionLevel: 9 }).toBuffer();
  }
}
