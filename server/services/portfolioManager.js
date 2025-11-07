// Portfolio Management Service
// Handles user portfolio with stock holdings, purchase prices, and recommendations

// In-memory storage (in production, use database)
let portfolios = {};

// Get or create portfolio for user
function getPortfolio(userId = 'default') {
  if (!portfolios[userId]) {
    portfolios[userId] = {
      userId,
      holdings: [],
      sips: [],
      totalInvested: 0,
      currentValue: 0,
      totalProfit: 0,
      totalProfitPercent: 0,
      lastUpdated: new Date().toISOString()
    };
  }
  // Ensure sips array exists (for backward compatibility)
  if (!portfolios[userId].sips) {
    portfolios[userId].sips = [];
  }
  return portfolios[userId];
}

// Add stock to portfolio
function addStockToPortfolio(userId, stockData) {
  const portfolio = getPortfolio(userId);
  const { symbol, quantity, purchasePrice, purchaseDate, name } = stockData;

  // Check if stock already exists
  const existingIndex = portfolio.holdings.findIndex(h => h.symbol === symbol.toUpperCase());
  
  if (existingIndex >= 0) {
    // Update existing holding (average cost method)
    const existing = portfolio.holdings[existingIndex];
    const totalQuantity = existing.quantity + quantity;
    const totalCost = (existing.purchasePrice * existing.quantity) + (purchasePrice * quantity);
    const avgPrice = totalCost / totalQuantity;
    
    portfolio.holdings[existingIndex] = {
      ...existing,
      quantity: totalQuantity,
      purchasePrice: avgPrice,
      purchaseDate: purchaseDate || existing.purchaseDate
    };
  } else {
    // Add new holding
    portfolio.holdings.push({
      symbol: symbol.toUpperCase(),
      name: name || symbol,
      quantity: quantity,
      purchasePrice: purchasePrice,
      purchaseDate: purchaseDate || new Date().toISOString(),
      investedAmount: quantity * purchasePrice
    });
  }

  return portfolio;
}

// Remove stock from portfolio
function removeStockFromPortfolio(userId, symbol) {
  const portfolio = getPortfolio(userId);
  portfolio.holdings = portfolio.holdings.filter(h => h.symbol !== symbol.toUpperCase());
  return portfolio;
}

// Update stock quantity
function updateStockQuantity(userId, symbol, quantity) {
  const portfolio = getPortfolio(userId);
  const holding = portfolio.holdings.find(h => h.symbol === symbol.toUpperCase());
  
  if (holding) {
    holding.quantity = quantity;
    holding.investedAmount = quantity * holding.purchasePrice;
  }
  
  return portfolio;
}

