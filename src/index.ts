import path from 'path';
import { crawlScreener } from './screener-crawler.js';
import { ScreenerOptions } from './types.js';

async function main() {
  const limit = Number.parseInt(process.env.SCREENER_LIMIT || '50', 10);
  const cacheTtlMs = Number.parseInt(process.env.SCREENER_CACHE_TTL_MS || `${2 * 60 * 1000}`, 10);
  const headless = process.env.HEADLESS === 'false' ? false : true;
  const options: ScreenerOptions = {
    limit,
    cacheTtlMs,
    userAgent: process.env.USER_AGENT,
    headless
  };

  const rows = await crawlScreener(options);
  const cachePath = path.join(process.cwd(), 'data', 'screener-cache.json');
  // eslint-disable-next-line no-console
  console.log(`[crawl] rows: ${rows.length} | cache: ${cachePath}`);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
