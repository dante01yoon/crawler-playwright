import path from 'path';
import fs from 'fs';
import { chromium, Page } from 'playwright';
import { writeGenericCache } from './cache.js';

export interface NewsItem {
  title: string | null;
  link: string | null;
  time: string | null;
  source: string | null;
}

export interface NewsResult {
  ticker: string;
  fetchedAt: string;
  items: NewsItem[];
}

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; StockNewsBot/1.0; +https://github.com/dante/crawler-playwright)';

function resolveChromiumPath(): string | undefined {
  const envPath = process.env.PLAYWRIGHT_CHROMIUM_PATH?.trim();
  if (envPath && fs.existsSync(envPath)) return envPath;
  const candidates = [
    '/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta',
    path.join(
      process.env.HOME || '',
      'Library',
      'Caches',
      'ms-playwright',
      'chromium_headless_shell-1200',
      'chrome-headless-shell-mac-arm64',
      'chrome-headless-shell'
    )
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      continue;
    }
  }
  return undefined;
}

async function scrapeNews(page: Page, limit: number): Promise<NewsItem[]> {
  await page.waitForSelector('body', { timeout: 15000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
  await page.waitForSelector('article[data-qa-id="news-headline-card"], [data-qa-id="news-card"]', {
    timeout: 15000
  }).catch(() => undefined);

  const items = (await page.evaluate((maxRows: number) => {
    const cards = Array.from(
      document.querySelectorAll('article[data-qa-id="news-headline-card"], a[href*="/news/"] article')
    );
    const result: NewsItem[] = [];

    for (const card of cards) {
      if (result.length >= maxRows) break;
      const rootLink =
        (card.closest && card.closest('a[href*="/news/"]')) || card.parentElement?.closest('a[href*="/news/"]');
      const titleEl =
        card.querySelector('[data-qa-id="news-headline-title"]') ||
        card.querySelector('h1, h2, h3') ||
        card.querySelector('[data-role="news-card-title"], .card-title, .title, .headline');
      const timeEl = card.querySelector('relative-time, time');
      const sourceEl =
        card.querySelector('[data-qa-id="news-headline-source"] span') ||
        card.querySelector('[class*="provider"] span, [data-role="news-provider"], .provider, .tv-feed__item-source, .tv-card-stats__item');
      const snippetEl = card.querySelector('p');

      const titleText = titleEl?.textContent?.trim() || snippetEl?.textContent?.trim() || null;
      if (!titleText) continue;
      if (titleText.toLowerCase().includes('sign in to read exclusive')) continue;

      result.push({
        title: titleText,
        link: (rootLink as HTMLAnchorElement | null)?.href || null,
        time:
          timeEl?.getAttribute('event-time') ||
          timeEl?.getAttribute('datetime') ||
          timeEl?.textContent?.trim() ||
          null,
        source: sourceEl?.textContent?.trim() || null
      });
    }
    return result;
  }, limit)) as NewsItem[];

  return items;
}

export async function crawlNews(ticker: string, opts?: { limit?: number; headless?: boolean; userAgent?: string }) {
  const symbol = ticker.includes(':') ? ticker : `NASDAQ:${ticker}`;
  const url = `https://www.tradingview.com/symbols/${symbol.replace(':', '-')}/news/`;
  const executablePath = resolveChromiumPath();
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH && !executablePath) {
    console.warn(
      `[news] PLAYWRIGHT_CHROMIUM_PATH is set but not found on disk: ${process.env.PLAYWRIGHT_CHROMIUM_PATH}`
    );
  }

  const browser = await chromium.launch({
    headless: opts?.headless ?? true,
    executablePath,
    args: ['--no-sandbox', '--disable-crashpad', '--disable-crash-reporter']
  });
  const context = await browser.newContext({
    userAgent: opts?.userAgent || DEFAULT_USER_AGENT,
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const items = await scrapeNews(page, opts?.limit ?? 10);
    console.log('items:', items);
    const payload: NewsResult = {
      ticker: symbol,
      fetchedAt: new Date().toISOString(),
      items
    };
    const cachePath = path.join(process.cwd(), 'data', `news-${symbol.replace(':', '-')}.json`);
    await writeGenericCache(cachePath, payload);
    return payload;
  } catch (e) {
    console.error('error:', e);
  }
    finally {
    await context.close();
    await browser.close();
  }
}
