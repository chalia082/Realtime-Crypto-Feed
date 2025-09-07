import { Page } from "playwright";

export interface PriceData {
  ticker: string,
  price: string,
  timestamp: number,
  success: boolean,
  error?: string;
}

export class PriceScrapingService {

  async waitForPageReady(page: Page): Promise<void> {
    try {
      await page.waitForSelector(
        '[class*="price"], [class*="last"], [js-symbol-last]', 
        { timeout: 10000 }
      );

      // wait for network to be idle
      await page.waitForLoadState('networkidle', { timeout: 15000 });

      // time for dynamic content to settle
      await page.waitForTimeout(2000);
    } catch (error) {
      console.log('page readiness timeout, continuing anyway');
    }
  }

  async extractPrice(page: Page, ticker: string): Promise<PriceData> {

    try {
      await this.waitForPageReady(page);

      console.log(`extracting price for: '${ticker}'`);

      const price = await this.findPriceElement(page);

      if (price) {
        // console.log(`price extracted for '${upperTicker}': '$${price}'`);
        return {
          ticker,
          price,
          timestamp: Date.now(),
          success: true,
        };
      } else {
        throw new Error('price element not found');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'unknown error';
      
      // checking if it's a page-related error that can indicate ticker being removed
      const isPageClosedError = errorMessage.includes('Target page, context or browser has been closed') ||
                                errorMessage.includes('Page has been closed') ||
                                errorMessage.includes('Protocol error') ||
                                errorMessage.includes('Session closed');
      
      if (!isPageClosedError) {
        console.error(`failed to extract price for '${ticker}':`, error);
      }
      
      return {
        ticker,
        price: '0',
        timestamp: Date.now(),
        success: false,
        error: errorMessage,
      };
    }
  }

  private async findPriceElement(page: Page): Promise<string | null> {
    const priceSelectors = [
      '[class*="js-symbol-last"]',
      '[class*="tv-symbol-price-quote__value"]',
      '[data-field="last_price"]',
      '[class*="last-value"]',
      

      '[class*="price"]:not([class*="change"])',
      '[class*="quote-value"]',
      '[data-symbol-last]',
      

      'span[class*="price"]',
      'div[class*="price"]',
    ];

    for (const selector of priceSelectors) {
      try {
        const element = await page.locator(selector).first();
        const isVisible = await element.isVisible({ timeout: 2000 });

        if (isVisible) {
          const text = await element.textContent();
          const price = this.extractPriceFromText(text);

          if (price) {
            console.log(`found price with selector ${selector}: ${price}`);
            return price
          }
        }
      } catch (error) {
        continue;
      }
    }

    return null;
  }

  private extractPriceFromText(text: string | null): string | null {
    if (!text) return null;

    const cleanText = text.replace(/[$,\s]/g, '');

    const priceMatch = cleanText.match(/(\d+(?:\.\d{1,8})?)/);

    if (priceMatch) {
      const price = priceMatch[1];
      const numPrice = parseFloat(price);

      if (numPrice > 0.01 && numPrice <= 1000000) {
        return price;
      }
    }

    return null;
  }

  async extractPricesFromPages(pages: Map<string, Page>, removingTickers?: Set<string>): Promise<PriceData[]> {

    console.log(`extracting prices from '${pages.size}' pages`);
    
    const pricePromises = Array.from(pages.entries()).map(([ticker, page]) =>
      this.extractPriceWithContext(page, ticker, removingTickers)
    );
    
    const results = await Promise.allSettled(pricePromises);
    
    const prices: PriceData[] = results.map((result, index) => {
      const ticker = Array.from(pages.keys())[index];
      
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          ticker,
          price: '0',
          timestamp: Date.now(),
          success: false,
          error: result.reason?.message || 'extraction failed',
        };
      }
    });
        
    return prices;
  }

  private async extractPriceWithContext(page: Page, ticker: string, removingTickers?: Set<string>): Promise<PriceData> {
    try {
      await this.waitForPageReady(page);

      console.log(`extracting price for: '${ticker}'`);

      const price = await this.findPriceElement(page);

      if (price) {
        return {
          ticker,
          price,
          timestamp: Date.now(),
          success: true,
        };
      } else {
        throw new Error('price element not found');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'unknown error';

      // checking if it's a page-related error that can indicate ticker being removed
      const isPageClosedError = errorMessage.includes('Target page, context or browser has been closed') ||
                                errorMessage.includes('Page has been closed') ||
                                errorMessage.includes('Protocol error') ||
                                errorMessage.includes('Session closed');
      
      // check if ticker removed?
      const isBeingRemoved = removingTickers?.has(ticker.toUpperCase()) || false;
      
      if (!isPageClosedError && !isBeingRemoved) {
        console.error(`failed to extract price for '${ticker}':`, error);
      }
      
      return {
        ticker,
        price: '0',
        timestamp: Date.now(),
        success: false,
        error: errorMessage,
      };
    }
  }
}


export const priceScrapingService = new PriceScrapingService();