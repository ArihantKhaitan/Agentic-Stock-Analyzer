const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const { analyzeStock, predictStockMovement, analyzeMarketTrends, categorizeInvestmentType } = require('./services/stockAnalyzer');
const { fetchNewsSentiment } = require('./services/newsAnalyzer');
const { getIndianStockData, validateStockSymbol } = require('./services/stockDataFetcher');
const { fetchTwitterSentiment, analyzeGeopoliticalEvents } = require('./services/socialSentiment');
const { 
  getGoogleTrends, 
  getWorldQuantData, 
  trackIndianPolitics, 
  trackPoliticalFlights,
  trackGlobalGeopolitics,
  getGlobalMarketCorrelation 
} = require('./services/comprehensiveDataSources');
const { COMPREHENSIVE_STOCK_LIST } = require('./services/comprehensiveStockList');
const { 
  getPortfolio, 
  addStockToPortfolio, 
  removeStockFromPortfolio, 
  updateStockQuantity,
  getPortfolioWithRecommendations,
  calculatePortfolioPerformance,
  addSIPToPortfolio
} = require('./services/portfolioManager');
const { getAllIndices, getNiftyData, getSensexData } = require('./services/indexIndices');
const { analyzeSIP, getSIPRecommendations } = require('./services/sipAnalyzer');
const { analyzeFutureOption, getFuturesOptionsRecommendations } = require('./services/futuresOptions');

const app = express();
// Use SERVER_PORT for backend, or default to 5001
const PORT = process.env.SERVER_PORT || process.env.PORT || 5001; // Changed to 5001 to avoid conflicts

app.use(cors());
app.use(express.json());

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Stock Analyzer API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      stocks: '/api/stocks/list',
      analyze: '/api/stocks/:symbol/analyze',
      predictions: '/api/predictions/daily',
      portfolio: '/api/portfolio'
    },
    frontend: 'http://localhost:3002'
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Stock Analyzer API is running' });
});

// Test portfolio import endpoint
app.get('/api/portfolio/import/test', (req, res) => {
  res.json({ 
    message: 'Portfolio import endpoint is available',
    endpoint: 'POST /api/portfolio/import',
    example: {
      userId: 'default',
      stocks: [{ symbol: 'RELIANCE', quantity: 2, purchasePrice: 1390.90 }],
      sips: []
    }
  });
});

