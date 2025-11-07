# Agentic Stock Analyzer

Agentic Stock Analyzer is a full-stack application that tracks Indian equities, builds AI-driven predictions, and visualizes market data. It combines a React frontend with a Node/Express backend that aggregates technical indicators, sentiment, and alternative data.

---

## Quick Start

```powershell
cd C:\Users\ariha\Desktop\Projects\agentic-stock-analyzer
npm install
npm run dev          # starts backend and frontend together

# or run components separately
npm run server       # backend on http://localhost:5001
$env:PORT=3002; npm start  # frontend on http://localhost:3002
```

Useful scripts (Windows friendly):
- `run-dev.bat` – opens backend and frontend in separate terminals.
- `install.bat` / `fix-all.ps1` – clean install in case dependencies break.
- `fix-ui.bat` – reinstalls Tailwind/PostCSS when the UI looks unstyled.

For production builds run `npm run build` (outputs to `build/`).

---

## Key Features
- Market dashboard with live NSE/BSE quotes and charts.
- Buy/Avoid screen that tags short-term vs long-term ideas with profit targets.
- Portfolio tracker with AI recommendations and rupee-denominated P&L.
- Daily prediction engine blending technical, AMD, sentiment, and macro signals.
- Glassmorphism UI built with React 19, Tailwind, and Chart.js.

---

## Architecture Snapshot
- **Frontend:** React, Tailwind CSS, Chart.js, lucide-react icons.
- **Backend:** Node.js, Express, Axios, Cheerio, Natural, Simple-Statistics, Math.js.
- **Data sources:** Yahoo Finance (price/history), Google News RSS (news & trends proxy), Nitter (Twitter sentiment), optional Finnhub key for richer quotes.

Core services live in `server/services/`:
- `stockAnalyzer.js` composes technicals, AMD, and sentiment.
- `mlPredictor.js` weights each signal to produce a direction & confidence.
- `newsAnalyzer.js`, `socialSentiment.js`, `comprehensiveDataSources.js` gather supporting data.

---

## Portfolio Import (sample data included)
1. Run the app and open `http://localhost:3002`.
2. Go to **Portfolio → Import Portfolio**.
3. Select `portfolio-from-groww.json` from the project root.

Need to script it instead? Paste the JSON from `portfolio-from-groww.json` into this console helper:

```javascript
const portfolio = {/* paste file contents here */};
fetch('http://localhost:5001/api/portfolio/import', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(portfolio)
});
```

The import file contains 18 holdings (Reliance, HDFC Bank, SBI, Suzlon, etc.) and 2 SIPs. After importing you get live valuations, AI actions, and suggested additions.

---

## API Highlights (`http://localhost:5001/api`)
- `GET /health` – service check.
- `GET /stocks/list` – filtered stock catalogue.
- `POST /stocks/:symbol/analyze` – full analysis with signals and sentiment.
- `POST /predictions/daily` – batched predictions for watchlists.
- `GET /news-trends/:symbol` – sentiment feeds (news, Twitter, trends, politics).
- `GET /portfolio` / `POST /portfolio/import` – portfolio operations.

---

## Troubleshooting
- **Ports busy (3002/5001):** change the values in `package.json` scripts or set `PORT`/`SERVER_PORT` before starting.
- **Missing modules / blank UI:** run `install.bat` or delete `node_modules` + `package-lock.json` and reinstall.
- **API failures:** the backend automatically falls back to cached/mock data; check network connectivity or wait out rate limits.

---

## Deployment Notes
- Build: `npm run build`.
- Serve locally: `npx serve -s build`.
- Backend expects `SERVER_PORT` and optional `FINNHUB_API_KEY`. Example:

```powershell
$env:SERVER_PORT=5001
$env:FINNHUB_API_KEY='your-key'
npm run server
```

---

## License & Support
- Licensed under MIT. See repository for details.
- Questions or issues? Open a GitHub issue or reach out via repo discussions.

---

Built with ❤️ to simplify Indian stock research using agents and AI.
