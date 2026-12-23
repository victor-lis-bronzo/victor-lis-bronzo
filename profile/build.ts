/** Draws every image of the profile and writes README.md from profile.json. Run: npm run build */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { Canvas, SCALE, balance, load, loadFont, textWidth, texture, wrap, type Picture } from './canvas.ts';

const root = new URL('../', import.meta.url);
const path = (name: string) => new URL(name, root);
const profile = JSON.parse(await readFile(path('profile/profile.json'), 'utf8'));
const user = 'victor-lis-bronzo';
const OUT = 'assets/minecraft';
const WIDTH = 420; // every full row; tiles divide it exactly: 210, 140, 105

await loadFont();

// Kept in memory until everything is drawn, so a build that fails leaves the current images alone.
const files = new Map<string, Buffer | string>();
const save = async (name: string, data: Buffer | string) => void files.set(name, data);
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const image = (name: string, alt: string, width = '100%') => `<img src="./${OUT}/${name}" width="${width}" align="top" alt="${escape(alt)}">`;
const link = (href: string, inner: string) => `<a href="${escape(href)}">${inner}</a>`;
const details = (summary: string, inner: string) => `<details>\n<summary>${summary}</summary>\n\n${inner}\n\n</details>`;
/** Stops the build rather than letting text run over its frame. */
function fits(s: string, width: number, where: string): string {
  if (textWidth(s) > width) throw new Error(`"${s}" is too long for ${where}: ${textWidth(s)} of ${width} pixels. Shorten it in profile.json.`);
  return s;
}

