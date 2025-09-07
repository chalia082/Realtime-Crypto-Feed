import { act, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TickerList } from '@/components/TickerList'
import React from 'react'

jest.mock('@/hooks/useCrypto', () => ({
  usePriceStream: jest.fn(() => ({})),
}))

const { usePriceStream } = require('@/hooks/useCrypto')

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  
  return ({ children }: { children: React.ReactNode }) => (
    React.createElement(QueryClientProvider, { client: queryClient }, children)
  )
}

const mockOnRemoveTicker = jest.fn()

describe('TickerList Core Tests', () => {
  beforeEach(() => {
    jest.clearAllTimers()
    mockOnRemoveTicker.mockClear()
    usePriceStream.mockReturnValue({})
  })

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers()
    })
  })

  it('renders ticker list', async () => {
    const tickers = ['BTCUSD', 'ETHUSD']
    
    await act(async () => {
      render(
        <TickerList 
          tickers={tickers} 
          onRemoveTicker={mockOnRemoveTicker} 
          isLoading={false}
        />,
        { wrapper: createWrapper() }
      )
    })
    
    expect(screen.getByText('BTCUSD')).toBeInTheDocument()
    expect(screen.getByText('ETHUSD')).toBeInTheDocument()
  })

  it('calls onRemoveTicker when remove button clicked', async () => {
    const tickers = ['BTCUSD']
    
    await act(async () => {
      render(
        <TickerList 
          tickers={tickers} 
          onRemoveTicker={mockOnRemoveTicker} 
          isLoading={false}
        />,
        { wrapper: createWrapper() }
      )
    })
    
    const removeButton = screen.getByRole('button')

    await act(async () => {
      fireEvent.click(removeButton)
    })
    
    expect(mockOnRemoveTicker).toHaveBeenCalledWith('BTCUSD')
  })

  it('shows loading state', async () => {
    await act(async () => {
      render(
        <TickerList 
          tickers={[]} 
          onRemoveTicker={mockOnRemoveTicker} 
          isLoading={true}
        />,
        { wrapper: createWrapper() }
      )
    })
    
    expect(screen.getByAltText('Loading')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveClass('animate-spin')
  })

  it('sorts tickers alphabetically', async () => {
    const tickers = ['ETHUSD', 'BTCUSD', 'ADAUSD']
    
    await act(async () => {
      render(
        <TickerList 
          tickers={tickers} 
          onRemoveTicker={mockOnRemoveTicker} 
          isLoading={false}
        />,
        { wrapper: createWrapper() }
      )
    })
    
    const tickerElements = screen.getAllByText(/USD$/)
    expect(tickerElements[0]).toHaveTextContent('ADAUSD')
    expect(tickerElements[1]).toHaveTextContent('BTCUSD')
    expect(tickerElements[2]).toHaveTextContent('ETHUSD')
  })

  it('handles empty ticker list', async () => {
    await act(async () => {
      render(
        <TickerList 
          tickers={[]} 
          onRemoveTicker={mockOnRemoveTicker} 
          isLoading={false}
        />,
        { wrapper: createWrapper() }
      )
    })
    
    expect(screen.queryByText(/USD/)).not.toBeInTheDocument()
  })
})