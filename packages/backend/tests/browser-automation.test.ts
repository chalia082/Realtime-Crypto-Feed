import { test, expect, Page } from "playwright/test";

test.describe('Browser Automation', () => {
  test('should open tradindView when adding a ticker', async ({ page }) => {
    await page.goto('https://www.tradingview.com/symbols/BTCUSD/?exchange=BINANCE');

    await page.waitForLoadState('networkidle')

    expect(page.url()).toContain('tradingview.com');
    expect(page.url()).toContain('BTCUSD');
  });

  test('should extract price from tradingView', async ({ page }) => {
    await page.goto('https://www.tradingview.com/symbols/BTCUSD/?exchange=BINANCE');
    await page.waitForLoadState('networkidle');

    const priceElement = page.locator('.js-symbol-last').first();
    await expect(priceElement).toBeVisible({ timeout: 5000 });

    const priceText = await priceElement.textContent();
    console.log('Extracted price:', priceText);
    
    expect(priceText).toMatch(/[\d,]+\.?\d*/);

    const price = parseFloat(priceText!.replace(/,/g, ''));
    expect(price).toBeGreaterThan(10000);
  })

  test('should hanlde multiple ticker pages', async ({ browser }) => {
    const tickers = ['BTCUSD', 'ETHUSD', 'TSLA', 'SOLUSD'];
    const pages: Page[] = [];

    for (const ticker of tickers) {
      const page = await browser.newPage();
      await page.goto(`https://www.tradingview.com/symbols/${ticker}/?exchange=BINANCE`);
      pages.push(page);
    }

    for (let i = 0; i < pages.length; i++) {
      expect(pages[i].url()).toContain(tickers[i]);
    }

    for (const page of pages) {
      await page.close()
    }
  });
});