async function header(): Promise<string> {
  const H = 206;
  const sky = new Canvas(WIDTH, H);
  ['#0f1a3c', '#16244d', '#20305f', '#2f3d70', '#474a80', '#6b578a', '#97648a', '#c67681', '#e8926f', '#f7b267'].forEach((c, i) => sky.rect(0, i * 16, WIDTH, i === 9 ? H : 16, c));
  sky.rect(334, 98, 48, 48, '#ffd98055').rect(338, 102, 40, 40, '#ffe9a8');
  for (let x = 0; x < 27; x++) sky.rect(x * 16, 125 + Math.round(Math.sin(x * 0.55) * 1.3 + Math.sin(x * 0.23 + 1) * 1.6) * 8, 16, 100, '#4b3f63');

  const land = new Canvas(WIDTH, H);
  const block = Object.fromEntries(await Promise.all(['grass_block_side', 'dirt', 'stone', 'coal_ore', 'iron_ore', 'gold_ore', 'redstone_ore', 'diamond_ore', 'oak_log', 'oak_leaves', 'poppy', 'dandelion'].map(async (n) => [n, await texture(`block/${n}`)]))) as Record<string, Picture>;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const top = [10, 10, 10, 9, 9, 9, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 8, 8, 9, 9, 9];
  for (const [c, crown] of [[4, 3], [24, 3]] as const) {
    const ground = top[c]!;
    for (let j = 1; j <= crown; j++) land.draw(block.oak_log!, c * 16, (ground - j) * 16);
    for (const [dx, dy] of [[-2, 3], [-1, 3], [0, 3], [1, 3], [2, 3], [-1, 4], [0, 4], [1, 4]] as const) {
      land.rect((c + dx) * 16, (ground - dy) * 16, 16, 16, '#25491a').draw(block.oak_leaves!, (c + dx) * 16, (ground - dy) * 16, '#59ae30');
    }
  }
  top.forEach((from, x) => {
    for (let y = from; y < 13; y++) {
      const r = random();
      const ore = r < 0.1 ? 'coal_ore' : r < 0.18 ? 'iron_ore' : r < 0.24 ? 'gold_ore' : r < 0.29 ? 'redstone_ore' : r < 0.36 ? 'diamond_ore' : 'stone';
      land.draw(block[y === from ? 'grass_block_side' : y === from + 1 ? 'dirt' : ore]!, x * 16, y * 16);
    }
  });
  for (const [x, flower] of [[0, 'poppy'], [7, 'dandelion'], [17, 'poppy'], [20, 'dandelion']] as const) land.draw(block[flower]!, x * 16, (top[x]! - 1) * 16);

  const name = profile.name.toUpperCase();
  const size = Math.floor(392 / textWidth(name));
  const x = Math.round((WIDTH - textWidth(name) * size) / 2);
  for (let e = 5; e > 0; e--) land.text(name, x, 26 + e, e === 5 ? '#0b0b0b' : '#3c3c42', '', size);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]] as const) land.text(name, x + dx, 26 + dy, '#0b0b0b', '', size);
  land.text(name, x, 26, '#f2f2f5', '', size);
  land.centered(profile.role, WIDTH / 2, 84, '#ffffff', '#2a2a2a', 2).centered(profile.tagline, WIDTH / 2, 106, '#ffffff', '#2a2a2a');

  const splash = new Canvas(textWidth(profile.splash) + 2, 11).text(profile.splash, 0, 0, '#ffff55', '#3f3f15');
  const embed = async (c: Canvas, attributes: string) => `<image width="${c.width}" height="${c.height}" ${attributes} href="data:image/png;base64,${(await c.png()).toString('base64')}"/>`;
  let stars = '';
  for (let i = 0; i < 44; i++) stars += `<rect class="star" x="${Math.floor(random() * WIDTH)}" y="${Math.floor(random() * 76)}" width="2" height="2" style="animation-delay:-${(random() * 6).toFixed(1)}s"/>`;
  const clouds = [[20, 14, 62], [48, 20, 36], [300, 12, 74], [320, 18, 30], [170, 74, 54]].map(([cx, cy, w]) => `<path d="M${cx} ${cy}h${w}v6h-${w}zM${cx! - 520} ${cy}h${w}v6h-${w}z"/>`).join('');
  await save('header.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * 2}" height="${H * 2}" viewBox="0 0 ${WIDTH} ${H}">
<style>image{image-rendering:pixelated}.star{fill:#fff;animation:twinkle 6s steps(3) infinite}.clouds{fill:#fff;opacity:.24;animation:drift 90s linear infinite}.splash{animation:pulse 1s ease-in-out infinite alternate}@keyframes twinkle{0%,100%{opacity:.8}50%{opacity:.15}}@keyframes drift{to{transform:translateX(520px)}}@keyframes pulse{to{transform:scale(1.07)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${await embed(sky, '')}${stars}<g class="clouds">${clouds}</g>${await embed(land, '')}
<g transform="translate(362 71) rotate(-10)"><g class="splash">${await embed(splash, `x="${-Math.round(splash.width / 2)}" y="-5"`)}</g></g>
<path d="M0 0h${WIDTH}v${H}h-${WIDTH}zM2 2v${H - 4}h${WIDTH - 4}v-${H - 4}z" fill="#000" fill-rule="evenodd"/></svg>\n`);
  return image('header.svg', `${profile.name}, ${profile.role}. ${profile.tagline}. ${profile.splash}`);
}

/** GitHub makes every line at least 24px tall. On a phone that is 30 of our pixels: a shorter image would leave a gap below it. */
const ROW_MIN = 30;

/** Rounded down, so a row never adds up to more than 100% and wraps. */
const share = (pixels: number) => `${Math.floor((pixels / WIDTH) * 100_000) / 1000}%`;

/**
 * An open book in the album's style. Each page has a small framed picture, a title with its label, and short
 * paragraphs or question and answer pairs. Drawn narrower than the other rows, so its text comes out larger.
 */
async function about(): Promise<string> {
  const pages = profile.about.pages as { title: string; label: string; text: (string | [ask: string, answer: string])[]; photo?: string; item?: string }[];
  const [W, FRAME, TOP, WIDE] = [380, 24, 14, 160];
  const TEXT = TOP + FRAME + 10;
  const MIDDLE = W / 2;
  // Lay the text out first: the taller page sets the height of the book.
  const columns = pages.map((page) => {
    let y = TEXT;
    const lines: { line: string; y: number; color: string }[] = [];
    for (const part of page.text) {
      const pair = Array.isArray(part);
      const parts = pair ? part.map((line) => fits(line, WIDE, 'a book page')) : balance(part, WIDE);
      parts.forEach((line, k) => { lines.push({ line, y, color: pair && k === 0 ? '#9a6a3a' : '#1c1208' }); y += pair ? 11 : 13; });
      y += 7;
    }
    return { lines, bottom: lines.at(-1)!.y + 8 };
  });
  const H = Math.max(...columns.map(({ bottom }) => bottom)) + 14;
  const c = new Canvas(W, H).rect(0, 0, W, H, '#2a1208').rect(2, 2, W - 4, H - 4, '#5a2d16').rect(2, 2, W - 4, 2, '#7d4424').rect(2, H - 4, W - 4, 2, '#3d1c0c').rect(6, 6, W - 12, H - 12, '#fdf6e3');
  ['#d2c096', '#e0d0a8', '#ebdfbf', '#f5ebd2'].forEach((shade, k) => c.rect(MIDDLE - 2 - k * 2, 6, 2, H - 12, shade).rect(MIDDLE + k * 2, 6, 2, H - 12, shade));

  const photos: sharp.OverlayOptions[] = [];
  for (const [i, page] of pages.entries()) {
    const x = i ? MIDDLE + 16 : 17;
    c.rect(x, TOP, FRAME, FRAME, '#cdbb90').rect(x + 1, TOP + 1, FRAME - 2, FRAME - 2, page.photo ? '#ffffff' : '#e9dcb8');
    for (const [a, b] of [[x - 1, TOP - 1], [x + FRAME - 3, TOP - 1], [x - 1, TOP + FRAME - 3], [x + FRAME - 3, TOP + FRAME - 3]] as const) c.rect(a, b, 4, 4, '#7a4a26');
    if (page.item) c.draw(await texture(`item/${page.item}`), x + 4, TOP + 4);
    if (page.photo) photos.push({ input: await sharp(await readFile(path(`profile/${page.photo}`))).resize((FRAME - 4) * SCALE, (FRAME - 4) * SCALE).toBuffer(), left: (x + 2) * SCALE, top: (TOP + 2) * SCALE });
    const beside = x + FRAME + 8;
    c.text(fits(page.title, WIDE - FRAME - 8, 'a book page'), beside, TOP + 2, '#7a2a1a').text(fits(page.label, WIDE - FRAME - 8, 'a book page'), beside, TOP + 14, '#8d7a50');
    for (const { line, y, color } of columns[i]!.lines) c.text(line, x, y, color);
  }
  await save('about.webp', await sharp(await c.png()).composite(photos).webp({ quality: 92 }).toBuffer());
  return image('about.webp', pages.map((page) => `${page.title} (${page.label}): ${page.text.flat().join(' ')}`).join(' '));
}

/** Clickable cards drawn as the game's item tooltips: the proof behind the book, one link each. */
async function projects(): Promise<string> {
  const list = profile.projects as { name: string; item: string; text: string; link: string }[];
  const w = WIDTH / list.length;
  const [WIDE, ROWS] = [w - 52, 3];
  const cards = await Promise.all(list.map(async (project, i) => {
    const lines = wrap(project.text, WIDE);
    if (lines.length > ROWS) throw new Error(`"${project.name}" needs ${lines.length} lines and only ${ROWS} fit. Shorten it in profile.json.`);
    const H = 41 + ROWS * 11;
    const c = new Canvas(w, H);
    const [x, width] = [i === 0 ? 0 : 4, w - 4];
    c.rect(x, 0, width, H, '#000000').rect(x + 1, 1, width - 2, H - 2, '#5000ff').rect(x + 2, 2, width - 4, H - 4, '#160a1e');
    c.slot(x + 8, 9, 22).draw(await texture(`item/${project.item}`), x + 11, 12);
    c.text(fits(project.name, WIDE, 'a project card'), x + 38, 10, '#55ffff', '#153f3f');
    lines.forEach((line, k) => c.text(line, x + 38, 23 + k * 11, '#e0e0e0'));
    c.text('View on GitHub >', x + 38, H - 14, '#ffff55', '#3f3f15');
    const file = `project-${i + 1}.png`;
    await save(file, await c.png());
    return link(project.link, image(file, `${project.name}: ${project.text}`, share(w)));
  }));
  return cards.join('');
}

async function trajectory(): Promise<string> {
  const steps = profile.trajectory as { place: string; role: string; date: string; item: string; current?: boolean; special?: boolean }[];
  const column = Math.floor(404 / steps.length);
  const H = 86;
  const c = new Canvas(WIDTH, H).tile(await texture('block/deepslate')).rect(0, 0, WIDTH, H, '#00000080');
  c.rect(0, 0, WIDTH, 2, '#000000').rect(0, H - 2, WIDTH, 2, '#000000').rect(0, 0, 2, H, '#000000').rect(WIDTH - 2, 0, 2, H, '#000000');
  const center = (i: number) => 8 + Math.round(column * (i + 0.5));
  c.rect(center(0), 21, center(steps.length - 1) - center(0), 4, '#000000').rect(center(0), 22, center(steps.length - 1) - center(0), 2, '#ffffff');
  for (const [i, s] of steps.entries()) {
    const frame = s.special ? 'challenge' : s.current ? 'goal' : 'task';
    c.draw(await texture(`gui/sprites/advancements/${frame}_frame_obtained`), center(i) - 13, 10).draw(await texture(`item/${s.item}`), center(i) - 8, 15);
    [[s.place, s.special ? '#ff7bff' : s.current ? '#55ff55' : '#ffff55'], [s.role, '#ffffff'], [s.date, '#a8a8a8']].forEach(([line, color], k) => c.centered(fits(line!, column - 4, 'the trajectory'), center(i), 41 + k * 12, color!, '#1c1c1c'));
  }
  await save('trajectory.png', await c.png());
  return image('trajectory.png', `Career: ${steps.map((s) => `${s.place}, ${s.role}, ${s.date}`).join('; ')}`);
}

async function skills(): Promise<string> {
  const tools = profile.skills as [name: string, icon: string][];
  const COLUMNS = 6;
  if (tools.length > COLUMNS * 2) throw new Error(`${tools.length} tools are in view and the limit is ${COLUMNS * 2}. Move the rest to moreSkills.`);
  const c = new Canvas(WIDTH, 14 + Math.ceil(tools.length / COLUMNS) * 48).panel();
  for (const [i, [name, icon]] of tools.entries()) {
    const cx = 45 + (i % COLUMNS) * 66;
    const y = 10 + Math.floor(i / COLUMNS) * 48;
    c.slot(cx - 14, y, 28).draw(await load(await readFile(path(`profile/icons/${icon}.png`))), cx - 11, y + 3);
    c.centered(fits(name, 64, 'a tool'), cx, y + 32, '#303030');
  }
  await save('skills.png', await c.png());
  return image('skills.png', `Tools: ${tools.map(([name]) => name).join(', ')}`);
}

const prompt = profile.ai.prompt.join('\n');
/** The ground under the contact signs: a label and one button per AI, in a single row. */
async function askAi(): Promise<string> {
  const dirt = await texture('block/dirt');
  const [H, LABEL] = [ROW_MIN, 120];
  const ground = (w: number, dx: number) => new Canvas(w, H).tile(dirt, dx, 5).rect(0, 0, w, H, '#00000090');
  await save('ai-title.png', await ground(LABEL, 0).text(fits('Ask an AI about me', LABEL - 12, 'the label'), 10, 10, '#ffffff', '#2a2a2a').png());
  const services = profile.ai.services as [string, string][];
  const w = (WIDTH - LABEL) / services.length;
  const buttons = await Promise.all(services.map(async ([name, url], i) => {
    const c = ground(w, LABEL + i * w);
    c.rect(2, 4, w - 6, 20, '#000000').rect(3, 5, w - 8, 18, '#6f6f6f').rect(3, 5, w - 8, 1, '#a8a8a8').rect(3, 5, 1, 18, '#a8a8a8').rect(3, 21, w - 8, 2, '#4b4b4b');
    c.centered(fits(name, w - 14, 'a button'), w / 2 - 1, 10, '#ffffff', '#3f3f3f');
    const file = `ai-${name.toLowerCase()}.png`;
    await save(file, await c.png());
    return link(url + encodeURIComponent(prompt).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`), image(file, `Ask ${name}`, share(w)));
  }));
  return `${image('ai-title.png', `Ask an AI about ${profile.name}`, share(LABEL))}${buttons.join('')}`;
}

