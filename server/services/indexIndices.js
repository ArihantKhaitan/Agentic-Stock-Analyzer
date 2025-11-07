const axios = require('axios');
const moment = require('moment');

// Alternative APIs for Indian indices
const FINNHUB_API_BASE = 'https://finnhub.io/api/v1';
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY || 'demo';
const NSE_BASE = 'https://www.nseindia.com';

// Index symbols for alternative APIs
const INDEX_SYMBOLS = {
  'Nifty 50': 'NSE:NIFTY',
  'Sensex': 'BSE:SENSEX', 
  'Bank Nifty': 'NSE:BANKNIFTY'
};

// Fetch index data from NSE API
async function fetchNSEIndex(symbol) {
  try {
    // Map to NSE API format
    const nseSymbol = symbol === 'Nifty 50' ? 'NIFTY' : symbol === 'Bank Nifty' ? 'NIFTY BANK' : null;
    if (!nseSymbol) throw new Error('Index not supported by NSE API');
    
    const url = `${NSE_BASE}/api/marketStatus-indices`;
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
        'Referer': `${NSE_BASE}/`
      },
      timeout: 10000
    });

    if (response.data && Array.isArray(response.data)) {
      const indexData = response.data.find(d => d.index === nseSymbol);
      if (indexData) {
        const currentValue = parseFloat(indexData.last);
        const previousClose = parseFloat(indexData.previousClose);
        const change = currentValue - previousClose;
        const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

        return {
          name: symbol,
          currentValue: currentValue,
          previousClose: previousClose,
          change: change,
          changePercent: changePercent,
          high: parseFloat(indexData.high) || currentValue,
          low: parseFloat(indexData.low) || currentValue,
          open: parseFloat(indexData.open) || previousClose,
          week52High: parseFloat(indexData.week52High) || currentValue * 1.1,
          week52Low: parseFloat(indexData.week52Low) || currentValue * 0.9,
          volume: parseInt(indexData.totalTurnover) || 0,
          historicalData: [],
          isRealTime: true,
          lastUpdated: new Date().toISOString(),
          dataSource: 'NSE India'
        };
      }
    }
    throw new Error('Index data not found in NSE response');
  } catch (error) {
    console.log(`NSE index fetch failed:`, error.message);
    throw error;
  }
}

// Fetch index data from Finnhub
async function fetchFinnhubIndex(indexName) {
  try {
    const symbolCode = INDEX_SYMBOLS[indexName];
    if (!symbolCode) throw new Error('Index not supported');
    
    const url = `${FINNHUB_API_BASE}/quote?symbol=${symbolCode}&token=${FINNHUB_API_KEY}`;
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    if (response.data && response.data.c && response.data.c > 0) {
      const data = response.data;
      const currentValue = data.c;
      const previousClose = data.pc || currentValue;
      const change = currentValue - previousClose;
      const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

      return {
        name: indexName,
        currentValue: currentValue,
        previousClose: previousClose,
        change: change,
        changePercent: changePercent,
        high: data.h || currentValue,
        low: data.l || currentValue,
        open: data.o || previousClose,
        week52High: currentValue * 1.1, // Estimated
        week52Low: currentValue * 0.9, // Estimated
        volume: data.v || 0,
        historicalData: [],
        isRealTime: true,
        lastUpdated: new Date().toISOString(),
        dataSource: 'Finnhub API'
      };
    }
    throw new Error('Invalid Finnhub response');
  } catch (error) {
    console.log(`Finnhub index fetch failed:`, error.message);
    throw error;
  }
}

async function getIndexData(symbol, indexName) {
  try {
    // Try NSE first (for Nifty and Bank Nifty)
    if (indexName === 'Nifty 50' || indexName === 'Bank Nifty') {
      try {
        return await fetchNSEIndex(indexName);
      } catch (error) {
        console.log(`NSE failed, trying Finnhub for ${indexName}...`);
      }
    }

    // Try Finnhub
    try {
      return await fetchFinnhubIndex(indexName);
    } catch (error) {
      console.log(`Finnhub failed for ${indexName}`);
    }

    // Fallback to estimated data
    console.warn(`All APIs failed for ${indexName}, using estimated data`);
    const mockValue = indexName === 'Nifty 50' ? 24500 : indexName === 'Sensex' ? 79500 : 48000;
    return {
      name: indexName,
      symbol: symbol,
      currentValue: mockValue,
      previousClose: mockValue * 0.998,
      change: mockValue * 0.002,
      changePercent: 0.2,
      high: mockValue * 1.01,
      low: mockValue * 0.99,
      open: mockValue * 0.999,
      week52High: mockValue * 1.1,
      week52Low: mockValue * 0.9,
      volume: 0,
      historicalData: [],
      isRealTime: false,
      lastUpdated: new Date().toISOString(),
      dataSource: 'Estimated',
      isMock: true
    };
  } catch (error) {
    console.error(`Error fetching ${indexName}:`, error.message);
    throw error;
  }
}

async function getNiftyData() {
  return await getIndexData(NIFTY_SYMBOL, 'Nifty 50');
}

async function getSensexData() {
  return await getIndexData(SENSEX_SYMBOL, 'Sensex');
}

async function getBankNiftyData() {
  return await getIndexData(BANKNIFTY_SYMBOL, 'Bank Nifty');
}

async function getAllIndices() {
  try {
    const [nifty, sensex, bankNifty] = await Promise.all([
      getNiftyData(),
      getSensexData(),
      getBankNiftyData()
    ]);
    
    return {
      nifty,
      sensex,
      bankNifty,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error fetching all indices:', error.message);
    throw error;
  }
}

module.exports = {
  getNiftyData,
  getSensexData,
  getBankNiftyData,
  getAllIndices
};

