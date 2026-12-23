/** Draws every image of the profile and writes README.md from profile.json. Run: npm run build */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { Canvas, SCALE, load, loadFont, textWidth, texture, wrap, type Picture } from './canvas.ts';

const root = new URL('../', import.meta.url);
const path = (name: string) => new URL(name, root);
const profile = JSON.parse(await readFile(path('profile/profile.json'), 'utf8'));
const OUT = 'assets/minecraft';
const WIDTH = 420; // every full row; tiles divide it exactly: 210, 140, 105

await rm(path(OUT), { recursive: true, force: true });
await mkdir(path(OUT), { recursive: true });
await loadFont();

const save = (name: string, data: Buffer | string) => writeFile(path(`${OUT}/${name}`), data);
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

async function about(): Promise<string> {
  const pages = profile.about.map((p: { title: string; text: string }) => ({ ...p, lines: wrap(p.text, 178) }));
  const height = 48 + Math.max(...pages.map((p: { lines: string[] }) => p.lines.length)) * 11;
  const c = new Canvas(WIDTH, height).rect(0, 0, WIDTH, height, '#2a1208').rect(2, 2, WIDTH - 4, height - 4, '#5a2d16');
  pages.forEach((p: { title: string; lines: string[] }, i: number) => {
    const x = 7 + i * 204;
    c.rect(x, 7, 202, height - 14, '#fdf6e3');
    ['#d2c096', '#e0d0a8', '#ebdfbf', '#f5ebd2'].forEach((shade, k) => c.rect(i ? x + k * 3 : x + 199 - k * 3, 7, 3, height - 14, shade));
    c.text(p.title, x + 13, 16, '#7a2a1a');
    p.lines.forEach((line, k) => c.text(line, x + 13, 31 + k * 11, '#1c1208'));
  });
  c.rect(209, 7, 2, height - 14, '#8d7a50');
  await save('about.png', await c.png());
  return image('about.png', profile.about.map((p: { title: string; text: string }) => `${p.title}: ${p.text}`).join(' '));
}

async function trajectory(): Promise<string> {
  const steps = profile.trajectory as { place: string; date: string; role: string; item: string; current?: boolean; special?: boolean }[];
  const column = Math.floor(396 / steps.length);
  const c = new Canvas(WIDTH, 124).panel().text('Minha trajetória', 10, 9, '#404040');
  const inner = new Canvas(WIDTH - 20, 92).tile(await texture('block/deepslate')).rect(0, 0, WIDTH, 92, '#00000070');
  c.rect(9, 21, WIDTH - 18, 94, '#373737').rect(10, 22, WIDTH - 19, 93, '#ffffff').draw(inner, 10, 22);
  const center = (i: number) => 12 + Math.round(column * (i + 0.5));
  c.rect(center(0), 43, center(steps.length - 1) - center(0), 4, '#000000').rect(center(0), 44, center(steps.length - 1) - center(0), 2, '#ffffff');
  for (const [i, s] of steps.entries()) {
    const frame = s.special ? 'challenge' : s.current ? 'goal' : 'task';
    c.draw(await texture(`gui/sprites/advancements/${frame}_frame_obtained`), center(i) - 13, 32).draw(await texture(`item/${s.item}`), center(i) - 8, 37);
    c.centered(fits(s.place, column - 4, 'the trajectory'), center(i), 62, s.special ? '#ff7bff' : '#ffff55', '#1c1c1c');
    c.centered(fits(s.date, column - 4, 'the trajectory'), center(i), 74, '#55ffff', '#1c1c1c');
    const lines = wrap(s.role, column - 4);
    if (lines.length > 2) throw new Error(`"${s.role}" needs more than two lines in the trajectory. Shorten it in profile.json.`);
    lines.forEach((line, k) => c.centered(fits(line, column, 'the trajectory'), center(i), 87 + k * 11, '#ffffff', '#1c1c1c'));
  }
  await save('trajectory.png', await c.png());
  return image('trajectory.png', `Trajetória: ${steps.map((s) => `${s.place}, ${s.role}, ${s.date}`).join('; ')}`);
}

