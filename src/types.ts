export interface ScreenerRow {
  ticker: string;
  name?: string | null;
  price: number | null;
  changePercent: number | null;
  changeAbsolute?: number | null;
  volume: number | null;
  fetchedAt: string;
}

export interface ScreenerOptions {
  limit?: number;
  market?: string;
  userAgent?: string;
  headless?: boolean;
  cacheTtlMs?: number;
}
