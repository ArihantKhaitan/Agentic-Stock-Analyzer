// Accumulation/Distribution (A/D) Line Analysis
// This is a critical indicator for understanding:
// 1. Accumulation: Smart money buying (institutional buying)
// 2. Manipulation: Unusual price/volume patterns indicating market manipulation
// 3. Distribution: Smart money selling (institutional selling)

function calculateADLine(historicalData) {
  if (!historicalData || historicalData.length === 0) {
    return null;
  }

  // Sort data chronologically (oldest first)
  const sortedData = [...historicalData].reverse();
  const adLine = [];
  let cumulativeAD = 0;

  for (let i = 0; i < sortedData.length; i++) {
    const current = sortedData[i];
    const prev = i > 0 ? sortedData[i - 1] : current;

    // Calculate Money Flow Multiplier (MFM)
    // MFM = [(Close - Low) - (High - Close)] / (High - Low)
    const high = current.high;
    const low = current.low;
    const close = current.close;
    const volume = current.volume || 0;

    // Avoid division by zero
    if (high === low || volume === 0) {
      adLine.push({
        date: current.date,
        timestamp: current.timestamp,
        adValue: cumulativeAD,
        mfm: 0,
        mfv: 0,
        signal: 'neutral'
      });
      continue;
    }

    // Money Flow Multiplier
    const mfm = ((close - low) - (high - close)) / (high - low);
    
    // Money Flow Volume
    const mfv = mfm * volume;

    // Cumulative A/D Line
    cumulativeAD += mfv;

    // Determine signal
    let signal = 'neutral';
    if (mfm > 0.5 && volume > prev.volume * 1.2) {
      signal = 'accumulation'; // Strong buying pressure
    } else if (mfm < -0.5 && volume > prev.volume * 1.2) {
      signal = 'distribution'; // Strong selling pressure
    } else if (Math.abs(mfm) < 0.2 && volume > prev.volume * 2) {
      signal = 'manipulation'; // Unusual volume without clear direction
    } else if (mfm > 0) {
      signal = 'accumulation';
    } else if (mfm < 0) {
      signal = 'distribution';
    }

    adLine.push({
      date: current.date,
      timestamp: current.timestamp,
      adValue: cumulativeAD,
      mfm: mfm,
      mfv: mfv,
      signal: signal,
      price: close,
      volume: volume
    });
  }

  return adLine;
}

// Analyze AMD (Accumulation, Manipulation, Distribution) patterns
function analyzeAMD(historicalData) {
  const adLine = calculateADLine(historicalData);
  
  if (!adLine || adLine.length < 20) {
    return {
      error: 'Insufficient data for AMD analysis',
      accumulation: 0,
      manipulation: 0,
      distribution: 0
    };
  }

  // Recent data (last 30 days)
  const recentData = adLine.slice(-30);
  const olderData = adLine.slice(-60, -30);

  // Count signals
  let accumulationCount = 0;
  let distributionCount = 0;
  let manipulationCount = 0;

  recentData.forEach(point => {
    if (point.signal === 'accumulation') accumulationCount++;
    else if (point.signal === 'distribution') distributionCount++;
    else if (point.signal === 'manipulation') manipulationCount++;
  });

  // Calculate trends
  const recentADAvg = recentData.reduce((sum, p) => sum + p.adValue, 0) / recentData.length;
  const olderADAvg = olderData.length > 0 ? 
    olderData.reduce((sum, p) => sum + p.adValue, 0) / olderData.length : recentADAvg;

  const adTrend = recentADAvg > olderADAvg ? 'bullish' : 'bearish';

  // Detect manipulation patterns
  const volumeSpikes = recentData.filter(p => {
    const avgVolume = olderData.length > 0 ? 
      olderData.reduce((sum, d) => sum + (d.volume || 0), 0) / olderData.length : 0;
    return p.volume > avgVolume * 2 && Math.abs(p.mfm) < 0.3;
  });

  // Calculate percentages
  const total = recentData.length;
  const accumulationPercent = (accumulationCount / total) * 100;
  const distributionPercent = (distributionCount / total) * 100;
  const manipulationPercent = (manipulationCount / total) * 100;

  // Determine overall phase
  let phase = 'neutral';
  if (accumulationPercent > 50 && adTrend === 'bullish') {
    phase = 'accumulation';
  } else if (distributionPercent > 50 && adTrend === 'bearish') {
    phase = 'distribution';
  } else if (manipulationPercent > 30 || volumeSpikes.length > 5) {
    phase = 'manipulation';
  }

  // Calculate divergence (price vs A/D Line)
  const recentPrices = recentData.map(p => p.price);
  const recentADValues = recentData.map(p => p.adValue);
  
  const priceChange = (recentPrices[recentPrices.length - 1] - recentPrices[0]) / recentPrices[0];
  const adChange = (recentADValues[recentADValues.length - 1] - recentADValues[0]) / Math.abs(recentADValues[0] || 1);

  let divergence = 'none';
  if (priceChange > 0 && adChange < -0.1) {
    divergence = 'bearish'; // Price up but A/D down = distribution
  } else if (priceChange < 0 && adChange > 0.1) {
    divergence = 'bullish'; // Price down but A/D up = accumulation
  }

  return {
    phase: phase,
    accumulationPercent: accumulationPercent.toFixed(2),
    distributionPercent: distributionPercent.toFixed(2),
    manipulationPercent: manipulationPercent.toFixed(2),
    adTrend: adTrend,
    currentADValue: adLine[adLine.length - 1].adValue,
    volumeSpikes: volumeSpikes.length,
    divergence: divergence,
    recommendation: getAMDRecommendation(phase, divergence),
    adLine: adLine.slice(-100), // Return last 100 points for charting
    signals: {
      accumulation: accumulationCount,
      distribution: distributionCount,
      manipulation: manipulationCount
    }
  };
}

function getAMDRecommendation(phase, divergence) {
  if (phase === 'accumulation' && (divergence === 'bullish' || divergence === 'none')) {
    return 'Strong accumulation detected - Good time to buy';
  } else if (phase === 'distribution' && (divergence === 'bearish' || divergence === 'none')) {
    return 'Distribution phase - Consider selling';
  } else if (phase === 'manipulation') {
    return 'Potential manipulation detected - Exercise caution';
  } else if (phase === 'accumulation') {
    return 'Accumulation phase - Moderate buy signal';
  } else if (phase === 'distribution') {
    return 'Distribution phase - Moderate sell signal';
  }
  return 'Neutral phase - Wait for clearer signals';
}

module.exports = {
  calculateADLine,
  analyzeAMD
};

