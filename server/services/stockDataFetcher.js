const axios = require('axios');
const moment = require('moment');
const cheerio = require('cheerio');
const { COMPREHENSIVE_STOCK_LIST, COMPREHENSIVE_STOCK_MAPPING, COMPREHENSIVE_STOCK_NAMES } = require('./comprehensiveStockList');

// Alternative APIs for Indian stock data
// Priority: NSE/BSE scraping > Finnhub > Alpha Vantage > Estimated data
const FINNHUB_API_BASE = 'https://finnhub.io/api/v1';
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY || 'demo'; // Use demo key or set your own
const ALPHA_VANTAGE_API_BASE = 'https://www.alphavantage.co/query';
const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY || 'demo'; // Use demo key or set your own
const NSE_BASE = 'https://www.nseindia.com';
const BSE_BASE = 'https://www.bseindia.com';

// Use comprehensive stock mapping (100+ stocks)
const STOCK_MAPPING = COMPREHENSIVE_STOCK_MAPPING;
const STOCK_NAMES = COMPREHENSIVE_STOCK_NAMES;

// Validate stock symbol against comprehensive list
function validateStockSymbol(symbol) {
  const upperSymbol = symbol.toUpperCase().trim();
  const stockInfo = COMPREHENSIVE_STOCK_LIST.find(s => s.symbol === upperSymbol);
  
  if (!stockInfo) {
    // Check if it's a valid NSE symbol format (alphanumeric, no special chars except -)
    if (!/^[A-Z0-9-]+$/.test(upperSymbol) || upperSymbol.length < 2 || upperSymbol.length > 20) {
      return {
        valid: false,
        error: `Invalid stock symbol format: ${symbol}. Symbol must be 2-20 alphanumeric characters.`,
        suggestion: null
      };
    }
    
    // Try to find similar symbols
    const similarSymbols = COMPREHENSIVE_STOCK_LIST
      .filter(s => s.symbol.startsWith(upperSymbol.substring(0, 3)) || 
                   s.symbol.includes(upperSymbol.substring(0, 3)))
      .slice(0, 3)
      .map(s => s.symbol);
    
    return {
      valid: false,
      error: `Stock symbol "${symbol}" not found in our database.`,
      suggestion: similarSymbols.length > 0 ? `Did you mean: ${similarSymbols.join(', ')}?` : 'Please check the symbol and try again.'
    };
  }
  
  return {
    valid: true,
    stockInfo: stockInfo
  };
}

