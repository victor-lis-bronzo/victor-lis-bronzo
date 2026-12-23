/** Adds an event, newest first: npm run event -- "Name" photo.jpg https://link */
import { access, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const [name, photo, link] = process.argv.slice(2);
if (!name || !photo || (link && !/^https?:\/\//.test(link))) throw new Error('Usage: npm run event -- "Name" photo.jpg [https://link]');
const base = new URL('./', import.meta.url);
const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let file = `${slug}.jpg`;
for (let n = 2; await access(new URL(`events/${file}`, base)).then(() => true, () => false); n++) file = `${slug}-${n}.jpg`;

// Turned upright and shrunk; sharp also leaves out metadata such as the place where it was taken.
await sharp(photo).rotate().resize(1000, 1000, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 86 }).toFile(new URL(`events/${file}`, base).pathname);
const source = new URL('profile.json', base);
const text = await readFile(source, 'utf8');
const entry = JSON.stringify({ name, photo: file, link }, null, 2).replace(/\n/g, '\n    ');
await writeFile(source, text.replace('"events": [', `"events": [\n    ${entry},`));
console.log(`Added ${name}. Now run: npm run build`);
