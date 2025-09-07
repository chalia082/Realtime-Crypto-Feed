
import { cryptoClient } from "@/lib/crypto-client";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";

export const cryptoQueryKeys = {
  activeTickers: ['activeTickers'] as const,
  priceStream: (tickers: string[]) => ['priceStream', tickers] as const,
}

export type LivePrice = {
  ticker: string,
  price: string,
  timestamp: number,
  exchange: string,
  source: string,
}

export function useAddTicker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ticker: string) => {
      const response = await cryptoClient.addTicker({
        ticker: ticker.toUpperCase()
      });
      return response;
    },

    onSuccess: (data, ticker) => {
      console.log('Ticker added successfully: ', data);

      queryClient.invalidateQueries({
        queryKey: cryptoQueryKeys.activeTickers,
      });
    },

    onError: (error, ticker) => {
      console.error('Failed to add ticker:', ticker, error);
    },
  });
}

export function useRemoveTicker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ticker: string) => {
      const response = await cryptoClient.removeTicker({
        ticker: ticker.toUpperCase()
      });
      return response;
    },

    onSuccess: (data, ticker) => {
      console.log('Ticker removed successfully: ', data);

      queryClient.invalidateQueries({
        queryKey: cryptoQueryKeys.activeTickers,
      });
    },

    onError: (error, ticker) => {
      console.error('Failed to remove ticker: ', ticker, error);
    },
  });
}

export function useActiveTickers() {
  
  return useQuery({
    queryKey: cryptoQueryKeys.activeTickers,

    queryFn: async () => {
      const response = await cryptoClient.getActiveTickers({});
      return response;
    },
    staleTime: 1000 * 30,
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
    retry: 3
  });
}

export function usePriceStream(tickers: string[]) {
  const [prices, setPrices] = useState<Record<string, LivePrice>>({});
  const abortRef = useRef<AbortController | null>(null);

  const deps = useMemo(() => tickers.map(t => t.toUpperCase().trim()).filter(Boolean).sort(), [tickers])

  useEffect(() => {
    if (deps.length === 0) {
      setPrices({});
      return;
    }

    // cancel any previous stream
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac

    let cancelled = false;

    (async () => {
      try {
        const stream = cryptoClient.streamPrices({ tickers: deps }, { signal: ac.signal });
        for await (const update of stream) {
          if (cancelled) break;

          const ts = typeof update.timestamp === "bigint"
            ? Number(update.timestamp)
            : (update.timestamp as unknown as number);

          setPrices(prev => ({
            ...prev,
            [update.ticker]: {
              ticker: update.ticker,
              price: update.price,
              timestamp: ts,
              exchange: update.exchange,
              source: update.source,
            },
          }));
        }
      } catch (err: any) {
        if (err?.name !== "AbortError" && !err?.message?.includes("aborted") && !err?.message?.includes("canceled")) {
          console.error('price stream error:', err);
        }
      }
    })();

    return () => {
      cancelled = true,
      ac.abort();
    };
  }, [deps.join(',')]);

  return prices;
}