// Realistic price ranges for major Indian stocks (for better mock data)
const STOCK_PRICE_RANGES = {
  'RELIANCE': { base: 2400, min: 2000, max: 3000 },
  'TCS': { base: 3800, min: 3200, max: 4500 },
  'HDFCBANK': { base: 1650, min: 1400, max: 2000 },
  'INFY': { base: 1550, min: 1300, max: 1800 },
  'ICICIBANK': { base: 1100, min: 900, max: 1300 },
  'SBIN': { base: 750, min: 600, max: 900 },
  'BHARTIARTL': { base: 1200, min: 1000, max: 1400 },
  'ITC': { base: 450, min: 380, max: 520 },
  'KOTAKBANK': { base: 1850, min: 1600, max: 2100 },
  'LT': { base: 3800, min: 3200, max: 4500 },
  'AXISBANK': { base: 1200, min: 1000, max: 1400 },
  'ASIANPAINT': { base: 3200, min: 2800, max: 3600 },
  'MARUTI': { base: 11200, min: 9500, max: 13000 },
  'ULTRACEMCO': { base: 9800, min: 8500, max: 11000 },
  'TITAN': { base: 3800, min: 3200, max: 4400 },
  'NESTLEIND': { base: 24500, min: 21000, max: 28000 },
  'WIPRO': { base: 450, min: 380, max: 520 },
  'TECHM': { base: 1400, min: 1200, max: 1600 },
  'HCLTECH': { base: 1400, min: 1200, max: 1600 },
  'SUNPHARMA': { base: 1450, min: 1200, max: 1700 },
  'ONGC': { base: 260, min: 220, max: 300 },
  'POWERGRID': { base: 280, min: 240, max: 320 },
  'NTPC': { base: 330, min: 280, max: 380 },
  'IOC': { base: 140, min: 120, max: 160 },
  'BPCL': { base: 600, min: 500, max: 700 },
  'HPCL': { base: 520, min: 450, max: 600 },
  'GAIL': { base: 175, min: 150, max: 200 },
  'TATASTEEL': { base: 160, min: 130, max: 190 },
  'JSWSTEEL': { base: 850, min: 700, max: 1000 },
  'ADANIENT': { base: 3200, min: 2700, max: 3700 },
  'BAJFINANCE': { base: 880, min: 750, max: 1000 },
  'BAJAJFINSV': { base: 1650, min: 1400, max: 1900 },
  'HINDUNILVR': { base: 2600, min: 2300, max: 2900 },
  'DMART': { base: 4200, min: 3600, max: 4800 },
  'DIVISLAB': { base: 3900, min: 3300, max: 4500 },
  'DRREDDY': { base: 6200, min: 5300, max: 7100 },
  'CIPLA': { base: 1450, min: 1200, max: 1700 },
  'SWIGGY': { base: 400, min: 350, max: 450 },
  'SUZLON': { base: 55, min: 45, max: 65 },
  'INOXWIND': { base: 140, min: 120, max: 160 },
  'JINDALSTAIN': { base: 730, min: 650, max: 800 },
  'HINDCOPPER': { base: 240, min: 200, max: 280 },
  'HFCL': { base: 75, min: 65, max: 85 },
  'SCHNEIDER': { base: 860, min: 750, max: 950 },
  'APOLLOTYRE': { base: 440, min: 380, max: 500 },
  'BEL': { base: 420, min: 360, max: 480 },
  'SILVERBEES': { base: 137, min: 120, max: 150 },
  'TATAGOLD': { base: 12.5, min: 11, max: 14 }
};

// Fetch data from NSE (National Stock Exchange) India
async function fetchNSEQuote(symbol) {
  try {
    const url = `${NSE_BASE}/api/quote-equity?symbol=${symbol.toUpperCase()}`;
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
        'Referer': `${NSE_BASE}/`
      },
      timeout: 10000
    });

    if (response.data && response.data.priceInfo) {
      const priceInfo = response.data.priceInfo;
      const currentPrice = parseFloat(priceInfo.lastPrice) || parseFloat(priceInfo.intraDayHighPrice);
      const previousClose = parseFloat(priceInfo.previousClose);
      const change = currentPrice - previousClose;
      const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

      return {
        price: Math.round(currentPrice * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        volume: parseInt(priceInfo.totalTradedVolume) || 0,
        high: parseFloat(priceInfo.intraDayHighPrice) || currentPrice,
        low: parseFloat(priceInfo.intraDayLowPrice) || currentPrice,
        open: parseFloat(priceInfo.open) || previousClose,
        timestamp: Math.floor(Date.now() / 1000),
        marketState: 'REGULAR',
        isRealTime: true,
        dataSource: 'NSE India'
      };
    }
    throw new Error('Invalid NSE response');
  } catch (error) {
    console.log(`NSE fetch failed for ${symbol}:`, error.message);
    throw error;
  }
}