// Get comprehensive list of ALL Indian stocks
app.get('/api/stocks/list', async (req, res) => {
  try {
    const { sector, search } = req.query;
    let stocks = COMPREHENSIVE_STOCK_LIST;
    
    // Filter by sector if provided
    if (sector) {
      stocks = stocks.filter(s => s.sector.toLowerCase() === sector.toLowerCase());
    }
    
    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      stocks = stocks.filter(s => 
        s.symbol.toLowerCase().includes(searchLower) || 
        s.name.toLowerCase().includes(searchLower)
      );
    }
    
    res.json(stocks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get stocks by sector
app.get('/api/stocks/sectors', async (req, res) => {
  try {
    const sectors = {};
    COMPREHENSIVE_STOCK_LIST.forEach(stock => {
      if (!sectors[stock.sector]) {
        sectors[stock.sector] = [];
      }
      sectors[stock.sector].push(stock);
    });
    res.json(sectors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get stock data and analysis
app.get('/api/stocks/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    
    // Validate symbol first
    const validation = validateStockSymbol(symbol);
    if (!validation.valid) {
      return res.status(400).json({ 
        error: validation.error,
        symbol: symbol,
        suggestion: validation.suggestion
      });
    }
    
    let stockData;
    try {
      stockData = await getIndianStockData(symbol);
    } catch (error) {
      return res.status(400).json({ 
        error: error.message,
        symbol: symbol,
        suggestion: 'Please check the stock symbol and try again.'
      });
    }
    
    res.json(stockData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get comprehensive stock analysis with predictions
app.post('/api/stocks/:symbol/analyze', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { includeNews = true, includeSocial = true } = req.body;

    // Validate and fetch stock data
    let stockData;
    try {
      stockData = await getIndianStockData(symbol);
    } catch (error) {
      return res.status(400).json({ 
        error: error.message,
        symbol: symbol,
        suggestion: 'Please check the stock symbol and try again.'
      });
    }
    
    // Fetch news sentiment
    let newsSentiment = null;
    let twitterSentiment = null;
    let geopoliticalEvents = null;
    
    if (includeNews) {
      newsSentiment = await fetchNewsSentiment(symbol, stockData.name || symbol);
    }

    // Fetch comprehensive data sources
    let googleTrends = null;
    let worldQuantData = null;
    let politicalEvents = null;
    let politicalFlights = null;
    let globalGeopolitics = null;
    let globalMarkets = null;
    
    if (includeSocial) {
      twitterSentiment = await fetchTwitterSentiment(symbol);
      geopoliticalEvents = await analyzeGeopoliticalEvents();
      
      // Additional comprehensive data
      googleTrends = await getGoogleTrends(stockData.name || symbol);
      worldQuantData = await getWorldQuantData(symbol, stockData.name || symbol);
      politicalEvents = await trackIndianPolitics();
      politicalFlights = await trackPoliticalFlights();
      globalGeopolitics = await trackGlobalGeopolitics();
      globalMarkets = await getGlobalMarketCorrelation();
    }

    // Perform technical analysis
    const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
    
    // Generate prediction with all sentiment data (including comprehensive sources)
    const prediction = await predictStockMovement(
      stockData, 
      technicalAnalysis, 
      newsSentiment, 
      twitterSentiment,
      {
        googleTrends,
        worldQuantData,
        politicalEvents,
        globalMarkets
      }
    );
    
    // Market trends analysis
    const marketTrends = await analyzeMarketTrends(stockData);
    
    // Categorize as short-term or long-term
    const investmentType = categorizeInvestmentType(technicalAnalysis, marketTrends, stockData.historicalData);

    res.json({
      symbol,
      name: stockData.name || symbol,
      currentPrice: stockData.currentPrice,
      analysis: {
        technical: technicalAnalysis,
        prediction,
        marketTrends,
        newsSentiment,
        twitterSentiment,
        geopoliticalEvents,
        googleTrends,
        worldQuantData,
        politicalEvents,
        politicalFlights,
        globalGeopolitics,
        globalMarkets
      },
      investmentType,
      recommendation: prediction.recommendation,
      confidence: prediction.confidence
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Validate stock symbol endpoint
app.get('/api/stocks/:symbol/validate', async (req, res) => {
  try {
    const { symbol } = req.params;
    const validation = validateStockSymbol(symbol);
    
    if (validation.valid) {
      res.json({
        valid: true,
        symbol: symbol.toUpperCase(),
        stockInfo: validation.stockInfo,
        message: `Stock symbol "${symbol}" is valid.`
      });
    } else {
      res.status(400).json({
        valid: false,
        symbol: symbol,
        error: validation.error,
        suggestion: validation.suggestion
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get daily predictions for multiple stocks
app.post('/api/predictions/daily', async (req, res) => {
  try {
    const { symbols } = req.body;
    const predictions = [];
    const errors = [];
    const geopoliticalEvents = await analyzeGeopoliticalEvents();

    for (const symbol of symbols || []) {
      try {
        // Validate before fetching
        const validation = validateStockSymbol(symbol);
        if (!validation.valid) {
          errors.push({
            symbol,
            error: validation.error,
            suggestion: validation.suggestion
          });
          continue;
        }
        
        const stockData = await getIndianStockData(symbol);
        const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
        const newsSentiment = await fetchNewsSentiment(symbol, stockData.name || symbol);
        const twitterSentiment = await fetchTwitterSentiment(symbol);
        const prediction = await predictStockMovement(stockData, technicalAnalysis, newsSentiment);
        const marketTrends = await analyzeMarketTrends(stockData);
        const investmentType = categorizeInvestmentType(technicalAnalysis, marketTrends, stockData.historicalData);
        
        predictions.push({
          symbol,
          name: stockData.name || symbol,
          currentPrice: stockData.currentPrice,
          predictedDirection: prediction.direction,
          predictedChange: prediction.predictedChange,
          predictedPrice: parseFloat(prediction.predictedPrice || stockData.currentPrice),
          confidence: prediction.confidence,
          recommendation: prediction.recommendation,
          reasons: prediction.reasons,
          investmentType: investmentType.type,
          shortTermProfit: investmentType.shortTermProfit,
          longTermProfit: investmentType.longTermProfit,
          twitterSentiment: twitterSentiment?.sentiment || 'neutral'
        });
      } catch (err) {
        console.error(`Error analyzing ${symbol}:`, err.message);
        errors.push({
          symbol,
          error: err.message
        });
      }
    }

    res.json({ 
      predictions, 
      errors: errors.length > 0 ? errors : undefined,
      geopoliticalEvents: geopoliticalEvents.slice(0, 5),
      timestamp: new Date().toISOString() 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get short-term vs long-term stock recommendations (ALL STOCKS)
app.get('/api/recommendations', async (req, res) => {
  try {
    const { type = 'all', limit = 50 } = req.query; // 'short-term', 'long-term', or 'all'
    // Use comprehensive stock list - can analyze all stocks
    // Filter out invalid symbols (like MINDTREE which merged with LTIM)
    const validStocks = COMPREHENSIVE_STOCK_LIST
      .filter(s => s.symbol && s.symbol !== 'MINDTREE') // Remove MINDTREE
      .slice(0, parseInt(limit) || 50)
      .map(s => s.symbol);
    
    const allStocks = validStocks;

    const shortTermStocks = [];
    const longTermStocks = [];
    const avoidStocks = [];

    for (const symbol of allStocks) {
      try {
        const stockData = await getIndianStockData(symbol);
        const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
        const marketTrends = await analyzeMarketTrends(stockData);
        const investmentType = categorizeInvestmentType(technicalAnalysis, marketTrends, stockData.historicalData);
        const newsSentiment = await fetchNewsSentiment(symbol, stockData.name || symbol);
        const prediction = await predictStockMovement(stockData, technicalAnalysis, newsSentiment);

        const stockInfo = {
          symbol,
          name: stockData.name || symbol,
          currentPrice: stockData.currentPrice,
          recommendation: prediction.recommendation,
          predictedChange: prediction.predictedChange,
          confidence: prediction.confidence,
          investmentType: investmentType.type,
          profit: investmentType.type === 'short-term' ? 
            investmentType.shortTermProfit : investmentType.longTermProfit
        };

        if (prediction.recommendation === 'SELL' || prediction.recommendation === 'HOLD') {
          avoidStocks.push(stockInfo);
        } else if (investmentType.type === 'short-term') {
          shortTermStocks.push(stockInfo);
        } else {
          longTermStocks.push(stockInfo);
        }
      } catch (err) {
        console.error(`Error processing ${symbol}:`, err.message);
      }
    }

    // Sort by profit potential
    shortTermStocks.sort((a, b) => parseFloat(b.profit.potential) - parseFloat(a.profit.potential));
    longTermStocks.sort((a, b) => parseFloat(b.profit.potential) - parseFloat(a.profit.potential));

    const result = {};
    if (type === 'all' || type === 'short-term') {
      result.shortTerm = shortTermStocks.slice(0, 10);
    }
    if (type === 'all' || type === 'long-term') {
      result.longTerm = longTermStocks.slice(0, 10);
    }
    if (type === 'all' || type === 'avoid') {
      result.avoid = avoidStocks.slice(0, 10);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get comprehensive market overview with all data sources
app.get('/api/market/overview', async (req, res) => {
  try {
    // Get top stocks from each major sector
    const topStocks = [
      'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'BHARTIARTL',
      'SBIN', 'BAJFINANCE', 'ITC', 'LT', 'MARUTI', 'TITAN', 'ASIANPAINT',
      'HINDUNILVR', 'NTPC', 'ULTRACEMCO', 'ONGC', 'TATASTEEL', 'WIPRO', 'SUNPHARMA'
    ];
    const overview = [];
    
    // Get global market correlation
    const globalMarkets = await getGlobalMarketCorrelation();
    
    // Get political events
    const politicalEvents = await trackIndianPolitics();
    const geopoliticalEvents = await trackGlobalGeopolitics();

    for (const symbol of topStocks) {
      try {
        const stockData = await getIndianStockData(symbol);
        const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
        const prediction = await predictStockMovement(stockData, technicalAnalysis, null);
        
        overview.push({
          symbol,
          name: stockData.name || symbol,
          currentPrice: stockData.currentPrice,
          change: stockData.change || 0,
          changePercent: stockData.changePercent || 0,
          prediction: prediction.direction,
          confidence: prediction.confidence
        });
      } catch (err) {
        console.error(`Error fetching ${symbol}:`, err.message);
      }
    }

    res.json({ 
      overview, 
      globalMarkets,
      politicalEvents: politicalEvents.slice(0, 5),
      geopoliticalEvents: geopoliticalEvents.slice(0, 5),
      timestamp: new Date().toISOString() 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get comprehensive global data
app.get('/api/global/data', async (req, res) => {
  try {
    const [politicalEvents, geopoliticalEvents, politicalFlights, globalMarkets] = await Promise.all([
      trackIndianPolitics(),
      trackGlobalGeopolitics(),
      trackPoliticalFlights(),
      getGlobalMarketCorrelation()
    ]);

    res.json({
      politicalEvents: politicalEvents.slice(0, 10),
      geopoliticalEvents: geopoliticalEvents.slice(0, 15),
      politicalFlights,
      globalMarkets,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Real-time stock data endpoint (for polling)
app.get('/api/stocks/:symbol/realtime', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { getRealTimeQuote } = require('./services/stockDataFetcher');
    const realTimeData = await getRealTimeQuote(symbol);
    
    if (!realTimeData) {
      return res.status(404).json({ error: 'Real-time data not available' });
    }
    
    res.json({
      symbol: symbol.toUpperCase(),
      ...realTimeData,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Real-time chart data endpoint
app.get('/api/stocks/:symbol/chart/realtime', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { getIndianStockData } = require('./services/stockDataFetcher');
    const stockData = await getIndianStockData(symbol, true);
    
    // Get recent data for chart (last 100 points)
    const chartData = stockData.historicalData.slice(0, 100).reverse();
    
    res.json({
      symbol: symbol.toUpperCase(),
      data: chartData,
      currentPrice: stockData.currentPrice,
      realTime: stockData.isRealTime,
      lastUpdated: stockData.lastUpdated
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Portfolio Management Endpoints

// Get portfolio for user
app.get('/api/portfolio', async (req, res) => {
  try {
    const userId = req.query.userId || 'default';
    console.log(`📊 Fetching portfolio for ${userId}...`);
    
    // First get basic portfolio
    const basicPortfolio = getPortfolio(userId);
    
    // If portfolio has holdings, calculate performance
    if (basicPortfolio.holdings && basicPortfolio.holdings.length > 0) {
      console.log(`📈 Calculating performance for ${basicPortfolio.holdings.length} holdings...`);
      const portfolio = await getPortfolioWithRecommendations(
        userId,
        getIndianStockData,
        analyzeStock,
        predictStockMovement
      );
      console.log(`✅ Portfolio calculated: Invested: ₹${portfolio.totalInvested?.toFixed(2)}, Current: ₹${portfolio.currentValue?.toFixed(2)}`);
      res.json(portfolio);
    } else {
      // Return basic portfolio if no holdings
      console.log(`📊 No holdings found, returning basic portfolio`);
      res.json(basicPortfolio);
    }
  } catch (error) {
    console.error('❌ Error fetching portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add stock to portfolio
app.post('/api/portfolio/add', async (req, res) => {
  try {
    const { userId = 'default', symbol, quantity, purchasePrice, purchaseDate, name } = req.body;
    
    if (!symbol || !quantity || !purchasePrice) {
      return res.status(400).json({ error: 'Missing required fields: symbol, quantity, purchasePrice' });
    }

    const portfolio = addStockToPortfolio(userId, {
      symbol,
      quantity: parseFloat(quantity),
      purchasePrice: parseFloat(purchasePrice),
      purchaseDate: purchaseDate || new Date().toISOString(),
      name
    });

    // Return updated portfolio with performance
    const portfolioWithPerformance = await getPortfolioWithRecommendations(
      userId,
      getIndianStockData,
      analyzeStock,
      predictStockMovement
    );

    res.json(portfolioWithPerformance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove stock from portfolio
app.delete('/api/portfolio/remove', async (req, res) => {
  try {
    const { userId = 'default', symbol } = req.body;
    
    if (!symbol) {
      return res.status(400).json({ error: 'Missing required field: symbol' });
    }

    removeStockFromPortfolio(userId, symbol);

    // Return updated portfolio
    const portfolio = await getPortfolioWithRecommendations(
      userId,
      getIndianStockData,
      analyzeStock,
      predictStockMovement
    );

    res.json(portfolio);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update stock quantity
app.put('/api/portfolio/update', async (req, res) => {
  try {
    const { userId = 'default', symbol, quantity } = req.body;
    
    if (!symbol || quantity === undefined) {
      return res.status(400).json({ error: 'Missing required fields: symbol, quantity' });
    }

    updateStockQuantity(userId, symbol, parseFloat(quantity));

    // Return updated portfolio
    const portfolio = await getPortfolioWithRecommendations(
      userId,
      getIndianStockData,
      analyzeStock,
      predictStockMovement
    );

    res.json(portfolio);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Import portfolio from JSON/CSV
app.post('/api/portfolio/import', async (req, res) => {
  console.log('📥 Portfolio import endpoint called');
  console.log('Request body:', JSON.stringify(req.body).substring(0, 200));
  
  try {
    const { userId = 'default', stocks, sips } = req.body;
    
    console.log('Portfolio import request:', { 
      userId, 
      stocksCount: stocks?.length || 0, 
      sipsCount: sips?.length || 0 
    });
    
    if (!stocks && !sips) {
      return res.status(400).json({ error: 'Missing stocks or sips data' });
    }

    if (!stocks || !Array.isArray(stocks)) {
      return res.status(400).json({ error: 'Stocks must be an array' });
    }

    let importedCount = 0;
    const errors = [];

    // Import stocks
    for (const stock of stocks) {
      try {
        if (!stock.symbol) {
          errors.push(`Stock missing symbol: ${JSON.stringify(stock)}`);
          continue;
        }
        if (!stock.quantity && stock.quantity !== 0) {
          errors.push(`Stock ${stock.symbol} missing quantity`);
          continue;
        }
        if (!stock.purchasePrice && stock.purchasePrice !== 0) {
          errors.push(`Stock ${stock.symbol} missing purchasePrice`);
          continue;
        }
        
        addStockToPortfolio(userId, {
          symbol: stock.symbol,
          quantity: parseFloat(stock.quantity),
          purchasePrice: parseFloat(stock.purchasePrice),
          purchaseDate: stock.purchaseDate || new Date().toISOString(),
          name: stock.name || stock.symbol
        });
        importedCount++;
      } catch (err) {
        console.error(`Error importing stock ${stock.symbol}:`, err);
        errors.push(`Failed to import ${stock.symbol}: ${err.message}`);
      }
    }

    // Import SIPs
    let importedSIPCount = 0;
    if (sips && Array.isArray(sips)) {
      for (const sip of sips) {
        try {
          if (!sip.fundName && !sip.name) {
            errors.push(`SIP missing fundName: ${JSON.stringify(sip)}`);
            continue;
          }
          addSIPToPortfolio(userId, {
            fundName: sip.fundName || sip.name,
            monthlyAmount: parseFloat(sip.monthlyAmount || sip.amount || 0),
            startDate: sip.startDate || new Date().toISOString(),
            durationMonths: parseFloat(sip.durationMonths || sip.duration || 12)
          });
          importedSIPCount++;
        } catch (err) {
          console.error(`Error importing SIP ${sip.fundName || sip.name}:`, err);
          errors.push(`Failed to import SIP ${sip.fundName || sip.name}: ${err.message}`);
        }
      }
    }

    if (importedCount === 0 && errors.length > 0) {
      return res.status(400).json({ 
        error: 'Failed to import any stocks',
        details: errors 
      });
    }

    // Return portfolio immediately (skip expensive async calculations)
    try {
      const basicPortfolio = getPortfolio(userId);
      
      // Start background calculation (don't wait)
      getPortfolioWithRecommendations(
        userId,
        getIndianStockData,
        analyzeStock,
        predictStockMovement
      ).then(() => {
        console.log(`✅ Portfolio calculation completed for ${userId}`);
      }).catch(err => {
        console.error('⚠️ Background portfolio calculation error:', err.message);
      });

      // Return immediately
      res.json({ 
        success: true, 
        message: `✅ Successfully imported ${importedCount} stocks and ${importedSIPCount} SIPs${errors.length > 0 ? ` (${errors.length} warnings)` : ''}`,
        portfolio: basicPortfolio,
        errors: errors.length > 0 ? errors.slice(0, 5) : undefined,
        note: 'Portfolio performance is being calculated. Please refresh in a few seconds to see updated values.'
      });
    } catch (portfolioError) {
      console.error('Error getting portfolio:', portfolioError);
      const portfolio = getPortfolio(userId);
      res.json({ 
        success: true, 
        message: `✅ Imported ${importedCount} stocks`,
        portfolio,
        warning: 'Please refresh to see updated portfolio values.'
      });
    }
  } catch (error) {
    console.error('Portfolio import error:', error);
    res.status(500).json({ 
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Nifty & Sensex Endpoints
app.get('/api/indices', async (req, res) => {
  try {
    const indices = await getAllIndices();
    res.json(indices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/indices/nifty', async (req, res) => {
  try {
    const nifty = await getNiftyData();
    res.json(nifty);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/indices/sensex', async (req, res) => {
  try {
    const sensex = await getSensexData();
    res.json(sensex);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// SIP Analysis Endpoints
app.post('/api/sip/analyze', async (req, res) => {
  try {
    const { symbol, monthlyAmount, startDate, durationMonths } = req.body;
    
    if (!symbol || !monthlyAmount) {
      return res.status(400).json({ error: 'Missing required fields: symbol, monthlyAmount' });
    }

    const sipAnalysis = await analyzeSIP(
      symbol,
      parseFloat(monthlyAmount),
      startDate || new Date().toISOString().split('T')[0],
      parseInt(durationMonths) || 12
    );
    
    res.json(sipAnalysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/sip/recommendations', async (req, res) => {
  try {
    const { symbols, monthlyAmount } = req.body;
    
    if (!symbols || !Array.isArray(symbols)) {
      return res.status(400).json({ error: 'Missing or invalid symbols array' });
    }

    const recommendations = await getSIPRecommendations(symbols, parseFloat(monthlyAmount) || 5000);
    res.json({ recommendations, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Futures & Options Endpoints
app.post('/api/futures-options/analyze', async (req, res) => {
  try {
    const { symbol, contractType, expiryDate, strikePrice, optionType } = req.body;
    
    if (!symbol || !contractType) {
      return res.status(400).json({ error: 'Missing required fields: symbol, contractType' });
    }

    const foAnalysis = await analyzeFutureOption(symbol, contractType, expiryDate, strikePrice, optionType);
    
    if (foAnalysis.error) {
      return res.status(400).json(foAnalysis);
    }
    
    res.json(foAnalysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/futures-options/recommendations', async (req, res) => {
  try {
    const { symbols, contractType } = req.body;
    
    if (!symbols || !Array.isArray(symbols)) {
      return res.status(400).json({ error: 'Missing or invalid symbols array' });
    }

    const recommendations = await getFuturesOptionsRecommendations(symbols, contractType || 'FUTURES');
    res.json({ recommendations, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// News & Trends Endpoint (comprehensive analysis data)
app.get('/api/news-trends/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    
    // Validate symbol first
    const validation = validateStockSymbol(symbol);
    if (!validation.valid) {
      return res.status(400).json({ 
        error: validation.error,
        symbol: symbol,
        suggestion: validation.suggestion
      });
    }
    
    let stockData;
    try {
      stockData = await getIndianStockData(symbol);
    } catch (error) {
      return res.status(400).json({ 
        error: error.message,
        symbol: symbol
      });
    }
    
    const [newsSentiment, twitterSentiment, googleTrends, worldQuantData, politicalEvents] = await Promise.all([
      fetchNewsSentiment(symbol, stockData.name || symbol),
      fetchTwitterSentiment(symbol),
      getGoogleTrends(stockData.name || symbol),
      getWorldQuantData(symbol, stockData.name || symbol),
      trackIndianPolitics()
    ]);
    
    res.json({
      symbol,
      name: stockData.name || symbol,
      newsSentiment,
      twitterSentiment,
      googleTrends,
      worldQuantData,
      politicalEvents: politicalEvents.slice(0, 10),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Log all registered routes for debugging
const routes = [];
app._router.stack.forEach((middleware) => {
  if (middleware.route) {
    const methods = Object.keys(middleware.route.methods).join(',').toUpperCase();
    routes.push(`${methods} ${middleware.route.path}`);
  }
});
console.log('\n📋 Registered Routes:');
routes.forEach(route => console.log(`  ${route}`));
console.log('');

app.listen(PORT, () => {
  console.log(`\n✅ Stock Analyzer Backend Server running on port ${PORT}`);
  console.log(`📡 API available at: http://localhost:${PORT}/api`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📦 Portfolio import: http://localhost:${PORT}/api/portfolio/import`);
  console.log('');
}).on('error', (err) => {
  console.error(`\n❌ Error starting server on port ${PORT}:`);
  console.error(err.message);
  if (err.code === 'EADDRINUSE') {
    console.error(`\n⚠️  Port ${PORT} is already in use. Please close the other application or change the port.\n`);
  }
  process.exit(1);
});