async function skills(): Promise<string> {
  const rows = profile.skills as { title: string; tools: [name: string, icon: string][] }[];
  const c = new Canvas(WIDTH, 28 + rows.length * 48).panel().text('Ferramentas', 10, 9, '#404040');
  for (const [r, row] of rows.entries()) {
    const y = 22 + r * 48;
    c.rect(10, y, WIDTH - 20, 1, '#a0a0a0').text(fits(row.title, 76, 'a tool row'), 10, y + 17, '#404040');
    if (row.tools.length > 4) throw new Error(`"${row.title}" has more than four tools. Move the rest to moreSkills.`);
    for (const [t, [name, icon]] of row.tools.entries()) {
      const cx = 130 + t * 80;
      c.slot(cx - 14, y + 5, 28).draw(await load(await readFile(path(`profile/icons/${icon}.png`))), cx - 11, y + 8);
      c.centered(fits(name, 76, 'a tool'), cx, y + 36, '#303030');
    }
  }
  await save('skills.png', await c.png());
  const more = Object.entries(profile.moreSkills as Record<string, string>).map(([k, v]) => `- **${k}:** ${v}`).join('\n');
  return `${image('skills.png', rows.map((row) => `${row.title}: ${row.tools.map(([name]) => name).join(', ')}`).join('. '))}\n\n${details('Ver a lista completa', more)}`;
}

