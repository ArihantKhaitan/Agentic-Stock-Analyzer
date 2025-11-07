const { getIndianStockData } = require('./stockDataFetcher');
const { analyzeStock, predictStockMovement } = require('./stockAnalyzer');
const { fetchNewsSentiment } = require('./newsAnalyzer');

// Analyze Futures & Options
async function analyzeFutureOption(symbol, contractType = 'FUTURES', expiryDate = null, strikePrice = null, optionType = null) {
  try {
    // Get underlying stock data
    const stockData = await getIndianStockData(symbol);
    const technicalAnalysis = await analyzeStock(stockData.historicalData || []);
    const newsSentiment = await fetchNewsSentiment(symbol, stockData.name || symbol);
    const prediction = await predictStockMovement(stockData, technicalAnalysis, newsSentiment);
    
    const currentPrice = stockData.currentPrice;
    const predictedPrice = parseFloat(prediction.predictedPrice || currentPrice);
    
    // Calculate volatility
    const prices = stockData.historicalData.slice(0, 30).map(d => d.close);
    const returns = [];
    for (let i = 1; i < prices.length; i++) {
      if (prices[i-1] > 0) {
        returns.push((prices[i] - prices[i-1]) / prices[i-1]);
      }
    }
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const volatility = Math.sqrt(variance) * Math.sqrt(252); // Annualized volatility
    
    let recommendation = 'AVOID';
    let recommendationReason = '';
    let riskLevel = 'HIGH';
    let expectedReturn = 0;
    
    if (contractType === 'FUTURES') {
      // Futures analysis
      const priceChange = predictedPrice - currentPrice;
      const priceChangePercent = (priceChange / currentPrice) * 100;
      
      if (prediction.recommendation === 'BUY' && prediction.confidence > 0.7) {
        recommendation = 'BUY';
        riskLevel = volatility > 0.3 ? 'HIGH' : volatility > 0.2 ? 'MEDIUM' : 'LOW';
        expectedReturn = priceChangePercent;
        recommendationReason = `Strong bullish signal. Expected price movement: ${priceChangePercent.toFixed(2)}%. High leverage risk - use stop loss.`;
      } else if (prediction.recommendation === 'SELL' && prediction.confidence > 0.7) {
        recommendation = 'SELL';
        riskLevel = 'HIGH';
        expectedReturn = -priceChangePercent;
        recommendationReason = `Strong bearish signal. Consider shorting futures or buying puts. High risk of loss.`;
      } else {
        recommendation = 'AVOID';
        riskLevel = 'HIGH';
        recommendationReason = 'Unclear signals. Futures trading is high risk - avoid or wait for clearer trend.';
      }
    } else if (contractType === 'OPTIONS') {
      // Options analysis
      if (!strikePrice || !optionType) {
        return {
          error: 'Strike price and option type (CALL/PUT) required for options analysis'
        };
      }
      
      const isCall = optionType.toUpperCase() === 'CALL';
      const strike = parseFloat(strikePrice);
      const timeToExpiry = expiryDate ? (new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24) : 30;
      
      if (isCall) {
        // Call option
        if (predictedPrice > strike && prediction.confidence > 0.6) {
          recommendation = 'BUY';
          const intrinsicValue = Math.max(0, predictedPrice - strike);
          expectedReturn = ((intrinsicValue / (currentPrice * 0.05)) - 1) * 100; // Rough estimate
          riskLevel = timeToExpiry < 7 ? 'VERY HIGH' : volatility > 0.3 ? 'HIGH' : 'MEDIUM';
          recommendationReason = `Call option likely to be in-the-money. Predicted price (${predictedPrice.toFixed(2)}) above strike (${strike}).`;
        } else {
          recommendation = 'AVOID';
          riskLevel = 'HIGH';
          recommendationReason = `Predicted price may not exceed strike price. High risk of losing premium.`;
        }
      } else {
        // Put option
        if (predictedPrice < strike && prediction.confidence > 0.6) {
          recommendation = 'BUY';
          const intrinsicValue = Math.max(0, strike - predictedPrice);
          expectedReturn = ((intrinsicValue / (currentPrice * 0.05)) - 1) * 100; // Rough estimate
          riskLevel = timeToExpiry < 7 ? 'VERY HIGH' : volatility > 0.3 ? 'HIGH' : 'MEDIUM';
          recommendationReason = `Put option likely to be in-the-money. Predicted price (${predictedPrice.toFixed(2)}) below strike (${strike}).`;
        } else {
          recommendation = 'AVOID';
          riskLevel = 'HIGH';
          recommendationReason = `Predicted price may not fall below strike price. High risk of losing premium.`;
        }
      }
    }
    
    return {
      symbol,
      name: stockData.name || symbol,
      contractType,
      currentPrice,
      predictedPrice,
      strikePrice: strikePrice ? parseFloat(strikePrice) : null,
      optionType: optionType || null,
      expiryDate: expiryDate || null,
      volatility: (volatility * 100).toFixed(2),
      recommendation,
      recommendationReason,
      riskLevel,
      expectedReturn: expectedReturn.toFixed(2),
      prediction: {
        direction: prediction.direction,
        confidence: prediction.confidence,
        predictedChange: prediction.predictedChange,
        reasons: prediction.reasons
      },
      newsSentiment: newsSentiment?.sentiment || 'neutral',
      warning: 'Futures & Options trading involves high risk. Only trade with money you can afford to lose. Use stop-loss orders.',
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error(`Error analyzing F/O for ${symbol}:`, error.message);
    throw error;
  }
}

// Get F/O recommendations for multiple stocks
async function getFuturesOptionsRecommendations(symbols = [], contractType = 'FUTURES') {
  const recommendations = [];
  
  for (const symbol of symbols) {
    try {
      const foAnalysis = await analyzeFutureOption(symbol, contractType);
      if (!foAnalysis.error) {
        recommendations.push(foAnalysis);
      }
    } catch (error) {
      console.error(`Error analyzing F/O for ${symbol}:`, error.message);
    }
  }
  
  // Sort by expected return
  recommendations.sort((a, b) => parseFloat(b.expectedReturn) - parseFloat(a.expectedReturn));
  
  return recommendations;
}

module.exports = {
  analyzeFutureOption,
  getFuturesOptionsRecommendations
};

