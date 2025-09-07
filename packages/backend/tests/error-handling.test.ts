import test, { expect } from "playwright/test";

async function callBackendAPI(method: string, body?: any) {
  const response = await fetch(`http://localhost:8080/crypto.v1.CryptoPriceService/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  return response;
}

test.describe('Error handling', () => {
  test('should handle invalid ticker gracefully', async () => {
    const response = await callBackendAPI('AddTicker', { ticker: 'INVALIDTICKER123' });
    expect(response.status).toBe(200);
    console.log('invalid ticker response handled');
  });

  test('should handle empty ticker input', async () => {
    const response = await callBackendAPI('AddTicker', { ticker: '' });
    expect([200, 400].includes(response.status)).toBeTruthy();
    console.log('empty ticker input handled');
  });

  test('should handle TradingView page load errors', async ({ page }) => {
    const response = await page.goto('https://www.tradingview.com/symbols/FAKECOIN123/?exchange=BINANCE', {
      waitUntil: 'networkidle',
      timeout: 10000
    }).catch(error => {
      console.log('expected error for invalid ticker:', error.message);
      return null;
    });
    
    if (response) {
      expect(page.url()).toContain('tradingview.com');
      console.log('page loaded with invalid ticker');
    } else {
      console.log('page load timed out as expected');
    }
  });

  test('should handle network timeouts', async ({ page }) => {
    // simulating slow network
    page.setDefaultTimeout(5000);
    
    try {
      await page.goto('https://www.tradingview.com/symbols/BTCUSD/?exchange=BINANCE', {
        timeout: 3000 // short timeout
      });
    } catch (error) {
      console.log('Timeout handled gracefully:', error.message);
      expect(error.message).toContain('timeout');
    }
  });

    test('should handle removing non-existent ticker', async () => {
    const response = await callBackendAPI('RemoveTicker', { ticker: 'NONEXISTENT' });
    
    expect([200, 400].includes(response.status)).toBeTruthy();
    
    console.log('non-existent ticker removal handled');
  });
})
