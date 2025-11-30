import fs from 'fs/promises';
import path from 'path';
import { ScreenerRow } from './types.js';

const CACHE_FILE = path.join(process.cwd(), 'data', 'screener-cache.json');

export interface CacheEntry {
  fetchedAt: string;
  rows: ScreenerRow[];
}

export type GenericCache = any;

export async function readCache(): Promise<CacheEntry | null> {
  try {
    const raw = await fs.readFile(CACHE_FILE, 'utf-8');
    return JSON.parse(raw) as CacheEntry;
  } catch (err: any) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function writeCache(entry: CacheEntry): Promise<void> {
  await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
  await fs.writeFile(CACHE_FILE, JSON.stringify(entry, null, 2), 'utf-8');
}

export async function writeGenericCache(filePath: string, payload: GenericCache): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(payload, null, 2), 'utf-8');
}

export function isCacheFresh(entry: CacheEntry | null, ttlMs: number): boolean {
  if (!entry) return false;
  const now = Date.now();
  const fetched = Date.parse(entry.fetchedAt);
  if (Number.isNaN(fetched)) return false;
  return now - fetched <= ttlMs;
}