/** An album that opens, turns its pages and closes by itself: an animated SVG, since a README runs no scripts. */
async function events(): Promise<string> {
  const all = profile.events as { name: string; photo: string; link?: string; crop?: string }[];
  const [W, H] = [204, 178]; // one cover; the open book is two of them wide
  const SPINE = WIDTH / 2;
  const TOP = 6;
  const [OPEN, STAY, TURN, CLOSED] = [1.6, 3.2, 0.7, 1.2]; // seconds

  const leather = () => new Canvas(W, H).rect(0, 0, W, H, '#2a1208').rect(2, 2, W - 4, H - 4, '#5a2d16').rect(2, 2, W - 4, 2, '#7d4424').rect(2, H - 4, W - 4, 2, '#3d1c0c');
  /** A sheet of paper; the covers' inner sides carry one too, with the leather showing around it. */
  const paper = (left: boolean, cover: boolean) => {
    const c = cover ? leather() : new Canvas(W, H);
    const x = left ? 6 : 0;
    c.rect(x, 6, W - 6, H - 12, '#fdf6e3').rect(left ? x : W - 8, 6, 2, H - 12, '#d8c79c');
    ['#d2c096', '#e0d0a8', '#ebdfbf', '#f5ebd2'].forEach((shade, k) => c.rect(left ? W - 3 - k * 3 : k * 3, 6, 3, H - 12, shade));
    return c;
  };
  const sheet = async (index: number, cover: boolean): Promise<Buffer> => {
    const left = index % 2 === 0;
    const c = paper(left, cover);
    const event = all[index];
    if (!event) return sharp(await c.png()).webp({ quality: 84 }).toBuffer();
    const x = left ? 14 : 16;
    c.rect(x, 26, 174, 118, '#cdbb90').rect(x + 2, 28, 170, 114, '#ffffff');
    for (const [a, b] of [[x - 2, 24], [x + 168, 24], [x - 2, 138], [x + 168, 138]] as const) c.rect(a, b, 8, 8, '#7a4a26');
    const count = `Page ${index + 1} of ${all.length}`;
    c.text(count, x + 174 - textWidth(count), 13, '#8d7a50');
    c.centered(fits(event.name, 174, 'an album page'), x + 87, 152, '#1c1208');
    const photo = await sharp(await readFile(path(`profile/events/${event.photo}`))).rotate().resize(162 * SCALE, 106 * SCALE, { position: event.crop ?? 'centre' }).toBuffer();
    return sharp(await c.png()).composite([{ input: photo, left: (x + 6) * SCALE, top: 32 * SCALE }]).webp({ quality: 80 }).toBuffer();
  };
  const front = leather().rect(10, 10, W - 20, 1, '#c99a3c').rect(10, H - 11, W - 20, 1, '#c99a3c').rect(10, 10, 1, H - 20, '#c99a3c').rect(W - 11, 10, 1, H - 20, '#c99a3c').rect(0, 0, 8, H, '#3d1c0c');
  front.centered('Events', W / 2 + 3, 40, '#ffd970', '#2a1208', 3).centered('Life beyond code', W / 2 + 3, 72, '#f0dcb0', '#2a1208');
  const item = await texture('item/writable_book');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = (y * 16 + x) * 4;
    const hex = [...item.data.subarray(i, i + 4)].map((v) => v.toString(16).padStart(2, '0')).join('');
    front.rect(W / 2 - 21 + x * 3, 98 + y * 3, 3, 3, `#${hex}`);
  }
  const back = leather().rect(W - 8, 0, 8, H, '#3d1c0c');

  // Each leaf has a side seen on the right and, once turned, a side seen on the left.
  const leaves = Math.ceil(all.length / 2) + 1;
  const total = OPEN + (leaves - 1) * STAY + leaves * TURN + CLOSED;
  const at = (seconds: number) => `${((seconds / total) * 100).toFixed(3)}%`;
  const turn = (leaf: number) => OPEN + leaf * (STAY + TURN);
  const embed = (data: Buffer, x: number, type: string, attributes: string) => `<image x="${x}" y="${TOP}" width="${W}" height="${H}" ${attributes} href="data:image/${type};base64,${data.toString('base64')}"/>`;
  let css = '';
  const rights: string[] = [];
  const lefts: string[] = [];
  for (let leaf = 0; leaf < leaves; leaf++) {
    const [start, middle, end] = [turn(leaf), turn(leaf) + TURN / 2, turn(leaf) + TURN];
    // steps() keeps the turn as choppy as the game's own animations.
    css += `@keyframes r${leaf}{0%,${at(start)}{transform:scaleX(1);animation-timing-function:steps(6)}${at(middle)},100%{transform:scaleX(0)}}@keyframes l${leaf}{0%,${at(middle)}{transform:scaleX(0);animation-timing-function:steps(6)}${at(end)},100%{transform:scaleX(1)}}`;
    const last = leaf === leaves - 1;
    const right = leaf === 0 ? embed(await front.png(), SPINE, 'png', '') : embed(await sheet(leaf * 2 - 1, last), SPINE, 'webp', '');
    const left = last ? embed(await back.png(), SPINE - W, 'png', '') : embed(await sheet(leaf * 2, leaf === 0), SPINE - W, 'webp', '');
    // Without animation the book rests open on its first two pages.
    rights.unshift(`<g class="s" style="transform:scaleX(${leaf ? 1 : 0});animation-name:r${leaf}">${right}</g>`);
    lefts.push(`<g class="s" style="transform:scaleX(${leaf ? 0 : 1});animation-name:l${leaf}">${left}</g>`);
  }
  // Closed, the book sits in the middle; front and back meet at the same spot, so the loop has no jump.
  const [first, final] = [turn(0), turn(leaves - 1)];
  css += `@keyframes slide{0%,${at(first)}{transform:translateX(${-W / 2}px);animation-timing-function:steps(12)}${at(first + TURN)},${at(final)}{transform:none;animation-timing-function:steps(12)}${at(final + TURN)},100%{transform:translateX(${W / 2}px)}}`;
  await save('album.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * 2}" height="${(H + TOP * 2) * 2}" viewBox="0 0 ${WIDTH} ${H + TOP * 2}">
<style>.s{transform-origin:${SPINE}px 0;animation:${total.toFixed(2)}s linear infinite}.book{animation:slide ${total.toFixed(2)}s linear infinite}${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<g class="book">${rights.join('')}${lefts.join('')}</g></svg>\n`);
  return image('album.svg', `Photo album: ${all.map((event) => event.name).join(', ')}`);
}

/** The commit-craft card is 204x86. At half size its pixels stay sharp. */
const CARD = { width: 102, height: 43 };

/**
 * Signs on the grass and, between them, a wooden wall with the card hanging on it. The card changes daily and
 * a README cannot layer images, so the wall is built around it: top beam, one log on each side, and the base.
 */
async function contacts(): Promise<string> {
  const [planks, wood, log, grass, dirt] = await Promise.all(['oak_planks', 'spruce_planks', 'oak_log', 'grass_block_side', 'dirt'].map((name) => texture(`block/${name}`))) as [Picture, Picture, Picture, Picture, Picture];
  const signs = profile.contacts as { title: string; text: string; link: string }[];
  if (signs.length !== 2) throw new Error('The footer has room for exactly two contacts, one on each side of the wall.');
  const LOG = 13;
  const [BEAM, BASE] = [10, 9];
  const SKY = ROW_MIN - BEAM; // empty space above the wall, which stands in for the gap between blocks
  const wall = CARD.width + LOG * 2;
  const w = (WIDTH - wall) / 2;
  const project = `https://github.com/${user}/commit-craft`;

  const top = new Canvas(WIDTH, ROW_MIN).draw(new Canvas(wall, BEAM).tile(wood), w, SKY);
  const base = new Canvas(WIDTH, ROW_MIN).draw(new Canvas(wall, BASE).tile(wood, 0, 5), w, 0);
  for (const x of [w, w + wall - LOG]) {
    top.draw(new Canvas(LOG, BEAM).tile(log), x, SKY);
    base.draw(new Canvas(LOG, BASE).tile(log, 0, (BEAM + CARD.height) % 16), x, 0);
  }
  for (let x = 0; x < WIDTH; x += 16) base.draw(dirt, x, BASE + 16).draw(grass, x, BASE);
  await save('wall-side.png', await new Canvas(LOG, CARD.height).tile(log, 0, BEAM).png());

  const tiles = await Promise.all(signs.map(async (sign, i) => {
    const c = new Canvas(w, CARD.height);
    const [middle, board] = [w / 2, 104];
    c.rect(middle - 4, 38, 8, 5, '#3e2a12').rect(middle - 3, 38, 6, 5, '#8f7243');
    base.rect(i * (w + wall) + middle - 4, 0, 8, BASE, '#3e2a12').rect(i * (w + wall) + middle - 3, 0, 6, BASE, '#8f7243');
    c.rect(middle - board / 2, 16, board, 23, '#3e2a12').draw(new Canvas(board - 4, 19).tile(planks), middle - board / 2 + 2, 18);
    c.centered(sign.title, middle, 21, '#1b1206', '', textWidth(sign.title) * 2 <= board - 8 ? 2 : 1);
    const file = `contact-${i + 1}.png`;
    await save(file, await c.png());
    return link(sign.link, image(file, `${sign.title}: ${sign.text}`, share(w)));
  }));
  await save('wall-top.png', await top.png());
  await save('wall-base.png', await base.png());

  const side = image('wall-side.png', '', share(LOG));
  const card = `<img src="./assets/commit-craft.svg" width="${share(CARD.width)}" align="top" alt="My GitHub contributions as Minecraft gear, updated every day by commit-craft">`;
  return image('wall-top.png', '') + tiles[0] + link(project, side + card + side) + tiles[1] + image('wall-base.png', '');
}

/** Everything that is not essential, behind one click. */
function more(): string {
  const items = (record: Record<string, string>) => Object.entries(record).map(([k, v]) => `- **${k}:** ${v}`).join('\n');
  return details('More', [
    '**About me**', ...profile.about.full,
    '**Experience and education**', profile.experience.map((line: string) => `- ${line}`).join('\n'),
    '**Projects**', ([...profile.projects, ...profile.moreProjects] as { name: string; text: string; link: string }[]).map((project) => `- [${project.name}](${project.link}): ${project.text}`).join('\n'),
    '**Full toolbox**', items(profile.moreSkills),
    '**Events**', (profile.events as { name: string; link?: string }[]).map((event) => (event.link ? `[${event.name}](${event.link})` : event.name)).join(' | '),
    '**Prompt for other AI tools**', `\`\`\`text\n${prompt}\n\`\`\``,
    '**Stats**', `<div align="center">
<img src="https://streak-stats.demolab.com/?user=${user}&theme=dark&date_format=j%2Fn%5B%2FY%5D&background=0D1117&hide_border=true&ring=34df8b&fire=34df8b&currStreakLabel=34df8b" width="420" alt="GitHub contribution streak">
<img src="https://raw.githubusercontent.com/${user}/${user}/output/snake.svg" width="800" alt="Snake eating the contribution graph">
</div>`,
  ].join('\n\n'));
}

const blocks = [await header(), await about(), await projects(), await trajectory(), await skills(), await events(), (await contacts()) + (await askAi())];
const readme = [
  '<!-- Generated by profile/build.ts. Do not edit: change profile/profile.json. See AGENTS.md. -->',
  `<div align="center">${blocks[0]}</div>`,
  profile.summary.join('\n\n'),
  ...blocks.slice(1).map((html) => `<div align="center">${html}</div>`),
  more(),
].join('\n\n<br>\n\n').replace(/<br>\n\n(?=<div align="center"><img [^>]*wall-top)/, '');
// A changed image gets a new file name. GitHub serves images by path from a cache and ignores ?v=, so only
// the name keeps visitors from seeing old and new images mixed.
const versions = new Map([...files].map(([name, data]) => [name, name.replace(/(\.\w+)$/, `.${createHash('sha256').update(data).digest('hex').slice(0, 8)}$1`)]));
const versioned = readme.replace(/(\.\/assets\/minecraft\/)([^"]+)/g, (_, folder, name) => folder + versions.get(name)!);
await rm(path(OUT), { recursive: true, force: true });
await mkdir(path(OUT), { recursive: true });
for (const [name, data] of files) await writeFile(path(`${OUT}/${versions.get(name)!}`), data);
await writeFile(path('README.md'), `${versioned}\n`);
console.log(`README.md and ${OUT} are up to date: ${profile.events.length} events, ${profile.skills.length} tools`);