async function askAi(): Promise<string> {
  const dirt = await texture('block/dirt');
  const strip = (w: number, h: number, dx: number, dy: number) => new Canvas(w, h).tile(dirt, dx, dy).rect(0, 0, w, h, '#000000a8');
  await save('ai-title.png', await strip(WIDTH, 26, 0, 0).centered(`Pergunte a uma IA quem é ${profile.name}`, WIDTH / 2, 11, '#ffffff', '#3f3f3f').png());
  const prompt = profile.ai.prompt.join('\n');
  const buttons = await Promise.all((profile.ai.services as [string, string][]).map(async ([name, url], i) => {
    const left = i % 2 === 0;
    const x = left ? 30 : 4;
    const c = strip(210, 32, left ? 0 : 210, 26 + Math.floor(i / 2) * 32);
    c.rect(x, 3, 176, 22, '#000000').rect(x + 1, 4, 174, 20, '#6f6f6f').rect(x + 1, 4, 174, 1, '#a8a8a8').rect(x + 1, 4, 1, 20, '#a8a8a8').rect(x + 1, 22, 174, 2, '#4b4b4b');
    c.centered(`Perguntar ao ${name}`, x + 88, 10, '#ffffff', '#3f3f3f');
    const file = `ai-${name.toLowerCase()}.png`;
    await save(file, await c.png());
    return link(url + encodeURIComponent(prompt).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`), image(file, `Perguntar ao ${name}`, '50%'));
  }));
  return `${image('ai-title.png', `Pergunte a uma IA quem é ${profile.name}`)}${buttons.join('')}\n\n${details('Usa outra IA? Copie a pergunta', `\`\`\`text\n${prompt}\n\`\`\``)}`;
}

async function events(): Promise<string> {
  const planks = await texture('block/spruce_planks');
  const [W, H] = [105, 90];
  const wall = (w: number, h: number, dx: number, dy: number) => new Canvas(w, h).tile(planks, dx, dy).rect(0, 0, w, h, '#00000030');
  const all = profile.events as { name: string; photo: string; link: string; crop?: string }[];

  // The title takes whatever the frames leave over in the first row, so the wall is always a full rectangle.
  const span = 4 - (all.length % 4);
  const w = span * W;
  const title = wall(w, H, 0, 0).rect(6, 6, w - 10, 66, '#00000050').rect(4, 4, w - 10, 66, '#3e2a12').draw(new Canvas(w - 14, 62).tile(await texture('block/oak_planks')), 6, 6);
  const lines = wrap('A jornada além do código', w - 22);
  title.centered('Eventos', w / 2 - 1, 30 - lines.length * 5, '#1b1206', '', 2);
  lines.forEach((line, i) => title.centered(line, w / 2 - 1, 52 - lines.length * 5 + i * 11, '#1b1206'));
  await save('events-title.png', await title.png());

  const tiles = await Promise.all(all.map(async (event, i) => {
    const cell = i + span;
    const c = wall(W, H, (cell % 4) * W, Math.floor(cell / 4) * H).rect(6, 6, 95, 66, '#00000050').rect(4, 4, 95, 66, '#3b2710').rect(5, 5, 93, 64, '#b58a4f').rect(8, 8, 87, 58, '#3b2710');
    c.text(fits(event.name, 97, 'an event frame'), 5, 75, '#ffffff', '#2a1c0c');
    const photo = await sharp(await readFile(path(`profile/events/${event.photo}`))).rotate().resize(85 * SCALE, 56 * SCALE, { position: event.crop ?? 'centre' }).toBuffer();
    const file = `event-${event.photo.replace(/\.\w+$/, '')}.webp`;
    await save(file, await sharp(await c.png()).composite([{ input: photo, left: 9 * SCALE, top: 9 * SCALE }]).webp({ quality: 86 }).toBuffer());
    return link(event.link, image(file, `Evento: ${event.name}`, '25%'));
  }));
  return `${image('events-title.png', 'Eventos: a jornada além do código', `${span * 25}%`)}${tiles.join('')}`;
}

async function contacts(): Promise<string> {
  const [planks, grass] = [await texture('block/oak_planks'), await texture('block/grass_block_side')];
  const signs = await Promise.all((profile.contacts as { title: string; text: string; link: string }[]).map(async (sign, i) => {
    const c = new Canvas(140, 84);
    c.rect(65, 50, 10, 20, '#3e2a12').rect(66, 50, 8, 20, '#8f7243');
    c.rect(2, 2, 136, 50, '#3e2a12').draw(new Canvas(132, 46).tile(planks), 4, 4);
    c.centered(sign.title, 70, 12, '#1b1206', '', textWidth(sign.title) * 2 <= 128 ? 2 : 1).centered(fits(sign.text, 112, 'a sign'), 70, 36, '#1b1206');
    for (let x = -((i * 140) % 16); x < 140; x += 16) c.draw(grass, x, 68);
    const file = `contact-${i + 1}.png`;
    await save(file, await c.png());
    return link(sign.link, image(file, `${sign.title}: ${sign.text}`, '33.333%'));
  }));
  return signs.join('');
}

const block = async (part: Promise<string>) => {
  const [first, ...rest] = (await part).split('\n\n');
  return [`<div align="center">${first}</div>`, ...rest].join('\n\n');
};
const user = 'victor-lis-bronzo';
const readme = [
  '<!-- Gerado por profile/build.ts. Não edite aqui: mude profile/profile.json. Veja AGENTS.md. -->',
  await block(header()),
  `<div align="center">${link(`https://github.com/${user}/commit-craft`, '<img src="./assets/commit-craft.svg" width="100%" align="top" alt="Minhas contribuições no GitHub como equipamento do Minecraft, atualizado todo dia pelo commit-craft">')}</div>`,
  await block(about()),
  await block(trajectory()),
  await block(skills()),
  await block(askAi()),
  await block(events()),
  details('Mais estatísticas', `<div align="center">
<img src="https://streak-stats.demolab.com/?user=${user}&theme=dark&date_format=j%2Fn%5B%2FY%5D&background=0D1117&hide_border=true&ring=34df8b&fire=34df8b&currStreakLabel=34df8b" width="420" alt="Sequência de contribuições no GitHub">
<img src="https://raw.githubusercontent.com/${user}/${user}/output/snake.svg" width="800" alt="Cobrinha comendo o gráfico de contribuições">
<br><img src="https://visitor-badge.laobi.icu/badge?page_id=victor-lis.victor-lis" alt="Contador de visitas">
</div>`),
  await block(contacts()),
].join('\n\n<br>\n\n');
await writeFile(path('README.md'), `${readme}\n`);
console.log(`README.md and ${OUT} are up to date: ${profile.events.length} events, ${profile.skills.flatMap((s: { tools: unknown[] }) => s.tools).length} tools`);
