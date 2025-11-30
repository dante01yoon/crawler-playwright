import { chromium, Page } from 'playwright';
import path from 'path';
import fs from 'fs';
import { ScreenerOptions, ScreenerRow } from './types.js';
import { readCache, writeCache, isCacheFresh } from './cache.js';

const DEFAULT_URL = 'https://www.tradingview.com/screener/';
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; StockScreenerBot/1.0; +https://github.com/dante/crawler-playwright)';

async function ensureVolumeSort(page: Page): Promise<void> {
  const header = page.getByRole('columnheader', { name: /volume/i }).first();
  if (!(await header.count())) return;

  const ariaSort = await header.getAttribute('aria-sort');
  if (ariaSort === 'descending') return;

  await header.click().catch(() => undefined);
  const afterFirst = await header.getAttribute('aria-sort');
  if (afterFirst === 'descending') return;

  // Click again if first click did not set descending
  await header.click().catch(() => undefined);
}

async function extractRows(page: Page, limit: number): Promise<ScreenerRow[]> {
  await page.waitForSelector('table tbody tr');
  const rows = (await page.evaluate(
    // Using Function constructor to avoid TS helpers leaking into the page context
    new Function(
      'maxRows',
      `
      const normalizeTicker = (raw) => {
        if (!raw) return '';
        const match = raw.trim().match(/^[A-Z0-9]{1,5}(?:\\.[A-Z0-9]{1,3})?/);
        return match ? match[0] : raw.trim();
      };

      const table = document.querySelector('table');
      if (!table) return [];

      const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
        (th.textContent || '').trim().toLowerCase()
      );

      const findIndex = (candidates) =>
        headers.findIndex((h) => candidates.some((c) => h.includes(c)));

      const idx = {
        ticker: findIndex(['symbol', 'ticker']),
        name: findIndex(['name', 'company']),
        price: findIndex(['last', 'close', 'price']),
        changePct: findIndex(['change %', 'chg %', '%']),
        changeAbs: findIndex(['change', 'chg']),
        volume: findIndex(['volume', 'vol'])
      };

      const bodyRows = Array.from(table.querySelectorAll('tbody tr')).slice(0, maxRows);

      const parseNumber = (raw) => {
        if (!raw) return null;
        const text = raw.replace(/\\u00a0/g, ' ').trim(); // non-breaking spaces
        const suffixMatch = text.match(/([\\d.,+-]+)\\s*([KMBT])?/i);
        if (!suffixMatch) return null;
        const [, numStr, suffix] = suffixMatch;
        const numeric = Number(numStr.replace(/,/g, ''));
        if (!Number.isFinite(numeric)) return null;
        const multipliers = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 };
        const mul = suffix ? multipliers[suffix.toLowerCase()] || 1 : 1;
        return numeric * mul;
      };

      return bodyRows.map((row) => {
        const cells = Array.from(row.querySelectorAll('td'));
        const pick = (i) => (i >= 0 && cells[i] ? (cells[i].textContent || '').trim() : '');
        const symbolAttr = row.getAttribute('data-rowkey') || '';
        const rawTickerFromAttr = symbolAttr.includes(':') ? symbolAttr.split(':')[1] : symbolAttr;
        const fallbackTicker = pick(idx.ticker) || pick(idx.name);
        const ticker = normalizeTicker(rawTickerFromAttr || fallbackTicker);
        return {
          ticker,
          name: idx.name >= 0 ? pick(idx.name) : undefined,
          price: parseNumber(pick(idx.price)),
          changePercent: parseNumber(pick(idx.changePct)),
          changeAbsolute: parseNumber(pick(idx.changeAbs)),
          volume: parseNumber(pick(idx.volume)),
          fetchedAt: new Date().toISOString()
        };
      });
    `
    ) as any,
    limit
  )) as ScreenerRow[];

  return rows;
}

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

export async function crawlScreener(options: ScreenerOptions = {}): Promise<ScreenerRow[]> {
  const limit = options.limit ?? 50;
  const cacheTtlMs = options.cacheTtlMs ?? 2 * 60 * 1000;

  const cached = await readCache();
  if (isCacheFresh(cached, cacheTtlMs) && (cached?.rows?.length || 0) >= limit) {
    return cached!.rows.slice(0, limit);
  }

  const executablePath = resolveChromiumPath();
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH && !executablePath) {
    // eslint-disable-next-line no-console
    console.warn(
      `[crawl] PLAYWRIGHT_CHROMIUM_PATH is set but not found on disk: ${process.env.PLAYWRIGHT_CHROMIUM_PATH}`
    );
  }

  const browser = await chromium.launch({
    headless: options.headless ?? true,
    executablePath,
    args: ['--no-sandbox', '--disable-crashpad', '--disable-crash-reporter']
  });
  const context = await browser.newContext({
    userAgent: options.userAgent || DEFAULT_USER_AGENT,
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  try {
    await page.goto(DEFAULT_URL, { waitUntil: 'domcontentloaded' });
    await ensureVolumeSort(page);

    const rows = await extractRows(page, limit);
    const payload = { fetchedAt: new Date().toISOString(), rows };
    await writeCache(payload);
    return rows;
  } finally {
    await context.close();
    await browser.close();
  }
}
