import { crawlNews } from './news-crawler.js';

async function main() {
  const ticker = process.env.NEWS_TICKER || 'NASDAQ:NVDA';
  await crawlNews(ticker, { headless: true });
  // eslint-disable-next-line no-console
  console.log(`[news] fetched ${ticker}`);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
