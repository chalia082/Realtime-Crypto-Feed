import { ConnectRouter, ServiceImpl } from "@connectrpc/connect";
import { CryptoPriceService } from "../generated/crypto_service_connect"
import {
  PriceUpdate,
  AddTickerRequest,
  AddTickerResponse,
  RemoveTickerRequest,
  RemoveTickerResponse,
  GetActiveTickersRequest,
  GetActiveTickersResponse,
  StreamPricesRequest
} from "../generated/crypto_service_pb";
import { tickerManagementService } from "./ticker-management.service";

class CryptoPriceServiceImpl implements ServiceImpl<typeof CryptoPriceService> {

  /* !--------add ticker----------! */
  async addTicker(request: AddTickerRequest): Promise<AddTickerResponse> {
    const ticker = request.ticker?.toUpperCase().trim();
    if (!ticker) {
      return new AddTickerResponse({ 
        success: false, 
        message: "ticker required", 
        ticker: "" 
      });
    }
    try {
      if (!tickerManagementService.getStatus().isInitialized) {
        await tickerManagementService.initialize();
      }

      await tickerManagementService.addTicker(ticker);
      return new AddTickerResponse({ 
        success: true, 
        message: `added '${ticker}'`, 
        ticker 
      });
    } catch (e: any) {
      return new AddTickerResponse({ 
        success: false, 
        message: e?.message ?? "failed", 
        ticker
      });
    }
  }

  /* !--------remove ticker----------! */
  async removeTicker(request: RemoveTickerRequest): Promise<RemoveTickerResponse> {
    const ticker = request.ticker?.toUpperCase().trim();
    if (!ticker) {
      return new RemoveTickerResponse({ 
        success: false, 
        message: "ticker required", 
        ticker: "" 
      });
    }
    try {
      await tickerManagementService.removeTicker(ticker);
      return new RemoveTickerResponse({ 
        success: true, 
        message: `removed '${ticker}'`, 
        ticker 
      });
    } catch (e: any) {
      return new RemoveTickerResponse({ 
        success: false, 
        message: e?.message ?? "failed", 
        ticker
      });
    }
  }

  /* !--------remove ticker----------! */
  async getActiveTickers(_request: GetActiveTickersRequest): Promise<GetActiveTickersResponse> {
    const tickers = tickerManagementService.getActiveTickers();
    return new GetActiveTickersResponse({ 
        tickers,
        count: tickers.length
      });
  }

  /* !--------stream prices----------! */
  async *streamPrices(request: StreamPricesRequest): AsyncIterable<PriceUpdate> {
    const tickers = (request.tickers ?? []).map((t) => t.toUpperCase().trim()).filter(Boolean);
    if (tickers.length === 0) return;

    if (!tickerManagementService.getStatus().isInitialized) {
      await tickerManagementService.initialize();
    }
    for (const t of tickers) {
      if (!tickerManagementService.isTickerActive(t)) {
        await tickerManagementService.addTicker(t);
      }
    }

    const intervalMs = 1000;
    const last = new Map<string, string>();
    let isStreamActive = true;
    
    console.log("starting price extraction loop");
    
    try {
      while (isStreamActive) {
        const activeTickerCount = tickerManagementService.getActiveTickerCount();
        const stableTickerCount = tickerManagementService.getStableTickerCount();
        
        if (activeTickerCount === 0) {
          console.log("no active tickers, waiting for tickers to be added");
          // wait 5 secs
          await new Promise(r => setTimeout(r, 5000));
          continue;
        }
        
        if (stableTickerCount === 0) {
          console.log("all tickers are being removed, waiting");
          await new Promise(r => setTimeout(r, 1000));
          continue;
        }
        
        console.log(`\nextracting prices for ${stableTickerCount} stable ticker(s) (${activeTickerCount} total)`);
        const batch = await tickerManagementService.extractPricesForAllTickers();
        console.log(`extracted ${batch.length} price(s):`, batch.map(p => `${p.ticker}=${p.success ? p.price : 'FAILED'}`));
        
        for (const p of batch) {
          if (!isStreamActive) break;
          
          if (p.success) {
            const prev = last.get(p.ticker)
            if (prev === undefined || prev !== p.price) {
              last.set(p.ticker, p.price);
              const update = new PriceUpdate({
                ticker: p.ticker,
                price: p.price,
                timestamp: BigInt(p.timestamp),
                exchange: "BINANCE",
                source: "TradingView",
              });
              console.log(`\nstreaming price update: ${p.ticker} = $${p.price}`);
              
              try {
                yield update;
              } catch (yieldError: any) {
                if (yieldError?.code === 'ERR_STREAM_DESTROYED' || 
                    yieldError?.message?.includes('destroyed') ||
                    yieldError?.message?.includes('aborted')) {
                  console.log("client disconnected, stopping price stream");
                  isStreamActive = false;
                  break;
                } else {
                  throw yieldError;
                }
              }
            }
          } else {
            // Only log error if ticker is not being removed
            if (!tickerManagementService.isTickerBeingRemoved(p.ticker)) {
              console.log(`failed to extract price for ${p.ticker}: ${p.error}`);
            }
          }
        }
        
        if (isStreamActive) {
          await new Promise(r => setTimeout(r, intervalMs));
        }
      }
    } catch (error: any) {
      if (error?.code === 'ERR_STREAM_DESTROYED' || 
          error?.message?.includes('destroyed') ||
          error?.message?.includes('aborted')) {
        console.log("stream ended due to client disconnection");
      } else {
        console.error("error in streamPrices:", error);
        throw error;
      }
    }
    
    console.log("price stream ended");
  }
}

export function registerCryptoPriceRoutes(router: ConnectRouter) {
  const impl = new CryptoPriceServiceImpl();
  router.service(CryptoPriceService, impl);
}