// Fetch data from Finnhub API
async function fetchFinnhubQuote(symbol) {
  try {
    // For Indian stocks, use symbol.NS format or just symbol
    const symbolCode = `${symbol.toUpperCase()}.NS`;
    const url = `${FINNHUB_API_BASE}/quote?symbol=${symbolCode}&token=${FINNHUB_API_KEY}`;
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    if (response.data && response.data.c && response.data.c > 0) {
      const data = response.data;
      const currentPrice = data.c;
      const previousClose = data.pc || currentPrice;
      const change = currentPrice - previousClose;
      const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

      return {
        price: Math.round(currentPrice * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        volume: data.v || 0,
        high: data.h || currentPrice,
        low: data.l || currentPrice,
        open: data.o || previousClose,
        timestamp: data.t || Math.floor(Date.now() / 1000),
        marketState: 'REGULAR',
        isRealTime: true,
        dataSource: 'Finnhub API'
      };
    }
    throw new Error('Invalid Finnhub response');
  } catch (error) {
    console.log(`Finnhub fetch failed for ${symbol}:`, error.message);
    throw error;
  }
}

// Track logged errors to avoid spam
const loggedErrors = new Set();

// Fetch historical data from NSE India
async function fetchNSEHistorical(symbol, days = 365) {
  try {
    // NSE historical data endpoint - try multiple formats
    const endpoints = [
      `${NSE_BASE}/api/historical/cm/equity?symbol=${symbol.toUpperCase()}`,
      `${NSE_BASE}/api/quote-equity?symbol=${symbol.toUpperCase()}&series=EQ`,
      `${NSE_BASE}/api/historical/securityArchives?from=${moment().subtract(days, 'days').format('DD-MMM-YYYY')}&to=${moment().format('DD-MMM-YYYY')}&symbol=${symbol.toUpperCase()}&dataType=priceVolumeDeliverable`
    ];

    for (const url of endpoints) {
      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json',
            'Accept-Language': 'en-US,en;q=0.9',
            'Referer': `${NSE_BASE}/`,
            'Origin': NSE_BASE
          },
          timeout: 10000,
          validateStatus: function (status) {
            return status < 500; // Don't throw on client errors
          }
        });

        // Try to parse different response formats
        let data = null;
        if (response.data && response.data.data && Array.isArray(response.data.data)) {
          data = response.data.data;
        } else if (response.data && Array.isArray(response.data)) {
          data = response.data;
        } else if (response.data && response.data.historical && Array.isArray(response.data.historical)) {
          data = response.data.historical;
        }

        if (data && data.length > 0) {
          const historicalData = [];
          const cutoffDate = moment().subtract(days, 'days');
          
          data.forEach(item => {
            let dateStr = item.CH_TIMESTAMP || item.TIMESTAMP || item.date || item.Date;
            if (!dateStr) return;
            
            const date = moment(dateStr, ['DD-MMM-YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'], true);
            if (!date.isValid()) return;
            
            if (date.isAfter(cutoffDate) || date.isSame(cutoffDate, 'day')) {
              const open = parseFloat(item.CH_OPENING_PRICE || item.OPEN_PRICE || item.Open || item.open || 0);
              const high = parseFloat(item.CH_TRADE_HIGH_PRICE || item.HIGH_PRICE || item.High || item.high || 0);
              const low = parseFloat(item.CH_TRADE_LOW_PRICE || item.LOW_PRICE || item.Low || item.low || 0);
              const close = parseFloat(item.CH_CLOSING_PRICE || item.CLOSE_PRICE || item.Close || item.close || 0);
              const volume = parseInt(item.CH_TOT_TRADED_QTY || item.TOTAL_TRADED_QUANTITY || item.Volume || item.volume || 0);

              if (close > 0) { // Only add if we have valid close price
                historicalData.push({
                  date: date.format('YYYY-MM-DD'),
                  timestamp: date.unix(),
                  open: open || close,
                  high: high || close,
                  low: low || close,
                  close: close,
                  volume: volume,
                  adjClose: close
                });
              }
            }
          });
          
          if (historicalData.length > 0) {
            return historicalData.sort((a, b) => b.timestamp - a.timestamp); // Most recent first
          }
        }
      } catch (err) {
        continue; // Try next endpoint
      }
    }
    
    throw new Error('NSE historical endpoint not accessible');
  } catch (error) {
    // Silently fail - NSE may require cookies/session
    throw error;
  }
}

