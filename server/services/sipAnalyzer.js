const { getIndianStockData } = require('./stockDataFetcher');
const { analyzeStock, predictStockMovement } = require('./stockAnalyzer');
const { fetchNewsSentiment } = require('./newsAnalyzer');

// Analyze SIP performance and provide recommendations
async function analyzeSIP(symbol, monthlyAmount, startDate, durationMonths = 12) {
  try {
    // Get stock data
    const stockData = await getIndianStockData(symbol);
    const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
    const newsSentiment = await fetchNewsSentiment(symbol, stockData.name || symbol);
    const prediction = await predictStockMovement(stockData, technicalAnalysis, newsSentiment);
    
    // Calculate SIP returns based on historical data
    const historicalData = stockData.historicalData || [];
    const currentPrice = stockData.currentPrice;
    
    // Simulate SIP investment
    let totalUnits = 0;
    let totalInvested = 0;
    const startDateObj = new Date(startDate);
    
    // Calculate monthly investments
    for (let month = 0; month < durationMonths; month++) {
      const investDate = new Date(startDateObj);
      investDate.setMonth(investDate.getMonth() + month);
      
      // Find closest historical data point
      const investDateStr = investDate.toISOString().split('T')[0];
      const closestData = historicalData.find(d => d.date <= investDateStr) || historicalData[historicalData.length - 1];
      
      if (closestData) {
        const priceAtInvestment = closestData.close;
        const unitsBought = monthlyAmount / priceAtInvestment;
        totalUnits += unitsBought;
        totalInvested += monthlyAmount;
      }
    }
    
    const currentValue = totalUnits * currentPrice;
    const profit = currentValue - totalInvested;
    const profitPercent = totalInvested > 0 ? (profit / totalInvested) * 100 : 0;
    
    // Predict future SIP returns
    const predictedPrice = parseFloat(prediction.predictedPrice || currentPrice);
    const predictedValue = totalUnits * predictedPrice;
    const predictedProfit = predictedValue - totalInvested;
    const predictedProfitPercent = totalInvested > 0 ? (predictedProfit / totalInvested) * 100 : 0;
    
    // Generate recommendation
    let recommendation = 'CONTINUE';
    let recommendationReason = '';
    
    if (prediction.recommendation === 'SELL' && profitPercent > 15) {
      recommendation = 'REDUCE';
      recommendationReason = 'Consider reducing SIP amount or stopping. Stock showing negative signals and you have good profits.';
    } else if (prediction.recommendation === 'BUY' && profitPercent < 0) {
      recommendation = 'INCREASE';
      recommendationReason = 'Stock is down but showing positive signals. Consider increasing SIP amount to average down.';
    } else if (prediction.recommendation === 'BUY') {
      recommendation = 'CONTINUE';
      recommendationReason = 'Stock showing positive momentum. Continue your SIP for better returns.';
    } else if (prediction.recommendation === 'HOLD') {
      recommendation = 'CONTINUE';
      recommendationReason = 'Stock showing neutral signals. Continue SIP but monitor closely.';
    }
    
    return {
      symbol,
      name: stockData.name || symbol,
      currentPrice,
      monthlyAmount,
      totalInvested,
      totalUnits,
      currentValue,
      profit,
      profitPercent,
      predictedPrice,
      predictedValue,
      predictedProfit,
      predictedProfitPercent,
      recommendation,
      recommendationReason,
      prediction: {
        direction: prediction.direction,
        confidence: prediction.confidence,
        reasons: prediction.reasons
      },
      newsSentiment: newsSentiment?.sentiment || 'neutral',
      startDate,
      durationMonths,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error(`Error analyzing SIP for ${symbol}:`, error.message);
    throw error;
  }
}

// Get SIP recommendations for multiple stocks
async function getSIPRecommendations(symbols = [], monthlyAmount = 5000) {
  const recommendations = [];
  
  for (const symbol of symbols) {
    try {
      const sipAnalysis = await analyzeSIP(symbol, monthlyAmount, new Date().toISOString().split('T')[0], 12);
      recommendations.push(sipAnalysis);
    } catch (error) {
      console.error(`Error analyzing SIP for ${symbol}:`, error.message);
    }
  }
  
  // Sort by predicted profit
  recommendations.sort((a, b) => (b.predictedProfitPercent || 0) - (a.predictedProfitPercent || 0));
  
  return recommendations;
}

module.exports = {
  analyzeSIP,
  getSIPRecommendations
};

