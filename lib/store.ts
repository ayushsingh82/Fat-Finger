import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const DIR = path.join(process.cwd(), 'data');
export async function loadJson<T>(name: string, fallback: T): Promise<T> {
  try { return JSON.parse(await readFile(path.join(DIR, name), 'utf8')) as T; } catch { return fallback; }
}
export async function saveJson(name: string, data: unknown) {
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), JSON.stringify(data, null, 2));
}
export async function append<T>(name: string, items: T[]) {
  const cur = await loadJson<T[]>(name, []);
  await saveJson(name, [...cur, ...items]);
}
