// Enhanced ML-based stock prediction
// Inspired by TensorFlow models from GitHub projects like SCCapstone/StockPrediction
// Uses multiple prediction methods for better accuracy

const { mean, standardDeviation, linearRegression } = require('simple-statistics');

// Multi-factor prediction model (inspired by neural network approaches)
// Enhanced with Google Trends, WorldQuant data, political events, global markets
function predictWithMLModel(historicalData, technicalIndicators, amdAnalysis, sentimentData) {
  if (!historicalData || historicalData.length < 30) {
    return null;
  }

  const prices = historicalData.map(d => d.close).reverse(); // Oldest to newest
  const volumes = historicalData.map(d => d.volume || 0).reverse();
  
  // Feature engineering (similar to neural network input features)
  const features = [];
  for (let i = 20; i < prices.length; i++) {
    const priceWindow = prices.slice(i - 20, i);
    const volumeWindow = volumes.slice(i - 20, i);
    
    features.push({
      price: prices[i],
      sma5: mean(priceWindow.slice(-5)),
      sma10: mean(priceWindow.slice(-10)),
      sma20: mean(priceWindow),
      volatility: standardDeviation(priceWindow),
      volumeAvg: mean(volumeWindow),
      volumeRatio: volumes[i] / mean(volumeWindow),
      momentum: (prices[i] - prices[i - 5]) / prices[i - 5] * 100,
      index: i
    });
  }

  // Extract features for prediction
  const x = features.map((f, idx) => idx);
  const y = features.map(f => f.price);
  
  // Multiple regression models using simple-statistics
  const regressionData = x.map((xi, i) => [xi, y[i]]);
  const priceRegression = linearRegression(regressionData);
  
  // Predict next day (y = mx + b)
  const nextIndex = x.length;
  const predictedPrice = priceRegression.m * nextIndex + priceRegression.b;
  const currentPrice = prices[prices.length - 1];
  
  // Calculate base prediction
  let basePrediction = ((predictedPrice - currentPrice) / currentPrice) * 100;

  // Adjust with technical indicators
  let technicalAdjustment = 0;
  if (technicalIndicators) {
    const rsi = technicalIndicators.rsi || 50;
    const rsiAdjustment = rsi > 70 ? -1 : rsi < 30 ? 1 : 0;
    
    const macd = technicalIndicators.macd?.histogram || 0;
    const macdAdjustment = macd > 0 ? 0.5 : -0.5;
    
    technicalAdjustment = (rsiAdjustment + macdAdjustment) * 0.5;
  }

  // Adjust with AMD analysis
  let amdAdjustment = 0;
  if (amdAnalysis && !amdAnalysis.error) {
    if (amdAnalysis.phase === 'accumulation') {
      amdAdjustment = 1.5; // Bullish
    } else if (amdAnalysis.phase === 'distribution') {
      amdAdjustment = -1.5; // Bearish
    } else if (amdAnalysis.phase === 'manipulation') {
      amdAdjustment = -0.5; // Slight bearish (uncertainty)
    }
    
    // Divergence impact
    if (amdAnalysis.divergence === 'bullish') {
      amdAdjustment += 0.8;
    } else if (amdAnalysis.divergence === 'bearish') {
      amdAdjustment -= 0.8;
    }
  }

  // Adjust with sentiment (including Google Trends and WorldQuant)
  let sentimentAdjustment = 0;
  if (sentimentData) {
    const newsSentiment = sentimentData.news?.sentiment;
    const twitterSentiment = sentimentData.twitter?.sentiment;
    const googleTrends = sentimentData.googleTrends;
    const worldQuant = sentimentData.worldQuant;
    
    if (newsSentiment === 'positive' || twitterSentiment === 'positive') {
      sentimentAdjustment = 0.8;
    } else if (newsSentiment === 'negative' || twitterSentiment === 'negative') {
      sentimentAdjustment = -0.8;
    }
    
    // Google Trends impact
    if (googleTrends && googleTrends.trend === 'growing' && googleTrends.interest > 60) {
      sentimentAdjustment += 0.3;
    } else if (googleTrends && googleTrends.trend === 'declining') {
      sentimentAdjustment -= 0.2;
    }
    
    // WorldQuant alternative data impact
    if (worldQuant && worldQuant.signal === 'bullish' && worldQuant.compositeScore > 60) {
      sentimentAdjustment += 0.4;
    } else if (worldQuant && worldQuant.signal === 'bearish') {
      sentimentAdjustment -= 0.3;
    }
  }

  // Weighted combination with all data sources
  const finalPrediction = basePrediction + 
    (technicalAdjustment * 0.20) + 
    (amdAdjustment * 0.30) + 
    (sentimentAdjustment * 0.20) +
    (getPoliticalImpact(sentimentData?.political) * 0.15) +
    (getGlobalMarketImpact(sentimentData?.globalMarkets) * 0.15);

  // Calculate confidence based on signal agreement
  let confidence = 0.5;
  let agreementScore = 0;
  
  if (technicalAdjustment > 0 && amdAdjustment > 0 && finalPrediction > 0) agreementScore++;
  if (technicalAdjustment < 0 && amdAdjustment < 0 && finalPrediction < 0) agreementScore++;
  if (Math.abs(finalPrediction) > 2) agreementScore++;
  if (amdAnalysis && amdAnalysis.phase !== 'neutral') agreementScore++;
  
  confidence = Math.min(0.3 + (agreementScore * 0.2), 0.95);

  return {
    predictedChange: finalPrediction.toFixed(2),
    predictedPrice: (currentPrice * (1 + finalPrediction / 100)).toFixed(2),
    confidence: Math.max(0.4, confidence),
    direction: finalPrediction > 0.5 ? 'up' : finalPrediction < -0.5 ? 'down' : 'neutral',
    factors: {
      basePrediction: basePrediction.toFixed(2),
      technicalAdjustment: technicalAdjustment.toFixed(2),
      amdAdjustment: amdAdjustment.toFixed(2),
      sentimentAdjustment: sentimentAdjustment.toFixed(2)
    }
  };
}

