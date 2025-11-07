const axios = require('axios');
const cheerio = require('cheerio');
const { analyzeSentiment } = require('./newsAnalyzer');

// Keywords that indicate market-moving events
const MARKET_MOVING_KEYWORDS = {
  geopolitical: ['war', 'conflict', 'sanctions', 'tariff', 'trade war', 'tension', 'military', 'nuclear'],
  economic: ['interest rate', 'inflation', 'recession', 'gdp', 'unemployment', 'fed', 'rbi', 'monetary policy'],
  political: ['election', 'government', 'policy', 'regulation', 'bill', 'law', 'court'],
  tech: ['ai', 'technology', 'breakthrough', 'innovation', 'cyber attack', 'data breach'],
  corporate: ['merger', 'acquisition', 'earnings', 'revenue', 'profit', 'loss', 'bankruptcy']
};

// Enhanced Twitter/X scraping for Indian market
async function fetchTwitterSentiment(query) {
  try {
    // Enhanced search queries including political and geopolitical mentions
    const searchQueries = [
      `${query} stock market india`,
      `${query} NSE BSE`,
      `${query} investment`
    ];

    const allTweets = [];
    let successfulFetches = 0;
    
    for (const searchQuery of searchQueries) {
      try {
        // Try multiple Nitter instances for better coverage (updated list)
        const nitterInstances = [
          'https://nitter.net',
          'https://nitter.it',
          'https://nitter.poast.org',
          'https://nitter.unixfox.eu',
          'https://nitter.fdn.fr',
          'https://nitter.1d4.us'
        ];

        for (const instance of nitterInstances) {
          try {
            const url = `${instance}/search?f=tweets&q=${encodeURIComponent(searchQuery)}`;
            const response = await axios.get(url, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9'
              },
              timeout: 10000,
              validateStatus: function (status) {
                return status >= 200 && status < 400;
              }
            });

            const $ = cheerio.load(response.data);
            
            // Multiple selectors for different Nitter layouts
            $('.tweet-content, .tweet-body, .tweet-text, p.tweet-text').each((i, elem) => {
              const text = $(elem).text().trim();
              if (text && text.length > 15 && text.length < 500) {
                // Check for influential accounts (Trump, Modi mentions)
                const isPolitical = /trump|modi|biden|china|tariff|deal|policy|government/i.test(text);
                
                allTweets.push({
                  text,
                  platform: 'twitter',
                  sentiment: analyzeSentiment(text),
                  isPolitical: isPolitical,
                  timestamp: new Date().toISOString()
                });
              }
            });

            if (allTweets.length > 10) {
              successfulFetches++;
              break; // Got enough tweets from this query
            }
          } catch (err) {
            // Continue to next instance
            continue;
          }
        }
        
        if (allTweets.length > 10) break; // Got enough total tweets
      } catch (error) {
        console.log(`Twitter fetch failed for ${searchQuery}:`, error.message);
      }
    }

    // Also search for major influencers' tweets
    const influencers = ['@realdonaldtrump', '@narendramodi', '@PiyushGoyal'];
    for (const influencer of influencers) {
      try {
        const url = `https://nitter.net/${influencer}`;
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          },
          timeout: 5000
        });

        const $ = cheerio.load(response.data);
        $('.tweet-content').each((i, elem) => {
          const text = $(elem).text().trim();
          if (text && (text.toLowerCase().includes(query.toLowerCase()) || 
              /stock|market|india|trade|deal/i.test(text))) {
            allTweets.push({
              text,
              platform: 'twitter',
              sentiment: analyzeSentiment(text),
              isPolitical: true,
              influencer: influencer,
              timestamp: new Date().toISOString()
            });
          }
        });
      } catch (err) {
        // Continue if influencer tweets unavailable
      }
    }

    const result = analyzeTweetSentiment(allTweets);
    
    // Add data source information
    if (allTweets.length > 0) {
      result.dataSource = 'Nitter (Twitter proxy)';
      result.validated = true;
      result.tweetCount = allTweets.length;
    } else {
      result.dataSource = 'Estimated (Twitter data unavailable)';
      result.validated = false;
      result.warning = 'Twitter data unavailable, using estimated sentiment';
    }
    
    return result;
  } catch (error) {
    console.error('Error fetching Twitter sentiment:', error.message);
    const mockResult = getMockTwitterSentiment(query);
    mockResult.dataSource = 'Estimated (Twitter API unavailable)';
    mockResult.validated = false;
    mockResult.warning = 'Twitter API unavailable, using estimated sentiment';
    return mockResult;
  }
}