// Fetch historical data from Finnhub (with better error handling)
async function fetchFinnhubHistorical(symbol, days = 365) {
  // Skip if using demo key (will always fail for historical data)
  if (FINNHUB_API_KEY === 'demo') {
    const errorKey = `FINNHUB_DEMO_${symbol}`;
    if (!loggedErrors.has(errorKey)) {
      // Only log once on startup
      if (loggedErrors.size === 0) {
        console.log('⚠️  Finnhub demo key detected - historical data unavailable. Set FINNHUB_API_KEY env variable for full access.');
      }
      loggedErrors.add(errorKey);
    }
    throw new Error('Demo key - historical data not available');
  }

  try {
    const symbolCode = `${symbol.toUpperCase()}.NS`;
    const to = Math.floor(Date.now() / 1000);
    const from = to - (days * 24 * 60 * 60);
    const url = `${FINNHUB_API_BASE}/stock/candle?symbol=${symbolCode}&resolution=D&from=${from}&to=${to}&token=${FINNHUB_API_KEY}`;
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 15000,
      validateStatus: function (status) {
        return status < 500; // Don't throw on 4xx errors
      }
    });

    // Handle 401 errors silently
    if (response.status === 401) {
      throw new Error('Authentication failed');
    }

    if (response.data && response.data.s === 'ok' && response.data.c && response.data.c.length > 0) {
      const data = response.data;
      const historicalData = [];
      
      for (let i = 0; i < data.t.length; i++) {
        historicalData.push({
          date: moment.unix(data.t[i]).format('YYYY-MM-DD'),
          timestamp: data.t[i],
          open: data.o[i],
          high: data.h[i],
          low: data.l[i],
          close: data.c[i],
          volume: data.v[i] || 0,
          adjClose: data.c[i]
        });
      }
      
      return historicalData.reverse(); // Most recent first
    }
    throw new Error('Invalid Finnhub historical response');
  } catch (error) {
    // Only log non-401 errors
    if (!error.message.includes('Authentication') && !loggedErrors.has(`FINNHUB_${symbol}`)) {
      console.log(`Finnhub historical fetch failed for ${symbol}:`, error.message);
      loggedErrors.add(`FINNHUB_${symbol}`);
    }
    throw error;
  }
}

// Get real-time quote data - tries multiple sources
async function getRealTimeQuote(symbol) {
  // Try NSE first (most reliable for Indian stocks)
  try {
    return await fetchNSEQuote(symbol);
  } catch (error) {
    console.log(`NSE failed, trying Finnhub for ${symbol}...`);
  }

  // Try Finnhub as backup
  try {
    return await fetchFinnhubQuote(symbol);
  } catch (error) {
    console.log(`Finnhub failed for ${symbol}`);
  }

  // Fallback to estimated data
  console.warn(`All APIs failed for ${symbol}, using estimated data`);
  return getFallbackQuote(symbol);
}

// Fallback quote generator (only used if all APIs fail)
function getFallbackQuote(symbol) {
  const priceRange = STOCK_PRICE_RANGES[symbol.toUpperCase()];
  const basePrice = priceRange ? priceRange.base : (500 + Math.random() * 2000);
  
  const dailyVariation = (Math.random() - 0.45) * 0.03;
  const currentPrice = basePrice * (1 + dailyVariation);
  const previousClose = basePrice * (1 + (Math.random() - 0.5) * 0.02);
  const change = currentPrice - previousClose;
  const changePercent = (change / previousClose) * 100;
  
  return {
    price: Math.round(currentPrice * 100) / 100,
    change: Math.round(change * 100) / 100,
    changePercent: Math.round(changePercent * 100) / 100,
    volume: Math.floor(Math.random() * 5000000) + 1000000,
    high: currentPrice * (1 + Math.random() * 0.02),
    low: currentPrice * (1 - Math.random() * 0.02),
    open: previousClose * (1 + (Math.random() - 0.5) * 0.01),
    timestamp: Math.floor(Date.now() / 1000),
    marketState: 'REGULAR',
    isRealTime: false,
    dataSource: 'Estimated (All APIs unavailable)',
    warning: 'Using estimated data. All stock data APIs unavailable.'
  };
}

