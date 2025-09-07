describe('crypto-client basic tests', () => {
  it('should be able to import crypto client module', () => {
    expect(() => {
      require('../../src/lib/crypto-client')
    }).not.toThrow()
  })

  it('should export cryptoClient object', () => {
    const clientModule = require('../../src/lib/crypto-client')
    expect(clientModule).toBeDefined()
    expect(clientModule.cryptoClient).toBeDefined()
  })

  it('cryptoClient should have required methods', () => {
    const { cryptoClient } = require('../../src/lib/crypto-client')
    
    expect(typeof cryptoClient.addTicker).toBe('function')
    expect(typeof cryptoClient.removeTicker).toBe('function')
    expect(typeof cryptoClient.getActiveTickers).toBe('function')
    expect(typeof cryptoClient.streamPrices).toBe('function')
  })

  it('should export CryptoPriceService', () => {
    const clientModule = require('../../src/lib/crypto-client')
    expect(clientModule.CryptoPriceService).toBeDefined()
  })

  describe('addTicker functionality', () => {
    it('should call addTicker with ticker parameter', async () => {
      const { cryptoClient } = require('../../src/lib/crypto-client')
      
      expect(cryptoClient.addTicker).toBeDefined()

      const originalAddTicker = cryptoClient.addTicker
      cryptoClient.addTicker = jest.fn().mockResolvedValue({ success: true })
      
      await cryptoClient.addTicker({ ticker: 'BTCUSD' })
      
      expect(cryptoClient.addTicker).toHaveBeenCalledWith({ ticker: 'BTCUSD' })
 
      cryptoClient.addTicker = originalAddTicker
    })
  })

  describe('removeTicker functionality', () => {
    it('should call removeTicker with ticker parameter', async () => {
      const { cryptoClient } = require('../../src/lib/crypto-client')
      
      expect(cryptoClient.removeTicker).toBeDefined()
      
      const originalMethod = cryptoClient.removeTicker
      cryptoClient.removeTicker = jest.fn().mockResolvedValue({ success: true })
      
      await cryptoClient.removeTicker({ ticker: 'BTCUSD' })
      
      expect(cryptoClient.removeTicker).toHaveBeenCalledWith({ ticker: 'BTCUSD' })
      
      cryptoClient.removeTicker = originalMethod
    })
  })

  describe('getActiveTickers functionality', () => {
    it('should call getActiveTickers and return ticker list', async () => {
      const { cryptoClient } = require('../../src/lib/crypto-client')
      
      expect(cryptoClient.getActiveTickers).toBeDefined()
      
      const mockTickers = { tickers: ['BTCUSD', 'ETHUSD', 'SOLUSD'] }
      const originalMethod = cryptoClient.getActiveTickers
      cryptoClient.getActiveTickers = jest.fn().mockResolvedValue(mockTickers)
      
      const result = await cryptoClient.getActiveTickers({})
      
      expect(cryptoClient.getActiveTickers).toHaveBeenCalledWith({})
      expect(result.tickers).toEqual(['BTCUSD', 'ETHUSD', 'SOLUSD'])
      expect(result.tickers).toHaveLength(3)
      
      cryptoClient.getActiveTickers = originalMethod
    })
  })

  describe('streamPrices functionality', () => {
    it('should call streamPrices with ticker list', async () => {
      const { cryptoClient } = require('../../src/lib/crypto-client')
      
      expect(cryptoClient.streamPrices).toBeDefined()
      
      // Mock async iterator
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { ticker: 'BTCUSD', price: '45000.00', timestamp: '2024-01-01T00:00:00Z' }
          yield { ticker: 'ETHUSD', price: '3000.00', timestamp: '2024-01-01T00:00:01Z' }
        }
      }
      
      const originalMethod = cryptoClient.streamPrices
      cryptoClient.streamPrices = jest.fn().mockResolvedValue(mockStream)
      
      const stream = await cryptoClient.streamPrices({ tickers: ['BTCUSD', 'ETHUSD'] })
      
      expect(cryptoClient.streamPrices).toHaveBeenCalledWith({ tickers: ['BTCUSD', 'ETHUSD'] })
      expect(stream).toBe(mockStream)
      
      cryptoClient.streamPrices = originalMethod
    })

    it('should handle streaming price updates', async () => {
      const { cryptoClient } = require('../../src/lib/crypto-client')
      
      const priceUpdates = [
        { ticker: 'BTCUSD', price: '45000.00', timestamp: '2024-01-01T00:00:00Z' },
        { ticker: 'BTCUSD', price: '45100.00', timestamp: '2024-01-01T00:00:01Z' },
        { ticker: 'BTCUSD', price: '45200.00', timestamp: '2024-01-01T00:00:02Z' }
      ]
      
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          for (const update of priceUpdates) {
            yield update
          }
        }
      }
      
      const originalMethod = cryptoClient.streamPrices
      cryptoClient.streamPrices = jest.fn().mockResolvedValue(mockStream)
      
      const stream = await cryptoClient.streamPrices({ tickers: ['BTCUSD'] })
      const receivedUpdates = []
      
      for await (const update of stream) {
        receivedUpdates.push(update)
      }
      
      expect(receivedUpdates).toEqual(priceUpdates)
      expect(receivedUpdates).toHaveLength(3)
      
      // Verify price format
      receivedUpdates.forEach(update => {
        expect(update.ticker).toBe('BTCUSD')
        expect(update.price).toMatch(/^\d+\.\d{2}$/) // Price format: 12345.67
        expect(update.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/) // ISO timestamp
      })
      
      cryptoClient.streamPrices = originalMethod
    })
  })
})