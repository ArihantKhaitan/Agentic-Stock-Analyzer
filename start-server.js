// Simple server startup with better error handling
console.log('🔧 Starting Stock Analyzer Server...\n');

// Check for API keys
if (!process.env.FINNHUB_API_KEY || process.env.FINNHUB_API_KEY === 'demo') {
  console.log('📌 Note: Using demo Finnhub API key. Historical data will use NSE/estimated data.');
  console.log('   To enable Finnhub historical data, set FINNHUB_API_KEY environment variable.\n');
}

process.on('uncaughtException', (error) => {
  console.error('\n❌ UNCAUGHT EXCEPTION:\n');
  console.error(error);
  console.error('\nStack trace:');
  console.error(error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n❌ UNHANDLED REJECTION at:', promise, 'reason:', reason);
  process.exit(1);
});

try {
  require('./server/index.js');
} catch (error) {
  console.error('\n❌ FATAL ERROR starting server:\n');
  console.error(error);
  console.error('\nStack trace:');
  console.error(error.stack);
  process.exit(1);
}
