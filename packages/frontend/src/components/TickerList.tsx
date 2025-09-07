'use client'
import { IoCloseSharp } from "react-icons/io5";

interface TickerListProps {
  tickers: string[];
  onRemoveTicker: (ticker: string) => Promise<void>;
  isLoading: boolean;
}


import Image from "next/image";
import { usePriceStream } from "@/hooks/useCrypto";
import { useEffect, useMemo, useRef, useState } from "react";

export function TickerList({ tickers, onRemoveTicker, isLoading }: TickerListProps) {

  // subscribe to live prices for visible tickers
  const livePrices = usePriceStream(tickers);

  const [boldTickers, setBoldTickers] = useState<Record<string, boolean>>({});
  const lastPricesRef = useRef<Record<string, string>>({});
  const timeoutRefs = useRef<Record<string, NodeJS.Timeout>>({});
  const previousTickersRef = useRef<string[]>([]);

  const orderedTickers = useMemo(
    () => [...tickers].map(t => t.toUpperCase()).sort(),
    [tickers]
  );

  const triggerBoldAnimation = (ticker: string, duration: number = 2000) => {
    if (timeoutRefs.current[ticker]) {
      clearTimeout(timeoutRefs.current[ticker]);
    }

    setBoldTickers(prev => ({...prev, [ticker]: true}));

    timeoutRefs.current[ticker] = setTimeout(() => {
      setBoldTickers(prev => ({ ...prev, [ticker]: false }));
      delete timeoutRefs.current[ticker];
    }, duration);
  };

  // bold animation for newly added tickers
  useEffect(() => {
    const previousTickers = previousTickersRef.current;
    const newTickers = orderedTickers.filter(ticker => !previousTickers.includes(ticker));

    newTickers.forEach(ticker => {
      triggerBoldAnimation(ticker, 2000);
    });

    previousTickersRef.current = [...orderedTickers];
  }, [orderedTickers])

  // bold animation for price change
  useEffect(() => {
    for (const ticker of orderedTickers) {
      const priceObj = livePrices[ticker];
      const currentPrice = priceObj?.price;
      const lastPrice = lastPricesRef.current[ticker];

      if (currentPrice && lastPrice !== undefined && currentPrice !== lastPrice) {
        triggerBoldAnimation(ticker, 1000);
      }

      if (currentPrice) {
        lastPricesRef.current[ticker] = currentPrice;
      }
    }
  }, [livePrices, orderedTickers]);

  // cleanup timeouts
  useEffect(() => {
    return () => {
      Object.values(timeoutRefs.current).forEach(timeout => {
        if (timeout) clearTimeout(timeout);
      });
      timeoutRefs.current = {};
    };
  }, []);

  return (
    <div className="flex flex-col gap-4 shrink transition-all duration-500 ease-in-out">
      {orderedTickers.map((ticker) => {
        const priceObj = livePrices[ticker];
        const price = priceObj?.price ?? '-';
        const isBold = boldTickers[ticker] || false;
        return (
          <div key={ticker} className={`flex gap-3 w-full items-center py-5 px-3 rounded-lg shadow-sm dark:outline transition-all duration-100 ease-in-out`} >
            <div className="flex items-center justify-between w-full">
              <span className="font-bold">{ticker}</span>
              <span 
                className={`px-2 py-0.5 rounded transition-all duration-100 ease-in-out
                  ${isBold ? "font-bold scale-y-105" : "font-normal"}
                  `}
                title={priceObj?.timestamp ? new Date(priceObj.timestamp).toLocaleTimeString(): ""}
              >
                {price === "-" ? (
                  <>
                    <Image 
                      src="/loading-black.svg" 
                      width={25} 
                      height={25} 
                      alt="Loading" 
                      className="dark:hidden"
                    />
                    <Image 
                      src="/loading-white.svg" 
                      width={25} 
                      height={25} 
                      alt="Loading" 
                      className="hidden dark:block"
                    />
                  </>
                ) : (
                  `${price}`
                )}
              </span>
            </div>
            <button
              onClick={() => onRemoveTicker(ticker)}
              className="group"
              aria-label={`Remove ${ticker}`}
              title={`Remove ${ticker}`}
            >
              <div className="p-2 hover:bg-black/10 transition-all duration-200 ease-in">
                <IoCloseSharp className="size-3" />
              </div>
            </button>
          </div>
        );
      })}
    </div>
  )
}