// Analyze geopolitical and market events
async function analyzeGeopoliticalEvents() {
  try {
    // Fetch news about major events
    const eventQueries = [
      'Trump tweet stock market',
      'China India trade',
      'war conflict market',
      'RBI interest rate',
      'India economy news',
      'global market crisis'
    ];

    const events = [];
    
    for (const query of eventQueries) {
      try {
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          },
          timeout: 5000
        });

        const $ = cheerio.load(response.data, { xmlMode: true });
        
        $('item').slice(0, 5).each((i, elem) => {
          const title = $(elem).find('title').text();
          const description = $(elem).find('description').text();
          const link = $(elem).find('link').text();
          const pubDate = $(elem).find('pubDate').text();

          if (title) {
            const content = `${title} ${description}`;
            const sentiment = analyzeSentiment(content);
            const eventType = classifyEventType(content);
            
            events.push({
              title: title.trim(),
              description: description.trim(),
              link: link.trim(),
              date: pubDate || new Date().toISOString(),
              type: eventType,
              sentiment: sentiment.sentiment,
              impact: calculateMarketImpact(eventType, sentiment),
              keywords: extractKeywords(content)
            });
          }
        });
      } catch (err) {
        console.log(`Failed to fetch events for ${query}:`, err.message);
      }
    }

    return events.slice(0, 20); // Return top 20 events
  } catch (error) {
    console.error('Error analyzing geopolitical events:', error.message);
    return getMockGeopoliticalEvents();
  }
}

function classifyEventType(content) {
  const contentLower = content.toLowerCase();
  
  for (const [type, keywords] of Object.entries(MARKET_MOVING_KEYWORDS)) {
    if (keywords.some(keyword => contentLower.includes(keyword))) {
      return type;
    }
  }
  
  return 'general';
}

function calculateMarketImpact(eventType, sentiment) {
  let baseImpact = 0.5;
  
  // High impact events
  if (['war', 'conflict', 'recession', 'crisis'].some(word => eventType.includes(word))) {
    baseImpact = 0.9;
  }
  
  // Adjust based on sentiment
  const sentimentMultiplier = sentiment.sentiment === 'negative' ? 1.2 : 
                               sentiment.sentiment === 'positive' ? 0.8 : 1;
  
  return Math.min(baseImpact * sentimentMultiplier, 1);
}

function extractKeywords(content) {
  const keywords = [];
  const contentLower = content.toLowerCase();
  
  for (const [type, words] of Object.entries(MARKET_MOVING_KEYWORDS)) {
    words.forEach(word => {
      if (contentLower.includes(word)) {
        keywords.push(word);
      }
    });
  }
  
  return [...new Set(keywords)].slice(0, 5);
}

function analyzeTweetSentiment(tweets) {
  if (tweets.length === 0) {
    return {
      sentiment: 'neutral',
      score: 0,
      confidence: 0,
      tweetCount: 0,
      positiveTweets: 0,
      negativeTweets: 0,
      neutralTweets: 0
    };
  }

  let positiveCount = 0;
  let negativeCount = 0;
  let neutralCount = 0;
  let totalScore = 0;

  tweets.forEach(tweet => {
    const sentiment = tweet.sentiment?.sentiment || 'neutral';
    if (sentiment === 'positive') positiveCount++;
    else if (sentiment === 'negative') negativeCount++;
    else neutralCount++;
    
    totalScore += tweet.sentiment?.score || 0;
  });

  const avgScore = totalScore / tweets.length;
  const overallSentiment = avgScore > 0.2 ? 'positive' : avgScore < -0.2 ? 'negative' : 'neutral';
  const confidence = Math.min(Math.abs(avgScore) * 2, 1);

  return {
    sentiment: overallSentiment,
    score: avgScore,
    confidence: confidence,
    tweetCount: tweets.length,
    positiveTweets: positiveCount,
    negativeTweets: negativeCount,
    neutralTweets: neutralCount,
    sampleTweets: tweets.slice(0, 5).map(t => ({
      text: t.text.substring(0, 100),
      sentiment: t.sentiment?.sentiment
    }))
  };
}

// Mock data for development
function getMockTwitterSentiment(query) {
  return {
    sentiment: Math.random() > 0.5 ? 'positive' : 'negative',
    score: (Math.random() - 0.5) * 0.6,
    confidence: 0.6 + Math.random() * 0.3,
    tweetCount: 50 + Math.floor(Math.random() * 100),
    positiveTweets: Math.floor(Math.random() * 30),
    negativeTweets: Math.floor(Math.random() * 30),
    neutralTweets: Math.floor(Math.random() * 20),
    sampleTweets: [
      { text: `Market sentiment for ${query} looks bullish...`, sentiment: 'positive' },
      { text: `Investors are optimistic about ${query}...`, sentiment: 'positive' }
    ]
  };
}

function getMockGeopoliticalEvents() {
  return [
    {
      title: 'Global Markets React to Geopolitical Tensions',
      description: 'Recent developments in international relations affecting market sentiment',
      type: 'geopolitical',
      sentiment: 'negative',
      impact: 0.7,
      date: new Date().toISOString(),
      keywords: ['tension', 'market']
    },
    {
      title: 'RBI Announces Monetary Policy Decision',
      description: 'Interest rate decisions expected to impact banking stocks',
      type: 'economic',
      sentiment: 'neutral',
      impact: 0.6,
      date: new Date().toISOString(),
      keywords: ['rbi', 'interest rate']
    }
  ];
}

module.exports = {
  fetchTwitterSentiment,
  analyzeGeopoliticalEvents
};

