import React, { useState, useEffect, useRef } from 'react';
import './index.css';
import { TrendingUp, TrendingDown, BarChart3, Search, Loader, ArrowUp, ArrowDown, Activity, Newspaper, Zap, Clock, Calendar, XCircle, Twitter, Globe, RefreshCw, Radio, Wallet, Plus, Trash2 } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const API_BASE = 'http://localhost:5001/api'; // Updated to match new backend port

function App() {
  const [selectedStock, setSelectedStock] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [marketOverview, setMarketOverview] = useState([]);
  const [dailyPredictions, setDailyPredictions] = useState([]);
  const [recommendations, setRecommendations] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddStockForm, setShowAddStockForm] = useState(false);
  const [indices, setIndices] = useState(null);
  const [newsTrends, setNewsTrends] = useState(null);
  const [sipAnalysis, setSipAnalysis] = useState(null);
  const [foAnalysis, setFoAnalysis] = useState(null);

    useEffect(() => {
    fetchStocksList();
    fetchMarketOverview();
    fetchRecommendations();
    fetchPortfolio();
    fetchIndices();
    // Poll indices every 30 seconds
    const indicesInterval = setInterval(fetchIndices, 30000);
    return () => clearInterval(indicesInterval);
    }, []);

  useEffect(() => {
    if (selectedStock) {
      analyzeStock(selectedStock.symbol);
    }
  }, [selectedStock]);

  const fetchStocksList = async () => {
    try {
      const response = await fetch(`${API_BASE}/stocks/list`);
            const data = await response.json();
      setStocks(data);
    } catch (error) {
      console.error('Error fetching stocks:', error);
    }
  };

  const fetchMarketOverview = async () => {
    try {
      const response = await fetch(`${API_BASE}/market/overview`);
      const data = await response.json();
      setMarketOverview(data.overview || []);
    } catch (error) {
      console.error('Error fetching market overview:', error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch(`${API_BASE}/recommendations?type=all`);
      const data = await response.json();
      setRecommendations(data);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  };

  const fetchPortfolio = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching portfolio...');
      const response = await fetch(`${API_BASE}/portfolio?userId=default`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      console.log('✅ Portfolio fetched:', data);
      setPortfolio(data);
    } catch (error) {
      console.error('❌ Error fetching portfolio:', error);
      alert(`Failed to refresh portfolio: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addStockToPortfolio = async (stockData) => {
    try {
      const response = await fetch(`${API_BASE}/portfolio/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'default',
          ...stockData
        })
      });
      const data = await response.json();
      setPortfolio(data);
      setShowAddStockForm(false);
    } catch (error) {
      console.error('Error adding stock to portfolio:', error);
      alert('Error adding stock. Please try again.');
    }
  };

  const removeStockFromPortfolio = async (symbol) => {
    try {
      console.log('🗑️ Removing stock:', symbol);
      const response = await fetch(`${API_BASE}/portfolio/remove`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'default',
          symbol
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Stock removed, updated portfolio:', data);
      setPortfolio(data);
      
      // Refresh portfolio to get updated calculations
      setTimeout(() => {
        fetchPortfolio();
      }, 500);
    } catch (error) {
      console.error('❌ Error removing stock from portfolio:', error);
      alert(`Failed to remove stock: ${error.message}`);
    }
  };

  const analyzeStock = async (symbol) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/stocks/${symbol}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ includeNews: true, includeSocial: true })
      });
            const data = await response.json();
      setAnalysis(data);
    } catch (error) {
      console.error('Error analyzing stock:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyPredictions = async () => {
    setLoading(true);
    try {
      const symbols = stocks.slice(0, 10).map(s => s.symbol);
      const response = await fetch(`${API_BASE}/predictions/daily`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbols })
      });
      const data = await response.json();
      setDailyPredictions(data.predictions || []);
      setActiveTab('predictions');
    } catch (error) {
      console.error('Error fetching predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchIndices = async () => {
    try {
      const response = await fetch(`${API_BASE}/indices`);
      const data = await response.json();
      setIndices(data);
    } catch (error) {
      console.error('Error fetching indices:', error);
    }
  };

  const fetchNewsTrends = async (symbol) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/news-trends/${symbol}`);
      const data = await response.json();
      setNewsTrends(data);
    } catch (error) {
      console.error('Error fetching news trends:', error);
    } finally {
      setLoading(false);
    }
  };

  const importPortfolio = async (stocksData, sipsData = []) => {
    try {
      console.log('🚀 Starting portfolio import...');
      console.log('Importing portfolio:', { stocks: stocksData.length, sips: sipsData.length });
      
      if (!Array.isArray(stocksData)) {
        throw new Error('Stocks data must be an array');
      }
      
      // Validate each stock entry
      const validatedStocks = stocksData.filter(stock => {
        if (!stock.symbol) {
          console.warn('Skipping stock without symbol:', stock);
          return false;
        }
        if (stock.quantity === undefined || stock.quantity === null) {
          console.warn(`Skipping stock ${stock.symbol} without quantity`);
          return false;
        }
        if (stock.purchasePrice === undefined || stock.purchasePrice === null) {
          console.warn(`Skipping stock ${stock.symbol} without purchasePrice`);
          return false;
        }
        return true;
      });
      
      if (validatedStocks.length === 0) {
        throw new Error('No valid stocks to import. Please check that each stock has symbol, quantity, and purchasePrice.');
      }
      
      const requestBody = {
        userId: 'default',
        stocks: validatedStocks,
        sips: sipsData || []
      };
      
      console.log(`📤 Sending POST request to: ${API_BASE}/portfolio/import`);
      console.log(`📦 Request body: ${JSON.stringify(requestBody).substring(0, 200)}...`);
      
      const response = await fetch(`${API_BASE}/portfolio/import`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });
      
      console.log(`📥 Response status: ${response.status} ${response.statusText}`);
      console.log(`📥 Response headers:`, Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        let errorData;
        try {
          // Try to get error as JSON
          const errorText = await response.text();
          console.error('❌ Error response body:', errorText);
          try {
            errorData = JSON.parse(errorText);
          } catch {
            // If not JSON, use text as error message
            errorData = { 
              error: errorText || `HTTP ${response.status}: ${response.statusText}`
            };
          }
        } catch (parseError) {
          errorData = { 
            error: `HTTP ${response.status}: ${response.statusText} - Could not parse error response`
          };
        }
        
        console.error('❌ Import failed:', errorData);
        const errorMessage = errorData.error || errorData.details || `Server error: ${response.status}`;
        throw new Error(errorMessage);
      }
      
      const data = await response.json();
      console.log('✅ Import response:', data);
      
      if (data.success) {
        setPortfolio(data.portfolio);
        const message = data.message || `Successfully imported ${validatedStocks.length} stocks`;
        if (data.errors && data.errors.length > 0) {
          alert(`✅ ${message}\n\n⚠️ Some errors occurred:\n${data.errors.slice(0, 5).join('\n')}`);
        } else {
          alert(`✅ ${message}`);
        }
        fetchPortfolio(); // Refresh portfolio to show updated data
      } else {
        throw new Error(data.error || 'Import failed');
      }
    } catch (error) {
      console.error('Error importing portfolio:', error);
      const errorMessage = error.message || 'Error importing portfolio. Please check the format.';
      alert(`❌ ${errorMessage}\n\nMake sure your JSON file has this format:\n{"stocks": [{"symbol": "RELIANCE", "quantity": 2, "purchasePrice": 1390.90}]}`);
    }
  };

  useEffect(() => {
    fetchStocksList();
    fetchMarketOverview();
    fetchRecommendations();
    fetchPortfolio();
    fetchIndices();
    // Poll indices every 30 seconds
    const indicesInterval = setInterval(() => {
      fetchIndices();
    }, 30000);
    return () => clearInterval(indicesInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedStock) {
      analyzeStock(selectedStock.symbol);
    }
  }, [selectedStock]);

  const filteredStocks = stocks.filter(stock =>
    stock.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    stock.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRecommendationColor = (recommendation) => {
    switch (recommendation) {
      case 'BUY': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'SELL': return 'text-red-400 bg-red-500/20 border-red-500/30';
      default: return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
    }
  };

  const getDirectionIcon = (direction) => {
    return direction === 'up' ? <ArrowUp className="w-5 h-5 text-green-400" /> : <ArrowDown className="w-5 h-5 text-red-400" />;
  };

    return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 text-white relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 backdrop-blur-xl bg-white/10 border-b border-white/20 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-400 to-purple-600 rounded-xl shadow-lg">
                <Activity className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  Indian Stock Analyzer
                </h1>
                <p className="text-sm text-white/70">AI-Powered Predictions & Market Analysis</p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('portfolio')}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 transition-all shadow-lg hover:shadow-xl flex items-center space-x-2 backdrop-blur-sm"
            >
              <Wallet className="w-5 h-5" />
              <span>Portfolio</span>
            </button>
          </div>
        </div>
            </header>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Nifty & Sensex Banner */}
        {indices && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <GlassCard className="bg-gradient-to-r from-blue-500/20 to-purple-600/20 border-blue-400/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/70 mb-1">Nifty 50</p>
                  <p className="text-2xl font-bold">{indices.nifty?.currentValue?.toFixed(2) || 'N/A'}</p>
                  <p className={`text-sm font-medium mt-1 ${indices.nifty?.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {indices.nifty?.change >= 0 ? '+' : ''}{indices.nifty?.change?.toFixed(2) || '0.00'} ({indices.nifty?.changePercent?.toFixed(2) || '0.00'}%)
                  </p>
                </div>
                {indices.nifty?.change >= 0 ? <TrendingUp className="w-8 h-8 text-green-400" /> : <TrendingDown className="w-8 h-8 text-red-400" />}
              </div>
            </GlassCard>
            <GlassCard className="bg-gradient-to-r from-green-500/20 to-teal-600/20 border-green-400/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/70 mb-1">Sensex</p>
                  <p className="text-2xl font-bold">{indices.sensex?.currentValue?.toFixed(2) || 'N/A'}</p>
                  <p className={`text-sm font-medium mt-1 ${indices.sensex?.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {indices.sensex?.change >= 0 ? '+' : ''}{indices.sensex?.change?.toFixed(2) || '0.00'} ({indices.sensex?.changePercent?.toFixed(2) || '0.00'}%)
                  </p>
                </div>
                {indices.sensex?.change >= 0 ? <TrendingUp className="w-8 h-8 text-green-400" /> : <TrendingDown className="w-8 h-8 text-red-400" />}
              </div>
            </GlassCard>
            <GlassCard className="bg-gradient-to-r from-orange-500/20 to-red-600/20 border-orange-400/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/70 mb-1">Bank Nifty</p>
                  <p className="text-2xl font-bold">{indices.bankNifty?.currentValue?.toFixed(2) || 'N/A'}</p>
                  <p className={`text-sm font-medium mt-1 ${indices.bankNifty?.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {indices.bankNifty?.change >= 0 ? '+' : ''}{indices.bankNifty?.change?.toFixed(2) || '0.00'} ({indices.bankNifty?.changePercent?.toFixed(2) || '0.00'}%)
                  </p>
                </div>
                {indices.bankNifty?.change >= 0 ? <TrendingUp className="w-8 h-8 text-green-400" /> : <TrendingDown className="w-8 h-8 text-red-400" />}
              </div>
            </GlassCard>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>
            Market Overview
          </TabButton>
          <TabButton active={activeTab === 'recommendations'} onClick={() => setActiveTab('recommendations')}>
            Buy/Avoid Stocks
          </TabButton>
          <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')}>
            Stock Analysis
          </TabButton>
          <TabButton active={activeTab === 'news-trends'} onClick={() => {
            setActiveTab('news-trends');
          }}>
            News & Trends
          </TabButton>
          <TabButton active={activeTab === 'sip'} onClick={() => setActiveTab('sip')}>
            SIP Analysis
          </TabButton>
          <TabButton active={activeTab === 'futures-options'} onClick={() => setActiveTab('futures-options')}>
            F/O Analysis
          </TabButton>
        </div>

        {/* Market Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {marketOverview.map((stock) => (
                <GlassCard key={stock.symbol} onClick={() => setSelectedStock(stock)} className="cursor-pointer hover:scale-105 transition-transform">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-bold text-xl">{stock.symbol}</h3>
                      <p className="text-sm text-white/60">{stock.name}</p>
                    </div>
                    {getDirectionIcon(stock.prediction)}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold">₹{stock.currentPrice?.toFixed(2) || 'N/A'}</p>
                      <p className={`text-sm font-medium ${stock.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {stock.change >= 0 ? '+' : ''}{stock.change?.toFixed(2)} ({stock.changePercent?.toFixed(2)}%)
                      </p>
                        </div>
                    <div className={`px-4 py-2 rounded-lg text-xs font-bold border backdrop-blur-sm ${getRecommendationColor(stock.prediction === 'up' ? 'BUY' : stock.prediction === 'down' ? 'SELL' : 'HOLD')}`}>
                      {stock.prediction === 'up' ? 'BUY' : stock.prediction === 'down' ? 'SELL' : 'HOLD'}
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            {/* Stock Search */}
            <GlassCard>
              <div className="flex items-center space-x-4 mb-6">
                <Search className="w-6 h-6 text-white/60" />
                <input
                  type="text"
                  placeholder="Search stocks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 px-4 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-white/40"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                {filteredStocks.map((stock) => (
                  <div
                    key={stock.symbol}
                    onClick={() => setSelectedStock(stock)}
                    className="p-4 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{stock.symbol}</p>
                        <p className="text-sm text-white/60">{stock.name}</p>
                      </div>
                      <button className="px-3 py-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm rounded-lg hover:shadow-lg transition-all">
                        Analyze
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
        </div>
        )}

        {/* Recommendations Tab - Buy/Avoid Stocks */}
        {activeTab === 'recommendations' && (
          <RecommendationsView recommendations={recommendations} loading={loading} />
        )}

        {/* Daily Predictions Tab */}
        {activeTab === 'predictions' && (
          <DailyPredictionsView predictions={dailyPredictions} loading={loading} onFetchPredictions={fetchDailyPredictions} />
        )}

        {/* Stock Analysis Tab */}
        {activeTab === 'analysis' && (
          <div className="space-y-6">
            <GlassCard>
              <h3 className="text-xl font-bold mb-4">Select Stock for Analysis</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search stocks (e.g., RELIANCE, TCS, HDFCBANK)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-60 overflow-y-auto">
                {stocks.filter(s => 
                  s.symbol.toLowerCase().includes(searchTerm.toLowerCase()) || 
                  (s.name && s.name.toLowerCase().includes(searchTerm.toLowerCase()))
                ).slice(0, 20).map((stock) => (
                  <button
                    key={stock.symbol}
                    onClick={() => setSelectedStock(stock)}
                    className={`p-3 rounded-lg text-left transition-all ${
                      selectedStock?.symbol === stock.symbol 
                        ? 'bg-blue-500/30 border-2 border-blue-500' 
                        : 'bg-white/5 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-semibold">{stock.symbol}</div>
                    <div className="text-xs text-white/60 truncate">{stock.name}</div>
                  </button>
                ))}
              </div>
            </GlassCard>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader className="w-8 h-8 animate-spin text-blue-400" />
              </div>
            ) : analysis ? (
              <StockAnalysisDetails analysis={analysis} />
            ) : selectedStock ? (
              <GlassCard className="text-center py-12">
                <BarChart3 className="w-16 h-16 text-white/40 mx-auto mb-4" />
                <p className="text-white/60">Loading analysis for {selectedStock.symbol}...</p>
              </GlassCard>
            ) : null}
          </div>
        )}

        {/* News & Trends Tab */}
        {activeTab === 'news-trends' && (
          <NewsTrendsView 
            newsTrends={newsTrends} 
            loading={loading} 
            selectedStock={selectedStock}
            stocks={stocks}
            recommendations={recommendations}
            onSelectStock={setSelectedStock}
            onFetchNewsTrends={fetchNewsTrends}
          />
        )}

        {/* SIP Analysis Tab */}
        {activeTab === 'sip' && (
          <SIPAnalysisView 
            stocks={stocks}
            sipAnalysis={sipAnalysis}
            setSipAnalysis={setSipAnalysis}
            loading={loading}
          />
        )}

        {/* Futures & Options Tab */}
        {activeTab === 'futures-options' && (
          <FuturesOptionsView 
            stocks={stocks}
            foAnalysis={foAnalysis}
            setFoAnalysis={setFoAnalysis}
            loading={loading}
          />
        )}

        {/* Portfolio Tab */}
        {activeTab === 'portfolio' && (
          <PortfolioView 
            portfolio={portfolio} 
            loading={loading}
            onAddStock={addStockToPortfolio}
            onRemoveStock={removeStockFromPortfolio}
            showAddForm={showAddStockForm}
            setShowAddForm={setShowAddStockForm}
            stocks={stocks}
            recommendations={recommendations}
            onRefresh={fetchPortfolio}
            onImport={importPortfolio}
          />
        )}
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}

// Liquid Glass Card Component - Enhanced with liquid glass effect
function GlassCard({ children, className = '', onClick }) {
  return (
    <div
      onClick={onClick}
      className={`backdrop-blur-2xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-2xl transition-all duration-300 hover:shadow-[0_12px_40px_rgba(31,38,135,0.5)] hover:bg-white/12 ${className}`}
      style={{
        background: `
          linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.06) 100%),
          radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.25) 0%, transparent 50%),
          radial-gradient(circle at 80% 80%, rgba(99, 102, 241, 0.25) 0%, transparent 50%)
        `,
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: `
          0 8px 32px 0 rgba(31, 38, 135, 0.37),
          inset 0 1px 0 rgba(255, 255, 255, 0.25),
          inset 0 -1px 0 rgba(255, 255, 255, 0.1)
        `
      }}
    >
      {children}
    </div>
);
}

// Tab Button Component
function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-6 py-3 rounded-xl font-medium transition-all ${
        active
          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
          : 'bg-white/10 text-white/70 hover:bg-white/20 backdrop-blur-sm border border-white/20'
      }`}
    >
      {children}
    </button>
  );
}

// Recommendations View
function RecommendationsView({ recommendations, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="w-8 h-8 animate-spin text-blue-400" />
            </div>
    );
  }

  if (!recommendations) {
    return <GlassCard className="text-center py-12 text-white/60">Loading recommendations...</GlassCard>;
  }

    return (
    <div className="space-y-6">
      {/* Short-term Stocks */}
      {recommendations.shortTerm && recommendations.shortTerm.length > 0 && (
        <div>
          <div className="flex items-center space-x-3 mb-4">
            <Clock className="w-6 h-6 text-blue-400" />
            <h2 className="text-2xl font-bold">Short-Term Stocks (1-3 Months)</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.shortTerm.map((stock) => (
              <GlassCard key={stock.symbol}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{stock.symbol}</h3>
                    <p className="text-sm text-white/60">{stock.name}</p>
                  </div>
                  <div className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs font-bold border border-green-500/30">
                    BUY
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Current Price</span>
                    <span className="text-lg font-bold">₹{stock.currentPrice?.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Expected Profit</span>
                    <span className="text-green-400 font-bold">₹{stock.profit?.amount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Profit %</span>
                    <span className="text-green-400 font-bold">{stock.profit?.potential}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Timeframe</span>
                    <span className="text-white/60 text-sm">{stock.profit?.timeframe}</span>
            </div>
                </div>
              </GlassCard>
            ))}
            </div>
        </div>
      )}

      {/* Long-term Stocks */}
      {recommendations.longTerm && recommendations.longTerm.length > 0 && (
        <div>
          <div className="flex items-center space-x-3 mb-4">
            <Calendar className="w-6 h-6 text-purple-400" />
            <h2 className="text-2xl font-bold">Long-Term Stocks (1-5 Years)</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.longTerm.map((stock) => (
              <GlassCard key={stock.symbol}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{stock.symbol}</h3>
                    <p className="text-sm text-white/60">{stock.name}</p>
                  </div>
                  <div className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs font-bold border border-green-500/30">
                    BUY
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Current Price</span>
                    <span className="text-lg font-bold">₹{stock.currentPrice?.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Expected Profit</span>
                    <span className="text-green-400 font-bold">₹{stock.profit?.amount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Profit %</span>
                    <span className="text-green-400 font-bold">{stock.profit?.potential}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Timeframe</span>
                    <span className="text-white/60 text-sm">{stock.profit?.timeframe}</span>
                  </div>
                </div>
              </GlassCard>
            ))}
            </div>
        </div>
      )}

      {/* Avoid Stocks */}
      {recommendations.avoid && recommendations.avoid.length > 0 && (
        <div>
          <div className="flex items-center space-x-3 mb-4">
            <XCircle className="w-6 h-6 text-red-400" />
            <h2 className="text-2xl font-bold">Stocks to Avoid</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.avoid.map((stock) => (
              <GlassCard key={stock.symbol}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{stock.symbol}</h3>
                    <p className="text-sm text-white/60">{stock.name}</p>
                  </div>
                  <div className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-xs font-bold border border-red-500/30">
                    {stock.recommendation}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Current Price</span>
                    <span className="text-lg font-bold">₹{stock.currentPrice?.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Predicted Change</span>
                    <span className="text-red-400 font-bold">{stock.predictedChange}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Confidence</span>
                    <span className="text-white/60">{(stock.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </div>
);
}

// Daily Predictions View
function DailyPredictionsView({ predictions, loading, onFetchPredictions }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    );
  }

  if (!predictions || predictions.length === 0) {
    return (
      <div className="space-y-6">
        <GlassCard className="text-center py-12">
          <BarChart3 className="w-16 h-16 text-white/40 mx-auto mb-4" />
          <p className="text-white/60 mb-4">Get daily predictions for all stocks</p>
          <button
            onClick={onFetchPredictions}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl flex items-center space-x-2 mx-auto"
          >
            <Zap className="w-5 h-5" />
            <span>Get Daily Predictions</span>
          </button>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {predictions.map((prediction) => (
        <GlassCard key={prediction.symbol}>
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-xl font-bold">{prediction.symbol}</h3>
              <p className="text-sm text-white/60">{prediction.name}</p>
            </div>
            <div className={`px-4 py-2 rounded-lg font-semibold border backdrop-blur-sm ${
              prediction.recommendation === 'BUY' ? 'text-green-400 bg-green-500/20 border-green-500/30' :
              prediction.recommendation === 'SELL' ? 'text-red-400 bg-red-500/20 border-red-500/30' :
              'text-yellow-400 bg-yellow-500/20 border-yellow-500/30'
            }`}>
              {prediction.recommendation}
            </div>
        </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-white/70">Current Price</span>
              <span className="text-lg font-bold">₹{prediction.currentPrice?.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/70">Predicted Price</span>
              <span className="text-lg font-bold">₹{prediction.predictedPrice?.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/70">Predicted Change</span>
              <span className={`font-semibold ${prediction.predictedChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {prediction.predictedChange >= 0 ? '+' : ''}{prediction.predictedChange}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/70">Investment Type</span>
              <span className="text-white/60 capitalize">{prediction.investmentType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/70">Twitter Sentiment</span>
              <div className="flex items-center space-x-2">
                <Twitter className="w-4 h-4" />
                <span className={`capitalize ${
                  prediction.twitterSentiment === 'positive' ? 'text-green-400' :
                  prediction.twitterSentiment === 'negative' ? 'text-red-400' : 'text-yellow-400'
                }`}>
                  {prediction.twitterSentiment}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/70">Confidence</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-white/10 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full"
                    style={{ width: `${(prediction.confidence || 0) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium">{(prediction.confidence || 0) * 100}%</span>
              </div>
            </div>
            {prediction.reasons && prediction.reasons.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-sm font-semibold mb-2 text-white/70">Key Reasons:</p>
                <ul className="space-y-1">
                  {prediction.reasons.slice(0, 3).map((reason, idx) => (
                    <li key={idx} className="text-sm text-white/60 flex items-start">
                      <span className="mr-2 text-blue-400">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </GlassCard>
      ))}
    </div>
);
}

// Stock Analysis Details Component
function StockAnalysisDetails({ analysis }) {
  const { 
    technical, 
    prediction, 
    newsSentiment, 
    twitterSentiment, 
    geopoliticalEvents,
    googleTrends,
    worldQuantData,
    politicalEvents,
    politicalFlights,
    globalGeopolitics,
    globalMarkets
  } = analysis.analysis || {};
  const { type, shortTermProfit, longTermProfit } = analysis.investmentType || {};
  const [realTimeData, setRealTimeData] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [isRealTime, setIsRealTime] = useState(false);
  const intervalRef = useRef(null);

  const fetchRealTimeChart = async () => {
    try {
      const response = await fetch(`${API_BASE}/stocks/${analysis.symbol}/chart/realtime`);
      const data = await response.json();
      setChartData(data);
      setIsRealTime(data.realTime);
    } catch (error) {
      console.error('Error fetching real-time chart:', error);
    }
  };

  const fetchRealTimePrice = async () => {
    try {
      const response = await fetch(`${API_BASE}/stocks/${analysis.symbol}/realtime`);
      const data = await response.json();
      setRealTimeData(data);
    } catch (error) {
      console.error('Error fetching real-time price:', error);
    }
  };

  useEffect(() => {
    if (analysis?.symbol) {
      fetchRealTimeChart();
      // Start real-time updates every 30 seconds
      intervalRef.current = setInterval(() => {
        fetchRealTimeChart();
        fetchRealTimePrice();
      }, 30000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis?.symbol]);

  // Prepare chart data
  const priceChartData = chartData ? {
    labels: chartData.data.slice(-50).map(d => new Date(d.date).toLocaleDateString()),
    datasets: [
      {
        label: 'Price (₹)',
        data: chartData.data.slice(-50).map(d => d.close),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  } : null;

  // AMD Chart data
  const amdChartData = technical?.amd?.adLine ? {
    labels: technical.amd.adLine.slice(-50).map(d => new Date(d.date).toLocaleDateString()),
    datasets: [
      {
        label: 'Accumulation/Distribution Line',
        data: technical.amd.adLine.slice(-50).map(d => d.adValue),
        borderColor: technical.amd.phase === 'accumulation' ? 'rgb(34, 197, 94)' :
                     technical.amd.phase === 'distribution' ? 'rgb(239, 68, 68)' :
                     'rgb(234, 179, 8)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  } : null;

    return (
    <div className="space-y-6">
      {/* Prediction Card */}
      <GlassCard>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-bold mb-2">{analysis.symbol}</h2>
            <p className="text-white/60">{analysis.name}</p>
            {isRealTime && (
              <div className="flex items-center space-x-2 mt-2 text-sm text-green-400">
                <Radio className="w-4 h-4 animate-pulse" />
                <span>Real-time data</span>
              </div>
            )}
          </div>
          <div className={`px-6 py-3 rounded-xl font-bold text-lg border backdrop-blur-sm ${
            prediction?.recommendation === 'BUY' ? 'text-green-400 bg-green-500/20 border-green-500/30' :
            prediction?.recommendation === 'SELL' ? 'text-red-400 bg-red-500/20 border-red-500/30' :
            'text-yellow-400 bg-yellow-500/20 border-yellow-500/30'
          }`}>
            {prediction?.recommendation || 'HOLD'}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
            <p className="text-sm text-white/60 mb-2">Current Price</p>
            <p className="text-3xl font-bold">₹{realTimeData?.price?.toFixed(2) || analysis.currentPrice?.toFixed(2)}</p>
            {realTimeData && (
              <p className={`text-sm mt-1 ${realTimeData.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {realTimeData.change >= 0 ? '+' : ''}{realTimeData.change?.toFixed(2)} ({realTimeData.changePercent?.toFixed(2)}%)
              </p>
            )}
          </div>
          <div className="text-center p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
            <p className="text-sm text-white/60 mb-2">Predicted Change</p>
            <p className={`text-3xl font-bold ${prediction?.predictedChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {prediction?.predictedChange >= 0 ? '+' : ''}{prediction?.predictedChange}%
            </p>
          </div>
          <div className="text-center p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
            <p className="text-sm text-white/60 mb-2">Confidence</p>
            <p className="text-3xl font-bold">{(prediction?.confidence || 0) * 100}%</p>
          </div>
        </div>
      </GlassCard>

      {/* Real-time Price Chart */}
      {priceChartData && (
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Real-time Price Chart
            </h3>
            <button
              onClick={fetchRealTimeChart}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg transition-all flex items-center space-x-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="text-sm">Refresh</span>
            </button>
          </div>
          <div className="h-64">
            <Line 
              data={priceChartData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    labels: { color: 'white' }
                  }
                },
                scales: {
                  x: {
                    ticks: { color: 'rgba(255, 255, 255, 0.6)' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                  },
                  y: {
                    ticks: { color: 'rgba(255, 255, 255, 0.6)' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                  }
                }
              }} 
            />
          </div>
        </GlassCard>
      )}

      {/* AMD (Accumulation/Manipulation/Distribution) Analysis */}
      {technical?.amd && !technical.amd.error && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Accumulation / Manipulation / Distribution Analysis
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className={`p-4 rounded-xl backdrop-blur-sm border ${
              technical.amd.phase === 'accumulation' ? 'bg-green-500/20 border-green-500/30' :
              'bg-white/5 border-white/10'
            }`}>
              <p className="text-sm text-white/60 mb-1">Accumulation</p>
              <p className="text-2xl font-bold text-green-400">{technical.amd.accumulationPercent}%</p>
              <p className="text-xs text-white/60 mt-1">Smart money buying</p>
            </div>
            <div className={`p-4 rounded-xl backdrop-blur-sm border ${
              technical.amd.phase === 'manipulation' ? 'bg-yellow-500/20 border-yellow-500/30' :
              'bg-white/5 border-white/10'
            }`}>
              <p className="text-sm text-white/60 mb-1">Manipulation</p>
              <p className="text-2xl font-bold text-yellow-400">{technical.amd.manipulationPercent}%</p>
              <p className="text-xs text-white/60 mt-1">Unusual patterns</p>
            </div>
            <div className={`p-4 rounded-xl backdrop-blur-sm border ${
              technical.amd.phase === 'distribution' ? 'bg-red-500/20 border-red-500/30' :
              'bg-white/5 border-white/10'
            }`}>
              <p className="text-sm text-white/60 mb-1">Distribution</p>
              <p className="text-2xl font-bold text-red-400">{technical.amd.distributionPercent}%</p>
              <p className="text-xs text-white/60 mt-1">Smart money selling</p>
            </div>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold capitalize">Current Phase: {technical.amd.phase}</span>
              <span className={`text-sm px-3 py-1 rounded-lg ${
                technical.amd.adTrend === 'bullish' ? 'bg-green-500/20 text-green-400' :
                'bg-red-500/20 text-red-400'
              }`}>
                A/D Trend: {technical.amd.adTrend}
              </span>
            </div>
            <p className="text-sm text-white/60">{technical.amd.recommendation}</p>
          </div>

          {amdChartData && (
            <div className="h-64">
              <Line 
                data={amdChartData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: 'white' }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: 'rgba(255, 255, 255, 0.6)' },
                      grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: {
                      ticks: { color: 'rgba(255, 255, 255, 0.6)' },
                      grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                  }
                }} 
              />
            </div>
          )}

          {technical.amd.divergence && technical.amd.divergence !== 'none' && (
            <div className={`mt-4 p-4 rounded-xl backdrop-blur-sm border ${
              technical.amd.divergence === 'bullish' ? 'bg-green-500/20 border-green-500/30' :
              'bg-red-500/20 border-red-500/30'
            }`}>
              <p className="font-semibold mb-1">
                {technical.amd.divergence === 'bullish' ? '⚠️ Bullish Divergence' : '⚠️ Bearish Divergence'}
              </p>
              <p className="text-sm text-white/70">
                {technical.amd.divergence === 'bullish' 
                  ? 'Price is declining but A/D Line is rising - potential accumulation and upward reversal'
                  : 'Price is rising but A/D Line is declining - potential distribution and downward reversal'}
              </p>
            </div>
          )}
        </GlassCard>
      )}

      {/* Investment Type */}
      <GlassCard>
        <div className="flex items-center space-x-3 mb-4">
          {type === 'short-term' ? <Clock className="w-6 h-6 text-blue-400" /> : <Calendar className="w-6 h-6 text-purple-400" />}
          <h3 className="text-xl font-bold capitalize">{type} Investment</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
            <p className="text-sm text-white/60 mb-2">Short-Term Profit</p>
            <p className="text-2xl font-bold text-green-400">₹{shortTermProfit?.amount}</p>
            <p className="text-sm text-white/60 mt-1">{shortTermProfit?.potential}% in {shortTermProfit?.timeframe}</p>
          </div>
          <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
            <p className="text-sm text-white/60 mb-2">Long-Term Profit</p>
            <p className="text-2xl font-bold text-green-400">₹{longTermProfit?.amount}</p>
            <p className="text-sm text-white/60 mt-1">{longTermProfit?.potential}% in {longTermProfit?.timeframe}</p>
          </div>
        </div>
      </GlassCard>

      {/* Social Sentiment */}
      {(twitterSentiment || newsSentiment) && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Twitter className="w-5 h-5 mr-2" />
            Social & News Sentiment
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {twitterSentiment && (
              <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <p className="text-sm text-white/60 mb-2">Twitter Sentiment</p>
                <p className={`text-xl font-bold capitalize mb-2 ${
                  twitterSentiment.sentiment === 'positive' ? 'text-green-400' :
                  twitterSentiment.sentiment === 'negative' ? 'text-red-400' : 'text-yellow-400'
                }`}>
                  {twitterSentiment.sentiment}
                </p>
                <p className="text-sm text-white/60">{twitterSentiment.tweetCount || 0} tweets analyzed</p>
              </div>
            )}
            {newsSentiment && (
              <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <p className="text-sm text-white/60 mb-2">News Sentiment</p>
                <p className={`text-xl font-bold capitalize mb-2 ${
                  newsSentiment.sentiment === 'positive' ? 'text-green-400' :
                  newsSentiment.sentiment === 'negative' ? 'text-red-400' : 'text-yellow-400'
                }`}>
                  {newsSentiment.sentiment}
                </p>
                <p className="text-sm text-white/60">{newsSentiment.articlesCount || 0} articles analyzed</p>
              </div>
            )}
          </div>
        </GlassCard>
      )}

      {/* Geopolitical Events */}
      {geopoliticalEvents && geopoliticalEvents.length > 0 && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Market-Moving Events
          </h3>
          <div className="space-y-3">
            {geopoliticalEvents.slice(0, 5).map((event, idx) => (
              <div key={idx} className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold flex-1">{event.title}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    event.impact > 0.7 ? 'bg-red-500/20 text-red-400' :
                    event.impact > 0.4 ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>
                    {event.type}
                  </span>
                </div>
                <p className="text-sm text-white/60 mb-2">{event.description}</p>
                <div className="flex items-center space-x-4 text-xs">
                  <span className={`capitalize ${
                    event.sentiment === 'positive' ? 'text-green-400' :
                    event.sentiment === 'negative' ? 'text-red-400' : 'text-yellow-400'
                  }`}>
                    {event.sentiment}
                  </span>
                  <span className="text-white/60">Impact: {(event.impact * 100).toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Google Trends */}
      {googleTrends && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            Google Trends Analysis
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
              <p className="text-sm text-white/60 mb-2">Search Interest</p>
              <p className="text-2xl font-bold">{googleTrends.interest?.toFixed(0) || 0}/100</p>
              <p className={`text-sm mt-1 ${googleTrends.trend === 'growing' ? 'text-green-400' : 'text-red-400'}`}>
                {googleTrends.trend === 'growing' ? '↑ Growing' : '↓ Declining'}
              </p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
              <p className="text-sm text-white/60 mb-2">Change</p>
              <p className={`text-2xl font-bold ${googleTrends.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {googleTrends.change >= 0 ? '+' : ''}{googleTrends.change?.toFixed(1)}%
              </p>
            </div>
          </div>
        </GlassCard>
      )}

      {/* WorldQuant Alternative Data */}
      {worldQuantData && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Alternative Data (WorldQuant-like)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-xs text-white/60 mb-1">Social Mentions</p>
              <p className="text-lg font-semibold">{worldQuantData.signals?.socialMentions || 0}</p>
            </div>
            <div>
              <p className="text-xs text-white/60 mb-1">Web Traffic</p>
              <p className="text-lg font-semibold">{(worldQuantData.signals?.webTraffic / 1000)?.toFixed(0) || 0}K</p>
            </div>
            <div>
              <p className="text-xs text-white/60 mb-1">Job Postings</p>
              <p className="text-lg font-semibold">{worldQuantData.signals?.jobPostings || 0}</p>
            </div>
            <div>
              <p className="text-xs text-white/60 mb-1">App Downloads</p>
              <p className="text-lg font-semibold">{(worldQuantData.signals?.appDownloads / 1000)?.toFixed(0) || 0}K</p>
            </div>
          </div>
          <div className={`p-4 rounded-xl backdrop-blur-sm border ${
            worldQuantData.signal === 'bullish' ? 'bg-green-500/20 border-green-500/30' : 'bg-red-500/20 border-red-500/30'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-semibold capitalize">{worldQuantData.signal} Signal</span>
              <span className="text-sm">Composite Score: {worldQuantData.compositeScore?.toFixed(1)}</span>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Indian Political Events */}
      {politicalEvents && politicalEvents.length > 0 && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Indian Political Events
          </h3>
          <div className="space-y-3">
            {politicalEvents.slice(0, 5).map((event, idx) => (
              <div key={idx} className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold flex-1">{event.title}</h4>
                  <span className="px-2 py-1 rounded text-xs font-medium bg-blue-500/20 text-blue-400">
                    {event.category === 'modi_deal' ? 'Modi Deal' : 
                     event.category === 'party_decision' ? 'Party Decision' : 'Policy'}
                  </span>
                </div>
                <p className="text-sm text-white/60 mb-2">{event.description}</p>
                <div className="flex items-center space-x-4 text-xs">
                  <span className="text-white/60">Impact: {(event.impact * 100).toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Political Flights */}
      {politicalFlights && politicalFlights.length > 0 && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Political & Business Travel Tracking
          </h3>
          <div className="space-y-3">
            {politicalFlights.map((flight, idx) => (
              <div key={idx} className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="font-semibold">{flight.person}</h4>
                    <p className="text-sm text-white/60">{flight.event}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    flight.impact === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {flight.impact} Impact
                  </span>
                </div>
                <div className="flex items-center space-x-4 text-sm mt-2">
                  <span className="text-white/60">📍 {flight.destination}</span>
                  <span className="text-white/60">📅 {new Date(flight.date).toLocaleDateString()}</span>
                </div>
                {flight.relatedStocks && (
                  <div className="mt-2">
                    <p className="text-xs text-white/60 mb-1">Related Stocks:</p>
                    <div className="flex flex-wrap gap-2">
                      {flight.relatedStocks.map((stock, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs">{stock}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Global Markets Correlation */}
      {globalMarkets && Object.keys(globalMarkets).length > 0 && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Global Market Correlation
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(globalMarkets).map(([market, data]) => (
              <div key={market} className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <p className="text-sm text-white/60 mb-2">{data.name}</p>
                <p className="text-lg font-semibold mb-1">{data.current?.toFixed(2) || 'N/A'}</p>
                <p className={`text-sm ${data.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {data.change >= 0 ? '+' : ''}{data.change?.toFixed(2)}%
                </p>
                <p className="text-xs text-white/60 mt-2">
                  India Correlation: {data.correlation >= 0 ? '+' : ''}{data.correlation}%
                </p>
                <span className={`text-xs px-2 py-1 rounded mt-2 inline-block ${
                  data.impact === 'high' ? 'bg-red-500/20 text-red-400' :
                  data.impact === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-blue-500/20 text-blue-400'
                }`}>
                  {data.impact} Impact
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Global Geopolitics */}
      {globalGeopolitics && globalGeopolitics.length > 0 && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Global Geopolitical Events (Wars, Tariffs, Trade)
          </h3>
          <div className="space-y-3">
            {globalGeopolitics.slice(0, 8).map((event, idx) => (
              <div key={idx} className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold flex-1">{event.title}</h4>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    event.impact === 'very_high' ? 'bg-red-500/20 text-red-400' :
                    event.impact === 'high' ? 'bg-orange-500/20 text-orange-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {event.category}
                  </span>
                </div>
                <p className="text-sm text-white/60 mb-2">{event.description}</p>
                {event.affectedMarkets && event.affectedMarkets.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-white/60 mb-1">Affected Stocks:</p>
                    <div className="flex flex-wrap gap-2">
                      {event.affectedMarkets.map((stock, i) => (
                        <span key={i} className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs">{stock}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

// Portfolio View Component
function PortfolioView({ portfolio, loading, onAddStock, onRemoveStock, showAddForm, setShowAddForm, stocks, recommendations, onRefresh, onImport }) {
  const [expandedHoldings, setExpandedHoldings] = useState({});
  const [formData, setFormData] = useState({
    symbol: '',
    quantity: '',
    purchasePrice: '',
    purchaseDate: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const stock = stocks.find(s => s.symbol === formData.symbol || s.name === formData.symbol);
    onAddStock({
      symbol: stock?.symbol || formData.symbol,
      quantity: parseFloat(formData.quantity),
      purchasePrice: parseFloat(formData.purchasePrice),
      purchaseDate: formData.purchaseDate,
      name: stock?.name || formData.symbol
    });
    setFormData({
      symbol: '',
      quantity: '',
      purchasePrice: '',
      purchaseDate: new Date().toISOString().split('T')[0]
    });
  };

  if (loading && !portfolio) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Portfolio Summary */}
      <GlassCard>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Wallet className="w-8 h-8 text-blue-400" />
            <div>
              <h2 className="text-2xl font-bold">My Portfolio</h2>
              <p className="text-sm text-white/60">Track your investments and get AI recommendations</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 flex-wrap gap-2">
            <button
              onClick={onRefresh}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all flex items-center space-x-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </button>
            <label className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 rounded-lg transition-all flex items-center space-x-2 cursor-pointer border border-green-500/30">
              <input
                type="file"
                accept=".json,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      try {
                        const content = event.target.result;
                        if (file.name.endsWith('.json')) {
                          let data;
                          try {
                            data = JSON.parse(content);
                          } catch (parseError) {
                            throw new Error(`Invalid JSON file: ${parseError.message}`);
                          }
                          
                          console.log('Parsed JSON data:', data);
                          console.log('Stocks found:', data.stocks?.length || 0);
                          
                          if (!data.stocks) {
                            throw new Error('Invalid JSON format: Missing "stocks" array. File should have: {"stocks": [...], "sips": []}');
                          }
                          
                          if (!Array.isArray(data.stocks)) {
                            throw new Error('Invalid JSON format: "stocks" must be an array');
                          }
                          
                          if (data.stocks.length === 0) {
                            throw new Error('No stocks found in file. Please add stocks to the "stocks" array.');
                          }
                          
                          console.log('Calling onImport with', data.stocks.length, 'stocks');
                          onImport(data.stocks, data.sips || []);
                        } else if (file.name.endsWith('.csv')) {
                          // Simple CSV parser for stocks: symbol,quantity,purchasePrice,purchaseDate,name
                          const lines = content.split('\n');
                          const stocksData = [];
                          for (let i = 1; i < lines.length; i++) {
                            const [symbol, quantity, purchasePrice, purchaseDate, name] = lines[i].split(',');
                            if (symbol && quantity && purchasePrice) {
                              stocksData.push({
                                symbol: symbol.trim(),
                                quantity: parseFloat(quantity.trim()),
                                purchasePrice: parseFloat(purchasePrice.trim()),
                                purchaseDate: purchaseDate?.trim() || new Date().toISOString().split('T')[0],
                                name: name?.trim() || symbol.trim()
                              });
                            }
                          }
                          onImport(stocksData, []);
                        }
                      } catch (error) {
                        console.error('Import error:', error);
                        alert(`Error importing portfolio:\n${error.message}\n\nPlease check the file format.\n\nFor JSON: {"stocks": [{"symbol": "RELIANCE", "quantity": 10, "purchasePrice": 2000}], "sips": []}\nFor CSV: symbol,quantity,purchasePrice,purchaseDate,name`);
                      }
                    };
                    reader.readAsText(file);
                  }
                }}
              />
              <Plus className="w-4 h-4" />
              <span>Import Portfolio</span>
            </label>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Stock</span>
            </button>
          </div>
        </div>

        {portfolio && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
              <p className="text-sm text-white/60 mb-1">Total Invested</p>
              <p className="text-2xl font-bold">₹{portfolio.totalInvested?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
              <p className="text-sm text-white/60 mb-1">Current Value</p>
              <p className="text-2xl font-bold">₹{portfolio.currentValue?.toFixed(2) || '0.00'}</p>
            </div>
            <div className={`p-4 rounded-xl backdrop-blur-sm border ${
              portfolio.totalProfit >= 0 ? 'bg-green-500/20 border-green-500/30' : 'bg-red-500/20 border-red-500/30'
            }`}>
              <p className="text-sm text-white/60 mb-1">Total Profit/Loss</p>
              <p className={`text-2xl font-bold ${portfolio.totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ₹{portfolio.totalProfit?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className={`p-4 rounded-xl backdrop-blur-sm border ${
              portfolio.totalProfitPercent >= 0 ? 'bg-green-500/20 border-green-500/30' : 'bg-red-500/20 border-red-500/30'
            }`}>
              <p className="text-sm text-white/60 mb-1">Profit %</p>
              <p className={`text-2xl font-bold ${portfolio.totalProfitPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {portfolio.totalProfitPercent >= 0 ? '+' : ''}{portfolio.totalProfitPercent?.toFixed(2) || '0.00'}%
              </p>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Add Stock Form */}
      {showAddForm && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4">Add Stock to Portfolio</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">Stock Symbol</label>
                <input
                  type="text"
                  list="stocks-list"
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                  placeholder="e.g., RELIANCE, TCS"
                  required
                />
                <datalist id="stocks-list">
                  {stocks.map(stock => (
                    <option key={stock.symbol} value={stock.symbol}>{stock.name}</option>
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">Quantity</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                  placeholder="Number of shares"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">Purchase Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.purchasePrice}
                  onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                  placeholder="Price per share"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">Purchase Date</label>
                <input
                  type="date"
                  value={formData.purchaseDate}
                  onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                  required
                />
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                type="submit"
                className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                Add Stock
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      {/* Stock Suggestions - Moved Above Holdings */}
      {recommendations && (recommendations.shortTerm?.length > 0 || recommendations.longTerm?.length > 0) && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4">📈 Suggested Stocks to Add</h3>
          
          {recommendations.shortTerm && recommendations.shortTerm.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center space-x-2 mb-3">
                <Clock className="w-5 h-5 text-blue-400" />
                <h4 className="font-semibold">Short-Term Opportunities (1-3 months)</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommendations.shortTerm.slice(0, 3).map((stock) => (
                  <div
                    key={stock.symbol}
                    className="p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-all cursor-pointer"
                    onClick={() => {
                      setFormData({
                        symbol: stock.symbol,
                        quantity: '',
                        purchasePrice: stock.currentPrice?.toFixed(2) || '',
                        purchaseDate: new Date().toISOString().split('T')[0]
                      });
                      setShowAddForm(true);
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="font-semibold">{stock.symbol}</h5>
                      <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">Expected +{stock.profit?.potential}%</span>
                    </div>
                    <p className="text-sm text-white/60 mb-2">{stock.name}</p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">Current: ₹{stock.currentPrice?.toFixed(2)}</span>
                      <span className="text-green-400">+₹{stock.profit?.amount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recommendations.longTerm && recommendations.longTerm.length > 0 && (
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <Calendar className="w-5 h-5 text-purple-400" />
                <h4 className="font-semibold">Long-Term Opportunities (1-5 years)</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommendations.longTerm.slice(0, 3).map((stock) => (
                  <div
                    key={stock.symbol}
                    className="p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-all cursor-pointer"
                    onClick={() => {
                      setFormData({
                        symbol: stock.symbol,
                        quantity: '',
                        purchasePrice: stock.currentPrice?.toFixed(2) || '',
                        purchaseDate: new Date().toISOString().split('T')[0]
                      });
                      setShowAddForm(true);
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="font-semibold">{stock.symbol}</h5>
                      <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">Expected +{stock.profit?.potential}%</span>
                    </div>
                    <p className="text-sm text-white/60 mb-2">{stock.name}</p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">Current: ₹{stock.currentPrice?.toFixed(2)}</span>
                      <span className="text-green-400">+₹{stock.profit?.amount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassCard>
      )}

      {/* Portfolio Holdings - Compact Expandable View */}
      {portfolio && portfolio.holdings && portfolio.holdings.length > 0 ? (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4">Your Holdings</h3>
          <div className="space-y-2">
            {portfolio.holdings.map((holding) => {
              const isExpanded = expandedHoldings[holding.symbol];
              return (
                <div key={holding.symbol} className="border-b border-white/10 last:border-0 pb-2 last:pb-0">
                  <div 
                    className="flex items-center justify-between py-3 cursor-pointer hover:bg-white/5 rounded-lg px-2 transition-all"
                    onClick={() => setExpandedHoldings(prev => ({
                      ...prev,
                      [holding.symbol]: !prev[holding.symbol]
                    }))}
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-lg">{holding.symbol}</h4>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            holding.recommendedAction === 'BUY MORE' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                            holding.recommendedAction === 'SELL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                            'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                          }`}>
                            {holding.recommendedAction || 'HOLD'}
                          </span>
                        </div>
                        <p className="text-sm text-white/60 truncate">{holding.name}</p>
                      </div>
                      <div className="text-right min-w-[80px]">
                        <div className="font-semibold">₹{holding.currentPrice?.toFixed(2) || holding.purchasePrice?.toFixed(2) || 'N/A'}</div>
                        <div className="text-xs text-white/60">Qty: {holding.quantity}</div>
                      </div>
                      <div className="text-right min-w-[100px]">
                        <div className={`font-semibold ${(holding.profitPercent || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {holding.profitPercent >= 0 ? '+' : ''}{holding.profitPercent?.toFixed(2) || '0.00'}%
                        </div>
                        <div className={`text-xs ${(holding.profit || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {holding.profit >= 0 ? '+' : ''}₹{holding.profit?.toFixed(2) || '0.00'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (window.confirm(`Are you sure you want to remove ${holding.symbol} from your portfolio?`)) {
                            onRemoveStock(holding.symbol);
                          }
                        }}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
                        title="Remove stock"
                        type="button"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <span className="text-white/40">{isExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>
                  
                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-2 pb-3 space-y-3 mt-2 border-t border-white/10 pt-3">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm text-white/60 mb-1">Purchase Price</p>
                          <p className="text-lg font-semibold">₹{holding.purchasePrice?.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-white/60 mb-1">Current Price</p>
                          <p className="text-lg font-semibold">₹{holding.currentPrice?.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-white/60 mb-1">Invested</p>
                          <p className="text-lg font-semibold">₹{holding.investedAmount?.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-white/60 mb-1">Current Value</p>
                          <p className={`text-lg font-semibold ${holding.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            ₹{holding.currentValue?.toFixed(2)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className={`p-3 rounded-lg ${
                          holding.profit >= 0 ? 'bg-green-500/20 border border-green-500/30' : 'bg-red-500/20 border border-red-500/30'
                        }`}>
                          <p className="text-sm text-white/60 mb-1">Profit/Loss</p>
                          <p className={`text-xl font-bold ${holding.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {holding.profit >= 0 ? '+' : ''}₹{holding.profit?.toFixed(2)} ({holding.profitPercent >= 0 ? '+' : ''}{holding.profitPercent?.toFixed(2)}%)
                          </p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                          <p className="text-sm text-white/60 mb-1">Prediction</p>
                          <p className={`text-lg font-semibold mb-1 ${
                            holding.prediction?.predictedChange >= 0 ? 'text-green-400' : 'text-red-400'
                          }`}>
                            {holding.prediction?.predictedChange >= 0 ? '+' : ''}{holding.prediction?.predictedChange}%
                          </p>
                          <p className="text-xs text-white/60">Confidence: {(holding.confidence || 0) * 100}%</p>
                        </div>
                      </div>

                      {holding.actionReason && (
                        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                          <p className="text-sm font-semibold text-white/70 mb-1">Recommendation Reason:</p>
                          <p className="text-sm text-white/60">{holding.actionReason}</p>
                          {holding.prediction?.reasons && (
                            <div className="mt-2">
                              <p className="text-xs text-white/60 mb-1">Key Factors:</p>
                              <ul className="text-xs text-white/60 space-y-1">
                                {holding.prediction.reasons.slice(0, 3).map((reason, idx) => (
                                  <li key={idx} className="flex items-start">
                                    <span className="mr-2">•</span>
                                    <span>{reason}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      ) : (
        <GlassCard className="text-center py-12">
          <Wallet className="w-16 h-16 text-white/40 mx-auto mb-4" />
          <p className="text-white/60 mb-4">Your portfolio is empty</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            Add Your First Stock
          </button>
        </GlassCard>
      )}

    </div>
  );
}

// News & Trends View Component
function NewsTrendsView({ newsTrends, loading, selectedStock, stocks, recommendations, onSelectStock, onFetchNewsTrends }) {
  const [localSearchTerm, setLocalSearchTerm] = useState('');

  // Get recommended stocks for news/trends
  const recommendedStocks = recommendations ? [
    ...(recommendations.shortTerm?.slice(0, 5) || []),
    ...(recommendations.longTerm?.slice(0, 5) || [])
  ] : [];

  return (
    <div className="space-y-6">
      {/* Stock Selection */}
      <GlassCard>
        <h3 className="text-xl font-bold mb-4">Select Stock for News & Trends</h3>
        
        {/* Recommended Stocks Section */}
        {recommendedStocks.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-white/60 mb-2">📊 Recommended Stocks to Analyze:</p>
            <div className="flex flex-wrap gap-2">
              {recommendedStocks.map((stock) => (
                <button
                  key={stock.symbol}
                  onClick={() => {
                    onSelectStock(stock);
                    onFetchNewsTrends(stock.symbol);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                    selectedStock?.symbol === stock.symbol
                      ? 'bg-blue-500/30 border-2 border-blue-500 text-white'
                      : 'bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30'
                  }`}
                >
                  {stock.symbol}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5" />
          <input
            type="text"
            placeholder="Search stocks (e.g., RELIANCE, TCS, HDFCBANK)..."
            value={localSearchTerm}
            onChange={(e) => setLocalSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-60 overflow-y-auto">
          {stocks.filter(s => 
            s.symbol.toLowerCase().includes(localSearchTerm.toLowerCase()) || 
            (s.name && s.name.toLowerCase().includes(localSearchTerm.toLowerCase()))
          ).slice(0, 20).map((stock) => (
            <button
              key={stock.symbol}
              onClick={() => {
                onSelectStock(stock);
                onFetchNewsTrends(stock.symbol);
              }}
              className={`p-3 rounded-lg text-left transition-all ${
                selectedStock?.symbol === stock.symbol 
                  ? 'bg-blue-500/30 border-2 border-blue-500' 
                  : 'bg-white/5 border border-white/10 hover:bg-white/10'
              }`}
            >
              <div className="font-semibold">{stock.symbol}</div>
              <div className="text-xs text-white/60 truncate">{stock.name}</div>
            </button>
          ))}
        </div>
      </GlassCard>

      {/* News & Trends Content */}
      {loading && selectedStock ? (
        <div className="flex items-center justify-center py-12">
          <Loader className="w-8 h-8 animate-spin text-blue-400" />
          <p className="text-white/60 ml-3">Loading news and trends for {selectedStock.symbol}...</p>
        </div>
      ) : newsTrends && selectedStock ? (
        <div className="space-y-6">
          <GlassCard>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">{newsTrends.symbol} - News & Trends</h2>
                <p className="text-white/60">{newsTrends.name}</p>
              </div>
              <div className="flex items-center space-x-4">
                <div className={`px-4 py-2 rounded-lg ${
                  newsTrends.newsSentiment?.sentiment === 'positive' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                  newsTrends.newsSentiment?.sentiment === 'negative' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                  'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                }`}>
                  <span className="text-sm font-semibold capitalize">{newsTrends.newsSentiment?.sentiment || 'Neutral'}</span>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* News Articles */}
          {newsTrends.newsSentiment?.articles && newsTrends.newsSentiment.articles.length > 0 && (
            <GlassCard>
              <h3 className="text-xl font-bold mb-4 flex items-center">
                <Newspaper className="w-5 h-5 mr-2" />
                News Articles
              </h3>
              <div className="space-y-3">
                {newsTrends.newsSentiment.articles.slice(0, 10).map((article, idx) => (
                  <div key={idx} className="p-4 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold flex-1">{article.title}</h4>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        article.sentiment?.sentiment === 'positive' ? 'bg-green-500/20 text-green-400' :
                        article.sentiment?.sentiment === 'negative' ? 'bg-red-500/20 text-red-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {article.sentiment?.sentiment || 'neutral'}
                      </span>
                    </div>
                    <p className="text-sm text-white/60 mb-2">{article.content?.substring(0, 200)}...</p>
                    {article.url && (
                      <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 text-xs hover:underline">
                        Read more →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Twitter Sentiment */}
          {newsTrends.twitterSentiment && (
            <GlassCard>
              <h3 className="text-xl font-bold mb-4 flex items-center">
                <Twitter className="w-5 h-5 mr-2" />
                Twitter/X Sentiment
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-white/5 rounded-xl">
                  <p className="text-sm text-white/60 mb-2">Overall Sentiment</p>
                  <p className={`text-2xl font-bold capitalize ${
                    newsTrends.twitterSentiment.sentiment === 'positive' ? 'text-green-400' :
                    newsTrends.twitterSentiment.sentiment === 'negative' ? 'text-red-400' :
                    'text-yellow-400'
                  }`}>
                    {newsTrends.twitterSentiment.sentiment || 'Neutral'}
                  </p>
                </div>
                <div className="p-4 bg-white/5 rounded-xl">
                  <p className="text-sm text-white/60 mb-2">Score</p>
                  <p className="text-2xl font-bold">{newsTrends.twitterSentiment.score?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="p-4 bg-white/5 rounded-xl">
                  <p className="text-sm text-white/60 mb-2">Tweets Analyzed</p>
                  <p className="text-2xl font-bold">{newsTrends.twitterSentiment.tweetCount || 0}</p>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Google Trends */}
          {newsTrends.googleTrends && (
            <GlassCard>
              <h3 className="text-xl font-bold mb-4 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Google Trends
              </h3>
              <div className="space-y-3">
                <div className="p-4 bg-white/5 rounded-xl">
                  <p className="text-sm text-white/60 mb-2">Trend Score</p>
                  <p className="text-2xl font-bold">{newsTrends.googleTrends.trendScore || 'N/A'}</p>
                  <p className="text-sm text-white/60 mt-2">{newsTrends.googleTrends.description || 'No trend data available'}</p>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      ) : null}
    </div>
  );
}

// SIP Analysis View Component
function SIPAnalysisView({ stocks, sipAnalysis, setSipAnalysis, loading }) {
  const [formData, setFormData] = useState({
    symbol: '',
    monthlyAmount: 5000,
    startDate: new Date().toISOString().split('T')[0],
    durationMonths: 12
  });

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!formData.symbol) {
      alert('Please select a stock');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/sip/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      setSipAnalysis(data);
    } catch (error) {
      console.error('Error analyzing SIP:', error);
      alert('Error analyzing SIP. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <h2 className="text-2xl font-bold mb-6 flex items-center">
          <Activity className="w-6 h-6 mr-2" />
          SIP (Systematic Investment Plan) Analysis
        </h2>
        
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Stock Symbol</label>
              <input
                type="text"
                list="sip-stocks-list"
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                placeholder="e.g., RELIANCE, TCS"
                required
              />
              <datalist id="sip-stocks-list">
                {stocks.map(stock => (
                  <option key={stock.symbol} value={stock.symbol}>{stock.name}</option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Monthly Investment (₹)</label>
              <input
                type="number"
                value={formData.monthlyAmount}
                onChange={(e) => setFormData({ ...formData, monthlyAmount: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                min="500"
                step="100"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Duration (Months)</label>
              <input
                type="number"
                value={formData.durationMonths}
                onChange={(e) => setFormData({ ...formData, durationMonths: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                min="1"
                max="60"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            Analyze SIP
          </button>
        </form>
      </GlassCard>

      {sipAnalysis && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4">SIP Analysis Results</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="p-4 bg-white/5 rounded-xl">
              <p className="text-sm text-white/60 mb-1">Total Invested</p>
              <p className="text-2xl font-bold">₹{sipAnalysis.totalInvested?.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl">
              <p className="text-sm text-white/60 mb-1">Current Value</p>
              <p className="text-2xl font-bold">₹{sipAnalysis.currentValue?.toFixed(2)}</p>
            </div>
            <div className={`p-4 rounded-xl ${
              sipAnalysis.profit >= 0 ? 'bg-green-500/20 border border-green-500/30' : 'bg-red-500/20 border border-red-500/30'
            }`}>
              <p className="text-sm text-white/60 mb-1">Profit/Loss</p>
              <p className={`text-2xl font-bold ${sipAnalysis.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ₹{sipAnalysis.profit?.toFixed(2)} ({sipAnalysis.profitPercent?.toFixed(2)}%)
              </p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl">
              <p className="text-sm text-white/60 mb-1">Predicted Value</p>
              <p className="text-2xl font-bold">₹{sipAnalysis.predictedValue?.toFixed(2)}</p>
            </div>
          </div>
          
          <div className={`p-4 rounded-xl mb-4 ${
            sipAnalysis.recommendation === 'CONTINUE' ? 'bg-green-500/20 border border-green-500/30' :
            sipAnalysis.recommendation === 'INCREASE' ? 'bg-blue-500/20 border border-blue-500/30' :
            'bg-yellow-500/20 border border-yellow-500/30'
          }`}>
            <p className="font-semibold mb-2">Recommendation: {sipAnalysis.recommendation}</p>
            <p className="text-sm text-white/60">{sipAnalysis.recommendationReason}</p>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

// Futures & Options View Component
function FuturesOptionsView({ stocks, foAnalysis, setFoAnalysis, loading }) {
  const [formData, setFormData] = useState({
    symbol: '',
    contractType: 'FUTURES',
    expiryDate: '',
    strikePrice: '',
    optionType: 'CALL'
  });

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!formData.symbol || !formData.contractType) {
      alert('Please fill required fields');
      return;
    }

    if (formData.contractType === 'OPTIONS' && (!formData.strikePrice || !formData.optionType)) {
      alert('Strike price and option type required for options');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/futures-options/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.error) {
        alert(data.error);
      } else {
        setFoAnalysis(data);
      }
    } catch (error) {
      console.error('Error analyzing F/O:', error);
      alert('Error analyzing Futures/Options. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <h2 className="text-2xl font-bold mb-6 flex items-center">
          <Zap className="w-6 h-6 mr-2" />
          Futures & Options Analysis
        </h2>
        
        <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4 mb-6">
          <p className="text-red-400 font-semibold mb-2">⚠️ High Risk Warning</p>
          <p className="text-sm text-white/80">
            Futures & Options trading involves high risk and can lead to significant losses. 
            Only trade with money you can afford to lose. Always use stop-loss orders.
          </p>
        </div>
        
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Stock Symbol</label>
              <input
                type="text"
                list="fo-stocks-list"
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                placeholder="e.g., RELIANCE, TCS"
                required
              />
              <datalist id="fo-stocks-list">
                {stocks.map(stock => (
                  <option key={stock.symbol} value={stock.symbol}>{stock.name}</option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Contract Type</label>
              <select
                value={formData.contractType}
                onChange={(e) => setFormData({ ...formData, contractType: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                required
              >
                <option value="FUTURES">Futures</option>
                <option value="OPTIONS">Options</option>
              </select>
            </div>
            {formData.contractType === 'OPTIONS' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-2">Strike Price (₹)</label>
                  <input
                    type="number"
                    value={formData.strikePrice}
                    onChange={(e) => setFormData({ ...formData, strikePrice: e.target.value })}
                    className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                    step="0.01"
                    required={formData.contractType === 'OPTIONS'}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-2">Option Type</label>
                  <select
                    value={formData.optionType}
                    onChange={(e) => setFormData({ ...formData, optionType: e.target.value })}
                    className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                    required={formData.contractType === 'OPTIONS'}
                  >
                    <option value="CALL">Call</option>
                    <option value="PUT">Put</option>
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Expiry Date (Optional)</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            Analyze F/O
          </button>
        </form>
      </GlassCard>

      {foAnalysis && (
        <GlassCard>
          <h3 className="text-xl font-bold mb-4">F/O Analysis Results</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-white/60 mb-1">Current Price</p>
                <p className="text-2xl font-bold">₹{foAnalysis.currentPrice?.toFixed(2)}</p>
              </div>
              <div className="p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-white/60 mb-1">Predicted Price</p>
                <p className="text-2xl font-bold">₹{foAnalysis.predictedPrice?.toFixed(2)}</p>
              </div>
              <div className="p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-white/60 mb-1">Volatility</p>
                <p className="text-2xl font-bold">{foAnalysis.volatility}%</p>
              </div>
              <div className={`p-4 rounded-xl ${
                foAnalysis.riskLevel === 'HIGH' || foAnalysis.riskLevel === 'VERY HIGH' ? 'bg-red-500/20 border border-red-500/30' :
                foAnalysis.riskLevel === 'MEDIUM' ? 'bg-yellow-500/20 border border-yellow-500/30' :
                'bg-green-500/20 border border-green-500/30'
              }`}>
                <p className="text-sm text-white/60 mb-1">Risk Level</p>
                <p className="text-2xl font-bold">{foAnalysis.riskLevel}</p>
              </div>
            </div>
            
            <div className={`p-4 rounded-xl ${
              foAnalysis.recommendation === 'BUY' ? 'bg-green-500/20 border border-green-500/30' :
              foAnalysis.recommendation === 'SELL' ? 'bg-red-500/20 border border-red-500/30' :
              'bg-yellow-500/20 border border-yellow-500/30'
            }`}>
              <p className="font-semibold mb-2">Recommendation: {foAnalysis.recommendation}</p>
              <p className="text-sm text-white/60 mb-2">{foAnalysis.recommendationReason}</p>
              <p className="text-sm font-medium">Expected Return: {foAnalysis.expectedReturn}%</p>
            </div>

            <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4">
              <p className="text-red-400 font-semibold text-sm">{foAnalysis.warning}</p>
            </div>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

export default App;