// Calculate portfolio performance with current prices
async function calculatePortfolioPerformance(userId, stockDataFetcher) {
  const portfolio = getPortfolio(userId);
  
  if (portfolio.holdings.length === 0) {
    return {
      ...portfolio,
      currentValue: 0,
      totalProfit: 0,
      totalProfitPercent: 0,
      holdings: []
    };
  }

  let totalInvested = 0;
  let totalCurrentValue = 0;
  const holdingsWithPerformance = [];

  // Fetch current prices and calculate performance for each holding
  for (const holding of portfolio.holdings) {
    try {
      const investedAmount = holding.quantity * holding.purchasePrice;
      totalInvested += investedAmount;

      // Fetch current stock data
      const stockData = await stockDataFetcher(holding.symbol);
      // Priority: realTimeData > currentPrice > previousClose > purchasePrice
      let currentPrice = stockData.realTimeData?.price || 
                        stockData.currentPrice || 
                        stockData.previousClose || 
                        holding.purchasePrice || 
                        0;
      
      if (!currentPrice || currentPrice <= 0) {
        console.warn(`⚠️ Invalid price (${currentPrice}) for ${holding.symbol}, using purchase price`);
        currentPrice = holding.purchasePrice;
      }
      
      const currentValue = holding.quantity * currentPrice;
      totalCurrentValue += currentValue;

      const profit = currentValue - investedAmount;
      const profitPercent = investedAmount > 0 ? (profit / investedAmount) * 100 : 0;

      holdingsWithPerformance.push({
        ...holding,
        currentPrice: currentPrice,
        currentValue: currentValue,
        profit: profit,
        profitPercent: profitPercent,
        investedAmount: investedAmount,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error(`Error fetching data for ${holding.symbol}:`, error.message);
      // Use holding without current price if fetch fails
      holdingsWithPerformance.push({
        ...holding,
        currentPrice: holding.purchasePrice, // Fallback to purchase price
        currentValue: holding.investedAmount,
        profit: 0,
        profitPercent: 0,
        investedAmount: holding.quantity * holding.purchasePrice
      });
      totalInvested += holding.quantity * holding.purchasePrice;
      totalCurrentValue += holding.quantity * holding.purchasePrice;
    }
  }

  const totalProfit = totalCurrentValue - totalInvested;
  const totalProfitPercent = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

  return {
    ...portfolio,
    holdings: holdingsWithPerformance,
    totalInvested: totalInvested,
    currentValue: totalCurrentValue,
    totalProfit: totalProfit,
    totalProfitPercent: totalProfitPercent,
    lastUpdated: new Date().toISOString()
  };
}

// Get portfolio with recommendations
async function getPortfolioWithRecommendations(userId, stockDataFetcher, analyzeStock, predictStockMovement) {
  const portfolio = await calculatePortfolioPerformance(userId, stockDataFetcher);
  
  // Add recommendations for each holding
  for (let i = 0; i < portfolio.holdings.length; i++) {
    const holding = portfolio.holdings[i];
    
    try {
      const stockData = await stockDataFetcher(holding.symbol);
      const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
      const prediction = await predictStockMovement(stockData, technicalAnalysis, null, null);
      
      // Determine action based on prediction and current profit/loss
      let action = 'HOLD';
      let actionReason = 'Maintain current position';
      
      if (prediction.recommendation === 'SELL' && holding.profitPercent > 5) {
        action = 'SELL';
        actionReason = 'Prediction suggests selling and you have good profit';
      } else if (prediction.recommendation === 'SELL' && holding.profitPercent < -5) {
        action = 'SELL';
        actionReason = 'Prediction suggests selling to minimize losses';
      } else if (prediction.recommendation === 'BUY' && holding.profitPercent < -10) {
        action = 'BUY MORE';
        actionReason = 'Prediction is bullish and you can average down';
      } else if (prediction.recommendation === 'BUY' && holding.profitPercent > 0) {
        action = 'HOLD';
        actionReason = 'Prediction is bullish, hold for more gains';
      } else if (prediction.recommendation === 'BUY') {
        action = 'BUY MORE';
        actionReason = 'Strong buy signal, consider adding';
      }

      portfolio.holdings[i] = {
        ...holding,
        prediction: prediction,
        recommendedAction: action,
        actionReason: actionReason,
        confidence: prediction.confidence
      };
    } catch (error) {
      console.error(`Error getting recommendation for ${holding.symbol}:`, error.message);
      portfolio.holdings[i] = {
        ...holding,
        recommendedAction: 'HOLD',
        actionReason: 'Unable to fetch recommendations'
      };
    }
  }

  return portfolio;
}

// Add SIP to portfolio
function addSIPToPortfolio(userId, sipData) {
  const portfolio = getPortfolio(userId);
  const { fundName, monthlyAmount, startDate, durationMonths } = sipData;

  // Check if SIP already exists
  const existingIndex = portfolio.sips.findIndex(s => s.fundName === fundName);
  
  if (existingIndex >= 0) {
    // Update existing SIP
    portfolio.sips[existingIndex] = {
      ...portfolio.sips[existingIndex],
      monthlyAmount: monthlyAmount,
      durationMonths: durationMonths,
      startDate: startDate || portfolio.sips[existingIndex].startDate
    };
  } else {
    // Add new SIP
    portfolio.sips.push({
      fundName,
      monthlyAmount,
      startDate: startDate || new Date().toISOString(),
      durationMonths,
      investedAmount: 0,
      currentValue: 0,
      profit: 0,
      profitPercent: 0
    });
  }

  return portfolio;
}

// Remove SIP from portfolio
function removeSIPFromPortfolio(userId, fundName) {
  const portfolio = getPortfolio(userId);
  portfolio.sips = portfolio.sips.filter(s => s.fundName !== fundName);
  return portfolio;
}

module.exports = {
  getPortfolio,
  addStockToPortfolio,
  removeStockFromPortfolio,
  updateStockQuantity,
  calculatePortfolioPerformance,
  getPortfolioWithRecommendations,
  addSIPToPortfolio,
  removeSIPFromPortfolio
};