async function getIndianStockData(symbol, includeRealTime = true) {
  try {
    // Validate stock symbol first
    const validation = validateStockSymbol(symbol);
    if (!validation.valid) {
      throw new Error(validation.error + (validation.suggestion ? ` ${validation.suggestion}` : ''));
    }

    let historicalData = [];
    let dataSource = 'Estimated';
    let realTimeData = null;

    // Try multiple sources for historical data
    // 1. Try NSE first (most reliable for Indian stocks)
    try {
      historicalData = await fetchNSEHistorical(symbol, 365);
      dataSource = 'NSE India';
    } catch (error) {
      // 2. Try Finnhub (requires valid API key)
      try {
        historicalData = await fetchFinnhubHistorical(symbol, 365);
        dataSource = 'Finnhub API';
      } catch (err) {
        // Will generate estimated data below
      }
    }

    // Get real-time data if requested
    if (includeRealTime) {
      realTimeData = await getRealTimeQuote(symbol);
      if (realTimeData?.dataSource && realTimeData.dataSource !== 'Estimated') {
        dataSource = realTimeData.dataSource;
      }
    }

    // If no historical data from APIs, generate estimated
    if (historicalData.length === 0) {
      const warningKey = `NO_HIST_${symbol}`;
      if (!loggedErrors.has(warningKey)) {
        console.log(`Generating estimated historical data for ${symbol} (real-time price available)`);
        loggedErrors.add(warningKey);
      }
      const priceRange = STOCK_PRICE_RANGES[symbol.toUpperCase()];
      const basePrice = priceRange ? priceRange.base : (realTimeData?.price || 500 + Math.random() * 2000);
      const currentPrice = realTimeData?.price || basePrice * (1 + (Math.random() - 0.5) * 0.1);
      const minPrice = priceRange ? priceRange.min : basePrice * 0.7;
      const maxPrice = priceRange ? priceRange.max : basePrice * 1.3;
      
      const startDate = moment().subtract(1, 'year');
      let runningPrice = basePrice * 0.8;
      
      for (let i = 0; i < 252; i++) { // ~1 year of trading days
        const date = moment(startDate).add(i, 'days');
        if (date.day() !== 0 && date.day() !== 6) { // Skip weekends
          const drift = (currentPrice - runningPrice) / (252 - i) * 5;
          const randomWalk = (Math.random() - 0.48) * (basePrice * 0.02);
          runningPrice = Math.max(minPrice, Math.min(maxPrice, runningPrice + drift + randomWalk));
          
          historicalData.push({
            date: date.format('YYYY-MM-DD'),
            timestamp: date.unix(),
            open: runningPrice * (1 + (Math.random() - 0.5) * 0.01),
            high: runningPrice * (1 + Math.random() * 0.03),
            low: runningPrice * (1 - Math.random() * 0.03),
            close: runningPrice,
            volume: Math.floor(Math.random() * 5000000) + 1000000,
            adjClose: runningPrice
          });
        }
      }
      historicalData = historicalData.reverse(); // Most recent first
      dataSource = 'Estimated (API unavailable)';
    }

    // Get current and previous prices
    const closes = historicalData.map(d => d.close);
    const currentPrice = realTimeData?.price || (closes.length > 0 ? closes[0] : 0);
    const previousClose = closes.length > 1 ? closes[1] : (realTimeData?.open || currentPrice);
    const change = currentPrice - previousClose;
    const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;
    
    // Calculate 52-week high/low
    const week52High = closes.length > 0 ? Math.max(...closes) : currentPrice;
    const week52Low = closes.length > 0 ? Math.min(...closes) : currentPrice;

    const stockName = STOCK_NAMES[symbol.toUpperCase()] || symbol;
    const stockInfo = validation.stockInfo || COMPREHENSIVE_STOCK_LIST.find(s => s.symbol === symbol.toUpperCase());
    
    return {
      symbol: symbol.toUpperCase(),
      name: stockName,
      exchange: stockInfo?.exchange || 'NSE',
      sector: stockInfo?.sector || 'General',
      currentPrice: Math.round(currentPrice * 100) / 100,
      previousClose: Math.round(previousClose * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      volume: realTimeData?.volume || (historicalData[0]?.volume || 0),
      week52High: Math.round(week52High * 100) / 100,
      week52Low: Math.round(week52Low * 100) / 100,
      high: realTimeData?.high || (historicalData[0]?.high || currentPrice),
      low: realTimeData?.low || (historicalData[0]?.low || currentPrice),
      open: realTimeData?.open || (historicalData[0]?.open || currentPrice),
      marketCap: null,
      historicalData: historicalData,
      realTimeData: realTimeData,
      isRealTime: realTimeData?.isRealTime || false,
      lastUpdated: new Date().toISOString(),
      metadata: {
        currency: 'INR',
        dataPoints: historicalData.length,
        dateRange: {
          start: historicalData.length > 0 ? historicalData[historicalData.length - 1]?.date : null,
          end: historicalData.length > 0 ? historicalData[0]?.date : null
        },
        dataSource: dataSource,
        validated: true
      }
    };
  } catch (error) {
    console.error(`Error fetching data for ${symbol}:`, error.message);
    
    // Return error details for invalid symbols
    const validation = validateStockSymbol(symbol);
    if (!validation.valid) {
      throw new Error(validation.error + (validation.suggestion ? ` ${validation.suggestion}` : ''));
    }
    
    // Fallback to mock data only if symbol is valid but API fails
    console.warn(`Falling back to estimated data for ${symbol}`);
    return getEnhancedMockStockData(symbol, error.message);
  }
}

function getEnhancedMockStockData(symbol, errorMessage = null) {
  // Generate enhanced mock historical data with realistic prices
  const priceRange = STOCK_PRICE_RANGES[symbol.toUpperCase()];
  const basePrice = priceRange ? priceRange.base : (500 + Math.random() * 2000);
  const minPrice = priceRange ? priceRange.min : basePrice * 0.7;
  const maxPrice = priceRange ? priceRange.max : basePrice * 1.3;
  
  const historicalData = [];
  let currentPrice = basePrice * (1 + (Math.random() - 0.5) * 0.1);
  const startDate = moment().subtract(10, 'years');
  let runningPrice = basePrice * 0.8;
  
  for (let i = 0; i < 2500; i++) {
    const date = moment(startDate).add(i, 'days');
    if (date.day() !== 0 && date.day() !== 6) { // Skip weekends
      const drift = (currentPrice - runningPrice) / (2500 - i) * 10;
      const randomWalk = (Math.random() - 0.48) * (basePrice * 0.02);
      runningPrice = Math.max(minPrice, Math.min(maxPrice, runningPrice + drift + randomWalk));
      
      historicalData.push({
        date: date.format('YYYY-MM-DD'),
        timestamp: date.unix(),
        open: runningPrice * (1 + (Math.random() - 0.5) * 0.01),
        high: runningPrice * (1 + Math.random() * 0.03),
        low: runningPrice * (1 - Math.random() * 0.03),
        close: runningPrice,
        volume: Math.floor(Math.random() * 5000000) + 1000000,
        adjClose: runningPrice
      });
    }
  }

  const closes = historicalData.map(d => d.close);
  const previousClose = closes[closes.length - 2] || currentPrice;
  const change = currentPrice - previousClose;
  const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

  return {
    symbol: symbol.toUpperCase(),
    name: STOCK_NAMES[symbol.toUpperCase()] || symbol,
    exchange: 'NSE',
    currentPrice: Math.round(currentPrice * 100) / 100,
    previousClose: Math.round(previousClose * 100) / 100,
    change: Math.round(change * 100) / 100,
    changePercent: Math.round(changePercent * 100) / 100,
    volume: Math.floor(Math.random() * 5000000) + 1000000,
    week52High: Math.round(Math.max(...historicalData.map(d => d.high)) * 100) / 100,
    week52Low: Math.round(Math.min(...historicalData.map(d => d.low)) * 100) / 100,
    historicalData: historicalData.reverse(),
    metadata: {
      currency: 'INR',
      dataPoints: historicalData.length,
      dateRange: {
        start: historicalData[historicalData.length - 1]?.date,
        end: historicalData[0]?.date
      },
      dataSource: 'Estimated Data (All APIs unavailable)',
      warning: errorMessage || 'Using estimated data. All stock data APIs unavailable.'
    }
  };
}

module.exports = {
  getIndianStockData,
  getRealTimeQuote,
  validateStockSymbol,
  STOCK_MAPPING,
  STOCK_NAMES
};

