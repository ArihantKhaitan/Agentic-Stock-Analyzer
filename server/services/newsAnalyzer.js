const axios = require('axios');
const cheerio = require('cheerio');
const natural = require('natural');

// Simple sentiment analysis using keyword matching and basic NLP
const tokenizer = new natural.WordTokenizer();
const stopwords = natural.stopwords;

// Sentiment keywords
const POSITIVE_KEYWORDS = [
  'profit', 'growth', 'increase', 'rise', 'gain', 'surge', 'rally', 'boom',
  'expansion', 'success', 'outperform', 'beat', 'exceed', 'upside', 'bullish',
  'positive', 'strong', 'robust', 'record', 'milestone', 'breakthrough'
];

const NEGATIVE_KEYWORDS = [
  'loss', 'decline', 'decrease', 'fall', 'drop', 'plunge', 'crash', 'crash',
  'contraction', 'failure', 'underperform', 'miss', 'disappoint', 'downside', 'bearish',
  'negative', 'weak', 'concern', 'risk', 'warning', 'uncertainty', 'volatility'
];

// Fetch news articles from Google News
async function fetchNewsArticles(query, maxResults = 10) {
  try {
    const searchQuery = encodeURIComponent(`${query} stock india nse bse`);
    const url = `https://news.google.com/rss/search?q=${searchQuery}&hl=en-IN&gl=IN&ceid=IN:en`;
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data, { xmlMode: true });
    const articles = [];

    $('item').each((i, elem) => {
      if (articles.length >= maxResults) return false;
      
      const title = $(elem).find('title').text();
      const description = $(elem).find('description').text();
      const link = $(elem).find('link').text();
      const pubDate = $(elem).find('pubDate').text();

      if (title && description) {
        articles.push({
          title: title.trim(),
          description: description.trim(),
          link: link.trim(),
          pubDate: pubDate || new Date().toISOString(),
          content: `${title} ${description}`
        });
      }
    });

    return articles;
  } catch (error) {
    console.error('Error fetching news:', error.message);
    return [];
  }
}

// Analyze sentiment of text
function analyzeSentiment(text) {
  if (!text || text.length === 0) return { sentiment: 'neutral', score: 0 };

  const tokens = tokenizer.tokenize(text.toLowerCase()) || [];
  const textLower = text.toLowerCase();
  
  // Count positive and negative keywords
  let positiveCount = 0;
  let negativeCount = 0;

  POSITIVE_KEYWORDS.forEach(keyword => {
    if (textLower.includes(keyword)) positiveCount++;
  });

  NEGATIVE_KEYWORDS.forEach(keyword => {
    if (textLower.includes(keyword)) negativeCount++;
  });

  // Apply weighting based on keyword strength
  const strongPositiveWords = ['surge', 'rally', 'boom', 'record', 'breakthrough'];
  const strongNegativeWords = ['crash', 'plunge', 'crisis', 'warning'];
  
  strongPositiveWords.forEach(word => {
    if (textLower.includes(word)) positiveCount += 0.5;
  });
  strongNegativeWords.forEach(word => {
    if (textLower.includes(word)) negativeCount += 0.5;
  });

  // Calculate sentiment score
  const totalKeywords = positiveCount + negativeCount;
  const keywordScore = totalKeywords > 0 ? (positiveCount - negativeCount) / totalKeywords : 0;
  
  // Normalize by text length for better accuracy
  const lengthNormalizer = Math.min(tokens.length / 100, 1); // Normalize for texts around 100 words
  let finalScore = keywordScore * lengthNormalizer;
  
  // Ensure score is in range [-1, 1]
  finalScore = Math.max(-1, Math.min(1, finalScore));

  let sentiment = 'neutral';
  if (finalScore > 0.2) {
    sentiment = 'positive';
  } else if (finalScore < -0.2) {
    sentiment = 'negative';
  }

  return {
    sentiment,
    score: finalScore,
    confidence: Math.min(Math.abs(finalScore) * 2, 1),
    positiveKeywords: Math.floor(positiveCount),
    negativeKeywords: Math.floor(negativeCount)
  };
}

// Fetch and analyze news sentiment for a stock
async function fetchNewsSentiment(symbol, companyName) {
  try {
    const query = companyName || symbol;
    const articles = await fetchNewsArticles(query, 15);

    if (articles.length === 0) {
      return {
        sentiment: 'neutral',
        score: 0,
        confidence: 0,
        articles: [],
        summary: 'No recent news found'
      };
    }

    // Analyze sentiment for each article
    const articleSentiments = articles.map(article => ({
      ...article,
      sentiment: analyzeSentiment(article.content)
    }));

    // Calculate overall sentiment
    const sentiments = articleSentiments.map(a => a.sentiment);
    const scores = articleSentiments.map(a => a.sentiment.score);
    
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const positiveCount = sentiments.filter(s => s.sentiment === 'positive').length;
    const negativeCount = sentiments.filter(s => s.sentiment === 'negative').length;
    const neutralCount = sentiments.filter(s => s.sentiment === 'neutral').length;

    let overallSentiment = 'neutral';
    if (positiveCount > negativeCount && avgScore > 0.1) {
      overallSentiment = 'positive';
    } else if (negativeCount > positiveCount && avgScore < -0.1) {
      overallSentiment = 'negative';
    }

    const confidence = Math.min(Math.abs(avgScore) * 2, 1);

    // Generate summary
    const topArticles = articleSentiments
      .filter(a => Math.abs(a.sentiment.score) > 0.3)
      .sort((a, b) => Math.abs(b.sentiment.score) - Math.abs(a.sentiment.score))
      .slice(0, 5);

    return {
      sentiment: overallSentiment,
      score: avgScore,
      confidence: confidence,
      articlesCount: articles.length,
      breakdown: {
        positive: positiveCount,
        negative: negativeCount,
        neutral: neutralCount
      },
      topArticles: topArticles.map(a => ({
        title: a.title,
        sentiment: a.sentiment.sentiment,
        score: a.sentiment.score,
        link: a.link
      })),
      summary: `${overallSentiment} sentiment detected from ${articles.length} articles. ${positiveCount} positive, ${negativeCount} negative, ${neutralCount} neutral.`
    };
  } catch (error) {
    console.error(`Error analyzing news for ${symbol}:`, error.message);
    return {
      sentiment: 'neutral',
      score: 0,
      confidence: 0,
      articles: [],
      summary: 'Error fetching news data',
      error: error.message
    };
  }
}

module.exports = {
  fetchNewsSentiment,
  analyzeSentiment,
  fetchNewsArticles
};

