import { Browser, BrowserContext, firefox, Page } from "playwright";
import { PriceData, priceScrapingService } from "./price-scraping.service";


export interface TickerManagementStatus  {
  totalTickers: number;
  activeTickers: string[];
  isInitialized: boolean;
  browserInfo: {
    type: string;
    version?: string;
  };
}

export class TickerManagementService {
  private browser: Browser | null = null;
  private contexts: Map<string, BrowserContext> = new Map();
  private pages: Map<string, Page> = new Map();
  private removingTickers: Set<string> = new Set();

  /* !--------browser management----------! */

  async initialize(): Promise<void> {
    try {
      console.log('initializing service with firefox');
      
      this.browser = await firefox.launch({
        headless: false,
        slowMo: 500,
        devtools: false,
        args: [
          '--start-maximized',    
          '--disable-web-security'
        ],
      })
    } catch (error) {
      console.error('firefox browser launched successfully');
      throw error;
    }
  }

  async shutdown(): Promise<void> {
    try {
      console.log('\nshutting down service');

      for (const [ticker, context] of this.contexts) {
        try {
          await context.close();
          console.log(`context closed for: '${ticker}'`);
        } catch (error) {
          console.error(`failed to close context for '${ticker}':`, error);
        }
      }

      // clear maps and sets
      this.contexts.clear();
      this.pages.clear();
      this.removingTickers.clear();

      // close browser
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }

      console.log('service shut down successfully');
    } catch (error) {
      console.error('error during shutdown:', error);
    }
  }

  /* !--------ticker management----------! */

  async addTicker(ticker: string): Promise<void> {
    if (!this.browser) {
      throw new Error('service not initialized.')
    }

    const upperTicker = ticker.toUpperCase();

    if (this.pages.has(upperTicker)) {
      console.log(`ticker ${upperTicker} already exists`);
      return;
    }

    try {
      console.log(`\nadding ticker: '${upperTicker}'`);

      const context = await this.browser.newContext({
        viewport: { width: 1280, height: 720 },
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:91.0) Gecko/20100101 Firefox/91.0',
        locale: 'en-US',
      })
      
      const page = await context.newPage();

      this.contexts.set(upperTicker, context);
      this.pages.set(upperTicker, page);

      await this.navigateToTicker(upperTicker);
      console.log(`successfully added ticker: '${upperTicker}'\n`);
    } catch (error) {
      console.error(`failed to add ticker '${upperTicker}':`, error);
      
      // cleanup on failure
      await this.removeTicker(upperTicker);
      throw error;
    }
  }

  async removeTicker(ticker: string): Promise<void> {
    const upperTicker = ticker.toUpperCase();

    try {
      console.log(`\nremoving ticker: '${upperTicker}'`);
      
      // mark ticker as being removed
      this.removingTickers.add(upperTicker);

      const page = this.pages.get(upperTicker);
      const context = this.contexts.get(upperTicker);

      // close page
      if (page) {
        await page.close();
        this.pages.delete(upperTicker);
      }

      // close context
      if (context) {
        await context.close();
        this.contexts.delete(upperTicker);
      }
      
      // Remove from removing set after cleanup
      this.removingTickers.delete(upperTicker);

      console.log(`successfully removed ticker: '${upperTicker}'\n`);
    } catch (error) {
      // Ensure we remove from removing set even on error
      this.removingTickers.delete(upperTicker);
      console.error(`failed to remove ticker '${upperTicker}':`, error);
    }
  }

  async navigateToTicker(ticker: string): Promise<void> {
    const page = this.pages.get(ticker);
    if (!page) {
      throw new Error(`no page found for ticker: '${ticker}'`);
    }

    try {
      const url = `https://www.tradingview.com/symbols/${ticker}/?exchange=BINANCE`;
      console.log(`navigating '${ticker}' to: ${url}`);
      
      await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      })

      console.log(`successfully navigated '${ticker}' to TradingView`);
    } catch (error) {
      console.error(`failed to navigate '${ticker}':`, error);
      throw error;
    }
  }

  /* !--------price extraction----------! */

  async extractPriceForTicker(ticker: string): Promise<PriceData> {
    const upperTicker = ticker.toUpperCase();
    const page = this.pages.get(upperTicker);

    if (!page) {
      throw new Error(`no page found for ticker: '${upperTicker}'`);
    }

    return await priceScrapingService.extractPrice(page, upperTicker);
  }

  async extractPricesForAllTickers(): Promise<PriceData[]> {
    if (this.pages.size === 0) {
      console.log('no active tickers for price extraction');
      return [];
    }

    // Filter out tickers that are being removed to avoid race conditions
    const activePagesMap = new Map<string, Page>();
    for (const [ticker, page] of this.pages.entries()) {
      if (!this.removingTickers.has(ticker)) {
        activePagesMap.set(ticker, page);
      }
    }

    if (activePagesMap.size === 0) {
      console.log('no stable tickers for price extraction (all being removed)');
      return [];
    }

    return await priceScrapingService.extractPricesFromPages(activePagesMap, this.removingTickers);
  }

  /* !--------status and utilities----------! */

  getStatus(): TickerManagementStatus {
    return {
      totalTickers: this.pages.size,
      activeTickers: Array.from(this.pages.keys()),
      isInitialized: this.browser !== null,
      browserInfo: {
        type: 'firefox',
        version: this.browser?.version(),
      },
    };
  }

  getActiveTickers(): string[] {
    return Array.from(this.pages.keys());
  }
  
  getActiveTickerCount(): number {
    return this.pages.size;
  }
  
  getStableTickerCount(): number {
    return Array.from(this.pages.keys()).filter(ticker => 
      !this.removingTickers.has(ticker)
    ).length;
  }

  isTickerActive(ticker: string): boolean {
    return this.pages.has(ticker.toUpperCase());
  }
  
  isTickerBeingRemoved(ticker: string): boolean {
    return this.removingTickers.has(ticker.toUpperCase());
  }

  getPageForTicker(ticker: string): Page | null {
    return this.pages.get(ticker.toUpperCase()) || null;
  }

  async refreshTicker(ticker: string): Promise<void> {
    const upperTicker = ticker.toUpperCase();
    if (this.isTickerActive(upperTicker)) {
      await this.navigateToTicker(upperTicker);
    } else {
      throw new Error(`ticker '${upperTicker}' is not active`);
    }
  }

  async refreshAllTickers(): Promise<void> {
    const refreshPromises = Array.from(this.pages.keys()).map(ticker =>
      this.navigateToTicker(ticker)
    );
    
    await Promise.allSettled(refreshPromises);
  }
}

export const tickerManagementService = new TickerManagementService();