// LSTM-like prediction using sliding windows
function predictWithLSTMLike(historicalData, windowSize = 20) {
  if (!historicalData || historicalData.length < windowSize * 2) {
    return null;
  }

  const prices = historicalData.map(d => d.close).reverse();
  const sequences = [];
  
  // Create sequences (similar to LSTM input)
  for (let i = windowSize; i < prices.length; i++) {
    sequences.push({
      input: prices.slice(i - windowSize, i),
      output: prices[i]
    });
  }

  // Simple sequence-to-value prediction using regression
  const lastSequence = sequences[sequences.length - 1].input;
  const weights = lastSequence.map((_, idx) => {
    // More weight on recent prices
    return (idx + 1) / windowSize;
  });
  
  const weightedAvg = lastSequence.reduce((sum, price, idx) => {
    return sum + (price * weights[idx]);
  }, 0) / weights.reduce((sum, w) => sum + w, 0);
  
  const trend = (lastSequence[lastSequence.length - 1] - lastSequence[0]) / lastSequence[0];
  const predictedPrice = weightedAvg * (1 + trend * 0.8); // Apply momentum
  
  return predictedPrice;
}

// Calculate impact from political events
function getPoliticalImpact(politicalEvents) {
  if (!politicalEvents || politicalEvents.length === 0) return 0;
  
  let totalImpact = 0;
  politicalEvents.slice(0, 5).forEach(event => {
    if (event.category === 'modi_deal') {
      totalImpact += event.impact * 0.3; // Modi deals are significant
    } else if (event.category === 'party_decision') {
      totalImpact += event.impact * 0.2;
    }
  });
  
  return Math.max(-1, Math.min(1, totalImpact));
}

// Calculate impact from global markets
function getGlobalMarketImpact(globalMarkets) {
  if (!globalMarkets || Object.keys(globalMarkets).length === 0) return 0;
  
  let totalCorrelation = 0;
  let count = 0;
  
  Object.values(globalMarkets).forEach(market => {
    if (market.correlation && market.change) {
      // Weight by impact level
      const weight = market.impact === 'high' ? 0.5 : market.impact === 'medium' ? 0.3 : 0.2;
      totalCorrelation += (market.change * weight) / 10; // Normalize
      count++;
    }
  });
  
  return count > 0 ? totalCorrelation / count : 0;
}

module.exports = {
  predictWithMLModel,
  predictWithLSTMLike
};

