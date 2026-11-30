import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

// Vercel's code folder is read-only, so runtime data goes to the temp folder there (per instance, not permanent).
const DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'data') : path.join(process.cwd(), 'data');
// Real results shipped with the repo. Read when no runtime file exists yet, so a fresh deploy shows the real run.
const SEED = path.join(process.cwd(), 'seed');

export async function loadJson<T>(name: string, fallback: T): Promise<T> {
  for (const dir of [DIR, SEED]) {
    try { return JSON.parse(await readFile(path.join(dir, name), 'utf8')) as T; } catch { /* try next */ }
  }
  return fallback;
}
export async function saveJson(name: string, data: unknown) {
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), JSON.stringify(data, null, 2));
}
export async function append<T>(name: string, items: T[]) {
  const cur = await loadJson<T[]>(name, []);
  await saveJson(name, [...cur, ...items]);
}
