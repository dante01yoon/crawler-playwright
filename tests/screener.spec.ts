import { test, expect } from '@playwright/test';
import { crawlScreener } from '../src/screener-crawler.js';

test.describe('TradingView Screener crawler', () => {
  test.skip(true, 'Live TradingView access required; enable when network is available.');

  test('returns volume-sorted rows', async () => {
    const rows = await crawlScreener({ limit: 10 });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toHaveProperty('ticker');
    expect(rows[0]).toHaveProperty('price');
  });
});
