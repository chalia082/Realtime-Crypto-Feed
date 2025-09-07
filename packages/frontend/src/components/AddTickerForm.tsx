'use client'

import { FormEvent, useState } from "react";

interface AddTickerFormProps {
  onAddTicker: (ticker: string) => Promise<void>;
  isLoading: boolean;
}

export default function AddTickerForm({ onAddTicker, isLoading }: AddTickerFormProps) {

  const [ticker, setTicker] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return;

    setTicker("");
    await onAddTicker(ticker.trim().toUpperCase());
  }

  return (
    <form onSubmit={handleSubmit} className="flex justify-between ">
      <div className="relative w-full">
        <span className="absolute left-3 top-2 text-[13px] text-gray-500">Ticker</span>
        <input 
          type="text"
          value={ticker}
          onChange={(e) => setTicker(e.target.value)}
          placeholder="e.g., TSLA"
          className="h-14 px-3 pt-6 pb-1 w-full text-[13px] bg-gray-100 dark:bg-background hover:bg-black/10 transition-all duration-200 ease-in focus:outline-0"
          disabled={isLoading}
        />
      </div>
      <button
        type="submit"
        disabled={isLoading || !ticker.trim()}
        className="bg-black text-white px-6 "
      >
        Add
      </button>
    </form>
  )
}
