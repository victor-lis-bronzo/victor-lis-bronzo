/** Reads single files out of Minecraft's client archive on Mojang's server, and caches them in .cache. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { crc32, inflateRawSync } from 'node:zlib';

/** The 26.4.1 client. The address names the file's hash, so its content cannot change. */
const HASH = 'c51ee711a01fe08367403248f57ab6be85b372ac';
const URL_ = `https://piston-data.mojang.com/v1/objects/${HASH}/client.jar`;
const CACHE = new URL(`../.cache/${HASH}/`, import.meta.url);

async function range(bytes: string): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(URL_, { headers: { range: `bytes=${bytes}` }, signal: AbortSignal.timeout(30_000) });
      if (response.status !== 206) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

let directory: Promise<Buffer> | undefined;
async function readDirectory(): Promise<Buffer> {
  const tail = await range('-65557');
  const end = tail.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  const start = tail.readUInt32LE(end + 16);
  return range(`${start}-${start + tail.readUInt32LE(end + 12) - 1}`);
}

async function download(name: string): Promise<Buffer> {
  const list = await (directory ??= readDirectory());
  for (let p = 0; p + 46 <= list.length;) {
    const length = list.readUInt16LE(p + 28);
    if (list.toString('utf8', p + 46, p + 46 + length) === name) {
      const packed = list.readUInt32LE(p + 20);
      const offset = list.readUInt32LE(p + 42);
      const local = await range(`${offset}-${offset + 30 + length + 512 + packed}`);
      const from = 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
      const body = local.subarray(from, from + packed);
      const data = list.readUInt16LE(p + 10) === 8 ? inflateRawSync(body) : body;
      if (crc32(data) !== list.readUInt32LE(p + 16)) throw new Error(`${name} arrived damaged`);
      return data;
    }
    p += 46 + length + list.readUInt16LE(p + 30) + list.readUInt16LE(p + 32);
  }
  throw new Error(`Minecraft has no file named ${name}`);
}

/** `name` is relative to assets/minecraft, for example textures/item/redstone.png. */
export async function asset(name: string): Promise<Buffer> {
  const file = new URL(name, CACHE);
  try {
    return await readFile(file);
  } catch {
    const data = await download(`assets/minecraft/${name}`);
    await mkdir(new URL('.', file), { recursive: true });
    await writeFile(file, data);
    return data;
  }
}
