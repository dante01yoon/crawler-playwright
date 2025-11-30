import fs from 'fs/promises';
import path from 'path';
import { crawlNews, NewsResult } from './news-crawler.js';

export async function readNewsCache(symbol: string): Promise<NewsResult | null> {
  const file = path.join(process.cwd(), 'data', `news-${symbol.replace(':', '-')}.json`);
  try {
    const raw = await fs.readFile(file, 'utf-8');
    return JSON.parse(raw) as NewsResult;
  } catch (err: any) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function ensureNews(symbol: string, ttlMs = 10 * 60 * 1000, headless = true): Promise<NewsResult> {
  const cached = await readNewsCache(symbol);
  if (cached) {
    const fetched = Date.parse(cached.fetchedAt);
    if (Number.isFinite(fetched) && Date.now() - fetched <= ttlMs) {
      return cached;
    }
  }
  const result = await crawlNews(symbol, { headless });
  if (!result) {
    throw new Error('Failed to crawl news');
  }
  return result;
}
