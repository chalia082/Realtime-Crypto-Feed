'use client'

import React from 'react'
import AddTickerForm from './AddTickerForm'
import { useActiveTickers, useAddTicker, useRemoveTicker } from '@/hooks/useCrypto';
import { TickerList } from './TickerList';


export default function TickerDashboard() {

  const addTickerMutation = useAddTicker();
  const removeTickerMutation = useRemoveTicker();
  const {
    data: activeTickers,
    isLoading,
  } = useActiveTickers();

  const handleAddTicker = async (ticker: string) => {
    try {
      await addTickerMutation.mutateAsync(ticker);
    } catch (error) {
      console.error('Failed to add ticker', error);
    }
  };

  const handleRemoveTicker = async (ticker: string) => {
    try {
      await removeTickerMutation.mutateAsync(ticker);
    } catch (error) {
      console.log(`Error removing ${ticker}: ${error}`);
    }
    
  }

  return (
    <div className='w-96 space-y-2'>
      <AddTickerForm onAddTicker={handleAddTicker} isLoading={addTickerMutation.isPending} />
      <TickerList
        tickers={activeTickers?.tickers || []}
        onRemoveTicker={handleRemoveTicker}
        isLoading={isLoading}
      />
    </div>
  )
}
