const { mean, standardDeviation, linearRegression } = require('simple-statistics');
const { analyzeAMD } = require('./accumulationDistribution');
const { predictWithMLModel } = require('./mlPredictor');

// Technical indicators
function calculateSMA(data, period) {
  const sma = [];
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
    sma.push(sum / period);
  }
  return sma;
}

function calculateEMA(data, period) {
  const ema = [];
  const multiplier = 2 / (period + 1);
  ema[0] = data[0];
  
  for (let i = 1; i < data.length; i++) {
    ema[i] = (data[i] - ema[i - 1]) * multiplier + ema[i - 1];
  }
  return ema;
}

function calculateRSI(prices, period = 14) {
  const gains = [];
  const losses = [];
  
  for (let i = 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }
  
  const avgGain = mean(gains.slice(0, period));
  const avgLoss = mean(losses.slice(0, period));
  
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function calculateMACD(prices) {
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  const macdLine = ema12.map((val, i) => val - ema26[i]);
  const signalLine = calculateEMA(macdLine, 9);
  const histogram = macdLine.map((val, i) => val - signalLine[i]);
  
  return { macdLine, signalLine, histogram };
}

function calculateBollingerBands(prices, period = 20, stdDev = 2) {
  const sma = calculateSMA(prices, period);
  const pricesForPeriod = prices.slice(-period);
  const std = standardDeviation(pricesForPeriod);
  
  return {
    upper: sma[sma.length - 1] + (std * stdDev),
    middle: sma[sma.length - 1],
    lower: sma[sma.length - 1] - (std * stdDev)
  };
}

// Analyze stock with technical indicators including AMD
async function analyzeStock(historicalData) {
  if (!historicalData || historicalData.length < 50) {
    return { error: 'Insufficient data for analysis' };
  }

  // Calculate AMD (Accumulation, Manipulation, Distribution)
  const amdAnalysis = analyzeAMD(historicalData);

  const prices = historicalData.map(d => d.close);
  const volumes = historicalData.map(d => d.volume);
  const recentPrices = prices.slice(-50);
  const recentVolumes = volumes.slice(-50);

  // Calculate indicators
  const sma20 = calculateSMA(recentPrices, 20);
  const sma50 = prices.length >= 50 ? calculateSMA(prices.slice(-50), 50) : sma20;
  const ema12 = calculateEMA(recentPrices, 12);
  const rsi = calculateRSI(recentPrices.slice(-30));
  const macd = calculateMACD(recentPrices);
  const bb = calculateBollingerBands(recentPrices);

  const currentPrice = prices[prices.length - 1];
  const sma20Current = sma20[sma20.length - 1];
  const sma50Current = sma50.length > 0 ? sma50[sma50.length - 1] : sma20Current;

  // Trend analysis
  const priceTrend = currentPrice > sma20Current ? 'bullish' : 'bearish';
  const volumeTrend = mean(recentVolumes.slice(-5)) > mean(recentVolumes.slice(-10, -5)) ? 'increasing' : 'decreasing';

  // Support and resistance levels
  const recentHighs = recentPrices.map((_, i) => historicalData[historicalData.length - 50 + i].high);
  const recentLows = recentPrices.map((_, i) => historicalData[historicalData.length - 50 + i].low);
  const resistance = Math.max(...recentHighs);
  const support = Math.min(...recentLows);

  // Volatility
  const returns = [];
  for (let i = 1; i < recentPrices.length; i++) {
    returns.push((recentPrices[i] - recentPrices[i - 1]) / recentPrices[i - 1]);
  }
  const volatility = standardDeviation(returns) * Math.sqrt(252) * 100; // Annualized volatility

  // Momentum
  const momentum = ((currentPrice - recentPrices[0]) / recentPrices[0]) * 100;

  return {
    indicators: {
      sma20: sma20Current,
      sma50: sma50Current,
      ema12: ema12[ema12.length - 1],
      rsi: rsi,
      macd: {
        value: macd.macdLine[macd.macdLine.length - 1],
        signal: macd.signalLine[macd.signalLine.length - 1],
        histogram: macd.histogram[macd.histogram.length - 1]
      },
      bollingerBands: bb,
      support: support,
      resistance: resistance
    },
    amd: amdAnalysis, // Accumulation, Manipulation, Distribution analysis
    trends: {
      priceTrend: priceTrend,
      volumeTrend: volumeTrend,
      momentum: momentum,
      volatility: volatility
    },
    signals: {
      rsiSignal: rsi > 70 ? 'overbought' : rsi < 30 ? 'oversold' : 'neutral',
      macdSignal: macd.histogram[macd.histogram.length - 1] > 0 ? 'bullish' : 'bearish',
      trendSignal: priceTrend === 'bullish' && currentPrice > sma20Current ? 'bullish' : 'bearish',
      bbSignal: currentPrice > bb.upper ? 'overbought' : currentPrice < bb.lower ? 'oversold' : 'neutral',
      amdPhase: amdAnalysis?.phase || 'neutral',
      amdSignal: amdAnalysis?.recommendation || 'Neutral'
    }
  };
}

// Predict stock movement using enhanced ML model
// Enhanced to include all comprehensive data sources
async function predictStockMovement(stockData, technicalAnalysis, newsSentiment, twitterSentiment = null, comprehensiveData = {}) {
  if (!technicalAnalysis || technicalAnalysis.error) {
    return {
      direction: 'neutral',
      predictedChange: 0,
      confidence: 0.5,
      recommendation: 'HOLD',
      reasons: ['Insufficient data for prediction']
    };
  }

  const currentPrice = stockData.currentPrice;
  const historicalData = stockData.historicalData || [];
  
  if (historicalData.length < 30) {
    return {
      direction: 'neutral',
      predictedChange: 0,
      confidence: 0.3,
      recommendation: 'HOLD',
      reasons: ['Insufficient historical data']
    };
  }

  // Use enhanced ML model for prediction with all data sources
  const mlPrediction = predictWithMLModel(
    historicalData,
    technicalAnalysis.indicators,
    technicalAnalysis.amd,
    { 
      news: newsSentiment, 
      twitter: twitterSentiment,
      googleTrends: comprehensiveData.googleTrends || stockData.googleTrends,
      worldQuant: comprehensiveData.worldQuantData || stockData.worldQuantData,
      political: comprehensiveData.politicalEvents || stockData.politicalEvents,
      globalMarkets: comprehensiveData.globalMarkets || stockData.globalMarkets
    }
  );

  if (!mlPrediction) {
    // Fallback to basic regression
    const recentPrices = historicalData.slice(0, 30).map(d => d.close).reverse();
    const x = recentPrices.map((_, i) => i);
    const regression = linearRegression(x.map((xi, i) => [xi, recentPrices[i]]));
    const nextDayIndex = x.length;
    const predictedPrice = regression.m * nextDayIndex + regression.b; // y = mx + b
    const predictedChange = ((predictedPrice - currentPrice) / currentPrice) * 100;
    
    return {
      direction: predictedChange > 0.5 ? 'up' : predictedChange < -0.5 ? 'down' : 'neutral',
      predictedChange: predictedChange.toFixed(2),
      predictedPrice: predictedPrice.toFixed(2),
      confidence: 0.5,
      recommendation: 'HOLD',
      reasons: ['Using basic regression model']
    };
  }

  const predictedChange = parseFloat(mlPrediction.predictedChange);
  const predictedPrice = parseFloat(mlPrediction.predictedPrice);

  // Use ML prediction results
  const direction = mlPrediction.direction;
  const confidence = mlPrediction.confidence;
  
  // Combine signals for recommendation
  const signals = technicalAnalysis.signals || {};
  let bullishSignals = 0;
  let bearishSignals = 0;

  // RSI signal
  if (signals.rsiSignal === 'oversold') bullishSignals += 1;
  if (signals.rsiSignal === 'overbought') bearishSignals += 1;

  // MACD signal
  if (signals.macdSignal === 'bullish') bullishSignals += 1;
  if (signals.macdSignal === 'bearish') bearishSignals += 1;

  // Trend signal
  if (signals.trendSignal === 'bullish') bullishSignals += 1;
  if (signals.trendSignal === 'bearish') bearishSignals += 1;

  // AMD signal (Accumulation/Distribution)
  if (signals.amdPhase === 'accumulation') bullishSignals += 2;
  if (signals.amdPhase === 'distribution') bearishSignals += 2;
  if (signals.amdPhase === 'manipulation') bearishSignals += 1; // Caution on manipulation

  // News sentiment impact
  if (newsSentiment) {
    if (newsSentiment.sentiment === 'positive') {
      bullishSignals += 1.5;
    } else if (newsSentiment.sentiment === 'negative') {
      bearishSignals += 1.5;
    }
  }

  // Twitter sentiment impact
  if (twitterSentiment) {
    if (twitterSentiment.sentiment === 'positive') {
      bullishSignals += 1;
    } else if (twitterSentiment.sentiment === 'negative') {
      bearishSignals += 1;
    }
  }

  const adjustedPrediction = predictedChange;
  
  // Generate recommendation
  let recommendation = 'HOLD';
  if (direction === 'up' && confidence > 0.6) {
    recommendation = 'BUY';
  } else if (direction === 'down' && confidence > 0.6) {
    recommendation = 'SELL';
  } else if (direction === 'up' && confidence > 0.4) {
    recommendation = 'BUY';
  } else if (direction === 'down' && confidence > 0.4) {
    recommendation = 'SELL';
  }

  // Generate reasons including AMD analysis
  const reasons = [];
  if (signals.amdPhase === 'accumulation') reasons.push(`Strong accumulation phase detected (${technicalAnalysis.amd?.accumulationPercent}%)`);
  if (signals.amdPhase === 'distribution') reasons.push(`Distribution phase detected (${technicalAnalysis.amd?.distributionPercent}%)`);
  if (signals.amdPhase === 'manipulation') reasons.push(`Potential manipulation detected (${technicalAnalysis.amd?.manipulationPercent}%)`);
  if (signals.rsiSignal === 'oversold') reasons.push('RSI indicates oversold conditions');
  if (signals.rsiSignal === 'overbought') reasons.push('RSI indicates overbought conditions');
  if (signals.macdSignal === 'bullish') reasons.push('MACD shows bullish momentum');
  if (signals.macdSignal === 'bearish') reasons.push('MACD shows bearish momentum');
  if (technicalAnalysis.trends?.priceTrend === 'bullish') reasons.push('Price trend is bullish');
  if (technicalAnalysis.trends?.priceTrend === 'bearish') reasons.push('Price trend is bearish');
  if (newsSentiment && newsSentiment.sentiment === 'positive') reasons.push('Positive news sentiment detected');
  if (newsSentiment && newsSentiment.sentiment === 'negative') reasons.push('Negative news sentiment detected');
  if (twitterSentiment && twitterSentiment.sentiment === 'positive') reasons.push('Positive Twitter sentiment detected');
  if (twitterSentiment && twitterSentiment.sentiment === 'negative') reasons.push('Negative Twitter sentiment detected');
  if (technicalAnalysis.amd?.divergence === 'bullish') reasons.push('Bullish divergence: Price down but A/D Line up');
  if (technicalAnalysis.amd?.divergence === 'bearish') reasons.push('Bearish divergence: Price up but A/D Line down');
  
  if (reasons.length === 0) {
    reasons.push('Mixed signals from technical indicators');
  }

  return {
    direction: direction,
    predictedChange: adjustedPrediction.toFixed(2),
    predictedPrice: predictedPrice,
    confidence: Math.max(0.3, Math.min(confidence, 0.95)),
    recommendation: recommendation,
    reasons: reasons,
    technicalSignals: {
      bullish: bullishSignals,
      bearish: bearishSignals
    },
    mlFactors: mlPrediction.factors,
    amdPhase: signals.amdPhase
  };
}

// Analyze market trends
async function analyzeMarketTrends(stockData) {
  const historicalData = stockData.historicalData || [];
  
  if (historicalData.length < 100) {
    return {
      longTermTrend: 'neutral',
      shortTermTrend: 'neutral',
      growthRate: 0,
      volatility: 0
    };
  }

  const prices = historicalData.map(d => d.close).reverse(); // Oldest to newest
  const longTermPrices = prices.slice(0, Math.min(252, prices.length)); // ~1 year
  const shortTermPrices = prices.slice(0, Math.min(30, prices.length)); // ~1 month

  // Calculate growth rates
  const longTermGrowth = ((longTermPrices[longTermPrices.length - 1] - longTermPrices[0]) / longTermPrices[0]) * 100;
  const shortTermGrowth = ((shortTermPrices[shortTermPrices.length - 1] - shortTermPrices[0]) / shortTermPrices[0]) * 100;

  // Calculate volatility
  const returns = [];
  for (let i = 1; i < longTermPrices.length; i++) {
    returns.push((longTermPrices[i] - longTermPrices[i - 1]) / longTermPrices[i - 1]);
  }
  const volatility = standardDeviation(returns) * Math.sqrt(252) * 100;

  return {
    longTermTrend: longTermGrowth > 5 ? 'bullish' : longTermGrowth < -5 ? 'bearish' : 'neutral',
    shortTermTrend: shortTermGrowth > 2 ? 'bullish' : shortTermGrowth < -2 ? 'bearish' : 'neutral',
    growthRate: longTermGrowth.toFixed(2),
    volatility: volatility.toFixed(2),
    performance: {
      '1M': shortTermGrowth.toFixed(2),
      '1Y': longTermGrowth.toFixed(2),
      '5Y': historicalData.length >= 1260 ? 
        (((prices[prices.length - 1] - prices[Math.max(0, prices.length - 1260)]) / prices[Math.max(0, prices.length - 1260)]) * 100).toFixed(2) : 'N/A'
    }
  };
}

// Categorize stock as short-term or long-term investment
function categorizeInvestmentType(technicalAnalysis, marketTrends, historicalData) {
  const volatility = marketTrends?.volatility || 0;
  const shortTermGrowth = parseFloat(marketTrends?.performance?.['1M'] || 0);
  const longTermGrowth = parseFloat(marketTrends?.performance?.['1Y'] || 0);
  const momentum = technicalAnalysis?.trends?.momentum || 0;
  
  // Calculate time-based profit potential
  const prices = historicalData?.map(d => d.close) || [];
  const recentPrices = prices.slice(-30); // Last 30 days
  const oldPrices = prices.length > 252 ? prices.slice(-252, -30) : prices.slice(0, prices.length - 30);
  
  let shortTermScore = 0;
  let longTermScore = 0;
  
  // Short-term indicators (high volatility, recent momentum)
  if (volatility > 20) shortTermScore += 1; // High volatility = trading opportunity
  if (momentum > 5) shortTermScore += 1; // Strong momentum = quick gains
  if (shortTermGrowth > 3) shortTermScore += 1;
  if (recentPrices.length > 0 && oldPrices.length > 0) {
    const recentAvg = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;
    const oldAvg = oldPrices.reduce((a, b) => a + b, 0) / oldPrices.length;
    if ((recentAvg - oldAvg) / oldAvg > 0.05) shortTermScore += 1;
  }
  
  // Long-term indicators (stable growth, low volatility)
  if (volatility < 25) longTermScore += 1;
  if (longTermGrowth > 10) longTermScore += 2;
  if (longTermGrowth > 5 && longTermGrowth < 15) longTermScore += 1;
  if (historicalData && historicalData.length > 500) longTermScore += 1; // Has long history
  
  const isShortTerm = shortTermScore > longTermScore;
  
  // Calculate profit potential
  const currentPrice = prices[prices.length - 1] || 0;
  const predictedShortTerm = currentPrice * (1 + shortTermGrowth / 100);
  const predictedLongTerm = currentPrice * (1 + longTermGrowth / 100);
  
  return {
    type: isShortTerm ? 'short-term' : 'long-term',
    shortTermScore,
    longTermScore,
    shortTermProfit: {
      potential: ((predictedShortTerm - currentPrice) / currentPrice * 100).toFixed(2),
      timeframe: '1-3 months',
      amount: (predictedShortTerm - currentPrice).toFixed(2)
    },
    longTermProfit: {
      potential: ((predictedLongTerm - currentPrice) / currentPrice * 100).toFixed(2),
      timeframe: '1-5 years',
      amount: (predictedLongTerm - currentPrice).toFixed(2)
    },
    recommendation: isShortTerm ? 
      `Best for short-term trading. Expected profit: ₹${(predictedShortTerm - currentPrice).toFixed(2)} in 1-3 months` :
      `Best for long-term investment. Expected profit: ₹${(predictedLongTerm - currentPrice).toFixed(2)} in 1-5 years`
  };
}

module.exports = {
  analyzeStock,
  predictStockMovement,
  analyzeMarketTrends,
  categorizeInvestmentType
};

