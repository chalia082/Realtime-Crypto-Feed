import test, { expect } from "playwright/test";

async function callBackendAPI(method: string, body?: any) {
  const response = await fetch(`http://localhost:8080/crypto.v1.CryptoPriceService/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  return response;
}

test.describe('Price Streaming', () => {
  test('backend should be running', async () => {
    const response = await callBackendAPI('GetActiveTickers');
    expect(response.status).toBe(200);
    console.log('backend is running');
  });

  test('can add and remove tickers', async () => {
    // add ticker
    const addResponse = await callBackendAPI('AddTicker', { ticker: 'BTCUSD' });
    expect(addResponse.status).toBe(200);
    console.log('ticker added');

    await new Promise(resolve => setTimeout(resolve, 2000));

    // getactiveticker
    const getResponse = await callBackendAPI('GetActiveTickers');
    const data = await getResponse.json();
    expect(data.tickers).toContain('BTCUSD');
    console.log('ticker is active');

    // remove ticker
    const removeResponse = await callBackendAPI('RemoveTicker', { ticker: 'BTCUSD' });
    expect(removeResponse.status).toBe(200);
    console.log('ticker removed');
  });

  test('streaming endpoint exists', async () => {
    const response = await fetch('http://localhost:8080/crypto.v1.CryptoPriceService/StreamPrices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tickers: ['BTCUSD'] })
    });

    expect(response.status).toBe(415);
    console.log('streaming endpoint responds');
    
    if (response.body) {
      const reader = response.body.getReader();
      reader.cancel();
    }
  });

})
