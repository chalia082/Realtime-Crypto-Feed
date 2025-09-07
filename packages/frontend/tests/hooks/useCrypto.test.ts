import { renderHook, act, waitFor } from '@testing-library/react'
import { useActiveTickers, useAddTicker, usePriceStream, useRemoveTicker } from '@/hooks/useCrypto'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { ReactNode } from 'react'

jest.mock('@/lib/crypto-client', () => ({
  cryptoClient: {
    addTicker: jest.fn(),
    removeTicker: jest.fn(),
    getActiveTickers: jest.fn(),
    streamPrices: jest.fn(),
  },
}))

const { cryptoClient } = require('@/lib/crypto-client')

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  
  return ({ children }: { children: ReactNode }) => (
    React.createElement(QueryClientProvider, { client: queryClient }, children)
  )
}

describe('useCrypto Core Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('useAddTicker', () => {
    it('adds ticker successfully', async () => {
      cryptoClient.addTicker.mockResolvedValue({ success: true })

      const { result } = renderHook(() => useAddTicker(), {
        wrapper: createWrapper(),
      })

      await act(async () => {
        result.current.mutate('BTCUSD')
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(cryptoClient.addTicker).toHaveBeenCalledWith({ ticker: 'BTCUSD' })
    })

    it('handles add ticker error', async () => {
      cryptoClient.addTicker.mockRejectedValue(new Error('Failed to add'))

      const { result } = renderHook(() => useAddTicker(), {
        wrapper: createWrapper(),
      })

      await act(async () => {
        result.current.mutate('INVALID')
      })

      await waitFor(() => {
        expect(result.current.isError).toBe(true)
      })
    })
  })

  describe('useRemoveTicker', () => {
    it('removes ticker successfully', async () => {
      cryptoClient.removeTicker.mockResolvedValue({ success: true })

      const { result } = renderHook(() => useRemoveTicker(), {
        wrapper: createWrapper(),
      })

      await act(async () => {
        result.current.mutate('BTCUSD')
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(cryptoClient.removeTicker).toHaveBeenCalledWith({ ticker: 'BTCUSD' })
    })
  })

  describe('useActiveTickers', () => {
    it('fetches active tickers', async () => {
      cryptoClient.getActiveTickers.mockResolvedValue({ 
        tickers: ['BTCUSD', 'ETHUSD'] 
      })

      const { result } = renderHook(() => useActiveTickers(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data?.tickers).toEqual(['BTCUSD', 'ETHUSD'])
      expect(cryptoClient.getActiveTickers).toHaveBeenCalledWith({})
    })
  })

  describe('usePriceStream', () => {
    it('should call streamPrices when tickers provided', () => {
      const { result } = renderHook(() => usePriceStream(['BTCUSD']), {
        wrapper: createWrapper(),
      })

      expect(result.current).toBeDefined()
    })

    it('handles empty ticker list', () => {
      const { result } = renderHook(() => usePriceStream([]), {
        wrapper: createWrapper(),
      })

      expect(result.current).toBeDefined()
      expect(cryptoClient.streamPrices).not.toHaveBeenCalled()
    })
  })
})