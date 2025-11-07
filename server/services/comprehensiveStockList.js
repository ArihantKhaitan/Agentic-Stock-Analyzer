// Comprehensive list of ALL major Indian stocks (NSE/BSE)
// Organized by sector for better management

const COMPREHENSIVE_STOCK_LIST = [
  // Banking & Financial Services
  { symbol: 'HDFCBANK', name: 'HDFC Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'AXISBANK', name: 'Axis Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'INDUSINDBK', name: 'IndusInd Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'FEDERALBNK', name: 'Federal Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'BANDHANBNK', name: 'Bandhan Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'IDFCFIRSTB', name: 'IDFC First Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'YESBANK', name: 'Yes Bank Limited', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'PNB', name: 'Punjab National Bank', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'BANKBARODA', name: 'Bank of Baroda', sector: 'Banking', exchange: 'NSE' },
  { symbol: 'UNIONBANK', name: 'Union Bank of India', sector: 'Banking', exchange: 'NSE' },
  
  // Finance & Insurance
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Limited', sector: 'Finance', exchange: 'NSE' },
  { symbol: 'BAJAJFINSV', name: 'Bajaj Finserv Limited', sector: 'Finance', exchange: 'NSE' },
  { symbol: 'LICI', name: 'Life Insurance Corporation of India', sector: 'Insurance', exchange: 'NSE' },
  { symbol: 'HDFCLIFE', name: 'HDFC Life Insurance Company Limited', sector: 'Insurance', exchange: 'NSE' },
  { symbol: 'SBILIFE', name: 'SBI Life Insurance Company Limited', sector: 'Insurance', exchange: 'NSE' },
  { symbol: 'ICICIPRULI', name: 'ICICI Prudential Life Insurance Company Limited', sector: 'Insurance', exchange: 'NSE' },
  { symbol: 'MUTHOOTFIN', name: 'Muthoot Finance Limited', sector: 'Finance', exchange: 'NSE' },
  { symbol: 'MANAPPURAM', name: 'Manappuram Finance Limited', sector: 'Finance', exchange: 'NSE' },
  
  // IT Services
  { symbol: 'TCS', name: 'Tata Consultancy Services Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'INFY', name: 'Infosys Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'HCLTECH', name: 'HCL Technologies Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'WIPRO', name: 'Wipro Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'TECHM', name: 'Tech Mahindra Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'LTIM', name: 'LTIMindtree Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'MPHASIS', name: 'Mphasis Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'PERSISTENT', name: 'Persistent Systems Limited', sector: 'IT', exchange: 'NSE' },
  { symbol: 'COFORGE', name: 'Coforge Limited', sector: 'IT', exchange: 'NSE' },
  // MINDTREE merged with LTIM - use LTIM instead
  
  // Oil & Gas
  { symbol: 'RELIANCE', name: 'Reliance Industries Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'ONGC', name: 'Oil and Natural Gas Corporation Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'IOC', name: 'Indian Oil Corporation Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'BPCL', name: 'Bharat Petroleum Corporation Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'HPCL', name: 'Hindustan Petroleum Corporation Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'GAIL', name: 'GAIL (India) Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'ADANIENT', name: 'Adani Enterprises Limited', sector: 'Oil & Gas', exchange: 'NSE' },
  { symbol: 'ADANIPORTS', name: 'Adani Ports and Special Economic Zone Limited', sector: 'Infrastructure', exchange: 'NSE' },
  
  // Defense & Electronics
  { symbol: 'BEL', name: 'Bharat Electronics Limited', sector: 'Defense', exchange: 'NSE' },
  { symbol: 'SCHNEIDER', name: 'Schneider Electric Infrastructure Limited', sector: 'Electrical Equipment', exchange: 'NSE' },
  { symbol: 'APOLLOTYRE', name: 'Apollo Tyres Limited', sector: 'Automobile', exchange: 'NSE' },
  
  // Telecom & Technology
  { symbol: 'HFCL', name: 'HFCL Limited', sector: 'Telecom', exchange: 'NSE' },
  
  // ETFs & Mutual Funds
  { symbol: 'SILVERBEES', name: 'SILVERBEES ETF', sector: 'ETF', exchange: 'NSE' },
  { symbol: 'TATAGOLD', name: 'TATA GOLD ETF', sector: 'ETF', exchange: 'NSE' },
  
  // Food Delivery & Tech
  { symbol: 'SWIGGY', name: 'Swiggy Limited', sector: 'Technology', exchange: 'NSE' },
  
  // Automobiles
  { symbol: 'MARUTI', name: 'Maruti Suzuki India Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'M&M', name: 'Mahindra & Mahindra Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'TATAMOTORS', name: 'Tata Motors Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'BAJAJ-AUTO', name: 'Bajaj Auto Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'EICHERMOT', name: 'Eicher Motors Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'HEROMOTOCO', name: 'Hero MotoCorp Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'TVSMOTOR', name: 'TVS Motor Company Limited', sector: 'Automobile', exchange: 'NSE' },
  { symbol: 'ASHOKLEY', name: 'Ashok Leyland Limited', sector: 'Automobile', exchange: 'NSE' },
  
  // Pharmaceuticals
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical Industries Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'DRREDDY', name: 'Dr. Reddy\'s Laboratories Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'CIPLA', name: 'Cipla Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'LUPIN', name: 'Lupin Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'TORNTPHARM', name: 'Torrent Pharmaceuticals Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'AUROPHARMA', name: 'Aurobindo Pharma Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'DIVISLAB', name: 'Divis Laboratories Limited', sector: 'Pharma', exchange: 'NSE' },
  { symbol: 'ZYDUSLIFE', name: 'Zydus Lifesciences Limited', sector: 'Pharma', exchange: 'NSE' },
  
  // FMCG
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'ITC', name: 'ITC Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'NESTLEIND', name: 'Nestle India Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'BRITANNIA', name: 'Britannia Industries Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'DABUR', name: 'Dabur India Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'MARICO', name: 'Marico Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'GODREJCP', name: 'Godrej Consumer Products Limited', sector: 'FMCG', exchange: 'NSE' },
  { symbol: 'COLPAL', name: 'Colgate-Palmolive (India) Limited', sector: 'FMCG', exchange: 'NSE' },
  
  // Telecom
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel Limited', sector: 'Telecom', exchange: 'NSE' },
  { symbol: 'RELIANCE', name: 'Reliance Jio (via RELIANCE)', sector: 'Telecom', exchange: 'NSE' },
  
  // Infrastructure & Construction
  { symbol: 'LT', name: 'Larsen & Toubro Limited', sector: 'Infrastructure', exchange: 'NSE' },
  { symbol: 'ULTRACEMCO', name: 'UltraTech Cement Limited', sector: 'Cement', exchange: 'NSE' },
  { symbol: 'SHREECEM', name: 'Shree Cement Limited', sector: 'Cement', exchange: 'NSE' },
  { symbol: 'ACC', name: 'ACC Limited', sector: 'Cement', exchange: 'NSE' },
  { symbol: 'AMBUJACEM', name: 'Ambuja Cements Limited', sector: 'Cement', exchange: 'NSE' },
  { symbol: 'DALBHARAT', name: 'Dalmia Bharat Limited', sector: 'Cement', exchange: 'NSE' },
  { symbol: 'IRCTC', name: 'Indian Railway Catering and Tourism Corporation Limited', sector: 'Infrastructure', exchange: 'NSE' },
  
  // Power & Energy
  { symbol: 'NTPC', name: 'NTPC Limited', sector: 'Power', exchange: 'NSE' },
  { symbol: 'POWERGRID', name: 'Power Grid Corporation of India Limited', sector: 'Power', exchange: 'NSE' },
  { symbol: 'TATAPOWER', name: 'Tata Power Company Limited', sector: 'Power', exchange: 'NSE' },
  { symbol: 'ADANIGREEN', name: 'Adani Green Energy Limited', sector: 'Renewable Energy', exchange: 'NSE' },
  { symbol: 'ADANITRANS', name: 'Adani Transmission Limited', sector: 'Power', exchange: 'NSE' },
  { symbol: 'SUZLON', name: 'Suzlon Energy Limited', sector: 'Renewable Energy', exchange: 'NSE' },
  { symbol: 'INOXWIND', name: 'Inox Wind Limited', sector: 'Renewable Energy', exchange: 'NSE' },
  
  // Metals
  { symbol: 'TATASTEEL', name: 'Tata Steel Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'JINDALSTAIN', name: 'Jindal Stainless Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'HINDCOPPER', name: 'Hindustan Copper Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'JSWSTEEL', name: 'JSW Steel Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'SAIL', name: 'Steel Authority of India Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'VEDL', name: 'Vedanta Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'HINDALCO', name: 'Hindalco Industries Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'JINDALSTEL', name: 'Jindal Steel & Power Limited', sector: 'Metals', exchange: 'NSE' },
  
  // Consumer Durables
  { symbol: 'TITAN', name: 'Titan Company Limited', sector: 'Consumer Durables', exchange: 'NSE' },
  { symbol: 'VOLTAS', name: 'Voltas Limited', sector: 'Consumer Durables', exchange: 'NSE' },
  { symbol: 'WHIRLPOOL', name: 'Whirlpool of India Limited', sector: 'Consumer Durables', exchange: 'NSE' },
  { symbol: 'CROMPTON', name: 'Crompton Greaves Consumer Electricals Limited', sector: 'Consumer Durables', exchange: 'NSE' },
  
  // Paints
  { symbol: 'ASIANPAINT', name: 'Asian Paints Limited', sector: 'Paints', exchange: 'NSE' },
  { symbol: 'BERGEPAINT', name: 'Berger Paints India Limited', sector: 'Paints', exchange: 'NSE' },
  { symbol: 'KANSANER', name: 'Kansai Nerolac Paints Limited', sector: 'Paints', exchange: 'NSE' },
  { symbol: 'INDIGOPNTS', name: 'Indigo Paints Limited', sector: 'Paints', exchange: 'NSE' },
  
  // Chemicals
  { symbol: 'UPL', name: 'UPL Limited', sector: 'Chemicals', exchange: 'NSE' },
  { symbol: 'RATNAMANI', name: 'Ratnamani Metals & Tubes Limited', sector: 'Chemicals', exchange: 'NSE' },
  { symbol: 'SRF', name: 'SRF Limited', sector: 'Chemicals', exchange: 'NSE' },
  
  // Retail
  { symbol: 'DMART', name: 'Avenue Supermarts Limited', sector: 'Retail', exchange: 'NSE' },
  { symbol: 'TRENT', name: 'Trent Limited', sector: 'Retail', exchange: 'NSE' },
  
  // Real Estate
  { symbol: 'DLF', name: 'DLF Limited', sector: 'Real Estate', exchange: 'NSE' },
  { symbol: 'GODREJPROP', name: 'Godrej Properties Limited', sector: 'Real Estate', exchange: 'NSE' },
  { symbol: 'OBEROIRLTY', name: 'Oberoi Realty Limited', sector: 'Real Estate', exchange: 'NSE' },
  
  // Media & Entertainment
  { symbol: 'ZEEENT', name: 'Zee Entertainment Enterprises Limited', sector: 'Media', exchange: 'NSE' },
  { symbol: 'SUNTV', name: 'Sun TV Network Limited', sector: 'Media', exchange: 'NSE' },
  
  // Airlines
  { symbol: 'INDIGO', name: 'InterGlobe Aviation Limited', sector: 'Airlines', exchange: 'NSE' },
  { symbol: 'SPICEJET', name: 'SpiceJet Limited', sector: 'Airlines', exchange: 'NSE' },
  
  // More sectors...
  { symbol: 'GRASIM', name: 'Grasim Industries Limited', sector: 'Diversified', exchange: 'NSE' },
  { symbol: 'ADANIPOWER', name: 'Adani Power Limited', sector: 'Power', exchange: 'NSE' },
  { symbol: 'HINDZINC', name: 'Hindustan Zinc Limited', sector: 'Metals', exchange: 'NSE' },
  { symbol: 'JKCEMENT', name: 'JK Cement Limited', sector: 'Cement', exchange: 'NSE' },
  { symbol: 'RAMCOCEM', name: 'The Ramco Cements Limited', sector: 'Cement', exchange: 'NSE' }
];

// Generate mapping and names from comprehensive list
function generateStockMapping() {
  const mapping = {};
  const names = {};
  
  COMPREHENSIVE_STOCK_LIST.forEach(stock => {
    mapping[stock.symbol] = `${stock.symbol}.NS`;
    names[stock.symbol] = stock.name;
  });
  
  return { mapping, names };
}

const { mapping: COMPREHENSIVE_STOCK_MAPPING, names: COMPREHENSIVE_STOCK_NAMES } = generateStockMapping();

module.exports = {
  COMPREHENSIVE_STOCK_LIST,
  COMPREHENSIVE_STOCK_MAPPING,
  COMPREHENSIVE_STOCK_NAMES
};

